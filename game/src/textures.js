// textures.js — every sprite texture in Second Look, painted once at load.
//
// Game rule (Newton, 2026-12-12): entities never render as primitive canvas
// shapes at runtime. Each object type is drawn here, once, into a PixiJS
// texture via Graphics.generateTexture; the game then only places Sprites
// with anchor points, tinting and GSAP tweens. This file is the only place
// shape-drawing calls exist, and they run at bake time only.

const cache = new Map();
let renderer = null;

export function initTextures(app) { renderer = app.renderer; }

// Palette variants: index 0 is the canonical colour, later indices are the
// recolours the mutation engine can swap in.
export const PALETTES = {
  sun:      [0xffd166, 0xff9e5e, 0xffe9a3],
  moon:     [0xf4f1de, 0xd9e2ec, 0xffe8b3],
  cloud:    [0xffffff, 0xdfe9f5, 0xffd9e8],
  star:     [0xffe9a3, 0xffffff, 0xffc2d4],
  bird:     [0x33415c, 0x9d4edd, 0x2a9d8f],
  mountain: [0x5b6b8c, 0x7a6a9c, 0x46607a],
  hill:     [0x5da271, 0x7fb069, 0x40916c],
  tree:     [0x2d6a4f, 0x40916c, 0xb5651d],
  pine:     [0x1b4332, 0x2d6a4f, 0x52796f],
  flower:   [0xef476f, 0xffd166, 0x9d4edd, 0x118ab2, 0xff8fa3],
  grass:    [0x40916c, 0x74c69d, 0x2d6a4f],
  house:    [0xf2e8cf, 0xf4d8c9, 0xd8e2dc, 0xffe5b4],
  roof:     [0xbc4749, 0x6a4c93, 0x386641, 0x9c6644],
  window:   [0xffd98a, 0xa8dadc, 0x457b9d],
  door:     [0x7f5539, 0x386641, 0xbc4749],
  lamp:     [0xffd98a, 0xfff3b0, 0xffb703],
  boat:     [0xbc4749, 0x118ab2, 0x386641, 0xf4a261],
  sail:     [0xffffff, 0xffd166, 0xff8fa3],
  lighthouse:[0xf1faee, 0xffe5b4],
  wave:     [0x48cae4, 0x90e0ef, 0x0096c7],
  rock:     [0x8d99ae, 0x6c757d, 0xadb5bd],
  tent:     [0xf4a261, 0x2a9d8f, 0xe76f51],
  campfire: [0xff8500, 0xffb703, 0xfb5607],
  telescope:[0xc0c8d8, 0xffd166, 0x90e0ef],
  planet:   [0x9d4edd, 0xef476f, 0x118ab2],
  rocket:   [0xf1faee, 0xffd166],
  awning:   [0xbc4749, 0x118ab2, 0x386641, 0xf4a261],
  crate:    [0xb08968, 0x9c6644, 0xddb892],
  barrel:   [0x7f5539, 0x9c6644, 0x386641],
  sign:     [0xffe5b4, 0xffd166, 0xa8dadc],
  cat:      [0x3a3a4a, 0xf4a261, 0xffffff],
  dog:      [0xb08968, 0x8d6e63, 0xf2e8cf],
  owl:      [0x7f5539, 0x5e503f, 0x9c6644],
  mushroom: [0xbc4749, 0x9d4edd, 0xf4a261],
  fence:    [0xb08968, 0x8d99ae, 0x7f5539],
  train:    [0x386641, 0xbc4749, 0x118ab2],
  carriage: [0xf4a261, 0x9d4edd, 0x2a9d8f],
  balloon:  [0xef476f, 0xffd166, 0x118ab2, 0x9d4edd],
  kite:     [0xffd166, 0xef476f, 0x2a9d8f],
  umbrella: [0xef476f, 0x118ab2, 0xffd166],
  cake:     [0xffc2d4, 0xffe5b4, 0xcdb4db],
  bread:    [0xe0a458, 0xc97c3d, 0xf2c078],
  cup:      [0x118ab2, 0xef476f, 0x386641],
  book:     [0x6a4c93, 0xbc4749, 0x386641, 0x118ab2],
  clock:    [0xf4f1de, 0xffe5b4],
  flag:     [0xef476f, 0xffd166, 0x2a9d8f, 0x118ab2],
  snowman:  [0xffffff, 0xeaf6ff],
  lantern:  [0xffb703, 0xfb5607, 0xffd166],
  bench:    [0x7f5539, 0x386641, 0x5e503f],
  well:     [0x8d99ae, 0x6c757d],
  windmill: [0xf2e8cf, 0xd8e2dc],
  beehive:  [0xffd166, 0xf4a261],
  pumpkin:  [0xfb8500, 0xe76f51, 0xffb703],
  gift:     [0xef476f, 0x2a9d8f, 0x9d4edd],
  ring:     [0x2ee6a8, 0xffd166],
  particle: [0xffffff],
  panel:    [0xffffff],
  button:   [0xffffff],
  card:     [0xffffff],
};

