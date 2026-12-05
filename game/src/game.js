// game.js — the flight itself. Thrust, drift, fuel, the clock, the
// hull, scanning worlds, the log and the score. The ship flies a
// seeded star map; the far worlds pay more, the fuel to reach them
// is the decision, and the station is the only safe harbour.

import { buildWorld, WORLD_W, WORLD_H } from './world.js';
import { Hud } from './hud.js';
import { sfxScan, sfxDiscover, sfxThrust, sfxBump, sfxWarn, sfxDock, unlockAudio, setMuted, isMuted } from './audio.js';

const MISSION_SECONDS = 300;
const SCAN_RANGE = 110;
const SCAN_SECONDS = 1.4;
const THRUST = 420;
const FUEL_BURN = 2.4;
const SHIP_RADIUS = 20;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    const seed = this.registry.get('seed') || 1;
    const shot = this.registry.get('shot') || '';
    this.shotMode = shot === 'play' || shot === 'far';
    this.world = buildWorld(seed);
    this.registry.set('world', this.world);
    const { station, planets, asteroids } = this.world;

    this.timeLeft = MISSION_SECONDS;
    this.fuel = 100;
    this.hull = 100;
    this.resources = 0;
    this.score = 0;
    this.surveyed = 0;
    this.over = false;
    this.paused = false;
    this.scanning = null;
    this.scanProgress = 0;
    this.hitCooldown = 0;
    this.warnedLowFuel = false;
    this.docked = false;
    this.navTarget = null;
    this.log = [];

    // Parallax starfields and nebula clouds.
    this.add.tileSprite(0, 0, 1280, 720, 'starfield-far').setOrigin(0, 0).setScrollFactor(0.25).setDepth(0);
    this.add.tileSprite(0, 0, 1280, 720, 'starfield-near').setOrigin(0, 0).setScrollFactor(0.55).setDepth(0);
    this.add.image(900, 500, 'nebula-purple').setAlpha(0.35).setScale(2.2).setDepth(0);
    this.add.image(2600, 1700, 'nebula-teal').setAlpha(0.3).setScale(2.4).setDepth(0);
    this.add.image(1800, 300, 'nebula-rose').setAlpha(0.25).setScale(2.0).setDepth(0);

    // The station (a zone, not a collider — you fly into its ring).
    this.stationImg = this.add.image(station.x, station.y, 'station').setDepth(2);
    this.tweens.add({ targets: this.stationImg, angle: 360, duration: 60000, repeat: -1 });

    // Planets, solid: the ship bounces off them.
    this.planetSprites = [];
    for (const p of planets) {
      const img = this.add.image(p.x, p.y, `planet-${p.id}`).setDepth(3);
      this.planetSprites.push(img);
      const label = this.add.text(p.x, p.y + p.radius + 14, p.name, {
        fontFamily: 'monospace', fontSize: '15px', color: p.scanned ? '#8ae8a0' : '#9ab8c8',
      }).setOrigin(0.5, 0).setDepth(3);
      p.label = label;
    }

    // Asteroids, drifting slowly.
    this.asteroidSprites = [];
    for (const a of asteroids) {
      const img = this.add.image(a.x, a.y, `rock-${a.radius % 3}`).setDepth(2);
      img.setScale(a.radius / 22);
      this.tweens.add({ targets: img, angle: 360 * Math.sign(a.spin || 1), duration: 9000 + Math.abs(a.spin) * 8000, repeat: -1 });
      a.sprite = img;
      this.asteroidSprites.push(a);
    }

    // The ship.
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.ship = this.physics.add.sprite(station.x + 120, station.y, 'ship');
    this.ship.setDrag(55);
    this.ship.setMaxVelocity(340);
    this.ship.setCollideWorldBounds(true);
    this.ship.setDepth(10);
    this.flame = this.add.image(this.ship.x, this.ship.y, 'flame').setDepth(9).setVisible(false);
    this.ring = this.add.image(0, 0, 'ring').setDepth(8).setVisible(false);
    this.navGfx = this.add.graphics().setDepth(4);

    // Camera follows the ship across the map.
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.ship, true, 0.08, 0.08);

    // Input.
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,E,M,P,R');
    this.input.keyboard.on('keydown', unlockAudio);
    this.input.on('pointerdown', (pointer) => {
      unlockAudio();
      this.markNearestPlanet(pointer.worldX, pointer.worldY);
    });

    // HUD.
    this.hud = new Hud(this, this.world);
    this.hud.addLog('Survey ship STARLIGHT launched. Ten worlds on the chart.');
    this.hud.addLog('Dock at the station to refuel. Scan a world with E.');
    this.log.push('launched');

    // Paused overlay.
    this.pauseText = this.add.text(640, 340, 'PAUSED — press P to resume', {
      fontFamily: 'monospace', fontSize: '30px', color: '#ffffff',
      backgroundColor: '#06222e', padding: { x: 16, y: 10 },
    }).setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(200).setVisible(false);

    // Docked notice.
    this.dockText = this.add.text(640, 640, 'DOCKED — refuelling & repairs', {
      fontFamily: 'monospace', fontSize: '18px', color: '#7be89a',
      backgroundColor: '#06222e', padding: { x: 10, y: 6 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(150).setVisible(false);

    if (this.shotMode) this.setupShot(shot);
  }

  // Deterministic states for the screenshots: a ship mid-scan at a
  // chosen world, with discoveries already in the log.
  setupShot(shot) {
    const { planets } = this.world;
    const target = shot === 'far'
      ? planets.reduce((a, b) => (b.resource > a.resource ? b : a))
      : planets[2];
    const pre = shot === 'far' ? 6 : 3;
    let res = 0;
    let score = 0;
    for (let i = 0; i < pre; i++) {
      const p = planets[i];
      if (p === target) continue;
      p.scanned = true;
      p.label.setColor('#8ae8a0');
      res += p.resource;
      score += p.resource + 25;
      this.hud.addLog(`Scanned ${p.name} — ${p.resourceType} +${p.resource}.`);
    }
    this.resources = res;
    this.score = score;
    this.surveyed = pre;
    this.fuel = shot === 'far' ? 46 : 72;
    this.timeLeft = shot === 'far' ? 152 : 238;
    // Park the ship beside the target world, on the side with room,
    // clamped inside the map so the camera can centre on it.
    const side = target.x > 700 ? -1 : 1;
    const sx = Math.max(200, Math.min(WORLD_W - 200, target.x + side * (target.radius + 150)));
    const sy = Math.max(200, Math.min(WORLD_H - 200, target.y + 40));
    this.ship.setPosition(sx, sy);
    this.ship.setVelocity(0, 0);
    // Snap the camera to the ship (no smoothing) for a stable shot.
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(this.ship.x, this.ship.y);
    this.cameras.main.startFollow(this.ship, true, 1, 1);
    // Hold a scan ring pulsing at the target world for the picture.
    this.scanTarget = target;
    this.ring.setPosition(target.x, target.y).setVisible(true).setScale(0.9).setAlpha(0.9);
    this.tweens.add({ targets: this.ring, scale: 1.35, alpha: 0.45, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.hud.setScanPrompt(`Scanning ${target.name} …`);
    this.hud.addLog(`Scanning ${target.name} — hold steady.`);
  }

  markNearestPlanet(wx, wy) {
    let best = null;
    let bestD = 90;
    for (const p of this.world.planets) {
      const d = Math.hypot(p.x - wx, p.y - wy);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    this.navTarget = best;
    if (best) this.hud.addLog(`Nav marked: ${best.name}.`);
  }

  nearestPlanet() {
    let best = null;
    let bestD = Infinity;
    for (const p of this.world.planets) {
      const d = Math.hypot(p.x - this.ship.x, p.y - this.ship.y) - p.radius;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return { planet: best, gap: bestD };
  }

  update(time, delta) {
    if (this.over) return;
    const dt = Math.min(delta, 100) / 1000;

    if (Phaser.Input.Keyboard.JustDown(this.keys.P)) {
      this.paused = !this.paused;
      this.pauseText.setVisible(this.paused);
      if (this.paused) this.physics.world.pause();
      else this.physics.world.resume();
    }
    if (this.paused) return;
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) {
      setMuted(!isMuted());
      this.hud.addLog(isMuted() ? 'Sound muted.' : 'Sound on.');
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) {
      this.scene.restart();
      return;
    }

    // Thrust: WASD / arrows push the ship; it drifts when you let go.
    const k = this.keys;
    let tx = 0;
    let ty = 0;
    if (k.LEFT.isDown || k.A.isDown) tx -= 1;
    if (k.RIGHT.isDown || k.D.isDown) tx += 1;
    if (k.UP.isDown || k.W.isDown) ty -= 1;
    if (k.DOWN.isDown || k.S.isDown) ty += 1;
    const thrusting = tx !== 0 || ty !== 0;
    if (thrusting) {
      const len = Math.hypot(tx, ty);
      const ax = (tx / len) * THRUST;
      const ay = (ty / len) * THRUST;
      this.ship.setAcceleration(ax, ay);
      this.fuel = Math.max(0, this.fuel - FUEL_BURN * dt);
      const ang = Math.atan2(ay, ax);
      this.ship.setAngle(Phaser.Math.RadToDeg(ang));
      // Flame at the stern, flickering with thrust.
      const fx = this.ship.x - Math.cos(ang) * 26;
      const fy = this.ship.y - Math.sin(ang) * 26;
      this.flame.setPosition(fx, fy).setAngle(Phaser.Math.RadToDeg(ang)).setVisible(true);
      this.flame.setScale(0.8 + Math.random() * 0.5, 0.9);
      if (Math.random() < dt * 6) sfxThrust();
    } else {
      this.ship.setAcceleration(0, 0);
      this.flame.setVisible(false);
      if (k.SPACE.isDown) {
        // Brake: strong drag while held.
        this.ship.setDrag(420);
      } else {
        this.ship.setDrag(55);
      }
    }

    // Face the velocity when coasting.
    const vx = this.ship.body.velocity.x;
    const vy = this.ship.body.velocity.y;
    const speed = Math.hypot(vx, vy);
    if (!thrusting && speed > 30) {
      const target = Phaser.Math.RadToDeg(Math.atan2(vy, vx));
      const cur = this.ship.angle;
      let diff = target - cur;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      this.ship.setAngle(cur + diff * Math.min(1, dt * 6));
    }

    // Solid worlds: push out and damp the inward velocity.
    for (const p of this.world.planets) {
      const dx = this.ship.x - p.x;
      const dy = this.ship.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = p.radius + SHIP_RADIUS;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        this.ship.setPosition(p.x + nx * min, p.y + ny * min);
        const into = vx * nx + vy * ny;
        if (into < 0) {
          this.ship.setVelocity(vx - into * nx * 1.4, vy - into * ny * 1.4);
        }
      }
    }

    // Asteroids: a hard hit costs hull, with a short grace period.
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    for (const a of this.world.asteroids) {
      const dx = this.ship.x - a.x;
      const dy = this.ship.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.radius + SHIP_RADIUS;
      if (d < min && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        this.ship.setPosition(a.x + nx * min, a.y + ny * min);
        const into = vx * nx + vy * ny;
        if (into < 0) {
          this.ship.setVelocity(vx - into * nx * 1.6, vy - into * ny * 1.6);
          if (this.hitCooldown <= 0 && speed > 60) {
            const dmg = Math.round(4 + speed / 40);
            this.hull = Math.max(0, this.hull - dmg);
            this.hitCooldown = 0.9;
            sfxBump();
            this.cameras.main.shake(120, 0.004);
            this.ship.setTint(0xff8080);
            this.time.delayedCall(180, () => this.ship.clearTint());
            this.hud.addLog(`Hull hit — asteroid impact, -${dmg} hull.`);
          }
        }
      }
    }

    // Docking: slow inside the station ring refuels and repairs.
    const st = this.world.station;
    const sd = Math.hypot(this.ship.x - st.x, this.ship.y - st.y);
    const wasDocked = this.docked;
    this.docked = sd < st.radius + 30 && speed < 70;
    if (this.docked) {
      this.fuel = Math.min(100, this.fuel + 26 * dt);
      this.hull = Math.min(100, this.hull + 8 * dt);
      if (!wasDocked) {
        sfxDock();
        this.hud.addLog('Docked at the station — refuelling and repairs.');
      }
    }
    this.dockText.setVisible(this.docked);

    // Scanning: E near an unscanned world starts a 1.4 s scan.
    const { planet, gap } = this.nearestPlanet();
    if (!this.shotMode) {
      if (planet && !planet.scanned && gap < SCAN_RANGE) {
        this.hud.setScanPrompt(`Press E to scan ${planet.name}`);
        if (Phaser.Input.Keyboard.JustDown(this.keys.E) && !this.scanning) {
          this.scanning = planet;
          this.scanProgress = 0;
          sfxScan();
          this.ring.setPosition(planet.x, planet.y).setVisible(true).setScale(0.4).setAlpha(0.9);
        }
      } else {
        this.hud.setScanPrompt(null);
      }
      if (this.scanning) {
        this.scanProgress += dt / SCAN_SECONDS;
        const s = 0.4 + this.scanProgress * 1.8;
        this.ring.setScale(s).setAlpha(0.9 - this.scanProgress * 0.5);
        if (this.scanProgress >= 1) this.completeScan(this.scanning);
      }
    }

    // Nav line to the marked planet.
    this.navGfx.clear();
    if (this.navTarget) {
      const p = this.navTarget;
      this.navGfx.lineStyle(2, 0x35e0ff, 0.4);
      this.navGfx.lineBetween(this.ship.x, this.ship.y, p.x, p.y);
      if (p.scanned) this.navTarget = null;
    }

    // The clock and the fuel are the decisions.
    this.timeLeft -= dt;
    if (this.timeLeft <= 30 && !this.warnedLowFuel) {
      // A single low-time warning.
      this.warnedLowFuel = true;
    }
    if (this.fuel <= 20 && !this.warnedLowFuel) {
      this.warnedLowFuel = true;
      sfxWarn();
      this.hud.addLog('Warning — fuel low. Head for the station or a depot.');
    }
    if (this.fuel <= 0) {
      this.fuel = 0;
      this.endGame('OUT OF FUEL', '#ff6a5a');
      return;
    }
    if (this.hull <= 0) {
      this.endGame('HULL BREACH', '#ff6a5a');
      return;
    }
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endGame('TIME UP', '#ffd76a');
      return;
    }
    if (this.surveyed >= this.world.planets.length) {
      this.endGame('SURVEY COMPLETE', '#7be89a', true);
      return;
    }

    // HUD.
    this.hud.setFuel(this.fuel);
    this.hud.setClock(this.timeLeft);
    this.hud.setScore(this.score);
    this.hud.setResources(this.resources, this.surveyed, this.world.planets.length);
    this.hud.drawMinimap(this.ship.x, this.ship.y, Phaser.Math.DegToRad(this.ship.angle), st, this.world.planets);
  }

  completeScan(planet) {
    this.scanning = null;
    this.ring.setVisible(false);
    planet.scanned = true;
    planet.label.setColor('#8ae8a0');
    this.surveyed += 1;
    let gained = planet.resource;
    let bonus = 25;
    if (planet.type === 'anomaly') bonus += 50;
    this.score += gained + bonus;
    if (planet.type === 'refinery') {
      // A depot world: scanning it refuels the ship — a find that
      // changes the next move.
      this.fuel = 100;
      this.hud.addLog(`Scanned ${planet.name} — fuel depot! Tanks full.`);
      sfxDock();
    } else {
      this.resources += gained;
      this.hud.addLog(`Scanned ${planet.name} — ${planet.resourceType} +${gained}. ${planet.blurb}`);
    }
    sfxDiscover();
    this.burst(planet.x, planet.y);
    const tag = this.add.text(planet.x, planet.y - planet.radius - 24, `+${gained + bonus}`, {
      fontFamily: 'monospace', fontSize: '22px', color: '#ffd76a',
    }).setOrigin(0.5, 0.5).setDepth(20);
    this.tweens.add({ targets: tag, y: tag.y - 46, alpha: 0, duration: 1400, onComplete: () => tag.destroy() });
  }

  burst(x, y) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const s = this.add.image(x, y, 'spark').setDepth(15);
      this.tweens.add({
        targets: s,
        x: x + Math.cos(a) * (60 + Math.random() * 70),
        y: y + Math.sin(a) * (60 + Math.random() * 70),
        alpha: 0, scale: 0.4, duration: 700 + Math.random() * 300,
        onComplete: () => s.destroy(),
      });
    }
  }

  endGame(outcome, color, won = false) {
    if (this.over) return;
    this.over = true;
    const finalScore = this.score + (won ? 150 : 0);
    const discoveries = this.world.planets
      .filter((p) => p.scanned)
      .slice(0, 6)
      .map((p) => `${p.name} — ${p.resourceType} +${p.resource}`);
    this.scene.start('End', {
      report: {
        outcome,
        outcomeColor: color,
        score: finalScore,
        resources: this.resources,
        surveyed: this.surveyed,
        total: this.world.planets.length,
        discoveries: discoveries.length > 0 ? discoveries : ['No worlds surveyed — the chart stays blank.'],
      },
    });
  }
}
