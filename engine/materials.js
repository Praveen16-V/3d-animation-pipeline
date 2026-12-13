// Shared procedural materials, normal/height textures, Segment Zero weathering shader,
// geometry helpers, and static mesh batching for the 3D pipeline.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- texture helpers (results are cached per key, so nothing is generated twice) ----------
const TEX_CACHE = new Map();
export function cached(key, make) {
  if (!TEX_CACHE.has(key)) TEX_CACHE.set(key, make());
  return TEX_CACHE.get(key);
}

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// tileable multi-octave value noise, 0..1
export function heightField(size, seed, octaves = 4, base = 4, persistence = 0.5) {
  const out = new Float32Array(size * size);
  let amp = 1;
  let tot = 0;
  const rnd = mulberry32(seed);
  for (let o = 0; o < octaves; o++) {
    const n = base << o;
    const grid = new Float32Array(n * n);
    for (let i = 0; i < grid.length; i++) grid[i] = rnd();
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);
      const y1 = (y0 + 1) % n;
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const x1 = (x0 + 1) % n;
        const a = grid[y0 * n + x0];
        const b = grid[y0 * n + x1];
        const c = grid[y1 * n + x0];
        const d = grid[y1 * n + x1];
        const top = a + (b - a) * sx;
        const bot = c + (d - c) * sx;
        out[y * size + x] += amp * (top + (bot - top) * sy);
      }
    }
    tot += amp;
    amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

export function normalFromHeight(h, size, strength = 2) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  const img = g.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = ((at(x + 1, y) - at(x - 1, y)) * strength * size) / 64;
      const dy = ((at(x, y + 1) - at(x, y - 1)) * strength * size) / 64;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function heightFromCanvas(canvas) {
  const s = canvas.width;
  const d = canvas.getContext('2d').getImageData(0, 0, s, s).data;
  const h = new Float32Array(s * s);
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255;
  return h;
}

