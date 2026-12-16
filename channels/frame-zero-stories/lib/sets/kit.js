// sets/kit.js — shared building kit for the land sets (sets.js): merge-per-material geometry, painterly canvas
// materials, plants (instanced palms, round trees, bushes), painted distance cards, sign text.
// Metres, Y up, ground y = 0. Everything deterministic (seeded rng only).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, ctex, noiseFill, hash1 } from '../core.js';

export const PI = Math.PI, TAU = PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(V(x, y, z), _q.clone().setFromEuler(_e.set(rx, ry, rz)), V(sx, sy, sz));
}

// ---------------------------------------------------------------- fonts (signs and posters are drawn on canvas)
const FONT_URLS = { SetTamil: new URL('../../fonts/Catamaran%5Bwght%5D.ttf', import.meta.url).href,
  SetLatin: new URL('../../fonts/Montserrat%5Bwght%5D.ttf', import.meta.url).href };
let fontsP = null;
export function loadSetFonts() {
  if (!fontsP) fontsP = Promise.all(Object.entries(FONT_URLS).map(async ([fam, url]) => {
    const f = new FontFace(fam, `url(${url})`, { weight: '100 900' }); await f.load(); document.fonts.add(f);
    await document.fonts.load(`800 40px ${fam}`, fam === 'SetTamil' ? 'தமிழ்' : 'Ab');
  }));
  return fontsP;
}
export const TA = w => `${w}px SetTamil, sans-serif`;
export const LA = w => `${w}px SetLatin, sans-serif`;

// ---------------------------------------------------------------- geometry kit (merge static parts per material)
// world-metre UVs by box projection per triangle (so every material tiles at its real size)
function boxUV(g, sc = 1) {
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), a = V(), b = V(), c = V(), nn = V();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    nn.subVectors(c, b).cross(a.clone().sub(b)); const ax = Math.abs(nn.x), ay = Math.abs(nn.y), az = Math.abs(nn.z);
    for (let k = 0; k < 3; k++) {
      const j = i + k, x = p.getX(j), y = p.getY(j), z = p.getZ(j); let u, v;
      if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
      uv[j * 2] = u * sc; uv[j * 2 + 1] = v * sc;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
const _c = new THREE.Color();
export class Kit {
  constructor() { this.parts = new Map(); }
  // o.color: vertex tint (hex), o.keepUV: keep the geometry's own UVs, o.uv: box-UV scale (1 = metres)
  add(key, geom, m, o = {}) {
    const g = geom.index ? geom.toNonIndexed() : geom.clone();
    for (const nm of Object.keys(g.attributes)) if (nm !== 'position' && nm !== 'normal' && nm !== 'uv') g.deleteAttribute(nm);
    g.clearGroups(); if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!o.keepUV || !g.attributes.uv) boxUV(g, o.uv ?? 1);
    _c.set(o.color ?? 0xffffff); const cnt = g.attributes.position.count, col = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(g); return this;
  }
  box(key, x, y, z, sx, sy, sz, o = {}) { return this.add(key, UBOX, M(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, sx, sy, sz), o); }
  cyl(key, x, y, z, r, h, o = {}) { return this.add(key, ucyl(o.seg || 14, o.r2 ?? 1), M(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, r, h, r), o); }
  sph(key, x, y, z, rx, ry = rx, rz = rx, o = {}) { return this.add(key, usph(o.seg || 14), M(x, y, z, o.ax || 0, o.ay || 0, 0, rx, ry, rz), o); }
  // a beam between two points (cylinder or box section)
  beam(key, a, b, r, o = {}) {
    const d = V().subVectors(b, a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    const m = new THREE.Matrix4().compose(V().addVectors(a, b).multiplyScalar(.5), q, o.square ? V(r, L, r) : V(r, L, r));
    return this.add(key, o.square ? UBOX : ucyl(o.seg || 6), m, o);
  }
  build(mats, { cast = true, receive = true, name = 'set' } = {}) {
    const grp = new THREE.Group(); grp.name = name;
    for (const [k, a] of this.parts) {
      if (!mats[k]) throw new Error('sets kit: no material ' + k);
      const geo = mergeGeometries(a, false); a.forEach(g => g.dispose());
      const m = new THREE.Mesh(geo, mats[k]); m.name = name + ':' + k; m.castShadow = cast && !mats[k].userData.noCast; m.receiveShadow = receive;
      grp.add(m);
    }
    this.parts.clear(); return grp;
  }
}
const UBOX = new THREE.BoxGeometry(1, 1, 1);
const GC = {};
const ucyl = (seg, r2 = 1) => GC['c' + seg + '_' + r2] || (GC['c' + seg + '_' + r2] = new THREE.CylinderGeometry(r2, 1, 1, seg, 1));
const usph = seg => GC['s' + seg] || (GC['s' + seg] = new THREE.SphereGeometry(1, seg, Math.max(5, seg >> 1)));

// lathe from [r, y] points bottom → top
export const latheG = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
// onion / bulb dome of radius r (bottom at y=0)
export function domeG(r, kind = 'bulb', seg = 24) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const k = i / 16; let rr, y;
    if (kind === 'half') { rr = Math.cos(k * PI / 2) * r; y = Math.sin(k * PI / 2) * r; }
    else { const a = k * PI; rr = r * (Math.sin(a * .82 + .2) * (1 - k * .15)) * (1 - Math.pow(k, 3) * .9); y = r * 1.45 * k; }
    pts.push([rr, y]);
  }
  pts.push([0.0001, (kind === 'half' ? r : r * 1.45) + r * .02]);
  return latheG(pts, seg);
}

