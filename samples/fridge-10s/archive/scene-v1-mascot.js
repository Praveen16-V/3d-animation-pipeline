// Ulagam Arivom — Zero-to-Build fridge sample (10 s, no voice).
// Deterministic: window.renderAt(t) draws the exact frame for time t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 10;
const F = 1 / FPS;
const curdW = new THREE.Vector3();

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeIn = k => k * k * k;
const easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// chip pop measured on Segment Zero: 6 frames, 35 → 80 → 100 → 105 → 100 %
function chipPop(t, t0) {
  const f = (t - t0) / F;
  if (f < 0) return 0;
  const keys = [0.35, 0.8, 1.0, 1.05, 1.02, 1.0];
  if (f >= keys.length - 1) return 1;
  const i = Math.floor(f);
  return lerp(keys[i], keys[i + 1], f - i);
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
function std(color, rough = 0.6, metal = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
}
function shadowAll(obj, cast = true, receive = true) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}
function lathe(points, segs = 48, mat) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs), mat);
}

// ---------- renderer ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3dcc0');
scene.fog = new THREE.Fog('#f1d6b6', 7, 16);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 60);
// image-based light so steel/chrome reflect something (metal is black without it)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

// ---------- textures ----------
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const n = 8, s = w / n, rnd = mulberry32(7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const red = (x + y) % 2 === 0;
    const base = red ? [176, 74, 52] : [232, 214, 184];
    const j = (rnd() - 0.5) * 14;
    g.fillStyle = `rgb(${base[0] + j},${base[1] + j},${base[2] + j})`;
    g.fillRect(x * s, y * s, s, s);
    for (let k = 0; k < 220; k++) { const a = rnd() * 0.06; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(x * s + rnd() * s, y * s + rnd() * s, 2, 2); }
  }
  g.strokeStyle = 'rgba(70,40,25,.55)'; g.lineWidth = 5;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(3, 3);

const wallTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#efdcb4'; g.fillRect(0, 0, w, h);
  const rnd = mulberry32(3);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(120,90,50,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
});
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(4, 2);

const tileTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c9c2b6'; g.lineWidth = 4;
  for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = '#2f8f86'; for (let x = 0; x < w; x += 128) g.fillRect(x + 22, 86, 20, 20);
});
tileTex.wrapS = THREE.RepeatWrapping; tileTex.repeat.set(3, 1);

const skyTex = canvasTex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(0.55, '#fff2c4'); gr.addColorStop(1, '#ffe2a0');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * 0.62, h * 0.32, 4, w * 0.62, h * 0.32, 200);
  sun.addColorStop(0, '#ffffff'); sun.addColorStop(0.18, '#fffbe6'); sun.addColorStop(0.5, 'rgba(255,220,140,.5)'); sun.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
  // coconut tree silhouette
  g.strokeStyle = '#5a4a32'; g.lineWidth = 16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(90, h); g.quadraticCurveTo(70, 330, 150, 170); g.stroke();
  g.strokeStyle = '#4f6b35'; g.lineWidth = 10;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * 0.27; const len = 150;
    g.beginPath(); g.moveTo(150, 170);
    g.quadraticCurveTo(150 + Math.cos(a) * len * 0.6, 150 + Math.sin(a) * len * 0.4, 150 + Math.cos(a) * len, 190 + Math.sin(a) * len * 0.35 + 40);
    g.stroke();
  }
  g.fillStyle = 'rgba(90,120,70,.55)'; g.fillRect(0, h - 70, w, 70);
});

const calTex = canvasTex(256, 360, (g, w, h) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c62828'; g.fillRect(0, 0, w, 92);
  g.fillStyle = '#fff'; g.font = 'bold 40px "Nirmala UI"'; g.textAlign = 'center'; g.fillText('டிசம்பர்', w / 2, 62);
  g.fillStyle = '#c62828'; g.font = 'bold 150px "Nirmala UI"'; g.fillText('11', w / 2, 250);
  g.fillStyle = '#333'; g.font = 'bold 30px "Nirmala UI"'; g.fillText('வியாழன்', w / 2, 318);
});

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#cfe0ff', '#9a6a44', 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffcf9c', 3.4);
sun.position.set(-3.6, 4.6, 2.8); sun.target.position.set(0.2, 0, -1.8);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 });
sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const winLight = new THREE.RectAreaLight('#ffd9a0', 7, 1.0, 0.95); winLight.position.set(0.45, 1.55, -2.9); winLight.lookAt(0.45, 1.0, 0); scene.add(winLight);
const cool = new THREE.PointLight('#9ec4ff', 2.2, 6, 2); cool.position.set(2.2, 2.2, 1.2); scene.add(cool);

