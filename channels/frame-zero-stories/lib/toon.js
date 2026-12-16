// toon.js — Segment Zero-style toon people for the Emden Short (our own characters, same visual language):
// big cream heads with a thick plum-black outline and brush-ink painted faces, 3D outlined costumes and hats,
// thin black stick limbs with dark mitts. Built in 3D with a joint-angle rig + two-bone IK.
//
//   const t = makeToon('shopkeeper', { seed: 3, height: 1.75, colors: { shirt: 0xffffff }, face: 'shout', prop: 'towel' });
//   scene.add(t.group);  t.pose(POSES.point);  t.face('shout');  t.update(time);
//   t.pose(blend(POSES.stand, POSES.cheer, k))  ·  t.pose(POSES.walk(phase))  — move the root STRIDE.walk*t.scale per phase
//   const bike = makeBicycle(); bike.mount(boy); bike.update(t, { crank, steer, lean }); boy.ride(bike);
//   const crowd = makeCrowd({ n: 40, seed: 7, path: u => v3(...), width: 4, speed: 1.5, t0: 0 }); crowd.update(t);
//
// Rig units: the rig is built at a base size (bare head top at 1.47) and scaled by height / 1.6 (hair/hat on top).
// Every toon faces +Z, feet on y = 0 at its group origin. pose()/update() are pure in their inputs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PAL, addOutline, rng, hash1, noise1, ctex, mix, clamp01 } from './core.js';

const V3 = THREE.Vector3;
// ---------- rig dimensions (base units) ----------
export const DIMS = { hipY: .59, hipX: .075, thigh: .27, shin: .27, ankle: .05, shX: .165, shY: .36, upper: .25, fore: .235,
  neckY: .43, headUp: .22, headR: .23, headSX: 1.08, limbR: .019, hand: .044 };
const D = DIMS;
export const BASE_H = 1.6;                                  // height → scale = height / BASE_H
export const STRIDE = { walk: .84, run: 1.5 };              // root distance per gait cycle (phase 0→1) at scale 1
const OW = { head: .022, body: .019, small: .013, hat: .02 };  // outline widths (base units)
const INK = PAL.ink, LIMB = 0x221B20;

// ---------- caches (shared by every toon: a crowd of 40 reuses geometry, materials and face textures) ----------
const GEO = new Map(), MAT = new Map(), TEX = new Map();
const cached = (m, k, f) => { let v = m.get(k); if (v === undefined) { v = f(); m.set(k, v); } return v; };
const hex = c => '#' + new THREE.Color(c).getHexString();

// non-uniform scale with correct normals (keeps inverted-hull outlines smooth)
function squash(g, sx, sy, sz) {
  g.scale(sx, sy, sz); const n = g.attributes.normal, v = new V3();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); v.set(v.x / sx, v.y / sy, v.z / sz).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
// lathe from (r, y) points listed bottom → top; seam at the back; v = height fraction (textures by height)
function lathe(key, pts, { seg = 28, sx = 1, sz = .74 } = {}) {
  return cached(GEO, 'lathe:' + key, () => {
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, Math.PI, Math.PI * 2);
    const ys = pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - y0) / (y1 - y0 || 1));
    return squash(g, sx, 1, sz);
  });
}
const unitCyl = () => cached(GEO, 'limb', () => new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, -.5, 0));
const sphere = (k, r, sx = 1, sy = 1, sz = 1, ws = 24, hs = 16) => cached(GEO, `sph:${k}`, () => squash(new THREE.SphereGeometry(r, ws, hs), sx, sy, sz));