// ---------------------------------------------------------------- painterly canvas textures (cached)
const TEX = new Map();
const tx = (key, f) => TEX.get(key) || (TEX.set(key, f()), TEX.get(key));
const rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a})`;
function streaks(g, w, h, r, n, col, a, len = .5) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y0 = r() * h * .4, L = h * (.1 + r() * len), wd = 2 + r() * 10;
    const gr = g.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, `rgba(${col},${a * r()})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x, y0, wd, L);
  }
}
function blotches(g, w, h, r, n, col, a, s0 = 10, s1 = 60) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${col},${a * r()})`; g.beginPath();
    g.ellipse(r() * w, r() * h, s0 + r() * s1, (s0 + r() * s1) * (.5 + r() * .6), r() * PI, 0, TAU); g.fill();
  }
}
// each texture covers `size` metres (UVs are in metres, so repeat = 1/size)
export const TEXS = {
  plaster: () => tx('plaster', () => ctex(512, 512, (g, w, h) => { const r = rng(11);
    noiseFill(g, w, h, '#F1ECE2', '120,100,80', 9000, .10, r); blotches(g, w, h, r, 40, '255,250,240', .25, 20, 90);
    blotches(g, w, h, r, 26, '150,130,105', .10, 15, 70); streaks(g, w, h, r, 60, '95,80,65', .22, .7); }, [1 / 4, 1 / 4])),
  brick: () => tx('brick', () => ctex(512, 512, (g, w, h) => { const r = rng(12);
    g.fillStyle = '#E2CDB4'; g.fillRect(0, 0, w, h); const rows = 16, bw = w / 4.5, bh = h / rows;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 6; x++) {
      const ox = (y % 2) * bw / 2, l = .82 + r() * .3, hue = r();
      g.fillStyle = `rgb(${Math.round((178 + hue * 30) * l)},${Math.round((82 + hue * 20) * l)},${Math.round((58 + hue * 8) * l)})`;
      g.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4);
    }
    noiseFill(g, 0, 0, '#000', '0,0,0', 0, 0, r); for (let i = 0; i < 7000; i++) { g.fillStyle = rgba(60, 30, 20, r() * .14); g.fillRect(r() * w, r() * h, 2, 2); }
    streaks(g, w, h, r, 20, '70,45,35', .18, .6); }, [1 / 2, 1 / 2])),
  wood: () => tx('wood', () => ctex(256, 512, (g, w, h) => { const r = rng(13);
    g.fillStyle = '#B8875A'; g.fillRect(0, 0, w, h); const n = 5;
    for (let i = 0; i < n; i++) { const l = .8 + r() * .35; g.fillStyle = `rgb(${180 * l | 0},${128 * l | 0},${84 * l | 0})`; g.fillRect(i * w / n + 2, 0, w / n - 4, h);
      for (let k = 0; k < 40; k++) { g.fillStyle = rgba(80, 50, 30, r() * .25); g.fillRect(i * w / n + r() * w / n, r() * h, 1 + r() * 2, 20 + r() * 120); } }
    }, [1, 1 / 2])),
  sand: () => tx('sand', () => ctex(512, 512, (g, w, h) => { const r = rng(14);
    noiseFill(g, w, h, '#E9D3A6', '150,115,70', 16000, .22, r); blotches(g, w, h, r, 40, '255,240,210', .25, 20, 80); }, [1 / 6, 1 / 6])),
  dirt: () => tx('dirt', () => ctex(512, 512, (g, w, h) => { const r = rng(15);
    noiseFill(g, w, h, '#C99E6E', '100,65,35', 15000, .24, r); blotches(g, w, h, r, 50, '235,200,150', .25, 20, 90);
    blotches(g, w, h, r, 30, '120,85,50', .15, 10, 50);
    for (let i = 0; i < 900; i++) { g.fillStyle = rgba(90, 70, 50, .5 * r()); g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, TAU); g.fill(); } }, [1 / 8, 1 / 8])),
  asphalt: () => tx('asphalt', () => ctex(512, 512, (g, w, h) => { const r = rng(16);
    noiseFill(g, w, h, '#6E6A66', '30,28,26', 20000, .35, r); blotches(g, w, h, r, 40, '140,130,120', .18, 20, 90);
    blotches(g, w, h, r, 25, '40,36,34', .16, 20, 70); }, [1 / 6, 1 / 6])),
  grass: () => tx('grass', () => ctex(512, 512, (g, w, h) => { const r = rng(17);
    noiseFill(g, w, h, '#93934F', '60,70,30', 15000, .3, r); blotches(g, w, h, r, 60, '190,170,100', .3, 20, 80);
    blotches(g, w, h, r, 40, '70,95,45', .25, 15, 60);
    for (let i = 0; i < 2500; i++) { g.strokeStyle = rgba(60 + r() * 60, 90 + r() * 40, 30, .5); g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 4 - r() * 6); g.stroke(); } }, [1 / 10, 1 / 10])),
  stone: () => tx('stone', () => ctex(512, 512, (g, w, h) => { const r = rng(18);
    noiseFill(g, w, h, '#B4AEA4', '60,55,50', 16000, .25, r); blotches(g, w, h, r, 50, '210,205,195', .2, 10, 60);
    g.strokeStyle = 'rgba(70,64,58,.45)'; g.lineWidth = 3; const rows = 4;
    for (let y = 0; y < rows; y++) { g.beginPath(); g.moveTo(0, y * h / rows); g.lineTo(w, y * h / rows); g.stroke();
      for (let x = 0; x < 3; x++) { const xx = (x + (y % 2) * .5) * w / 3 + r() * 20; g.beginPath(); g.moveTo(xx, y * h / rows); g.lineTo(xx, (y + 1) * h / rows); g.stroke(); } }
    streaks(g, w, h, r, 20, '60,55,50', .2); }, [1 / 2.5, 1 / 2.5])),
  metal: () => tx('metal', () => ctex(512, 512, (g, w, h) => { const r = rng(19);   // white painted tank steel, rust runs
    noiseFill(g, w, h, '#ECE9E2', '120,110,100', 6000, .08, r);
    g.strokeStyle = 'rgba(120,110,100,.22)'; g.lineWidth = 2; for (let y = 0; y < 4; y++) { g.beginPath(); g.moveTo(0, y * h / 4 + 1); g.lineTo(w, y * h / 4 + 1); g.stroke(); }
    for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++) { const xx = (x + (y % 2) * .5) * w / 3; g.beginPath(); g.moveTo(xx, y * h / 4); g.lineTo(xx, (y + 1) * h / 4); g.stroke(); }
    streaks(g, w, h, r, 45, '140,80,45', .28, .8); streaks(g, w, h, r, 30, '90,90,90', .14, .8); }, [1 / 8, 1 / 8])),
  scorch: () => tx('scorch', () => ctex(512, 512, (g, w, h) => { const r = rng(20);
    noiseFill(g, w, h, '#2E2724', '10,8,8', 9000, .5, r); blotches(g, w, h, r, 40, '90,60,40', .4, 10, 60);
    streaks(g, w, h, r, 40, '200,190,175', .25, .5); }, [1 / 8, 1 / 8])),
  // emissive crack glow for burning tanks
  embers: () => tx('embers', () => ctex(512, 512, (g, w, h) => { const r = rng(21);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { let x = r() * w, y = r() * h; g.strokeStyle = rgba(255, 140 + r() * 80, 40, .6 + r() * .4); g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - .5) * 40; y += r() * 30; g.lineTo(x, y); } g.stroke(); } }, [1 / 8, 1 / 8])),
  roof: () => tx('roof', () => ctex(512, 512, (g, w, h) => { const r = rng(22);   // Mangalore tile rows
    g.fillStyle = '#A9533A'; g.fillRect(0, 0, w, h); const rows = 12, cols = 14;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const l = .8 + r() * .35;
      const gr = g.createLinearGradient(x * w / cols, 0, (x + 1) * w / cols, 0); gr.addColorStop(0, `rgb(${120 * l | 0},${55 * l | 0},${38 * l | 0})`);
      gr.addColorStop(.5, `rgb(${196 * l | 0},${100 * l | 0},${66 * l | 0})`); gr.addColorStop(1, `rgb(${120 * l | 0},${55 * l | 0},${38 * l | 0})`);
      g.fillStyle = gr; g.fillRect(x * w / cols, y * h / rows, w / cols, h / rows - 3); }
    blotches(g, w, h, r, 30, '60,55,45', .2, 10, 50); }, [1 / 3, 1 / 3])),
  thatch: () => tx('thatch', () => ctex(512, 512, (g, w, h) => { const r = rng(23);
    noiseFill(g, w, h, '#9C8458', '60,45,25', 4000, .3, r);
    for (let i = 0; i < 5000; i++) { const x = r() * w, y = r() * h, l = .7 + r() * .5; g.strokeStyle = `rgba(${190 * l | 0},${160 * l | 0},${100 * l | 0},.7)`; g.lineWidth = 1 + r();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 6, y + 20 + r() * 30); g.stroke(); } }, [1 / 2, 1 / 2])),
  leaves: () => tx('leaves', () => ctex(512, 512, (g, w, h) => { const r = rng(24);
    noiseFill(g, w, h, '#557A35', '20,40,10', 4000, .4, r);
    for (let i = 0; i < 2600; i++) { const l = .6 + r() * .7; g.fillStyle = `rgba(${80 * l | 0},${125 * l | 0},${48 * l | 0},.85)`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 6, 2 + r() * 3, r() * PI, 0, TAU); g.fill(); } }, [1 / 3, 1 / 3])),
  bark: () => tx('bark', () => ctex(256, 256, (g, w, h) => { const r = rng(25);
    noiseFill(g, w, h, '#857463', '40,30,25', 4000, .35, r);
    for (let i = 0; i < 26; i++) { g.fillStyle = rgba(60, 50, 40, .35 + r() * .3); g.fillRect(0, r() * h, w, 2 + r() * 4); } }, [1, 1])),
  concrete: () => tx('concrete', () => ctex(512, 512, (g, w, h) => { const r = rng(26);
    noiseFill(g, w, h, '#C9C3B8', '70,65,60', 12000, .2, r); blotches(g, w, h, r, 40, '110,100,90', .14, 20, 80); streaks(g, w, h, r, 30, '80,75,70', .15); }, [1 / 3, 1 / 3])),
  // palm frond leaflets (alpha): the frond runs along v (0 base → 1 tip), leaflets to both sides
  frond: () => tx('frond', () => ctex(256, 512, (g, w, h) => { const r = rng(27);
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 64; i++) { const v = i / 64, y = h - (v * .95 + .03) * h, len = w * .48 * Math.sin(Math.min(1, v * 1.15 + .12) * PI) * (.8 + r() * .25);
      for (const s of [-1, 1]) { const l = .75 + r() * .4; g.strokeStyle = `rgb(${72 * l | 0},${118 * l | 0},${46 * l | 0})`; g.lineWidth = 5 + r() * 3;
        g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * len * .5, y - 10, w / 2 + s * len, y + 12 + r() * 14); g.stroke(); } }
    g.strokeStyle = '#7E7A3A'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke(); }, [1, 1])),
};

// ---------------------------------------------------------------- materials
const MATS = new Map();
export function mat(key, o = {}) {
  const k = key + JSON.stringify(o);
  if (MATS.has(k)) return MATS.get(k);
  const base = { roughness: .9, metalness: 0, vertexColors: true };
  const defs = {
    plaster: { map: TEXS.plaster() }, brick: { map: TEXS.brick() }, wood: { map: TEXS.wood(), roughness: .8 },
    sand: { map: TEXS.sand(), roughness: 1 }, dirt: { map: TEXS.dirt(), roughness: 1 }, asphalt: { map: TEXS.asphalt(), roughness: .95 },
    grass: { map: TEXS.grass(), roughness: 1 }, stone: { map: TEXS.stone() }, metal: { map: TEXS.metal(), roughness: .6, metalness: .1 },
    roof: { map: TEXS.roof(), roughness: .85 }, thatch: { map: TEXS.thatch(), roughness: 1 }, leaves: { map: TEXS.leaves(), roughness: .9 },
    bark: { map: TEXS.bark() }, concrete: { map: TEXS.concrete() },
    paint: { roughness: .7 }, dark: { roughness: .6, color: 0x2A2624 }, glass: { roughness: .25, metalness: .2, color: 0x3B4650 },
    steel: { roughness: .35, metalness: .85 }, cloth: { roughness: .95, side: THREE.DoubleSide }, plastic: { roughness: .45 },
    rubber: { roughness: .8, color: 0x1E1C1C },
    frond: { map: TEXS.frond(), alphaTest: .45, side: THREE.DoubleSide, roughness: .85 },
    lit: { emissive: 0xFFC37A, emissiveIntensity: 2.4, roughness: .8 },   // warm lit window / lamp
  };
  const m = new THREE.MeshStandardMaterial({ ...base, ...defs[key], ...o });
  if (key === 'frond') m.shadowSide = THREE.DoubleSide;
  MATS.set(k, m); return m;
}
// all material keys used by Kit.add → material map
export const MATKEYS = ['plaster', 'brick', 'wood', 'sand', 'dirt', 'asphalt', 'grass', 'stone', 'metal', 'roof', 'thatch', 'leaves', 'bark',
  'concrete', 'paint', 'dark', 'glass', 'steel', 'cloth', 'plastic', 'rubber', 'frond', 'lit'];
export function mats(over = {}) { const o = {}; for (const k of MATKEYS) o[k] = mat(k); return { ...o, ...over }; }

// ---------------------------------------------------------------- terrain: a heightfield plane h(x, z)
export function terrain(w, d, segW, segD, h, { cx = 0, cz = 0, color } = {}) {
  const g = new THREE.PlaneGeometry(w, d, segW, segD); g.rotateX(-PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, h(x, z)); uv.setXY(i, x, -z); }
  g.computeVertexNormals();
  if (color) { const c = new Float32Array(p.count * 3), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { color(p.getX(i), p.getZ(i), cc); c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  return g;
}

// ---------------------------------------------------------------- plants
// coconut palm: curved trunk + drooping fronds. Returns geometries in local space (base at 0); use with palmField().
export function palmGeos(seed = 1, height = 9) {
  const r = rng(seed), lean = r.range(.08, .22) * height, pts = [];
  for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(V(lean * k * k, height * k, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.TubeGeometry(curve, 10, 1, 7, false);
  // taper: scale each ring around the curve
  const p = trunk.attributes.position, c = V();
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / 8), k = ring / 10; curve.getPoint(k, c);
    const rr = .2 * (1.25 - .45 * k) * (k < .05 ? 1.3 : 1), x = p.getX(i) - c.x, y = p.getY(i) - c.y, z = p.getZ(i) - c.z;
    const L = Math.hypot(x, y, z) || 1; p.setXYZ(i, c.x + x / L * rr, c.y + y / L * rr, c.z + z / L * rr);
  }
  trunk.computeVertexNormals();
  const top = curve.getPoint(1), fronds = [];
  const nf = 11;
  for (let f = 0; f < nf; f++) {
    const yaw = f / nf * TAU + r.range(-.2, .2), len = r.range(3.2, 4.4), droop = r.range(.5, 1.1) + (f % 3 === 0 ? -.4 : 0);
    const g = new THREE.PlaneGeometry(1.5, len, 1, 8); g.translate(0, len / 2, 0);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = y / len, x = q.getX(i);
      // fold the leaflets into a V and bend the rachis down
      q.setXYZ(i, x * (1 - k * .5), y * Math.cos(k * droop) , -Math.abs(x) * .35 - y * Math.sin(k * droop * 1.4) * .9); }
    g.rotateX(-PI / 2 + .55); g.rotateY(yaw); g.translate(top.x, top.y, top.z); g.computeVertexNormals(); fronds.push(g);
  }
  // coconuts
  const nuts = new THREE.SphereGeometry(.17, 8, 6), nutG = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const n = nuts.clone(); n.translate(top.x + Math.cos(a) * .28, top.y - .35, top.z + Math.sin(a) * .28); nutG.push(n); }
  const fr = mergeGeometries(fronds); const nt = mergeGeometries(nutG);
  return { trunk, fronds: fr, nuts: nt, top };
}
// instanced palm field: list of { x, y, z, s (scale), ry } → group of InstancedMeshes (3 variants)
export function palmField(list, seed = 5, { shadow = true } = {}) {
  const grp = new THREE.Group(); grp.name = 'palms';
  const variants = [palmGeos(seed, 9), palmGeos(seed + 1, 10.5), palmGeos(seed + 2, 8)];
  const trunkM = mat('bark', { vertexColors: false, color: 0xB0A08A }), frondM = mat('frond', { vertexColors: false }), nutM = mat('paint', { vertexColors: false, color: 0x8A6A2A });
  variants.forEach((v, vi) => {
    const items = list.filter((_, i) => i % 3 === vi); if (!items.length) return;
    for (const [geo, m] of [[v.trunk, trunkM], [v.fronds, frondM], [v.nuts, nutM]]) {
      const im = new THREE.InstancedMesh(geo, m, items.length);
      items.forEach((p, i) => im.setMatrixAt(i, M(p.x, p.y || 0, p.z, 0, p.ry || 0, 0, p.s || 1)));
      im.castShadow = shadow; im.receiveShadow = true; grp.add(im);
    }
  });
  return grp;
}
// a blobby round canopy tree (neem / rain tree) added to a kit
export function roundTree(K, x, z, s = 1, seed = 1, { y = 0, leaf = 0xffffff, spread = 1 } = {}) {
  const r = rng(seed);
  const trunkH = 3.2 * s;
  K.add('bark', ucyl(8, .7), M(x, y + trunkH / 2, z, r.range(-.06, .06), 0, r.range(-.06, .06), .28 * s, trunkH, .28 * s), { color: 0xC8B8A8 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + r(); K.beam('bark', V(x, y + trunkH * .8, z), V(x + Math.cos(a) * 1.6 * s * spread, y + trunkH + 1.2 * s, z + Math.sin(a) * 1.6 * s * spread), .12 * s, { color: 0xC8B8A8 }); }
  const blob = blobG(seed);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r(), d = (i === 0 ? 0 : r.range(1.3, 2.3)) * s * spread, sz = r.range(1.4, 2.1) * s;
    const tint = new THREE.Color(leaf).multiplyScalar(r.range(.85, 1.1));
    K.add('leaves', blob, M(x + Math.cos(a) * d, y + trunkH + r.range(.8, 2.2) * s + (i === 0 ? 1 * s : 0), z + Math.sin(a) * d, r(), r() * 3, 0, sz * 1.2, sz * .8, sz * 1.15), { color: tint.getHex() });
  }
}
const BLOB = new Map();
export function blobG(seed = 1, detail = 2) {
  const k = seed % 4; if (BLOB.has(k)) return BLOB.get(k);
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = hash1(Math.round(v.x * 50) * 3.1 + Math.round(v.y * 50) * 7.3 + Math.round(v.z * 50) * 1.7 + k * 13);
    v.multiplyScalar(.85 + n * .3); p.setXYZ(i, v.x, v.y, v.z); }
  const merged = mergeVerts(g); merged.computeVertexNormals(); BLOB.set(k, merged); return merged;
}
function mergeVerts(g) { // icosahedron comes non-indexed: weld it so the normals come out smooth
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g, 1e-3);
}
// instanced bushes
export function bushField(list, seed = 3, color = 0x5E8040) {
  const g = blobG(seed, 1).clone(), m = mat('leaves', { vertexColors: false, color });
  const im = new THREE.InstancedMesh(g, m, list.length);
  list.forEach((p, i) => im.setMatrixAt(i, M(p.x, (p.y || 0) + (p.s || 1) * .35, p.z, 0, p.ry || 0, 0, (p.s || 1) * 1.2, (p.s || 1) * .75, (p.s || 1))));
  im.castShadow = true; im.receiveShadow = true; return im;
}

// ---------------------------------------------------------------- painted distance cards (hills, skylines)
// draw(g, w, h) on a transparent canvas; the card faces +Z by default. fog: false keeps it from vanishing at range.
export function card(wm, hm, pw, ph, draw, { fog = true, emissive = false, opacity = 1 } = {}) {
  const t = ctex(pw, ph, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1);
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog, opacity, alphaTest: .02 });
  if (emissive) m.toneMapped = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), m); mesh.renderOrder = -1; mesh.name = 'card'; return mesh;
}
// a hill ridge silhouette strip for a card
export function ridge(g, w, h, r, { peak = .6, col, col2 }) {
  const p1 = r() * 9, p2 = r() * 9, p3 = r() * 9; g.beginPath(); g.moveTo(0, h);
  for (let i = 0; i <= 160; i++) { const k = i / 160, v = .6 + .22 * Math.sin(k * 7.1 + p1) + .12 * Math.sin(k * 19.3 + p2) + .05 * Math.sin(k * 53 + p3);
    g.lineTo(k * w, h - peak * h * v); }
  g.lineTo(w, h); g.closePath();
  const gr = g.createLinearGradient(0, h * (1 - peak), 0, h); gr.addColorStop(0, col); gr.addColorStop(1, col2 || col); g.fillStyle = gr; g.fill();
}

// ---------------------------------------------------------------- small helpers
// a sign or poster texture: draw(g, w, h) after fonts are loaded
export function signTex(pw, ph, draw) { const t = ctex(pw, ph, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1); return t; }
export function signMesh(wm, hm, tex, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, transparent: !!o.transparent, alphaTest: o.transparent ? .3 : 0, ...o.mat }));
  m.castShadow = false; m.receiveShadow = true; return m;
}
// a sagging wire between two points as a thin tube
export function wireG(a, b, sag = .6, r = .012) {
  const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(V().lerpVectors(a, b, k).add(V(0, -sag * 4 * k * (1 - k), 0))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 4, false);
}
// a soft round glow sprite (lamp halo); put on FX layer by the caller if wanted
let GLOW = null;
export function glowTex() {
  return GLOW || (GLOW = ctex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
}
export function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  s.scale.setScalar(size); return s;
}
export const anchor = (name, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); if (parent) parent.add(o); return o; };
