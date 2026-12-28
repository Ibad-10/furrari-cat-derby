"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PixelCat from "@/components/PixelCat";
import { AnimatedCat } from "@/components/fx";
import { Badge, GameButton, Panel } from "@/components/ui";
import { Stars } from "@/components/LondonSkyline";
import { CATS, type CatId } from "@/lib/cats";
import { loadProfile, saveProfile } from "@/lib/profile";
import { getSupabase, uploadCatPhoto } from "@/lib/supabase";
import { preparePhoto } from "../character/registry";

export default function SetupPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [catId, setCatId] = useState<CatId>("nyan");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const p = loadProfile();
    setNickname(p.nickname);
    setCatId(p.catId);
    setPhotoUrl(p.photoUrl);
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUrl(URL.createObjectURL(file));
    if (!getSupabase()) {
      setNote("Photo saved on this phone only.");
      return;
    }
    setUploading(true);
    setNote("Uploading your cat to the cloud...");
    let url: string | null;
    try {
      url = await uploadCatPhoto((await preparePhoto(file)).file);
    } catch {
      setPhotoUrl(photoUrl);
      setNote("Couldn't read that photo. Try a JPG or PNG.");
      return;
    } finally {
      setUploading(false);
    }
    if (url) {
      setPhotoUrl(url);
      setNote("Cat uploaded. Looking fabulous.");
    } else setNote("Upload failed, using local photo. Still fabulous.");
  }

  function start() {
    const nick = nickname.trim().slice(0, 16) || "Anon Cat Fan";
    saveProfile({ nickname: nick, catId, photoUrl });
    router.push("/race");
  }

  const selected = CATS.find((c) => c.id === catId) ?? CATS[0];

  return (
    <main className="night-sky relative flex flex-col flex-1 w-full max-w-md mx-auto px-4 py-5 gap-6">
      <Stars />
      <div className="relative z-10 flex items-center justify-between">
        <Link href="/" className="text-[10px] text-white/70">
          &lt; HOME
        </Link>
        <span className="hidden md:inline"><Badge bg="#dc241f" fg="#fff">PIT STOP</Badge></span>
      </div>

      <h1 className="pixel-title relative z-10 text-[18px] text-center">SELECT YOUR RACER</h1>

      <Panel title="PLAYER 1" tone="red" className="relative z-10 hidden md:flex flex-col items-center gap-3">
        <div className="pt-5 pb-1">
          <AnimatedCat key={selected.id} cat={selected} photoUrl={photoUrl} size={110} mode="run" />
        </div>
        <p className="text-[13px] text-[#ffd200]">{selected.name.toUpperCase()}</p>
        <p className="text-[9px] leading-4 text-center text-white/80 min-h-8">{selected.bio}</p>
      </Panel>

      <div className="relative z-10 max-md:order-2 grid grid-cols-3 setup-grid gap-x-3 gap-y-5">
        {CATS.map((c, i) => {
          const on = c.id === catId;
          return (
            <button key={c.id} type="button" onClick={() => setCatId(c.id)} aria-pressed={on} className={`cat-card ${on ? "is-on" : ""}`}>
              {on && <span className="p1">P1</span>}
              <AnimatedCat cat={c} size={46} mode={on ? "run" : "bob"} delay={i * 0.15} />
              <span className="text-[7px] leading-3 text-center" style={{ color: on ? "#ffd200" : "#fff" }}>
                {c.name.toUpperCase()}
              </span>
            </button>
          );
        })}
        <Link href="/character" className="cat-card justify-center">
          <span className="text-[22px] text-[#ffd200]">+</span>
          <span className="text-[7px] leading-3 text-center">MAKE YOUR OWN</span>
        </Link>
      </div>

      <Panel title="NICKNAME" tone="blue" className="relative z-10 max-md:order-1">
        <input
          id="nick"
          aria-label="Your nickname"
          className="game-input"
          maxLength={16}
          placeholder="e.g. Shakespeare"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          autoComplete="off"
        />
      </Panel>

      <Panel title="YOUR ACTUAL CAT (OPTIONAL)" className="relative z-10 hidden md:block">
        <p className="text-[9px] leading-4 text-white/70 mb-4">Upload a photo and it becomes your racer&apos;s head. Uploaded photos are public.</p>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <div className="flex gap-3">
          <div className="flex-1">
            <GameButton color="blue" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? "UPLOADING..." : photoUrl ? "CHANGE PHOTO" : "ADD PHOTO"}
            </GameButton>
          </div>
          {photoUrl && (
            <div className="w-14">
              <GameButton color="white" size="sm" onClick={() => { setPhotoUrl(null); setNote(""); }}>
                X
              </GameButton>
            </div>
          )}
        </div>
        {note && <p className="text-[8px] mt-3 text-[#b6ff3b]">{note}</p>}
      </Panel>

      <div className="sticky bottom-4 z-20 pb-2 max-md:order-3 max-md:mt-auto">
        <GameButton color="lime" size="lg" onClick={start} disabled={uploading}>
          START ▶
        </GameButton>
      </div>
    </main>
  );
}