// ---------- textures ----------
function tex(key) {
  return cached(TEX, key, () => {
    const [kind, a, b] = key.split('|'), r = rng(key.length * 977 + key.charCodeAt(key.length - 1));
    if (kind === 'fabric') return ctex(256, 256, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(70,55,50,${r() * .09})`; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); }
      g.globalAlpha = .05; g.strokeStyle = '#000'; for (let y = 0; y < h; y += 4) { g.beginPath(); g.moveTo(0, y + r()); g.lineTo(w, y + r()); g.stroke(); }
    }, [2, 2]);
    if (kind === 'plaid' || kind === 'check') return ctex(256, 256, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
      const step = kind === 'plaid' ? 64 : 32;
      for (let i = 0; i < w; i += step) {
        g.globalAlpha = .55; g.fillRect(i, 0, step * .25, h); g.fillRect(0, i, w, step * .25);
        g.globalAlpha = .35; g.fillRect(i + step * .55, 0, step * .08, h); g.fillRect(0, i + step * .55, w, step * .08);
      }
      g.globalAlpha = 1; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r() * .07})`; g.fillRect(r() * w, r() * h, 2, 2); }
    }, kind === 'plaid' ? [3, 2] : [2, 4]);
    if (kind === 'border') return ctex(64, 512, (g, w, h) => {      // cloth with a woven border at the hem (v = 0 is the hem)
      g.fillStyle = a; g.fillRect(0, 0, w, h);
      g.fillStyle = b; g.fillRect(0, h * .86, w, h * .14); g.fillStyle = '#E8C04A'; g.fillRect(0, h * .84, w, h * .018); g.fillRect(0, h * .965, w, h * .012);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * .08})`; g.fillRect(r() * w, r() * h, 2, 2); }
    }, [6, 1]);
    if (kind === 'stripe') return ctex(64, 512, (g, w, h) => {      // T-shirt chest stripe (v from hem)
      g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(0, h * (1 - .66), w, h * .1); g.fillRect(0, h * (1 - .5), w, h * .035);
    }, [1, 1]);
    if (kind === 'wrap') return ctex(128, 128, (g, w, h) => {       // turbans, puttees: diagonal folds
      g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,25,20,.22)'; g.lineWidth = 7;
      for (let i = -w; i < 2 * w; i += 26) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + w * .6, 0); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3;
      for (let i = -w + 10; i < 2 * w; i += 26) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + w * .6, 0); g.stroke(); }
    }, [5, 2]);
    if (kind === 'weave') return ctex(128, 128, (g, w, h) => {
      g.fillStyle = a; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = ((x + y) / 16) % 2 ? 'rgba(60,35,15,.35)' : 'rgba(255,230,180,.2)'; g.fillRect(x, y, 16, 8); }
    }, [6, 2]);
    if (kind === 'capband') return ctex(1024, 64, (g, w, h) => {    // German sailor cap tally: S.M.S. EMDEN in gold
      g.fillStyle = '#141216'; g.fillRect(0, 0, w, h); g.fillStyle = '#D9B04A'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('S.M.S. EMDEN', w * .5, h * .55);
    }, [1, 1]);
    if (kind === 'collar') return ctex(256, 256, (g, w, h) => {     // sailor collar with three white tapes
      g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = '#F4F2EA';
      for (const k of [10, 26, 42]) { g.fillRect(k, k, w - 2 * k, 6); g.fillRect(k, k, 6, h - k); g.fillRect(w - k - 6, k, 6, h - k); }
    }, [1, 1]);
    throw new Error('unknown texture ' + key);
  });
}

// ---------- materials ----------
function mat(color, { map = 'fabric', rough = .86, emi = 0, metal = 0, side, transparent } = {}) {
  const key = `${hex(color)}|${map}|${rough}|${emi}|${metal}|${side || ''}`;
  return cached(MAT, key, () => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map: map ? tex(map) : null });
    if (side) m.side = side;
    if (emi) { m.emissive = new THREE.Color(color); m.emissiveIntensity = emi; }
    return m;
  });
}
const skinMat = c => mat(c, { map: null, rough: .9, emi: .14 });
const limbMat = () => mat(LIMB, { map: null, rough: .55 });

// ---------- brush-ink faces ----------
// Face coordinates: x, y in [-1, 1] across the front of the head (y up), drawn onto a decal cap with planar UVs, so what
// you draw is what the camera sees from the front. Strokes are variable-width polygons with ragged, tapered edges.
function faceCanvasTools(g, S, seed) {
  const r = rng(seed), P = (x, y) => [(.5 + .5 * x) * S, (.5 - .5 * y) * S];
  const qb = (a, c, b, n = 28) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t;
    o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return o; };
  let sd = seed * .37;
  function brush(pts, w, { taper = [.2, .3], rag = .16, color = INK, min = .28 } = {}) {
    if (pts.length < 8) { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12;
      o.push([mix(pts[i][0], pts[i + 1][0], t), mix(pts[i][1], pts[i + 1][1], t)]); } o.push(pts[pts.length - 1]); pts = o; }
    const n = pts.length, L = [], R = []; sd += 3.1;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const tp = clamp01(Math.min(t / taper[0], (1 - t) / taper[1]));
      const ww = w * .5 * (min + (1 - min) * Math.sqrt(tp));
      const jl = 1 + rag * (noise1(t * 7, sd) + .35 * (r() - .5)), jr = 1 + rag * (noise1(t * 7, sd + 9) + .35 * (r() - .5));
      L.push([pts[i][0] - dy * ww * jl, pts[i][1] + dx * ww * jl]); R.push([pts[i][0] + dy * ww * jr, pts[i][1] - dx * ww * jr]);
    }
    g.fillStyle = color; g.beginPath(); g.moveTo(...P(...L[0]));
    for (const p of L) g.lineTo(...P(...p));
    const e = pts[n - 1], ew = Math.hypot(L[n - 1][0] - e[0], L[n - 1][1] - e[1]);
    g.arc(...P(...e), ew * .5 * S, 0, Math.PI * 2);   // soft round end
    for (let i = n - 1; i >= 0; i--) g.lineTo(...P(...R[i]));
    g.closePath(); g.fill();
    const s = pts[0], sw = Math.hypot(L[0][0] - s[0], L[0][1] - s[1]); g.beginPath(); g.arc(...P(...s), sw * .5 * S, 0, Math.PI * 2); g.fill();
  }
  function blob(cx, cy, rx, ry, { color = INK, rot = 0, rag = .06, start = 0, end = Math.PI * 2, flat = false } = {}) {
    const n = 56; g.fillStyle = color; g.beginPath(); sd += 2.3;
    for (let i = 0; i <= n; i++) {
      const a = start + (end - start) * i / n, k = 1 + rag * noise1(i * .45, sd);
      const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
      const p = P(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot));
      i ? g.lineTo(...p) : g.moveTo(...p);
    }
    g.closePath(); g.fill();
  }
  function poly(pts, color) { g.fillStyle = color; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...P(...p)) : g.moveTo(...P(...p))); g.closePath(); g.fill(); }
  return { r, P, qb, brush, blob, poly };
}

// expression = which eyes / brows / mouth; style = per-character marks (moustache, beard, freckles, bindi, blush)
const EXPR = {
  neutral:    { eyes: 'dot',   brows: [.30, .31, .03, .055], mouth: 'line' },
  smirk:      { eyes: 'lid',   brows: [.30, .40, .05, .06], browR: [.27, .28, 0, .06], mouth: 'smirk', lid: .02 },
  grin:       { eyes: 'happy', brows: [.36, .40, .04, .055], mouth: 'grin', blush: true },
  shout:      { eyes: 'small', brows: [.16, .36, -.02, .085], mouth: 'shout' },
  shock:      { eyes: 'wide',  brows: [.44, .46, .07, .05], mouth: 'o' },
  scared:     { eyes: 'shiny', brows: [.38, .26, .02, .05], mouth: 'wavy', sweat: true },
  determined: { eyes: 'lid',   brows: [.20, .31, -.01, .085], mouth: 'firm', lid: -.03 },
  sleepy:     { eyes: 'heavy', brows: [.24, .22, .0, .05], mouth: 'small' },
};
export const FACES = Object.keys(EXPR);

function drawFace(g, S, style, exprName, blink) {
  const E = EXPR[exprName] || EXPR.neutral, st = style;
  const { r, P, qb, brush, blob, poly } = faceCanvasTools(g, S, 11 + exprName.length * 7 + (st.seed || 0));
  const ey = -.02, ex = .33;
  const mY = st.moustache === 'thick' ? -.56 : st.beard ? -.5 : -.48;
  // --- marks under the ink ---
  if (st.beard) {   // trimmed beard along the jaw, mouth kept clear
    const c = st.beardColor || '#5E4A3C';
    const out = [[-.74, .12], ...qb([-.74, -.1], [-.66, -1.02], [0, -1.0]), ...qb([0, -1.0], [.66, -1.02], [.74, -.1]), [.74, .12], [.66, .12]];
    const inn = [...qb([.6, -.12], [.34, -.74], [0, -.72]), ...qb([0, -.72], [-.34, -.74], [-.6, -.12]), [-.66, .12]];
    poly([...out, ...inn], c);
    for (let i = 0; i < 90; i++) { const a = r() * Math.PI, rr = .62 + r() * .32; const x = Math.cos(a) * rr * .72, y = -.3 - Math.sin(a) * rr * .62;
      if (Math.abs(x) < .4 && y > -.68) continue; brush([[x, y], [x + (r() - .5) * .03, y - .05]], .016, { color: 'rgba(30,20,18,.45)', rag: .1 }); }
  }
  if (E.blush || st.blush) for (const s of [-1, 1]) blob(s * .5, -.27, .12, .07, { color: 'rgba(240,120,120,.28)', rag: .1 });
  if (st.freckles) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) blob(s * (.4 + r() * .16), -.17 - r() * .13, .016, .016, { color: '#C27A52' });
  if (st.bindi) blob(0, .37, .04, .04, { color: '#C81F2E', rag: .02 });
  if (st.namam) { brush([[0, .25], [0, .52]], .035, { color: '#C8312E', taper: [.1, .1] }); }
  // --- eyes ---
  const eyeType = blink && !['happy', 'heavy'].includes(E.eyes) ? 'closed' : E.eyes;
  for (const s of [-1, 1]) {
    const cx = s * ex, cy = ey;
    switch (eyeType) {
      case 'dot': blob(cx, cy, .062, .088); break;
      case 'small': blob(cx, cy - .01, .05, .066); break;
      case 'shiny': blob(cx, cy, .066, .09); blob(cx + .022, cy + .035, .018, .018, { color: '#FFFAEE' }); break;
      case 'wide': blob(cx, cy, .12, .13, { color: '#FFFFFF', rag: .02 });
        brush(qb([cx - .12, cy], [cx, cy + .27], [cx + .12, cy]), .035, { taper: [.15, .15] });
        brush(qb([cx + .12, cy], [cx, cy - .27], [cx - .12, cy]), .035, { taper: [.15, .15] });
        blob(cx + s * -.01, cy - .005, .045, .05); break;
      case 'lid': {   // half-lid: flat lid line, half-disc pupil underneath (the close-up "hunting" look)
        const tl = (E.lid || 0) * s;    // + raises the outer end
        blob(cx, cy + .02, .1, .088, { start: Math.PI, end: Math.PI * 2, rag: .04 });
        brush([[cx - .16, cy + .025 - tl], [cx + .16, cy + .025 + tl]], .05, { taper: [.12, .3] }); break;
      }
      case 'heavy': blob(cx, cy - .02, .07, .045, { start: Math.PI, end: Math.PI * 2, rag: .04 });
        brush([[cx - .12, cy - .02], [cx + .12, cy - .03]], .04, { taper: [.2, .3] }); break;
      case 'happy': brush(qb([cx - .1, cy - .04], [cx, cy + .13], [cx + .1, cy - .04]), .048, { taper: [.2, .2] }); break;
      case 'closed': brush(qb([cx - .1, cy + .01], [cx, cy - .07], [cx + .1, cy + .01]), .042, { taper: [.2, .2] }); break;
    }
  }
  // --- brows: [inner y, outer y, arch, width]; drawn inner → outer, thick at the inner end ---
  for (const s of [-1, 1]) {
    const b = (s > 0 && E.browR) ? E.browR : E.brows, [iy, oy, arch, w] = b;
    const a = [s * .15, iy], c = [s * .62, oy], m = [s * .385, (iy + oy) / 2 + arch];
    brush(qb(a, m, c), w * (st.browW || 1), { taper: [.06, .55], min: .3 });
  }
  // --- moustache over the upper lip ---
  if (st.moustache === 'thick' || st.moustache === 'walrus') {
    const mc = st.mColor || '#2A2224', w = st.moustache === 'walrus' ? .42 : .38;
    const top = [...qb([-w, -.4], [-.2, -.18], [0, -.24]), ...qb([0, -.24], [.2, -.18], [w, -.4])];
    const bot = [...qb([w, -.4], [w * .9, -.48], [w * .55, -.42]), ...qb([w * .55, -.42], [0, -.44], [-w * .55, -.42]), ...qb([-w * .55, -.42], [-w * .9, -.48], [-w, -.4])];
    poly([...top, ...bot], mc);
    for (let i = 0; i < 26; i++) { const x = (r() - .5) * 2 * w * .85, y = -.3 - r() * .08; brush([[x, y], [x + x * .15, y - .07]], .014, { color: 'rgba(90,75,78,.55)', rag: .1 }); }
  } else if (st.moustache === 'trim') {
    const mc = st.mColor || '#4A3A31';
    poly([...qb([-.24, -.39], [-.1, -.27], [0, -.31]), ...qb([0, -.31], [.1, -.27], [.24, -.39]), ...qb([.24, -.39], [0, -.36], [-.24, -.39])], mc);
  }
  // --- mouth ---
  const tongue = '#D46A6E', teeth = '#FFFCF2';
  const openMouth = (pts, tTop) => {
    poly(pts, INK); g.save(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...P(...p)) : g.moveTo(...P(...p)));
    g.closePath(); g.clip(); blob(0, Math.min(...pts.map(p => p[1])) + .03, .17, .1, { color: tongue });
    if (tTop) { g.fillStyle = teeth; const [x0, y0] = P(-.5, tTop), [x1, y1] = P(.5, tTop - .06); g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    g.restore();
  };
  switch (blink && E.mouth === 'x' ? 'line' : E.mouth) {
    case 'line': brush(qb([-.13, mY + .01], [0, mY - .025], [.13, mY + .01]), .042); break;
    case 'small': brush(qb([-.07, mY], [0, mY - .02], [.07, mY]), .04); break;
    case 'smirk': brush(qb([-.15, mY - .02], [.04, mY - .05], [.2, mY + .06]), .042, { taper: [.25, .2] });
      brush([[.2, mY + .1], [.22, mY + .03]], .022, { taper: [.3, .3] }); break;
    case 'firm': brush([[-.17, mY + .02], [.17, mY + .01]], .052, { taper: [.15, .2] });
      brush([[-.09, mY - .09], [.09, mY - .09]], .04, { taper: [.2, .2] }); break;
    case 'grin': openMouth([...qb([-.27, mY + .07], [0, mY + .03], [.27, mY + .07]), ...qb([.27, mY + .07], [.2, mY - .26], [0, mY - .26]), ...qb([0, mY - .26], [-.2, mY - .26], [-.27, mY + .07])], mY + .06); break;
    case 'shout': openMouth([...qb([-.2, mY + .1], [0, mY + .14], [.2, mY + .1]), ...qb([.2, mY + .1], [.2, mY - .3], [0, mY - .32]), ...qb([0, mY - .32], [-.2, mY - .3], [-.2, mY + .1])], mY + .11); break;
    case 'o': blob(0, mY - .04, .075, .1); blob(0, mY - .08, .04, .035, { color: tongue }); break;
    case 'wavy': { const w = []; for (let i = 0; i <= 32; i++) { const x = -.17 + .34 * i / 32; w.push([x, mY + .025 * Math.sin(x * Math.PI / .085)]); } brush(w, .038); break; }
  }
  if (E.sweat) { blob(.66, .22, .05, .075, { color: 'rgba(150,210,245,.95)', rag: .02 }); poly([[.62, .25], [.66, .36], [.7, .25]], 'rgba(150,210,245,.95)'); }
}

function faceKey(style) { return ['moustache', 'beard', 'freckles', 'blush', 'bindi', 'namam', 'mColor', 'beardColor', 'browW', 'seed'].map(k => style[k] ?? '').join(','); }
function faceMaterial(style, expr, blink, res) {
  const key = `face|${faceKey(style)}|${expr}|${blink ? 1 : 0}|${res}`;
  return cached(MAT, key, () => {
    const t = ctex(res, res, (g, w) => drawFace(g, w, style, expr, blink));
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 16;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .9, color: 0xffffff,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  });
}
// decal cap over the front of the head, planar UVs (u = .5 + .5 x / R, v = .5 + .5 y / R)
function faceGeo() {
  return cached(GEO, 'face', () => {
    const R = D.headR * 1.004, g = new THREE.SphereGeometry(R, 48, 40, Math.PI / 2 - 1.3, 2.6, Math.PI / 2 - 1.25, 2.5);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, .5 + .5 * pos.getX(i) / R, .5 + .5 * pos.getY(i) / R);
    return squash(g, D.headSX, 1, 1);
  });
}

// ---------- hair & hats (head-local, head centre at origin) ----------
function hairGeo(kind) {
  return cached(GEO, 'hair:' + kind, () => {
    const R = D.headR * 1.05, T = 1.9;
    const g = new THREE.SphereGeometry(R, 40, 20, 0, Math.PI * 2, 0, T), pos = g.attributes.position, v = new V3();
    const lim = phi => {   // polar angle where the hair ends, by azimuth (phi = 0 front)
      const f = (Math.cos(phi) + 1) / 2;   // 1 front, 0 back
      if (kind === 'messy') return mix(1.95, 1.0, Math.pow(f, 1.5)) + .13 * f * Math.abs(((phi * 9 / Math.PI) % 2 + 2) % 2 - 1);
      if (kind === 'bun') return mix(1.95, 1.08, Math.pow(f, 1.3)) - .1 * f * Math.exp(-phi * phi * 30);
      if (kind === 'kid') return mix(1.9, 1.08, Math.pow(f, 1.4)) + .07 * f * Math.abs(((phi * 12 / Math.PI) % 2 + 2) % 2 - 1);
      return mix(1.9, 1.02, Math.pow(f, 1.3));   // short
    };
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); const th = Math.acos(THREE.MathUtils.clamp(v.y / R, -1, 1)), phi = Math.atan2(v.x, v.z);
      const t2 = th / T * lim(phi), s = Math.sin(t2); const rr = R * (kind === 'messy' ? 1 + .03 * Math.sin(phi * 5) * (th / T) : 1);
      pos.setXYZ(i, Math.sin(phi) * s * rr, Math.cos(t2) * rr, Math.cos(phi) * s * rr);
    }
    g.computeVertexNormals(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
    const parts = [g];
    if (kind === 'messy') {   // tufts
      const r = rng(5);
      for (let i = 0; i < 11; i++) {
        const c = new THREE.SphereGeometry(.036, 10, 8).scale(1, 2.2, 1).translate(0, .02, 0), a = (i / 9) * Math.PI * 1.6 - .8 + r() * .2, el = .4 + r() * .6;
        const dir = new V3(Math.sin(a) * Math.sin(el), Math.cos(el), Math.cos(a) * Math.sin(el) * .7 - .15).normalize();
        c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir)); c.translate(...dir.clone().multiplyScalar(R * .96).toArray());
        parts.push(c);
      }
    }
    if (kind === 'bun') { const b = new THREE.SphereGeometry(.1, 20, 14); b.translate(0, -.06, -.25); parts.push(b); }
    return squash(mergeGeometries(parts), D.headSX, 1, 1);
  });
}
const HAT = {
  officer: { band: [[.243, .06], [.25, .1], [.25, .155], [.24, .16]], crown: [[.24, .15], [.262, .178], [.276, .2], [.272, .218], [.238, .23], [0, .234]] },   // smaller flare (was .295 wide, read oversized)
  sailor:  { band: [[.243, .05], [.248, .09], [.248, .125], [.24, .13]], crown: [[.24, .12], [.285, .145], [.305, .165], [.29, .185], [.2, .19], [0, .192]] },
  pith:    { crown: [[.36, -.02], [.35, -.005], [.3, .02], [.255, .05], [.25, .12], [.22, .21], [.15, .28], [.05, .31], [0, .312]] },
  turban:  { crown: [[.238, .0], [.262, .05], [.276, .12], [.268, .19], [.22, .255], [.12, .29], [0, .298]] },
};

// ---------- roles ----------
const PALETTES = {
  kurta: [0xF3EEDF, 0xE9E1CC, 0xCFD9E6, 0xE7C9A0, 0xDCE5D2, 0xF0E2C0],
  dhoti: [0xF5F1E6, 0xEDE3C8, 0xF2EDE0],
  turban: [0xF4EFE3, 0xE59A3A, 0x8E2F35, 0xE8D7B0, 0xC9473A],
  saree: [0x8E1F3B, 0xD39B2A, 0x2F7A55, 0x2D3F8C, 0xB8326E, 0xD9622B, 0x6A2C6E, 0x1F6F78],
  sareeBorder: [0xE2B33E, 0x7A1426, 0x1C3D2E, 0xF0D27A],
  bright: [0xF0C24B, 0x4FA3D9, 0xE86A4A, 0x7BC67E, 0xE58BB3, 0xF2E7CF],
  shorts: [0x3E5C8A, 0x8C6E4A, 0x5E6A4C],
  bundle: [0xC9473A, 0x3F6FB0, 0xE0B040, 0x6E8E4A, 0xEDE3C8, 0x8E2F35],
  trunk: [0x2F5E5A, 0x3A3A44, 0x7A3A2A, 0x34507A],
};
export const ROLES = ['boy', 'shopkeeper', 'captain', 'sailor', 'gunner', 'villager', 'villager_f', 'child'];

function roleSpec(role, seed, colors = {}) {
  const r = rng(seed * 7919 + role.length * 131), pick = a => r.pick(a), C = colors;
  const s = { role, height: 1.75, hair: 'short', hairColor: 0x231C1E, hat: null, torso: 'shirt', torsoColor: 0xF2EEE2, torsoMap: 'fabric',
    sleeves: 'short', sleeveColor: null, lower: 'shorts', lowerColor: 0x3E5C8A, lowerMap: 'fabric', feet: 'sandal', footColor: 0x7A4A2E,
    shin: null, face: { seed: seed % 3 }, expr: 'neutral', extras: [], prop: null, skin: PAL.skin, kid: false };
  switch (role) {
    case 'boy':
      Object.assign(s, { height: 1.55, hair: 'messy', torso: 'tee', torsoColor: C.shirt ?? 0xE04A3C, torsoMap: `stripe|${hex(C.shirt ?? 0xE04A3C)}|#F4EFE2`,
        lowerColor: C.pants ?? 0x3E5C8A, expr: 'grin', face: { freckles: true, seed: 1 } }); break;
    case 'shopkeeper':
      Object.assign(s, { height: 1.72, torso: 'belly', torsoColor: C.shirt ?? 0xF3F0E6, sleeves: 'short', lower: 'lungi',
        lowerColor: C.pants ?? 0x2F6E5A, lowerMap: `plaid|${hex(C.pants ?? 0x2F6E5A)}|${hex(C.accent ?? 0xE7D9A8)}`, feet: 'sandal',
        expr: 'neutral', face: { moustache: 'thick', browW: 1.25, namam: true, seed: 2 }, extras: ['towel'] }); break;
    case 'captain':
      Object.assign(s, { height: 1.8, hair: 'short', hairColor: 0x5A4636, hat: 'officer', hatColor: C.hat ?? 0x1E2740, hatTop: 0xF4F1E8, torso: 'tunic', torsoColor: C.shirt ?? 0x22304F,
        sleeves: 'long', lower: 'trousers', lowerColor: C.pants ?? 0x1E2A45, feet: 'boot', footColor: 0x15121A, expr: 'smirk',
        face: { beard: true, moustache: 'trim', beardColor: '#6A5340', mColor: '#4E3C30', seed: 3 }, extras: ['buttons', 'epaulettes'] }); break;
    case 'sailor': {
      const navy = r() < .4;
      Object.assign(s, { height: 1.7 + r.range(-.06, .08), hair: 'short', hairColor: r.pick([0x231C1E, 0x5A4636, 0xC9A060]), hat: 'sailor', hatColor: 0x1C2238, torso: 'jumper',
        torsoColor: C.shirt ?? (navy ? 0x26314F : 0xEDEDE6), sleeves: 'long', lower: 'trousers', lowerColor: C.pants ?? (navy ? 0x1F2840 : r() < .5 ? 0xEDEDE6 : 0x1F2840),
        feet: 'boot', footColor: 0x15121A, expr: pick(['neutral', 'determined', 'smirk', 'shock']),
        face: { moustache: r() < .3 ? 'trim' : null, mColor: '#5A4535', seed: seed % 5 }, extras: ['collar'] }); break;
    }
    case 'gunner': {
      const helmet = r() < .45;
      Object.assign(s, { height: 1.74 + r.range(-.05, .05), hair: helmet ? 'short' : 'none', hat: helmet ? 'pith' : 'turban', hatColor: C.hat ?? (helmet ? 0xD8C79C : 0xC9B384),
        torso: 'tunic', torsoColor: C.shirt ?? 0xB59A66, sleeves: 'rolled', lower: 'shorts', lowerColor: C.pants ?? 0xA88D5C, feet: 'boot', footColor: 0x3A2A22,
        shin: 'puttee', shinColor: 0x8C744A, expr: pick(['determined', 'shout', 'neutral']),
        face: { moustache: r() < .7 ? (r() < .5 ? 'thick' : 'walrus') : null, seed: seed % 5 }, extras: ['belt'] }); break;
    }
    case 'villager': {
      const old = r() < .25, cloth = r() < .6, turb = r() < .55;
      Object.assign(s, { height: 1.72 + r.range(-.07, .05), hair: turb ? 'none' : 'short', hairColor: old ? 0xBDB6AC : 0x231C1E,
        hat: turb ? 'turban' : null, hatColor: C.hat ?? pick(PALETTES.turban), torso: 'kurta', torsoColor: C.shirt ?? pick(PALETTES.kurta), sleeves: r() < .5 ? 'long' : 'short',
        lower: 'dhoti', lowerColor: 0xffffff, lowerMap: `border|${hex(C.pants ?? pick(PALETTES.dhoti))}|#B9862E`, feet: r() < .6 ? 'bare' : 'sandal',
        expr: pick(['scared', 'neutral', 'determined', 'shock']), face: { moustache: r() < .65 ? (r() < .5 ? 'thick' : 'walrus') : null, mColor: old ? '#9A948C' : null, namam: r() < .35, seed: seed % 5 },
        extras: cloth ? ['upper'] : [] }); break;
    }
    case 'villager_f': {
      const sc = C.shirt ?? pick(PALETTES.saree), bc = C.accent ?? pick(PALETTES.sareeBorder);
      const bl = C.blouse ?? pick([0x8E1F3B, 0x2D3F8C, 0xD39B2A, 0x2F7A55, 0xE2B33E]);
      Object.assign(s, { height: 1.62 + r.range(-.06, .05), hair: 'bun', torso: 'blouse', torsoColor: bl, torsoMap: 'fabric', sleeves: 'short', sareeColor: sc, lower: 'saree', lowerColor: sc, lowerMap: `border|${hex(sc)}|${hex(bc)}`,
        feet: 'bare', expr: pick(['scared', 'neutral', 'determined', 'shock']), face: { bindi: true, seed: seed % 5 }, extras: ['pallu'], pallu: bc }); break;
    }
    case 'child': {
      const girl = r() < .45;
      Object.assign(s, { height: 1.05 + r.range(-.08, .1), kid: true, hair: girl ? 'bun' : 'kid', torso: 'tee', torsoColor: C.shirt ?? pick(PALETTES.bright),
        lower: girl ? 'skirt' : 'shorts', lowerColor: C.pants ?? (girl ? pick(PALETTES.saree) : pick(PALETTES.shorts)), feet: 'bare',
        expr: pick(['scared', 'shock', 'neutral', 'grin']), face: { blush: true, bindi: girl, seed: seed % 5 } }); break;
    }
    default: throw new Error('unknown role ' + role);
  }
  if (C.hair != null) s.hairColor = C.hair; if (C.skin != null) s.skin = C.skin; if (C.feet != null) s.footColor = C.feet;
  if (s.lowerMap === 'fabric' || !s.lowerMap) s.lowerMap = 'fabric';
  s.r = r; return s;
}

