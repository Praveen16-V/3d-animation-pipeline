// Nali Animations: "Your Plane Window Has a Hole. On Purpose." (Segment Zero style, ~42 s, 1080x1920 @30)
// Sets: 1 cabin (origin) · 2 cutaway diagram (P2) · 3 plane in the sky (P3) · 4 chip packet (P4)
import * as THREE from 'three';
import {
  clamp, lerp, seg, easeOut, easeInOut, chipPop, glowTex,
  createFxTracker, setupStage, setupGoldenHourLights, setupComposer,
} from '/engine/look.js';
import { MAT, box, canvasTex, cached, mulberry32, v3 } from '/engine/materials.js';
import { makePuppet, INK } from '/assets/procedural/nali-puppet.js';

const W = 1080, H = 1920, FPS = 30, F = 1 / FPS;
// voice-check.json (audio-v2): [start, speechSeconds, text] per line
const LINES = [
  [0.0, 2.297, 'They drilled a hole through your plane window. On purpose.'],
  [2.567, 3.297, "You've seen it. A tiny dot, at the bottom, on every flight."],
  [6.133, 7.226, 'Up high, the air outside is thin and freezing. Inside, the cabin is kept comfortable. That difference pushes on every window, the whole flight.'],
  [13.633, 2.124, "So a plane window isn't one pane. It's three."],
  [16.033, 4.518, 'The outer layer takes the push. The middle layer is a backup. The inner layer just protects them from scratches.'],
  [20.833, 4.122, 'But trapped air between the layers would swell and squeeze, like a chip packet on a flight.'],
  [25.233, 0.937, "That's what the hole is for."],
  [26.433, 4.132, 'It lets cabin air flow through, so the outer layer carries the load, and the backup stays fresh.'],
  [30.833, 2.899, "If a layer ever gives out, it's the outer one. And the backup is waiting."],
  [34.0, 2.61, 'The hole also lets moisture out, so your window stays clear.'],
  [36.867, 4.441, "So next flight, find that dot. It isn't a flaw. Someone drilled it there, on purpose."],
];
const DURATION = 41.9667;

// ---------- word timing: spread each line's speech over its words by length (+ a little weight for punctuation) ----------
const LW = LINES.map(([start, sp, text]) => {
  const toks = text.split(/\s+/).map(raw => ({ stop: /[.,]$/.test(raw), w: raw.replace(/[.,]/g, ''), wt: raw.replace(/[.,]/g, '').length + 1.5 + (/[.]$/.test(raw) ? 3.5 : /,$/.test(raw) ? 2 : 0) }));
  const sum = toks.reduce((s, k) => s + k.wt, 0);
  let acc = start + 0.04;
  for (const k of toks) { k.t = acc; acc += sp * k.wt / sum; }
  return toks;
});
const tw = (line, k) => LW[line - 1][k].t;   // start of word k (0-based) of line (1-based)
// captions: 1-2 words; short words join the next one
const CAPS = [];
for (const toks of LW) {
  for (let i = 0; i < toks.length; i++) {
    const a = toks[i], b = toks[i + 1];
    if (a.w.length <= 3 && !a.stop && b) { CAPS.push({ t: a.t, text: a.w + ' ' + b.w }); i++; } else CAPS.push({ t: a.t, text: a.w });
  }
}

// ---------- stage ----------
const fxTracker = createFxTracker();
const { renderer, scene, camera, gpuInfo } = setupStage({ width: W, height: H, exposure: 0.62, bg: '#8fb4d6', fog: null });
setupGoldenHourLights(scene);
const fx = o => fxTracker.fx(o);
const sprite = (map, size, opts = {}) => {
  const s = fxTracker.sprite(map, opts);
  s.scale.set(size, size, 1);
  return s;
};
const P2 = v3(10, 0, 0), P3 = v3(-20, 0, 0), P4 = v3(20, 0, 0);
const INKB = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const hex = c => new THREE.Color(c);

// ---------- shared textures ----------
const skyTex = canvasTex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#5f9bd6'); gr.addColorStop(0.7, '#b8d8f2'); gr.addColorStop(1, '#e6f1fb');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = mulberry32(7);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = h * (0.45 + r() * 0.55), s = 28 + r() * 60;
    for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x + (k - 2) * s * 0.5, y + Math.sin(k) * s * 0.15, s * (0.6 + r() * 0.3), 0, 7); g.fill(); }
  }
});
skyTex.wrapS = skyTex.wrapT = THREE.ClampToEdgeWrapping;
const skyMat = () => new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false });

function molTex(kind, color) {
  return cached('mol-' + kind + color, () =>
    canvasTex(128, 128, g => {
      g.clearRect(0, 0, 128, 128);
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (kind === 'drop') {
        g.fillStyle = '#6cc4ff'; g.strokeStyle = INK; g.lineWidth = 7;
        g.beginPath(); g.moveTo(64, 14); g.bezierCurveTo(112, 70, 104, 116, 64, 116); g.bezierCurveTo(24, 116, 16, 70, 64, 14); g.fill(); g.stroke();
        return;
      }
      g.fillStyle = color; g.strokeStyle = INK; g.lineWidth = 7;
      g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 7;
      const dot = (x, y, r = 7) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      if (kind === 'happy') { dot(46, 56); dot(82, 56); g.beginPath(); g.arc(64, 72, 17, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
      if (kind === 'cold') { dot(46, 56); dot(82, 56); g.beginPath(); g.moveTo(44, 90); g.lineTo(54, 82); g.lineTo(64, 90); g.lineTo(74, 82); g.lineTo(84, 90); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(22, 30); g.lineTo(34, 40); g.moveTo(106, 30); g.lineTo(94, 40); g.stroke(); }
      if (kind === 'press') { g.beginPath(); g.moveTo(36, 46); g.lineTo(54, 56); g.lineTo(36, 66); g.moveTo(92, 46); g.lineTo(74, 56); g.lineTo(92, 66); g.stroke(); g.beginPath(); g.moveTo(48, 92); g.quadraticCurveTo(64, 80, 80, 92); g.stroke(); }
      if (kind === 'calm') { g.beginPath(); g.arc(46, 58, 10, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); g.beginPath(); g.arc(82, 58, 10, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); g.beginPath(); g.arc(64, 74, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
    })
  );
}
const MOL = {
  happy: () => molTex('happy', '#f6b821'),
  cold: () => molTex('cold', '#cfe8f8'),
  press: () => molTex('press', '#ef6a4a'),
  calm: () => molTex('calm', '#7fe0a6'),
  drop: () => molTex('drop', ''),
};
const GLOW_Y = glowTex('rgba(255,224,110,1)', 'rgba(246,184,33,0.55)');
const RING_Y = canvasTex(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(246,184,33,0)'); r.addColorStop(0.5, 'rgba(246,184,33,0)'); r.addColorStop(0.62, 'rgba(255,214,70,0.95)'); r.addColorStop(0.78, 'rgba(246,184,33,0.35)'); r.addColorStop(1, 'rgba(246,184,33,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const GLOW_W = glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.4)');

// ===================================================================================
// SET 1 · the cabin (origin). Window 1 centre (0.25, 1.2); wall front z = 0.09
// ===================================================================================
const WC = v3(0.25, 1.2, 0), WW = 0.55, WH = 0.82, WR = 0.21;
function rrPath(p, cx, cy, w, h, r) {
  const x = cx - w / 2, y = cy - h / 2;
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
  return p;
}
const cabin = new THREE.Group(); scene.add(cabin);
const floor = box(7, 0.04, 6, MAT.paint('#5e6b7c', 0.9, 0)); floor.position.set(0.4, -0.02, 1.2); floor.receiveShadow = true; cabin.add(floor);

const WALL_X1 = 1.2;
const wallShape = new THREE.Shape(); wallShape.moveTo(-1.6, 0); wallShape.lineTo(2.7, 0); wallShape.lineTo(2.7, 2.6); wallShape.lineTo(-1.6, 2.6); wallShape.closePath();
for (const cx of [WC.x, WALL_X1]) wallShape.holes.push(rrPath(new THREE.Path(), cx, WC.y, WW, WH, WR));
const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 0.26, bevelEnabled: false, curveSegments: 14 }), MAT.paint('#d4c8b2', 0.9, 0));
wall.position.z = -0.17; wall.castShadow = wall.receiveShadow = true; cabin.add(wall);

const sky1 = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), skyMat()); sky1.position.set(0, 4, -7); cabin.add(sky1);

