// Procedural Three.js models for Episode 027 (JCB 3DX Backhoe Loader, TN Roadside & all hydraulic cutaway rigs).
import * as THREE from 'three';
import { MAT, box, tube, shadowAll, mulberry32, canvasTex, weather } from '/engine/materials.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function cyl(rt, rb, h, segs, mat) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
}

// Weathered textured red-soil canvas map (breaks up flat uniform orange slab!)
function makeEarthMat() {
  const tex = canvasTex(512, 512, (g, w, h) => {
    const rnd = mulberry32(404);
    g.fillStyle = '#8b5d43';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 28;
      g.fillStyle = rnd() > 0.5 ? 'rgba(112, 72, 48, 0.25)' : 'rgba(162, 122, 88, 0.22)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rnd() > 0.4 ? 'rgba(65, 42, 30, 0.28)' : 'rgba(195, 165, 130, 0.24)';
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4);
    }
  });
  tex.repeat.set(6, 6);
  return weather(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0 }), { mottle: 0.08, grime: 0.12, grimeH: 0.2 });
}

// Create a chunky treaded tractor/JCB tire centered at origin, rotating around Z (axle along Z)
function makeTire(outerR, rimR, width, lugs, matRubber, matWheel, matSteel) {
  const g = new THREE.Group();
  const tire = cyl(outerR, outerR, width, 28, matRubber);
  tire.rotation.x = Math.PI / 2;
  g.add(tire);

  const side = cyl(outerR * 0.94, outerR * 0.94, width * 1.06, 24, matRubber);
  side.rotation.x = Math.PI / 2;
  g.add(side);

  for (let i = 0; i < lugs; i++) {
    const a = (i / lugs) * Math.PI * 2;
    const lug = box(outerR * 0.14, 0.045, width * 0.92, matRubber, 0.01);
    lug.position.set(Math.cos(a) * (outerR + 0.01), Math.sin(a) * (outerR + 0.01), 0);
    lug.rotation.z = a + Math.PI / 2;
    lug.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.25;
    g.add(lug);
  }

  const dish = cyl(rimR, rimR, width * 1.09, 20, matWheel);
  dish.rotation.x = Math.PI / 2;
  g.add(dish);

  const hub = cyl(rimR * 0.38, rimR * 0.42, width * 1.15, 16, matSteel);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bolt = cyl(0.018, 0.018, width * 1.18, 8, matSteel);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * rimR * 0.62, Math.sin(a) * rimR * 0.62, 0);
    g.add(bolt);
  }
  return g;
}

// Organic weathered granite boulder (~1.0 m wide, ~5-ton roadside rock look, smooth-shaded)
export function makeBoulder(seed = 77) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(0.48, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 0.88
      + 0.14 * Math.sin(x * 5.2 + seed) * Math.cos(z * 4.7 - seed * 0.5)
      + 0.07 * Math.sin(y * 7.4 + x * 3.1)
      + 0.04 * Math.cos(z * 9.5 - y * 4.2);
    pos.setXYZ(i, x * n * 1.18, y * n * 0.86, z * n * 1.05);
  }
  geo.computeVertexNormals();
  const rockMat = MAT.paint('#76736c', 0.92, 0.02);
  const mesh = new THREE.Mesh(geo, rockMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  const dustCap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 2), MAT.paint('#845a42', 0.95, 0));
  dustCap.scale.set(1.25, 0.34, 1.15);
  dustCap.position.set(0.04, -0.22, 0.02);
  g.add(dustCap);

  shadowAll(g);
  return g;
}

export function makeRoadside() {
  const root = new THREE.Group();

  const redEarth = makeEarthMat();
  const dryDirt = MAT.paint('#967c62', 0.92, 0);
  const subSoil = MAT.paint('#6c4532', 0.95, 0);
  const tarmac = MAT.paint('#464a50', 0.86, 0);
  const kerbY = MAT.paint('#cfa43a', 0.84, 0);
  const kerbW = MAT.paint('#dcd8ce', 0.86, 0);
  const wallMat = MAT.paint('#d8d0c0', 0.88, 0);
  const copingMat = MAT.paint('#935440', 0.88, 0);
  const steelMat = MAT.steel(0.3);
  const leafDark = MAT.paint('#3b5930', 0.88, 0);
  const leafLight = MAT.paint('#567a41', 0.85, 0);
  const trunkMat = MAT.paint('#5c493a', 0.92, 0);
  const bedrockMat = MAT.paint('#545860', 0.92, 0.04);

  // Extended sunlit red-earth terrain so side demo stations sit on ground cleanly
  const groundBack = box(36, 0.6, 14, redEarth);
  groundBack.position.set(0, -0.3, -7.7);
  root.add(groundBack);

  const groundFront = box(36, 0.6, 18, redEarth);
  groundFront.position.set(0, -0.3, 9.7);
  root.add(groundFront);

  const groundLeft = box(18, 0.6, 1.4, redEarth);
  groundLeft.position.set(-8.4, -0.3, 0);
  root.add(groundLeft);

  const groundRight = box(18, 0.6, 1.4, redEarth);
  groundRight.position.set(11.3, -0.3, 0);
  root.add(groundRight);

  // Trench floor + buried immovable grey bedrock slab (revealed in Beat 7)
  const trenchFloor = box(2.2, 0.2, 1.8, subSoil);
  trenchFloor.position.set(1.45, -0.52, 0);
  root.add(trenchFloor);

  const bedrock = box(1.55, 0.34, 1.15, bedrockMat, 0.04);
  bedrock.position.set(1.50, -0.32, 0);
  bedrock.visible = false;
  root.add(bedrock);

  // Dug dirt berm behind the trench
  const rnd = mulberry32(19);
  for (let i = 0; i < 10; i++) {
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + rnd() * 0.10, 1), i % 2 === 0 ? dryDirt : redEarth);
    mound.scale.set(1.5, 0.45, 1.2);
    mound.position.set(0.85 + rnd() * 1.8, 0.01, -0.95 - rnd() * 0.25);
    root.add(mound);
  }

  // Asphalt road + alternating yellow/white kerbs
  const road = box(36, 0.05, 3.2, tarmac);
  road.position.set(0, 0.01, -3.1);
  root.add(road);

  for (let i = -14; i <= 14; i++) {
    const k = box(0.76, 0.12, 0.18, i % 2 === 0 ? kerbY : kerbW, 0.015);
    k.position.set(i * 0.8, 0.06, -1.46);
    root.add(k);
  }

  // Tamil Nadu weathered compound wall along z = -5.2
  const wall = box(34, 1.55, 0.22, wallMat);
  wall.position.set(0, 0.77, -5.2);
  root.add(wall);

  const coping = box(34, 0.1, 0.28, copingMat, 0.01);
  coping.position.set(0, 1.58, -5.2);
  root.add(coping);

  // Layered roadside neem trees (multi-branch trunk + asymmetric 2-tone foliage clusters, not lollipops)
  const treeXs = [-9.5, -5.2, -2.4, 1.2, 4.4, 7.2, 10.6];
  treeXs.forEach((tx, idx) => {
    const h = 2.6 + (idx % 2) * 0.85;
    const tz = -6.4 - (idx % 2) * 0.6;
    const trunk = cyl(0.10, 0.18, h, 10, trunkMat);
    trunk.position.set(tx, h / 2, tz);
    trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.06;
    root.add(trunk);

    const branchOffsets = [[-0.55, 0.1, 0.2], [0.52, 0.25, -0.18], [0, 0.55, 0.15], [-0.28, 0.45, -0.45], [0.35, -0.05, 0.42], [0.1, 0.2, 0]];
    branchOffsets.forEach(([bx, by, bz], c) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48 + (c % 3) * 0.14, 2), c % 2 === 0 ? leafDark : leafLight);
      puff.scale.set(1.25, 0.82, 1.15);
      puff.position.set(tx + bx, h + by, tz + bz);
      root.add(puff);
    });
  });

  // Natural loose rubble pebbles around trench lip
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055 + rnd() * 0.06, 1), MAT.paint('#78756e', 0.92, 0));
    s.scale.set(1.2, 0.72, 1.05);
    s.position.set(0.4 + rnd() * 2.1, 0.03, (rnd() - 0.5) * 2.2);
    if (Math.abs(s.position.z) < 0.65 && s.position.x > 0.7 && s.position.x < 2.1) s.position.y = -0.38;
    root.add(s);
  }

  // Fulcrum support stone + 3 curved steel crowbars wedged firmly under the boulder at Frame 0
  const crowbars = new THREE.Group();
  const fulcrum = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 2), MAT.paint('#6f6c66', 0.92, 0));
  fulcrum.scale.set(1.4, 0.75, 2.2);
  fulcrum.position.set(0.76, -0.06, 0.02);
  crowbars.add(fulcrum);

  const barSpecs = [
    { x: 1.04, z: -0.24, ry: -0.20 },
    { x: 1.00, z: 0.02, ry: 0.03 },
    { x: 1.06, z: 0.28, ry: 0.22 },
  ];
  barSpecs.forEach(sp => {
    const bar = new THREE.Group();
    // Visibly bowed/flexed pry bar resting over fulcrum stone under boulder lip
    const shaft = tube([v3(0, 0, 0), v3(-0.32, 0.24, 0), v3(-0.78, 0.44, 0), v3(-1.12, 0.36, 0)], 0.024, steelMat, 20, false, 10);
    const tip = box(0.10, 0.020, 0.055, steelMat);
    tip.position.set(0.04, -0.015, 0);
    tip.rotation.z = -0.28;
    bar.add(shaft, tip);
    bar.position.set(sp.x, -0.22, sp.z);
    bar.rotation.y = sp.ry;
    crowbars.add(bar);
  });
  root.add(crowbars);

  // Giant 5-ton boulder
  const boulder = makeBoulder(77);
  boulder.position.set(1.42, -0.08, 0);
  root.add(boulder);

  shadowAll(root);
  return { root, boulder, crowbars, bedrock };
}

