// Set D — the Madras shore on the night of 22 Sep 1914, seen from the sea (shots 8–16).
// Layout: the shoreline runs along X at z = 0; the sea is z > 0 (the beach slopes below y = 0 there), the city is z < 0.
//   oil-tank cluster around (-120, 0, -95) (hero tanks A and B in front), shore battery at (-255, 0, -24),
//   harbour pier at x = 60 out to z = 190, High Court lighthouse at (250, 0, -150), sea-front buildings from z = -48 inland,
//   a painted card of the far city at z = -950. Burning: state.burnA / state.burnB 0..1 (scorch → rupture → tilt).
import * as THREE from 'three';
import { rng, ctex, noise1, clamp01, smooth, fxLayer } from '../core.js';
import { Kit, M, V, PI, TAU, mats, mat, terrain, card, ridge, palmField, roundTree, anchor, glowSprite, domeG, latheG, TEXS } from './kit.js';
import { colonialBlock, hipG } from './buildings.js';

const GROUND = (x, z) => {   // beach and land heights
  if (z > 0) return -z * .055;
  const b = clamp01(-z / 32); return .9 * smooth(b) + (z < -40 ? .15 * noise1(x * .02, 3) : 0);
};

// window-grid emissive material for the bulk of the night city (UVs in metres: 12 m tile)
let CITY = null;
function cityMat() {
  if (CITY) return CITY;
  const lit = ctex(256, 256, (g, w, h) => { const r = rng(41); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) if (r() < .42) { const l = .55 + r() * .45; g.fillStyle = `rgb(${255 * l | 0},${190 * l | 0},${110 * l | 0})`; g.fillRect(x * 64 + 22, h - (y * 85 + 70), 20, 34); } }, [1 / 12, 1 / 12]);
  const map = ctex(256, 256, (g, w, h) => { g.fillStyle = '#E8DDC8'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { g.fillStyle = '#3A342E'; g.fillRect(x * 64 + 22, h - (y * 85 + 70), 20, 34); } }, [1 / 12, 1 / 12]);
  CITY = new THREE.MeshStandardMaterial({ map, emissiveMap: lit, emissive: 0xFFC27A, emissiveIntensity: 2.2, roughness: .9, vertexColors: true });
  return CITY;
}

