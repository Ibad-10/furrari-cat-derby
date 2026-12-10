"use client";

import { isMuted, setDucked, stopAllSound } from "./sound";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";

export type CommentatorEvent =
  | "shake_slow"
  | "shake_fast"
  | "leading"
  | "last"
  | "overtake"
  | "round_start"
  | "look"
  | "finish_win"
  | "finish_lose";

export type CommentatorContext = {
  you?: string;
  leader?: string;
  last?: string;
  players?: number;
  round?: number;
  shakeRate?: number;
};

export type Caption = { text: string; event: CommentatorEvent; source: "ai" | "local"; id: number };

export const COMMENTATOR_LINES: Record<CommentatorEvent, string[]> = {
  shake_slow: [
    "Faster, {name}! Your cat's seen more action in a Pret queue.",
    "That's a limp wrist, mate. Stiffen up!",
    "Is that all you've got? Even the Northern line goes harder.",
    "Shake it like you mean it, {name}!",
    "Put your back into it! That's Zone 6 energy.",
    "{name}, are you shaking it or just holding it?",
    "Come on, {name}, it won't finish itself!",
    "I've seen firmer handshakes at a networking event.",
    "Bit of a slow starter, are we? No judgement. Some judgement.",
    "My nan shakes a cocktail harder than that, and she's teetotal.",
  ],
  shake_fast: [
    "Ooh, someone's done this before.",
    "Vigorous! Calm down, {name}, it's a family event.",
    "Steady on, {name}! You'll do yourself a mischief.",
    "Blimey! That wrist has had some practice.",
    "Easy, tiger! Pace yourself or you'll peak too early.",
    "Good grief, {name}, save some for the second round!",
    "That is a very experienced grip. No further questions.",
    "Oi oi! {name}'s going at it like the last Tube home.",
    "Mind out, {name}, there are children present. Probably.",
    "What a technique! Firm, fast, and frankly a bit alarming.",
  ],
  leading: [
    "{name}'s out in front and loving every inch of it.",
    "{name} is on top! Try not to look so smug about it.",
    "First place, {name}! Don't finish too early now.",
    "{name} leads! Fast hands, faster cat.",
    "Look at {name}, coming first. Typical.",
    "{name} is out front like a hire bike on the pavement.",
    "{name}'s in the lead. All in the wrist, apparently.",
  ],
  last: [
    "{name} is bringing up the rear. Again.",
    "Dead last, {name}. It's not the size of the cat, it's how you shake it.",
    "{name}'s at the back. Performance issues happen to everyone.",
    "Last place, {name}! Even the rail replacement bus is ahead.",
    "{name}'s so far behind they're in Zone 6.",
    "{name}, you're coming last. Nobody enjoys hearing that.",
    "At the back, {name}. Have you tried using both hands?",
  ],
  overtake: [
    "{name} slips past from behind! Cheeky.",
    "Ooh, {name}'s squeezed through a tight gap there!",
    "{name} takes them on the inside. Smooth.",
    "What a move! {name} went straight up the middle.",
    "{name} overtakes! Somebody's found their rhythm.",
    "Here comes {name}, pushing through like it's Oxford Circus at six.",
  ],
  round_start: [
    "Phones out, wrists ready. Shake it like you mean it!",
    "Right, grab it firmly and give it everything!",
    "And they're off! Loosen up those wrists, London!",
    "Round {round}! Firm grip, no slacking, {name}.",
    "Here we go! Give it a good hard shake, {name}!",
  ],
  look: [
    "Freeze! Hands where I can see them, {name}.",
    "Stop! Hold it right there. Nobody jiggle.",
    "And stop! Catch your breath, {name}, you look flushed.",
    "Freeze! Stiff as a guardsman, please.",
    "Stop shaking! Yes, {name}, even you.",
  ],
  finish_win: [
    "{name} wins! Finished first and proud of it, for once.",
    "{name} takes it! That wrist deserves a rest and a cuppa.",
    "Champion! {name} shook it harder than anyone in London.",
    "{name} wins! All that practice finally paid off.",
    "Victory for {name}! Somebody get that wrist an ice pack.",
  ],
  finish_lose: [
    "It's over, {name}. It happens to everyone. Apparently.",
    "Unlucky, {name}. Lots of enthusiasm, very little stamina.",
    "Not your day, {name}. Lovely effort, shame about the wrist.",
    "Beaten, {name}! Back to the Pret queue with you.",
    "{name} loses! More delays than the Northern line, and less to show for it.",
  ],
};

const MIN_GAP_MS = 2500;
const REMOTE_TIMEOUT_MS = 2500;
const LOOK_TIMEOUT_MS = 1000;
const REMOTE_HARD_TIMEOUT_MS = 8000;
const STASH_TTL_MS = 20000;
const PRIORITY = new Set<CommentatorEvent>(["round_start", "look", "finish_win", "finish_lose", "overtake"]);
const INTERRUPT = new Set<CommentatorEvent>(["look", "finish_win", "finish_lose"]);
const LOW = new Set<CommentatorEvent>(["shake_slow", "shake_fast"]);
const STYLE =
  "Heckle the player ({you}) about how they are shaking their phone. Cheeky British double-meaning, " +
  "innuendo-lite, PG-13, never explicit, never about real people.";
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