function aimCylinder(cylObj, baseWorld, targetWorld) {
  const dir = targetWorld.clone().sub(baseWorld);
  const dist = dir.length();
  cylObj.group.position.copy(baseWorld);
  cylObj.group.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.normalize());
  const rodOffset = Math.max(0.08, Math.min(cylObj.barrelLen - 0.14, dist - cylObj.rodLen));
  cylObj.rodGroup.position.y = rodOffset;
  if (cylObj.oilCol) {
    const oilH = Math.max(0.06, rodOffset - 0.04);
    cylObj.oilCol.scale.y = oilH / cylObj.oilBaseH;
    cylObj.oilCol.position.y = 0.05 + oilH / 2;
  }
  if (cylObj.rodOilCol) {
    const topH = Math.max(0.04, cylObj.barrelLen - 0.09 - (rodOffset + 0.09));
    cylObj.rodOilCol.scale.y = topH / cylObj.oilBaseH;
    cylObj.rodOilCol.position.y = rodOffset + 0.09 + topH / 2;
  }
}

function buildCylinder(barrelLen, barrelR, rodLen, rodR, matBody, matSteel, matChrome, withCutaway = false) {
  const group = new THREE.Group();
  const barrelMat = matBody;

  if (!withCutaway) {
    const barrel = cyl(barrelR, barrelR, barrelLen, 18, barrelMat);
    barrel.position.y = barrelLen / 2;
    group.add(barrel);
  } else {
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR, barrelR, barrelLen, 20, 1, false, Math.PI * 0.5, Math.PI),
      barrelMat
    );
    backShell.position.y = barrelLen / 2;
    group.add(backShell);

    const innerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR * 0.84, barrelR * 0.84, barrelLen * 0.94, 18, 1, true, Math.PI * 0.5, Math.PI),
      matSteel
    );
    innerWall.position.y = barrelLen / 2;
    group.add(innerWall);
  }

  const baseCap = cyl(barrelR * 1.12, barrelR * 1.12, 0.07, 16, matSteel);
  baseCap.position.y = 0.035;
  const gland = cyl(barrelR * 1.1, barrelR * 1.1, 0.08, 16, matSteel);
  gland.position.y = barrelLen - 0.04;
  group.add(baseCap, gland);

  let cutawayShell = null;
  let oilCol = null;
  let rodOilCol = null;
  let oilMat = null;
  let rodOilMat = null;
  let flowDots = [];
  const oilBaseH = 0.4;
  if (withCutaway) {
    const brass = MAT.copper();
    const portBase = cyl(0.026, 0.026, 0.07, 12, brass);
    portBase.rotation.z = Math.PI / 2;
    portBase.position.set(-barrelR * 1.05, 0.11, 0);
    const portRod = cyl(0.026, 0.026, 0.07, 12, brass);
    portRod.rotation.z = Math.PI / 2;
    portRod.position.set(-barrelR * 1.05, barrelLen - 0.11, 0);
    group.add(portBase, portRod);

    cutawayShell = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR * 1.04, barrelR * 1.04, barrelLen * 0.86, 20, 1, false, -Math.PI * 0.5, Math.PI),
      barrelMat
    );
    cutawayShell.position.y = barrelLen / 2;
    group.add(cutawayShell);

    oilMat = new THREE.MeshStandardMaterial({
      color: '#ff9a1f',
      emissive: '#ff7a00',
      emissiveIntensity: 0.78,
      roughness: 0.20,
      metalness: 0.05,
    });
    oilCol = cyl(barrelR * 0.78, barrelR * 0.78, oilBaseH, 16, oilMat);
    oilCol.position.y = 0.06 + oilBaseH / 2;
    group.add(oilCol);

    // Opposite chamber oil (lit dimly until pulling back in Beat 3b!)
    rodOilMat = new THREE.MeshStandardMaterial({
      color: '#4f86b8',
      emissive: '#2a5a88',
      emissiveIntensity: 0.22,
      roughness: 0.26,
      metalness: 0.05,
    });
    rodOilCol = cyl(barrelR * 0.74, barrelR * 0.74, oilBaseH, 16, rodOilMat);
    rodOilCol.position.y = barrelLen - 0.18;
    group.add(rodOilCol);

    // Glowing oil flow beads inside the active cylinder chamber for unmistakable push/pull flow!
    flowDots = Array.from({ length: 6 }, () => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), oilMat);
      d.userData.fx = true;
      d.visible = false;
      group.add(d);
      return d;
    });
  }

  const rodGroup = new THREE.Group();
  const pistonHead = cyl(barrelR * 0.82, barrelR * 0.82, 0.10, 18, matSteel);
  pistonHead.position.y = 0.05;
  const sealMat = MAT.rubber('#18181b');
  const pistonSeal1 = cyl(barrelR * 0.85, barrelR * 0.85, 0.018, 18, sealMat);
  pistonSeal1.position.y = 0.032;
  const pistonSeal2 = cyl(barrelR * 0.85, barrelR * 0.85, 0.018, 18, sealMat);
  pistonSeal2.position.y = 0.068;
  const rod = cyl(rodR, rodR, rodLen, 16, matChrome);
  rod.position.y = rodLen / 2;
  const eye = cyl(rodR * 1.9, rodR * 1.9, rodR * 2.2, 14, matSteel);
  eye.rotation.x = Math.PI / 2;
  eye.position.y = rodLen;
  rodGroup.add(pistonHead, pistonSeal1, pistonSeal2, rod, eye);
  group.add(rodGroup);

  shadowAll(group);
  return { group, rodGroup, cutawayShell, oilCol, rodOilCol, oilMat, rodOilMat, flowDots, oilBaseH, barrelLen, rodLen };
}

