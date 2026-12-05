// title.js — the title screen. A big planet, a drifting ship, the
// name of the game and one clear instruction: press ENTER to launch.
// This is the cover screenshot, so it has to read at a glance.

import { generateTextures } from './textures.js';
import { buildWorld } from './world.js';
import { seedFromString } from './rng.js';
import { unlockAudio } from './audio.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    const params = new URLSearchParams(window.location.search);
    const seed = Number(params.get('seed') || 1);
    const shot = params.get('shot') || '';
    const world = buildWorld(seed);
    this.registry.set('seed', seed);
    this.registry.set('shot', shot);
    this.registry.set('world', world);
    generateTextures(this, world.planets);
    if (shot === 'play' || shot === 'far') {
      this.scene.start('Game');
    } else if (shot === 'end') {
      this.scene.start('End', { preset: true });
    } else {
      this.scene.start('Title');
    }
  }
}

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const W = 1280;
    const H = 720;
    const world = this.registry.get('world');

    // Deep space, two parallax starfields and a nebula wash.
    this.add.tileSprite(0, 0, W, H, 'starfield-far').setOrigin(0, 0).setScrollFactor(0);
    this.add.tileSprite(0, 0, W, H, 'starfield-near').setOrigin(0, 0).setScrollFactor(0);
    this.add.image(980, 180, 'nebula-purple').setAlpha(0.5).setScale(1.4);
    this.add.image(220, 560, 'nebula-teal').setAlpha(0.4).setScale(1.2);

    // A big gas giant on the right, and a small ship drifting past.
    const gas = world.planets.find((p) => p.type === 'gas') || world.planets[0];
    this.add.image(1120, 300, `planet-${gas.id}`).setScale(1.8).setAlpha(0.95);
    const ship = this.add.image(300, 430, 'ship').setScale(2.0);
    this.tweens.add({ targets: ship, x: 360, y: 400, duration: 4200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: ship, angle: 8, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Title, kept left of the planet so it always reads.
    const cx = 600;
    this.add.text(cx, 150, 'STARLIGHT DRIFT', {
      fontFamily: 'monospace', fontSize: '64px', color: '#eaf7ff',
      stroke: '#0a2030', strokeThickness: 8,
    }).setOrigin(0.5, 0.5);
    this.add.text(cx, 215, 'A SURVEY OF THE FAR REACHES', {
      fontFamily: 'monospace', fontSize: '22px', color: '#7fd8ef',
      letterSpacing: 6,
    }).setOrigin(0.5, 0.5);
    this.add.text(cx, 300, 'Chart ten worlds. Mind your fuel. Beat the clock.', {
      fontFamily: 'monospace', fontSize: '20px', color: '#c8e8f2',
    }).setOrigin(0.5, 0.5);

    // Launch prompt, blinking but never dim enough to lose.
    const go = this.add.text(cx, 520, '— PRESS ENTER TO LAUNCH —', {
      fontFamily: 'monospace', fontSize: '26px', color: '#ffd76a',
    }).setOrigin(0.5, 0.5);
    this.tweens.add({ targets: go, alpha: 0.55, duration: 650, yoyo: true, repeat: -1 });

    this.add.text(cx, 600, 'WASD / ARROWS thrust · SPACE brake · E scan a world · CLICK a planet to mark it', {
      fontFamily: 'monospace', fontSize: '16px', color: '#7fa8b8',
    }).setOrigin(0.5, 0.5);
    this.add.text(cx, 630, 'Dock at the station to refuel. Survey all ten worlds to complete the mission.', {
      fontFamily: 'monospace', fontSize: '16px', color: '#7fa8b8',
    }).setOrigin(0.5, 0.5);

    const launch = () => {
      unlockAudio();
      this.scene.start('Game');
    };
    this.input.keyboard.once('keydown-ENTER', launch);
    this.input.keyboard.once('keydown-SPACE', launch);
    this.input.once('pointerdown', launch);
  }
}