// the three panes seen from the cabin (window 1) + a fogged neighbour (window 2)
const glassMat = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, transparent: true, opacity: o, clearcoat: 1, depthWrite: false });
function paneMesh(cx, z, th, mat, hole) {
  const s = rrPath(new THREE.Shape(), 0, 0, WW + 0.02, WH + 0.02, WR + 0.01);
  if (hole) { const p = new THREE.Path(); p.absarc(0, -0.32, 0.013, 0, Math.PI * 2, true); s.holes.push(p); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 20 }), mat);
  m.position.set(cx, WC.y, z); fx(m); m.renderOrder = 3; cabin.add(m); return m;
}
paneMesh(WC.x, -0.1, 0.07, glassMat('#cfe6f5', 0.16), false);
paneMesh(WC.x, -0.05, 0.045, glassMat('#d8efe6', 0.14), true);
paneMesh(WC.x, 0.045, 0.03, glassMat('#e3f1fb', 0.12), false);
paneMesh(WALL_X1, -0.1, 0.17, glassMat('#cfe6f5', 0.18), false);
const fogTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = 'rgba(236,242,247,0.88)'; g.fillRect(0, 0, w, h);
  const r = mulberry32(3);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); g.fill(); }
});
const fog2 = new THREE.Mesh(new THREE.ShapeGeometry(rrPath(new THREE.Shape(), 0, 0, WW, WH, WR), 20), new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false, toneMapped: false }));
fog2.position.set(WALL_X1, WC.y, 0.08); fx(fog2); fog2.renderOrder = 4; cabin.add(fog2);

// the dot (the bleed hole), as seen from the cabin
const HOLE1 = v3(WC.x, WC.y - 0.32, 0.084);
const dot1 = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 20), new THREE.MeshBasicMaterial({ color: INK })); dot1.position.copy(HOLE1); fx(dot1); dot1.renderOrder = 6; cabin.add(dot1);
const dotGlow = sprite(RING_Y, 0.09); dotGlow.position.copy(HOLE1).add(v3(0, 0, 0.004)); dotGlow.renderOrder = 7; cabin.add(dotGlow);

// seat + passenger
const seatMat = MAT.paint('#4d6479', 0.9, 0);
const cushion = box(0.7, 0.12, 0.62, seatMat, 0.04); cushion.position.set(-0.45, 0.4, 0.46);
const backrest = box(0.7, 0.9, 0.13, seatMat, 0.05); backrest.position.set(-0.45, 0.82, 0.16);
const headrest = box(0.4, 0.2, 0.1, seatMat, 0.05); headrest.position.set(-0.45, 1.36, 0.16);
for (const m of [cushion, backrest, headrest]) { m.castShadow = m.receiveShadow = true; cabin.add(m); }
const pax = makePuppet({ shirt: '#F6B821', pants: '#2f3d5a', hair: '#2a1620' });
pax.group.position.set(-0.45, 0.46 - 0.34, 0.5); pax.sit(true); cabin.add(pax.group);
const eng = makePuppet({ shirt: '#d8392d', pants: '#2a2f3a', hat: 'hardhat' });
eng.group.position.set(0.8, 0, 0.62); eng.group.rotation.y = -0.18; cabin.add(eng.group);
eng.head.rotation.y = -0.55;
fxTracker.collectFrom(pax.group); fxTracker.collectFrom(eng.group);

// drill (origin at the bit tip, body toward +z)
const drill = new THREE.Group();
const drillBody = new THREE.MeshStandardMaterial({ color: '#f6b821', roughness: 0.55 });
const drillDark = new THREE.MeshStandardMaterial({ color: '#2a2f3a', roughness: 0.4, metalness: 0.5 });
const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 10), new THREE.MeshStandardMaterial({ color: '#d7dde3', metalness: 0.9, roughness: 0.25 })); bit.rotation.x = Math.PI / 2; bit.position.z = 0.1;
const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.05, 14), drillDark); chuck.rotation.x = Math.PI / 2; chuck.position.z = 0.225;
const dBody = box(0.07, 0.085, 0.17, drillBody, 0.02); dBody.position.z = 0.335;
const dHandle = box(0.05, 0.12, 0.055, drillDark, 0.015); dHandle.position.set(0, -0.09, 0.36);
const dHull = box(0.082, 0.097, 0.182, INKB, 0.02); dHull.position.z = 0.335;
drill.add(bit, chuck, dBody, dHandle, dHull); drill.traverse(o => { if (o.isMesh && o !== dHull) o.castShadow = true; });
cabin.add(drill);
const SPARKS = []; const rs = mulberry32(21);
for (let i = 0; i < 16; i++) { const s = sprite(GLOW_Y, 0.05); s.userData.dir = v3((rs() - 0.5) * 1.4, (rs() - 0.2) * 1.2, 0.5 + rs() * 0.9).normalize(); s.userData.ph = rs(); s.renderOrder = 8; cabin.add(s); SPARKS.push(s); }
// pointing hand (line 2 and line 11): palm + finger pointing along +x, wrist cuff behind
const hand = new THREE.Group();
{
  const skin = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.7 });
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 14), skin);
  const fing = new THREE.Mesh(new THREE.CapsuleGeometry(0.0165, 0.1, 6, 12), skin); fing.rotation.z = -Math.PI / 2; fing.position.x = 0.085;
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#F6B821' })); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.07;
  const h1 = new THREE.Mesh(palm.geometry, INKB); h1.scale.setScalar(1.12);
  const h2 = new THREE.Mesh(fing.geometry, INKB); h2.scale.set(1.2, 1.1, 1.2); h2.rotation.copy(fing.rotation); h2.position.copy(fing.position);
  hand.add(palm, fing, cuff, h1, h2); hand.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
