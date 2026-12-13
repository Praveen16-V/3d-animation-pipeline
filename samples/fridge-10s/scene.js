// Ulagam Arivom — Zero-to-Build fridge sample (10 s, no voice), v2.
// v2: no mascot · opaque cutaway fridge (panels lift off, no x-ray) · detailed PBR models (assets.js)
//     · handle badges · AO no longer smears FX sprites · depth of field · no film grain.
// Deterministic: window.renderAt(t) draws the exact frame for time t.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { v3, mulberry32, canvasTex, makeAlmirah, makeCurdTray, makeFridge, makeRoom, mergeStatic } from './assets.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 10;
const F = 1 / FPS;

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeIn = k => k * k * k;
const easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// chip pop measured on Segment Zero: 6 frames, 35 → 80 → 100 → 105 → 100 %
function chipPop(t, t0) {
  const f = (t - t0) / F; if (f < 0) return 0;
  const keys = [0.35, 0.8, 1.0, 1.05, 1.02, 1.0]; if (f >= keys.length - 1) return 1;
  const i = Math.floor(f); return lerp(keys[i], keys[i + 1], f - i);
}
function glowTex(inner, outer) {
  return canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, inner); r.addColorStop(0.45, outer); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
}
function wavyTex(color) {
  return canvasTex(64, 256, (g, w, h) => {
    g.strokeStyle = color; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath();
    for (let y = h - 10; y > 10; y -= 4) { const x = w / 2 + Math.sin(y / 22) * 16; y === h - 10 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  });
}
const FX = [];   // sprites & see-through objects: hidden from the AO + depth-of-field depth passes
function fx(o) { o.userData.fx = true; FX.push(o); return o; }
function sprite(map, opts = {}) { return fx(new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, ...opts }))); }

// ---------- renderer ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3dcc0');
scene.fog = new THREE.Fog('#e9c9a6', 6, 16);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.03, 60);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

// ---------- lights (warm low key, cool fill) ----------
// golden-hour preset (research/08): low warm sun, blue sky fill, cool rim
scene.add(new THREE.HemisphereLight('#8fb8ff', '#a0643c', 0.5));
const sun = new THREE.DirectionalLight('#ffb36e', 3.8);
sun.position.set(-4.6, 2.9, 2.4); sun.target.position.set(0.2, 0, -1.8);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 });
sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const winLight = new THREE.RectAreaLight('#ffd9a0', 7, 1.0, 0.95); winLight.position.set(0.45, 1.55, -2.9); winLight.lookAt(0.45, 1.0, 0); scene.add(winLight);
const cool = new THREE.PointLight('#9ec4ff', 2.0, 6, 2); cool.position.set(2.2, 2.2, 1.0); scene.add(cool);
const rim = new THREE.DirectionalLight('#8fc1ff', 0.9); rim.position.set(3, 3.5, -4); scene.add(rim);

// ---------- set ----------
const roomSet = makeRoom().room; scene.add(roomSet);

const ALM = { x: -1.3, z: -2.42 };
const alm = makeAlmirah(); alm.group.position.set(ALM.x, 0, ALM.z); scene.add(alm.group);
const almLight = new THREE.PointLight('#ffe2b8', 1.4, 2.2, 2); almLight.position.set(ALM.x + 0.1, 1.35, ALM.z + 0.55); scene.add(almLight);

const tray = makeCurdTray(); scene.add(tray.group);
const SHELF = v3(ALM.x + 0.12, alm.shelfTop, ALM.z + 0.02);
tray.group.position.copy(SHELF); tray.group.rotation.y = -0.25;
const curdW = new THREE.Vector3();

