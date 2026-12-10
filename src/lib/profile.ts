"use client";

import type { CatId } from "./cats";

const K = { nick: "fcd:nickname", cat: "fcd:cat", photo: "fcd:photo" };

let sessionPhoto: string | null = null;

export type Profile = { nickname: string; catId: CatId; photoUrl: string | null };

export function loadProfile(): Profile {
  if (typeof window === "undefined") return { nickname: "", catId: "nyan", photoUrl: null };
  return {
    nickname: localStorage.getItem(K.nick) ?? "",
    catId: (localStorage.getItem(K.cat) as CatId) ?? "nyan",
    photoUrl: sessionPhoto ?? localStorage.getItem(K.photo),
  };
}

export function saveProfile(p: Profile) {
  localStorage.setItem(K.nick, p.nickname);
  localStorage.setItem(K.cat, p.catId);
  sessionPhoto = p.photoUrl;
  if (p.photoUrl && p.photoUrl.startsWith("http")) localStorage.setItem(K.photo, p.photoUrl);
  else if (!p.photoUrl) localStorage.removeItem(K.photo);
}
