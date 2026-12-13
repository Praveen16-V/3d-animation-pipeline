// Reusable, detailed procedural assets for the pipeline (no mascot).
// Every object is built from real-world proportions with PBR materials,
// procedural normal maps and small details so it reads as a product, not a primitive.
// Later these get promoted into the shared asset library (or swapped for GLB models).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- texture helpers (results are cached per key, so nothing is generated twice) ----------
const TEX_CACHE = new Map();
function cached(key, make) { if (!TEX_CACHE.has(key)) TEX_CACHE.set(key, make()); return TEX_CACHE.get(key); }

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// tileable multi-octave value noise, 0..1
export function heightField(size, seed, octaves = 4, base = 4, persistence = 0.5) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0; const rnd = mulberry32(seed);
  for (let o = 0; o < octaves; o++) {
    const n = base << o; const grid = new Float32Array(n * n); for (let i = 0; i < grid.length; i++) grid[i] = rnd();
    for (let y = 0; y < size; y++) {
      const gy = y / size * n, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy), y1 = (y0 + 1) % n;
      for (let x = 0; x < size; x++) {
        const gx = x / size * n, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % n;
        const a = grid[y0 * n + x0], b = grid[y0 * n + x1], c = grid[y1 * n + x0], d = grid[y1 * n + x1];
        const top = a + (b - a) * sx, bot = c + (d - c) * sx;
        out[y * size + x] += amp * (top + (bot - top) * sy);
      }
    }
    tot += amp; amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