function shade(hex, f) {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * f)));
  return (r << 16) | (g << 8) | b;
}

// Drawing helpers. Coordinates are centred on (0,0); nominal size ~64px.
function paint(g, type, c) {
  const d = shade(c, 0.72), l = shade(c, 1.22), ink = 0x232946;
  switch (type) {
    case 'sun':
      g.beginFill(c, 0.28).drawCircle(0, 0, 34).endFill();
      g.lineStyle(5, c, 0.9);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26).lineTo(Math.cos(a) * 36, Math.sin(a) * 36); }
      g.lineStyle(0).beginFill(c).drawCircle(0, 0, 22).endFill();
      g.beginFill(l).drawCircle(-6, -6, 9).endFill();
      break;
    case 'moon':
      g.beginFill(c).drawCircle(0, 0, 24).endFill();
      g.beginFill(0x000000, 0).drawCircle(0, 0, 1).endFill();
      g.beginFill(shade(c, 0.86)).drawCircle(-8, -4, 5).drawCircle(4, 10, 4).drawCircle(10, -12, 3).endFill();
      break;
    case 'cloud':
      g.beginFill(c).drawEllipse(0, 6, 34, 16).drawCircle(-18, 0, 16).drawCircle(2, -8, 20).drawCircle(20, 0, 15).endFill();
      g.beginFill(shade(c, 0.9)).drawEllipse(0, 12, 30, 9).endFill();
      break;
    case 'star': {
      g.beginFill(c);
      const pts = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 15; pts.push(Math.cos(a) * r, Math.sin(a) * r); }
      g.drawPolygon(pts).endFill();
      break;
    }
    case 'bird':
      g.lineStyle(5, c, 1);
      g.moveTo(-22, 4).quadraticCurveTo(-11, -10, 0, 2).quadraticCurveTo(11, -10, 22, 4);
      g.lineStyle(0).beginFill(c).drawEllipse(0, 5, 7, 5).endFill();
      break;
    case 'mountain':
      g.beginFill(c).drawPolygon([-52, 34, -14, -30, 6, -8, 22, -36, 54, 34]).endFill();
      g.beginFill(0xffffff).drawPolygon([-24, -14, -14, -30, -4, -15, -11, -10, -17, -16]).endFill();
      g.beginFill(0xffffff).drawPolygon([13, -20, 22, -36, 31, -19, 24, -15, 18, -21]).endFill();
      g.beginFill(d, 0.5).drawPolygon([6, -8, 22, -36, 54, 34, 18, 34]).endFill();
      break;
    case 'hill':
      g.beginFill(c).drawEllipse(0, 26, 74, 34).endFill();
      g.beginFill(l, 0.55).drawEllipse(-22, 12, 40, 18).endFill();
      break;
    case 'tree':
      g.beginFill(0x7f5539).drawRoundedRect(-5, 8, 10, 30, 4).endFill();
      g.beginFill(c).drawCircle(0, -16, 26).drawCircle(-20, 0, 18).drawCircle(20, 0, 18).drawCircle(0, 4, 20).endFill();
      g.beginFill(l, 0.7).drawCircle(-10, -24, 11).endFill();
      g.beginFill(0xef476f).drawCircle(-14, -8, 3.4).drawCircle(12, -18, 3.4).drawCircle(4, 2, 3.4).endFill();
      break;
    case 'pine':
      g.beginFill(0x5e503f).drawRoundedRect(-4, 22, 8, 16, 3).endFill();
      g.beginFill(c).drawPolygon([-26, 26, 0, -6, 26, 26]).drawPolygon([-21, 8, 0, -24, 21, 8]).drawPolygon([-15, -10, 0, -40, 15, -10]).endFill();
      g.beginFill(l, 0.6).drawPolygon([-15, -10, 0, -40, 4, -12]).endFill();
      break;
    case 'flower':
      g.lineStyle(3.4, 0x2d6a4f).moveTo(0, 4).lineTo(0, 26);
      g.lineStyle(0).beginFill(0x40916c).drawEllipse(-8, 18, 8, 4).drawEllipse(8, 22, 8, 4).endFill();
      g.beginFill(c);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.drawCircle(Math.cos(a) * 10, -6 + Math.sin(a) * 10, 8); }
      g.endFill().beginFill(0xffe9a3).drawCircle(0, -6, 6).endFill();
      break;
    case 'grass':
      g.lineStyle(3.6, c, 1);
      [-14, -7, 0, 7, 14].forEach((x, i) => g.moveTo(x, 14).quadraticCurveTo(x + (i - 2) * 3, -2, x + (i - 2) * 6, -14 - (i % 2) * 5));
      break;
    case 'house':
      g.beginFill(c).drawRoundedRect(-30, -6, 60, 44, 4).endFill();
      g.beginFill(d, 0.35).drawRect(14, -6, 16, 44).endFill();
      g.beginFill(0xa8dadc).drawRoundedRect(-22, 4, 15, 15, 2).drawRoundedRect(9, 4, 15, 15, 2).endFill();
      g.lineStyle(2, ink, 0.55).moveTo(-14.5, 4).lineTo(-14.5, 19).moveTo(-22, 11.5).lineTo(-7, 11.5).moveTo(16.5, 4).lineTo(16.5, 19).moveTo(9, 11.5).lineTo(24, 11.5);
      g.lineStyle(0).beginFill(0x7f5539).drawRoundedRect(-7, 16, 14, 22, 6).endFill();
      g.beginFill(0xffd166).drawCircle(3.5, 27, 2).endFill();
      break;
    case 'roof':
      g.beginFill(c).drawPolygon([-40, 14, 0, -22, 40, 14, 30, 14, 0, -12, -30, 14]).endFill();
      g.beginFill(d).drawRoundedRect(20, -26, 10, 20, 2).endFill();
      g.beginFill(0xffffff, 0.75).drawCircle(25, -32, 6).drawCircle(31, -40, 8).endFill();
      break;
    case 'window':
      g.beginFill(0x5e503f).drawRoundedRect(-17, -20, 34, 40, 4).endFill();
      g.beginFill(c).drawRoundedRect(-13, -16, 26, 32, 3).endFill();
      g.lineStyle(3, 0x5e503f).moveTo(0, -16).lineTo(0, 16).moveTo(-13, 0).lineTo(13, 0);
      g.lineStyle(0).beginFill(0xffffff, 0.5).drawPolygon([-11, 14, -2, -14, 4, -14, -5, 14]).endFill();
      g.beginFill(0xbc4749).drawRoundedRect(-17, 20, 34, 8, 3).endFill();
      g.beginFill(0xef476f).drawCircle(-10, 19, 4).drawCircle(0, 17, 4).drawCircle(10, 19, 4).endFill();
      break;
    case 'door':
      g.beginFill(c).drawRoundedRect(-15, -30, 30, 62, 14).endFill();
      g.lineStyle(2.4, d).drawRoundedRect(-9, -22, 18, 24, 8).drawRoundedRect(-9, 8, 18, 18, 4);
      g.lineStyle(0).beginFill(0xffd166).drawCircle(9, 2, 3.2).endFill();
      g.beginFill(0x2d6a4f).drawCircle(0, -14, 8).endFill();
      g.beginFill(0xef476f).drawCircle(0, -14, 3.4).drawCircle(-6, -9, 2.6).drawCircle(6, -9, 2.6).endFill();
      break;
    case 'lamp':
      g.beginFill(ink).drawRoundedRect(-2.6, -6, 5.2, 44, 2).drawRoundedRect(-12, 36, 24, 5, 2).endFill();
      g.beginFill(c, 0.3).drawCircle(0, -20, 24).endFill();
      g.beginFill(ink).drawPolygon([-13, -30, 13, -30, 8, -40, -8, -40]).endFill();
      g.beginFill(c).drawRoundedRect(-9, -30, 18, 22, 5).endFill();
      g.beginFill(0xffffff, 0.85).drawCircle(0, -19, 5).endFill();
      break;
    case 'boat':
      g.beginFill(c).drawPolygon([-38, 6, 38, 6, 26, 26, -26, 26]).endFill();
      g.beginFill(d).drawRect(-38, 6, 76, 6).endFill();
      g.beginFill(0xffffff).drawCircle(-18, 17, 4).drawCircle(0, 17, 4).drawCircle(18, 17, 4).endFill();
      g.beginFill(0x5e503f).drawRect(-2, -34, 4, 40).endFill();
      break;
    case 'sail':
      g.beginFill(c).drawPolygon([3, -40, 3, 8, 34, 8]).endFill();
      g.beginFill(shade(c, 0.88)).drawPolygon([-3, -32, -3, 8, -26, 8]).endFill();
      g.beginFill(0xef476f).drawPolygon([3, -40, 20, -34, 3, -28]).endFill();
      break;
    case 'lighthouse':
      g.beginFill(c).drawPolygon([-16, 42, -10, -26, 10, -26, 16, 42]).endFill();
      g.beginFill(0xbc4749).drawPolygon([-13.4, 8, 13.4, 8, 14.6, 24, -14.6, 24]).drawPolygon([-11.2, -14, 11.2, -14, 12, -2, -12, -2]).endFill();
      g.beginFill(ink).drawRoundedRect(-12, -38, 24, 13, 3).endFill();
      g.beginFill(0xffd98a).drawCircle(0, -31.5, 6).endFill();
      g.beginFill(0xffd98a, 0.3).drawPolygon([8, -36, 58, -50, 58, -14, 8, -27]).endFill();
      g.beginFill(ink).drawRoundedRect(-5, 26, 10, 16, 5).endFill();
      break;
    case 'wave':
      g.lineStyle(5, c, 0.95);
      g.moveTo(-34, 4).quadraticCurveTo(-20, -10, -6, 4).quadraticCurveTo(8, 18, 22, 4).quadraticCurveTo(30, -4, 36, 2);
      g.lineStyle(4, l, 0.8).moveTo(-26, 16).quadraticCurveTo(-14, 6, -2, 16).quadraticCurveTo(10, 26, 24, 16);
      break;
    case 'rock':
      g.beginFill(c).drawPolygon([-30, 18, -20, -8, 2, -20, 24, -6, 32, 18]).endFill();
      g.beginFill(l, 0.7).drawPolygon([-20, -8, 2, -20, 8, -2, -8, 6]).endFill();
      g.beginFill(d, 0.6).drawPolygon([8, -2, 24, -6, 32, 18, 10, 18]).endFill();
      break;
    case 'tent':
      g.beginFill(c).drawPolygon([-42, 30, 0, -34, 42, 30]).endFill();
      g.beginFill(d).drawPolygon([0, -34, 42, 30, 12, 30]).endFill();
      g.beginFill(0x2b2d42).drawPolygon([-13, 30, 0, -4, 13, 30]).endFill();
      g.beginFill(0xef476f).drawPolygon([0, -34, 16, -28, 0, -22]).endFill();
      g.lineStyle(2.4, 0x5e503f).moveTo(-42, 30).lineTo(-54, 38).moveTo(42, 30).lineTo(54, 38);
      break;
    case 'campfire':
      g.beginFill(c, 0.3).drawCircle(0, 2, 30).endFill();
      g.beginFill(0x7f5539).drawRoundedRect(-26, 16, 52, 9, 4).endFill();
      g.beginFill(0x5e503f).drawRoundedRect(-22, 10, 44, 8, 4).endFill();
      g.beginFill(0xfb5607).drawPolygon([-16, 14, -6, -22, 2, 0, 8, -30, 18, 14]).endFill();
      g.beginFill(c).drawPolygon([-9, 14, 0, -14, 10, 14]).endFill();
      g.beginFill(0xffe9a3).drawPolygon([-4, 14, 1, -2, 6, 14]).endFill();
      g.beginFill(0xffd166).drawCircle(-18, -16, 2.6).drawCircle(16, -24, 2.2).drawCircle(4, -36, 2).endFill();
      break;
    case 'telescope':
      g.lineStyle(5, ink).moveTo(-6, 8).lineTo(-22, 40).moveTo(4, 10).lineTo(2, 42).moveTo(10, 6).lineTo(26, 38);
      g.lineStyle(0).beginFill(c).drawPolygon([-30, 16, 22, -30, 34, -16, -18, 28]).endFill();
      g.beginFill(shade(c, 0.8)).drawPolygon([12, -22, 22, -30, 34, -16, 24, -8]).endFill();
      g.beginFill(0x90e0ef).drawCircle(29, -23, 7).endFill();
      g.beginFill(0xffd166).drawCircle(-24, 22, 5).endFill();
      break;
    case 'planet':
      g.beginFill(c).drawCircle(0, 0, 24).endFill();
      g.beginFill(l, 0.65).drawEllipse(-6, -8, 16, 9).endFill();
      g.beginFill(d, 0.7).drawCircle(10, 8, 6).drawCircle(-12, 12, 4).endFill();
      g.lineStyle(6, shade(c, 1.35), 0.95).drawEllipse(0, 4, 42, 12);
      break;
    case 'rocket':
      g.beginFill(0xfb5607).drawPolygon([-8, 22, 0, 44, 8, 22]).endFill();
      g.beginFill(0xffd166).drawPolygon([-4, 22, 0, 36, 4, 22]).endFill();
      g.beginFill(0xbc4749).drawPolygon([-13, 6, -26, 28, -11, 24]).drawPolygon([13, 6, 26, 28, 11, 24]).endFill();
      g.beginFill(c).drawEllipse(0, -4, 15, 32).endFill();
      g.beginFill(0xbc4749).drawPolygon([-13, -20, 0, -42, 13, -20]).endFill();
      g.beginFill(0x90e0ef).drawCircle(0, -8, 7.5).endFill();
      g.lineStyle(3, ink, 0.6).drawCircle(0, -8, 7.5);
      break;
    case 'awning':
      for (let i = 0; i < 6; i++) {
        g.beginFill(i % 2 ? 0xffffff : c).drawPolygon([-42 + i * 14, -14, -28 + i * 14, -14, -24 + i * 14, 12, -38 + i * 14, 12]).endFill();
        g.beginFill(i % 2 ? 0xffffff : c).drawCircle(-31 + i * 14, 12, 7).endFill();
      }
      g.beginFill(d).drawRect(-42, -18, 84, 6).endFill();
      break;
    case 'crate':
      g.beginFill(c).drawRoundedRect(-26, -24, 52, 48, 4).endFill();
      g.lineStyle(4, d).drawRoundedRect(-26, -24, 52, 48, 4).moveTo(-26, -24).lineTo(26, 24).moveTo(26, -24).lineTo(-26, 24);
      g.lineStyle(0).beginFill(0xef476f).drawCircle(-12, -28, 8).drawCircle(2, -32, 9).drawCircle(15, -27, 8).endFill();
      g.beginFill(0x2d6a4f).drawEllipse(2, -40, 6, 3.4).endFill();
      break;
    case 'barrel':
      g.beginFill(c).drawRoundedRect(-20, -30, 40, 60, 12).endFill();
      g.beginFill(d).drawRect(-21, -16, 42, 6).drawRect(-21, 12, 42, 6).endFill();
      g.beginFill(l, 0.5).drawEllipse(-7, 0, 6, 26).endFill();
      break;
    case 'sign':
      g.beginFill(0x5e503f).drawRect(-3, -4, 6, 40).endFill();
      g.beginFill(c).drawRoundedRect(-34, -34, 68, 32, 6).endFill();
      g.lineStyle(3, d).drawRoundedRect(-34, -34, 68, 32, 6);
      g.lineStyle(4, ink, 0.75).moveTo(-22, -24).lineTo(14, -24).moveTo(-22, -13).lineTo(4, -13);
      g.lineStyle(0).beginFill(0xbc4749).drawPolygon([16, -24, 27, -18.5, 16, -13]).endFill();
      break;
    case 'cat':
      g.lineStyle(7, c).moveTo(18, 24).quadraticCurveTo(38, 18, 34, -6);
      g.lineStyle(0).beginFill(c).drawEllipse(0, 16, 20, 18).drawCircle(0, -10, 16).endFill();
      g.beginFill(c).drawPolygon([-14, -18, -12, -34, -2, -22]).drawPolygon([14, -18, 12, -34, 2, -22]).endFill();
      g.beginFill(0xff8fa3).drawPolygon([-11, -21, -10, -29, -5, -22]).drawPolygon([11, -21, 10, -29, 5, -22]).endFill();
      g.beginFill(0x2ee6a8).drawCircle(-6, -12, 3).drawCircle(6, -12, 3).endFill();
      g.beginFill(0xff8fa3).drawPolygon([-2.6, -5, 2.6, -5, 0, -1.6]).endFill();
      g.lineStyle(1.8, shade(c, 1.6)).moveTo(-16, -4).lineTo(-26, -6).moveTo(-16, -1).lineTo(-25, 2).moveTo(16, -4).lineTo(26, -6).moveTo(16, -1).lineTo(25, 2);
      break;
    case 'dog':
      g.lineStyle(7, c).moveTo(-20, 14).quadraticCurveTo(-38, 6, -34, -12);
      g.lineStyle(0).beginFill(c).drawEllipse(0, 14, 24, 16).drawCircle(20, -6, 15).endFill();
      g.beginFill(d).drawEllipse(12, -14, 7, 14).endFill();
      g.beginFill(l).drawEllipse(30, 0, 10, 7).endFill();
      g.beginFill(ink).drawCircle(38, -3, 3.6).drawCircle(22, -10, 3).endFill();
      g.beginFill(c).drawRoundedRect(-18, 24, 8, 16, 3).drawRoundedRect(10, 24, 8, 16, 3).endFill();
      g.beginFill(0xbc4749).drawRect(8, 2, 16, 6).endFill();
      break;
    case 'owl':
      g.beginFill(c).drawEllipse(0, 2, 22, 30).endFill();
      g.beginFill(l, 0.8).drawEllipse(0, 14, 13, 17).endFill();
      g.beginFill(c).drawPolygon([-20, -22, -12, -36, -4, -24]).drawPolygon([20, -22, 12, -36, 4, -24]).endFill();
      g.beginFill(0xffffff).drawCircle(-9, -12, 9).drawCircle(9, -12, 9).endFill();
      g.beginFill(ink).drawCircle(-9, -12, 4.4).drawCircle(9, -12, 4.4).endFill();
      g.beginFill(0xffb703).drawPolygon([-4, -3, 4, -3, 0, 3]).endFill();
      g.beginFill(d).drawEllipse(-22, 8, 7, 18).drawEllipse(22, 8, 7, 18).endFill();
      g.lineStyle(3.4, 0xffb703).moveTo(-8, 32).lineTo(-8, 38).moveTo(8, 32).lineTo(8, 38);
      break;
    case 'mushroom':
      g.beginFill(0xf2e8cf).drawRoundedRect(-8, 0, 16, 28, 6).endFill();
      g.beginFill(c).drawEllipse(0, -2, 30, 20).endFill();
      g.beginFill(0xffffff).drawCircle(-14, -10, 5).drawCircle(4, -16, 6).drawCircle(17, -6, 4).endFill();
      break;
    case 'fence':
      g.beginFill(c);
      for (let i = 0; i < 5; i++) { const x = -40 + i * 20; g.drawPolygon([x - 6, 26, x - 6, -16, x, -26, x + 6, -16, x + 6, 26]); }
      g.endFill().beginFill(d).drawRect(-46, -8, 92, 7).drawRect(-46, 12, 92, 7).endFill();
      break;
    case 'train':
      g.beginFill(c).drawRoundedRect(-44, -18, 74, 38, 8).endFill();
      g.beginFill(d).drawRoundedRect(14, -36, 26, 56, 6).endFill();
      g.beginFill(0xa8dadc).drawRoundedRect(19, -30, 16, 15, 3).endFill();
      g.beginFill(ink).drawRoundedRect(-38, -34, 13, 18, 3).endFill();
      g.beginFill(0xffffff, 0.8).drawCircle(-32, -44, 8).drawCircle(-22, -54, 10).endFill();
      g.beginFill(0xffd166).drawCircle(-40, 2, 6).endFill();
      g.beginFill(ink).drawCircle(-28, 24, 10).drawCircle(2, 24, 10).drawCircle(28, 24, 10).endFill();
      g.beginFill(0x8d99ae).drawCircle(-28, 24, 4).drawCircle(2, 24, 4).drawCircle(28, 24, 4).endFill();
      break;
    case 'carriage':
      g.beginFill(c).drawRoundedRect(-42, -26, 84, 44, 8).endFill();
      g.beginFill(0xa8dadc);
      [-30, -8, 14].forEach((x) => g.drawRoundedRect(x, -18, 16, 18, 3));
      g.endFill().beginFill(d).drawRect(-42, 8, 84, 10).endFill();
      g.beginFill(ink).drawCircle(-24, 24, 9).drawCircle(24, 24, 9).endFill();
      g.beginFill(0x8d99ae).drawCircle(-24, 24, 3.6).drawCircle(24, 24, 3.6).endFill();
      break;
    case 'balloon':
      g.beginFill(c).drawEllipse(0, -16, 26, 32).endFill();
      g.beginFill(l, 0.75).drawEllipse(-9, -28, 9, 16).endFill();
      g.beginFill(d).drawPolygon([-5, 14, 5, 14, 0, 22]).endFill();
      g.lineStyle(2, ink, 0.7).moveTo(0, 22).quadraticCurveTo(8, 34, 0, 46);
      break;
    case 'kite':
      g.beginFill(c).drawPolygon([0, -36, 24, -6, 0, 34, -24, -6]).endFill();
      g.beginFill(l, 0.8).drawPolygon([0, -36, 24, -6, 0, -6]).endFill();
      g.beginFill(d, 0.8).drawPolygon([0, 34, -24, -6, 0, -6]).endFill();
      g.lineStyle(2.2, ink, 0.7).moveTo(0, 34).quadraticCurveTo(14, 48, 4, 60);
      g.lineStyle(0).beginFill(0xef476f).drawPolygon([6, 44, 16, 48, 6, 52]).drawPolygon([2, 54, 12, 58, 2, 62]).endFill();
      break;
    case 'umbrella':
      g.beginFill(c).drawEllipse(0, -6, 38, 26).endFill();
      g.beginFill(0xffffff, 0.35).drawPolygon([0, -32, 14, -4, -14, -4]).endFill();
      g.lineStyle(4, ink).moveTo(0, -34).lineTo(0, 26).quadraticCurveTo(0, 38, 12, 36);
      g.lineStyle(0).beginFill(d).drawCircle(-38, -4, 4).drawCircle(-19, 2, 4).drawCircle(0, 4, 4).drawCircle(19, 2, 4).drawCircle(38, -4, 4).endFill();
      break;
    case 'cake':
      g.beginFill(0xf2e8cf).drawEllipse(0, 30, 42, 9).endFill();
      g.beginFill(c).drawRoundedRect(-32, 2, 64, 28, 5).endFill();
      g.beginFill(shade(c, 1.18)).drawRoundedRect(-24, -20, 48, 24, 5).endFill();
      g.beginFill(0xffffff).drawEllipse(0, -20, 24, 7).endFill();
      g.beginFill(0xef476f).drawCircle(-14, -26, 5).drawCircle(0, -29, 5.6).drawCircle(14, -26, 5).endFill();
      g.lineStyle(3, 0xffd166).moveTo(0, -34).lineTo(0, -44);
      g.lineStyle(0).beginFill(0xffb703).drawEllipse(0, -49, 4, 7).endFill();
      break;
    case 'bread':
      g.beginFill(c).drawEllipse(0, 2, 38, 24).endFill();
      g.beginFill(l, 0.8).drawEllipse(-6, -6, 28, 14).endFill();
      g.lineStyle(4, d, 0.8).moveTo(-22, -8).lineTo(-12, 2).moveTo(-4, -13).lineTo(6, -3).moveTo(14, -10).lineTo(24, 0);
      break;
    case 'cup':
      g.beginFill(c).drawPolygon([-22, -18, 22, -18, 17, 26, -17, 26]).endFill();
      g.lineStyle(6, c).drawEllipse(27, 2, 10, 13);
      g.lineStyle(0).beginFill(0x6f4e37).drawEllipse(0, -18, 22, 6).endFill();
      g.beginFill(0xffffff, 0.75).drawEllipse(-4, -19, 9, 3.4).endFill();
      g.lineStyle(3.4, 0xffffff, 0.65).moveTo(-10, -30).quadraticCurveTo(-16, -40, -10, -50).moveTo(6, -30).quadraticCurveTo(0, -40, 6, -50);
      break;
    case 'book':
      g.beginFill(c).drawRoundedRect(-24, -32, 48, 64, 5).endFill();
      g.beginFill(d).drawRect(-24, -32, 9, 64).endFill();
      g.beginFill(0xffe5b4).drawRoundedRect(-8, -22, 26, 18, 3).endFill();
      g.lineStyle(3, ink, 0.7).moveTo(-3, -15).lineTo(13, -15).moveTo(-3, -8).lineTo(9, -8);
      g.lineStyle(0).beginFill(0xffd166).drawCircle(5, 14, 7).endFill();
      break;
    case 'clock':
      g.beginFill(0x7f5539).drawCircle(0, 0, 32).endFill();
      g.beginFill(c).drawCircle(0, 0, 27).endFill();
      g.beginFill(ink);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.drawCircle(Math.cos(a) * 22, Math.sin(a) * 22, i % 3 ? 1.7 : 2.8); }
      g.endFill().lineStyle(4.4, ink).moveTo(0, 0).lineTo(0, -17).moveTo(0, 0).lineTo(12, 6);
      g.lineStyle(0).beginFill(0xbc4749).drawCircle(0, 0, 3.6).endFill();
      break;
    case 'flag':
      g.lineStyle(4.4, 0x5e503f).moveTo(-18, -38).lineTo(-18, 40);
      g.lineStyle(0).beginFill(c).drawPolygon([-18, -38, 30, -27, -18, -14]).endFill();
      g.beginFill(0xffffff, 0.85).drawCircle(-2, -27, 5).endFill();
      break;
    case 'snowman':
      g.beginFill(c).drawCircle(0, 24, 24).drawCircle(0, -8, 17).drawCircle(0, -34, 12).endFill();
      g.lineStyle(4, 0x7f5539).moveTo(-14, -10).lineTo(-36, -24).moveTo(14, -10).lineTo(36, -28);
      g.lineStyle(0).beginFill(ink).drawCircle(-4, -37, 2.2).drawCircle(4, -37, 2.2).drawCircle(0, -14, 2.6).drawCircle(0, -4, 2.6).endFill();
      g.beginFill(0xfb8500).drawPolygon([0, -33, 16, -30, 0, -28]).endFill();
      g.beginFill(0xbc4749).drawRoundedRect(-13, -26, 26, 7, 3).drawRoundedRect(6, -20, 8, 20, 3).endFill();
      g.beginFill(ink).drawRoundedRect(-11, -58, 22, 14, 3).drawRect(-16, -46, 32, 4).endFill();
      break;
    case 'lantern':
      g.beginFill(c, 0.3).drawCircle(0, 0, 32).endFill();
      g.beginFill(ink).drawRoundedRect(-13, -30, 26, 7, 3).drawRoundedRect(-13, 23, 26, 7, 3).endFill();
      g.beginFill(c).drawRoundedRect(-16, -23, 32, 46, 12).endFill();
      g.lineStyle(2.6, d, 0.8).moveTo(-8, -23).lineTo(-8, 23).moveTo(8, -23).lineTo(8, 23);
      g.lineStyle(0).beginFill(0xffffff, 0.9).drawEllipse(0, 0, 6, 12).endFill();
      break;
    case 'bench':
      g.beginFill(c).drawRoundedRect(-42, -16, 84, 9, 4).drawRoundedRect(-42, -2, 84, 9, 4).drawRoundedRect(-44, 14, 88, 10, 4).endFill();
      g.beginFill(ink).drawRoundedRect(-36, 24, 8, 18, 3).drawRoundedRect(28, 24, 8, 18, 3).endFill();
      break;
    case 'well':
      g.beginFill(c).drawRoundedRect(-30, 2, 60, 34, 6).endFill();
      g.lineStyle(3, d, 0.8).moveTo(-30, 14).lineTo(30, 14).moveTo(-30, 26).lineTo(30, 26).moveTo(-10, 2).lineTo(-10, 14).moveTo(12, 14).lineTo(12, 26);
      g.lineStyle(0).beginFill(0x5e503f).drawRect(-34, -34, 7, 40).drawRect(27, -34, 7, 40).endFill();
      g.beginFill(0xbc4749).drawPolygon([-44, -32, 0, -56, 44, -32, 34, -32, 0, -47, -34, -32]).endFill();
      g.lineStyle(2.6, ink).moveTo(0, -40).lineTo(0, -12);
      g.lineStyle(0).beginFill(0x7f5539).drawPolygon([-10, -12, 10, -12, 7, 4, -7, 4]).endFill();
      break;
    case 'windmill':
      g.beginFill(c).drawPolygon([-22, 44, -13, -22, 13, -22, 22, 44]).endFill();
      g.beginFill(0xbc4749).drawPolygon([-17, -22, 0, -40, 17, -22]).endFill();
      g.beginFill(0x7f5539).drawRoundedRect(-7, 20, 14, 24, 7).endFill();
      g.beginFill(0xffd98a).drawRoundedRect(-6, -8, 12, 13, 3).endFill();
      g.lineStyle(5, 0xf2e8cf).moveTo(0, -30).lineTo(-34, -58).moveTo(0, -30).lineTo(34, -58).moveTo(0, -30).lineTo(-30, 0).moveTo(0, -30).lineTo(30, 0);
      g.lineStyle(0).beginFill(ink).drawCircle(0, -30, 5).endFill();
      break;
    case 'beehive':
      g.beginFill(c).drawEllipse(0, 6, 28, 32).endFill();
      g.lineStyle(4, d, 0.75).moveTo(-26, -8).quadraticCurveTo(0, 0, 26, -8).moveTo(-28, 8).quadraticCurveTo(0, 16, 28, 8).moveTo(-24, 24).quadraticCurveTo(0, 31, 24, 24);
      g.lineStyle(0).beginFill(0x5e503f).drawEllipse(0, 20, 8, 6).endFill();
      g.beginFill(0xffd166).drawCircle(34, -22, 6).endFill();
      g.beginFill(ink).drawRect(31, -28, 3, 12).drawRect(37, -28, 3, 12).endFill();
      g.beginFill(0xffffff, 0.85).drawEllipse(30, -31, 7, 4).drawEllipse(40, -31, 7, 4).endFill();
      break;
    case 'pumpkin':
      g.beginFill(c).drawEllipse(0, 4, 32, 26).endFill();
      g.lineStyle(3.4, d, 0.8).drawEllipse(0, 4, 18, 25).drawEllipse(0, 4, 7, 26);
      g.lineStyle(0).beginFill(0x386641).drawRoundedRect(-4, -32, 9, 14, 4).endFill();
      g.beginFill(0x2d6a4f).drawEllipse(14, -24, 12, 6).endFill();
      break;
    case 'gift':
      g.beginFill(c).drawRoundedRect(-26, -12, 52, 42, 5).endFill();
      g.beginFill(d).drawRoundedRect(-30, -24, 60, 15, 5).endFill();
      g.beginFill(0xffd166).drawRect(-5, -24, 10, 54).endFill();
      g.lineStyle(5, 0xffd166).drawEllipse(-11, -32, 11, 7).drawEllipse(11, -32, 11, 7);
      break;
    case 'ring':
      g.lineStyle(7, c, 1).drawCircle(0, 0, 30);
      g.lineStyle(3, 0xffffff, 0.9).drawCircle(0, 0, 30);
      break;
    case 'particle':
      g.beginFill(0xffffff).drawCircle(0, 0, 6).endFill();
      g.beginFill(0xffffff, 0.45).drawCircle(0, 0, 11).endFill();
      break;
    case 'panel':
      g.beginFill(0xffffff).drawRoundedRect(-50, -50, 100, 100, 14).endFill();
      break;
    case 'button':
      g.beginFill(0xffffff).drawRoundedRect(-50, -25, 100, 50, 16).endFill();
      break;
    case 'card':
      g.beginFill(0xffffff).drawRoundedRect(-50, -70, 100, 140, 14).endFill();
      break;
    default:
      g.beginFill(c).drawCircle(0, 0, 20).endFill();
  }
}