// torso shapes (pivot at the pelvis, y up to the neck at .46); radius profiles bottom → top
const TORSO = {
  shirt:  [[0, -.07], [.17, -.07], [.19, -.05], [.178, .06], [.172, .16], [.18, .26], [.168, .34], [.13, .41], [.07, .45], [0, .465]],
  tee:    [[0, -.09], [.172, -.09], [.19, -.07], [.18, .06], [.172, .16], [.178, .26], [.166, .34], [.13, .41], [.07, .45], [0, .465]],
  belly:  [[0, -.08], [.2, -.08], [.215, -.05], [.225, .06], [.218, .16], [.2, .26], [.178, .34], [.135, .41], [.07, .45], [0, .465]],
  tunic:  [[0, -.17], [.19, -.17], [.205, -.14], [.185, .0], [.172, .14], [.182, .26], [.17, .34], [.13, .41], [.07, .45], [0, .465]],
  jumper: [[0, -.1], [.18, -.1], [.192, -.07], [.18, .06], [.175, .16], [.182, .26], [.17, .34], [.13, .41], [.07, .45], [0, .465]],
  kurta:  [[0, -.3], [.2, -.3], [.215, -.27], [.19, -.1], [.174, .06], [.176, .2], [.172, .3], [.135, .4], [.07, .45], [0, .465]],
  blouse: [[0, .02], [.165, .02], [.17, .06], [.172, .16], [.178, .26], [.163, .34], [.125, .41], [.07, .45], [0, .465]],
};
const LOWER = {   // on the pelvis (hip joint height = 0)
  shorts:   [[0, -.12], [.1, -.13], [.16, -.08], [.168, .0], [.165, .07], [0, .08]],
  trousers: [[0, -.12], [.1, -.13], [.16, -.08], [.168, .0], [.165, .07], [0, .08]],
  lungi:    [[0, -.44], [.215, -.44], [.222, -.41], [.205, -.25], [.185, -.08], [.172, .04], [.168, .09], [0, .095]],
  dhoti:    [[0, -.5], [.205, -.5], [.212, -.47], [.198, -.3], [.182, -.1], [.17, .04], [.166, .09], [0, .095]],
  saree:    [[0, -.5], [.232, -.5], [.238, -.47], [.222, -.32], [.196, -.12], [.175, .03], [.168, .09], [0, .095]],
  skirt:    [[0, -.36], [.2, -.36], [.207, -.33], [.19, -.18], [.172, -.03], [.165, .06], [0, .07]],
};

