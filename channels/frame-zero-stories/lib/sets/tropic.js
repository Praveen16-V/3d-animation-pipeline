// Sets F and G — tropical waters.
//  F makePenang(): dawn harbour (shot 22). Shoreline along X at z = 0, sea z > 0; colonial waterfront at z ≈ -34,
//    a jetty at x = -40 out to z = 120, green hills rising behind (z < -150), a hazy ridge card at z = -1500.
//    anchors.berth: the Russian cruiser at anchor (370 m off the town), anchors.entry: the Emden's path in.
//  G makeIsland(): North Keeling, day (shot 26). A low coral island (ellipse 520 × 260 m) centred at the origin,
//    dense palms, white sand, a reef flat out to ~1.45× the island radius with surf on its edge (animated by t).
//    anchors.wreckSpot: the Emden beached on the south reef, bow toward the island (child +X points to -Z).
import * as THREE from 'three';
import { rng, ctex, noise1, clamp01, smooth } from '../core.js';
import { Kit, M, V, PI, TAU, mats, mat, terrain, card, ridge, palmField, bushField, roundTree, blobG, anchor, signTex, signMesh } from './kit.js';
import { colonialBlock, hipG } from './buildings.js';

// big instanced canopy blobs for jungle hills
function canopy(list, color, seed = 2) {
  const im = new THREE.InstancedMesh(blobG(seed, 2), mat('leaves', { vertexColors: false, color }), list.length);
  const c = new THREE.Color();
  list.forEach((p, i) => { im.setMatrixAt(i, M(p.x, p.y, p.z, 0, p.ry || 0, 0, p.s, p.s * .7, p.s)); im.setColorAt(i, c.set(color).multiplyScalar(.8 + ((i * 37) % 11) / 30)); });
  im.castShadow = true; im.receiveShadow = true; return im;
}
// animated foam ribbon along a closed or open polyline (transparent, scrolls with t)
function foamRibbon(pts, width, closed, seed = 3) {
  const tex = ctex(256, 64, (g, w, h) => { const r = rng(seed); g.clearRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * h, a = Math.pow(1 - Math.abs(y / h - .5) * 2, 1.5) * (.4 + r() * .6);
      g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, 4 + r() * 12, 1.5 + r() * 3, 0, 0, TAU); g.fill(); } }, [1, 1]);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  const n = pts.length, pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i <= n - (closed ? 0 : 1); i++) {
    const p = pts[i % n], q = pts[(i + 1) % n], o = pts[(i - 1 + n) % n];
    const d = V().subVectors(q, o).setY(0).normalize(), side = V(d.z, 0, -d.x);
    if (i > 0) acc += p.distanceTo(pts[(i - 1) % n]);
    for (const s of [-1, 1]) { const v = p.clone().addScaledVector(side, s * width / 2); pos.push(v.x, v.y, v.z); uv.push(acc / 40, s < 0 ? 0 : 1); }
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .9, color: 0xffffff, emissive: 0x3A4448, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; mesh.receiveShadow = true;
  return { mesh, update(t) { tex.offset.x = t * .05; m.opacity = .75 + .25 * Math.sin(t * 1.3); } };
}