export const TEX = {
  orangePeel: () => cached('peel', () => normalFromHeight(heightField(256, 11, 3, 16, 0.55), 256, 0.6)),
  brushed: () =>
    cached('brushed', () => {
      const s = 256;
      const rnd = mulberry32(5);
      const h = new Float32Array(s * s);
      const rows = Array.from({ length: s }, () => rnd());
      const fine = heightField(s, 9, 2, 32);
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) h[y * s + x] = rows[y] * 0.8 + fine[y * s + x] * 0.2;
      }
      return normalFromHeight(h, s, 0.5);
    }),
  rough: () => cached('rough', () => normalFromHeight(heightField(256, 21, 5, 8, 0.6), 256, 1.2)),
  frost: () =>
    cached('frost', () =>
      canvasTex(256, 256, (g, w, h) => {
        const f = heightField(256, 31, 5, 8, 0.65);
        const img = g.createImageData(w, h);
        for (let i = 0; i < f.length; i++) {
          const v = 205 + f[i] * 50;
          img.data[i * 4] = v;
          img.data[i * 4 + 1] = v + 4;
          img.data[i * 4 + 2] = Math.min(255, v + 12);
          img.data[i * 4 + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      })
    ),
};

// ---------- "Segment Zero" matte weathering (see research/08) ----------
// Adds to any standard/physical material, in the shader: soft mottling (no flat single colour),
// lighter up-facing faces, and a darker dirt band near the floor.
export function weather(mat, { mottle = 0.06, top = 0.06, grime = 0.28, grimeH = 0.3 } = {}) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.wMot = { value: mottle };
    sh.uniforms.wTop = { value: top };
    sh.uniforms.wGr = { value: grime };
    sh.uniforms.wGrH = { value: grimeH };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * objectNormal);'
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying vec3 vWPos; varying vec3 vWNrm; uniform float wMot, wTop, wGr, wGrH;
      float wHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float wNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(wHash(i), wHash(i+vec3(1,0,0)), f.x), mix(wHash(i+vec3(0,1,0)), wHash(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(wHash(i+vec3(0,0,1)), wHash(i+vec3(1,0,1)), f.x), mix(wHash(i+vec3(0,1,1)), wHash(i+vec3(1,1,1)), f.x), f.y), f.z); }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      { float n = wNoise(vWPos * 6.0) * 0.6 + wNoise(vWPos * 23.0) * 0.4;
        diffuseColor.rgb *= 1.0 + (n - 0.5) * 2.0 * wMot;
        diffuseColor.rgb *= 1.0 + wTop * clamp(vWNrm.y, 0.0, 1.0);
        float g = 1.0 - smoothstep(0.0, wGrH, vWPos.y);
        diffuseColor.rgb *= 1.0 - wGr * g * (0.6 + 0.4 * n); }`
      );
  };
  mat.customProgramCacheKey = () => 'weather' + mottle + top + grime + grimeH;
  return mat;
}

// ---------- material library ----------
export const MAT = {
  paint: (color, rough = 0.6, metal = 0.1) =>
    weather(
      new THREE.MeshStandardMaterial({
        color,
        roughness: Math.max(rough, 0.5),
        metalness: Math.min(metal, 0.15),
        normalMap: TEX.orangePeel(),
        normalScale: new THREE.Vector2(0.2, 0.2),
      })
    ),
  steel: (rough = 0.26) =>
    new THREE.MeshStandardMaterial({
      color: '#dfe3e6',
      roughness: rough,
      metalness: 1,
      normalMap: TEX.brushed(),
      normalScale: new THREE.Vector2(0.35, 0.35),
    }),
  chrome: () => new THREE.MeshStandardMaterial({ color: '#eef1f3', roughness: 0.08, metalness: 1 }),
  copper: () =>
    new THREE.MeshStandardMaterial({
      color: '#c8794a',
      roughness: 0.3,
      metalness: 1,
      normalMap: TEX.brushed(),
      normalScale: new THREE.Vector2(0.25, 0.25),
    }),
  brass: () => new THREE.MeshStandardMaterial({ color: '#d8b46a', roughness: 0.22, metalness: 1 }),
  rubber: (c = '#1c1c1e') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0 }),
  plastic: (c, rough = 0.42) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 }),
  foam: () =>
    new THREE.MeshStandardMaterial({
      color: '#e9c463',
      roughness: 0.95,
      metalness: 0,
      normalMap: TEX.rough(),
      normalScale: new THREE.Vector2(0.8, 0.8),
    }),
  glass: () =>
    new THREE.MeshPhysicalMaterial({
      color: '#cfeff0',
      roughness: 0.05,
      metalness: 0,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1,
      depthWrite: false,
    }),
};

// share one material per recipe (fewer shader switches; lets mergeStatic batch more meshes)
for (const k of Object.keys(MAT)) {
  const make = MAT[k];
  const memo = new Map();
  MAT[k] = (...args) => {
    const key = JSON.stringify(args);
    if (!memo.has(key)) memo.set(key, make(...args));
    return memo.get(key);
  };
}

export function shadowAll(obj, cast = true, receive = true) {
  obj.traverse(o => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return obj;
}

export function box(w, h, d, mat, r = 0, seg = 2) {
  return new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d), mat);
}

export function lathe(points, segs, mat) {
  return new THREE.Mesh(
    new THREE.LatheGeometry(
      points.map(([x, y]) => new THREE.Vector2(x, y)),
      segs
    ),
    mat
  );
}

export function at(mesh, x, y, z) {
  mesh.position.set(x, y, z);
  return mesh;
}

export function tube(points, r, mat, segs = 64, closed = false, radial = 12) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal', 0.5);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r, radial, closed), mat);
}

// ---------- draw-call reduction ----------
// Bakes every static mesh under `root` into one mesh per material (positions stay exact).
// Anything under a node in `keep` (moving parts), see-through/FX meshes, multi-material
// meshes and instanced meshes are left alone.
export function mergeStatic(root, keep = []) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const keepSet = new Set(keep);
  const buckets = new Map();
  const victims = [];
  const blocked = o => {
    for (let p = o; p && p !== root; p = p.parent) if (keepSet.has(p)) return true;
    return false;
  };
  root.traverse(o => {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      Array.isArray(o.material) ||
      o.userData.fx ||
      o.material.transparent ||
      !o.visible ||
      blocked(o)
    )
      return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g);
    victims.push(o);
  });
  for (const o of victims) o.parent.remove(o);
  for (const { mat, cast, recv, geos } of buckets.values()) {
    const m = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos, false), mat);
    m.castShadow = cast;
    m.receiveShadow = recv;
    m.name = 'merged';
    root.add(m);
  }
  return { merged: victims.length, meshes: buckets.size };
}
