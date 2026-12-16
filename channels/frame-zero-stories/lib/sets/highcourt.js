// Set H — the High Court today, golden hour (shots 27–29). Our own stylized red-brick Indo-Saracenic building.
// Layout: the main facade runs along X (x ∈ [-56, 56]) with its front wall at z = 0 facing +Z; a red-brick compound wall
// at z = 6 carries the stone tablet (anchors.tablet, at x = -18); pavement z ∈ [6.3, 9], road z ∈ [9, 21].
// update(t) drives two autos and a car along the road (pure in t, wrapping over x ∈ [-90, 90]).
import * as THREE from 'three';
import { rng, ctex } from '../core.js';
import { Kit, M, V, PI, TAU, mats, mat, terrain, roundTree, anchor, domeG, signTex, TEXS } from './kit.js';
import { hipG, modernBlock, CHENNAI_COLORS } from './buildings.js';

const TRIM = 0xF5EEDF, DOME = 0xC24E32;

// front wall with arched openings (extruded shape, UVs in metres for the brick texture)
function arcadeWall(x0, x1, y0, y1, bays, archW, archH, sill, depth, pointed = true) {
  const sh = new THREE.Shape(); sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, y1); sh.lineTo(x0, y1); sh.closePath();
  const bw = (x1 - x0) / bays, centers = [];
  for (let i = 0; i < bays; i++) {
    const cx = x0 + (i + .5) * bw, hw = archW / 2, top = y0 + sill + archH, spring = top - hw * (pointed ? 1.15 : 1);
    const h = new THREE.Path(); h.moveTo(cx - hw, y0 + sill); h.lineTo(cx + hw, y0 + sill); h.lineTo(cx + hw, spring);
    if (pointed) { h.quadraticCurveTo(cx + hw, spring + hw * .75, cx, top); h.quadraticCurveTo(cx - hw, spring + hw * .75, cx - hw, spring); }
    else h.absarc(cx, spring, hw, 0, PI, false);
    h.lineTo(cx - hw, y0 + sill); sh.holes.push(h); centers.push({ cx, spring, top, hw });
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 });
  return { g, centers };
}
function tabletTex() {
  // weathered granite: one engraved heading + the date, then faint, worn, illegible rows (deliberately no real inscription)
  const W0 = 2048, H0 = 1440;
  const draw = (g, w, h, bump) => { const r = rng(91), s = w / 1024;
    g.fillStyle = bump ? '#808080' : '#8E8A84'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000 * s * s; i++) { const v = r(); g.fillStyle = bump ? `rgba(${v < .5 ? '0,0,0' : '255,255,255'},${r() * .12})` : `rgba(${v < .5 ? '40,38,36' : '210,205,195'},${r() * .2})`; g.fillRect(r() * w, r() * h, 2 * s, 2 * s); }
    for (let i = 0; i < 30; i++) { g.fillStyle = bump ? 'rgba(0,0,0,.05)' : `rgba(60,55,45,${r() * .12})`; g.beginPath(); g.ellipse(r() * w, r() * h, (20 + r() * 90) * s, (10 + r() * 40) * s, r() * 3, 0, TAU); g.fill(); }
    g.lineWidth = 6 * s; g.strokeStyle = bump ? '#202020' : 'rgba(40,36,32,.8)'; g.strokeRect(34 * s, 34 * s, w - 68 * s, h - 68 * s);
    g.strokeStyle = bump ? '#303030' : 'rgba(40,36,32,.5)'; g.lineWidth = 2 * s; g.strokeRect(48 * s, 48 * s, w - 96 * s, h - 96 * s);
    // engraved text: dark V-groove with a light lower lip (the sun catches the bottom edge of the cut)
    const engrave = (txt, y, size, spacing, depth = 1) => {
      g.font = `800 ${size * s}px SetLatin, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.letterSpacing = `${spacing * s}px`;
      if (bump) { g.fillStyle = `rgba(16,16,16,${depth})`; g.fillText(txt, w / 2, y * s); return; }
      g.fillStyle = `rgba(236,230,218,${.55 * depth})`; g.fillText(txt, w / 2, (y + 3.2) * s);
      g.fillStyle = `rgba(38,34,30,${.92 * depth})`; g.fillText(txt, w / 2, y * s);
      g.fillStyle = `rgba(18,16,14,${.45 * depth})`; g.fillText(txt, w / 2, (y - 1.4) * s);
    };
    engrave('S.M.S.', 168, 58, 12);
    engrave('EMDEN', 278, 112, 16);
    engrave('22 · 9 · 1914', 352, 50, 6);
    // a short engraved rule between the date and the worn rows
    const rule = (x0, x1, y) => { g.fillStyle = bump ? '#202020' : 'rgba(38,34,30,.85)'; g.fillRect(x0 * s, y * s, (x1 - x0) * s, 4 * s);
      if (!bump) { g.fillStyle = 'rgba(236,230,218,.45)'; g.fillRect(x0 * s, (y + 4) * s, (x1 - x0) * s, 2 * s); } };
    rule(422, 602, 380);
    // worn rows: shallow, broken strokes that never resolve into letters
    const groove = (x, y, ww, hh, a) => { g.fillStyle = bump ? `rgba(40,40,40,${a})` : `rgba(48,44,40,${.4 * a})`; g.fillRect(x * s, y * s, ww * s, hh * s);
      if (!bump) { g.fillStyle = `rgba(225,220,210,${.22 * a})`; g.fillRect(x * s, (y + hh) * s, ww * s, 1.5 * s); } };
    const rows = [[440, 16, .7], [488, 16, .74], [536, 16, .7], [584, 16, .66], [628, 14, .4]];
    for (const [y, sz, span] of rows) {
      let x = 512 - 1024 * span / 2; const x1 = 512 + 1024 * span / 2;
      while (x < x1) { const word = 2 + Math.floor(r() * 5);
        for (let k = 0; k < word && x < x1; k++) { const cw = sz * (.45 + r() * .35), kind = r(), a = r() < .3 ? .15 + r() * .2 : .45 + r() * .35;
          if (kind < .4) groove(x, y - sz, cw * .25, sz, a); else if (kind < .7) { groove(x, y - sz * .55, cw, sz * .2, a); groove(x, y - sz, cw * .25, sz, a); }
          else { groove(x, y - sz, cw, sz * .18, a); groove(x + cw * .7, y - sz * .6, cw * .25, sz * .6, a); }
          x += cw + 3; }
        x += sz * .7; }
    }
    // weathering over the worn rows: pale lichen/erosion patches and fine pitting
    g.filter = `blur(${5 * s}px)`;
    for (let i = 0; i < 90; i++) { const x = 120 + r() * 784, y = 410 + r() * 230, rr = 6 + r() * 26;
      g.fillStyle = bump ? `rgba(128,128,128,${.35 + r() * .4})` : `rgba(${r() < .5 ? '146,141,133' : '160,154,144'},${.18 + r() * .22})`;
      g.beginPath(); g.ellipse(x * s, y * s, rr * s, rr * (.3 + r() * .5) * s, r() * 3, 0, TAU); g.fill(); }
    g.filter = 'none';
    for (let i = 0; i < 4; i++) { const cx = [70, 954][i % 2], cy = [70, 650][i >> 1]; g.fillStyle = bump ? '#F0F0F0' : '#6A645C'; g.beginPath(); g.arc(cx * s, cy * s, 10 * s, 0, TAU); g.fill(); }
    g.letterSpacing = '0px';
  };
  const map = ctex(W0, H0, (g, w, h) => draw(g, w, h, false)), bump = ctex(W0, H0, (g, w, h) => draw(g, w, h, true), [1, 1], false);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1); t.anisotropy = 16; }
  return { map, bump };
}
// a Chennai auto-rickshaw (yellow body, black canvas top), faces +X
function auto(K, x, z, col = 0xF2C230) {
  const P = (lx, ly, lz) => [x + lx, ly, z + lz];
  K.add('paint', new THREE.CapsuleGeometry(.55, 1.2, 4, 12), M(...P(0, .62, 0), 0, 0, PI / 2, 1, 1, 1.05), { color: col });
  K.add('paint', new THREE.BoxGeometry(1.5, .9, 1.25), M(...P(-.35, 1.0, 0)), { color: 0x2E6A3A });
  K.add('cloth', new THREE.CylinderGeometry(.7, .7, 2.0, 12, 1, false, -PI / 2, PI).rotateZ(PI / 2).rotateX(PI / 2), M(...P(-.2, 1.42, 0), PI / 2), { color: 0x1E1E1E });
  K.add('glass', new THREE.BoxGeometry(.05, .6, 1.1), M(...P(.75, 1.32, 0), 0, 0, -.25), { color: 0x9AB0BC });
  for (const [lx, lz] of [[.95, 0], [-.7, .62], [-.7, -.62]]) K.add('rubber', new THREE.TorusGeometry(.2, .08, 6, 14), M(...P(lx, .26, lz)), {});
  K.add('paint', new THREE.SphereGeometry(.1, 8, 6), M(...P(1.18, .95, 0)), { color: 0xFFF4D0 });
}
function car(K, x, z, col = 0xE8E8E8) {
  const P = (lx, ly, lz) => [x + lx, ly, z + lz];
  K.add('paint', new THREE.CapsuleGeometry(.62, 3.0, 4, 12), M(...P(0, .7, 0), 0, 0, PI / 2, 1, .8, 1.25), { color: col });
  K.add('glass', new THREE.CapsuleGeometry(.5, 1.4, 4, 12), M(...P(-.2, 1.15, 0), 0, 0, PI / 2, 1, .75, 1.35), { color: 0x47545E });
  for (const lx of [-1.25, 1.25]) for (const lz of [-.75, .75]) K.add('rubber', new THREE.TorusGeometry(.26, .1, 6, 14), M(...P(lx, .33, lz)), {});
}

export function makeHighCourt(opts = {}) {
  const seed = opts.seed ?? 14, r = rng(seed * 11 + 3);
  const group = new THREE.Group(); group.name = 'set:highcourt';
  const K = new Kit();
  const ground = new THREE.Mesh(terrain(500, 300, 4, 4, () => -.02, { cz: -40 }), mat('grass', { vertexColors: false, color: 0xE8E0B8 })); ground.receiveShadow = true; group.add(ground);
  // forecourt, pavement, road
  K.add('stone', new THREE.PlaneGeometry(130, 6).rotateX(-PI / 2), M(0, .01, 3), { color: 0xD8CDBA });
  K.box('concrete', 0, .1, 7.65, 300, .2, 2.7, { color: 0xC8C0B0 });
  K.add('asphalt', new THREE.PlaneGeometry(300, 12).rotateX(-PI / 2), M(0, .005, 15));
  for (let i = -25; i < 25; i++) K.box('paint', i * 6, .012, 15, 3, .01, .14, { color: 0xF1EEE6 });
  K.box('concrete', 0, .1, 22.3, 300, .2, 2.6, { color: 0xC8C0B0 });

  // ---- main building: body, two arcaded storeys, trims
  const L = 56, D = 22, F1 = 7, F2 = 14;
  K.box('brick', 0, F2 / 2, -D / 2 - 2.5, L * 2, F2, D, { color: 0xffffff });
  K.box('dark', 0, F2 / 2, -2.2, L * 2 - 1, F2 - .5, .1, { color: 0x3A221A });   // veranda depth behind the arches
  K.box('stone', 0, .3, -1.2, L * 2, .6, 2.4, { color: 0xD8CDBA });                // plinth / veranda floor
  K.box('stone', 0, F1, -1.2, L * 2, .3, 2.4, { color: TRIM });
  for (const [y0, y1, bays, aw, ah, sill, pointed] of [[0, F1, 18, 3.4, 4.9, .6, true], [F1, F2, 18, 2.4, 4.0, 1.2, true]]) {
    const { g, centers } = arcadeWall(-L, L, y0, y1, bays, aw, ah, sill, .8, pointed);
    K.add('brick', g, M(0, 0, -.8), { keepUV: true });
    for (const c of centers) {
      const ring = new THREE.TorusGeometry(c.hw + .1, .11, 6, 16, PI); K.add('plaster', ring, M(c.cx, c.spring, .02, 0, 0, 0, 1, (c.top - c.spring) / (c.hw + .1), 1), { color: TRIM });
      K.box('plaster', c.cx - c.hw - .05, y0 + sill + (c.spring - y0 - sill) / 2, .02, .16, c.spring - y0 - sill, .16, { color: TRIM });
      K.box('plaster', c.cx + c.hw + .05, y0 + sill + (c.spring - y0 - sill) / 2, .02, .16, c.spring - y0 - sill, .16, { color: TRIM });
      if (y0 > 0) { K.box('plaster', c.cx, y0 + sill - .1, .1, c.hw * 2 + .4, .2, .4, { color: TRIM });
        for (let b = 0; b < 6; b++) K.cyl('plaster', c.cx - c.hw + .2 + b * (c.hw * 2 - .4) / 5, y0 + .6, .05, .07, 1.0, { seg: 6, color: TRIM }); }   // balustrade
    }
  }
  for (const y of [.6, F1 - .15, F2 - .2]) K.box('plaster', 0, y, .05, L * 2 + .4, .3, .3, { color: TRIM });
  K.box('plaster', 0, F2 + .25, -D / 2 - 1, L * 2 + .8, .5, D + 3, { color: TRIM });  // cornice
  // parapet with small pinnacles
  K.box('brick', 0, F2 + 1.0, .1, L * 2, 1.1, .4, { color: 0xffffff });
  for (let i = 0; i <= 56; i++) { const x = -L + i * 2; K.cyl('plaster', x, F2 + 1.8, .1, .14, .7, { seg: 6, r2: .2, color: TRIM }); }
  // chhatris (small domed kiosks) along the roofline
  const chhatri = (x, y, z, s = 1) => {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.cyl('plaster', x + dx * 1.1 * s, y + 1.4 * s, z + dz * 1.1 * s, .13 * s, 2.8 * s, { seg: 8, color: TRIM });
    K.box('plaster', x, y + 2.9 * s, z, 2.9 * s, .3 * s, 2.9 * s, { color: TRIM });
    K.add('plaster', domeG(1.35 * s), M(x, y + 3.05 * s, z), { color: DOME });
    K.cyl('steel', x, y + 5.2 * s, z, .04 * s, .6 * s, { seg: 4, color: 0xD8B060 });
  };
  for (const x of [-42, -28, 28, 42]) chhatri(x, F2 + .5, -2);
  // corner and flank towers (octagonal minarets with galleries and bulb domes)
  const minaret = (x, z, h, rad, big = false) => {
    K.cyl('brick', x, h / 2, z, rad, h, { seg: 8, color: 0xffffff });
    for (let y = 4; y < h; y += 6.5) K.cyl('plaster', x, y, z, rad + .2, .35, { seg: 8, color: TRIM });
    K.cyl('plaster', x, h + .25, z, rad + .7, .5, { seg: 8, color: TRIM });                 // gallery
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; K.cyl('plaster', x + Math.cos(a) * (rad - .1), h + 1.6, z + Math.sin(a) * (rad - .1), .12, 2.2, { seg: 6, color: TRIM }); }
    K.cyl('plaster', x, h + 2.8, z, rad + .3, .35, { seg: 8, color: TRIM });
    K.add('plaster', domeG(rad * 1.05, 'bulb', 20), M(x, h + 2.95, z), { color: DOME });
    K.cyl('steel', x, h + 3 + rad * 1.6, z, .05, 1.2, { seg: 4, color: 0xD8B060 });
    if (big) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; K.add('plaster', domeG(.6), M(x + Math.cos(a) * (rad + .4), h + 3.0, z + Math.sin(a) * (rad + .4)), { color: DOME }); }
  };
  for (const s of [-1, 1]) { minaret(s * (L + .6), .2, 22, 2.6); minaret(s * 14, .6, 20, 1.8); }
  // central tower (the old lighthouse tower in our version): square base, octagonal shaft, big dome
  K.box('brick', 0, 11, -1.5, 11, 22, 10, { color: 0xffffff });
  K.box('plaster', 0, 22.2, -1.5, 12, .5, 11, { color: TRIM });
  const portal = arcadeWall(-5.5, 5.5, 0, 22, 1, 5.2, 9.5, .3, .9, true);
  K.add('brick', portal.g, M(0, 0, 3.6), { keepUV: true });
  K.box('dark', 0, 5, 3.56, 5.4, 10, .05, { color: 0x2A1812 });
  K.add('plaster', new THREE.TorusGeometry(2.75, .18, 6, 16, PI), M(0, portal.centers[0].spring, 4.52, 0, 0, 0, 1, (portal.centers[0].top - portal.centers[0].spring) / 2.75, 1), { color: TRIM });
  K.cyl('brick', 0, 32, -1.5, 3.8, 20, { seg: 8, r2: .85, color: 0xffffff });
  for (const y of [27, 35]) K.cyl('plaster', 0, y, -1.5, 3.8, .4, { seg: 8, color: TRIM });
  K.cyl('plaster', 0, 42.3, -1.5, 4.4, .6, { seg: 8, color: TRIM });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; K.cyl('plaster', Math.cos(a) * 3, 44, -1.5 + Math.sin(a) * 3, .16, 3, { seg: 6, color: TRIM }); }
  K.cyl('glass', 0, 44, -1.5, 2.5, 3, { seg: 12, color: 0xC8D8D8 });
  K.cyl('plaster', 0, 45.6, -1.5, 3.6, .4, { seg: 8, color: TRIM });
  K.add('plaster', domeG(3.3, 'bulb', 24), M(0, 45.8, -1.5), { color: DOME });
  K.cyl('steel', 0, 51.6, -1.5, .07, 1.6, { seg: 4, color: 0xD8B060 });
  // flag on the central tower (flat, painted)
  K.box('steel', 4, 24.5, -1.5, .06, 4.5, .06, { color: 0xCCCCCC });

  // ---- compound: red-brick wall with the tablet (x < -4), iron railing elsewhere, gate pillars at the portal
  const WALLZ = 6, WH = 2.4;
  K.box('brick', -26, WH / 2, WALLZ, 44, WH, .45, { color: 0xffffff });
  K.box('plaster', -26, WH + .08, WALLZ, 44.4, .16, .6, { color: TRIM });
  for (let x = -47; x <= -5; x += 6) { K.box('brick', x, (WH + .5) / 2, WALLZ, .8, WH + .5, .7, { color: 0xffffff }); K.add('plaster', domeG(.42, 'half', 12), M(x, WH + .5, WALLZ), { color: TRIM }); }
  for (const s of [-1, 1]) { K.box('brick', s * 4.2, 1.8, WALLZ, 1.2, 3.6, 1.2, { color: 0xffffff }); K.add('plaster', domeG(.7), M(s * 4.2, 3.6, WALLZ), { color: DOME }); }
  K.box('stone', 26, .35, WALLZ, 44, .7, .45, { color: 0xD8CDBA });
  for (let x = 4.8; x < 48; x += .25) K.box('steel', x, 1.25, WALLZ, .035, 1.8, .035, { color: 0x262626 });
  K.box('steel', 26, 2.1, WALLZ, 44, .06, .06, { color: 0x262626 }); K.box('steel', 26, 1.0, WALLZ, 44, .05, .05, { color: 0x262626 });
  // a shell-scarred patch on the wall near the tablet (chipped bricks)
  for (let i = 0; i < 14; i++) K.box('dirt', -16.4 + r.range(-.6, .6), 1.0 + r.range(-.4, .7), WALLZ + .23, r.range(.06, .2), r.range(.05, .12), .02, { color: 0xB89A80 });

  // ---- trees, lamps, a bus stop, and the far side of the road (low shops)
  for (const x of [-50, -34, 22, 38, 54]) roundTree(K, x, 3.6, 1.7, seed + (x | 0), { leaf: 0xA8C888, spread: 1.4 });
  for (const x of [-60, -10, 30, 70]) roundTree(K, x, 23.5, 1.5, seed + 100 + (x | 0), { leaf: 0xB0CC90, spread: 1.3 });
  for (let x = -70; x <= 70; x += 20) { K.cyl('steel', x, 4, 8.6, .08, 8, { seg: 6, color: 0x5A5A58 }); K.box('steel', x, 7.9, 9.4, .1, .1, 1.6, { color: 0x5A5A58 }); K.box('plaster', x, 7.85, 10.1, .5, .14, .3, { color: 0xF4F0E0 }); }
  for (let x = -90; x < 90;) { const w = r.range(7, 10); modernBlock(K, { x: x + w / 2, z: 26, w, floors: r.int(2, 3), color: r.pick(CHENNAI_COLORS), face: -1, seed: seed * 30 + (x | 0), detail: 0 }); x += w + .3; }

  // ---- traffic
  const VK = [];
  const mkV = (kind, col) => { const k = new Kit(); if (kind === 'auto') auto(k, 0, 0, col); else car(k, 0, 0, col); const g = k.build(mats(), { name: kind }); group.add(g); VK.push(g); return g; };
  const vehicles = [{ g: mkV('auto', 0xF2C230), x0: -30, z: 12.2, v: 6.5 }, { g: mkV('auto', 0xF2C230), x0: 25, z: 17.8, v: -5.2 }, { g: mkV('car', 0xE8E6E0), x0: 0, z: 12.6, v: 8.5 },
    { g: mkV('car', 0x8E2A2A), x0: 60, z: 18.2, v: -7.5 }];
  for (const v of vehicles) if (v.v < 0) v.g.children.forEach(m => (m.rotation.y = PI));

  group.add(K.build(mats(), { name: 'highcourt' }));

  // ---- the tablet: dark granite slab in a stone frame on the compound wall
  const { map, bump } = tabletTex();
  const tablet = anchor('tablet', -18, 1.45, WALLZ + .3, group);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.0, .1), mat('stone', { vertexColors: false, color: 0xDCD2C0 })); frame.position.z = -.05; frame.castShadow = true; frame.receiveShadow = true; tablet.add(frame);
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(1.14, .8), new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.5, roughness: .75 }));
  slab.position.z = .002; slab.receiveShadow = true; tablet.add(slab);

  const anchors = {
    tablet,                                           // centre of the engraved face, normal +Z
    facadeView: anchor('facadeView', 0, 14, 0, group),
    cameraHints: {
      facadeView: { pos: V(30, 2.4, 23), target: V(-4, 14, 0), fov: 40 },         // shot 27: low wide from the far pavement, traffic in front
      wallPush: { pos: V(-6, 1.7, 9.2), target: V(-18, 1.45, 6.3), fov: 38 },    // shot 28: along the wall toward the tablet
      tabletClose: { pos: V(-17.4, 1.55, 8.6), target: V(-18, 1.45, 6.3), fov: 34 }, // shot 29: close-up (hologram box around it)
    },
    vehicles: vehicles.map(v => v.g),
  };
  function update(t) {
    for (const v of vehicles) { const x = ((v.x0 + v.v * t + 90) % 180 + 180) % 180 - 90; v.g.position.set(x, 0, v.z); }
  }
  update(0);
  return { group, anchors, update };
}
