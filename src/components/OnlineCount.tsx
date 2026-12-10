"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function OnlineCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const key = Math.random().toString(36).slice(2, 10);
    const ch = sb.channel("lobby", { config: { presence: { key } } });
    ch.on("presence", { event: "sync" }, () => setCount(Object.keys(ch.presenceState()).length)).subscribe(
      (status) => {
        if (status === "SUBSCRIBED") void ch.track({ at: Date.now() });
      },
    );
    return () => {
      void sb.removeChannel(ch);
    };
  }, []);

  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 10px",
        border: "4px solid #000",
        background: "#b6ff3b",
        color: "#000",
        fontFamily: "inherit",
        fontSize: 12,
        boxShadow: "4px 4px 0 #000",
      }}
    >
      🟢 {Math.max(count, 1)} {count === 1 ? "cat" : "cats"} online
    </span>
  );
}
