// Episode 027 — JCB 3DX Hydraulic Excavator (Full 106.0 s deterministic Zero-to-Build episode).
// Timed directly to out/ulagamarivom/ep27-jcb/audio-v2/voice-check.json.
import * as THREE from 'three';
import {
  clamp,
  lerp,
  seg,
  easeOut,
  easeInOut,
  chipPop,
  createFxTracker,
  setupStage,
  setupGoldenHourLights,
  setupComposer,
} from '/engine/look.js';
import { mergeStatic } from '/engine/materials.js';
import {
  makeRoadside,
  makeBoulder,
  makeJcb3dx,
  makeTractorCable,
  makePascalRig,
} from './assets.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 106.0;
const F = 1 / FPS;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fxTracker = createFxTracker();

const { renderer, scene, camera, gpuInfo } = setupStage({
  width: W,
  height: H,
  fov: 40,
  exposure: 0.72,
  bg: '#dce5ef',
  fog: ['#d9e1ea', 8.0, 24],
});
const lights = setupGoldenHourLights(scene);
Object.assign(lights.sun.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 0.5, far: 18 });
lights.sun.shadow.camera.updateProjectionMatrix();

// ---------- Set & Props ----------
const roadside = makeRoadside();
scene.add(roadside.root);
mergeStatic(roadside.root, [roadside.boulder, roadside.crowbars, roadside.bedrock]);

const jcb = makeJcb3dx();
jcb.group.position.set(-1.35, 0, 0);
scene.add(jcb.group);
fxTracker.collectFrom(jcb.group);

const carriedBoulder = makeBoulder(77);
carriedBoulder.scale.setScalar(0.88);
jcb.boulderMount.add(carriedBoulder);

// Dumped boulder resting beside trench in final payoff
const dumpedBoulder = makeBoulder(77);
dumpedBoulder.scale.setScalar(0.92);
dumpedBoulder.position.set(1.65, 0.34, 1.55);
dumpedBoulder.visible = false;
scene.add(dumpedBoulder);

// Dedicated external comparison props (Tractor fail + Pascal's Law air vs oil explainer)
// All JCB mechanisms (Pump, Cylinder, Spool Valve, Stabilizer Ram, Relief Valve) live INSIDE the JCB 3DX!
const tractorRig = makeTractorCable();
tractorRig.group.position.set(0.15, 0, 0.25);
scene.add(tractorRig.group);
fxTracker.collectFrom(tractorRig.group);

const pascalRig = makePascalRig();
pascalRig.group.position.set(0.15, 0, 0.65);
scene.add(pascalRig.group);
fxTracker.collectFrom(pascalRig.group);

// Bedrock impact sparks (Beat 7a)
const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffd54a' });
const hitSparks = Array.from({ length: 10 }, (_, i) => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), sparkMat);
  s.userData.dir = v3(Math.cos(i * 1.3) * 0.45, 0.35 + (i % 3) * 0.25, Math.sin(i * 1.9) * 0.45);
  fxTracker.fx(s);
  s.visible = false;
  scene.add(s);
  return s;
});

const { composer, bokeh, outline, mblur } = setupComposer({
  renderer,
  scene,
  camera,
  width: W,
  height: H,
  fxTracker,
  outline: { edgeStrength: 4.8, edgeGlow: 0.35, edgeThickness: 1.8, visibleEdgeColor: '#ffd23f' },
});

