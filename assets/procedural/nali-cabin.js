// Nali set kit: airliner economy cabin (Segment Zero density: seats, bins, windows, carpet, lights, galley curtain).
// Coordinates: forward = -x, window wall inner face at z = 0 (cabin side +z), floor y = 0, aisle z 1.62–2.22.
// Every window bay is built as two halves split at the window centre (x = bay centre) so one half can be hidden
// for an in-place cutaway: layers trim (cream) · insulation (yellow quilt) · skin (aluminium) · paint (white),
// a dark forged frame ring, and the three acrylic panes (outer / middle with the breather hole / inner scratch pane).
import * as THREE from 'three';
import { canvasTex, cached, mulberry32 } from '/engine/materials.js';

export const BAY = 0.85;
export const WIN = { y: 1.0, w: 0.3, h: 0.42, r: 0.12 };
export const Z = {
  trim: [-0.04, 0], ins: [-0.16, -0.04], skin: [-0.19, -0.16], paint: [-0.2, -0.19], frame: [-0.19, -0.115],
  outer: [-0.182, -0.152], middle: [-0.122, -0.102], inner: [-0.034, -0.022], shade: -0.07,
};
export const HOLE_Y = WIN.y - 0.175; // breather hole height, at the bottom of the middle pane
const WALL_TOP = 1.72;

const std = (c, r = 0.75, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

function quiltTex() {
  return cached('cabin-quilt', () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e8c45c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,110,30,0.55)'; g.lineWidth = 4;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); }
    const r = mulberry32(4); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,240,180,${r() * 0.35})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }));
}
function carpetTex() {
  return cached('cabin-carpet', () => {
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#3d4f6e'; g.fillRect(0, 0, w, h);
      const r = mulberry32(9);
      for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = 'rgba(246,184,33,0.35)';
      for (let y = 16; y < h; y += 64) for (let x = 16; x < w; x += 64) { g.beginPath(); g.arc(x + (y % 128 ? 32 : 0), y, 5, 0, 7); g.fill(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 4); return t;
  });
}
function fabricTex(base) {
  return cached('cabin-fabric' + base, () => {
    const t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const r = mulberry32(2);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  });
}

// half window outline helpers: a rounded rectangle split at x = 0; side = +1 (right half) or -1 (left half)
function halfRR(path, side, w, h, r, cy, notchY = null, notchR = 0) {
  const x1 = side * w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  // start at the split line, bottom
  path.moveTo(0, y0);
  if (notchY !== null && Math.abs(notchY - y0) < 1e-6) { /* no-op */ }
  path.lineTo(x1 - side * r, y0);
  path.quadraticCurveTo(x1, y0, x1, y0 + r);
  path.lineTo(x1, y1 - r);
  path.quadraticCurveTo(x1, y1, x1 - side * r, y1);
  path.lineTo(0, y1);
  if (notchY !== null) { path.lineTo(0, notchY + notchR); path.absarc(0, notchY, notchR, Math.PI / 2, -Math.PI / 2, side > 0); }
  path.lineTo(0, y0);
  return path;
}
// a wall half-bay with half a window cut out of its split edge (shape in local x, y; bay centre at x = 0)
function halfBayShape(side, y0, y1, ww = WIN.w, wh = WIN.h, wr = WIN.r) {
  const s = new THREE.Shape(), ex = side * BAY / 2, wy0 = WIN.y - wh / 2, wy1 = WIN.y + wh / 2, wx = side * ww / 2;
  s.moveTo(0, y0); s.lineTo(ex, y0); s.lineTo(ex, y1); s.lineTo(0, y1); s.lineTo(0, wy1);
  s.lineTo(wx - side * wr, wy1); s.quadraticCurveTo(wx, wy1, wx, wy1 - wr);
  s.lineTo(wx, wy0 + wr); s.quadraticCurveTo(wx, wy0, wx - side * wr, wy0);
  s.lineTo(0, wy0); s.closePath();
  return s;
}
const extrude = (shape, z0, z1, mat, segs = 10) => {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: segs }), mat);
  m.position.z = z0; m.castShadow = true; m.receiveShadow = true; return m;
};

