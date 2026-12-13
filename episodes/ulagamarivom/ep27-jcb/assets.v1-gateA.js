// Procedural Three.js models for Episode 027 (JCB 3DX Backhoe Loader & TN Roadside Dig).
import * as THREE from 'three';
import { MAT, box, tube, shadowAll, mulberry32 } from '/engine/materials.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function cyl(rt, rb, h, segs, mat) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
}

// Create a chunky treaded tractor/JCB tire centered at origin, rotating around Z (axle along Z)
function makeTire(outerR, rimR, width, lugs, matRubber, matYellow, matSteel) {
  const g = new THREE.Group();
  const tire = cyl(outerR, outerR, width, 28, matRubber);
  tire.rotation.x = Math.PI / 2;
  g.add(tire);

  // Sidewall bevels
  const side = cyl(outerR * 0.94, outerR * 0.94, width * 1.06, 24, matRubber);
  side.rotation.x = Math.PI / 2;
  g.add(side);

  // Angled tractor tread lugs
  for (let i = 0; i < lugs; i++) {
    const a = (i / lugs) * Math.PI * 2;
    const lug = box(outerR * 0.14, 0.045, width * 0.92, matRubber, 0.01);
    lug.position.set(Math.cos(a) * (outerR + 0.01), Math.sin(a) * (outerR + 0.01), 0);
    lug.rotation.z = a + Math.PI / 2;
    lug.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.25;
    g.add(lug);
  }

  // Yellow wheel dish + hub + lug bolts
  const dish = cyl(rimR, rimR, width * 1.09, 20, matYellow);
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

// Faceted weathered granite boulder (~1.0 m wide, ~5-ton roadside rock look)
export function makeBoulder(seed = 77) {
  const g = new THREE.Group();
  const geo = new THREE.DodecahedronGeometry(0.48, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Purely position-based deterministic displacement so shared face vertices never tear apart!
    const n = 0.88 + 0.16 * Math.sin(x * 5.2 + seed) * Math.cos(z * 4.7 - seed * 0.5) + 0.08 * Math.sin(y * 6.4);
    pos.setXYZ(i, x * n * 1.18, y * n * 0.86, z * n * 1.05);
  }
  geo.computeVertexNormals();
  const rockMat = MAT.paint('#787570', 0.9, 0.02);
  const mesh = new THREE.Mesh(geo, rockMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  // Dusty red-earth smear near base
  const dustCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), MAT.paint('#8a5f47', 0.94, 0));
  dustCap.scale.set(1.25, 0.36, 1.15);
  dustCap.position.set(0.04, -0.22, 0.02);
  g.add(dustCap);

  shadowAll(g);
  return g;
}

