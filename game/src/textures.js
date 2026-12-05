// textures.js — every picture in the game is drawn here, at runtime,
// with Phaser Graphics: no image files, no borrowed art. Starfields,
// the nebula, the ship, the planets, the station and the effects are
// all generated from code, so the art is original by construction.

import { PLANET_TYPES, WORLD_W, WORLD_H } from './world.js';
import { makeRng } from './rng.js';

function gfx(scene) {
  return scene.make.graphics({ x: 0, y: 0, add: false });
}

// A soft round blob: concentric circles fading out, for nebula clouds.
function blob(g, cx, cy, r, color, alpha) {
  const steps = 10;
  for (let i = steps; i >= 1; i--) {
    g.fillStyle(color, (alpha * i) / steps / 3);
    g.fillCircle(cx, cy, (r * i) / steps);
  }
}

function shadeSphere(g, cx, cy, r) {
  // A faint light from the top-left and a shadow at the bottom-right,
  // kept inside the disc so no halo spills past the edge.
  g.fillStyle(0xffffff, 0.10);
  g.fillCircle(cx - r * 0.25, cy - r * 0.3, r * 0.5);
  g.fillStyle(0x000000, 0.22);
  g.fillCircle(cx + r * 0.3, cy + r * 0.35, r * 0.5);
}

