"use client";

import { getCommentator } from "./commentator";
import { isMuted, setDucked } from "./sound";

export type CalloutName = "go" | "shake" | "look" | "round" | "finish" | "win";

const NAMES: CalloutName[] = ["go", "shake", "look", "round", "finish", "win"];
const MAX_MS = 4500;
const clips = new Map<CalloutName, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;
let token = 0;
let lastName = "";
let lastAt = 0;
const CUT = new Set<CalloutName>(NAMES);
export const calloutLog: { t: number; name: CalloutName }[] = [];

export function preloadCallouts() {
  if (typeof window === "undefined") return;
  for (const n of NAMES) {
    if (clips.has(n)) continue;
    const a = new Audio(`/sfx/${n}.mp3`);
    a.preload = "auto";
    a.load();
    clips.set(n, a);
  }
}

export function stopCallout() {
  token++;
  if (current) {
    current.onended = null;
    current.pause();
    current = null;
  }
}

/** With a round, the commentator fills the silence after the callout with a line about that round. */
export function playCallout(name: CalloutName, then?: () => void, round?: number) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (name === lastName && now - lastAt < 2000) return;
  lastName = name;
  lastAt = now;
  preloadCallouts();
  const commentator = getCommentator();
  commentator.onStop ??= stopCallout;
  const cut = CUT.has(name);
  if (isMuted() || (!cut && commentator.isBusy())) return void then?.();
  stopCallout();
  const a = clips.get(name);
  if (!a) return;
  const ms = a.duration && isFinite(a.duration) ? a.duration * 1000 + 200 : MAX_MS;
  commentator.holdFor(Math.min(MAX_MS, ms), cut);
  const mine = ++token;
  calloutLog.push({ t: now, name });
  setDucked(true);
  current = a;
  const done = () => {
    if (mine !== token) return;
    current = null;
    a.onended = null;
    if (then) then();
    else {
      const idle = !commentator.isBusy() && !commentator.hasPending();
      commentator.release();
      if (idle && round) commentator.say(name === "look" ? "look" : "round_start", { round });
    }
  };
  a.onended = done;
  a.currentTime = 0;
  a.volume = 1;
  void a.play().catch(done);
}
