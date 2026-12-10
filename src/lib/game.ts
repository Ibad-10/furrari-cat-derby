import { CATS, type Cat } from "./cats";

export const FINISH = 150;
export const COUNTDOWN_MS = 3000;
export const SHAKE_MS = 11000;
export const LOOK_MS = 4000;
export const ROUNDS = 4;
export const MAX_RATE = 6;
const CAUGHT_GAP = 300;
const PENALTY = 2;
const PAR_RATE = 3.8;
const PAR_WEIGHT = 0.4;
const LEAD = 1.5;

export type Phase = "ready" | "countdown" | "shake" | "look" | "finished";

export type Racer = {
  id: string;
  name: string;
  cat: Cat;
  photoUrl: string | null;
  isPlayer: boolean;
  dist: number;
  factor: number;
  nextRoll: number;
  minSpeed: number;
  slow: boolean;
  lastMove: number;
  finishedAt: number | null;
  fidgetAt: number | null;
  caughtAt: number;
};

export type Race = {
  phase: Phase;
  step: number;
  phaseStart: number;
  startTime: number;
  endTime: number;
  racers: Racer[];
  shakes: number[];
  lastShake: number;
  totalShakes: number;
  topSpeed: number;
  caught: number;
};

const BOT_NAMES = ["Northern Line Cat", "Pret A Meowger", "Big Ben-gal"];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function createRace(playerName: string, playerCat: Cat, photoUrl: string | null): Race {
  const others = CATS.filter((c) => c.id !== playerCat.id).slice(0, 3);
  const base = { dist: 0, factor: 1, nextRoll: 0, lastMove: 0, finishedAt: null, fidgetAt: null, caughtAt: 0 };
  return {
    phase: "ready",
    step: -1,
    phaseStart: 0,
    startTime: 0,
    endTime: 0,
    shakes: [],
    lastShake: 0,
    totalShakes: 0,
    topSpeed: 0,
    caught: 0,
    racers: [
      { ...base, id: "you", name: playerName, cat: playerCat, photoUrl, isPlayer: true, minSpeed: 0, slow: false },
      ...others.map((cat, i) => ({
        ...base,
        id: `bot${i}`,
        name: BOT_NAMES[i],
        cat,
        photoUrl: null,
        isPlayer: false,
        slow: i === 0,
        minSpeed: i === 0 ? 1.6 : 2.3,
      })),
    ],
  };
}

export function startCountdown(r: Race, now: number) {
  r.phase = "countdown";
  r.phaseStart = now;
}

export function player(r: Race) {
  return r.racers[0];
}

export function playerRate(r: Race, now: number, windowMs = 1500) {
  let n = 0;
  for (let i = r.shakes.length - 1; i >= 0 && now - r.shakes[i] <= windowMs; i--) n++;
  return n / (windowMs / 1000);
}

export function standings(r: Race): Racer[] {
  return [...r.racers].sort((a, b) => {
    if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
    if (a.finishedAt !== null) return -1;
    if (b.finishedAt !== null) return 1;
    return b.dist - a.dist;
  });
}

export function position(r: Race, id = "you") {
  return standings(r).findIndex((x) => x.id === id) + 1;
}

export function phaseDuration(phase: Phase) {
  return phase === "countdown" ? COUNTDOWN_MS : phase === "shake" ? SHAKE_MS : phase === "look" ? LOOK_MS : 0;
}

export type ShakeResult = "move" | "caught" | "ignored";

export function addShake(r: Race, now: number): ShakeResult {
  if (r.phase !== "shake" && r.phase !== "look") return "ignored";
  const me = player(r);
  if (r.phase === "look") {
    if (now - r.lastShake < CAUGHT_GAP) return "ignored";
    r.lastShake = now;
    me.dist = Math.max(0, me.dist - PENALTY);
    me.caughtAt = now;
    r.caught++;
    return "caught";
  }
  if (playerRate(r, now, 1000) >= MAX_RATE) return "ignored";
  r.lastShake = now;
  r.shakes.push(now);
  if (r.shakes.length > 60) r.shakes.shift();
  r.totalShakes++;
  me.dist = Math.min(FINISH, me.dist + 1);
  me.lastMove = now;
  r.topSpeed = Math.max(r.topSpeed, playerRate(r, now, 1000));
  if (me.dist >= FINISH && me.finishedAt === null) me.finishedAt = now;
  return "move";
}

function enterStep(r: Race, step: number, now: number) {
  r.step = step;
  r.phaseStart = now;
  if (step >= ROUNDS * 2) {
    r.phase = "finished";
    r.endTime = now;
    return;
  }
  r.phase = step % 2 === 0 ? "shake" : "look";
  if (r.phase === "look") {
    for (const b of r.racers) {
      if (b.isPlayer) continue;
      b.fidgetAt = Math.random() < (b.slow ? 0.45 : 0.25) ? now + rand(400, LOOK_MS - 400) : null;
    }
  }
}

export function stepRace(r: Race, now: number, dt: number) {
  if (r.phase === "ready" || r.phase === "finished") return;
  if (r.phase === "countdown") {
    if (now - r.phaseStart >= COUNTDOWN_MS) {
      r.startTime = now;
      enterStep(r, 0, now);
    }
    return;
  }

  const me = player(r);
  if (r.phase === "shake") {
    const rate = playerRate(r, now);
    for (const b of r.racers) {
      if (b.isPlayer || b.finishedAt !== null) continue;
      if (now >= b.nextRoll) {
        b.factor = b.slow ? rand(0.55, 0.8) : 1 + (Math.random() < 0.5 ? 1 : -1) * rand(0.15, 0.3);
        b.nextRoll = now + rand(700, 1300);
      }
      const pace = rate * (1 - PAR_WEIGHT) + PAR_RATE * PAR_WEIGHT;
      const rubber = clamp((me.dist + LEAD - b.dist) * 0.25, -1.2, b.slow ? 0.6 : 1.8);
      const speed = Math.max(b.minSpeed, pace * b.factor + rubber);
      b.dist = Math.min(FINISH, b.dist + speed * dt);
      b.lastMove = now;
      if (b.dist >= FINISH) b.finishedAt = now;
    }
  } else if (r.phase === "look") {
    for (const b of r.racers) {
      if (b.isPlayer || b.fidgetAt === null || now < b.fidgetAt) continue;
      b.dist = Math.max(0, b.dist - 3);
      b.caughtAt = now;
      b.fidgetAt = null;
    }
  }

  if (me.finishedAt !== null) {
    r.phase = "finished";
    r.endTime = now;
    return;
  }
  if (now - r.phaseStart >= phaseDuration(r.phase)) enterStep(r, r.step + 1, now);
}
