import * as THREE from 'three';
import { setupStage, setupComposer, createFxTracker, clamp } from '/engine/look.js';
import { makeStreet, makeBus, makeCar } from './assets.js';
import { makeGuides } from './guides.js';
import { createSequence } from './sequence.js';

const timing = await (await fetch('/timing.json')).json();
const duration = timing.duration;
const preview = !new URLSearchParams(location.search).has('render');
const width = preview ? 720 : 1080;
const height = preview ? 1280 : 1920;

const { scene, camera, renderer, gpuInfo } = setupStage({
  width,
  height,
  fov: 36,
  near: 0.12,
  far: 140,
  exposure: 0.74,
  bg: '#c7d5e2',
  fog: ['#d3dce3', 32, 92],
  envIntensity: 0.68,
});

// Build scene objects
const street = makeStreet(scene);
const bus = makeBus(scene);
const car = makeCar(scene);
const guides = makeGuides(scene);

// Golden-hour Chennai lighting (Segment Zero standard: warm low sun + cool blue sky fill + cool rim)
const sun = new THREE.DirectionalLight('#ffbe7d', 2.85);
sun.position.set(16, 17, 14);
sun.target.position.set(-7, 0, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -24, right: 24, top: 24, bottom: -24, near: 2, far: 65,
});
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const hemi = new THREE.HemisphereLight('#b2d0ff', '#8d7c68', 0.88);
const rim = new THREE.DirectionalLight('#c4dcff', 0.82);
rim.position.set(-18, 12, -14);
const xrayKicker = new THREE.DirectionalLight('#6ee0ff', 0);
xrayKicker.position.set(-12, 10, -14);
scene.add(hemi, rim, xrayKicker);

// Episode 28 V2 navy radial gradient background for Beat 4 X-ray interior reveal
const navyCanvas = document.createElement('canvas');
navyCanvas.width = 256;
navyCanvas.height = 512;
const ng = navyCanvas.getContext('2d');
const grad = ng.createRadialGradient(128, 224, 0, 128, 224, 300);
grad.addColorStop(0, '#3a5d76');
grad.addColorStop(0.62, '#1f394e');
grad.addColorStop(1, '#10202c');
ng.fillStyle = grad;
ng.fillRect(0, 0, 256, 512);
const navyTex = new THREE.CanvasTexture(navyCanvas);
navyTex.colorSpace = THREE.SRGBColorSpace;
const daylightBg = scene.background;
const daylightFog = scene.fog;

// Hide transparent road ribbons / geometric arcs from GTAO & Bokeh depth passes
const fxTracker = createFxTracker();
fxTracker.collectFrom(scene);

const { composer, bokeh, mblur, outline } = setupComposer({
  renderer,
  scene,
  camera,
  width,
  height,
  fxTracker,
  gtao: { radius: 0.35, thickness: 0.8, blendIntensity: 0.42, samples: 8 },
  bokeh: { focus: 12, aperture: 0.0002, maxblur: 0.0025 },
  bloom: { strength: 0.14, radius: 0.30, threshold: 0.90 },
});

outline.enabled = false;
outline.visibleEdgeColor.set('#ffbd37');
outline.edgeGlow = 0;
outline.edgeThickness = 1.25;
outline.pulsePeriod = 0;

// Segment Zero warm-highlight / cool-shadow color grade (calibrated to brightness ~0.46, sat ~0.41)
const grade = composer.passes.at(-1).material;
grade.fragmentShader = `
  uniform sampler2D tDiffuse;
  varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    float l = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(l), c, 1.28);
    c *= mix(vec3(.91, .98, 1.09), vec3(1.06, 1.01, .95), smoothstep(.18, .66, l));
    c += vec3(.036, .042, .054) * (1. - smoothstep(.01, .45, l));
    vec2 d = (vUv - .5) * vec2(.5625, 1.);
    gl_FragColor = vec4(c * (1. - .11 * smoothstep(.26, .62, length(d))), 1.);
  }`;
grade.needsUpdate = true;

const draw = createSequence({ camera, bus, car, guides, timing });

function renderAt(seconds) {
  const { dark, focus, blur, part, edgeAlpha } = draw(clamp(seconds, 0, duration));

  street.group.visible = !dark;
  scene.background = dark ? navyTex : daylightBg;
  scene.fog = dark ? null : daylightFog;
  scene.environmentIntensity = dark ? 0.66 : 0.68;
  sun.intensity = dark ? 1.55 : 2.85;
  hemi.intensity = dark ? 0.72 : 0.88;
  xrayKicker.intensity = dark ? 2.45 : 0.0;

  outline.enabled = Boolean(part) && edgeAlpha > 0.01;
  outline.selectedObjects = part ? [part] : [];
  outline.edgeStrength = 2.2 * edgeAlpha;

  bokeh.uniforms.focus.value = focus;
  bokeh.uniforms.aperture.value = dark ? 0.00018 : 0.00012;
  mblur.enabled = blur > 0.0001;
  mblur.uniforms.uVel.value.set(blur * 0.4, blur);

  composer.render();
}

// Raycaster debug helper for inspecting any stray pixels during review
window.debugPick = (nx, ny, t) => {
  renderAt(t);
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1)), camera);
  return rc.intersectObjects(scene.children, true).slice(0, 4).map(h => ({
    dist: +h.distance.toFixed(2),
    point: h.point.toArray().map(v => +v.toFixed(2)),
    name: h.object.name || h.object.geometry?.type,
  }));
};

Object.assign(window, { renderAt, DURATION: duration, FPS: 30, gpuInfo });
renderAt(0);
window.sceneReady = true;
