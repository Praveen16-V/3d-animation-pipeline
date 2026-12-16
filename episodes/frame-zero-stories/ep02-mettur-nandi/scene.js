// Ep 2 · நந்தி (Mettur Nandi) — FULL ANIMATION, provisional timing.
// Beats follow the approved script (out/frame-zero-stories/ep02-mettur-nandi/script-sheet.md).
// Caption and shot timing are estimated from the script (~2.55 words/s) until a voice track is built.
import * as THREE from 'three';
import { makeStage } from '/channels/frame-zero-stories/lib/stage.js';
import { seg, mix, easeInOut } from '/channels/frame-zero-stories/lib/core.js';
import { makeSky } from '/channels/frame-zero-stories/lib/sky.js';
import { makeToon, POSES } from '/channels/frame-zero-stories/lib/toon.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 55.0;
const SHOT = 1.67;            // mean shot length (1.2–3.0 s by channel rule)
const FADE_START = 54.73;     // 8-frame fade to black at the end

await Promise.all([
  '800 70px Montserrat',
  '800 70px Catamaran',
  '700 25px Catamaran',
].map(f => document.fonts.load(f, 'நந்தி தண்ணி 1934 120')));

const canvas = document.getElementById('c');
const st = makeStage({ canvas, W, H, fov: 38 });
const { renderer, scene, camera } = st;

const p = st.setPreset('golden');
const sky = makeSky('golden');
sky.setPreset(p);
scene.add(sky.group);

// ---- Materials -------------------------------------------------------------
const matStone = new THREE.MeshStandardMaterial({ color: 0xC9B79A, roughness: 0.95 });
const matStoneDark = new THREE.MeshStandardMaterial({ color: 0xA89677, roughness: 0.95 });
const matEarth = new THREE.MeshStandardMaterial({ color: 0xB98D5C, roughness: 1 });
const matCrack = new THREE.MeshStandardMaterial({ color: 0x6B4A2E, roughness: 1 });
const matWater = new THREE.MeshStandardMaterial({ color: 0x2F5E62, roughness: 0.25, metalness: 0.0 });
const matWood = new THREE.MeshStandardMaterial({ color: 0x7A5A36, roughness: 0.9 });
const matHolo = new THREE.LineBasicMaterial({ color: 0x92F7E6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });

const add = (geo, mat, x, y, z, parent = scene) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
};

// ---- Lakebed, water and shoreline ----------------------------------------------
const earth = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), matEarth);
earth.rotation.x = -Math.PI / 2; earth.receiveShadow = true; scene.add(earth);

// Water covers everything behind the shoreline (z < 0.8). Its height is animated below.
const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 40.8), matWater);
water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, -19.6); water.receiveShadow = true; scene.add(water);

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 28; i++) {
  const crack = add(new THREE.BoxGeometry(0.03, 0.01, 0.8 + rnd() * 1.6), matCrack, (rnd() - 0.5) * 9, 0.012, 1.5 + rnd() * 4);
  crack.rotation.y = rnd() * Math.PI;
}

// Water level keyframes (time s → water height m). Below 0 = dry lakebed.
const LEVEL = [[0, 0.6], [14, 0.6], [22, 3.2], [26, 3.2], [32, -0.6], [46, -0.6], [50, 3.2], [55, 3.2]];
const levelAt = t => {
  for (let i = 0; i < LEVEL.length - 1; i++) {
    const [t0, y0] = LEVEL[i], [t1, y1] = LEVEL[i + 1];
    if (t >= t0 && t <= t1) return mix(y0, y1, easeInOut((t - t0) / (t1 - t0)));
  }
  return LEVEL[LEVEL.length - 1][1];
};

// ---- Nandi on its pedestal ----------------------------------------------------
const nandi = new THREE.Group(); nandi.position.set(-0.6, 0, -3.6); nandi.rotation.y = 0.25; scene.add(nandi);
add(new THREE.BoxGeometry(3.2, 0.5, 2.2), matStoneDark, 0, 0.25, 0, nandi);
add(new THREE.BoxGeometry(2.6, 1.1, 1.4), matStone, 0, 1.05, 0, nandi);
add(new THREE.BoxGeometry(0.95, 0.95, 1.0), matStone, 1.45, 1.55, 0, nandi);
add(new THREE.BoxGeometry(0.6, 0.35, 0.5), matStoneDark, 1.95, 1.4, 0, nandi);
const hornL = add(new THREE.ConeGeometry(0.09, 0.45, 8), matStone, 1.35, 2.15, 0.38, nandi); hornL.rotation.z = -0.5;
const hornR = add(new THREE.ConeGeometry(0.09, 0.45, 8), matStone, 1.35, 2.15, -0.38, nandi); hornR.rotation.z = -0.5;
for (const x of [-0.9, -0.3, 0.3, 0.9]) add(new THREE.BoxGeometry(0.28, 0.9, 0.28), matStone, x, 0.4, 0.5, nandi);
for (const x of [-0.9, -0.3, 0.3, 0.9]) add(new THREE.BoxGeometry(0.28, 0.9, 0.28), matStone, x, 0.4, -0.5, nandi);

