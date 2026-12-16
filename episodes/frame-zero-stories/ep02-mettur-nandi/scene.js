// Ep 2 · நந்தி (Mettur Nandi) — Gate A LOOK TEST, not final animation.
// Sparse set: dry cracked lakebed, waterline, Nandi on pedestal, temple tower, coracle, one villager.
// Timing and captions are placeholders until the script and voice are approved.
import * as THREE from 'three';
import { makeStage } from '/channels/frame-zero-stories/lib/stage.js';
import { seg, mix, easeInOut } from '/channels/frame-zero-stories/lib/core.js';
import { makeSky } from '/channels/frame-zero-stories/lib/sky.js';
import { makeToon, POSES } from '/channels/frame-zero-stories/lib/toon.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 6;

await Promise.all([
  '800 70px Montserrat',
  '800 70px Catamaran',
  '700 25px Catamaran',
].map(f => document.fonts.load(f, 'நந்தி தண்ணி 1934')));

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

const add = (geo, mat, x, y, z, parent = scene) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
};

// ---- Dry lakebed (cracked) and waterline --------------------------------------
const earth = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), matEarth);
earth.rotation.x = -Math.PI / 2; earth.receiveShadow = true; scene.add(earth);

// Water sits behind the Nandi, to the right: a flat dark sheet with a sloping shore.
const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), matWater);
water.rotation.x = -Math.PI / 2; water.position.set(0, 0.02, -9); water.receiveShadow = true; scene.add(water);

// Cracks: thin dark strips scattered across the dry bed.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 28; i++) {
  const len = 0.8 + rnd() * 1.6;
  const crack = add(new THREE.BoxGeometry(0.03, 0.01, len), matCrack, (rnd() - 0.5) * 9, 0.012, (rnd() - 0.5) * 6);
  crack.rotation.y = rnd() * Math.PI;
}

// ---- Nandi on its pedestal ----------------------------------------------------
const nandi = new THREE.Group(); nandi.position.set(-0.6, 0, -3.6); nandi.rotation.y = 0.25; scene.add(nandi);
add(new THREE.BoxGeometry(3.2, 0.5, 2.2), matStoneDark, 0, 0.25, 0, nandi);       // pedestal
add(new THREE.BoxGeometry(2.6, 1.1, 1.4), matStone, 0, 1.05, 0, nandi);           // body
add(new THREE.BoxGeometry(0.95, 0.95, 1.0), matStone, 1.45, 1.55, 0, nandi);      // head/neck block
add(new THREE.BoxGeometry(0.6, 0.35, 0.5), matStoneDark, 1.95, 1.4, 0, nandi);    // snout
const hornL = add(new THREE.ConeGeometry(0.09, 0.45, 8), matStone, 1.35, 2.15, 0.38, nandi); hornL.rotation.z = -0.5;
const hornR = add(new THREE.ConeGeometry(0.09, 0.45, 8), matStone, 1.35, 2.15, -0.38, nandi); hornR.rotation.z = -0.5;
for (const x of [-0.9, -0.3, 0.3, 0.9]) add(new THREE.BoxGeometry(0.28, 0.9, 0.28), matStone, x, 0.4, 0.5, nandi); // legs
for (const x of [-0.9, -0.3, 0.3, 0.9]) add(new THREE.BoxGeometry(0.28, 0.9, 0.28), matStone, x, 0.4, -0.5, nandi);

// ---- Temple gopuram (tapered tiers) behind the Nandi ---------------------------
const temple = new THREE.Group(); temple.position.set(-2.4, 0, -7.5); scene.add(temple);
[[3.2, 1.6, 3.0], [2.7, 1.3, 2.5], [2.2, 1.1, 2.0], [1.7, 0.9, 1.5]].reduce((y, [w, h, d]) => {
  add(new THREE.BoxGeometry(w, h, d), matStoneDark, 0, y + h / 2, 0, temple);
  return y + h;
}, 0);

// ---- Coracle at the waterline and a villager -----------------------------------
const coracle = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matWood);
coracle.scale.set(1, 0.32, 0.8); coracle.position.set(1.6, 0.05, 0.2); coracle.castShadow = true; scene.add(coracle);

const hero = makeToon('villager', { seed: 3, height: 1.7 });
hero.group.position.set(0.9, 0, 1.6);
hero.group.rotation.y = -0.6;
scene.add(hero.group);

st.fitShadow(new THREE.Vector3(0, 1.2, -1), 6);

// ---- Captions (placeholder words from the hook; retimed after voice approval) -----
const capWord = document.getElementById('capWord');
const MAX_CAP_WIDTH = 860;
const WORDS = [
  [0.0, 1.6, 'நந்தி'],
  [1.6, 3.2, 'தண்ணி'],
  [3.2, 6.0, 'குறைஞ்சா'],
];

const target = new THREE.Vector3(0, 1.3, -2.5);
let curText = null;

function renderAt(t) {
  t = Math.max(0, Math.min(DURATION - 1e-4, t));
  const k = easeInOut(t / DURATION);

  hero.pose(POSES.stand);
  sky.update(t, camera);

  // Slow orbit and push-in so the set reads as a live camera, not a still.
  const angle = mix(-0.35, 0.35, k);
  const dist = mix(9.0, 7.4, k);
  st.aim(
    new THREE.Vector3(Math.sin(angle) * dist, mix(2.2, 1.9, k), -2.5 + Math.cos(angle) * dist),
    target
  );
  st.setDOF({ focus: camera.position.distanceTo(target), aperture: 0.00018, maxblur: 0.004 });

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

  st.render(t);
}

const gl = renderer.getContext();
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
window.gpuInfo = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'webgl';
window.renderAt = renderAt;
window.DURATION = DURATION;
window.FPS = FPS;

renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