// ---------- room ----------
const room = new THREE.Group(); scene.add(room);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), std('#ffffff', 0.55, 0, { map: floorTex }));
floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; room.add(floor);
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), std('#ffffff', 0.9, 0, { map: wallTex }));
backWall.position.set(0, 2, -2.95); backWall.receiveShadow = true; room.add(backWall);
const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), std('#ffffff', 0.9, 0, { map: wallTex }));
leftWall.rotation.y = Math.PI / 2; leftWall.position.set(-2.45, 2, 1); leftWall.receiveShadow = true; room.add(leftWall);
const rightWall = leftWall.clone(); rightWall.rotation.y = -Math.PI / 2; rightWall.position.set(2.7, 2, 1); room.add(rightWall);
// skirting
const skirt = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 0.02), std('#8a4a2c', 0.6)); skirt.position.set(0, 0.05, -2.94); room.add(skirt);
// window with grill
const win = new THREE.Group(); win.position.set(0.45, 1.6, -2.93); room.add(win);
const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
glass.material.color.setScalar(1.25); win.add(glass);
const woodMat = std('#7a4a2a', 0.55);
for (const [w, h, x, y] of [[1.02, 0.07, 0, 0.46], [1.02, 0.07, 0, -0.46], [0.07, 0.99, -0.48, 0], [0.07, 0.99, 0.48, 0]]) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), woodMat); b.position.set(x, y, 0.02); b.castShadow = true; win.add(b);
}
const grillMat = std('#2c3a3a', 0.4, 0.6);
for (let i = -3; i <= 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8), grillMat); r.position.set(i * 0.12, 0, 0.03); win.add(r); }
const sill = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.16), std('#d8c9ad', 0.6)); sill.position.set(0, -0.5, 0.07); win.add(sill);
// counter + stove + vessels
const counter = new THREE.Group(); counter.position.set(0.3, 0, -2.6); room.add(counter);
const cab = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.82, 0.62, 3, 0.02), std('#a0683e', 0.6)); cab.position.y = 0.41; counter.add(cab);
for (const x of [-0.37, 0.37]) {
  const d = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.66, 0.03, 2, 0.01), std('#b77a49', 0.55)); d.position.set(x, 0.42, 0.315); counter.add(d);
  const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10), std('#d9d9d9', 0.2, 1)); k.position.set(x + (x < 0 ? 0.28 : -0.28), 0.5, 0.34); counter.add(k);
}
const top = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.05, 0.66, 2, 0.015), std('#1d1f22', 0.25, 0.1)); top.position.y = 0.845; counter.add(top);
const tiles = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.42), std('#ffffff', 0.35, 0, { map: tileTex })); tiles.position.set(0, 1.08, -0.32); counter.add(tiles);
const steel = std('#dfe3e6', 0.22, 1);
const stove = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.07, 0.36, 2, 0.015), std('#2b2e33', 0.3, 0.6)); stove.position.set(0.25, 0.905, 0); counter.add(stove);
for (const x of [0.1, 0.4]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 24), std('#111', 0.5)); b.position.set(x, 0.95, 0); counter.add(b); }
const pot = lathe([[0, 0], [0.11, 0], [0.13, 0.03], [0.13, 0.15], [0.14, 0.16], [0.13, 0.165]], 40, steel); pot.position.set(0.4, 0.96, 0); counter.add(pot);
const tumbler = lathe([[0, 0], [0.035, 0], [0.045, 0.12], [0.047, 0.125]], 32, steel); tumbler.position.set(-0.42, 0.87, 0.05); counter.add(tumbler);
const dabba = lathe([[0, 0], [0.07, 0], [0.07, 0.16], [0.072, 0.165], [0.06, 0.18], [0, 0.185]], 32, steel);
for (const x of [-0.6, -0.42]) { const d = dabba.clone(); d.position.set(x, 0.87, -0.18); counter.add(d); }
shadowAll(counter);
// Tamil calendar
const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.36), std('#ffffff', 0.8, 0, { map: calTex })); cal.position.set(-0.42, 1.66, -2.94); room.add(cal);

// ---------- steel almirah (beero) ----------
const ALM = { x: -1.3, z: -2.42, w: 1.0, h: 1.9, d: 0.55 };
const almirah = new THREE.Group(); almirah.position.set(ALM.x, 0, ALM.z); scene.add(almirah);
const almPaint = std('#7f948a', 0.38, 0.35);
const almIn = std('#5d6c66', 0.6, 0.2);
// carcass: back, sides, top, bottom (open front)
const t = 0.025;
for (const [w, h, d, x, y, z, m] of [
  [ALM.w, ALM.h, t, 0, ALM.h / 2 + 0.06, -ALM.d / 2 + t / 2, almIn],
  [t, ALM.h, ALM.d, -ALM.w / 2 + t / 2, ALM.h / 2 + 0.06, 0, almPaint],
  [t, ALM.h, ALM.d, ALM.w / 2 - t / 2, ALM.h / 2 + 0.06, 0, almPaint],
  [ALM.w, t, ALM.d, 0, ALM.h + 0.06 - t / 2, 0, almPaint],
  [ALM.w, t, ALM.d, 0, 0.06 + t / 2, 0, almPaint],
]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); almirah.add(b); }
const cap = new THREE.Mesh(new RoundedBoxGeometry(ALM.w + 0.04, 0.05, ALM.d + 0.04, 2, 0.015), almPaint); cap.position.y = ALM.h + 0.085; almirah.add(cap);
const base = new THREE.Mesh(new THREE.BoxGeometry(ALM.w - 0.04, 0.06, ALM.d - 0.06), std('#3a403d', 0.6)); base.position.y = 0.03; almirah.add(base);
for (const y of [0.62, 0.95, 1.4]) { const s = new THREE.Mesh(new THREE.BoxGeometry(ALM.w - 0.05, 0.02, ALM.d - 0.04), almPaint); s.position.set(0, y, 0); almirah.add(s); }
// folded clothes on top shelf, saree stack
const clothColors = ['#c2185b', '#f9a825', '#1565c0', '#2e7d32'];
clothColors.forEach((c, i) => { const b = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.06, 0.32, 2, 0.02), std(c, 0.9)); b.position.set(-0.22, 1.44 + i * 0.062, -0.02); almirah.add(b); });
// doors (hinged at the outer edges)
function makeDoor(sign) {
  const pivot = new THREE.Group(); pivot.position.set(sign * ALM.w / 2, 0, ALM.d / 2); almirah.add(pivot);
  const door = new THREE.Mesh(new RoundedBoxGeometry(ALM.w / 2 - 0.006, ALM.h - 0.02, 0.025, 2, 0.008), almPaint);
  door.position.set(-sign * (ALM.w / 4), ALM.h / 2 + 0.06, 0.0125); pivot.add(door);
  // pressed panel lines
  for (const y of [0.55, 1.35]) { const l = new THREE.Mesh(new THREE.BoxGeometry(ALM.w / 2 - 0.12, 0.012, 0.004), std('#6c7f76', 0.4, 0.3)); l.position.set(-sign * (ALM.w / 4), y, 0.027); pivot.add(l); }
  if (sign > 0) {
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.22, 0.03, 2, 0.01), std('#e8e8e8', 0.15, 1)); handle.position.set(-ALM.w / 2 + 0.06, 1.05, 0.04); pivot.add(handle);
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16), std('#d4b36a', 0.25, 1)); lock.rotation.x = Math.PI / 2; lock.position.set(-ALM.w / 2 + 0.06, 1.25, 0.03); pivot.add(lock);
  }
  return pivot;
}
const doorL = makeDoor(-1), doorR = makeDoor(1);
shadowAll(almirah);

