"use client";

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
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
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  tick(speed = 0) {
    tone(600 + Math.min(speed, 6) * 90 + Math.random() * 60, 0.05, "square", 0.06);
  },
  alarm() {
    for (let i = 0; i < 3; i++) {
      tone(988, 0.14, "sawtooth", 0.07, i * 0.32);
      tone(740, 0.14, "sawtooth", 0.07, i * 0.32 + 0.16);
    }
  },
  count() {
    tone(440, 0.18, "square", 0.1);
  },
  go() {
    tone(880, 0.4, "square", 0.1, 0, 1320);
  },
  look() {
    tone(1200, 0.12, "triangle", 0.12);
    tone(1200, 0.25, "triangle", 0.12, 0.15);
  },
  caught() {
    tone(220, 0.3, "sawtooth", 0.1, 0, 90);
  },
  win() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, "square", 0.09, i * 0.13));
  },
  lose() {
    [392, 370, 349, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.1, i * 0.3));
  },
};

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}
