import Phaser from "phaser";
import { CATS, getCat } from "@/lib/cats";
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
import { makeCatTextures, makeWorldTextures } from "./textures";

export const W = 390;
export const H = 720;
const TRACK_Y = 420;
const LANE_H = 70;
const PX_PER_UNIT = 22;
const PLAYER_X = 120;
const FONT = '"Press Start 2P", monospace';
const ROASTS = [
  "CAUGHT! Sit. STAY.",
  "Busted, you absolute muppet",
  "The Queen's guard moves less",
  "Statue mode: FAILED",
  "Oi! I SAW that!",
  "Paws OFF the throttle!",
];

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

export class RaceScene extends Phaser.Scene {
  race!: Race;
  cats: Phaser.GameObjects.Sprite[] = [];
  labels: Phaser.GameObjects.Text[] = [];
  far!: Phaser.GameObjects.TileSprite;
  near!: Phaser.GameObjects.TileSprite;
  street!: Phaser.GameObjects.TileSprite;
  track!: Phaser.GameObjects.TileSprite;
  tint!: Phaser.GameObjects.Rectangle;
  bus!: Phaser.GameObjects.Image;
  cab!: Phaser.GameObjects.Image;
  finish!: Phaser.GameObjects.TileSprite;
  dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  lines: Phaser.GameObjects.Rectangle[] = [];
  big!: Phaser.GameObjects.Text;
  hint!: Phaser.GameObjects.Text;
  roundText!: Phaser.GameObjects.Text;
  posText!: Phaser.GameObjects.Text;
  speedText!: Phaser.GameObjects.Text;
  speedBar!: Phaser.GameObjects.Rectangle;
  timerBar!: Phaser.GameObjects.Rectangle;
  comboText!: Phaser.GameObjects.Text;
  roastText!: Phaser.GameObjects.Text;
  lastPhase: Phase = "ready";
  lastArrow = "";
  combo = 0;
  lastMove = 0;
  camDist = 0;
  scroll = 0;
  lastCount = -1;
  lastTick = -1;
  ending = false;
  nickname = "You";

  constructor() {
    super("race");
  }

