import * as THREE from 'three';
import { clamp, easeIn, easeInOut, easeOut, lerp, seg, setupGoldenHourLights, setupStage } from '/engine/look.js';
import { mulberry32, v3 } from '/engine/materials.js';
import { ball, box, makeFighter, matte } from './fighters.js';
import { createGroceries, createLane, drain } from './lane.js';

const episode = await fetch('/episode.json').then(response => response.json());
const { fps: FPS, duration: DURATION } = episode;
const isRender = new URLSearchParams(location.search).has('render');
const { renderer, scene, camera, gpuInfo } = setupStage({
  width: isRender ? episode.width : 540,
  height: isRender ? episode.height : 960,
  fov: 43,
  bg: '#afbbcb',
  fog: ['#adb5c2', 8, 24],
  exposure: 0.84,
  envIntensity: 0.38,
});
const lighting = setupGoldenHourLights(scene, { shadowMapSize: 1536 });
lighting.hemi.intensity = 1.45;
lighting.sun.intensity = 2.75;
lighting.rim.intensity = 1.03;
lighting.cool.intensity = 1.0;
Object.assign(lighting.sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5 });
lighting.sun.shadow.camera.updateProjectionMatrix();

createLane(scene);
const hulk = makeFighter(scene, true);
const saitama = makeFighter(scene, false);
const { bag, egg } = createGroceries(scene);
const hook = document.querySelector('#hook');
const lastLine = document.querySelector('#last-line');
const rnd = mulberry32(375);
const tar = matte(0x35353d);
const grit = matte(0x918273);
const grooves = new THREE.Group();
scene.add(grooves);
for (let i = 0; i < 32; i++) {
  const lane = i % 2;
  const x = -0.98 - Math.floor(i / 2) * 0.043;
  const mark = box(grooves, tar, [x, 0.004, (lane ? 0.58 : -0.07) + (rnd() - 0.5) * 0.15],
    [0.03 + rnd() * 0.14, 0.009, 0.018 + rnd() * 0.039], 0.004);
  mark.rotation.y = (rnd() - 0.5) * 0.3;
}
const debris = Array.from({ length: 35 }, (_, i) => ({
  chip: ball(scene, grit, [0, 0, 0], [0.029, 0.018, 0.044]),
  delay: 0.02 * (i % 15),
  origin: v3(-1.19 + (rnd() - 0.5) * 0.50, 0.02, i % 2 ? 0.57 : -0.04),
  velocity: v3(-rnd() * 1.55, 0.42 + rnd() * 1.68, (rnd() - 0.5) * 1.17),
}));

const smooth = (t, a, b) => easeInOut(seg(t, a, b));
const vector = (p) => v3(...p);
const to = (a, b, f) => vector(a).lerp(vector(b), f);
const hand = (point, orientation, mode = 'fist') => ({ point, direction: vector(orientation), mode });
const bump = (t, center, width) => Math.max(0, 1 - Math.abs(t - center) / width);

function hulkPose(t) {
  const recover = smooth(t, 2.24, 3.87);
  const charge = easeIn(seg(t, 4.14, 5.07));
  const release = easeOut(seg(t, 5.43, 6.26));
  const crouch = smooth(t, 9.5, 11.5);
  const relax = smooth(t, 14.3, 15.5);
  const firstHit = easeOut(seg(t, 0, 0.38));
  const giveRoom = smooth(t, 12.34, 13.30);
  const x = -0.63 - 0.15 * firstHit - recover * 1.36 + charge * 1.19 - release * 0.27 - crouch * 0.14 - giveRoom * 0.42;
  const drop = 0.12 + 0.13 * (1 - recover + charge - release) + crouch * (0.71 - relax * 0.17);
  const lean = 0.37 - recover * 0.45 + charge * 0.42 - release * 0.23 + crouch * 0.43 - relax * 0.25;
  const yaw = 1.13 - crouch * 0.46 - recover * 0.09 + charge * 0.12;
  const stance = recover - charge * 0.94;
  const walk = Math.sin(stance * Math.PI * 4) * Math.sin(Math.PI * clamp(stance));
  const friction = easeOut(seg(t, 0.05, 1.96));
  const rear = v3(-1.26 - 0.28 * friction - stance * 1.19 + release * 0.46 - giveRoom * 0.32, 0.136 + Math.max(0, walk) * 0.24, 0.56 - giveRoom * 0.46);
  const front = v3(-0.69 - 0.13 * friction - stance * 1.30 + release * 0.04 - giveRoom * 0.47, 0.136 + Math.max(0, -walk) * 0.22, -0.09 - giveRoom * 0.31);
  const nudge = smooth(t, 11.56, 12.10);
  const pullBack = easeOut(seg(t, 12.20, 12.63));
  const pointer = smooth(t, 14.25, 14.94);
  const nearHand = v3(x + 0.40 * lean, 1.12 - drop + 0.50 * (1 - recover + charge), 0.65);
  nearHand.lerp(v3(-0.092 - nudge * 0.17 - pullBack * 0.68, 0.104 + pullBack * 0.31, 0.625 - giveRoom * 0.22), crouch);
  nearHand.lerp(v3(-0.96, 0.56, 0.34), pointer);
  const farHand = v3(x + 0.43 + 0.29 * charge - release * 0.31, 1.27 - drop + charge * 0.29, -0.37);
  farHand.lerp(v3(-1.02 - giveRoom * 0.5, 0.31, -0.13 - giveRoom * 0.29), crouch);
  return {
    position: v3(x, 0, 0.12 - giveRoom * 0.39), yaw, lean, drop,
    hands: [
      hand(nearHand, t >= 11.25 && t < 13.15 ? [-1, -0.025, 0] : t > 14.45 ? [0.94, -0.60, 0.10] : [0.65, -0.36, 0.32],
        t >= 11.25 && t < 13.15 || t > 14.45 ? 'point' : 'fist'),
      hand(farHand, [0.84, -0.36, 0.09]),
    ],
    feet: [rear, front],
    pitch: 0.06 - lean * 0.48 + smooth(t, 8.5, 9.39) * 0.39,
    glance: -0.14 - 0.65 * smooth(t, 8.8, 9.12) + 0.95 * smooth(t, 9.3, 9.81),
    expression: 0.14 + 0.98 * smooth(t, 8.94, 9.15) - 0.46 * smooth(t, 9.63, 10.34) + 0.34 * pointer,
  };
}

