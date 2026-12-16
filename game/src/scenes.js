// scenes.js — six hand-built illustrated scenes and the mutation engine.
//
// A scene is a list of sprite placements in panel space (560x420, origin at
// centre). The left panel renders the scene as written; the right panel
// renders a mutated clone. Seven mutation kinds (removed, added, recoloured,
// moved, resized, rotated, swapped) are seeded per level, spaced apart so
// differences never overlap, and scaled by difficulty subtlety.

import { makeRng } from './rng.js';
import { PALETTES } from './textures.js';

const o = (t, x, y, s = 1, c = 0, r = 0, extra = {}) => ({ t, x, y, s, c, r, flip: 1, lock: false, ...extra });
const bg = (t, x, y, s = 1, c = 0, r = 0) => o(t, x, y, s, c, r, { lock: true });

function scatter(rng, n, x0, x1, y0, y1, make) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(make(rng.range(x0, x1), rng.range(y0, y1), i));
  return out;
}

function harbour() {
  const rng = makeRng('harbour-decor');
  return {
    id: 'harbour', name: 'Harbour Dawn', sub: 'Boats, gulls and first light',
    sky: [0x2b3a67, 0xf2a65a], ground: 0x1d5c73, groundY: 92,
    objects: [
      bg('sun', -196, -128, 1.5), bg('cloud', -90, -158, 1.1, 2), bg('cloud', 96, -168, 0.9, 1),
      bg('cloud', 216, -132, 0.75, 2), bg('mountain', -238, 58, 1.5), bg('mountain', 250, 64, 1.25, 2),
      o('bird', -140, -118, 0.8), o('bird', -96, -142, 0.6, 1), o('bird', 30, -126, 0.7, 2),
      o('bird', 158, -104, 0.55), o('bird', 208, -150, 0.65, 1),
      o('lighthouse', 228, 6, 1.25), o('rock', 196, 82, 1.1), o('rock', 258, 92, 0.8, 1),
      o('house', -218, 34, 1.05, 1), o('roof', -218, -16, 1.05, 0), o('window', -218, 30, 0.62, 0),
      o('house', -146, 44, 0.92, 2), o('roof', -146, 0, 0.92, 1), o('lamp', -182, 66, 0.85),
      o('tree', -104, 40, 0.95), o('pine', -70, 36, 0.9),
      o('boat', -168, 128, 1.15, 0), o('sail', -168, 88, 1.05, 0),
      o('boat', -28, 148, 1.3, 1), o('sail', -28, 102, 1.2, 1),
      o('boat', 118, 124, 0.95, 2), o('sail', 118, 90, 0.85, 2),
      o('flag', 62, 58, 0.9, 0), o('crate', -238, 92, 0.8), o('barrel', -204, 96, 0.72),
      o('cat', -120, 92, 0.72, 1), o('lantern', 176, 62, 0.8, 0), o('sign', 84, 76, 0.8, 1),
      o('balloon', -40, -84, 0.85, 0), o('kite', 132, -70, 0.8, 1),
      ...scatter(rng, 12, -260, 260, 108, 196, (x, y, i) => bg('wave', x, y, rng.range(0.55, 1.0), i % 3)),
      ...scatter(rng, 6, -260, 180, 78, 100, (x, y, i) => bg('grass', x, y, 0.7, i % 3)),
      o('flower', -58, 84, 0.7, 0), o('flower', 148, 84, 0.65, 3), o('mushroom', -88, 88, 0.6, 0),
    ],
  };
}

function market() {
  const rng = makeRng('market-decor');
  const shops = [-196, -66, 66, 196].flatMap((x, i) => [
    bg('house', x, 6, 1.55, i % 4), o('roof', x, -84, 1.5, i % 4),
    o('awning', x, -6, 1.15, i % 4), o('window', x - 30, -48, 0.8, i % 3),
    o('window', x + 32, -48, 0.8, (i + 1) % 3), o('door', x, 44, 0.95, i % 3),
  ]);
  return {
    id: 'market', name: 'Market Street', sub: 'Awnings, crates and one escaped cat',
    sky: [0x87b5d6, 0xf7e3b0], ground: 0x9c7a56, groundY: 104,
    objects: [
      bg('sun', 228, -162, 1.15), bg('cloud', -190, -168, 1.0), bg('cloud', 40, -178, 0.85, 1),
      ...shops,
      o('lamp', -132, 66, 0.95), o('lamp', 132, 66, 0.95, 1),
      o('crate', -238, 108, 0.95), o('crate', -196, 124, 0.8, 1), o('barrel', -156, 112, 0.85),
      o('crate', 226, 112, 0.9, 2), o('barrel', 182, 120, 0.8, 2), o('pumpkin', 196, 84, 0.8),
      o('sign', 0, 96, 0.95, 0), o('bench', -66, 128, 1.0), o('bench', 88, 132, 0.9, 1),
      o('cat', -104, 140, 0.8, 0), o('dog', 148, 146, 0.85), o('umbrella', -18, 128, 0.9, 1),
      o('balloon', -248, -96, 0.9, 2), o('balloon', 248, -84, 0.8, 1), o('kite', -60, -128, 0.75, 0),
      o('flag', -132, -104, 0.85, 2), o('flag', 132, -104, 0.85, 3),
      o('flower', -238, 66, 0.75, 1), o('flower', 244, 66, 0.75, 4), o('tree', 0, 52, 0.8, 1),
      o('gift', 40, 152, 0.8, 0), o('book', -150, 152, 0.7, 3), o('cup', 116, 104, 0.62, 0),
      ...scatter(rng, 8, -260, 260, 158, 198, (x, y, i) => bg('rock', x, y, 0.42, i % 3)),
      o('bird', -110, -150, 0.6), o('bird', 96, -140, 0.55, 2),
    ],
  };
}

