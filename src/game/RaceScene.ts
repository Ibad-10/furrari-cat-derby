import Phaser from "phaser";
import { CATS, getCat, type Cat } from "@/lib/cats";
import {
  addShake,
  createRace,
  FINISH,
  phaseDuration,
  playerRate,
  position,
  ROUNDS,
  standings,
  startCountdown,
  stepRace,
  type Phase,
  type Race,
} from "@/lib/game";
import { loadProfile } from "@/lib/profile";
import { beep, jingle, unlock } from "./audio";
import { getCommentator } from "@/lib/commentator";
import { playCallout, preloadCallouts } from "@/lib/callouts";

const SFX = ["go", "shake", "look", "round", "finish", "win"] as const;

export const W = 390;
export const H = 720;
const PX = 46;
const START_Y = 0;
const ROAD = 168;
const FONT = '"Arial Black", "Trebuchet MS", system-ui, sans-serif';
const ROASTS = ["BONK! Sit. STAY.", "Oi! I SAW that!", "Statue mode: FAILED", "The Queen's guard moves less", "Paws OFF, sunshine!"];
const COMBOS = [
  [5, "PURRFECT!", "#ffe14d"],
  [10, "MEOW-VELOUS!", "#4cf0ff"],
  [16, "CLAW-SOME!", "#7dff6b"],
  [24, "ABSOLUTE UNIT!", "#ff5edb"],
] as const;
const RAINBOW = [0xff3b3b, 0xff9f1c, 0xffe14d, 0x4cd964, 0x3fa9f5, 0x8e5cff];

export type RaceSummary = {
  nickname: string;
  catId: string;
  position: number;
  totalShakes: number;
  topSpeed: number;
  timeMs: number;
  caught: number;
  podium: { name: string; catId: string; isPlayer: boolean }[];
};

export const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
const roadX = (d: number) => W / 2 + 62 * Math.sin(d * 0.21) + 26 * Math.sin(d * 0.53 + 1);
const worldY = (d: number) => START_Y - d * PX;
const laneOff = (i: number) => (i - 1.5) * 36;

type Kind = "fish" | "cucumber" | "yarn";
type Pickup = { d: number; kind: Kind; obj: Phaser.GameObjects.Text; taken: boolean };
type CatRig = {
  c: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Container;
  legs: Phaser.GameObjects.Ellipse[];
  tail: Phaser.GameObjects.Graphics;
  ears: Phaser.GameObjects.Triangle[];
  label: Phaser.GameObjects.Text;
};

export class RaceScene extends Phaser.Scene {
  race!: Race;
  rigs: CatRig[] = [];
  road!: Phaser.GameObjects.Graphics;
  pickups: Pickup[] = [];
  guard!: Phaser.GameObjects.Container;
  guardFront!: Phaser.GameObjects.Container;
  guardBack!: Phaser.GameObjects.Container;
  tint!: Phaser.GameObjects.Rectangle;
  big!: Phaser.GameObjects.Text;
  hint!: Phaser.GameObjects.Text;
  comboText!: Phaser.GameObjects.Text;
  roundText!: Phaser.GameObjects.Text;
  posText!: Phaser.GameObjects.Text;
  timerBar!: Phaser.GameObjects.Rectangle;
  speedBar!: Phaser.GameObjects.Rectangle;
  dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  confetti!: Phaser.GameObjects.Particles.ParticleEmitter;
  rain!: Phaser.GameObjects.Particles.ParticleEmitter;
  lastPhase: Phase = "ready";
  lastArrow = "";
  combo = 0;
  comboTier = -1;
  lastMove = 0;
  boostUntil = 0;
  camD = 0;
  lastCount = -1;
  lastTick = -1;
  lastPos = 0;
  ending = false;
  nickname = "You";
  light!: { red: Phaser.GameObjects.Arc; green: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text; box: Phaser.GameObjects.Container };

  constructor() {
    super("race");
  }

  preload() {
    SFX.forEach((k) => {
      if (!this.cache.audio.exists(`sfx_${k}`)) this.load.audio(`sfx_${k}`, `/sfx/${k}.mp3`);
    });
    CATS.forEach((c) => {
      if (!this.textures.exists(`head_${c.id}`)) this.load.image(`head_${c.id}`, `/cats/photo-${c.id}.jpg`);
    });
    this.load.on("loaderror", () => {});
  }

  sfx(key: (typeof SFX)[number], delay = 0, round?: number) {
    this.time.delayedCall(delay, () => playCallout(key, undefined, round));
  }

  makeTextures() {
    if (this.textures.exists("dot")) return;
    const g = this.make.graphics({}, false);
    g.fillStyle(0xffffff).fillCircle(6, 6, 6).generateTexture("dot", 12, 12).clear();
    g.fillStyle(0xffffff).fillRect(0, 0, 8, 8).generateTexture("sq", 8, 8).clear();
    g.fillStyle(0xbfe3ff).fillRect(0, 0, 2, 14).generateTexture("drop", 2, 14).destroy();
  }