export function normalFromHeight(h, size, strength = 2) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true }); const img = g.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength * size / 64, dy = (at(x, y + 1) - at(x, y - 1)) * strength * size / 64;
    const l = Math.hypot(dx, dy, 1); const i = (y * size + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function heightFromCanvas(canvas) {
  const s = canvas.width; const d = canvas.getContext('2d').getImageData(0, 0, s, s).data; const h = new Float32Array(s * s);
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255; return h;
}
export const TEX = {
  orangePeel: () => cached('peel', () => normalFromHeight(heightField(256, 11, 3, 16, 0.55), 256, 0.6)),
  brushed: () => cached('brushed', () => {
    const s = 256, rnd = mulberry32(5), h = new Float32Array(s * s), rows = Array.from({ length: s }, () => rnd());
    const fine = heightField(s, 9, 2, 32);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) h[y * s + x] = rows[y] * 0.8 + fine[y * s + x] * 0.2;
    return normalFromHeight(h, s, 0.5);
  }),
  rough: () => cached('rough', () => normalFromHeight(heightField(256, 21, 5, 8, 0.6), 256, 1.2)),
  frost: () => cached('frost', () => canvasTex(256, 256, (g, w, h) => {
    const f = heightField(256, 31, 5, 8, 0.65); const img = g.createImageData(w, h);
    for (let i = 0; i < f.length; i++) { const v = 205 + f[i] * 50; img.data[i * 4] = v; img.data[i * 4 + 1] = v + 4; img.data[i * 4 + 2] = Math.min(255, v + 12); img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
  })),
};

// ---------- "Segment Zero" matte weathering (see research/08) ----------
// Adds to any standard/physical material, in the shader: soft mottling (no flat single colour),
// lighter up-facing faces, and a darker dirt band near the floor.
export function weather(mat, { mottle = 0.06, top = 0.06, grime = 0.28, grimeH = 0.3 } = {}) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.wMot = { value: mottle }; sh.uniforms.wTop = { value: top }; sh.uniforms.wGr = { value: grime }; sh.uniforms.wGrH = { value: grimeH };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWPos; varying vec3 vWNrm; uniform float wMot, wTop, wGr, wGrH;
      float wHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float wNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(wHash(i), wHash(i+vec3(1,0,0)), f.x), mix(wHash(i+vec3(0,1,0)), wHash(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(wHash(i+vec3(0,0,1)), wHash(i+vec3(1,0,1)), f.x), mix(wHash(i+vec3(0,1,1)), wHash(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n = wNoise(vWPos * 6.0) * 0.6 + wNoise(vWPos * 23.0) * 0.4;
        diffuseColor.rgb *= 1.0 + (n - 0.5) * 2.0 * wMot;
        diffuseColor.rgb *= 1.0 + wTop * clamp(vWNrm.y, 0.0, 1.0);
        float g = 1.0 - smoothstep(0.0, wGrH, vWPos.y);
        diffuseColor.rgb *= 1.0 - wGr * g * (0.6 + 0.4 * n); }`);
  };
  mat.customProgramCacheKey = () => 'weather' + mottle + top + grime + grimeH;
  return mat;
}

// ---------- material library ----------
export const MAT = {
  paint: (color, rough = 0.6, metal = 0.1) => weather(new THREE.MeshStandardMaterial({ color, roughness: Math.max(rough, 0.5), metalness: Math.min(metal, 0.15), normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.2, 0.2) })),
  steel: (rough = 0.26) => new THREE.MeshStandardMaterial({ color: '#dfe3e6', roughness: rough, metalness: 1, normalMap: TEX.brushed(), normalScale: new THREE.Vector2(0.35, 0.35) }),
  chrome: () => new THREE.MeshStandardMaterial({ color: '#eef1f3', roughness: 0.08, metalness: 1 }),
  copper: () => new THREE.MeshStandardMaterial({ color: '#c8794a', roughness: 0.3, metalness: 1, normalMap: TEX.brushed(), normalScale: new THREE.Vector2(0.25, 0.25) }),
  brass: () => new THREE.MeshStandardMaterial({ color: '#d8b46a', roughness: 0.22, metalness: 1 }),
  rubber: (c = '#1c1c1e') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0 }),
  plastic: (c, rough = 0.42) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 }),
  foam: () => new THREE.MeshStandardMaterial({ color: '#e9c463', roughness: 0.95, metalness: 0, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.8, 0.8) }),
  glass: () => new THREE.MeshPhysicalMaterial({ color: '#cfeff0', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }),
};
// share one material per recipe (fewer shader switches; lets mergeStatic batch more meshes)
for (const k of Object.keys(MAT)) { const make = MAT[k], memo = new Map(); MAT[k] = (...args) => { const key = JSON.stringify(args); if (!memo.has(key)) memo.set(key, make(...args)); return memo.get(key); }; }
export function shadowAll(obj, cast = true, receive = true) { obj.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } }); return obj; }
export function box(w, h, d, mat, r = 0, seg = 2) { return new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d), mat); }
export function lathe(points, segs, mat) { return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs), mat); }
function at(mesh, x, y, z) { mesh.position.set(x, y, z); return mesh; }
function tube(points, r, mat, segs = 64, closed = false, radial = 12) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal', 0.5);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r, radial, closed), mat);
}

// =====================================================================================
// Steel almirah (Tamil Nadu "beero"): pressed panels, chrome handle, brass lock, hinges,
// mirror inside the door, zari-bordered sarees, locker box.
// =====================================================================================
function sareeTex(base, border) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const rnd = mulberry32(base.length * 7 + border.length);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,220,140,${0.18 + rnd() * 0.2})`; g.beginPath(); g.arc(rnd() * w, 34 + rnd() * (h - 68), 2.2, 0, Math.PI * 2); g.fill(); }
    for (const y of [0, h - 26]) {
      g.fillStyle = border; g.fillRect(0, y, w, 26);
      g.fillStyle = '#e8c15a'; g.fillRect(0, y + 4, w, 4); g.fillRect(0, y + 18, w, 4);
      for (let x = 4; x < w; x += 16) { g.beginPath(); g.moveTo(x, y + 13); g.lineTo(x + 5, y + 9); g.lineTo(x + 10, y + 13); g.lineTo(x + 5, y + 17); g.fill(); }
    }
  });
}
export function makeAlmirah({ w = 0.92, h = 1.9, d = 0.5, color = '#5f7f71' } = {}) {
  const group = new THREE.Group();
  const paint = MAT.paint(color, 0.34, 0.35), inner = MAT.paint('#7f978c', 0.6, 0.1), dark = MAT.paint('#3b423f', 0.6, 0.2);
  const T = 0.02, y0 = 0.07;
  // carcass
  group.add(at(box(w, h, T, inner), 0, y0 + h / 2, -d / 2 + T / 2));
  for (const s of [-1, 1]) group.add(at(box(T, h, d, paint), s * (w / 2 - T / 2), y0 + h / 2, 0));
  group.add(at(box(w, T, d, paint), 0, y0 + h - T / 2, 0), at(box(w, T, d, paint), 0, y0 + T / 2, 0));
  // front frame (stiles and rails)
  for (const s of [-1, 1]) group.add(at(box(0.03, h, 0.012, paint), s * (w / 2 - 0.015), y0 + h / 2, d / 2 - 0.006));
  group.add(at(box(w, 0.035, 0.012, paint), 0, y0 + h - 0.0175, d / 2 - 0.006), at(box(w, 0.035, 0.012, paint), 0, y0 + 0.0175, d / 2 - 0.006));
  // cap with overhang + plinth
  group.add(at(box(w + 0.03, 0.035, d + 0.03, paint, 0.01), 0, y0 + h + 0.017, 0));
  group.add(at(box(w - 0.06, y0, d - 0.08, dark), 0, y0 / 2, -0.01));
  // side pressed vent louvres
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) group.add(at(box(0.004, 0.012, 0.16, dark), s * (w / 2 + 0.001), y0 + 1.55 + i * 0.03, 0));
  // shelves with bent front lip
  const shelves = [0.62, 0.98, 1.4];
  for (const y of shelves) {
    group.add(at(box(w - 2 * T, 0.012, d - T - 0.01, inner), 0, y0 + y, 0.005));
    group.add(at(box(w - 2 * T, 0.03, 0.01, paint), 0, y0 + y - 0.009, d / 2 - 0.03));
  }
  // sarees on top shelf (two stacks)
  const sarees = [['#b0124f', '#5b0d2a'], ['#f2a900', '#8a1a1a'], ['#1f5fae', '#d33d2a'], ['#1d7a4a', '#7a1f6b'], ['#8e1fa3', '#e0a21c']];
  sarees.forEach(([b, br], i) => {
    const m = new THREE.MeshPhysicalMaterial({ map: sareeTex(b, br), roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#ffe7b0') });
    const s = box(0.36, 0.05, 0.34, m, 0.018, 3); s.position.set(-0.2, y0 + 1.4 + 0.032 + i * 0.052, -0.02); s.rotation.y = (i % 2 ? 0.03 : -0.025); group.add(s);
  });
  for (let i = 0; i < 3; i++) { const s = box(0.3, 0.07, 0.3, MAT.plastic(['#f4efe4', '#d9d1c2', '#c9e1ef'][i], 0.9), 0.02, 3); s.position.set(0.22, y0 + 1.4 + 0.042 + i * 0.072, -0.03); group.add(s); }
  // locker on the bottom shelf
  const locker = new THREE.Group(); locker.position.set(0.17, y0 + 0.62 + 0.006, -0.05); group.add(locker);
  locker.add(at(box(0.46, 0.2, 0.34, paint, 0.008), 0, 0.1, 0));
  locker.add(at(box(0.42, 0.16, 0.01, MAT.paint('#6c8379', 0.3, 0.35), 0.004), 0, 0.1, 0.172));
  const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 20), MAT.brass()); kh.rotation.x = Math.PI / 2; kh.position.set(0.15, 0.1, 0.18); locker.add(kh);
  // folded bedsheets at the bottom
  for (let i = 0; i < 3; i++) group.add(at(box(0.78, 0.07, 0.38, MAT.plastic(['#e8e0cf', '#c97b5a', '#7aa6c2'][i], 0.95), 0.025, 3), 0, y0 + 0.02 + 0.04 + i * 0.072, -0.02));
  // doors hinged at the outer front edges
  function door(sign) {
    const pivot = new THREE.Group(); pivot.position.set(sign * w / 2, 0, d / 2); group.add(pivot);
    const dw = w / 2 - 0.004, dh = h - 0.03, dt = 0.022, cx = -sign * dw / 2;
    pivot.add(at(box(dw, dh, dt, paint, 0.006), cx, y0 + h / 2, dt / 2));
    // pressed raised panels
    for (const [py, ph] of [[1.32, 0.86], [0.46, 0.62]]) pivot.add(at(box(dw - 0.09, ph, 0.008, paint, 0.004, 3), cx, y0 + py, dt + 0.003));
    // inside face lighter; mirror on the left door
    pivot.add(at(box(dw - 0.02, dh - 0.02, 0.004, inner), cx, y0 + h / 2, -0.002));
    if (sign < 0) pivot.add(at(box(dw - 0.14, 0.7, 0.004, new THREE.MeshStandardMaterial({ color: '#dbe6ec', roughness: 0.03, metalness: 1 })), cx, y0 + 1.25, -0.005));
    // hinges
    for (const hy of [0.25, 0.95, 1.65]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 14), MAT.chrome()); hg.position.set(0.004 * sign, y0 + hy, 0.008); pivot.add(hg); }
    if (sign > 0) {
      const hx = -dw + 0.055;
      pivot.add(at(box(0.022, 0.26, 0.016, MAT.chrome(), 0.008, 3), hx, y0 + 0.98, dt + 0.042));
      for (const sy of [0.87, 1.09]) pivot.add(at(box(0.016, 0.016, 0.04, MAT.chrome(), 0.005), hx, y0 + sy, dt + 0.02));
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.016, 24), MAT.brass()); lock.rotation.x = Math.PI / 2; lock.position.set(hx, y0 + 1.19, dt + 0.008); pivot.add(lock);
      const slot = box(0.003, 0.014, 0.004, dark); slot.position.set(hx, y0 + 1.19, dt + 0.017); pivot.add(slot);
    } else {
      const latch = box(0.014, 0.05, 0.012, MAT.chrome(), 0.004); latch.position.set(dw - 0.03, y0 + 0.98, dt + 0.006); pivot.add(latch);
    }
    return pivot;
  }
  const doorL = door(-1), doorR = door(1);
  shadowAll(group);
  return { group, doorL, doorR, shelfTop: y0 + 0.98 + 0.006 };
}

