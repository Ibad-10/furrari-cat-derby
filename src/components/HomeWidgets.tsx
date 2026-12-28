"use client";

import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { getCat } from "@/lib/cats";
import { fetchLeaderboard, isCatPhotoUrl, type LeaderboardRow } from "@/lib/supabase";

export function ShareQR() {
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(window.location.origin);
  }, []);
  return (
    <div className="flex items-center gap-4">
      <div className="bg-white p-2 shrink-0" style={{ width: 112, height: 112 }}>
        {url && <QRCode value={url} size={96} />}
      </div>
      <p className="text-[10px] leading-5 text-white/80">
        Scan to join the derby. No app. No login. Just vibes and violent shaking.
      </p>
    </div>
  );
}

export function Leaderboard() {
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  useEffect(() => {
    fetchLeaderboard().then(setRows);
  }, []);

  if (rows === null) return <p className="text-[10px] blink">Loading legends...</p>;
  if (rows.length === 0)
    return <p className="text-[10px] leading-5 text-white/70">No champions yet. The throne of London is empty. Go claim it.</p>;

  return (
    <ol className="flex flex-col gap-2">
      {rows.map((r, i) => {
        const cat = getCat(r.cat_id);
        return (
          <li key={`${r.nickname}-${i}`} className="flex items-center gap-2 text-[10px] pb-2 border-b-2 border-dashed border-white/15 last:border-0 last:pb-0">
            <span className="w-7 py-1 text-center text-[8px] border-2 border-black text-black" style={{ background: i === 0 ? "#ffd200" : i === 1 ? "#c0c0c0" : i === 2 ? "#cd7f32" : "#fff" }}>
              {i + 1}
            </span>
            <span
              className="font-emoji flex items-center justify-center shrink-0 overflow-hidden"
              style={{ width: 26, height: 26, borderRadius: "50%", background: cat.body, border: "2px solid #000" }}
            >
              {isCatPhotoUrl(r.cat_image_url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.cat_image_url} alt="" className="w-full h-full object-cover" />
              ) : (
                cat.face
              )}
            </span>
            <span className="flex-1 truncate">{r.nickname}</span>
            <span className="text-[#b6ff3b]">{Number(r.top_speed ?? 0).toFixed(1)}/s</span>
            <span className="w-12 text-right text-[#ffd200]">{r.wins ?? 0}W</span>
          </li>
        );
      })}
    </ol>
  );
}