type Clip = Omit<Caption, "id"> & { url?: string; at: number; any?: boolean };

export function pickEvent(
  shakeRate: number,
  rank: number,
  prevRank: number | null | undefined,
  total: number,
): CommentatorEvent {
  const isLast = total > 1 && rank >= total;
  if (prevRank != null && rank !== prevRank) {
    if (rank === 1) return "leading";
    if (isLast) return "last";
    if (rank < prevRank) return "overtake";
  }
  if (shakeRate < 2) return "shake_slow";
  if (shakeRate > 5) return "shake_fast";
  if (rank === 1 && total > 1) return "leading";
  if (isLast) return "last";
  return shakeRate < 3.5 ? "shake_slow" : "shake_fast";
}

export class Commentator {
  private listeners = new Set<(c: Caption | null) => void>();
  private current: Caption | null = null;
  private captionId = 0;
  private captionTimer: ReturnType<typeof setTimeout> | undefined;
  private recent: string[] = [];
  private lastAt = 0;
  private busy = false;
  private ticket = 0;
  private el: HTMLAudioElement | null = null;
  private stash: Clip[] = [];
  private inflight = new Set<CommentatorEvent>();
  private remoteOffUntil = 0;
  private safety: ReturnType<typeof setTimeout> | undefined;
  private queued: { event: CommentatorEvent; ctx: CommentatorContext } | null = null;
  private gapTimer: ReturnType<typeof setTimeout> | undefined;

  unlock() {
    if (typeof window === "undefined") return;
    try {
      if (!this.el) {
        this.el = new Audio(SILENCE);
        void this.el.play().catch(() => {});
      }
      const s = window.speechSynthesis;
      s?.getVoices();
      s?.speak(new SpeechSynthesisUtterance(""));
    } catch {}
  }