// interior light so the shelf reads in close-ups
const almLight = new THREE.PointLight('#ffe2b8', 1.6, 2.4, 2); almLight.position.set(ALM.x + 0.15, 1.3, ALM.z + 0.45); scene.add(almLight);
// steel tray with curd bowl + ice block (carried as one prop)
const tray = new THREE.Group(); scene.add(tray);
tray.add(lathe([[0, 0], [0.2, 0], [0.23, 0.02], [0.235, 0.024]], 48, steel));
const curd = new THREE.Group(); curd.position.set(-0.095, 0.012, 0); tray.add(curd);
const bowl = lathe([[0, 0], [0.06, 0], [0.1, 0.04], [0.115, 0.075], [0.118, 0.08]], 40, steel); curd.add(bowl);
const curdTopMat = std('#fbfaf3', 0.55);
const curdTop = new THREE.Mesh(new THREE.CircleGeometry(0.108, 40), curdTopMat); curdTop.rotation.x = -Math.PI / 2; curdTop.position.y = 0.066; curd.add(curdTop);
const ice = new THREE.Group(); ice.position.set(0.115, 0.012, 0); tray.add(ice);
const iceBlock = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.11, 0.11, 3, 0.025),
  new THREE.MeshPhysicalMaterial({ color: '#d6f3ff', roughness: 0.06, transmission: 0.55, thickness: 0.1, ior: 1.31, transparent: true, opacity: 0.93, clearcoat: 1 }));
iceBlock.position.y = 0.056; ice.add(iceBlock);
shadowAll(tray);
const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.1, 40), new THREE.MeshPhysicalMaterial({ color: '#a8dcf7', roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.7 }));
puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1.3, 0.9, 1); puddle.position.set(0.11, 0.026, 0); tray.add(puddle);

// stink waves
function wavyTex(color) {
  return canvasTex(64, 256, (g, w, h) => {
    g.strokeStyle = color; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath();
    for (let y = h - 10; y > 10; y -= 4) { const x = w / 2 + Math.sin(y / 22) * 16; y === h - 10 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  });
}
const stinkTex = wavyTex('#7cc341');
const stinks = [0, 1, 2].map(i => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: stinkTex, transparent: true, depthWrite: false })); s.scale.set(0.06, 0.24, 1); scene.add(s); return s; });
function glowTex(inner, outer) {
  return canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, inner); r.addColorStop(0.45, outer); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
}
const redGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,70,50,.95)', 'rgba(255,40,30,.35)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
scene.add(redGlow);

// ---------- fridge ----------
const FR = { x: 1.62, z: -2.36, w: 0.78, h: 1.78, d: 0.7 };
const fridge = new THREE.Group(); fridge.position.set(FR.x, 0, FR.z); scene.add(fridge);
const shellMats = [];
function shellMat(color, rough = 0.32, metal = 0.05) { const m = std(color, rough, metal, { transparent: true }); m.userData.base = new THREE.Color(color); shellMats.push(m); return m; }
const enamel = shellMat('#f3f0e8');
const bodyMesh = new THREE.Mesh(new RoundedBoxGeometry(FR.w, FR.h - 0.08, FR.d - 0.04, 4, 0.05), enamel); bodyMesh.position.set(0, FR.h / 2 + 0.04, -0.02); fridge.add(bodyMesh);
const freezerDoor = new THREE.Mesh(new RoundedBoxGeometry(FR.w - 0.01, 0.5, 0.05, 3, 0.02), shellMat('#f7f5ef')); freezerDoor.position.set(0, FR.h - 0.27, FR.d / 2 - 0.01); fridge.add(freezerDoor);
const mainDoor = new THREE.Mesh(new RoundedBoxGeometry(FR.w - 0.01, 1.14, 0.05, 3, 0.02), shellMat('#f7f5ef')); mainDoor.position.set(0, 0.64, FR.d / 2 - 0.01); fridge.add(mainDoor);
const chrome = shellMat('#cfd4d8', 0.15, 1);
for (const [y, h] of [[FR.h - 0.32, 0.24], [0.95, 0.42]]) { const hd = new THREE.Mesh(new RoundedBoxGeometry(0.035, h, 0.04, 2, 0.012), chrome); hd.position.set(-FR.w / 2 + 0.07, y, FR.d / 2 + 0.04); fridge.add(hd); }
const badge = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.035, 0.01, 2, 0.008), shellMat('#9aa3aa', 0.2, 1)); badge.position.set(0.18, FR.h - 0.12, FR.d / 2 + 0.02); fridge.add(badge);
for (const x of [-0.3, 0.3]) { const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 12), shellMat('#333', 0.5)); foot.position.set(x, 0.025, 0.2); fridge.add(foot); }
shadowAll(fridge);
// x-ray edge lines
const edgeMat = new THREE.LineBasicMaterial({ color: '#7fe6ff', transparent: true, opacity: 0, toneMapped: false });
for (const m of [bodyMesh, freezerDoor, mainDoor]) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), edgeMat); e.position.copy(m.position); fridge.add(e); }

