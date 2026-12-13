import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { v3 } from '/engine/materials.js';

const sphere = new THREE.SphereGeometry(1, 26, 18);
const up = v3(0, 1, 0);
const forward = v3(0, 0, 1);

export function matte(color, roughness = 0.78) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

export function mesh(parent, geometry, material, position) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

export function ball(parent, material, position, size) {
  const object = mesh(parent, sphere, material, position);
  object.scale.set(...size);
  return object;
}

export function box(parent, material, position, size, radius = 0.035) {
  return mesh(parent, new RoundedBoxGeometry(...size, 2, radius), material, position);
}

export function aimSegment(object, from, to, width, depth = width) {
  const axis = to.clone().sub(from);
  object.position.copy(from).lerp(to, 0.5);
  object.scale.set(width, axis.length() * 0.57, depth);
  object.quaternion.setFromUnitVectors(up, axis.normalize());
}

function joint(a, b, upper, lower, pole) {
  const dir = b.clone().sub(a);
  const distance = Math.max(0.0001, dir.length());
  dir.divideScalar(distance);
  const along = Math.min(distance * 0.55, (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance));
  const height = Math.sqrt(Math.max(0.001, upper ** 2 - along ** 2));
  const bend = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return a.clone().addScaledVector(dir, along).addScaledVector(bend, height);
}

function limb(parent, upper, lower, tip, thick) {
  return {
    top: ball(parent, upper, [0, 0, 0], [1, 1, 1]),
    bottom: ball(parent, lower, [0, 0, 0], [1, 1, 1]),
    end: new THREE.Group(),
    tip, thick,
  };
}

function poseLimb(limb, start, end, lengths, pole) {
  const bend = joint(start, end, ...lengths, pole);
  aimSegment(limb.top, start, bend, limb.thick, limb.thick * 0.94);
  aimSegment(limb.bottom, bend, end, limb.thick * 0.76);
  limb.end.position.copy(end);
}

