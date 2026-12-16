// Starter 5-second deterministic scene for Frame Zero Stories (Segment Zero Tamil style).
// Uses the channel's reusable 3D stage, toon character, sky, and caption helpers.
import * as THREE from 'three';
import { makeStage } from '/channels/frame-zero-stories/lib/stage.js';
import { seg, mix, easeInOut } from '/channels/frame-zero-stories/lib/core.js';
import { makeSky } from '/channels/frame-zero-stories/lib/sky.js';
import { makeToon, POSES } from '/channels/frame-zero-stories/lib/toon.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 5;

await Promise.all([
  '800 70px Montserrat',
  '800 70px Catamaran',
  '700 25px Catamaran',
].map(f => document.fonts.load(f, 'நமக்குத் தெரியாதது 1914')));

const canvas = document.getElementById('c');
const st = makeStage({ canvas, W, H, fov: 38 });
const { renderer, scene, camera } = st;

const p = st.setPreset('golden');
const sky = makeSky('golden');
sky.setPreset(p);
scene.add(sky.group);

// Simple sunlit ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0xC79B68, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Sample toon character
const hero = makeToon({ costume: 'civilian', shirt: 0x3A6B7C, pants: 0x3D3732, face: 'curious' });
scene.add(hero.group);
st.fitShadow(new THREE.Vector3(0, 1, 0), 6);

const capWord = document.getElementById('capWord');
const MAX_CAP_WIDTH = 860;
const WORDS = [
  [0.0, 1.5, 'Frame'],
  [1.5, 3.2, 'Zero'],
  [3.2, 5.0, 'Stories!'],
];

const target = new THREE.Vector3(0, 1.15, 0);
let curText = null;

function renderAt(t) {
  t = Math.max(0, Math.min(DURATION - 1e-4, t));
  const k = easeInOut(t / DURATION);

  POSES.idle(hero, t);
  sky.update(t, camera);

  const angle = mix(-0.45, 0.45, k);
  const dist = mix(4.6, 3.6, k);
  st.aim(
    new THREE.Vector3(Math.sin(angle) * dist, mix(1.55, 1.4, k), Math.cos(angle) * dist),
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
