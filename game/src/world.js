// world.js — the star map: where the home station, the planets, the
// refinery and the asteroid fields sit, and what each world holds.
// Generation is seeded, so the same seed always builds the same map.
// Planets farther from the station are richer, so the map rewards
// going further — but the fuel to get there is the decision.

import { makeRng, intBetween, pick } from './rng.js';

export const WORLD_W = 3600;
export const WORLD_H = 2400;

// Planet kinds. Each kind has a display colour, a resource and a
// short flavour line the log shows when it is scanned.
export const PLANET_TYPES = {
  terran:   { color: 0x4fc46a, resource: 'Bio Samples',  base: 22, blurb: 'a green world, rivers and forests under thin cloud' },
  desert:   { color: 0xe0a458, resource: 'Titanium',     base: 18, blurb: 'dunes of rust-red sand, old riverbeds below' },
  ice:      { color: 0xa8d8e8, resource: 'Water Ice',    base: 16, blurb: 'a frozen shell, bright cracks over a dark sea' },
  lava:     { color: 0xe8542f, resource: 'Obsidian',     base: 26, blurb: 'rivers of molten rock under a black sky' },
  gas:      { color: 0xd8b878, resource: 'Helium-3',     base: 30, blurb: 'banded clouds, a storm wider than a moon' },
  ocean:    { color: 0x3a7bd5, resource: 'Plankton',     base: 20, blurb: 'one endless ocean, no land in sight' },
  barren:   { color: 0x9a9a9a, resource: 'Rare Earths',  base: 14, blurb: 'grey craters, silent since the first survey' },
  anomaly:  { color: 0xb678e8, resource: 'Exotic Matter', base: 40, blurb: 'readings that should not exist — log it twice' },
  refinery: { color: 0xd8a030, resource: 'Fuel',         base: 0,  blurb: 'an old fuel depot, tanks still warm — refuel here' },
};

const NAME_A = ['Kepler', 'Veyra', 'Thalos', 'Nereid', 'Halcyon', 'Ostro', 'Lyra', 'Boreas', 'Sable', 'Ione'];
const NAME_B = ['Prime', 'Minor', 'Reach', 'Deep', 'Fallow', 'Crown', 'Hollow', 'Gate', 'Rise', 'Fall'];

// Build the whole map from a seed. Returns { station, planets, asteroids }.
export function buildWorld(seed) {
  const rng = makeRng(seed);
  const station = { x: 320, y: 1200, radius: 64 };

  // Ten worlds, spread so the far ones are the rich ones.
  const kinds = ['terran', 'desert', 'ice', 'lava', 'gas', 'ocean', 'barren', 'anomaly', 'refinery', 'terran'];
  const planets = [];
  const usedNames = new Set();
  for (let i = 0; i < 10; i++) {
    // Distance from the station grows with i; richness follows it.
    const angle = rng() * Math.PI * 2;
    const dist = 500 + i * 260 + rng() * 180;
    let x = station.x + Math.cos(angle) * dist;
    let y = station.y + Math.sin(angle) * dist * 0.8;
    x = Math.max(220, Math.min(WORLD_W - 220, x));
    y = Math.max(220, Math.min(WORLD_H - 220, y));
    // Keep planets apart from each other and from the station.
    for (const p of planets) {
      if (Math.hypot(p.x - x, p.y - y) < 340) {
        x = Math.max(220, Math.min(WORLD_W - 220, x + 360));
        y = Math.max(220, Math.min(WORLD_H - 220, y - 260));
      }
    }
    const type = kinds[i];
    const def = PLANET_TYPES[type];
    let name = '';
    do {
      name = `${pick(rng, NAME_A)}-${pick(rng, NAME_B)}`;
    } while (usedNames.has(name));
    usedNames.add(name);
    const richness = 1 + (dist / 3000) * 1.6;
    const resource = type === 'refinery' ? 0 : Math.round(def.base * richness);
    planets.push({
      id: i,
      name,
      type,
      x: Math.round(x),
      y: Math.round(y),
      radius: type === 'gas' ? 92 : intBetween(rng, 46, 68),
      resource,
      resourceType: def.resource,
      blurb: def.blurb,
      color: def.color,
      scanned: false,
    });
  }

  // Three asteroid fields: hazards that cost hull on a hard hit.
  const asteroids = [];
  for (let f = 0; f < 3; f++) {
    const cx = intBetween(rng, 700, WORLD_W - 700);
    const cy = intBetween(rng, 500, WORLD_H - 500);
    for (let j = 0; j < 9; j++) {
      asteroids.push({
        x: cx + intBetween(rng, -260, 260),
        y: cy + intBetween(rng, -180, 180),
        radius: intBetween(rng, 10, 22),
        spin: (rng() - 0.5) * 0.6,
        angle: rng() * Math.PI * 2,
      });
    }
  }

  return { station, planets, asteroids };
}