cabin.add(hand);

// aim a limb pivot at a world point (direction only)
function aim(p, limb, target) {
  p.group.updateMatrixWorld(true);
  const loc = p.inner.worldToLocal(target.clone()).sub(limb.position);
  limb.quaternion.setFromUnitVectors(v3(0, -1, 0), loc.normalize());
}

// ===================================================================================
// SET 2 · the cutaway diagram (P2). Local: window centre (0,0,0), cabin to +z, outside to -z, camera on the -x side
// ===================================================================================
const dia = new THREE.Group(); dia.position.copy(P2); scene.add(dia);
const SW = 0.3, ZM = -0.0275, TO = 0.07, TM = 0.045, TI = 0.03, HY0 = -0.35, HY1 = -0.29, GAP = 0.06;
const G1Z = ZM - TM / 2 - GAP / 2, G2Z = ZM + TM / 2 + GAP / 2;   // centres of the outer and inner air gaps
const backdrop = (w, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0.6, 0, z); m.rotation.y = -Math.PI / 2; dia.add(m); return m; };
backdrop(2.4, -0.17 - 1.2, '#98bddb');     // outside
backdrop(2.4, 0.095 + 1.2, '#f0cf92');     // cabin
backdrop(0.265, -0.0375, '#587490');       // the wall between
const slab = (th, y0, y1, color) => {
  const h = y1 - y0, mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(SW, h, th), mat); m.position.set(SW / 2, (y0 + y1) / 2, 0);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.014, h + 0.014, th + 0.014), INKB); hl.position.copy(m.position);
  dia.add(m, hl);
  return { m, hl, mat, th };
};
const C_OUT = '#6cc3ea', C_MID = '#7fd8b8', C_IN = '#a6cfe6', C_ONE = '#b9d8ea';
const sOuter = slab(TO, -0.45, 0.45, C_ONE), sInner = slab(TI, -0.4, 0.45, C_ONE);
const sLow = slab(TM, -0.45, HY0, C_ONE), sHigh = slab(TM, HY1, 0.45, C_ONE), sPlug = slab(TM, HY0, HY1, C_ONE);
const frameMat = new THREE.MeshStandardMaterial({ color: '#79828c', roughness: 0.8 });
for (const [y0, y1] of [[-0.6, -0.45], [0.45, 0.6]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(SW, y1 - y0, 0.3), frameMat); m.position.set(SW / 2, (y0 + y1) / 2, -0.04);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.014, y1 - y0 + 0.014, 0.314), INKB); hl.position.copy(m.position); dia.add(m, hl);
}
const volMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
const gap1 = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.9, 1), volMat('#4FD0FF', 0.3)); gap1.position.x = SW / 2; fx(gap1); gap1.renderOrder = 2; dia.add(gap1);
const gap2 = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.85, 1), volMat('#4FD0FF', 0.18)); gap2.position.x = SW / 2; fx(gap2); gap2.renderOrder = 2; dia.add(gap2);
const fogVol = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.9, 1), volMat('#ffffff', 0.0)); fogVol.position.x = SW / 2; fx(fogVol); fogVol.renderOrder = 3; dia.add(fogVol);
const holeGlow = sprite(RING_Y, 0.2); holeGlow.position.set(-0.005, -0.32, ZM); holeGlow.renderOrder = 9; dia.add(holeGlow);
const holeGlow2 = sprite(GLOW_W, 0.38); holeGlow2.position.set(-0.01, -0.32, ZM); holeGlow2.renderOrder = 9; dia.add(holeGlow2);

function layout(e, sw = 0) {
  const g = GAP * e, zOuter = ZM - TM / 2 - g - TO / 2 - sw, zInner = ZM + TM / 2 + g + TI / 2;
  sOuter.m.position.z = sOuter.hl.position.z = zOuter;
  sInner.m.position.z = sInner.hl.position.z = zInner;
  for (const s of [sLow, sHigh, sPlug]) s.m.position.z = s.hl.position.z = ZM;
  const t1 = g + sw;
  gap1.scale.z = Math.max(0.0001, t1); gap1.position.z = ZM - TM / 2 - t1 / 2; gap1.visible = t1 > 0.003;
  gap2.scale.z = Math.max(0.0001, g); gap2.position.z = ZM + TM / 2 + g / 2; gap2.visible = g > 0.003;
  fogVol.scale.z = Math.max(0.0001, t1); fogVol.position.z = gap1.position.z;
  return { zOuter, zInner };
}
const tint = (s, base, mix, k) => s.mat.color.set(base).lerp(hex(mix), k);
const glowPane = (s, color, k) => { s.mat.emissive.set(color); s.mat.emissiveIntensity = k; };
// crack across the outer pane (drawn on its cut face)
const crackTex = canvasTex(64, 512, (g, w, h) => {
  g.lineCap = 'round'; g.lineJoin = 'round';
  const pts = []; for (let i = 0; i <= 14; i++) pts.push([w / 2 + (i % 2 ? 11 : -11) * (0.6 + 0.4 * Math.sin(i * 2.1)), 14 + i * (h - 28) / 14]);
  for (const [c, lw] of [[INK, 14], ['#fff6d8', 5]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
});
const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.8), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, toneMapped: false }));
crack.rotation.y = -Math.PI / 2; crack.position.set(-0.004, 0.02, -0.135); fx(crack); crack.renderOrder = 10; dia.add(crack);
// scratches on the inner pane's cabin face
const scrTex = canvasTex(256, 256, g => { g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.lineCap = 'round'; for (const [x1, y1, x2, y2] of [[20, 60, 200, 110], [30, 120, 230, 150], [60, 190, 220, 215], [24, 30, 150, 60]]) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } });
const scratches = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: scrTex, transparent: true, depthWrite: false, toneMapped: false }));
scratches.position.set(SW / 2, 0.05, 0.0765); fx(scratches); scratches.renderOrder = 10; dia.add(scratches);
const key = new THREE.Group();
{ const km = new THREE.MeshStandardMaterial({ color: '#c8c2b4', metalness: 0.8, roughness: 0.3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 20), km); ring.position.x = 0.07;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.012), km);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.03, 0.012), km); tip.position.set(-0.044, -0.015, 0);
  key.add(ring, stem, tip); dia.add(key); }