export function makeJcb3dx() {
  const group = new THREE.Group();

  const yellow = MAT.paint('#cf9b26', 0.58, 0.12);
  const darkYellow = MAT.paint('#b3821c', 0.62, 0.12);
  const charcoal = MAT.paint('#25282c', 0.66, 0.12);
  const bayDark = MAT.paint('#2d323a', 0.62, 0.16);
  const steel = MAT.steel(0.22);
  const bronze = MAT.copper();
  const chrome = MAT.chrome();
  const rubber = MAT.rubber('#1b1c1f');
  const hoseMat = new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.82, metalness: 0.05, emissive: '#000000' });
  const glass = MAT.glass();
  const oilGlowMat = new THREE.MeshStandardMaterial({
    color: '#ff9a1f',
    emissive: '#ff7a00',
    emissiveIntensity: 0.82,
    roughness: 0.20,
    metalness: 0.05,
  });
  const reliefInletMat = new THREE.MeshStandardMaterial({
    color: '#ff4233',
    emissive: '#ff2020',
    emissiveIntensity: 0.72,
    roughness: 0.24,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#ff9d1c',
    emissive: '#ff8000',
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });

  const wheelsGroup = new THREE.Group();
  group.add(wheelsGroup);

  const rearTireR = 0.68, frontTireR = 0.44;
  const rearL = makeTire(rearTireR, 0.36, 0.36, 16, rubber, yellow, steel);
  rearL.position.set(0.62, rearTireR, -0.94);
  const rearR = makeTire(rearTireR, 0.36, 0.36, 16, rubber, yellow, steel);
  rearR.position.set(0.62, rearTireR, 0.94);

  const frontL = makeTire(frontTireR, 0.24, 0.25, 14, rubber, yellow, steel);
  frontL.position.set(-1.35, frontTireR, -0.84);
  const frontR = makeTire(frontTireR, 0.24, 0.25, 14, rubber, yellow, steel);
  frontR.position.set(-1.35, frontTireR, 0.84);
  wheelsGroup.add(rearL, rearR, frontL, frontR);

  const chassis = new THREE.Group();
  group.add(chassis);

  const mainFrame = box(2.6, 0.34, 0.92, charcoal, 0.03);
  mainFrame.position.set(-0.35, 0.62, 0);
  chassis.add(mainFrame);

  const sideTankL = box(1.05, 0.46, 0.32, charcoal, 0.03);
  sideTankL.position.set(-0.46, 0.66, -0.64);
  chassis.add(sideTankL);

  // =========================================================================
  // INNER BAY 1: ENGINE HOOD -> DIESEL ENGINE + HYDRAULIC GEAR PUMP (Beat 3a)
  // =========================================================================
  const bayBack = box(1.26, 0.64, 0.08, yellow, 0.02);
  bayBack.position.set(-1.05, 1.12, -0.44);
  const bayBackInner = box(1.20, 0.58, 0.04, bayDark, 0.01);
  bayBackInner.position.set(-1.05, 1.12, -0.38);
  const bayFloor = box(1.24, 0.08, 0.92, charcoal, 0.01);
  bayFloor.position.set(-1.05, 0.81, 0);
  const bayFirewall = box(0.08, 0.62, 0.92, bayDark, 0.01);
  bayFirewall.position.set(-0.45, 1.13, 0);
  const grille = box(0.09, 0.58, 0.90, charcoal, 0.02);
  grille.position.set(-1.68, 1.06, 0);
  const sideVentL = box(0.75, 0.32, 0.04, charcoal, 0.01);
  sideVentL.position.set(-1.08, 1.12, -0.49);
  chassis.add(bayBack, bayBackInner, bayFloor, bayFirewall, grille, sideVentL);

  // Removable outer yellow hood shell (top lid + camera-facing right panel + vent!)
  const hoodCover = new THREE.Group();
  const hoodTop = box(1.28, 0.09, 0.98, yellow, 0.03);
  hoodTop.position.set(-1.05, 1.44, 0);
  hoodTop.rotation.z = 0.09;
  const hoodSideR = box(1.26, 0.64, 0.07, yellow, 0.03);
  hoodSideR.position.set(-1.05, 1.11, 0.45);
  hoodSideR.rotation.z = 0.09;
  const sideVentR = box(0.75, 0.30, 0.03, charcoal, 0.01);
  sideVentR.position.set(-1.08, 1.11, 0.495);
  sideVentR.rotation.z = 0.09;
  const hoodStripe = box(1.18, 0.055, 0.02, charcoal, 0.01);
  hoodStripe.position.set(-1.05, 1.33, 0.49);
  hoodStripe.rotation.z = 0.09;
  hoodCover.add(hoodTop, hoodSideR, sideVentR, hoodStripe);
  chassis.add(hoodCover);

  // Inner Diesel Engine Block + Spinning Hydraulic Gear Pump + Pressure Dial inside Engine Bay!
  const pumpBay = new THREE.Group();
  chassis.add(pumpBay);

  const engineBlock = box(0.36, 0.38, 0.44, bayDark, 0.03);
  engineBlock.position.set(-1.44, 1.05, 0.14);
  pumpBay.add(engineBlock);
  for (let i = 0; i < 4; i++) {
    const head = cyl(0.034, 0.038, 0.09, 12, steel);
    head.position.set(-1.55 + i * 0.075, 1.28, 0.16);
    pumpBay.add(head);
  }
  const drivePulley = cyl(0.095, 0.095, 0.06, 18, steel);
  drivePulley.rotation.z = Math.PI / 2;
  drivePulley.position.set(-1.24, 1.06, 0.25);
  const driveShaft = cyl(0.030, 0.030, 0.30, 12, chrome);
  driveShaft.rotation.z = Math.PI / 2;
  driveShaft.position.set(-1.12, 1.06, 0.25);
  pumpBay.add(drivePulley, driveShaft);

  // Open-face External Gear Pump mounted on engine drive shaft!
  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(-0.90, 1.06, 0.26);
  const pumpCasing = box(0.56, 0.40, 0.14, bayDark, 0.04);
  pumpCasing.position.set(0, 0, -0.06);
  const pumpRim = box(0.58, 0.42, 0.04, steel, 0.02);
  pumpRim.position.set(0, 0, -0.10);
  pumpGroup.add(pumpCasing, pumpRim);

  function makePumpGear(mat, teeth = 10) {
    const g = new THREE.Group();
    const core = cyl(0.108, 0.108, 0.12, 20, mat); core.rotation.x = Math.PI / 2;
    const shaft = cyl(0.038, 0.038, 0.15, 14, chrome); shaft.rotation.x = Math.PI / 2;
    g.add(core, shaft);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const tooth = box(0.040, 0.052, 0.11, mat, 0.005);
      tooth.position.set(Math.cos(a) * 0.122, Math.sin(a) * 0.122, 0);
      tooth.rotation.z = a + Math.PI / 2;
      g.add(tooth);
    }
    return g;
  }
  const pumpGearL = makePumpGear(steel, 10);
  pumpGearL.position.set(-0.122, 0, 0.04);
  const pumpGearR = makePumpGear(bronze, 10);
  pumpGearR.position.set(0.122, 0, 0.04);
  pumpGroup.add(pumpGearL, pumpGearR);
  pumpBay.add(pumpGroup);

  // Suction pipe from below + high-pressure outlet pipe to inside Pressure Dial Gauge
  const pumpSuction = cyl(0.032, 0.032, 0.22, 12, steel);
  pumpSuction.position.set(-0.90, 0.85, 0.28);
  const pumpOutPts = [v3(-0.90, 1.24, 0.30), v3(-0.90, 1.35, 0.30), v3(-0.62, 1.35, 0.30)];
  const pumpOutCurve = new THREE.CatmullRomCurve3(pumpOutPts);
  const pumpOutPipe = tube(pumpOutPts, 0.030, steel, 16, false, 10);
  pumpBay.add(pumpSuction, pumpOutPipe);

  const dialFace = cyl(0.115, 0.115, 0.035, 24, MAT.paint('#ece8dc', 0.65, 0));
  dialFace.rotation.x = Math.PI / 2;
  dialFace.position.set(-0.56, 1.30, 0.30);
  const dialRim = cyl(0.130, 0.130, 0.025, 24, charcoal);
  dialRim.rotation.x = Math.PI / 2;
  dialRim.position.set(-0.56, 1.30, 0.285);
  const dialNeedlePivot = new THREE.Group();
  dialNeedlePivot.position.set(-0.56, 1.30, 0.325);
  const dialNeedle = box(0.014, 0.095, 0.01, MAT.paint('#d92b2b', 0.5, 0));
  dialNeedle.position.y = 0.038;
  dialNeedlePivot.add(dialNeedle);
  pumpBay.add(dialFace, dialRim, dialNeedlePivot);

  const pumpFlowDots = Array.from({ length: 12 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), oilGlowMat);
    d.userData.fx = true;
    d.visible = false;
    pumpBay.add(d);
    return d;
  });

  const exhaust = cyl(0.048, 0.055, 0.92, 12, charcoal);
  exhaust.position.set(-0.85, 1.72, -0.34);
  const exhaustTip = cyl(0.046, 0.048, 0.18, 12, charcoal);
  exhaustTip.position.set(-0.88, 2.22, -0.34);
  exhaustTip.rotation.z = 0.45;
  chassis.add(exhaust, exhaustTip);

  // =========================================================================
  // INNER BAY 2: UNDER-CAB CONSOLE -> SPOOL VALVE MANIFOLD + JOYSTICK (Beat 4b)
  // =========================================================================
  const cabFloor = box(1.15, 0.14, 1.18, charcoal, 0.02);
  cabFloor.position.set(0.18, 0.84, 0);
  chassis.add(cabFloor);

  // Recessed cab lower body (solid back/left, open front right bay covered by cabPanelR!)
  const cabBaseBack = box(1.12, 0.46, 0.74, yellow, 0.03);
  cabBaseBack.position.set(0.18, 1.12, -0.20);
  const cabBayWall = box(1.04, 0.42, 0.06, bayDark, 0.01);
  cabBayWall.position.set(0.18, 1.12, 0.19);
  chassis.add(cabBaseBack, cabBayWall);

  // Removable outer yellow cab side console & door cover (covers high console smoothly, slides clear off-screen!)
  const cabPanelR = new THREE.Group();
  const cabPanelPlate = box(1.12, 0.46, 0.08, yellow, 0.03);
  cabPanelPlate.position.set(0.18, 1.12, 0.53);
  const cabPanelUpper = box(0.98, 0.42, 0.06, yellow, 0.02);
  cabPanelUpper.position.set(0.12, 1.54, 0.53);
  const cabPanelTrim = box(0.92, 0.06, 0.02, charcoal, 0.01);
  cabPanelTrim.position.set(0.12, 1.66, 0.575);
  cabPanelR.add(cabPanelPlate, cabPanelUpper, cabPanelTrim);
  chassis.add(cabPanelR);

  // Inner Spool Valve Manifold + 3 Cutaway Steel Riser Pipes + Linked Cab Joystick!
  // Mounted high inside the JCB cab control console (y = 1.54, well ABOVE the rear tire y = 1.36!)
  const spoolBay = new THREE.Group();
  spoolBay.position.set(0.06, 1.54, 0.44);
  chassis.add(spoolBay);

  const spoolManifold = box(0.84, 0.34, 0.14, bayDark, 0.02);
  spoolManifold.position.set(0, 0, -0.05);
  const spoolSeam = box(0.86, 0.02, 0.16, steel);
  spoolSeam.position.set(0, 0.16, -0.05);
  spoolBay.add(spoolManifold, spoolSeam);

  const riserMat = new THREE.MeshStandardMaterial({ color: '#cfd5da', roughness: 0.26, metalness: 0.9, side: THREE.DoubleSide });
  const spoolPortXs = [-0.24, 0.0, 0.24];
  const spoolPortCurves = [];
  spoolPortXs.forEach(px => {
    const collar = cyl(0.048, 0.048, 0.10, 16, bronze);
    collar.position.set(px, 0.20, 0.02);
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 0.44, 16, 1, true, Math.PI * 0.5, Math.PI),
      riserMat
    );
    riser.position.set(px, 0.44, 0.04);
    spoolBay.add(collar, riser);
    spoolPortCurves.push(new THREE.CatmullRomCurve3([v3(px, 0.0, 0.06), v3(px, 0.25, 0.06), v3(px, 0.64, 0.06)]));
  });

  const spoolRod = new THREE.Group();
  const spoolCore = cyl(0.028, 0.028, 0.90, 16, chrome);
  spoolCore.rotation.z = Math.PI / 2;
  spoolRod.add(spoolCore);
  spoolPortXs.forEach(lx => {
    const land = cyl(0.062, 0.062, 0.105, 18, bronze);
    land.rotation.z = Math.PI / 2;
    land.position.x = lx;
    spoolRod.add(land);
  });
  spoolRod.position.set(0, 0, 0.04);
  spoolBay.add(spoolRod);

  const spoolLeverPivot = new THREE.Group();
  spoolLeverPivot.position.set(-0.46, 0.0, 0.04);
  const spoolStick = cyl(0.016, 0.016, 0.42, 10, steel);
  spoolStick.position.y = 0.21;
  const spoolKnob = new THREE.Mesh(new THREE.SphereGeometry(0.040, 14, 14), yellow);
  spoolKnob.position.y = 0.43;
  spoolLeverPivot.add(spoolStick, spoolKnob);
  spoolBay.add(spoolLeverPivot);

  const spoolFlowDots = Array.from({ length: 12 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), oilGlowMat);
    d.userData.fx = true;
    d.visible = false;
    spoolBay.add(d);
    return d;
  });

  [[-0.32, -0.52], [-0.32, 0.52], [0.68, -0.52], [0.68, 0.52]].forEach(([px, pz]) => {
    const pillar = box(0.075, 1.15, 0.075, charcoal, 0.01);
    pillar.position.set(px, 1.86, pz);
    chassis.add(pillar);
  });

  const cabGlass = box(0.96, 1.05, 1.02, glass);
  cabGlass.position.set(0.18, 1.84, 0);
  cabGlass.userData.fx = true;
  chassis.add(cabGlass);

  const cabRoof = box(1.26, 0.12, 1.24, yellow, 0.03);
  cabRoof.position.set(0.18, 2.46, 0);
  const beacon = cyl(0.07, 0.08, 0.14, 12, beaconMat);
  beacon.position.set(0.18, 2.58, 0);
  chassis.add(cabRoof, beacon);

  const seat = box(0.36, 0.52, 0.42, charcoal, 0.04);
  seat.position.set(0.18, 1.56, 0);
  const leverL = cyl(0.014, 0.014, 0.34, 8, steel);
  leverL.position.set(0.50, 1.56, -0.16);
  leverL.rotation.z = -0.18;
  const leverR = cyl(0.014, 0.014, 0.34, 8, steel);
  leverR.position.set(0.50, 1.56, 0.16);
  leverR.rotation.z = -0.18;
  chassis.add(seat, leverL, leverR);

  // =========================================================================
  // INNER BAY 3: SIDE HYDRAULIC TANK -> RELIEF VALVE + OIL RESERVOIR (Beat 7b)
  // Positioned cleanly between frontR (-0.91) and rearR (-0.06) at x = -0.48!
  // =========================================================================
  const tankBoxBack = box(0.84, 0.52, 0.06, charcoal, 0.02);
  tankBoxBack.position.set(-0.48, 0.68, 0.45);
  const tankBoxTop = box(0.84, 0.06, 0.38, charcoal, 0.02);
  tankBoxTop.position.set(-0.48, 0.92, 0.62);
  const tankBoxBot = box(0.84, 0.06, 0.38, charcoal, 0.02);
  tankBoxBot.position.set(-0.48, 0.44, 0.62);
  const tankBoxL = box(0.05, 0.52, 0.38, charcoal, 0.02);
  tankBoxL.position.set(-0.88, 0.68, 0.62);
  const tankBoxR = box(0.05, 0.52, 0.38, charcoal, 0.02);
  tankBoxR.position.set(-0.08, 0.68, 0.62);
  chassis.add(tankBoxBack, tankBoxTop, tankBoxBot, tankBoxL, tankBoxR);

  // Removable outer side tank door (lifts cleanly UP/out in Beat 7b!)
  const tankCoverR = new THREE.Group();
  const tankDoor = box(0.84, 0.52, 0.06, charcoal, 0.02);
  tankDoor.position.set(-0.48, 0.68, 0.81);
  const tankDoorStripe = box(0.76, 0.08, 0.02, yellow, 0.01);
  tankDoorStripe.position.set(-0.48, 0.80, 0.845);
  const tankDoorHandle = box(0.14, 0.04, 0.04, steel, 0.01);
  tankDoorHandle.position.set(-0.48, 0.68, 0.855);
  tankCoverR.add(tankDoor, tankDoorStripe, tankDoorHandle);
  chassis.add(tankCoverR);

  // Inner Relief Valve Block (left) + Cutaway Oil Reservoir Tank (right)
  const reliefBay = new THREE.Group();
  reliefBay.position.set(-0.48, 0.68, 0.64);
  chassis.add(reliefBay);

  const reliefBody = box(0.36, 0.42, 0.14, bayDark, 0.02);
  reliefBody.position.set(-0.18, 0.0, -0.05);
  reliefBay.add(reliefBody);

  const reliefInlet = cyl(0.030, 0.030, 0.24, 14, reliefInletMat);
  reliefInlet.rotation.z = Math.PI / 2;
  reliefInlet.position.set(-0.34, -0.08, 0.04);
  reliefBay.add(reliefInlet);

  const reliefPoppet = new THREE.Group();
  const popCone = cyl(0.022, 0.064, 0.085, 20, bronze);
  const popStem = cyl(0.018, 0.018, 0.09, 12, chrome);
  popStem.position.y = 0.07;
  reliefPoppet.add(popCone, popStem);
  reliefPoppet.position.set(-0.18, -0.07, 0.04);
  reliefBay.add(reliefPoppet);

  const helixPts = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const a = u * Math.PI * 2 * 6;
    helixPts.push(v3(Math.cos(a) * 0.048, u * 0.22, Math.sin(a) * 0.048));
  }
  const reliefSpring = tube(helixPts, 0.010, steel, 64, false, 8);
  reliefSpring.position.set(-0.18, -0.01, 0.04);
  reliefBay.add(reliefSpring);

  // Open-front Cutaway Hydraulic Oil Reservoir right beside the Relief Valve!
  const oilTankBack = box(0.32, 0.28, 0.18, MAT.paint('#4e5660', 0.62, 0.14), 0.02);
  oilTankBack.position.set(0.20, -0.08, -0.02);
  const oilTankPool = box(0.28, 0.13, 0.18, oilGlowMat);
  oilTankPool.position.set(0.20, -0.11, 0.04);
  reliefBay.add(oilTankBack, oilTankPool);

  const reliefVentCurve = new THREE.CatmullRomCurve3([
    v3(-0.18, -0.07, 0.09),
    v3(0.01, -0.03, 0.09),
    v3(0.16, -0.05, 0.09),
    v3(0.21, -0.10, 0.09),
  ]);
  const reliefVentDots = Array.from({ length: 14 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), oilGlowMat);
    d.userData.fx = true;
    d.visible = false;
    reliefBay.add(d);
    return d;
  });

  // Pivoting Front Loader Arms (raise cleanly HIGH above the engine bay when hood opens — zero gauge occlusion!)
  const loaderPivot = new THREE.Group();
  loaderPivot.position.set(-0.35, 1.05, 0);
  chassis.add(loaderPivot);
  let loaderCylR = null;
  [-0.56, 0.56].forEach(z => {
    const loaderArm = tube([v3(0, 0, z), v3(-1.00, 0.13, z), v3(-1.75, -0.61, z)], 0.075, yellow, 16, false, 10);
    loaderPivot.add(loaderArm);
    const loaderCyl = buildCylinder(0.56, 0.048, 0.52, 0.026, yellow, steel, chrome, false);
    loaderCyl.group.position.set(-0.40, -0.13, z);
    loaderCyl.group.rotation.z = 1.25;
    loaderCyl.rodGroup.position.y = 0.25;
    loaderPivot.add(loaderCyl.group);
    if (z > 0) loaderCylR = loaderCyl.group;
  });
  const frontBucket = box(0.62, 0.52, 1.62, charcoal, 0.03);
  frontBucket.position.set(-2.00, -0.69, 0);
  frontBucket.rotation.z = 0.28;
  loaderPivot.add(frontBucket);

  const rearFrame = box(0.76, 0.62, 1.54, charcoal, 0.03);
  rearFrame.position.set(1.16, 0.78, 0);
  chassis.add(rearFrame);

  // =========================================================================
  // INNER BAY 4: STABILIZER OUTER HOUSING -> INNER HYDRAULIC JACK RAM (Beat 6)
  // Placed cleanly BEHIND rear tires (x = 1.44 > tire x_max 1.30, z = ±0.74) for 100% unobstructed closeup!
  // =========================================================================
  function makeStabilizer(zPos, withCutaway = false) {
    const outer = new THREE.Group();
    outer.position.set(1.44, 0.85, zPos);

    let cover = null;
    let oilCol = null;
    let ramRod = null;
    if (!withCutaway) {
      const sleeve = box(0.24, 0.74, 0.24, yellow, 0.02);
      sleeve.position.y = -0.12;
      outer.add(sleeve);
    } else {
      // 3-sided open-front C-channel outer yellow sleeve + dark interior!
      const sBack = box(0.24, 0.74, 0.05, yellow, 0.01); sBack.position.set(0, -0.12, -0.095);
      const sLeft = box(0.045, 0.74, 0.22, yellow, 0.01); sLeft.position.set(-0.10, -0.12, 0);
      const sRight = box(0.045, 0.74, 0.22, yellow, 0.01); sRight.position.set(0.10, -0.12, 0);
      const sTop = box(0.24, 0.05, 0.24, charcoal, 0.01); sTop.position.set(0, 0.25, 0);
      const sInnerWall = box(0.16, 0.70, 0.04, bayDark); sInnerWall.position.set(0, -0.12, -0.06);
      outer.add(sBack, sLeft, sRight, sTop, sInnerWall);

      // Removable front yellow cover plate (lifts off cleanly in Beat 6 closeup!)
      cover = new THREE.Group();
      const cPlate = box(0.24, 0.74, 0.045, yellow, 0.01);
      cPlate.position.set(0, -0.12, 0.105);
      const cStripe = box(0.22, 0.06, 0.015, charcoal, 0.005);
      cStripe.position.set(0, 0.14, 0.13);
      cover.add(cPlate, cStripe);
      outer.add(cover);

      // Inner hydraulic jack cylinder: expanding amber oil column pushing piston & chrome rod DOWN!
      oilCol = cyl(0.058, 0.058, 0.40, 16, oilGlowMat);
      oilCol.position.set(0, 0.10, 0.01);
      outer.add(oilCol);
    }

    const inner = new THREE.Group();
    if (withCutaway) {
      const pistonHead = cyl(0.066, 0.066, 0.06, 16, steel);
      pistonHead.position.set(0, 0.02, 0.01);
      const seal = cyl(0.070, 0.070, 0.02, 16, rubber);
      seal.position.set(0, 0.02, 0.01);
      ramRod = cyl(0.036, 0.036, 0.72, 14, chrome);
      ramRod.position.set(0, -0.36, 0.01);
      const legSideL = box(0.03, 0.74, 0.14, darkYellow, 0.01); legSideL.position.set(-0.075, -0.36, -0.01);
      const legSideR = box(0.03, 0.74, 0.14, darkYellow, 0.01); legSideR.position.set(0.075, -0.36, -0.01);
      inner.add(pistonHead, seal, ramRod, legSideL, legSideR);
    } else {
      const leg = box(0.15, 0.78, 0.15, darkYellow, 0.015);
      leg.position.y = -0.35;
      inner.add(leg);
    }
    const pad = box(0.34, 0.075, 0.36, charcoal, 0.015);
    pad.position.y = -0.76;
    inner.add(pad);
    outer.add(inner);
    chassis.add(outer);
    return { outer, inner, cover, oilCol };
  }
  const stabL = makeStabilizer(-0.74, false);
  const stabR = makeStabilizer(0.74, true);

  const slewPivot = new THREE.Group();
  slewPivot.position.set(1.32, 0.78, 0);
  chassis.add(slewPivot);

  const kingpost = box(0.30, 0.88, 0.36, charcoal, 0.03);
  kingpost.position.set(0.04, 0.20, 0);
  slewPivot.add(kingpost);

  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.14, 0.02, 0);
  slewPivot.add(boomPivot);

  // Authentic curved JCB yellow boom + charcoal industrial trim stripe
  const boomCurvePts = [v3(0, 0, 0), v3(0.58, 0.72, 0), v3(1.18, 1.48, 0), v3(1.66, 1.56, 0)];
  const boomArm = tube(boomCurvePts, 0.12, yellow, 24, false, 12);
  boomArm.scale.set(1, 1, 0.86);
  const boomStripe = tube([v3(0.18, 0.24, 0.095), v3(0.65, 0.82, 0.095), v3(1.22, 1.44, 0.095)], 0.018, charcoal, 16, false, 8);
  boomPivot.add(boomArm, boomStripe);

  const boomBoss = cyl(0.14, 0.14, 0.28, 16, steel);
  boomBoss.rotation.x = Math.PI / 2;
  const boomCylLug = box(0.20, 0.22, 0.22, yellow, 0.02);
  boomCylLug.position.set(0.72, 1.12, 0);
  const dipperLug = box(0.24, 0.24, 0.22, yellow, 0.02);
  dipperLug.position.set(1.02, 1.48, 0);
  boomPivot.add(boomBoss, boomCylLug, dipperLug);

  const dipperPivot = new THREE.Group();
  dipperPivot.position.set(1.66, 1.56, 0);
  boomPivot.add(dipperPivot);

  const dipperHorn = box(0.18, 0.42, 0.18, charcoal, 0.02);
  dipperHorn.position.set(-0.04, 0.16, 0);
  const dipperStick = box(0.21, 1.48, 0.19, charcoal, 0.02);
  dipperStick.position.set(0, -0.66, 0);
  const bucketCylLug = box(0.18, 0.18, 0.18, charcoal, 0.02);
  bucketCylLug.position.set(0.08, 0.28, 0);
  dipperPivot.add(dipperHorn, dipperStick, bucketCylLug);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -1.35, 0);
  dipperPivot.add(bucketPivot);

  const bucketBody = new THREE.Group();
  const bBack = box(0.46, 0.44, 0.54, charcoal, 0.03);
  bBack.position.set(0.18, -0.18, 0);
  const bFloor = box(0.56, 0.10, 0.54, charcoal, 0.02);
  bFloor.position.set(0.24, -0.38, 0);
  const bSideL = box(0.52, 0.42, 0.06, charcoal, 0.02);
  bSideL.position.set(0.22, -0.20, -0.25);
  const bSideR = box(0.52, 0.42, 0.06, charcoal, 0.02);
  bSideR.position.set(0.22, -0.20, 0.25);
  bucketBody.add(bBack, bFloor, bSideL, bSideR);

  for (let i = 0; i < 4; i++) {
    const tooth = box(0.16, 0.055, 0.055, steel, 0.01);
    tooth.position.set(0.54, -0.39, -0.18 + i * 0.12);
    tooth.rotation.z = -0.15;
    bucketBody.add(tooth);
  }
  bucketPivot.add(bucketBody);

  const boulderMount = new THREE.Group();
  boulderMount.position.set(0.32, -0.10, 0);
  bucketPivot.add(boulderMount);

  const boomCyl = buildCylinder(0.74, 0.115, 0.74, 0.052, yellow, steel, chrome, true);
  const dipperCyl = buildCylinder(0.76, 0.072, 0.74, 0.038, yellow, steel, chrome, false);
  const bucketCyl = buildCylinder(0.68, 0.062, 0.68, 0.032, charcoal, steel, chrome, false);
  slewPivot.add(boomCyl.group, dipperCyl.group, bucketCyl.group);

  const hose1 = tube([v3(-0.08, 0.28, -0.08), v3(0.12, 0.72, -0.10), v3(0.42, 0.64, -0.06)], 0.024, hoseMat, 14, false, 8);
  const hose2 = tube([v3(-0.08, 0.28, 0.08), v3(0.14, 0.68, 0.10), v3(0.44, 0.60, 0.06)], 0.024, hoseMat, 14, false, 8);
  slewPivot.add(hose1, hose2);

  const boomCylBase = v3(0.02, 0.66, 0);
  const boomCylTip = v3(0.74, 1.18, 0);
  const dipperCylBase = v3(1.02, 1.54, 0);
  const dipperCylTip = v3(-0.04, 0.32, 0);
  const bucketCylBase = v3(0.08, 0.28, 0);
  const bucketCylTip = v3(-0.05, -0.26, 0);

  const _m = new THREE.Matrix4();
  function toSlewLocal(node, localPt) {
    return localPt.clone().applyMatrix4(node.matrixWorld).applyMatrix4(_m.copy(slewPivot.matrixWorld).invert());
  }

  function setPose({
    t = 0,
    boom = -0.35,
    dipper = 0.55,
    bucket = -0.45,
    slew = 0,
    stabilizers = 0,
    tilt = 0,
    cylinderCutaway = 0,
    oilDirection = 1,   // +1 pushing rod out (base lit amber), -1 pulling rod in (rod-side lit amber)
    overpressure = 0,   // 0..1 crimson stress pulse on hoses & oil
    hoodOpen = 0,       // 0..1 lifts yellow engine hood & front loader arms to reveal Diesel Engine + Gear Pump!
    pumpPressure = 0,   // 0..1 sweeps inside engine bay pressure gauge (32 -> 3,850 PSI)
    spoolOpen = 0,      // 0..1 lifts yellow cab console cover to reveal Spool Valve + joystick linkage!
    spoolPort = 1,      // 0=Boom, 1=Dipper, 2=Bucket active riser pipe
    stabCutaway = 0,    // 0..1 lifts rear right stabilizer yellow cover to reveal inner hydraulic ram!
    reliefOpen = 0,     // 0..1 lifts side hydraulic tank door to reveal Relief Valve + cutaway oil tank!
    reliefValveOpen = 0,// 0..1 compresses helical spring & lifts bronze poppet
    reliefStreamFront = 1, // 0..1 progressive oil stream arcing into tank
  } = {}) {
    const lift = stabilizers * 0.14;
    chassis.position.y = lift;
    chassis.rotation.z = tilt;

    // Lift rear tires slightly off ground when stabilizers plant!
    rearL.position.y = rearTireR + stabilizers * 0.11;
    rearR.position.y = rearTireR + stabilizers * 0.11;

    const legDrop = stabilizers * 0.46;
    stabL.inner.position.y = -legDrop;
    stabR.inner.position.y = -legDrop;

    // Stabilizer outer cover lift-off (glides cleanly off top of frame before hiding!) + expanding amber oil column
    if (stabR.cover) {
      stabR.cover.position.set(0, stabCutaway * 1.35, stabCutaway * 0.42);
      stabR.cover.visible = stabCutaway < 0.96;
    }
    if (stabR.oilCol) {
      const topY = 0.22;
      const botY = 0.05 - legDrop;
      const h = Math.max(0.06, topY - botY);
      stabR.oilCol.scale.y = h / 0.40;
      stabR.oilCol.position.y = botY + h / 2;
      stabR.oilCol.visible = stabCutaway > 0.05;
    }

    // Engine Hood + Front Loader Arm lift-off -> Diesel Engine + Hydraulic Gear Pump + unobstructed Pressure Dial!
    loaderPivot.rotation.z = -hoodOpen * 1.15;
    if (loaderCylR) loaderCylR.visible = hoodOpen < 0.85;
    hoodCover.position.set(0, hoodOpen * 1.45, hoodOpen * 0.24);
    hoodCover.rotation.x = -hoodOpen * 0.24;
    hoodCover.visible = hoodOpen < 0.95;
    drivePulley.rotation.x = t * 5.2;
    pumpGearL.rotation.z = -t * 4.2;
    pumpGearR.rotation.z = t * 4.2 + Math.PI / 10;
    dialNeedlePivot.rotation.z = 2.05 - pumpPressure * 4.0;
    pumpFlowDots.forEach((d, i) => {
      d.visible = hoodOpen > 0.12;
      if (d.visible) {
        const u = ((i / pumpFlowDots.length) + t * 0.38) % 1;
        d.position.copy(pumpOutCurve.getPointAt(u));
        d.position.z = 0.345;
      }
    });

    // Under-Cab Console Panel lift-off -> High Spool Valve + Linked Joystick (100% clear above rear tire!)
    cabPanelR.position.set(0, spoolOpen * 1.48, spoolOpen * 0.36);
    cabPanelR.visible = spoolOpen < 0.96;
    spoolBay.visible = spoolOpen > 0.02;
    const spoolShift = (spoolPort - 1) * 0.10;
    spoolRod.position.x = spoolShift;
    spoolLeverPivot.rotation.z = -spoolShift * 2.2;
    const activeSpoolCurve = spoolPortCurves[Math.max(0, Math.min(2, Math.round(spoolPort)))];
    spoolFlowDots.forEach((d, i) => {
      d.visible = spoolOpen > 0.12;
      if (d.visible) {
        const u = ((i / spoolFlowDots.length) + t * 0.42) % 1;
        d.position.copy(activeSpoolCurve.getPointAt(u));
        d.position.z = 0.085;
      }
    });

    // Side Hydraulic Tank Door lift-off (glides cleanly above bay before hiding!) -> Relief Valve + Cutaway Oil Reservoir!
    tankCoverR.position.set(0, reliefOpen * 1.30, reliefOpen * 0.34);
    tankCoverR.visible = reliefOpen < 0.96;
    reliefPoppet.position.y = -0.07 + reliefValveOpen * 0.10;
    reliefSpring.position.y = -0.01 + reliefValveOpen * 0.10;
    reliefSpring.scale.y = 1.0 - reliefValveOpen * 0.46;
    reliefInletMat.color.set(reliefValveOpen > 0.35 ? '#ff9a1f' : '#ff3b3b');
    reliefInletMat.emissive.set(reliefValveOpen > 0.35 ? '#ff7a00' : '#ff1818');
    reliefInletMat.emissiveIntensity = reliefValveOpen > 0.35 ? 0.76 : (0.65 + 0.35 * Math.sin(t * 14));
    reliefVentDots.forEach((d, i) => {
      const u = ((i / reliefVentDots.length) + t * (0.30 + reliefValveOpen * 0.34)) % 1;
      d.visible = reliefOpen > 0.12 && reliefValveOpen > 0.12 && u <= reliefStreamFront;
      if (d.visible) d.position.copy(reliefVentCurve.getPointAt(u));
    });

    slewPivot.rotation.y = slew;
    boomPivot.rotation.z = boom;
    dipperPivot.rotation.z = dipper;
    bucketPivot.rotation.z = bucket;

    group.updateMatrixWorld(true);

    aimCylinder(boomCyl, boomCylBase, toSlewLocal(boomPivot, boomCylTip));
    aimCylinder(dipperCyl, toSlewLocal(boomPivot, dipperCylBase), toSlewLocal(dipperPivot, dipperCylTip));
    aimCylinder(bucketCyl, toSlewLocal(dipperPivot, bucketCylBase), toSlewLocal(bucketPivot, bucketCylTip));

    if (boomCyl.cutawayShell) {
      // Lift opaque shell completely off-screen before hiding so there is zero 1-frame pop!
      boomCyl.cutawayShell.position.y = boomCyl.barrelLen / 2 + cylinderCutaway * 0.85;
      boomCyl.cutawayShell.position.z = cylinderCutaway * 0.92;
      boomCyl.cutawayShell.visible = cylinderCutaway < 0.92;
    }

    // Animate glowing oil flow beads inside the active Boom Cylinder chamber during closeup!
    if (boomCyl.flowDots && boomCyl.flowDots.length) {
      const rodY = boomCyl.rodGroup.position.y;
      const pushing = oilDirection >= 0;
      boomCyl.flowDots.forEach((d, i) => {
        d.visible = cylinderCutaway > 0.15;
        if (!d.visible) return;
        const u = ((i / boomCyl.flowDots.length) + t * 0.55) % 1;
        if (pushing) {
          d.position.set(Math.sin(i * 2.1) * 0.032, 0.08 + u * Math.max(0.06, rodY - 0.10), 0.072);
        } else {
          const topStart = boomCyl.barrelLen - 0.10;
          const topSpan = Math.max(0.06, topStart - (rodY + 0.11));
          d.position.set(Math.sin(i * 2.1) * 0.032, topStart - u * topSpan, 0.072);
        }
      });
    }

    // Recompute world matrices after aiming cylinders so HUD pointers are 100% deterministic
    group.updateMatrixWorld(true);

    // Smooth two-chamber directional oil cross-fade (oilDirection in [-1..+1]) + overpressure red warning
    if (boomCyl.oilMat && boomCyl.rodOilMat) {
      if (overpressure > 0.05) {
        boomCyl.oilMat.color.set('#ff3b3b');
        boomCyl.oilMat.emissive.set('#ff1c1c');
        boomCyl.oilMat.emissiveIntensity = 0.6 + overpressure * 0.9;
        hoseMat.emissive.set('#ff2222');
        hoseMat.emissiveIntensity = overpressure * 1.1;
      } else {
        hoseMat.emissive.set('#000000');
        hoseMat.emissiveIntensity = 0;
        const pK = THREE.MathUtils.clamp((oilDirection + 1) * 0.5, 0, 1); // 1 = push (base amber), 0 = pull (rod amber)
        const cAmber = new THREE.Color('#ff9a1f'), cBlue = new THREE.Color('#5882a6');
        const eAmber = new THREE.Color('#ff7a00'), eBlue = new THREE.Color('#264966');
        boomCyl.oilMat.color.copy(cBlue).lerp(cAmber, pK);
        boomCyl.oilMat.emissive.copy(eBlue).lerp(eAmber, pK);
        boomCyl.oilMat.emissiveIntensity = THREE.MathUtils.lerp(0.18, 0.80, pK);
        boomCyl.rodOilMat.color.copy(cAmber).lerp(cBlue, pK);
        boomCyl.rodOilMat.emissive.copy(eAmber).lerp(eBlue, pK);
        boomCyl.rodOilMat.emissiveIntensity = THREE.MathUtils.lerp(0.80, 0.18, pK);
      }
    }
  }

  setPose();
  shadowAll(group);

  return {
    group,
    chassis,
    wheelsGroup,
    frontR,
    rearR,
    pumpGroup,
    spoolRod,
    reliefPoppet,
    reliefSpring,
    boomArm,
    dipperStick,
    bucketBody,
    boomCyl,
    dipperCyl,
    bucketCyl,
    stabL,
    stabR,
    boulderMount,
    setPose,
  };
}

