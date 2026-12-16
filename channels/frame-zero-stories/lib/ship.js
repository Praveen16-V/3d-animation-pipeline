// Ships for the Emden Short (SMS Emden hero, HMAS Sydney, Zhemchug, a British cargo steamer).
//
//   import { makeShip } from './lib/ship.js';
//   const ship = makeShip('emden', { seed, detail: 'hero' | 'lite' });   // kinds: emden, sydney, zhemchug, merchant
//   scene.add(ship.group);  ship.group.position / rotation.y are yours (placement, heading).
//   ship.update(t, state)   // every frame, pure function of (t, state); see STATE below
//
// Frame: metres, Y up, waterline y = 0, bow +X, starboard +Z, group origin = waterline amidships.
// update() moves an inner body group (heave/roll/pitch/list/sink), so every anchor follows the ship.
// STATE (all optional): { heave m, roll rad, pitch rad (+ = bow up), list rad (+ = heel to starboard, +Z side down),
//   sink m, lightsOn, searchlight: { on, yaw, pitch }, gunsYaw (rad or per-gun array), gunsPitch (rad or array),
//   recoil (0..1 or array), fakeFunnel 0..1 (emden), damage 0..1 }
// Yaw angles are rotations about +Y in the ship frame: 0 = toward the bow, +PI/2 = port (-Z), -PI/2 = starboard (+Z).
// Vehicles carry no outlines (style.md).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, ctex, std, clamp01, mix, smooth } from './core.js';

const PI = Math.PI, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _e = new THREE.Euler();
function mat(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(_e.set(rx, ry, rz)), V(sx, sy, sz));
}
const T = (M, ...a) => M.clone().multiply(mat(...a));
const sst = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------------------------------------------------------------- geometry kit: merge static parts per material
const UVS = { deck: 1 / 6, wood: 1 / 2.5 };
const _a = V(), _b = V(), _c = V(), _d = V(), _f = V();
function boxUV(g, sc) {   // per-face box projection in ship space: constant texel density, v follows world Y on walls
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i + 2 < p.count; i += 3) {
    _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
    _d.subVectors(_b, _a).cross(_f.subVectors(_c, _a));
    const ax = Math.abs(_d.x), ay = Math.abs(_d.y), az = Math.abs(_d.z);
    for (let k = 0; k < 3; k++) {
      const j = i + k, x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      let u, v; if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
      uv[j * 2] = u * sc; uv[j * 2 + 1] = v * sc;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
class Kit {
  constructor() { this.parts = new Map(); }
  add(key, geom, m, o = {}) {
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const g = geom.index ? geom.toNonIndexed() : geom.clone();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n);
    g.clearGroups(); if (m) g.applyMatrix4(m);
    if (!o.keepUV || !g.attributes.uv) boxUV(g, o.uv ?? UVS[key] ?? .25);
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push(g); return this;
  }
  merged() {
    const out = {};
    for (const [k, a] of this.parts) { out[k] = mergeGeometries(a, false); a.forEach(g => g.dispose()); }
    this.parts.clear(); return out;
  }
  build(mats, parent, shadow = true) {
    const geos = this.merged(), meshes = {};
    for (const k in geos) {
      if (!mats[k]) throw new Error('ship.js: no material ' + k);
      const m = new THREE.Mesh(geos[k], mats[k]); m.name = k; m.castShadow = shadow; m.receiveShadow = true;
      parent.add(m); meshes[k] = m;
    }
    return meshes;
  }
}

// cached unit primitives
const GC = {};
const UBOX = new THREE.BoxGeometry(1, 1, 1);
const ucyl = (seg = 12, open = false) => GC['c' + seg + open] || (GC['c' + seg + open] = new THREE.CylinderGeometry(1, 1, 1, seg, 1, open));
const usph = (seg = 12) => GC['s' + seg] || (GC['s' + seg] = new THREE.SphereGeometry(1, seg, Math.max(4, seg >> 1)));
const box = (K, key, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => K.add(key, UBOX, mat(x, y, z, rx, ry, rz, sx, sy, sz));
const cyl = (K, key, x, y, z, r, h, seg = 12, rx = 0, ry = 0, rz = 0) => K.add(key, ucyl(seg), mat(x, y, z, rx, ry, rz, r, h, r));
const _up = V(0, 1, 0), _xax = V(1, 0, 0);
function rod(K, key, a, b, r, seg = 5) {       // cylinder from a to b
  const d = V().subVectors(b, a), len = d.length(); if (len < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.clone().divideScalar(len));
  K.add(key, ucyl(seg, true), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V(r, len, r)));
}
function bar(K, key, a, b, w, h) {             // box from a to b (rails, beams)
  const d = V().subVectors(b, a), len = d.length(); if (len < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(_xax, d.clone().divideScalar(len));
  K.add(key, UBOX, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V(len + w * .5, h, w)));
}
// vertical pipe from (x,y,z) up h, then a quarter bend of radius R that ends heading local -X; ry turns it (PI → mouth +X,
// PI/2 → mouth +Z, -PI/2 → mouth -Z). Returns the end point in ship space.
function elbow(K, key, x, y, z, h, R, r, ry) {
  const M = mat(x, y, z, 0, ry, 0);
  K.add(key, ucyl(12, true), T(M, 0, h / 2, 0, 0, 0, 0, r, h, r));
  K.add(key, GC['tor' + r + R] || (GC['tor' + r + R] = new THREE.TorusGeometry(R, r, 10, 14, PI / 2)), T(M, -R, h, 0));
  return { M, end: V(-R, h + R, 0).applyMatrix4(M) };
}
function cowl(K, x, y, z, h, r, ry) {          // cowl ventilator, mouth facing direction ry (see elbow)
  const R = r * 1.6, { M } = elbow(K, 'greyS', x, y, z, h, R, r, ry);
  K.add('greySDS', new THREE.CylinderGeometry(r * 1.75, r * 1.05, r * 1.3, 18, 1, true), T(M, -R - r * .65, h + R, 0, 0, 0, PI / 2));
  K.add('greyS', new THREE.TorusGeometry(r * 1.75, r * .07, 6, 18), T(M, -R - r * 1.3, h + R, 0, 0, PI / 2, 0));
  K.add('red', new THREE.CircleGeometry(r * 1.2, 14), T(M, -R - .08, h + R, 0, 0, -PI / 2, 0));
  K.add('greyS', ucyl(14), T(M, 0, .1, 0, 0, 0, 0, r * 1.5, .2, r * 1.5));
}
const BOATH = new THREE.SphereGeometry(1, 20, 7, 0, TAU, PI / 2, PI / 2);
const BOATC = new THREE.SphereGeometry(1, 20, 4, 0, TAU, 0, PI / 2);
const RING = new THREE.TorusGeometry(1, .025, 4, 32);
function boat(K, x, y, z, len, wid, dep, ry = 0) {   // y = gunwale height
  const M = mat(x, y, z, 0, ry, 0);
  K.add('boat', BOATH, T(M, 0, 0, 0, 0, 0, 0, len / 2, dep, wid / 2));
  K.add('cover', BOATC, T(M, 0, .02, 0, 0, 0, 0, len / 2 * .96, .26, wid / 2 * .94));
  K.add('wood', RING, T(M, 0, .02, 0, PI / 2, 0, 0, len / 2, wid / 2, 1.6));
  box(K, 'wood', x, y - dep - .05, z, len * .7, .12, .1, ry);
}
function railLine(K, pts, h = 1.05, key = 'rail', postEvery = 1) {
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i % postEvery === 0) box(K, key, p.x, p.y + h / 2, p.z, .05, h, .05);
    if (i < pts.length - 1) {
      const q = pts[i + 1];
      bar(K, key, V(p.x, p.y + h, p.z), V(q.x, q.y + h, q.z), .055, .055);
      bar(K, key, V(p.x, p.y + h * .52, p.z), V(q.x, q.y + h * .52, q.z), .035, .035);
    }
  }
}
function rectRail(K, x0, x1, z0, z1, y, step = 1.4, h = 1.0, open = null) {   // rails round a rectangle (open: skip side 'aft')
  const pts = [], add = (a, b) => { const n = Math.max(1, Math.round(a.distanceTo(b) / step)); for (let i = 0; i < n; i++) pts.push(a.clone().lerp(b, i / n)); };
  const c = [V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), V(x0, y, z0)];
  if (open === 'aft') { add(c[3], c[0]); add(c[0], c[1]); add(c[1], c[2]); pts.push(c[2]); }
  else { add(c[0], c[1]); add(c[1], c[2]); add(c[2], c[3]); add(c[3], c[0]); pts.push(c[0].clone()); }
  railLine(K, pts, h);
}

// ---------------------------------------------------------------- ship types
const KINDS = {
  emden: {   // Dresden-class light cruiser, 1908
    hero: true, L: 118, B: 13.5, D: 5.4, Hm: 4.0, raised: [[20, 90, 2.4]], sheerF: 1.0, sheerA: .3, flare: .04, bowFlare: .12,
    stem: [[-5.4, 52], [-3.8, 57.4], [-2.2, 59.5], [-1, 59.6], [.5, 59.1], [3, 58.6], [9, 58.2]],
    sternP: [[-5.4, -47], [-3.4, -53], [-1.5, -56.6], [0, -57.7], [2, -58.6], [5, -59], [9, -59.1]],
    planS: .2, planB: .5, bowExp: 1.6, pw: 3.2,
    hullTop: '#74808B', boot: '#242426', bottom: '#6E2E22', bootH: [-.4, .55], tint: 0xA0ACB8, funnelTint: 0x9AA6B2, mastTint: 0x95A0AB,
    boatTint: 0xE4E0D6, deckTint: 0xFFFFFF, flag: 'german', flagSize: [4.4, 2.75],
    phRows: [{ y: 2.85, x0: -52, x1: -19 }, { y: 2.85, x0: 21, x1: 51 }, { rel: -1.2, x0: 21, x1: 53 }], hawse: 53.4,
  },
  sydney: {   // Chatham-class (Town) light cruiser
    L: 139, B: 15, D: 4.8, Hm: 4.3, raised: [[-31, 90, 2.5]], sheerF: 1.0, sheerA: .3, flare: .05, bowFlare: .12,
    stem: [[-4.8, 64], [-3, 68.6], [-1.2, 69.6], [.5, 69.5], [4, 69.2], [10, 68.8]],
    sternP: [[-4.8, -58], [-3, -64], [-1, -67.8], [.5, -68.8], [3, -69.4], [10, -69.6]],
    planS: .18, planB: .52, bowExp: 1.7, pw: 3.4,
    hullTop: '#6F7980', boot: '#2A2828', bottom: '#5F2A22', bootH: [-.4, .5], tint: 0x8E969C, funnelTint: 0x8C9499, mastTint: 0x8A9297,
    boatTint: 0xD9D7CF, deckTint: 0xF2EEE8, flag: 'white', flagSize: [4.6, 2.3],
    phRows: [{ y: 3.1, x0: -63, x1: -36 }, { y: 3.1, x0: 24, x1: 62 }, { rel: -1.2, x0: -29, x1: 63 }], hawse: 63.5,
  },
  zhemchug: {   // Izumrud-class protected cruiser
    L: 111, B: 12.2, D: 5.0, Hm: 3.7, raised: [[24, 90, 2.2]], sheerF: 1.1, sheerA: .35, flare: .04, bowFlare: .1,
    stem: [[-5, 49], [-3.4, 54.2], [-1.6, 55.8], [0, 55.6], [3, 55.2], [9, 55.0]],
    sternP: [[-5, -44], [-3, -50], [-1, -53.4], [.5, -54.6], [3, -55.3], [9, -55.6]],
    planS: .2, planB: .52, bowExp: 1.6, pw: 3.2,
    hullTop: '#868D87', boot: '#262625', bottom: '#5A2D24', tint: 0x9BA19A, funnelTint: 0x989E98, mastTint: 0x8E948E,
    boatTint: 0xE0DDD2, deckTint: 0xE8E2D8, flag: 'andrew', flagSize: [3.8, 2.5],
    phRows: [{ y: 2.5, x0: -48, x1: -17 }, { y: 2.5, x0: 17, x1: 47 }, { rel: -1.1, x0: 25, x1: 50 }], hawse: 50.5,
  },
  merchant: {   // British 1910s cargo steamer (tramp), well-deck layout
    L: 105, B: 14.5, D: 6.2, Hm: 3.6, raised: [[38, 90, 2.4], [-90, -38, 2.4]], sheerF: 1.2, sheerA: .7, flare: .02, bowFlare: .06,
    stem: [[-6.2, 51.3], [-4, 52.2], [0, 52.5], [3, 52.8], [9, 53.3]],
    sternP: [[-6.2, -44], [-4, -48], [-1.5, -50.8], [.5, -51.8], [3, -52.4], [9, -52.6]],
    planS: .16, planB: .62, bowExp: 2.0, pw: 4.2,
    hullTop: '#1F2023', boot: '#8E2A22', bottom: '#73291F', bootH: [-.9, .55], tint: 0xEFE8DA, funnelTint: 0xC99744,
    mastTint: 0xB78E55, boatTint: 0xE9E4D8, deckTint: 0xF0E8DC, flag: 'red', flagSize: [3.2, 1.6], noGuns: true,
    phRows: [{ rel: -1.2, x0: 39.5, x1: 47 }, { rel: -1.2, x0: -47, x1: -39.5 }, { y: 2.4, x0: -13, x1: 9 }], hawse: 47.5,
  },
};