// molecules
const crowd = [], outside = [], flow = [], drops = [];
const rr = mulberry32(5);
for (let c = 0; c < 5; c++) for (let r = 0; r < 13; r++) {
  const s = sprite(MOL.happy(), 0.072); s.renderOrder = 5;
  s.userData = { base: v3(0.15, -0.5 + r * 0.082 + (c % 2) * 0.04, 0.125 + c * 0.077), ph: rr() * 6.28, col: c };
  dia.add(s); crowd.push(s);
}
for (let i = 0; i < 5; i++) {
  const s = sprite(MOL.cold(), 0.085); s.renderOrder = 5;
  s.userData = { base: v3(0.15, -0.38 + i * 0.2, -0.3 - (i % 2) * 0.1), ph: rr() * 6.28 };
  dia.add(s); outside.push(s);
}
for (let i = 0; i < 12; i++) { const s = sprite(MOL.happy(), 0.042); s.renderOrder = 6; dia.add(s); flow.push(s); }
for (let i = 0; i < 9; i++) { const s = sprite(MOL.drop(), 0.04); s.renderOrder = 6; dia.add(s); drops.push(s); }
// the flow path (z, y): cabin → slot under the inner pane → up the inner gap → through the hole → outer gap → up
const PATH = [[0.36, -0.425], [G2Z, -0.425], [G2Z, -0.32], [G1Z, -0.32], [G1Z, 0.38]];
const PLEN = []; let ptot = 0; for (let i = 1; i < PATH.length; i++) { ptot += Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); PLEN.push(ptot); }
function pathAt(d, out) {
  d = clamp(d, 0, ptot - 1e-6);
  let i = 0; while (PLEN[i] < d) i++;
  const d0 = i ? PLEN[i - 1] : 0, k = (d - d0) / (PLEN[i] - d0), a = PATH[i], b = PATH[i + 1];
  return out.set(0.12, lerp(a[1], b[1], k), lerp(a[0], b[0], k));
}
// pressure arrows
const arrows = [];
{ const am = new THREE.MeshStandardMaterial({ color: '#F6B821', roughness: 0.5 });
  for (const y of [-0.28, 0.02, 0.32]) {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10), am); sh.rotation.x = Math.PI / 2; sh.position.z = 0.06;
    const tp = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 12), am); tp.rotation.x = -Math.PI / 2; tp.position.z = -0.01;
    const h1 = new THREE.Mesh(sh.geometry, INKB); h1.scale.set(1.5, 1.2, 1.5); h1.rotation.copy(sh.rotation); h1.position.copy(sh.position);
    g.add(sh, tp, h1); g.position.set(0.15, y, 0.3); dia.add(g); arrows.push(g);
  } }

// ===================================================================================
// SET 3 · the plane at cruising height (P3)
// ===================================================================================
const sky3 = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), skyMat()); sky3.position.set(P3.x, P3.y, P3.z - 10); scene.add(sky3);
const plane = new THREE.Group(); plane.position.copy(P3); scene.add(plane);
{
  const white = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.55 });
  const stripe = new THREE.MeshStandardMaterial({ color: '#F6B821', roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2f3a', roughness: 0.5 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 1.55, 10, 28), white); fus.rotation.z = Math.PI / 2; fus.castShadow = true;
  const wing = new THREE.Group(); for (const sgn of [-1, 1]) { const w = box(0.3, 0.025, 0.8, white, 0.01); w.position.set(0.0 - 0.2, -0.06, sgn * 0.42); w.rotation.y = sgn * -0.5; wing.add(w); }
  const fin = box(0.3, 0.3, 0.025, stripe, 0.01); fin.position.set(-0.78, 0.2, 0); fin.rotation.z = -0.2;
  const tailW = box(0.16, 0.02, 0.6, white, 0.01); tailW.position.set(-0.78, 0.03, 0);
  const eng1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 16), dark); eng1.rotation.z = Math.PI / 2; eng1.position.set(0.16, -0.14, 0.38);
  const eng2 = eng1.clone(); eng2.position.z = -0.38;
  plane.add(fus, wing, fin, tailW, eng1, eng2);
  for (let i = 0; i < 9; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), dark); w.position.set(0.5 - i * 0.12, 0.04, 0.138); w.scale.z = 0.4; plane.add(w); }
  const cock = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), dark); cock.position.set(0.72, 0.06, 0.1); cock.scale.set(1, 0.6, 1); plane.add(cock);
  const hl = new THREE.Mesh(fus.geometry, INKB); hl.rotation.copy(fus.rotation); hl.scale.setScalar(1.05); plane.add(hl);
  plane.scale.setScalar(0.8);
}
const planeRing = sprite(RING_Y, 0.16); planeRing.position.set(-0.04, 0.045, 0.2); plane.add(planeRing);
const clouds = [];
for (let i = 0; i < 16; i++) { const c = sprite(GLOW_W, 1.0 + (i % 5) * 0.4, { opacity: 0.55 }); c.scale.y *= 0.45; c.position.set(P3.x, P3.y - 1.0 - (i % 4) * 0.35 - (i % 3) * 0.2, P3.z - 1.2 - (i % 3) * 0.5); scene.add(c); clouds.push(c); }
const coldAir = [];
for (let i = 0; i < 7; i++) { const s = sprite(MOL.cold(), 0.14); s.userData = { ph: i * 1.3, bx: -1.0 + (i % 4) * 0.7, by: 0.55 - Math.floor(i / 4) * 1.25 + (i % 2) * 0.2 }; scene.add(s); coldAir.push(s); }

// ===================================================================================
// SET 4 · the chip packet on a tray table (P4)
// ===================================================================================
const set4 = new THREE.Group(); set4.position.copy(P4); scene.add(set4);
const back4 = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e4dac8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fb4de'; g.beginPath(); g.ellipse(128, 120, 54, 74, 0, 0, 7); g.fill(); g.strokeStyle = '#cfc4b0'; g.lineWidth = 12; g.stroke(); }), toneMapped: false })); back4.position.set(0, 0.9, -0.6); set4.add(back4);
const tray = box(1.0, 0.04, 0.62, MAT.paint('#b9b2a4', 0.7, 0), 0.01); tray.position.set(0, 0.62, 0.0); tray.castShadow = tray.receiveShadow = true; set4.add(tray);
const packet = new THREE.Group(); packet.position.set(0, 0.88, 0); set4.add(packet);
{
  const pm = new THREE.MeshStandardMaterial({ color: '#d8392d', roughness: 0.4, metalness: 0.15 });
  const cm = new THREE.MeshStandardMaterial({ color: '#b82e24', roughness: 0.4 });
  const body = box(0.34, 0.46, 0.09, pm, 0.045, 6); body.castShadow = true;
  const h1 = box(0.34, 0.46, 0.09, INKB, 0.045, 6);
  const crimpT = box(0.37, 0.035, 0.03, cm, 0.01); const crimpB = box(0.37, 0.035, 0.03, cm, 0.01);
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.0001, 3), new THREE.MeshBasicMaterial({ color: '#F6B821' })); logo.visible = false;
  const ridges = [];
  for (let i = 0; i < 14; i++) for (const sgn of [1, -1]) { const r = box(0.011, 0.045, 0.034, cm, 0.003); r.position.set(-0.165 + i * 0.0254, sgn * 0.255, 0); packet.add(r); ridges.push([r, sgn, r.position.x]); }
  packet.add(body, h1, crimpT, crimpB, logo);
  packet.userData = { body, crimpT, crimpB, logo, h1, ridges };
}
const packFace = sprite(MOL.happy(), 0.15); packFace.renderOrder = 6; set4.add(packFace);

