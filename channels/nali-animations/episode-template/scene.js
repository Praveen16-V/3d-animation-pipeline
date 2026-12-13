// Nali Animations starter: a 5-second deterministic scene on the shared engine.
// Replace the props with the episode's real set and characters. Captions are 1-2 words, hard-swapped on the word.
import * as THREE from 'three';
import {
  clamp,
  lerp,
  easeInOut,
  createFxTracker,
  setupStage,
  setupGoldenHourLights,
  setupComposer,
} from '/engine/look.js';
import { MAT, box, mergeStatic } from '/engine/materials.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 5;
const fxTracker = createFxTracker();

const { renderer, scene, camera, gpuInfo } = setupStage({
  width: W,
  height: H,
  exposure: 0.78,
});
setupGoldenHourLights(scene);

// Sunlit floor and backdrop
const floor = box(8, 0.04, 8, MAT.paint('#cbbba4', 0.85, 0));
floor.position.y = -0.02;
floor.receiveShadow = true;
scene.add(floor);

const wall = box(8, 3.5, 0.06, MAT.paint('#e2d9c8', 0.9, 0));
wall.position.set(0, 1.75, -1.4);
wall.receiveShadow = true;
scene.add(wall);

// Placeholder props: a small hero object with one accent colour
const props = new THREE.Group();
const hero = box(0.5, 0.5, 0.5, MAT.paint('#2f7fa8', 0.7, 0));
hero.position.set(0, 0.25, 0);
const crate = box(0.4, 0.3, 0.4, MAT.paint('#b9854f', 0.8, 0));
crate.position.set(-0.7, 0.15, -0.3);
const crate2 = box(0.3, 0.55, 0.3, MAT.paint('#8c8f94', 0.7, 0));
crate2.position.set(0.75, 0.275, -0.4);
for (const m of [hero, crate, crate2]) {
  m.castShadow = true;
  m.receiveShadow = true;
  props.add(m);
}
scene.add(props);
fxTracker.collectFrom(props);
mergeStatic(props);

const { composer, bokeh, outline } = setupComposer({
  renderer,
  scene,
  camera,
  width: W,
  height: H,
  fxTracker,
});
outline.enabled = false; // Nali machines carry no outline; characters get their own ink line

const capWord = document.getElementById('capWord');
const WORDS = [
  [0.0, 1.6, 'Nali'],
  [1.6, 3.3, 'Starter'],
  [3.3, 5.0, 'Scene'],
];

const target = new THREE.Vector3(0, 0.3, 0);

function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const k = easeInOut(t / DURATION);
  const angle = lerp(-0.55, 0.85, k);
  const dist = lerp(2.4, 1.9, k);
  camera.position.set(Math.sin(angle) * dist, lerp(1.1, 0.8, k), Math.cos(angle) * dist);
  camera.lookAt(target);
  bokeh.uniforms.focus.value = camera.position.distanceTo(target);

  let active = null;
  for (const w of WORDS) {
    if (t >= w[0] && t < w[1]) active = w;
  }
  if (active) {
    capWord.textContent = active[2];
    capWord.style.opacity = 1;
  } else {
    capWord.textContent = '';
    capWord.style.opacity = 0;
  }

  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION;
window.FPS = FPS;
window.gpuInfo = gpuInfo;

renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
