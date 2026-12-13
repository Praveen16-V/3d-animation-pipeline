// Episode 30 · The guardrail that turns into a ribbon (Ulagam Arivom 3D, 9:16, 30 fps).
// Gate A build: only the frame-0 and climax stills are under review. Animation timing is a placeholder
// until the Tamil voice is built. Every moving part is a pure function of the head position, so renderAt(t)
// is deterministic.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  clamp,
  lerp,
  easeInOut,
  chipPop,
  setupStage,
  setupGoldenHourLights,
  setupComposer,
  createFxTracker,
} from '/engine/look.js';
import { weather, mergeStatic } from '/engine/materials.js';

const W = 1080, H = 1920, FPS = 30, DURATION = 48;

// ---------- layout constants (metres; no dimension is shown on screen) ----------
const CHUNK = 0.5;          // rail is built in 0.5 m pieces so the part behind the head can be hidden
const RAIL_LEN = 25;
const RAIL_Y = 0.46;        // underside of the W-beam
const POST_SPACING = 1.9;
const HEAD_LEN = 1.2;
const STRIP_Z = 1.0;        // flattened strip lies beside the rail on the camera side
const STRIP_W = 0.31;
const CHUTE_R = 0.7;        // radius of the exit curl that turns the strip away from the car's path
const DOT_U = 6.9;          // rail coordinate of the gold tracking dot (ridge, ahead of the head)
const DOT_CONSUME_HR = DOT_U - 1.0;   // head position at which the dot reaches the throat
const DOT_STRIP_X = DOT_CONSUME_HR + 0.3; // where the dot then sits on the flat strip
const FRAME_CAR_START = 0.6;

// Head position (rear face of the impact plate) against time. Placeholder keys until the voice is timed.
const HEAD_KEYS = [[0, 0.6], [4, 0.9], [9, 1.6], [20, 6.0], [27, 7.2], [38, 9.4], [48, 10.0]];
function headAt(t) {
  for (let i = 0; i < HEAD_KEYS.length - 1; i++) {
    const [t0, v0] = HEAD_KEYS[i], [t1, v1] = HEAD_KEYS[i + 1];
    if (t <= t1) return lerp(v0, v1, easeInOut(clamp((t - t0) / (t1 - t0))));
  }
  return HEAD_KEYS[HEAD_KEYS.length - 1][1];
}

// ---------- stage: golden hour (research/09 and build-lessons.md) ----------
const { renderer, scene, camera, gpuInfo } = setupStage({
  width: W,
  height: H,
  fov: 40,
  near: 0.05,
  far: 90,
  exposure: 0.72,
  bg: '#7f95a9',                    // sky tinted blue, kept mid-tone so frame 0 is not brighter than the climax
  fog: ['#9fb0be', 14, 52],         // sky-tinted haze
  envIntensity: 0.66,
});
const { sun } = setupGoldenHourLights(scene, { shadowMapSize: 4096 });
// Low warm sun (#ffbf80, 3.4) from the camera-left side, aimed at the head and track.
sun.color.set('#ffbf80');
sun.intensity = 3.4;
sun.target.position.set(4.5, 0, -1.0);
sun.position.set(-0.3, 2.9, 3.2);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 30 });
sun.shadow.camera.updateProjectionMatrix();
// Cool blue back fill (#c9d8ff) to lift the shadow side without flattening it.
const backFill = new THREE.DirectionalLight('#c9d8ff', 0.8);
backFill.position.set(-4, 3, -4);
backFill.target.position.set(4.5, 0, 0);
scene.add(backFill, backFill.target);

const fxTracker = createFxTracker();
const { composer, bokeh, outline } = setupComposer({
  renderer,
  scene,
  camera,
  width: W,
  height: H,
  fxTracker,
  gtao: { radius: 0.3, thickness: 0.8, blendIntensity: 0.5, samples: 8 },
  bokeh: { focus: 4, aperture: 0.0002, maxblur: 0.002 },
});
outline.enabled = false;