// ---------- Voice-timed Word Captions (exact lines from audio-v2/voice-check.json) ----------
const LINES = [
  [0.0, 11.136, 'பத்து பேர் கடப்பாறையால நெம்பிப் பாத்தும் அசையாத பாறைய, வெறும் எண்ணெய்ய வச்சு JCB ஒரே கையால எப்படி தூக்குது? சரி, டிராக்டர்ல இரும்புக் கயிறு கட்டி இழுத்தா மண்ணைத் தோண்ட முடியுமா? முடியாது, கயிறு அறுந்துடும்!'],
  [11.4, 25.219, "அப்போ ஒரு சிரிஞ்ச்ல காத்த அடைச்சு அழுத்தினா? காத்து பஞ்சு மாதிரி அமுங்கிடும். அதுக்கு பதிலா உள்ள அமுங்காத எண்ணெய்ய நிரப்பி, சின்ன பிஸ்டன்ல அழுத்துனா பெரிய பிஸ்டன் நூறு மடங்கு பலத்தோட மேல தூக்கும். இது Pascal's Law, இதுதான் Hydraulic Oil!"],
  [25.5, 40.314, 'ஆனா கையால எவ்ளோ நேரம் அழுத்துறது? அதனால JCB டீசல் எஞ்சின் ஒரு பம்பை சுத்தி, கார் டயர விட நூத்தி பத்து மடங்கு அழுத்தத்துல எண்ணெய்ய தள்ளுது. இது Hydraulic Pump. அந்த எண்ணெய் ஒரு பக்கமா போனா இரும்புக் கம்பி வெளியே தள்ளும், மறுபக்கமா போனா உள்ள இழுக்கும். இது Hydraulic Cylinder.'],
  [40.6, 57.474, 'ஆனா பம்ப் விடாம எண்ணெய்ய தள்ளிக்கிட்டே இருந்தா, எல்லா கையும் ஒரே நேரத்துல தாறுமாறா ஆடுமே! அதனால டிரைவர் லீவரை நகர்த்தும்போது, உள்ள இருக்குற சின்ன இரும்புக் குச்சி சரியான ஓட்டைய மட்டும் திறந்து எண்ணெய்ய அனுப்புது. இது Spool Valve. விரல் அசைவுக்கே டன் கணக்குல எடை கட்டுப்படுது.'],
  [57.733, 68.304, 'இப்போ இந்த மூணு சிலிண்டரையும் மனுஷனோட தோள், முழங்கை, மணிக்கட்டு மாதிரி இணைச்சா — Boom, Dipper, Bucket! கிட்டத்தட்ட ஆறு டன் பலத்துல, அந்த பெரிய பாறைய அசால்ட்டா அள்ளித் தூக்கிடும்!'],
  [68.567, 82.401, 'ஆனா பாறைய தூக்கின உடனே, ரப்பர் டயர் மேல நிக்கிற JCB பின்னாடி சாய்ஞ்சு கவிழ்ந்துடுமே! அதனால தோண்டுறதுக்கு முன்னாடி, பின்னாடி ரெண்டு இரும்புக் கால் கீழ இறங்கி டயரையே மேல தூக்கி நிறுத்துது. இது Stabilizer Legs!'],
  [82.667, 96.942, 'இங்கதான் பலருக்கு தெரியாத ஒரு ரகசியம்! தோண்டும்போது கீழ உடையாத பெரிய பாறை தட்டுனா, அழுத்தம் ஏறி பைப் வெடிச்சுடாதா? வெடிக்காது — அழுத்தம் எல்லை தாண்டின அடுத்த செகண்ட், உள்ள இருக்குற ஒரு ஸ்பிரிங் கதவு திறந்து எண்ணெய்ய டேங்க்கே திருப்பி அனுப்பிடும். இது Relief Valve!'],
  [97.2, 105.343, 'வாழ்த்துக்கள், Zero-ல இருந்து நீங்க ஒரு JCB செஞ்சுட்டீங்க! ரோட்டுல நின்னு JCB வேடிக்கை பாத்தவங்க கமெண்ட்ல சொல்லுங்க — அடுத்தது எந்த மெஷின் build பண்ணலாம்?'],
];

const WORDS = [];
for (const [start, end, text] of LINES) {
  const toks = text.split(/\s+/).filter(w => w && w !== '—');
  const weights = toks.map(w => Math.max(3, w.replace(/[^\p{L}\p{N}]/gu, '').length));
  const totalW = weights.reduce((a, b) => a + b, 0);
  let cur = start;
  const span = end - start;
  for (let i = 0; i < toks.length; i++) {
    const dur = (weights[i] / totalW) * span;
    WORDS.push([cur, cur + dur, toks[i]]);
    cur += dur;
  }
}

// ---------- Camera Shot Table (1 slow continuous move per spoken subject, external whips only) ----------
const S = (pos, tgt, fov = 42, orbit = 0) => ({ pos, tgt, fov, orbit });
const M = (a, b, orbit = 0) => ({ pos: a.pos, tgt: a.tgt, fov: a.fov, orbit, end: b });