  create() {
    this.cats = [];
    this.labels = [];
    this.lines = [];
    this.lastPhase = "ready";
    this.combo = 0;
    this.camDist = 0;
    this.scroll = 0;
    this.lastCount = -1;
    this.lastTick = -1;
    this.ending = false;
    this.tweens.timeScale = 1;
    this.anims.globalTimeScale = 1;

    const profile = loadProfile();
    this.nickname = profile.nickname.trim() || "You";
    const playerCat = getCat(profile.catId);
    this.race = createRace(this.nickname, playerCat, null);
    const want = ["nyan", "grumpy", "pop", "maxwell"].filter((id) => id !== playerCat.id).slice(0, 3);
    this.race.racers.slice(1).forEach((b, i) => {
      b.cat = getCat(want[i]);
      b.name = b.cat.name;
    });

    makeWorldTextures(this);
    CATS.forEach((c) => makeCatTextures(this, c));

    const sky = this.add.graphics();
    sky.fillGradientStyle(0x1b1d4a, 0x1b1d4a, 0xf08a5d, 0xf08a5d, 1);
    sky.fillRect(0, 0, W, 380);
    this.add.circle(320, 110, 22, 0xffe9a8, 0.9);
    this.far = this.add.tileSprite(0, 210, W, 120, "far").setOrigin(0).setAlpha(0.9);
    this.near = this.add.tileSprite(0, 210, W, 170, "near").setOrigin(0);
    this.street = this.add.tileSprite(0, 380, W, 40, "street").setOrigin(0);
    this.bus = this.add.image(-80, 392, "bus").setScale(1.1);
    this.cab = this.add.image(W + 60, 402, "cab").setScale(1.2).setFlipX(true);
    this.track = this.add.tileSprite(0, TRACK_Y, W, 280, "track").setOrigin(0);
    this.add.rectangle(0, 700, W, 20, 0xe8e2d0).setOrigin(0);
    this.finish = this.add.tileSprite(-100, TRACK_Y, 16, 280, "checker").setOrigin(0.5, 0);
    this.tint = this.add.rectangle(0, 0, W, H, 0x00ff66, 0).setOrigin(0).setDepth(5);

    this.race.racers.forEach((r, i) => {
      const y = TRACK_Y + i * LANE_H + 52;
      const anim = makeCatTextures(this, r.cat);
      const s = this.add.sprite(PLAYER_X, y, `cat_${r.cat.id}_0`).setOrigin(0.5, 1).setScale(3).setDepth(10 + i);
      s.play(anim);
      s.anims.pause();
      this.cats.push(s);
      const label = this.add
        .text(PLAYER_X, y - 50, r.isPlayer ? `▼ ${r.name}` : r.name, {
          fontFamily: FONT,
          fontSize: "9px",
          color: r.isPlayer ? "#ffe14d" : "#ffffff",
          stroke: "#000",
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(20);
      this.labels.push(label);
    });

    this.dust = this.add.particles(0, 0, "dust", {
      speed: { min: 40, max: 140 },
      angle: { min: 160, max: 220 },
      lifespan: 450,
      scale: { start: 1.6, end: 0 },
      alpha: { start: 0.9, end: 0 },
      gravityY: -60,
      tint: [0xe8d9b5, 0xcbb48a, 0xffffff],
      emitting: false,
    });
    this.dust.setDepth(15);

    for (let i = 0; i < 14; i++) {
      this.lines.push(this.add.rectangle(-100, 0, 40, 2, 0xffffff, 0.7).setDepth(30).setVisible(false));
    }

    // HUD
    this.add.rectangle(0, 0, W, 96, 0x000000, 0.55).setOrigin(0).setDepth(40);
    const hud = { fontFamily: FONT, fontSize: "12px", color: "#ffffff", stroke: "#000", strokeThickness: 3 };
    this.roundText = this.add.text(12, 12, "ROUND 1/3", hud).setDepth(41);
    this.posText = this.add.text(W - 12, 8, "1st", { ...hud, fontSize: "26px", color: "#ffe14d" }).setOrigin(1, 0).setDepth(41);
    this.add.rectangle(12, 36, 250, 12, 0x333333).setOrigin(0).setDepth(41);
    this.timerBar = this.add.rectangle(12, 36, 250, 12, 0x4cd964).setOrigin(0).setDepth(42);
    this.speedText = this.add.text(12, 58, "0.0 shakes/s", { ...hud, fontSize: "10px" }).setDepth(41);
    this.add.rectangle(12, 78, 250, 8, 0x333333).setOrigin(0).setDepth(41);
    this.speedBar = this.add.rectangle(12, 78, 0, 8, 0xff9f1c).setOrigin(0).setDepth(42);

    this.big = this.add
      .text(W / 2, 250, "", { fontFamily: FONT, fontSize: "52px", color: "#ffffff", stroke: "#000", strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(50);
    this.hint = this.add
      .text(W / 2, 330, "TAP / SHAKE / SPACE\nTO START", {
        fontFamily: FONT,
        fontSize: "14px",
        color: "#ffffff",
        stroke: "#000",
        strokeThickness: 4,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(50);
    this.tweens.add({ targets: this.hint, alpha: 0.3, yoyo: true, repeat: -1, duration: 500 });
    this.comboText = this.add
      .text(W / 2, 150, "", { fontFamily: FONT, fontSize: "20px", color: "#ff5edb", stroke: "#000", strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(50);
    this.roastText = this.add
      .text(W / 2, 360, "", {
        fontFamily: FONT,
        fontSize: "13px",
        color: "#ff4d4d",
        stroke: "#000",
        strokeThickness: 4,
        align: "center",
        wordWrap: { width: W - 30 },
      })
      .setOrigin(0.5)
      .setDepth(50);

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
    this.events.once("shutdown", () => {
      this.game.events.off("shake", onShake);
      this.game.events.off("start", onStart);
    });
  }

  begin() {
    if (this.race.phase !== "ready") return;
    unlock();
    this.hint.setVisible(false);
    startCountdown(this.race, this.time.now);
  }

  onInput() {
    unlock();
    const r = this.race;
    if (r.phase === "ready") return this.begin();
    const now = this.time.now;
    const res = addShake(r, now);
    const me = this.cats[0];
    if (res === "move") {
      this.combo = now - this.lastMove < 700 ? this.combo + 1 : 1;
      this.lastMove = now;
      this.dust.explode(7, me.x - 30, me.y - 4);
      beep(300 + Math.min(this.combo, 30) * 20, 0.04, "square", 0.04);
      this.tweens.add({ targets: me, scaleY: 2.6, scaleX: 3.4, duration: 60, yoyo: true });
      if (this.combo >= 5) {
        this.comboText.setText(`x${this.combo} COMBO!`).setScale(1.4).setAlpha(1);
        this.tweens.killTweensOf(this.comboText);
        this.tweens.add({ targets: this.comboText, scale: 1, duration: 160, ease: "Back.Out" });
        this.tweens.add({ targets: this.comboText, alpha: 0, delay: 700, duration: 300 });
      }
    } else if (res === "caught") {
      this.combo = 0;
      this.stumble(0);
      beep(110, 0.3, "sawtooth", 0.1);
      this.cameras.main.shake(250, 0.015);
      this.roastText.setText(ROASTS[Math.floor(Math.random() * ROASTS.length)]).setAlpha(1).setScale(0.5);
      this.tweens.killTweensOf(this.roastText);
      this.tweens.add({ targets: this.roastText, scale: 1, duration: 200, ease: "Back.Out" });
      this.tweens.add({ targets: this.roastText, alpha: 0, delay: 1300, duration: 400 });
      navigator.vibrate?.(150);
    }
  }

  stumble(i: number) {
    const s = this.cats[i];
    this.tweens.add({ targets: s, angle: { from: -25, to: 0 }, duration: 500, ease: "Bounce.Out" });
    s.setTint(0xff6666);
    this.time.delayedCall(500, () => s.clearTint());
  }

  shout(text: string, color: string) {
    this.big.setText(text).setColor(color).setScale(0.2).setAlpha(1).setAngle(-8);
    this.tweens.killTweensOf(this.big);
    this.tweens.add({ targets: this.big, scale: 1, angle: 0, duration: 450, ease: "Back.Out" });
    this.tweens.add({ targets: this.big, alpha: 0, delay: 900, duration: 300 });
  }

  update(_t: number, deltaMs: number) {
    const r = this.race;
    const now = this.time.now;
    const dt = Math.min(deltaMs, 50) / 1000;
    const caughtBefore = r.racers.map((b) => b.caughtAt);
    if (!this.ending) stepRace(r, now, dt);
    r.racers.forEach((b, i) => {
      if (i > 0 && b.caughtAt !== caughtBefore[i]) this.stumble(i);
    });

    if (r.phase !== this.lastPhase) this.onPhase(r.phase);
    this.lastPhase = r.phase;

    if (r.phase === "countdown") {
      const n = 3 - Math.floor((now - r.phaseStart) / 1000);
      if (n !== this.lastCount && n > 0) {
        this.lastCount = n;
        this.shout(String(n), "#ffe14d");
        beep(440, 0.15);
      }
    }

    const elapsed = now - r.phaseStart;
    const dur = phaseDuration(r.phase);
    if (r.phase === "shake" || r.phase === "look") {
      this.timerBar.width = 250 * Math.max(0, 1 - elapsed / dur);
      this.timerBar.fillColor = r.phase === "shake" ? 0x4cd964 : 0xff3b3b;
      const sec = Math.ceil((dur - elapsed) / 1000);
      if (sec !== this.lastTick && sec <= 3 && sec > 0) {
        this.lastTick = sec;
        beep(r.phase === "look" ? 660 : 880, 0.05, "triangle", 0.06);
      }
      this.roundText.setText(`ROUND ${Math.min(ROUNDS, Math.floor(r.step / 2) + 1)}/${ROUNDS}`);
    }

    const rate = r.phase === "shake" ? playerRate(r, now, 1000) : 0;
    this.speedText.setText(`${rate.toFixed(1)} shakes/s`);
    this.speedBar.width = Phaser.Math.Linear(this.speedBar.width, Math.min(250, (rate / 6) * 250), 0.2);
    if (r.phase !== "ready" && r.phase !== "countdown") this.posText.setText(ord(position(r)));

    const me = r.racers[0];
    const prevCam = this.camDist;
    this.camDist = Phaser.Math.Linear(this.camDist, me.dist, 0.12);
    const v = (this.camDist - prevCam) * PX_PER_UNIT;
    this.scroll += v;
    this.far.tilePositionX = this.scroll * 0.15;
    this.near.tilePositionX = this.scroll * 0.35;
    this.street.tilePositionX = this.scroll * 0.6;
    this.track.tilePositionX = this.scroll;

    this.bus.x += 60 * dt - v * 0.6;
    if (this.bus.x > W + 80) this.bus.x = -80 - Math.random() * 200;
    if (this.bus.x < -400) this.bus.x = W + 60;
    this.cab.x -= 110 * dt + v * 0.6;
    if (this.cab.x < -60) this.cab.x = W + 60 + Math.random() * 200;

    r.racers.forEach((b, i) => {
      const s = this.cats[i];
      const x = Phaser.Math.Clamp(PLAYER_X + (b.dist - this.camDist) * PX_PER_UNIT, 24, W - 24);
      s.x = Phaser.Math.Linear(s.x, x, 0.3);
      this.labels[i].x = Phaser.Math.Clamp(s.x, this.labels[i].width / 2 + 4, W - this.labels[i].width / 2 - 4);
      const moving = now - b.lastMove < 250 && r.phase === "shake";
      if (moving && s.anims.isPaused) s.anims.resume();
      if (!moving && !s.anims.isPaused) s.anims.pause();
      s.y = TRACK_Y + i * LANE_H + 52 - (moving ? Math.abs(Math.sin(now / 60 + i)) * 3 : 0);
    });

    this.finish.x = PLAYER_X + (FINISH - this.camDist) * PX_PER_UNIT + 30;

    const fast = rate >= 4;
    this.lines.forEach((l) => {
      if (l.visible) {
        l.x -= 900 * dt;
        if (l.x < -50) l.setVisible(false);
      } else if (fast && Math.random() < 0.15) {
        l.setPosition(W + 20, Phaser.Math.Between(110, 700)).setSize(Phaser.Math.Between(20, 70), 2).setVisible(true);
      }
    });
    if (rate >= 5 && Math.random() < 0.1) this.cameras.main.shake(80, 0.004);

    if (r.phase === "finished" && !this.ending) this.end();
  }

  onPhase(p: Phase) {
    this.lastTick = -1;
    if (p === "shake") {
      this.shout("SHAKE!", "#4cd964");
      this.tint.fillColor = 0x00ff66;
      this.tweens.add({ targets: this.tint, fillAlpha: 0.12, duration: 200 });
      jingle([523, 659, 784]);
    } else if (p === "look") {
      this.shout("LOOK!", "#ff3b3b");
      this.tint.fillColor = 0xff0000;
      this.tweens.add({ targets: this.tint, fillAlpha: 0.2, duration: 200 });
      jingle([784, 523, 330]);
      this.combo = 0;
    }
  }

  end() {
    this.ending = true;
    const r = this.race;
    this.shout("FINISH!", "#ffffff");
    jingle([523, 659, 784, 1046], 0.15);
    this.tweens.add({ targets: this.tint, fillAlpha: 0, duration: 300 });
    this.tweens.timeScale = 0.35;
    this.anims.globalTimeScale = 0.35;
    this.cameras.main.zoomTo(1.25, 600, "Sine.easeInOut", true);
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
    this.time.delayedCall(800, () => {
      this.tweens.timeScale = 1;
      this.anims.globalTimeScale = 1;
      this.scene.start("podium", summary);
    });
  }
}