// ---------- materials (matte Segment Zero finish: roughness >= 0.5, no clear-coat, no grain) ----------
function mat(color, rough, metal = 0, wx = null) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  return wx ? weather(m, wx) : m;
}
const galvanised = mat('#b7bec5', 0.55, 0.45, { mottle: 0.07, top: 0.05, grime: 0.3, grimeH: 0.35 });
galvanised.side = THREE.DoubleSide;
const hazard = mat('#d6a22c', 0.6, 0, { mottle: 0.06, top: 0.04, grime: 0.3, grimeH: 0.3 });
const hazardChip = mat('#6d6a66', 0.7, 0.3);                       // bare steel showing through paint chips
const redPaint = mat('#c8372d', 0.55, 0, { mottle: 0.05, top: 0.06, grime: 0.2, grimeH: 0.4 });
const rubber = mat('#1c1c1e', 0.9);
const rubberRib = mat('#121214', 0.92);
const tyre = mat('#1a1a1a', 0.9);
const rimSilver = mat('#c9ced3', 0.45, 0.6);
const chrome = mat('#dfe3e6', 0.3, 0.8);
const darkSteel = mat('#5b6168', 0.5, 0.6);
const throatDark = mat('#2a2e33', 0.7);
const glass = new THREE.MeshStandardMaterial({ color: '#1f2e3b', roughness: 0.18, metalness: 0.3, transparent: true, opacity: 0.3 });
const headlamp = new THREE.MeshStandardMaterial({ color: '#fff1cf', roughness: 0.3, emissive: '#ffe2a8', emissiveIntensity: 0.5 });
const taillamp = new THREE.MeshStandardMaterial({ color: '#c42e28', roughness: 0.35, emissive: '#7a1510', emissiveIntensity: 0.35 });
const plateWhite = mat('#f2f2ee', 0.7);
const dummyYellow = mat('#e7c21c', 0.8);
const dummyMark = mat('#141414', 0.8);
const asphalt = mat('#8c877e', 0.93, 0, { mottle: 0.12, top: 0.02, grime: 0.12, grimeH: 0.05 });
const dirt = mat('#7d6a50', 0.95, 0, { mottle: 0.14, top: 0.03, grime: 0.3, grimeH: 0.25 });
const verge = mat('#b89c70', 0.95, 0, { mottle: 0.1, top: 0.03, grime: 0.25, grimeH: 0.2 });
const paintWhite = mat('#f0efe9', 0.7);
const steelStrip = mat('#9aa2a9', 0.6, 0.4, { mottle: 0.06, top: 0.03, grime: 0.22, grimeH: 0.2 });
steelStrip.side = THREE.DoubleSide;
const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.35, metalness: 0.2, emissive: '#ffb000', emissiveIntensity: 0.6 });