const C = {
  // Beat 1: Frame 0 trench struggle -> JCB scoop -> full Tractor cable snap
  hook0A: S(v3(4.25, 1.65, 4.55), v3(1.10, 0.44, 0.0), 43),
  hook0B: S(v3(3.45, 1.48, 3.85), v3(1.18, 0.38, 0.0), 41),
  hookJcbA: S(v3(1.65, 2.25, 8.60), v3(0.55, 0.92, 0.0), 42),
  hookJcbB: S(v3(-0.35, 2.15, 8.20), v3(0.55, 1.05, 0.0), 42),
  tractorA: S(v3(0.55, 1.95, 7.45), v3(0.08, 0.72, 0.25), 42),
  tractorB: S(v3(-0.55, 1.82, 6.95), v3(0.08, 0.68, 0.25), 41),
  // Beat 2: Pascal air vs oil press (tighter closeup!)
  pascalA: S(v3(-0.45, 1.56, 4.95), v3(0.08, 0.92, 0.65), 39),
  pascalB: S(v3(0.75, 1.66, 4.50), v3(0.14, 0.98, 0.65), 38),
  // Beat 3a: JCB Front Tire (32 PSI) + Yellow Engine Hood lift-off -> Tight Closeup inside Engine Bay Gear Pump!
  pumpTireA: S(v3(-2.65, 1.02, 4.10), v3(-2.45, 0.86, 0.35), 38),
  pumpTireB: S(v3(-2.28, 1.16, 2.95), v3(-2.28, 1.12, 0.28), 36),
  pumpCloseA: S(v3(-2.28, 1.16, 2.95), v3(-2.28, 1.12, 0.28), 36),
  pumpCloseB: S(v3(-2.08, 1.22, 2.45), v3(-2.22, 1.14, 0.28), 35),
  // Beat 3b: Tight Closeup on JCB Boom Hydraulic Cylinder cutaway push & pull
  cylA: S(v3(0.85, 1.88, 3.05), v3(0.36, 1.66, 0.0), 35),
  cylB: S(v3(0.10, 1.80, 2.55), v3(0.40, 1.72, 0.0), 34),
  // Beat 4a: Full JCB flailing -> 4b: Tight Closeup inside High JCB Cab Console Spool Valve (100% clear of rear tire!)
  flailA: S(v3(1.55, 2.55, 10.20), v3(-0.20, 1.15, 0.0), 43),
  flailB: S(v3(-1.05, 2.45, 9.60), v3(-0.15, 1.20, 0.0), 43),
  spoolA: S(v3(-1.55, 1.84, 3.10), v3(-1.30, 1.66, 0.44), 36),
  spoolB: S(v3(-1.02, 1.78, 2.60), v3(-1.28, 1.66, 0.44), 35),
  // Beat 5: Complete JCB 3DX Boom, Dipper & Bucket Climax
  climaxA: S(v3(1.95, 2.55, 10.20), v3(0.35, 1.10, 0.0), 43),
  climaxB: S(v3(-0.95, 2.30, 9.40), v3(0.35, 1.18, 0.0), 42),
  // Beat 6a: Full JCB tipping backward -> 6b: Centered Tight Closeup on Stabilizer Leg outer cover lift-off & inner ram!
  stabTipA: S(v3(-1.05, 1.95, 9.80), v3(-0.15, 1.00, 0.0), 43),
  stabTipB: S(v3(0.65, 1.75, 9.10), v3(-0.12, 0.95, 0.0), 42),
  stabCloseA: S(v3(0.88, 0.98, 3.05), v3(0.02, 0.58, 0.74), 36),
  stabCloseB: S(v3(0.30, 0.78, 2.38), v3(-0.02, 0.50, 0.74), 35),
  // Beat 7a: Bucket teeth physically biting grey bedrock -> 7b: Tight Closeup inside JCB Side Hydraulic Tank Relief Valve!
  rockHitA: S(v3(3.05, 1.50, 4.95), v3(1.38, 0.32, 0.0), 40),
  rockHitB: S(v3(2.15, 1.34, 4.25), v3(1.42, 0.24, 0.0), 38),
  reliefA: S(v3(-1.95, 0.90, 3.15), v3(-1.82, 0.82, 0.66), 37),
  reliefB: S(v3(-1.68, 0.86, 2.72), v3(-1.80, 0.82, 0.66), 35),
  // Beat 8: Golden-hour Hero Payoff orbit
  payoffA: S(v3(2.15, 2.65, 10.60), v3(0.30, 1.05, 0.35), 43),
  payoffB: S(v3(-2.15, 2.35, 9.60), v3(0.25, 1.00, 0.35), 43),
};

// Continuous exterior camera whips along the real JCB 3DX between every inner cutaway closeup!
const KEYS = [
  [0.0, M(C.hook0A, C.hook0B, -0.025), 0.0],
  [2.9, M(C.hookJcbA, C.hookJcbB, -0.03), 0.42],
  [6.2, M(C.tractorA, C.tractorB, -0.025), 0.0],
  [11.4, M(C.pascalA, C.pascalB, 0.025), 0.0],
  [25.5, M(C.pumpTireA, C.pumpTireB, 0.02), 0.0],
  [28.6, M(C.pumpCloseA, C.pumpCloseB, 0.025), 0.0],
  [33.2, M(C.cylA, C.cylB, -0.025), 0.55],
  [40.6, M(C.flailA, C.flailB, -0.03), 0.45],
  [46.8, M(C.spoolA, C.spoolB, 0.025), 0.50],
  [57.733, M(C.climaxA, C.climaxB, -0.04), 0.55],
  [68.567, M(C.stabTipA, C.stabTipB, 0.025), 0.0],
  [74.2, M(C.stabCloseA, C.stabCloseB, -0.035), 0.55],
  [82.667, M(C.rockHitA, C.rockHitB, -0.03), 0.45],
  [88.2, M(C.reliefA, C.reliefB, 0.025), 0.55],
  [97.2, M(C.payoffA, C.payoffB, -0.04), 0.0],
];
const FLASHES = [6.2, 11.4, 16.5, 25.5, 68.567, 97.2];

