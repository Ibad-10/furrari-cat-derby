"use client";

import { useEffect, useRef, useState } from "react";

const KEY = "furrari-home-song";

export default function HomeSong() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(true);

  useEffect(() => {
    const a = new Audio("/music/meow-sad.mp3");
    a.loop = true;
    a.volume = 0.35;
    audio.current = a;
    const enabled = localStorage.getItem(KEY) !== "off";
    setOn(enabled);
    const start = () => {
      if (localStorage.getItem(KEY) !== "off") a.play().catch(() => {});
    };
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, start, { once: true }));
    return () => {
      events.forEach((e) => window.removeEventListener(e, start));
      a.pause();
      a.src = "";
      audio.current = null;
    };
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    localStorage.setItem(KEY, next ? "on" : "off");
    const a = audio.current;
    if (!a) return;
    if (next) a.play().catch(() => {});
    else a.pause();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className="fixed top-2 right-2 z-50 px-2 py-1 text-[8px] pixel-title bg-[#0b0d2a]/80 border border-[#ffd200] text-[#ffd200] rounded"
    >
      🎵 MEOW SONG {on ? "ON" : "OFF"}
    </button>
  );
}