// ---------- Beat 1b: Green farm tractor pulling steel cable that snaps ----------
export function makeTractorCable() {
  const group = new THREE.Group();
  const green = MAT.paint('#3f7841', 0.60, 0.10);
  const charcoal = MAT.paint('#282b30', 0.68, 0.12);
  const wheelY = MAT.paint('#d9b648', 0.62, 0.10);
  const steel = MAT.steel(0.28);
  const rubber = MAT.rubber('#1c1d20');

  const tractor = new THREE.Group();
  const rL = makeTire(0.62, 0.34, 0.30, 14, rubber, wheelY, steel); rL.position.set(0.55, 0.62, -0.78);
  const rR = makeTire(0.62, 0.34, 0.30, 14, rubber, wheelY, steel); rR.position.set(0.55, 0.62, 0.78);
  const fL = makeTire(0.38, 0.20, 0.20, 12, rubber, wheelY, steel); fL.position.set(-0.95, 0.38, -0.68);
  const fR = makeTire(0.38, 0.20, 0.20, 12, rubber, wheelY, steel); fR.position.set(-0.95, 0.38, 0.68);
  const body = box(1.85, 0.58, 0.82, green, 0.04); body.position.set(-0.22, 0.96, 0);
  const grille = box(0.08, 0.50, 0.74, charcoal, 0.02); grille.position.set(-1.16, 0.94, 0);
  const ex = cyl(0.04, 0.045, 0.72, 10, charcoal); ex.position.set(-0.68, 1.56, -0.22);
  const seat = box(0.36, 0.34, 0.42, charcoal, 0.03); seat.position.set(0.52, 1.38, 0);
  const rollBar = box(0.08, 0.92, 0.96, charcoal, 0.02); rollBar.position.set(0.72, 1.66, 0);
  tractor.add(rL, rR, fL, fR, body, grille, ex, seat, rollBar);
  tractor.position.set(-0.95, 0, 0);
  group.add(tractor);

  const boulder = makeBoulder(77);
  boulder.position.set(1.10, 0.34, 0);
  group.add(boulder);

  // Thick, elevated two-piece steel cable so strain & violent snap read clearly at phone size!
  const cableMat = new THREE.MeshStandardMaterial({ color: '#d8dde2', roughness: 0.28, metalness: 0.9, emissive: '#000000' });
  const cabL = cyl(0.042, 0.042, 0.95, 12, cableMat); cabL.rotation.z = Math.PI / 2;
  const cabR = cyl(0.042, 0.042, 0.95, 12, cableMat); cabR.rotation.z = Math.PI / 2;
  cabL.position.set(-0.08, 0.68, 0);
  cabR.position.set(0.76, 0.68, 0);
  group.add(cabL, cabR);

  // Bright snap spark burst spheres
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffcf48' });
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), sparkMat);
    s.userData.dir = v3(Math.cos(i * 1.1) * 0.55, 0.30 + (i % 4) * 0.22, Math.sin(i * 1.7) * 0.55);
    s.userData.fx = true;
    s.visible = false;
    group.add(s);
    return s;
  });

  function update(strain = 0, snap = 0) {
    tractor.position.x = -0.95 - strain * 0.14 - snap * 0.35;
    rL.rotation.z = strain * 1.4 + snap * 3.2;
    rR.rotation.z = strain * 1.4 + snap * 3.2;
    cableMat.emissive.set('#ff2b2b');
    cableMat.emissiveIntensity = strain * (1 - snap * 0.5) * 1.25;

    if (snap <= 0.01) {
      cabL.position.set(-0.08 - strain * 0.05, 0.68, 0);
      cabL.rotation.z = Math.PI / 2;
      cabR.position.set(0.76, 0.68, 0);
      cabR.rotation.z = Math.PI / 2;
      sparks.forEach(s => { s.visible = false; });
    } else {
      cabL.position.set(-0.34 - snap * 0.28, 0.64 - snap * 0.24, 0);
      cabL.rotation.z = Math.PI / 2 + snap * 0.62;
      cabR.position.set(0.92, 0.62 - snap * 0.26, 0);
      cabR.rotation.z = Math.PI / 2 - snap * 0.68;
      sparks.forEach(s => {
        s.visible = snap < 0.88;
        s.position.set(0.36, 0.68, 0).addScaledVector(s.userData.dir, snap * 1.8);
        s.scale.setScalar(Math.max(0.01, 1 - snap * 1.1));
      });
    }
  }

  shadowAll(group);
  return { group, tractor, boulder, update };
}