const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function part(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---------- test track (static: merged into one mesh per material) ----------
const track = new THREE.Group();
scene.add(track);
part(track, boxG(90, 0.04, 14), asphalt, 0, -0.02, 0);
part(track, boxG(90, 0.04, 30), verge, 0, -0.02, 22);
part(track, boxG(90, 0.04, 30), verge, 0, -0.02, -22);
for (const z of [-7.3, 7.3]) part(track, boxG(90, 0.02, 0.9), dirt, 0, -0.012, z); // dirt band at the kerb line
for (const z of [-6.4, 6.4]) part(track, boxG(90, 0.006, 0.14), paintWhite, 0, 0.003, z);
for (let x = -30; x <= 30; x += 4) part(track, boxG(2.0, 0.006, 0.16), paintWhite, x, 0.003, -2.6);
mergeStatic(track);

// ---------- guardrail: W-beam run (zig-zag profile in y-z, extruded along x) ----------
const PROFILE = [[0, 0.0], [0.08, 0.035], [0.155, 0.0], [0.235, 0.035], [0.31, 0.0]];
const N_CHUNKS = Math.round(RAIL_LEN / CHUNK);
const railChunks = [];
for (let i = 0; i < N_CHUNKS; i++) {
  const x0 = i * CHUNK;
  const g = new THREE.Group();
  scene.add(g);
  for (let s = 0; s < PROFILE.length - 1; s++) {
    const [y0, z0] = PROFILE[s], [y1, z1] = PROFILE[s + 1];
    const dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz);
    const m = new THREE.Mesh(boxG(CHUNK, len + 0.01, 0.008), galvanised);
    m.rotation.x = Math.atan2(dz, dy);
    m.position.set(x0 + CHUNK / 2, RAIL_Y + (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  railChunks.push({ g, x0 });
}
// Splice bolts at every 3.81 m joint: two per joint on the front face, with nut heads.
const boltG = new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10);
boltG.rotateX(Math.PI / 2);
const nutG = new THREE.CylinderGeometry(0.02, 0.02, 0.012, 6);
nutG.rotateX(Math.PI / 2);
for (let k = 1; k <= 6; k++) {
  const x = 3.81 * k;
  const chunk = railChunks[Math.floor(x / CHUNK)];
  for (const y of [RAIL_Y + 0.2, RAIL_Y + 0.1]) {
    const b = new THREE.Mesh(boltG, darkSteel);
    b.position.set(x, y, 0.045);
    chunk.g.add(b);
    const n = new THREE.Mesh(nutG, darkSteel);
    n.position.set(x, y, 0.052);
    chunk.g.add(n);
  }
}
// Offset-block bolts and posts: each post group is merged into one mesh; it is shown only ahead of the head.
const posts = [];
for (let k = 0; ; k++) {
  const x = 0.6 + k * POST_SPACING;
  if (x > RAIL_LEN) break;
  const g = new THREE.Group();
  scene.add(g);
  part(g, boxG(0.1, 0.62, 0.12), galvanised, x, 0.31, 0.2);
  part(g, boxG(0.14, 0.22, 0.11), galvanised, x, 0.61, 0.09);
  part(g, boxG(0.12, 0.05, 0.14), darkSteel, x, 0.62, 0.22);
  mergeStatic(g);
  posts.push({ g, x });
}

// ---------- impact head (ET-style): built in local space, moved along x by headAt(t) ----------
const head = new THREE.Group();
scene.add(head);
// Square impact plate with four bolts.
part(head, boxG(0.05, 0.62, 0.62), hazard, -0.025, 0.6, 0);
for (const dy of [0.36, 0.84]) for (const dz of [-0.24, 0.24]) {
  part(head, new THREE.SphereGeometry(0.022, 10, 8), darkSteel, -0.052, dy, dz);
}
// Housing with rounded (chamfer-like) edges.
part(head, new RoundedBoxGeometry(1.2, 0.8, 0.6, 3, 0.05), hazard, 0.6, 0.6, 0);
// Guide channels: a side plate on each side of the rail, with lips top and bottom.
for (const dz of [-0.33, 0.33]) {
  part(head, boxG(1.2, 0.42, 0.04), hazard, 0.6, 0.6, dz);
  for (const dy of [0.2, 1.0]) part(head, boxG(1.2, 0.05, 0.12), hazard, 0.6, dy, dz * 1.04);
  for (const xb of [0.2, 0.6, 1.0]) for (const dy of [0.32, 0.88]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8).rotateX(Math.PI / 2), darkSteel);
    b.position.set(xb, dy, dz * 1.06);
    head.add(b);
  }
}
// Paint chips on the housing where the bare steel shows.
for (const [x, y, z] of [[0.3, 0.9, 0.31], [0.85, 0.35, -0.31], [1.05, 0.7, 0.31], [0.5, 0.52, -0.31], [0.2, 0.7, 0.305]]) {
  part(head, boxG(0.05, 0.03, 0.01), hazardChip, x, y, z);
}
// Extruder throat on the front face, where the rail enters.
part(head, boxG(0.16, 0.3, 0.36), throatDark, 1.12, 0.6, 0);
// Exit lip: a short hazard plate at the throat, so the strip leaves heading sideways.
part(head, boxG(0.12, 0.03, 0.3), hazard, 1.0, 0.45, 0.45);
mergeStatic(head, []);

