"use client";

import { getCommentator } from "./commentator";
import { isMuted } from "./sound";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase";
import { pickJoke, type JokeEvent } from "./jokes";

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

const JOKE_EVENT: Record<RoastEvent, JokeEvent> = {
  start: "start",
  last: "last_place",
  lead: "leading",
  caught: "look_caught",
  look: "look_caught",
  idle: "idle",
  mid: "shake_slow",
  win: "finish_win",
  lose: "finish_lose",
};

let remoteDisabled = false;

export function localRoast(c: RoastContext): Roast {
  const text = pickJoke(JOKE_EVENT[c.event], { name: c.nickname || "Mystery racer", leader: c.leader, last: c.last, round: c.round });
  return { text, source: "local" };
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