export function makeRoadside() {
  const root = new THREE.Group();

  // Muted natural terracotta/laterite so after Grade 1.55x saturation it reads as warm TN red soil (not neon orange)
  const redEarth = MAT.paint('#8f5e44', 0.93, 0);
  const dryDirt = MAT.paint('#967c62', 0.92, 0);
  const subSoil = MAT.paint('#6c4532', 0.95, 0);
  const tarmac = MAT.paint('#464a50', 0.86, 0);
  const kerbY = MAT.paint('#cfa43a', 0.84, 0);
  const kerbW = MAT.paint('#dcd8ce', 0.86, 0);
  const wallMat = MAT.paint('#d8d0c0', 0.88, 0);
  const copingMat = MAT.paint('#935440', 0.88, 0);
  const steelMat = MAT.steel(0.3);
  const leafMat = MAT.paint('#4b6b3b', 0.86, 0);
  const trunkMat = MAT.paint('#645040', 0.92, 0);

  // Main ground slabs framing an open roadside trench around x=[0.6, 2.3], z=[-0.7, 0.7]
  const groundBack = box(22, 0.6, 10, redEarth);
  groundBack.position.set(0, -0.3, -5.7);
  root.add(groundBack);

  const groundFront = box(22, 0.6, 10, redEarth);
  groundFront.position.set(0, -0.3, 5.7);
  root.add(groundFront);

  const groundLeft = box(10, 0.6, 1.4, redEarth);
  groundLeft.position.set(-4.4, -0.3, 0);
  root.add(groundLeft);

  const groundRight = box(10, 0.6, 1.4, redEarth);
  groundRight.position.set(7.3, -0.3, 0);
  root.add(groundRight);

  // Trench floor + darker subsoil step walls
  const trenchFloor = box(2.2, 0.2, 1.8, subSoil);
  trenchFloor.position.set(1.45, -0.52, 0);
  root.add(trenchFloor);

  // Dug dirt berm kept clear behind & to the right of the trench (not blocking front crowbar view!)
  const rnd = mulberry32(19);
  for (let i = 0; i < 10; i++) {
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + rnd() * 0.10, 1), i % 2 === 0 ? dryDirt : redEarth);
    mound.scale.set(1.5, 0.45, 1.2);
    mound.position.set(0.85 + rnd() * 1.8, 0.01, -0.95 - rnd() * 0.25);
    root.add(mound);
  }

  // Asphalt road running along back-left (z = -2.8) + yellow/white roadside kerbs
  const road = box(22, 0.05, 3.2, tarmac);
  road.position.set(0, 0.01, -3.1);
  root.add(road);

  for (let i = -8; i <= 8; i++) {
    const k = box(0.76, 0.12, 0.18, i % 2 === 0 ? kerbY : kerbW, 0.015);
    k.position.set(i * 0.8, 0.06, -1.46);
    root.add(k);
  }

  // Tamil Nadu weathered compound wall along z = -5.2
  const wall = box(20, 1.55, 0.22, wallMat);
  wall.position.set(0, 0.77, -5.2);
  root.add(wall);

  const coping = box(20, 0.1, 0.28, copingMat, 0.01);
  coping.position.set(0, 1.58, -5.2);
  root.add(coping);

  // Roadside neem & coconut trees behind wall
  const treeXs = [-5.2, -2.4, 1.2, 4.4, 7.2];
  treeXs.forEach((tx, idx) => {
    const h = 2.8 + (idx % 2) * 0.9;
    const trunk = cyl(0.11, 0.16, h, 10, trunkMat);
    trunk.position.set(tx, h / 2, -6.4 - (idx % 2) * 0.6);
    trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
    root.add(trunk);

    for (let c = 0; c < 4; c++) {
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (c % 2) * 0.22, 1), leafMat);
      canopy.position.set(
        tx + Math.cos(c * 1.6) * 0.45,
        h + 0.15 + (c % 2) * 0.25,
        -6.4 - (idx % 2) * 0.6 + Math.sin(c * 1.6) * 0.45
      );
      root.add(canopy);
    }
  });

  // Loose rubble stones around trench
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + rnd() * 0.07, 0), MAT.paint('#7e7b74', 0.9, 0));
    s.position.set(0.4 + rnd() * 2.1, 0.04, (rnd() - 0.5) * 2.2);
    if (Math.abs(s.position.z) < 0.65 && s.position.x > 0.7 && s.position.x < 2.1) s.position.y = -0.38;
    root.add(s);
  }

  // 3 steel crowbars jammed & visibly bent under the boulder at Frame 0 (clear of trench edge)
  const crowbars = new THREE.Group();
  const barSpecs = [
    { x: 1.08, z: -0.26, ry: -0.24 },
    { x: 1.04, z: 0.02, ry: 0.04 },
    { x: 1.10, z: 0.30, ry: 0.28 },
  ];
  barSpecs.forEach(sp => {
    const bar = new THREE.Group();
    const shaft = tube([v3(0, 0, 0), v3(-0.42, 0.34, 0), v3(-0.92, 0.76, 0)], 0.022, steelMat, 16, false, 10);
    const tip = box(0.08, 0.018, 0.048, steelMat);
    tip.position.set(0.03, -0.01, 0);
    tip.rotation.z = -0.25;
    bar.add(shaft, tip);
    bar.position.set(sp.x, -0.26, sp.z);
    bar.rotation.y = sp.ry;
    crowbars.add(bar);
  });
  root.add(crowbars);

  // Giant 5-ton boulder
  const boulder = makeBoulder(77);
  boulder.position.set(1.42, -0.08, 0);
  root.add(boulder);

  shadowAll(root);
  return { root, boulder, crowbars };
}