// =====================================================================================
// Steel tray with curd (thayir) in a steel kinnam + ice block; curd can turn sour.
// =====================================================================================
export function makeCurdTray() {
  const tray = new THREE.Group();
  const steel = MAT.steel(0.22);
  tray.add(lathe([[0, 0], [0.2, 0], [0.225, 0.012], [0.235, 0.022], [0.238, 0.026], [0.233, 0.027]], 64, steel));
  const curd = new THREE.Group(); curd.position.set(-0.095, 0.006, 0); tray.add(curd);
  curd.add(lathe([[0, 0], [0.055, 0], [0.058, 0.004], [0.095, 0.04], [0.112, 0.074], [0.118, 0.082], [0.121, 0.084], [0.116, 0.084], [0.11, 0.077], [0.09, 0.044], [0.05, 0.01], [0, 0.01]], 64, steel));
  const curdMat = new THREE.MeshPhysicalMaterial({ color: '#fbf8ee', roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.15, 0.15) });
  const curdTop = new THREE.Mesh(new THREE.CircleGeometry(0.104, 48), curdMat); curdTop.rotation.x = -Math.PI / 2; curdTop.position.y = 0.068; curd.add(curdTop);
  // whey pool + bubbles (shown when sour)
  const whey = new THREE.Mesh(new THREE.CircleGeometry(0.045, 32), new THREE.MeshPhysicalMaterial({ color: '#d8cf7a', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 }));
  whey.rotation.x = -Math.PI / 2; whey.position.set(0.02, 0.0695, 0.015); whey.scale.set(1.3, 0.8, 1); curd.add(whey);
  const bubbles = new THREE.Group(); curd.add(bubbles);
  const bm = new THREE.MeshPhysicalMaterial({ color: '#f3ecb5', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 });
  const rb = mulberry32(77);
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.004 + rb() * 0.006, 12, 8), bm); const a = rb() * Math.PI * 2, r = rb() * 0.085; b.position.set(Math.cos(a) * r, 0.069, Math.sin(a) * r); b.scale.y = 0.6; bubbles.add(b); }
  // ice block with frosted, cracked look + melt-water droplets
  const ice = new THREE.Group(); ice.position.set(0.115, 0.006, 0); tray.add(ice);
  const iceMat = new THREE.MeshPhysicalMaterial({ color: '#cdeeff', map: TEX.frost(), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.9, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.35, 0.35), emissive: new THREE.Color('#4fb4e6'), emissiveIntensity: 0.12 });
  const iceBlock = box(0.15, 0.11, 0.11, iceMat, 0.022, 4); iceBlock.position.y = 0.055; ice.add(iceBlock);
  const water = new THREE.MeshPhysicalMaterial({ color: '#bfe6fb', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.6, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.4, 0.4) });
  const drops = new THREE.Group(); tray.add(drops);
  for (let i = 0; i < 9; i++) { const dd = new THREE.Mesh(new THREE.SphereGeometry(0.006 + rb() * 0.005, 12, 8), water); dd.scale.y = 0.45; dd.position.set(0.04 + rb() * 0.16, 0.009, -0.09 + rb() * 0.18); drops.add(dd); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.11, 48), water); puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1.15, 0.85, 1); puddle.position.set(0.105, 0.0085, 0.005); tray.add(puddle);
  const sliver = box(0.03, 0.012, 0.022, iceMat, 0.005); sliver.position.set(0.12, 0.014, 0.01); sliver.rotation.y = 0.5; tray.add(sliver);
  shadowAll(tray); puddle.castShadow = false; drops.traverse(o => (o.castShadow = false));
  return {
    group: tray, curd, ice, iceBlock, puddle, drops, sliver, whey, bubbles, curdMat,
    setState(melt) { // 0 fresh .. 1 melted & sour
      const m = THREE.MathUtils.clamp(melt, 0, 1);
      ice.visible = m < 0.98; iceBlock.scale.set(1 - m * 0.75, 1 - m * 0.85, 1 - m * 0.75); iceBlock.position.y = 0.055 * (1 - m * 0.85);
      puddle.visible = m > 0.05; puddle.scale.set(0.5 + m * 0.75, 0.4 + m * 0.5, 1);
      sliver.visible = m >= 0.98; whey.visible = m > 0.5; bubbles.visible = m > 0.5;
      curdMat.color.set('#fbf8ee').lerp(new THREE.Color('#e9d98d'), m);
    },
  };
}