function camp() {
  const rng = makeRng('camp-decor');
  return {
    id: 'camp', name: 'Forest Camp', sub: 'Pines, fireflies and a watchful owl',
    sky: [0x14213d, 0x3a5a80], ground: 0x1e4634, groundY: 96,
    objects: [
      bg('moon', 206, -150, 1.25), bg('cloud', -170, -166, 0.95, 1), bg('cloud', 60, -178, 0.8, 1),
      bg('mountain', -244, 52, 1.4, 1), bg('mountain', 252, 58, 1.2),
      ...scatter(rng, 18, -268, 268, -196, -60, (x, y, i) => o('star', x, y, rng.range(0.4, 0.85), i % 3)),
      o('pine', -228, 28, 1.5), o('pine', -178, 44, 1.15, 1), o('tree', -128, 40, 1.05),
      o('pine', 232, 34, 1.4, 2), o('tree', 182, 48, 0.95, 2), o('pine', 132, 42, 1.05, 1),
      o('tent', -72, 92, 1.35, 0), o('tent', 96, 98, 1.1, 1),
      o('campfire', 8, 132, 1.25), o('lantern', -140, 118, 0.85, 1), o('lantern', 158, 124, 0.8, 2),
      o('owl', -196, -28, 0.9), o('cat', 44, 158, 0.75, 2), o('dog', -108, 158, 0.8, 1),
      o('mushroom', -238, 128, 0.85, 1), o('mushroom', 216, 142, 0.75, 2), o('mushroom', -34, 168, 0.65, 0),
      o('flower', -160, 156, 0.7, 2), o('flower', 196, 104, 0.65, 0), o('flower', 66, 84, 0.6, 4),
      o('crate', 150, 164, 0.75), o('barrel', -196, 164, 0.72, 1), o('book', -52, 140, 0.65, 0),
      o('cup', 30, 108, 0.58, 2), o('sign', -16, 66, 0.8, 2), o('flag', 96, 44, 0.8, 1),
      o('rock', -256, 168, 0.9), o('rock', 256, 172, 0.85, 2), o('beehive', 182, -6, 0.8),
      ...scatter(rng, 12, -264, 264, 104, 198, (x, y, i) => bg('grass', x, y, rng.range(0.6, 1.0), i % 3)),
      o('bird', -84, -118, 0.6, 1), o('balloon', 120, -104, 0.75, 3),
    ],
  };
}

function observatory() {
  const rng = makeRng('observatory-decor');
  return {
    id: 'observatory', name: 'Observatory Hill', sub: 'One telescope, far too many stars',
    sky: [0x0d1230, 0x3d348b], ground: 0x2a2f5a, groundY: 108,
    objects: [
      bg('moon', -214, -148, 1.35, 1), bg('planet', 198, -142, 1.25, 0), bg('planet', 96, -178, 0.7, 2),
      bg('hill', -190, 96, 2.1, 2), bg('hill', 210, 104, 1.9, 0),
      ...scatter(rng, 24, -268, 268, -200, -30, (x, y, i) => o('star', x, y, rng.range(0.35, 0.9), i % 3)),
      o('house', -66, 58, 1.5, 2), o('roof', -66, -24, 1.5, 1),
      o('window', -102, 44, 0.85, 0), o('window', -30, 44, 0.85, 0), o('door', -66, 96, 1.0, 1),
      o('telescope', 96, 66, 1.5, 0), o('rocket', 214, 44, 1.05), o('flag', 150, 96, 0.9, 3),
      o('lamp', -168, 96, 0.95), o('lamp', 18, 108, 0.85, 2), o('lantern', -128, 128, 0.8, 0),
      o('pine', -236, 74, 1.2, 1), o('pine', 256, 92, 1.05), o('tree', -196, 104, 0.9, 1),
      o('cat', -20, 152, 0.8, 0), o('owl', 176, 132, 0.85, 2), o('bench', 66, 148, 0.95, 2),
      o('sign', -150, 152, 0.85, 0), o('book', 120, 158, 0.7, 1), o('cup', -96, 156, 0.62, 1),
      o('clock', 34, 30, 0.8), o('balloon', -140, -88, 0.8, 1), o('kite', 40, -104, 0.75, 2),
      o('mushroom', 236, 162, 0.7, 1), o('flower', -240, 156, 0.7, 3), o('flower', 150, 176, 0.65, 1),
      o('rock', -262, 182, 0.85, 1), o('rock', 262, 186, 0.8),
      ...scatter(rng, 9, -260, 260, 140, 200, (x, y, i) => bg('grass', x, y, 0.65, i % 3)),
      o('bird', -60, -140, 0.55, 2), o('gift', -182, 176, 0.7, 2),
    ],
  };
}

