"use client";

import { useEffect, useRef, useState } from "react";

const KEY = "furrari-home-song";

export default function HomeSong() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = new Audio("/music/meow-sad.mp3");
    a.loop = true;
    a.volume = 0.35;
    a.preload = "auto";
    audio.current = a;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener("playing", onPlay);
    a.addEventListener("pause", onPause);
    const enabled = localStorage.getItem(KEY) !== "off";
    setOn(enabled);
    const start = () => {
      if (localStorage.getItem(KEY) !== "off" && a.paused) a.play().catch(() => {});
    };
    if (enabled) a.play().catch(() => {});
    const events = ["pointerdown", "keydown", "touchstart", "click"] as const;
    events.forEach((e) => window.addEventListener(e, start, { once: true, capture: true }));
    return () => {
      events.forEach((e) => window.removeEventListener(e, start, { capture: true }));
      a.removeEventListener("playing", onPlay);
      a.removeEventListener("pause", onPause);
      a.pause();
      a.src = "";
      audio.current = null;
    };
  }, []);

  const toggle = () => {
    const a = audio.current;
    if (on && !playing && a) {
      a.play().catch(() => {});
      return;
    }
    const next = !on;
    setOn(next);
    localStorage.setItem(KEY, next ? "on" : "off");
    if (!a) return;
    if (next) a.play().catch(() => {});
    else a.pause();
  };

  const blocked = on && !playing;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on && playing}
      className={`fixed top-2 right-2 z-50 pixel-title border-2 rounded ${
        blocked
          ? "px-3 py-2 text-[10px] bg-[#e4002b] border-[#ffd200] text-white animate-pulse shadow-[0_0_0_4px_#000]"
          : "px-2 py-1 text-[8px] bg-[#0b0d2a]/80 border-[#ffd200] text-[#ffd200]"
      }`}
    >
      {blocked ? "🔊 TAP FOR MEOW SONG" : `🎵 MEOW SONG ${on ? "ON" : "OFF"}`}
    </button>
  );
}