// ---------- the toon ----------
export function makeToon(role = 'villager', opts = {}) {
  const seed = opts.seed ?? 1, S = roleSpec(role, seed, opts.colors || {});
  const height = opts.height ?? S.height, scale = height / BASE_H, res = opts.faceRes ?? 1024;
  const group = new THREE.Group(); group.name = 'toon:' + role;
  const rig = new THREE.Group(); rig.scale.setScalar(scale); group.add(rig);
  const meshes = [];
  const M = (geo, material, parent, outline = 0, pos, cast = true) => {
    const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = true; if (pos) m.position.set(...pos);
    if (outline) addOutline(m, outline); parent.add(m); meshes.push(m); return m;
  };
  const O = (parent, pos = [0, 0, 0], name) => { const o = new THREE.Object3D(); o.position.set(...pos); if (name) o.name = name; parent.add(o); return o; };

  // skeleton
  const J = {};
  J.pelvis = O(rig, [0, D.hipY, 0], 'pelvis');
  J.torso = O(J.pelvis, [0, 0, 0], 'torso'); J.torso.rotation.order = 'YXZ';
  J.neck = O(J.torso, [0, D.neckY, 0], 'neck'); J.neck.rotation.order = 'YXZ';
  J.head = O(J.neck, [0, D.headUp, 0], 'head');
  if (S.kid) J.head.scale.setScalar(1.18);
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const sh = J['sh' + k] = O(J.torso, [sg * D.shX, D.shY, 0]); sh.rotation.order = 'XZY';
    const el = J['el' + k] = O(sh, [0, -D.upper, 0]);
    J['hand' + k] = O(el, [0, -D.fore, 0]);
    const hp = J['hip' + k] = O(J.pelvis, [sg * D.hipX, 0, 0]); hp.rotation.order = 'XZY';
    const kn = J['kn' + k] = O(hp, [0, -D.thigh, 0]);
    J['an' + k] = O(kn, [0, -D.shin, 0]);
  }
  J.hatTop = O(J.head, [0, D.headR + .02, 0], 'hatTop');

  // limbs (thin black tubes, shared unit cylinder scaled per segment)
  const lm = limbMat(), cyl = unitCyl(), jointG = sphere('joint', 1, 1, 1, 1, 10, 8);
  const tube = (parent, len, rad = D.limbR) => { const m = M(cyl, lm, parent); m.scale.set(rad, len, rad); return m; };
  const joint = (parent, rad = D.limbR) => { const m = M(jointG, lm, parent); m.scale.setScalar(rad); return m; };
  for (const k of ['L', 'R']) {
    tube(J['sh' + k], D.upper); joint(J['el' + k]); tube(J['el' + k], D.fore);
    M(sphere('mitt', D.hand, 1, 1.1, .95), mat(0x2A2226, { map: null, rough: .6 }), J['hand' + k], OW.small);
    tube(J['hip' + k], D.thigh, D.limbR * 1.1); joint(J['kn' + k], D.limbR * 1.1); tube(J['kn' + k], D.shin, D.limbR * 1.1);
    // feet: base at ground when the ankle is at D.ankle
    if (S.feet === 'boot') M(sphere('boot', 1, .052, .045, .1, 16, 10), mat(S.footColor, { map: null, rough: .5 }), J['an' + k], OW.small, [0, -.012, .035]);
    else if (S.feet === 'sandal') {
      M(sphere('sole', 1, .052, .012, .095, 16, 8), mat(S.footColor, { map: null, rough: .7 }), J['an' + k], 0, [0, -.04, .035]);
      M(sphere('foot', 1, .036, .03, .075, 14, 8), lm, J['an' + k], 0, [0, -.018, .03]);
    } else M(sphere('foot', 1, .036, .03, .075, 14, 8), lm, J['an' + k], 0, [0, -.022, .03]);
  }

  // head
  const head = M(sphere('head', D.headR, D.headSX, 1, 1, 48, 32), skinMat(S.skin), J.head, OW.head);
  for (const sg of [-1, 1]) M(sphere('ear', .05, .55, 1, .8, 14, 10), skinMat(S.skin), J.head, OW.small, [sg * D.headR * D.headSX * .97, -.02, -.01]);
  const style = { ...S.face, ...(typeof opts.face === 'object' ? opts.face : {}) };
  const decal = new THREE.Mesh(faceGeo(), faceMaterial(style, S.expr, false, res)); decal.renderOrder = 2; decal.castShadow = false; J.head.add(decal);
  if (S.hair !== 'none') M(hairGeo(S.hair), mat(S.hairColor, { map: null, rough: .7 }), J.head, OW.hat);
  if (S.hair === 'bun') {   // jasmine string round the bun
    const jas = cached(GEO, 'jasmine', () => { const parts = []; for (let i = 0; i < 9; i++) { const a = -1.3 + i * 2.6 / 8, b = new THREE.SphereGeometry(.022, 8, 6);
      b.translate(Math.sin(a) * .115, -.07 + Math.cos(a * 1.3) * .02 - .05 * Math.abs(a) / 1.3, -.25 - Math.cos(a) * .05); parts.push(b); } return mergeGeometries(parts); });
    M(jas, mat(0xFFFDF4, { map: null, emi: .25 }), J.head, 0);
  }
  const ribbons = [];
  if (S.hat) {
    const H = HAT[S.hat], hg = new THREE.Group(); J.head.add(hg);
    if (S.hat === 'officer') {
      M(lathe('off-band', H.band, { sz: 1, sx: 1.05 }), mat(S.hatColor), hg, OW.hat);
      M(lathe('off-crown', H.crown, { sz: 1, sx: 1.05 }), mat(S.hatTop), hg, OW.hat);
      const visor = M(cached(GEO, 'visor', () => squash(new THREE.SphereGeometry(.2, 24, 8, 0, Math.PI), 1.25, .08, .8)), mat(0x141216, { map: null, rough: .3 }), hg, OW.small, [0, .07, .19]);
      visor.rotation.set(.3, 0, 0);
      M(sphere('badge', .028, 1, 1, .5), mat(0xD8A93B, { map: null, rough: .3, metal: .7, emi: .1 }), hg, 0, [0, .13, .255]);
      M(sphere('cockade', .02, 1, 1, .5), mat(0xC8302E, { map: null, rough: .4 }), hg, 0, [0, .2, .29]);
      hg.rotation.x = -.1; hg.position.y = .05; hg.scale.setScalar(.95); J.hatTop.position.y = .31;
    } else if (S.hat === 'sailor') {
      M(lathe('sail-band', H.band, { sz: 1, sx: 1.05 }), mat(0xffffff, { map: 'capband', rough: .6 }), hg, OW.hat);
      M(lathe('sail-crown', H.crown, { sz: 1, sx: 1.05 }), mat(S.hatColor), hg, OW.hat);
      for (const sg of [-1, 1]) {
        const piv = O(hg, [sg * .035, .08, -.235]), rb = M(cached(GEO, 'ribbon', () => new THREE.PlaneGeometry(.04, .3).translate(0, -.15, 0)),
          mat(0x141216, { map: null, side: THREE.DoubleSide }), piv, 0); rb.rotation.y = sg * .25; ribbons.push(piv);
      }
      hg.rotation.set(-.16, 0, .05); hg.position.y = .05; J.hatTop.position.y = .25;
    } else {
      const key = S.hat === 'pith' ? 'fabric' : `wrap|${hex(S.hatColor)}`;
      M(lathe(S.hat, H.crown, { sz: S.hat === 'pith' ? 1.15 : 1, sx: 1.05, seg: 36 }), mat(S.hat === 'pith' ? S.hatColor : 0xffffff, { map: key }), hg, OW.hat);
      if (S.hat === 'pith') M(sphere('pith-knob', .03), mat(S.hatColor), hg, OW.small, [0, .315, 0]);
      hg.position.y = S.hat === 'pith' ? .04 : .02; J.hatTop.position.y = .33;
    }
  }

  // torso costume
  const tCol = S.torsoColor, tMap = S.torsoMap.startsWith('stripe') ? S.torsoMap : 'fabric';
  M(lathe('torso-' + S.torso, TORSO[S.torso]), mat(tMap === 'fabric' ? tCol : 0xffffff, { map: tMap }), J.torso, OW.body);
  if (S.torso === 'blouse') {   // bare midriff in skin, then the saree takes over
    M(lathe('midriff', [[0, -.02], [.162, -.02], [.166, .03], [0, .035]]), skinMat(S.skin), J.torso, 0);
  }
  const sleeveCol = S.sleeveColor ?? tCol, sm = mat(sleeveCol);
  for (const k of ['L', 'R']) {
    if (S.sleeves === 'short' || S.sleeves === 'rolled') M(lathe('sleeve-s', [[0, -.13], [.056, -.13], [.066, -.1], [.072, -.03], [.066, .015], [.045, .045], [0, .055]], { sz: 1 }), sm, J['sh' + k], OW.small);
    if (S.sleeves === 'rolled') M(lathe('cuff', [[.068, -.13], [.072, -.12], [.072, -.09], [.066, -.085]], { sz: 1 }), mat(new THREE.Color(sleeveCol).multiplyScalar(.85)), J['sh' + k], OW.small);
    if (S.sleeves === 'long') {
      M(lathe('sleeve-u', [[0, -.25], [.048, -.25], [.054, -.2], [.062, -.04], [.058, .035], [0, .04]], { sz: 1 }), sm, J['sh' + k], OW.small);
      M(lathe('sleeve-f', [[0, -.2], [.05, -.2], [.052, -.17], [.046, -.02], [.042, .03], [0, .035]], { sz: 1 }), sm, J['el' + k], OW.small);
    }
  }
  // lower costume
  const lowMat = S.lowerMap === 'fabric' ? mat(S.lowerColor) : mat(0xffffff, { map: S.lowerMap });
  M(lathe('lower-' + S.lower, LOWER[S.lower]), lowMat, J.pelvis, OW.body);
  for (const k of ['L', 'R']) {
    if (S.lower === 'shorts') M(lathe('thigh-s', [[0, -.15], [.066, -.15], [.074, -.12], [.07, .0], [.06, .04], [0, .045]], { sz: 1 }), lowMat, J['hip' + k], OW.small);
    if (S.lower === 'trousers') {
      M(lathe('thigh-l', [[0, -.29], [.058, -.29], [.064, -.24], [.07, -.02], [.06, .04], [0, .045]], { sz: 1 }), lowMat, J['hip' + k], OW.small);
      M(lathe('shin-l', [[0, -.25], [.058, -.25], [.06, -.2], [.054, -.02], [.05, .03], [0, .035]], { sz: 1 }), lowMat, J['kn' + k], OW.small);
    }
    if (S.shin === 'puttee') M(lathe('puttee', [[0, -.25], [.038, -.25], [.042, -.2], [.044, -.08], [.036, -.03], [0, -.025]], { sz: 1 }), mat(0xffffff, { map: `wrap|${hex(S.shinColor)}` }), J['kn' + k], OW.small);
  }
  // extras
  const ex = S.extras;
  if (ex.includes('buttons')) {
    const bg = sphere('button', .018, 1, 1, .6, 10, 8), bm = mat(0xE0B040, { map: null, rough: .25, metal: .8, emi: .15 });
    for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) {
      const y = .3 - i * .1, rr = TORSO.tunic.reduce((a, p) => (Math.abs(p[1] - y) < Math.abs(a[1] - y) ? p : a))[0];
      const x = sg * .065, z = Math.sqrt(Math.max(0, rr * rr - x * x)) * .74 + .004; M(bg, bm, J.torso, 0, [x, y, z], false);
    }
  }
  if (ex.includes('epaulettes')) for (const sg of [-1, 1]) M(sphere('epau', .07, 1.2, .35, 1), mat(0xD8A93B, { map: null, rough: .35, metal: .6, emi: .1 }), J.torso, OW.small, [sg * .14, .41, 0]);
  if (ex.includes('collar')) {   // square sailor collar on the back + V at the front
    const c = M(cached(GEO, 'collar', () => new RoundedBoxGeometry(.3, .24, .02, 3, .01)), mat(0xffffff, { map: `collar|#22304F` }), J.torso, OW.small, [0, .34, -.12]);
    c.rotation.x = .38;
    for (const sg of [-1, 1]) { const v = M(cached(GEO, 'collarV', () => new RoundedBoxGeometry(.03, .14, .012, 2, .005)), mat(0x22304F, { map: null }), J.torso, 0, [sg * .045, .37, .12]); v.rotation.set(-.5, 0, sg * .45); }
    M(sphere('knot', .022, 1.4, .7, .5), mat(0x141216, { map: null }), J.torso, 0, [0, .31, .14]);
  }
  if (ex.includes('belt')) M(lathe('belt', [[.178, -.02], [.182, .0], [.18, .045], [.174, .06]]), mat(0x5A3A22, { map: null, rough: .5 }), J.torso, OW.small);
  const drape = (key, pts, w, th, material) => {   // a flat cloth band laid over the torso surface (upper cloth, pallu, towel)
    const g = cached(GEO, key + ':' + S.torso, () => ribbonGeo(pts, w, th, TORSO[S.torso]));
    return M(g, material, J.torso, OW.small);
  };
  if (ex.includes('upper')) drape('uppercloth', [[-.9, -.02], [-.45, .12], [.15, .28], [.75, .42], [1.6, .43], [2.4, .3], [2.9, .1]], .04, .012, mat(0xF7F2E6));
  if (ex.includes('pallu')) drape('pallu', [[-.95, .03], [-.5, .13], [.15, .29], [.75, .42], [1.6, .43], [2.5, .3], [2.75, .0], [2.8, -.3]], .065, .014, mat(0xffffff, { map: `border|${hex(S.sareeColor)}|${hex(S.pallu)}` }));
  if (ex.includes('towel')) drape('towel', [[.62, .2], [.75, .36], [1.2, .43], [1.75, .4], [2.2, .22]], .055, .018, mat(0xffffff, { map: 'check|#F4EFE3|#C9463D' }));

  // props
  const props = {};
  const prop = opts.prop !== undefined ? opts.prop : S.prop;
  const addProp = (name) => {
    if (name === 'bundle') {
      const c = PALETTES.bundle[seed % PALETTES.bundle.length], g = new THREE.Group(); J.head.add(g); g.position.y = J.hatTop.position.y + .05;
      M(sphere('bundle', .25, 1.18, .5, 1, 24, 16), mat(0xffffff, { map: `check|${hex(c)}|#F4EFE3` }), g, OW.small);
      M(sphere('knot2', .07, 1, .8, 1), mat(0xffffff, { map: `check|${hex(c)}|#F4EFE3` }), g, OW.small, [0, .1, 0]);
      J.hatTop.position.y = g.position.y + .18; props.bundle = g;
    } else if (name === 'basket') {
      const g = new THREE.Group(); J.head.add(g); g.position.y = J.hatTop.position.y;
      M(lathe('basket', [[0, 0], [.14, 0], [.2, .06], [.24, .14], [.235, .15]], { sz: 1, seg: 24 }), mat(0xffffff, { map: 'weave|#B98A4E', side: THREE.DoubleSide }), g, OW.small);
      for (let i = 0; i < 5; i++) M(sphere('fruit', .065), mat([0xF08A24, 0x8DB43C, 0xE8B23A][i % 3], { map: null, rough: .5 }), g, 0, [Math.cos(i * 1.3) * .1, .15, Math.sin(i * 1.3) * .1]);
      J.hatTop.position.y = g.position.y + .2; props.basket = g;
    } else if (name === 'umbrella') {
      const g = new THREE.Group(); J.handR.add(g); props.umbrella = g; g.userData.upright = true;
      M(cached(GEO, 'shaft', () => new THREE.CylinderGeometry(.008, .008, 1.05, 6).translate(0, .38, 0)), mat(0x2A2226, { map: null }), g, 0);
      M(lathe('canopy', [[.56, .62], [.5, .68], [.36, .76], [.18, .82], [0, .845]], { sz: 1, seg: 8 }), mat(0x1E1A1E, { map: null, rough: .5, side: THREE.DoubleSide }), g, OW.small);
      M(cached(GEO, 'hook', () => new THREE.TorusGeometry(.04, .008, 6, 12, Math.PI).rotateZ(Math.PI).translate(.04, -.15, 0)), mat(0x3A2A22, { map: null }), g, 0);
    } else if (name === 'trunk') {
      const g = new THREE.Group(); J.handR.add(g); props.trunk = g; g.userData.upright = true;
      const c = PALETTES.trunk[seed % PALETTES.trunk.length];
      M(cached(GEO, 'trunk', () => new RoundedBoxGeometry(.2, .26, .44, 3, .025)), mat(c, { rough: .45, metal: .3 }), g, OW.small, [0, -.17, 0]);
      for (const z of [-.12, .12]) M(cached(GEO, 'strap', () => new RoundedBoxGeometry(.21, .27, .025, 2, .008)), mat(0x5A3A22, { map: null }), g, 0, [0, -.17, z]);
    } else if (name === 'binoculars') {
      const g = new THREE.Group(); J.head.add(g); g.position.set(0, -.01, D.headR + .08); props.binoculars = g; g.visible = false;
      for (const sg of [-1, 1]) { const b = M(cached(GEO, 'bino', () => new THREE.CylinderGeometry(.04, .046, .13, 16).rotateX(Math.PI / 2)), mat(0x1B1A1E, { map: null, rough: .4 }), g, OW.small, [sg * .07, 0, 0]); }
      M(cached(GEO, 'binoBar', () => new THREE.CylinderGeometry(.015, .015, .1, 8).rotateZ(Math.PI / 2)), mat(0x1B1A1E, { map: null }), g, 0, [0, .01, 0]);
    } else if (name === 'orange') {
      const g = new THREE.Group(); J.handL.add(g); props.orange = g;
      M(sphere('orange', .055), mat(0xF08A24, { map: null, rough: .55, emi: .05 }), g, OW.small, [0, -.035, .03]);
    }
  };
  for (const p of [].concat(prop || [])) addProp(p);
  if (role === 'captain' && !props.binoculars) addProp('binoculars');

  // ---- API ----
  let expr = S.expr, blinkOn = false, lastPose = POSES.stand;
  const blinkPeriod = 2.6 + hash1(seed * 3.7) * 2.2, blinkOff = hash1(seed * 9.1) * 5;
  const setFace = () => { decal.material = faceMaterial(style, expr, blinkOn, res); };
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  function pose(p) {
    lastPose = p; applyPose(J, p);
    if (props.binoculars) props.binoculars.visible = (p.bino || 0) > .5;
    // hand-held props stay upright in the toon's frame
    for (const g of Object.values(props)) if (g.userData.upright) {
      _q.identity(); for (let o = g.parent; o && o !== rig; o = o.parent) _q.premultiply(o.quaternion);
      g.quaternion.copy(_q.invert());
    }
    return api;
  }
  const api = {
    group, role, scale, height, spec: S, joints: J, props, meshes,
    anchors: { head: J.head, handL: J.handL, handR: J.handR, footL: J.anL, footR: J.anR, hatTop: J.hatTop, pelvis: J.pelvis },
    pose,
    face(e, blink) { if (e === 'blink') blinkOn = true; else { if (e) expr = EXPR[e] ? e : 'neutral'; blinkOn = !!blink; } setFace(); return api; },
    get expr() { return expr; },
    autoBlink: true,
    update(t) {
      if (api.autoBlink) { const u = ((t + blinkOff) / blinkPeriod) % 1; const b = u < .045; if (b !== blinkOn) { blinkOn = b; setFace(); } }
      for (let i = 0; i < ribbons.length; i++) ribbons[i].rotation.set(.25 + .12 * Math.sin(t * 4.1 + i * 1.7 + seed), 0, .08 * Math.sin(t * 3.3 + i + seed));
      return api;
    },
    stride(gait = 'walk') { return STRIDE[gait] * scale; },
    // IK: world-space targets { handL, handR, footL, footR } (Vector3) on top of pose p
    reach(p, targets) {
      group.updateWorldMatrix(true, false); rig.updateMatrixWorld(true); const inv = rig.matrixWorld.clone().invert(), T = {};
      for (const k in targets) if (targets[k]) T[k] = targets[k].clone().applyMatrix4(inv);
      return pose(ikPose(p, T));
    },
    // ride a bicycle made by makeBicycle (mount it first with bike.mount(toon), and call bike.update before this)
    ride(bike, extra = {}) {
      const w = {}; for (const k of ['gripL', 'gripR', 'pedalL', 'pedalR']) { bike.anchors[k].updateWorldMatrix(true, false); w[k] = bike.anchors[k].getWorldPosition(new V3()); }
      // ankle sits a little above and behind the pedal axle
      const up = new V3(0, 1, 0).applyQuaternion(bike.group.getWorldQuaternion(new THREE.Quaternion())), fw = new V3(0, 0, 1).applyQuaternion(bike.group.getWorldQuaternion(new THREE.Quaternion()));
      const bs = bike.scale || 1;
      const ank = v => v.clone().addScaledVector(up, (D.ankle - .005) * scale).addScaledVector(fw, -.025 * scale);
      return api.reach({ ...POSES.rideBase, ...extra }, { handL: w.gripL, handR: w.gripR, footL: ank(w.pedalL), footR: ank(w.pedalR) });
    },
  };
  pose(POSES.stand); setFace();
  shadowToon(group);
  return api;
}
// flat band following points [azimuth (0 = front, + toward the toon's left), y] laid on a torso lathe profile
function ribbonGeo(pts, w, th, prof, seg = 48, rs = 10) {
  const rAt = y => { for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y) { const a = prof[i - 1], b = prof[i]; return mix(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1)); } return prof[prof.length - 1][0]; };
  const curve = new THREE.CatmullRomCurve3(pts.map(([az, y]) => new V3(Math.sin(az), y, Math.cos(az))));
  const pos = [], uv = [], idx = [], P = [], O = [];
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPoint(i / seg), az = Math.atan2(c.x, c.z), rr = Math.max(.05, rAt(c.y)) + th + .006;
    const p = new V3(Math.sin(az) * rr, c.y, Math.cos(az) * rr * .74); P.push(p);
    O.push(new V3(Math.sin(az), 0, Math.cos(az) / .74).normalize());
  }
  for (let i = 0; i <= seg; i++) {
    const T = P[Math.min(seg, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), Bn = new V3().crossVectors(T, O[i]).normalize(), On = new V3().crossVectors(Bn, T).normalize();
    for (let j = 0; j <= rs; j++) { const a = j / rs * Math.PI * 2; const v = P[i].clone().addScaledVector(Bn, Math.cos(a) * w).addScaledVector(On, Math.sin(a) * th); pos.push(v.x, v.y, v.z); uv.push(i / seg * 4, j / rs); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b = a + rs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function shadowToon(g) { g.traverse(o => { if (o.isMesh && !o.userData.isOutline && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } }); }

// ---------- pose application ----------
function applyPose(J, p) {
  const g = k => p[k] || 0;
  J.pelvis.position.set(g('x'), D.hipY + g('y'), g('z')); J.pelvis.rotation.set(0, g('yaw'), 0);
  J.torso.rotation.set(g('lean'), g('twist'), g('side'));
  J.neck.rotation.set(g('nod'), g('turn'), g('tilt'));
  J.shL.position.y = J.shR.position.y = D.shY + g('shrug');
  J.shL.rotation.set(-g('lsh'), g('ltw'), g('lab'));  J.elL.rotation.x = -g('lel');
  J.shR.rotation.set(-g('rsh'), -g('rtw'), -g('rab')); J.elR.rotation.x = -g('rel');
  J.hipL.rotation.set(-g('lhip'), g('lhtw'), g('lhab')); J.knL.rotation.x = g('lkn'); J.anL.rotation.x = g('lhip') - g('lkn') + g('lank');
  J.hipR.rotation.set(-g('rhip'), -g('rhtw'), -g('rhab')); J.knR.rotation.x = g('rkn'); J.anR.rotation.x = g('rhip') - g('rkn') + g('rank');
}

// ---------- IK (pure; rig units) ----------
const _e = new THREE.Euler(), _qq = new THREE.Quaternion();
// limb from origin o to target t (parent frame); returns [pitch, abduction, twist, bend] in the pose conventions
function solveLimb(o, t, l1, l2, pole, sgn, bs) {
  const d = t.clone().sub(o); let L = d.length(); const n = d.clone().divideScalar(L || 1);
  L = THREE.MathUtils.clamp(L, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * .9995);
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = pole.clone().addScaledVector(n, -pole.dot(n)); if (pp.lengthSq() < 1e-8) pp.set(0, 0, 1); pp.normalize();
  const e = n.clone().multiplyScalar(a).addScaledVector(pp, h), end = n.clone().multiplyScalar(L);
  const u = e.clone().divideScalar(l1), f = end.sub(e).divideScalar(l2);
  const ab = Math.asin(THREE.MathUtils.clamp(sgn * u.x, -1, 1)), pitch = Math.atan2(u.z, -u.y);
  _qq.setFromEuler(_e.set(-pitch, 0, sgn * ab, 'XZY')).invert();
  const fl = f.clone().applyQuaternion(_qq), bend = Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1));
  const tw = bend > 1e-4 ? Math.atan2(bs * fl.x, bs * fl.z) : 0;
  return [pitch, ab, sgn * tw, bend];
}
const toV = v => (v.isVector3 ? v.clone() : new V3(...v));
// targets in rig frame (base units): handL/handR = hand centres, footL/footR = ankles. poles optional.
export function ikPose(base, T = {}, poles = {}) {
  const p = { ...base }, pel = new V3(p.x || 0, D.hipY + (p.y || 0), p.z || 0);
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const ft = T['foot' + k];
    if (ft) {
      const o = pel.clone().add(new V3(sg * D.hipX, 0, 0)), pole = poles['foot' + k] || new V3(sg * .12, 0, 1);
      const [a, b, c, d] = solveLimb(o, toV(ft), D.thigh, D.shin, pole, sg, -1);
      p[k.toLowerCase() + 'hip'] = a; p[k.toLowerCase() + 'hab'] = b; p[k.toLowerCase() + 'htw'] = c; p[k.toLowerCase() + 'kn'] = d;
    }
  }
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.lean || 0, p.twist || 0, p.side || 0, 'YXZ')).invert();
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const ht = T['hand' + k]; if (!ht) continue;
    const loc = toV(ht).sub(pel).applyQuaternion(q), o = new V3(sg * D.shX, D.shY + (p.shrug || 0), 0);
    const pole = poles['hand' + k] || new V3(sg * .8, -.35, -.5);
    const [a, b, c, d] = solveLimb(o, loc, D.upper, D.fore, pole, sg, 1);
    const s = k.toLowerCase(); p[s + 'sh'] = a; p[s + 'ab'] = b; p[s + 'tw'] = c; p[s + 'el'] = d;
  }
  return p;
}