function drawPlanet(g, cx, cy, r, type, rng) {
  const def = PLANET_TYPES[type];
  g.fillStyle(def.color, 1);
  g.fillCircle(cx, cy, r);
  if (type === 'terran') {
    g.fillStyle(0x2e8b57, 0.85);
    g.fillCircle(cx - r * 0.3, cy + r * 0.1, r * 0.42);
    g.fillCircle(cx + r * 0.35, cy - r * 0.3, r * 0.3);
    g.fillStyle(0xffffff, 0.75);
    g.fillEllipse(cx - r * 0.1, cy - r * 0.55, r * 0.9, r * 0.22);
    g.fillEllipse(cx + r * 0.2, cy + r * 0.45, r * 0.7, r * 0.18);
  } else if (type === 'desert') {
    g.fillStyle(0xb87a3a, 0.8);
    g.fillEllipse(cx, cy - r * 0.3, r * 1.6, r * 0.3);
    g.fillEllipse(cx, cy + r * 0.35, r * 1.5, r * 0.28);
    g.fillStyle(0x8a5a28, 0.8);
    g.fillEllipse(cx, cy + r * 0.05, r * 1.4, r * 0.22);
  } else if (type === 'ice') {
    g.fillStyle(0xffffff, 0.9);
    g.fillEllipse(cx, cy - r * 0.75, r * 1.2, r * 0.4);
    g.fillEllipse(cx, cy + r * 0.8, r * 1.1, r * 0.35);
    g.lineStyle(2, 0x5a9ab8, 0.9);
    g.lineBetween(cx - r * 0.6, cy - r * 0.2, cx + r * 0.2, cy + r * 0.3);
    g.lineBetween(cx - r * 0.2, cy - r * 0.5, cx + r * 0.5, cy - r * 0.1);
  } else if (type === 'lava') {
    g.fillStyle(0x2a1210, 1);
    g.fillCircle(cx, cy, r * 0.92);
    g.lineStyle(3, 0xff6a00, 0.95);
    g.lineBetween(cx - r * 0.7, cy - r * 0.2, cx - r * 0.1, cy + r * 0.25);
    g.lineBetween(cx - r * 0.1, cy + r * 0.25, cx + r * 0.6, cy - r * 0.1);
    g.lineBetween(cx - r * 0.4, cy + r * 0.6, cx + r * 0.3, cy + r * 0.5);
    g.fillStyle(0xffc040, 0.95);
    g.fillCircle(cx - r * 0.1, cy + r * 0.25, r * 0.09);
  } else if (type === 'gas') {
    // Bands clipped to the disc: each band is only as wide as the
    // circle is at that height (chord width), never a square.
    const bands = [0xe8d8b0, 0xc8a878, 0xe8c898, 0xb89068, 0xe0c090, 0xa87858];
    for (let i = 0; i < bands.length; i++) {
      const yTop = cy - r + (i * 2 * r) / bands.length;
      const yBot = cy - r + ((i + 1) * 2 * r) / bands.length;
      const yMid = (yTop + yBot) / 2;
      const dy = yMid - cy;
      const half = Math.sqrt(Math.max(0, r * r - dy * dy));
      g.fillStyle(bands[i], 1);
      g.fillRect(cx - half, yTop, half * 2, yBot - yTop + 1);
    }
    g.fillStyle(0xd06040, 0.9);
    g.fillEllipse(cx + r * 0.25, cy + r * 0.15, r * 0.55, r * 0.3);
    g.fillStyle(0xb05030, 0.9);
    g.fillEllipse(cx + r * 0.25, cy + r * 0.15, r * 0.3, r * 0.16);
  } else if (type === 'ocean') {
    g.fillStyle(0x6ab0e8, 0.8);
    g.fillEllipse(cx - r * 0.2, cy - r * 0.3, r * 1.1, r * 0.35);
    g.fillEllipse(cx + r * 0.3, cy + r * 0.3, r * 0.9, r * 0.3);
    g.fillStyle(0xffffff, 0.5);
    g.fillEllipse(cx, cy - r * 0.6, r * 0.8, r * 0.18);
  } else if (type === 'barren') {
    g.fillStyle(0x6a6a6a, 0.9);
    g.fillCircle(cx - r * 0.3, cy - r * 0.2, r * 0.28);
    g.fillCircle(cx + r * 0.35, cy + r * 0.25, r * 0.2);
    g.fillCircle(cx + r * 0.1, cy - r * 0.5, r * 0.16);
    g.fillStyle(0x4a4a4a, 0.9);
    g.fillCircle(cx - r * 0.3, cy - r * 0.2, r * 0.2);
    g.fillCircle(cx + r * 0.35, cy + r * 0.25, r * 0.14);
  } else if (type === 'anomaly') {
    g.fillStyle(0x8a4fd0, 1);
    g.fillCircle(cx, cy, r * 0.95);
    g.lineStyle(4, 0xe0a0ff, 0.95);
    g.strokeCircle(cx, cy, r * 0.62);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(cx, cy, r * 0.16);
    g.lineStyle(2, 0xc080ff, 0.8);
    g.strokeEllipse(cx, cy, r * 1.7, r * 0.5);
  } else if (type === 'refinery') {
    g.fillStyle(0x8a8a92, 1);
    g.fillCircle(cx, cy, r * 0.95);
    g.fillStyle(0x5a5a62, 0.9);
    g.fillRect(cx - r * 0.7, cy - r * 0.15, r * 1.4, r * 0.3);
    g.fillStyle(0xffb020, 0.95);
    g.fillCircle(cx - r * 0.4, cy - r * 0.4, r * 0.08);
    g.fillCircle(cx + r * 0.1, cy + r * 0.35, r * 0.08);
    g.fillCircle(cx + r * 0.5, cy - r * 0.1, r * 0.08);
    g.lineStyle(3, 0xc0c0c8, 0.9);
    g.strokeCircle(cx, cy, r * 0.95);
  }
  shadeSphere(g, cx, cy, r);
  // A thin bright rim so the world reads against the dark.
  g.lineStyle(2, 0xffffff, 0.25);
  g.strokeCircle(cx, cy, r - 1);
}