// Helper: aim a hydraulic cylinder group at target pin from base pin, extending rod length cleanly
function aimCylinder(cylObj, baseWorld, targetWorld) {
  const dir = targetWorld.clone().sub(baseWorld);
  const dist = dir.length();
  cylObj.group.position.copy(baseWorld);
  cylObj.group.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.normalize());
  const rodOffset = Math.max(0.05, dist - cylObj.rodLen);
  cylObj.rodGroup.position.y = rodOffset;
  if (cylObj.oilCol) {
    const oilH = Math.max(0.08, Math.min(cylObj.barrelLen - 0.1, rodOffset - 0.04));
    cylObj.oilCol.scale.y = oilH / cylObj.oilBaseH;
    cylObj.oilCol.position.y = 0.06 + oilH / 2;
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
    // Back half-shell stays fixed; front half-shell (`cutawayShell`) lifts cleanly off to show piston & glowing amber oil!
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR, barrelR, barrelLen, 20, 1, false, Math.PI * 0.5, Math.PI),
      barrelMat
    );
    backShell.position.y = barrelLen / 2;
    group.add(backShell);

    // Thick inner steel liner wall
    const innerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR * 0.84, barrelR * 0.84, barrelLen * 0.94, 18, 1, true, Math.PI * 0.5, Math.PI),
      matSteel
    );
    innerWall.position.y = barrelLen / 2;
    group.add(innerWall);
  }

  // End cap & gland collar
  const baseCap = cyl(barrelR * 1.12, barrelR * 1.12, 0.07, 16, matSteel);
  baseCap.position.y = 0.035;
  const gland = cyl(barrelR * 1.1, barrelR * 1.1, 0.08, 16, matSteel);
  gland.position.y = barrelLen - 0.04;
  group.add(baseCap, gland);

  // Removable front cutaway cover panel (lifts outward cleanly when cylinderCutaway > 0)
  let cutawayShell = null;
  let oilCol = null;
  let oilBaseH = 0.4;
  if (withCutaway) {
    cutawayShell = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelR * 1.03, barrelR * 1.03, barrelLen * 0.86, 20, 1, false, -Math.PI * 0.5, Math.PI),
      barrelMat
    );
    cutawayShell.position.y = barrelLen / 2;
    group.add(cutawayShell);

    const oilMat = new THREE.MeshStandardMaterial({
      color: '#ff9a1f',
      emissive: '#ff7a00',
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.05,
    });
    oilCol = cyl(barrelR * 0.78, barrelR * 0.78, oilBaseH, 16, oilMat);
    oilCol.position.y = 0.06 + oilBaseH / 2;
    group.add(oilCol);
  }

  // Moving piston head + chrome rod
  const rodGroup = new THREE.Group();
  const pistonHead = cyl(barrelR * 0.81, barrelR * 0.81, 0.09, 18, matSteel);
  pistonHead.position.y = 0.045;
  const pistonSeal = cyl(barrelR * 0.83, barrelR * 0.83, 0.025, 18, MAT.rubber('#1c1c1e'));
  pistonSeal.position.y = 0.045;
  const rod = cyl(rodR, rodR, rodLen, 16, matChrome);
  rod.position.y = rodLen / 2;
  const eye = cyl(rodR * 1.9, rodR * 1.9, rodR * 2.2, 14, matSteel);
  eye.rotation.x = Math.PI / 2;
  eye.position.y = rodLen;
  rodGroup.add(pistonHead, pistonSeal, rod, eye);
  group.add(rodGroup);

  shadowAll(group);
  return { group, rodGroup, cutawayShell, oilCol, oilBaseH, barrelLen, rodLen };
}

