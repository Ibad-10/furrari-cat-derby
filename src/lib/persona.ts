export const statNames = ["speed", "chaos", "drip", "zoomies"] as const;

export type CatPersona = {
  name: string;
  title: string;
  catchphrase: string;
  bio: string;
  emoji: string;
  stats: Record<(typeof statNames)[number], number>;
  meme_rating: string;
};

export type SavedCat = {
  nickname?: string;
  catId: "custom";
  catImageUrl: string;
  persona: CatPersona;
};

const storageKey = "furrari.cat";

export function isCatPersona(value: unknown): value is CatPersona {
  if (!value || typeof value !== "object") return false;
  const fields = value as Record<string, unknown>;
  const stats = fields.stats as Partial<CatPersona["stats"]> | null;
  return ["name", "title", "catchphrase", "bio", "emoji", "meme_rating"].every(
    (key) => typeof fields[key] === "string" && fields[key].trim().length > 0,
  ) && !!stats && statNames.every((key) => {
    const n = stats[key];
    return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 10;
  });
}

export function getSavedCat(): SavedCat | null {
  if (typeof window === "undefined") return null;
  try {
    const cat = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    return cat?.catId === "custom" && typeof cat.catImageUrl === "string" && cat.catImageUrl &&
      (cat.nickname === undefined || typeof cat.nickname === "string") && isCatPersona(cat.persona) ? cat : null;
  } catch {
    return null;
  }
}

export function saveCat(cat: SavedCat): void {
  window.localStorage.setItem(storageKey, JSON.stringify(cat));
}

const drivers = [
  { name: "Beans McGee", title: "Baron of the Bus Lane", emoji: "\u{1F68C}", catchphrase: "If I fits, I overtakes.", bio: "Has three points on a provisional Oyster card.", meme_rating: "9/10 baked beans" },
  { name: "Crumpet", title: "The Croydon Crumb", emoji: "\u{1F950}", catchphrase: "Butter my split times.", bio: "Won the breakfast sprint by knocking the other plate off the table.", meme_rating: "10/10 absolute toast" },
  { name: "Clutch Biscuit", title: "Duke of the Box Junction", emoji: "\u{1F451}", catchphrase: "The box is mine, actually.", bio: "Has never left a cardboard box without a fight or a parking fine.", meme_rating: "8/10 cardboard royalty" },
  { name: "Pigeon Pete", title: "Trafalgar Square Menace", emoji: "\u{1FAB6}", catchphrase: "That's not downforce. That's lunch.", bio: "Left the grid early after making eye contact with a sandwich.", meme_rating: "11/10 stolen chips" },
] as const;

export function makeFallbackPersona(previousName?: string): CatPersona {
  const pool = drivers.filter((driver) => driver.name !== previousName);
  const roll = () => 1 + Math.floor(Math.random() * 10);
  return {
    ...pool[Math.floor(Math.random() * pool.length)],
    stats: { speed: roll(), chaos: roll(), drip: roll(), zoomies: roll() },
  };
}