// Clean exit curl: a quarter arc from the throat side (heading out sideways) to the flat strip (heading back).
// Centre (0.3, 0.3) local, radius CHUTE_R. Height drops from rail level to the ground along the arc.
const CURL = [];
for (let i = 0; i <= 16; i++) {
  const th = (i / 16) * (Math.PI / 2);
  const e = easeInOut(i / 16);
  CURL.push([0.3 + CHUTE_R * Math.cos(th), lerp(RAIL_Y + 0.0, 0.02, e), 0.3 + CHUTE_R * Math.sin(th)]);
}
function ribbonGeometry(points, width) {
  const pos = [];
  const idx = [];
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[2] - a[2];
    const L = Math.hypot(tx, tz) || 1;
    tx /= L;
    tz /= L;
    const nx = -tz * width / 2, nz = tx * width / 2;
    pos.push(p[0] + nx, p[1], p[2] + nz, p[0] - nx, p[1], p[2] - nz);
  });
  for (let i = 0; i < points.length - 1; i++) {
    const a = 2 * i, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const curl = new THREE.Mesh(ribbonGeometry(CURL, STRIP_W), steelStrip);
curl.castShadow = true;
curl.receiveShadow = true;
head.add(curl);

// Flat strip beside the rail: from the tail (x = 0) to the curl. Its length follows the head.
const stripFlat = new THREE.Mesh(new THREE.BoxGeometry(1, 0.006, STRIP_W), steelStrip);
stripFlat.castShadow = true;
stripFlat.receiveShadow = true;
scene.add(stripFlat);

// Gold tracking dot: on the rail ridge until the throat takes it, then on the flat strip.
const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), gold);
scene.add(dot);

// ---------- test car (small Indian-style hatchback, long axis along x, front toward +x) ----------
const car = new THREE.Group();
scene.add(car);
const carStatic = new THREE.Group();   // body, glass and trim: merged once
car.add(carStatic);
part(carStatic, new RoundedBoxGeometry(3.4, 0.55, 1.6, 4, 0.14), redPaint, -1.7, 0.55, 0);   // beveled lower body
part(carStatic, new RoundedBoxGeometry(1.9, 0.5, 1.42, 4, 0.12), redPaint, -1.85, 1.08, 0); // greenhouse body
part(carStatic, boxG(1.92, 0.07, 1.46), redPaint, -1.85, 1.36, 0);                             // roof
part(carStatic, boxG(0.9, 0.44, 1.28), glass, -1.85, 1.08, 0);                                 // side glass band
part(carStatic, boxG(0.14, 0.2, 1.66), rubber, 0.09, 0.34, 0);                                  // front bumper, rubber
part(carStatic, boxG(0.14, 0.2, 1.66), rubber, -3.49, 0.34, 0);                                 // rear bumper
for (let i = 0; i < 5; i++) part(carStatic, boxG(0.02, 0.018, 1.5), rubberRib, 0.17, 0.24 + i * 0.05, 0); // bumper ribs
part(carStatic, boxG(0.04, 0.14, 0.7), rubberRib, 0.03, 0.5, 0);                               // grille
for (const dz of [-0.52, 0.52]) {
  part(carStatic, boxG(0.05, 0.17, 0.36), chrome, 0.02, 0.66, dz);        // lamp chrome ring
  part(carStatic, boxG(0.06, 0.12, 0.3), headlamp, 0.03, 0.66, dz);
  part(carStatic, boxG(0.05, 0.16, 0.26), taillamp, -3.42, 0.72, dz * 1.15);
}
part(carStatic, boxG(0.02, 0.11, 0.46), plateWhite, 0.03, 0.42, 0);                             // number plate
for (const dz of [-0.9, 0.9]) part(carStatic, boxG(0.12, 0.09, 0.08), redPaint, -0.7, 1.0, dz);  // door mirrors
mergeStatic(carStatic);

// Wheel arches (dark rubber rims), tyres with tread ribs, and a rim that carries the spin.
const wheelSpinners = [];
for (const ax of [-0.55, -2.95]) for (const z of [-0.7, 0.7]) {
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24, Math.PI), rubberRib);
  arch.position.set(ax, 0.3, Math.sign(z) * 0.81);
  car.add(arch);
  const g = new THREE.Group();
  g.position.set(ax, 0.3, z);
  car.add(g);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 24).rotateX(Math.PI / 2), tyre);
  t.castShadow = true;
  g.add(t);
  for (const dz of [-0.07, 0, 0.07]) {
    const tread = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 28), rubberRib);
    tread.position.z = dz + Math.sign(z) * 0.0;
    g.add(tread);
  }
  const spin = new THREE.Group();
  g.add(spin);
  spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.205, 20).rotateX(Math.PI / 2), rimSilver));
  for (let h = 0; h < 5; h++) {
    const a = (h / 5) * Math.PI * 2;
    const hole = part(spin, boxG(0.05, 0.05, 0.02), darkSteel, Math.cos(a) * 0.12, Math.sin(a) * 0.12, z > 0 ? 0.105 : -0.105);
    hole.castShadow = false;
  }
  wheelSpinners.push(spin);
}

