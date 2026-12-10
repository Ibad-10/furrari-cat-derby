import { MEME_CATS, type MemeCatId } from "./memeCats";

export type CatId = MemeCatId;

export type Cat = {
  id: CatId;
  name: string;
  face: string;
  img?: string;
  body: string;
  accent: string;
  bio: string;
};

const LOOK: Record<CatId, { face: string; body: string; accent: string }> = {
  nyan: { face: "😺", body: "#ff8fd0", accent: "#f6c890" },
  grumpy: { face: "😾", body: "#c9b49a", accent: "#6b5643" },
  pop: { face: "😮", body: "#f2d39b", accent: "#ffffff" },
  maxwell: { face: "😼", body: "#2b2b2b", accent: "#f4f4f4" },
  huh: { face: "🙀", body: "#ff9f43", accent: "#ffe0b8" },
  keyboard: { face: "😸", body: "#f0b25c", accent: "#7fc8ff" },
  smudge: { face: "😾", body: "#f7f2ea", accent: "#e8d9c4" },
  bongo: { face: "😺", body: "#ffffff", accent: "#ff7a3d" },
};

export const CATS: Cat[] = MEME_CATS.map((m) => ({ id: m.id, name: m.name, img: m.img, bio: m.tagline, ...LOOK[m.id] }));

export function getCat(id: string | null | undefined): Cat {
  return CATS.find((c) => c.id === id) ?? CATS.find((c) => c.id === "nyan")!;
}