// ---------- poses ----------
export function blend(a, b, k) {
  const o = {}; for (const key in a) o[key] = mix(a[key] || 0, b[key] || 0, k);
  for (const key in b) if (!(key in o)) o[key] = (b[key] || 0) * k; return o;
}
const ARM_KEYS = ['lsh', 'lab', 'ltw', 'lel', 'rsh', 'rab', 'rtw', 'rel', 'shrug'];
// copy the arms (and optionally more keys) of pose b onto pose a, weight k
export function withArms(a, b, k = 1, keys = ARM_KEYS) { const o = { ...a }; for (const key of keys) o[key] = mix(a[key] || 0, b[key] || 0, k); return o; }

const GROUND = D.ankle;
// gait(phase, run 0..1): feet planted on flat ground while the root moves STRIDE (mixed walk→run) per phase in +Z
export function gait(phase, run = 0) {
  const Dc = mix(STRIDE.walk, STRIDE.run, run), ST = mix(.62, .4, run), lift = mix(.07, .17, run), Lr = (D.thigh + D.shin) * .985;
  const feet = [];
  for (let i = 0; i < 2; i++) {
    const u = ((phase + .5 * i) % 1 + 1) % 1; let z, y = GROUND;
    if (u < ST) z = Dc * ST / 2 - Dc * u;
    else { const s = (u - ST) / (1 - ST), e = s * s * (3 - 2 * s); z = mix(-Dc * ST / 2, Dc * ST / 2, e); y += Math.sin(Math.PI * s) * lift; }
    feet.push([i ? -D.hipX * .9 : D.hipX * .9, y, z + mix(.0, .06, run)]);
  }
  let hy = Infinity; for (const f of feet) hy = Math.min(hy, f[1] + Math.sqrt(Math.max(0, Lr * Lr - f[2] * f[2])));
  const c = Math.cos(phase * Math.PI * 2), c2 = Math.cos(phase * Math.PI * 4);
  if (run > 0) hy = Math.min(hy, mix(hy, D.hipY - .06 + .035 * c2, run));
  const A = mix(.38, .85, run);
  const base = {
    y: hy - D.hipY, lean: mix(.07, .22, run), twist: -.1 * c * mix(1, .6, run), nod: mix(-.02, -.2, run), side: .02 * Math.sin(phase * Math.PI * 2),
    lsh: -A * c, lab: mix(.22, .3, run), lel: mix(.25, 1.55, run) + .1 * Math.max(0, -c), rsh: A * c, rab: mix(.22, .3, run), rel: mix(.25, 1.55, run) + .1 * Math.max(0, c),
  };
  return ikPose(base, { footL: feet[0], footR: feet[1] });
}
export const walk = phase => gait(phase, 0);
export const run = phase => gait(phase, 1);