// ---------- Beat 2: Air Syringe (squish) + Pascal 2-Cylinder Hydraulic Oil Press (1x -> 100x) ----------
export function makePascalRig() {
  const group = new THREE.Group();
  const benchMat = MAT.paint('#7a7d82', 0.72, 0.12);
  const steel = MAT.steel(0.24);
  const bronze = MAT.copper();
  const glass = MAT.glass();
  const oilMat = new THREE.MeshStandardMaterial({
    color: '#ff9a1f',
    emissive: '#ff7a00',
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });
  const airMat = new THREE.MeshStandardMaterial({
    color: '#b8c4cf',
    emissive: '#ff3b3b',
    emissiveIntensity: 0,
    transparent: true,
    opacity: 0.45,
    roughness: 0.5,
  });

  // Grounded concrete test plinth
  const plinth = box(3.2, 0.32, 1.4, benchMat, 0.03);
  plinth.position.set(0, 0.16, 0);
  group.add(plinth);

  // Small 1x cylinder (left x = -0.85) & wide 100x cylinder (right x = +0.65)
  const smallGlass = cyl(0.16, 0.16, 1.05, 24, glass);
  smallGlass.position.set(-0.85, 0.85, 0);
  smallGlass.userData.fx = true;
  const smallBase = cyl(0.20, 0.22, 0.12, 20, steel);
  smallBase.position.set(-0.85, 0.38, 0);

  const bigGlass = cyl(0.52, 0.52, 0.95, 28, glass);
  bigGlass.position.set(0.65, 0.80, 0);
  bigGlass.userData.fx = true;
  const bigBase = cyl(0.56, 0.58, 0.12, 24, steel);
  bigBase.position.set(0.65, 0.38, 0);

  // Connecting steel/glass pipe along bottom
  const pipePts = [v3(-0.85, 0.44, 0), v3(-0.45, 0.44, 0), v3(0.15, 0.44, 0), v3(0.65, 0.44, 0)];
  const connPipe = tube(pipePts, 0.055, steel, 20, false, 12);
  const pipeCurve = new THREE.CatmullRomCurve3(pipePts);

  // Moving pistons (compact small rod so cap stays inside frame during full stroke!)
  const smallPiston = new THREE.Group();
  const spHead = cyl(0.145, 0.145, 0.10, 20, bronze);
  const spRod = cyl(0.045, 0.045, 0.42, 14, steel); spRod.position.y = 0.24;
  const spCap = cyl(0.15, 0.15, 0.06, 18, bronze); spCap.position.y = 0.46;
  smallPiston.add(spHead, spRod, spCap);
  smallPiston.position.set(-0.85, 1.15, 0);

  const bigPiston = new THREE.Group();
  const bpHead = cyl(0.49, 0.49, 0.12, 26, steel);
  const bpPad = cyl(0.52, 0.52, 0.06, 26, bronze); bpPad.position.y = 0.14;
  const loadBoulder = makeBoulder(77);
  loadBoulder.scale.setScalar(0.85);
  loadBoulder.position.set(0, 0.50, 0);
  bigPiston.add(bpHead, bpPad, loadBoulder);
  bigPiston.position.set(0.65, 0.56, 0);

  // Fluid columns inside both cylinders
  const smallFluid = cyl(0.14, 0.14, 1.0, 20, oilMat);
  smallFluid.position.set(-0.85, 0.72, 0);
  const bigFluid = cyl(0.48, 0.48, 1.0, 24, oilMat);
  bigFluid.position.set(0.65, 0.48, 0);

  // Slow readable amber oil flow spheres (FLOW_SPEED ~ 0.03–0.05)
  const flowDots = Array.from({ length: 18 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), oilMat);
    d.userData.fx = true;
    group.add(d);
    return d;
  });

  group.add(smallGlass, smallBase, bigGlass, bigBase, connPipe, smallPiston, bigPiston, smallFluid, bigFluid);

  const highlightTarget = new THREE.Group();
  highlightTarget.add(connPipe);
  group.add(highlightTarget);

  function update(modeAir, push, t) {
    // modeAir = true: air squishes uselessly (big piston stays flat, red pulse)
    // modeAir = false: incompressible glowing amber oil lifts the 5-ton boulder cleanly!
    const mat = modeAir ? airMat : oilMat;
    smallFluid.material = mat;
    bigFluid.material = mat;
    if (modeAir) {
      airMat.emissiveIntensity = push * (0.45 + 0.35 * Math.sin(t * 10));
    }

    const smallY = 1.24 - push * 0.62;
    const bigY = modeAir ? 0.56 + push * 0.04 : 0.56 + push * 0.62;

    smallPiston.position.y = smallY;
    bigPiston.position.y = bigY;

    const sH = Math.max(0.08, smallY - 0.42);
    smallFluid.scale.y = sH;
    smallFluid.position.y = 0.42 + sH / 2;

    const bH = Math.max(0.08, bigY - 0.42);
    bigFluid.scale.y = bH;
    bigFluid.position.y = 0.42 + bH / 2;

    flowDots.forEach((d, i) => {
      d.visible = !modeAir;
      const u = ((i / flowDots.length) + t * 0.22) % 1;
      d.position.copy(pipeCurve.getPointAt(u));
      d.position.z = 0.06; // camera side of pipe so clearly visible!
    });
  }

  shadowAll(group);
  return { group, bigPiston, smallPiston, connPipe, update };
}