// internals (world space)
const internals = new THREE.Group(); scene.add(internals);
const CMP = v3(FR.x + 0.05, 0.2, FR.z - 0.2);
const compressor = new THREE.Group(); compressor.position.copy(CMP); internals.add(compressor);
const cmpMat = std('#2a2f37', 0.32, 0.6, { emissive: new THREE.Color('#ffd23f'), emissiveIntensity: 0 });
const cmpBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.1, 8, 24), cmpMat); cmpBody.position.y = 0.02; compressor.add(cmpBody);
const cmpHi = new THREE.Mesh(cmpBody.geometry, new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.BackSide, transparent: true, toneMapped: false }));
cmpHi.position.copy(cmpBody.position); cmpHi.scale.setScalar(1.13); compressor.add(cmpHi);
for (const [x, z] of [[-0.05, 0], [0.05, 0]]) { const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 10), std('#b8733e', 0.35, 0.8)); stub.position.set(x, 0.17, z); compressor.add(stub); }
const cmpBase = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.03, 0.26, 2, 0.01), std('#3a3f46', 0.5, 0.5)); cmpBase.position.y = -0.13; compressor.add(cmpBase);
const term = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.05, 0.04, 2, 0.01), std('#111', 0.5)); term.position.set(0.1, 0.02, 0.06); compressor.add(term);
// refrigerant loop path
const loopPts = [];
const backZ = FR.z - FR.d / 2 - 0.05;
loopPts.push(v3(CMP.x + 0.05, CMP.y + 0.16, CMP.z)); // discharge
loopPts.push(v3(FR.x + 0.3, 0.32, backZ));
for (let i = 0; i < 8; i++) { const y = 0.42 + i * 0.15; const [a, b] = i % 2 === 0 ? [FR.x + 0.3, FR.x - 0.3] : [FR.x - 0.3, FR.x + 0.3]; loopPts.push(v3(a, y, backZ), v3(b, y, backZ)); }
loopPts.push(v3(FR.x - 0.2, FR.h - 0.08, FR.z - 0.25)); // capillary into freezer
for (let i = 0; i < 4; i++) { const y = FR.h - 0.18 - i * 0.07; loopPts.push(v3(i % 2 ? FR.x + 0.26 : FR.x - 0.26, y, FR.z - 0.05)); }
loopPts.push(v3(FR.x + 0.22, 1.1, FR.z - 0.28)); // suction line down
loopPts.push(v3(CMP.x - 0.1, CMP.y + 0.16, CMP.z));
const loop = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal');
const pipeMat = std('#b8733e', 0.35, 0.8, { emissive: new THREE.Color('#000000') });
const pipe = new THREE.Mesh(new THREE.TubeGeometry(loop, 900, 0.011, 8, true), pipeMat); internals.add(pipe);
// zone boundaries: convert control-point index → arc-length fraction
const total = loopPts.length, LENS = loop.getLengths(4000);
const idxToU = i => LENS[Math.round((i / total) * 4000)] / LENS[4000];
const U_COND_END = idxToU(17), U_EVAP_START = idxToU(18), U_EVAP_END = idxToU(22);
const N_PART = 140;
const partGeo = new THREE.SphereGeometry(0.016, 10, 8);
const partMat = new THREE.MeshBasicMaterial({ toneMapped: false });
const parts = new THREE.InstancedMesh(partGeo, partMat, N_PART); internals.add(parts);
const hot = new THREE.Color('#ff7a1a'), warm = new THREE.Color('#ffc23d'), cold = new THREE.Color('#38c9ff'), cool2 = new THREE.Color('#9fe8ff');
// heat waves behind the condenser
const heatTex = wavyTex('#ff8a2a');
const heats = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heatTex, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(0.08, 0.3, 1); internals.add(s); return s; });
// cold sparkles in freezer
const snowTex = glowTex('rgba(220,250,255,1)', 'rgba(120,220,255,.5)');
const snows = Array.from({ length: 18 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: snowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(0.05); internals.add(s); return s; });
// highlight ring + arrow on compressor
const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,230,90,.9)', 'rgba(255,200,40,.35)'), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
ring.position.copy(CMP).add(v3(0, 0.02, 0.05)); internals.add(ring);
const arrow = new THREE.Group(); internals.add(arrow);
const arrowMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false, depthTest: false });
const aCone = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 24), arrowMat); aCone.rotation.x = Math.PI; arrow.add(aCone);
const aStem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.1, 16), arrowMat); aStem.position.y = 0.09; arrow.add(aStem);
arrow.renderOrder = 10; aCone.renderOrder = 10; aStem.renderOrder = 10;

