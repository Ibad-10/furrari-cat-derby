export type MemeCatId = "pop" | "maxwell" | "huh" | "grumpy" | "nyan" | "keyboard" | "smudge" | "bongo";

export type MemeCat = { id: MemeCatId; name: string; img: string; color: string; tagline: string };

export const MEME_CATS: MemeCat[] = [
  { id: "pop", name: "Pop Cat", img: "/cats/pop.svg", color: "#ff4fa3", tagline: "Mouth open 100% of the time. Communicates exclusively in 'pop'." },
  { id: "maxwell", name: "Maxwell", img: "/cats/maxwell.svg", color: "#b6ff3b", tagline: "Weighs 9kg. Spins to 8-bit polka. Unstoppable once rolling." },
  { id: "huh", name: "Huh Cat", img: "/cats/huh.svg", color: "#3fb8ff", tagline: "Huh? Huh?? Huuuh??? Still loading the race rules." },
  { id: "grumpy", name: "Grumpy Cat", img: "/cats/grumpy.png", color: "#c9b49a", tagline: "Did not want to race. Will win anyway, purely out of spite." },
  { id: "nyan", name: "Nyan Cat", img: "/cats/nyan.png", color: "#ff8fd0", tagline: "Runs on Pop-Tarts and 2011 nostalgia. Leaves a rainbow, not a carbon footprint." },
  { id: "keyboard", name: "Keyboard Cat", img: "/cats/keyboard.png", color: "#ffd200", tagline: "Plays you off the track. Every. Single. Time." },
  { id: "smudge", name: "Smudge", img: "/cats/smudge.svg", color: "#fff3c4", tagline: "Hates salad. Sits at the dinner table. Races like he's being yelled at." },
  { id: "bongo", name: "Bongo Cat", img: "/cats/bongo.svg", color: "#ff7a3d", tagline: "Taps the bongos, taps the screen. Rhythm is speed." },
];

export const memeCat = (id: string | null | undefined) => MEME_CATS.find((c) => c.id === id);