// ---------- Beat 3a: Car Tire (32 PSI) vs Cutaway Steel/Bronze Gear Pump (3,850 PSI) ----------
export function makePumpRig() {
  const group = new THREE.Group();
  const plinth = box(3.4, 0.32, 1.5, MAT.paint('#7a7d82', 0.72, 0.12), 0.03);
  plinth.position.set(0, 0.16, 0);
  group.add(plinth);

  const steel = MAT.steel(0.22);
  const bronze = MAT.copper();
  const darkMetal = MAT.paint('#343940', 0.58, 0.15);
  const rubber = MAT.rubber('#1c1d20');
  const oilMat = new THREE.MeshStandardMaterial({ color: '#ff9a1f', emissive: '#ff7a00', emissiveIntensity: 0.78, roughness: 0.2 });

  // Left: Car Tire reference (32 PSI)
  const carTire = makeTire(0.42, 0.25, 0.22, 12, rubber, steel, steel);
  carTire.position.set(-0.98, 0.74, 0);
  group.add(carTire);

  // Center/Right: Open opaque cutaway External Gear Pump housing
  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(0.45, 0.88, 0);
  const casing = box(1.18, 0.92, 0.32, darkMetal, 0.06);
  casing.position.set(0, 0, -0.14);
  pumpGroup.add(casing);

  function makeGear(mat, teeth = 10) {
    const g = new THREE.Group();
    const core = cyl(0.24, 0.24, 0.22, 20, mat); core.rotation.x = Math.PI / 2;
    const shaft = cyl(0.08, 0.08, 0.28, 14, steel); shaft.rotation.x = Math.PI / 2;
    g.add(core, shaft);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const tooth = box(0.085, 0.11, 0.20, mat, 0.01);
      tooth.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0);
      tooth.rotation.z = a + Math.PI / 2;
      g.add(tooth);
    }
    return g;
  }

  // Two-tone steel vs bronze meshing gears (Explained In Bitz readability!)
  const gearTop = makeGear(steel, 10);
  gearTop.position.set(-0.26, 0, 0.06);
  const gearBot = makeGear(bronze, 10);
  gearBot.position.set(0.26, 0, 0.06);
  pumpGroup.add(gearTop, gearBot);

  // High-pressure outlet pipe + amber oil flow dots
  const outPts = [v3(0.45, 1.32, 0.06), v3(0.45, 1.72, 0.06), v3(1.15, 1.72, 0.06)];
  const outCurve = new THREE.CatmullRomCurve3(outPts);
  const outPipe = tube(outPts, 0.065, steel, 16, false, 12);
  group.add(pumpGroup, outPipe);

  // Physical Pressure Dial Gauge above pump
  const dialFace = cyl(0.28, 0.28, 0.06, 28, MAT.paint('#ece8dc', 0.65, 0));
  dialFace.rotation.x = Math.PI / 2;
  dialFace.position.set(1.15, 1.72, 0.04);
  const dialRim = cyl(0.31, 0.31, 0.04, 28, darkMetal);
  dialRim.rotation.x = Math.PI / 2;
  dialRim.position.set(1.15, 1.72, 0.01);
  const needlePivot = new THREE.Group();
  needlePivot.position.set(1.15, 1.72, 0.09);
  const needle = box(0.025, 0.22, 0.015, MAT.paint('#d92b2b', 0.5, 0));
  needle.position.y = 0.09;
  needlePivot.add(needle);
  group.add(dialFace, dialRim, needlePivot);

  const flowDots = Array.from({ length: 14 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), oilMat);
    d.userData.fx = true;
    group.add(d);
    return d;
  });

  function update(t, pressureNorm) {
    gearTop.rotation.z = -t * 3.6;
    gearBot.rotation.z = t * 3.6 + Math.PI / 10;
    needlePivot.rotation.z = 2.1 - pressureNorm * 4.1; // sweeps left (32 PSI) -> right (3,850 PSI)
    flowDots.forEach((d, i) => {
      const u = ((i / flowDots.length) + t * 0.32) % 1;
      d.position.copy(outCurve.getPointAt(u));
      d.position.z = 0.14;
    });
  }

  shadowAll(group);
  return { group, pumpGroup, update };
}