// ---------- sun beam + dust ----------
const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,170,.55)'); gr.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); });
const beams = new THREE.Group(); scene.add(beams);
for (let i = 0; i < 3; i++) {
  const b = new THREE.Mesh(new THREE.PlaneGeometry(0.75 - i * 0.15, 3.2), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  b.position.set(0.45 + (i - 1) * 0.12, 0.45, -1.4); b.rotation.set(-0.95, 0.12 * (i - 1), 0); beams.add(b);
}
const dustTex = glowTex('rgba(255,245,220,1)', 'rgba(255,230,180,.3)');
const dust = Array.from({ length: 40 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(0.012); beams.add(s); s.userData.r = mulberry32(100 + i); s.userData.p = [s.userData.r(), s.userData.r(), s.userData.r()]; return s; });

// ---------- mascot ----------
// Round-head explorer: amber hat, teal shirt (brand colours). Real 3D sphere head with swappable face textures.
const FACE = {};
function drawFace(kind) {
  // equirect texture for a sphere: u = 0.25 faces +Z, so the face is centred at x = 256
  return canvasTex(1024, 512, (g) => {
    g.fillStyle = '#fbefd9'; g.fillRect(0, 0, 1024, 512);
    g.save(); g.translate(256, 262); g.scale(0.78, 0.78);
    const cx = 0, cy = 0;
    g.fillStyle = 'rgba(255,140,120,.42)';
    g.beginPath(); g.ellipse(cx - 112, cy + 48, 30, 18, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx + 112, cy + 48, 30, 18, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#141414'; g.strokeStyle = '#141414'; g.lineCap = 'round'; g.lineJoin = 'round';
    const eye = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    const bigEye = (x, y) => { g.fillStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 40, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#141414'; eye(x, y + 4, 14); };
    const line = (pts, lw = 13) => { g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    if (kind === 'proud') {
      line([[cx - 95, cy - 18], [cx - 45, cy - 18]], 14); line([[cx + 45, cy - 18], [cx + 95, cy - 18]], 14);
      eye(cx - 70, cy - 8, 12); eye(cx + 70, cy - 8, 12);
      line([[cx - 100, cy - 62], [cx - 40, cy - 52]]); line([[cx + 40, cy - 52], [cx + 100, cy - 62]]);
      line([[cx - 60, cy + 82], [cx - 10, cy + 100], [cx + 60, cy + 70]], 13);
    } else if (kind === 'happy') {
      g.lineWidth = 13; g.beginPath(); g.arc(cx - 70, cy - 5, 22, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.beginPath(); g.arc(cx + 70, cy - 5, 22, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.fillStyle = '#7a1f1f'; g.beginPath(); g.moveTo(cx - 70, cy + 68); g.quadraticCurveTo(cx, cy + 160, cx + 70, cy + 68); g.closePath(); g.fill(); g.lineWidth = 11; g.stroke();
    } else if (kind === 'shock') {
      bigEye(cx - 70, cy - 10); bigEye(cx + 70, cy - 10); g.fillStyle = '#141414';
      line([[cx - 108, cy - 80], [cx - 40, cy - 92]]); line([[cx + 40, cy - 92], [cx + 108, cy - 80]]);
      g.lineWidth = 11; g.beginPath(); g.ellipse(cx, cy + 92, 26, 34, 0, 0, Math.PI * 2); g.fillStyle = '#5a1414'; g.fill(); g.stroke();
    } else if (kind === 'disgust') {
      g.fillStyle = 'rgba(120,190,60,.3)'; g.beginPath(); g.ellipse(cx, cy + 60, 170, 110, 0, 0, Math.PI); g.fill(); g.fillStyle = '#141414';
      line([[cx - 100, cy - 14], [cx - 45, cy - 4]], 14); line([[cx + 45, cy - 4], [cx + 100, cy - 14]], 14);
      line([[cx - 104, cy - 60], [cx - 40, cy - 40]]); line([[cx + 40, cy - 40], [cx + 104, cy - 60]]);
      line([[cx - 60, cy + 92], [cx - 30, cy + 80], [cx, cy + 92], [cx + 30, cy + 80], [cx + 60, cy + 92]], 12);
    } else if (kind === 'curious') {
      eye(cx - 70, cy - 8, 16); eye(cx + 70, cy - 8, 16);
      line([[cx - 100, cy - 70], [cx - 40, cy - 64]]); line([[cx + 40, cy - 80], [cx + 100, cy - 92]]);
      line([[cx - 40, cy + 88], [cx + 40, cy + 82]], 12);
    }
    g.restore();
  });
}
for (const k of ['proud', 'happy', 'shock', 'disgust', 'curious']) FACE[k] = drawFace(k);
const mascot = new THREE.Group(); scene.add(mascot);
const body = new THREE.Group(); mascot.add(body);
const outlineMat = new THREE.MeshBasicMaterial({ color: '#141414', side: THREE.BackSide });
function outlined(geo, mat, s = 1.08) { const g = new THREE.Group(); const m = new THREE.Mesh(geo, mat); const o = new THREE.Mesh(geo, outlineMat); o.scale.setScalar(s); m.castShadow = true; g.add(m, o); return g; }
const shirt = std('#17958a', 0.7), pants = std('#3a3550', 0.8), skin = std('#fbefd9', 0.7), limb = std('#1b1b1b', 0.6);
const torso = outlined(new THREE.CapsuleGeometry(0.15, 0.2, 8, 20), shirt, 1.07); torso.position.y = 0.6; body.add(torso);
const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.04, 24), std('#6b3f1d', 0.6)); belt.position.y = 0.5; body.add(belt);
const shorts = outlined(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 24), pants, 1.06); shorts.position.y = 0.43; body.add(shorts);
function stick(len, r = 0.022) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), limb); m.position.y = -len / 2; m.castShadow = true; g.add(m); const hand = outlined(new THREE.SphereGeometry(0.035, 16, 12), skin, 1.15); hand.position.y = -len; g.add(hand); g.userData.hand = hand; g.userData.mesh = m; g.userData.len = len; return g; }
const legL = stick(0.38, 0.024), legR = stick(0.38, 0.024); legL.position.set(-0.07, 0.4, 0); legR.position.set(0.07, 0.4, 0); body.add(legL, legR);
for (const l of [legL, legR]) { l.userData.hand.visible = false; const shoe = outlined(new RoundedBoxGeometry(0.08, 0.05, 0.13, 2, 0.02), std('#5a3216', 0.6), 1.12); shoe.position.set(0, -0.37, 0.03); l.add(shoe); }
const armL = stick(0.32), armR = stick(0.32); armL.position.set(-0.16, 0.74, 0); armR.position.set(0.16, 0.74, 0); body.add(armL, armR);
const headGroup = new THREE.Group(); headGroup.position.y = 1.06; body.add(headGroup);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 32), new THREE.MeshStandardMaterial({ map: FACE.proud, roughness: 0.7 }));
head.castShadow = true; headGroup.add(head);
const headOut = new THREE.Mesh(head.geometry, outlineMat); headOut.scale.setScalar(1.055); headGroup.add(headOut);
const hatMat = std('#f2a516', 0.55);
const hat = new THREE.Group(); hat.position.set(0, 0.1, -0.01); hat.rotation.set(-0.14, 0, 0.07); headGroup.add(hat);
hat.add(outlined(new THREE.CylinderGeometry(0.27, 0.27, 0.018, 48), hatMat, 1.04));
const crown = outlined(new THREE.SphereGeometry(0.168, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hatMat, 1.05); crown.scale.y = 0.85; crown.position.y = 0.005; hat.add(crown);
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.171, 0.171, 0.045, 40, 1, true), std('#127a72', 0.6)); band.position.y = 0.03; hat.add(band);
shadowAll(hat, true, false);
const sweatTex = canvasTex(96, 128, (g) => { g.fillStyle = '#8fd6ff'; g.strokeStyle = '#141414'; g.lineWidth = 7; g.beginPath(); g.moveTo(48, 8); g.bezierCurveTo(90, 70, 84, 118, 48, 118); g.bezierCurveTo(12, 118, 6, 70, 48, 8); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(36, 84, 8, 14, 0.3, 0, Math.PI * 2); g.fill(); });
const sweat = new THREE.Sprite(new THREE.SpriteMaterial({ map: sweatTex, transparent: true, depthTest: false, toneMapped: false })); sweat.renderOrder = 5; scene.add(sweat);
const _tmpV = new THREE.Vector3(), _tmpQ = new THREE.Quaternion(), _down = v3(0, -1, 0);
function aimArm(arm, worldTarget, reach = true) {
  arm.parent.updateWorldMatrix(true, false);
  const shoulderW = arm.getWorldPosition(new THREE.Vector3());
  const dirW = _tmpV.copy(worldTarget).sub(shoulderW);
  const dist = dirW.length();
  const parentQ = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  const dirL = dirW.normalize().applyQuaternion(parentQ);
  arm.quaternion.setFromUnitVectors(_down, dirL);
  { const s = reach ? clamp(dist / arm.userData.len, 0.6, 1.6) : 1; arm.userData.mesh.scale.y = s; arm.userData.mesh.position.y = -arm.userData.len * s / 2; arm.userData.hand.position.y = -arm.userData.len * s; }
}
function restArm(arm, ax, az) { arm.quaternion.setFromEuler(new THREE.Euler(ax, 0, az)); arm.userData.mesh.scale.y = 1; arm.userData.mesh.position.y = -arm.userData.len / 2; arm.userData.hand.position.y = -arm.userData.len; }