// Cyan hologram box around the Nandi for the "why" beat.
const holoBox = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(4.0, 3.2, 2.8)),
  matHolo
);
holoBox.position.set(-0.6, 1.6, -3.6); scene.add(holoBox);

// ---- Temple gopuram behind the Nandi -----------------------------------------
const temple = new THREE.Group(); temple.position.set(-2.4, 0, -7.5); scene.add(temple);
[[3.2, 1.6, 3.0], [2.7, 1.3, 2.5], [2.2, 1.1, 2.0], [1.7, 0.9, 1.5]].reduce((y, [w, h, d]) => {
  add(new THREE.BoxGeometry(w, h, d), matStoneDark, 0, y + h / 2, 0, temple);
  return y + h;
}, 0);

// ---- Coracle (floats on the water) and the villagers --------------------------
const coracle = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matWood);
coracle.scale.set(1, 0.32, 0.8); coracle.castShadow = true; scene.add(coracle);

const hero = makeToon('villager', { seed: 3, height: 1.7 });
hero.group.position.set(0.9, 0, 1.6); scene.add(hero.group);

// Two villagers walk away from the Nandi while the water rises (14–30 s).
const leavers = [
  { t: makeToon('villager_f', { seed: 5, height: 1.6 }), x0: -1.2, z: -1.1, speed: 0.55, phase0: 0.0 },
  { t: makeToon('child', { seed: 9, height: 1.2 }), x0: -0.2, z: -1.8, speed: 0.45, phase0: 0.5 },
];
for (const l of leavers) { scene.add(l.t.group); }

// ---- On-screen pill labels (dark pill, #DAFFEC text, shown in the HUD layer) ---
const pillsEl = document.getElementById('pills');
const pill = document.createElement('div');
Object.assign(pill.style, {
  position: 'absolute', left: '50%', top: '640px', transform: 'translateX(-50%)',
  background: '#2B312C', color: '#DAFFEC', borderRadius: '44px', padding: '18px 40px',
  font: '800 52px Montserrat, Catamaran', whiteSpace: 'nowrap', visibility: 'hidden',
});
pillsEl.appendChild(pill);
const PILLS = [
  [5.0, 14.0, '1934 · மேட்டூர் அணை'],
  [28.0, 32.0, '60 அடி'],
  [36.0, 46.0, '120 அடி · முழு கொள்ளளவு'],
];

