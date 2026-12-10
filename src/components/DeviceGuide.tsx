"use client";

import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { detectDevice, MOTION_DENIED_EVENT, wasMotionDenied, type DeviceInfo } from "@/lib/device";

export default function DeviceGuide({ className = "" }: { className?: string }) {
  const [info, setInfo] = useState<DeviceInfo | null>(null);
  const [url, setUrl] = useState("");
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setInfo(detectDevice());
    setUrl(window.location.href);
    setDenied(wasMotionDenied());
    /* eslint-enable react-hooks/set-state-in-effect */
    const onDenied = () => setDenied(true);
    window.addEventListener(MOTION_DENIED_EVENT, onDenied);
    return () => window.removeEventListener(MOTION_DENIED_EVENT, onDenied);
  }, []);

  if (!info) return null;
  const small = { fontSize: 9, lineHeight: "16px", opacity: 0.8, marginTop: 6 } as const;

  return (
    <div
      className={`pixel-card relative ${className}`}
      style={{ padding: 12, color: "#fff", fontSize: 10, lineHeight: "18px", textAlign: "left", maxWidth: 360 }}
    >
      {info.kind === "ios" && (
        <>
          <p>📱 iPhone detected: tap ENABLE SHAKE, then Allow Motion. Hold tight, shake up &amp; down!</p>
          {(!info.secure || info.inAppBrowser) && (
            <p style={small}>Motion needs Safari over HTTPS. Open this page in Safari if shaking doesn&apos;t work.</p>
          )}
        </>
      )}
      {info.kind === "android" && <p>🤖 Android detected: just shake! Tip: hold phone firmly, short sharp shakes.</p>}
      {info.kind === "desktop" && (
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <p style={{ flex: 1 }}>💻 Laptop detected: mash SPACE (or ← →), or scan the QR to play on your phone.</p>
          {url && (
            <div style={{ background: "#fff", padding: 4, border: "3px solid #000", flexShrink: 0 }}>
              <QRCode value={url} size={72} />
            </div>
          )}
        </div>
      )}
      {(denied || (info.kind !== "desktop" && !info.hasMotion)) && (
        <p style={{ ...small, color: "#ffd200", opacity: 1 }}>Motion blocked. Tap the big button instead!</p>
      )}
    </div>
  );
}