  onCaption(cb: (c: Caption | null) => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  getCaption = () => this.current;

  subscribe = (cb: () => void) => this.onCaption(cb);

  private show(c: Caption | null) {
    clearTimeout(this.captionTimer);
    this.current = c;
    this.listeners.forEach((cb) => cb(c));
    if (c) this.captionTimer = setTimeout(() => this.show(null), Math.max(3200, c.text.length * 75));
  }

  say(event: CommentatorEvent, ctx: CommentatorContext = {}): boolean {
    if (typeof window === "undefined") return false;
    if (INTERRUPT.has(event)) {
      this.stop();
      if (event !== "look") stopAllSound();
    } else if (this.busy || Date.now() - this.lastAt < MIN_GAP_MS) {
      if (LOW.has(event)) return false;
      this.queued = { event, ctx };
      this.schedule();
      return true;
    }
    this.start(event, ctx);
    return true;
  }

  private schedule() {
    clearTimeout(this.gapTimer);
    if (this.busy || !this.queued) return;
    this.gapTimer = setTimeout(() => {
      const q = this.queued;
      this.queued = null;
      if (q && !this.busy) this.start(q.event, q.ctx);
      else if (q) this.queued = q;
    }, Math.max(0, MIN_GAP_MS - (Date.now() - this.lastAt)));
  }

  private start(event: CommentatorEvent, ctx: CommentatorContext) {
    clearTimeout(this.gapTimer);
    this.lastAt = Date.now();
    this.busy = true;
    const ticket = ++this.ticket;
    void this.resolve(event, ctx).then((clip) => {
      if (ticket === this.ticket) this.play(clip, ticket);
      else if (clip.url) this.keep(clip);
    });
  }

  prefetch(event: CommentatorEvent, ctx: CommentatorContext = {}) {
    if (typeof window === "undefined" || this.inflight.has(event) || !this.remoteOk()) return;
    if (this.stash.some((c) => c.event === event && this.fresh(c))) return;
    this.inflight.add(event);
    void this.fetchRemote(event, ctx).then((clip) => {
      this.inflight.delete(event);
      if (clip?.url) this.keep({ ...clip, any: !PRIORITY.has(event) });
    });
  }

  stop() {
    this.ticket++;
    this.busy = false;
    this.queued = null;
    clearTimeout(this.safety);
    clearTimeout(this.gapTimer);
    this.halt();
    setDucked(false);
  }

  private halt() {
    try {
      if (this.el) {
        this.el.onended = null;
        this.el.onerror = null;
        this.el.pause();
      }
      window.speechSynthesis?.cancel();
    } catch {}
  }

  private remoteOk() {
    return !!SUPABASE_URL && !!SUPABASE_ANON_KEY && Date.now() > this.remoteOffUntil;
  }

  private fresh(c: Clip): boolean {
    return Date.now() - c.at < STASH_TTL_MS;
  }

  private keep(clip: Clip) {
    this.stash.push({ ...clip, at: Date.now() });
    while (this.stash.length > 4) this.drop(this.stash.shift());
  }

  private drop(clip?: Clip) {
    if (clip?.url) URL.revokeObjectURL(clip.url);
  }

  private take(event: CommentatorEvent): Clip | null {
    this.stash.filter((c) => !this.fresh(c)).forEach((c) => this.drop(c));
    this.stash = this.stash.filter((c) => this.fresh(c));
    let i = this.stash.findIndex((c) => c.event === event);
    if (i < 0 && !PRIORITY.has(event)) i = this.stash.findIndex((c) => c.any);
    return i < 0 ? null : this.stash.splice(i, 1)[0];
  }

  private local(event: CommentatorEvent, ctx: CommentatorContext): Clip {
    const all = COMMENTATOR_LINES[event];
    const fresh = all.filter((l) => !this.recent.includes(l));
    const pool = fresh.length ? fresh : all;
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.recent.push(line);
    if (this.recent.length > 12) this.recent.shift();
    const text = line.replaceAll("{name}", ctx.you || "mate").replaceAll("{round}", String(ctx.round ?? 1));
    return { text, event, source: "local", at: Date.now() };
  }

  private async resolve(event: CommentatorEvent, ctx: CommentatorContext): Promise<Clip> {
    const ready = this.take(event);
    if (ready) return ready;
    if (!this.remoteOk()) return this.local(event, ctx);
    const remote = this.fetchRemote(event, ctx);
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), event === "look" ? LOOK_TIMEOUT_MS : REMOTE_TIMEOUT_MS));
    const winner = await Promise.race([remote, timeout]);
    if (winner) return winner;
    void remote.then((late) => {
      if (late?.url) this.keep(late);
    });
    return this.local(event, ctx);
  }

  private async fetchRemote(event: CommentatorEvent, ctx: CommentatorContext): Promise<Clip | null> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REMOTE_HARD_TIMEOUT_MS);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/roast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          context: {
            event,
            you: ctx.you,
            leader: ctx.leader,
            last: ctx.last,
            players: ctx.players,
            round: ctx.round,
            shakeRate: ctx.shakeRate != null ? Math.round(ctx.shakeRate * 10) / 10 : undefined,
            style: STYLE.replace("{you}", ctx.you || "the player"),
          },
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        this.remoteOffUntil = Date.now() + (res.status === 404 ? 3600000 : 15000);
        return null;
      }
      if ((res.headers.get("content-type") ?? "").includes("audio/mpeg")) {
        const blob = await res.blob();
        let text = "";
        try {
          text = decodeURIComponent(res.headers.get("x-roast-text") ?? "");
        } catch {}
        text ||= this.local(event, ctx).text;
        return { text, url: URL.createObjectURL(blob), event, source: "ai", at: Date.now() };
      }
      const data = (await res.json()) as { text?: string };
      return data.text ? { text: data.text, event, source: "ai", at: Date.now() } : null;
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) this.remoteOffUntil = Date.now() + 15000;
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private play(clip: Clip, ticket: number) {
    let finished = false;
    const done = () => {
      if (finished || ticket !== this.ticket) return;
      finished = true;
      clearTimeout(this.safety);
      this.halt();
      if (clip.url) URL.revokeObjectURL(clip.url);
      this.busy = false;
      this.lastAt = Date.now();
      setDucked(false);
      this.schedule();
    };
    this.halt();
    clearTimeout(this.safety);
    this.safety = setTimeout(done, 15000);
    this.show({ text: clip.text, event: clip.event, source: clip.source, id: ++this.captionId });
    if (isMuted()) return void (this.safety = setTimeout(done, Math.max(1500, clip.text.length * 60)));
    setDucked(true);
    let fellBack = false;
    const speakInstead = () => {
      if (fellBack || finished) return;
      fellBack = true;
      this.halt();
      this.speak(clip.text, ticket, done);
    };
    if (!clip.url) return speakInstead();
    const url = clip.url;
    try {
      const a = (this.el ??= new Audio());
      a.onended = done;
      a.onerror = speakInstead;
      a.volume = 1;
      a.src = url;
      void a.play().catch((e) => {
        if (ticket === this.ticket && !(e instanceof DOMException && e.name === "AbortError")) speakInstead();
      });
    } catch {
      speakInstead();
    }
  }

  private speak(text: string, ticket: number, done: () => void) {
    if (ticket !== this.ticket) return;
    const s = window.speechSynthesis;
    if (!s) return void setTimeout(done, 1500);
    try {
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voices = s.getVoices();
      const voice = voices.find((v) => v.lang === "en-GB") ?? voices.find((v) => v.lang.startsWith("en"));
      if (voice) u.voice = voice;
      u.lang = "en-GB";
      u.rate = 1.15;
      u.pitch = 1.1;
      u.onend = done;
      u.onerror = done;
      s.speak(u);
    } catch {
      done();
    }
  }
}

let instance: Commentator | null = null;

export function getCommentator(): Commentator {
  return (instance ??= new Commentator());
}

export function useCommentator(): Commentator {
  return getCommentator();
}