// ---------- post-processing ----------
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H);
gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: 16 });
gtao.blendIntensity = 0.85;
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.5, 0.95); composer.addPass(bloom);
const MotionBlur = {
  uniforms: { tDiffuse: { value: null }, uVel: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uVel; varying vec2 vUv;
    void main(){ vec4 acc=vec4(0.); float n=0.; for(int i=0;i<24;i++){ float k=(float(i)/23.)-.5; acc+=texture2D(tDiffuse, vUv+uVel*k); n+=1.; } gl_FragColor=acc/n; }`,
};
const mblur = new ShaderPass(MotionBlur); composer.addPass(mblur);
composer.addPass(new OutputPass());
const Grade = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWhite: { value: 0 } },
  vertexShader: MotionBlur.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*61.7)*43758.5453); }
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      c = mix(c, c*vec3(1.04,1.0,0.94), .6);                 // warm grade
      c = (c-.5)*1.06+.5;                                    // gentle contrast
      vec2 d=vUv-.5; d.x*=0.5625; float v=smoothstep(.75,.25,length(d)*1.25); c*=mix(.82,1.,v);   // vignette
      c += (h(vUv*vec2(1080.,1920.))-.5)*.035;               // film grain
      gl_FragColor=vec4(c,1.); }`,
};
const grade = new ShaderPass(Grade); composer.addPass(grade);

// ---------- timeline ----------
const SHELF = v3(-1.1, 0.962, -2.3);          // where the tray rests in the almirah
const SHOTS = {
  s1: { pos: v3(-0.55, 1.78, -0.25), tgt: v3(-1.18, 0.92, -2.25), fov: 42 },   // high over-the-shoulder: placing the tray
  s2: { pos: v3(-0.72, 1.22, 0.45), tgt: v3(-1.3, 0.98, -1.9), fov: 40 },      // frontal: doors slam, thumbs up
  s4: { pos: v3(-0.6, 1.72, -0.3), tgt: v3(-1.18, 0.95, -2.25), fov: 42 },     // 2 h later: reveal over the shoulder
  s6: { pos: v3(0.98, 1.2, 0.8), tgt: v3(1.38, 0.9, -2.2), fov: 42 },          // fridge + mascot
};
const CLOSE_CURD = { pos: v3(-0.92, 1.3, -1.55), tgt: v3(-1.12, 0.98, -2.3) };
const CLOSE_CMP = { pos: v3(1.5, 0.62, -1.3), tgt: CMP.clone().add(v3(0, 0.03, 0)) };
function dolly(shot, k) { const p = shot.pos.clone().lerp(shot.tgt, k); return { pos: p, tgt: shot.tgt.clone(), fov: shot.fov }; }
function camAt(t) {
  let c;
  if (t < 1.6) {
    // opening push-in: eases out, then ~5 %/s drift
    c = dolly(SHOTS.s1, 0.16 * easeOut(seg(t, 0, 1.1)) + 0.03 * t);
  } else if (t < 3.0) {
    c = dolly(SHOTS.s2, 0.05 * (t - 1.6));
  } else if (t < 6.0) {
    // after the white-out: slow push, then 30 f punch-in onto the sour curd
    const base = dolly(SHOTS.s4, 0.04 * (t - 3.0));
    const pk = easeInOut(seg(t, 4.35, 5.35));
    c = { pos: base.pos.lerp(CLOSE_CURD.pos, pk), tgt: base.tgt.lerp(CLOSE_CURD.tgt, pk), fov: lerp(42, 36, pk) };
    c.pos.add(v3(0, 0, -0.04 * seg(t, 5.35, 6.0)));
  } else if (t < 6.67) {
    // fly-to: accelerate ~16 f, settle in ~4 f
    const s = seg(t, 6.0, 6.67);
    const u = s < 0.82 ? 0.86 * Math.pow(s / 0.82, 2.2) : 0.86 + 0.14 * easeOut((s - 0.82) / 0.18);
    const aPos = CLOSE_CURD.pos.clone().add(v3(0, 0, -0.04)), b = dolly(SHOTS.s6, 0);
    const pos = aPos.clone().lerp(b.pos, u); pos.y += Math.sin(u * Math.PI) * 0.35; pos.z += Math.sin(u * Math.PI) * 0.9;
    c = { pos, tgt: CLOSE_CURD.tgt.clone().lerp(b.tgt, easeInOut(u)), fov: lerp(36, 42, u) };
  } else {
    const base = dolly(SHOTS.s6, 0.05 * (t - 6.67));
    const pk = easeInOut(seg(t, 8.55, 9.55));
    c = { pos: base.pos.lerp(CLOSE_CMP.pos, pk), tgt: base.tgt.lerp(CLOSE_CMP.tgt, pk), fov: lerp(42, 36, pk) };
    c.pos.add(v3(0, 0, -0.03 * seg(t, 9.55, 10)));
  }
  // blur-cut whip around the 1.6 s cut: 4 f accel, cut hidden in the streak, 5 f settle
  const wc = 1.6;
  if (t > wc - 4 * F && t < wc + 5 * F) {
    const before = t < wc;
    const k = before ? easeIn(seg(t, wc - 4 * F, wc)) : 1 - easeOut(seg(t, wc, wc + 5 * F));
    const side = new THREE.Vector3().subVectors(c.tgt, c.pos).cross(v3(0, 1, 0)).normalize();
    c.tgt.addScaledVector(side, (before ? 1 : -1) * k * 1.6);
  }
  return c;
}
function applyCam(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld(); }

// captions: one word at a time, ~1 frame before the (imagined) spoken word
const LINES = [
  { t0: 0.0, t1: 3.0, words: ['வெயில்ல', 'தயிர்', 'கெடாம', 'இருக்க,', 'பீரோவுக்குள்ள', 'ஐஸ்', 'வச்சா', 'போதுமா?'] },
  { t0: 3.05, t1: 6.0, words: ['ரெண்டு', 'மணி', 'நேரத்துல', 'ஐஸ்', 'உருகி,', 'தயிர்', 'புளிச்சுடும்!'] },
  { t0: 6.05, t1: 9.0, words: ['அதனால', 'உள்ள', 'இருக்குற', 'சூட்டை', 'வெளிய', 'தள்ளுற', 'பம்ப்', 'வேணும்.'] },
  { t0: 9.0, t1: 10.0, words: ['இது', 'Compressor.'] },
];
const WORDS = [];
for (const L of LINES) {
  const lens = L.words.map(w => Math.max(3, [...w].length));
  const sum = lens.reduce((a, b) => a + b, 0);
  let acc = L.t0;
  L.words.forEach((w, i) => { WORDS.push({ w, t: acc }); acc += (L.t1 - L.t0) * lens[i] / sum; });
}
const capEl = document.getElementById('capWord');
function setCaption(t) {
  let cur = null; for (const w of WORDS) if (t >= w.t - F) cur = w;
  if (!cur) { capEl.textContent = ''; return; }
  if (capEl.textContent !== cur.w) capEl.textContent = cur.w;
  const f = (t - (cur.t - F)) / F; const s = f < 1 ? 1.18 : f < 2 ? 1.05 : 1.0;   // 118 → 105 → 100 % over 3 f
  capEl.style.transform = `scale(${s})`;
}
const $ = id => document.getElementById(id);
function setChip(el, t, tIn, tOut, base = '') {
  const vis = t >= tIn && t < tOut;
  const s = vis ? chipPop(t, tIn) : 0;
  el.style.opacity = vis ? 1 : 0;
  el.style.transform = `${base} scale(${s})`;
}
function screenOf(world) { const p = world.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z }; }