// =====================================================================================================  F  Penang
export function makePenang(opts = {}) {
  const seed = opts.seed ?? 8, r = rng(seed * 19 + 4);
  const group = new THREE.Group(); group.name = 'set:penang';
  const K = new Kit();
  const H = (x, z) => {
    if (z > 0) return -z * .05;
    const beach = .9 * smooth(clamp01(-z / 25)), hill = Math.max(0, -z - 170) / 480, ridgeH = 120 * smooth(clamp01(hill)) * (.75 + .25 * Math.sin(x * .004 + 1) + .15 * noise1(x * .01, 4));
    return beach + ridgeH + (z < -160 ? 6 * noise1(x * .03 + z * .02, 7) * clamp01(hill * 3) : 0);
  };
  const tg = terrain(2600, 1300, 220, 110, H, { cz: -450, color: (x, z, c) => { const k = clamp01((-z - 28) / 20), hill = clamp01((-z - 150) / 60);
    c.setRGB(1 - k * .25 - hill * .45, 1 - k * .1 - hill * .3, 1 - k * .5 - hill * .55); } });
  const ter = new THREE.Mesh(tg, mat('sand', { color: 0xffffff })); ter.receiveShadow = true; group.add(ter);
  K.add('grass', new THREE.PlaneGeometry(1400, 120).rotateX(-PI / 2), M(0, .92, -100), { color: 0xD8E0B0 });
  K.box('stone', 0, .8, -27, 900, 1.4, 1.2, { color: 0xC8C0B0 });   // sea wall
  K.add('dirt', new THREE.PlaneGeometry(900, 8).rotateX(-PI / 2), M(0, .93, -31.5), { color: 0xE8D8BC });
  // colonial waterfront: arcaded blocks, a clock tower, a white church-like hall
  for (let x = -330; x < 330;) { const w = r.range(18, 30);
    if (!(x < 20 && x + w > -10)) colonialBlock(K, { x: x + w / 2, z: -36, w, d: r.range(12, 16), floors: r.int(2, 3), color: r.pick([0xF4ECDC, 0xF0E0C0, 0xE8F0E8, 0xF6E4D0, 0xEADCC8]), seed: seed * 40 + (x | 0) });
    x += w + r.range(2, 8); }
  K.box('plaster', 5, 12, -42, 8, 24, 8, { color: 0xF6F0E2 }); K.box('plaster', 5, 24.4, -42, 9, .8, 9, { color: 0xFFFFFF });
  K.cyl('plaster', 5, 27, -42, 3.2, 4.4, { seg: 8, color: 0xF6F0E2 }); K.add('roof', hipG(.02), M(5, 29.2, -42, 0, PI / 8, 0, 7.5, 5, 7.5), { color: 0xC8C0B8 });
  for (const s of [-1, 1]) { const clock = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshStandardMaterial({ color: 0xFFF8E8, roughness: .6 })); clock.position.set(5, 20, -42 + s * 4.02); clock.rotation.y = s > 0 ? 0 : PI; group.add(clock); }
  for (let i = 0; i < 40; i++) { const x = r.range(-500, 500), z = r.range(-60, -150); K.box('plaster', x, 4, z, r.range(10, 20), 8, r.range(10, 18), { color: r.pick([0xF0E4CC, 0xE8D8C0, 0xF4ECDC]) }); K.add('roof', hipG(.3), M(x, 8, z, 0, 0, 0, 20, 4, 18), { color: 0xffffff }); }
  // jetty + godown
  K.box('wood', -40, 2.4, 50, 6, .3, 160, { color: 0x9C7A58 });
  for (let z = -25; z < 130; z += 6) for (const s of [-1, 1]) K.cyl('wood', -40 + s * 2.7, .2, z, .22, 5, { seg: 8, color: 0x5E4A38 });
  K.box('wood', -40, 4, 126, 8, 3.2, 6, { color: 0xB89A70 }); K.add('roof', hipG(.1), M(-40, 5.6, 126, 0, 0, 0, 9, 1.6, 7));
  // sampans tied at the jetty
  for (let i = 0; i < 4; i++) { const bz = 30 + i * 22, sx = i % 2 ? 1 : -1; const hull = new THREE.SphereGeometry(1, 12, 8, 0, TAU, PI / 2, PI / 2); hull.scale(4, 1, 1.1);
    K.add('wood', hull, M(-40 + sx * 6, .35, bz, 0, PI / 2 + r.range(-.2, .2), 0), { color: 0x7A5A3A }); }
  // shore palms + jungle on the hills
  const palms = [];
  for (let i = 0; i < 110; i++) { const x = r.range(-650, 650), z = r() < .6 ? r.range(-6, -24) : r.range(-45, -160); if (z < -30 && z > -50 && Math.abs(x) < 340) continue; palms.push({ x, y: H(x, z), z, s: r.range(.9, 1.35), ry: r() * TAU }); }
  group.add(palmField(palms, seed));
  const jungle = [];
  for (let i = 0; i < 900; i++) { const x = r.range(-1200, 1200), z = r.range(-170, -760); jungle.push({ x, y: H(x, z) + 1, z, s: r.range(7, 13), ry: r() * TAU }); }
  group.add(canopy(jungle, 0x3E6A3A, seed));
  group.add(K.build(mats(), { name: 'penang' }));
  // hazy far ridges (dawn colours), unfogged
  const far = card(5200, 500, 2048, 256, (g, w, h) => { const q = rng(seed + 3);
    ridge(g, w, h, q, { peak: .8, col: 'rgba(176,140,160,.9)', col2: 'rgba(222,176,160,.8)' });
    ridge(g, w, h, q, { peak: .5, col: 'rgba(146,124,146,.95)', col2: 'rgba(200,160,150,.9)' }); }, { fog: false });
  far.position.set(0, 200, -1500); group.add(far);

  const berth = anchor('berth', 120, 0, 250, group); berth.rotation.y = PI * .92;   // cruiser at anchor, bow roughly -X (into the tide)
  const entry = new THREE.CatmullRomCurve3([V(-1600, 0, 1400), V(-900, 0, 860), V(-420, 0, 420), V(-60, 0, 330), V(240, 0, 320), V(520, 0, 380)]);
  const anchors = { berth, entry, entryFn: u => entry.getPoint(u), jetty: anchor('jettyEnd', -40, 2.6, 128, group),
    cameraHints: {
      dawnWide: { pos: V(-260, 22, 560), target: V(110, 24, 190), fov: 40 },      // from seaward: Emden sliding in, cruiser at anchor, town behind
      jettyLow: { pos: V(-36, 4, 135), target: V(150, 8, 380), fov: 38 },        // from the jetty end toward the berth
    } };
  return { group, anchors, update() {} };
}

