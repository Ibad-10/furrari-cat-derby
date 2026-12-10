export const SHAKE_MS = 5000;
export const LOOK_MS = 3000;
export const ROUNDS = 3;
export const COUNTDOWN_MS = 3000;
export const RACE_MS = ROUNDS * (SHAKE_MS + LOOK_MS);
export const TARGET = 120;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;

export type Phase = "countdown" | "shake" | "look" | "over";

export function phaseAt(t0: number, now: number): { phase: Phase; round: number; left: number } {
  const t = now - t0;
  if (t < 0) return { phase: "countdown", round: 0, left: -t };
  if (t >= RACE_MS) return { phase: "over", round: ROUNDS, left: 0 };
  const cycle = SHAKE_MS + LOOK_MS;
  const round = Math.floor(t / cycle) + 1;
  const inCycle = t % cycle;
  return inCycle < SHAKE_MS
    ? { phase: "shake", round, left: SHAKE_MS - inCycle }
    : { phase: "look", round, left: cycle - inCycle };
}

export function randomCode(): string {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join("");
}

export const CAT_EMOJI: Record<string, string> = {
  nyan: "🌈",
  grumpy: "😾",
  pop: "😺",
  maxwell: "🐈‍⬛",
  huh: "🙀",
};
export const FALLBACK_EMOJI = ["🐱", "😸", "😹", "😻", "😼", "🐈", "😽", "🙀", "😿", "😾"];
