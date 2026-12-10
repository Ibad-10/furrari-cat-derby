"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getCommentator } from "@/lib/commentator";
import { isMuted, onMuteChange, setMuted, stopAllSound } from "@/lib/sound";

const CSS = `
@keyframes commentator-in {
  0% { transform: translateY(140%) scale(0.8); opacity: 0; }
  60% { transform: translateY(-6px) scale(1.04); opacity: 1; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}
@keyframes commentator-wobble {
  50% { transform: rotate(-8deg) translateY(-2px); }
}
.commentator-caption {
  position: fixed;
  bottom: max(64px, calc(env(safe-area-inset-bottom) + 58px));
  left: 50%;
  z-index: 60;
  width: min(92vw, 460px);
  margin-left: calc(min(92vw, 460px) / -2);
  display: flex;
  align-items: flex-start;
  gap: 12px;
  pointer-events: none;
  animation: commentator-in 0.35s steps(6) both;
}
.commentator-avatar {
  flex: none;
  padding: 6px 4px;
  font-size: 18px;
  line-height: 1;
  white-space: nowrap;
  background: #ffd200;
  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000;
  font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
  animation: commentator-wobble 0.5s steps(2) infinite;
}
.commentator-bubble {
  position: relative;
  flex: 1;
  margin: 0;
  padding: 8px 10px;
  background: #fff;
  color: #111;
  font-size: 10px;
  line-height: 1.6;
  text-align: left;
  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000, 4px 8px 0 rgba(0, 0, 0, 0.35);
}
.commentator-bubble::before {
  content: "";
  position: absolute;
  left: -8px;
  top: 8px;
  width: 4px;
  height: 8px;
  background: #fff;
  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000;
}
.commentator-live {
  display: inline-block;
  margin-right: 6px;
  padding: 1px 4px;
  background: #dc241f;
  color: #fff;
  font-size: 8px;
}
.commentator-mute {
  position: fixed;
  right: max(10px, env(safe-area-inset-right));
  bottom: max(10px, env(safe-area-inset-bottom));
  z-index: 61;
  width: 40px;
  height: 40px;
  font-size: 18px;
  line-height: 1;
  background: #fff;
  border: 0;
  box-shadow: 0 -4px 0 #000, 0 4px 0 #000, -4px 0 0 #000, 4px 0 0 #000;
  font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif;
  cursor: pointer;
}
@media (max-width: 767px) {
  .race-bg .tap-btn {
    width: calc(100% - 56px - env(safe-area-inset-right));
  }
  .race-bg .commentator-mute {
    bottom: 32px;
    right: max(12px, env(safe-area-inset-right));
  }
  .race-bg .commentator-caption {
    bottom: calc(126px + env(safe-area-inset-bottom));
  }
}
`;

const none = () => null;
const unmuted = () => false;

let mounted = 0;

export default function CommentatorCaption() {
  const commentator = getCommentator();
  const caption = useSyncExternalStore(commentator.subscribe, commentator.getCaption, none);
  const muted = useSyncExternalStore(onMuteChange, isMuted, unmuted);

  useEffect(() => {
    mounted++;
    return () => {
      mounted--;
      setTimeout(() => {
        if (mounted) return;
        commentator.stop();
        stopAllSound();
      }, 0);
    };
  }, [commentator]);

  const toggleMute = () => {
    const next = !muted;
    if (next) {
      commentator.stop();
      stopAllSound();
    }
    setMuted(next);
  };

  return (
    <>
      <style>{CSS}</style>
      <button
        type="button"
        className="commentator-mute"
        onClick={toggleMute}
        aria-label={muted ? "Unmute sound" : "Mute sound"}
        aria-pressed={muted}
      >
        {muted ? "🔇" : "🔊"}
      </button>
      {caption && (
        <div key={caption.id} className="commentator-caption" role="status" aria-live="polite">
          <span className="commentator-avatar" aria-hidden>
            🎙️😼
          </span>
          <p className="commentator-bubble">
            {caption.source === "ai" && <span className="commentator-live">LIVE</span>}
            {caption.text}
          </p>
        </div>
      )}
    </>
  );
}
