import Phaser from "phaser";
import type { Cat } from "@/lib/cats";

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;

function px(g: Phaser.GameObjects.Graphics, color: number, x: number, y: number, w = 1, h = 1) {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
}

export const CAT_W = 22;
export const CAT_H = 15;

function drawCat(g: Phaser.GameObjects.Graphics, cat: Cat, frame: number) {
  const body = hex(cat.body);
  const accent = hex(cat.accent);
  const dark = Phaser.Display.Color.IntegerToColor(body).darken(30).color;
  const tailY = frame % 2 === 0 ? 3 : 5;
  if (cat.id === "nyan") {
    const rainbow = [0xff3b3b, 0xff9f1c, 0xffe14d, 0x4cd964, 0x3fa9f5, 0x8e5cff];
    rainbow.forEach((c, i) => px(g, c, 0, 4 + i, 4, 1));
  }
  px(g, dark, 1, tailY, 2, 2);
  px(g, dark, 3, 5, 2, 2);
  px(g, body, 4, 5, 12, 6);
  px(g, accent, 7, 9, 7, 2);
  px(g, body, 13, 2, 7, 7);
  px(g, body, 13, 0, 2, 2);
  px(g, body, 18, 0, 2, 2);
  px(g, 0xff9bb5, 14, 1, 1, 1);
  px(g, 0xff9bb5, 18, 1, 1, 1);
  px(g, accent, 15, 6, 4, 3);
  px(g, 0x111111, 15, 4, 1, 1);
  px(g, 0x111111, 18, 4, 1, 1);
  if (cat.id === "grumpy") {
    px(g, 0x111111, 15, 3, 1, 1);
    px(g, 0x111111, 18, 3, 1, 1);
    px(g, 0x111111, 16, 8, 2, 1);
  }
  if (cat.id === "pop") px(g, 0x331111, 16, 7, 2, 2);
  else px(g, 0xff6b8a, 16, 6, 2, 1);
  if (cat.id === "maxwell") px(g, 0xffffff, 16, 2, 2, 2);
  const legs = [
    [5, 7, 12, 14],
    [4, 8, 11, 15],
    [5, 7, 12, 14],
    [6, 6, 13, 13],
  ][frame];
  const lift = [
    [0, 1, 0, 1],
    [1, 0, 1, 0],
    [1, 0, 1, 0],
    [0, 1, 0, 1],
  ][frame];
  legs.forEach((x, i) => px(g, i % 2 ? dark : body, x, 11, 2, 3 - lift[i]));
}

export function makeCatTextures(scene: Phaser.Scene, cat: Cat) {
  for (let f = 0; f < 4; f++) {
    const key = `cat_${cat.id}_${f}`;
    if (scene.textures.exists(key)) continue;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawCat(g, cat, f);
    g.generateTexture(key, CAT_W, CAT_H);
    g.destroy();
  }
  const anim = `run_${cat.id}`;
  if (!scene.anims.exists(anim)) {
    scene.anims.create({
      key: anim,
      frames: [0, 1, 2, 3].map((f) => ({ key: `cat_${cat.id}_${f}` })),
      frameRate: 10,
      repeat: -1,
    });
  }
  return anim;
}

