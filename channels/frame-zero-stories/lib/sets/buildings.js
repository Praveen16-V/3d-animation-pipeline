// sets/buildings.js — building generators that add into a Kit (merged per material by the caller).
//   modernBlock: present-day Chennai shophouse (plaster colours, sunshades, grills, balconies, shop at ground floor)
//   colonialBlock: 1910s arcaded waterfront building (Madras / Penang): arcade, louvred shutters, hip tile roof
//   hut: mud-walled thatched hut. Each returns a few useful points (sign position, roof top).
import * as THREE from 'three';
import { rng } from '../core.js';
import { V, M, PI } from './kit.js';

// hip roof: square pyramid frustum, unit footprint (x, z in [-.5, .5]), height 1, ridge ratio k
const HIP = new Map();
export function hipG(k = .25) {
  if (HIP.has(k)) return HIP.get(k);
  const g = new THREE.CylinderGeometry(k * Math.SQRT1_2 * 2 / 2 * 1.0, Math.SQRT1_2, 1, 4, 1); g.rotateY(PI / 4); g.translate(0, .5, 0);
  HIP.set(k, g); return g;
}

export const CHENNAI_COLORS = [0xF4D9A3, 0xEFC1B0, 0xC9E0C8, 0xF2E6C9, 0xB9D6E2, 0xF6CF8E, 0xE7B7C8, 0xEDE4D2, 0xD8E6B0];
const SHUTTER = [0x3F7F6A, 0x3E6E9A, 0x7A5634, 0x5B8F3A, 0x9A3D3A];

// present-day shophouse. Front plane at z, facing +Z (face = 1) or -Z (face = -1). Width along X.
export function modernBlock(K, o) {
  const { x, z, w, d = 9, floors = 3, color = 0xF4D9A3, face = 1, seed = 1, shop = true, detail = 1, balcony = .45 } = o;
  const r = rng(seed), H = floors * 3.2 + .3, trim = r() < .5 ? 0xF7F2E8 : 0xE9E1D0;
  const Z = lz => z - face * lz;   // lz > 0 is behind the front plane
  K.box('plaster', x, H / 2, Z(d / 2), w, H, d, { color });
  K.box('plaster', x, H + .5, Z(.12), w + .06, 1, .24, { color: trim });                 // parapet
  K.box('plaster', x, H + .5, Z(d - .12), w, 1, .24, { color });
  for (const s of [-1, 1]) K.box('plaster', x + s * (w / 2 - .12), H + .5, Z(d / 2), .24, 1, d, { color });
  if (r() < .55) K.cyl('plastic', x + r.range(-w / 3, w / 3), H + .6, Z(d * .6), .55, 1.2, { color: 0x2A2C30 });   // water tank
  for (let f = 1; f < floors; f++) K.box('concrete', x, f * 3.2 + .2, Z(-.2), w + .04, .16, .4, { color: trim });
  const nWin = Math.max(1, Math.round(w / 2.7)), shc = r.pick(SHUTTER);
  for (let f = shop ? 1 : 0; f < floors; f++) {
    const y0 = f * 3.2 + .3, bal = detail && f >= 1 && r() < balcony;
    if (bal) {
      const bw = w * .82, bz = Z(-.65);
      K.box('concrete', x, y0, bz, bw, .14, 1.3, { color: trim });
      K.box('steel', x, y0 + 1.0, Z(-1.28), bw, .05, .05, { color: 0x2D2B2A });
      const nb = Math.round(bw / .14);
      for (let i = 0; i <= nb; i++) K.box('steel', x - bw / 2 + i * bw / nb, y0 + .55, Z(-1.28), .025, .9, .025, { color: 0x2D2B2A });
      for (const s of [-1, 1]) K.box('steel', x + s * bw / 2, y0 + .55, Z(-.65), .03, .9, 1.3, { color: 0x2D2B2A });
      if (r() < .6) K.box('cloth', x + r.range(-bw / 3, bw / 3), y0 + .75, Z(-1.3), 1.0, .6, .02, { color: r.pick([0xC8433A, 0x2E6FB0, 0xE6B43C, 0xF2F2F2, 0x8E4FA0]) });   // laundry
    }
    for (let i = 0; i < nWin; i++) {
      const wx = x - w / 2 + (i + .5) * w / nWin, wy = y0 + 1.55, ww = Math.min(1.2, w / nWin * .5), wh = 1.4;
      K.box('glass', wx, wy, Z(-.01), ww, wh, .04, { color: 0x9AA6B0 });
      K.box('paint', wx, wy + wh / 2 + .04, Z(-.03), ww + .16, .08, .08, { color: trim });
      K.box('paint', wx, wy - wh / 2 - .04, Z(-.06), ww + .2, .08, .14, { color: trim });
      for (const s of [-1, 1]) {
        K.box('paint', wx + s * (ww / 2 + .04), wy, Z(-.03), .08, wh + .1, .08, { color: trim });
        if (detail && r() < .6) K.box('paint', wx + s * (ww * .75 + .1), wy, Z(-.05), ww / 2, wh, .04, { color: shc });
      }
      if (detail) for (let b = 1; b < 5; b++) K.box('steel', wx - ww / 2 + b * ww / 5, wy, Z(-.05), .02, wh, .02, { color: 0x2D2B2A });
      K.box('concrete', wx, wy + wh / 2 + .3, Z(-.3), ww + .6, .07, .6, { color: trim });   // sunshade (chajja)
    }
  }
  let sign = null;
  if (shop) {
    const sw = w * .84;
    K.box('dark', x, 1.35, Z(-.005), sw, 2.6, .02, { color: 0x1E1A18 });
    K.box('steel', x, 2.72, Z(-.12), sw + .1, .3, .24, { color: 0x8C8A86 });                // rolled-up shutter
    K.box('concrete', x, 3.3, Z(-.5), w + .02, .1, 1.0, { color: trim });                    // ledge
    sign = { pos: V(x, 3.0, Z(-.27)), w: sw * .96, h: .5, ry: face === 1 ? 0 : PI };
    K.box('paint', x, 3.0, Z(-.22), sw, .62, .08, { color: 0xF2F0E8 });
    K.box('concrete', x, .08, Z(-.6), w, .16, 1.2, { color: 0xBDB6AA });                    // step
  } else {
    K.box('wood', x + w * .2, 1.1, Z(-.02), 1.1, 2.2, .06, { color: 0x9E6A3E });              // door
  }
  return { top: H, sign };
}