function bakery() {
  const rng = makeRng('bakery-decor');
  const shelves = [-52, 34, 120].flatMap((y, row) => [
    bg('bench', 0, y + 34, 3.4, 2),
    ...[-216, -144, -72, 0, 72, 144, 216].map((x, i) => {
      const types = ['bread', 'cake', 'cup', 'gift', 'book', 'pumpkin', 'lantern'];
      return o(types[(i + row * 2) % types.length], x, y, 0.92, (i + row) % 3);
    }),
  ]);
  return {
    id: 'bakery', name: 'Bakery Window', sub: 'Warm shelves and a clock that lies',
    sky: [0x4a2c3a, 0x8a4b5e], ground: 0x5e3a2e, groundY: 168,
    objects: [
      bg('window', -222, -148, 1.5, 1), bg('window', 222, -148, 1.5, 1),
      o('clock', 0, -156, 1.25), o('sign', -128, -156, 0.95, 1), o('sign', 128, -156, 0.95, 2),
      o('lamp', -262, -84, 0.9), o('lamp', 262, -84, 0.9, 1),
      o('awning', 0, -104, 2.6, 0),
      ...shelves,
      o('cat', -238, 178, 0.85, 1), o('dog', 238, 182, 0.8, 2),
      o('flower', -176, 186, 0.7, 0), o('flower', 176, 186, 0.7, 2),
      o('crate', -96, 184, 0.75, 1), o('barrel', 96, 184, 0.72),
      o('balloon', -262, 40, 0.75, 0), o('balloon', 262, 40, 0.75, 2),
      o('flag', -196, -104, 0.8, 0), o('flag', 196, -104, 0.8, 1),
      ...scatter(rng, 7, -240, 240, 196, 204, (x, y, i) => bg('grass', x, y, 0.5, i % 3)),
    ],
  };
}

function railway() {
  const rng = makeRng('railway-decor');
  return {
    id: 'railway', name: 'Garden Railway', sub: 'A small train with big opinions',
    sky: [0x7ec8e3, 0xfdf0c2], ground: 0x5da271, groundY: 96,
    objects: [
      bg('sun', -222, -156, 1.3), bg('cloud', -70, -172, 1.05), bg('cloud', 150, -160, 0.95, 1),
      bg('hill', -220, 78, 1.9, 1), bg('hill', 230, 84, 1.7, 0), bg('windmill', 216, -18, 1.25),
      o('house', -216, 30, 1.05, 3), o('roof', -216, -20, 1.05, 2), o('window', -216, 26, 0.62, 0),
      o('tree', -142, 36, 1.1), o('pine', -96, 40, 1.0, 2), o('tree', 128, 44, 0.95, 2),
      o('well', 66, 62, 0.95), o('fence', -180, 104, 1.1), o('fence', 196, 108, 1.05, 1),
      o('train', -118, 142, 1.45, 0), o('carriage', 18, 142, 1.35, 0), o('carriage', 142, 142, 1.35, 1),
      o('sign', -238, 140, 0.9, 0), o('lamp', -36, 96, 0.9), o('lamp', 238, 150, 0.85, 1),
      o('cat', 228, 188, 0.75, 0), o('dog', -228, 188, 0.8), o('snowman', 96, 96, 0.8),
      o('beehive', -56, 66, 0.85), o('pumpkin', 168, 92, 0.8, 2), o('mushroom', -160, 96, 0.7, 0),
      o('balloon', 30, -110, 0.9, 3), o('kite', -150, -104, 0.85, 2), o('bird', 84, -140, 0.6),
      o('bird', -30, -128, 0.55, 1), o('flag', 66, 8, 0.85, 2),
      ...scatter(rng, 14, -264, 264, 168, 202, (x, y, i) => (i % 2 ? bg('grass', x, y, 0.75, i % 3) : o('flower', x, y - 8, 0.62, i % 5))),
      o('crate', -262, 116, 0.7), o('barrel', 262, 116, 0.68, 2), o('gift', 200, 186, 0.7, 1),
    ],
  };
}

