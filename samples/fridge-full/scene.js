// Ulagam Arivom — Zero-to-Build fridge FULL episode (72 s, timed to the v2 narration). Browser preview only.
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
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { v3, mulberry32, canvasTex, makeAlmirah, makeCurdTray, makeFridge, makeRoom, mergeStatic } from './assets.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 72;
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
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e8e2d6');
scene.fog = new THREE.Fog('#d9dde2', 4.5, 14);   // light cool haze (Segment Zero depth)
const camera = new THREE.PerspectiveCamera(40, W / H, 0.03, 60);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;   // lifted shadows: Segment Zero shadows sit at 0.18–0.28, never black

// ---------- lights (warm low key, cool fill) ----------
// golden-hour preset (research/08): low warm sun, blue sky fill, cool rim
scene.add(new THREE.HemisphereLight('#a9c6ff', '#8a7c6c', 0.95));   // strong cool sky fill
const sun = new THREE.DirectionalLight('#ffbf80', 3.4);
sun.position.set(-4.6, 2.9, 2.4); sun.target.position.set(0.2, 0, -1.8);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 });
sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const winLight = new THREE.RectAreaLight('#ffd9a0', 7, 1.0, 0.95); winLight.position.set(0.45, 1.55, -2.9); winLight.lookAt(0.45, 1.0, 0); scene.add(winLight);
const cool = new THREE.PointLight('#9ec4ff', 3.2, 7, 2); cool.position.set(2.2, 2.2, 1.0); scene.add(cool);
const rim = new THREE.DirectionalLight('#ffd2a0', 1.6); rim.position.set(3, 3.5, -4); scene.add(rim);   // warm rim on edges
const backFill = new THREE.PointLight('#c9d8ff', 2.6, 3.2, 2); scene.add(backFill);   // placed behind the fridge below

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
const doorPivot = new THREE.Group(); doorPivot.position.set(fr.dims.W / 2, 0, fr.dims.D / 2); fr.group.add(doorPivot);
fr.door.position.set(-fr.dims.W / 2, 0, 0); doorPivot.add(fr.door);
fr.group.updateMatrixWorld(true);
// bake static parts into one mesh per material (moving parts stay separate)
const MERGE = [mergeStatic(roomSet), mergeStatic(alm.group, [alm.doorL, alm.doorR]), mergeStatic(fr.group, [fr.right, fr.top, fr.comp.group, doorPivot]), mergeStatic(fr.comp.group), mergeStatic(fr.door), mergeStatic(alm.doorL), mergeStatic(alm.doorR)];
console.log('merged', MERGE);
fr.group.traverse(o => { if (o.userData.fx) FX.push(o); });
const CMP = fr.comp.group.getWorldPosition(new THREE.Vector3());
backFill.position.copy(fr.group.localToWorld(v3(0.5, 1.1, -0.95)));
const toWorld = p => p.clone().applyMatrix4(fr.group.matrixWorld);
// refrigerant flow particles along the loop (fridge-local space)
const loop = fr.loop, NPTS = fr.loopPts.length, LENS = loop.getLengths(4000);
const idxToU = i => LENS[Math.round((i / NPTS) * 4000)] / LENS[4000];
const iCondEnd = fr.loopPts.findIndex((p, i) => i > 3 && p.y > fr.dims.H - 0.06);
const iEvap = fr.loopPts.findIndex(p => p.z > -fr.dims.D / 2 + 0.05 && p.y > 1.2);
const U_COND_END = idxToU(iCondEnd), U_EVAP_START = idxToU(iEvap), U_EVAP_END = idxToU(NPTS - 4);
const N_PART = 170;
const FLOW_SPEED = 0.03;   // loops per second; 0.08 looked like the dots were racing on the back coil (owner, 11 Dec 2026)
const parts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0062, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), N_PART);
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
const outline = new OutlinePass(new THREE.Vector2(W, H), scene, camera);
Object.assign(outline, { edgeStrength: 3.2, edgeGlow: 0.2, edgeThickness: 1.2, pulsePeriod: 0 });
outline.visibleEdgeColor.set('#ffd23f'); outline.hiddenEdgeColor.set('#000000'); composer.addPass(outline);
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
      c = mix(vec3(l), c, 1.55);                             // Segment Zero: neutral base, saturation 0.33–0.43
      c *= mix(vec3(.86,.97,1.18), vec3(1.04,1.0,.95), smoothstep(.1,.55,l));  // cool shadows, warm highlights
      c = c*0.95 + 0.03;                                     // lift blacks (shadows 0.18–0.28, not crushed)
      c = (c-.5)*1.06+.5;                                    // gentle contrast
      vec2 d=vUv-.5; d.x*=0.5625; float v=smoothstep(.8,.3,length(d)*1.2); c*=mix(.88,1.,v);   // soft vignette, no grain
      gl_FragColor=vec4(c,1.); }`,
};
composer.addPass(new ShaderPass(Grade));

// ---------- full timeline (fridge episode, approved script + bible) ----------
// Beats: hook 0–3 · naive fan 3–7 · compressor 7–18 · condenser 18–29 · capillary 29–40 · evaporator 40–51
//        surprise 51–63 (panels off, heat glow to the coil) · payoff 63–70 (panels back, wide shot)
const D2 = -fr.dims.D / 2;                                   // fridge-local z of the back panel
const wpt = p => fr.group.localToWorld(p.clone());           // fridge-local -> world
const BACK_I = fr.loopPts.reduce((bi, p, i, a) => (p.z < a[bi].z ? i : bi), 0);
const BACK_W = wpt(fr.loopPts[BACK_I]);                      // back coil
const CAP_W = wpt(v3(-fr.dims.W / 2 + 0.12, 0.8, -fr.dims.D / 2 - 0.07));   // copper capillary coil (centre)
const EVAP_W = wpt(v3(fr.dims.W / 2 - fr.dims.T - 0.035, fr.dims.fz.y, 0.0));   // evaporator tubes on the freezer side
const COND_W = wpt(v3(0, 0.95, -fr.dims.D / 2 - 0.03));           // condenser coil (centre)
const CMP_W = fr.comp.group.getWorldPosition(new THREE.Vector3());
const TOP_W = wpt(v3(0, fr.dims.H + 0.12, 0));               // tag anchor above the fridge

// camera position pushed straight out from the fridge centre, so it never sits inside the cabinet
const outFrom = (w, d) => { const c = wpt(v3(0, 0.9, 0)); return w.clone().add(w.clone().sub(c).normalize().multiplyScalar(d)).add(v3(0, 0.12, 0)); };
const L = (x, y, z) => wpt(v3(x, y, z));
const S = (pos, tgt, fov, orbit = 0) => ({ pos, tgt, fov, orbit });
const CMP_T = CMP_W.clone().add(v3(0, 0.1, 0)), EVAP_T = L(0.18, 1.3, -0.02);
const C = {
  hookCold: S(L(-0.8, 1.1, 1.85), L(0.05, 0.85, 0.1), 42, -0.03),     // front-left: the door swings away to the right        // door open, cold mist
  hookHot: S(L(-1.2, 1.0, -1.25), L(0, 0.85, -0.12), 38, 0.02),         // whip round the left side, never through the cabinet          // whip to the hot coil
  boxWide: S(L(-2.25, 1.55, 2.45), L(-0.75, 0.5, 0.55), 40, 0),
  boxClose: S(L(-1.75, 1.2, 1.8), L(-0.75, 0.5, 0.55), 40, 0),
  wallSide: S(L(2.3, 2.2, 1.1), L(0, 0.95, -0.45), 42, 0.0),   // front-right, high: fridge side and the wall behind it
  naiveWide: S(L(-1.9, 1.2, 2.5), L(-0.25, 0.9, 0.1), 44, 0.02),
  fanClose: S(L(-1.6, 1.0, 1.4), L(-0.35, 0.75, 0.35), 38, -0.04),
  fanLow: S(L(-1.5, 0.25, 1.1), L(-0.3, 0.8, 0.2), 46, 0.03),
  naiveHigh: S(L(0.3, 2.3, 1.9), L(-0.4, 0.5, 0.4), 44, -0.03),
  cmpWide: S(L(1.25, 0.7, -1.4), CMP_T, 44, 0.03),
  cmp: S(CMP_W.clone().add(v3(0.85, 0.5, 0.6)), CMP_T, 38, 0.035),
  cmpLow: S(L(-0.45, 0.12, -1.05), CMP_T, 40, -0.03),
  condA: S(L(0.8, 1.05, -1.55), COND_W.clone(), 42, -0.02),
  condB: S(L(0.28, 0.82, -0.85), COND_W.clone(), 40, 0.03),
  condC: S(L(-0.7, 1.35, -1.3), COND_W.clone(), 42, -0.02),
  condD: S(L(0.45, 0.3, -1.15), COND_W.clone(), 46, 0.02),
  capWide: S(L(-0.85, 1.1, -1.3), L(-0.1, 0.8, -0.36), 44, 0.02),
  capA: S(L(-0.62, 0.95, -0.98), CAP_W.clone(), 34, 0.025),
  capB: S(L(0.15, 0.75, -0.95), CAP_W.clone(), 34, -0.03),
  capC: S(L(-0.38, 0.88, -0.66), CAP_W.clone(), 30, 0.03),
  lift: S(L(1.3, 2.5, 1.2), L(0.1, 1.0, 0), 46, 0.06),              // see the panels lift off
  evapA: S(L(0.95, 1.42, 0.5), EVAP_T, 36, -0.02),
  evapB: S(L(0.75, 1.18, 0.3), L(0.2, 1.32, -0.05), 34, 0.03),
  evapC: S(L(0.6, 1.75, 0.35), L(0.15, 1.3, -0.05), 38, -0.02),
  evapD: S(L(1.0, 1.3, -0.25), L(0.15, 1.3, 0.0), 38, 0.03),
  climaxA: S(L(1.75, 1.4, -0.85), L(0.0, 0.95, -0.12), 46, 0.02),
  climaxB: S(L(1.1, 1.6, 0.1), L(0.1, 1.2, -0.25), 42, 0.03),
  climaxC: S(L(0.9, 1.1, -1.5), COND_W.clone(), 42, -0.02),
  payoffA: S(L(2.6, 1.5, 2.4), L(0, 0.85, 0), 44, 0.06),
  payoffB: S(L(1.15, 0.7, 1.75), L(0, 0.9, 0.2), 40, -0.05),
  payoffC: S(L(-1.6, 1.4, 2.0), L(0, 0.85, 0), 44, 0.05),
};
// One shot per subject: the camera only changes when the voice moves to a new part or idea (owner, 11 Dec 2026).
// Inside a shot it makes one slow continuous move (M = glide from shot a to shot b) instead of cutting.
const M = (a, b, orbit = 0) => ({ pos: a.pos, tgt: a.tgt, fov: a.fov, orbit, end: b });
// [start, shot, ease-in seconds]; beat starts follow the v2 narration (audio-v2/voice-check.json)
const KEYS = [
  [0, C.hookCold, 0],                                 // cold inside
  [2.05, C.hookHot, 0.12],                            // "ஆனா பின்னாடி அனல்": whip to the hot back
  [3.8, M(C.boxWide, C.boxClose, 0.006), 0.45],       // "ஒரு பெட்டிக்குள்ள ஃபேன்": fan in a box, air goes round, heat stays
  [12.2, M(C.cmpWide, C.cmp, 0.01), 0.5],             // gas, pump: the compressor
  [18.47, M(C.condA, C.condB, 0.01), 0.45],           // hot gas: the condenser
  [26.84, C.wallSide, 0.5],                           // "சுவரை ஒட்டி வைக்காதீங்க": wall slides in, heat trapped, wall goes back
  [29.63, M(C.capWide, C.capC, 0.008), 0.45],         // thin tube: the capillary
  [43.17, C.lift, 0.4],                               // panels lift off
  [45.1, M(C.evapA, C.evapB, 0.008), 0.6],            // the evaporator in the freezer
  [55.7, M(C.climaxA, C.climaxB, 0.01), 0.4],         // surprise: heat is moved, not cold made
  [61.3, C.climaxC, 0.6],                             // "பின்னாடி அனல்": out the back
  [64.73, M(C.payoffA, C.payoffC, 0.0), 0.5],         // payoff + subscribe
];
const FLASHES = [43.17, 55.7];   // quick white flash on the two big turns (panels off, the surprise)
function shotState(c, dt, dur) {
  let pos = c.pos.clone(), tgt = c.tgt.clone(), fov = c.fov;
  if (c.end) { const k = easeInOut(Math.min(1, dt / dur)); pos.lerp(c.end.pos, k); tgt.lerp(c.end.tgt, k); fov = lerp(fov, c.end.fov, k); }
  const off = pos.sub(tgt).applyAxisAngle(v3(0, 1, 0), (c.orbit || 0) * dt);
  if (!c.end) off.multiplyScalar(1 - Math.min(0.12, 0.012 * dt));   // a still shot gets a slow push-in
  return { pos: tgt.clone().add(off), tgt, fov };
}
function camAt(t) {
  let i = 0; while (i + 1 < KEYS.length && t >= KEYS[i + 1][0]) i++;
  const [t0, c] = KEYS[i];
  const dur = (i + 1 < KEYS.length ? KEYS[i + 1][0] : DURATION) - t0;
  const cur = shotState(c, t - t0, dur);
  if (i > 0) {                                               // short ease (a whip) from the previous shot
    const k = easeInOut(seg(t, t0, t0 + KEYS[i][2]));
    if (k < 1) {
      const [tp, p] = KEYS[i - 1];
      const pp = shotState(p, t0 - tp, t0 - tp);
      cur.pos = pp.pos.lerp(cur.pos, k); cur.tgt = pp.tgt.lerp(cur.tgt, k); cur.fov = lerp(pp.fov, cur.fov, k);
    }
  }
  return cur;
}
function applyCam(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld(); }
function screenOf(world) { const p = world.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H }; }

// Parts from the old 10 s sample are kept out of this episode.
alm.group.visible = false; tray.group.visible = false; almLight.intensity = 0;
[...stinks, ...puffs, ...splash].forEach(o => { o.visible = false; });
redGlow.visible = false; redGlow.depthTest = false;
cmpLight.intensity = 0;
arrow.visible = false;                                     // the old compressor arrow stays off

// ---------- naive attempt: a table fan pointed at the fridge (3–7 s) ----------
const fan = new THREE.Group();
const fanDark = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.5 });
const fanLight = new THREE.MeshStandardMaterial({ color: '#d9d4c7', roughness: 0.6, metalness: 0.05 });
const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.03, 32), fanDark); fan.add(fBase);
const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 12), fanDark); fPole.position.y = 0.31; fan.add(fPole);
const fHead = new THREE.Group(); fHead.position.set(0, 0.64, 0); fan.add(fHead);
const fMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 24), fanLight); fMotor.rotation.x = Math.PI / 2; fHead.add(fMotor);
const fCage = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 8, 48), fanDark); fCage.position.z = 0.04; fHead.add(fCage);
const fBlades = new THREE.Group(); fBlades.position.z = 0.02; fHead.add(fBlades);
for (let i = 0; i < 3; i++) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.17, 0.008), fanLight);
  const a = i * Math.PI * 2 / 3; b.position.set(Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0); b.rotation.z = -a; fBlades.add(b);
}
fan.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
const FAN_POS = wpt(v3(-0.75, 0, 0.55));
fan.position.copy(FAN_POS);
const FAN_DIR = wpt(v3(0, 0.9, 0)).sub(FAN_POS);
const FAN_HEAD_W = FAN_POS.clone().add(v3(0, 0.64, 0));
fan.rotation.y = Math.atan2(FAN_DIR.x, FAN_DIR.z);
scene.add(fan); fan.visible = false;

// ---------- literal visuals for the voice (owner, 11 Dec 2026: show what the line says, when it says it) ----------
const BOX_ANG = -0.66;                                     // open face of the box turned to the camera
const fanBox = new THREE.Group(); fanBox.position.set(-0.75, 0, 0.55); fanBox.rotation.y = BOX_ANG; fr.group.add(fanBox);
{
  const outer = new THREE.MeshStandardMaterial({ color: '#d9d3c6', roughness: 0.62, metalness: 0.05 });
  const inner = new THREE.MeshStandardMaterial({ color: '#b9c3cb', roughness: 0.7 });
  const trim = new THREE.MeshStandardMaterial({ color: '#5b5f66', roughness: 0.5 });
  const BW = 0.66, BH = 0.98, BD = 0.52, T = 0.018;
  const slab = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; fanBox.add(b); };
  slab(BW, BH, T, inner, 0, BH / 2, -BD / 2);                       // back
  slab(T, BH, BD, outer, -BW / 2, BH / 2, 0); slab(T, BH, BD, outer, BW / 2, BH / 2, 0);   // sides
  slab(BW + T, T, BD, outer, 0, BH, 0); slab(BW + T, T, BD, inner, 0, 0.01, 0);           // top, floor
  for (const [w, h, x, y] of [[BW + 0.03, 0.025, 0, BH], [BW + 0.03, 0.025, 0, 0.012], [0.025, BH, -BW / 2, BH / 2], [0.025, BH, BW / 2, BH / 2]]) slab(w, h, 0.03, trim, x, y, BD / 2);
}
const boxLight = new THREE.PointLight('#ff7a2a', 0, 1.2, 2); boxLight.position.set(0, 0.6, 0); fanBox.add(boxLight);
const airTex = glowTex('rgba(235,248,255,.95)', 'rgba(160,215,255,.45)');
const airs = Array.from({ length: 18 }, () => { const sp = sprite(airTex); fanBox.add(sp); return sp; });
const boxHeatTex = glowTex('rgba(255,200,120,1)', 'rgba(255,110,30,.55)');
const boxHeats = Array.from({ length: 12 }, (_, i) => { const sp = sprite(boxHeatTex, { blending: THREE.AdditiveBlending }); const r = mulberry32(700 + i); sp.userData.p = [r(), r(), r(), r()]; fanBox.add(sp); return sp; });
const BOX_CAM = wpt(v3(-1.75, 1.2, 1.8));
fan.rotation.y = Math.atan2(BOX_CAM.x - FAN_POS.x, BOX_CAM.z - FAN_POS.z);   // the fan sits in the box, facing out

// wall that slides up to the back coil ("don't keep the fridge against the wall")
const wallPanel = new THREE.Group(); fr.group.add(wallPanel);
{
  const wm = new THREE.MeshStandardMaterial({ color: '#e4dccd', roughness: 0.92, emissive: '#ff3a10', emissiveIntensity: 0 }); wallPanel.userData.mat = wm;
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.06), wm); p.position.y = 1.05; p.castShadow = p.receiveShadow = true; wallPanel.add(p);
  const d = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.065), new THREE.MeshStandardMaterial({ color: '#b9ab95', roughness: 0.7 })); d.position.y = 0.45; wallPanel.add(d);
  const k = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.075), new THREE.MeshStandardMaterial({ color: '#8a4a2c', roughness: 0.6 })); k.position.y = 0.05; wallPanel.add(k);
}
wallPanel.visible = false;
const trapGlow = sprite(glowTex('rgba(255,60,25,.75)', 'rgba(255,70,30,.35)'));   // normal blending: additive vanishes on the cream wall trapGlow.scale.set(0.9, 0.5, 1); fr.group.add(trapGlow);

// a hair laid beside the capillary tube, to compare thickness
const hairCurve = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5].map(i => v3(-fr.dims.W / 2 + 0.12 + 0.03 + i * 0.006 + Math.sin(i * 1.3) * 0.003, 0.52 + i * 0.1, -fr.dims.D / 2 - 0.095)));   // just outside the capillary, toward the camera
const hair = new THREE.Mesh(new THREE.TubeGeometry(hairCurve, 80, 0.0018, 6), new THREE.MeshBasicMaterial({ color: '#3b2a1f' }));
hair.visible = false; fr.group.add(hair);

// evaporator: the liquid boils (bubbles on the tubes) and pulls heat up from the food
const bubTex = glowTex('rgba(240,252,255,1)', 'rgba(170,230,255,.5)');
const bubbles = Array.from({ length: 40 }, (_, i) => { const sp = sprite(bubTex); const r = mulberry32(800 + i); sp.userData.p = [r(), r(), r()]; fr.group.add(sp); return sp; });
const wispTex = wavyTex('#ffffff');
const wisps = Array.from({ length: 9 }, (_, i) => { const sp = sprite(wispTex); const r = mulberry32(900 + i); sp.userData.p = [r(), r(), r()]; sp.scale.set(0.05, 0.18, 1); fr.group.add(sp); return sp; });
const _wc = new THREE.Color(), _hotC = new THREE.Color('#ff8a2a'), _coldC = new THREE.Color('#4fc8ff');
function updateLiteral(t) {
  // fan in a box (3.6–12.2): air goes round inside (8.2–), heat stays trapped (10.4–)
  const boxOn = t >= 3.6 && t < 12.2; fanBox.visible = boxOn;
  const airK = boxOn ? 0.35 + 0.65 * seg(t, 8.0, 8.5) : 0;
  airs.forEach((a, i) => { const ang = t * 2.4 + i * (Math.PI * 2 / airs.length); a.position.set(Math.cos(ang) * 0.24, 0.55 + Math.sin(ang) * 0.3, -0.12 + Math.sin(ang * 2) * 0.04);
    a.scale.setScalar(0.035 + 0.02 * ((i % 3) / 2)); a.material.opacity = airK * (0.55 + 0.35 * Math.sin(i)); });
  const heatK = boxOn ? seg(t, 10.4, 10.9) : 0;
  boxHeats.forEach(h => { const [a, b, c, d] = h.userData.p;
    h.position.set(Math.sin(t * (1.1 + a) + d * 6) * 0.24, 0.5 + Math.sin(t * (0.9 + b) + a * 6) * 0.36, -0.06 + Math.sin(t * (1.3 + c) + b * 6) * 0.14);
    h.scale.setScalar(0.07 + 0.04 * c); h.material.opacity = heatK * 0.85; });
  boxLight.intensity = 1.6 * heatK;

  // wall slides to the back coil (26.84–27.5), heat piles up red, wall goes back (28.2–28.8)
  const wIn = easeInOut(seg(t, 26.84, 27.5)) * (1 - easeInOut(seg(t, 28.2, 28.8)));
  wallPanel.visible = t >= 26.84 && t < 29.63;
  wallPanel.position.set(0, 0, D2 - 0.075 - (1 - wIn) * 0.5);
  wallPanel.userData.mat.emissiveIntensity = 0.9 * wIn * (0.8 + 0.2 * Math.sin(t * 9));   // the wall glows hot while it traps the heat
  trapGlow.position.set(0, 1.62, D2 - 0.04);   // heat spills over the top of the gap (seen from above) trapGlow.material.opacity = wallPanel.visible ? 0.9 * wIn * (0.8 + 0.2 * Math.sin(t * 9)) : 0;

  // hair beside the capillary tube while the voice says it (34.4–39.4)
  hair.visible = t >= 34.4 && t < 39.4;

  // evaporator boils (49.6–55.7) and again in the surprise (59.7–61.3)
  const boilK = (t >= 49.6 && t < 55.7 ? seg(t, 49.6, 50.0) : 0) + (t >= 59.7 && t < 61.3 ? seg(t, 59.7, 60.0) : 0);
  bubbles.forEach(b => { const [a, c, d] = b.userData.p, ph = (t * (0.9 + c) + d) % 1;
    const p = loop.getPointAt(U_EVAP_START + a * (U_EVAP_END - U_EVAP_START));
    b.position.set(p.x + 0.008 + ph * 0.02, p.y + ph * 0.025, p.z + (c - 0.5) * 0.01);   // on the outer face, toward the camera
    b.scale.setScalar(0.016 + ph * 0.024); b.material.opacity = boilK * Math.sin(ph * Math.PI) * 0.95; });
  const fz = fr.dims.fz;
  wisps.forEach(w => { const [a, c, d] = w.userData.p, ph = (t * 0.5 + d) % 1;
    w.position.set(0.12 + a * 0.08, fz.y - 0.4 + ph * 0.34, -0.18 + c * 0.36);   // heat rises from the food into the evaporator, turning blue
    w.material.color.copy(_wc.copy(_hotC).lerp(_coldC, smooth(ph))); w.material.opacity = boilK * Math.sin(ph * Math.PI) * 0.9; });
}
function smooth(x) { return x * x * (3 - 2 * x); }

// ---------- hook: cold inside (0–2.05 s) ----------
const coldLight = new THREE.PointLight('#6fbcff', 0, 1.8, 2); coldLight.position.copy(L(0, 1.05, 0.2)); scene.add(coldLight);
const mistTex = glowTex('rgba(235,248,255,.9)', 'rgba(170,220,255,.35)');
const mists = Array.from({ length: 16 }, (_, i) => { const m = sprite(mistTex); const r = mulberry32(500 + i); m.userData.p = [r(), r(), r()]; fr.group.add(m); return m; });

// ---------- glows: one at a time ----------
const hotGlowTex = glowTex('rgba(255,150,60,1)', 'rgba(255,80,10,.75)');
const backGlow = sprite(glowTex('rgba(255,230,170,1)', 'rgba(255,100,20,.6)'), { blending: THREE.AdditiveBlending, depthTest: false });
backGlow.scale.setScalar(0.42); backGlow.position.copy(BACK_W); scene.add(backGlow);
const climaxGlow = sprite(hotGlowTex, { depthTest: false });
climaxGlow.scale.setScalar(0.34); climaxGlow.visible = false; scene.add(climaxGlow);

// ---------- captions: one Tamil word per beat (approved script sheet) ----------
const LINES = [
  { t0: 0.0, t1: 2.05, words: ['குளிர்'] },
  { t0: 2.05, t1: 3.8, words: ['அனல்'] },
  { t0: 3.8, t1: 7.2, words: ['ஃபேன்'] },
  { t0: 7.2, t1: 12.2, words: ['இல்லை'] },
  { t0: 12.2, t1: 18.47, words: ['கம்ப்ரஸர்'] },
  { t0: 18.47, t1: 26.84, words: ['கண்டென்சர்'] },
  { t0: 26.84, t1: 29.63, words: ['சுவர்'] },
  { t0: 29.63, t1: 32.2, words: ['திரவம்'] },
  { t0: 32.2, t1: 34.4, words: ['அழுத்தம்'] },
  { t0: 34.4, t1: 39.4, words: ['முடி'] },
  { t0: 39.4, t1: 43.17, words: ['ஜில்'] },
  { t0: 43.17, t1: 49.6, words: ['ஃப்ரீசர்'] },
  { t0: 49.6, t1: 55.7, words: ['ஆவியாதல்'] },
  { t0: 55.7, t1: 64.73, words: ['வெப்பம்'] },
  { t0: 64.73, t1: 72.0, words: ['கமெண்ட்'] },
];
const WORDS = [];
for (const L of LINES) {
  const lens = L.words.map(w => Math.max(3, [...w].length)), sum = lens.reduce((a, b) => a + b, 0);
  let acc = L.t0; L.words.forEach((w, i) => { WORDS.push({ w, t: acc }); acc += (L.t1 - L.t0) * lens[i] / sum; });
}
const $ = id => document.getElementById(id);
const capEl = $('capWord');
const tempChip = $('tempChip'), failTag = $('failTag'), partTag = $('partTag');
function setCaption(t) {
  let cur = null; for (const w of WORDS) if (t >= w.t - F) cur = w;
  if (!cur) { capEl.textContent = ''; return; }
  if (capEl.textContent !== cur.w) {
    capEl.textContent = cur.w;
    capEl.style.fontSize = ''; const w = capEl.offsetWidth; if (w > 580) capEl.style.fontSize = `${76 * 580 / w}px`;
  }
  const f = (t - (cur.t - F)) / F; capEl.style.transform = `scale(${f < 1 ? 1.18 : f < 2 ? 1.05 : 1.0})`;
}
function setChip(el, t, tIn, tOut) { const vis = t >= tIn && t < tOut; el.style.opacity = vis ? 1 : 0; el.style.transform = `scale(${vis ? chipPop(t, tIn) : 0})`; }
function setChipHtml(el, html) { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } }
// a tag pinned to a world point; text set per beat
function pinTag(el, world, on, tIn, t, fixX) {
  el.style.opacity = on ? 1 : 0;
  // the surprise line is long: it wraps inside a 520 px box, centred at x 540
  el.style.width = fixX !== undefined ? '520px' : ''; el.style.whiteSpace = fixX !== undefined ? 'normal' : ''; el.style.textAlign = fixX !== undefined ? 'center' : '';
  el.querySelector('.pill').style.fontSize = fixX !== undefined ? '34px' : '';
  el.style.transform = `translate(-50%,-50%) scale(${on ? chipPop(t, tIn) : 0})`;
  if (on) { const s = screenOf(world), hw = el.offsetWidth * 0.55;   /* 10% margin for the 105% chip pop */ el.style.left = (fixX !== undefined ? fixX : clamp(s.x, 54 + hw, 886 - hw)) + 'px'; el.style.top = clamp(s.y, 560, 1150) + 'px'; }
}
// part label with a pointer: a ring on the part, a line up to the label beside it
const pointer = $('pointer'), pLine = $('pLine'), pRing = $('pRing'), pDot = $('pDot');
function pointAt([tIn, , world, , ring, side, lift], t) {
  const s = screenOf(world), pop = chipPop(t, tIn), grow = easeInOut(seg(t, tIn, tIn + 0.45));
  partTag.style.opacity = 1; pointer.style.opacity = 1;
  partTag.style.transform = `translate(-50%,-50%) scale(${pop})`;
  const hw = partTag.offsetWidth * 0.55;
  const lx = clamp(s.x + side * 150, 54 + hw, 886 - hw), ly = clamp(s.y - lift, 300, 1250);
  partTag.style.left = lx + 'px'; partTag.style.top = ly + 'px';
  // line from the label to the ring edge, drawn on over 0.45 s
  const dx = s.x - lx, dy = s.y - (ly + 40), L = Math.hypot(dx, dy) || 1, r = ring * (0.92 + 0.08 * Math.sin(t * 5));
  const ex = s.x - dx / L * r, ey = s.y - dy / L * r;
  pLine.setAttribute('x1', lx); pLine.setAttribute('y1', ly + 40);
  pLine.setAttribute('x2', lx + (ex - lx) * grow); pLine.setAttribute('y2', ly + 40 + (ey - ly - 40) * grow);
  pRing.setAttribute('cx', s.x); pRing.setAttribute('cy', s.y); pRing.setAttribute('r', r * grow);
  pDot.setAttribute('cx', s.x); pDot.setAttribute('cy', s.y); pDot.setAttribute('r', 9 * grow);
}
function setTagText(el, sel, text) { const n = el.querySelector(sel); if (n.textContent !== text) n.textContent = text; }
function setFailText(text) { const pill = failTag.querySelector('.pill'); const last = pill.lastChild; if (last.textContent !== text) last.textContent = text; }

// ---------- per-frame state ----------
const _m4 = new THREE.Matrix4(), _col = new THREE.Color();
function openK(t) { return easeIn(seg(t, 42.9, 43.9)) * (1 - easeInOut(seg(t, 64.8, 66.3))); }   // cutaway: 0 closed, 1 open
function updateWorld(t) {
  // hook (0–3 s) and step 2 (20–29 s): heat waves rise from the back coil
  const heatOn = t < 3.8 ? 1 : (t >= 21.5 && t < 29.63 ? seg(t, 21.5, 21.9) : 0);
  backGlow.visible = (t >= 2.05 && t < 3.8) || (t >= 18.47 && t < 29.63);
  backGlow.material.opacity = 0.75 * (0.8 + 0.2 * Math.sin(t * 7));
  const wIn2 = easeInOut(seg(t, 26.84, 27.5)) * (1 - easeInOut(seg(t, 28.2, 28.8)));
  heats.forEach((s, i) => { const ph = (t * 0.55 + i / heats.length) % 1; s.position.set(-0.2 + (i % 3) * 0.2, 0.6 + (i % 2) * 0.4 + ph * 0.45 * (1 - 0.8 * wIn2), D2 - 0.1 - ph * 0.1 + 0.06 * wIn2 - (t >= 28.8 && t < 29.63 ? ph * 0.35 : 0)); s.scale.set(0.07, 0.28 * (1 - 0.5 * wIn2), 1); s.material.color.setRGB(1, 1 - 0.55 * wIn2, 1 - 0.7 * wIn2); s.material.opacity = heatOn * Math.sin(ph * Math.PI) * 0.85; });

  // naive fan (3–7 s): blades spin, then it is gone
  fan.visible = t >= 3.6 && t < 12.2;
  fBlades.rotation.z = t * 38;

  // cutaway: right and top panels lift off at 40 s (opaque) and close again for the payoff
  const ok = openK(t), kT = openK(t - 0.12);
  const R0 = fr.dims.W / 2 - fr.dims.T / 2, cy = fr.dims.base + (fr.dims.H - fr.dims.base) / 2;
  fr.right.position.set(R0 + ok * 0.55, cy + ok * 1.3, -ok * 0.5); fr.right.rotation.set(-ok * 0.3, ok * 0.4, -ok * 0.5); fr.right.visible = ok < 0.999;
  fr.top.position.set(kT * 0.3, fr.dims.H - fr.dims.T / 2 + kT * 1.4, 0); fr.top.rotation.set(kT * 0.4, 0, -kT * 0.3); fr.top.visible = kT < 0.999;
  fr.lampLight.intensity = t < 2.2 ? 0.08 : 0.3 * seg(t, 43.9, 44.2);
  // hook: door already open at frame 0, swings a little wider, then closes while we look at the back
  doorPivot.rotation.y = t < 2.3 ? lerp(1.35, 1.75, easeOut(seg(t, 0, 1.2))) : 1.75 * (1 - easeInOut(seg(t, 2.3, 3.3)));
  coldLight.intensity = t < 2.05 ? 1.4 : 0;
  renderer.toneMappingExposure = t < 2.05 ? 0.47 : 0.72;   // the white interior + mist read too bright at the normal exposure
  mists.forEach(m => { const [a, b, c] = m.userData.p, ph = (t * 0.45 + a) % 1;
    m.position.set(-0.22 + b * 0.44, 1.15 - ph * 0.75, fr.dims.D / 2 + 0.03 + ph * 0.32 + c * 0.05);
    m.scale.setScalar(0.16 + ph * 0.3); m.material.opacity = (t < 2.05 ? 1 : 0) * Math.sin(ph * Math.PI) * 0.4; });

  // compressor (step 1, 8–18 s): spot and highlight
  const hl = t >= 15.8 ? chipPop(t, 15.8) : 0, rp = 0.5 + 0.5 * Math.sin(t * 8);
  fr.comp.hiMat.opacity = hl * (0.45 + rp * 0.3) * (t < 18.47 ? 1 : 0);
  cmpLight.intensity = t >= 12.2 && t < 18.47 ? 5 * seg(t, 12.2, 12.7) : 0;

  // refrigerant loop: flows from 7 s (the freezer frost and the glow come later)
  const flowOn = t >= 13.6 ? seg(t, 13.6, 14.0) : 0;
  for (let i = 0; i < N_PART; i++) {
    const u = ((i / N_PART) + t * FLOW_SPEED) % 1, p = loop.getPointAt(u), liq = u > U_COND_END * 0.55 && u < U_EVAP_START ? 1.7 : 1, s = flowOn * liq * (0.85 + 0.35 * Math.sin(i * 1.7));
    _m4.makeScale(s, s, s).setPosition(p); parts.setMatrixAt(i, _m4);
    if (u < U_COND_END) _col.copy(hot).lerp(warm, u / U_COND_END);
    else if (u < U_EVAP_START) _col.copy(warm).lerp(cold, (u - U_COND_END) / (U_EVAP_START - U_COND_END));
    else if (u < U_EVAP_END) _col.copy(cold);
    else _col.copy(cold).lerp(cool2, (u - U_EVAP_END) / (1 - U_EVAP_END));
    parts.setColorAt(i, _col);
  }
  parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  const r2 = mulberry32(42), fz = fr.dims.fz, frostOn = t >= 46.5 ? seg(t, 46.5, 47.3) : 0;
  snows.forEach((s, i) => { const ph = (t * 0.3 + r2()) % 1; s.position.set(-0.2 + r2() * 0.4, fz.y - fz.h / 2 - 0.06 - ph * 0.12, -0.15 + r2() * 0.3); s.material.opacity = frostOn * (0.35 + 0.5 * Math.sin((t * 3 + i) % Math.PI)); });

  // problem pulses: a red glow on the failing part (7–9.5, 18–20.5, 29–31.5, 41–43.5 s)
  const probs = [[19.4, 21.0, COND_W], [31.6, 33.6, CAP_W], [44.6, 45.8, EVAP_W]];
  let pr = null; for (const [a, b, w] of probs) if (t >= a && t < b) pr = [a, w];
  redGlow.visible = !!pr;
  if (pr) { const p = 0.5 + 0.5 * Math.sin((t - pr[0]) * Math.PI * 4); redGlow.position.copy(pr[1]); redGlow.scale.setScalar(0.13 + p * 0.04); redGlow.material.opacity = 0.35 + p * 0.4; }

  // surprise (51–63 s): one heat glow runs from the freezer back along the pipe to the coil
  const k = seg(t, 57.5, 63.5), on = t >= 57.5 && t < 64.0;
  climaxGlow.visible = on;
  if (on) { climaxGlow.position.copy(wpt(loop.getPointAt(lerp(U_EVAP_START, U_COND_END, k)))); climaxGlow.scale.setScalar(0.32 + 0.05 * Math.sin(t * 9)); }

  dust.forEach(s => { const [a, b, c] = s.userData.p; s.position.set(0.1 + a * 0.75, 0.2 + ((b + t * 0.04) % 1) * 1.5, -2.6 + c * 1.8); s.material.opacity = 0.2 + 0.3 * Math.sin(t * 2 + a * 10); });
}

function updateHud(t) {
  // number chips only (022 pattern): R600a in step 1, −18°C in step 4
  tempChip.style.opacity = 0;
  if (t >= 10.5 && t < 12.2) { tempChip.style.opacity = 1; tempChip.style.transform = `scale(${chipPop(t, 10.5)})`; setChipHtml(tempChip, '<span class="ic">▲</span>30°C'); }
  if (t >= 13.8 && t < 18.47) { tempChip.style.opacity = 1; tempChip.style.transform = `scale(${chipPop(t, 13.8)})`; setChipHtml(tempChip, '<span class="ic">◆</span>R600a'); }
  if (t >= 53.4 && t < 55.7) { tempChip.style.opacity = 1; tempChip.style.transform = `scale(${chipPop(t, 53.4)})`; setChipHtml(tempChip, '<span class="ic">❄</span>−18°C'); }

  // owner, 11 Dec 2026: labels only for the parts, next to the part, pointing at it
  failTag.style.opacity = 0;
  // [from, to, part point, English name, ring radius px, label side (-1 left, 1 right), label lift px]
  const parts_ = [
    [14.0, 18.47, CMP_W.clone().add(v3(0, 0.1, 0)), 'Compressor', 150, 1, 330],
    [21.0, 26.84, COND_W, 'Condenser', 200, -1, 380],
    [34.4, 43.17, CAP_W, 'Capillary Tube', 120, 1, 300],
    [46.0, 55.7, EVAP_W, 'Evaporator', 140, -1, 320],
  ];
  let pt = null; for (const p of parts_) if (t >= p[0] && t < p[1]) pt = p;
  if (pt) { setTagText(partTag, '.en', pt[3]); pointAt(pt, t); } else { partTag.style.opacity = 0; pointer.style.opacity = 0; }

  setCaption(t); setSubscribe(t); setFlash(t);
}

const OUTLINED = { condenser: [], capillary: [], evaporator: [] };
fr.group.traverse(o => { const n = o.material && o.material.name; if (OUTLINED[n] && !o.isInstancedMesh) OUTLINED[n].push(o); });   // condenser tube only, not its 52 wires
const OUTLINE_T = [[14.0, 18.47, [fr.comp.group]], [21.0, 26.84, OUTLINED.condenser], [34.4, 39.4, [...OUTLINED.capillary, hair]], [39.4, 43.17, OUTLINED.capillary], [46.0, 55.7, OUTLINED.evaporator]];
function updateOutline(t) { let sel = []; for (const [a, b, objs] of OUTLINE_T) if (t >= a && t < b) sel = objs; outline.selectedObjects = sel; outline.enabled = sel.length > 0; }

// ---------- end card: subscribe + bell (last 2.2 s, camera keeps moving) ----------
const subEl = $('sub'), subBtn = subEl.querySelector('.btn'), bellEl = subEl.querySelector('.bell');
function setSubscribe(t) {
  const on = t >= 69.8; subEl.style.opacity = on ? 1 : 0;
  if (!on) return;
  const press = t >= 70.5 && t < 70.65 ? 0.9 : 1, done = t >= 70.6;
  subEl.style.transform = `translate(-50%,-50%) scale(${chipPop(t, 69.8) * press})`;
  subBtn.textContent = done ? 'SUBSCRIBED' : 'SUBSCRIBE'; subBtn.classList.toggle('done', done);
  const r = t >= 70.6 ? Math.sin((t - 70.6) * 30) * 22 * Math.exp(-(t - 70.6) * 2.2) : 0;
  bellEl.style.transform = `rotate(${r}deg)`;
}
const whiteEl = $('white');
function setFlash(t) { let o = 0; for (const f of FLASHES) if (t >= f && t < f + 0.25) o = 0.85 * (1 - (t - f) / 0.25); whiteEl.style.opacity = o; }

function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const cPrev = camAt(Math.max(0, t - F)), c = camAt(t);
  // motion blur from camera velocity: where does this frame's centre sit in the previous frame?
  applyCam(cPrev); const centre = c.tgt.clone().project(camera); applyCam(c);
  const vel = new THREE.Vector2(centre.x * 0.5, centre.y * 0.5).multiplyScalar(0.9);
  if (vel.length() > 0.12) vel.setLength(0.12);
  mblur.uniforms.uVel.value.copy(vel.length() < 0.002 ? vel.set(0, 0) : vel);
  bokeh.uniforms.focus.value = c.pos.distanceTo(c.tgt);
  updateWorld(t); updateLiteral(t); updateHud(t); updateOutline(t);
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
// debug: what object is under a stage pixel? (used to hunt stray objects; no effect on renders)
window.debugPick = (x, y, t) => {
  if (t !== undefined) renderAt(t);
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x / W * 2 - 1, -(y / H) * 2 + 1), camera);
  return rc.intersectObjects(scene.children, true).slice(0, 4).map(h => { const chain = []; for (let o = h.object; o; o = o.parent) chain.push((o.name || o.type) + (o.material && o.material.name ? '[' + o.material.name + ']' : '') + (o.material && o.material.color ? '#' + o.material.color.getHexString() : '')); return { d: +h.distance.toFixed(3), chain: chain.slice(0, 5).join(' < ') }; });
};