// stink waves + red problem glow on the sour curd
const stinkTex = wavyTex('#7cc341');
const stinks = [0, 1, 2].map(() => { const s = sprite(stinkTex); s.scale.set(0.06, 0.24, 1); scene.add(s); return s; });
// depthTest off: a flat glow sprite cutting through the shelf left a hard-edged box
const redGlow = sprite(glowTex('rgba(255,60,40,.08)', 'rgba(255,30,20,.5)'), { blending: THREE.AdditiveBlending, depthTest: false }); scene.add(redGlow);
// dust puffs when the almirah doors slam
const puffTex = glowTex('rgba(255,244,225,.9)', 'rgba(240,220,190,.35)');
const puffs = Array.from({ length: 10 }, (_, i) => { const s = sprite(puffTex); s.userData.a = (i / 10) * Math.PI * 2; scene.add(s); return s; });
// splash droplets when the ice lands
const dropTex = glowTex('rgba(230,248,255,1)', 'rgba(150,215,255,.5)');
const splash = Array.from({ length: 12 }, (_, i) => { const s = sprite(dropTex); const r = mulberry32(300 + i); s.userData.v = [(r() - 0.5) * 0.9, 0.6 + r() * 0.6, (r() - 0.5) * 0.9]; scene.add(s); return s; });

// ---------- fridge ----------
const FR = { x: 1.62, z: -2.05, rot: -0.42 };
const fr = makeFridge(); fr.group.position.set(FR.x, 0, FR.z); fr.group.rotation.y = FR.rot; scene.add(fr.group);
fr.group.updateMatrixWorld(true);
// bake static parts into one mesh per material (moving parts stay separate)
const MERGE = [mergeStatic(roomSet), mergeStatic(alm.group, [alm.doorL, alm.doorR]), mergeStatic(fr.group, [fr.right, fr.top, fr.comp.group]), mergeStatic(fr.comp.group), mergeStatic(alm.doorL), mergeStatic(alm.doorR)];
console.log('merged', MERGE);
fr.group.traverse(o => { if (o.userData.fx) FX.push(o); });
const CMP = fr.comp.group.getWorldPosition(new THREE.Vector3());
const toWorld = p => p.clone().applyMatrix4(fr.group.matrixWorld);
// refrigerant flow particles along the loop (fridge-local space)
const loop = fr.loop, NPTS = fr.loopPts.length, LENS = loop.getLengths(4000);
const idxToU = i => LENS[Math.round((i / NPTS) * 4000)] / LENS[4000];
const iCondEnd = fr.loopPts.findIndex((p, i) => i > 3 && p.y > fr.dims.H - 0.06);
const iEvap = fr.loopPts.findIndex(p => p.z > -fr.dims.D / 2 + 0.05 && p.y > 1.2);
const U_COND_END = idxToU(iCondEnd), U_EVAP_START = idxToU(iEvap), U_EVAP_END = idxToU(NPTS - 4);
const N_PART = 170;
const parts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), N_PART);
parts.frustumCulled = false; fr.group.add(parts);
const hot = new THREE.Color('#ff6a10'), warm = new THREE.Color('#ffc23d'), cold = new THREE.Color('#2fc6ff'), cool2 = new THREE.Color('#8fe6ff');
const heatTex = wavyTex('#ff8a2a');
const heats = Array.from({ length: 6 }, () => { const s = sprite(heatTex); s.scale.set(0.07, 0.28, 1); fr.group.add(s); return s; });
const snowTex = glowTex('rgba(220,250,255,1)', 'rgba(120,220,255,.5)');
const snows = Array.from({ length: 16 }, () => { const s = sprite(snowTex, { blending: THREE.AdditiveBlending }); s.scale.setScalar(0.035); fr.group.add(s); return s; });
// compressor spotlight + yellow arrow
const cmpLight = new THREE.SpotLight('#fff1d6', 0, 3, 0.5, 0.6, 1.5); cmpLight.position.copy(CMP).add(v3(0.9, 1.0, 0.6)); cmpLight.target.position.copy(CMP); scene.add(cmpLight, cmpLight.target);
const arrow = new THREE.Group(); scene.add(arrow);
const arrowMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false, depthTest: false });
const aCone = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 24), arrowMat); aCone.rotation.x = Math.PI; arrow.add(aCone);
const aStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 16), arrowMat); aStem.position.y = 0.08; arrow.add(aStem);
arrow.renderOrder = aCone.renderOrder = aStem.renderOrder = 10; fx(aCone); fx(aStem);

