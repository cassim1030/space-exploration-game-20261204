// hud.js — the cockpit readout: fuel, clock, resources, score, the
// discovery log and the minimap. Everything here is fixed to the
// camera (scrollFactor 0) so it stays put while the ship flies.

import { WORLD_W, WORLD_H } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;

export class Hud {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.logLines = [];
    this.minimapTick = 0;

    // Top bar.
    const bar = scene.add.graphics();
    bar.fillStyle(0x060a18, 0.72);
    bar.fillRect(0, 0, VIEW_W, 46);
    bar.fillStyle(0x35e0ff, 0.35);
    bar.fillRect(0, 46, VIEW_W, 2);
    bar.setScrollFactor(0);
    bar.setDepth(100);

    this.fuelText = scene.add.text(14, 12, 'FUEL 100', {
      fontFamily: 'monospace', fontSize: '20px', color: '#aef3ff',
    }).setScrollFactor(0).setDepth(101);
    this.fuelBar = scene.add.graphics().setScrollFactor(0).setDepth(101);

    this.clockText = scene.add.text(VIEW_W / 2, 12, 'T-05:00', {
      fontFamily: 'monospace', fontSize: '20px', color: '#ffffff',
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(101);
    this.scoreText = scene.add.text(VIEW_W / 2, 12, '', {
      fontFamily: 'monospace', fontSize: '20px', color: '#ffd76a',
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(101);
    // Score sits beside the clock, with room between them.
    this.scoreText.setY(12);
    this.clockText.setX(VIEW_W / 2 - 140);
    this.scoreText.setX(VIEW_W / 2 + 140);

    this.resText = scene.add.text(VIEW_W - 14, 12, '◆ 0   ◉ 0/10', {
      fontFamily: 'monospace', fontSize: '20px', color: '#ffd76a',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(101);

    // Discovery log, bottom-left.
    const logBg = scene.add.graphics();
    logBg.fillStyle(0x060a18, 0.6);
    logBg.fillRoundedRect(12, VIEW_H - 168, 430, 156, 8);
    logBg.setScrollFactor(0);
    logBg.setDepth(100);
    this.logTitle = scene.add.text(24, VIEW_H - 160, '— SHIP LOG —', {
      fontFamily: 'monospace', fontSize: '14px', color: '#7fb8c8',
    }).setScrollFactor(0).setDepth(101);
    this.logText = scene.add.text(24, VIEW_H - 136, '', {
      fontFamily: 'monospace', fontSize: '14px', color: '#d8f4ff',
      lineSpacing: 5, wordWrap: { width: 408 },
    }).setScrollFactor(0).setDepth(101);

    // Scan prompt, just under the top bar so it never collides with
    // the log, the minimap or the controls.
    this.scanText = scene.add.text(VIEW_W / 2, 58, '', {
      fontFamily: 'monospace', fontSize: '18px', color: '#35e0ff',
      backgroundColor: '#06222e', padding: { x: 10, y: 6 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(101).setVisible(false);

    // Minimap, bottom-right.
    this.mapW = 190;
    this.mapH = 127;
    this.mapX = VIEW_W - this.mapW - 14;
    this.mapY = VIEW_H - this.mapH - 14;
    const mapBg = scene.add.graphics();
    mapBg.fillStyle(0x060a18, 0.6);
    mapBg.fillRoundedRect(this.mapX - 4, this.mapY - 4, this.mapW + 8, this.mapH + 8, 8);
    mapBg.setScrollFactor(0);
    mapBg.setDepth(100);
    this.mapGfx = scene.add.graphics().setScrollFactor(0).setDepth(101);
    this.mapLabel = scene.add.text(this.mapX, this.mapY - 18, 'STAR CHART', {
      fontFamily: 'monospace', fontSize: '12px', color: '#7fb8c8',
    }).setScrollFactor(0).setDepth(101);
  }

  setFuel(fuel) {
    const f = Math.max(0, Math.round(fuel));
    this.fuelText.setText(`FUEL ${f}`);
    this.fuelText.setColor(f <= 20 ? '#ff6a5a' : '#aef3ff');
    const g = this.fuelBar;
    g.clear();
    g.fillStyle(0x0a2030, 1);
    g.fillRect(120, 16, 150, 16);
    const col = f <= 20 ? 0xff6a5a : f <= 45 ? 0xffb020 : 0x35e0ff;
    g.fillStyle(col, 1);
    g.fillRect(120, 16, Math.max(0, (150 * f) / 100), 16);
  }

  setClock(secondsLeft) {
    const s = Math.max(0, Math.ceil(secondsLeft));
    const m = Math.floor(s / 60);
    const ss = String(s % 60).padStart(2, '0');
    this.clockText.setText(`T-${m}:${ss}`);
    this.clockText.setColor(s <= 30 ? '#ff6a5a' : '#ffffff');
  }

  setScore(score) {
    this.scoreText.setText(`SCORE ${score}`);
  }

  setResources(resources, surveyed, total) {
    this.resText.setText(`◆ ${resources}   ◉ ${surveyed}/${total}`);
  }

  addLog(line) {
    this.logLines.push(line);
    if (this.logLines.length > 6) this.logLines.shift();
    this.logText.setText(this.logLines.join('\n'));
  }

  setScanPrompt(text) {
    if (!text) {
      this.scanText.setVisible(false);
      return;
    }
    this.scanText.setText(text);
    this.scanText.setVisible(true);
  }

  // Redraw the minimap: station, planets (grey until scanned), ship.
  drawMinimap(shipX, shipY, shipAngle, station, planets) {
    const g = this.mapGfx;
    const sx = this.mapW / WORLD_W;
    const sy = this.mapH / WORLD_H;
    g.clear();
    g.lineStyle(1, 0x2a4a5a, 1);
    g.strokeRect(this.mapX, this.mapY, this.mapW, this.mapH);
    // Station.
    g.fillStyle(0x35e0ff, 1);
    g.fillCircle(this.mapX + station.x * sx, this.mapY + station.y * sy, 3);
    // Planets.
    for (const p of planets) {
      const px = this.mapX + p.x * sx;
      const py = this.mapY + p.y * sy;
      if (p.scanned) {
        g.fillStyle(p.color, 1);
        g.fillCircle(px, py, 3.5);
      } else {
        g.fillStyle(0x8a9aa8, 1);
        g.fillCircle(px, py, 2.5);
      }
    }
    // Ship.
    const shx = this.mapX + shipX * sx;
    const shy = this.mapY + shipY * sy;
    const a = shipAngle;
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(
      shx + Math.cos(a) * 6, shy + Math.sin(a) * 6,
      shx + Math.cos(a + 2.5) * 5, shy + Math.sin(a + 2.5) * 5,
      shx + Math.cos(a - 2.5) * 5, shy + Math.sin(a - 2.5) * 5,
    );
  }
}