// ===================================================================================
// camera shots (world positions)
// ===================================================================================
const S = (pos, tgt, fov, orbit = 0) => ({ pos, tgt, fov, orbit });
const M = (a, b, orbit = 0) => ({ pos: a.pos, tgt: a.tgt, fov: a.fov, orbit, end: b });
const D = (x, y, z) => v3(P2.x + x, P2.y + y, P2.z + z);
const O = (x, y, z) => v3(P3.x + x, P3.y + y, P3.z + z);
const Q = (x, y, z) => v3(P4.x + x, P4.y + y, P4.z + z);
const SH = {
  hookA: S(v3(-1.35, 1.15, 2.4), v3(0.4, 0.95, 0.25), 34, 0),
  hookB: S(v3(-0.55, 0.98, 1.25), v3(0.27, 0.9, 0.1), 32, 0),
  dotClose: S(v3(0.1, 0.96, 1.0), v3(0.25, 0.9, 0.08), 30, 0),
  paxShrug: S(v3(-0.2, 1.1, 3.2), v3(-0.15, 1.05, 0.4), 36, 0),
  planeA: S(O(1.5, 1.0, 4.6), O(0.0, 0.0, 0), 36, 0),
  planeB: S(O(1.0, 0.7, 4.3), O(0.0, 0.0, 0), 36, 0),
  diaWide: S(D(-2.35, 0.02, 0.0), D(0, 0.0, 0.07), 40, 0),
  diaPush: S(D(-2.0, -0.08, 0.5), D(0, -0.05, 0.1), 36, 0),
  peel: S(D(-2.4, 0.05, -0.45), D(0, 0.0, -0.03), 38, 0.008),
  layersA: S(D(-2.0, 0.1, -0.3), D(0, 0.03, -0.04), 36, 0),
  inner: S(D(-1.05, 0.12, 0.95), D(0.1, 0.06, 0.06), 34, 0),
  trapA: S(D(-1.7, 0.0, -0.35), D(0, 0.0, -0.07), 34, 0),
  packet: S(Q(0.55, 1.0, 1.9), Q(0, 0.82, 0), 34, 0),
  holeClose: S(D(-1.5, -0.28, -0.5), D(0, -0.31, 0.0), 30, 0),
  flowA: S(D(-1.75, -0.12, 0.38), D(0, -0.15, 0.04), 38, 0),
  loadA: S(D(-1.55, 0.1, -0.5), D(0, 0.1, -0.1), 34, 0),
  crackA: S(D(-1.4, 0.1, -0.42), D(0, 0.08, -0.09), 32, 0.01),
  crackB: S(D(-1.12, 0.14, -0.34), D(0, 0.08, -0.09), 32, 0),
  dropsA: S(D(-1.6, -0.12, 0.2), D(0, -0.2, -0.01), 36, 0),
  cabinTwo: S(v3(0.72, 1.2, 4.4), v3(0.72, 1.18, 0), 38, 0),
  paxFind: S(v3(-0.08, 1.12, 3.1), v3(-0.08, 1.05, 0.3), 36, 0),
};
const tFlip = tw(3, 9), tPush = tw(3, 15), tPeel = tw(4, 7), tOuter = tw(5, 1), tMid = tw(5, 7), tInn = tw(5, 13);
const tTrap = tw(6, 1), tPack = tw(6, 10), tPop = tw(7, 3) - 0.05, tFlow = tw(8, 1), tLoad = tw(8, 8), tBk = tw(8, 15);
const tCrack = tw(9, 4), tBkW = tw(9, 12), tDrop = tw(10, 4), tCab2 = tw(10, 7), tFind = tw(11, 3), tSmile = tw(11, 6), tDrill = tw(11, 10);
const KEYS = [
  [0, SH.hookA, 0],
  [tw(1, 8) - 0.05, SH.hookB, 0.12],
  [LINES[1][0], SH.dotClose, 0.15],
  [tw(2, 7), SH.paxShrug, 0.2],
  [LINES[2][0], M(SH.planeA, SH.planeB), 0],
  [tFlip, SH.diaWide, 0],
  [tPush, M(SH.diaPush, S(D(-1.8, -0.05, 0.35), D(0, -0.05, 0.1), 36, 0)), 0.3],
  [LINES[3][0], SH.peel, 0.2],
  [LINES[4][0], M(SH.layersA, S(D(-1.9, 0.08, -0.15), D(0, 0.03, 0.0), 36, 0)), 0.25],
  [tInn - 0.15, SH.inner, 0.25],
  [LINES[5][0], M(SH.trapA, S(D(-1.55, 0.0, -0.25), D(0, 0.0, -0.07), 32, 0)), 0.25],
  [tPack, SH.packet, 0],
  [LINES[6][0], SH.holeClose, 0],
  [tFlow, M(SH.flowA, S(D(-1.6, 0.05, 0.2), D(0, 0.0, 0.0), 38, 0)), 0.3],
  [tLoad - 0.1, SH.loadA, 0.3],
  [LINES[8][0], M(SH.crackA, SH.crackB), 0.25],
  [LINES[9][0], SH.dropsA, 0.2],
  [tCab2, SH.cabinTwo, 0],
  [LINES[10][0], SH.paxFind, 0],
  [tDrill - 0.15, M(S(v3(-1.35, 1.15, 2.4), v3(0.4, 0.95, 0.25), 34, 0), S(v3(-1.25, 1.12, 2.2), v3(0.4, 0.95, 0.25), 34, 0)), 0.15],
];
const FLASHES = [tPeel, tPop];
function shotState(c, dt, dur) {
  const pos = c.pos.clone(), tgt = c.tgt.clone();
  let fov = c.fov;
  if (c.end) { const k = easeInOut(Math.min(1, dt / dur)); pos.lerp(c.end.pos, k); tgt.lerp(c.end.tgt, k); fov = lerp(fov, c.end.fov, k); }
  const off = pos.sub(tgt).applyAxisAngle(v3(0, 1, 0), (c.orbit || 0) * dt);
  if (!c.end) off.multiplyScalar(1 - Math.min(0.1, 0.01 * dt));
  return { pos: tgt.clone().add(off), tgt, fov };
}
function camAt(t) {
  let i = 0; while (i + 1 < KEYS.length && t >= KEYS[i + 1][0]) i++;
  const [t0, c, ein] = KEYS[i];
  const dur = (i + 1 < KEYS.length ? KEYS[i + 1][0] : DURATION) - t0;
  const cur = shotState(c, t - t0, dur);
  if (i > 0 && ein > 0) {
    const k = easeInOut(seg(t, t0, t0 + ein));
    if (k < 1) { const [tp, p] = KEYS[i - 1]; const pp = shotState(p, t0 - tp, t0 - tp); cur.pos = pp.pos.lerp(cur.pos, k); cur.tgt = pp.tgt.lerp(cur.tgt, k); cur.fov = lerp(pp.fov, cur.fov, k); }
  }
  return cur;
}
function applyCam(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld(); }
const screenOf = world => { const p = world.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H }; };

// ---------- composer ----------
const { composer, bokeh, outline, mblur } = setupComposer({ renderer, scene, camera, width: W, height: H, fxTracker });
outline.enabled = false;