// ---------- per-frame state ----------
const MA = v3(-1.42, 0, -1.72), MA_BACK = v3(-1.38, 0, -1.45), MB = v3(1.0, 0, -1.8);
const TH_ALM = 2.84, TH_CAM2 = 0.33, TH_CAM4 = 0.52;
function setFace(k) { if (head.material.map !== FACE[k]) { head.material.map = FACE[k]; head.material.needsUpdate = true; } }
const headW = new THREE.Vector3();

function updateWorld(t) {
  // --- doors: open at start, slam shut 1.72–1.92 s, already open again after the time skip
  const open = 1.85;
  let a;
  if (t < 1.72) a = open;
  else if (t < 3.45) a = open * (1 - easeIn(seg(t, 1.72, 1.92)));
  else a = open;
  if (t > 1.92 && t < 2.1) a += Math.abs(Math.sin(seg(t, 1.92, 2.1) * Math.PI * 2)) * 0.04 * (1 - seg(t, 1.92, 2.1));
  doorL.rotation.y = -a; doorR.rotation.y = a;

  // --- mascot placement + facing
  let pos, th;
  if (t < 1.3) { pos = MA; th = TH_ALM; }
  else if (t < 3.4) { pos = MA.clone().lerp(MA_BACK, easeInOut(seg(t, 1.3, 1.3 + 8 * F))); th = lerp(TH_ALM, TH_CAM2, easeOut(seg(t, 1.3, 1.3 + 5 * F))); }
  else if (t < 6.33) { pos = MA; th = t < 3.75 ? TH_ALM : lerp(TH_ALM, TH_CAM4, easeOut(seg(t, 3.75, 3.75 + 3 * F))); }
  else { pos = MB; th = lerp(-0.05, 0.3, easeOut(seg(t, 6.75, 6.75 + 4 * F))); }
  mascot.position.copy(pos); body.rotation.y = th; body.position.y = 0;
  if (t > 1.3 && t < 1.3 + 8 * F) body.position.y = Math.abs(Math.sin(seg(t, 1.3, 1.3 + 8 * F) * Math.PI * 2)) * 0.03;   // two quick steps back
  if (t > 2.05 && t < 2.05 + 14 * F) body.position.y = Math.sin(seg(t, 2.05, 2.05 + 14 * F) * Math.PI) * 0.08;        // proud hop (~14 f airtime)
  mascot.updateMatrixWorld(true);

  // --- tray: carried in front, then lifted onto the shelf
  const fwd = v3(Math.sin(th), 0, Math.cos(th)), side = v3(Math.cos(th), 0, -Math.sin(th));
  if (t < 0.95) {
    const hold = mascot.position.clone().addScaledVector(fwd, 0.3); hold.y = 0.8 + Math.sin(t * 11) * 0.006;
    const pk = easeInOut(seg(t, 0.35, 0.95));
    tray.position.copy(hold).lerp(SHELF, pk); tray.position.y += Math.sin(pk * Math.PI) * 0.1;
  } else tray.position.copy(SHELF);
  tray.updateMatrixWorld(true);
  curd.getWorldPosition(curdW);
  const melted = t >= 3.4;
  ice.visible = !melted; puddle.visible = melted;
  curdTopMat.color.set(melted ? '#e6dc9a' : '#fbfaf3');

  // --- arms (gestures snap in ~4 f)
  if (t < 0.95) {
    aimArm(armL, tray.position.clone().addScaledVector(side, -0.2).add(v3(0, 0.02, 0)));
    aimArm(armR, tray.position.clone().addScaledVector(side, 0.2).add(v3(0, 0.02, 0)));
  } else if (t < 3.4) {
    const g = easeOut(seg(t, 2.05, 2.05 + 4 * F));
    restArm(armL, 0, -0.2); restArm(armR, lerp(0, -0.4, g), lerp(0.2, 2.5, g));
  } else if (t < 6.33) {
    const g = easeOut(seg(t, 3.75, 3.75 + 4 * F)), n = easeOut(seg(t, 4.75, 4.75 + 4 * F));
    restArm(armL, lerp(0, -0.3, g), lerp(-0.2, -2.6, g));
    restArm(armR, lerp(0, -0.3 - n * 0.5, g), lerp(0.2, 2.6 - n * 0.3, g));
  } else {
    const g = easeOut(seg(t, 6.75, 6.75 + 4 * F));
    restArm(armL, 0, -0.2);
    aimArm(armR, v3(lerp(1.2, 1.45, g), lerp(0.55, 1.05, g), lerp(-1.75, -2.0, g)), false);
  }

  // --- face: instant 1-frame swaps
  let face = 'happy';
  if (t >= 1.2) face = 'proud';
  if (t >= 3.4) face = 'curious';
  if (t >= 3.75) face = 'shock';
  if (t >= 4.75) face = 'disgust';
  if (t >= 6.33) face = 'curious';
  setFace(face);
  headGroup.getWorldPosition(headW);
  // sweat drop: pops at 3.75 s, slides down
  const sw = t >= 3.75 && t < 5.2;
  sweat.visible = sw;
  if (sw) { const k = seg(t, 3.75, 5.2); const camRight = v3(1, 0, 0).applyQuaternion(camera.quaternion); sweat.position.copy(headW).addScaledVector(camRight, 0.21).add(v3(0, 0.1 - k * 0.1, 0)); sweat.scale.set(0.07, 0.093, 1).multiplyScalar(chipPop(t, 3.75)); }

  // stink + red glow on sour curd
  stinks.forEach((s, i) => {
    const on = melted && t < 6.4; s.visible = on;
    const ph = (t * 0.7 + i / 3) % 1;
    s.position.copy(curdW).add(v3((i - 1) * 0.06, 0.12 + ph * 0.2, 0.02));
    s.material.opacity = on ? Math.sin(ph * Math.PI) * 0.95 : 0;
  });
  const glowOn = melted && t >= 4.05 && t < 6.4;
  redGlow.visible = glowOn;
  if (glowOn) { const p = 0.5 + 0.5 * Math.sin((t - 4.05) * Math.PI * 4); redGlow.position.copy(curdW).add(v3(0, 0.06, 0.05)); redGlow.scale.setScalar(0.42 + p * 0.12); redGlow.material.opacity = (0.45 + p * 0.45) * chipPop(t, 4.05); }

  // --- fridge x-ray: highlight + arrow first (6.9 s), then cyan fade 8 f ease-out
  const xr = easeOut(seg(t, 7.0, 7.0 + 8 * F));
  internals.visible = xr > 0.001 || t >= 6.9;
  for (const m of shellMats) {
    m.color.copy(m.userData.base).lerp(new THREE.Color('#5fd6ff'), xr * 0.85);
    m.opacity = lerp(1, 0.16, xr);
    m.depthWrite = xr < 0.5;
    m.emissive = m.emissive || new THREE.Color(); m.emissive.set('#2bbcff'); m.emissiveIntensity = xr * 0.25;
  }
  edgeMat.opacity = xr * 0.95;
  const hl = t >= 6.9 ? chipPop(t, 6.9) : 0;
  const ah = hl * (1 - seg(t, 8.45, 8.6)); arrow.visible = ah > 0.01; arrow.scale.setScalar(ah);
  arrow.position.copy(CMP).add(v3(0, 0.3 + Math.sin(t * 6) * 0.02, 0.08));
  arrow.quaternion.copy(camera.quaternion); arrow.rotation.set(0, arrow.rotation.y, 0);
  ring.visible = false; const rp = 0.5 + 0.5 * Math.sin(t * 8);
  cmpMat.emissiveIntensity = hl * 0.06; cmpHi.visible = hl > 0; cmpHi.material.opacity = hl * (0.55 + rp * 0.35);
  // refrigerant particles
  const flowOn = seg(t, 7.05, 7.4);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < N_PART; i++) {
    const u = ((i / N_PART) + t * 0.09) % 1;
    const p = loop.getPointAt(u);
    const s = flowOn * (0.8 + 0.4 * Math.sin(i * 1.7));
    m4.makeScale(s, s, s).setPosition(p); parts.setMatrixAt(i, m4);
    if (u < U_COND_END) col.copy(hot).lerp(warm, u / U_COND_END);
    else if (u < U_EVAP_START) col.copy(warm).lerp(cold, (u - U_COND_END) / (U_EVAP_START - U_COND_END));
    else if (u < U_EVAP_END) col.copy(cold);
    else col.copy(cold).lerp(cool2, (u - U_EVAP_END) / (1 - U_EVAP_END));
    parts.setColorAt(i, col);
  }
  parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  pipeMat.emissive.set('#ff7a2a'); pipeMat.emissiveIntensity = 0.12 * xr;
  heats.forEach((s, i) => { const ph = (t * 0.55 + i / heats.length) % 1; s.position.set(FR.x - 0.3 + (i % 3) * 0.3, 0.5 + (i % 2) * 0.5 + ph * 0.5, backZ - 0.12 - ph * 0.15); s.material.opacity = xr * Math.sin(ph * Math.PI) * 0.9; });
  const r2 = mulberry32(42);
  snows.forEach((s, i) => { const ph = (t * 0.3 + r2()) % 1; s.position.set(FR.x - 0.28 + r2() * 0.56, FR.h - 0.42 + r2() * 0.3, FR.z - 0.25 + r2() * 0.4 + ph * 0.02); s.material.opacity = xr * (0.4 + 0.6 * Math.sin((t * 3 + i) % Math.PI)); });

  // sun beam dust
  dust.forEach(s => { const [a, b, c] = s.userData.p; s.position.set(0.1 + a * 0.75, 0.2 + ((b + t * 0.04) % 1) * 1.5, -2.6 + c * 1.8); s.material.opacity = 0.25 + 0.35 * Math.sin(t * 2 + a * 10); });
}