function shotState(c, dt, dur) {
  const pos = c.pos.clone(), tgt = c.tgt.clone();
  let fov = c.fov;
  if (c.end) {
    const lin = clamp(dt / Math.max(0.01, dur));
    // Blend linear + easeInOut so camera never freezes at start/end tails (especially 104.5-106.0s!)
    const k = 0.55 * lin + 0.45 * easeInOut(lin);
    pos.lerp(c.end.pos, k);
    tgt.lerp(c.end.tgt, k);
    fov = lerp(fov, c.end.fov, k);
  }
  const off = pos.sub(tgt).applyAxisAngle(v3(0, 1, 0), (c.orbit || 0) * dt);
  if (!c.end) off.multiplyScalar(1 - Math.min(0.10, 0.012 * dt));
  return { pos: tgt.clone().add(off), tgt, fov };
}

function camAt(t) {
  let i = 0;
  while (i + 1 < KEYS.length && t >= KEYS[i + 1][0]) i++;
  const [t0, c] = KEYS[i];
  const dur = (i + 1 < KEYS.length ? KEYS[i + 1][0] : DURATION) - t0;
  const cur = shotState(c, t - t0, dur);
  if (i > 0 && KEYS[i][2] > 0) {
    const k = easeInOut(seg(t, t0, t0 + KEYS[i][2]));
    if (k < 1) {
      const [tp, p] = KEYS[i - 1];
      const pp = shotState(p, t0 - tp, t0 - tp);
      cur.pos = pp.pos.lerp(cur.pos, k);
      cur.tgt = pp.tgt.lerp(cur.tgt, k);
      cur.fov = lerp(pp.fov, cur.fov, k);
    }
  }
  return cur;
}

function applyCam(c) {
  camera.position.copy(c.pos);
  camera.fov = c.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(c.tgt);
  camera.updateMatrixWorld();
}

function screenOf(world) {
  const p = world.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H };
}

// ---------- HUD elements ----------
const $ = id => document.getElementById(id);
const hookTitle = $('hookTitle');
const bigStat = $('bigStat');
const bigStatNum = bigStat.querySelector('.num');
const pointer = $('pointer');
const pLine = $('pLine');
const pRing = $('pRing');
const pDot = $('pDot');
const partTag = $('partTag');
const partTagEn = partTag.querySelector('.en');
const subEl = $('sub');
const subBtn = subEl.querySelector('.btn');
const bellEl = subEl.querySelector('.bell');
const whiteEl = $('white');
const capWord = $('capWord');

function pointAt(worldPos, label, ringR = 44, dx = 140, dy = -210) {
  const s = screenOf(worldPos);
  // Keep tag strictly inside safe zone (x: 54..886, y: 390..1240 -> clear of handles, bigStat, and cap!)
  const lx = clamp(s.x + dx, 315, 595);
  const ly = clamp(s.y + dy, 395, 1210);
  pointer.style.opacity = 1;
  pRing.setAttribute('cx', s.x);
  pRing.setAttribute('cy', s.y);
  pRing.setAttribute('r', ringR);
  pDot.setAttribute('cx', s.x);
  pDot.setAttribute('cy', s.y);
  pDot.setAttribute('r', 8);
  pLine.setAttribute('x1', s.x);
  pLine.setAttribute('y1', s.y);
  pLine.setAttribute('x2', lx);
  pLine.setAttribute('y2', ly);
  partTagEn.textContent = label;
  partTag.style.left = `${lx}px`;
  partTag.style.top = `${ly}px`;
  partTag.style.opacity = 1;
}

function hidePointer() {
  pointer.style.opacity = 0;
  partTag.style.opacity = 0;
}

function setStat(text, isFail, popT, t) {
  bigStat.classList.toggle('fail', isFail);
  bigStatNum.textContent = text;
  bigStat.style.opacity = 1;
  const raw = t === 0 ? 1 : chipPop(t, popT, FPS);
  bigStat.style.transform = `scale(${lerp(0.86, 1.0, clamp(raw, 0, 1.04))})`;
}