// =====================================================================================
// Hermetic reciprocating compressor: welded two-piece dome, copper stubs, terminal cover,
// power cable, rating label, rubber grommets on a galvanised base plate.
// =====================================================================================
function labelTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e25b17'; g.fillRect(0, 0, w, 58);
    g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.fillText('HERMETIC COMPRESSOR', 18, 43);
    g.fillStyle = '#222'; g.font = 'bold 34px Arial'; g.fillText('R600a   220-240V ~ 50Hz', 18, 110);
    g.font = '28px Arial'; g.fillText('LBP   1/6 HP   1.0 A', 18, 152);
    g.fillStyle = '#111'; for (let x = 18; x < 320; x += 6) g.fillRect(x, 178, (x * 7) % 3 + 1, 54);
    g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(360, 178, 120, 54); g.font = 'bold 30px Arial'; g.fillText('CE', 392, 216);
  });
}
export function makeCompressor() {
  const g = new THREE.Group();
  const shellMat = weather(new THREE.MeshStandardMaterial({ color: '#1d2024', roughness: 0.6, metalness: 0.3, normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.4, 0.4) }), { mottle: 0.1, grime: 0.15, grimeH: 0.1 });
  const shell = new THREE.Group(); shell.position.y = 0.035; g.add(shell);
  const R = 0.105;
  // lower can and upper dome (two pressings), welded flange at the seam
  const lower = lathe([[0, 0], [R * 0.55, 0], [R * 0.86, 0.008], [R * 0.98, 0.03], [R, 0.06], [R, 0.085]], 64, shellMat);
  const upper = lathe([[R, 0.085], [R * 1.0, 0.11], [R * 0.95, 0.145], [R * 0.8, 0.172], [R * 0.55, 0.19], [R * 0.25, 0.198], [0, 0.2]], 64, shellMat);
  shell.add(lower, upper);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(R + 0.003, 0.0045, 10, 72), shellMat); seam.rotation.x = Math.PI / 2; seam.position.y = 0.085; shell.add(seam);
  shell.scale.set(1.18, 1, 0.92);
  // label
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.005, R * 1.005, 0.05, 32, 1, true, -0.55, 1.1), new THREE.MeshStandardMaterial({ map: labelTex(), roughness: 0.6, side: THREE.DoubleSide }));
  lab.position.y = 0.035 + 0.115; lab.scale.set(1.18, 1, 0.92); g.add(lab);
  // copper stubs: suction (thick), discharge, process (crimped)
  const cu = MAT.copper();
  const stubs = {};
  for (const [name, x, z, r, len] of [['suction', -0.045, 0.03, 0.0075, 0.07], ['discharge', 0.04, 0.035, 0.0055, 0.06], ['process', 0.0, -0.04, 0.0055, 0.05]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), cu); s.position.set(x, 0.035 + 0.195 + len / 2 - 0.01, z); g.add(s);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.7, r * 1.9, 0.012, 16), shellMat); collar.position.set(x, 0.035 + 0.19, z); g.add(collar);
    stubs[name] = v3(x, 0.035 + 0.195 + len - 0.01, z);
  }
  const crimp = box(0.016, 0.01, 0.004, cu, 0.002); crimp.position.copy(stubs.process).add(v3(0, 0.004, 0)); g.add(crimp);
  // terminal cover with relay + power cable
  const termMat = MAT.plastic('#2a2c30', 0.55);
  const tc = box(0.07, 0.075, 0.05, termMat, 0.012, 3); tc.position.set(0.0, 0.035 + 0.075, R * 0.92 + 0.02); g.add(tc);
  const clip = box(0.074, 0.012, 0.012, MAT.steel(0.4), 0.003); clip.position.set(0, 0.035 + 0.11, R * 0.92 + 0.045); g.add(clip);
  for (let i = 0; i < 4; i++) g.add(at(box(0.05, 0.004, 0.003, MAT.plastic('#1b1c1f', 0.6)), 0, 0.035 + 0.08 + i * 0.01, R * 0.92 + 0.046));
  const cable = tube([v3(0.03, 0.035 + 0.07, R * 0.92 + 0.04), v3(0.07, 0.04, R + 0.06), v3(0.12, 0.012, R + 0.08), v3(0.25, 0.01, R + 0.06)], 0.006, MAT.rubber('#303236'), 40);
  g.add(cable);
  // base plate, mounting feet, rubber grommets, bolts
  const plate = box(0.34, 0.01, 0.26, new THREE.MeshStandardMaterial({ color: '#b9bec2', roughness: 0.45, metalness: 0.85, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.3, 0.3) }), 0.004); plate.position.y = 0.005; g.add(plate);
  for (const [x, z] of [[-0.13, -0.09], [0.13, -0.09], [-0.13, 0.09], [0.13, 0.09]]) {
    const foot = box(0.07, 0.006, 0.04, shellMat, 0.002); foot.position.set(x * 0.82, 0.04, z * 0.86); foot.rotation.y = Math.atan2(z, x); g.add(foot);
    const grom = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.03, 20), MAT.rubber()); grom.position.set(x, 0.025, z); g.add(grom);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6), MAT.steel(0.3)); bolt.position.set(x, 0.046, z); g.add(bolt);
    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.002, 20), MAT.steel(0.3)); washer.position.set(x, 0.04, z); g.add(washer);
  }
  shadowAll(g);
  // highlight shell (shown on cue)
  const hiMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.BackSide, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const hi = new THREE.Group(); hi.position.y = 0.035; hi.scale.set(1.18 * 1.09, 1.07, 0.92 * 1.09); g.add(hi);
  hi.add(new THREE.Mesh(lower.geometry, hiMat), new THREE.Mesh(upper.geometry, hiMat));
  hi.children.forEach(m => (m.userData.fx = true));
  return { group: g, stubs, hiMat, size: { r: R } };
}