export function makeJcb3dx() {
  const group = new THREE.Group();

  const yellow = MAT.paint('#cf9b26', 0.58, 0.12);
  const darkYellow = MAT.paint('#b3821c', 0.62, 0.12);
  const charcoal = MAT.paint('#25282c', 0.66, 0.12);
  const steel = MAT.steel(0.24);
  const chrome = MAT.chrome();
  const rubber = MAT.rubber('#1b1c1f');
  const glass = MAT.glass();
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#ff9d1c',
    emissive: '#ff8000',
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });

  // Wheels stay on ground (y = 0); chassis lifts when stabilizers deploy
  const wheelsGroup = new THREE.Group();
  group.add(wheelsGroup);

  // JCB faces -X (front loader at -X, rear backhoe arm at +X pointing toward trench!)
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

  // Chassis group (tilts/lifts cleanly around rear/front wheelbase)
  const chassis = new THREE.Group();
  group.add(chassis);

  // Lower frame rails & axles
  const mainFrame = box(2.6, 0.34, 1.02, charcoal, 0.03);
  mainFrame.position.set(-0.35, 0.62, 0);
  chassis.add(mainFrame);

  const sideTankL = box(1.15, 0.42, 0.28, charcoal, 0.03);
  sideTankL.position.set(-0.32, 0.64, -0.66);
  const sideTankR = box(1.15, 0.42, 0.28, charcoal, 0.03);
  sideTankR.position.set(-0.32, 0.64, 0.66);
  chassis.add(sideTankL, sideTankR);

  // Sloped yellow diesel engine bonnet (-X front)
  const bonnet = box(1.25, 0.64, 0.96, yellow, 0.05);
  bonnet.position.set(-1.05, 1.10, 0);
  bonnet.rotation.z = 0.10;
  chassis.add(bonnet);

  // Dark side engine louvers + black nose grille
  const grille = box(0.08, 0.56, 0.86, charcoal, 0.02);
  grille.position.set(-1.68, 1.04, 0);
  const sideVentL = box(0.75, 0.32, 0.04, charcoal, 0.01);
  sideVentL.position.set(-1.08, 1.12, -0.49);
  const sideVentR = box(0.75, 0.32, 0.04, charcoal, 0.01);
  sideVentR.position.set(-1.08, 1.12, 0.49);
  chassis.add(grille, sideVentL, sideVentR);

  // Vertical black exhaust stack with angled rain tip
  const exhaust = cyl(0.048, 0.055, 0.92, 12, charcoal);
  exhaust.position.set(-0.85, 1.72, -0.26);
  const exhaustTip = cyl(0.046, 0.048, 0.18, 12, charcoal);
  exhaustTip.position.set(-0.88, 2.22, -0.26);
  exhaustTip.rotation.z = 0.45;
  chassis.add(exhaust, exhaustTip);

  // ROPS Cab (frame + glass + roof + seat + twin control levers)
  const cabFloor = box(1.15, 0.14, 1.18, charcoal, 0.02);
  cabFloor.position.set(0.18, 0.84, 0);
  chassis.add(cabFloor);

  const cabBase = box(1.12, 0.42, 1.14, yellow, 0.03);
  cabBase.position.set(0.18, 1.10, 0);
  chassis.add(cabBase);

  // 4 cab corner pillars
  [[-0.32, -0.52], [-0.32, 0.52], [0.68, -0.52], [0.68, 0.52]].forEach(([px, pz]) => {
    const pillar = box(0.075, 1.15, 0.075, charcoal, 0.01);
    pillar.position.set(px, 1.86, pz);
    chassis.add(pillar);
  });

  // Glass windows
  const cabGlass = box(0.96, 1.05, 1.02, glass);
  cabGlass.position.set(0.18, 1.84, 0);
  cabGlass.userData.fx = true;
  chassis.add(cabGlass);

  // Yellow cab roof + amber beacon
  const cabRoof = box(1.26, 0.12, 1.24, yellow, 0.03);
  cabRoof.position.set(0.18, 2.46, 0);
  const beacon = cyl(0.07, 0.08, 0.14, 12, beaconMat);
  beacon.position.set(0.18, 2.58, 0);
  chassis.add(cabRoof, beacon);

  // Operator seat & rear joysticks visible through glass
  const seat = box(0.36, 0.52, 0.42, charcoal, 0.04);
  seat.position.set(0.18, 1.56, 0);
  const leverL = cyl(0.014, 0.014, 0.34, 8, steel);
  leverL.position.set(0.50, 1.56, -0.16);
  leverL.rotation.z = -0.18;
  const leverR = cyl(0.014, 0.014, 0.34, 8, steel);
  leverR.position.set(0.50, 1.56, 0.16);
  leverR.rotation.z = -0.18;
  chassis.add(seat, leverL, leverR);

  // Front loader arms + toothed front shovel (-X)
  [-0.56, 0.56].forEach(z => {
    const loaderArm = tube([v3(-0.35, 1.05, z), v3(-1.35, 1.18, z), v3(-2.10, 0.44, z)], 0.075, yellow, 16, false, 10);
    chassis.add(loaderArm);
    const loaderCyl = buildCylinder(0.56, 0.048, 0.52, 0.026, yellow, steel, chrome, false);
    loaderCyl.group.position.set(-0.75, 0.92, z);
    loaderCyl.group.rotation.z = 1.25;
    loaderCyl.rodGroup.position.y = 0.25;
    chassis.add(loaderCyl.group);
  });
  const frontBucket = box(0.62, 0.52, 1.62, charcoal, 0.03);
  frontBucket.position.set(-2.35, 0.36, 0);
  frontBucket.rotation.z = 0.28;
  chassis.add(frontBucket);

  // Rear kingpost frame (+X = 1.08)
  const rearFrame = box(0.55, 0.62, 1.38, charcoal, 0.03);
  rearFrame.position.set(1.06, 0.78, 0);
  chassis.add(rearFrame);

  // Rear Hydraulic Stabilizer Legs (Left & Right)
  function makeStabilizer(zPos) {
    const outer = new THREE.Group();
    outer.position.set(1.12, 0.85, zPos);
    const sleeve = box(0.22, 0.72, 0.22, yellow, 0.02);
    sleeve.position.y = -0.12;
    outer.add(sleeve);

    const inner = new THREE.Group();
    const leg = box(0.15, 0.78, 0.15, darkYellow, 0.015);
    leg.position.y = -0.35;
    const pad = box(0.32, 0.07, 0.34, charcoal, 0.015);
    pad.position.y = -0.76;
    inner.add(leg, pad);
    outer.add(inner);
    chassis.add(outer);
    return { outer, inner };
  }
  const stabL = makeStabilizer(-0.62);
  const stabR = makeStabilizer(0.62);

  // Kingpost slew turret + raised cylinder mast
  const slewPivot = new THREE.Group();
  slewPivot.position.set(1.32, 0.78, 0);
  chassis.add(slewPivot);

  const kingpost = box(0.30, 0.88, 0.36, charcoal, 0.03);
  kingpost.position.set(0.04, 0.20, 0);
  slewPivot.add(kingpost);

  // BOOM (pivots at kingpost base: local (0.14, 0.02, 0))
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.14, 0.02, 0);
  slewPivot.add(boomPivot);

  // Authentic curved JCB yellow boom (sweeps below the top-mounted boom cylinder!)
  const boomCurvePts = [v3(0, 0, 0), v3(0.58, 0.72, 0), v3(1.18, 1.48, 0), v3(1.66, 1.56, 0)];
  const boomArm = tube(boomCurvePts, 0.12, yellow, 24, false, 12);
  boomArm.scale.set(1, 1, 0.86);
  boomPivot.add(boomArm);

  // Boom pivot boss + top dipper-cylinder lug + boom-cylinder lug on upper spine
  const boomBoss = cyl(0.14, 0.14, 0.28, 16, steel);
  boomBoss.rotation.x = Math.PI / 2;
  const boomCylLug = box(0.20, 0.22, 0.22, yellow, 0.02);
  boomCylLug.position.set(0.72, 1.12, 0);
  const dipperLug = box(0.24, 0.24, 0.22, yellow, 0.02);
  dipperLug.position.set(1.02, 1.48, 0);
  boomPivot.add(boomBoss, boomCylLug, dipperLug);

  // DIPPER (pivots at boom tip: (1.66, 1.56, 0))
  const dipperPivot = new THREE.Group();
  dipperPivot.position.set(1.66, 1.56, 0);
  boomPivot.add(dipperPivot);

  // Stick / Dipper arm (extends along -Y from pivot, plus top tail horn for cylinder attachment)
  const dipperHorn = box(0.18, 0.42, 0.18, charcoal, 0.02);
  dipperHorn.position.set(-0.04, 0.16, 0);
  const dipperStick = box(0.21, 1.48, 0.19, charcoal, 0.02);
  dipperStick.position.set(0, -0.66, 0);
  const bucketCylLug = box(0.18, 0.18, 0.18, charcoal, 0.02);
  bucketCylLug.position.set(0.08, 0.28, 0);
  dipperPivot.add(dipperHorn, dipperStick, bucketCylLug);

  // BUCKET (pivots at dipper bottom: (0, -1.35, 0))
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

  // 4 steel digging teeth
  for (let i = 0; i < 4; i++) {
    const tooth = box(0.16, 0.055, 0.055, steel, 0.01);
    tooth.position.set(0.54, -0.39, -0.18 + i * 0.12);
    tooth.rotation.z = -0.15;
    bucketBody.add(tooth);
  }
  bucketPivot.add(bucketBody);

  // Boulder mount inside the bucket for lift/climax shots
  const boulderMount = new THREE.Group();
  boulderMount.position.set(0.32, -0.10, 0);
  bucketPivot.add(boulderMount);

  // 3 Hydraulic Cylinders (placed in slewPivot space so they connect cleanly between moving pins!)
  const boomCyl = buildCylinder(0.74, 0.095, 0.74, 0.048, yellow, steel, chrome, true);
  const dipperCyl = buildCylinder(0.76, 0.072, 0.74, 0.038, yellow, steel, chrome, false);
  const bucketCyl = buildCylinder(0.68, 0.062, 0.68, 0.032, charcoal, steel, chrome, false);
  slewPivot.add(boomCyl.group, dipperCyl.group, bucketCyl.group);

  // Arched flexible black hydraulic hoses over the kingpost
  const hose1 = tube([v3(-0.08, 0.28, -0.08), v3(0.12, 0.72, -0.10), v3(0.42, 0.64, -0.06)], 0.022, rubber, 14, false, 8);
  const hose2 = tube([v3(-0.08, 0.28, 0.08), v3(0.14, 0.68, 0.10), v3(0.44, 0.60, 0.06)], 0.022, rubber, 14, false, 8);
  slewPivot.add(hose1, hose2);

  // Pin anchors in local spaces (Boom Cylinder mounted clearly above the boom on kingpost mast!)
  const boomCylBase = v3(0.02, 0.66, 0);          // top of kingpost mast in slewPivot
  const boomCylTip = v3(0.74, 1.18, 0);           // boomCylLug in boomPivot
  const dipperCylBase = v3(1.02, 1.54, 0);        // dipperLug in boomPivot
  const dipperCylTip = v3(-0.04, 0.32, 0);        // in dipperPivot
  const bucketCylBase = v3(0.08, 0.28, 0);        // in dipperPivot
  const bucketCylTip = v3(-0.05, -0.26, 0);       // in bucketPivot

  // Helper to convert a point in one descendant into slewPivot local space
  const _m = new THREE.Matrix4();
  function toSlewLocal(node, localPt) {
    return localPt.clone().applyMatrix4(node.matrixWorld).applyMatrix4(_m.copy(slewPivot.matrixWorld).invert());
  }

  function setPose({
    boom = -0.35,
    dipper = 0.55,
    bucket = -0.45,
    slew = 0,
    stabilizers = 0,     // 0 = stowed up, 1 = planted & lifting rear tires ~0.12m
    tilt = 0,            // backward pitch (radians) when destabilized
    cylinderCutaway = 0, // 0 = closed yellow barrel, 1 = opaque shell lifted off exposing steel piston & amber oil
  } = {}) {
    // Lift & tilt chassis when stabilizers deploy or boulder tips JCB
    const lift = stabilizers * 0.12;
    chassis.position.y = lift;
    chassis.rotation.z = tilt;

    // Extend rear stabilizers cleanly down to ground y = 0
    const legDrop = stabilizers * 0.44;
    stabL.inner.position.y = -legDrop;
    stabR.inner.position.y = -legDrop;

    slewPivot.rotation.y = slew;
    boomPivot.rotation.z = boom;
    dipperPivot.rotation.z = dipper;
    bucketPivot.rotation.z = bucket;

    group.updateMatrixWorld(true);

    // Aim all 3 hydraulic cylinders cleanly between their real attachment pins
    aimCylinder(boomCyl, boomCylBase, toSlewLocal(boomPivot, boomCylTip));
    aimCylinder(dipperCyl, toSlewLocal(boomPivot, dipperCylBase), toSlewLocal(dipperPivot, dipperCylTip));
    aimCylinder(bucketCyl, toSlewLocal(dipperPivot, bucketCylBase), toSlewLocal(bucketPivot, bucketCylTip));

    // Opaque cover panel lifts off sideways/upward cleanly (no see-through x-ray!)
    if (boomCyl.cutawayShell) {
      boomCyl.cutawayShell.position.z = cylinderCutaway * 0.48;
      boomCyl.cutawayShell.position.x = cylinderCutaway * 0.14;
      boomCyl.cutawayShell.visible = cylinderCutaway < 0.95;
    }
  }

  setPose();
  shadowAll(group);

  return {
    group,
    chassis,
    wheelsGroup,
    boomCyl,
    dipperCyl,
    bucketCyl,
    stabL,
    stabR,
    boulderMount,
    setPose,
  };
}