function updateHud(t) {
  // temperature chip during the hook
  setChip($('tempChip'), t, 0.25, 3.0);
  // checklist chip for Step 1
  setChip($('checklist'), t, 6.75, 99);
  // fail tag on the curd
  const ft = $('failTag'); const fvis = t >= 4.1 && t < 6.0;
  if (fvis) { const s = screenOf(curdW.clone().add(v3(0, 0.32, 0))); ft.style.left = s.x + 'px'; ft.style.top = Math.max(520, s.y) + 'px'; }
  ft.style.opacity = fvis ? 1 : 0; ft.style.transform = `translate(-50%,-50%) scale(${fvis ? chipPop(t, 4.1) : 0})`;
  // part tag on the compressor
  const pt = $('partTag'); const pvis = t >= 9.0;
  if (pvis) { const s = screenOf(CMP.clone().add(v3(0, 0.3, 0.1))); pt.style.left = s.x + 'px'; pt.style.top = Math.min(1180, s.y) + 'px'; }
  pt.style.opacity = pvis ? 1 : 0; pt.style.transform = `translate(-50%,-50%) scale(${pvis ? chipPop(t, 9.0) : 0})`;
  // white-out time skip: 2–3 up, 8–9 hold, 4–5 reveal (~15 f)
  const wUp = seg(t, 3.0, 3.0 + 3 * F), wDown = 1 - seg(t, 3.0 + 11 * F, 3.0 + 16 * F);
  const wo = t >= 3.0 && t < 3.0 + 16 * F ? Math.min(wUp, wDown) : 0;
  $('white').style.opacity = wo;
  $('skip').style.opacity = wo > 0.6 ? 1 : 0;
  setCaption(t);
}

let prevCam = null;
function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const cPrev = camAt(Math.max(0, t - F));
  const c = camAt(t);
  // motion blur from camera velocity: where does this frame's centre sit in the previous frame?
  applyCam(cPrev);
  const centre = c.tgt.clone().project(camera);
  applyCam(c);
  const vel = new THREE.Vector2(centre.x * 0.5, centre.y * 0.5).multiplyScalar(0.9);
  if (vel.length() > 0.12) vel.setLength(0.12);
  mblur.uniforms.uVel.value.copy(vel.length() < 0.002 ? vel.set(0, 0) : vel);
  updateWorld(t);
  updateHud(t);
  grade.uniforms.uTime.value = Math.floor(t * FPS);
  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION; window.FPS = FPS;
// live preview when opened in a normal browser
const params = new URLSearchParams(location.search);
if (!params.has('render')) {
  const t0 = performance.now();
  const loopFn = () => { renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loopFn); };
  requestAnimationFrame(loopFn);
} else {
  renderAt(0);
}
window.sceneReady = true;