// =====================================================================================
// Single-door direct-cool fridge (the common Tamil Nadu home fridge): maroon floral door,
// removable side + top panels with yellow PU-foam edges for the cutaway, white liner,
// aluminium freezer box with roll-bond evaporator, glass shelves, crisper, door bins,
// wire-and-tube condenser at the back, compressor, filter drier and capillary coil.
// Origin: floor centre, front faces +Z.
// =====================================================================================
function floralTex() {
  return cached('floral', () => {
    const W = 512, H = 1024;
    const color = document.createElement('canvas'); color.width = W; color.height = H;
    const g = color.getContext('2d');
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#7a1626'); grd.addColorStop(1, '#5c0f1c');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const flowers = [[150, 620, 1.0], [330, 760, 0.8], [250, 880, 0.6], [400, 560, 0.55], [120, 830, 0.5]];
    const vine = (fill, stroke) => {
      g.strokeStyle = stroke; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(60, 1000); g.bezierCurveTo(140, 860, 90, 760, 180, 640); g.bezierCurveTo(260, 540, 380, 560, 430, 470); g.stroke();
      g.beginPath(); g.moveTo(200, 1010); g.bezierCurveTo(260, 900, 360, 860, 340, 770); g.stroke();
      for (const [x, y, s] of flowers) {
        for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; g.fillStyle = fill; g.beginPath(); g.ellipse(x + Math.cos(a) * 34 * s, y + Math.sin(a) * 34 * s, 30 * s, 15 * s, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = stroke; g.beginPath(); g.arc(x, y, 13 * s, 0, Math.PI * 2); g.fill();
      }
      for (const [x, y, a] of [[110, 900, -0.6], [160, 720, 0.7], [300, 560, -0.4], [380, 520, 0.9], [300, 840, -0.9]]) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, 34, 12, a, 0, Math.PI * 2); g.fill(); }
    };
    vine('rgba(190,70,90,.55)', 'rgba(232,170,120,.7)');
    const map = new THREE.CanvasTexture(color); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    // emboss from a square grey version
    const hc = document.createElement('canvas'); hc.width = hc.height = 512; const hg = hc.getContext('2d', { willReadFrequently: true });
    hg.fillStyle = '#000'; hg.fillRect(0, 0, 512, 512); hg.save(); hg.scale(1, 0.5); hg.filter = 'blur(2px)';
    hg.drawImage(color, 0, 0); hg.restore();
    const img = hg.getImageData(0, 0, 512, 512); for (let i = 0; i < img.data.length; i += 4) { const v = img.data[i] > 140 ? 255 : 0; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; } hg.putImageData(img, 0, 0);
    const nrm = normalFromHeight(heightFromCanvas(hc), 512, 0.35);
    return { map, nrm };
  });
}
function milkTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f5f8fb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, 70); g.fillRect(0, h - 40, w, 40);
    g.fillStyle = '#fff'; g.font = 'bold 54px "Nirmala UI"'; g.textAlign = 'center'; g.fillText('பால்', w / 2, 54);
    g.fillStyle = '#1f5fbf'; g.font = 'bold 40px Arial'; g.fillText('500 ml', w / 2, 150);
    g.fillStyle = '#2aa0e0'; g.beginPath(); g.ellipse(w / 2, 190, 60, 18, 0, 0, Math.PI * 2); g.fill();
  });
}
export function makeFridge({ W = 0.6, H = 1.5, D = 0.62 } = {}) {
  const group = new THREE.Group();
  const T = 0.045, base = 0.09;              // wall thickness (skin + foam + liner), plinth height
  const { map: floral, nrm: floralN } = floralTex();
  const maroon = weather(new THREE.MeshPhysicalMaterial({ color: '#86303a', roughness: 0.62, metalness: 0.04, normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.15, 0.15) }), { grimeH: 0.25 });
  const doorMat = new THREE.MeshPhysicalMaterial({ map: floral, normalMap: floralN, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.58, metalness: 0.04 });
  const liner = MAT.plastic('#bfcfd9', 0.5), foam = MAT.foam(), dark = MAT.plastic('#2b2d31', 0.6);
  // panel = box with outer skin on one face, liner on the inside face, foam on the cut edges
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  const backSteel = weather(new THREE.MeshStandardMaterial({ color: '#b8b3a8', roughness: 0.7, metalness: 0.1, normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.1, 0.1) }), { grimeH: 0.3 });
  function panel(w, h, d, outerFace, innerFace, skin = maroon, skinEdges = []) {
    const mats = [foam, foam, foam, foam, foam, foam]; mats[outerFace] = skin; mats[innerFace] = liner; for (const e of skinEdges) mats[e] = skin;
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  }
  const cab = new THREE.Group(); group.add(cab);
  const ch = H - base, cy = base + ch / 2;
  const left = panel(T, ch, D, 1, 0, maroon, [5]); left.position.set(-W / 2 + T / 2, cy, 0); cab.add(left);
  const back = panel(W - 2 * T, ch, T, 5, 4, backSteel); back.position.set(0, cy, -D / 2 + T / 2); cab.add(back);
  const bottom = panel(W - 2 * T, T, D - T, 3, 2); bottom.position.set(0, base + T / 2, T / 2); cab.add(bottom);
  const right = panel(T, ch, D, 0, 1, maroon, [5]); right.position.set(W / 2 - T / 2, cy, 0); cab.add(right);
  const top = panel(W - 2 * T, T, D, 2, 3, maroon, [5]); top.position.set(0, H - T / 2, 0); cab.add(top);
  // the outer corners: thin maroon trims so the closed box looks like one bent sheet
  const topTrim = box(W + 0.004, 0.012, D + 0.004, maroon, 0.005); topTrim.position.set(0, H - 0.004, 0); cab.add(topTrim);
  // plinth with front vent grille
  const plinth = box(W - 0.02, base, D - 0.06, dark, 0.008); plinth.position.set(0, base / 2, -0.02); group.add(plinth);
  for (let i = 0; i < 9; i++) group.add(at(box(0.04, 0.012, 0.005, MAT.plastic('#141517', 0.7)), -0.2 + i * 0.05, base / 2, D / 2 - 0.048));
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 16), MAT.rubber()); f.position.set(x, 0.01, D / 2 - 0.09); group.add(f); }
  // door: floral front, gasket, inner liner with bins
  const door = new THREE.Group(); door.position.set(0, 0, D / 2); group.add(door);
  const dH = ch - 0.01, dy = base + dH / 2 + 0.005;
  const slabMats = [maroon, maroon, maroon, maroon, doorMat, liner];
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W, dH, 0.055), slabMats); slab.position.set(0, dy, 0.0275); door.add(slab);
  const dl = box(W - 0.06, dH - 0.07, 0.012, liner, 0.01); dl.position.set(0, dy, -0.004); door.add(dl);
  const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.008, 8, 4, Math.PI * 2), MAT.rubber('#8d9196'));
  gasket.rotation.z = Math.PI / 4; gasket.scale.set((W - 0.03) / 1.414, (dH - 0.03) / 1.414, 1); gasket.position.set(0, dy, -0.004); /* not added: the rotated + unevenly scaled torus sheared into a stray diagonal stick on screen */
  // recessed vertical handle on the left edge + chrome badge + a small temperature dial strip
  const handle = box(0.03, 0.34, 0.03, MAT.chrome(), 0.01, 3); handle.position.set(-W / 2 + 0.045, dy + 0.12, 0.07); door.add(handle);
  for (const sy of [-0.15, 0.15]) door.add(at(box(0.02, 0.02, 0.03, MAT.chrome(), 0.006), -W / 2 + 0.045, dy + 0.12 + sy, 0.055));
  // painted cream pinstripe inset on the door face, like Segment Zero trim lines
  { const pin = MAT.paint('#eadcb9', 0.5, 0.1), ins = 0.028, zf = 0.0555 + 0.0008, pw = 0.005;
    door.add(at(box(W - 2 * ins, pw, 0.0016, pin), 0, dy + dH / 2 - ins, zf), at(box(W - 2 * ins, pw, 0.0016, pin), 0, dy - dH / 2 + ins, zf),
      at(box(pw, dH - 2 * ins, 0.0016, pin), -W / 2 + ins, dy, zf), at(box(pw, dH - 2 * ins, 0.0016, pin), W / 2 - ins, dy, zf)); }
  const badge = box(0.14, 0.022, 0.006, MAT.chrome(), 0.004); badge.position.set(0.12, base + dH - 0.06, 0.058); door.add(badge);
  // door bins with bottles
  const binMat = MAT.plastic('#f6f8f9', 0.3), clear = new THREE.MeshPhysicalMaterial({ color: '#dff3ff', roughness: 0.08, transparent: true, opacity: 0.35, depthWrite: false });
  for (const by of [0.42, 0.82, 1.18]) {
    door.add(at(box(W - 0.1, 0.012, 0.09, binMat, 0.004), 0, by, -0.055));
    door.add(at(box(W - 0.1, 0.07, 0.006, clear, 0.003), 0, by + 0.035, -0.1));
  }
  const bottleMat = new THREE.MeshPhysicalMaterial({ color: '#cfe9f7', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false });
  const capMat = MAT.plastic('#1d6fd1', 0.4);
  for (let i = 0; i < 3; i++) {
    const b = lathe([[0, 0], [0.035, 0], [0.037, 0.02], [0.037, 0.2], [0.03, 0.24], [0.014, 0.27], [0.014, 0.29], [0, 0.29]], 32, bottleMat); b.position.set(-0.16 + i * 0.09, 0.426, -0.055); door.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16), capMat); c.position.set(-0.16 + i * 0.09, 0.426 + 0.3, -0.055); door.add(c);
  }
  // eggs in the top bin
  const eggMat = MAT.plastic('#f3e6d2', 0.6);
  for (let i = 0; i < 5; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), eggMat); e.scale.y = 1.3; e.position.set(-0.2 + i * 0.045, 1.18 + 0.03, -0.055); door.add(e); }

  // ---- interior ----
  const inside = new THREE.Group(); group.add(inside);
  const iW = W - 2 * T, iD = D - T, iz = T / 2 - 0.02;
  // aluminium freezer box with roll-bond evaporator channels
  const alu = new THREE.MeshStandardMaterial({ color: '#dfe6ea', map: TEX.frost(), roughness: 0.38, metalness: 0.7, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.2, 0.2) });
  const fz = { w: iW - 0.06, h: 0.2, d: iD - 0.1, y: H - T - 0.13 };
  const freezer = box(fz.w, fz.h, fz.d, alu, 0.01); freezer.position.set(0, fz.y, iz - 0.03); inside.add(freezer);
  const flap = box(fz.w, fz.h - 0.01, 0.012, MAT.plastic('#d5dde2', 0.3), 0.004); flap.position.set(0, fz.y, iz - 0.03 + fz.d / 2 + 0.008); inside.add(flap);
  const flapLogo = box(0.12, 0.015, 0.003, MAT.chrome()); flapLogo.position.set(0, fz.y - 0.06, iz - 0.03 + fz.d / 2 + 0.015); inside.add(flapLogo);
  // ice tray + frost inside the freezer box
  const iceTray = box(0.2, 0.03, 0.1, MAT.plastic('#9fd8f5', 0.3), 0.006); iceTray.position.set(-0.05, fz.y - 0.07, iz - 0.05); inside.add(iceTray);
  // chiller tray under the freezer
  const chill = box(fz.w, 0.05, fz.d * 0.95, MAT.plastic('#e6eef2', 0.35), 0.006); chill.position.set(0, fz.y - fz.h / 2 - 0.045, iz - 0.03); inside.add(chill);
  // glass shelves with white trims
  const shelfYs = [0.58, 0.86];
  for (const y of shelfYs) {
    const gl = box(iW - 0.01, 0.006, iD - 0.06, MAT.glass()); gl.position.set(0, y, iz); gl.userData.fx = true; inside.add(gl);
    inside.add(at(box(iW - 0.01, 0.018, 0.016, MAT.plastic('#f7f9fa', 0.3), 0.004), 0, y, iz + (iD - 0.06) / 2));
    inside.add(at(box(iW - 0.01, 0.012, 0.012, MAT.plastic('#f7f9fa', 0.3)), 0, y, iz - (iD - 0.06) / 2));
  }
  // crisper drawer with vegetables
  const crisp = new THREE.Group(); crisp.position.set(0, base + T + 0.005, iz); inside.add(crisp);
  const crispMat = new THREE.MeshPhysicalMaterial({ color: '#e7f3ef', roughness: 0.25, transparent: true, opacity: 0.6, depthWrite: false });
  crisp.add(at(box(iW - 0.02, 0.005, iD - 0.08, crispMat), 0, 0.003, 0));
  for (const s of [-1, 1]) crisp.add(at(box(0.005, 0.15, iD - 0.08, crispMat), s * (iW / 2 - 0.012), 0.075, 0));
  crisp.add(at(box(iW - 0.02, 0.15, 0.006, crispMat), 0, 0.075, (iD - 0.08) / 2));
  crisp.add(at(box(iW - 0.02, 0.012, 0.012, MAT.plastic('#f7f9fa', 0.3)), 0, 0.15, (iD - 0.08) / 2));
  const veg = mulberry32(5);
  const tomato = new THREE.MeshPhysicalMaterial({ color: '#d8301e', roughness: 0.3, clearcoat: 0.8 });
  const chilli = MAT.plastic('#2f8a2a', 0.35), brinjal = new THREE.MeshPhysicalMaterial({ color: '#4a1f5c', roughness: 0.25, clearcoat: 0.9 }), lemon = MAT.plastic('#e8c51f', 0.5);
  for (let i = 0; i < 6; i++) { const tm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 14), tomato); tm.scale.y = 0.82; tm.position.set(-0.13 + (i % 3) * 0.07, 0.035 + Math.floor(i / 3) * 0.05, -0.1 + veg() * 0.06); crisp.add(tm); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 6), chilli); st.position.copy(tm.position).add(v3(0, 0.028, 0)); crisp.add(st); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14), brinjal); b.scale.set(1, 1, 1.9); b.position.set(0.12, 0.04 + i * 0.03, -0.12 + i * 0.12); b.rotation.y = 0.3 * i; crisp.add(b); }
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.07, 4, 8), chilli); c.rotation.set(Math.PI / 2, veg() * 3, 0.3); c.position.set(-0.05 + veg() * 0.12, 0.09, 0.05 + veg() * 0.08); crisp.add(c); }
  // fresh curd on shelf 1 (the "good" curd), milk packets on shelf 2, lemons + a steel dabba
  const fc = makeCurdTray(); fc.ice.visible = false; fc.puddle.visible = false; fc.drops.visible = false; fc.sliver.visible = false; fc.whey.visible = false; fc.bubbles.visible = false;
  fc.group.position.set(0, shelfYs[0] + 0.004, iz + 0.02); fc.group.scale.setScalar(0.85); inside.add(fc.group);
  const mt = milkTex();
  for (let i = 0; i < 2; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshPhysicalMaterial({ map: mt, roughness: 0.3, clearcoat: 0.6 }));
    p.scale.set(1.25, 0.42, 0.9); p.position.set(-0.08 + i * 0.13, shelfYs[1] + 0.035, iz + 0.04 - i * 0.12); p.rotation.y = 0.4 - i * 0.6; inside.add(p);
  }
  const dabba = lathe([[0, 0], [0.06, 0], [0.06, 0.12], [0.063, 0.125], [0.05, 0.14], [0, 0.145]], 40, MAT.steel()); dabba.position.set(0.14, shelfYs[0] + 0.004, iz - 0.12); inside.add(dabba);
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), lemon); l.scale.set(1, 1, 1.25); l.position.set(0.15 - i * 0.05, shelfYs[1] + 0.024, iz + 0.12); inside.add(l); }
  // interior lamp housing
  const lamp = box(0.08, 0.04, 0.05, MAT.plastic('#fdfdf7', 0.2), 0.01); lamp.position.set(iW / 2 - 0.04, fz.y - fz.h / 2 - 0.1, iz - 0.1); inside.add(lamp);
  const lampLight = new THREE.PointLight('#fff3dc', 0, 1.2, 2); lampLight.position.set(0.05, 0.95, 0.05); group.add(lampLight);

  // ---- refrigeration circuit (outside at the back) ----
  const backZ = -D / 2;
  const comp = makeCompressor(); comp.group.position.set(0.08, 0.0, backZ - 0.16); comp.group.rotation.y = Math.PI; group.add(comp.group);
  // condenser: black serpentine tube + welded vertical wires
  const condMat = new THREE.MeshStandardMaterial({ color: '#1a1b1d', roughness: 0.5, metalness: 0.4 }); condMat.name = 'condenser';
  const cz = backZ - 0.03, cTop = H - 0.1, cBot = 0.42, rows = 11;
  const condPts = [];
  for (let i = 0; i < rows; i++) {
    const y = cBot + (cTop - cBot) * i / (rows - 1);
    const [a, b] = i % 2 === 0 ? [W / 2 - 0.06, -W / 2 + 0.06] : [-W / 2 + 0.06, W / 2 - 0.06];
    condPts.push(v3(a, y, cz), v3(b, y, cz));
  }
  // build condenser as straight runs + U bends (crisp, like the real part)
  const condPath = new THREE.CurvePath();
  for (let i = 0; i < condPts.length - 1; i++) {
    const p = condPts[i], q = condPts[i + 1];
    if (p.y === q.y) condPath.add(new THREE.LineCurve3(p, q));
    else { const mid = v3(p.x + Math.sign(p.x) * 0.035, (p.y + q.y) / 2, cz); condPath.add(new THREE.QuadraticBezierCurve3(p, mid, q)); }
  }
  group.add(new THREE.Mesh(new THREE.TubeGeometry(condPath, 600, 0.0055, 10, false), condMat));
  const wireGeo = new THREE.CylinderGeometry(0.0017, 0.0017, cTop - cBot + 0.04, 5);
  const nW = 26; const wires = new THREE.InstancedMesh(wireGeo, condMat, nW * 2); const m4 = new THREE.Matrix4();
  for (let i = 0; i < nW; i++) for (let s = 0; s < 2; s++) { m4.makeTranslation(-W / 2 + 0.07 + i * (W - 0.14) / (nW - 1), (cTop + cBot) / 2, cz + (s ? 0.007 : -0.007)); wires.setMatrixAt(i * 2 + s, m4); }
  group.add(wires);
  // mounting brackets for the condenser
  for (const y of [cBot - 0.02, cTop + 0.02]) for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) group.add(at(box(0.02, 0.02, 0.035, MAT.steel(0.4)), x, y, backZ - 0.015));
  // filter drier (copper can) + capillary coil
  const cu = MAT.copper();
  const drier = lathe([[0, -0.07], [0.004, -0.07], [0.004, -0.06], [0.013, -0.045], [0.013, 0.045], [0.004, 0.06], [0.004, 0.07], [0, 0.07]], 24, cu);
  drier.position.set(-W / 2 + 0.08, 0.34, cz - 0.02); group.add(drier);
  const capPts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 5; capPts.push(v3(-W / 2 + 0.12 + Math.cos(a) * 0.035, 0.6 + i / 120 * 0.4, cz - 0.04 + Math.sin(a) * 0.02)); }
  const capTubeMat = cu.clone(); capTubeMat.name = 'capillary'; group.add(tube(capPts, 0.0022, capTubeMat, 600, false, 6));

  // full refrigerant loop for the flow particles (local coords)
  const cmpW = (p) => p.clone().applyAxisAngle(v3(0, 1, 0), Math.PI).add(comp.group.position);
  const dis = cmpW(comp.stubs.discharge), suc = cmpW(comp.stubs.suction);
  const evX = iW / 2 - 0.035, evTop = fz.y + fz.h / 2 - 0.02, evBot = fz.y - fz.h / 2 + 0.02, evZ0 = iz - 0.03 - fz.d / 2 + 0.03, evZ1 = iz - 0.03 + fz.d / 2 - 0.05;
  const pts = [
    dis, dis.clone().add(v3(0, 0.08, 0)), v3(condPts[0].x + 0.02, condPts[0].y - 0.06, cz),
    ...condPts.flatMap((p, i) => i % 2 === 1 && i < condPts.length - 1 ? [p, v3(p.x + Math.sign(p.x) * 0.03, (p.y + condPts[i + 1].y) / 2, cz)] : [p]),
    v3(condPts[condPts.length - 1].x - 0.02, cTop + 0.05, cz),
    v3(-W / 2 + 0.1, cTop + 0.05, cz), v3(-W / 2 + 0.1, 0.42, cz - 0.02), v3(-W / 2 + 0.08, 0.27, cz - 0.02),  // down to the drier
    v3(-W / 2 + 0.12, 0.6, cz - 0.04), v3(-W / 2 + 0.12, 1.0, cz - 0.04),                                     // capillary
    v3(-W / 2 + 0.12, evTop, backZ + 0.01), v3(evX, evTop, evZ0),                                               // into the freezer
    v3(evX, evTop, evZ1), v3(evX, (evTop + evBot) / 2 + 0.03, evZ1), v3(evX, (evTop + evBot) / 2 + 0.03, evZ0),
    v3(evX, (evTop + evBot) / 2 - 0.03, evZ0), v3(evX, (evTop + evBot) / 2 - 0.03, evZ1), v3(evX, evBot, evZ1), v3(evX, evBot, evZ0),
    v3(W / 2 - 0.1, evBot - 0.02, backZ - 0.02), v3(W / 2 - 0.1, 0.5, backZ - 0.05),                            // suction line down
    suc.clone().add(v3(0, 0.12, 0)), suc,
  ];
  const loop = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
  // visible roll-bond evaporator tube on the freezer side (faces the cut)
  const evap = new THREE.CatmullRomCurve3(pts.slice(pts.indexOf(pts.find(p => p.x === evX && p.y === evTop)), pts.length - 4), false, 'centripetal');
  group.add(new THREE.Mesh(new THREE.TubeGeometry(evap, 300, 0.007, 10, false), Object.assign(new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: 0.25, metalness: 0.9 }), { name: 'evaporator' })));
  const lines = [[dis, dis.clone().add(v3(0, 0.08, 0)), v3(condPts[0].x + 0.02, condPts[0].y - 0.06, cz), condPts[0]], [v3(W / 2 - 0.1, evBot - 0.02, backZ - 0.02), v3(W / 2 - 0.1, 0.5, backZ - 0.05), suc.clone().add(v3(0, 0.12, 0)), suc]];
  for (const l of lines) group.add(tube(l, 0.0055, cu, 60, false, 10));
  shadowAll(group);
  // keep see-through things out of the shadow / AO passes
  group.traverse(o => { if (o.isMesh && o.material && o.material.transparent) { o.castShadow = false; o.userData.fx = true; } });
  return {
    group, door, right, top, inside, lampLight, comp, loop,
    zones: { condenserEnd: 0.0, evapStart: 0.0 }, // filled by caller via arc-length lookup
    loopPts: pts, dims: { W, H, D, T, base, fz },
  };
}