// Black fade overlay for the 8-frame end fade.
const fadeEl = document.createElement('div');
Object.assign(fadeEl.style, { position: 'absolute', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none' });
document.getElementById('stage').appendChild(fadeEl);

// ---- Captions: one Tamil word per card, timed to the approved beats -----------
const capWord = document.getElementById('capWord');
const MAX_CAP_WIDTH = 860;
const BEATS = [
  [0.0, 5.0, 'தண்ணி குறைஞ்சா மட்டும் வெளியே வர்ற இந்த நந்தி, ஏன் மத்த நேரமெல்லாம் தண்ணிக்குள்ளயே இருக்கு?'],
  [5.0, 14.0, '1934-ல மேட்டூர் அணை திறக்கப்பட்டுச்சு. அதுக்காக சுத்தி இருந்த சுமார் 26 கிராமங்கள் காலி பண்ணப்பட்டுச்சு.'],
  [14.0, 26.0, 'ஊர் மக்கள் வெளியேறினாங்க. ஆனா அவங்க கும்பிட்ட கோவிலையும், அதோட பெரிய நந்தியையும் அப்படியே விட்டுட்டுப் போனாங்க. தண்ணி மெல்ல ஏறி, எல்லாத்தையும் மூடிடுச்சு.'],
  [26.0, 32.0, 'மழை பொய்க்கும்போது தண்ணி குறையும். அப்போ நந்தி மெல்ல வெளியே தெரியும். இந்த அக்டோபர்ல, தண்ணி 60 அடிக்குக் கீழே போனப்போ, நந்தி முழுசா தெரிஞ்சுச்சு.'],
  [32.0, 36.0, 'நந்தி ரொம்பப் பெரிசு. அதை வேற இடத்துக்கு நகர்த்த முடியல — உள்ளூர் மக்கள் இப்படித்தான் சொல்றாங்க.'],
  [36.0, 46.0, 'ஏன் தெரியுமா? அணையில தண்ணி 120 அடி வரைக்கும் தேங்கும். அதனால, நல்ல மழை பெய்ஞ்சதும், நந்தி பல வருஷம் தண்ணிக்குள்ளயே மறைஞ்சிருக்கும்.'],
  [46.0, 50.0, 'மழை திரும்பி வந்ததும், தண்ணி ஏறி நந்தி மறுபடியும் மூழ்கிடும்.'],
  [50.0, 54.3, 'அதனால, இந்த நந்தி வெளியே வர்றது, ஊரு இருந்த நினைவை நமக்குக் காட்டுற நேரம் மட்டும்தான்.'],
];
// Expand each beat into word cards spread evenly across the beat window.
const WORDS = [];
for (const [a, b, line] of BEATS) {
  const ws = line.split(/\s+/).filter(Boolean);
  const dur = (b - a) / ws.length;
  ws.forEach((w, i) => WORDS.push([a + i * dur, a + (i + 1) * dur - 0.02, w.replace(/[?.,]+$/, '')]));
}

// ---- Camera shots: hard cut every ~1.67 s, each with a different framing ------
const SHOTS = [
  { a: -0.35, d: 9.0, h: 2.2, ty: 1.3 },
  { a: 0.5, d: 5.0, h: 1.2, ty: 1.6 },
  { a: -0.8, d: 6.5, h: 0.7, ty: 1.0 },
  { a: 0.2, d: 12.0, h: 6.0, ty: 1.0 },
  { a: 0.9, d: 4.2, h: 1.6, ty: 2.0 },
  { a: -0.2, d: 7.5, h: 3.5, ty: 1.4 },
];
const NANDI_C = new THREE.Vector3(-0.6, 1.0, -3.6);

let curText = null;
function renderAt(t) {
  t = Math.max(0, Math.min(DURATION - 1e-4, t));

  // Water rises and falls on its keyframes.
  const L = levelAt(t);
  water.position.y = L + 0.02;
  coracle.position.set(1.6, Math.max(0.05, L + 0.02) + 0.02, 0.2);

  hero.group.lookAt(new THREE.Vector3(-0.6, 0, -3.6));
  hero.pose(POSES.stand);
  sky.update(t, camera);

  // Villagers walk off while the water rises; hidden after they leave the frame.
  for (const l of leavers) {
    const walking = t >= 14 && t < 30;
    l.t.group.visible = t >= 0 && t < 30;
    if (walking) {
      const s = (t - 14);
      l.t.group.position.set(l.x0 + l.speed * s, 0, l.z);
      l.t.group.rotation.y = -Math.PI / 2;
      l.t.pose(POSES.walk((s * 1.1 + l.phase0) % 1));
    } else {
      l.t.group.position.set(l.x0, 0, l.z);
      l.t.pose(POSES.stand);
    }
  }

  // Hologram box: visible during the "why" beat, gently pulsing.
  const holoOn = t >= 36 && t < 46;
  matHolo.opacity = holoOn ? 0.55 + 0.25 * Math.sin(t * 6) : 0;

  // Hard-cut camera shots.
  const si = Math.floor(t / SHOT);
  const S = SHOTS[si % SHOTS.length];
  const k = (t - si * SHOT) / SHOT;
  const d = S.d * (1 - 0.08 * k);
  st.aim(
    new THREE.Vector3(NANDI_C.x + Math.sin(S.a) * d, S.h, NANDI_C.z + Math.cos(S.a) * d),
    new THREE.Vector3(NANDI_C.x, S.ty, NANDI_C.z)
  );
  st.setDOF({ focus: camera.position.distanceTo(NANDI_C), aperture: 0.00018, maxblur: 0.004 });

  // Pill labels.
  const pl = PILLS.find(([a, b]) => t >= a && t < b);
  if (pl) { pill.style.visibility = 'visible'; pill.textContent = pl[2]; pill.style.top = (pl[0] < 10 ? '260px' : '640px'); }
  else pill.style.visibility = 'hidden';

  // Captions.
  const active = WORDS.find(w => t >= w[0] && t < w[1]);
  if (active) {
    capWord.style.visibility = 'visible';
    if (active[2] !== curText) {
      curText = active[2];
      capWord.textContent = curText;
      capWord.style.fontSize = '70px';
      const w = capWord.scrollWidth;
      if (w > MAX_CAP_WIDTH) capWord.style.fontSize = Math.max(60, 70 * MAX_CAP_WIDTH / w).toFixed(1) + 'px';
    }
    const pop = seg(t, active[0], active[0] + 0.085);
    capWord.style.transform = `scale(${(1.1 - 0.1 * pop).toFixed(4)})`;
  } else {
    capWord.style.visibility = 'hidden';
    curText = null;
  }

  // End fade to black over the last 8 frames.
  fadeEl.style.opacity = String(Math.max(0, Math.min(1, (t - FADE_START) / (DURATION - FADE_START))));

  st.render(t);
}

const gl = renderer.getContext();
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
window.gpuInfo = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'webgl';
window.renderAt = renderAt;
window.DURATION = DURATION;
window.FPS = FPS;

st.fitShadow(new THREE.Vector3(0, 1.2, -1), 6);
renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
