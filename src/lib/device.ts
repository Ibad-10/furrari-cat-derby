export type DeviceKind = "ios" | "android" | "desktop";

export type DeviceInfo = {
  kind: DeviceKind;
  hasMotion: boolean;
  needsPermission: boolean;
  secure: boolean;
  inAppBrowser: boolean;
};

export const MOTION_DENIED_EVENT = "furrari:motion-denied";

export function detectDevice(): DeviceInfo {
  if (typeof window === "undefined")
    return { kind: "desktop", hasMotion: false, needsPermission: false, secure: true, inAppBrowser: false };
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  const kind: DeviceKind = /iPhone|iPad|iPod/i.test(ua) || iPadOS ? "ios" : /Android/i.test(ua) ? "android" : "desktop";
  const hasMotion = typeof DeviceMotionEvent !== "undefined";
  const needsPermission =
    hasMotion && typeof (DeviceMotionEvent as unknown as { requestPermission?: unknown }).requestPermission === "function";
  return {
    kind,
    hasMotion,
    needsPermission,
    secure: window.isSecureContext,
    inAppBrowser: /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|WhatsApp|CriOS|FxiOS|GSA\//i.test(ua),
  };
}

export function markMotionDenied() {
  try {
    sessionStorage.setItem(MOTION_DENIED_EVENT, "1");
  } catch {}
  window.dispatchEvent(new Event(MOTION_DENIED_EVENT));
}

export function wasMotionDenied(): boolean {
  try {
    return sessionStorage.getItem(MOTION_DENIED_EVENT) === "1";
  } catch {
    return false;
  }
}