// bicycle geometry (base units; scale 1 fits a toon of height BASE_H)
export const BIKE = { R: .3, axleY: .3, rearZ: -.5, frontZ: .52, bbZ: -.03, bbY: .28, crank: .1, seat: [0, .72, -.2], grips: [.24, .9, .3], gear: 2.3 };
const stand = { lsh: .04, lab: .26, lel: .2, rsh: .04, rab: .26, rel: .2 };
const legsStand = ikPose(stand, { footL: [D.hipX + .02, GROUND, .01], footR: [-D.hipX - .02, GROUND, -.01] });
export const POSES = {
  stand: legsStand,
  point: ikPose({ ...legsStand, lean: .05, nod: -.08, turn: .1, rsh: 1.42, rab: .18, rel: .04, rtw: 0 }, { handL: [.25, D.hipY + .1, .03] }, { handL: new V3(1, 0, -.6) }),
  shout: ikPose({ ...legsStand, lean: .22, nod: -.28, side: 0, lsh: .25, lab: .6, lel: 1.7, rsh: .25, rab: .6, rel: 1.7, y: -.02 },
    { footL: [D.hipX + .05, GROUND, .1], footR: [-D.hipX - .03, GROUND, -.12] }),
  cheer: { ...legsStand, nod: -.25, lsh: 2.75, lab: .5, lel: .25, rsh: 2.75, rab: .5, rel: .25 },
  carry: ikPose({ ...legsStand, nod: .04, shrug: .07 }, { handL: [.255, 1.5, .03], handR: [-.255, 1.5, .03] }, { handL: new V3(1, -.2, -.2), handR: new V3(-1, -.2, -.2) }),
  salute: ikPose({ ...legsStand, nod: -.05 }, { handR: [-.13, 1.33, .19] }, { handR: new V3(-1, 0, .1) }),
  binoculars: ikPose({ ...legsStand, nod: -.06, bino: 1 }, { handL: [.08, 1.21, .32], handR: [-.08, 1.21, .32] }, { handL: new V3(1, -.6, 0), handR: new V3(-1, -.6, 0) }),
  brace: ikPose({ lean: .35, nod: .35, y: -.13, side: .05 }, { footL: [D.hipX + .06, GROUND, .1], footR: [-D.hipX - .06, GROUND, -.08], handL: [.12, 1.12, .32], handR: [-.1, 1.18, .3] },
    { handL: new V3(1, -.3, 0), handR: new V3(-1, -.3, 0) }),
  crouch: ikPose({ lean: .5, nod: -.2, y: -.27 }, { footL: [D.hipX + .05, GROUND, .1], footR: [-D.hipX - .05, GROUND, -.02], handL: [.17, .45, .33], handR: [-.17, .42, .3] }),
  sit: { lean: -.04, y: -(D.hipY - D.shin - D.ankle), lhip: Math.PI / 2, lkn: Math.PI / 2, rhip: Math.PI / 2, rkn: Math.PI / 2, lhab: .08, rhab: .08,
    lsh: .55, lab: .2, lel: .75, rsh: .55, rab: .2, rel: .75 },
};
POSES.flinch = POSES.brace;
POSES.shoutPoint = withArms(POSES.shout, POSES.point, 1, ['rsh', 'rab', 'rtw', 'rel']);
POSES.walk = walk; POSES.run = run; POSES.gait = gait;
// riding: root placed by bike.mount (pelvis on the saddle); legs/arms solved to grips and pedals
POSES.rideBase = { lean: .42, nod: -.3, y: .0 };
POSES.ride = (crank = 0) => {   // standalone (no bike instance): bike at scale 1, toon at height BASE_H, root at the mount point
  const m = mountOffset(), pe = a => [Math.sin(a) * 0, BIKE.bbY + Math.cos(a) * BIKE.crank, BIKE.bbZ + Math.sin(a) * BIKE.crank];
  const rel = v => [v[0] - m[0], v[1] - m[1] + D.ankle - .005, v[2] - m[2] - .025];
  const pl = pe(crank), pr = pe(crank + Math.PI);
  return ikPose(POSES.rideBase, { footL: rel([.11, pl[1], pl[2]]), footR: rel([-.11, pr[1], pr[2]]),
    handL: [BIKE.grips[0] - m[0], BIKE.grips[1] - m[1], BIKE.grips[2] - m[2]], handR: [-BIKE.grips[0] - m[0], BIKE.grips[1] - m[1], BIKE.grips[2] - m[2]] });
};
// toon root position in bike space so the pelvis sits on the saddle
function mountOffset() { return [BIKE.seat[0], BIKE.seat[1] + .035 - D.hipY, BIKE.seat[2] + .02]; }

