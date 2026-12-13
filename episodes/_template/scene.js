// Starter 5-second deterministic scene using shared engine/ and assets/.
import * as THREE from 'three';
import {
  clamp,
  lerp,
  easeInOut,
  chipPop,
  createFxTracker,
  setupStage,
  setupGoldenHourLights,
  setupComposer,
} from '/engine/look.js';
import { MAT, box, mergeStatic } from '/engine/materials.js';
import { makeCompressor } from '/assets/procedural/refrigerator.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 5;
const fxTracker = createFxTracker();

const { renderer, scene, camera, gpuInfo } = setupStage({
  width: W,
  height: H,
  exposure: 0.78,
});
setupGoldenHourLights(scene);

// Simple sunlit floor + backdrop
const floor = box(6, 0.04, 6, MAT.paint('#cbbba4', 0.85, 0));
floor.position.y = -0.02;
floor.receiveShadow = true;
scene.add(floor);

const wall = box(6, 3.5, 0.06, MAT.paint('#e2d9c8', 0.9, 0));
wall.position.set(0, 1.75, -1.1);
wall.receiveShadow = true;
scene.add(wall);

const comp = makeCompressor();
comp.group.position.set(0, 0, 0);
scene.add(comp.group);
fxTracker.collectFrom(comp.group);
mergeStatic(comp.group);

const { composer, bokeh, outline } = setupComposer({
  renderer,
  scene,
  camera,
  width: W,
  height: H,
  fxTracker,
});
outline.selectedObjects = [comp.group];
outline.enabled = true;

const capWord = document.getElementById('capWord');
const WORDS = [
  [0.0, 1.6, 'Starter'],
  [1.6, 3.3, 'Shared'],
  [3.3, 5.0, 'Engine'],
];

const target = new THREE.Vector3(0, 0.14, 0);

function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const k = easeInOut(t / DURATION);
  const angle = lerp(-0.55, 0.85, k);
  const dist = lerp(0.95, 0.78, k);
  camera.position.set(Math.sin(angle) * dist, lerp(0.42, 0.34, k), Math.cos(angle) * dist);
  camera.lookAt(target);
  bokeh.uniforms.focus.value = camera.position.distanceTo(target);

  let active = null;
  for (const w of WORDS) {
    if (t >= w[0] && t < w[1]) active = w;
  }
  if (active) {
    capWord.textContent = active[2];
    capWord.style.opacity = 1;
    capWord.style.transform = `scale(${chipPop(t, active[0], FPS)})`;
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
