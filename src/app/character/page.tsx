"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { getSavedCat, saveCat, type CatPersona } from "@/lib/persona";
import { loadProfile, saveProfile } from "@/lib/profile";
import DriverCard from "./DriverCard";
import { preparePhoto, registerDriver, type Photo } from "./registry";
import s from "./character.module.css";

export default function CharacterPage() {
  const router = useRouter();
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [persona, setPersona] = useState<CatPersona | null>(null);
  const [issue, setIssue] = useState(0);
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState(false);
  const [error, setError] = useState("");

  async function roll(picture: Photo, previousName?: string) {
    const result = await registerDriver(picture, previousName);
    setPhoto({ ...picture, publicUrl: result.publicUrl });
    setPersona(result.persona);
    setIssue((n) => n + 1);
    setLocal(result.local);
  }

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setError("");
    setBusy(true);
    try {
      const picture = await preparePhoto(file);
      setPhoto(picture);
      setPersona(null);
      await roll(picture);
    } catch {
      setError("Couldn't read that photo. Try a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  async function reroll() {
    if (!photo || busy) return;
    setError("");
    setBusy(true);
    try {
      await roll(photo, persona?.name);
    } finally {
      setBusy(false);
    }
  }

  function race() {
    if (!photo || !persona) return;
    try {
      const profile = loadProfile();
      const nickname = profile.nickname && profile.nickname !== getSavedCat()?.persona.name
        ? profile.nickname : persona.name;
      const catImageUrl = photo.publicUrl ?? photo.preview;
      saveCat({ nickname, catId: "custom", catImageUrl, persona });
      saveProfile({ ...profile, nickname, photoUrl: catImageUrl });
      router.push("/race");
    } catch {
      setError("This browser couldn't save your cat. Free some storage and try again.");
    }
  }

  return (
    <main className={s.page}>
      <nav className={s.nav} aria-label="Pit lane"><Link href="/">&#8592; DERBY HQ</Link><span><i /> PIT LANE OPEN</span></nav>
      <div className={s.workbench}>
        <header className={s.intro}>
          <p className={s.kicker}><i /> FURRARI MOTOR CLUB <span>/ 01</span></p>
          <h1>CREATE YOUR<br /><em>CAT CHARACTER</em></h1>
          <p className={s.lede}>Put your cat on the grid. The Royal Cat Registry will issue a racing name, stats and a highly questionable reputation.</p>
        </header>
        <div className={s.display}>
          <DriverCard photo={photo?.preview} persona={persona} issue={issue} />
        </div>
        <section className={s.controls} aria-label="Driver registration">
          <div className={s.station}><b>{persona ? "02" : "01"}</b><span>{persona ? "DRIVER CLEARED" : "DRIVER INTAKE"}</span><i /></div>
          <input hidden ref={gallery} type="file" accept="image/*" aria-label="Choose a cat photo" onChange={selectPhoto} />
          <input hidden ref={camera} type="file" accept="image/*" capture="environment" aria-label="Capture a cat photo" onChange={selectPhoto} />
          <div role="status" aria-live="polite" className={s.status}>
            {busy ? "Consulting the Royal Cat Registry..." : persona ? `${persona.name} is cleared to race.${local ? " Locally issued licence." : ""}` : "Pick a photo you're happy to share. Uploaded photos are public."}
          </div>
          {persona ? <>
            <button type="button" disabled={busy} className={`${s.button} ${s.primary} nes-btn`} onClick={race}>RACE WITH THIS CAT <span aria-hidden="true">&#8594;</span></button>
            <div className={s.secondaryRow}>
              <button type="button" disabled={busy} className={`${s.button} ${s.secondary} nes-btn`} onClick={reroll}>REROLL</button>
              <button type="button" disabled={busy} className={s.textButton} onClick={() => gallery.current?.click()}>Change photo</button>
            </div>
          </> : <>
            <button type="button" disabled={busy} className={`${s.button} ${s.primary} nes-btn`} onClick={() => gallery.current?.click()}>UPLOAD PHOTO <span aria-hidden="true">+</span></button>
            <button type="button" disabled={busy} className={`${s.button} ${s.secondary} nes-btn`} onClick={() => camera.current?.click()}>TAKE A PHOTO</button>
          </>}
          {error && <p role="alert" className={s.error}>{error}</p>}
        </section>
      </div>
      <footer className={s.pageFoot}><i /> OFFICIAL DERBY LICENSING OFFICE <i /></footer>
    </main>
  );
}
