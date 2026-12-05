// main.js — boots STARLIGHT DRIFT. Phaser 4, arcade physics with
// no gravity (space), a 1280x720 view that fits the browser window,
// and three scenes: Boot (builds the map, draws every texture),
// Title, Game and End. A ?shot= query jumps straight to a state
// for the screenshots: start, play, far or end.

import { BootScene, TitleScene } from './title.js';
import { GameScene } from './game.js';
import { EndScene } from './end.js';

const config = {
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  backgroundColor: '#05070f',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, GameScene, EndScene],
};

const game = new Phaser.Game(config);

// A debug handle for automated play-testing: the test driver reads
// the active scene's ship, fuel and log through window.__game.
// It changes nothing about the game itself.
window.__game = game;