export function textureFor(type, colorIdx = 0) {
  const key = `${type}:${colorIdx}`;
  if (cache.has(key)) return cache.get(key);
  const palette = PALETTES[type] || [0xffffff];
  const color = palette[((colorIdx % palette.length) + palette.length) % palette.length];
  const g = new PIXI.Graphics();
  paint(g, type, color);
  const tex = renderer.generateTexture(g, { resolution: 2, scaleMode: PIXI.SCALE_MODES.LINEAR });
  g.destroy();
  cache.set(key, tex);
  return tex;
}

// Vertical gradient backdrop, baked once per colour pair.
export function gradientTexture(top, bottom, w = 64, h = 256) {
  const key = `grad:${top}:${bottom}:${w}:${h}`;
  if (cache.has(key)) return cache.get(key);
  const g = new PIXI.Graphics();
  const mix = (a, b, t) => {
    const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
    return (ch(16) << 16) | (ch(8) << 8) | ch(0);
  };
  const strips = 48;
  for (let i = 0; i < strips; i++) {
    g.beginFill(mix(top, bottom, i / (strips - 1)));
    g.drawRect(-w / 2, -h / 2 + (h / strips) * i, w, h / strips + 1);
    g.endFill();
  }
  const tex = renderer.generateTexture(g, { resolution: 1 });
  g.destroy();
  cache.set(key, tex);
  return tex;
}

export function sprite(type, colorIdx = 0) {
  const s = new PIXI.Sprite(textureFor(type, colorIdx));
  s.anchor.set(0.5);
  return s;
}