// ---------- sun beam + dust motes ----------
const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,170,.55)'); gr.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const beams = new THREE.Group(); scene.add(beams);
for (let i = 0; i < 3; i++) {
  const b = fx(new THREE.Mesh(new THREE.PlaneGeometry(0.75 - i * 0.15, 3.2), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })));
  b.position.set(0.45 + (i - 1) * 0.12, 0.45, -1.4); b.rotation.set(-0.95, 0.12 * (i - 1), 0); beams.add(b);
}
const dustTex = glowTex('rgba(255,245,220,1)', 'rgba(255,230,180,.3)');
const dust = Array.from({ length: 40 }, (_, i) => { const s = sprite(dustTex, { opacity: 0.5, blending: THREE.AdditiveBlending }); s.scale.setScalar(0.012); beams.add(s); const r = mulberry32(100 + i); s.userData.p = [r(), r(), r()]; return s; });

// ---------- post-processing ----------
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
// Passes that re-render the scene for depth/normals must not see sprites (they drew dark boxes in v1).
function hideFxDuring(pass) {
  const r = pass.render.bind(pass);
  pass.render = (...a) => { const hid = []; for (const o of FX) if (o.visible) { o.visible = false; hid.push(o); } r(...a); for (const o of hid) o.visible = true; };
}
const gtao = new GTAOPass(scene, camera, W, H);
gtao.updateGtaoMaterial({ radius: 0.25, distanceExponent: 1.3, thickness: 1.0, scale: 1.0, samples: 16 });
gtao.blendIntensity = 0.8; hideFxDuring(gtao); composer.addPass(gtao);
const bokeh = new BokehPass(scene, camera, { focus: 1.5, aperture: 0.0045, maxblur: 0.005 });
hideFxDuring(bokeh); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.2, 0.5, 0.95); composer.addPass(bloom);
const MotionBlur = {
  uniforms: { tDiffuse: { value: null }, uVel: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uVel; varying vec2 vUv;
    void main(){ vec4 acc=vec4(0.); for(int i=0;i<24;i++){ float k=(float(i)/23.)-.5; acc+=texture2D(tDiffuse, vUv+uVel*k); } gl_FragColor=acc/24.; }`,
};
const mblur = new ShaderPass(MotionBlur); composer.addPass(mblur);
composer.addPass(new OutputPass());
const Grade = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: MotionBlur.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, 1.14);                             // richer colour (Segment Zero palette)
      c *= mix(vec3(.93,.98,1.08), vec3(1.05,1.0,.93), smoothstep(.15,.7,l));  // cool shadows, warm highlights
      c = (c-.5)*1.12+.5;                                    // contrast
      vec2 d=vUv-.5; d.x*=0.5625; float v=smoothstep(.8,.3,length(d)*1.2); c*=mix(.88,1.,v);   // soft vignette, no grain
      gl_FragColor=vec4(c,1.); }`,
};
composer.addPass(new ShaderPass(Grade));

// ---------- camera timeline ----------
const SHOTS = {
  s1: { pos: v3(-0.52, 1.6, -1.05), tgt: v3(-1.15, 1.02, -2.38), fov: 40 },  // hook: ice drops onto the curd tray
  s2: { pos: v3(-0.85, 1.15, 0.75), tgt: v3(-1.3, 0.98, -2.3), fov: 42 },       // frontal: doors slam
  s4: { pos: v3(-0.7, 1.5, -1.25), tgt: v3(-1.15, 1.02, -2.38), fov: 40 },     // 2 h later: doors open, reveal
  s6: { pos: v3(2.62, 1.42, 0.55), tgt: v3(1.5, 0.8, -2.1), fov: 44 },     // fridge 3/4
};
const CLOSE_CURD = { pos: v3(-0.98, 1.3, -1.72), tgt: SHELF.clone().add(v3(-0.06, 0.05, 0)) };
const cmpOut = v3(0.85, 0.5, 0.6);
const CLOSE_CMP = { pos: CMP.clone().add(cmpOut), tgt: CMP.clone().add(v3(0, 0.1, 0)) };
function dolly(shot, k) { return { pos: shot.pos.clone().lerp(shot.tgt, k), tgt: shot.tgt.clone(), fov: shot.fov }; }
function camAt(t) {
  let c;
  if (t < 1.6) c = dolly(SHOTS.s1, 0.14 * easeOut(seg(t, 0, 1.1)) + 0.03 * t);
  else if (t < 3.0) c = dolly(SHOTS.s2, 0.05 * (t - 1.6));
  else if (t < 6.0) {
    const base = dolly(SHOTS.s4, 0.04 * (t - 3.0)), pk = easeInOut(seg(t, 4.35, 5.35));
    c = { pos: base.pos.lerp(CLOSE_CURD.pos, pk), tgt: base.tgt.lerp(CLOSE_CURD.tgt, pk), fov: lerp(40, 34, pk) };
    c.pos.add(v3(0, 0, -0.04 * seg(t, 5.35, 6.0)));
  } else if (t < 6.67) {
    // fly-to: accelerate ~16 f, settle in ~4 f
    const s = seg(t, 6.0, 6.67), u = s < 0.82 ? 0.86 * Math.pow(s / 0.82, 2.2) : 0.86 + 0.14 * easeOut((s - 0.82) / 0.18);
    const a = CLOSE_CURD.pos.clone().add(v3(0, 0, -0.04)), b = dolly(SHOTS.s6, 0);
    const pos = a.clone().lerp(b.pos, u); pos.y += Math.sin(u * Math.PI) * 0.35; pos.z += Math.sin(u * Math.PI) * 0.9;
    c = { pos, tgt: CLOSE_CURD.tgt.clone().lerp(b.tgt, easeInOut(u)), fov: lerp(34, 44, u) };
  } else {
    // pan down to the compressor first (8.45–9.0 s), then push in (8.6–9.45 s)
    const base = dolly(SHOTS.s6, 0.05 * (t - 6.67)), pt = easeInOut(seg(t, 8.45, 9.0)), pk = easeInOut(seg(t, 8.6, 9.45));
    c = { pos: base.pos.lerp(CLOSE_CMP.pos, pk), tgt: base.tgt.lerp(CLOSE_CMP.tgt, pt), fov: lerp(44, 38, pk) };
    c.pos.add(v3(-0.03, 0, -0.03).multiplyScalar(seg(t, 9.45, 10)));
  }
  // blur-cut whip around the 1.6 s cut: 4 f accel, cut hidden in the streak, 5 f settle
  const wc = 1.6;
  if (t > wc - 4 * F && t < wc + 5 * F) {
    const before = t < wc, k = before ? easeIn(seg(t, wc - 4 * F, wc)) : 1 - easeOut(seg(t, wc, wc + 5 * F));
    const side = new THREE.Vector3().subVectors(c.tgt, c.pos).cross(v3(0, 1, 0)).normalize();
    c.tgt.addScaledVector(side, (before ? 1 : -1) * k * 1.6);
  }
  return c;
}
function applyCam(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld(); }

// ---------- captions: one word at a time ----------
const LINES = [
  { t0: 0.0, t1: 3.0, words: ['வெயில்ல', 'தயிர்', 'கெடாம', 'இருக்க', 'பீரோவுக்குள்ள', 'ஐஸ்', 'வச்சா', 'போதுமா?'] },
  { t0: 3.05, t1: 6.0, words: ['ரெண்டு', 'மணி', 'நேரத்துல', 'ஐஸ்', 'உருகி', 'தயிர்', 'புளிச்சுடும்!'] },
  { t0: 6.05, t1: 9.0, words: ['அதனால', 'உள்ள', 'இருக்குற', 'சூட்டை', 'வெளிய', 'தள்ளுற', 'பம்ப்', 'வேணும்.'] },
  { t0: 9.0, t1: 10.0, words: ['இது', 'Compressor.'] },
];
const WORDS = [];
for (const L of LINES) {
  const lens = L.words.map(w => Math.max(3, [...w].length)), sum = lens.reduce((a, b) => a + b, 0);
  let acc = L.t0; L.words.forEach((w, i) => { WORDS.push({ w, t: acc }); acc += (L.t1 - L.t0) * lens[i] / sum; });
}
const $ = id => document.getElementById(id);
const capEl = $('capWord');
function setCaption(t) {
  let cur = null; for (const w of WORDS) if (t >= w.t - F) cur = w;
  if (!cur) { capEl.textContent = ''; return; }
  if (capEl.textContent !== cur.w) {
    capEl.textContent = cur.w;
    // long Tamil words shrink to stay inside the safe zone (even during the 118% pop)
    capEl.style.fontSize = ''; const w = capEl.offsetWidth; if (w > 580) capEl.style.fontSize = `${76 * 580 / w}px`;
  }
  const f = (t - (cur.t - F)) / F; capEl.style.transform = `scale(${f < 1 ? 1.18 : f < 2 ? 1.05 : 1.0})`;
}
function setChip(el, t, tIn, tOut) { const vis = t >= tIn && t < tOut; el.style.opacity = vis ? 1 : 0; el.style.transform = `scale(${vis ? chipPop(t, tIn) : 0})`; }
function screenOf(world) { const p = world.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H }; }