function saitamaPose(t) {
  const palm = smooth(t, 4.77, 5.07) * (1 - smooth(t, 6.02, 6.67));
  const look = smooth(t, 7.81, 8.37);
  const step = smooth(t, 13.00, 13.70);
  const rise = smooth(t, 13.88, 14.90);
  const stance = v3(0.625 - 0.58 * step + 0.13 * rise, 0, 0.23 + 0.16 * step);
  const lean = 0.05 + 0.47 * step - 0.46 * rise;
  const drop = 0.018 + 0.415 * step - 0.26 * rise;
  const boot = to([0.53, 0.111, 0.51], [-0.46, 0.111, 0.80], step);
  boot.y += Math.sin(Math.PI * step) * 0.24;
  const backBoot = v3(0.80 - 0.12 * rise, 0.111, 0.11 + 0.04 * rise);
  const reach = smooth(t, 12.96, 13.49);
  const nearHand = v3(0.83 - 0.23 * step, 0.80 - 0.15 * step, 0.58);
  nearHand.lerp(v3(0.205, 1.50, 0.30), palm);
  nearHand.lerp(v3(-0.792 + 0.53 * rise, 0.053 + 1.04 * rise, 0.64 + 0.12 * rise), reach);
  const bagHand = v3(1.00 - 0.40 * step, 0.91 + 0.21 * bump(t, 5.71, 0.37) - 0.21 * step + 0.12 * rise, 0.31);
  const surprise = smooth(t, 12.80, 13.12) * (1 - smooth(t, 13.79, 14.51));
  return {
    position: stance, yaw: -1.10 + 0.50 * look - 0.25 * step + 0.50 * rise, lean, drop,
    hands: [
      hand(bagHand, t >= 13 ? [0.20, -0.50, 0.45] : [0.04, -0.22, 1], 'hold'),
      hand(nearHand, t >= 12.98 ? [-0.82, 0.08, 0.18] : [-0.85, 0.20, 0.25], palm > 0.1 || reach > 0.06 ? 'open' : 'fist'),
    ],
    feet: [backBoot, boot],
    pitch: -0.04 + 0.49 * look - 0.30 * step - 0.20 * rise + 0.14 * smooth(t, 14.96, 15.37),
    glance: -0.32 - 0.19 * look - 0.22 * surprise + 0.65 * smooth(t, 15.37, 15.68),
    expression: 0.15 + surprise * 0.76 + 0.39 * bump(t, 15.88, 0.33),
    cape: palm * 0.25 + 0.8 * bump(t, 13.57, 0.59),
  };
}

