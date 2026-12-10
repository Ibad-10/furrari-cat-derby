"use client";

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let ducked = false;
let muted: boolean | null = null;
const lastPlayed = new Map<string, number>();
const MUTE_KEY = "furrari-muted";
const BG_VOL = 1;
const DUCK_VOL = 0.15;
const FADE_S = 0.2;
const SFX_MAX = 0.4;
const SFX_GAP_MS = 150;
const muteListeners = new Set<() => void>();

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    bus = ctx.createGain();
    bus.gain.value = isMuted() ? 0 : ducked ? DUCK_VOL : BG_VOL;
    bus.connect(ctx.destination);
  }
  return ctx;
}

function target() {
  return isMuted() ? 0 : ducked ? DUCK_VOL : BG_VOL;
}

function fadeBus() {
  if (!ctx || !bus) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(bus.gain.value, t);
  bus.gain.linearRampToValueAtTime(target(), t + FADE_S);
}

export function setDucked(on: boolean) {
  if (ducked === on) return;
  ducked = on;
  fadeBus();
}

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = typeof window !== "undefined" && window.localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(on: boolean) {
  muted = on;
  try {
    window.localStorage.setItem(MUTE_KEY, on ? "1" : "0");
  } catch {}
  fadeBus();
  muteListeners.forEach((cb) => cb());
}

export function onMuteChange(cb: () => void) {
  muteListeners.add(cb);
  return () => {
    muteListeners.delete(cb);
  };
}

export function stopAllSound() {
  if (!ctx || !bus) return;
  bus.disconnect();
  bus = ctx.createGain();
  bus.gain.value = target();
  bus.connect(ctx.destination);
}

function once(name: string): boolean {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - (lastPlayed.get(name) ?? -Infinity) < SFX_GAP_MS) return false;
  lastPlayed.set(name, now);
  return true;
}

export function unlockAudio() {
  const c = ac();
  if (!c) return;
  if (c.state === "suspended") void c.resume();
  const b = c.createBuffer(1, 1, 22050);
  const s = c.createBufferSource();
  s.buffer = b;
  s.connect(c.destination);
  s.start(0);
  try {
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
  } catch {}
}

function tone(freq: number, dur: number, type: OscillatorType = "square", vol = 0.08, delay = 0, slideTo?: number) {
  const c = ac();
  if (!c || !bus || isMuted()) return;
  vol = Math.min(vol, SFX_MAX);
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  tick(speed = 0) {
    if (!once("tick")) return;
    tone(600 + Math.min(speed, 6) * 90 + Math.random() * 60, 0.05, "square", 0.06);
  },
  alarm() {
    if (!once("alarm")) return;
    for (let i = 0; i < 3; i++) {
      tone(988, 0.14, "sawtooth", 0.07, i * 0.32);
      tone(740, 0.14, "sawtooth", 0.07, i * 0.32 + 0.16);
    }
  },
  count() {
    if (!once("count")) return;
    tone(440, 0.18, "square", 0.1);
  },
  go() {
    if (!once("go")) return;
    tone(880, 0.4, "square", 0.1, 0, 1320);
  },
  look() {
    if (!once("look")) return;
    tone(1200, 0.12, "triangle", 0.12);
    tone(1200, 0.25, "triangle", 0.12, 0.15);
  },
  caught() {
    if (!once("caught")) return;
    tone(220, 0.3, "sawtooth", 0.1, 0, 90);
  },
  win() {
    if (!once("win")) return;
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, "square", 0.09, i * 0.13));
  },
  lose() {
    if (!once("lose")) return;
    [392, 370, 349, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.1, i * 0.3));
  },
};

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}
