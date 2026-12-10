"use client";

import { markMotionDenied } from "./device";

type DMEWithPermission = typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

export async function requestMotionPermission(): Promise<boolean> {
  if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") return false;
  const DME = DeviceMotionEvent as DMEWithPermission;
  if (typeof DME.requestPermission === "function") {
    try {
      const ok = (await DME.requestPermission()) === "granted";
      if (!ok) markMotionDenied();
      return ok;
    } catch {
      markMotionDenied();
      return false;
    }
  }
  return true;
}

const CALIBRATE_MS = 800;
const MIN_GAP_MS = 1000 / 6;

export function startShakeDetector(onShake: () => void): () => void {
  const samples: number[] = [];
  const t0 = performance.now();
  let threshold = 14;
  let calibrated = false;
  let armed = true;
  let last = 0;

  const handler = (e: DeviceMotionEvent) => {
    const a = e.acceleration;
    let mag: number;
    if (a && a.x != null && a.y != null && a.z != null) mag = Math.hypot(a.x, a.y, a.z);
    else {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null || g.y == null || g.z == null) return;
      mag = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81);
    }
    const now = performance.now();
    if (!calibrated) {
      samples.push(mag);
      if (now - t0 < CALIBRATE_MS) return;
      const mean = samples.reduce((s, v) => s + v, 0) / samples.length;
      const sd = Math.sqrt(samples.reduce((s, v) => s + (v - mean) ** 2, 0) / samples.length);
      threshold = Math.min(22, Math.max(11, mean + 5 * sd));
      calibrated = true;
    }
    if (!armed && mag < threshold * 0.5) armed = true;
    if (armed && mag > threshold && now - last >= MIN_GAP_MS) {
      armed = false;
      last = now;
      onShake();
    }
  };

  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}

export async function requestWakeLock(): Promise<{ release: () => Promise<void> } | null> {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    return (await nav.wakeLock?.request("screen")) ?? null;
  } catch {
    return null;
  }
}
