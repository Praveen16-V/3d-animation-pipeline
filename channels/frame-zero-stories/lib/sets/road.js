// Set E — the morning after the raid: a dusty road out of Madras, palms and huts, a bullock cart, and a small railway
// station where a 1910s train pulls out (shots 18–19).
// Layout: the road runs along X (z ∈ [-3.5, 3.5]); the railway is parallel at z = -22 (broad gauge), the platform is
// z ∈ [-20.3, -15.5], x ∈ [-38, 38] (top at y = .9). The train faces +X; its loco front starts at x = 30.
// state: { trainT0 (the train starts moving at this t; null = standing), cartT0 (bullock cart walks from x = -14 from cartT0) }
import * as THREE from 'three';
import { rng, ctex, addOutline, clamp01, smooth } from '../core.js';
import { Kit, M, V, PI, TAU, mats, mat, terrain, card, ridge, palmField, roundTree, bushField, anchor, signTex, signMesh } from './kit.js';
import { hut, hipG, colonialBlock } from './buildings.js';

const GAUGE = 1.676, TRACK_Z = -22;

function spokeTex(col, rim = '#2A2420') {
  return ctex(256, 256, (g, w, h) => { g.fillStyle = col; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(w / 2, h / 2, w * .44, 0, TAU); g.fill();
    g.strokeStyle = col; g.lineWidth = 14; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w * .45, h / 2 + Math.sin(a) * h * .45); g.stroke(); }
    g.fillStyle = col; g.beginPath(); g.arc(w / 2, h / 2, w * .1, 0, TAU); g.fill(); g.strokeStyle = rim; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 5, 0, TAU); g.stroke(); }, [1, 1]);
}
// a wheel facing ±Z: a cylinder with a spoke texture on both caps
function wheel(rad, thick, tex, color = 0xffffff) {
  const g = new THREE.CylinderGeometry(rad, rad, thick, 28); g.rotateX(PI / 2);
  const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: 0x2A2624, roughness: .6, metalness: .3 }),
    new THREE.MeshStandardMaterial({ map: tex, transparent: false, roughness: .6, color }), new THREE.MeshStandardMaterial({ map: tex, roughness: .6, color })]);
  m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- the toon bullock (outlined, cream, painted horns), walks by phase