// ---------- Beat 4: Opaque Cutaway Spool Valve Manifold ----------
export function makeSpoolValveRig() {
  const group = new THREE.Group();
  const steel = MAT.steel(0.22);
  const bronze = MAT.copper();
  const blockMat = MAT.paint('#40464e', 0.60, 0.15);
  const yellow = MAT.paint('#cf9b26', 0.58, 0.12);
  const oilMat = new THREE.MeshStandardMaterial({ color: '#ff9a1f', emissive: '#ff7a00', emissiveIntensity: 0.78, roughness: 0.2 });

  const plinth = box(3.0, 0.30, 1.3, MAT.paint('#7a7d82', 0.72, 0.12), 0.03);
  plinth.position.set(0, 0.15, 0);
  group.add(plinth);

  // Back wall of cutaway manifold block + 3 bronze-rimmed outlet ports with cutaway steel pipes (so beads flow inside pipes!)
  const manifold = box(2.15, 0.92, 0.34, blockMat, 0.04);
  manifold.position.set(0, 0.96, -0.16);
  const seam = box(2.18, 0.03, 0.36, steel);
  seam.position.set(0, 1.38, -0.16);
  group.add(manifold, seam);

  const riserMat = new THREE.MeshStandardMaterial({ color: '#cfd5da', roughness: 0.28, metalness: 0.9, side: THREE.DoubleSide });
  const portXs = [-0.62, 0.0, 0.62];
  const portCurves = [];
  portXs.forEach(px => {
    const collar = cyl(0.11, 0.11, 0.24, 16, bronze);
    collar.position.set(px, 1.50, 0.02);
    // Double-sided open-front cutaway steel half-pipe cradling the back of the rising amber oil beads!
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.82, 18, 1, true, Math.PI * 0.5, Math.PI),
      riserMat
    );
    riser.position.set(px, 1.92, 0.08);
    group.add(collar, riser);
    portCurves.push(new THREE.CatmullRomCurve3([v3(px, 0.96, 0.08), v3(px, 1.54, 0.08), v3(px, 2.26, 0.08)]));
  });

  // Sliding brushed-steel Spool Valve rod with 3 bronze machined lands
  const spoolRod = new THREE.Group();
  const rodCore = cyl(0.055, 0.055, 2.25, 16, steel);
  rodCore.rotation.z = Math.PI / 2;
  spoolRod.add(rodCore);
  [-0.62, 0.0, 0.62].forEach(lx => {
    const land = cyl(0.125, 0.125, 0.22, 18, bronze);
    land.rotation.z = Math.PI / 2;
    land.position.x = lx;
    spoolRod.add(land);
  });
  spoolRod.position.set(0, 0.96, 0.05);
  group.add(spoolRod);

  // Operator cab joystick lever linked on left
  const leverPivot = new THREE.Group();
  leverPivot.position.set(-1.18, 0.96, 0.05);
  const stick = cyl(0.025, 0.025, 0.65, 10, steel); stick.position.y = 0.32;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), yellow); knob.position.y = 0.66;
  leverPivot.add(stick, knob);
  group.add(leverPivot);

  const dots = Array.from({ length: 12 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), oilMat);
    d.userData.fx = true;
    group.add(d);
    return d;
  });

  function update(t, activePortIdx) {
    // Shift spool rod cleanly so active port aligns with open valley
    const shift = (activePortIdx - 1) * 0.24;
    spoolRod.position.x = shift;
    leverPivot.rotation.z = -shift * 1.4;
    const curve = portCurves[Math.max(0, Math.min(2, activePortIdx))];
    dots.forEach((d, i) => {
      const u = ((i / dots.length) + t * 0.38) % 1;
      d.position.copy(curve.getPointAt(u));
      d.position.z = 0.14;
    });
  }

  shadowAll(group);
  return { group, spoolRod, update };
}