// exitRow: { k, gap } gives row k extra legroom (rows in front of it move forward by gap), which leaves room for a camera.
export function buildCabin({ rows = [-5, 6], seatColor = '#2c4c7e', side2 = true, exitRow = null } = {}) {
  const root = new THREE.Group();
  const M = {
    trim: std('#ddd2bd', 0.92), trimDark: std('#c9bea9', 0.92), ins: new THREE.MeshStandardMaterial({ map: quiltTex(), roughness: 0.95 }),
    skin: std('#b9c0c8', 0.45, 0.6), paint: std('#f4f2ee', 0.5), frame: std('#5d646e', 0.85, 0.2),
    seat: new THREE.MeshStandardMaterial({ map: fabricTex(seatColor), roughness: 0.95 }), seatDark: std('#1f2633', 0.7),
    cover: std('#efe9dc', 0.9), plastic: std('#d8d2c6', 0.95), plasticDark: std('#8a8f97', 0.5), bin: std('#efeadf', 0.6),
    carpet: new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: 1 }), metal: std('#c3c8ce', 0.35, 0.8),
    shade: std('#e9e3d6', 0.8),
  };
  const bays = [], seats = [], windows = [];
  const [r0, r1] = rows;
  const xMin = r0 * BAY - BAY / 2, xMax = r1 * BAY + BAY / 2, len = xMax - xMin, xc = (xMin + xMax) / 2;

  // floor + aisle carpet + ceiling + far wall (other side)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 4.4), M.carpet); floor.position.set(xc, -0.02, 2.0); floor.receiveShadow = true; root.add(floor);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 4.4), M.trim); ceil.position.set(xc, 2.42, 2.0); root.add(ceil);
  const cove = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.08), new THREE.MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false })); cove.position.set(xc, 2.36, 1.2); root.add(cove);
  const cove2 = cove.clone(); cove2.position.z = 2.8; root.add(cove2);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, 0.05), new THREE.MeshBasicMaterial({ color: '#9fd8ff', toneMapped: false })); strip.position.set(xc, 0.006, 1.64); root.add(strip);
  const strip2 = strip.clone(); strip2.position.z = 2.2; root.add(strip2);
  // galley curtain at the front
  const curtainTex = canvasTex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#22406e' : '#2d5491'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.95, side: THREE.DoubleSide })); curtain.position.set(xMin + 0.02, 1.0, 1.92); curtain.rotation.y = Math.PI / 2; root.add(curtain);
  const bulk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 1.5), M.trimDark); bulk.position.set(xMin, 1.2, 0.75); root.add(bulk);
  const bulk2 = bulk.clone(); bulk2.position.z = 3.3; root.add(bulk2);
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.1), new THREE.MeshBasicMaterial({ map: canvasTex(256, 76, (g, w, h) => { g.fillStyle = '#1d6b3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 50px Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT ➜', w / 2, h / 2 + 3); }), toneMapped: false }));
  exitSign.position.set(xMin + 0.05, 2.2, 1.92); exitSign.rotation.y = Math.PI / 2; root.add(exitSign);

  // ---- window wall bays (left side, z = 0) ----
  for (let k = r0; k <= r1; k++) {
    const bx = k * BAY;
    const bay = { k, x: bx, halves: { '-1': new THREE.Group(), '1': new THREE.Group() }, panes: {}, shade: null };
    for (const side of [-1, 1]) {
      const hg = bay.halves[side]; hg.position.x = bx; root.add(hg);
      const sh = halfBayShape(side, 0, WALL_TOP);
      // the trim's window hole sits inside the liner wall (between its inner and outer edge) so no two surfaces coincide (z-fight flicker)
      hg.add(extrude(halfBayShape(side, 0, WALL_TOP, WIN.w + 0.018, WIN.h + 0.018, WIN.r + 0.009), ...Z.trim, M.trim, 32));
      hg.add(extrude(halfBayShape(side, 0.02, WALL_TOP - 0.02, WIN.w + 0.13, WIN.h + 0.13, WIN.r + 0.06), ...Z.ins, M.ins));
      hg.add(extrude(halfBayShape(side, 0, WALL_TOP, WIN.w + 0.03, WIN.h + 0.03, WIN.r + 0.015), ...Z.skin, M.skin));
      hg.add(extrude(halfBayShape(side, 0, WALL_TOP, WIN.w + 0.03, WIN.h + 0.03, WIN.r + 0.015), ...Z.paint, M.paint));
      // forged frame ring around the window (between skin and the middle pane)
      const ring = new THREE.Shape(); halfRR(ring, side, WIN.w + 0.11, WIN.h + 0.11, WIN.r + 0.05, WIN.y);
      ring.holes.push(halfRR(new THREE.Path(), side, WIN.w + 0.012, WIN.h + 0.012, WIN.r + 0.006, WIN.y));
      // (a shape whose hole touches the boundary triangulates badly; build the ring from two outlines instead)
      const ringShape = new THREE.Shape();
      { const W1 = WIN.w + 0.11, H1 = WIN.h + 0.11, R1 = WIN.r + 0.05, W0 = WIN.w + 0.012, H0 = WIN.h + 0.012, R0 = WIN.r + 0.006, cy = WIN.y;
        const o = [], i = [];
        const pts = (w, h, r, arr) => { const p = new THREE.Path(); halfRR(p, side, w, h, r, cy); p.getPoints(32).forEach(v => arr.push(v)); };
        pts(W1, H1, R1, o); pts(W0, H0, R0, i);
        // outer from bottom-split → around → top-split, then inner back
        const oo = o.filter(v => true), ii = i.slice().reverse();
        ringShape.setFromPoints([...oo.slice(0, -1), ...ii.slice(1)]);
      }
      hg.add(extrude(ringShape, Z.frame[0] + 0.004, Z.frame[1], M.frame, 32));
      // window liner (the plastic reveal from the trim back to the middle pane)
      const liner = new THREE.Shape();
      { const o = [], i = []; const pts = (w, h, r, arr) => { const p = new THREE.Path(); halfRR(p, side, w, h, r, WIN.y); p.getPoints(32).forEach(v => arr.push(v)); };
        pts(WIN.w + 0.035, WIN.h + 0.035, WIN.r + 0.018, o); pts(WIN.w, WIN.h, WIN.r, i);
        liner.setFromPoints([...o.slice(0, -1), ...i.slice().reverse().slice(1)]); }
      hg.add(extrude(liner, -0.116, 0.012, M.plastic, 32));
      // panes (half each), the middle one notched for the breather hole
      const pane = (zz, w, h, r, color, op, notch, order) => {
        const s = new THREE.Shape(); halfRR(s, side, w, h, r, WIN.y, notch ? HOLE_Y : null, notch ? 0.0065 : 0);
        const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, transparent: true, opacity: op, depthWrite: false, clearcoat: 0.3 });
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: zz[1] - zz[0], bevelEnabled: false, curveSegments: 16 }), mat);
        m.position.z = zz[0]; m.renderOrder = order; m.userData.fx = true; m.userData.paneOrder = order; hg.add(m); return m;
      };
      bay.panes[side] = {
        outer: pane(Z.outer, WIN.w + 0.05, WIN.h + 0.05, WIN.r + 0.025, '#cfe6f5', 0.14, false, 3),
        middle: pane(Z.middle, WIN.w + 0.03, WIN.h + 0.03, WIN.r + 0.015, '#d6efe6', 0.12, true, 4),
        inner: pane(Z.inner, WIN.w + 0.03, WIN.h + 0.03, WIN.r + 0.015, '#e8f3fb', 0.1, false, 5),
      };
    }
    // the shade (one piece, slides down from the top)
    const shade = new THREE.Mesh(new THREE.BoxGeometry(WIN.w + 0.01, WIN.h, 0.006), M.shade); shade.position.set(bx, WIN.y + WIN.h, Z.shade); shade.castShadow = true; root.add(shade);
    bay.shade = shade;
    // bin seam + reading-light panel per bay
    bays.push(bay); windows.push({ x: bx, y: WIN.y });
  }
  // wall below the windows' bins: the sidewall above WALL_TOP up to the bins
  const upper = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.2), M.trim); upper.position.set(xc, WALL_TOP + 0.04, -0.1); root.add(upper);
  // overhead bins (left side) with doors, latches, seams
  const binGroup = new THREE.Group(); root.add(binGroup);
  for (let x = xMin; x < xMax - 0.01; x += BAY * 2) {
    const L = Math.min(BAY * 2, xMax - x) - 0.01;
    const door = new THREE.Mesh(new THREE.BoxGeometry(L, 0.36, 0.06), M.bin); door.position.set(x + L / 2, 1.96, 0.78); door.rotation.x = -0.22; door.castShadow = true; binGroup.add(door);
    const body = new THREE.Mesh(new THREE.BoxGeometry(L, 0.42, 0.78), M.trim); body.position.set(x + L / 2, 2.0, 0.38); binGroup.add(body);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), M.plasticDark); latch.position.set(x + L / 2, 2.1, 0.82); latch.rotation.x = -0.22; binGroup.add(latch);
    const psu = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 0.5), M.trimDark); psu.position.set(x + L / 2, 1.775, 0.5); binGroup.add(psu);
    for (let j = 0; j < 2; j++) for (let s2 = 0; s2 < 3; s2++) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 14), new THREE.MeshBasicMaterial({ color: (j + s2) % 3 === 0 ? '#fff1c8' : '#bfb8aa', toneMapped: false }));
      lamp.position.set(x + 0.35 + j * BAY, 1.758, 0.32 + s2 * 0.15); binGroup.add(lamp);
    }
  }
  // ---- seats (left block z 0.16–1.52, right block z 2.32–3.68) ----
  const seatRow = (xs, zc, color) => {
    const g = new THREE.Group(); g.position.set(xs, 0, zc);
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.42), M.seat); cush.position.set(0, 0.42, 0);
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.4), M.seatDark); pan.position.set(0.02, 0.33, 0);
    const back = new THREE.Group(); back.position.set(0.21, 0.45, 0); back.rotation.z = -0.13;
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.42), M.seat); bk.position.y = 0.39;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.74, 0.43), M.plastic); shell.position.set(0.065, 0.37, 0);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.4), M.seat); hr.position.y = 0.86;
    const cov = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.16, 0.3), M.cover); cov.position.set(0, 0.895, 0); // 1 cm proud of the headrest on both sides (no z-fight)
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.26, 0.34), M.plasticDark); tray.position.set(0.09, 0.5, 0);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.34), M.seatDark); pocket.position.set(0.09, 0.18, 0);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), new THREE.MeshBasicMaterial({ color: '#2b4f7a', toneMapped: false })); screen.position.set(0.088, 0.72, 0); screen.rotation.y = Math.PI / 2;
    back.add(bk, shell, hr, cov, tray, pocket, screen); back.scale.y = 0.78;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), M.metal); legs.position.set(0.05, 0.14, 0.16);
    const legs2 = legs.clone(); legs2.position.z = -0.16;
    g.add(cush, pan, back, legs, legs2);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData = { back, tray, cush };
    return g;
  };
  const armrest = (xs, z) => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.05), M.plasticDark); a.position.set(xs - 0.02, 0.62, z); a.castShadow = true; return a; };
  for (let k = r0; k <= r1; k++) {
    const xs = k * BAY + 0.12 - (exitRow && k < exitRow.k ? exitRow.gap : 0);
    const row = { k, x: xs, seats: [] };
    const zs = [0.38, 0.84, 1.3, ...(side2 ? [2.54, 3.0, 3.46] : [])];
    zs.forEach((zc, i) => { const s = seatRow(xs, zc, seatColor); root.add(s); row.seats.push(s); });
    for (const z of [0.15, 0.61, 1.07, 1.53, ...(side2 ? [2.31, 2.77, 3.23, 3.69] : [])]) { const a = armrest(xs, z); root.add(a); row.seats.push(a); }
    seats.push(row);
  }
  // right-side wall (simple, with lit windows)
  if (side2) {
    const rw = new THREE.Mesh(new THREE.BoxGeometry(len, WALL_TOP, 0.12), M.trim); rw.position.set(xc, WALL_TOP / 2, 4.0); rw.receiveShadow = true; root.add(rw);
    for (let k = r0; k <= r1; k++) {
      const wv = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), new THREE.MeshBasicMaterial({ color: '#ffe6bf', toneMapped: false })); wv.position.set(k * BAY, WIN.y, 3.935); wv.rotation.y = Math.PI; root.add(wv);
    }
    const binR = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.78), M.trim); binR.position.set(xc, 2.0, 3.62); root.add(binR);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(len, 0.36, 0.06), M.bin); doorR.position.set(xc, 1.96, 3.22); doorR.rotation.x = 0.22; root.add(doorR);
  }
  return { root, bays, seats, windows, mats: M, xMin, xMax };
}

// show/hide the half-bays and seat rows for an in-place cutaway at bay k (hides the forward half and the row in front)
// transparent panes are drawn in a fixed far-to-near order (no per-frame sort flips = no flicker); flip it when the camera is outside
export function orderPanes(cab, cameraZ) {
  const outside = cameraZ < -0.12;
  for (const b of cab.bays) for (const side of ['-1', '1']) for (const m of Object.values(b.panes[side])) m.renderOrder = outside ? 8 - m.userData.paneOrder : m.userData.paneOrder;
}

export function setCutaway(cab, k, on) {
  for (const b of cab.bays) { if (b.k === k) b.halves['-1'].visible = !on; }
}
