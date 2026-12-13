// Episode 027 — JCB 3DX Hydraulic Excavator (Gate A: Frame 0 & Climax Stills).
import * as THREE from 'three';
import {
  clamp,
  lerp,
  seg,
  easeInOut,
  chipPop,
  createFxTracker,
  setupStage,
  setupGoldenHourLights,
  setupComposer,
} from '/engine/look.js';
import { mergeStatic } from '/engine/materials.js';
import { makeRoadside, makeJcb3dx, makeBoulder } from './assets.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 106.0;
const CLIMAX_T = 63.0; // Midpoint of Step 4 (Boom, Dipper & Bucket lifting the 5-ton boulder)
const fxTracker = createFxTracker();

const { renderer, scene, camera, gpuInfo } = setupStage({
  width: W,
  height: H,
  fov: 40,
  exposure: 0.72,
  bg: '#dce5ef',
  fog: ['#d9e1ea', 6.5, 19],
});
setupGoldenHourLights(scene);

// Set + JCB 3DX + Liftable Boulder
const roadside = makeRoadside();
scene.add(roadside.root);
mergeStatic(roadside.root, [roadside.boulder, roadside.crowbars]);

const jcb = makeJcb3dx();
// Position JCB facing -X (so rear backhoe arm extends +X right into the roadside trench at x ~ 1.4!)
jcb.group.position.set(-1.35, 0, 0);
scene.add(jcb.group);
fxTracker.collectFrom(jcb.group);

// Second boulder instance mounted in bucket during climax lift (toggled cleanly by phase)
const carriedBoulder = makeBoulder(77);
carriedBoulder.scale.setScalar(0.88);
jcb.boulderMount.add(carriedBoulder);

const { composer, bokeh, outline } = setupComposer({
  renderer,
  scene,
  camera,
  width: W,
  height: H,
  fxTracker,
});

// HUD elements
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
const capWord = $('capWord');

function screenOf(world) {
  const p = world.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H };
}

function pointAt(worldPos, label, ringR = 54, dx = 180, dy = -220) {
  const s = screenOf(worldPos);
  const lx = clamp(s.x + dx, 280, 680);
  const ly = clamp(s.y + dy, 430, 1220);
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

// Gate A camera presets (external angles only, full machine & trench clearly framed)
const CAM_FRAME0 = {
  pos: new THREE.Vector3(3.85, 1.48, 3.65),
  tgt: new THREE.Vector3(0.95, 0.42, 0.0),
  fov: 42,
};
const CAM_CLIMAX = {
  pos: new THREE.Vector3(0.40, 2.35, 8.20),
  tgt: new THREE.Vector3(0.35, 1.08, 0.0),
  fov: 43,
};

function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);

  // Choose Gate A key state (Frame 0 roadside struggle vs Climax lift + cutaway)
  const isClimax = t >= 50.0;

  if (!isClimax) {
    // Frame 0: Crowbars straining against boulder in trench; JCB poised on left/back
    roadside.boulder.visible = true;
    roadside.crowbars.visible = true;
    carriedBoulder.visible = false;

    const push = seg(t, 0, 2.4);
    jcb.setPose({
      boom: -0.25 + push * 0.08,
      dipper: 0.42 - push * 0.1,
      bucket: -0.35,
      slew: 0,
      stabilizers: 0,
      tilt: 0,
      cylinderCutaway: 0,
    });

    // Subtle slow push-in from CAM_FRAME0
    const zoom = 1 - Math.min(0.08, 0.015 * t);
    const off = CAM_FRAME0.pos.clone().sub(CAM_FRAME0.tgt).multiplyScalar(zoom);
    camera.position.copy(CAM_FRAME0.tgt).add(off);
    camera.fov = CAM_FRAME0.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(CAM_FRAME0.tgt);
    camera.updateMatrixWorld();

    outline.enabled = false;
    outline.selectedObjects = [];

    hookTitle.style.opacity = 1;
    bigStat.classList.add('fail');
    bigStatNum.textContent = '10 பேர் ❌';
    bigStat.style.opacity = 1;
    bigStat.style.transform = `scale(${t === 0 ? 1 : chipPop(t, 0.0)})`;
    pointer.style.opacity = 0;
    partTag.style.opacity = 0;

    capWord.textContent = 'பத்து';
    capWord.style.opacity = 1;
    capWord.style.transform = `scale(${t === 0 ? 1 : chipPop(t, 0.0)})`;
  } else {
    // Climax (t = 63s): Stabilizer legs planted lifting rear tires; backhoe arm lifting 5-ton boulder;
    // opaque cover shell lifted off Boom Hydraulic Cylinder exposing brushed steel piston + amber oil!
    roadside.boulder.visible = false;
    roadside.crowbars.visible = false;
    carriedBoulder.visible = true;

    const dt = t - CLIMAX_T;
    jcb.setPose({
      boom: 0.02 + Math.sin(dt * 0.3) * 0.03,
      dipper: 0.10,
      bucket: -0.58,
      slew: 0.06,
      stabilizers: 1.0,
      tilt: 0,
      cylinderCutaway: 0.85,
    });

    const off = CAM_CLIMAX.pos.clone().sub(CAM_CLIMAX.tgt).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.04);
    camera.position.copy(CAM_CLIMAX.tgt).add(off);
    camera.fov = CAM_CLIMAX.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(CAM_CLIMAX.tgt);
    camera.updateMatrixWorld();

    // Highlight Boom Hydraulic Cylinder with OutlinePass + SVG pointer
    outline.selectedObjects = [jcb.boomCyl.group];
    outline.enabled = true;

    const cylMid = new THREE.Vector3(0, 0.42, 0).applyMatrix4(jcb.boomCyl.group.matrixWorld);
    pointAt(cylMid, 'Hydraulic Cylinder', 42, 160, -200);

    hookTitle.style.opacity = 0;
    bigStat.classList.remove('fail');
    bigStatNum.textContent = '3,850 PSI · 6 டன்';
    bigStat.style.opacity = 1;
    bigStat.style.transform = 'scale(1)';

    capWord.textContent = 'Boom';
    capWord.style.opacity = 1;
    capWord.style.transform = 'scale(1)';
  }

  bokeh.uniforms.focus.value = camera.position.distanceTo(isClimax ? CAM_CLIMAX.tgt : CAM_FRAME0.tgt);
  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION;
window.FPS = FPS;
window.gpuInfo = gpuInfo;

renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
