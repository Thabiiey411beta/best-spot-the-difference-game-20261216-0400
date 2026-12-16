// game.js — Second Look state machine: menu, campaign levels, play,
// timed rush, zen, daily puzzle, results, stats and achievements.
//
// Rendering rule: everything on stage is a PixiJS Sprite (textures baked in
// textures.js) or a Text label. GSAP tweens every transition, marker pop,
// particle burst, squash and shake. Every tap answers in three channels:
// visual (particles + floating text), kinetic (squash / micro-shake) and
// audio (pitched Web Audio from audio.js).

import { initTextures, sprite, gradientTexture } from './textures.js';
import { SCENES, LEVELS, generatePuzzle } from './scenes.js';
import { SoundBank } from './audio.js';
import { makeRng, hashSeed } from './rng.js';

const W = 1280, H = 720;
const INK = 0xeef1ff, GOLD = 0xffd98a, MUTED = 0x9aa6d8, GREEN = 0x2ee6a8, RED = 0xff5d73;
const DIFFS = {
  casual: { label: 'Casual', delta: -1, timeMul: 1.3, subtle: 0.22, hints: 5, hintCost: 60 },
  sharp: { label: 'Sharp', delta: 0, timeMul: 1.0, subtle: 0.55, hints: 3, hintCost: 100 },
  eagle: { label: 'Eagle Eye', delta: 2, timeMul: 0.8, subtle: 0.86, hints: 2, hintCost: 150 },
};
const ACHIEVEMENTS = [
  ['first', 'First Sight', 'Find your first difference'],
  ['streak5', 'Hot Streak', 'Reach a 5-find streak'],
  ['streak10', 'Unblinking', 'Reach a 10-find streak'],
  ['nohint', 'Unaided', 'Clear a level with no hints'],
  ['flawless', 'Flawless', 'Clear a level with no mistakes'],
  ['eagle', 'Eagle Eye', 'Clear a level on Eagle Eye'],
  ['rush20', 'Rush Hour', 'Find 20 differences in one Rush'],
  ['daily', 'Daily Ritual', 'Clear a Daily puzzle'],
  ['half', 'Halfway There', 'Unlock level 7 of the campaign'],
  ['champion', 'Second Look Champion', 'Clear all 12 campaign levels'],
];

const app = new PIXI.Application({ width: W, height: H, antialias: true, backgroundColor: 0x101736 });
document.getElementById('stage').appendChild(app.view);
initTextures(app);
const sound = new SoundBank();
const stage = app.stage;

// ---------- persistence ----------
const SAVE_KEY = 'second-look-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fresh save below */ }
  return {
    unlocked: 1, stars: {}, best: {}, achievements: [], history: [],
    stats: { played: 0, cleared: 0, found: 0, misses: 0, hints: 0, bestStreak: 0, rushBest: 0 },
    difficulty: 'sharp',
  };
}
const save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

