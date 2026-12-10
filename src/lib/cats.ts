export type CatId = "nyan" | "grumpy" | "pop" | "maxwell" | "huh";

export type Cat = {
  id: CatId;
  name: string;
  face: string;
  body: string;
  accent: string;
  bio: string;
};

export const CATS: Cat[] = [
  {
    id: "nyan",
    name: "Nyan Cat",
    face: "😺",
    body: "#ff8fd0",
    accent: "#f6c890",
    bio: "Runs on Pop-Tarts and 2011 nostalgia. Leaves a rainbow, not a carbon footprint.",
  },
  {
    id: "grumpy",
    name: "Grumpy Cat",
    face: "😾",
    body: "#c9b49a",
    accent: "#6b5643",
    bio: "Did not want to race. Will win anyway, purely out of spite.",
  },
  {
    id: "pop",
    name: "Pop Cat",
    face: "😮",
    body: "#f2d39b",
    accent: "#ffffff",
    bio: "Mouth open 100% of the time. Communicates exclusively in 'pop'.",
  },
  {
    id: "maxwell",
    name: "Maxwell",
    face: "😼",
    body: "#2b2b2b",
    accent: "#f4f4f4",
    bio: "Weighs 9kg. Spins to 8-bit polka. Unstoppable once rolling.",
  },
  {
    id: "huh",
    name: "Huh Cat",
    face: "🙀",
    body: "#ff9f43",
    accent: "#ffe0b8",
    bio: "Huh? Huh?? Huuuh??? Still loading the race rules.",
  },
];

export function getCat(id: string | null | undefined): Cat {
  return CATS.find((c) => c.id === id) ?? CATS[0];
}
