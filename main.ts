// main.ts — hands STARLIGHT DRIFT in. Node 22, standard library
// only. It copies game/ and screenshots/ from beside this file to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the kit's buildDossier, the summary the
// judge reads. It runs twice in the grader and both runs must write
// the same bytes, so it does nothing time- or random-dependent.

import { cpSync, existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// SHA-256 fingerprint of a file, for the stderr report below.
function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the game and its screenshots into the output directory.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Read-back check: the copied entrypoint must be byte-for-byte the
// source, and every screenshot must have landed. Fail loudly rather
// than hand in a half-copied game.
const srcIndex = readFileSync(join(here, 'game', 'index.html'));
const outIndex = readFileSync(join(out, 'game', 'index.html'));
if (!srcIndex.equals(outIndex)) {
  throw new Error('main.ts: copied game/index.html does not match the source');
}
const srcShots = readdirSync(join(here, 'screenshots')).sort();
const outShots = readdirSync(join(out, 'screenshots')).sort();
if (srcShots.length === 0 || JSON.stringify(srcShots) !== JSON.stringify(outShots)) {
  throw new Error(`main.ts: screenshots did not copy cleanly (source ${srcShots.length}, output ${outShots.length})`);
}

// The gate's caps (from the kit's reference/gate.json): only
// text_max_bytes shapes the dossier's bytes; the rest refuse an
// entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// Fingerprints, so two runs can be compared by eye as well as by
// byte: the dossier and every screenshot that went into it.
if (process.exitCode !== 1) {
  console.error(`main.ts: dossier.json sha256 ${sha256File(join(out, 'dossier.json'))}`);
  for (const shot of outShots) {
    console.error(`main.ts: screenshots/${shot} sha256 ${sha256File(join(out, 'screenshots', shot))}`);
  }
  console.error(`main.ts: wrote ${outShots.length} screenshots and dossier.json to ${out}`);
}