// ---------- bicycle ----------
export function makeBicycle({ color = 0x2E7FB8, scale = 1, seed = 1 } = {}) {
  const B = BIKE, group = new THREE.Group(); group.name = 'bicycle';
  const leanG = new THREE.Group(); group.add(leanG); leanG.scale.setScalar(scale);
  const frameM = mat(color, { map: null, rough: .35, metal: .4 }), darkM = mat(0x1C1A1E, { map: null, rough: .6 }), steelM = mat(0xB9BEC4, { map: null, rough: .3, metal: .9 });
  const rod = (a, b, r, m, parent = leanG) => {
    const A = new V3(...a), Bv = new V3(...b), len = A.distanceTo(Bv), g = cached(GEO, 'rod', () => new THREE.CylinderGeometry(1, 1, 1, 10));
    const mesh = new THREE.Mesh(g, m); mesh.scale.set(r, len, r); mesh.position.copy(A).add(Bv).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new V3(0, 1, 0), Bv.clone().sub(A).normalize()); mesh.castShadow = true; parent.add(mesh); return mesh;
  };
  const wheel = parent => {
    const w = new THREE.Group(); parent.add(w);
    const tyre = new THREE.Mesh(cached(GEO, 'tyre', () => new THREE.TorusGeometry(B.R - .02, .024, 10, 48).rotateY(Math.PI / 2)), darkM); tyre.castShadow = true; w.add(tyre);
    w.add(new THREE.Mesh(cached(GEO, 'rim', () => new THREE.TorusGeometry(B.R - .045, .008, 6, 48).rotateY(Math.PI / 2)), steelM));
    w.add(new THREE.Mesh(cached(GEO, 'spokes', () => { const parts = []; for (let i = 0; i < 16; i++) { const c = new THREE.CylinderGeometry(.0025, .0025, B.R - .05, 4).translate(0, (B.R - .05) / 2, 0);
      c.rotateX(i / 16 * Math.PI * 2); c.translate((i % 2 ? .012 : -.012), 0, 0); parts.push(c); } return mergeGeometries(parts); }), steelM));
    w.add(new THREE.Mesh(cached(GEO, 'hub', () => new THREE.CylinderGeometry(.025, .025, .07, 12).rotateZ(Math.PI / 2)), steelM));
    return w;
  };
  // frame
  const bb = [0, B.bbY, B.bbZ], seatTop = [0, B.seat[1] - .04, B.seat[2] + .02], head0 = [0, .58, .4], head1 = [0, .74, .37], rear = [0, B.axleY, B.rearZ];
  rod(bb, seatTop, .02, frameM); rod(bb, head0, .022, frameM); rod([0, .62, -.17], head1, .02, frameM);
  for (const sg of [-1, 1]) { rod([sg * .03, B.bbY, B.bbZ], [sg * .05, B.axleY, B.rearZ], .012, frameM); rod([sg * .03, .6, -.18], [sg * .05, B.axleY, B.rearZ], .011, frameM); }
  rod(head0, head1, .026, frameM);
  const rearW = wheel(leanG); rearW.position.set(0, B.axleY, B.rearZ);
  // fork (steers about the head tube)
  const axis = new V3(0, head1[1] - head0[1], head1[2] - head0[2]).normalize();
  const fork = new THREE.Group(); fork.position.set(...head0); leanG.add(fork);
  const fz = B.frontZ - head0[2], fy = B.axleY - head0[1];
  for (const sg of [-1, 1]) rod([sg * .04, 0, 0], [sg * .05, fy, fz], .012, frameM, fork);
  const frontW = wheel(fork); frontW.position.set(0, fy, fz);
  rod([0, 0, 0], [0, B.grips[1] - head0[1] - .02, -.03], .016, steelM, fork);
  const bar = [B.grips[1] - head0[1], B.grips[2] - head0[2]];
  rod([0, bar[0] - .02, -.03], [.2, bar[0], bar[1] + .02], .012, steelM, fork); rod([0, bar[0] - .02, -.03], [-.2, bar[0], bar[1] + .02], .012, steelM, fork);
  const anchors = {};
  for (const [k, sg] of [['gripL', 1], ['gripR', -1]]) {
    const grip = new THREE.Mesh(cached(GEO, 'grip', () => new THREE.CylinderGeometry(.02, .02, .1, 10).rotateZ(Math.PI / 2)), darkM);
    grip.position.set(sg * B.grips[0], bar[0], bar[1]); fork.add(grip); anchors[k] = grip;
  }
  const bell = new THREE.Mesh(sphere('bell', .025, 1, .6, 1), steelM); bell.position.set(.12, bar[0] + .02, bar[1]); fork.add(bell);
  // saddle
  const saddle = new THREE.Mesh(sphere('saddle', 1, .085, .035, .14, 16, 10), mat(0x3A2520, { map: null, rough: .5 })); saddle.position.set(...B.seat); saddle.castShadow = true; leanG.add(saddle);
  // seat anchor: the toon root goes here (bike.mount)
  const seat = new THREE.Object3D(); seat.position.set(...mountOffset()); leanG.add(seat); anchors.seat = seat;
  // cranks
  const crankG = new THREE.Group(); crankG.position.set(...bb); leanG.add(crankG);
  crankG.add(new THREE.Mesh(cached(GEO, 'ring', () => new THREE.CylinderGeometry(.085, .085, .008, 24).rotateZ(Math.PI / 2).translate(-.04, 0, 0)), steelM));
  for (const [k, sg, a] of [['pedalL', 1, 0], ['pedalR', -1, Math.PI]]) {
    const arm = new THREE.Group(); arm.rotation.x = a; crankG.add(arm);
    rod([sg * .05, 0, 0], [sg * .07, B.crank, 0], .01, steelM, arm);
    const ped = new THREE.Mesh(cached(GEO, 'pedal', () => new RoundedBoxGeometry(.08, .018, .05, 2, .006)), darkM); ped.position.set(sg * .11, B.crank, 0); arm.add(ped);
    ped.userData.counter = a; anchors[k] = ped;
  }
  // chain (a flat loop) — simple
  rod([-.045, B.bbY + .085, B.bbZ], [-.045, B.axleY + .04, B.rearZ], .005, darkM); rod([-.045, B.bbY - .085, B.bbZ], [-.045, B.axleY - .04, B.rearZ], .005, darkM);
  // basket / carrier for fun
  rod([-.06, .52, B.rearZ + .05], [.06, .52, B.rearZ + .05], .008, steelM);
  const api = {
    group, scale, anchors,
    mount(toon) { seat.add(toon.group); toon.group.position.set(0, D.hipY * (1 - toon.scale), 0); toon.group.rotation.set(0, 0, 0); return api; },
    // crank: radians (pedals); steer: radians; lean: radians (bank, + to the bike's left)
    update(t, { crank = 0, steer = 0, lean = 0 } = {}) {
      crankG.rotation.x = crank;
      for (const k of ['pedalL', 'pedalR']) anchors[k].rotation.x = -crank - anchors[k].userData.counter;   // pedals stay level
      const spin = crank * B.gear; rearW.rotation.x = spin; frontW.rotation.x = spin;
      fork.quaternion.setFromAxisAngle(axis, steer);
      leanG.rotation.z = -lean;
      return api;
    },
    distPerCrank: B.gear * B.R * scale,   // metres travelled per radian of crank
  };
  return api.update(0);
}