function makeBullock(seed = 1) {
  const g = new THREE.Group(); g.name = 'bullock';
  const cream = new THREE.MeshStandardMaterial({ color: 0xF1E8DA, roughness: .85 }), grey = new THREE.MeshStandardMaterial({ color: 0xBFB4A6, roughness: .85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2A232D, roughness: .5 }), hornM = new THREE.MeshStandardMaterial({ color: 0xC8402E, roughness: .5 }), hornTip = new THREE.MeshStandardMaterial({ color: 0x2E5FA8, roughness: .5 });
  const add = (geo, m, p, o = .02, parent = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.copy(p); mesh.castShadow = true; mesh.receiveShadow = true; if (o) addOutline(mesh, o); parent.add(mesh); return mesh; };
  const body = add(new THREE.CapsuleGeometry(.42, 1.0, 8, 20), cream, V(0, 1.15, 0)); body.rotation.x = PI / 2; body.scale.set(1, 1, .95);
  const hump = add(new THREE.SphereGeometry(.26, 16, 12), cream, V(0, 1.55, .5)); hump.scale.set(1, 1.1, 1.2);
  const head = new THREE.Group(); head.position.set(0, 1.42, 1.08); g.add(head);
  const skull = add(new THREE.SphereGeometry(.26, 18, 14), cream, V(0, 0, .12), .02, head); skull.scale.set(.9, 1, 1.25);
  const muzzle = add(new THREE.SphereGeometry(.17, 16, 12), grey, V(0, -.12, .38), .015, head); muzzle.scale.set(1.05, .85, .9);
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(.05, 10, 8), dark, V(s * .16, .06, .3), 0, head);
    const hl = add(new THREE.SphereGeometry(.016, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), V(s * .16 + .015, .08, .345), 0, head);
    add(new THREE.SphereGeometry(.03, 8, 6), dark, V(s * .07, -.13, .53), 0, head);
    const ear = add(new THREE.SphereGeometry(.1, 10, 8), cream, V(s * .28, .02, .02), .012, head); ear.scale.set(1.4, .45, .7);
    // horns: curved tubes, red with blue tips (Pongal-painted)
    const pts = [V(s * .12, .16, .05), V(s * .26, .34, 0), V(s * .3, .52, .06), V(s * .24, .66, .14)];
    const hg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .04, 8);
    const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / 9) / 10; /* taper */ }
    add(hg, hornM, V(0, 0, 0), .012, head);
    add(new THREE.SphereGeometry(.045, 8, 6), hornTip, pts[3], 0, head);
  }
  add(new THREE.SphereGeometry(.11, 12, 8), new THREE.MeshStandardMaterial({ color: 0xC8402E, roughness: .7 }), V(0, -.26, .2), .01, head);   // neck tassel
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .7, 6), dark); tail.position.set(0, 1.0, -.95); tail.rotation.x = .25; g.add(tail);
  const legs = [];
  for (const [lx, lz] of [[-.24, .55], [.24, .55], [-.24, -.55], [.24, -.55]]) {
    const hip = new THREE.Group(); hip.position.set(lx, 1.0, lz); g.add(hip);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .75, 4, 10), cream); leg.position.y = -.48; leg.castShadow = true; addOutline(leg, .015); hip.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, .1, 10), dark); hoof.position.y = -.92; hip.add(hoof);
    legs.push(hip);
  }
  g.scale.setScalar(.95);
  function walk(phase) {
    legs.forEach((l, i) => { const ph = phase * TAU + [0, PI, PI * .5, PI * 1.5][i]; l.rotation.x = Math.sin(ph) * .35; });
    head.rotation.x = Math.sin(phase * TAU * 2) * .05; head.position.y = 1.42 + Math.abs(Math.sin(phase * TAU)) * .02;
    tail.rotation.z = Math.sin(phase * TAU * .5) * .3;
  }
  walk(0);
  return { group: g, walk };
}

