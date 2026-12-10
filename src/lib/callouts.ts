"use client";

import { getCommentator } from "./commentator";
import { isMuted, setDucked } from "./sound";

export type CalloutName = "go" | "shake" | "look" | "round" | "finish" | "win";

const NAMES: CalloutName[] = ["go", "shake", "look", "round", "finish", "win"];
const MAX_MS = 4500;
const clips = new Map<CalloutName, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;
let token = 0;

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

export function playCallout(name: CalloutName, then?: () => void) {
  if (typeof window === "undefined") return;
  preloadCallouts();
  stopCallout();
  const commentator = getCommentator();
  if (isMuted()) return void then?.();
  const a = clips.get(name);
  if (!a) return;
  const mine = ++token;
  const ms = a.duration && isFinite(a.duration) ? a.duration * 1000 + 200 : MAX_MS;
  commentator.holdFor(Math.min(MAX_MS, ms));
  setDucked(true);
  current = a;
  const done = () => {
    if (mine !== token) return;
    current = null;
    a.onended = null;
    if (then) then();
    else commentator.release();
  };
  a.onended = done;
  a.currentTime = 0;
  a.volume = 1;
  void a.play().catch(done);
}