// ---------- per-frame state ----------
const _m4 = new THREE.Matrix4(), _col = new THREE.Color();
function updateWorld(t) {
  // almirah doors: open, slam shut 1.72–1.92 s (bounce), open again after the time skip
  const open = 1.85; let a;
  if (t < 1.72) a = open; else if (t < 3.45) a = open * (1 - easeIn(seg(t, 1.72, 1.92))); else a = open;
  if (t > 1.92 && t < 2.1) a += Math.abs(Math.sin(seg(t, 1.92, 2.1) * Math.PI * 2)) * 0.04 * (1 - seg(t, 1.92, 2.1));
  alm.doorL.rotation.y = -a; alm.doorR.rotation.y = a;
  // slam shake on the almirah body
  alm.group.position.x = ALM.x + (t > 1.92 && t < 2.1 ? Math.sin(t * 140) * 0.004 * (1 - seg(t, 1.92, 2.1)) : 0);
  puffs.forEach((s, i) => {
    const k = seg(t, 1.92, 2.6), on = t > 1.92 && t < 2.6; s.visible = on; if (!on) return;
    const ang = s.userData.a; s.position.set(ALM.x + Math.cos(ang) * (0.25 + k * 0.35), 0.1 + (i % 3) * 0.05 + k * 0.12, ALM.z + 0.32 + Math.abs(Math.sin(ang)) * k * 0.25);
    s.scale.setScalar(0.08 + k * 0.18); s.material.opacity = (1 - k) * 0.55;
  });

  // ice drops onto the tray (gravity, 10 f), squash, splash; melts during the time skip
  const fall = seg(t, 0, 0.33);
  tray.setState(t >= 3.2 ? 1 : 0);
  if (t < 3.2) {
    tray.ice.position.y = 0.006 + 0.3 * (1 - fall * fall);
    tray.ice.rotation.z = (1 - fall) * 0.25;
    const sq = t > 0.33 && t < 0.33 + 5 * F ? Math.sin(seg(t, 0.33, 0.33 + 5 * F) * Math.PI) : 0;
    tray.iceBlock.scale.set(1 + sq * 0.08, 1 - sq * 0.14, 1 + sq * 0.08);
    tray.drops.visible = t > 0.33; tray.drops.scale.setScalar(t > 0.33 ? chipPop(t, 0.33) : 0);
  } else { tray.ice.position.y = 0.006; tray.ice.rotation.z = 0; tray.drops.visible = true; tray.drops.scale.setScalar(1); }
  tray.group.updateMatrixWorld(true);
  tray.curd.getWorldPosition(curdW);
  const icePos = tray.ice.getWorldPosition(new THREE.Vector3());
  splash.forEach(s => {
    const k = (t - 0.33), on = k > 0 && k < 0.4; s.visible = on; if (!on) return;
    const [vx, vy, vz] = s.userData.v; s.position.set(icePos.x + vx * k * 0.5, icePos.y + 0.02 + vy * k - 4.9 * k * k, icePos.z + vz * k * 0.5);
    s.scale.setScalar(0.02); s.material.opacity = 1 - k / 0.4;
  });

  const sour = t >= 3.2;
  stinks.forEach((s, i) => {
    const on = sour && t < 6.4; s.visible = on; const ph = (t * 0.7 + i / 3) % 1;
    s.position.copy(curdW).add(v3((i - 1) * 0.06, 0.12 + ph * 0.2, 0.02)); s.material.opacity = on ? Math.sin(ph * Math.PI) * 0.95 : 0;
  });
  const glowOn = sour && t >= 4.05 && t < 6.4; redGlow.visible = glowOn;
  if (glowOn) { const p = 0.5 + 0.5 * Math.sin((t - 4.05) * Math.PI * 4); redGlow.position.copy(curdW).add(v3(0, 0.06, 0.05)); redGlow.scale.setScalar(0.46 + p * 0.12); redGlow.material.opacity = (0.4 + p * 0.4) * chipPop(t, 4.05); }

  // fridge cutaway: right side panel then top panel lift off (opaque — no x-ray tint)
  const kR = easeIn(seg(t, 7.0, 7.0 + 12 * F)), kT = easeIn(seg(t, 7.12, 7.12 + 12 * F));
  const R0 = fr.dims.W / 2 - fr.dims.T / 2, cy = fr.dims.base + (fr.dims.H - fr.dims.base) / 2;
  fr.right.position.set(R0 + kR * 0.55, cy + kR * 1.3, -kR * 0.5); fr.right.rotation.set(-kR * 0.3, kR * 0.4, -kR * 0.5); fr.right.visible = kR < 0.999;
  fr.top.position.set(kT * 0.3, fr.dims.H - fr.dims.T / 2 + kT * 1.4, 0); fr.top.rotation.set(kT * 0.4, 0, -kT * 0.3); fr.top.visible = kT < 0.999;
  fr.lampLight.intensity = 0.3 * seg(t, 7.05, 7.3);
  cool.intensity = t > 6.67 ? 1.0 : 2.0;
  // compressor: highlight + arrow + spot when the camera pushes in
  const hl = t >= 8.5 ? chipPop(t, 8.5) : 0, rp = 0.5 + 0.5 * Math.sin(t * 8);
  fr.comp.hiMat.opacity = hl * (0.45 + rp * 0.3);
  cmpLight.intensity = 6 * seg(t, 8.3, 8.8);
  const ah = hl * (1 - seg(t, 9.6, 9.75)); arrow.visible = ah > 0.01; arrow.scale.setScalar(ah * 0.6);
  arrow.position.copy(CMP).add(v3(0, 0.36 + Math.sin(t * 6) * 0.015, 0));
  // refrigerant flow
  const flowOn = seg(t, 7.15, 7.5);
  for (let i = 0; i < N_PART; i++) {
    const u = ((i / N_PART) + t * 0.08) % 1, p = loop.getPointAt(u), s = flowOn * (0.85 + 0.35 * Math.sin(i * 1.7));
    _m4.makeScale(s, s, s).setPosition(p); parts.setMatrixAt(i, _m4);
    if (u < U_COND_END) _col.copy(hot).lerp(warm, u / U_COND_END);
    else if (u < U_EVAP_START) _col.copy(warm).lerp(cold, (u - U_COND_END) / (U_EVAP_START - U_COND_END));
    else if (u < U_EVAP_END) _col.copy(cold);
    else _col.copy(cold).lerp(cool2, (u - U_EVAP_END) / (1 - U_EVAP_END));
    parts.setColorAt(i, _col);
  }
  parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  const D2 = -fr.dims.D / 2;
  heats.forEach((s, i) => { const ph = (t * 0.55 + i / heats.length) % 1; s.position.set(-0.2 + (i % 3) * 0.2, 0.6 + (i % 2) * 0.4 + ph * 0.45, D2 - 0.1 - ph * 0.1); s.material.opacity = flowOn * Math.sin(ph * Math.PI) * 0.85; });
  const r2 = mulberry32(42), fz = fr.dims.fz;
  snows.forEach((s, i) => { const ph = (t * 0.3 + r2()) % 1; s.position.set(-0.2 + r2() * 0.4, fz.y - fz.h / 2 - 0.06 - ph * 0.12, -0.15 + r2() * 0.3); s.material.opacity = flowOn * (0.35 + 0.5 * Math.sin((t * 3 + i) % Math.PI)); });

  dust.forEach(s => { const [a, b, c] = s.userData.p; s.position.set(0.1 + a * 0.75, 0.2 + ((b + t * 0.04) % 1) * 1.5, -2.6 + c * 1.8); s.material.opacity = 0.2 + 0.3 * Math.sin(t * 2 + a * 10); });
}

