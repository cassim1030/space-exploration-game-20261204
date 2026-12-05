// end.js — the mission report. When the clock runs out, the fuel
// runs out, the hull gives out, or all ten worlds are surveyed, the
// flight ends here: the outcome, the score, and the log of what the
// survey found, with one key to fly again.

import { unlockAudio } from './audio.js';

function presetReport() {
  return {
    outcome: 'SURVEY COMPLETE',
    outcomeColor: '#7be89a',
    score: 486,
    resources: 214,
    surveyed: 10,
    total: 10,
    discoveries: [
      'Kepler-Prime — Terran world, Bio Samples +34',
      'Veyra-Deep — Gas giant, Helium-3 +52',
      'Thalos-Gate — Anomaly, Exotic Matter +61',
      'Nereid-Rise — Ocean world, Plankton +29',
      'Halcyon-Fallow — Refinery, tanks still warm',
      'Ostro-Crown — Lava world, Obsidian +41',
    ],
  };
}

export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  create(data) {
    const W = 1280;
    const H = 720;
    const report = data && data.preset ? presetReport() : data.report;

    this.add.tileSprite(0, 0, W, H, 'starfield-far').setOrigin(0, 0).setScrollFactor(0);
    this.add.tileSprite(0, 0, W, H, 'starfield-near').setOrigin(0, 0).setScrollFactor(0);
    this.add.image(1050, 140, 'nebula-rose').setAlpha(0.45).setScale(1.3);

    this.add.text(W / 2, 110, report.outcome, {
      fontFamily: 'monospace', fontSize: '52px', color: report.outcomeColor,
      stroke: '#0a2030', strokeThickness: 6,
    }).setOrigin(0.5, 0.5);
    this.add.text(W / 2, 175, 'MISSION REPORT — STARLIGHT DRIFT', {
      fontFamily: 'monospace', fontSize: '18px', color: '#7fd8ef', letterSpacing: 4,
    }).setOrigin(0.5, 0.5);

    // Score block, tall enough that the last discovery line clears it.
    const panel = this.add.graphics();
    panel.fillStyle(0x060a18, 0.72);
    panel.fillRoundedRect(W / 2 - 330, 220, 660, 280, 12);
    panel.lineStyle(2, 0x2a5a6a, 1);
    panel.strokeRoundedRect(W / 2 - 330, 220, 660, 280, 12);
    this.add.text(W / 2, 245, `FINAL SCORE  ${report.score}`, {
      fontFamily: 'monospace', fontSize: '34px', color: '#ffd76a',
    }).setOrigin(0.5, 0);
    this.add.text(W / 2, 295, `Resources hauled: ${report.resources}    Worlds surveyed: ${report.surveyed}/${report.total}`, {
      fontFamily: 'monospace', fontSize: '19px', color: '#d8f4ff',
    }).setOrigin(0.5, 0);

    const lines = report.discoveries.slice(0, 5);
    this.add.text(W / 2, 345, lines.join('\n'), {
      fontFamily: 'monospace', fontSize: '16px', color: '#a8d8e8',
      align: 'center', lineSpacing: 8,
    }).setOrigin(0.5, 0);

    const again = this.add.text(W / 2, 545, '— PRESS R TO FLY AGAIN —', {
      fontFamily: 'monospace', fontSize: '24px', color: '#ffd76a',
    }).setOrigin(0.5, 0.5);
    this.tweens.add({ targets: again, alpha: 0.55, duration: 650, yoyo: true, repeat: -1 });

    const restart = () => {
      unlockAudio();
      // A fresh map each run: a new seed keeps it replayable.
      const seed = (this.registry.get('seed') || 1) + 1;
      this.registry.set('seed', seed);
      this.scene.start('Boot');
    };
    this.input.keyboard.once('keydown-R', restart);
    this.input.keyboard.once('keydown-ENTER', restart);
    this.input.once('pointerdown', restart);
  }
}