export const SCENES = [harbour(), market(), camp(), observatory(), bakery(), railway()];

// 12 campaign levels: scene + difficulty ramp.
export const LEVELS = SCENES.flatMap((scene, i) => [
  { scene: scene.id, name: `${scene.name} I`, diffs: 5 + Math.floor(i / 2), time: 150 - i * 6, seed: `campaign-${i * 2}` },
  { scene: scene.id, name: `${scene.name} II`, diffs: 7 + Math.floor(i / 2), time: 140 - i * 6, seed: `campaign-${i * 2 + 1}` },
]);

const SWAPS = {
  flower: 'mushroom', mushroom: 'flower', cat: 'dog', dog: 'cat', owl: 'bird', bird: 'owl',
  crate: 'barrel', barrel: 'crate', book: 'gift', gift: 'book', cup: 'cake', cake: 'cup',
  lantern: 'lamp', lamp: 'lantern', balloon: 'kite', kite: 'balloon', flag: 'sign', sign: 'flag',
  tree: 'pine', pine: 'tree', rock: 'pumpkin', pumpkin: 'rock', star: 'moon', boat: 'tent',
};
const ADDABLE = ['flower', 'mushroom', 'cat', 'balloon', 'star', 'lantern', 'gift', 'bird', 'pumpkin', 'kite'];
const KINDS = ['remove', 'recolor', 'move', 'resize', 'rotate', 'swap', 'add'];

export function generatePuzzle(scene, seed, count, subtle = 0.5) {
  const rng = makeRng(seed);
  const left = scene.objects.map((obj) => ({ ...obj }));
  const right = scene.objects.map((obj) => ({ ...obj }));
  const candidates = rng.shuffle(
    scene.objects.map((obj, idx) => ({ obj, idx })).filter(({ obj }) => !obj.lock && obj.s >= 0.55),
  );
  const kinds = rng.shuffle(KINDS.concat(KINDS));
  const diffs = [];
  const used = [];
  let ki = 0;
  for (const { obj, idx } of candidates) {
    if (diffs.length >= count) break;
    if (used.some((u) => Math.hypot(u.x - obj.x, u.y - obj.y) < 78)) continue;
    let kind = kinds[ki++ % kinds.length];
    if (kind === 'swap' && !SWAPS[obj.t]) kind = 'recolor';
    if (kind === 'recolor' && (PALETTES[obj.t] || []).length < 2) kind = 'move';
    if (kind === 'rotate' && ['house', 'train', 'carriage', 'bench', 'fence'].includes(obj.t)) kind = 'resize';
    const target = right[idx];
    const diff = { x: obj.x, y: obj.y, r: Math.max(30, 40 * obj.s), kind, label: obj.t, found: false };
    if (kind === 'remove') {
      target.hidden = true;
    } else if (kind === 'recolor') {
      const n = PALETTES[obj.t].length;
      target.c = (obj.c + 1 + rng.int(0, n - 2)) % n;
    } else if (kind === 'move') {
      const dist = 34 - subtle * 18;
      const ang = rng.range(0, Math.PI * 2);
      target.x = Math.max(-262, Math.min(262, obj.x + Math.cos(ang) * dist));
      target.y = Math.max(-192, Math.min(196, obj.y + Math.sin(ang) * dist * 0.7));
      diff.x = (obj.x + target.x) / 2; diff.y = (obj.y + target.y) / 2; diff.r += dist / 2;
    } else if (kind === 'resize') {
      target.s = obj.s * (rng.chance(0.5) ? 1.38 - subtle * 0.16 : 0.66 + subtle * 0.14);
    } else if (kind === 'rotate') {
      target.r = obj.r + (rng.chance(0.5) ? 1 : -1) * (0.5 - subtle * 0.28);
    } else if (kind === 'swap') {
      target.t = SWAPS[obj.t];
      target.c = rng.int(0, (PALETTES[target.t] || [0]).length - 1);
    } else if (kind === 'add') {
      const t = rng.pick(ADDABLE);
      const nx = Math.max(-256, Math.min(256, obj.x + rng.range(-64, 64)));
      const ny = Math.max(-186, Math.min(192, obj.y + rng.range(-46, 46)));
      right.push(o(t, nx, ny, rng.range(0.62, 0.9), rng.int(0, (PALETTES[t] || [0]).length - 1)));
      diff.x = nx; diff.y = ny; diff.r = 34; diff.label = t;
    }
    diffs.push(diff);
    used.push({ x: diff.x, y: diff.y });
  }
  return { left, right, diffs };
}