// ---------------------------------------------------------------- hull
function interpY(pts, y) {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, x0] = pts[i - 1], [y1, x1] = pts[i]; return mix(x0, x1, (y - y0) / (y1 - y0)); }
  return pts[pts.length - 1][1];
}
function hullFns(c) {
  const L = c.L, hb = c.B / 2;
  const Hx = x => {
    let h = c.Hm; for (const [a, b, dh] of c.raised) h += dh * sst(x, a - .35, a + .35) * (1 - sst(x, b - .35, b + .35));
    const u = x / (L / 2); return h + (u > 0 ? c.sheerF : c.sheerA) * u * u;
  };
  const plan = s => {
    if (s < c.planS) { const u = (c.planS - s) / c.planS; return Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4))); }
    if (s > c.planB) { const u = (s - c.planB) / (1 - c.planB); return Math.max(0, 1 - Math.pow(u, c.bowExp)); }
    return 1;
  };
  const flareAt = s => c.flare + c.bowFlare * clamp01((s - .72) / .28);
  const sOf = x => clamp01((x + L / 2) / L);
  const width = (s, y, H) => { const dep = Math.max(0, -y) / c.D; return hb * Math.pow(plan(s), 1 + .9 * dep) * (y > 0 ? 1 + flareAt(s) * y / H : 1); };
  const hw = x => { const s = sOf(x); return width(s, Hx(x), Hx(x)); };        // half deck width at x
  const halfAt = (x, y) => width(sOf(x), y, Hx(x));                              // hull half width at (x, y), y >= 0
  const xb = y => interpY(c.stem, y), xs = y => interpY(c.sternP, y);
  return { Hx, plan, width, hw, halfAt, xb, xs, sOf };
}
function hullGeo(c, F, Htop, N) {
  const NB = 10, NA = 6, KN = NB + NA + 1, pos = [], uv = [], idx = [];
  const ux0 = -c.L / 2 - 3, ux1 = c.L / 2 + 3;
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const s = i / N, H = F.Hx(mix(-c.L / 2, c.L / 2, s));
      for (let k = 0; k < KN; k++) {
        let y, zf;
        if (k <= NB) { const th = k / NB * PI / 2; zf = Math.pow(Math.sin(th), 2 / c.pw); y = -c.D * Math.pow(Math.max(0, Math.cos(th)), 2 / c.pw); }
        else { y = H * (k - NB) / NA; zf = 1; }
        const z = side * zf * F.width(s, y, H), x = mix(F.xs(y), F.xb(y), s);
        pos.push(x, y, z); uv.push((x - ux0) / (ux1 - ux0), (y + c.D) / (Htop + c.D));
      }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < KN - 1; k++) {
      const a = base + i * KN + k, b = a + KN, cc = b + 1, d = a + 1;
      if (side > 0) idx.push(a, b, cc, a, cc, d); else idx.push(a, cc, b, a, d, cc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function deckGeo(c, F, N) {
  const J = 8, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N, H = F.Hx(mix(-c.L / 2, c.L / 2, s)), wd = F.width(s, H, H), x = mix(F.xs(H), F.xb(H), s);
    for (let j = 0; j <= J; j++) { const u = j / J * 2 - 1; pos.push(x, H + .14 * (1 - u * u) * Math.min(1, wd / 3), u * wd); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) {
    const a = i * (J + 1) + j, b = a + J + 1, cc = b + 1, d = a + 1; idx.push(a, cc, b, a, d, cc);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- textures (canvas, seeded, cached per module)
const TEX = {};
function blotches(g, w, h, r, n, a, sz) {
  for (let i = 0; i < n; i++) {
    const l = r() < .5 ? '255,255,255' : '0,0,0'; g.fillStyle = `rgba(${l},${r() * a})`;
    g.beginPath(); g.ellipse(r() * w, r() * h, sz * (.3 + r()), sz * (.15 + r() * .5), r() * PI, 0, TAU); g.fill();
  }
}
function speckle(g, w, h, r, n, rgb, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${r() * a})`; const s = .8 + r() * 2.2; g.fillRect(r() * w, r() * h, s, s); } }
function drips(g, w, h, r, n, len, a) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, l = len * (.25 + r()), c = r() < .6 ? '104,62,38' : '38,36,34';
    const gr = g.createLinearGradient(x, y, x, y + l); gr.addColorStop(0, `rgba(${c},${a * (.4 + r() * .6)})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 2.5, l);
  }
}
function steelTex() {   // neutral painted plate, 4 m tile (tinted by material.color)
  return TEX.steel || (TEX.steel = ctex(512, 512, (g, w, h) => {
    const r = rng(101); g.fillStyle = '#EDECE8'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, r, 180, .05, 50);
    g.lineWidth = 1.6;
    for (let y = 0; y <= h; y += 128) { g.strokeStyle = 'rgba(30,30,30,.2)'; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(0, y + 2); g.lineTo(w, y + 2); g.stroke(); }
    for (let row = 0; row < 4; row++) for (let x = (row % 2) * 128; x < w; x += 256) { g.strokeStyle = 'rgba(30,30,30,.16)'; g.beginPath(); g.moveTo(x, row * 128); g.lineTo(x, row * 128 + 128); g.stroke(); }
    g.fillStyle = 'rgba(40,40,40,.13)';
    for (let y = 6; y < h; y += 128) for (let x = 3; x < w; x += 9) g.fillRect(x, y, 2, 2);
    drips(g, w, h, r, 90, 90, .22); speckle(g, w, h, r, 6000, '60,55,50', .12);
  }));
}
function funnelTex() {  // v = 1 at the top: soot gradient and streaks running down
  return TEX.funnel || (TEX.funnel = ctex(256, 512, (g, w, h) => {
    const r = rng(202); g.fillStyle = '#EDECE8'; g.fillRect(0, 0, w, h); blotches(g, w, h, r, 80, .05, 30);
    for (let y = 40; y < h; y += 58) { g.fillStyle = 'rgba(30,30,30,.18)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + 2, w, 1);
      g.fillStyle = 'rgba(40,40,40,.15)'; for (let x = 2; x < w; x += 7) g.fillRect(x, y - 4, 2, 2); }
    const gr = g.createLinearGradient(0, 0, 0, h * .45); gr.addColorStop(0, 'rgba(28,26,25,.75)'); gr.addColorStop(1, 'rgba(28,26,25,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h * .45);
    for (let i = 0; i < 60; i++) { const x = r() * w, l = h * (.15 + r() * .5); const s = g.createLinearGradient(0, 0, 0, l);
      s.addColorStop(0, `rgba(30,28,26,${.15 + r() * .3})`); s.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = s; g.fillRect(x, 0, 1 + r() * 4, l); }
    drips(g, w, h, r, 30, 60, .18); speckle(g, w, h, r, 2500, '50,45,40', .12);
  }));
}
function deckTex() {    // wooden planks along X, 6 m tile
  return TEX.deck || (TEX.deck = ctex(512, 512, (g, w, h) => {
    const r = rng(303), pw = 512 / 6 * .17; g.fillStyle = '#B89470'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += pw, row++) {
      let x = -r() * 200;
      while (x < w) {
        const len = 150 + r() * 220, l = .85 + r() * .3, tone = r();
        const cr = Math.round((tone < .5 ? 184 : 168) * l), cg = Math.round((tone < .5 ? 146 : 138) * l), cb = Math.round((tone < .5 ? 108 : 112) * l);
        g.fillStyle = `rgb(${cr},${cg},${cb})`; g.fillRect(x, y, len, pw);
        for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${r() < .5 ? '255,235,200' : '80,55,35'},${r() * .12})`; g.fillRect(x, y + r() * pw, len, 1); }
        g.fillStyle = 'rgba(52,36,24,.7)'; g.fillRect(x, y, 1.5, pw);
        x += len;
      }
      g.fillStyle = 'rgba(48,34,22,.8)'; g.fillRect(0, y, w, 1.6);
    }
    blotches(g, w, h, r, 120, .07, 40); speckle(g, w, h, r, 4000, '60,40,25', .15);
    g.fillStyle = 'rgba(40,30,20,.5)'; for (let i = 0; i < 260; i++) g.fillRect(Math.floor(r() * w / 4) * 4, Math.floor(r() * h / pw) * pw + pw / 2 - 1, 2, 2);
  }, [1, 1]));
}
function canvasTex() {  // the fake funnel's painted canvas: patchy, sewn panels, black-painted top band (v > 0.9)
  return TEX.canvas || (TEX.canvas = ctex(256, 512, (g, w, h) => {
    const r = rng(404); g.fillStyle = '#A6A89F'; g.fillRect(0, 0, w, h);
    blotches(g, w, h, r, 160, .12, 26);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < .5 ? '190,180,150' : '110,112,105'},${.2 + r() * .25})`; g.fillRect(r() * w, r() * h, 10 + r() * 40, 10 + r() * 60); }
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(60,58,52,.45)'; g.fillRect(x, 0, 1.5, h); g.fillStyle = 'rgba(40,40,36,.35)'; for (let y = 2; y < h; y += 6) g.fillRect(x + 3, y, 1.5, 2.5); }
    g.fillStyle = '#25231F'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0);
    for (let x = w; x >= 0; x -= 8) g.lineTo(x, h * .115 + (r() - .5) * 8); g.closePath(); g.fill();
    drips(g, w, h, r, 40, 80, .3); speckle(g, w, h, r, 3000, '50,48,40', .2);
  }));
}
function decalTex(kind) {
  if (TEX['d' + kind]) return TEX['d' + kind];
  const r = rng(kind === 'hole' ? 505 : 606);
  const map = ctex(256, 256, (g, w, h) => {
    if (kind === 'scorch') {
      for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.pow(r(), .7) * 95, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .8;
        const gr = g.createRadialGradient(x, y, 0, x, y, 20 + r() * 40); gr.addColorStop(0, `rgba(16,13,11,${.4 + r() * .35})`); gr.addColorStop(1, 'rgba(18,15,13,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(20,16,14,${r() * .5})`; g.fillRect(128 + (r() - .5) * 160, 128 + (r() - .5) * 120, 2 + r() * 5, 2 + r() * 5); }
    } else {
      const gr = g.createRadialGradient(128, 128, 10, 128, 128, 125); gr.addColorStop(0, 'rgba(15,12,10,.95)'); gr.addColorStop(.45, 'rgba(25,20,18,.6)'); gr.addColorStop(1, 'rgba(25,20,18,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, d = 26 + r() * 30; pts.push([128 + Math.cos(a) * d, 128 + Math.sin(a) * d]); }
      g.fillStyle = 'rgba(150,140,130,.9)'; g.beginPath(); pts.forEach(([x, y], i) => { const k = 1.18; i ? g.lineTo(128 + (x - 128) * k, 128 + (y - 128) * k) : g.moveTo(128 + (x - 128) * k, 128 + (y - 128) * k); }); g.fill();
      g.fillStyle = '#0B0908'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
    }
  });
  const em = kind === 'hole' ? ctex(128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const q = rng(707);
    for (let i = 0; i < 26; i++) { const a = q() * TAU, d = 15 + q() * 12, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr = 2 + q() * 5;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, q() < .5 ? '#FFB040' : '#FF6A10'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }) : null;
  return (TEX['d' + kind] = { map, em });
}
// flags (hoist at the left of the image)
function unionJack(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#1F3B7A'; g.fillRect(x, y, w, h);
  const diag = (lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke(); };
  diag(h * .2, '#FFF'); diag(h * .066, '#C8202F');
  g.fillStyle = '#FFF'; g.fillRect(x + w / 2 - h * .167, y, h * .333, h); g.fillRect(x, y + h / 2 - h * .167, w, h * .333);
  g.fillStyle = '#C8202F'; g.fillRect(x + w / 2 - h * .1, y, h * .2, h); g.fillRect(x, y + h / 2 - h * .1, w, h * .2);
  g.restore();
}
function ironCross(g, x, y, s, fill = '#111', edge = '#FFF') {
  const arm = (a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-s * .12, 0); g.lineTo(-s * .3, -s); g.lineTo(s * .3, -s); g.lineTo(s * .12, 0); g.closePath(); g.restore(); };
  for (const [col, k] of [[edge, 1.18], [fill, 1]]) { g.fillStyle = col; for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); arm(i * PI / 2); g.fill(); g.restore(); } }
}
function flagTex(kind) {
  if (TEX['f' + kind]) return TEX['f' + kind];
  return (TEX['f' + kind] = ctex(320, 200, (g, w, h) => {
    if (kind === 'german') {   // 1903-1919 Reichskriegsflagge, simplified
      g.fillStyle = '#F4F1EA'; g.fillRect(0, 0, w, h);
      const cx = w * .4, t = h * .15; g.fillStyle = '#141414'; g.fillRect(cx - t / 2, 0, t, h); g.fillRect(0, h / 2 - t / 2, w, t);
      const cw = cx - t / 2 - 4, ch = h / 2 - t / 2 - 4;
      [['#141414', 0], ['#F4F1EA', 1], ['#C8202F', 2]].forEach(([col, i]) => { g.fillStyle = col; g.fillRect(0, i * ch / 3, cw, ch / 3 + .5); });
      ironCross(g, cw / 2, ch / 2, ch * .36);
      g.fillStyle = '#F4F1EA'; g.beginPath(); g.arc(cx, h / 2, h * .2, 0, TAU); g.fill();
      g.strokeStyle = '#141414'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#141414';   // eagle
      g.beginPath(); g.ellipse(cx, h / 2 + 4, 7, 14, 0, 0, TAU); g.fill();
      g.beginPath(); g.arc(cx, h / 2 - 13, 5, 0, TAU); g.fill();
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 4, h / 2 - 6); g.lineTo(cx + sd * 30, h / 2 - 22); g.lineTo(cx + sd * 27, h / 2 - 8);
        g.lineTo(cx + sd * 30, h / 2 + 2); g.lineTo(cx + sd * 24, h / 2 + 10); g.lineTo(cx + sd * 6, h / 2 + 6); g.closePath(); g.fill(); }
      g.beginPath(); g.moveTo(cx - 7, h / 2 + 14); g.lineTo(cx, h / 2 + 30); g.lineTo(cx + 7, h / 2 + 14); g.fill();
    } else if (kind === 'white') {
      g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#C8202F'; g.fillRect(w / 2 - h * .1, 0, h * .2, h); g.fillRect(0, h / 2 - h * .1, w, h * .2);
      unionJack(g, 0, 0, w / 2, h / 2);
    } else if (kind === 'red') {
      g.fillStyle = '#C3262F'; g.fillRect(0, 0, w, h); unionJack(g, 0, 0, w / 2, h / 2);
    } else {   // St Andrew's ensign
      g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1F4FA6'; g.lineWidth = h * .17; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
    }
    const r = rng(77); speckle(g, w, h, r, 900, '60,50,40', .08);
  }));
}
function hullTextures(c, F, Htop, big) {
  const key = 'hull:' + c.kind + big; if (TEX[key]) return TEX[key];
  const W = big ? 4096 : 2048, HH = big ? 512 : 256, x0 = -c.L / 2 - 3, x1 = c.L / 2 + 3, y0 = -c.D, y1 = Htop;
  const px = x => (x - x0) / (x1 - x0) * W, py = y => (1 - (y - y0) / (y1 - y0)) * HH;
  const mx = W / (x1 - x0), my = HH / (y1 - y0);
  const r = rng(c.kind.length * 97 + 11), holes = [];
  for (const row of c.phRows) for (let x = row.x0; x <= row.x1; x += 2.3) {
    if (r() < .1) continue; const y = row.rel !== undefined ? F.Hx(x) + row.rel : row.y;
    if (Math.abs(x - c.hawse) < 2.5 && row.rel !== undefined) continue; holes.push([x, y, r()]);
  }
  const bh = c.bootH || [-.35, .35];
  const map = ctex(W, HH, g => {
    g.fillStyle = c.hullTop; g.fillRect(0, 0, W, HH);
    blotches(g, W, py(0), r, big ? 900 : 450, .035, 4 * mx);
    for (let y = bh[1] + 1.1; y < y1; y += 1.1) { g.fillStyle = 'rgba(20,20,22,.22)'; g.fillRect(0, py(y), W, 1.5);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, py(y) + 2, W, 1); }
    for (let k = 0, y = bh[1]; y < y1; y += 1.1, k++) for (let x = -c.L / 2 + (k % 2) * 3.1; x < c.L / 2; x += 6.2) { g.fillStyle = 'rgba(20,20,22,.16)'; g.fillRect(px(x), py(y + 1.1), 1.4, 1.1 * my); }
    // grime and streaks from the deck edge
    for (let i = 0; i < W / 5; i++) {
      const x = -c.L / 2 + r() * c.L, yt = F.Hx(x), l = (.6 + r() * 3.5) * my, X = px(x), Y = py(yt);
      const gr = g.createLinearGradient(0, Y, 0, Y + l), col = r() < .55 ? '96,58,36' : '30,30,30';
      gr.addColorStop(0, `rgba(${col},${.12 + r() * .25})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(X, Y, 1 + r() * 3, l);
    }
    // portholes, with rust tears
    for (const [x, y, q] of holes) {
      if (q < .5) { const gr = g.createLinearGradient(0, py(y - .2), 0, py(y - .2 - (1 + q * 4))); gr.addColorStop(0, 'rgba(110,62,34,.45)'); gr.addColorStop(1, 'rgba(110,62,34,0)');
        g.fillStyle = gr; g.fillRect(px(x) - .08 * mx, py(y - .2), .16 * mx, (1 + q * 4) * my); }
      g.fillStyle = 'rgba(205,200,188,.9)'; g.beginPath(); g.ellipse(px(x), py(y), .25 * mx, .25 * my, 0, 0, TAU); g.fill();
      g.fillStyle = '#1A1F24'; g.beginPath(); g.ellipse(px(x), py(y), .18 * mx, .18 * my, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(160,190,210,.35)'; g.beginPath(); g.ellipse(px(x) - .05 * mx, py(y) - .05 * my, .06 * mx, .06 * my, 0, 0, TAU); g.fill();
    }
    // hawse pipes
    { const x = c.hawse, y = F.Hx(x) - 1.7, X = px(x), Y = py(y);
      const gr = g.createLinearGradient(0, Y, 0, Y + 4 * my); gr.addColorStop(0, 'rgba(105,55,30,.7)'); gr.addColorStop(1, 'rgba(105,55,30,0)'); g.fillStyle = gr; g.fillRect(X - .35 * mx, Y, .7 * mx, 4 * my);
      g.fillStyle = '#3A3634'; g.beginPath(); g.ellipse(X, Y, .62 * mx, .5 * my, 0, 0, TAU); g.fill();
      g.fillStyle = '#121010'; g.beginPath(); g.ellipse(X, Y, .45 * mx, .36 * my, 0, 0, TAU); g.fill(); }
    // waterline: grime band, boot topping, antifouling
    const gw = g.createLinearGradient(0, py(bh[1] + 1.3), 0, py(bh[1])); gw.addColorStop(0, 'rgba(48,52,40,0)'); gw.addColorStop(1, 'rgba(48,52,40,.4)');
    g.fillStyle = gw; g.fillRect(0, py(bh[1] + 1.3), W, py(bh[1]) - py(bh[1] + 1.3));
    g.fillStyle = c.boot; g.fillRect(0, py(bh[1]), W, py(bh[0]) - py(bh[1]));
    g.fillStyle = c.bottom; g.fillRect(0, py(bh[0]), W, HH - py(bh[0]));
    blotches(g, W, HH, r, 200, .05, 5 * mx);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, py(bh[0]) + 1, W, 3);
    // draft marks at bow and stern
    g.fillStyle = 'rgba(240,236,226,.85)';
    for (const x of [c.L / 2 - 3.2, -c.L / 2 + 4.5]) for (let y = -2.5; y < 1.6; y += .5) g.fillRect(px(x), py(y), .35 * mx, .12 * my);
    // deck edge: dark gunwale line along the sheer
    g.fillStyle = '#2A2C2E'; g.beginPath(); g.moveTo(0, 0);
    for (let x = x0; x <= x1; x += .5) g.lineTo(px(x), py(F.Hx(x) - .1)); g.lineTo(W, 0); g.closePath(); g.fill();
    speckle(g, W, HH, r, big ? 30000 : 12000, '40,38,35', .14);
  }, [1, 1]);
  const em = ctex(W / 4, HH / 4, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W / 4, HH / 4);
    for (const [x, y, q] of holes) { if (q > .82) continue; g.fillStyle = q < .3 ? '#FFC870' : '#FFE0A8'; g.beginPath(); g.ellipse(px(x) / 4, py(y) / 4, .2 * mx / 4 + .5, .2 * my / 4 + .5, 0, 0, TAU); g.fill(); }
  });
  return (TEX[key] = { map, em });
}

// ---------------------------------------------------------------- materials (one set per ship: damage and lights tint them)
function makeMats(c, F, Htop, hero) {
  const steel = steelTex(), ht = hullTextures(c, F, Htop, hero), DS = THREE.DoubleSide;
  const m = {
    hull: std({ map: ht.map, emissiveMap: ht.em, emissive: 0xFFD08A, emissiveIntensity: 0, roughness: .74, metalness: .08 }),
    deck: std({ map: deckTex(), color: c.deckTint, roughness: .86 }),
    grey: std({ map: steel, color: c.tint, roughness: .66, metalness: .12 }),
    greyS: std({ color: c.tint, roughness: .55, metalness: .12 }),
    greySDS: std({ color: c.tint, roughness: .55, metalness: .12, side: DS }),
    greyDS: std({ map: steel, color: c.tint, roughness: .66, metalness: .12, side: DS }),
    rail: std({ map: steel, color: c.tint, roughness: .6, metalness: .2 }),
    mast: std({ map: steel, color: c.mastTint, roughness: .7, metalness: .1 }),
    funnel: std({ map: funnelTex(), color: c.funnelTint, roughness: .72, metalness: .1 }),
    dark: std({ map: steel, color: 0x2A2B2D, roughness: .62, metalness: .2 }),
    darkDS: std({ color: 0x1D1C1C, roughness: .9, side: DS }),
    gun: std({ map: steel, color: 0x50565C, roughness: .42, metalness: .45 }),
    glass: std({ color: 0x1A242D, roughness: .12, metalness: .35, emissive: 0xFFC775, emissiveIntensity: 0 }),
    lens: std({ color: 0x4E5862, roughness: .08, metalness: .4, emissive: 0xFFF5E0, emissiveIntensity: 0 }),
    rope: std({ color: 0x2C2826, roughness: 1 }),
    wood: std({ map: deckTex(), color: 0x7E5C40, roughness: .8 }),
    boat: std({ map: steel, color: c.boatTint, roughness: .6 }),
    cover: std({ map: steel, color: 0xC9BC9A, roughness: .95 }),
    canvas: std({ map: canvasTex(), roughness: .96, side: DS }),
    tarp: std({ map: canvasTex(), color: 0x6C7558, roughness: .95 }),
    red: std({ color: 0xA94C38, roughness: .7 }),
    brass: std({ color: 0xBE9550, roughness: .35, metalness: .55 }),
    lampW: std({ color: 0x777777, emissive: 0xFFF4D8, emissiveIntensity: 0 }),
    lampR: std({ color: 0x772222, emissive: 0xFF3020, emissiveIntensity: 0 }),
    lampG: std({ color: 0x227744, emissive: 0x30FF70, emissiveIntensity: 0 }),
    super: std({ map: steel, color: c.tint, roughness: .6, metalness: .05 }),
  };
  for (const k in m) m[k].userData.base = m[k].color.clone();
  return m;
}

// ---------------------------------------------------------------- parts
function funnel(K, x, yb, yt, rx, rz, rake = 0, hero = false, pipes = true) {
  const h = yt - yb, M = mat(x, yb, 0, 0, 0, rake), capH = Math.min(1.7, h * .11);
  K.add('funnel', ucyl(32, true), T(M, 0, (h - capH) / 2, 0, 0, 0, 0, rx, h - capH, rz), { keepUV: true });
  K.add('dark', ucyl(32, true), T(M, 0, h - capH / 2, 0, 0, 0, 0, rx * 1.012, capH, rz * 1.012));
  K.add('darkDS', ucyl(32, true), T(M, 0, h - capH / 2 - .1, 0, 0, 0, 0, rx * .985, capH + .2, rz * .985));
  K.add('darkDS', new THREE.CircleGeometry(1, 28), T(M, 0, h - 1.2, 0, -PI / 2, 0, 0, rx, rz, 1));
  K.add('dark', GC.rim || (GC.rim = new THREE.TorusGeometry(1, .05, 5, 32)), T(M, 0, h, 0, PI / 2, 0, 0, rx * 1.012, rz * 1.012, 1));
  for (const f of [.3, .62]) K.add('grey', GC.band || (GC.band = new THREE.TorusGeometry(1, .035, 4, 32)), T(M, 0, h * f, 0, PI / 2, 0, 0, rx * 1.01, rz * 1.01, 1));
  K.add('grey', UBOX, T(M, 0, .25, 0, 0, 0, 0, rx * 2 + .5, .5, rz * 2 + .5));
  if (pipes) for (const z of hero ? [-.38, .38] : [0]) K.add('grey', ucyl(8), T(M, -rx - .16, h / 2 + .45, z, 0, 0, 0, .1, h + .9, .1));
  if (hero) { K.add('brass', ucyl(10), T(M, -rx - .16, h + 1.0, .38, 0, 0, 0, .14, .5, .14)); }   // steam whistle
  return V(0, h, 0).applyMatrix4(M);
}
function mastPole(K, x, yb, top, r0, rake = 0, key = 'mast') {
  const h = top - yb, h1 = h * .68, M = mat(x, yb, 0, 0, 0, rake);
  K.add(key, new THREE.CylinderGeometry(r0 * .7, r0, h1, 12), T(M, 0, h1 / 2, 0));
  K.add(key, new THREE.CylinderGeometry(r0 * .22, r0 * .45, h - h1 + 1, 8), T(M, 0, h1 + (h - h1 + 1) / 2 - 1, 0));
  K.add(key, ucyl(10), T(M, 0, h + .05, 0, 0, 0, 0, r0 * .4, .15, r0 * .4));
  return { top: V(0, h + .1, 0).applyMatrix4(M), at: y => V(0, y - yb, 0).applyMatrix4(M) };
}
function anchorProp(K, x, y, z, side) {
  const M = mat(x, y, z, 0, 0, -.12);
  K.add('dark', UBOX, T(M, 0, 0, 0, 0, 0, 0, .22, 2.2, .22));
  K.add('dark', new THREE.TorusGeometry(.75, .1, 6, 10, PI), T(M, 0, -.55, 0, PI, 0, 0));
  for (const s of [-1, 1]) K.add('dark', UBOX, T(M, s * .75, -.5, 0, 0, 0, s * .6, .5, .4, .14));
  K.add('dark', UBOX, T(M, 0, 1.05, 0, 0, 0, 0, .14, .14, 1.4 * side));
  K.add('dark', GC.ar || (GC.ar = new THREE.TorusGeometry(.18, .05, 5, 10)), T(M, 0, 1.2, 0, 0, PI / 2, 0));
}

// gun: pedestal (static, in the ship kit) + yaw / pitch / recoil groups that share merged geometry between all guns
function gunProto(mats) {
  if (mats._gunProto) return mats._gunProto;
  const Y = new Kit(), P = new Kit(), R = new Kit(), th0 = PI / 2 - 1.1, thl = 2.2;
  Y.add('greySDS', new THREE.CylinderGeometry(.78, .98, 1.05, 26, 1, true, th0, thl), mat(.12, .38, 0));
  Y.add('greyS', new THREE.CylinderGeometry(.8, .8, .05, 26, 1, false, th0, thl), mat(.1, .92, 0, 0, 0, -.1));
  Y.add('greyS', new THREE.TorusGeometry(.98, .035, 5, 26, thl), mat(.12, -.2, 0, PI / 2, 0, PI / 2 - th0 - thl));
  Y.add('greyS', ucyl(24), mat(0, .1, 0, 0, 0, 0, .66, .2, .66));
  for (const s of [-1, 1]) Y.add('grey', UBOX, mat(0, .38, s * .34, 0, 0, 0, .8, .6, .08));
  Y.add('grey', UBOX, mat(.45, .98, .4, 0, 0, -.1, .28, .12, .2));                    // sighting hood
  Y.add('dark', UBOX, mat(.97, .55, 0, 0, 0, 0, .1, .26, .34));                         // embrasure
  Y.add('dark', new THREE.TorusGeometry(.17, .025, 5, 14), mat(-.25, .5, .5));          // elevation handwheel
  Y.add('dark', new THREE.TorusGeometry(.15, .025, 5, 14), mat(-.35, .45, -.48));       // training handwheel
  Y.add('dark', UBOX, mat(-.35, .2, .5, 0, 0, 0, .3, .05, .25));                        // layer's seat
  P.add('gun', ucyl(14), mat(.2, 0, 0, 0, 0, PI / 2, .2, 1.6, .2));                     // cradle
  P.add('gun', ucyl(10), mat(0, 0, 0, PI / 2, 0, 0, .09, .8, .09));                     // trunnions
  for (const s of [-1, 1]) P.add('gun', ucyl(8), mat(.3, -.2, s * .09, 0, 0, PI / 2, .065, 1.2, .065));
  R.add('gun', new THREE.CylinderGeometry(.075, .13, 3.8, 16), mat(2.3, 0, 0, 0, 0, -PI / 2));
  R.add('gun', new THREE.CylinderGeometry(.15, .165, 1.4, 16), mat(-.1, 0, 0, 0, 0, -PI / 2));
  R.add('dark', ucyl(16), mat(-.92, 0, 0, 0, 0, PI / 2, .175, .3, .175));
  R.add('gun', ucyl(14), mat(4.16, 0, 0, 0, 0, PI / 2, .1, .14, .1));
  R.add('dark', UBOX, mat(-1.08, -.05, .14, 0, 0, 0, .06, .3, .06));
  return (mats._gunProto = { Y: Y.merged(), P: P.merged(), R: R.merged() });
}
function addGun(ctx, g) {
  const { mats, K, body, F } = ctx, sc = ctx.L.gunSc || 1, proto = gunProto(mats);
  const y0 = g.y ?? F.Hx(g.x), ped = .95 * sc;
  K.add('grey', ucyl(14), mat(g.x, y0 + ped / 2, g.z, 0, 0, 0, .42 * sc, ped, .42 * sc));
  K.add('grey', ucyl(16), mat(g.x, y0 + .06, g.z, 0, 0, 0, .7 * sc, .12, .7 * sc));
  const pivot = new THREE.Object3D(); pivot.position.set(g.x, y0 + ped, g.z); pivot.name = 'gunPivot';
  const meshes = (geos, parent) => { const o = new THREE.Group(); o.scale.setScalar(sc);
    for (const k in geos) { const m = new THREE.Mesh(geos[k], mats[k]); m.castShadow = m.receiveShadow = true; o.add(m); } parent.add(o); };
  meshes(proto.Y, pivot);
  const pitch = new THREE.Object3D(); pitch.position.y = .55 * sc; pivot.add(pitch);
  const rec = new THREE.Object3D(); pitch.add(rec); meshes(proto.P, pitch); meshes(proto.R, rec);
  const muzzle = new THREE.Object3D(); muzzle.position.x = 4.25 * sc; muzzle.rotation.y = PI / 2; muzzle.name = 'muzzle'; pitch.add(muzzle);
  const arc = { fwd: [0, 2.5, 0], aft: [PI, 2.5, PI], port: [PI / 2, 1.45, .3], stbd: [-PI / 2, 1.45, -.3] }[g.side];
  body.add(pivot);
  const gun = { pivot, muzzle, pitch, recoil: rec, side: g.side, arc, sc };
  ctx.A.guns.push(gun); return gun;
}
function searchlight(ctx, x, y, z, sc = 1, operable = true) {
  const { mats, body, K } = ctx;
  cyl(K, 'grey', x, y + .3 * sc, z, .13 * sc, .6 * sc, 10);
  const yaw = new THREE.Object3D(); yaw.position.set(x, y + .6 * sc, z); yaw.rotation.y = PI / 2; body.add(yaw);
  const k1 = new Kit(); k1.add('grey', ucyl(16), mat(0, .04, 0, 0, 0, 0, .32, .08, .32));
  for (const s of [-1, 1]) k1.add('grey', UBOX, mat(s * .64, .42, 0, 0, 0, 0, .08, .8, .14));
  const g1 = new THREE.Group(); g1.scale.setScalar(sc); yaw.add(g1); k1.build(mats, g1);
  const pitch = new THREE.Object3D(); pitch.position.y = .78 * sc; yaw.add(pitch);
  const k2 = new Kit();
  k2.add('grey', ucyl(24, true), mat(0, 0, 0, PI / 2, 0, 0, .56, 1.0, .56));
  k2.add('dark', new THREE.TorusGeometry(.56, .06, 6, 28), mat(0, 0, .5));
  k2.add('dark', new THREE.CircleGeometry(.56, 24), mat(0, 0, -.5, 0, PI, 0));
  k2.add('grey', ucyl(10), mat(0, .66, -.1, 0, 0, 0, .14, .25, .14));
  k2.add('grey', ucyl(10), mat(0, .8, -.1, 0, 0, 0, .22, .05, .22));
  for (const s of [-1, 1]) k2.add('dark', ucyl(8), mat(s * .58, 0, 0, 0, 0, PI / 2, .08, .14, .08));
  k2.add('dark', UBOX, mat(0, .32, .53, 0, 0, 0, .9, .03, .03)); k2.add('dark', UBOX, mat(0, -.32, .53, 0, 0, 0, .9, .03, .03));
  k2.add('lens', new THREE.CircleGeometry(.53, 28), mat(0, 0, .46), { keepUV: true });
  const g2 = new THREE.Group(); g2.scale.setScalar(sc); pitch.add(g2); k2.build(mats, g2);
  const anchor = new THREE.Object3D(); anchor.position.z = .56 * sc; anchor.name = 'searchlight'; pitch.add(anchor);
  return { yaw, pitch, anchor, operable };
}
function windowsRow(K, x0, x1, y, zFace, n, w, h, axis = 'z') {   // glass panes on a face (axis z: face at z = zFace; axis x: face at x = zFace)
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = mix(x0, x1, t);
    if (axis === 'z') box(K, 'glass', p, y, zFace, w, h, .06); else box(K, 'glass', zFace, y, p, .06, h, w); }
}

// ---------------------------------------------------------------- layouts
const LAYOUT = {
  emden: {
    house: { x0: -20.6, x1: 19.6, hw: 3.4, h: 2.4 }, funnels: [16, 5.5, -5], fake: -15.5, fr: [1.55, 1.25], ftop: 21.5,
    masts: [{ x: 26, top: 37, yard: 27.5, nest: 22.5 }, { x: -25, top: 34, yard: 25.5 }],
    bridge: { ch: [27.5, 31.6], chw: 2.6, ct: 33.7, plat: [27, 33.4], wing: 6.5, wh: [27.4, 29.7], sl: 13.7 },
    aftHouse: { x0: -29.6, x1: -22, hw: 2.6, h: 2.3 }, gunSc: 1,
    guns: [[43, -2.4, 'fwd'], [43, 2.4, 'fwd'], [10.75, -5.45, 'port'], [.25, -5.45, 'port'], [-10.25, -5.45, 'port'],
      [10.75, 5.45, 'stbd'], [.25, 5.45, 'stbd'], [-10.25, 5.45, 'stbd'], [-40, -2.3, 'aft'], [-40, 2.3, 'aft']],
    davitBoats: [[5.5, 7.4], [-5, 7.4]], deckBoats: [[10.75, 5.6], [-10.25, 5.6]],
    cowls: [[18.6, 2.3, 3.0, .38, PI], [.25, 2.1, 2.5, .34, 0], [-19.3, 2.2, 2.8, .36, PI], [36.5, 2.6, 1.4, .26, 0], [-33, 2.9, 1.5, .28, PI]],
    crew: [[39, 0], [36.2, -2.5], [9, -4.8], [-1.6, 4.8], [-36.5, 0], [-47, -2.2], [-47, 2.2]],
  },
  sydney: {
    house: { x0: -15, x1: 28, hw: 3.2, h: 2.0 }, funnels: [24, 12.5, 1, -10.5], fr: [1.65, 1.35], ftop: 23.5,
    masts: [{ x: 35, top: 41, yard: 31 }, { x: -40, top: 37, yard: 28 }],
    bridge: { ch: [36.5, 40.5], chw: 2.8, ct: 42.6, plat: [36, 42.3], wing: 7.2, wh: [36.4, 38.8], sl: 14.8 },
    aftHouse: { x0: -45, x1: -38, hw: 2.6, h: 2.2 }, gunSc: 1.4,
    guns: [[55, 0, 'fwd'], [30.5, -5.9, 'port'], [6.8, -5.9, 'port'], [-17.5, -5.9, 'port'], [30.5, 5.9, 'stbd'], [6.8, 5.9, 'stbd'], [-17.5, 5.9, 'stbd'], [-57, 0, 'aft']],
    davitBoats: [[18.2, 7.4], [-4.8, 7.4]], deckBoats: [],
    cowls: [[29.2, 2.1, 2.8, .38, PI], [-13, 2.1, 2.6, .36, PI]],
    crew: [[50, 0], [33, -3], [-30, 0], [-55, 2]],
  },
  zhemchug: {
    house: { x0: -15, x1: 23.6, hw: 3.0, h: 2.2 }, funnels: [12.5, 1.5, -9.5], fr: [1.35, 1.1], ftop: 19.5, rake: .07,
    masts: [{ x: 28, top: 32, yard: 24, rake: .07 }, { x: -26, top: 30, yard: 23, rake: .07 }],
    bridge: { ch: [29.5, 33], chw: 2.4, ct: 35, plat: [29, 34.6], wing: 5.8, wh: [29.4, 31.5], sl: 12.4 },
    aftHouse: { x0: -31, x1: -24, hw: 2.4, h: 2.1 }, gunSc: 1.15,
    guns: [[43, 0, 'fwd'], [18, -4.8, 'port'], [7, -4.8, 'port'], [-4, -4.8, 'port'], [18, 4.8, 'stbd'], [7, 4.8, 'stbd'], [-4, 4.8, 'stbd'], [-44, 0, 'aft']],
    davitBoats: [[-20, 6.6]], deckBoats: [[7, 5]],
    cowls: [[20, 2.0, 2.4, .34, PI], [-13, 2.0, 2.4, .34, PI]],
    crew: [[39, 0], [-38, 0], [-46, 1.6]],
  },
};

function warship(ctx) {
  const { c, F, K, mats, body, A, hero, L } = ctx, Hm = c.Hm, r = ctx.r;
  // amidships deckhouse; its roof is the boat deck
  const hs = L.house, hb = F.Hx((hs.x0 + hs.x1) / 2), yBD = hb + hs.h, hx = (hs.x0 + hs.x1) / 2, hl = hs.x1 - hs.x0;
  box(K, 'super', hx, hb + hs.h / 2, 0, hl, hs.h, hs.hw * 2);
  box(K, 'deck', hx, yBD + .03, 0, hl - .1, .06, hs.hw * 2 - .1);
  box(K, 'super', hx, yBD + .01, 0, hl + .25, .1, hs.hw * 2 + .25);                   // roof lip
  rectRail(K, hs.x0 + .1, hs.x1 - .1, -hs.hw + .1, hs.hw - .1, yBD + .06, hero ? 1.3 : 2.2);
  for (const s of [-1, 1]) {
    for (let x = hs.x0 + 2; x < hs.x1 - 1; x += hero ? 1.9 : 3.8) { if (r() < .2) continue; box(K, 'glass', x, hb + 1.55, s * (hs.hw + .02), .32, .32, .05); }
    for (const x of [hs.x0 + 3.5, hx, hs.x1 - 4.5]) box(K, 'dark', x, hb + .95, s * (hs.hw + .03), .8, 1.8, .06);
  }
  // funnels (the front one in its own group so it can topple)
  const [rx, rz] = L.fr, rake = L.rake || 0;
  L.funnels.forEach((fx, i) => {
    if (i === 0) {
      const g = new THREE.Group(); g.position.set(fx, yBD, 0); body.add(g); ctx.fun0 = g;
      const K0 = new Kit(); const top = funnel(K0, 0, 0, L.ftop - yBD, rx, rz, rake, hero); K0.build(mats, g);
      const a = new THREE.Object3D(); a.position.copy(top); a.name = 'funnelTop0'; g.add(a); A.funnelTops.push(a);
      K.add('darkDS', new THREE.CircleGeometry(1, 24), mat(fx, yBD + .02, 0, -PI / 2, 0, 0, rx * .95, rz * .95, 1));
    } else {
      const top = funnel(K, fx, yBD, L.ftop, rx, rz, rake, hero);
      const a = new THREE.Object3D(); a.position.copy(top); a.name = 'funnelTop' + i; body.add(a); A.funnelTops.push(a);
    }
    if (hero || i % 2 === 0) for (const s of [-1, 1]) for (const dx of [-1.2, 1.2])   // funnel guys
      rod(K, 'rope', V(fx + dx * .5, L.ftop - 3.2, s * rz * .6), V(fx + dx * 2.2, yBD + .1, s * (hs.hw - .2)), .03, 4);
  });
  // forecastle break bulkhead with doors
  for (const [a, b, dh] of c.raised) for (const xe of [a, b]) {
    if (xe <= -c.L / 2 + 1 || xe >= c.L / 2 - 1) continue;
    const wd = F.hw(xe) * 2 - .1, face = xe === a ? -1 : 1;
    box(K, 'super', xe + face * .1, Hm + dh / 2, 0, .9, dh + .05, wd);
    for (const z of [-wd / 4, wd / 4]) box(K, 'dark', xe + face * .58, Hm + .95, z, .06, 1.8, .8);
    if (hero) for (const z of [-wd * .42, -wd * .1, wd * .1, wd * .42]) box(K, 'glass', xe + face * .58, Hm + 1.6, z, .05, .3, .3);
  }
  // bridge: conning tower, chart house, open bridge with wings, wheelhouse
  const B = L.bridge, xc = (B.ch[0] + B.ch[1]) / 2, yfc = F.Hx(xc), chH = 2.6, yb = yfc + chH;
  K.add('grey', ucyl(24), mat(B.ct, F.Hx(B.ct) + 1.1, 0, 0, 0, 0, 1.45, 2.2, 1.45));
  K.add('dark', ucyl(24, true), mat(B.ct, F.Hx(B.ct) + 1.95, 0, 0, 0, 0, 1.47, .12, 1.47));
  K.add('grey', ucyl(24), mat(B.ct, F.Hx(B.ct) + 2.25, 0, 0, 0, 0, 1.52, .1, 1.52));
  box(K, 'super', xc, yfc + chH / 2, 0, B.ch[1] - B.ch[0], chH, B.chw * 2);
  windowsRow(K, -B.chw + .4, B.chw - .4, yfc + 1.7, B.ch[1] + .02, hero ? 5 : 3, .55, .55, 'x');
  for (const s of [-1, 1]) windowsRow(K, B.ch[0] + .5, B.ch[1] - .5, yfc + 1.7, s * (B.chw + .02), hero ? 3 : 2, .55, .55);
  const px0 = B.plat[0], px1 = B.plat[1];
  const wx0 = px1 - 2.1, cw = B.chw + .4;
  box(K, 'deck', (px0 + px1) / 2, yb + .04, 0, px1 - px0, .14, cw * 2);
  box(K, 'super', (px0 + px1) / 2, yb - .06, 0, px1 - px0 + .1, .12, cw * 2 + .1);
  for (const s of [-1, 1]) { box(K, 'deck', (wx0 + px1) / 2, yb + .04, s * (cw + B.wing) / 2, px1 - wx0, .14, B.wing - cw);
    box(K, 'super', (wx0 + px1) / 2, yb - .06, s * (cw + B.wing) / 2, px1 - wx0 + .1, .12, B.wing - cw + .05);
    rod(K, 'grey', V(wx0 + .3, yb - .1, s * (B.wing - .3)), V(wx0 + .3, yb - 1.6, s * (cw - .1)), .06, 6); }
  for (const s of [-1, 1]) for (const x of [px0 + .3, px1 - .3]) cyl(K, 'grey', x, (F.Hx(x) + yb) / 2, s * (cw - .3), .09, yb - F.Hx(x), 8);
  // dodger (canvas screen) across the front and wings, rails behind
  const dz = B.wing - .05;
  box(K, 'super', px1 - .03, yb + .5, 0, .06, .8, dz * 2);
  for (const s of [-1, 1]) box(K, 'super', (wx0 + px1) / 2, yb + .5, s * dz, px1 - wx0, .8, .06);
  for (const s of [-1, 1]) box(K, 'cover', px1 - .06, yb + .95, s * 1.6, .05, .35, 3.2);
  box(K, 'rail', px1 - .03, yb + 1.1, 0, .06, .05, dz * 2 + .1);
  for (const s of [-1, 1]) box(K, 'rail', (wx0 + px1) / 2, yb + 1.1, s * dz, px1 - wx0, .05, .06);
  for (const s of [-1, 1]) railLine(K, [V(wx0 + .05, yb + .1, s * dz), V(wx0 + .05, yb + .1, s * cw), V(px0 + .05, yb + .1, s * cw)], 1.1);
  for (let z = -dz; z <= dz + .01; z += 1.3) box(K, 'rail', px1 - .03, yb + .95, z, .04, .3, .04);
  railLine(K, [V(px0 + .05, yb + .1, -cw), V(px0 + .05, yb + .1, -B.chw), V(px0 + .05, yb + .1, B.chw), V(px0 + .05, yb + .1, cw)], 1.1);
  const wh = B.wh, wxc = (wh[0] + wh[1]) / 2, whH = 2.3;
  box(K, 'super', wxc, yb + .1 + whH / 2, 0, wh[1] - wh[0], whH, 3.4);
  box(K, 'super', wxc, yb + .14 + whH, 0, wh[1] - wh[0] + .5, .1, 3.9);
  windowsRow(K, -1.4, 1.4, yb + 1.55, wh[1] + .02, hero ? 5 : 3, .5, .75, 'x');
  for (const s of [-1, 1]) windowsRow(K, wh[0] + .3, wh[1] - .3, yb + 1.55, s * 1.72, 2, .6, .75);
  if (hero) {
    K.add('brass', ucyl(12), mat(px1 - .9, yb + .65, 0, 0, 0, 0, .2, 1.1, .2));                // binnacle
    K.add('brass', usph(12), mat(px1 - .9, yb + 1.27, 0, 0, 0, 0, .26, .2, .26));
    K.add('brass', ucyl(10), mat(px1 - .6, yb + .9, 1.6, 0, 0, 0, .12, .25, .12));              // voice pipes
    K.add('brass', ucyl(10), mat(px1 - .6, yb + .9, -1.6, 0, 0, 0, .12, .25, .12));
    K.add('brass', ucyl(14), mat(px1 - .6, yb + 1.0, .7, 0, 0, 0, .3, .1, .3));                 // engine telegraph
    K.add('dark', ucyl(10), mat(px1 - .6, yb + .5, .7, 0, 0, 0, .08, .9, .08));
    for (const s of [-1, 1]) searchlight(ctx, wx0 + .6, yb + .12, s * (B.wing - .7), .55, false);   // wing lamps (fixed)
  }
  for (const [s, k] of [[-1, 'lampR'], [1, 'lampG']]) { box(K, 'dark', px1 - 1.2, yb + 1.35, s * (B.wing + .08), .6, .35, .06); K.add(k, usph(8), mat(px1 - 1.0, yb + 1.35, s * (B.wing + .14), 0, 0, 0, .13)); }
  A.bridge = new THREE.Object3D(); A.bridge.position.set(px1 - 1.7, yb + .11, 0); A.bridge.name = 'bridge'; body.add(A.bridge);
  // masts, searchlight platform, rigging
  const mtops = L.masts.map((m, i) => {
    const yb0 = i === 0 ? F.Hx(m.x) : Hm, mp = mastPole(K, m.x, yb0, m.top, hero ? .34 : .3, m.rake || 0);
    const a = new THREE.Object3D(); a.position.copy(mp.top); a.name = 'mastTop' + i; body.add(a); A.mastTops.push(a);
    const yp = mp.at(m.yard); box(K, 'mast', yp.x, yp.y, 0, .22, .22, i === 0 ? 10 : 8);
    if (m.nest) { const n = mp.at(m.nest); K.add('grey', ucyl(16), mat(n.x, n.y, 0, 0, 0, 0, .85, 1.1, .85)); }
    // shrouds
    for (const s of [-1, 1]) for (const dx of [-1.5, -3.2, -4.9]) {
      const xe = m.x + dx, ye = F.Hx(xe), ze = s * (F.hw(xe) - .15), from = mp.at(Math.min(m.yard - 1, (i === 0 ? m.nest || m.yard - 4 : m.yard - 4)));
      rod(K, 'rope', from, V(xe, ye + .1, ze), .035, 4);
    }
    return { mp, yp, ...m };
  });
  const [fm, mm] = mtops;
  rod(K, 'rope', fm.mp.top, V(F.xb(F.Hx(c.L / 2)) - .3, F.Hx(c.L / 2 - .5) + .2, 0), .04, 4);   // forestay
  rod(K, 'rope', mm.mp.top, V(-c.L / 2 + 1.2, F.Hx(-c.L / 2 + 1) + 1.0, 0), .04, 4);          // backstay
  for (const z of hero ? [-4, -1.3, 1.3, 4] : [-3, 3]) rod(K, 'rope', V(fm.yp.x, fm.yp.y, z * 1.1), V(mm.yp.x, mm.yp.y, z * .9), .025, 3);   // W/T aerials
  for (const m of mtops) for (const s of [-1, 1]) rod(K, 'rope', V(m.yp.x, m.yp.y, s * (m === fm ? 4.8 : 3.8)), V(m.x + 1.5, F.Hx(m.x + 1.5) + 1, s * (F.hw(m.x + 1.5) - .3)), .02, 3);   // halyards
  // searchlight platform on the foremast (anchor: the operable lamp)
  const slx = fm.x + .7, sly = L.bridge.sl;
  K.add('grey', ucyl(20), mat(fm.x + .5, sly - .08, 0, 0, 0, 0, 1.75, .16, 1.75));
  K.add('grey', UBOX, mat(fm.x + .5, sly - .5, 0, 0, 0, 0, 1.2, .7, .12));
  for (const s of [-1, 1]) rod(K, 'grey', V(fm.x + 1.8, sly - .1, s * 1.0), V(fm.x + .2, sly - 2.6, s * .25), .07, 6);
  { const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; pts.push(V(fm.x + .5 + Math.cos(a) * 1.68, sly, Math.sin(a) * 1.68)); } railLine(K, pts, .95); }
  ctx.sl = searchlight(ctx, slx, sly, 0, 1, true); A.searchlight = ctx.sl.anchor;
  K.add('lampW', usph(8), mat(fm.x + .4, sly + 5, 0, 0, 0, 0, .16));                         // masthead light
  // after deckhouse with the after bridge and a fixed lamp
  const ah = L.aftHouse, ahx = (ah.x0 + ah.x1) / 2, ahy = Hm + ah.h;
  box(K, 'super', ahx, Hm + ah.h / 2, 0, ah.x1 - ah.x0, ah.h, ah.hw * 2);
  box(K, 'deck', ahx, ahy + .03, 0, ah.x1 - ah.x0 + 1.2, .08, ah.hw * 2 + 1.6);
  rectRail(K, ah.x0 - .5, ah.x1 + .5, -ah.hw - .7, ah.hw + .7, ahy + .07, hero ? 1.3 : 2.4);
  for (const s of [-1, 1]) for (const x of [ah.x0 + 1.5, ah.x1 - 1.5]) box(K, 'glass', x, Hm + 1.6, s * (ah.hw + .02), .32, .32, .05);
  searchlight(ctx, ah.x0 + 1, ahy + .07, 0, .8, false);
  // guns
  for (const [x, z, side] of L.guns) addGun(ctx, { x, z, side });
  // boats: davit boats outboard of the boat deck, the rest in crutches on it
  for (const [bx, len] of L.davitBoats) for (const s of [-1, 1]) {
    const zb = s * (hs.hw + 1.45), yg = yBD + 1.55;
    boat(K, bx, yg, zb, len, 1.9, .85);
    for (const dx of [-len / 2 + .55, len / 2 - .55]) {
      const { end } = elbow(K, 'greyS', bx + dx, yBD, s * (hs.hw - .2), 2.25, 1.65, .085, s > 0 ? PI / 2 : -PI / 2);
      rod(K, 'rope', end, V(bx + dx, yg + .05, zb), .025, 3);
    }
  }
  for (const [bx, len] of L.deckBoats) for (const s of [-1, 1]) {
    boat(K, bx, yBD + .95, s * 1.55, len, 1.7, .75);
    for (const dx of [-len / 3, len / 3]) box(K, 'wood', bx + dx, yBD + .2, s * 1.55, .2, .4, 1.4);
  }
  // cowl ventilators
  for (const [x, z, h, rr, ry] of L.cowls) for (const s of [-1, 1]) { const y = Math.abs(x - hx) < hl / 2 ? yBD : F.Hx(x); cowl(K, x, y, s * z, h, rr, ry); }
  // forecastle: breakwater, capstans, chain, anchors, jack staff
  const xBW = L.guns[0][0] + 4.4;
  for (const s of [-1, 1]) box(K, 'super', xBW, F.Hx(xBW) + .45, s * 1.5, .12, .9, 3.6, s * .55);
  const xCap = c.hawse - 3.5;
  for (const s of [-1, 1]) {
    K.add('dark', ucyl(16), mat(xCap, F.Hx(xCap) + .35, s * .95, 0, 0, 0, .42, .7, .42));
    K.add('dark', ucyl(16), mat(xCap, F.Hx(xCap) + .74, s * .95, 0, 0, 0, .55, .1, .55));
    const a = V(c.hawse - .4, F.Hx(c.hawse) + .12, s * (F.hw(c.hawse) - .45)), b = V(xCap, F.Hx(xCap) + .12, s * .95);
    bar(K, 'dark', a, b, .3, .12);
    if (hero) { const n = Math.floor(a.distanceTo(b) / .35); for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + .5) / n);
      K.add('dark', GC.link || (GC.link = new THREE.TorusGeometry(.13, .045, 4, 8)), mat(p.x, p.y + .08, p.z, i % 2 ? PI / 2 : 0, Math.atan2(-(b.z - a.z), b.x - a.x), 0, 1.3, 1, 1)); } }
    anchorProp(K, c.hawse + .3, F.Hx(c.hawse) - 2.1, s * (F.halfAt(c.hawse, F.Hx(c.hawse) - 2) + .28), s);
  }
  const jx = F.xb(F.Hx(c.L / 2)) - .6; cyl(K, 'mast', jx, F.Hx(c.L / 2) + 1.6, 0, .05, 3.2, 6);
  // quarterdeck: skylights and hatches
  for (const x of [ah.x0 - 4, ah.x0 - 13]) { box(K, 'super', x, Hm + .35, 0, 2.6, .7, 1.8); for (const s of [-1, 1]) box(K, 'glass', x, Hm + .78, s * .45, 2.3, .06, .7, 0, s * .35); }
  if (hero) { box(K, 'dark', 23, F.Hx(23) + .25, 0, 1.5, .5, 1.5); box(K, 'super', -48.5, Hm + .3, 0, 1.4, .6, 1.4); }
  // crew spots
  for (const [x, z] of L.crew) { const o = new THREE.Object3D(); o.position.set(x, F.Hx(x) + .08, z); o.name = 'crew'; body.add(o); A.crewSpots.push(o); }
  // Emden only: the fake 4th funnel (canvas on a wooden frame), rising from the boat deck
  if (L.fake !== undefined) fakeFunnel(ctx, L.fake, yBD, L.ftop, rx, rz);
  ctx.decalZones = { house: [hs.x0 + 1, hs.x1 - 1, hb + .3, yBD - .3, hs.hw], funnels: L.funnels.slice(1), fr: L.fr, yBD, ftop: L.ftop, bridge: [B.ch[1], yfc] };
}

function fakeFunnel(ctx, x, yb, yt, rx, rz) {
  const { mats, body, A } = ctx, h = yt - yb, NB = 8;
  const root = new THREE.Group(); root.position.set(x, yb, 0); root.name = 'fakeFunnel'; body.add(root);
  const rise = new THREE.Group(); root.add(rise);
  // canvas: open cylinder sagging between battens and between hoops, with wrinkles
  const g = new THREE.CylinderGeometry(1, 1, h, 48, 30, true); g.translate(0, h / 2, 0);
  const p = g.attributes.position, hoops = [0, .34, .67, 1];
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), ph = Math.atan2(X, Z), v = Y / h;
    const fb = ((ph + PI) / (TAU / NB)) % 1, sagH = Math.sin(PI * fb);
    let k = 0; while (k < hoops.length - 2 && v > hoops[k + 1]) k++;
    const lv = (v - hoops[k]) / (hoops[k + 1] - hoops[k]), sagV = Math.sin(PI * clamp01(lv));
    const inward = .2 * sagH * (.4 + .6 * sagV) + .05 * sagV + .018 * Math.sin(ph * 23 + Y * 2.1) * sagH;
    const rr = 1 - inward / ((rx + rz) / 2);
    p.setXYZ(i, X * rr * rx, Y - .05 * sagH * sagV * (v < .02 ? 0 : 1), Z * rr * rz);
  }
  g.computeVertexNormals();
  const K = new Kit(); K.add('canvas', g, null, { keepUV: true });
  for (let b = 0; b < NB; b++) { const a = -PI + b * TAU / NB; const bx = Math.sin(a) * rx * 1.01, bz = Math.cos(a) * rz * 1.01;
    box(K, 'wood', bx, h / 2, bz, .13, h, .13, a); }
  for (const f of hoops) K.add('wood', GC.hoop || (GC.hoop = new THREE.TorusGeometry(1, .06, 5, 32)), mat(0, Math.max(.06, Math.min(h - .05, f * h)), 0, PI / 2, 0, 0, rx * 1.02, rz * 1.02, 1));
  for (const s of [-1, 1]) box(K, 'wood', 0, .1, s * rz * .9, rx * 2.2, .2, .16);
  K.add('darkDS', new THREE.CircleGeometry(1, 24), mat(0, h - .9, 0, -PI / 2, 0, 0, rx * .9, rz * .9, 1));
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(K, 'rope', V(d * rx * .7, h - 1.6, s * rz * .7), V(d * 2.6, .05, s * 2.9), .025, 3);
  K.build(ctx.mats, rise);
  const top = new THREE.Object3D(); top.position.y = h; top.name = 'fakeFunnel'; rise.add(top);
  A.fakeFunnel = top; ctx.fake = { root, rise, h };
}

function merchant(ctx) {
  const { c, F, K, mats, body, A, hero } = ctx, Hm = c.Hm, r = ctx.r;
  // midship house, three tiers, white
  const t1 = [-14, 10, 6.2, 2.6], t2 = [-10.5, 8.2, 5.0, 2.4];
  box(K, 'super', (t1[0] + t1[1]) / 2, Hm + t1[3] / 2, 0, t1[1] - t1[0], t1[3], t1[2] * 2);
  const y2 = Hm + t1[3]; box(K, 'deck', (t1[0] + t1[1]) / 2, y2 + .03, 0, t1[1] - t1[0] - .1, .06, t1[2] * 2 - .1);
  box(K, 'super', (t2[0] + t2[1]) / 2, y2 + t2[3] / 2, 0, t2[1] - t2[0], t2[3], t2[2] * 2);
  const y3 = y2 + t2[3]; box(K, 'deck', (t2[0] + t2[1]) / 2, y3 + .03, 0, t2[1] - t2[0] - .1, .06, t2[2] * 2 - .1);
  rectRail(K, t1[0] + .1, t1[1] - .1, -t1[2] + .1, t1[2] - .1, y2 + .05, 1.8);
  rectRail(K, t2[0] + .1, t2[1] - .1, -t2[2] + .1, t2[2] - .1, y3 + .05, 1.8);
  for (const s of [-1, 1]) { windowsRow(K, t1[0] + 1, t1[1] - 1, Hm + 1.6, s * (t1[2] + .02), 12, .4, .4); windowsRow(K, t2[0] + 1, t2[1] - 1, y2 + 1.5, s * (t2[2] + .02), 9, .45, .45); }
  windowsRow(K, -t1[2] + 1, t1[2] - 1, Hm + 1.6, t1[1] + .02, 6, .45, .45, 'x');
  // bridge with wings and wheelhouse
  const bx0 = 3.6, bx1 = 8.0, yb = y3;
  box(K, 'super', (bx0 + bx1) / 2, yb + 1.2, 0, bx1 - bx0, 2.4, 6.4);
  windowsRow(K, -2.8, 2.8, yb + 1.5, bx1 + .02, 6, .6, .8, 'x');
  box(K, 'super', (bx0 + bx1) / 2, yb + 2.45, 0, bx1 - bx0 + .6, .12, 7.2);
  box(K, 'deck', bx1 - 1.0, yb + .04, 0, 2.0, .12, 15.2);
  box(K, 'cover', bx1 + .02, yb + .6, 0, .06, 1.0, 15.0);
  for (const s of [-1, 1]) { box(K, 'cover', bx1 - 1.0, yb + .6, s * 7.55, 2.0, 1.0, .06); cyl(K, 'super', bx1 - 1, (y2 + yb) / 2, s * 7.0, .08, yb - y2, 6); }
  for (const [s, k] of [[-1, 'lampR'], [1, 'lampG']]) K.add(k, usph(8), mat(bx1 - 1.2, yb + 1.3, s * 7.65, 0, 0, 0, .13));
  A.bridge = new THREE.Object3D(); A.bridge.position.set(bx1 - 1.0, yb + .1, 1.5); A.bridge.name = 'bridge'; body.add(A.bridge);
  // the tall funnel (buff with a black top), topples with damage
  const fx = -4.5, ftop = 24.5, frx = 2.0, frz = 1.7;
  const g = new THREE.Group(); g.position.set(fx, y3, 0); body.add(g); ctx.fun0 = g;
  const K0 = new Kit(); const top = funnel(K0, 0, 0, ftop - y3, frx, frz, .06, false, true); K0.build(mats, g);
  const a = new THREE.Object3D(); a.position.copy(top); a.name = 'funnelTop0'; g.add(a); A.funnelTops.push(a);
  K.add('darkDS', new THREE.CircleGeometry(1, 24), mat(fx, y3 + .02, 0, -PI / 2, 0, 0, frx * .95, frz * .95, 1));
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(K, 'rope', V(fx + d * .9, ftop - 3, s * 1.1), V(fx + d * 3.5, y3 + .1, s * 4.6), .03, 3);
  // masts with derricks, hatches with tarpaulins
  const masts = [[27, 25, 1], [-27, 24, -1]];
  for (const [mx, mtop, dir] of masts) {
    const mp = mastPole(K, mx, Hm, mtop, .32, 0);
    const o = new THREE.Object3D(); o.position.copy(mp.top); o.name = 'mastTop'; body.add(o); A.mastTops.push(o);
    box(K, 'mast', mx, 15, 0, .5, .3, 3.5);
    for (const s of [-1, 1]) {
      const foot = V(mx + dir * .5, Hm + 1.6, s * .6), tip = V(mx + dir * 10.5, Hm + 6.8, s * 1.4);
      rod(K, 'mast', foot, tip, .14, 8); rod(K, 'rope', tip, V(mx, 14.5, s * .3), .03, 3);
      rod(K, 'rope', tip, V(tip.x, Hm + 2.2, s * 2.2), .02, 3);
      for (const dx of [-1.6, -3.4]) rod(K, 'rope', mp.at(14), V(mx + dx, F.Hx(mx + dx) + .1, s * (F.hw(mx + dx) - .2)), .03, 3);
    }
    box(K, 'mast', mx, Hm + 1, 0, 1.4, 2, 1.4);   // winch house
    for (const s of [-1, 1]) K.add('dark', ucyl(12), mat(mx + dir * 1.6, Hm + .5, s * 1.6, PI / 2, 0, 0, .35, .8, .35));
  }
  rod(K, 'rope', A.mastTops[0].position, V(F.xb(F.Hx(c.L / 2)) - .3, F.Hx(c.L / 2) + .2, 0), .04, 4);
  rod(K, 'rope', A.mastTops[0].position, A.mastTops[1].position, .03, 3);
  rod(K, 'rope', A.mastTops[1].position, V(-c.L / 2 + 1.5, F.Hx(-c.L / 2 + 1) + 1, 0), .04, 4);
  for (const hx of [34, 17.5, -19, -33.5]) {
    box(K, 'super', hx, Hm + .45, 0, 6.2, .9, 5.2);
    box(K, 'tarp', hx, Hm + 1.0, 0, 6.0, .3, 5.0);
    for (let i = -2; i <= 2; i++) box(K, 'dark', hx + i * 1.4, Hm + 1.17, 0, .06, .06, 5.06);
  }
  // boats on the boat deck (top of tier 2), cowls
  for (const bx of [-8, -1]) for (const s of [-1, 1]) {
    const zb = s * (t2[2] + 1.2), yg = y3 + 1.4; boat(K, bx, yg, zb, 6, 1.8, .8);
    for (const dx of [-2.4, 2.4]) { const { end } = elbow(K, 'super', bx + dx, y3, s * (t2[2] - .2), 2.1, 1.4, .08, s > 0 ? PI / 2 : -PI / 2); rod(K, 'rope', end, V(bx + dx, yg, zb), .02, 3); }
  }
  for (const [x, z, h] of [[-9.5, 2.2, 3.4], [.2, 2.4, 2.8]]) for (const s of [-1, 1]) cowl(K, x, y3, s * z, h, .42, PI);
  for (const s of [-1, 1]) cowl(K, 41, F.Hx(41), s * 2.4, 1.4, .3, 0);
  // forecastle / poop bulkheads, anchors, capstan
  for (const xe of [38, -38]) { const wd = F.hw(xe) * 2 - .1; box(K, 'super', xe + (xe > 0 ? .1 : -.1), Hm + 1.2, 0, .9, 2.45, wd);
    for (const z of [-wd / 4, wd / 4]) box(K, 'dark', xe - Math.sign(xe) * .58, Hm + .95, z, .06, 1.8, .8); }
  rectRail(K, -45, -40, -3, 3, F.Hx(-42) + .05, 1.6, 1.0);
  box(K, 'super', -42.5, F.Hx(-42.5) + 1.1, 0, 5, 2.2, 6);   // poop deckhouse (steering gear)
  for (const s of [-1, 1]) {
    K.add('dark', ucyl(16), mat(c.hawse - 3.5, F.Hx(c.hawse - 3.5) + .35, s * 1.0, 0, 0, 0, .45, .7, .45));
    bar(K, 'dark', V(c.hawse - .4, F.Hx(c.hawse) + .12, s * (F.hw(c.hawse) - .45)), V(c.hawse - 3.5, F.Hx(c.hawse - 3.5) + .12, s * 1.0), .3, .12);
    anchorProp(K, c.hawse + .3, F.Hx(c.hawse) - 2.1, s * (F.halfAt(c.hawse, F.Hx(c.hawse) - 2) + .28), s);
  }
  K.add('lampW', usph(8), mat(27.4, 18, 0, 0, 0, 0, .16));
  for (const [x, z] of [[30, -3], [20, 4], [-25, 0], [-44, 2]]) { const o = new THREE.Object3D(); o.position.set(x, F.Hx(x) + .08, z); body.add(o); A.crewSpots.push(o); }
  A.searchlight = null;
  ctx.decalZones = { house: [t1[0] + 1, t1[1] - 1, Hm + .3, y2 - .3, t1[2]], funnels: [], fr: [frx, frz], yBD: y3, ftop, bridge: [bx1, yb] };
}

// ---------------------------------------------------------------- damage decals (scorch + shell holes in 4 tiers)
function buildDecals(ctx) {
  const { c, F, mats, body, hero } = ctx, r = rng(990 + c.L), z = ctx.decalZones, KS = new Kit();
  const add = (type, p, n, size) => {
    const tier = Math.min(3, Math.floor(r() * 4)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.clone().normalize());
    q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), r() * TAU));
    KS.add(type + tier, GC.dplane || (GC.dplane = new THREE.PlaneGeometry(1, 1)), new THREE.Matrix4().compose(p, q, V(size, size * (.8 + r() * .4), 1)), { keepUV: true });
  };
  const nH = hero ? 1 : .6;
  for (let i = 0; i < 16 * nH; i++) {   // hull sides: a shell hole with a soot plume above it
    const x = (r() - .5) * c.L * .78, s = r() < .5 ? -1 : 1, H = F.Hx(x), y = 1.0 + r() * (H - 2.2);
    add('hole', V(x, y, s * (F.halfAt(x, y) + .05)), V(0, 0, s), .9 + r() * 1.0);
    const y2 = Math.min(H - .6, y + 1.1); add('scorch', V(x + (r() - .5) * .6, y2, s * (F.halfAt(x, y2) + .04)), V(0, 0, s), 1.6 + r() * 1.4);
  }
  const [hx0, hx1, hy0, hy1, hhw] = z.house;
  for (let i = 0; i < 10 * nH; i++) { const s = r() < .5 ? -1 : 1, hole = r() < .35;
    add(hole ? 'hole' : 'scorch', V(mix(hx0, hx1, r()), mix(hy0, hy1, r()), s * (hhw + .04)), V(0, 0, s), hole ? .9 + r() * .7 : 2.4 + r() * 2.4); }
  for (const fx of z.funnels) for (let i = 0; i < 4; i++) {
    const a = r() * TAU, y = mix(z.yBD + 2, z.ftop - 2.5, r()), n = V(Math.cos(a) / z.fr[0], 0, Math.sin(a) / z.fr[1]);
    add(r() < .6 ? 'hole' : 'scorch', V(fx + Math.cos(a) * (z.fr[0] + .03), y, Math.sin(a) * (z.fr[1] + .03)), n, .9 + r() * 1.0);
  }
  for (let i = 0; i < 3; i++) add('scorch', V(z.bridge[0] + .04, z.bridge[1] + .6 + r() * 1.6, (r() - .5) * 4), V(1, 0, 0), 1.5 + r() * 1.5);
  for (let i = 0; i < 9 * nH; i++) { const x = (r() - .5) * c.L * .8; add('scorch', V(x, F.Hx(x) + .2, (r() - .5) * F.hw(x) * 1.4), V(0, 1, 0), 2 + r() * 3.5); }
  const geos = KS.merged(), out = [];
  for (const k in geos) {
    const type = k.slice(0, -1), tier = +k.slice(-1), tx = decalTex(type);
    const m = std({ map: tx.map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      emissive: type === 'hole' ? 0xFF6A1A : 0x000000, emissiveMap: tx.em || null, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(geos[k], m); mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.visible = false; body.add(mesh);
    out.push({ mesh, tier, type });
  }
  ctx.decals = out;
}
// bent rails: a starboard rail section that bends outward with damage
function bentRails(ctx) {
  const { F, mats, body } = ctx, x0 = ctx.kind === 'merchant' ? -30 : -9, x1 = x0 + 7, K = new Kit(), pts = [];
  const y0 = F.Hx(x0 + 3.5); for (let x = x0; x <= x1 + .01; x += 1.4) pts.push(V(x - x0, F.Hx(x) - y0, F.hw(x0 + 3.5) - F.hw(x)));
  const g = new THREE.Group(); g.position.set(x0, y0, F.hw(x0 + 3.5) - .14); body.add(g);
  railLine(K, pts, 1.05); K.build(mats, g); ctx.bent = g;
}

// ---------------------------------------------------------------- flags
function makeFlag(kind, fw, fh) {
  const g = new THREE.PlaneGeometry(fw, fh, 16, 9); g.translate(fw / 2, -fh / 2, 0); g.scale(-1, 1, 1);
  const m = new THREE.Mesh(g, std({ map: flagTex(kind), side: THREE.DoubleSide, roughness: .9 })); m.castShadow = true;
  m.userData.base = g.attributes.position.array.slice(); m.userData.fw = fw; return m;
}
function waveFlag(m, t, ph) {
  const p = m.geometry.attributes.position, b = m.userData.base, fw = m.userData.fw;
  for (let i = 0; i < p.count; i++) {
    const bx = b[i * 3], by = b[i * 3 + 1], d = -bx / fw;
    const w = Math.sin(d * 6.2 - t * 7.3 + by * .7 + ph) + .35 * Math.sin(d * 13 - t * 12.1 + ph * 2);
    p.setXYZ(i, bx * (1 - .035 * d * (1 + Math.sin(t * 3 + ph))), by - .1 * d * d, fw * .1 * d * w);
  }
  p.needsUpdate = true; m.geometry.computeVertexNormals();
}

// ---------------------------------------------------------------- makeShip
export function makeShip(kind = 'emden', opts = {}) {
  if (!KINDS[kind]) throw new Error('makeShip: unknown kind ' + kind);
  const c = { ...KINDS[kind], kind, ...(opts.config || {}) };
  const hero = !!c.hero && opts.detail !== 'lite';
  const F = hullFns(c);
  let Htop = 0; for (let x = -c.L / 2; x <= c.L / 2; x += 1) Htop = Math.max(Htop, F.Hx(x)); Htop += .4;
  const mats = makeMats(c, F, Htop, hero);
  const group = new THREE.Group(); group.name = 'ship:' + kind;
  const body = new THREE.Group(); body.name = 'body'; group.add(body);
  const A = { guns: [], funnelTops: [], mastTops: [], crewSpots: [], fakeFunnel: null, searchlight: null };
  const K = new Kit(), N = hero ? 170 : 110;
  const ctx = { c, F, K, mats, body, A, hero, kind, L: LAYOUT[kind], r: rng((opts.seed ?? 7) * 31 + c.L) };
  K.add('hull', hullGeo(c, F, Htop, N), null, { keepUV: true });
  K.add('deck', deckGeo(c, F, N));
  // deck-edge rails (bow to stern, both sides)
  const bx0 = kind === 'merchant' ? -30 : -9, bx1 = bx0 + 7;   // starboard section bx0..bx1 is the bendable one (bentRails)
  for (const s of [-1, 1]) {
    const pts = []; for (let x = -c.L / 2 + .5; x < c.L / 2 - 1.3; x += hero ? 1.5 : 2.4) { const w = F.hw(x); if (w < .35) continue; pts.push(V(x, F.Hx(x), s * (w - .14))); }
    if (s > 0) { railLine(K, pts.filter(p => p.x < bx0 - .2)); railLine(K, pts.filter(p => p.x > bx1 + .2)); } else railLine(K, pts);
  }
  if (kind === 'merchant') merchant(ctx); else warship(ctx);
  // stern flagstaff + ensign
  const xsf = F.xs(F.Hx(-c.L / 2)) + 1.0, ysf = F.Hx(-c.L / 2 + 1), staffH = kind === 'merchant' ? 5 : 6.5;
  cyl(K, 'mast', xsf, ysf + staffH / 2, 0, .07, staffH, 8);
  K.add('lampW', usph(8), mat(xsf + .3, ysf + 1.2, 0, 0, 0, 0, .14));
  const [fw, fh] = c.flagSize, flag = makeFlag(c.flag, fw, fh); flag.position.set(xsf - .08, ysf + staffH - .1, 0); body.add(flag);
  A.sternFlag = new THREE.Object3D(); A.sternFlag.position.set(xsf, ysf + staffH, 0); A.sternFlag.name = 'sternFlag'; body.add(A.sternFlag);
  A.bow = new THREE.Object3D(); A.bow.position.set(F.xb(F.Hx(c.L / 2)), F.Hx(c.L / 2), 0); A.bow.name = 'bow'; body.add(A.bow);
  A.stern = new THREE.Object3D(); A.stern.position.set(F.xs(ysf), ysf, 0); A.stern.name = 'stern'; body.add(A.stern);
  K.build(mats, body);
  bentRails(ctx); buildDecals(ctx);
  const SOOT = new THREE.Color(0x26221F), BURN = new THREE.Color(0x3A2C22);

  function update(t = 0, s = {}) {
    body.position.y = (s.heave || 0) - (s.sink || 0);
    body.rotation.set((s.roll || 0) + (s.list || 0), 0, s.pitch || 0);
    const lit = !!s.lightsOn, dmg = clamp01(s.damage || 0);
    mats.hull.emissiveIntensity = lit ? 1.5 : 0; mats.glass.emissiveIntensity = lit ? 1.3 : 0;
    mats.lampW.emissiveIntensity = mats.lampR.emissiveIntensity = mats.lampG.emissiveIntensity = lit ? 3 : 0;
    // searchlight: yaw/pitch in the ship frame, +Z of the anchor is the beam
    const sl = s.searchlight || {};
    mats.lens.emissiveIntensity = sl.on ? 9 : 0;
    if (ctx.sl) { ctx.sl.yaw.rotation.y = PI / 2 + (sl.yaw || 0); ctx.sl.pitch.rotation.x = -(sl.pitch || 0); }
    // guns
    A.guns.forEach((g, i) => {
      const yw = Array.isArray(s.gunsYaw) ? s.gunsYaw[i] : s.gunsYaw, pt = Array.isArray(s.gunsPitch) ? s.gunsPitch[i] : s.gunsPitch;
      const rc = Array.isArray(s.recoil) ? s.recoil[i] : s.recoil, [cen, half, rest] = g.arc;
      const want = yw === undefined || yw === null ? rest : yw;
      g.pivot.rotation.y = cen + Math.max(-half, Math.min(half, wrapA(want - cen)));
      g.pitch.rotation.z = Math.max(-.1, Math.min(.5, pt || 0));
      g.recoil.position.x = -.65 * g.sc * clamp01(rc || 0);
    });
    // fake funnel
    if (ctx.fake) { const k = clamp01(s.fakeFunnel || 0); ctx.fake.root.visible = k > .002;
      ctx.fake.rise.scale.set(1, Math.max(.02, k), 1); ctx.fake.rise.rotation.z = .025 * Math.sin(t * 2.1) * (1 - k) * (k > 0 ? 1 : 0); }
    // damage: soot on paint, decals by tier, embers in holes, bent rails, front funnel topples past .6
    for (const k of ['grey', 'greyDS', 'greyS', 'greySDS', 'super', 'rail', 'funnel', 'mast', 'boat']) mats[k].color.copy(mats[k].userData.base).lerp(SOOT, dmg * .42);
    mats.hull.color.copy(mats.hull.userData.base).lerp(BURN, dmg * .25); mats.deck.color.copy(mats.deck.userData.base).lerp(BURN, dmg * .35);
    for (const d of ctx.decals) { const o = clamp01((dmg - d.tier * .2 - .02) / .18); d.mesh.visible = o > 0; d.mesh.material.opacity = o;
      if (d.type === 'hole') d.mesh.material.emissiveIntensity = o * (.9 + .4 * Math.sin(t * 9 + d.tier * 2)); }
    if (ctx.bent) { const b = smooth(clamp01((dmg - .3) / .4)); ctx.bent.rotation.set(b * .9, 0, b * .15); }
    if (ctx.fun0) { const f = smooth(clamp01((dmg - .6) / .3)); ctx.fun0.rotation.set(f * 1.22, 0, -f * .12); }
    // flags wave
    waveFlag(flag, t, c.L * .1);
  }
  update(0, {});
  return { group, kind, length: c.L, beam: c.B, anchors: A, update, deckY: F.Hx, halfWidth: F.hw, materials: mats };
}
export const SHIP_KINDS = Object.keys(KINDS);