// ---------- small builders ----------
function text(str, size = 20, color = INK, bold = false, align = 'center') {
  const t = new PIXI.Text(str, {
    fontFamily: 'Georgia, "Times New Roman", serif', fontSize: size,
    fill: color, fontWeight: bold ? 'bold' : 'normal', align, lineHeight: size * 1.25,
  });
  t.anchor.set(0.5);
  return t;
}
function box(w, h, tint, alpha = 1) {
  const s = sprite('panel');
  s.width = w; s.height = h; s.tint = tint; s.alpha = alpha;
  return s;
}
function button(x, y, w, h, label, onTap, fill = 0x2c3560, labelColor = INK, size = 20) {
  const c = new PIXI.Container();
  c.position.set(x, y);
  const bg = sprite('button'); bg.width = w; bg.height = h; bg.tint = fill;
  const t = text(label, size, labelColor, true);
  c.addChild(bg, t);
  c.eventMode = 'static'; c.cursor = 'pointer';
  c.on('pointerover', () => { gsap.to(c.scale, { x: 1.045, y: 1.045, duration: 0.16, ease: 'power2.out' }); sound.hover(); });
  c.on('pointerout', () => gsap.to(c.scale, { x: 1, y: 1, duration: 0.16 }));
  c.on('pointerdown', (e) => {
    sound.ensure(); sound.click();
    burst(c.parent, x, y, 8, GOLD);
    gsap.fromTo(c.scale, { x: 0.93, y: 0.93 }, { x: 1.045, y: 1.045, duration: 0.32, ease: 'elastic.out(1, 0.45)' });
    onTap(e);
  });
  c.setLabel = (s) => { t.text = s; };
  c.setFill = (f) => { bg.tint = f; };
  return c;
}
function burst(parent, x, y, n = 14, color = GREEN) {
  if (!parent) return;
  for (let i = 0; i < n; i++) {
    const p = sprite('particle');
    p.position.set(x, y); p.tint = color;
    const sc = 0.35 + Math.random() * 0.75;
    p.scale.set(sc);
    parent.addChild(p);
    const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 34 + Math.random() * 58;
    gsap.to(p.position, { x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist - 14, duration: 0.62, ease: 'power2.out' });
    gsap.to(p, { alpha: 0, duration: 0.62, ease: 'power1.in', onComplete: () => p.destroy() });
    gsap.to(p.scale, { x: sc * 0.2, y: sc * 0.2, duration: 0.62 });
  }
}
function floatText(parent, x, y, str, color = GOLD, size = 26) {
  const t = text(str, size, color, true);
  t.position.set(x, y);
  parent.addChild(t);
  gsap.to(t.position, { y: y - 54, duration: 0.95, ease: 'power2.out' });
  gsap.to(t, { alpha: 0, duration: 0.95, ease: 'power1.in', onComplete: () => t.destroy() });
  gsap.fromTo(t.scale, { x: 0.6, y: 0.6 }, { x: 1.12, y: 1.12, duration: 0.3, ease: 'back.out(2.4)' });
}
function shake(target, amt = 7) {
  gsap.fromTo(target.position, { x: target.position.x - amt }, {
    x: target.position.x + amt, duration: 0.05, repeat: 5, yoyo: true, ease: 'none',
    onComplete: () => gsap.to(target.position, { x: target._homeX ?? target.position.x, duration: 0.05 }),
  });
}
function backdrop() {
  const c = new PIXI.Container();
  const bg = new PIXI.Sprite(gradientTexture(0x101736, 0x2b1d4e, 64, 256));
  bg.anchor.set(0.5); bg.width = W; bg.height = H; bg.position.set(W / 2, H / 2);
  c.addChild(bg);
  const rng = makeRng('menu-stars');
  for (let i = 0; i < 46; i++) {
    const s = sprite('star', i % 3);
    s.position.set(rng.range(16, W - 16), rng.range(12, H - 12));
    s.scale.set(rng.range(0.22, 0.6)); s.alpha = rng.range(0.25, 0.8);
    c.addChild(s);
    gsap.to(s, { alpha: 0.12, duration: rng.range(1.2, 2.6), repeat: -1, yoyo: true, ease: 'sine.inOut', delay: rng.range(0, 2) });
  }
  const moon = sprite('moon', 0); moon.position.set(1186, 74); moon.scale.set(1.15); c.addChild(moon);
  gsap.to(moon.position, { y: 62, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  return c;
}
let screen = null;
function show(container) {
  if (screen) { gsap.killTweensOf(screen); screen.destroy({ children: true }); }
  screen = container;
  stage.addChild(screen);
  screen.alpha = 0;
  gsap.to(screen, { alpha: 1, duration: 0.34, ease: 'power1.out' });
}
function toast(str) {
  const c = new PIXI.Container();
  c.position.set(W / 2, 656);
  const bg = sprite('button'); bg.width = 560; bg.height = 52; bg.tint = 0x1e4634;
  c.addChild(bg, text(str, 20, 0xd8ffe9, true));
  stage.addChild(c);
  gsap.from(c.position, { y: 716, duration: 0.45, ease: 'back.out(1.6)' });
  gsap.to(c, { alpha: 0, delay: 3.1, duration: 0.5, onComplete: () => c.destroy({ children: true }) });
}
function award(id) {
  if (save.achievements.includes(id)) return;
  save.achievements.push(id); persist();
  const a = ACHIEVEMENTS.find((x) => x[0] === id);
  if (a) { sound.unlock(); toast(`Achievement unlocked: ${a[1]}`); }
}

// ---------- menu ----------
function showMenu() {
  state.mode = 'menu';
  const c = new PIXI.Container();
  c.addChild(backdrop());
  const title = text('SECOND LOOK', 74, GOLD, true); title.position.set(W / 2, 92); c.addChild(title);
  gsap.from(title.position, { y: 40, duration: 0.7, ease: 'back.out(1.5)' });
  const sub = text('Two pictures. One of them is lying.', 25, MUTED); sub.position.set(W / 2, 148); c.addChild(sub);
  const eyeL = sprite('ring', 1); eyeL.position.set(W / 2 - 330, 92); eyeL.scale.set(0.9); c.addChild(eyeL);
  const eyeR = sprite('ring', 0); eyeR.position.set(W / 2 + 330, 92); eyeR.scale.set(0.9); c.addChild(eyeR);
  gsap.to([eyeL.scale, eyeR.scale], { x: 1.12, y: 1.12, duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  const modes = [
    ['Campaign', '12 levels, six scenes, stars to earn', () => showLevels()],
    ['Timed Rush', '90 seconds, every find buys time', () => startGame({ mode: 'rush' })],
    ['Zen', 'No clock, no penalties, just looking', () => startGame({ mode: 'zen', level: save.unlocked - 1 })],
    ['Daily Puzzle', 'One seeded puzzle, same for everyone today', () => startGame({ mode: 'daily' })],
  ];
  modes.forEach(([name, desc, fn], i) => {
    const x = 322 + (i % 2) * 636, y = 258 + Math.floor(i / 2) * 148;
    const card = box(596, 124, 0x1b2247, 0.92); card.position.set(x, y); c.addChild(card);
    const t = text(name, 32, INK, true); t.position.set(x, y - 26); c.addChild(t);
    const d = text(desc, 19, MUTED); d.position.set(x, y + 14); c.addChild(d);
    c.addChild(button(x, y + 44, 0, 0, '', () => {})); // spacer keeps layout honest
    const hit = box(596, 124, 0xffffff, 0.001); hit.position.set(x, y);
    hit.eventMode = 'static'; hit.cursor = 'pointer';
    hit.on('pointerover', () => { gsap.to(card.scale, { x: 1.02, y: 1.04, duration: 0.16 }); sound.hover(); });
    hit.on('pointerout', () => gsap.to(card.scale, { x: 1, y: 1, duration: 0.16 }));
    hit.on('pointerdown', () => { sound.ensure(); sound.click(); burst(c, x, y, 16, GOLD); gsap.fromTo(card.scale, { x: 0.97, y: 0.95 }, { x: 1, y: 1, duration: 0.4, ease: 'elastic.out(1,0.45)' }); fn(); });
    c.addChild(hit);
  });

  const diffLabel = text('Difficulty', 20, MUTED, true); diffLabel.position.set(W / 2 - 300, 566); c.addChild(diffLabel);
  Object.entries(DIFFS).forEach(([key, d], i) => {
    const b = button(W / 2 - 120 + i * 196, 566, 178, 50, d.label, () => {
      save.difficulty = key; persist(); showMenu();
    }, save.difficulty === key ? 0x8a5a18 : 0x2c3560, save.difficulty === key ? 0xffe9b3 : INK, 20);
    c.addChild(b);
  });
  c.addChild(button(170, 656, 230, 54, 'Stats & History', () => showStats(), 0x2c3560));
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const summary = text(
    `Campaign ${Math.min(save.unlocked, 12)}/12 unlocked · ${totalStars}/36 stars · ${save.stats.found} differences found · Rush best ${save.stats.rushBest}`,
    20, MUTED);
  summary.position.set(W / 2 + 90, 656); c.addChild(summary);
  c.addChild(button(1148, 656, 170, 54, sound.muted ? 'Sound: Off' : 'Sound: On', () => { sound.toggleMute(); showMenu(); }, 0x2c3560));
  show(c);
}

// ---------- level select ----------
function showLevels() {
  state.mode = 'levels';
  const c = new PIXI.Container();
  c.addChild(backdrop());
  const title = text('CAMPAIGN', 52, GOLD, true); title.position.set(W / 2, 66); c.addChild(title);
  const sub = text(`Difficulty: ${DIFFS[save.difficulty].label} · clear a level to unlock the next`, 20, MUTED);
  sub.position.set(W / 2, 112); c.addChild(sub);
  LEVELS.forEach((level, i) => {
    const x = 196 + (i % 4) * 296, y = 226 + Math.floor(i / 4) * 156;
    const scene = SCENES.find((s) => s.id === level.scene);
    const locked = i + 1 > save.unlocked;
    const card = box(264, 132, locked ? 0x141a38 : 0x1b2247, 0.95); card.position.set(x, y); c.addChild(card);
    const num = text(String(i + 1), 40, locked ? MUTED : GOLD, true); num.position.set(x - 92, y - 30); c.addChild(num);
    const name = text(level.name, 21, locked ? MUTED : INK, true); name.position.set(x + 22, y - 38); c.addChild(name);
    const desc = text(locked ? 'Locked' : `${scene.sub}`, 15, MUTED); desc.position.set(x + 22, y - 8); c.addChild(desc);
    const stars = save.stars[i] || 0;
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const st = sprite('star', sIdx < stars ? 0 : 1);
      st.position.set(x - 44 + sIdx * 44, y + 34); st.scale.set(0.95);
      st.alpha = sIdx < stars ? 1 : 0.22; st.tint = sIdx < stars ? 0xffd166 : 0x5a648f;
      c.addChild(st);
    }
    const meta = text(locked ? '' : `${level.diffs} differences · ${level.time}s`, 15, MUTED);
    meta.position.set(x + 58, y + 34); c.addChild(meta);
    if (!locked) {
      const hit = box(264, 132, 0xffffff, 0.001); hit.position.set(x, y);
      hit.eventMode = 'static'; hit.cursor = 'pointer';
      hit.on('pointerover', () => gsap.to(card.scale, { x: 1.03, y: 1.05, duration: 0.15 }));
      hit.on('pointerout', () => gsap.to(card.scale, { x: 1, y: 1, duration: 0.15 }));
      hit.on('pointerdown', () => { sound.ensure(); sound.click(); burst(c, x, y, 14, GOLD); startGame({ mode: 'campaign', level: i }); });
      c.addChild(hit);
    }
  });
  c.addChild(button(170, 664, 200, 54, 'Back', () => showMenu()));
  show(c);
}

// ---------- stats ----------
function showStats() {
  state.mode = 'stats';
  const c = new PIXI.Container();
  c.addChild(backdrop());
  const title = text('STATS & HISTORY', 48, GOLD, true); title.position.set(W / 2, 62); c.addChild(title);
  const s = save.stats;
  const acc = s.found + s.misses ? Math.round((s.found / (s.found + s.misses)) * 100) : 100;
  const lines = [
    ['Games played', s.played], ['Levels cleared', s.cleared], ['Differences found', s.found],
    ['Mistakes', s.misses], ['Accuracy', `${acc}%`], ['Hints used', s.hints],
    ['Best streak', s.bestStreak], ['Rush best (finds)', s.rushBest],
  ];
  lines.forEach(([k, v], i) => {
    const x = 330 + (i % 2) * 620, y = 150 + Math.floor(i / 2) * 62;
    const card = box(540, 50, 0x1b2247, 0.92); card.position.set(x, y); c.addChild(card);
    const kt = text(k, 20, MUTED); kt.anchor.set(0, 0.5); kt.position.set(x - 250, y); c.addChild(kt);
    const vt = text(String(v), 24, GOLD, true); vt.anchor.set(1, 0.5); vt.position.set(x + 250, y); c.addChild(vt);
  });
  const ah = text('Achievements', 26, GOLD, true); ah.position.set(330, 426); c.addChild(ah);
  ACHIEVEMENTS.forEach(([id, name, desc], i) => {
    const x = 330 + (i % 2) * 620, y = 466 + Math.floor(i / 2) * 44;
    const got = save.achievements.includes(id);
    const st = sprite('star', got ? 0 : 1); st.position.set(x - 252, y); st.scale.set(0.8);
    st.alpha = got ? 1 : 0.25; st.tint = got ? 0xffd166 : 0x5a648f; c.addChild(st);
    const t = text(`${name} — ${desc}`, 17, got ? INK : MUTED); t.anchor.set(0, 0.5); t.position.set(x - 224, y); c.addChild(t);
  });
  const hist = save.history.slice(-4).reverse();
  const ht = text(hist.length ? `Recent: ${hist.map((h) => `${h.label} ${h.result} ${h.score}`).join('  ·  ')}` : 'No games yet. Your history will appear here.', 17, MUTED);
  ht.position.set(W / 2, 664); c.addChild(ht);
  c.addChild(button(170, 664, 200, 54, 'Back', () => showMenu()));
  show(c);
}

// ---------- play ----------
const state = {
  mode: 'menu', scene: null, puzzle: null, level: 0, score: 0, streak: 0, bestStreak: 0,
  mistakes: 0, hintsLeft: 0, hintsUsed: 0, timeLeft: 0, timeTotal: 0, paused: false,
  foundCount: 0, rushFinds: 0, rushScenes: 0, startedAt: 0, over: false, seed: '',
};
let hud = null, panels = [];

function sceneFor(cfg) {
  if (cfg.mode === 'daily') {
    const day = new Date().toISOString().slice(0, 10);
    return { scene: SCENES[hashSeed(day) % SCENES.length], seed: `daily-${day}`, diffs: 8, time: 180, label: `Daily · ${day}` };
  }
  if (cfg.mode === 'rush') {
    const scene = SCENES[Math.floor(Math.random() * SCENES.length)];
    return { scene, seed: `rush-${Date.now()}-${state.rushScenes}`, diffs: 5, time: 90, label: 'Timed Rush' };
  }
  const level = LEVELS[cfg.level ?? 0];
  return { scene: SCENES.find((s) => s.id === level.scene), seed: level.seed, diffs: level.diffs, time: level.time, label: level.name };
}

function startGame(cfg) {
  const diff = DIFFS[save.difficulty];
  const picked = sceneFor(cfg);
  state.mode = cfg.mode;
  state.level = cfg.level ?? 0;
  state.scene = picked.scene;
  state.seed = picked.seed;
  state.label = picked.label;
  state.score = cfg.mode === 'rush' && state.rushScenes > 0 ? state.score : 0;
  if (cfg.mode !== 'rush' || state.rushScenes === 0) { state.rushFinds = 0; }
  state.streak = 0; state.bestStreak = 0; state.mistakes = 0; state.hintsUsed = 0;
  state.hintsLeft = cfg.mode === 'zen' ? 99 : diff.hints;
  state.foundCount = 0; state.paused = false; state.over = false;
  state.startedAt = performance.now();
  const count = Math.max(3, picked.diffs + (cfg.mode === 'rush' ? 0 : diff.delta));
  state.puzzle = generatePuzzle(picked.scene, `${picked.seed}-${save.difficulty}`, count, diff.subtle);
  if (cfg.mode === 'rush' && state.rushScenes > 0) {
    // keep the running clock in rush; only the scene changes
  } else {
    state.timeTotal = cfg.mode === 'zen' ? 0 : Math.round(picked.time * (cfg.mode === 'rush' ? 1 : diff.timeMul));
    state.timeLeft = state.timeTotal;
  }
  if (cfg.mode !== 'rush') save.stats.played += 1;
  else if (state.rushScenes === 0) save.stats.played += 1;
  persist();
  renderPlay();
}

function renderPanel(objects, scene, cx) {
  const c = new PIXI.Container();
  c.position.set(cx, 408);
  c._homeX = cx;
  const frame = box(592, 452, 0x0d1230, 1); c.addChild(frame);
  const sky = new PIXI.Sprite(gradientTexture(scene.sky[0], scene.sky[1], 64, 256));
  sky.anchor.set(0.5); sky.width = 560; sky.height = 420; c.addChild(sky);
  const ground = box(560, 420 - (scene.groundY + 210) + 60, scene.ground, 1);
  ground.position.set(0, (scene.groundY + 210) / 2 + 30);
  c.addChild(ground);
  const inner = new PIXI.Container(); c.addChild(inner);
  const clip = box(560, 420, 0xffffff, 1); c.addChild(clip); inner.mask = clip;
  for (const obj of objects) {
    if (obj.hidden) continue;
    const s = sprite(obj.t, obj.c);
    s.position.set(obj.x, obj.y);
    s.scale.set(obj.s * (obj.flip || 1), obj.s);
    s.rotation = obj.r || 0;
    inner.addChild(s);
    obj._sprite = s;
    if (['cloud', 'balloon', 'kite', 'bird'].includes(obj.t)) {
      gsap.to(s.position, { x: obj.x + 7, duration: 2.6 + (Math.abs(obj.x) % 3), repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }
    if (obj.t === 'campfire' || obj.t === 'lantern' || obj.t === 'lamp') {
      gsap.to(s.scale, { x: s.scale.x * 1.06, y: s.scale.y * 1.09, duration: 0.42, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }
  }
  const hit = box(560, 420, 0xffffff, 0.001);
  hit.eventMode = 'static'; hit.cursor = 'crosshair';
  hit.on('pointerdown', (e) => {
    const local = c.toLocal(e.global);
    onPanelTap(c, local.x, local.y);
  });
  c.addChild(hit);
  c._inner = inner;
  return c;
}

function renderPlay() {
  const c = new PIXI.Container();
  c.addChild(backdrop());
  const scene = state.scene, total = state.puzzle.diffs.length;
  const title = text(`${scene.name}`, 40, GOLD, true); title.position.set(300, 52); c.addChild(title);
  const sub = text(`${state.label} · ${DIFFS[save.difficulty].label} · ${scene.sub}`, 18, MUTED);
  sub.position.set(300, 90); c.addChild(sub);

  const remainCard = box(330, 92, 0x1b2247, 0.95); remainCard.position.set(1092, 62); c.addChild(remainCard);
  const remainLabel = text('DIFFERENCES LEFT', 16, MUTED, true); remainLabel.position.set(1092, 34); c.addChild(remainLabel);
  const remainNum = text(String(total - state.foundCount), 46, GREEN, true); remainNum.position.set(1092, 76); c.addChild(remainNum);

  const scoreT = text(`Score ${state.score}`, 26, INK, true); scoreT.position.set(660, 44); c.addChild(scoreT);
  const streakT = text('', 20, GOLD, true); streakT.position.set(660, 78); c.addChild(streakT);
  const pips = new PIXI.Container(); pips.position.set(660, 112); c.addChild(pips);
  const drawPips = () => {
    pips.removeChildren().forEach((ch) => ch.destroy());
    state.puzzle.diffs.forEach((d, i) => {
      const p = sprite('ring', d.found ? 0 : 1);
      p.position.set((i - (total - 1) / 2) * 34, 0); p.scale.set(0.42);
      p.alpha = d.found ? 1 : 0.35; p.tint = d.found ? GREEN : 0x5a648f;
      pips.addChild(p);
    });
  };
  drawPips();

  // timer bar
  const barBg = box(560, 16, 0x1b2247, 1); barBg.position.set(660, 140); c.addChild(barBg);
  const bar = box(552, 10, GREEN, 1); bar.anchor.set(0, 0.5); bar.position.set(660 - 276, 140); c.addChild(bar);
  const timeT = text(state.mode === 'zen' ? 'Zen — no clock' : `${Math.ceil(state.timeLeft)}s`, 19, MUTED, true);
  timeT.position.set(660, 158); c.addChild(timeT);

  panels = [renderPanel(state.puzzle.left, scene, 330), renderPanel(state.puzzle.right, scene, 950)];
  panels.forEach((p, i) => {
    c.addChild(p);
    gsap.from(p.position, { y: 470, duration: 0.55, delay: i * 0.09, ease: 'back.out(1.3)' });
    const tag = text(i === 0 ? 'ORIGINAL' : 'THE LIE', 16, MUTED, true);
    tag.position.set(p.position.x, 652); c.addChild(tag);
  });

  const hintBtn = button(150, 686, 250, 50, '', () => useHint(), 0x8a5a18, 0xffe9b3, 20);
  const pauseBtn = button(640, 686, 190, 50, 'Pause (P)', () => togglePause(), 0x2c3560);
  const menuBtn = button(1130, 686, 230, 50, 'Menu (Esc)', () => { state.over = true; showMenu(); }, 0x2c3560);
  c.addChild(hintBtn, pauseBtn, menuBtn);
  hud = { remainNum, scoreT, streakT, bar, timeT, hintBtn, drawPips, root: c };
  updateHud();
  show(c);
}

function updateHud() {
  if (!hud) return;
  const total = state.puzzle.diffs.length;
  hud.remainNum.text = String(total - state.foundCount);
  hud.scoreT.text = `Score ${state.score}`;
  hud.streakT.text = state.streak >= 2 ? `Streak x${state.streak} · combo +${Math.min(state.streak, 8) * 25}` : (state.mistakes ? `Mistakes ${state.mistakes}` : 'Find them all');
  hud.hintBtn.setLabel(state.mode === 'zen' ? 'Hint (H) · free' : `Hint (H) · ${state.hintsLeft} left`);
  hud.drawPips();
  if (state.mode === 'zen') { hud.bar.width = 552; hud.timeT.text = 'Zen — no clock'; return; }
  const frac = Math.max(0, state.timeLeft / Math.max(1, state.timeTotal));
  hud.bar.width = 552 * frac;
  hud.bar.tint = frac > 0.45 ? GREEN : frac > 0.2 ? 0xffb703 : RED;
  hud.timeT.text = `${Math.ceil(state.timeLeft)}s`;
}

function markFound(diff, panel) {
  for (const p of panels) {
    const ring = sprite('ring', 0);
    ring.position.set(diff.x, diff.y);
    const target = Math.max(0.85, diff.r / 34);
    ring.scale.set(0.1);
    p._inner.addChild(ring);
    gsap.to(ring.scale, { x: target, y: target, duration: 0.5, ease: 'elastic.out(1, 0.42)' });
    gsap.to(ring, { alpha: 0.85, duration: 0.4 });
    burst(p, diff.x, diff.y, 18, GREEN);
    burst(p, diff.x, diff.y, 8, GOLD);
  }
  floatText(panel, diff.x, diff.y - 44, `+${state.lastGain}`, GREEN, 30);
  if (state.streak >= 3) floatText(panel, diff.x, diff.y - 82, `Streak x${state.streak}`, GOLD, 24);
}

function onPanelTap(panel, x, y) {
  if (state.over || state.paused) return;
  sound.ensure();
  const diff = state.puzzle.diffs.find((d) => !d.found && Math.hypot(d.x - x, d.y - y) <= d.r + 10);
  if (diff) {
    diff.found = true;
    state.foundCount += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    save.stats.found += 1;
    save.stats.bestStreak = Math.max(save.stats.bestStreak, state.streak);
    award('first');
    if (state.streak >= 5) award('streak5');
    if (state.streak >= 10) award('streak10');
    const gain = 100 + Math.min(state.streak - 1, 8) * 25;
    state.lastGain = gain;
    state.score += gain;
    if (state.mode === 'rush') {
      state.rushFinds += 1;
      state.timeLeft = Math.min(state.timeTotal, state.timeLeft + 3);
      floatText(panel, x, y + 52, '+3s', GOLD, 22);
      if (state.rushFinds >= 20) award('rush20');
    }
    sound.found(state.streak - 1);
    gsap.fromTo(panel.scale, { x: 0.992, y: 0.992 }, { x: 1, y: 1, duration: 0.45, ease: 'elastic.out(1, 0.4)' });
    markFound(diff, panel);
    persist();
    updateHud();
    if (state.foundCount >= state.puzzle.diffs.length) onCleared();
  } else {
    state.mistakes += 1;
    state.streak = 0;
    save.stats.misses += 1;
    const penalty = state.mode === 'zen' ? 0 : 40;
    state.score = Math.max(0, state.score - penalty);
    if (state.mode !== 'zen') state.timeLeft = Math.max(0, state.timeLeft - 5);
    sound.miss();
    shake(panel, 6);
    const xMark = text('X', 34, RED, true); xMark.position.set(x, y); panel.addChild(xMark);
    gsap.fromTo(xMark.scale, { x: 0.4, y: 0.4 }, { x: 1.25, y: 1.25, duration: 0.28, ease: 'back.out(2.5)' });
    gsap.to(xMark, { alpha: 0, delay: 0.55, duration: 0.4, onComplete: () => xMark.destroy() });
    burst(panel, x, y, 8, RED);
    floatText(panel, x, y - 40, penalty ? `-${penalty} · -5s` : 'Not there', RED, 22);
    persist();
    updateHud();
    if (state.mode !== 'zen' && state.timeLeft <= 0) onTimeUp();
  }
}

function useHint() {
  if (state.over || state.paused) return;
  const remaining = state.puzzle.diffs.filter((d) => !d.found);
  if (!remaining.length) return;
  if (state.mode !== 'zen' && state.hintsLeft <= 0) { toast('No hints left'); sound.miss(); return; }
  const diff = remaining[Math.floor(Math.random() * remaining.length)];
  if (state.mode !== 'zen') {
    state.hintsLeft -= 1;
    state.score = Math.max(0, state.score - DIFFS[save.difficulty].hintCost);
  }
  state.hintsUsed += 1;
  save.stats.hints += 1;
  sound.hint();
  for (const p of panels) {
    const ring = sprite('ring', 1);
    ring.position.set(diff.x, diff.y);
    ring.scale.set(2.6); ring.alpha = 0.95;
    p._inner.addChild(ring);
    gsap.to(ring.scale, { x: Math.max(0.85, diff.r / 34), y: Math.max(0.85, diff.r / 34), duration: 0.85, ease: 'power2.inOut' });
    gsap.to(ring, { alpha: 0, delay: 0.95, duration: 0.55, onComplete: () => ring.destroy() });
    burst(p, diff.x, diff.y, 10, GOLD);
  }
  persist();
  updateHud();
}

function togglePause(force) {
  if (state.over || !hud) return;
  state.paused = force !== undefined ? force : !state.paused;
  const existing = hud.root.getChildByName('pauseOverlay');
  if (state.paused && !existing) {
    const c = new PIXI.Container(); c.name = 'pauseOverlay';
    const dim = box(W, H, 0x0a0e24, 0.78); dim.position.set(W / 2, H / 2); c.addChild(dim);
    const t = text('PAUSED', 56, GOLD, true); t.position.set(W / 2, 280); c.addChild(t);
    const d = text('The pictures are covered. No peeking.', 21, MUTED); d.position.set(W / 2, 332); c.addChild(d);
    c.addChild(button(W / 2, 412, 260, 58, 'Resume', () => togglePause(false), 0x386641));
    c.addChild(button(W / 2, 492, 260, 58, 'Quit to Menu', () => { state.over = true; showMenu(); }, 0x2c3560));
    hud.root.addChild(c);
    gsap.from(c, { alpha: 0, duration: 0.25 });
  } else if (!state.paused && existing) {
    existing.destroy({ children: true });
  }
}

function recordHistory(result) {
  save.history.push({ label: state.label, result, score: state.score, at: new Date().toISOString() });
  save.history = save.history.slice(-30);
  persist();
}

function onCleared() {
  if (state.mode === 'rush') {
    state.rushScenes += 1;
    state.score += 250;
    sound.clear();
    toast(`Scene cleared · +250 · ${state.rushFinds} finds so far`);
    const keepScore = state.score, keepTime = state.timeLeft, keepFinds = state.rushFinds, keepScenes = state.rushScenes;
    startGame({ mode: 'rush' });
    state.score = keepScore; state.timeLeft = keepTime; state.rushFinds = keepFinds; state.rushScenes = keepScenes;
    updateHud();
    return;
  }
  state.over = true;
  const timeBonus = state.mode === 'zen' ? 0 : Math.ceil(state.timeLeft) * 5;
  state.score += timeBonus;
  const total = state.puzzle.diffs.length;
  const clean = state.mistakes === 0, unaided = state.hintsUsed === 0;
  const stars = 1 + (clean || unaided ? 1 : 0) + (clean && unaided ? 1 : 0);
  save.stats.cleared += 1;
  if (unaided) award('nohint');
  if (clean) award('flawless');
  if (save.difficulty === 'eagle' && state.mode === 'campaign') award('eagle');
  if (state.mode === 'daily') award('daily');
  if (state.mode === 'campaign') {
    save.stars[state.level] = Math.max(save.stars[state.level] || 0, stars);
    save.best[state.level] = Math.max(save.best[state.level] || 0, state.score);
    save.unlocked = Math.max(save.unlocked, Math.min(12, state.level + 2));
    if (save.unlocked >= 7) award('half');
    if (state.level === 11) award('champion');
  }
  recordHistory('cleared');
  persist();
  sound.clear();
  showResults(true, { stars, timeBonus, total });
}

function onTimeUp() {
  if (state.over) return;
  state.over = true;
  if (state.mode === 'rush') {
    save.stats.rushBest = Math.max(save.stats.rushBest, state.rushFinds);
    state.rushScenes = 0;
  }
  recordHistory(state.mode === 'rush' ? `${state.rushFinds} finds` : 'time up');
  persist();
  sound.fail();
  showResults(false, { total: state.puzzle.diffs.length });
}

function showResults(won, info) {
  const c = hud.root;
  const overlay = new PIXI.Container();
  const dim = box(W, H, 0x0a0e24, 0.72); dim.position.set(W / 2, H / 2); overlay.addChild(dim);
  const card = box(620, 470, 0x1b2247, 0.98); card.position.set(W / 2, H / 2); overlay.addChild(card);
  const title = text(won ? 'PICTURE SOLVED' : (state.mode === 'rush' ? 'RUSH OVER' : 'TIME UP'), 48, won ? GREEN : RED, true);
  title.position.set(W / 2, 168); overlay.addChild(title);
  if (won && state.mode !== 'zen') {
    for (let i = 0; i < 3; i++) {
      const st = sprite('star', i < info.stars ? 0 : 1);
      st.position.set(W / 2 - 76 + i * 76, 238); st.scale.set(0.1);
      st.alpha = i < info.stars ? 1 : 0.22; st.tint = i < info.stars ? 0xffd166 : 0x5a648f;
      overlay.addChild(st);
      gsap.to(st.scale, { x: 1.7, y: 1.7, duration: 0.6, delay: 0.25 + i * 0.22, ease: 'elastic.out(1, 0.42)' });
      if (i < info.stars) gsap.delayedCall(0.35 + i * 0.22, () => burst(overlay, st.position.x, 238, 14, GOLD));
    }
  }
  const elapsed = Math.round((performance.now() - state.startedAt) / 1000);
  const rows = state.mode === 'rush'
    ? [['Differences found', state.rushFinds], ['Scenes cleared', state.rushScenes], ['Best streak', state.bestStreak], ['Final score', state.score]]
    : [
      ['Differences', `${state.foundCount}/${info.total}`],
      ['Mistakes', state.mistakes], ['Hints used', state.hintsUsed],
      ['Best streak', state.bestStreak],
      ...(won && info.timeBonus ? [['Time bonus', `+${info.timeBonus}`]] : []),
      ['Time taken', `${elapsed}s`], ['Final score', state.score],
    ];
  rows.forEach(([k, v], i) => {
    const y = 306 + i * 38;
    const kt = text(k, 21, MUTED); kt.anchor.set(0, 0.5); kt.position.set(W / 2 - 240, y); overlay.addChild(kt);
    const vt = text(String(v), 23, INK, true); vt.anchor.set(1, 0.5); vt.position.set(W / 2 + 240, y); overlay.addChild(vt);
  });
  const by = 306 + rows.length * 38 + 34;
  if (won && state.mode === 'campaign' && state.level < 11) {
    overlay.addChild(button(W / 2 - 150, by, 270, 56, 'Next Level', () => startGame({ mode: 'campaign', level: state.level + 1 }), 0x386641));
    overlay.addChild(button(W / 2 + 150, by, 270, 56, 'Menu', () => showMenu(), 0x2c3560));
  } else {
    overlay.addChild(button(W / 2 - 150, by, 270, 56, 'Play Again', () => {
      state.rushScenes = 0;
      startGame({ mode: state.mode, level: state.level });
    }, 0x386641));
    overlay.addChild(button(W / 2 + 150, by, 270, 56, 'Menu', () => showMenu(), 0x2c3560));
  }
  c.addChild(overlay);
  gsap.from(overlay, { alpha: 0, duration: 0.35 });
  gsap.from(card.scale, { x: 0.7, y: 0.7, duration: 0.55, ease: 'back.out(1.6)' });
  for (let i = 0; i < 5; i++) gsap.delayedCall(i * 0.14, () => burst(overlay, 240 + i * 200, 150, 16, i % 2 ? GOLD : GREEN));
}

// ---------- clock & keys ----------
let lastTickSecond = -1;
app.ticker.add((delta) => {
  if (!state.puzzle || state.over || state.paused || state.mode === 'menu' || state.mode === 'levels' || state.mode === 'stats') return;
  if (state.mode === 'zen') return;
  state.timeLeft -= delta / 60;
  const sec = Math.ceil(state.timeLeft);
  if (sec !== lastTickSecond) {
    lastTickSecond = sec;
    if (sec <= 10 && sec > 0) sound.tick();
  }
  if (state.timeLeft <= 0) { state.timeLeft = 0; updateHud(); onTimeUp(); return; }
  updateHud();
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { sound.toggleMute(); toast(sound.muted ? 'Sound off' : 'Sound on'); }
  if (k === 'h') useHint();
  if (k === 'p') togglePause();
  if (k === 'escape') { if (state.paused) togglePause(false); else { state.over = true; showMenu(); } }
});

// Debug / screenshot hooks: start a level and reveal or click differences.
window.__secondLook = {
  startLevel: (i) => startGame({ mode: 'campaign', level: i }),
  startMode: (mode) => startGame({ mode, level: 0 }),
  diffs: () => state.puzzle.diffs.map((d) => ({ x: d.x, y: d.y, r: d.r, kind: d.kind, found: d.found })),
  clickDiff: (i) => { const d = state.puzzle.diffs[i]; if (d && panels[0]) onPanelTap(panels[0], d.x, d.y); },
  hint: () => useHint(),
  state: () => ({ mode: state.mode, score: state.score, found: state.foundCount, total: state.puzzle ? state.puzzle.diffs.length : 0, scene: state.scene ? state.scene.name : null }),
  menu: () => showMenu(),
  levels: () => showLevels(),
};

showMenu();
