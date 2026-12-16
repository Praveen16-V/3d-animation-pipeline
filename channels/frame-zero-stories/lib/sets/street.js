// Set A — present-day Chennai street at golden hour (shots 1–2, 30–31).
// Layout: the street runs along X (asphalt z ∈ [-4, 4]); the hero side (tea shop, fruit cart) is the north side, z < 0,
// fronts at z = -7.5 facing +Z. The fruit cart stands on the north shoulder at (1.5, 0, -4.9), long side along X.
import * as THREE from 'three';
import { rng, ctex, fxLayer, clamp01, easeOut } from '../core.js';
import { Kit, M, V, PI, TAU, mats, mat, terrain, roundTree, signTex, signMesh, wireG, anchor, TA, LA, glowTex } from './kit.js';
import { modernBlock, CHENNAI_COLORS } from './buildings.js';

const SHOP_SIGNS = [
  ['ஸ்ரீ லட்சுமி ஸ்டோர்ஸ்', '#B8322B', '#FFF4D6'], ['செல்வம் மொபைல்ஸ்', '#1F5FA8', '#FFFFFF'], ['அன்னை மெடிக்கல்ஸ்', '#2E8A4E', '#FFFFFF'],
  ['கணேஷ் ஹார்டுவேர்ஸ்', '#E2A72E', '#2A1C10'], ['முத்து ஜுவல்லரி', '#7A2A6A', '#FFE7A0'], ['சரவணா டெய்லர்ஸ்', '#D9552B', '#FFFFFF'],
  ['வேலன் ஸ்வீட்ஸ்', '#C42E52', '#FFF0C8'], ['பாரதி புக் ஸ்டால்', '#2B6E78', '#F6F0DC'],
];
function shopSign(text, bg, fg) {
  return signTex(1024, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, 6, w, 8);
    g.fillStyle = fg; g.font = '800 78px SetTamil, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 6, w * .92); });
}
// posters: our own invented film / event posters
function poster(seed, kind) {
  return signTex(256, 360, (g, w, h) => { const r = rng(seed);
    const pal = [['#F2C230', '#C2271F', '#1C1C1C'], ['#1E3F8A', '#F6D24A', '#FFFFFF'], ['#E2572B', '#FFF3D0', '#2A1A12'], ['#2F8F6B', '#FFFFFF', '#F2C230']][kind % 4];
    g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
    if (kind % 2 === 0) { g.fillStyle = pal[1]; g.beginPath(); g.arc(w * .5, h * .42, w * .34, 0, TAU); g.fill();
      g.fillStyle = pal[2]; g.beginPath(); g.ellipse(w * .5, h * .5, w * .16, h * .2, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(w * .5, h * .27, w * .12, 0, TAU); g.fill(); }
    else { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? pal[1] : pal[2]; g.fillRect(0, h * (.12 + i * .08), w, h * .04); } }
    g.fillStyle = pal[1]; g.font = '800 46px SetTamil, sans-serif'; g.textAlign = 'center';
    g.fillText(['மின்னல் வேகம்', 'இசை இரவு', 'புயல் வீரன்', 'டியூஷன்'][kind % 4], w / 2, h * .84, w * .92);
    g.font = '600 22px SetTamil, sans-serif'; g.fillStyle = pal[2] === '#1C1C1C' ? '#FFFFFF' : pal[2];
    g.fillText(['விரைவில்', 'சனிக்கிழமை', 'இன்று முதல்', 'சேர்க்கை'][kind % 4], w / 2, h * .94);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,250,235,${r() * .18})`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(r() * w * .5, 0, 3, h); });
}

export function makeStreet(opts = {}) {
  const seed = opts.seed ?? 1, r = rng(seed * 31 + 5);
  const group = new THREE.Group(); group.name = 'set:street';
  const K = new Kit();

  // ---- ground: asphalt road, dusty shoulders, kerbs, and open ground beyond
  const ground = new THREE.Mesh(terrain(400, 200, 8, 4, () => -.02), mat('dirt', { vertexColors: false, color: 0xEED2A8 }));
  ground.receiveShadow = true; group.add(ground);
  K.add('asphalt', new THREE.PlaneGeometry(220, 8).rotateX(-PI / 2), M(0, .0, 0));
  for (const s of [-1, 1]) {
    K.box('concrete', 0, .07, s * 4.1, 220, .14, .2, { color: 0xD9D2C2 });
    for (let i = -40; i < 40; i++) if (i % 2 === 0) K.box('paint', i * 2.75 + 1.3, .145, s * 4.1, 1.35, .012, .21, { color: 0x2A2A2A });   // black-and-white kerb
    K.add('dirt', new THREE.PlaneGeometry(220, 3.5).rotateX(-PI / 2), M(0, .015, s * 5.75), { color: 0xF2DCC0 });
  }
  for (let i = -20; i < 20; i++) K.box('paint', i * 6 + 1.5, .006, 0, 3, .01, .14, { color: 0xF1EEE6 });   // centre dashes

  // ---- buildings: north (hero) side and south side
  const signs = [];
  let x = -78, si = 0;
  while (x < 78) {
    const w = r.range(6, 9.5), cx = x + w / 2;
    if (Math.abs(cx + 3.6) < 4.2) { x = -0.1; continue; }   // gap for the tea shop (x ∈ [-7.7, -0.1])
    const near = Math.abs(cx) < 40;
    const b = modernBlock(K, { x: cx, z: -7.5, w, floors: r.int(2, 4), color: r.pick(CHENNAI_COLORS), face: 1, seed: seed * 100 + si, detail: near ? 1 : 0, shop: true });
    if (b.sign && near) signs.push({ ...b.sign, k: si });
    x += w + r.range(0, .3); si++;
  }
  x = -78;
  while (x < 78) {
    const w = r.range(6, 9.5), cx = x + w / 2, near = Math.abs(cx) < 40, hero = Math.abs(cx) < 26;   // low and set back opposite the cart: keeps the sun on the hero side
    const b = modernBlock(K, { x: cx, z: hero ? 11 : 7.5, w, floors: hero ? 1 : r.int(2, 4), color: r.pick(CHENNAI_COLORS), face: -1, seed: seed * 200 + si, detail: near ? 1 : 0, shop: true });
    if (b.sign && near) signs.push({ ...b.sign, k: si });
    x += w + r.range(0, .3); si++;
  }
  // shop signs with invented Tamil names
  signs.forEach((s, i) => { const [t, bg, fg] = SHOP_SIGNS[(i * 3 + seed) % SHOP_SIGNS.length];
    const m = signMesh(s.w, s.h, shopSign(t, bg, fg)); m.position.copy(s.pos); m.rotation.y = s.ry; group.add(m); });

  // ---- tea shop (x ∈ [-7.7, -0.1]): a lower building with an open front, counter, kettle, jars, awning, sign
  const TS = { x: -3.9, z: -7.5, w: 7.4 };
  K.box('plaster', TS.x, 2.0, TS.z - 4.5, TS.w, 4.0, 9, { color: 0xE8D7A0 });
  K.box('plaster', TS.x, 4.4, TS.z - .15, TS.w + .1, .8, .3, { color: 0xF4EEE0 });
  K.box('dark', TS.x, 1.45, TS.z + .005, TS.w - .8, 2.8, .02, { color: 0x1A1411 });
  for (const s of [-1, 1]) K.box('plaster', TS.x + s * (TS.w / 2 - .2), 1.5, TS.z + .1, .4, 3, .3, { color: 0xF4EEE0 });
  // back shelves with tins and jars, seen in the dark opening
  for (let k = 0; k < 3; k++) {
    K.box('wood', TS.x, .9 + k * .55, TS.z - 2.4, TS.w - 1.4, .05, .4, { color: 0x8A5A36 });
    for (let j = 0; j < 14; j++) K.cyl('plastic', TS.x - 2.8 + j * .42, 1.06 + k * .55, TS.z - 2.4, .1, .28, { color: [0xC23A2A, 0xE8B23A, 0x2F6FB0, 0xF2F0E6, 0x3E9A4A][(j + k) % 5], seg: 8 });
  }
  // counter + steel top + glass jars + stove + kettle
  K.box('wood', TS.x + 1.4, .5, TS.z + .45, 3.4, 1.0, .8, { color: 0x6E9AB8 });
  K.box('steel', TS.x + 1.4, 1.02, TS.z + .45, 3.5, .04, .9, { color: 0xD8D8D8 });
  for (let j = 0; j < 4; j++) {
    const jx = TS.x + .1 + j * .4;
    K.cyl('glass', jx, 1.22, TS.z + .62, .13, .36, { color: 0xCFE3E6, seg: 12 });
    K.cyl('plastic', jx, 1.16, TS.z + .62, .11, .22, { color: [0xE8A040, 0xD86A2A, 0xF0D070, 0xB85A2A][j], seg: 10 });   // biscuits, murukku, ...
    K.cyl('plastic', jx, 1.43, TS.z + .62, .135, .05, { color: 0xD23A30, seg: 12 });
  }
  K.box('steel', TS.x + 2.6, 1.14, TS.z + .35, .5, .2, .5, { color: 0x3A3836 });   // stove
  const kettleG = new THREE.LatheGeometry([[.0, 0], [.16, 0], [.2, .08], [.2, .22], [.15, .32], [.06, .36], [.07, .4], [.0, .41]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  K.add('steel', kettleG, M(TS.x + 2.6, 1.24, TS.z + .35), { color: 0xE6E6E6, keepUV: true });
  K.beam('steel', V(TS.x + 2.78, 1.36, TS.z + .35), V(TS.x + 2.98, 1.52, TS.z + .35), .02, { color: 0xE6E6E6 });   // spout
  K.add('steel', new THREE.TorusGeometry(.14, .012, 6, 16, PI), M(TS.x + 2.6, 1.64, TS.z + .35), { color: 0xE6E6E6, keepUV: true });
  // banana bunch hanging at the front
  for (let j = 0; j < 9; j++) { const a = j / 9 * TAU; K.add('paint', new THREE.CapsuleGeometry(.03, .14, 3, 6), M(TS.x - 2.6 + Math.cos(a) * .08, 2.15 - j * .025, TS.z + .45 + Math.sin(a) * .08, .3 * Math.cos(a), 0, .3 * Math.sin(a)), { color: 0xE8C84A }); }
  K.beam('dark', V(TS.x - 2.6, 2.95, TS.z + .45), V(TS.x - 2.6, 2.25, TS.z + .45), .01);
  // awning: striped canvas sloping out over the pavement on two poles
  const awn = signTex(512, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#F4EFE3' : '#2F7FA8'; g.fillRect(i * w / 16, 0, w / 16, h); } });
  awn.wrapS = THREE.RepeatWrapping;
  const awnM = new THREE.Mesh(new THREE.PlaneGeometry(TS.w + .4, 2.6), new THREE.MeshStandardMaterial({ map: awn, side: THREE.DoubleSide, roughness: .95 }));
  awnM.position.set(TS.x, 3.0, TS.z + 1.2); awnM.rotation.x = -PI / 2 + .32; awnM.castShadow = true; awnM.receiveShadow = true; group.add(awnM);
  const fringe = new THREE.Mesh(new THREE.PlaneGeometry(TS.w + .4, .22), awnM.material); fringe.position.set(TS.x, 2.5, TS.z + 2.43); fringe.castShadow = true; group.add(fringe);
  for (const s of [-1, 1]) K.cyl('steel', TS.x + s * (TS.w / 2 + .1), 1.28, TS.z + 2.45, .035, 2.56, { color: 0x9A9894, seg: 8 });
  // the tea-shop sign
  const teaSign = signTex(1024, 220, (g, w, h) => { g.fillStyle = '#C8302A'; g.fillRect(0, 0, w, h); g.fillStyle = '#F7C43A'; g.fillRect(0, h - 26, w, 26); g.fillRect(0, 0, w, 10);
    g.fillStyle = '#FFF6DE'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 112px SetTamil, sans-serif'; g.fillText('ராஜா டீ ஸ்டால்', w / 2, h * .43, w * .9);
    g.fillStyle = '#6A1510'; g.font = '700 30px SetTamil, sans-serif'; g.fillText('டீ  •  காபி  •  வடை  •  பஜ்ஜி', w / 2, h - 13); });
  const tsSign = signMesh(TS.w - .3, 1.45, teaSign); tsSign.position.set(TS.x, 4.15, TS.z + .32); group.add(tsSign);
  K.box('paint', TS.x, 4.15, TS.z + .27, TS.w - .1, 1.6, .08, { color: 0x8A1E1A });
  // plastic chairs + a bench outside (seat surface heights in anchors.seats)
  const seats = [];
  const chair = (cx, cz, ry, col) => {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly, lz) => [cx + lx * c + lz * s, ly, cz - lx * s + lz * c];
    K.add('plastic', new THREE.BoxGeometry(.46, .04, .44), M(...P(0, .34, -.05), 0, ry), { color: col });
    K.add('plastic', new THREE.BoxGeometry(.46, .46, .04), M(...P(0, .6, -.27), -.12, ry), { color: col });
    for (const [lx, lz] of [[-.2, -.24], [.2, -.24], [-.2, .14], [.2, .14]]) K.add('plastic', new THREE.CylinderGeometry(.018, .022, .34, 6), M(...P(lx, .17, lz), lz * .3, ry, -lx * .3), { color: col });
    const a = anchor('seat', ...P(0, 0, 0)); a.rotation.y = ry; seats.push(a);
  };
  chair(TS.x - 2.2, TS.z + 1.6, .5, 0xD8352E); chair(TS.x - 1.3, TS.z + 2.1, -.3, 0x2F6FC0); chair(TS.x - 3.0, TS.z + 2.4, 1.2, 0xD8352E);
  K.box('plastic', TS.x - 2.0, .5, TS.z + 2.6, .5, .03, .5, { color: 0xF2F2EE }); K.cyl('plastic', TS.x - 2.0, .25, TS.z + 2.6, .04, .5, { color: 0xF2F2EE, seg: 8 });   // tea table
  K.cyl('glass', TS.x - 2.1, .56, TS.z + 2.55, .03, .09, { color: 0xC08A50, seg: 8 }); K.cyl('glass', TS.x - 1.9, .56, TS.z + 2.68, .03, .09, { color: 0xC08A50, seg: 8 });
  K.box('wood', TS.x + 4.6, .33, TS.z + .95, 1.8, .06, .42, { color: 0x6A4A2E });
  for (const s of [-1, 1]) K.box('wood', TS.x + 4.6 + s * .75, .15, TS.z + .95, .06, .3, .38, { color: 0x5A3E26 });
  { const a = anchor('seat', TS.x + 4.6, 0, TS.z + 1.0); seats.push(a); }

  // ---- posters on a compound wall between two shops (north side, east of the cart)
  K.box('plaster', 9.2, 1.15, -7.3, 4.6, 2.3, .3, { color: 0xEADBC0 });
  [0, 1, 2, 3, 0].forEach((k, i) => { const p = signMesh(.82, 1.15, poster(seed * 9 + i, k)); p.position.set(7.4 + i * .9, 1.2 + (i % 2) * .08, -7.14); p.rotation.z = (i % 3 - 1) * .03; group.add(p); });
  // posters on the tea-shop side wall
  { const p = signMesh(.82, 1.15, poster(seed * 9 + 7, 2)); p.position.set(-7.75, 1.7, -6.5); p.rotation.y = -PI / 2; group.add(p); }

  // ---- concrete poles and overhead wires
  const poles = [];
  for (let px = -60; px <= 60; px += 15) { const pz = -6.9; K.box('concrete', px + 2.2, 4.25, pz, .22, 8.5, .22, { color: 0xCFC8BA }); K.box('concrete', px + 2.2, 8.0, pz, 1.6, .12, .12, { color: 0xCFC8BA }); poles.push(V(px + 2.2, 8.0, pz)); }
  for (let i = 0; i < poles.length - 1; i++) for (const dx of [-.7, 0, .7]) K.add('dark', wireG(poles[i].clone().add(V(0, .06, dx * .1 + dx)), poles[i + 1].clone().add(V(0, .06, dx)), .5 + Math.abs(dx) * .2, .012), null, { color: 0x1E1C1C });
  for (let i = 1; i < poles.length - 1; i += 2) K.add('dark', wireG(poles[i].clone(), V(poles[i].x + 3, 6.6, 7.5), .6, .012), null, { color: 0x1E1C1C });   // across the street
  K.add('dark', wireG(V(-12, 7.2, -7.6), V(6, 6.9, -7.6), 1.2, .02), null, { color: 0x1E1C1C });   // a loose cable along the facades

  // ---- neem trees, a parked scooter or two, a dustbin, a stray crate of empty bottles
  roundTree(K, 6.2, -6.3, 1.15, seed + 3, { leaf: 0xB8D890 });
  roundTree(K, -22, 6.2, 1.0, seed + 4, { leaf: 0xB0D088 });
  roundTree(K, 30, -6.4, .95, seed + 5, { leaf: 0xC0DC98 });
  K.cyl('stone', 6.2, .2, -6.3, .7, .4, { color: 0xD8CFC0, seg: 16 });   // tree platform
  const scooter = (sx, sz, ry, col) => {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly, lz) => [sx + lx * c + lz * s, ly, sz - lx * s + lz * c];
    for (const lz of [-.6, .62]) K.add('rubber', new THREE.TorusGeometry(.2, .07, 8, 16), M(...P(0, .27, lz), 0, ry + PI / 2), {});
    K.add('paint', new THREE.CapsuleGeometry(.2, .7, 4, 10), M(...P(0, .5, -.25), PI / 2, ry), { color: col });
    K.add('paint', new THREE.BoxGeometry(.32, .08, .55), M(...P(0, .32, .15), 0, ry), { color: 0x2A2A2A });
    K.add('paint', new THREE.BoxGeometry(.34, .1, .62), M(...P(0, .72, -.3), 0, ry), { color: 0x1E1E1E });   // seat
    K.add('paint', new THREE.BoxGeometry(.32, .7, .14), M(...P(0, .7, .52), -.25, ry), { color: col });       // front shield
    K.add('steel', new THREE.CylinderGeometry(.018, .018, .7, 6), M(...P(0, 1.08, .55), 0, ry, PI / 2), { color: 0x2A2A2A });
    K.add('paint', new THREE.SphereGeometry(.08, 8, 6), M(...P(0, .98, .64), 0, ry), { color: 0xF4F0D8 });
  };
  scooter(4.2, -5.9, PI / 2 + .25, 0x2F78B8); scooter(-11.5, -6.2, PI / 2 - .2, 0xC8C3B8); scooter(16, 5.8, -PI / 2 + .3, 0xB82E2A);
  K.cyl('plastic', 11.6, .45, -6.4, .3, .9, { color: 0x2E7A3E, seg: 12 });
  K.box('plastic', -9.1, .18, -6.4, .45, .36, .32, { color: 0xE0A020 });
  for (let j = 0; j < 6; j++) K.cyl('glass', -9.25 + (j % 3) * .14, .44, -6.47 + (j >> 1 & 1) * .14, .03, .2, { color: 0x5A3A20, seg: 6 });

  // ---- the fruit cart (its own group so it can be shoved), oranges instanced
  const cart = new THREE.Group(); cart.name = 'cart'; cart.position.set(1.5, 0, -4.9); group.add(cart);
  const tray = new THREE.Group(); tray.position.set(0, .82, 0); cart.add(tray);
  const CK = new Kit();
  CK.box('wood', 0, 0, 0, 1.9, .06, .95, { color: 0xC79A62 });
  for (const s of [-1, 1]) { CK.box('wood', 0, .08, s * .46, 1.9, .14, .04, { color: 0x9E6E40 }); CK.box('wood', s * .93, .08, 0, .04, .14, .95, { color: 0x9E6E40 }); }
  CK.box('cloth', 0, .04, 0, 1.8, .01, .85, { color: 0x3E8A3A });   // green sacking under the fruit
  for (const s of [-1, 1]) { CK.add('rubber', new THREE.TorusGeometry(.36, .035, 6, 24), M(0, -.45, s * .52), {}); for (let k = 0; k < 8; k++) CK.beam('steel', V(0, -.45, s * .52), V(Math.cos(k / 8 * TAU) * .35, -.45 + Math.sin(k / 8 * TAU) * .35, s * .52), .008, { color: 0x6A6A66 }); }
  CK.beam('steel', V(0, -.45, -.55), V(0, -.45, .55), .02, { color: 0x6A6A66 });
  CK.box('wood', 0, -.15, 0, 1.6, .06, .8, { color: 0x8A5E36 });
  for (const s of [-1, 1]) { CK.beam('wood', V(-.9, -.06, s * .4), V(-1.6, .04, s * .38), .025, { color: 0x8A5E36 }); CK.beam('wood', V(.85, -.06, s * .4), V(.85, -.8, s * .4), .03, { color: 0x8A5E36 }); }
  CK.beam('steel', V(.3, 0, .44), V(.3, 1.35, .44), .018, { color: 0x7A7A76 });
  // canvas umbrella
  const umb = new THREE.ConeGeometry(.95, .32, 10, 1, true); umb.translate(0, -.16, 0); umb.rotateX(PI);
  CK.add('cloth', umb, M(.3, 1.55, .44, .15, 0, .1), { color: 0xE8A030 });
  tray.add(CK.build(mats(), { name: 'cart' }));
  // a little price board on the cart
  const price = signTex(256, 128, (g, w, h) => { g.fillStyle = '#F4EBD6'; g.fillRect(0, 0, w, h); g.fillStyle = '#B83A1E'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 46px SetTamil, sans-serif'; g.fillText('ஆரஞ்சு', w / 2, h * .38); g.font = '800 34px SetLatin, sans-serif'; g.fillStyle = '#2A2A2A'; g.fillText('₹ 80 / KG', w / 2, h * .76); });
  const pb = signMesh(.34, .17, price); pb.position.set(-.7, .2, .49); pb.rotation.x = -.25; tray.add(pb);

  // oranges: a pile on the tray (stay) + the ones thrown by the crash (fly)
  const R0 = .045, orTex = ctex(64, 64, (g, w, h) => { const q = rng(77); g.fillStyle = '#F58A1F'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${q() < .5 ? '255,180,80' : '170,60,10'},${q() * .35})`; g.fillRect(q() * w, q() * h, 2, 2); } });
  const orGeo = new THREE.SphereGeometry(R0, 14, 10); orGeo.scale(1, .92, 1);
  const orMat = new THREE.MeshStandardMaterial({ map: orTex, roughness: .45, emissive: 0x6A2A00, emissiveIntensity: .25 });
  const pile = [];   // tray-local positions
  { const q = rng(seed * 7 + 1);
    for (let layer = 0; layer < 5; layer++) { const nx = 19 - layer * 3, nz = 9 - layer * 2; if (nz < 1) break;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pile.push(V((i - (nx - 1) / 2) * .092 + q.range(-.01, .01), .09 + layer * .07 + q.range(-.005, .01), (j - (nz - 1) / 2) * .09 + q.range(-.01, .01))); } }
  // which ones fly: the top layers and the +X end (where the bike hits)
  const flyIdx = [], stayIdx = [];
  pile.forEach((p, i) => ((p.y > .25 && hashI(i) < .55) || (p.x > .6 && p.y > .1 && hashI(i) < .7) ? flyIdx : stayIdx).push(i));
  const stayIM = new THREE.InstancedMesh(orGeo, orMat, stayIdx.length); stayIM.castShadow = true; stayIM.receiveShadow = true;
  const col = new THREE.Color();
  stayIdx.forEach((pi, i) => { stayIM.setMatrixAt(i, M(pile[pi].x, pile[pi].y, pile[pi].z, pi, pi * 2.1, 0)); stayIM.setColorAt(i, col.setHSL(.075 + hashI(pi * 3) * .025, .9, .5 + hashI(pi) * .1)); });
  tray.add(stayIM);
  const flyIM = new THREE.InstancedMesh(orGeo, orMat, flyIdx.length); flyIM.castShadow = true; flyIM.receiveShadow = true; flyIM.frustumCulled = false; group.add(flyIM);
  flyIdx.forEach((pi, i) => flyIM.setColorAt(i, col.setHSL(.075 + hashI(pi * 3) * .025, .9, .5 + hashI(pi) * .1)));
  // pre-simulated trajectories (deterministic): 240 Hz for 4 s; impact from +X heading -X (the bike path)
  const HZ = 240, NS = 960, traj = new Float32Array(flyIdx.length * NS * 4);
  const cartW = V(), trayW = V(1.5, .82, -4.9);
  { const q = rng(seed * 13 + 9);
    flyIdx.forEach((pi, i) => {
      const p = pile[pi].clone().add(trayW), d = V(p.x - (trayW.x + 1.2), 0, p.z - trayW.z + q.range(-.25, .25)); d.y = 0; d.normalize();
      const spd = q.range(1.0, 2.6), v = V(d.x * spd - q.range(.6, 1.6), q.range(1.4, 3.2), d.z * spd * 1.2 + q.range(-.5, .5));
      let ang = 0; let spin = q.range(6, 16) * q.sign();
      const delay = Math.max(0, (trayW.x + .95 - p.x) * .04);   // the wave of the hit runs across the tray
      for (let s = 0; s < NS; s++) {
        const tt = s / HZ, o = (i * NS + s) * 4;
        if (tt >= delay) {
          const dt = 1 / HZ; v.y -= 9.8 * dt; p.addScaledVector(v, dt); ang += spin * dt;
          if (p.y < R0) { p.y = R0; if (v.y < -.6) { v.y = -v.y * .42; v.x *= .75; v.z *= .75; spin *= .7; } else { v.y = 0; const h = Math.hypot(v.x, v.z), nh = Math.max(0, h - 1.8 * dt);
            v.x *= h ? nh / h : 0; v.z *= h ? nh / h : 0; spin = nh / R0 * Math.sign(spin || 1); } }
        }
        traj[o] = p.x; traj[o + 1] = p.y; traj[o + 2] = p.z; traj[o + 3] = ang;
      }
    });
  }
  const restM = flyIdx.map(pi => pile[pi]);
  const _m = new THREE.Matrix4(), _p = V(), _qq = new THREE.Quaternion(), _s = V(1, 1, 1), _ax = V();
  const oranges = {
    count: flyIdx.length + stayIdx.length, flying: flyIM, resting: stayIM,
    // pure in (t, t0): before t0 the pile is intact; from t0 the fruit is thrown out, bounces and rolls to rest
    update(t, t0 = null) {
      const tau = t0 == null ? -1 : t - t0;
      for (let i = 0; i < flyIdx.length; i++) {
        if (tau < 0) { const p = restM[i]; _m.copy(M(p.x + trayW.x, p.y + trayW.y, p.z + trayW.z, flyIdx[i], flyIdx[i] * 2.1, 0)); }
        else {
          const f = Math.min(NS - 1.001, tau * HZ), s0 = Math.floor(f), k = f - s0, o0 = (i * NS + s0) * 4, o1 = o0 + 4;
          _p.set(traj[o0] + (traj[o1] - traj[o0]) * k, traj[o0 + 1] + (traj[o1 + 1] - traj[o0 + 1]) * k, traj[o0 + 2] + (traj[o1 + 2] - traj[o0 + 2]) * k);
          _ax.set(hashI(i * 5) - .5, hashI(i * 7) - .5, hashI(i * 11) - .5).normalize();
          _qq.setFromAxisAngle(_ax, traj[o0 + 3] + flyIdx[i]); _m.compose(_p, _qq, _s);
        }
        flyIM.setMatrixAt(i, _m);
      }
      flyIM.instanceMatrix.needsUpdate = true;
    },
  };
  // cart shove after the hit: slides and rocks, then settles
  function cartUpdate(t, t0) {
    const tau = t0 == null ? -1 : t - t0;
    if (tau < 0) { cart.position.set(1.5, 0, -4.9); cart.rotation.set(0, 0, 0); tray.rotation.set(0, 0, 0); return; }
    const e = easeOut(clamp01(tau / .5));
    cart.position.set(1.5 - .45 * e, 0, -4.9 - .25 * e); cart.rotation.y = .22 * e;
    tray.rotation.z = Math.sin(tau * 14) * Math.exp(-tau * 4) * .12; tray.rotation.x = -Math.sin(tau * 11 + 1) * Math.exp(-tau * 4) * .05;
  }

  // ---- dust motes in the low sun (FX layer)
  const NM = 260, mp = new Float32Array(NM * 3), base = [];
  { const q = rng(seed * 3 + 2); for (let i = 0; i < NM; i++) base.push([q.range(-8, 8), q.range(.2, 3.5), q.range(-7, 4), q.range(0, 100)]); }
  const motesG = new THREE.BufferGeometry(); motesG.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(motesG, new THREE.PointsMaterial({ map: glowTex(), color: 0xFFE2A8, size: .05, sizeAttenuation: true, transparent: true, opacity: .8,
    depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; fxLayer(motes); group.add(motes);
  function motesUpdate(t) { for (let i = 0; i < NM; i++) { const [bx, by, bz, ph] = base[i];
    mp[i * 3] = bx + Math.sin(t * .23 + ph) * .6 + t * .08; mp[i * 3 + 1] = by + Math.sin(t * .31 + ph * 1.7) * .25; mp[i * 3 + 2] = bz + Math.cos(t * .19 + ph) * .5; }
    motesG.attributes.position.needsUpdate = true; }

  group.add(K.build(mats(), { name: 'street' }));

  // ---- anchors
  const bikePath = new THREE.CatmullRomCurve3([V(22, 0, -.8), V(12, 0, -1.6), V(5.5, 0, -3.4), V(2.6, 0, -4.7), V(0, 0, -4.9), V(-3.5, 0, -3.8), V(-9, 0, -2.6)]);
  const anchors = {
    bikeStart: anchor('bikeStart', 22, 0, -.8, group),     // faces -X (rotation.y = -PI/2: toon/bike +Z → -X)
    bikePath,                                               // passes through the cart at u ≈ .55 (x ≈ 2.6 → 0)
    bikeImpactU: .52,
    cart: anchor('cartAnchor', 0, 0, 0, cart),              // follows the cart shove; tray top at y ≈ .85
    shopkeeper: anchor('shopkeeper', -2.6, 0, -6.4, group),// beside the tea counter, faces +Z / toward the cart
    seats,                                                  // toon roots (floor level) for POSES.sit on a .36 m seat; rotation.y = facing
    teaShop: anchor('teaShop', TS.x, 0, TS.z, group),
    cameraHints: {
      shot1Crash: { pos: V(5.2, 1.25, 1.8), target: V(1.2, .9, -4.8), fov: 38 },          // low 3/4 on the cart, tea shop behind
      shot1Push: { pos: V(3.6, 1.1, -.6), target: V(1.0, 1.0, -4.9), fov: 38 },
      shot2Shopkeeper: { pos: V(-.6, 1.55, -3.6), target: V(-2.6, 1.55, -6.4), fov: 34 }, // close on the shopkeeper, sign above
      shot30Boy: { pos: V(-5.6, 1.2, -1.2), target: V(-3.5, 1.1, -3.8), fov: 36 },
      shot31Wide: { pos: V(9, 2.2, 5.2), target: V(-2, 3.2, -7), fov: 40 },                  // shop + sky behind for the cloud silhouette
    },
  };
  anchors.bikeStart.rotation.y = -PI / 2;
  anchors.shopkeeper.rotation.y = .6;
  for (const s of seats) group.add(s);

  const state = { crashT: opts.crashT ?? null };
  function update(t, st = {}) {
    const t0 = st.crashT !== undefined ? st.crashT : state.crashT;
    oranges.update(t, t0); cartUpdate(t, t0); motesUpdate(t);
  }
  update(0);
  return { group, anchors, update, oranges, state, cart };
}
const hashI = i => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
