import * as THREE from 'three';
import { canvasTex, mulberry32, v3 } from '/engine/materials.js';
import { ball, box, matte } from './fighters.js';

export const drain = v3(-1.08, 0, 0.64);
export const lineX = 0.12;

function asphaltMaterial() {
  const map = canvasTex(512, 512, (g, w, h) => {
    const rand = mulberry32(8275);
    g.fillStyle = '#626066';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18500; i++) {
      const shade = Math.floor(47 + rand() * 90);
      g.fillStyle = `rgba(${shade},${shade},${shade + 4},0.46)`;
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 2);
    }
  });
  map.repeat.set(12, 12);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.94 });
}

function chalkMark(scene) {
  const map = canvasTex(96, 768, (g, w, h) => {
    const rand = mulberry32(918);
    for (let i = 0; i < 14000; i++) {
      const spread = (rand() + rand() + rand()) / 3 - 0.5;
      const y = rand() * h;
      g.fillStyle = `rgba(247,236,201,${0.18 + rand() * 0.76})`;
      g.fillRect(w * (0.5 + spread) + 3 * Math.sin(y * 0.04), y, 1 + rand() * 6, 0.5 + rand() * 5);
    }
  });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.113, 4.40),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.86 }));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(lineX, 0.005, -0.09);
  scene.add(mark);
}

export function createLane(scene) {
  const rnd = mulberry32(27);
  box(scene, asphaltMaterial(), [0, -0.10, 0], [34, 0.20, 34], 0.006);
  chalkMark(scene);
  const sidewalk = matte(0x8e8980);
  const mortar = matte(0x8b8175);
  const darkSteel = matte(0x354047);
  const grateSteel = matte(0x55535a);
  const soot = matte(0x222732);
  const door = matte(0x4e6669);
  const doorShade = matte(0x3f5559);
  box(scene, soot, [drain.x, 0.003, drain.z], [0.43, 0.011, 0.56], 0.005);
  for (const side of [-1, 1]) {
    box(scene, darkSteel, [drain.x + side * 0.207, 0.011, drain.z], [0.036, 0.021, 0.58], 0.006);
    box(scene, darkSteel, [drain.x, 0.011, drain.z + side * 0.267], [0.43, 0.021, 0.042], 0.006);
  }
  for (let i = 0; i < 8; i++) {
    box(scene, grateSteel, [drain.x - 0.164 + i * 0.047, 0.012, drain.z], [0.017, 0.022, 0.51], 0.004);
  }
  box(scene, sidewalk, [0, 0.08, -3.45], [29, 0.16, 1.2], 0.02);
  for (let i = -11; i <= 11; i++) {
    box(scene, sidewalk, [i * 1.23, 0.079, -2.86], [1.21, 0.16, 0.17], 0.012);
  }
  const bricks = [0x888276, 0x9c8a78, 0x9f9282, 0x8c8278, 0xa29584].map(color => matte(color));
  box(scene, mortar, [0, 2.65, -4.41], [26, 5.3, 0.30], 0.01);
  const brickGeo = new THREE.BoxGeometry(0.58, 0.192, 0.08);
  const brickWall = new THREE.InstancedMesh(brickGeo, matte(0xffffff), 750);
  const tf = new THREE.Matrix4();
  let id = 0;
  for (let row = 0; row < 23; row++) {
    for (let col = -16; col <= 16; col++) {
      const x = col * 0.6 + (row % 2) * 0.3;
      if (Math.abs(x - 0.55) < 1.42 && row < 14) continue;
      tf.makeTranslation(x, 0.22 + row * 0.215, -4.23 + rnd() * 0.018);
      brickWall.setMatrixAt(id, tf);
      brickWall.setColorAt(id++, bricks[Math.floor(rnd() * bricks.length)].color);
    }
  }
  brickWall.count = id;
  brickWall.receiveShadow = true;
  scene.add(brickWall);
  box(scene, doorShade, [0.55, 1.64, -4.16], [2.95, 3.12, 0.15]);
  box(scene, door, [0.55, 1.55, -4.04], [2.72, 2.86, 0.12]);
  for (let i = 0; i < 29; i++) {
    box(scene, i % 2 ? door : doorShade, [0.55, 0.18 + i * 0.096, -3.96], [2.66, 0.031, 0.031], 0.008);
  }
  box(scene, darkSteel, [0.55, 0.54, -3.90], [0.29, 0.061, 0.073], 0.022);
  for (const x of [-1.16, 2.23, 2.73]) {
    box(scene, darkSteel, [x, 0.45, -3.13], [0.108, 0.89, 0.108], 0.025);
    box(scene, matte(0xbb9a53), [x, 0.72, -3.13], [0.113, 0.15, 0.113], 0.01);
  }
  box(scene, darkSteel, [-2.15, 2.57, -4.06], [0.42, 0.112, 0.35]);
  box(scene, matte(0xe0b075), [-2.15, 2.51, -4.04], [0.33, 0.061, 0.24]);
  box(scene, darkSteel, [2.92, 1.69, -4.10], [0.077, 3.36, 0.085], 0.024);
  const pebbleGeo = new THREE.DodecahedronGeometry(1, 0);
  const pebbles = new THREE.InstancedMesh(pebbleGeo, matte(0xffffff), 260);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pebbles.count; i++) {
    let x = (rnd() - 0.5) * 16;
    const z = -2.8 + rnd() * 6.2;
    if (Math.abs(x) < 1.45 && z > -0.3) x += 1.9 * Math.sign(x);
    const scale = 0.008 + rnd() * 0.031;
    dummy.position.set(x, 0.005 + scale * 0.25, z);
    dummy.scale.set(scale, scale * 0.45, scale * 0.85);
    dummy.rotation.y = rnd() * 6.28;
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
    pebbles.setColorAt(i, new THREE.Color(0x625b55).lerp(new THREE.Color(0x978a78), rnd()));
  }
  scene.add(pebbles);
}

export function createGroceries(scene) {
  const bag = new THREE.Group();
  const kraft = matte(0x9e6539);
  const inner = matte(0x704b34);
  const geom = new THREE.CylinderGeometry(0.17, 0.132, 0.34, 4, 1, true, Math.PI / 4);
  const paper = kraft.clone();
  paper.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(geom, paper);
  shell.position.y = -0.28;
  shell.scale.z = 0.79;
  shell.castShadow = true;
  bag.add(shell);
  box(bag, inner, [0, -0.449, 0], [0.185, 0.018, 0.145], 0.005);
  for (const z of [-0.069, 0.069]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.009, 8, 20), kraft);
    handle.position.set(0, -0.09, z);
    handle.scale.y = 1.5;
    bag.add(handle);
  }
  ball(bag, matte(0xbd6545), [-0.057, -0.108, 0.007], [0.058, 0.064, 0.062]);
  ball(bag, matte(0xc1a472), [0.079, -0.11, -0.019], [0.057, 0.13, 0.051]).rotation.z = -0.35;
  scene.add(bag);
  const geometry = new THREE.SphereGeometry(1, 32, 24);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    position.setXYZ(i, position.getX(i) * (1 - y * 0.19), y * 1.28, position.getZ(i) * (1 - y * 0.19));
  }
  geometry.computeVertexNormals();
  const egg = new THREE.Mesh(geometry, matte(0xf9dfb6, 0.57));
  egg.scale.setScalar(0.071);
  egg.castShadow = true;
  egg.receiveShadow = true;
  scene.add(egg);
  return { bag, egg };
}
