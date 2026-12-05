// audio.js — tiny synthesised sound effects, no audio files.
// Everything runs through one lazily created AudioContext, only
// after the player has pressed a key or clicked (browsers block
// audio before a gesture). All calls are guarded so a missing or
// blocked AudioContext never breaks the game.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}
export function isMuted() {
  return muted;
}

// Call once from the first keydown / pointerdown.
export function unlockAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (!ctx || muted) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Sound is garnish; never let it break the game.
  }
}

export function sfxScan() {
  tone(880, 0.18, 'sine', 0.12, 0, 1320);
  tone(1320, 0.22, 'sine', 0.08, 0.12, 1760);
}

export function sfxDiscover() {
  tone(523, 0.16, 'triangle', 0.14);
  tone(659, 0.16, 'triangle', 0.14, 0.09);
  tone(784, 0.3, 'triangle', 0.16, 0.18);
}

export function sfxThrust() {
  tone(90, 0.12, 'sawtooth', 0.05, 0, 70);
}

export function sfxBump() {
  tone(140, 0.15, 'square', 0.1, 0, 60);
}

export function sfxWarn() {
  tone(440, 0.12, 'square', 0.08);
  tone(440, 0.12, 'square', 0.08, 0.16);
}

export function sfxDock() {
  tone(392, 0.2, 'sine', 0.12);
  tone(523, 0.25, 'sine', 0.12, 0.14);
}
