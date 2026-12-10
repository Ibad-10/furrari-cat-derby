"use client";

import { getCommentator } from "./commentator";
import { isMuted } from "./sound";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";

export type RoastEvent = "start" | "last" | "lead" | "caught" | "idle" | "look" | "win" | "lose" | "mid";

export type RoastContext = {
  event: RoastEvent;
  nickname: string;
  catName: string;
  position: number;
  speed: number;
  totalShakes: number;
  leader?: string;
  last?: string;
  round?: number;
};

export type Roast = { text: string; audioUrl?: string; source: "local" | "remote" };

const LINES: Record<RoastEvent | "any", string[]> = {
  any: [
    "{cat} is moving slower than the Northern line on a Sunday.",
    "{cat} updates slower than Windows.",
    "That pace has the energy of a Southern Rail strike day.",
    "{name}, my nan on a Boris bike is overtaking you.",
    "This is the most effort anyone has made in London since the Elizabeth line opened.",
    "{cat} is buffering like a TfL app at Bank station.",
    "Running like it's mind the gap, but the gap is the whole race.",
    "That cat has the urgency of a Pret queue at 4pm.",
    "{name} shakes like they're waiting for a 'replies all' to load.",
    "Faster than a London rent increase? Not even close.",
    "{cat} is running on Internet Explorer.",
    "Somebody check if {cat} needs a firmware update.",
    "This race has more lag than a Teams call on hotel wifi.",
    "{cat} is sprinting like it's last orders at the pub.",
    "Speed of a Jira ticket marked 'low priority'.",
  ],
  start: [
    "And they're off! Like a Victoria line train with a working signal!",
    "Go go go! Shake like your Oyster card just got declined!",
  ],
  last: [
    "Dead last. {cat} is taking the scenic route via Croydon.",
    "{name} is so far back they're technically in Zone 6.",
    "Last place. Even the Northern Line Cat is laughing.",
    "{cat} is slower than a hotfix that needs three approvals.",
  ],
  lead: [
    "{cat} takes the lead! Faster than surge pricing on New Year's Eve!",
    "{name} is in first! Ship it to production!",
    "Look at {cat} go! Faster than a London pigeon spotting chips.",
  ],
  caught: [
    "Caught moving! {cat} got flagged by a ticket inspector.",
    "Freeze means freeze, {name}! This isn't a fire drill.",
  ],
  idle: [
    "{name}, are you shaking or just thinking about it?",
    "Hello? {cat} went on a tea break.",
  ],
  look: ["Freeze! Act natural, like a commuter avoiding eye contact."],
  mid: ["Stuck in the middle, like the Circle line. Going nowhere, eventually."],
  win: [
    "{name} wins! Somebody alert the BBC!",
    "{cat} is champion of London. Rent is still due, though.",
  ],
  lose: [
    "{cat} finished like a cancelled Southeastern train. Maybe next time.",
    "Better luck next time. Have you tried turning your cat off and on again?",
  ],
};

let remoteDisabled = false;
const recent: string[] = [];

function fill(t: string, c: RoastContext) {
  return t.replaceAll("{cat}", c.catName).replaceAll("{name}", c.nickname || "Mystery racer");
}

export function localRoast(c: RoastContext): Roast {
  const pool = [...LINES[c.event], ...(Math.random() < 0.4 ? LINES.any : [])].filter((l) => !recent.includes(l));
  const options = pool.length ? pool : LINES.any;
  const line = options[Math.floor(Math.random() * options.length)];
  recent.push(line);
  if (recent.length > 8) recent.shift();
  return { text: fill(line, c), source: "local" };
}

export async function getRoast(c: RoastContext): Promise<Roast> {
  if (remoteDisabled || !SUPABASE_URL || !SUPABASE_ANON_KEY) return localRoast(c);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/roast`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
        Accept: "application/json",
      },
      body: JSON.stringify({
        context: {
          event: c.event,
          you: c.nickname,
          yourCat: c.catName,
          position: c.position,
          players: 4,
          leader: c.leader,
          last: c.last,
          round: c.round,
          shakeRate: c.speed,
        },
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      if (res.status === 404) remoteDisabled = true;
      return localRoast(c);
    }
    const type = res.headers.get("content-type") ?? "";
    if (type.includes("audio/mpeg")) {
      const blob = await res.blob();
      const text = decodeURIComponent(res.headers.get("x-roast-text") ?? "") || localRoast(c).text;
      return { text, audioUrl: URL.createObjectURL(blob), source: "remote" };
    }
    const data = (await res.json()) as { text?: string; roast?: string; audioBase64?: string };
    const text = data.text ?? data.roast;
    if (!text) return localRoast(c);
    return { text, audioUrl: data.audioBase64 ? `data:audio/mpeg;base64,${data.audioBase64}` : undefined, source: "remote" };
  } catch (e) {
    if (!(e instanceof DOMException && e.name === "AbortError")) remoteDisabled = true;
    return localRoast(c);
  } finally {
    clearTimeout(timer);
  }
}

let currentAudio: HTMLAudioElement | null = null;

export function playRoast(r: Roast) {
  if (typeof window === "undefined" || isMuted()) return;
  getCommentator().stop();
  if (r.audioUrl) {
    currentAudio?.pause();
    currentAudio = new Audio(r.audioUrl);
    void currentAudio.play().catch(() => speak(r.text));
    return;
  }
  speak(r.text);
}

export function speak(text: string) {
  const s = window.speechSynthesis;
  if (!s) return;
  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = s.getVoices().find((v) => v.lang === "en-GB") ?? s.getVoices().find((v) => v.lang.startsWith("en"));
    if (voice) u.voice = voice;
    u.lang = "en-GB";
    u.rate = 1.15;
    u.pitch = 1.1;
    s.speak(u);
  } catch {}
}
