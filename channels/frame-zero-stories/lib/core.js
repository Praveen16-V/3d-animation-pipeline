// Shared helpers for the Emden Short. Every module imports from here; don't fork these.
// Conventions (all modules):
//   * metres, Y up, sea level / ground at y = 0. A toon person is ~1.75 m tall (big head included).
//   * ships: bow points to +X, waterline at y = 0.
//   * a frame depends only on t: no Date.now(), no Math.random() at draw time (use rng(seed)), no requestAnimationFrame.
//     update(t) must give the same picture whatever order frames are rendered in (render workers jump around in time).
//   * no external URLs or downloaded assets: geometry from code, textures drawn on canvas with ctex().
import * as THREE from 'three';

// ---------- deterministic randomness ----------
export function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// rng(seed): r() in [0,1), r.range(a,b), r.int(a,b) inclusive, r.pick(array), r.sign()
export function rng(seed = 1) {
  const g = mulberry32((seed >>> 0) || 1); const r = () => g();
  r.range = (a, b) => a + (b - a) * g(); r.int = (a, b) => Math.floor(a + (b - a + 1) * g());
  r.pick = arr => arr[Math.floor(g() * arr.length)]; r.sign = () => (g() < .5 ? -1 : 1); return r;
}
// hash1(x): stateless pseudo-random in [0,1) for per-frame jitter, e.g. hash1(frameIndex * 13.7 + id)
export const hash1 = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); };
// smooth 1D value noise in [-1,1] (deterministic), for wobble, flicker, camera shake
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return (hash1(i + seed * 57.3) * (1 - u) + hash1(i + 1 + seed * 57.3) * u) * 2 - 1;
}

// ---------- easing / time ----------
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp01((t - a) / (b - a));           // 0 before a → 1 after b
export const smooth = x => x * x * (3 - 2 * x);
export const easeInOut = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = x => 1 - Math.pow(1 - x, 3);
export const easeIn = x => x * x * x;
export const easeOutBack = (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
export const pulse = (t, at, attack = .03, decay = .25) => (t < at ? 0 : t < at + attack ? (t - at) / attack : Math.exp(-(t - at - attack) / decay));

// ---------- palette (measured on Segment Zero frames, see style.md) ----------
export const PAL = {
  outline: 0x2A232D,          // character outline, plum-black
  skin: 0xFFFAEE, skinWarm: 0xFEEAAF,
  ink: '#241A1C',             // brush-ink face strokes
  sky: 0x5591C8, cloud: 0xFFF3DC,
  holo: 0x6BD9D0, holoEdge: 0x92F7E6,
  pillBg: '#2B312C', pillText: '#DAFFEC',
  capFill: '#FDFCFD', capStroke: '#0D0908',
  fire: 0xFF8A2A, fireHot: 0xFFD36A, smoke: 0x3B3433,
  navalGrey: 0x8D9399, hullDark: 0x2E3236, deckWood: 0xB08A5E, rust: 0x7A4A2E,
};

// ---------- canvas textures ----------
// ctex(w, h, draw(g, w, h), repeat=[1,1], srgb=true) → CanvasTexture. Draw with a seeded rng only.
export function ctex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
}
// speckle/grime noise over a base colour (painterly texture base)
export function noiseFill(g, w, h, base, rgb, n, alpha, r = rng(9)) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${r() * alpha})`; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); }
}

// ---------- materials ----------
export const std = o => new THREE.MeshStandardMaterial(o);
// Inverted-hull outline: a back-face copy of the mesh pushed out along its normals. Use on characters (thick, ~0.035 m)
// and close-up hero props (thin, ~0.01 m). Not on world/ships/buildings (Segment Zero draws those without outlines).
// Smooth normals only (spheres, capsules, lathe shapes); hard-edged boxes split at the corners, so use rounded geometry.
const OUTLINE = new Map();
export function outlineMaterial(width = .035, color = PAL.outline) {
  const key = `${width}|${color}`; if (OUTLINE.has(key)) return OUTLINE.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true });
  m.onBeforeCompile = sh => {
    sh.uniforms.uOW = { value: width };
    sh.vertexShader = 'uniform float uOW;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + normal * uOW;');
  };
  m.customProgramCacheKey = () => 'outline:' + width;
  OUTLINE.set(key, m); return m;
}
export function addOutline(mesh, width = .035, color = PAL.outline) {
  const o = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, outlineMaterial(width, color)) : new THREE.Mesh(mesh.geometry, outlineMaterial(width, color));
  if (mesh.isSkinnedMesh) o.bind(mesh.skeleton, mesh.bindMatrix);
  o.castShadow = false; o.receiveShadow = false; o.userData.isOutline = true; o.name = (mesh.name || 'mesh') + ':outline';
  mesh.add(o); return o;
}

// ---------- small utilities ----------
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function shadowAll(obj, cast = true, receive = true) {
  obj.traverse(o => { if (o.isMesh && !o.userData.isOutline) { o.castShadow = cast; o.receiveShadow = receive; } }); return obj;
}

// ---------- render layers ----------
// Put transparent/additive effects (fire, smoke, glows, beams, sparks) on FX_LAYER only: fxLayer(obj).
// The camera sees layers 0 and 1, but the depth-of-field depth pass skips layer 1, so a glowing sprite never cuts a
// sharp rectangle into the blurred background.
export const FX_LAYER = 1;
export function fxLayer(obj) { obj.traverse(o => o.layers.set(FX_LAYER)); return obj; }