// ---------- HUD ----------
const $ = id => document.getElementById(id);
const capEl = $('capWord'), subEl = $('sub'), whiteEl = $('white');
const subBtn = subEl.querySelector('.btn'), bellEl = subEl.querySelector('.bell');
const tagEls = [0, 1, 2, 3].map(i => { const el = $('tg' + i); return { el, tx: el.querySelector('.tx'), dot: el.querySelector('.dot') }; });
function setCaption(t) {
  let cur = null; for (const c of CAPS) if (t >= c.t - F) cur = c;
  if (!cur) { capEl.textContent = ''; return; }
  if (capEl.textContent !== cur.text) {
    capEl.textContent = cur.text; capEl.style.fontSize = '';
    const w = capEl.offsetWidth; if (w > 760) capEl.style.fontSize = `${84 * 760 / w}px`;
  }
  const f = (t - (cur.t - F)) / F; capEl.style.transform = `scale(${f < 1 ? 1.16 : f < 2 ? 1.05 : 1})`;
}
// [from, to, text, dot colour, anchor (Vector3 world) or [x,y] screen, dx, dy]
const Y = '#f6b821', RD = '#d8392d', CY = '#4fd0ff', GR = '#4fd08a';
const HOLE_D = D(0, -0.32, ZM);
const TAGS = [
  [tw(1, 8), LINES[1][0] + 0.2, 'ON PURPOSE', RD, [540, 640]],
  [tw(2, 4), LINES[2][0] - 1.0, 'THE DOT', Y, HOLE1, 0, -240],
  [tw(3, 4), tFlip, 'THIN · FREEZING', CY, [540, 640]],
  [tFlip + 0.25, tPush - 0.2, 'OUTSIDE', CY, D(0, 0.55, -0.32), 0, 0],
  [tFlip + 0.55, tPush - 0.2, 'CABIN', Y, D(0, 0.55, 0.32), 0, 0],
  [tPush, tPeel - 0.1, 'PUSHING', RD, D(0, 0.55, 0.0), 0, 0],
  [tPeel + 0.25, LINES[4][0] - 0.05, '3 LAYERS', CY, [540, 600]],
  [tOuter, tMid - 0.12, 'OUTER = LOAD', Y, D(0, 0.45, -0.135), 0, -130],
  [tMid, tInn - 0.12, 'MIDDLE = BACKUP', GR, D(0, 0.45, ZM), 0, -130],
  [tInn, tTrap - 0.1, 'INNER = SCRATCHES', CY, D(0, 0.45, 0.06), 0, -130],
  [tTrap + 0.1, tPack - 0.05, 'TRAPPED AIR', RD, D(0, 0.3, G1Z), 0, -150],
  [tPack + 0.3, tPop - 0.1, 'CHIP PACKET', Y, [540, 700]],
  [tPop, tFlow, 'THE HOLE', Y, HOLE_D, 0, -240],
  [tFlow + 0.2, tLoad - 0.1, 'AIR FLOWS THROUGH', CY, D(0, -0.15, 0.02), 0, -260],
  [tLoad, tBk - 0.05, 'OUTER = LOAD', Y, D(0, 0.4, -0.135), 0, -140],
  [tBk, tCrack, 'BACKUP READY', GR, D(0, 0.4, ZM), 0, -140],
  [tCrack + 0.15, tBkW - 0.1, 'OUTER GIVES OUT', RD, D(0, 0.35, -0.135), 0, -150],
  [tBkW, LINES[9][0] - 0.05, 'BACKUP WAITING', GR, D(0, 0.35, ZM), 0, -150],
  [tDrop, tCab2 - 0.05, 'MOISTURE OUT', CY, HOLE_D, 0, -230],
  [tCab2 + 0.1, tFind - 0.05, 'NO FOG', GR, v3(WC.x, 1.78, 0.09), 0, 0],
  [tCab2 + 0.25, tFind - 0.05, 'FOGGED UP', RD, v3(WALL_X1, 1.78, 0.09), 0, 0],
];
function updateTags(t) {
  const act = TAGS.filter(a => t >= a[0] && t < a[1]).slice(0, 4);
  tagEls.forEach((te, i) => {
    const a = act[i];
    if (!a) { te.el.style.opacity = 0; return; }
    const [t0, , text, col, anc, dx = 0, dy = 0] = a;
    if (te.tx.textContent !== text) te.tx.textContent = text;
    te.dot.style.background = col; te.dot.style.boxShadow = `0 0 18px ${col}`;
    let x, y;
    if (Array.isArray(anc)) { x = anc[0]; y = anc[1]; }
    else { const s = screenOf(anc); x = s.x + dx; y = s.y + dy; }
    const hw = te.el.offsetWidth * 0.55;
    x = clamp(x, 54 + hw, 886 - hw); y = clamp(y, 400, 1240);
    te.el.style.left = x + 'px'; te.el.style.top = y + 'px'; te.el.style.opacity = 1;
    te.el.style.transform = `translate(-50%,-50%) scale(${chipPop(t, t0)})`;
  });
}
function setSubscribe(t) {
  const t0 = DURATION - 1.4, on = t >= t0; subEl.style.opacity = on ? 1 : 0;
  if (!on) return;
  const press = t >= DURATION - 0.7 && t < DURATION - 0.55 ? 0.9 : 1, done = t >= DURATION - 0.58;
  subEl.style.transform = `translate(-50%,-50%) scale(${chipPop(t, t0) * press})`;
  subBtn.textContent = done ? 'SUBSCRIBED' : 'SUBSCRIBE'; subBtn.classList.toggle('done', done);
  bellEl.style.transform = `rotate(${done ? Math.sin((t - DURATION + 0.58) * 30) * 22 * Math.exp(-(t - DURATION + 0.58) * 2.2) : 0}deg)`;
}
function setFlash(t) { let o = 0; for (const f of FLASHES) if (t >= f && t < f + 0.25) o = 0.85 * (1 - (t - f) / 0.25); whiteEl.style.opacity = o; }