function makeTank(id, r0, h, seed) {
  const g = new THREE.Group(); g.name = 'tank' + id;
  const body = new THREE.Group(); g.add(body);
  const FILL = new THREE.Color(0x2A3550);   // faint self-light so the white paint reads from the sea side (the moon is behind the city)
  const shellMat = new THREE.MeshStandardMaterial({ map: TEXS.metal(), roughness: .6, metalness: .1, emissive: FILL.clone(), emissiveIntensity: 1 });
  const emberMat = new THREE.MeshBasicMaterial({ map: TEXS.embers(), color: 0xFF8A3A, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const scorched = TEXS.scorch();
  const shellG = new THREE.CylinderGeometry(r0, r0, h, 48, 6, true);
  { const uv = shellG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r0, uv.getY(i) * h); }
  const shell = new THREE.Mesh(shellG, shellMat); shell.position.y = h / 2; body.add(shell);
  // ruptured shell: the top edge torn down in jagged bites (swapped in from burn ≥ .5)
  const tornG = shellG.clone(), p = tornG.attributes.position, rr = rng(seed);
  const bite = []; for (let i = 0; i < 49; i++) bite.push(rr() < .35 ? rr.range(.15, .55) : rr.range(0, .08));
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > h / 2 - .01) { const a = (Math.atan2(p.getZ(i), p.getX(i)) / TAU + 1) % 1, k = bite[Math.floor(a * 48)];
    p.setY(i, y - k * h); const s = 1 + k * .25; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } }
  tornG.computeVertexNormals();
  const torn = new THREE.Mesh(tornG, shellMat); torn.position.y = h / 2; torn.visible = false; body.add(torn);
  const emb = new THREE.Mesh(shellG, emberMat), embT = new THREE.Mesh(tornG, emberMat); emb.scale.setScalar(1.004); embT.scale.setScalar(1.004); shell.add(emb); torn.add(embT);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(r0 * .99, r0 * .99, h * .98, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x1A1412, side: THREE.BackSide, roughness: 1 }));
  inner.position.y = h / 2; body.add(inner);
  const roofG = latheG([[r0 + .25, 0], [r0 * .7, h * .09], [r0 * .3, h * .14], [0, h * .16]], 48);
  const roof = new THREE.Mesh(roofG, shellMat); roof.position.y = h; body.add(roof);
  // spiral stair + handrail and a base ring (merged)
  const K = new Kit();
  const steps = 26;
  for (let i = 0; i < steps; i++) { const a = i / steps * 1.4 + .3, y = (i + .5) / steps * h; K.box('steel', Math.cos(a) * (r0 + .5), y, Math.sin(a) * (r0 + .5), .9, .06, .35, { ry: -a, color: 0x5A5652 }); }
  const rail = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 1.4 + .3; rail.push(V(Math.cos(a) * (r0 + .95), (i / 16) * h + 1, Math.sin(a) * (r0 + .95))); }
  K.add('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 32, .04, 4), null, { color: 0x5A5652 });
  K.cyl('concrete', 0, .3, 0, r0 + 1.2, .6, { seg: 40, color: 0x9A9488 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; K.box('steel', Math.cos(a) * r0 * 1.003, h * .5, Math.sin(a) * r0 * 1.003, .12, h, .12, { ry: -a, color: 0xD8D4CA }); }   // vertical seams
  const stair = K.build(mats(), { name: 'tank' }); body.add(stair);
  const fireTop = anchor('fireTop', 0, h + h * .16, 0, body);
  [shell, torn, roof, inner].forEach(m => { m.castShadow = true; m.receiveShadow = true; });
  function setBurn(b, t) {
    const scorch = clamp01(b / .45), rup = clamp01((b - .45) / .2), tilt = smooth(clamp01((b - .65) / .35));
    shellMat.map = scorch > .5 ? scorched : TEXS.metal();
    shellMat.color.setRGB(1 - scorch * .45, 1 - scorch * .5, 1 - scorch * .55);
    if (scorch > .5) shellMat.color.setRGB(1.1, .95, .85);
    shellMat.emissive.copy(FILL).multiplyScalar(1 - scorch);
    emberMat.opacity = b <= 0 ? 0 : .55 * clamp01(b / .3) * (1 - .4 * tilt) * (.75 + .25 * noise1(t * 9, seed));
    torn.visible = b >= .5; shell.visible = !torn.visible;
    roof.visible = rup < 1;
    roof.position.set(rup * r0 * .6, h + rup * 4 - rup * rup * 6, 0); roof.rotation.z = -rup * 1.1;
    body.rotation.z = tilt * .09; body.rotation.x = tilt * .035; body.position.y = -tilt * .6;
    fireTop.position.y = b >= .5 ? h * .8 : h * 1.16;
  }
  setBurn(0, 0);
  return { group: g, setBurn, fireTop, radius: r0, height: h };
}

function fieldGun(K, x, z, ry, P0) {
  // 1910s field gun: two spoked wheels, axle, shield, barrel, trail. Built into a separate kit (the barrel recoils).
  const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly, lz) => [x + lx * c + lz * s, P0 + ly, z - lx * s + lz * c];
  for (const side of [-1, 1]) {
    K.add('wood', new THREE.TorusGeometry(.62, .05, 6, 24), M(...P(side * .72, .64, 0), 0, ry + PI / 2), { color: 0x6E5A40 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; K.add('wood', new THREE.BoxGeometry(.04, .6, .04), M(...P(side * .72, .64 + Math.cos(a) * .3, Math.sin(a) * .3), a, ry), { color: 0x6E5A40 }); }
  }
  K.add('steel', new THREE.CylinderGeometry(.05, .05, 1.5, 8), M(...P(0, .64, 0), 0, ry, PI / 2), { color: 0x3E4238 });
  K.add('steel', new THREE.BoxGeometry(1.3, 1.0, .05), M(...P(0, 1.15, .25), -.12, ry), { color: 0x56604A });      // shield
  K.add('steel', new THREE.BoxGeometry(.25, .22, 2.6), M(...P(0, .45, -1.3), -.25, ry), { color: 0x4A5240 });     // trail
}

export function makeMadrasShore1914(opts = {}) {
  const seed = opts.seed ?? 4, r = rng(seed * 17 + 3);
  const group = new THREE.Group(); group.name = 'set:madras1914';
  const K = new Kit(), MT = mats({ city: cityMat() });

  // ---- terrain: beach (sand) to dusty land inland, vertex-tinted
  const tg = terrain(2600, 1300, 260, 130, GROUND, { cz: -500, color: (x, z, c) => {
    const k = clamp01((-z - 30) / 25); c.setRGB(1 - k * .35, 1 - k * .42, 1 - k * .5); } });
  const ter = new THREE.Mesh(tg, mat('sand', { color: 0xffffff })); ter.receiveShadow = true; group.add(ter);
  // promenade / sea wall along the beach road
  K.box('stone', 0, .9, -34, 1400, 1.6, 1.2, { color: 0xC8BFAE });
  K.add('dirt', new THREE.PlaneGeometry(1400, 12).rotateX(-PI / 2), M(0, 1.0, -41), { color: 0xD8C4A0 });   // beach road
  // ---- harbour pier on piles
  K.box('wood', 60, 3.0, 80, 8, .35, 230, { color: 0x9C7A58 });
  for (let z = -30; z < 195; z += 7) for (const s of [-1, 1]) K.cyl('wood', 60 + s * 3.6, .5, z, .25, 6, { color: 0x5E4A38, seg: 8 });
  for (let z = -25; z < 195; z += 14) for (const s of [-1, 1]) K.box('wood', 60 + s * 3.9, 3.6, z, .12, 1, .12, { color: 0x5E4A38 });
  K.box('wood', 63.9, 4.0, 80, .1, .1, 230, { color: 0x5E4A38 }); K.box('wood', 56.1, 4.0, 80, .1, .1, 230, { color: 0x5E4A38 });
  K.box('concrete', 70, 1.6, 40, 2, 3, 120, { color: 0x8E887E });   // breakwater stones beside the pier
  // a small godown on the pier root and crane
  colonialBlock(K, { x: 60, z: -44, w: 22, d: 14, floors: 1, color: 0xE0D2B8, night: true, lit: .3, arcade: false });
  K.beam('steel', V(70, 3, 160), V(78, 16, 165), .25, { color: 0x3A3530 }); K.beam('steel', V(78, 16, 165), V(70, 3, 170), .15, { color: 0x3A3530 });

  // ---- sea-front city: colonial blocks along the beach road, bulk window boxes behind
  const skipTank = (x, z) => x > -210 && x < -30 && z > -170;
  for (let x = -640; x < 640;) {
    const w = r.range(18, 34);
    if (!skipTank(x + w / 2, -50) && !(x + w > 40 && x < 85) && true) colonialBlock(K, { x: x + w / 2, z: -50, w, d: r.range(12, 18), floors: r.int(1, 3), color: r.pick([0xF0E4CC, 0xE8D2B0, 0xF4ECDC, 0xD8C8B0]), night: true, lit: .5, seed: seed * 50 + (x | 0) });
    x += w + r.range(4, 12);
  }
  for (let i = 0; i < 160; i++) {
    const x = r.range(-700, 700), z = r.range(-90, -420); if (skipTank(x, z) || (Math.abs(x - 40) < 45 && Math.abs(z + 175) < 50)) continue;
    const w = r.range(10, 26), d = r.range(10, 22), h = r.pick([5, 8, 8, 12, 12, 16]);
    K.box('city', x, h / 2 + .9, z, w, h, d, { color: r.pick([0xF0E4CC, 0xE0CCAA, 0xF4ECDC, 0xCDBBA0]) });
    if (r() < .5) K.add('roof', hipG(.3), M(x, h + .9, z, 0, 0, 0, w + .6, Math.min(w, d) * .3, d + .6));
  }
  // palms and a few big trees between the buildings
  const palms = [];
  for (let i = 0; i < 70; i++) { const x = r.range(-650, 650), z = r.range(-60, -260); if (skipTank(x, z)) continue; palms.push({ x, y: .9, z, s: r.range(.9, 1.3), ry: r() * TAU }); }
  for (let i = 0; i < 26; i++) palms.push({ x: r.range(-600, 600), y: .5, z: r.range(-12, -28), s: r.range(.9, 1.2), ry: r() * TAU });
  group.add(palmField(palms, seed));
  for (let i = 0; i < 14; i++) roundTree(K, r.range(-600, 600), r.range(-70, -300), r.range(1.8, 2.6), seed + i, { y: .9, leaf: 0x7E9A68 });

  // ---- oil tank cluster: bund wall, pipes, 7 tanks (A and B in front are the hero tanks)
  const tankPos = [['A', -140, -78, 14, 12], ['B', -102, -84, 13, 11.5], ['C', -175, -112, 12, 11], ['D', -128, -122, 13, 12], ['E', -86, -126, 11, 10], ['F', -165, -150, 10, 10], ['G', -60, -96, 9, 9]];
  const tanks = {};
  for (const [id, x, z, rad, h] of tankPos) { const T = makeTank(id, rad, h, seed * 10 + id.charCodeAt(0)); T.group.position.set(x, .9, z); T.group.rotation.y = r() * TAU; group.add(T.group); tanks[id] = T; }
  K.box('dirt', -118, 1.6, -58, 160, 1.6, 3, { color: 0xCDB894 }); K.box('dirt', -118, 1.6, -168, 160, 1.6, 3, { color: 0xCDB894 });
  K.box('dirt', -198, 1.6, -113, 3, 1.6, 110, { color: 0xCDB894 }); K.box('dirt', -38, 1.6, -113, 3, 1.6, 110, { color: 0xCDB894 });
  for (const [a, b] of [[[-140, -78], [-102, -84]], [[-102, -84], [-60, -96]], [[-140, -78], [-128, -122]], [[-128, -122], [-86, -126]], [[-175, -112], [-128, -122]]])
    K.beam('steel', V(a[0], 1.6, a[1]), V(b[0], 1.6, b[1]), .35, { color: 0x6A645C });
  K.beam('steel', V(-60, 1.6, -96), V(60, 3.2, -30), .3, { color: 0x6A645C });    // pipeline to the pier
  // pump house + lamp
  K.box('brick', -70, 3, -66, 10, 4.2, 7, { color: 0xffffff }); K.add('roof', hipG(.2), M(-70, 5.1, -66, 0, 0, 0, 11, 2, 8));
  K.box('lit', -70, 2.6, -62.45, 1.2, 1.6, .05, { color: 0xFFE0A8 });

  // ---- High Court lighthouse: red-brick Indo-Saracenic tower on a building block, lamp glow
  const LH = V(40, .9, -175);
  K.box('brick', LH.x, LH.y + 7, LH.z + 18, 70, 14, 26, { color: 0xffffff });
  for (let i = 0; i < 9; i++) K.box('dark', LH.x - 32 + i * 8, LH.y + 4.5, LH.z + 31.02, 3.4, 5, .1, { color: 0x2A1E16 });
  for (let i = 0; i < 9; i++) if (r() < .5) K.box('lit', LH.x - 32 + i * 8, LH.y + 10, LH.z + 31.02, 1.4, 2.6, .1, { color: 0xFFD9A0 });
  K.box('plaster', LH.x, LH.y + 14.2, LH.z + 18, 71, .5, 27, { color: 0xF2EADA });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const px = LH.x + sx * 33, pz = LH.z + 18 + sz * 11.5;
    K.cyl('brick', px, LH.y + 9, pz, 1.4, 18, { seg: 8, color: 0xffffff }); K.add('plaster', domeG(1.6), M(px, LH.y + 18, pz), { color: 0xF2EADA }); }
  K.add('plaster', domeG(7, 'bulb', 20), M(LH.x + 18, LH.y + 14.4, LH.z + 18), { color: 0xB8492E });
  K.box('brick', LH.x, LH.y + 9, LH.z, 10, 18, 10, { color: 0xffffff });
  K.cyl('brick', LH.x, LH.y + 30, LH.z, 3.6, 24, { seg: 8, r2: .82, color: 0xffffff });
  for (const y of [18.2, 30, 42]) K.cyl('plaster', LH.x, LH.y + y, LH.z, y === 42 ? 4.4 : (y === 18.2 ? 5.6 : 3.8), .6, { seg: 8, color: 0xF2EADA });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.cyl('plaster', LH.x + Math.cos(a) * 3.9, LH.y + 43, LH.z + Math.sin(a) * 3.9, .12, 1.6, { seg: 6, color: 0xF2EADA }); }
  K.cyl('lit', LH.x, LH.y + 44.6, LH.z, 2.2, 3.2, { seg: 12, color: 0xFFF0C8 });
  K.add('plaster', domeG(2.7, 'half'), M(LH.x, LH.y + 46.2, LH.z), { color: 0xB8492E });
  K.cyl('steel', LH.x, LH.y + 49.5, LH.z, .1, 2, { seg: 6, color: 0x333333 });
  const lamp = anchor('lighthouse', LH.x, LH.y + 44.6, LH.z, group);
  const halo = glowSprite(0xFFE6B0, 14, .9); lamp.add(fxLayer(halo));
  const halo2 = glowSprite(0xFFC070, 32, .25); lamp.add(fxLayer(halo2));

  // ---- shore battery: sandbag ring, two field guns aiming out to sea (+Z)
  const BAT = V(-255, 0, -22), by = GROUND(BAT.x, BAT.z);
  const bagG = new THREE.CapsuleGeometry(.22, .45, 3, 8); bagG.rotateZ(PI / 2); bagG.scale(1, .6, 1);
  const bags = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 46; i++) { const a = PI * .05 + (i + (row % 2) * .5) / 46 * PI * .9;
    bags.push(M(BAT.x + Math.cos(a) * 7.5, by + .14 + row * .26, BAT.z + Math.sin(a) * 4.5, 0, -a + PI / 2, 0)); }
  const bagIM = new THREE.InstancedMesh(bagG, mat('cloth', { vertexColors: false, color: 0xB8A47E, side: THREE.FrontSide }), bags.length);
  bags.forEach((m, i) => bagIM.setMatrixAt(i, m)); bagIM.castShadow = true; bagIM.receiveShadow = true; group.add(bagIM);
  const battery = anchor('battery', BAT.x, by, BAT.z, group);
  const guns = [];
  for (const [i, gx] of [[1, -3], [2, 3]]) {
    const gun = new THREE.Group(); gun.position.set(BAT.x + gx, by, BAT.z - .5); group.add(gun);
    const GK = new Kit(); fieldGun(GK, 0, 0, 0, 0); gun.add(GK.build(mats(), { name: 'gun' + i }));
    const barrel = new THREE.Group(); barrel.position.set(0, 1.0, .1); gun.add(barrel);
    const BK = new Kit(); BK.cyl('steel', 0, 0, .9, .075, 2.4, { rx: PI / 2, seg: 12, color: 0x3A3E36 }); BK.cyl('steel', 0, 0, -.1, .14, .9, { rx: PI / 2, seg: 12, color: 0x4A5240 });
    barrel.add(BK.build(mats(), { name: 'barrel' + i })); barrel.rotation.x = -.08;
    const muzzle = anchor('gun' + i + 'Muzzle', 0, 0, 2.15, barrel);
    const gunner = anchor('gunner' + i, gx + (i === 1 ? -1.1 : 1.1), by, BAT.z - 2.2, null); gunner.position.x += BAT.x; group.add(gunner);
    guns.push({ gun, barrel, muzzle, gunner });
  }
  // ammo crates
  for (let i = 0; i < 4; i++) K.box('wood', BAT.x - 1 + i * .7, by + .2, BAT.z - 3.2, .6, .4, .4, { color: 0x7A5A36 });

  // ---- street lamps along the beach road (warm points)
  for (let x = -600; x <= 600; x += 40) { K.cyl('steel', x, 3.5, -38, .08, 5.2, { seg: 6, color: 0x2A2A2A }); K.box('lit', x, 6.2, -38, .4, .5, .4, { color: 0xFFD9A0 });
    const g = glowSprite(0xFFC890, 5, .8); g.position.set(x, 6.2, -38); group.add(fxLayer(g)); }

  group.add(K.build(MT, { name: 'madras' }));

  // ---- far city card (silhouettes + warm windows), unfogged so it reads from a kilometre out
  const far = card(2800, 70, 2048, 128, (g, w, h) => { const q = rng(seed + 77);
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? '#1A2238' : '#25304A';
      for (let x = 0; x < w;) { const bw = 6 + q() * 20, bh = (layer ? 8 : 14) + q() * (layer ? 18 : 26); g.fillRect(x, h - bh, bw, bh);
        if (q() < .06) { g.beginPath(); g.arc(x + bw / 2, h - bh, bw / 2, PI, 0); g.fill(); }
        if (q() < .03) g.fillRect(x + bw / 2 - 2, h - bh - 30, 4, 30);
        for (let k = 0; k < bh * bw / 90; k++) if (q() < .35) { g.fillStyle = `rgba(255,${180 + q() * 50 | 0},${100 + q() * 40 | 0},${.5 + q() * .5})`; g.fillRect(x + q() * bw, h - q() * bh, 1.5, 2); g.fillStyle = layer ? '#1A2238' : '#25304A'; }
        x += bw + q() * 3; }
    } }, { fog: false });
  far.position.set(0, 28, -950); group.add(far);

  // ---- anchors
  const anchors = {
    tankA: tanks.A.group, tankB: tanks.B.group, tanks,                 // tanks[id].fireTop: Object3D for the fire/smoke source
    fireA: tanks.A.fireTop, fireB: tanks.B.fireTop,
    lighthouse: lamp, battery, gunner1: guns[0].gunner, gunner2: guns[1].gunner,
    gun1Muzzle: guns[0].muzzle, gun2Muzzle: guns[1].muzzle,
    pierEnd: anchor('pierEnd', 60, 3.2, 190, group),
    shellHit: anchor('shellHit', -120, 6, -85, group),                 // between the hero tanks (tracer target)
    cameraHints: {
      fromSea1km: { pos: V(-50, 30, 1000), target: V(-50, 22, -90), fov: 30 },        // shot 8/9: the whole shore
      fromSea200: { pos: V(-95, 7, 75), target: V(-118, 11, -85), fov: 32 },        // ~60 m off the beach         // shots 11–15: the tanks
      battery: { pos: V(-247, 2.2, -6), target: V(-258, 1.4, -24), fov: 38 },         // shot 16: gunners from in front
      highWide: { pos: V(300, 220, 900), target: V(-60, 0, -60), fov: 38 },            // shot 9: high wide over the bay
    },
  };
  function update(t, s = {}) {
    tanks.A.setBurn(s.burnA ?? 0, t); tanks.B.setBurn(s.burnB ?? 0, t);
    guns[0].barrel.position.z = .1 - (s.recoil1 ?? 0) * .45; guns[1].barrel.position.z = .1 - (s.recoil2 ?? 0) * .45;
    halo.material.opacity = .85 + .1 * Math.sin(t * 3);
  }
  update(0);
  return { group, anchors, update };
}