// ---------- Deterministic World Update ----------
function updateWorld(t) {
  // Only Tractor Fail (6.2-11.4s) & Pascal's Law (11.4-25.5s) are external demo props;
  // EVERY JCB part (Pump, Boom Cylinder, Spool Valve, Stabilizer Ram, Relief Valve) lives INSIDE the JCB 3DX!
  const showTractor = t >= 6.2 && t < 11.4;
  const showPascal = t >= 11.4 && t < 25.5;
  const showJcb = !(showTractor || showPascal);

  tractorRig.group.visible = showTractor;
  pascalRig.group.visible = showPascal;
  jcb.group.visible = showJcb;

  roadside.crowbars.visible = t < 2.9;
  roadside.bedrock.visible = t >= 82.667 && t < 97.2;
  dumpedBoulder.visible = false;
  hitSparks.forEach(s => { s.visible = false; });

  // Reset default crowbar wiggle on Frame 0 struggle
  if (roadside.crowbars.visible) {
    const wiggle = Math.sin(t * 14) * 0.04;
    roadside.crowbars.rotation.z = wiggle;
    roadside.boulder.position.set(1.42, -0.08 + Math.abs(Math.sin(t * 14)) * 0.012, 0);
  } else {
    roadside.boulder.position.set(1.42, -0.08, 0);
  }

  // Beat 1a (0 - 6.2s): Trench struggle -> bucket physically reaches boulder at 3.85s -> scoops & lifts cleanly!
  if (t < 6.2) {
    const kReach = easeInOut(seg(t, 2.9, 3.85));
    const kLift = easeInOut(seg(t, 3.85, 6.0));
    roadside.boulder.visible = t < 3.85;
    carriedBoulder.visible = t >= 3.85;
    const boomAng = t < 3.85 ? lerp(-0.34, -0.24, kReach) : lerp(-0.24, 0.14, kLift);
    const dipAng = t < 3.85 ? lerp(0.12, -0.22, kReach) : lerp(-0.22, 0.08, kLift);
    const buckAng = t < 3.85 ? lerp(0.10, -0.35, kReach) : lerp(-0.35, -0.68, kLift);
    jcb.setPose({
      t,
      boom: boomAng,
      dipper: dipAng,
      bucket: buckAng,
      slew: lerp(0, 0.08, kLift),
      stabilizers: easeOut(seg(t, 2.8, 3.6)),
      cylinderCutaway: 0,
      oilDirection: 1,
    });
  }
  // Beat 1b (6.2 - 11.4s): Green tractor steel cable snaps!
  else if (showTractor) {
    roadside.boulder.visible = false;
    carriedBoulder.visible = false;
    const strain = seg(t, 6.4, 9.5);
    const snap = easeOut(seg(t, 9.5, 11.2));
    tractorRig.update(strain, snap);
  }
  // Beat 2 (11.4 - 25.5s): Air squish (vivid pump bounce!) -> immediate Pascal Hydraulic Oil lift at 16.5s!
  else if (showPascal) {
    roadside.boulder.visible = false;
    carriedBoulder.visible = false;
    const modeAir = t < 16.5;
    const push = modeAir
      ? 0.5 + 0.38 * Math.sin((t - 11.4) * 3.4)
      : easeInOut(seg(t, 16.55, 24.4));
    pascalRig.update(modeAir, clamp(push), t);
  }
  // Beat 3a (25.5 - 33.2s): JCB Front Tire (32 PSI) -> Yellow Hood & Loader Lift-Off -> Inner Gear Pump Closeup!
  else if (t >= 25.5 && t < 33.2) {
    roadside.boulder.visible = true;
    carriedBoulder.visible = false;
    jcb.setPose({
      t,
      boom: -0.30,
      dipper: 0.35,
      bucket: -0.35,
      slew: 0,
      stabilizers: 0,
      hoodOpen: easeInOut(seg(t, 26.2, 27.5)),
      pumpPressure: easeInOut(seg(t, 27.4, 32.4)),
    });
  }
  // Beat 3b (33.2 - 40.6s): Tight Closeup on JCB Boom Hydraulic Cylinder cutaway push & pull!
  else if (t >= 33.2 && t < 40.6) {
    roadside.boulder.visible = true;
    carriedBoulder.visible = false;
    const oilDir = lerp(1, -1, easeInOut(seg(t, 36.75, 37.25)));
    const cycle = t >= 37.0 ? 1 - easeInOut(seg(t, 37.0, 40.2)) : easeInOut(seg(t, 33.5, 36.8));
    jcb.setPose({
      t,
      boom: lerp(-0.30, 0.14, cycle),
      dipper: lerp(0.35, -0.05, cycle),
      bucket: -0.35,
      slew: 0,
      stabilizers: 0,
      hoodOpen: 1 - easeOut(seg(t, 33.2, 33.8)),
      pumpPressure: 1,
      cylinderCutaway: easeOut(seg(t, 33.3, 34.1)) * 0.96,
      oilDirection: oilDir,
    });
  }
  // Beat 4a (40.6 - 46.8s): Uncontrolled flailing JCB arms!
  else if (t >= 40.6 && t < 46.8) {
    roadside.boulder.visible = true;
    carriedBoulder.visible = false;
    const dt = t - 40.6;
    jcb.setPose({
      t,
      boom: -0.10 + Math.sin(dt * 5.2) * 0.32,
      dipper: 0.15 + Math.cos(dt * 6.8) * 0.45,
      bucket: -0.35 + Math.sin(dt * 8.1) * 0.55,
      slew: Math.sin(dt * 3.4) * 0.28,
      stabilizers: 0,
      cylinderCutaway: 0,
      overpressure: 0.35 + 0.35 * Math.sin(dt * 12),
    });
  }
  // Beat 4b (46.8 - 57.733s): Yellow Under-Cab Console lifts off -> Inner Spool Valve + Linked Joystick Closeup!
  else if (t >= 46.8 && t < 57.733) {
    roadside.boulder.visible = true;
    carriedBoulder.visible = false;
    // Smooth continuous spool shift across Boom (0) -> Dipper (1) -> Bucket (2)
    const p01 = easeInOut(seg(t, 50.2, 50.7));
    const p12 = easeInOut(seg(t, 53.8, 54.3));
    const spoolPort = p01 + p12;
    jcb.setPose({
      t,
      boom: lerp(-0.28, -0.12, p01),
      dipper: lerp(0.36, 0.15, p12),
      bucket: -0.25,
      slew: 0,
      stabilizers: 0,
      spoolOpen: easeInOut(seg(t, 47.0, 48.0)),
      spoolPort,
    });
  }
  // Beat 5 (57.733 - 68.567s): Boom -> Dipper -> Bucket Climax lifting 5-ton boulder
  else if (t >= 57.733 && t < 68.567) {
    roadside.boulder.visible = false;
    carriedBoulder.visible = true;
    const k1 = easeInOut(seg(t, 57.733, 60.8));
    const k2 = easeInOut(seg(t, 60.8, 63.4));
    const k3 = easeInOut(seg(t, 63.4, 67.8));
    jcb.setPose({
      t,
      boom: lerp(-0.28, 0.08, k1) + Math.sin((t - 63) * 0.6) * 0.02,
      dipper: lerp(0.36, 0.06, k2),
      bucket: lerp(-0.18, -0.62, k3),
      slew: lerp(0.0, 0.08, k3),
      stabilizers: easeOut(seg(t, 57.733, 58.6)),
      spoolOpen: 1 - easeOut(seg(t, 57.733, 58.3)),
      spoolPort: 2,
      cylinderCutaway: 0.96,
      oilDirection: 1,
    });
  }
  // Beat 6 (68.567 - 82.667s): Backward tip (wide) -> Closeup on Stabilizer outer cover lift-off & inner hydraulic ram!
  else if (t >= 68.567 && t < 82.667) {
    roadside.boulder.visible = false;
    carriedBoulder.visible = true;
    const tipIn = easeOut(seg(t, 68.7, 71.2));
    const tipWobble = Math.sin(seg(t, 71.2, 74.2) * Math.PI * 2) * 0.018 * (t < 74.2 ? 1 : 0);
    const stabK = easeInOut(seg(t, 74.6, 78.2));
    const tipAmt = t < 74.2
      ? -0.145 * tipIn + tipWobble
      : lerp(-0.145, 0.0, easeOut(seg(t, 74.6, 77.0)));
    jcb.setPose({
      t,
      boom: -0.05,
      dipper: 0.12,
      bucket: -0.60,
      slew: 0.04,
      stabilizers: t < 74.6 ? 0 : stabK,
      stabCutaway: easeInOut(seg(t, 74.4, 75.4)),
      tilt: tipAmt,
      cylinderCutaway: 0,
      overpressure: t < 74.6 ? 0.55 : lerp(0.55, 0, seg(t, 74.6, 75.8)),
    });
  }
  // Beat 7a (82.667 - 88.2s): Bucket teeth physically bite solid grey bedrock inside trench -> sparks + red hoses!
  else if (t >= 82.667 && t < 88.2) {
    roadside.boulder.visible = false;
    carriedBoulder.visible = false;
    const kStrike = easeInOut(seg(t, 82.8, 84.3));
    const shake = t > 84.3 ? Math.sin((t - 84.3) * 32) * 0.018 : 0;
    const pulse = t > 84.3 ? 0.55 + 0.45 * Math.sin((t - 84.3) * 18) : 0;
    jcb.setPose({
      t,
      boom: lerp(-0.08, -0.24, kStrike) + shake,
      dipper: lerp(0.10, -0.26, kStrike) - shake,
      bucket: lerp(0.05, -0.22, kStrike),
      slew: 0,
      stabilizers: 1.0,
      stabCutaway: 1 - easeOut(seg(t, 82.667, 83.2)),
      cylinderCutaway: 0.96,
      overpressure: pulse,
    });
    if (t >= 84.3) {
      const spK = ((t - 84.3) * 1.6) % 1;
      const tipW = jcb.bucketBody.getWorldPosition(v3(0, 0, 0));
      hitSparks.forEach(s => {
        s.visible = spK < 0.72;
        s.position.copy(tipW).add(v3(0.30, -0.30, 0)).addScaledVector(s.userData.dir, spK * 1.1);
        s.scale.setScalar(Math.max(0.01, 1 - spK * 1.25));
      });
    }
  }
  // Beat 7b (88.2 - 97.2s): Side Hydraulic Tank Door lifts off -> Inner Relief Valve + Cutaway Oil Tank Closeup!
  else if (t >= 88.2 && t < 97.2) {
    roadside.boulder.visible = false;
    carriedBoulder.visible = false;
    const openAmt = easeOut(seg(t, 90.8, 92.1));
    const streamFront = easeOut(seg(t, 90.85, 91.55));
    jcb.setPose({
      t,
      boom: -0.24,
      dipper: -0.26,
      bucket: -0.22,
      slew: 0,
      stabilizers: 1.0,
      cylinderCutaway: 0,
      overpressure: lerp(0.85, 0, openAmt),
      reliefOpen: easeInOut(seg(t, 88.4, 89.4)),
      reliefValveOpen: openAmt,
      reliefStreamFront: streamFront,
    });
  }
  // Beat 8 (97.2 - 106.0s): Golden-hour hero orbit + real parabolic gravity boulder drop from exact bucket position!
  else {
    roadside.boulder.visible = false;
    const dumpT = 101.4;
    const kSwing = easeInOut(seg(t, 97.2, 101.4));
    const kDump = easeInOut(seg(t, 101.4, 102.6));
    const poseAt = (ks, kd) => ({
      t,
      boom: lerp(0.06, -0.04, ks),
      dipper: lerp(0.08, 0.18, ks),
      bucket: lerp(-0.62, 0.35, kd),
      slew: lerp(0.06, -0.48, ks),
      stabilizers: 1.0,
      cylinderCutaway: 0,
      reliefOpen: 1 - easeOut(seg(t, 97.2, 97.8)),
      reliefValveOpen: 0,
    });
    if (t < dumpT) {
      carriedBoulder.visible = true;
      dumpedBoulder.visible = false;
      jcb.setPose(poseAt(kSwing, 0));
    } else {
      // Compute exact world release coordinates at dumpT first so boulder falls smoothly from bucket with zero teleport!
      jcb.setPose(poseAt(1, 0));
      const releasePos = jcb.boulderMount.getWorldPosition(v3(0, 0, 0));
      jcb.setPose(poseAt(1, kDump));
      carriedBoulder.visible = false;
      dumpedBoulder.visible = true;
      const dtFall = t - dumpT;
      const yFall = Math.max(0.36, releasePos.y - 0.5 * 9.2 * dtFall * dtFall);
      const xDrift = releasePos.x + Math.min(0.45, dtFall * 0.48);
      dumpedBoulder.position.set(xDrift, yFall, releasePos.z + Math.min(0.35, dtFall * 0.35));
    }
  }
}

