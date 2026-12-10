"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PixelCat from "@/components/PixelCat";
import { Stars } from "@/components/LondonSkyline";
import { CATS, type CatId } from "@/lib/cats";
import { loadProfile, saveProfile } from "@/lib/profile";
import { getSupabase, uploadCatPhoto } from "@/lib/supabase";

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
    const url = await uploadCatPhoto(file);
    setUploading(false);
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
    <main className="night-sky relative flex flex-col flex-1 w-full max-w-md mx-auto px-4 py-6 gap-5">
      <Stars />
      <div className="relative z-10 flex items-center justify-between">
        <Link href="/" className="text-[10px] text-white/70">
          &lt; HOME
        </Link>
        <span className="text-[10px] text-[#ffd200]">PIT STOP</span>
      </div>

      <h1 className="pixel-title relative z-10 text-[18px]">Pick your racer</h1>

      <div className="relative z-10 nes-field">
        <label htmlFor="nick" className="text-[10px] block mb-2">
          YOUR NICKNAME
        </label>
        <input
          id="nick"
          className="nes-input is-dark"
          maxLength={16}
          placeholder="e.g. Shakespeare"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3 py-4">
        <PixelCat cat={selected} photoUrl={photoUrl} running size={120} />
        <p className="text-[12px] text-[#ffd200] mt-3">{selected.name}</p>
        <p className="text-[9px] leading-4 text-center text-white/80 min-h-8">{selected.bio}</p>
      </div>

      <div className="relative z-10 grid grid-cols-1 gap-3">
        {CATS.map((c) => {
          const on = c.id === catId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatId(c.id)}
              className={`nes-container is-rounded is-dark flex! items-center gap-4 text-left p-3! m-0! ${on ? "ring-4 ring-[#ffd200]" : ""}`}
              style={{ minHeight: 72 }}
            >
              <PixelCat cat={c} size={52} running={on} />
              <span className="flex flex-col gap-1 flex-1">
                <span className="text-[11px]" style={{ color: on ? "#ffd200" : "#fff" }}>
                  {c.name}
                </span>
                <span className="text-[8px] leading-3 text-white/60">{c.bio}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative z-10 nes-container is-dark with-title">
        <p className="title text-[10px]">YOUR ACTUAL CAT (optional)</p>
        <p className="text-[9px] leading-4 text-white/70 mb-3">Upload a photo and it becomes your racer&apos;s head.</p>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        <div className="flex gap-2">
          <button type="button" className="nes-btn is-primary flex-1 text-[10px]!" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? "UPLOADING..." : photoUrl ? "CHANGE PHOTO" : "ADD PHOTO"}
          </button>
          {photoUrl && (
            <button type="button" className="nes-btn text-[10px]!" onClick={() => { setPhotoUrl(null); setNote(""); }}>
              X
            </button>
          )}
        </div>
        {note && <p className="text-[8px] mt-2 text-[#92cc41]">{note}</p>}
      </div>

      <button type="button" className="relative z-10 nes-btn is-success big-btn sticky bottom-4" onClick={start} disabled={uploading}>
        TO THE START LINE!
      </button>
    </main>
  );
}