// 1910s arcaded building (Madras sea front / Penang). night: some windows lit (warm emissive)
export function colonialBlock(K, o) {
  const { x, z, w, d = 12, floors = 2, color = 0xF2E8D4, face = 1, seed = 1, night = false, lit = .45, roofCol = 0xffffff, arcade = true } = o;
  const r = rng(seed), H = floors * 4.2, trim = 0xFBF6EC;
  const Z = lz => z - face * lz;
  K.box('plaster', x, H / 2, Z(d / 2), w, H, d, { color });
  K.box('plaster', x, H + .1, Z(d / 2), w + .5, .2, d + .5, { color: trim });             // cornice
  K.add('roof', hipG(.3), M(x, H + .2, Z(d / 2), 0, 0, 0, w + .6, Math.min(w, d) * .28, d + .6), { color: roofCol });
  const bays = Math.max(2, Math.round(w / 3.4)), bw = w / bays;
  for (let f = 0; f < floors; f++) {
    const y0 = f * 4.2;
    if (f > 0) K.box('plaster', x, y0 + .1, Z(-.15), w + .1, .2, .3, { color: trim });
    for (let i = 0; i < bays; i++) {
      const bx = x - w / 2 + (i + .5) * bw;
      if (f === 0 && arcade) {   // arcade: openings between piers
        K.box('dark', bx, 1.6, Z(-.005), bw * .62, 3.0, .02, { color: night && r() < lit ? 0x3A2A1A : 0x24201E });
        K.box('plaster', bx, 3.35, Z(-.08), bw * .66, .5, .16, { color: trim });
        if (night && r() < lit) K.box('lit', bx, 1.4, Z(.6), bw * .5, 2.2, .05, { color: 0xFFD9A0 });
        continue;
      }
      const ww = Math.min(1.2, bw * .42), wh = 2.2, wy = y0 + 2.1;
      const on = night && r() < lit;
      K.box(on ? 'lit' : 'glass', bx, wy, Z(-.01), ww, wh, .04, { color: on ? 0xFFE0A8 : 0x4A4E52 });
      K.box('plaster', bx, wy + wh / 2 + .2, Z(-.1), ww + .5, .3, .2, { color: trim });
      if (!on || r() < .5) for (const s of [-1, 1]) K.box('paint', bx + s * (ww * .75 + .06), wy, Z(-.05), ww / 2, wh, .05, { color: 0x4C7A5C });
    }
  }
  if (arcade) for (let i = 0; i <= bays; i++) K.box('plaster', x - w / 2 + i * bw, 1.8, Z(-.2), .5, 3.6, .4, { color: trim });
  return { top: H };
}

// mud hut with a thatched hip roof, door facing +Z (rotation ry about its centre)
export function hut(K, x, z, ry = 0, seed = 1, s = 1) {
  const r = rng(seed), w = r.range(3.2, 4.4) * s, d = r.range(2.8, 3.4) * s, h = 2.0 * s;
  const R = (lx, ly, lz) => { const c = Math.cos(ry), sn = Math.sin(ry); return [x + lx * c + lz * sn, ly, z - lx * sn + lz * c]; };
  const [cx, , cz] = R(0, 0, 0);
  K.add('dirt', new THREE.BoxGeometry(w, h, d), M(cx, h / 2, cz, 0, ry), { color: 0xE8C8A0 });
  K.add('thatch', hipG(.15), M(cx, h - .1, cz, 0, ry, 0, w + 1.0, 1.7 * s, d + 1.0));
  const [dx, , dz] = R(r.range(-.6, .6), 0, d / 2 + .01);
  K.add('dark', new THREE.BoxGeometry(.8, 1.5, .03), M(dx, .75, dz, 0, ry), { color: 0x2B2017 });
  return { pos: V(cx, 0, cz) };
}