// ---------- crowd ----------
// People hurrying along path(u) (u 0..1, metres from path) in a loose band of lanes; deterministic in t.
// opts: n, seed, path, width (band), speed (m/s), t0 (time at which people are spread over the `span` around `focus`),
// roles (pick list), focus (u of the dense spot), span (metres of road populated), props (probability of a prop), gait ('auto'|'walk'|'run')
export function makeCrowd({ n = 40, seed = 1, path, width = 4, speed = 1.5, t0 = 0, roles = ['villager', 'villager', 'villager_f', 'villager_f', 'child'],
  focus = .5, span, props = .65, faceRes = 512, gaitMode = 'auto' } = {}) {
  const group = new THREE.Group(); group.name = 'crowd';
  // arc length table
  const NS = 256, pts = [], acc = [0];
  for (let i = 0; i <= NS; i++) pts.push(path(i / NS).clone());
  for (let i = 1; i <= NS; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = acc[NS];
  const at = (s, out, tan) => {   // position + tangent at arc length s (extrapolates past the ends)
    const sc = THREE.MathUtils.clamp(s, 0, L); let lo = 0, hi = NS;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] <= sc) lo = m; else hi = m; }
    const k = (sc - acc[lo]) / ((acc[hi] - acc[lo]) || 1); tan.subVectors(pts[hi], pts[lo]).normalize();
    out.lerpVectors(pts[lo], pts[hi], k).addScaledVector(tan, s - sc); return out;
  };
  const r = rng(seed * 104729 + 7), nl = Math.max(1, Math.round(width / .78)), lanes = [];
  for (let l = 0; l < nl; l++) lanes.push({ off: nl === 1 ? 0 : -width / 2 + width * (l + .5) / nl, v: speed * r.range(.9, 1.12), people: [] });
  const sp = span ?? Math.max(8, n * .5), people = [];
  for (let i = 0; i < n; i++) lanes[i % nl].people.push(i);
  for (const lane of lanes) {
    const m = lane.people.length, gap = Math.max(1.15, sp / m), ofs = r.range(0, gap);
    lane.people.forEach((idx, j) => {
      const role = r.pick(roles), outer = lane === lanes[0] || lane === lanes[nl - 1];
      let prop = null; if (role !== 'child' && r() < props) prop = r.pick(outer ? ['bundle', 'bundle', 'basket', 'umbrella', 'trunk'] : ['bundle', 'bundle', 'basket', 'trunk']);
      if (role === 'child' && r() < .2) prop = 'bundle';
      const toon = makeToon(role, { seed: seed * 1000 + idx * 17 + 3, prop, faceRes });
      const v = lane.v, run = gaitMode === 'run' || (gaitMode === 'auto' && v > 2.3);
      group.add(toon.group);
      people.push({ toon, lane, s0: focus * L - sp / 2 + ofs + j * gap + r.range(-.2, .2) * Math.min(1, gap - 1.1), off: lane.off + r.range(-.12, .12),
        v, run, phase0: r(), prop, wob: r() * 10, armPose: prop === 'bundle' || prop === 'basket' ? (r() < .5 ? POSES.carry : 'one') : prop === 'trunk' ? 'trunk' : prop === 'umbrella' ? 'umbrella' : null });
    });
  }
  const p = new V3(), tan = new V3(), side = new V3();
  const oneHand = ikPose({ shrug: .07 }, { handL: [.255, 1.5, .03] }, { handL: new V3(1, -.2, -.2) });
  const trunkArm = { rsh: .05, rab: .32, rel: .05 }, umbArm = { rsh: .75, rab: .2, rel: 1.15, rtw: .3 };
  function update(t) {
    for (const q of people) {
      const s = q.s0 + q.v * (t - t0); at(s, p, tan);
      side.set(tan.z, 0, -tan.x).normalize();
      const off = q.off + .05 * Math.sin(t * .7 + q.wob);
      q.toon.group.position.copy(p).addScaledVector(side, off);
      q.toon.group.rotation.y = Math.atan2(tan.x, tan.z);
      const ph = q.phase0 + s / q.toon.stride(q.run ? 'run' : 'walk');
      let ps = gait(ph, q.run ? 1 : 0); if (!q.run) ps.lean += .06;
      if (q.armPose === 'one') ps = withArms(ps, oneHand, 1, ['lsh', 'lab', 'ltw', 'lel', 'shrug']);
      else if (q.armPose === 'trunk') ps = withArms(ps, trunkArm, 1, ['rsh', 'rab', 'rtw', 'rel']);
      else if (q.armPose === 'umbrella') ps = withArms(ps, umbArm, 1, ['rsh', 'rab', 'rtw', 'rel']);
      else if (q.armPose) ps = withArms(ps, q.armPose, 1);
      if (q.armPose) ps.lean = Math.min(ps.lean, .12);
      q.toon.pose(ps); q.toon.update(t);
    }
    return api;
  }
  const api = { group, people, length: L, update };
  return update(t0);
}