// =====================================================================================================  G  island
export function makeIsland(opts = {}) {
  const seed = opts.seed ?? 12, r = rng(seed * 7 + 2);
  const group = new THREE.Group(); group.name = 'set:island';
  const A = 260, B = 130;
  const dist = (x, z) => { const a = Math.atan2(z / B, x / A); const wob = 1 + .06 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 7); return Math.hypot(x / A, z / B) / wob; };
  const H = (x, z) => { const d = dist(x, z);
    if (d < 1) return 2.6 * smooth(clamp01((1 - d) / .35)) - .05 + .4 * noise1(x * .05 + z * .03, 2) * clamp01((1 - d) * 4);
    if (d < 1.45) return -.35 - (d - 1) * .4;
    return -.55 - Math.min(20, (d - 1.45) * 60); };
  const tg = terrain(1400, 1000, 280, 200, H, { color: (x, z, c) => { const d = dist(x, z);
    if (d < .82) c.setRGB(.82, .78, .6); else if (d < 1.04) c.setRGB(1.05, 1.03, .98); else if (d < 1.45) c.setRGB(.62, .92, .88); else c.setRGB(.3, .55, .6); } });
  const ter = new THREE.Mesh(tg, mat('sand', { color: 0xffffff })); ter.receiveShadow = true; group.add(ter);
  // palms (dense), undergrowth
  const palms = [], bushes = [];
  for (let i = 0; i < 520; i++) { const a = r() * TAU, k = Math.sqrt(r()) * .9, x = Math.cos(a) * k * A, z = Math.sin(a) * k * B; if (dist(x, z) > .9) continue;
    palms.push({ x, y: H(x, z) - .1, z, s: r.range(.8, 1.35), ry: r() * TAU }); }
  for (let i = 0; i < 500; i++) { const a = r() * TAU, k = Math.sqrt(r()) * .86, x = Math.cos(a) * k * A, z = Math.sin(a) * k * B; bushes.push({ x, y: H(x, z) - .3, z, s: r.range(1.5, 3.5), ry: r() * TAU }); }
  group.add(palmField(palms, seed));
  group.add(bushField(bushes, seed, 0x5C8A3E));
  // driftwood and coral blocks on the beach
  const K = new Kit();
  for (let i = 0; i < 40; i++) { const a = r() * TAU, x = Math.cos(a) * A * .97, z = Math.sin(a) * B * .97; K.add('stone', blobG(seed + i, 1), M(x, H(x, z), z, r(), r(), 0, r.range(.4, 1.2), r.range(.3, .6), r.range(.4, 1)), { color: 0xE8E0D0 }); }
  for (let i = 0; i < 16; i++) { const a = r() * TAU, x = Math.cos(a) * A * .95, z = Math.sin(a) * B * .95; K.beam('wood', V(x, H(x, z) + .1, z), V(x + r.range(-3, 3), H(x, z) + .1, z + r.range(-3, 3)), .12, { color: 0xC8B8A0 }); }
  group.add(K.build(mats(), { name: 'island' }));
  // surf on the reef edge and on the beach
  const ring = (k, y, n = 160) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; let lo = 0, hi = 3; const cx = Math.cos(a) * A, cz = Math.sin(a) * B;
    for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; if (dist(cx * m, cz * m) < k) lo = m; else hi = m; } p.push(V(cx * lo, y, cz * lo)); } return p; };
  const reefSurf = foamRibbon(ring(1.45, .06), 14, true, seed); group.add(reefSurf.mesh);
  const reefSurf2 = foamRibbon(ring(1.5, .05), 8, true, seed + 1); group.add(reefSurf2.mesh);
  const beachSurf = foamRibbon(ring(1.01, .04), 4, true, seed + 2); group.add(beachSurf.mesh);
  const wreckSpot = anchor('wreckSpot', 40, 0, 200, group); wreckSpot.rotation.y = PI / 2;   // ship +X (bow) → -Z, toward the island
  const anchors = { wreckSpot, reefEdgeZ: 188,
    cameraHints: {
      wideWreck: { pos: V(300, 70, 520), target: V(0, 0, 140), fov: 38 },     // shot 26: pull back from the smoking wreck, island behind
      lowBeach: { pos: V(-60, 2.2, 128), target: V(40, 6, 200), fov: 38 },      // from the beach toward the wreck
    } };
  return { group, anchors, update(t) { reefSurf.update(t); reefSurf2.update(t + 2); beachSurf.update(t * 1.4); } };
}