function once(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

export function makeWorldTextures(scene: Phaser.Scene) {
  once(scene, "px", 2, 2, (g) => px(g, 0xffffff, 0, 0, 2, 2));
  once(scene, "dust", 4, 4, (g) => px(g, 0xffffff, 0, 0, 4, 4));

  once(scene, "far", 260, 120, (g) => {
    const c = 0x4a4f7a;
    px(g, c, 0, 80, 260, 40);
    for (let i = 0; i < 9; i++) px(g, c, i * 30, 60 + ((i * 37) % 25), 22, 60);
    // London Eye
    g.lineStyle(2, 0x6a70a8, 1);
    g.strokeCircle(70, 50, 36);
    for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2;
      g.lineBetween(70, 50, 70 + Math.cos(t) * 36, 50 + Math.sin(t) * 36);
      px(g, 0xb7c0ff, 70 + Math.cos(t) * 36 - 2, 50 + Math.sin(t) * 36 - 2, 4, 3);
    }
    g.lineBetween(70, 50, 56, 120);
    g.lineBetween(70, 50, 84, 120);
    // Shard
    g.fillStyle(0x5a6090, 1);
    g.fillTriangle(200, 120, 214, 10, 228, 120);
  });

  once(scene, "near", 300, 170, (g) => {
    const cols = [0x2c2f4e, 0x34385c, 0x282a44];
    const xs = [0, 34, 70, 150, 190, 236, 266];
    xs.forEach((x, i) => {
      const h = 70 + ((i * 53) % 50);
      px(g, cols[i % 3], x, 170 - h, 32, h);
      for (let wy = 170 - h + 6; wy < 165; wy += 10)
        for (let wx = x + 4; wx < x + 28; wx += 8) px(g, (wx + wy) % 3 ? 0xffd66b : 0x3b3f66, wx, wy, 4, 5);
    });
    // Big Ben
    const bx = 108;
    px(g, 0x8a7448, bx, 40, 30, 130);
    px(g, 0x6d5a37, bx + 4, 50, 22, 120);
    px(g, 0xf3e7c4, bx + 5, 48, 20, 20);
    px(g, 0x222222, bx + 14, 52, 2, 9);
    px(g, 0x222222, bx + 14, 57, 7, 2);
    g.fillStyle(0x6d5a37, 1);
    g.fillTriangle(bx - 2, 40, bx + 15, 0, bx + 32, 40);
    px(g, 0xffd66b, bx + 14, 0, 2, 4);
    for (let wy = 80; wy < 165; wy += 14) px(g, 0xffd66b, bx + 12, wy, 6, 6);
  });

  once(scene, "street", 64, 40, (g) => {
    px(g, 0x9a9a9a, 0, 0, 64, 6);
    px(g, 0x3a3a46, 0, 6, 64, 34);
    px(g, 0xffffff, 0, 22, 24, 2);
  });

  once(scene, "track", 64, 280, (g) => {
    px(g, 0x3f8f3f, 0, 0, 64, 280);
    for (let i = 0; i < 4; i++) {
      px(g, i % 2 ? 0x4ea04e : 0x479847, 0, i * 70, 64, 70);
      px(g, 0xc9e6a0, 0, i * 70, 64, 2);
      px(g, 0xc9e6a0, (i * 16) % 64, i * 70 + 34, 6, 2);
    }
  });

  once(scene, "bus", 60, 34, (g) => {
    px(g, 0xd7261e, 0, 0, 60, 28);
    px(g, 0xa31a14, 0, 13, 60, 2);
    for (let i = 0; i < 6; i++) {
      px(g, 0xbfe3ff, 3 + i * 9, 3, 7, 7);
      px(g, 0xbfe3ff, 3 + i * 9, 16, 7, 7);
    }
    px(g, 0x111111, 8, 27, 9, 7);
    px(g, 0x111111, 44, 27, 9, 7);
  });

  once(scene, "cab", 40, 20, (g) => {
    px(g, 0x1a1a1a, 0, 7, 40, 9);
    px(g, 0x1a1a1a, 8, 0, 22, 8);
    px(g, 0xbfe3ff, 11, 2, 7, 5);
    px(g, 0xbfe3ff, 20, 2, 7, 5);
    px(g, 0xffd66b, 17, 0, 4, 1);
    px(g, 0x555555, 5, 15, 7, 5);
    px(g, 0x555555, 28, 15, 7, 5);
  });

  once(scene, "checker", 16, 280, (g) => {
    for (let y = 0; y < 280; y += 8) for (let x = 0; x < 16; x += 8) px(g, (x + y) % 16 ? 0x111111 : 0xffffff, x, y, 8, 8);
  });
}