// ---------- 1910s broad-gauge loco + tender + carriages (faces +X, origin = front buffer beam at rail height)
function makeTrain(seed = 1) {
  const g = new THREE.Group(); g.name = 'train';
  const wheels = [], roofSpots = [];
  const black = 0x22262A, green = 0x2B4A3A, brass = 0xD8B060, red = 0xA8302A, teak = 0x7A3E22;
  const driverTex = spokeTex('#B8302A'), smallTex = spokeTex('#3A3A3A');
  const MT = mats({ brass: new THREE.MeshStandardMaterial({ color: brass, roughness: .3, metalness: .8 }) });
  // loco
  const L = new THREE.Group(); g.add(L);
  const K = new Kit();
  K.box('steel', -6, 1.25, 0, 12, .4, 2.6, { color: black });                                // running plate
  K.box('paint', .1, 1.15, 0, .2, .6, 2.9, { color: red });                                  // buffer beam
  for (const s of [-1, 1]) { K.cyl('steel', .45, 1.15, s * 1.0, .1, .5, { rz: PI / 2, color: 0x222222 }); K.cyl('steel', .72, 1.15, s * 1.0, .22, .06, { rz: PI / 2, color: 0x222222 }); }
  K.cyl('paint', -4.6, 2.35, 0, .82, 7.0, { rz: PI / 2, seg: 24, color: green });           // boiler
  K.cyl('steel', -1.0, 2.35, 0, .86, .6, { rz: PI / 2, seg: 24, color: black });            // smokebox
  K.cyl('steel', -.68, 2.35, 0, .7, .06, { rz: PI / 2, seg: 24, color: 0x3A3A3A });
  for (const x of [-2.4, -4.2, -6.4]) K.cyl('brass', x, 2.35, 0, .84, .1, { rz: PI / 2, seg: 24 });
  K.cyl('steel', -1.3, 3.55, 0, .24, 1.3, { seg: 14, r2: 1.25, color: black });             // chimney
  K.cyl('steel', -1.3, 4.25, 0, .34, .18, { seg: 14, color: black });
  K.add('brass', new THREE.SphereGeometry(.4, 14, 10, 0, TAU, 0, PI / 2), M(-4.0, 3.1, 0));  // dome
  K.cyl('brass', -6.2, 3.3, 0, .16, .5, { seg: 10 });
  K.box('paint', -9.6, 2.9, 0, 2.6, 2.9, 2.8, { color: green });                             // cab
  K.box('steel', -9.5, 4.45, 0, 3.0, .14, 3.1, { color: black });
  for (const s of [-1, 1]) { K.box('dark', -9.2, 3.3, s * 1.41, 1.0, .9, .02, { color: 0x111111 }); K.box('brass', -9.6, 2.2, s * 1.41, 2.2, .06, .03); }
  K.box('paint', -6, 1.55, 1.36, 8, .3, .06, { color: red }); K.box('paint', -6, 1.55, -1.36, 8, .3, .06, { color: red });   // valances
  for (const s of [-1, 1]) K.box('steel', -3.4, .95, s * .95, 5.2, .12, .1, { color: 0x8A8680 });   // coupling rods
  L.add(K.build(MT, { name: 'loco' }));
  for (const x of [-1.6, -4.0, -5.9, -7.8]) for (const s of [-1, 1]) {
    const big = x < -3; const w = wheel(big ? .8 : .45, .14, big ? driverTex : smallTex); w.position.set(x, big ? .8 : .45, s * GAUGE / 2); L.add(w); wheels.push({ m: w, r: big ? .8 : .45 }); }
  const chimney = anchor('chimney', -1.3, 4.4, 0, L);
  // tender
  const TK = new Kit();
  TK.box('paint', -14.3, 2.1, 0, 5.4, 2.0, 2.8, { color: green }); TK.box('steel', -14.3, 1.05, 0, 5.6, .3, 2.6, { color: black });
  TK.box('dark', -14.0, 3.2, 0, 4.8, .3, 2.4, { color: 0x15130F });   // coal
  TK.box('brass', -14.3, 2.1, 1.41, 4.6, .06, .03); TK.box('brass', -14.3, 2.1, -1.41, 4.6, .06, .03);
  L.add(TK.build(MT, { name: 'tender' }));
  for (const x of [-12.6, -14.3, -16]) for (const s of [-1, 1]) { const w = wheel(.48, .12, smallTex); w.position.set(x, .48, s * GAUGE / 2); L.add(w); wheels.push({ m: w, r: .48 }); }
  // carriages
  const carL = 15, gap = .9;
  for (let c = 0; c < 3; c++) {
    const x0 = -17.4 - gap - c * (carL + gap), cx = x0 - carL / 2;
    const CK = new Kit();
    CK.box('wood', cx, 2.3, 0, carL, 2.4, 2.9, { color: c === 1 ? 0x8A4A2A : teak });
    CK.box('steel', cx, 1.05, 0, carL + .4, .3, 2.6, { color: black });
    const roofG = new THREE.CylinderGeometry(1.9, 1.9, carL + .3, 20, 1, false, -.85, 1.7); roofG.rotateX(-PI / 2); roofG.rotateY(PI / 2);
    CK.add('paint', roofG, M(cx, 2.25, 0), { color: 0xB8B0A0 });
    const nw = 9;
    for (let i = 0; i < nw; i++) for (const s of [-1, 1]) {
      const wx = x0 - (i + .6) * carL / (nw + .2);
      CK.box('dark', wx, 2.7, s * 1.455, .8, .75, .02, { color: 0x1A1612 });
      for (let b = 0; b < 3; b++) CK.box('wood', wx - .3 + b * .3, 2.7, s * 1.47, .05, .75, .02, { color: 0xD8C090 });
      if (i % 3 === 1) CK.box('wood', wx + .5, 2.2, s * 1.46, .7, 1.8, .03, { color: 0x5A2E18 });
    }
    CK.box('paint', cx, 1.6, 1.46, carL, .08, .02, { color: 0xE0C070 }); CK.box('paint', cx, 1.6, -1.46, carL, .08, .02, { color: 0xE0C070 });
    L.add(CK.build(MT, { name: 'carriage' + c }));
    for (const bx of [x0 - 2.2, x0 - carL + 2.2]) for (const s of [-1, 1]) { const w = wheel(.48, .12, smallTex); w.position.set(bx, .48, s * GAUGE / 2); L.add(w); wheels.push({ m: w, r: .48 }); }
    for (let k = 0; k < 4; k++) { const a = anchor('trainRoof' + c + '_' + k, x0 - 2 - k * 3.6, 4.1, (k % 2 ? .45 : -.45), L); a.rotation.y = k % 2 ? 0 : PI; roofSpots.push(a); }
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const length = 17.4 + 3 * (carL + gap);
  return { group: g, loco: L, wheels, roofSpots, chimney, length,
    setX(d) { L.position.x = d; for (const w of wheels) w.m.rotation.z = -d / w.r; } };
}

export function makeRoad1914(opts = {}) {
  const seed = opts.seed ?? 6, r = rng(seed * 23 + 1);
  const group = new THREE.Group(); group.name = 'set:road1914';
  const K = new Kit();
  // ground: dusty land, paddy patches, the road
  const tg = terrain(900, 700, 90, 70, (x, z) => (Math.abs(z) < 5 ? 0 : .08 * Math.sin(x * .05) * Math.sin(z * .07)) - (z > 30 && z < 120 && Math.abs(x) < 200 ? .25 : 0), {
    cz: -100, color: (x, z, c) => { const paddy = z > 30 && z < 120 && Math.abs(x) < 200; if (paddy) c.setRGB(.62, .82, .48); else c.setRGB(1, .94, .86); } });
  const ter = new THREE.Mesh(tg, mat('dirt', { color: 0xffffff })); ter.receiveShadow = true; group.add(ter);
  K.add('dirt', new THREE.PlaneGeometry(900, 7.5).rotateX(-PI / 2), M(0, .02, 0), { color: 0xF6DDB4 });
  for (let i = 0; i < 2; i++) K.add('dirt', new THREE.PlaneGeometry(900, .45).rotateX(-PI / 2), M(0, .025, i ? 1.1 : -1.1), { color: 0xE6C9A0 });   // cart ruts
  // railway: ballast, sleepers (instanced), rails
  K.add('stone', new THREE.BoxGeometry(900, .35, 3.6), M(0, .175, TRACK_Z), { color: 0x9A9088 });
  for (const s of [-1, 1]) K.box('steel', 0, .44, TRACK_Z + s * GAUGE / 2, 900, .14, .08, { color: 0x6A625A });
  const slG = new THREE.BoxGeometry(.25, .15, 2.8), slN = 900 / .75 | 0, sl = new THREE.InstancedMesh(slG, mat('wood', { vertexColors: false, color: 0x6A5440 }), slN);
  for (let i = 0; i < slN; i++) sl.setMatrixAt(i, M(-450 + i * .75, .38, TRACK_Z)); sl.receiveShadow = true; group.add(sl);
  // platform + station building + sign + lamp posts + benches
  K.box('stone', 0, .45, -17.9, 76, .9, 4.8, { color: 0xC8BCA8 });
  K.box('stone', 0, .92, -20.15, 76, .06, .3, { color: 0xE8E0D0 });
  colonialBlock(K, { x: -8, z: -15.6 - 6.5 + 6.5, w: 14, d: 6.5, floors: 1, color: 0xE8D8B8, face: -1, arcade: false, seed: 3 });
  // canopy on posts
  K.box('wood', -8, 4.1, -16.6, 30, .12, 2.0, { color: 0x8A6A48 });   // short canopy against the station building (clear of the carriage roofs)
  for (let x = -20; x <= 4; x += 6) K.cyl('steel', x, 2.5, -17.4, .07, 3.2, { seg: 8, color: 0x3A5A48 });
  const station = signTex(1024, 256, (g, w, h) => { g.fillStyle = '#F2E6C8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2A2420'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#2A2420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 92px SetTamil, sans-serif'; g.fillText('புதுப்பேட்டை', w / 2, h * .36, w * .9);
    g.font = '800 64px SetLatin, sans-serif'; g.fillText('PUDUPET', w / 2, h * .76); });
  const sg = signMesh(3.2, .8, station); sg.position.set(10, 2.4, -20.0); group.add(sg);
  for (const s of [-1, 1]) K.cyl('wood', 10 + s * 1.5, 1.6, -20.05, .05, 1.6, { seg: 6, color: 0x2A2420 });
  for (const x of [-26, 26]) { K.box('wood', x, 1.35, -17, 1.8, .06, .45, { color: 0x6A4A2E }); K.box('wood', x, 1.6, -16.8, 1.8, .4, .05, { color: 0x6A4A2E }); }
  // luggage on the platform
  for (let i = 0; i < 7; i++) K.box(r() < .5 ? 'wood' : 'cloth', r.range(-20, 20), 1.1, r.range(-19, -16.5), r.range(.4, .8), r.range(.3, .5), r.range(.3, .5), { color: r.pick([0x7A5A36, 0xC8A878, 0x9A3A2A, 0x5A6A8A]), ry: r() });

  // huts on the south side, palms everywhere, bushes, a well, a shrine stone
  const hutsAt = [[-30, 12, .2], [-18, 14, -.3], [12, 11, .1], [26, 15, .4], [44, 12, -.2], [-52, 16, .3], [64, 14, 0]];
  hutsAt.forEach(([x, z, ry], i) => hut(K, x, z, ry + PI, seed * 10 + i));
  const palms = [];
  for (let i = 0; i < 90; i++) { const x = r.range(-220, 220), side = r() < .55 ? 1 : -1, z = side > 0 ? r.range(7, 45) : r.range(-30, -120);
    if (side > 0 && hutsAt.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 5)) continue; if (Math.abs(z - TRACK_Z) < 4) continue; if (z < -14 && z > -32) continue;
    palms.push({ x, z, s: r.range(.8, 1.25), ry: r() * TAU }); }
  for (let x = -60; x < 70; x += r.range(7, 12)) palms.push({ x, z: r.range(-6, -8), s: r.range(.85, 1.1), ry: r() * TAU });
  group.add(palmField(palms, seed + 1));
  const bushes = []; for (let i = 0; i < 120; i++) { const z = r() < .5 ? r.range(5, 30) : r.range(-6, -13); bushes.push({ x: r.range(-120, 120), z, s: r.range(.4, 1.1), ry: r() * TAU }); }
  group.add(bushField(bushes, seed, 0x8CA460));
  roundTree(K, -40, 9, 2.0, seed + 2, { leaf: 0x9CBC7A }); roundTree(K, 52, -9, 1.8, seed + 3, { leaf: 0xA0C080 });
  K.cyl('stone', -8, .45, 9, 1.1, .9, { seg: 16, color: 0xC8BCA8 });   // well
  K.beam('wood', V(-9, 0, 9), V(-9, 2.1, 9), .06, { color: 0x5A4030 }); K.beam('wood', V(-7, 0, 9), V(-7, 2.1, 9), .06, { color: 0x5A4030 }); K.beam('wood', V(-9.1, 2.0, 9), V(-6.9, 2.0, 9), .05, { color: 0x5A4030 });
  K.box('stone', 4, .4, 6.2, .8, .8, .5, { color: 0xB0A898 }); K.box('paint', 4, .55, 6.46, .3, .3, .02, { color: 0xD8502A });
  // telegraph poles along the railway
  for (let x = -200; x < 200; x += 40) { K.cyl('wood', x, 3.5, -26, .1, 7, { seg: 6, color: 0x6A5440 }); K.box('wood', x, 6.6, -26, .1, .1, 1.4, { color: 0x6A5440 }); }
  group.add(K.build(mats(), { name: 'road' }));

  // distant palm line + smoke-hazed sky band (card)
  const far = card(3000, 90, 2048, 128, (g, w, h) => { const q = rng(seed + 9);
    for (let i = 0; i < 260; i++) { const x = q() * w, ht = 30 + q() * 60, bend = (q() - .5) * 18; g.strokeStyle = 'rgba(150,146,120,.9)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + bend * .3, h - ht * .5, x + bend, h - ht); g.stroke();
      g.fillStyle = 'rgba(140,146,116,.92)'; for (let f = 0; f < 7; f++) { const a = f / 7 * TAU; g.beginPath(); g.ellipse(x + bend + Math.cos(a) * 9, h - ht + Math.sin(a) * 3 + 3, 11, 2.6, a, 0, TAU); g.fill(); } }
    g.fillStyle = 'rgba(160,154,128,.85)'; g.fillRect(0, h - 14, w, 14); }, { fog: false });
  far.position.set(0, 40, -440); group.add(far);
  const far2 = far.clone(); far2.position.set(0, 40, 320); far2.rotation.y = PI; group.add(far2);

  // ---- bullock cart (walks along +X on the road, z = 1.6)
  const bc = new THREE.Group(); bc.name = 'bullockCart'; group.add(bc);
  const bull = makeBullock(seed); bull.group.rotation.y = PI / 2; bull.group.position.set(.9, 0, 0); bc.add(bull.group);
  const CK = new Kit();
  CK.box('wood', -1.5, 1.05, 0, 2.6, .12, 1.4, { color: 0x9A7048 });
  for (const s of [-1, 1]) CK.beam('wood', V(-.4, 1.05, s * .55), V(1.6, 1.3, s * .15), .06, { color: 0x7A5638 });
  CK.beam('wood', V(1.62, 1.35, -.55), V(1.62, 1.35, .55), .06, { color: 0x7A5638 });   // yoke
  const hood = new THREE.CylinderGeometry(.85, .85, 1.9, 16, 1, true, -PI / 2, PI); hood.rotateZ(PI / 2);
  CK.add('thatch', hood, M(-1.8, 1.15, 0));
  for (let i = 0; i < 4; i++) CK.box('cloth', -1.0 - i * .5, 1.35, (i % 2 - .5) * .5, .45, .35, .4, { color: [0xE8D8B8, 0xB8402E, 0x2E5F9A, 0xD8A838][i] });
  bc.add(CK.build(mats(), { name: 'cart' }));
  const cartWheels = [];
  for (const s of [-1, 1]) { const w = wheel(.75, .1, spokeTex('#8A6038', '#3A2A1E')); w.position.set(-1.4, .75, s * .78); bc.add(w); cartWheels.push(w); }
  const driver = anchor('cartDriver', -.5, 1.11, 0, bc); driver.rotation.y = PI / 2;

  // ---- train
  const train = makeTrain(seed); train.group.position.set(30, .51, TRACK_Z); group.add(train.group);

  const crowdPath = new THREE.CatmullRomCurve3([V(-70, 0, -1.2), V(-35, 0, .2), V(0, 0, -.4), V(35, 0, .6), V(80, 0, -.8)]);
  const anchors = {
    crowdPath,                       // along +X on the road; makeCrowd({ path: u => crowdPath.getPoint(u), width: 4 })
    crowdPathFn: u => crowdPath.getPoint(u),
    trainRoof: train.roofSpots,      // 12 sitting spots on the carriage roofs (y = roof top; rotation.y = facing), move with the train
    platform: anchor('platform', 4, .9, -17.6, group),
    platformArea: { x0: -36, x1: 36, z0: -19.9, z1: -15.8, y: .9 },
    bullockCart: bc, cartDriver: driver, chimney: train.chimney,
    cameraHints: {
      shot18Road: { pos: V(16, 2.0, 7.5), target: V(-2, 1.3, 0), fov: 40 },           // crowd on the road walking at the camera, cart in it
      shot18High: { pos: V(22, 9, 16), target: V(-6, 0, -2), fov: 40 },
      shot19Train: { pos: V(46, 2.6, -9), target: V(18, 3, -22), fov: 40 },          // the loco pulls out toward the camera, roof riders
    },
  };
  function update(t, s = {}) {
    const t0 = s.trainT0 !== undefined ? s.trainT0 : (opts.trainT0 ?? null);
    const tau = t0 == null ? 0 : Math.max(0, t - t0), d = .35 * tau * tau;   // 0.7 m/s² pull-out
    train.setX(d);
    const ct = t - (s.cartT0 ?? 0), cx = -6 + .9 * ct;
    bc.position.set(cx, 0, 1.6); bull.walk(ct * .9 / 1.4);
    cartWheels.forEach(w => (w.rotation.z = -(cx + 6) / .75));
  }
  update(0);
  return { group, anchors, update, train };
}