function updateGroceries(t, pose) {
  const launch = 6.57;
  const landed = 7.27;
  const rest = 10.25;
  const touch = 12.10;
  const catchTime = 13.49;
  const swing = Math.sin((t - 5.10) * 10.4) * Math.exp(-2.2 * Math.max(0, t - 5.08)) * smooth(t, 5.0, 5.38);
  bag.position.copy(pose.hands[0].point).add(v3(0.005, -0.045, 0.065));
  bag.rotation.set(-0.22 + swing * 0.42, 0.15 + 0.21 * swing, 0.04 + swing * 0.73 + bump(t, launch, 0.34) * 0.94);
  egg.visible = t >= launch;
  const fall = seg(t, launch, landed);
  const roll = easeOut(seg(t, landed, rest));
  const nudged = seg(t, touch, catchTime);
  if (t < landed) {
    egg.position.set(lerp(1.10, 0.68, fall), lerp(0.73, 0.078, fall * fall) + 0.19 * Math.sin(Math.PI * fall), lerp(0.45, 0.62, fall));
  } else if (t < touch) {
    const bounce = Math.sin(Math.PI * seg(t, landed, 7.60)) * 0.072 + Math.sin(Math.PI * seg(t, 7.60, 7.81)) * 0.025;
    egg.position.set(lerp(0.68, -0.518, roll), 0.079 + bounce, 0.62 + 0.027 * roll);
  } else if (t < catchTime) {
    egg.position.set(lerp(-0.518, -0.876, easeOut(nudged)), 0.079, 0.647);
  } else {
    egg.position.copy(pose.hands[1].point).add(v3(-0.084, 0.046, 0.006));
    egg.position.y -= 0.020 * (1 - easeOut(seg(t, catchTime, catchTime + 0.10)));
  }
  egg.rotation.set(0.18, -0.11, t < catchTime ? 1.3 + fall * 4 + roll * 17 + nudged * 4.3 : -0.82 + 0.54 * smooth(t, 13.72, 14.92));
}

const shots = [
  { at: 0, pos: [0.16, 1.48, 4.78], aim: [-0.05, 1.73, 0.14], fov: 45, drift: [0.09, 0.03, -0.17] },
  { at: 1.42, pos: [-0.29, 0.43, 4.30], aim: [-0.43, 0.42, 0.44], fov: 51, drift: [0.12, 0.02, -0.16] },
  { at: 2.8, pos: [-0.50, 1.62, 7.13], aim: [-0.64, 1.19, 0.04], fov: 52, drift: [0.05, -0.12, -0.22] },
  { at: 5.10, pos: [0.62, 1.49, 3.42], aim: [0.01, 1.32, 0.15], fov: 45, drift: [0.17, -0.22, -0.12] },
  { at: 6.55, pos: [1.30, 0.47, 1.83], aim: [0.74, 0.41, 0.62], fov: 44, trackEgg: true, drift: [0.05, 0.02, -0.04] },
  { at: 8.52, pos: [-0.34, 1.29, 3.83], aim: [-0.56, 1.29, 0.06], fov: 45, drift: [-0.09, -0.44, -0.20] },
  { at: 10.94, pos: [0.29, 0.38, -0.63], aim: [-0.61, 0.115, 0.63], fov: 48, drift: [-0.10, -0.025, 0.02] },
  { at: 13.0, pos: [0.13, 1.25, 5.35], aim: [-0.40, 0.84, 0.27], fov: 50, drift: [0.21, 0.14, -0.28] },
];

function updateCamera(t) {
  const shot = shots.findLast(candidate => t >= candidate.at);
  const end = shots[shots.indexOf(shot) + 1]?.at ?? DURATION;
  const move = seg(t, shot.at, end);
  camera.position.copy(vector(shot.pos)).addScaledVector(vector(shot.drift), move);
  const aim = vector(shot.aim);
  if (shot.trackEgg) {
    const pan = egg.position.x - 0.87;
    camera.position.x += pan;
    aim.x += pan;
    aim.y = clamp(egg.position.y, 0.17, 0.56);
    camera.position.y = 0.37 + egg.position.y * 0.55;
  }
  const recoil = bump(t, 5.10, 0.19) + 0.85 * (1 - easeOut(seg(t, 0, 0.24)));
  camera.position.y += Math.sin(t * 72 + 1.15) * recoil * 0.069;
  camera.position.x += Math.sin(t * 91 + 0.20) * recoil * 0.052;
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(aim);
}

function renderAt(seconds) {
  const t = clamp(seconds, 0, DURATION);
  for (const [i, mark] of grooves.children.entries()) mark.visible = t >= Math.floor(i / 2) * 0.072;
  for (const { chip, delay, origin, velocity } of debris) {
    const time = t - delay;
    const travel = Math.max(0, Math.min(time, velocity.y / 3.0));
    chip.visible = time >= 0;
    chip.position.copy(origin).addScaledVector(velocity, travel);
    chip.position.y = Math.max(0.015, chip.position.y - travel * travel * 3.0);
    chip.rotation.set(travel * 5.0, travel * 3.8, travel * 8.0);
  }
  const sai = saitamaPose(t);
  hulk.pose(t, hulkPose(t));
  saitama.pose(t, sai);
  updateGroceries(t, sai);
  updateCamera(t);
  hook.hidden = t > 2.68;
  lastLine.hidden = t < 15.47;
  renderer.render(scene, camera);
}

renderAt(0);
Object.assign(window, { renderAt, sceneReady: true, FPS, DURATION, gpuInfo });
