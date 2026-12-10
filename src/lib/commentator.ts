"use client";

import { isMuted, setDucked, stopAllSound } from "./sound";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";
import { pickJoke, type JokeEvent } from "./jokes";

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

const JOKE_EVENT: Record<CommentatorEvent, JokeEvent> = {
  shake_slow: "shake_slow",
  shake_fast: "shake_fast",
  leading: "leading",
  last: "last_place",
  overtake: "overtake",
  round_start: "round",
  look: "look_caught",
  finish_win: "finish_win",
  finish_lose: "finish_lose",
};

function words(t: string): string[] {
  return t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
}

function similar(a: string, b: string): boolean {
  const wa = new Set(words(a));
  const wb = new Set(words(b));
  if (!wa.size || !wb.size) return a === b;
  let common = 0;
  wa.forEach((w) => wb.has(w) && common++);
  return common / Math.min(wa.size, wb.size) >= 0.75;
}

const MIN_GAP_MS = 4000;
const HECKLE_GAP_MS = 8000;
const REMOTE_TIMEOUT_MS = 2500;
const LOOK_TIMEOUT_MS = 1000;
const REMOTE_HARD_TIMEOUT_MS = 8000;
const STASH_TTL_MS = 20000;
const PRIORITY = new Set<CommentatorEvent>(["round_start", "look", "finish_win", "finish_lose", "overtake"]);
const INTERRUPT = new Set<CommentatorEvent>(["finish_win", "finish_lose"]);
const LOW = new Set<CommentatorEvent>(["shake_slow", "shake_fast"]);
const STYLE =
  "Heckle the player ({you}) about how they are shaking their phone. Cheeky British double-meaning, " +
  "innuendo-lite, PG-13, never explicit, never about real people.";
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

const BACKUP: JokeEvent[] = ["shake_slow", "shake_fast", "overtake", "leading", "last_place", "look_caught"];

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
  private doneAt = 0;
  private speaking = false;
  private busy = false;
  private ticket = 0;
  private el: HTMLAudioElement | null = null;
  private stash: Clip[] = [];
  private inflight = new Set<CommentatorEvent>();
  private remoteOffUntil = 0;
  private safety: ReturnType<typeof setTimeout> | undefined;
  private queued: { event: CommentatorEvent; ctx: CommentatorContext } | null = null;
  private gapTimer: ReturnType<typeof setTimeout> | undefined;
  private holdUntil = 0;
  private holdTimer: ReturnType<typeof setTimeout> | undefined;
  private spoken = new Set<string>();
  private lastHeckleAt = 0;
  log: { t: number; kind: string; text: string }[] = [];

  isBusy() {
    return this.speaking;
  }

  hasPending() {
    return !!this.queued;
  }

  holdFor(ms: number, cut = false) {
    const q = this.queued;
    if (cut) this.stop();
    else clearTimeout(this.gapTimer);
    this.queued = q;
    this.holdUntil = Date.now() + ms;
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => this.release(), ms);
  }

  release() {
    clearTimeout(this.holdTimer);
    if (!this.holdUntil) return;
    this.holdUntil = 0;
    if (!this.busy) setDucked(false);
    this.schedule();
  }

  private held() {
    return Date.now() < this.holdUntil;
  }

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
    if (LOW.has(event) && Date.now() - this.lastHeckleAt < HECKLE_GAP_MS) return false;
    if (this.held()) {
      if (!LOW.has(event) || !this.queued || LOW.has(this.queued.event)) this.queued = { event, ctx };
      return true;
    }
    if (INTERRUPT.has(event)) {
      this.stop();
      if (event !== "look") stopAllSound();
    } else if (this.busy || Date.now() - this.doneAt < MIN_GAP_MS - REMOTE_TIMEOUT_MS) {
      if (LOW.has(event) && this.queued && !LOW.has(this.queued.event)) return false;
      this.queued = { event, ctx };
      this.schedule();
      return true;
    }
    this.start(event, ctx);
    return true;
  }

  private schedule() {
    clearTimeout(this.gapTimer);
    if (this.busy || !this.queued || this.held()) return;
    const q0 = this.queued;
    const gap = INTERRUPT.has(q0.event) ? 0 : Math.max(0, MIN_GAP_MS - REMOTE_TIMEOUT_MS - (Date.now() - this.doneAt));
    this.gapTimer = setTimeout(() => {
      const q = this.queued;
      this.queued = null;
      if (q && !this.busy && !this.held()) this.start(q.event, q.ctx);
      else if (q) this.queued = q;
    }, gap);
  }

  private start(event: CommentatorEvent, ctx: CommentatorContext) {
    clearTimeout(this.gapTimer);
    this.lastAt = Date.now();
    this.busy = true;
    const ticket = ++this.ticket;
    void this.resolve(event, ctx).then((clip) => {
      if (ticket !== this.ticket) return void (clip.url && this.keep(clip));
      const go = () => {
        if (ticket !== this.ticket) return void (clip.url && this.keep(clip));
        const wait = INTERRUPT.has(event) ? 0 : Math.max(this.doneAt + MIN_GAP_MS, this.holdUntil) - Date.now();
        if (wait > 0) setTimeout(go, wait);
        else this.play(clip, ticket);
      };
      go();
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

  onStop: (() => void) | null = null;

  stop() {
    this.onStop?.();
    this.ticket++;
    this.busy = false;
    this.speaking = false;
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
    const joke = event === "round_start" && (ctx.round ?? 1) <= 1 ? "start" : JOKE_EVENT[event];
    const jctx = { name: ctx.you, leader: ctx.leader, last: ctx.last, round: ctx.round };
    let text = pickJoke(joke, jctx);
    for (let i = 0; i < 12 && (this.spoken.has(text) || this.isRepeat(text)); i++) text = pickJoke(joke, jctx);
    for (let i = 0; i < 40 && this.spoken.has(text); i++) text = pickJoke(BACKUP[i % BACKUP.length], jctx);
    return { text, event, source: "local", at: Date.now() };
  }

  private isRepeat(text: string): boolean {
    return this.recent.some((r) => similar(r, text));
  }

  private remember(text: string) {
    this.recent.push(text);
    while (this.recent.length > 15) this.recent.shift();
  }

  private async resolve(event: CommentatorEvent, ctx: CommentatorContext): Promise<Clip> {
    const clip = await this.resolveRaw(event, ctx);
    if (!this.spoken.has(clip.text) && (clip.source !== "ai" || !this.isRepeat(clip.text))) return clip;
    this.drop(clip);
    return this.local(event, ctx);
  }

  private async resolveRaw(event: CommentatorEvent, ctx: CommentatorContext): Promise<Clip> {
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
      this.speaking = false;
      this.lastAt = this.doneAt = Date.now();
      setDucked(false);
      this.schedule();
    };
    this.halt();
    clearTimeout(this.safety);
    this.safety = setTimeout(done, 15000);
    if (this.spoken.has(clip.text)) {
      clearTimeout(this.safety);
      this.busy = false;
      this.schedule();
      return;
    }
    this.spoken.add(clip.text);
    this.speaking = true;
    if (LOW.has(clip.event)) this.lastHeckleAt = Date.now();
    this.log.push({ t: Date.now(), kind: clip.event, text: clip.text });
    this.remember(clip.text);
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