export function generateTextures(scene, planets) {
  const rng = makeRng(20261204);

  // Far starfield (dim, sparse) and near starfield (brighter).
  for (const [key, count, maxR, bright] of [
    ['starfield-far', 130, 1.6, 0.55],
    ['starfield-near', 70, 2.4, 0.95],
  ]) {
    const g = gfx(scene);
    g.fillStyle(0x000000, 0);
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < count; i++) {
      const x = 30 + rng() * 452;
      const y = 30 + rng() * 452;
      const c = rng();
      const col = c < 0.7 ? 0xffffff : c < 0.85 ? 0xffd8a0 : 0xa0c8ff;
      g.fillStyle(col, bright * (0.5 + rng() * 0.5));
      g.fillCircle(x, y, 0.6 + rng() * maxR);
    }
    g.generateTexture(key, 512, 512);
    g.destroy();
  }

  // Nebula clouds: three soft blobs, placed large and faint in the world.
  for (const [key, color] of [
    ['nebula-purple', 0x6a3aa0],
    ['nebula-teal', 0x2a6a8a],
    ['nebula-rose', 0x8a3a5a],
  ]) {
    const g = gfx(scene);
    blob(g, 256, 256, 240, color, 0.5);
    blob(g, 150, 150, 130, color, 0.4);
    blob(g, 360, 340, 150, color, 0.4);
    g.generateTexture(key, 512, 512);
    g.destroy();
  }

  // The survey ship, nose pointing right.
  {
    const g = gfx(scene);
    const cx = 32;
    const cy = 32;
    g.fillStyle(0x1a2a3a, 1);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(cx + 28, cy),
        new Phaser.Math.Vector2(cx - 18, cy - 16),
        new Phaser.Math.Vector2(cx - 10, cy),
        new Phaser.Math.Vector2(cx - 18, cy + 16),
      ],
      true,
    );
    g.fillStyle(0xdfe8f0, 1);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(cx + 26, cy),
        new Phaser.Math.Vector2(cx - 14, cy - 11),
        new Phaser.Math.Vector2(cx - 8, cy),
        new Phaser.Math.Vector2(cx - 14, cy + 11),
      ],
      true,
    );
    g.fillStyle(0x35e0ff, 1);
    g.fillCircle(cx + 8, cy, 4);
    g.fillStyle(0xff9040, 1);
    g.fillCircle(cx - 12, cy - 6, 2);
    g.fillCircle(cx - 12, cy + 6, 2);
    g.generateTexture('ship', 64, 64);
    g.destroy();
  }

  // Engine flame, pointing left (behind the ship).
  {
    const g = gfx(scene);
    g.fillStyle(0xffc040, 1);
    g.fillTriangle(30, 8, 30, 24, 2, 16);
    g.fillStyle(0xff7a20, 1);
    g.fillTriangle(24, 11, 24, 21, 2, 16);
    g.generateTexture('flame', 32, 32);
    g.destroy();
  }

  // Asteroid lumps, three variants.
  for (let v = 0; v < 3; v++) {
    const g = gfx(scene);
    const rr = makeRng(100 + v);
    const pts = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rad = 16 + rr() * 10;
      pts.push(new Phaser.Math.Vector2(32 + Math.cos(a) * rad, 32 + Math.sin(a) * rad));
    }
    g.fillStyle(0x8a8078, 1);
    g.fillPoints(pts, true);
    g.fillStyle(0x6a6058, 1);
    g.fillCircle(26, 28, 6);
    g.fillCircle(40, 38, 4);
    g.generateTexture(`rock-${v}`, 64, 64);
    g.destroy();
  }

  // The home station: a ring with a hub and docking lights.
  {
    const g = gfx(scene);
    g.lineStyle(10, 0x9ab0c0, 1);
    g.strokeCircle(80, 80, 62);
    g.lineStyle(4, 0x35e0ff, 1);
    g.strokeCircle(80, 80, 62);
    g.fillStyle(0xd8e0e8, 1);
    g.fillCircle(80, 80, 18);
    g.fillStyle(0x35e0ff, 1);
    g.fillCircle(80, 80, 7);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillStyle(0xffb020, 1);
      g.fillCircle(80 + Math.cos(a) * 62, 80 + Math.sin(a) * 62, 3);
    }
    g.generateTexture('station', 160, 160);
    g.destroy();
  }

  // Scan ring (an outline circle, tweened outward) and a spark.
  {
    const g = gfx(scene);
    g.lineStyle(6, 0x35e0ff, 1);
    g.strokeCircle(64, 64, 58);
    g.generateTexture('ring', 128, 128);
    g.destroy();
  }
  {
    const g = gfx(scene);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 5);
    g.fillStyle(0xffe080, 1);
    g.fillCircle(8, 8, 2.5);
    g.generateTexture('spark', 16, 16);
    g.destroy();
  }

  // One texture per planet, drawn at its own radius so the sprite
  // needs no scaling and the collision circle matches the picture.
  for (const p of planets) {
    const size = p.radius * 2 + 8;
    const g = gfx(scene);
    drawPlanet(g, size / 2, size / 2, p.radius, p.type, rng);
    g.generateTexture(`planet-${p.id}`, size, size);
    g.destroy();
  }

  // Keep the world size handy for the scenes.
  return { worldW: WORLD_W, worldH: WORLD_H };
}