const failTag = $('failTag'), partTag = $('partTag'), checklist = $('checklist');
function updateHud(t) {
  setChip($('tempChip'), t, 0.25, 3.0);
  // ladder chip: "? Compressor" → "✓ Compressor" when it is named
  setChip(checklist, t, 6.9, 99);
  const done = t >= 9.0; checklist.classList.toggle('done', done); checklist.querySelector('.ic').textContent = done ? '✓' : '?';
  if (done && t < 9.0 + 6 * F) checklist.style.transform = `scale(${chipPop(t, 9.0)})`;
  const fvis = t >= 4.1 && t < 6.0;
  if (fvis) { const s = screenOf(curdW.clone().add(v3(0, 0.3, 0))); failTag.style.left = s.x + 'px'; failTag.style.top = clamp(s.y, 560, 1150) + 'px'; }
  failTag.style.opacity = fvis ? 1 : 0; failTag.style.transform = `translate(-50%,-50%) scale(${fvis ? chipPop(t, 4.1) : 0})`;
  const pvis = t >= 9.0;
  if (pvis) { const s = screenOf(CMP.clone().add(v3(0, 0.55, 0))); partTag.style.left = clamp(s.x, 300, 780) + 'px'; partTag.style.top = clamp(s.y, 560, 1150) + 'px'; }
  partTag.style.opacity = pvis ? 1 : 0; partTag.style.transform = `translate(-50%,-50%) scale(${pvis ? chipPop(t, 9.0) : 0})`;
  // white-out time skip: 3 f up, 8 f hold, 5 f reveal
  const wUp = seg(t, 3.0, 3.0 + 3 * F), wDown = 1 - seg(t, 3.0 + 11 * F, 3.0 + 16 * F);
  const wo = t >= 3.0 && t < 3.0 + 16 * F ? Math.min(wUp, wDown) : 0;
  $('white').style.opacity = wo; $('skip').style.opacity = wo > 0.6 ? 1 : 0;
  setCaption(t);
}

function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const cPrev = camAt(Math.max(0, t - F)), c = camAt(t);
  // motion blur from camera velocity: where does this frame's centre sit in the previous frame?
  applyCam(cPrev); const centre = c.tgt.clone().project(camera); applyCam(c);
  const vel = new THREE.Vector2(centre.x * 0.5, centre.y * 0.5).multiplyScalar(0.9);
  if (vel.length() > 0.12) vel.setLength(0.12);
  mblur.uniforms.uVel.value.copy(vel.length() < 0.002 ? vel.set(0, 0) : vel);
  bokeh.uniforms.focus.value = c.pos.distanceTo(c.tgt);
  updateWorld(t); updateHud(t);
  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION; window.FPS = FPS;
window.renderStats = () => { renderer.info.autoReset = false; renderer.info.reset(); composer.render(); const r = { ...renderer.info.render, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; renderer.info.autoReset = true; return r; };
window.gpuInfo = (() => { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })();
// compile every shader once up front so the first frames don't stall
renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
