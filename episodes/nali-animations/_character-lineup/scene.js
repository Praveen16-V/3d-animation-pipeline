// Character test sheet for Nali puppets (not an episode): the cast in a warm cabin-like light, faces on show.
import * as THREE from 'three';
import { setupStage, setupComposer, createFxTracker } from '/engine/look.js';
import { v3 } from '/engine/materials.js';
import { makePuppet } from '/assets/procedural/nali-puppet.js';

const W = 1080, H = 1920;
const fxTracker = createFxTracker();
const { renderer, scene, camera, gpuInfo } = setupStage({ width: W, height: H, exposure: 0.62, bg: '#e9b27a', fog: null, envIntensity: 0.18 });
scene.add(new THREE.HemisphereLight('#ffe2bd', '#4a3c30', 0.45));
const sun = new THREE.DirectionalLight('#ffb36a', 3.2); sun.position.set(-3, 4, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); scene.add(sun);
const fill = new THREE.PointLight('#bcd2ff', 1.2, 8, 1.6); fill.position.set(2, 1.5, 2); scene.add(fill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: '#3d4f6e', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshStandardMaterial({ color: '#ddd2bd', roughness: 0.8 })); wall.position.set(0, 2, -1.2); wall.receiveShadow = true; scene.add(wall);
const CAST = [
  [{ costume: 'engineer', shirt: '#e2552f', accent: '#ffffff', hat: 'hardhat' }, 'smug', 0.85],
  [{ costume: 'hoodie', shirt: '#F6B821', hair: 'spiky', hairColor: '#3a2416' }, 'shock'],
  [{ costume: 'attendant', shirt: '#22406e', accent: '#F6B821', hair: 'bun', hairColor: '#2a1a14', hat: 'attendant' }, 'grin'],
  [{ costume: 'shirt', shirt: '#6fa8dc', hair: 'short', hairColor: '#1d1410', glasses: true }, 'smile'],
  [{ costume: 'shirt', shirt: '#d8392d', hair: 'bun', hairColor: '#5a2e1a' }, 'worry'],
  [{ costume: 'vest', shirt: '#7a4a2a', hair: 'bald', moustache: true, hairColor: '#5a4030' }, 'neutral'],
];
const cast = CAST.map(([o, face, s = 0.72], i) => {
  const p = makePuppet({ ...o, scale: s }); const row = i < 3 ? 0 : 1;
  p.group.position.set(-0.52 + (i % 3) * 0.52 + (row ? 0.26 : 0) - 0.13, 0, row ? 0.55 : 0); p.setFace(face); scene.add(p.group); fxTracker.collectFrom(p.group); return p;
});
const { composer, bokeh, outline } = setupComposer({ renderer, scene, camera, width: W, height: H, fxTracker, bokeh: { aperture: 0.0008, maxblur: 0.003 }, bloom: { strength: 0.0, radius: 0.5, threshold: 0.9 } });
outline.enabled = false;
const DURATION = 4;
function renderAt(t) {
  const close = t >= 2;
  camera.fov = close ? 26 : 36; camera.updateProjectionMatrix();
  if (close) { camera.position.set(0.15, 0.95, 1.9); camera.lookAt(-0.05, 0.85, 0.3); } else { camera.position.set(0, 1.85, 3.5); camera.lookAt(0, 0.55, 0.3); }
  bokeh.uniforms.focus.value = close ? 1.7 : 3.2;
  cast.forEach((p, i) => { p.head.rotation.y = close ? 0.15 : 0; if (i === 1) p.arms([0.9, 0], [-0.9, 0]); if (i === 2) p.arms([0, 0], [1.6, 0]); });
  document.getElementById('capWord').textContent = '';
  composer.render();
}
window.renderAt = renderAt; window.DURATION = DURATION; window.FPS = 30; window.gpuInfo = gpuInfo;
renderer.compile(scene, camera); renderAt(0); window.sceneReady = true;