// =====================================================================================
// Tamil Nadu kitchen room: red-oxide + cream floor, window with grill, counter, stove,
// steel vessels, Tamil calendar.
// =====================================================================================
export function makeRoom() {
  const room = new THREE.Group();
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    const n = 8, s = w / n, rnd = mulberry32(7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const red = (x + y) % 2 === 0, base = red ? [176, 112, 88] : [226, 214, 194], j = (rnd() - 0.5) * 12;
      g.fillStyle = `rgb(${base[0] + j},${base[1] + j},${base[2] + j})`; g.fillRect(x * s, y * s, s, s);
      for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.05})`; g.fillRect(x * s + rnd() * s, y * s + rnd() * s, 2, 2); }
    }
    g.strokeStyle = 'rgba(70,40,25,.5)'; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  });
  floorTex.repeat.set(3, 3);
  const floorMat = new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.08, 0.08) });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; room.add(floor);
  const wallTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e4dccd'; g.fillRect(0, 0, w, h); const rnd = mulberry32(3); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(120,90,50,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); } });
  wallTex.repeat.set(4, 2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.3, 0.3) });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), wallMat); backWall.position.set(0, 2, -2.95); backWall.receiveShadow = true; room.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallMat); leftWall.rotation.y = Math.PI / 2; leftWall.position.set(-2.45, 2, 1); leftWall.receiveShadow = true; room.add(leftWall);
  const rightWall = leftWall.clone(); rightWall.rotation.y = -Math.PI / 2; rightWall.position.set(2.9, 2, 1); room.add(rightWall);
  // lower wall band (common painted dado) + skirting
  const dado = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.9), new THREE.MeshStandardMaterial({ color: '#b9ab95', roughness: 0.7, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.2, 0.2) })); dado.position.set(0, 0.45, -2.945); dado.receiveShadow = true; room.add(dado);
  room.add(at(box(12, 0.1, 0.02, MAT.paint('#8a4a2c', 0.6, 0)), 0, 0.05, -2.94));
  // window with wooden frame + grill + sky
  const skyTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(0.55, '#fff2c4'); gr.addColorStop(1, '#ffe2a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * 0.62, h * 0.32, 4, w * 0.62, h * 0.32, 200); sun.addColorStop(0, '#fff'); sun.addColorStop(0.2, '#fffbe6'); sun.addColorStop(0.5, 'rgba(255,220,140,.5)'); sun.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5a4a32'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(90, h); g.quadraticCurveTo(70, 330, 150, 170); g.stroke();
    g.strokeStyle = '#4f6b35'; g.lineWidth = 10;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.95 + i * 0.27, len = 150; g.beginPath(); g.moveTo(150, 170); g.quadraticCurveTo(150 + Math.cos(a) * len * 0.6, 150 + Math.sin(a) * len * 0.4, 150 + Math.cos(a) * len, 230 + Math.sin(a) * len * 0.35); g.stroke(); }
    g.fillStyle = 'rgba(90,120,70,.55)'; g.fillRect(0, h - 70, w, 70);
  });
  const win = new THREE.Group(); win.position.set(0.45, 1.6, -2.93); room.add(win);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false })); glass.material.color.setScalar(1.2); win.add(glass);
  const wood = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.55, normalMap: TEX.brushed(), normalScale: new THREE.Vector2(0.4, 0.4) });
  for (const [w, h, x, y] of [[1.02, 0.07, 0, 0.46], [1.02, 0.07, 0, -0.46], [0.07, 0.99, -0.48, 0], [0.07, 0.99, 0.48, 0]]) { const b = box(w, h, 0.08, wood, 0.01); b.position.set(x, y, 0.02); b.castShadow = true; win.add(b); }
  for (let i = -3; i <= 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8), MAT.paint('#2c3a3a', 0.4, 0.6)); r.position.set(i * 0.12, 0, 0.03); win.add(r); }
  win.add(at(box(1.1, 0.04, 0.16, MAT.paint('#d8c9ad', 0.6, 0)), 0, -0.5, 0.07));
  // counter + stove + vessels
  const counter = new THREE.Group(); counter.position.set(0.3, 0, -2.6); room.add(counter);
  counter.add(at(box(1.5, 0.82, 0.62, MAT.paint('#a0683e', 0.6, 0), 0.02, 3), 0, 0.41, 0));
  for (const x of [-0.37, 0.37]) { counter.add(at(box(0.7, 0.66, 0.03, MAT.paint('#b77a49', 0.55, 0), 0.01), x, 0.42, 0.315)); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10), MAT.chrome()); k.position.set(x + (x < 0 ? 0.28 : -0.28), 0.5, 0.34); counter.add(k); }
  counter.add(at(box(1.56, 0.05, 0.66, new THREE.MeshPhysicalMaterial({ color: '#1d1f22', roughness: 0.18, clearcoat: 1, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.1, 0.1) }), 0.015), 0, 0.845, 0));
  const tileTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9c2b6'; g.lineWidth = 4; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#2f8f86'; for (let x = 0; x < w; x += 128) g.fillRect(x + 22, 86, 20, 20); });
  tileTex.repeat.set(3, 1);
  counter.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.42), new THREE.MeshPhysicalMaterial({ map: tileTex, roughness: 0.2, clearcoat: 0.8 })), 0, 1.08, -0.32));
  const steel = MAT.steel();
  counter.add(at(box(0.62, 0.07, 0.36, MAT.paint('#2b2e33', 0.3, 0.6), 0.015), 0.25, 0.905, 0));
  for (const x of [0.1, 0.4]) counter.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 24), MAT.plastic('#111', 0.5)), x, 0.95, 0));
  counter.add(at(lathe([[0, 0], [0.11, 0], [0.13, 0.03], [0.13, 0.15], [0.14, 0.16], [0.13, 0.165]], 48, steel), 0.4, 0.96, 0));
  counter.add(at(lathe([[0, 0], [0.035, 0], [0.045, 0.12], [0.047, 0.125]], 32, steel), -0.42, 0.87, 0.05));
  const dabba = lathe([[0, 0], [0.07, 0], [0.07, 0.16], [0.072, 0.165], [0.06, 0.18], [0, 0.185]], 40, steel);
  for (const x of [-0.6, -0.42]) counter.add(at(dabba.clone(), x, 0.87, -0.18));
  shadowAll(counter);
  const calTex = canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62828'; g.fillRect(0, 0, w, 92);
    g.fillStyle = '#fff'; g.font = 'bold 40px "Nirmala UI"'; g.textAlign = 'center'; g.fillText('டிசம்பர்', w / 2, 62);
    g.fillStyle = '#c62828'; g.font = 'bold 150px "Nirmala UI"'; g.fillText('11', w / 2, 250);
    g.fillStyle = '#333'; g.font = 'bold 30px "Nirmala UI"'; g.fillText('வியாழன்', w / 2, 318);
  });
  room.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.36), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.8 })), -0.42, 1.66, -2.94));
  return { room };
}

// ---------- draw-call reduction ----------
// Bakes every static mesh under `root` into one mesh per material (positions stay exact).
// Anything under a node in `keep` (moving parts), see-through/FX meshes, multi-material
// meshes and instanced meshes are left alone. Cuts the per-pass draw calls several times over.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function mergeStatic(root, keep = []) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const keepSet = new Set(keep), buckets = new Map(), victims = [];
  const blocked = o => { for (let p = o; p && p !== root; p = p.parent) if (keepSet.has(p)) return true; return false; };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.fx || o.material.transparent || !o.visible || blocked(o)) return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g); victims.push(o);
  });
  for (const o of victims) o.parent.remove(o);
  for (const { mat, cast, recv, geos } of buckets.values()) {
    const m = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos, false), mat);
    m.castShadow = cast; m.receiveShadow = recv; m.name = 'merged'; root.add(m);
  }
  return { merged: victims.length, meshes: buckets.size };
}
