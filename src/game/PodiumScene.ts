import Phaser from "phaser";
import { CATS } from "@/lib/cats";
import { saveRaceResult } from "@/lib/supabase";
import { jingle } from "./audio";
import { makeCatTextures, makeWorldTextures } from "./textures";
import { H, ord, W, type RaceSummary } from "./RaceScene";

const FONT = '"Press Start 2P", monospace';

export class PodiumScene extends Phaser.Scene {
  constructor() {
    super("podium");
  }

  create(s: RaceSummary) {
    makeWorldTextures(this);
    CATS.forEach((c) => makeCatTextures(this, c));
    this.cameras.main.setZoom(1);
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x1b1d4a, 0x1b1d4a, 0x6b3fa0, 0x6b3fa0, 1);
    sky.fillRect(0, 0, W, H);
    this.add.tileSprite(0, 120, W, 170, "near").setOrigin(0).setAlpha(0.35);

    const t = (x: number, y: number, str: string, size: number, color = "#ffffff") =>
      this.add
        .text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, stroke: "#000", strokeThickness: 5, align: "center" })
        .setOrigin(0.5);

    const title = t(W / 2, 60, s.position === 1 ? "WINNER!" : `${ord(s.position)} PLACE`, 30, s.position === 1 ? "#ffe14d" : "#ffffff");
    title.setScale(0.2);
    this.tweens.add({ targets: title, scale: 1, duration: 600, ease: "Back.Out" });

    const slots = [
      { x: W / 2, h: 120, c: 0xffd23f },
      { x: W / 2 - 115, h: 85, c: 0xc0c0c0 },
      { x: W / 2 + 115, h: 60, c: 0xcd7f32 },
    ];
    const base = 400;
    s.podium.slice(0, 3).forEach((p, i) => {
      const sl = slots[i];
      this.add.rectangle(sl.x, base, 100, sl.h, sl.c).setOrigin(0.5, 1).setStrokeStyle(4, 0x000000);
      t(sl.x, base - sl.h / 2, String(i + 1), 26, "#000000").setStroke("#ffffff", 3);
      const cat = this.add.sprite(sl.x, base - sl.h, `cat_${p.catId}_0`).setOrigin(0.5, 1).setScale(3.5);
      cat.play(`run_${p.catId}`);
      this.tweens.add({ targets: cat, y: cat.y - 12, yoyo: true, repeat: -1, duration: 300 + i * 80, ease: "Sine.InOut" });
      t(sl.x, base - sl.h - 70, p.name, 9, p.isPlayer ? "#ffe14d" : "#ffffff");
    });
    const fourth = s.podium[3];
    if (fourth) t(W / 2, base + 22, `4th: ${fourth.name}${fourth.isPlayer ? " (you)" : ""}`, 9, "#ff9b9b");

    const secs = (s.timeMs / 1000).toFixed(1);
    t(
      W / 2,
      500,
      `SHAKES  ${s.totalShakes}\nTOP SPEED  ${s.topSpeed.toFixed(1)}/s\nTIME  ${secs}s\nCAUGHT  ${s.caught}x`,
      12
    ).setLineSpacing(10);

    const button = (y: number, label: string, color: number, onClick: () => void) => {
      const r = this.add.rectangle(W / 2, y, 240, 48, color).setStrokeStyle(4, 0x000000).setInteractive({ useHandCursor: true });
      t(W / 2, y, label, 16);
      r.on("pointerdown", () => {
        this.tweens.add({ targets: r, scale: 0.92, duration: 60, yoyo: true });
        this.time.delayedCall(120, onClick);
      });
    };
    button(610, "REMATCH", 0xd7261e, () => this.scene.start("race"));
    button(670, "HOME", 0x2f6fd6, () => this.game.events.emit("home"));

    const confetti = this.add.particles(0, -10, "dust", {
      x: { min: 0, max: W },
      speedY: { min: 80, max: 220 },
      speedX: { min: -60, max: 60 },
      rotate: { min: 0, max: 360 },
      scale: { min: 1, max: 2.2 },
      lifespan: 4000,
      gravityY: 60,
      frequency: 30,
      tint: [0xff3b3b, 0xffe14d, 0x4cd964, 0x3fa9f5, 0xff5edb, 0xffffff],
    });
    confetti.setDepth(100);
    if (s.position !== 1) this.time.delayedCall(2500, () => confetti.stop());
    jingle(s.position === 1 ? [523, 659, 784, 1046, 784, 1046] : [392, 349, 330, 262], 0.14);

    void saveRaceResult({
      nickname: s.nickname,
      cat_id: s.catId,
      cat_image_url: null,
      mode: "arcade",
      finish_position: s.position,
      total_shakes: s.totalShakes,
      top_speed: Number(s.topSpeed.toFixed(2)),
      finish_time_ms: Math.round(s.timeMs),
    });
  }
}