  makeCat(cat: Cat, i: number, isPlayer: boolean, name: string): CatRig {
    const body = hex(cat.body);
    const accent = hex(cat.accent);
    const dark = Phaser.Display.Color.IntegerToColor(body).darken(25).color;
    const c = this.add.container(0, 0).setDepth(20 + i);
    c.add(this.add.ellipse(0, 4, 54, 16, 0x000000, 0.25));
    const tail = this.add.graphics();
    const legs = [-14, -5, 5, 14].map((x) => this.add.ellipse(x, -4, 11, 16, dark).setStrokeStyle(3, 0x1a1a2e));
    const b = this.add.container(0, 0);
    b.add(this.add.ellipse(0, -20, 50, 34, body).setStrokeStyle(4, 0x1a1a2e));
    b.add(this.add.ellipse(0, -16, 28, 18, accent));
    const ears = [-1, 1].map((s) =>
      this.add.triangle(s * 14, -66, 0, 14, 7, 0, 14, 14, body).setStrokeStyle(3, 0x1a1a2e).setOrigin(0.5, 1)
    );
    ears.forEach((e) => b.add(e));
    const round = this.roundHead(cat.id);
    if (round) {
      const img = this.add.image(0, -50, round).setDisplaySize(46, 46);
      b.add(this.add.circle(0, -50, 25, 0x1a1a2e));
      b.add(img);
    } else {
      b.add(this.add.circle(0, -50, 23, body).setStrokeStyle(4, 0x1a1a2e));
      b.add(this.add.ellipse(0, -43, 22, 14, accent));
      const grumpy = cat.id === "grumpy";
      [-1, 1].forEach((s) => {
        b.add(this.add.ellipse(s * 9, -54, 12, grumpy ? 7 : 14, 0xffffff).setStrokeStyle(2, 0x1a1a2e));
        b.add(this.add.circle(s * 9 + 1, grumpy ? -53 : -53, 3.5, 0x111111));
        b.add(this.add.circle(s * 9 + 2, -56, 1.3, 0xffffff));
        b.add(this.add.rectangle(s * 18, -44, 12, 1.5, 0x1a1a2e).setAngle(s * 8));
      });
      b.add(this.add.triangle(0, -46, 0, 0, 6, 0, 3, 4, 0xff7aa8));
      if (grumpy) b.add(this.add.rectangle(0, -39, 10, 2.5, 0x1a1a2e).setAngle(0));
      else b.add(this.add.arc(0, -41, 5, 0, 180, false, 0x6b1030));
    }
    c.add([tail, ...legs, b]);
    const label = this.add
      .text(0, 0, isPlayer ? `★ ${name}` : name, {
        fontFamily: FONT,
        fontSize: "11px",
        color: isPlayer ? "#ffe14d" : "#ffffff",
        stroke: "#1a1a2e",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(60);
    return { c, body: b, legs, tail, ears, label };
  }

  drawLandmarks() {
    const g = this.add.graphics().setDepth(2);
    const side = (d: number, s: number) => roadX(d) + s * (ROAD / 2 + 70);
    // Big Ben
    for (const d of [7, 44]) {
      const x = side(d, -1), y = worldY(d);
      g.fillStyle(0xc89b4a).fillRect(x - 22, y - 200, 44, 200).lineStyle(4, 0x3a2a14).strokeRect(x - 22, y - 200, 44, 200);
      g.fillStyle(0xfff4c2).fillCircle(x, y - 160, 16).lineStyle(3, 0x3a2a14).strokeCircle(x, y - 160, 16);
      g.lineBetween(x, y - 160, x, y - 172).lineBetween(x, y - 160, x + 9, y - 160);
      g.fillStyle(0x2e6b4f).fillTriangle(x - 26, y - 200, x + 26, y - 200, x, y - 260);
      this.add.text(x, y + 10, "BIG BEN", { fontFamily: FONT, fontSize: "10px", color: "#fff", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(3);
    }
    // London Eye (spins)
    for (const d of [20, 56]) {
      const x = side(d, 1), y = worldY(d) - 110;
      const eye = this.add.container(x, y).setDepth(2);
      const e = this.add.graphics();
      e.lineStyle(6, 0xffffff).strokeCircle(0, 0, 90).lineStyle(2, 0xdde6ff);
      for (let a = 0; a < 16; a++) {
        const r = (a / 16) * Math.PI * 2;
        e.lineBetween(0, 0, Math.cos(r) * 90, Math.sin(r) * 90);
        e.fillStyle(RAINBOW[a % 6]).fillCircle(Math.cos(r) * 90, Math.sin(r) * 90, 7);
      }
      eye.add(e);
      this.tweens.add({ targets: eye, angle: 360, duration: 20000, repeat: -1 });
      g.lineStyle(8, 0xdde6ff).lineBetween(x, y, x - 40, y + 110).lineBetween(x, y, x + 40, y + 110);
    }
    // Tower Bridge spanning the road
    for (const d of [33]) {
      const x = roadX(d), y = worldY(d);
      g.fillStyle(0x3fa9f5).fillRect(x - 160, y - 70, 320, 14);
      [-1, 1].forEach((s) => {
        const tx = x + s * 110;
        g.fillStyle(0xd8c49a).fillRect(tx - 24, y - 150, 48, 150).lineStyle(4, 0x3a2a14).strokeRect(tx - 24, y - 150, 48, 150);
        g.fillStyle(0x2c3e66).fillTriangle(tx - 28, y - 150, tx + 28, y - 150, tx, y - 200);
        g.fillStyle(0x6fd3ff).fillRect(tx - 8, y - 120, 16, 24);
      });
      g.fillStyle(0x3fa9f5).fillRect(x - 86, y - 140, 172, 10);
      this.add.text(x, y - 175, "TOWER BRIDGE", { fontFamily: FONT, fontSize: "12px", color: "#ffe14d", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(40);
    }
    for (let d = 3; d < FINISH + 6; d += 2.6) {
      const s = Math.floor(d * 7) % 2 ? 1 : -1;
      const x = roadX(d) + s * (ROAD / 2 + 26), y = worldY(d);
      const k = Math.floor(d * 13) % 4;
      if (k === 0) {
        g.fillStyle(0xe0241b).fillRoundedRect(x - 16, y - 46, 32, 70, 8).fillStyle(0xbfe8ff).fillRect(x - 11, y - 38, 22, 10).fillRect(x - 11, y - 14, 22, 10);
      } else if (k === 1) {
        g.fillStyle(0x1b1b1b).fillRoundedRect(x - 13, y - 24, 26, 44, 9).fillStyle(0xffd200).fillRect(x - 5, y - 6, 10, 5);
      } else {
        g.fillStyle(0x2f9e44).fillCircle(x, y, 20).fillStyle(0x51cf66).fillCircle(x - 5, y - 6, 12);
      }
    }
    for (let d = 6; d < FINISH; d += 5.3) {
      const x = roadX(d) + Phaser.Math.Between(-60, 60), y = worldY(d);
      this.add.ellipse(x, y, 46, 18, 0x7fb5e8, 0.6).setDepth(4);
      const p = this.add.text(roadX(d + 2) + (Math.random() < 0.5 ? -1 : 1) * (ROAD / 2 - 6), worldY(d + 2), "🐦", { fontSize: "22px" }).setOrigin(0.5).setDepth(5);
      this.tweens.add({ targets: p, y: p.y - 4, yoyo: true, repeat: -1, duration: 260 + Math.random() * 200 });
    }
    const fy = worldY(FINISH), fx = roadX(FINISH);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++)
      this.add.rectangle(fx - ROAD / 2 + i * (ROAD / 12) + ROAD / 24, fy - 7 + j * 14, ROAD / 12, 14, (i + j) % 2 ? 0x111111 : 0xffffff).setDepth(6);
    this.add.text(fx, fy - 46, "🏁 FINISH 🏁", { fontFamily: FONT, fontSize: "20px", color: "#fff", stroke: "#e0241b", strokeThickness: 6 }).setOrigin(0.5).setDepth(40);
  }

  makeGuard() {
    const g = this.add.container(W / 2, 150).setScrollFactor(0).setDepth(70).setScale(0.6);
    const back = this.add.container(0, 0);
    const front = this.add.container(0, 0);
    const base = (ct: Phaser.GameObjects.Container) => {
      ct.add(this.add.rectangle(0, 70, 120, 90, 0xd7261e).setStrokeStyle(5, 0x1a1a2e));
      ct.add(this.add.circle(0, 0, 48, 0xff9f40).setStrokeStyle(5, 0x1a1a2e));
      ct.add(this.add.ellipse(0, -60, 90, 100, 0x111122).setStrokeStyle(5, 0x000000));
    };
    base(back);
    back.add(this.add.text(0, 70, "zZz", { fontFamily: FONT, fontSize: "18px", color: "#fff" }).setOrigin(0.5));
    base(front);
    [-1, 1].forEach((s) => {
      front.add(this.add.ellipse(s * 17, 0, 24, 18, 0xffffff).setStrokeStyle(3, 0x1a1a2e));
      front.add(this.add.circle(s * 17, 3, 6, 0x111111));
      front.add(this.add.rectangle(s * 17, -14, 30, 7, 0x1a1a2e).setAngle(s * 22));
      front.add(this.add.rectangle(s * 30, 18, 26, 3, 0x1a1a2e).setAngle(s * -10));
    });
    front.add(this.add.rectangle(0, 26, 26, 5, 0x1a1a2e));
    front.add(this.add.text(0, 66, "MR WHISKERS", { fontFamily: FONT, fontSize: "11px", color: "#ffe14d", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5));
    front.setVisible(false);
    g.add([back, front]);
    this.guard = g;
    this.guardBack = back;
    this.guardFront = front;
    this.tweens.add({ targets: g, y: 146, yoyo: true, repeat: -1, duration: 900, ease: "Sine.InOut" });
  }

  turnGuard(facing: boolean) {
    this.tweens.add({
      targets: this.guard,
      scaleX: 0,
      duration: 120,
      yoyo: true,
      onYoyo: () => {
        this.guardFront.setVisible(facing);
        this.guardBack.setVisible(!facing);
      },
    });
    this.tweens.add({ targets: this.guard, scaleY: facing ? 0.85 : 0.6, duration: 240, ease: "Back.Out" });
  }

  create() {
    this.rigs = [];
    this.pickups = [];
    this.lastPhase = "ready";
    this.combo = 0;
    this.comboTier = -1;
    this.boostUntil = 0;
    this.camD = 0;
    this.lastCount = -1;
    this.lastTick = -1;
    this.lastPos = 0;
    this.ending = false;
    this.tweens.timeScale = 1;
    this.makeTextures();

    const profile = loadProfile();
    this.nickname = profile.nickname.trim() || "You";
    const playerCat = getCat(profile.catId);
    this.race = createRace(this.nickname, playerCat, null);
    const want = ["nyan", "grumpy", "pop", "maxwell"].filter((id) => id !== playerCat.id).slice(0, 3);
    this.race.racers.slice(1).forEach((b, i) => {
      b.cat = getCat(want[i]);
      b.name = b.cat.name;
    });

    const sky = this.add.graphics().setScrollFactor(0).setDepth(-10);
    sky.fillGradientStyle(0x6fd3ff, 0x6fd3ff, 0xffc4e1, 0xffc4e1, 1).fillRect(0, 0, W, H);
    const park = this.add.graphics().setScrollFactor(0).setDepth(-9);
    park.fillGradientStyle(0x7ed957, 0x7ed957, 0x3fa34d, 0x3fa34d, 1).fillRect(0, 230, W, H - 230);
    this.road = this.add.graphics().setDepth(1);
    this.drawLandmarks();

    const kinds: Kind[] = ["fish", "fish", "cucumber", "fish", "yarn"];
    for (let d = 5, n = 0; d < FINISH - 3; d += Phaser.Math.FloatBetween(3.2, 4.6), n++) {
      const kind = kinds[n % kinds.length];
      const obj = this.add
        .text(roadX(d) + laneOff(0), worldY(d), kind === "fish" ? "🐟" : kind === "cucumber" ? "🥒" : "🧶", { fontSize: "30px" })
        .setOrigin(0.5)
        .setDepth(8);
      this.tweens.add({ targets: obj, scale: 1.2, angle: 10, yoyo: true, repeat: -1, duration: 400 });
      this.pickups.push({ d, kind, obj, taken: false });
    }

    this.trail = this.add.particles(0, 0, "sq", {
      lifespan: 600,
      speedY: { min: 60, max: 120 },
      scale: { start: 1.6, end: 0.2 },
      tint: RAINBOW,
      emitting: false,
    }).setDepth(15);
    this.race.racers.forEach((r, i) => this.rigs.push(this.makeCat(r.cat, i, r.isPlayer, r.name)));
    this.dust = this.add.particles(0, 0, "dot", {
      speed: { min: 30, max: 110 },
      angle: { min: 60, max: 120 },
      lifespan: 450,
      scale: { start: 1.2, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xffffff, 0xe8d9b5],
      emitting: false,
    }).setDepth(19);
    this.sparks = this.add.particles(0, 0, "dot", {
      speed: { min: 140, max: 360 },
      lifespan: 500,
      scale: { start: 1.3, end: 0 },
      gravityY: 400,
      tint: [0xff3b3b, 0xff9f1c, 0xffe14d, 0xffffff],
      blendMode: "ADD",
      emitting: false,
    }).setDepth(50);
    this.confetti = this.add.particles(0, 0, "sq", {
      x: { min: 0, max: W },
      y: -10,
      speedY: { min: 90, max: 240 },
      speedX: { min: -70, max: 70 },
      lifespan: 3000,
      scaleX: { min: 0.6, max: 1.2 },
      scaleY: { min: 1, max: 1.8 },
      rotate: { start: 0, end: 720 },
      gravityY: 120,
      tint: RAINBOW,
      emitting: false,
    }).setScrollFactor(0).setDepth(90);
    this.rain = this.add.particles(0, 0, "drop", {
      x: { min: 0, max: W },
      y: -20,
      speedY: { min: 500, max: 700 },
      speedX: -60,
      lifespan: 1400,
      alpha: 0.5,
      frequency: 40,
      emitting: false,
    }).setScrollFactor(0).setDepth(80);

    this.tint = this.add.rectangle(0, 0, W, H, 0xff0000, 0).setOrigin(0).setScrollFactor(0).setDepth(65);
    this.makeGuard();
    this.makeLight();

    const hud = (x: number, y: number, s: string, size = 14, color = "#ffffff") =>
      this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, stroke: "#1a1a2e", strokeThickness: 5 }).setScrollFactor(0).setDepth(100);
    const panel = this.add.graphics().setScrollFactor(0).setDepth(99);
    panel.fillStyle(0x1a1a2e, 0.85).fillRoundedRect(8, 8, W - 16, 70, 18);
    panel.fillStyle(0xffffff, 0.12).fillRoundedRect(12, 11, W - 24, 22, 12);
    this.roundText = hud(22, 16, "ROUND 1/3");
    this.posText = hud(W - 22, 12, "-", 34, "#ffe14d").setOrigin(1, 0);
    this.add.rectangle(22, 44, 260, 12, 0x000000, 0.5).setOrigin(0).setScrollFactor(0).setDepth(100);
    this.timerBar = this.add.rectangle(22, 44, 260, 12, 0x4cd964).setOrigin(0).setScrollFactor(0).setDepth(101);
    this.add.rectangle(22, 62, 260, 8, 0x000000, 0.5).setOrigin(0).setScrollFactor(0).setDepth(100);
    this.speedBar = this.add.rectangle(22, 62, 0, 8, 0xff5edb).setOrigin(0).setScrollFactor(0).setDepth(101);

    this.big = hud(W / 2, 320, "", 64).setOrigin(0.5).setDepth(110);
    this.big.setStroke("#1a1a2e", 10);
    this.comboText = hud(W / 2, 250, "", 26, "#ffe14d").setOrigin(0.5).setDepth(110).setAlign("center");

    const btn = this.add.container(W / 2, 560).setScrollFactor(0).setDepth(120);
    const bg = this.add.graphics();
    bg.fillStyle(0x9b1c14).fillRoundedRect(-140, -30, 280, 76, 38);
    bg.fillStyle(0xff4b3e).fillRoundedRect(-140, -38, 280, 76, 38);
    bg.fillStyle(0xffffff, 0.35).fillRoundedRect(-120, -32, 240, 24, 12);
    btn.add([bg, this.add.text(0, 0, "TAP / SHAKE\nTO RACE!", { fontFamily: FONT, fontSize: "20px", color: "#fff", align: "center", stroke: "#7a0f0a", strokeThickness: 5 }).setOrigin(0.5)]);
    this.tweens.add({ targets: btn, scale: 1.08, yoyo: true, repeat: -1, duration: 450, ease: "Sine.InOut" });
    this.events.once("begin", () => btn.destroy());

    this.cameras.main.setZoom(1);
    this.cameras.main.scrollY = worldY(0) - H * 0.72;

    this.input.on("pointerdown", () => this.onInput());
    this.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        this.onInput();
      } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        if (e.code !== this.lastArrow) this.onInput();
        this.lastArrow = e.code;
      }
    });
    const onShake = () => this.onInput();
    const onStart = () => this.begin();
    this.game.events.on("shake", onShake);
    this.game.events.on("start", onStart);
    const cleanup = () => {
      clearInterval(this.quipTimer);
      this.game.events.off("shake", onShake);
      this.game.events.off("start", onStart);
    };
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup); // leaving the page destroys the game without a shutdown
  }

  begin() {
    if (this.race.phase !== "ready") return;
    unlock();
    preloadCallouts();
    this.events.emit("begin");
    startCountdown(this.race, this.time.now);
  }

  popText(t: Phaser.GameObjects.Text, s: string, color: string) {
    t.setText(s).setColor(color).setScale(0.3).setAlpha(1).setAngle(Phaser.Math.Between(-10, 10));
    this.tweens.killTweensOf(t);
    this.tweens.add({ targets: t, scale: 1, angle: 0, duration: 380, ease: "Back.Out" });
    this.tweens.add({ targets: t, alpha: 0, delay: 900, duration: 300 });
  }

  bump(dist: number) {
    if (this.race.phase !== "shake") return;
    const me = this.race.racers[0];
    me.dist = Phaser.Math.Clamp(me.dist + dist, 0, FINISH);
    if (me.dist >= FINISH && me.finishedAt === null) me.finishedAt = this.time.now;
  }

  onInput() {
    unlock();
    const r = this.race;
    if (r.phase === "ready") return this.begin();
    if (r.phase !== "shake" && r.phase !== "look") return;
    const now = this.time.now;
    const res = addShake(r, now);
    const rig = this.rigs[0];
    if (res === "move") {
      if (now < this.boostUntil) this.bump(0.6);
      this.combo = now - this.lastMove < 700 ? this.combo + 1 : 1;
      this.lastMove = now;
      this.dust.explode(5, rig.c.x, rig.c.y);
      beep(300 + Math.min(this.combo, 30) * 20, 0.04, "square", 0.035);
      this.tweens.add({ targets: rig.body, scaleY: 0.8, scaleX: 1.2, duration: 70, yoyo: true });
      const tier = COMBOS.reduce((t, c, i) => (this.combo >= c[0] ? i : t), -1);
      if (tier > this.comboTier) {
        this.comboTier = tier;
        this.popText(this.comboText, `${COMBOS[tier][1]}\nx${this.combo}`, COMBOS[tier][2]);
        this.cameras.main.shake(150, 0.006 * (tier + 1));
        this.sparks.explode(14 + tier * 8, rig.c.x, rig.c.y - 40);
      }
    } else if (res === "caught") {
      this.combo = 0;
      this.comboTier = -1;
      this.bonk(0);
      this.eliminated(0);
      this.popText(this.comboText, ROASTS[Math.floor(Math.random() * ROASTS.length)], "#ff4d4d");
      this.cameras.main.shake(300, 0.02);
      this.cameras.main.flash(120, 255, 60, 60);
      beep(110, 0.3, "sawtooth", 0.1);
      navigator.vibrate?.(150);
    }
  }

  bonk(i: number) {
    const rig = this.rigs[i];
    const club = this.add.text(rig.c.x + 20, rig.c.y - 120, "🔨", { fontSize: "44px" }).setOrigin(0.5, 1).setDepth(75).setAngle(-60);
    this.tweens.add({
      targets: club,
      angle: 10,
      duration: 140,
      ease: "Quad.In",
      onComplete: () => {
        this.sparks.explode(16, rig.c.x, rig.c.y - 60);
        const stars = this.add.text(rig.c.x, rig.c.y - 90, "💫 BONK!", { fontFamily: FONT, fontSize: "16px", color: "#fff", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5).setDepth(76);
        this.tweens.add({ targets: [stars, club], y: "-=30", alpha: 0, delay: 400, duration: 500, onComplete: () => { stars.destroy(); club.destroy(); } });
        this.tweens.add({ targets: rig.body, scaleY: 0.4, scaleX: 1.5, duration: 90, yoyo: true, hold: 200, ease: "Quad.Out" });
      },
    });
  }

  collect(p: Pickup) {
    p.taken = true;
    const rig = this.rigs[0];
    this.tweens.killTweensOf(p.obj);
    this.tweens.add({ targets: p.obj, scale: 2.5, alpha: 0, duration: 300, onComplete: () => p.obj.destroy() });
    if (p.kind === "fish") {
      this.boostUntil = this.time.now + 2500;
      this.bump(1.5);
      this.popText(this.comboText, "FISH BOOST!", "#4cf0ff");
      this.cameras.main.flash(100, 120, 240, 255);
      this.sparks.explode(20, rig.c.x, rig.c.y - 30);
      jingle([660, 880, 1320], 0.06);
    } else if (p.kind === "cucumber") {
      this.bump(-2);
      this.popText(this.comboText, "AAAH! CUCUMBER!", "#7dff6b");
      this.tweens.add({ targets: rig.body, y: -70, duration: 180, yoyo: true, ease: "Quad.Out" });
      this.cameras.main.shake(250, 0.015);
      beep(900, 0.15, "sawtooth", 0.08);
    } else {
      this.bump(-1);
      this.popText(this.comboText, "YARN SPIN-OUT!", "#ff5edb");
      this.tweens.add({ targets: rig.body, angle: 720, duration: 700, ease: "Cubic.Out", onComplete: () => rig.body.setAngle(0) });
      beep(500, 0.3, "triangle", 0.08);
    }
  }

  drawRoad() {
    const g = this.road.clear();
    const top = this.camD + (H * 0.72) / PX + 3;
    const bot = this.camD - (H * 0.28) / PX - 3;
    for (const [w, col] of [[ROAD + 26, 0xffffff], [ROAD + 16, 0xe0241b], [ROAD, 0x4a4e69]] as const) {
      g.fillStyle(col);
      for (let d = bot; d < top; d += 0.12) g.fillCircle(roadX(d), worldY(d), w / 2);
    }
    g.fillStyle(0xffe14d);
    for (let d = Math.floor(bot); d < top; d += 1) g.fillCircle(roadX(d), worldY(d), 4);
  }

  update(_t: number, deltaMs: number) {
    const r = this.race;
    const now = this.time.now;
    const dt = Math.min(deltaMs, 50) / 1000;
    const caughtBefore = r.racers.map((b) => b.caughtAt);
    if (!this.ending) stepRace(r, now, dt);
    r.racers.forEach((b, i) => {
      if (i > 0 && b.caughtAt !== caughtBefore[i]) {
        this.bonk(i);
        this.eliminated(i);
      }
    });
    if (r.phase !== this.lastPhase) this.onPhase(r.phase);
    this.lastPhase = r.phase;

    if (r.phase === "countdown") {
      const n = 3 - Math.floor((now - r.phaseStart) / 1000);
      if (n !== this.lastCount && n > 0) {
        this.lastCount = n;
        this.popText(this.big, String(n), "#ffe14d");
        beep(440, 0.15);
        if (n === 3) getCommentator().stop();
      }
    }

    const elapsed = now - r.phaseStart;
    const dur = phaseDuration(r.phase);
    if (r.phase === "shake" || r.phase === "look") {
      this.timerBar.width = 260 * Math.max(0, 1 - elapsed / dur);
      this.timerBar.fillColor = r.phase === "shake" ? 0x4cd964 : 0xff3b3b;
      const sec = Math.ceil((dur - elapsed) / 1000);
      if (sec !== this.lastTick && sec <= 3 && sec > 0) {
        this.lastTick = sec;
        beep(r.phase === "look" ? 660 : 880, 0.05, "triangle", 0.05);
      }
      this.roundText.setText(`ROUND ${Math.min(ROUNDS, Math.floor(r.step / 2) + 1)}/${ROUNDS}`);
    }

    const rate = r.phase === "shake" ? playerRate(r, now, 1000) : 0;
    this.speedBar.width = Phaser.Math.Linear(this.speedBar.width, Math.min(260, (rate / 6) * 260), 0.2);
    if (r.phase !== "ready" && r.phase !== "countdown") {
      const pos = position(r);
      if (pos !== this.lastPos) {
        this.tweens.add({ targets: this.posText, scale: { from: 1.6, to: 1 }, duration: 260, ease: "Back.Out" });
        this.lastPos = pos;
      }
      this.posText.setText(ord(pos));
    }

    const me = r.racers[0];
    this.camD = Phaser.Math.Linear(this.camD, me.dist, 0.1);
    this.cameras.main.scrollY = worldY(this.camD) - H * 0.72;
    this.drawRoad();

    if (r.phase === "shake") for (const p of this.pickups) if (!p.taken && me.dist >= p.d) this.collect(p);

    r.racers.forEach((b, i) => {
      const rig = this.rigs[i];
      const tx = roadX(b.dist) + laneOff(i);
      const ty = worldY(b.dist);
      rig.c.x = rig.c.x ? Phaser.Math.Linear(rig.c.x, tx, 0.3) : tx;
      rig.c.y = rig.c.y ? Phaser.Math.Linear(rig.c.y, ty, 0.3) : ty;
      const ahead = roadX(b.dist + 0.6) - roadX(b.dist);
      rig.c.setAngle(Phaser.Math.Linear(rig.c.angle, ahead * 0.9, 0.2));
      const moving = now - b.lastMove < 250 && r.phase === "shake";
      const ph = now / (moving ? 55 : 400) + i;
      rig.legs.forEach((l, k) => (l.y = -4 + (moving ? Math.sin(ph + k * Math.PI) * 6 : 0)));
      if (!this.tweens.isTweening(rig.body)) rig.body.y = moving ? -Math.abs(Math.sin(ph)) * 7 : 0;
      rig.ears.forEach((e, k) => e.setAngle(Math.sin(now / 160 + k * 2 + i) * (moving ? 18 : 6)));
      const wag = Math.sin(now / (moving ? 80 : 300) + i) * 20;
      rig.tail.clear().lineStyle(8, hex(b.cat.body)).beginPath().moveTo(0, -14);
      rig.tail.lineTo(22, -30).lineTo(26 + wag * 0.4, -52 + wag * 0.2).strokePath();
      rig.label.setPosition(rig.c.x, rig.c.y - 92);
    });

    const p0 = this.rigs[0].c;
    if (this.combo >= 8 && now - this.lastMove < 600) this.trail.emitParticleAt(p0.x + Phaser.Math.Between(-10, 10), p0.y - 10, 2);
    if (now < this.boostUntil && Math.random() < 0.5) this.trail.emitParticleAt(p0.x, p0.y, 1);

    if (r.phase === "finished" && !this.ending) this.end();
  }

  quipTimer = 0;

  onPhase(p: Phase) {
    this.lastTick = -1;
    const cm = getCommentator();
    const round = Math.min(ROUNDS, Math.floor(this.race.step / 2) + 1); // a step is a shake or a look, a round is both
    clearInterval(this.quipTimer);
    if (p === "shake") {
      cm.say("round_start", { round });
      this.quipTimer = window.setInterval(() => { if (!cm.isBusy()) cm.say(Math.random() < 0.5 ? "shake_fast" : "shake_slow", { round }); }, 4500);
    } else if (p === "look") cm.say("look", { round });
    if (p === "shake") {
      this.popText(this.big, this.race.step === 0 ? "GO!" : "SHAKE!", "#4cd964");
      this.tweens.add({ targets: this.tint, fillAlpha: 0, duration: 200 });
      jingle([523, 659, 784]);
      this.cameras.main.flash(120, 76, 217, 100);
      this.sfx(this.race.step === 0 ? "go" : "round", 0, round);
      this.sfx("shake", 1100, round);
      if (this.race.step > 0) this.turnGuard(false);
      this.setLight(true);
      this.rain.stop();
    } else if (p === "look") {
      this.popText(this.big, "FREEZE!", "#ff3b3b");
      this.tint.fillColor = 0xff0000;
      this.tweens.add({ targets: this.tint, fillAlpha: 0.18, duration: 200 });
      jingle([784, 523, 330]);
      this.sfx("look", 0, round);
      this.turnGuard(true);
      this.setLight(false);
      this.cameras.main.shake(200, 0.01);
      this.combo = 0;
      this.comboTier = -1;
      if (Math.random() < 0.6) this.rain.start();
    }
  }

  roundHead(id: string) {
    const key = `headc_${id}`;
    if (this.textures.exists(key)) return key;
    if (!this.textures.exists(`head_${id}`)) return null;
    const src = this.textures.get(`head_${id}`).getSourceImage() as HTMLImageElement;
    const size = 128;
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return null;
    const ctx = tex.getContext();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();
    const m = Math.min(src.width, src.height);
    ctx.drawImage(src, (src.width - m) / 2, (src.height - m) / 2, m, m, 0, 0, size, size);
    ctx.restore();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#1a1a2e";
    ctx.stroke();
    tex.refresh();
    return key;
  }

  makeLight() {
    const box = this.add.container(W - 44, 150).setScrollFactor(0).setDepth(98);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-30, -54, 64, 124, 18);
    g.fillStyle(0x1a1a2e).fillRoundedRect(-32, -58, 64, 124, 18);
    g.lineStyle(4, 0xffe14d).strokeRoundedRect(-32, -58, 64, 124, 18);
    g.fillStyle(0x1a1a2e).fillRect(-4, 66, 8, 14);
    const red = this.add.circle(0, -26, 22, 0xff3b3b).setStrokeStyle(4, 0x000000).setAlpha(0.25);
    const green = this.add.circle(0, 30, 22, 0x4cd964).setStrokeStyle(4, 0x000000).setAlpha(0.25);
    const label = this.add
      .text(0, 96, "READY", { fontFamily: FONT, fontSize: "14px", color: "#ffe14d", stroke: "#1a1a2e", strokeThickness: 5 })
      .setOrigin(0.5);
    box.add([g, red, green, label]);
    this.light = { red, green, label, box };
  }

  setLight(go: boolean) {
    const { red, green, label, box } = this.light;
    red.setAlpha(go ? 0.25 : 1).setScale(go ? 1 : 1.12);
    green.setAlpha(go ? 1 : 0.25).setScale(go ? 1.12 : 1);
    label.setText(go ? "SHAKE!" : "STOP!").setColor(go ? "#4cd964" : "#ff3b3b");
    this.tweens.killTweensOf([red, green]);
    this.tweens.add({ targets: go ? green : red, alpha: 0.65, yoyo: true, repeat: -1, duration: go ? 260 : 180 });
    this.tweens.add({ targets: box, scale: { from: 1.25, to: 1 }, duration: 300, ease: "Back.Out" });
    this.tint.fillColor = go ? 0x2bff6a : 0xff0000;
    this.tint.fillAlpha = go ? 0.16 : this.tint.fillAlpha;
    if (go) this.tweens.add({ targets: this.tint, fillAlpha: 0.04, duration: 600 });
  }

  eliminated(i: number) {
    const rig = this.rigs[i];
    const { x, y } = rig.c;
    const splat = this.add.graphics().setDepth(74);
    splat.fillStyle(0xd7261e, 0.85);
    for (let k = 0; k < 9; k++) splat.fillCircle(x + Phaser.Math.Between(-30, 30), y + Phaser.Math.Between(-60, 4), Phaser.Math.Between(6, 16));
    splat.fillCircle(x, y - 26, 24);
    const t = this.add
      .text(x, y - 130, "ELIMINATED...", { fontFamily: FONT, fontSize: i === 0 ? "24px" : "15px", color: "#ff3b3b", stroke: "#000", strokeThickness: 5, align: "center" })
      .setOrigin(0.5)
      .setDepth(112)
      .setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: "Back.Out" });
    this.time.delayedCall(650, () => t.setText("ELIMINATED...\njk -2s").setColor("#ffe14d"));
    this.tweens.add({ targets: [t, splat], alpha: 0, delay: 1700, duration: 400, onComplete: () => { t.destroy(); splat.destroy(); } });
    const b = this.race.racers[i];
    if (i === 0) this.bump(-1.2);
    else b.dist = Math.max(0, b.dist - 1.2);
    this.tweens.add({ targets: rig.body, x: Phaser.Math.Between(-24, 24), angle: Phaser.Math.Between(-35, 35), duration: 160, yoyo: true, ease: "Quad.Out", onComplete: () => rig.body.setAngle(0).setX(0) });
  }

  end() {
    this.ending = true;
    const r = this.race;
    this.rain.stop();
    this.popText(this.big, "FINISH!", "#ffffff");
    jingle([523, 659, 784, 1046], 0.15);
    this.cameras.main.flash(300, 255, 255, 255);
    this.confetti.explode(position(r) === 1 ? 160 : 70);
    this.time.delayedCall(0, () => {
      playCallout("finish");
      getCommentator().say(position(r) === 1 ? "finish_win" : "finish_lose", { you: this.nickname }); // after the callout, which would cancel it
    });
    if (position(r) === 1) this.sfx("win", 700);
    this.tweens.add({ targets: this.tint, fillAlpha: 0, duration: 300 });
    this.tweens.timeScale = 0.3;
    this.cameras.main.zoomTo(1.4, 700, "Sine.easeInOut", true);
    const summary: RaceSummary = {
      nickname: this.nickname,
      catId: r.racers[0].cat.id,
      position: position(r),
      totalShakes: r.totalShakes,
      topSpeed: r.topSpeed,
      timeMs: Math.max(0, r.endTime - r.startTime),
      caught: r.caught,
      podium: standings(r).map((b) => ({ name: b.name, catId: b.cat.id, isPlayer: b.isPlayer })),
    };
    this.time.delayedCall(1800, () => {
      this.tweens.timeScale = 1;
      this.scene.start("podium", summary);
    });
  }
}