// ---------- Beat 7b: Spring-Loaded Relief Valve Cutaway ----------
export function makeReliefValveRig() {
  const group = new THREE.Group();
  const steel = MAT.steel(0.22);
  const bronze = MAT.copper();
  const darkMetal = MAT.paint('#3a4048', 0.60, 0.15);
  const tankMat = MAT.paint('#565e68', 0.65, 0.12);

  const oilMat = new THREE.MeshStandardMaterial({ color: '#ff9a1f', emissive: '#ff7a00', emissiveIntensity: 0.8, roughness: 0.2 });
  const inletMat = new THREE.MeshStandardMaterial({ color: '#ff4233', emissive: '#ff2020', emissiveIntensity: 0.7, roughness: 0.25 });

  const plinth = box(2.8, 0.28, 1.3, MAT.paint('#7a7d82', 0.72, 0.12), 0.03);
  plinth.position.set(0, 0.14, 0);
  group.add(plinth);

  // Cutaway valve body
  const body = box(1.35, 1.45, 0.34, darkMetal, 0.05);
  body.position.set(-0.25, 1.05, -0.15);
  group.add(body);

  // High-pressure inlet line from left
  const inletPipe = cyl(0.085, 0.085, 0.72, 16, inletMat);
  inletPipe.rotation.z = Math.PI / 2;
  inletPipe.position.set(-0.78, 0.82, 0.04);
  group.add(inletPipe);

  // Bronze conical poppet + helical coiled steel spring above it!
  const poppet = new THREE.Group();
  const cone = cyl(0.05, 0.16, 0.22, 20, bronze);
  const stem = cyl(0.045, 0.045, 0.22, 14, steel); stem.position.y = 0.18;
  poppet.add(cone, stem);
  poppet.position.set(-0.25, 0.86, 0.05);
  group.add(poppet);

  // Helical steel spring built with CatmullRomCurve3
  const helixPts = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const a = u * Math.PI * 2 * 6;
    helixPts.push(v3(Math.cos(a) * 0.12, u * 0.62, Math.sin(a) * 0.12));
  }
  const spring = tube(helixPts, 0.022, steel, 64, false, 8);
  spring.position.set(-0.25, 1.02, 0.05);
  group.add(spring);

  // Return chute & open oil tank on right
  const tank = box(0.92, 0.54, 0.72, tankMat, 0.03);
  tank.position.set(0.85, 0.55, 0);
  const tankOil = box(0.82, 0.22, 0.62, oilMat);
  tankOil.position.set(0.85, 0.62, 0.02);
  group.add(tank, tankOil);

  const ventCurve = new THREE.CatmullRomCurve3([v3(-0.25, 0.82, 0.12), v3(0.32, 0.88, 0.12), v3(0.75, 0.80, 0.12), v3(0.85, 0.66, 0.12)]);
  const ventDots = Array.from({ length: 14 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), oilMat);
    d.userData.fx = true;
    group.add(d);
    return d;
  });

  function update(t, openAmt, streamFront = 1.0) {
    // openAmt: 0 = shut (high red pressure), 1 = spring compressed & venting golden oil safely!
    poppet.position.y = 0.86 + openAmt * 0.28;
    spring.position.y = 1.02 + openAmt * 0.28;
    spring.scale.y = 1.0 - openAmt * 0.44;

    inletMat.color.set(openAmt > 0.35 ? '#ff9a1f' : '#ff3b3b');
    inletMat.emissive.set(openAmt > 0.35 ? '#ff7a00' : '#ff1818');
    inletMat.emissiveIntensity = openAmt > 0.35 ? 0.72 : (0.65 + 0.35 * Math.sin(t * 14));

    ventDots.forEach((d, i) => {
      const u = ((i / ventDots.length) + t * (0.28 + openAmt * 0.32)) % 1;
      d.visible = openAmt > 0.12 && u <= streamFront;
      d.position.copy(ventCurve.getPointAt(u));
    });
  }

  shadowAll(group);
  return { group, poppet, spring, update };
}