// ---------- world update ----------
const _w = v3(0, 0, 0);
function updateWorld(t) {
  // ===== set 1 · drill + engineer =====
  const tl = t < 3 ? t + 0.45 : t > DURATION - 1.5 ? 0.45 - (DURATION - t) : -9;
  const approach = easeOut(seg(tl, 0, 0.5)), retract = seg(tl, 1.15, 1.7);
  const tipZ = tl < -5 ? 0.5 : lerp(lerp(0.24, 0.086, approach), 0.34, retract);
  const jit = tl > 0.45 && tl < 1.15 ? Math.sin(t * 90) * 0.0016 : 0;
  drill.position.set(HOLE1.x + jit, HOLE1.y + jit, tipZ);
  drill.visible = tl > -5;
  const engOn = t < LINES[1][0] + 0.3 || t > tDrill - 0.3;
  eng.group.visible = engOn; if (!engOn) drill.visible = false;
  aim(eng, eng.armL, drill.localToWorld(v3(0, -0.12, 0.36)));
  eng.armR.rotation.set(0, 0, 0.35);
  eng.setFace(tl > 0.9 && tl < 1.7 ? 'smug' : 'neutral');
  const age0 = tl - 0.3;
  SPARKS.forEach(s => {
    const on = tl > 0.3 && tl < 1.2;
    s.visible = on; if (!on) return;
    const a = ((age0 * 2.6 + s.userData.ph) % 1 + 1) % 1;
    s.position.copy(HOLE1).addScaledVector(s.userData.dir, a * 0.22).add(v3(0, -a * a * 0.1, 0.02));
    s.material.opacity = (1 - a) * 0.95; s.scale.setScalar(0.03 + 0.05 * (1 - a));
  });
  const dotOn = t > 0.95 && t < DURATION - 0.5;
  dot1.visible = dotOn; dotGlow.visible = dotOn;
  dotGlow.material.opacity = (0.5 + 0.35 * Math.sin(t * 6)) * ((t < LINES[2][0] + 1.8) || (t > tFind - 0.3 && t < tSmile + 1) ? 1 : 0.35);
  dotGlow.scale.setScalar(0.085 + 0.012 * Math.sin(t * 6));
  // pointing hand: line 2 and line 11
  const hOn = t >= tw(2, 3) - 0.1 && t < tw(2, 7) + 0.15;
  hand.visible = hOn;
  if (hOn) {
    const t0 = tw(2, 3) - 0.1;
    const k = easeOut(seg(t, t0, t0 + 0.45)), wob = Math.sin((t - t0) * 7) * 0.006;
    const tip = HOLE1.clone().add(v3(-0.09, 0.0, 0.05)), from = tip.clone().add(v3(-0.3, -0.12, 0.1));
    hand.position.copy(from).lerp(tip, k).add(v3(0, wob, 0));
    hand.rotation.set(0, -0.2, 0.0);
  }
  // passenger
  const shrug = seg(t, tw(2, 7), tw(2, 7) + 0.25) * (1 - seg(t, tw(2, 7) + 1.2, tw(2, 7) + 1.5));
  pax.head.rotation.y = 0.75 + (t > tFind ? 0.15 : 0); pax.head.rotation.x = t > tFind ? 0.12 : 0;
  pax.arms([-0.05 - shrug * 0.9, -shrug * 0.5], [0.05 + shrug * 0.9, -shrug * 0.5]);
  if (t >= tFind - 0.1 && t < tDrill + 0.4) aim(pax, pax.armR, v3(0.25, 1.0, 0.1));
  let pf = 'shock';
  if (t >= tw(2, 7)) pf = 'think';
  if (t >= tw(2, 7) + 1.5) pf = 'neutral';
  if (t >= tFind) pf = 'point';
  if (t >= tSmile) pf = 'smile';
  if (t >= tDrill) pf = 'smug';
  pax.setFace(pf);

  // ===== set 3 · plane =====
  plane.position.copy(P3).add(v3(lerp(-0.4, 0.5, seg(t, LINES[2][0], tFlip)), Math.sin(t * 0.9) * 0.01, 0));
  plane.rotation.z = 0.02 * Math.sin(t * 0.8);
  clouds.forEach((c, i) => { c.position.x = P3.x + ((((i - 8) * 0.55 - (t - LINES[2][0]) * 0.55 + 4.4) % 8.8) + 8.8) % 8.8 - 4.4; });
  planeRing.material.opacity = 0.5 + 0.4 * Math.sin(t * 6);
  coldAir.forEach(s => { const u = s.userData; s.position.set(P3.x + u.bx + Math.sin(t * 1.3 + u.ph) * 0.12 + Math.sin(t * 35 + u.ph) * 0.006, P3.y + u.by + Math.sin(t * 2.1 + u.ph) * 0.08, P3.z + 0.8 + u.ph * 0.05); });

  // ===== set 2 · diagram =====
  const e = easeInOut(seg(t, tPeel - 0.1, tPeel + 0.55));
  const trapOn = t >= tTrap && t < tPop;
  const sw = trapOn ? 0.014 * (0.5 + 0.5 * Math.sin((t - tTrap) * 7)) * seg(t, tTrap, tTrap + 0.5) : 0;
  const { zInner } = layout(e, sw);
  const sep = seg(t, tPeel + 0.1, tPeel + 0.6);
  const loaded = t >= tLoad;
  tint(sOuter, C_ONE, C_OUT, sep); tint(sLow, C_ONE, C_MID, sep); tint(sHigh, C_ONE, C_MID, sep); tint(sPlug, C_ONE, C_MID, sep); tint(sInner, C_ONE, C_IN, sep);
  const stress = trapOn ? 0.55 + 0.25 * Math.sin((t - tTrap) * 7) : 0;
  const relax = seg(t, tFlow + 0.8, tFlow + 1.6);
  for (const s of [sLow, sHigh, sPlug]) { if (trapOn) tint(s, C_MID, '#e5483c', stress); else if (t >= tPop) tint(s, C_MID, '#5fd08a', relax * 0.55); }
  const pulse = (a, b) => (t >= a && t < b ? 0.35 + 0.35 * Math.sin((t - a) * 9) : 0);
  glowPane(sOuter, Y, Math.max(pulse(tOuter, tMid), loaded && t < tCrack ? 0.35 + 0.15 * Math.sin(t * 6) : 0));
  glowPane(sLow, GR, pulse(tMid, tInn)); glowPane(sHigh, GR, pulse(tMid, tInn)); glowPane(sPlug, GR, pulse(tMid, tInn));
  glowPane(sInner, CY, pulse(tInn, tTrap));
  // plug pops out toward the camera at the hole line
  const pAge = t - tPop;
  const plugOn = t < tPop || (pAge >= 0 && pAge < 0.6);
  sPlug.m.visible = plugOn; sPlug.hl.visible = t < tPop;
  if (t >= tPop && pAge < 0.6) {
    sPlug.m.position.set(SW / 2 - pAge * 0.95, (HY0 + HY1) / 2 + pAge * 0.35 - pAge * pAge * 0.9, ZM + pAge * 0.12);
    sPlug.m.rotation.set(pAge * 6, pAge * 4, pAge * 3); sPlug.m.scale.setScalar(Math.max(0.01, 1 - pAge * 1.6));
  } else { sPlug.m.position.set(SW / 2, (HY0 + HY1) / 2, ZM); sPlug.m.rotation.set(0, 0, 0); sPlug.m.scale.setScalar(1); }
  holeGlow.visible = t >= tPop && e > 0.9;
  holeGlow.material.opacity = 0.55 + 0.35 * Math.sin(t * 6); holeGlow.scale.setScalar(0.13 + 0.02 * Math.sin(t * 6));
  holeGlow2.visible = t >= tPop && t < tPop + 0.45;
  holeGlow2.material.opacity = 0.9 * (1 - seg(t, tPop, tPop + 0.4)); holeGlow2.scale.setScalar(0.3 + 0.5 * seg(t, tPop, tPop + 0.35));
  // air volumes
  const g1 = gap1.material;
  if (trapOn) { g1.color.set('#ff4f40'); g1.opacity = 0.35 + 0.25 * Math.sin((t - tTrap) * 7); }
  else { g1.color.set('#4FD0FF'); g1.opacity = t >= tPop ? 0.3 : 0.14; }
  gap2.material.opacity = 0.16 + (t >= tFlow ? 0.06 : 0);
  const fogOn = seg(t, tw(10, 0) - 0.3, tw(10, 0) + 0.1) * (1 - seg(t, tDrop + 0.2, tDrop + 1.6));
  fogVol.material.opacity = 0.55 * fogOn; fogVol.visible = fogOn > 0.01;
  // crack
  const ck = seg(t, tCrack, tCrack + 0.18);
  crack.visible = ck > 0; crack.scale.set(1, Math.max(0.01, ck), 1);
  if (t >= tCrack && t < tCrack + 0.5) { const sh = Math.sin((t - tCrack) * 80) * 0.004 * (1 - seg(t, tCrack, tCrack + 0.5)); sOuter.m.position.z += sh; sOuter.hl.position.z += sh; }
  if (t >= tCrack) tint(sOuter, C_OUT, '#8a96a2', seg(t, tCrack, tCrack + 0.3));
  // scratches + key on the inner pane
  const sc = seg(t, tInn + 0.25, tInn + 1.3);
  scratches.visible = t >= tInn && t < tTrap + 0.3; scratches.scale.set(Math.max(0.01, sc), 1, 1);
  scratches.position.x = SW / 2 - (1 - Math.max(0.01, sc)) * 0.14; scratches.position.z = zInner + TI / 2 + 0.002;
  key.visible = t >= tInn - 0.1 && t < tInn + 1.5;
  key.position.set(0.04 + sc * 0.2, 0.04 + Math.sin(sc * 14) * 0.03 + sc * 0.02, zInner + TI / 2 + 0.02); key.rotation.set(0, 0, -0.45);
  // molecules
  const crowdOn = (t >= tFlip && t < tPeel + 0.2) || (t >= tw(8, 0) - 0.2 && t < tw(10, 7));
  const pushing = t >= tPush && t < tPeel;
  crowd.forEach(s => {
    const u = s.userData;
    s.visible = crowdOn; if (!crowdOn) return;
    const squeeze = pushing ? (1 - u.col / 5) * 0.045 : 0;
    s.position.set(u.base.x, u.base.y + Math.sin(t * 4 + u.ph) * 0.012, u.base.z - squeeze - Math.abs(Math.sin(t * 3.2 + u.ph)) * (pushing ? 0.018 : 0.006));
    const want = pushing && u.col < 2 ? MOL.press() : MOL.happy();
    if (s.material.map !== want) { s.material.map = want; s.material.needsUpdate = true; }
  });
  outside.forEach(s => { const u = s.userData; s.visible = crowdOn; if (!crowdOn) return; s.position.set(u.base.x, u.base.y + Math.sin(t * 2 + u.ph) * 0.05 + Math.sin(t * 40 + u.ph) * 0.004, u.base.z + Math.sin(t * 1.5 + u.ph) * 0.03); });
  arrows.forEach((g, i) => {
    g.visible = pushing; if (!pushing) return;
    const k = 0.5 + 0.5 * Math.sin(t * 6 + i);
    g.position.z = 0.27 - k * 0.07; g.scale.setScalar(Math.max(0.01, chipPop(t, tPush + i * 0.12)));
  });
  // flow: cabin air slips under the inner pane, up to the hole, through it, into the outer gap
  const fOn = t >= tFlow && t < tw(10, 0) - 0.3;
  flow.forEach((s, i) => {
    s.visible = fOn; if (!fOn) return;
    const d = (((t - tFlow) * 0.3 + i * (ptot / flow.length)) % ptot + ptot) % ptot;
    pathAt(d, _w); s.position.copy(_w); s.position.x = 0.12 + Math.sin(i * 2.3) * 0.08;
    s.material.opacity = Math.min(1, (t - tFlow) * 3);
    const want = d > PLEN[2] ? MOL.calm() : MOL.happy(); if (s.material.map !== want) { s.material.map = want; s.material.needsUpdate = true; }
  });
  // droplets leave the same way, backwards: down the outer gap, through the hole, out under the inner pane
  drops.forEach((s, i) => {
    const on = t >= tDrop - 0.4 && t < tCab2 + 0.2; s.visible = on; if (!on) return;
    const q = seg(t, tDrop + i * 0.1 - 0.4, tDrop + i * 0.1 + 1.8);
    const startY = 0.3 - (i % 5) * 0.1;
    let z, y;
    if (q < 0.4) { z = G1Z + Math.sin(i) * 0.01; y = lerp(startY, -0.32, q / 0.4); }
    else if (q < 0.55) { z = lerp(G1Z, G2Z, (q - 0.4) / 0.15); y = -0.32; }
    else if (q < 0.7) { z = G2Z; y = lerp(-0.32, -0.425, (q - 0.55) / 0.15); }
    else { z = lerp(G2Z, 0.4, (q - 0.7) / 0.3); y = -0.425; }
    s.position.set(0.15, y, z); s.material.opacity = q >= 1 ? 0 : 1; s.scale.setScalar(0.034);
  });

  // ===== set 4 · the chip packet =====
  const inflate = seg(t, tPack, tPop - 0.2), pk = packet.userData;
  const sx = 1 + inflate * 0.28 + 0.02 * Math.sin(t * 14) * inflate, sy = 1 + inflate * 0.12, sz = 1 + inflate * 1.9;
  pk.body.scale.set(sx, sy, sz); pk.h1.scale.set(sx * 1.07, sy * 1.045, sz * 1.1);
  pk.crimpT.position.set(0, 0.245 * sy, 0); pk.crimpB.position.set(0, -0.245 * sy, 0);
  for (const [r, sgn, bx] of pk.ridges) { r.position.y = sgn * 0.262 * sy; r.position.x = bx * sx; }
  const zf = 0.045 * sz;
  pk.logo.position.set(0, 0.07, zf + 0.002);
  packFace.position.set(0, 0.88 - 0.02, zf + 0.04);
  const wantF = inflate > 0.45 ? MOL.press() : MOL.happy();
  if (packFace.material.map !== wantF) { packFace.material.map = wantF; packFace.material.needsUpdate = true; }
}

// ---------- render ----------
function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const cPrev = camAt(Math.max(0, t - F)), c = camAt(t);
  applyCam(cPrev); const centre = c.tgt.clone().project(camera); applyCam(c);
  const vel = new THREE.Vector2(centre.x * 0.5, centre.y * 0.5).multiplyScalar(0.9);
  if (vel.length() > 0.12) vel.setLength(0.12);
  mblur.uniforms.uVel.value.copy(vel.length() < 0.002 ? vel.set(0, 0) : vel);
  bokeh.uniforms.focus.value = c.pos.distanceTo(c.tgt);
  updateWorld(t);
  updateTags(t); setCaption(t); setSubscribe(t); setFlash(t);
  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION; window.FPS = FPS; window.gpuInfo = gpuInfo;
window.ANCHORS = { tFlip, tPush, tPeel, tOuter, tMid, tInn, tTrap, tPack, tPop, tFlow, tLoad, tBk, tCrack, tBkW, tDrop, tCab2, tFind, tSmile, tDrill };
renderer.compile(scene, camera);
renderAt(0);
window.sceneReady = true;