// ---------- HUD, Pointers, Outlines & Flash ----------
function updateHudAndOutline(t) {
  // Upper-third hook title (first 3.0s only)
  hookTitle.style.opacity = t < 2.9 ? 1 : 0;

  // Pure numeric payoff chips only (no problem text pills — red 3D pulses signal failures per checklist #22!)
  bigStat.style.opacity = 0;
  if (t < 2.9) setStat('10 பேர்', true, 0.0, t);
  else if (t < 6.2) setStat('3,850 PSI', false, 2.9, t);
  else if (t >= 17.5 && t < 25.5) setStat('1× → 100×', false, 17.5, t);
  else if (t >= 26.0 && t < 29.2) setStat('32 PSI', false, 26.0, t);
  else if (t >= 29.2 && t < 33.2) setStat('3,850 PSI · 110×', false, 29.2, t);
  else if (t >= 58.2 && t < 68.567) setStat('3,850 PSI · 6 டன்', false, 58.2, t);
  else if (t >= 84.4 && t < 90.8) setStat('3,850+ PSI', true, 84.4, t);

  // Part pointer tags + single OutlinePass target per active part
  hidePointer();
  let outlineObjs = [];

  if (t >= 19.5 && t < 25.3) {
    // Point directly onto the amber connecting pipe (local y = 0.44), lifting pill well above pipe & captions!
    const wp = pascalRig.group.localToWorld(v3(-0.10, 0.44, 0.08));
    pointAt(wp, 'Hydraulic Oil', 44, 40, -320);
    outlineObjs = [pascalRig.connPipe];
  } else if (t >= 28.6 && t < 33.0) {
    const wp = jcb.pumpGroup.getWorldPosition(v3(0, 0, 0));
    pointAt(wp, 'Hydraulic Pump', 52, -80, -290);
    outlineObjs = [jcb.pumpGroup];
  } else if (t >= 34.2 && t < 40.4) {
    const wp = v3(0, 0.40, 0).applyMatrix4(jcb.boomCyl.group.matrixWorld);
    pointAt(wp, 'Hydraulic Cylinder', 48, 80, -260);
    outlineObjs = [jcb.boomCyl.group];
  } else if (t >= 48.6 && t < 57.5) {
    const wp = jcb.spoolRod.getWorldPosition(v3(0, 0, 0));
    pointAt(wp, 'Spool Valve', 50, 60, -290);
    outlineObjs = [jcb.spoolRod];
  } else if (t >= 58.2 && t < 60.8) {
    const wp = v3(0, 0.42, 0).applyMatrix4(jcb.boomCyl.group.matrixWorld);
    pointAt(wp, 'Boom', 44, 120, -210);
    outlineObjs = [jcb.boomArm];
  } else if (t >= 60.8 && t < 63.4) {
    const wp = jcb.dipperStick.getWorldPosition(v3(0, 0, 0));
    pointAt(wp, 'Dipper', 44, -220, -200);
    outlineObjs = [jcb.dipperStick];
  } else if (t >= 63.4 && t < 68.3) {
    const wp = jcb.bucketBody.getWorldPosition(v3(0, 0, 0));
    pointAt(wp, 'Bucket', 46, -240, -220);
    outlineObjs = [jcb.bucketBody];
  } else if (t >= 75.5 && t < 82.4) {
    const wp = jcb.stabR.inner.getWorldPosition(v3(0, -0.25, 0));
    pointAt(wp, 'Stabilizer Legs', 50, -60, -290);
    outlineObjs = [jcb.stabR.outer];
  } else if (t >= 91.2 && t < 97.0) {
    const wp = jcb.reliefPoppet.getWorldPosition(v3(0, 0, 0));
    pointAt(wp, 'Relief Valve', 50, 80, -290);
    outlineObjs = [jcb.reliefPoppet, jcb.reliefSpring];
  }

  outline.selectedObjects = outlineObjs;
  outline.enabled = outlineObjs.length > 0;

  // One-word captions centered inside safe zone at y = 1405 (clamped >= 0.88 scale so never tiny mid-pop!)
  let active = null;
  for (const w of WORDS) {
    if (t >= w[0] && t < w[1]) { active = w; break; }
  }
  if (active) {
    capWord.textContent = active[2];
    capWord.style.opacity = 1;
    const rawPop = t === 0 ? 1 : chipPop(t, active[0], FPS);
    capWord.style.transform = `scale(${lerp(0.88, 1.0, clamp(rawPop, 0, 1.05))})`;
  } else {
    capWord.textContent = '';
    capWord.style.opacity = 0;
  }

  // White transition flashes at major reveals
  let flashOp = 0;
  for (const ft of FLASHES) {
    if (t >= ft && t < ft + 0.25) flashOp = 0.82 * (1 - (t - ft) / 0.25);
  }
  whiteEl.style.opacity = flashOp;

  // End subscribe pill + ringing bell (last 2.5 s, clear of handles & captions)
  const subOn = t >= 103.5;
  subEl.style.opacity = subOn ? 1 : 0;
  if (subOn) {
    const press = t >= 104.3 && t < 104.45 ? 0.9 : 1;
    const done = t >= 104.4;
    subEl.style.transform = `translate(-50%,-50%) scale(${chipPop(t, 103.5, FPS) * press})`;
    subBtn.textContent = done ? 'SUBSCRIBED' : 'SUBSCRIBE';
    subBtn.classList.toggle('done', done);
    const ringDeg = done ? Math.sin((t - 104.4) * 30) * 22 * Math.exp(-(t - 104.4) * 2.2) : 0;
    bellEl.style.transform = `rotate(${ringDeg}deg)`;
  }
}

function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const cPrev = camAt(Math.max(0, t - F));
  const c = camAt(t);

  // Subtle camera motion blur on whips
  applyCam(cPrev);
  const centre = c.tgt.clone().project(camera);
  applyCam(c);
  const vel = new THREE.Vector2(centre.x * 0.5, centre.y * 0.5).multiplyScalar(0.85);
  if (vel.length() > 0.10) vel.setLength(0.10);
  mblur.uniforms.uVel.value.copy(vel.length() < 0.002 ? vel.set(0, 0) : vel);
  bokeh.uniforms.focus.value = c.pos.distanceTo(c.tgt);

  updateWorld(t);
  scene.updateMatrixWorld(true);
  updateHudAndOutline(t);
  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION;
window.FPS = FPS;
window.gpuInfo = gpuInfo;
window.debugPick = (x, y, t) => {
  if (t !== undefined) renderAt(t);
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1), camera);
  return rc.intersectObjects(scene.children, true).slice(0, 4).map(h => ({
    d: +h.distance.toFixed(3),
    name: h.object.name || h.object.type,
  }));
};

renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