// Crash-test dummy: dropped at Gate A. It did not read at phone size in either still (hidden by the
// roof and the glass). Revisit with an open door or a clear windscreen if the owner wants it back.

// ---------- captions and end card ----------
const capWord = document.getElementById('capWord');
const sub = document.getElementById('sub');
const CAPS = [[0.0, 1.6, 'மோதுனதும்']];
const SUB_AT = 44;

// Camera keys. pos/look are functions of the head position h so the shot follows the impact.
const CAM_KEYS = [
  { t: 0, pos: h => [h - 0.6, 0.9, 3.4], look: h => [h + 0.2, 0.5, 0.4], up: [0, 1, 0] },
  { t: 6, pos: h => [h - 1.8, 1.8, 6.5], look: h => [h + 0.6, 0.5, 0.5], up: [0, 1, 0] },
  { t: 14, pos: h => [h - 6.0, 1.3, 4.6], look: h => [h - 1.2, 0.5, 0.6], up: [0, 1, 0] },
  { t: 26, pos: h => [h - 4.0, 2.4, 5.5], look: h => [h - 1.0, 0.5, 0.6], up: [0, 1, 0] },
  { t: 34, pos: h => [h - 4.4, 16.5, 0.8], look: h => [h - 4.4, 0, 0.5], up: [1, 0, 0] },
  { t: 41, pos: h => [h - 5.5, 15.0, 3.5], look: h => [h - 2.0, 0, 0.5], up: [1, 0, 0] },
  { t: 48, pos: h => [h - 2.6, 5.0, 8.0], look: h => [h + 1.0, 0.5, 0.3], up: [0, 1, 0] },
];
function cameraAt(t, h) {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1].t) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const k = easeInOut(clamp((t - a.t) / (b.t - a.t)));
  const mix = (fa, fb) => fa.map((v, j) => lerp(v, fb[j], k));
  const pos = mix(a.pos(h), b.pos(h));
  const look = mix(a.look(h), b.look(h));
  const up = mix(a.up, b.up);
  const ul = Math.hypot(up[0], up[1], up[2]) || 1;
  camera.up.set(up[0] / ul, up[1] / ul, up[2] / ul);
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  return camera.position.distanceTo(new THREE.Vector3(look[0], look[1], look[2]));
}

function renderAt(seconds) {
  const t = clamp(seconds, 0, DURATION - 1e-4);
  const hr = headAt(t);

  // Rail and posts exist only ahead of the head; behind it the rail has been turned into strip.
  for (const c of railChunks) c.g.visible = c.x0 >= hr - 1e-6;
  for (const p of posts) p.g.visible = p.x >= hr + HEAD_LEN;

  head.position.set(hr, 0, 0);
  const L = hr + 0.3;   // flat strip ends where the curl starts (local x 0.3)
  stripFlat.scale.set(L, 1, 1);
  stripFlat.position.set(L / 2, 0.02, STRIP_Z);

  // The dot rides the rail until the throat takes it, then sits on the flat strip.
  if (hr < DOT_CONSUME_HR) dot.position.set(DOT_U, RAIL_Y + 0.14, 0.06);
  else dot.position.set(DOT_STRIP_X, 0.035, STRIP_Z);

  // The rubber bumper's face (0.16 m ahead of the body front) rests on the impact plate.
  car.position.set(hr - 0.05 - 0.16, 0, 0);
  const roll = -(hr - FRAME_CAR_START) / 0.3;
  for (const s of wheelSpinners) s.rotation.z = roll;

  const dist = cameraAt(t, hr);
  bokeh.uniforms.focus.value = dist;

  let active = null;
  for (const c of CAPS) if (t >= c[0] && t < c[1]) active = c;
  if (active) {
    capWord.textContent = active[2];
    capWord.style.opacity = 1;
    capWord.style.transform = `scale(${chipPop(t, active[0], FPS)})`;
  } else {
    capWord.textContent = '';
    capWord.style.opacity = 0;
  }

  if (t >= SUB_AT) {
    sub.style.opacity = 1;
    sub.style.transform = `translate(-50%,-50%) scale(${chipPop(t, SUB_AT, FPS)})`;
  } else {
    sub.style.opacity = 0;
    sub.style.transform = 'translate(-50%,-50%) scale(0)';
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