function makeCape(parent, material) {
  const columns = 12;
  const rows = 15;
  const coordinates = new Float32Array((columns + 1) * (rows + 1) * 3);
  const faces = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const n = y * (columns + 1) + x;
      faces.push(n, n + columns + 1, n + 1, n + 1, n + columns + 1, n + columns + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3));
  geometry.setIndex(faces);
  const cape = mesh(parent, geometry, material, [0, 0, 0]);
  cape.frustumCulled = false;
  return (t, kick) => {
    let i = 0;
    for (let row = 0; row <= rows; row++) {
      const y = row / rows;
      for (let column = 0; column <= columns; column++) {
        const x = column / columns - 0.5;
        const wave = Math.sin(x * 16 + y * 6 - t * 4);
        coordinates[i++] = x * (0.46 + 0.59 * y);
        coordinates[i++] = 0.30 - 1.09 * y + y * y * (0.10 + kick * 0.33);
        coordinates[i++] = -0.15 - y * (0.15 + kick * 0.58) + wave * (0.008 + 0.068 * y);
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

export function makeFighter(scene, giant) {
  const skin = matte(giant ? 0x648443 : 0xe6ab81);
  const costume = matte(giant ? 0x4b4268 : 0xf5ba38);
  const gloves = giant ? skin : matte(0xad352e);
  const outline = matte(giant ? 0x243228 : 0x37292e);
  const whites = matte(0xfff5dd);
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  root.add(body);
  scene.add(root);
  const width = giant ? 0.52 : 0.28;
  const pelvis = giant ? 1.07 : 0.81;
  const shoulders = giant ? 0.96 : 0.60;

  ball(body, costume, [0, pelvis, 0], [width * 0.80, giant ? 0.27 : 0.17, width * 0.58]);
  ball(body, giant ? skin : costume, [0, pelvis + shoulders * 0.58, 0], [width * 0.91, shoulders * 0.64, width * 0.61]);
  if (giant) {
    for (const side of [-1, 1]) {
      ball(body, skin, [side * 0.25, pelvis + 0.73, 0.17], [0.31, 0.24, 0.18]);
      ball(body, skin, [side * 0.46, pelvis + 0.76, 0], [0.30, 0.32, 0.28]);
    }
  } else {
    const belt = matte(0x252935);
    ball(body, belt, [0, pelvis + 0.09, 0], [width * 0.90, 0.060, 0.18]);
    box(body, matte(0xc7ad67), [0, pelvis + 0.09, 0.174], [0.16, 0.106, 0.046]);
    box(body, belt, [0, pelvis + 0.39, 0.158], [0.032, 0.29, 0.022]);
    for (const side of [-1, 1]) {
      ball(body, belt, [side * 0.18, pelvis + 0.53, 0.14], [0.055, 0.055, 0.032]);
    }
  }
  const cloth = matte(0xeee9d7);
  cloth.side = THREE.DoubleSide;
  const capeAnchor = new THREE.Group();
  capeAnchor.position.y = pelvis + 0.30;
  body.add(capeAnchor);
  const capePose = giant ? null : makeCape(capeAnchor, cloth);

  head.position.set(0, pelvis + shoulders + (giant ? 0.30 : 0.21), 0.015);
  body.add(head);
  const hx = giant ? 0.302 : 0.221;
  const hy = giant ? 0.325 : 0.264;
  const hz = giant ? 0.270 : 0.209;
  ball(head, skin, [0, 0, 0], [hx, hy, hz]);
  ball(head, skin, [0, -hy * 0.38, hz * 0.27], [hx * 0.82, hy * 0.55, hz * 0.75]);
  ball(head, skin, [0, -hy * 0.10, hz * 0.96], [hx * 0.24, hy * 0.21, hz * 0.22]);
  if (giant) {
    mesh(head, new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, 1.19), outline,
      [0, hy * 0.19, -0.028]).scale.set(hx * 1.05, hy * 0.90, hz * 1.03);
    for (let i = 0; i < 6; i++) {
      const tuft = ball(head, outline, [(i - 2.5) * 0.085, 0.204 + Math.sin(i * 1.6) * 0.016, 0.171], [0.071, 0.092, 0.063]);
      tuft.rotation.z = -0.34;
    }
  }
  const eyes = [-1, 1].map(side => {
    ball(head, skin, [side * hx * 0.96, -0.04, -0.025], [0.044, 0.075, 0.047]);
    const x = side * hx * 0.45;
    const y = hy * 0.10;
    const white = ball(head, whites, [x, y, hz * 0.875], [hx * 0.34, hy * 0.17, 0.025]);
    const pupil = ball(head, outline, [x, y, hz * 0.977], [hx * 0.128, hy * 0.12, 0.020]);
    const brow = box(head, outline, [x, y + hy * 0.23, hz * 0.862], [hx * 0.66, giant ? 0.049 : 0.022, 0.032]);
    return { side, x, y, white, pupil, brow };
  });
  const mouth = ball(head, outline, [0, -hy * 0.54, hz * 0.97], [hx * 0.38, 0.014, 0.018]);
  const arms = [-1, 1].map(() => {
    const arm = limb(root, giant ? skin : costume, giant ? skin : costume, gloves, giant ? 0.179 : 0.086);
    root.add(arm.end);
    arm.palm = ball(arm.end, gloves, [0, 0, 0], giant ? [0.14, 0.12, 0.18] : [0.078, 0.088, 0.12]);
    arm.fingers = [-1.5, -0.5, 0.5, 1.5].map(i => {
      const finger = ball(arm.end, gloves, [i * (giant ? 0.059 : 0.031), 0, 0.125], giant ? [0.038, 0.038, 0.088] : [0.021, 0.028, 0.052]);
      return finger;
    });
    ball(arm.end, gloves, [giant ? 0.119 : 0.069, -0.043, 0.05], giant ? [0.071, 0.063, 0.104] : [0.035, 0.04, 0.064]);
    return arm;
  });
  const legs = [-1, 1].map(() => {
    const leg = limb(root, costume, giant ? skin : costume, gloves, giant ? 0.24 : 0.111);
    root.add(leg.end);
    box(leg.end, gloves, [0, -0.047, 0.084], giant ? [0.293, 0.171, 0.53] : [0.174, 0.119, 0.32], 0.06);
    if (!giant) box(leg.end, outline, [0, -0.093, 0.084], [0.172, 0.034, 0.32], 0.015);
    return leg;
  });

  return {
    pose(t, spec) {
      const { position, yaw, lean, drop, hands, feet, expression = 0, pitch = 0, glance = 0, gesture = 0, cape = 0 } = spec;
      body.position.copy(position);
      body.position.y -= drop;
      body.rotation.set(lean, yaw, 0, 'YXZ');
      head.rotation.set(pitch, glance * 0.45, 0);
      for (const eye of eyes) {
        eye.brow.rotation.z = eye.side * ((giant ? 0.33 : 0.09) - expression * 0.29);
        eye.brow.position.y = eye.y + hy * (0.23 + expression * 0.14);
        eye.pupil.position.x = eye.x + glance * hx * 0.20;
        eye.pupil.position.y = eye.y - pitch * hy * 0.11;
        eye.white.scale.y = hy * (0.17 + expression * 0.065);
      }
      mouth.scale.y = 0.014 + (giant ? 0.035 : 0.015) * Math.max(0, expression);
      capePose?.(t, cape);
      body.updateMatrixWorld(true);
      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        const shoulder = body.localToWorld(v3(side * width, pelvis + shoulders * 0.81, 0));
        const hip = body.localToWorld(v3(side * width * 0.52, pelvis, 0));
        const { point, direction, mode } = hands[i];
        const arm = arms[i];
        poseLimb(arm, shoulder, point, giant ? [0.48, 0.49] : [0.29, 0.30], v3(side * Math.cos(yaw), -0.95, 0.24));
        arm.end.quaternion.setFromUnitVectors(forward, direction.clone().normalize());
        for (const [index, finger] of arm.fingers.entries()) {
          const pointing = mode === 'point' && index === 1;
          finger.position.z = pointing ? 0.226 : mode === 'open' ? (giant ? 0.17 : 0.12) : 0.082;
          finger.position.y = mode === 'open' || pointing ? 0 : 0.053;
          finger.scale.z = pointing ? 0.12 : giant ? 0.080 : 0.047;
        }
        arm.palm.rotation.z = (mode === 'hold' ? -0.2 : 0) + gesture * 0.08;
        const leg = legs[i];
        poseLimb(leg, hip, feet[i], giant ? [0.55, 0.50] : [0.40, 0.44], v3(Math.sin(yaw), 0, Math.cos(yaw)));
        leg.end.rotation.y = yaw;
      }
    },
  };
}
