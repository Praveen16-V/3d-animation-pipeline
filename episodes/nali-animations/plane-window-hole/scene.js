// Nali Animations: "Your Plane Window Has a Hole. On Purpose."  v2 — rebuilt to the Segment Zero look (skills/nali-look).
// 1080x1920 @ 30 fps. Main set: a full airliner cabin (assets/procedural/nali-cabin.js); the explanation is an in-place
// cutaway of the real window bay (the forward half of the bay is removed, the cabin and the sky stay around it).
// Second set: the same airliner from outside at golden hour (P3). All timing from audio-v2/voice-check.json.
import * as THREE from 'three';
import { clamp, lerp, seg, easeOut, easeIn, easeInOut, chipPop, glowTex, createFxTracker, setupStage, setupComposer } from '/engine/look.js';
import { canvasTex, cached, mulberry32, v3 } from '/engine/materials.js';
import { makePuppet, INK } from '/assets/procedural/nali-puppet.js';
import { buildCabin, orderPanes, BAY, WIN, Z, HOLE_Y } from '/assets/procedural/nali-cabin.js';

const W = 1080, H = 1920, FPS = 30, F = 1 / FPS;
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

// ---------- word timing (by word length + punctuation weight) ----------
const LW = LINES.map(([start, sp, text]) => {
  const toks = text.split(/\s+/).map(raw => ({ raw, stop: /[.,]$/.test(raw), w: raw.replace(/[.,]/g, ''), wt: raw.replace(/[.,]/g, '').length + 1.5 + (/[.]$/.test(raw) ? 3.5 : /,$/.test(raw) ? 2 : 0) }));
  const sum = toks.reduce((s, k) => s + k.wt, 0);
  let acc = start + 0.04;
  for (const k of toks) { k.t = acc; acc += sp * k.wt / sum; }
  return toks;
});
const tw = (line, k) => LW[line - 1][k].t;
// captions: as spoken (case + punctuation kept), 1–2 words; a short word joins the next unless it ends a phrase
const CAPS = [];
for (const toks of LW) for (let i = 0; i < toks.length; i++) {
  const a = toks[i], b = toks[i + 1];
  if (a.w.length <= 3 && !a.stop && b) { CAPS.push({ t: a.t, text: a.raw + ' ' + b.raw }); i++; } else CAPS.push({ t: a.t, text: a.raw });
}

// ---------- anchors ----------
const tDot = tw(2, 4), tEvery = tw(2, 9), tExt = LINES[2][0], tIn = tw(3, 9), tPush = tw(3, 15);
const tCut = LINES[3][0], tThree = tw(4, 8), tOuter = tw(5, 1), tMid = tw(5, 7), tInn = tw(5, 13);
const tTrap = tw(6, 1), tPack = tw(6, 10), tHole = LINES[6][0], tFlow = tw(8, 1), tLoad = tw(8, 8), tBk = tw(8, 15);
const tCrack = tw(9, 4), tBkW = tw(9, 10), tDrop = tw(10, 4), tClear = tw(10, 8), tFind = tw(11, 3), tFlaw = tw(11, 6), tDrill = tw(11, 10);

// ---------- stage + light (golden hour through the windows) ----------
const fxTracker = createFxTracker();
const { renderer, scene, camera, gpuInfo } = setupStage({ width: W, height: H, exposure: 0.62, bg: '#f2c48e', fog: null, near: 0.05, far: 80, envIntensity: 0.18 });
const fx = o => fxTracker.fx(o);
const sprite = (map, size, opts = {}) => { const s = fxTracker.sprite(map, opts); s.scale.set(size, size, 1); return s; };
const hemi = new THREE.HemisphereLight('#ffe2bd', '#4a3c30', 0.45); scene.add(hemi);
const SUN_DIR = v3(2.2, -1.25, 5.2).normalize();      // sunlight travels from outside (-z) into the cabin, a little from the front
const sun = new THREE.DirectionalLight('#ffb36a', 3.6);
sun.position.copy(v3(0.4, 1.0, 1.2)).addScaledVector(SUN_DIR, -8); sun.target.position.set(0.4, 1.0, 1.2);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 1, far: 18 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const cove1 = new THREE.PointLight('#ffd9a6', 2.2, 7, 1.6); cove1.position.set(-1.2, 2.2, 1.9); scene.add(cove1);
const cove2 = new THREE.PointLight('#ffd9a6', 2.2, 7, 1.6); cove2.position.set(2.2, 2.2, 1.9); scene.add(cove2);
const fill = new THREE.PointLight('#bcd2ff', 1.4, 6, 1.6); fill.position.set(0.5, 1.4, 3.4); scene.add(fill);

// ---------- textures ----------
const skyTex = canvasTex(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#2f63b0'); gr.addColorStop(0.36, '#6f9fd8'); gr.addColorStop(0.47, '#f2b98a'); gr.addColorStop(0.52, '#ffc98e'); gr.addColorStop(0.58, '#e9d6c8'); gr.addColorStop(1, '#a9b8cc');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = mulberry32(11);
  for (let i = 0; i < 160; i++) { const x = r() * w, y = h * (0.56 + r() * 0.44), s = 10 + r() * 46; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, s * 1.8, s * 0.7, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { const x = r() * w, y = h * (0.56 + r() * 0.1); g.fillStyle = 'rgba(255,214,160,0.35)'; g.beginPath(); g.ellipse(x, y, 60, 10, 0, 0, 7); g.fill(); }
});
const skyDome = (pos, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, fog: false })); m.position.copy(pos); scene.add(m); return m; };
skyDome(v3(0, 0.5, 0), 40);
function faceBall(kind, color) {
  return cached('ball-' + kind + color, () => canvasTex(128, 128, g => {
    g.clearRect(0, 0, 128, 128); g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'drop') { g.fillStyle = '#7cc8ff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 12); g.bezierCurveTo(110, 70, 102, 116, 64, 116); g.bezierCurveTo(26, 116, 18, 70, 64, 12); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(52, 82, 5, 0, 7); g.arc(76, 82, 5, 0, 7); g.fill(); return; }
    const gr = g.createRadialGradient(48, 40, 6, 64, 64, 56); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, color); gr.addColorStop(1, color);
    g.fillStyle = gr; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 6;
    const dot = (x, y, rx = 6, ry = 8) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    if (kind === 'happy') { dot(48, 58); dot(80, 58); g.beginPath(); g.arc(64, 72, 15, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (kind === 'cold') { dot(48, 58); dot(80, 58); g.beginPath(); g.moveTo(44, 88); g.lineTo(54, 81); g.lineTo(64, 88); g.lineTo(74, 81); g.lineTo(84, 88); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.moveTo(26, 30); g.lineTo(38, 40); g.moveTo(102, 30); g.lineTo(90, 40); g.stroke(); }
    if (kind === 'angry') { g.beginPath(); g.moveTo(36, 48); g.lineTo(56, 58); g.lineTo(36, 66); g.moveTo(92, 48); g.lineTo(72, 58); g.lineTo(92, 66); g.stroke(); g.fillStyle = '#fff'; g.fillRect(46, 80, 36, 14); g.strokeRect(46, 80, 36, 14); }
    if (kind === 'calm') { g.beginPath(); g.arc(48, 60, 9, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); g.beginPath(); g.arc(80, 60, 9, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); g.beginPath(); g.arc(64, 74, 12, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  }));
}
const BALL = { happy: () => faceBall('happy', '#f6b821'), cold: () => faceBall('cold', '#cfe8f8'), angry: () => faceBall('angry', '#ef5a3c'), calm: () => faceBall('calm', '#79dca2'), drop: () => faceBall('drop', '') };
const RING_Y = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(246,184,33,0)'); r.addColorStop(0.5, 'rgba(246,184,33,0)'); r.addColorStop(0.62, 'rgba(255,214,70,0.95)'); r.addColorStop(0.78, 'rgba(246,184,33,0.35)'); r.addColorStop(1, 'rgba(246,184,33,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const GLOW_Y = glowTex('rgba(255,224,110,1)', 'rgba(246,184,33,0.55)');
const GLOW_W = glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');
const SHAFT = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,214,150,0.55)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.2, 'rgba(0,0,0,0)'); gx.addColorStop(0.8, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });

// ===================================================================================
// SET 1 · the cabin
// ===================================================================================
const cab = buildCabin({ rows: [-5, 6], exitRow: { k: 0, gap: 0.6 } });
scene.add(cab.root);
fxTracker.collectFrom(cab.root);
const bay0 = cab.bays.find(b => b.k === 0), bayM1 = cab.bays.find(b => b.k === -1);
const row0 = cab.seats.find(r => r.k === 0), rowM1 = cab.seats.find(r => r.k === -1);
row0.seats[0].visible = false; row0.seats[6].visible = false; row0.seats[7].visible = false;                       // window seat of row 0 is out for maintenance (the engineer stands there)
// shades: a few half down for variety
for (const b of cab.bays) { const d = [0.45, 0, 0.7, 0, 0.25, 0, 0.9, 0.3, 0, 0.55, 0, 0.2][(b.k + 5) % 12]; b.shade.position.y = WIN.y + WIN.h * (1 - d) + (d === 0 ? 0.02 : 0); }
bay0.shade.position.y = WIN.y + WIN.h + 0.05;
// wing + engine seen through the windows (outside, left)
const wingMat = new THREE.MeshStandardMaterial({ color: '#e9e7e2', roughness: 0.5 });
const wingShape = new THREE.Shape(); wingShape.moveTo(-1.6, 0); wingShape.lineTo(1.8, 0); wingShape.lineTo(3.9, 7.5); wingShape.lineTo(2.9, 7.5); wingShape.closePath();
const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), wingMat);
wing.rotation.x = Math.PI / 2; wing.rotation.z = Math.PI; wing.position.set(1.0, -0.15, -0.35); wing.rotation.y = 0.05; scene.add(wing);
const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.6, 28), new THREE.MeshStandardMaterial({ color: '#d9d6cf', roughness: 0.45 })); nac.rotation.z = Math.PI / 2; nac.position.set(1.2, -0.65, -2.6); scene.add(nac);
const nacLip = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.05, 10, 28), new THREE.MeshStandardMaterial({ color: '#9aa2ab', roughness: 0.35, metalness: 0.7 })); nacLip.rotation.y = Math.PI / 2; nacLip.position.set(0.4, -0.65, -2.6); scene.add(nacLip);
const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.06), new THREE.MeshBasicMaterial({ color: '#ff4040', toneMapped: false })); tipL.position.set(-2.7, -0.15, -7.8); scene.add(tipL);
// clouds below (sea of cloud) for the window views
const cloudSea = [];
{ const r = mulberry32(31); for (let i = 0; i < 60; i++) { const c = sprite(GLOW_W, 2 + r() * 4, { opacity: 0.4 }); c.scale.y *= 0.42; c.position.set(-14 + r() * 28, -5.5 - r() * 1.5, -6 - r() * 26); scene.add(c); cloudSea.push(c); } }
// sun shafts through the left windows
const shafts = [];
for (const b of cab.bays) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w * 0.9, 2.2), new THREE.MeshBasicMaterial({ map: SHAFT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.45, side: THREE.DoubleSide }));
  const start = v3(b.x, WIN.y, -0.05);
  s.position.copy(start).addScaledVector(SUN_DIR, 1.1);
  s.lookAt(s.position.clone().add(v3(0, 1, 0)));
  s.quaternion.setFromUnitVectors(v3(0, -1, 0), SUN_DIR); s.rotateY(Math.PI / 2);
  fx(s); s.renderOrder = 4; scene.add(s); shafts.push(s);
}

// ---------- characters ----------
const PS = 0.72; // puppet scale in this set (heads ~0.32 m: big Segment Zero heads that still fit the seats)
const mk = (o, s = PS) => makePuppet({ ...o, scale: s });
const seated = (p, row, seatIdx, zc) => { p.group.position.set(row.x - 0.03, 0.47 - 0.36 * PS, zc); p.group.rotation.y = -Math.PI / 2; p.sit(true); scene.add(p.group); fxTracker.collectFrom(p.group); return p; };
const pax = seated(mk({ costume: 'hoodie', shirt: '#F6B821', hair: 'spiky', hairColor: '#3a2416' }), row0, 1, 0.84);
const eng = mk({ costume: 'engineer', shirt: '#e2552f', accent: '#ffffff', hat: 'hardhat' }, 0.85);
eng.group.position.set(0.14, 0, 0.42); eng.group.rotation.y = -Math.PI / 2 + 0.35; scene.add(eng.group); fxTracker.collectFrom(eng.group);
const EXTRAS = [
  [1, 0.38, { costume: 'shirt', shirt: '#6fa8dc', hair: 'short', hairColor: '#1d1410', glasses: true }],
  [1, 0.84, { costume: 'vest', shirt: '#7a4a2a', hair: 'bald', moustache: true, hairColor: '#5a4030' }],
  [-1, 1.3, { costume: 'shirt', shirt: '#d8392d', hair: 'bun', hairColor: '#5a2e1a' }],
  [2, 0.38, { costume: 'hoodie', shirt: '#4fa36a', hair: 'swept', hairColor: '#c8902a' }],
  [-2, 0.84, { costume: 'labcoat', shirt: '#f2f2f2', hair: 'short', hairColor: '#7a7a7a', glasses: true }],
  [-1, 0.38, { costume: 'shirt', shirt: '#9b6bc4', hair: 'short', hairColor: '#2a1a14' }],
  [0, 2.54, { costume: 'vest', shirt: '#2d3a5a', hair: 'swept', hairColor: '#1d1410' }],
  [1, 3.0, { costume: 'shirt', shirt: '#f0a35e', hair: 'bun', hairColor: '#2a1a14' }],
  [-1, 2.54, { costume: 'hoodie', shirt: '#5c6f86', hair: 'spiky', hairColor: '#1d1410' }],
  [3, 0.84, { costume: 'shirt', shirt: '#e8d36a', hair: 'short', hairColor: '#3a2416' }],
  [-3, 1.3, { costume: 'vest', shirt: '#486a4a', hair: 'bald', hairColor: '#333' }],
  [2, 2.54, { costume: 'shirt', shirt: '#c45a7a', hair: 'swept', hairColor: '#6a3a1a' }],
].map(([k, z, o], i) => { const p = seated(mk(o), cab.seats.find(r => r.k === k), 0, z); p.userData = { k, z, ph: i * 1.7 }; p.k = k; return p; });
const attendant = mk({ costume: 'attendant', shirt: '#22406e', accent: '#F6B821', hair: 'bun', hairColor: '#2a1a14', hat: 'attendant' });
attendant.group.position.set(-2.6, 0, 1.92); attendant.group.rotation.y = Math.PI / 2; scene.add(attendant.group); fxTracker.collectFrom(attendant.group);

// drill (origin at the bit tip, body toward +z)
const drill = new THREE.Group();
{ const yellow = new THREE.MeshStandardMaterial({ color: '#f6b821', roughness: 0.55 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2f3a', roughness: 0.4, metalness: 0.5 });
  const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 8), new THREE.MeshStandardMaterial({ color: '#d7dde3', metalness: 0.9, roughness: 0.25 })); bit.rotation.x = Math.PI / 2; bit.position.z = 0.045;
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.03, 14), dark); chuck.rotation.x = Math.PI / 2; chuck.position.z = 0.105;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.11), yellow); body.position.z = 0.175;
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.053, 0.063, 0.118), ink); hl.position.z = 0.175;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.075, 0.035), dark); handle.position.set(0, -0.058, 0.19);
  drill.add(bit, chuck, body, hl, handle); drill.traverse(o => { if (o.isMesh && o !== hl) o.castShadow = true; }); scene.add(drill); }
const SPARKS = []; { const r = mulberry32(21); for (let i = 0; i < 18; i++) { const s = sprite(GLOW_Y, 0.03); s.userData.dir = v3((r() - 0.5) * 1.4, (r() - 0.1) * 1.2, 0.6 + r() * 0.9).normalize(); s.userData.ph = r(); s.renderOrder = 8; scene.add(s); SPARKS.push(s); } }
const toolbox = new THREE.Group(); { const tb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.16), new THREE.MeshStandardMaterial({ color: '#c8302a', roughness: 0.6 })); tb.position.y = 0.07; const hd = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#222' })); hd.position.y = 0.14; toolbox.add(tb, hd); toolbox.traverse(o => { if (o.isMesh) o.castShadow = true; }); toolbox.position.set(0.35, 0, 0.55); scene.add(toolbox); }

// the dots (breather holes) seen from the cabin: one per window, the hero one at bay 0
const HOLE0 = v3(0, HOLE_Y, Z.inner[1] + 0.003);
const dots = cab.bays.map(b => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 20), new THREE.MeshBasicMaterial({ color: '#0d0906' })); d.position.set(b.x, HOLE_Y, Z.middle[1] + 0.001); d.renderOrder = 5; fx(d); scene.add(d); const g = sprite(RING_Y, 0.06); g.position.set(b.x, HOLE_Y, Z.middle[1] + 0.004); g.renderOrder = 6; scene.add(g); return { d, g, k: b.k }; });
// fog on the hero window (inner face) for the moisture beat
const fogTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = 'rgba(236,242,247,0.85)'; g.fillRect(0, 0, w, h); const r = mulberry32(3); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 16, 0, 7); g.fill(); } });
const fogPane = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); fogPane.position.set(0, WIN.y, Z.middle[1] + 0.004); fx(fogPane); fogPane.renderOrder = 4; scene.add(fogPane);
// chip packet on the tray table in front of the passenger
const trayT = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.36), new THREE.MeshStandardMaterial({ color: '#8a8f97', roughness: 0.5 })); trayT.position.set(-0.36, 0.7, 0.84); trayT.castShadow = trayT.receiveShadow = true; scene.add(trayT);
const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })); cup.position.set(-0.42, 0.75, 0.66); cup.scale.setScalar(0.8); cup.castShadow = true; scene.add(cup);
const packet = new THREE.Group(); packet.position.set(-0.38, 0.79, 0.8); packet.rotation.set(-0.35, 0.56, 0, 'YXZ'); scene.add(packet);
{ const pm = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8392d'; g.fillRect(0, 0, w, h); g.fillStyle = '#F6B821'; g.beginPath(); g.arc(w / 2, h * 0.42, 54, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = 'bold 44px Segoe UI Black, Arial Black, Arial'; g.textAlign = 'center'; g.fillText('CHIPS', w / 2, h * 0.84); g.fillStyle = '#7a2a1a'; g.font = 'bold 30px Arial'; g.fillText('☺', w / 2, h * 0.47); }), roughness: 0.35, metalness: 0.2 });
  // pillow-shaped chip bag: a thin box whose faces bulge in the middle (z scale inflates it)
  const bg = new THREE.BoxGeometry(0.16, 0.2, 0.02, 16, 20, 2), pa = bg.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) / 0.08, y = pa.getY(i) / 0.1, z = pa.getZ(i); const f = Math.pow(Math.max(0, Math.cos(x * Math.PI / 2)), 0.5) * Math.pow(Math.max(0, Math.cos(y * Math.PI / 2)), 0.35); pa.setZ(i, Math.sign(z) * (0.002 + 0.016 * f)); }
  bg.computeVertexNormals();
  const body = new THREE.Mesh(bg, pm); body.castShadow = true;
  const cm = new THREE.MeshStandardMaterial({ color: '#b82e24', roughness: 0.45 });
  const cT = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.018, 0.012), cm), cB = cT.clone();
  packet.add(body, cT, cB); packet.userData = { body, cT, cB }; }
// arrows (cabin air pushing out on the windows)
const arrowMat = new THREE.MeshStandardMaterial({ color: '#F6B821', roughness: 0.45, emissive: '#7a5200', emissiveIntensity: 0.4 });
const mkArrow = (len = 0.14) => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 10), arrowMat); sh.rotation.x = Math.PI / 2; sh.position.z = len / 2; const tp = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.045, 14), arrowMat); tp.rotation.x = -Math.PI / 2; tp.position.z = -0.012; g.add(sh, tp); return g; };
const pushArrows = []; for (const b of cab.bays) if (b.k >= -2 && b.k <= 2) { const a = mkArrow(); a.position.set(b.x, WIN.y, 0.18); scene.add(a); pushArrows.push(a); }
// cabin air molecules (happy) + cold ones outside
const cabinAir = [], coldOut = [];
{ const r = mulberry32(5); for (let i = 0; i < 70; i++) { const s = sprite(BALL.happy(), 0.05); s.userData = { base: v3(-2.6 + r() * 5.2, 0.7 + r() * 1.0, 0.12 + r() * 1.6), ph: r() * 6.28 }; s.renderOrder = 5; scene.add(s); cabinAir.push(s); }
  for (let i = 0; i < 22; i++) { const s = sprite(BALL.cold(), 0.06); s.userData = { base: v3(-1.2 + r() * 2.8, 0.55 + r() * 0.95, -0.32 - r() * 0.9), ph: r() * 6.28 }; s.renderOrder = 5; scene.add(s); coldOut.push(s); } }
// in-gap molecules for the cutaway (x > 0 half of bay 0)
const GAP1 = [Z.outer[1], Z.middle[0]], GAP2 = [Z.middle[1], Z.inner[0]];
const g1z = (GAP1[0] + GAP1[1]) / 2, g2z = (GAP2[0] + GAP2[1]) / 2;
const trapped = [], flow = [], drops = [];
{ const r = mulberry32(8); for (let i = 0; i < 9; i++) { const s = sprite(BALL.angry(), 0.024); s.userData = { y: WIN.y - 0.16 + i * 0.04, x: 0.02 + r() * 0.1, ph: r() * 6 }; s.renderOrder = 9; scene.add(s); trapped.push(s); }
  for (let i = 0; i < 12; i++) { const s = sprite(BALL.happy(), 0.022); s.renderOrder = 9; scene.add(s); flow.push(s); }
  for (let i = 0; i < 8; i++) { const s = sprite(BALL.drop(), 0.022); s.renderOrder = 9; scene.add(s); drops.push(s); } }
const holeRing = sprite(RING_Y, 0.07); holeRing.position.set(0.004, HOLE_Y, (Z.middle[0] + Z.middle[1]) / 2); holeRing.renderOrder = 10; scene.add(holeRing);
const holeFlash = sprite(GLOW_W, 0.16); holeFlash.position.copy(holeRing.position); holeFlash.renderOrder = 10; scene.add(holeFlash);
// crack across the outer pane's cut face
const crackTex = canvasTex(64, 512, (g, w, h) => { g.lineCap = 'round'; g.lineJoin = 'round'; const pts = []; for (let i = 0; i <= 14; i++) pts.push([w / 2 + (i % 2 ? 12 : -12) * (0.6 + 0.4 * Math.sin(i * 2.1)), 14 + i * (h - 28) / 14]); for (const [c, lw] of [[INK, 12], ['#fff6d8', 4]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } });
const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.4), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, toneMapped: false })); crack.rotation.y = -Math.PI / 2; crack.position.set(-0.002, WIN.y + 0.02, (Z.outer[0] + Z.outer[1]) / 2); fx(crack); crack.renderOrder = 11; scene.add(crack);
const scrTex = canvasTex(256, 256, g => { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round'; for (const [x1, y1, x2, y2] of [[20, 60, 200, 110], [30, 120, 230, 150], [60, 190, 220, 215], [24, 30, 150, 60]]) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } });
const scratches = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshBasicMaterial({ map: scrTex, transparent: true, depthWrite: false, toneMapped: false })); scratches.position.set(0.07, WIN.y + 0.03, Z.inner[1] + 0.002); fx(scratches); scratches.renderOrder = 10; scene.add(scratches);
const loadArrows = []; for (const y of [-0.12, 0.0, 0.12]) { const a = mkArrow(0.07); a.scale.setScalar(0.8); a.position.set(0.05, WIN.y + y, Z.outer[1] + 0.07); scene.add(a); loadArrows.push(a); }

// ===================================================================================
// SET 3 · the airliner outside, golden hour (P3)
// ===================================================================================
const P3 = v3(0, 0, -300);
skyDome(P3, 60);
const plane = new THREE.Group(); plane.position.copy(P3); scene.add(plane);
{ const white = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.45 }), yel = new THREE.MeshStandardMaterial({ color: '#F6B821', roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: '#2a3140', roughness: 0.35 }), belly = new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.5 });
  const prof = [[0, -3.4], [0.22, -3.3], [0.38, -3.05], [0.45, -2.6], [0.46, 2.0], [0.42, 2.6], [0.3, 3.1], [0.12, 3.35], [0, 3.4]].map(([r, y]) => new THREE.Vector2(r, y));
  const fus = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), white); fus.rotation.z = Math.PI / 2; fus.castShadow = true; plane.add(fus);
  const cheat = new THREE.Mesh(new THREE.CylinderGeometry(0.455, 0.455, 4.4, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76), belly); cheat.rotation.z = Math.PI / 2; cheat.position.x = -0.3; plane.add(cheat);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.462, 0.462, 5.0, 40, 1, true, Math.PI * 1.43, Math.PI * 0.06), yel); stripe.rotation.z = Math.PI / 2; plane.add(stripe);
  for (let i = 0; i < 26; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.02, 1, 1, 1), dark); w.position.set(2.1 - i * 0.16, 0.1, 0.452); plane.add(w); }
  const cock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.5), dark); cock.position.set(-3.05, 0.2, 0); cock.rotation.z = 0.5; plane.add(cock);
  const wS = new THREE.Shape(); wS.moveTo(-0.7, 0); wS.lineTo(0.6, 0); wS.lineTo(1.6, 3.4); wS.lineTo(1.15, 3.4); wS.closePath();
  for (const sgn of [1, -1]) { const wm = new THREE.Mesh(new THREE.ExtrudeGeometry(wS, { depth: 0.06, bevelEnabled: false }), white); wm.rotation.x = sgn * Math.PI / 2; wm.position.set(-0.1, -0.25, sgn * 0.3); wm.castShadow = true; plane.add(wm);
    const en = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.6, 24), white); en.rotation.z = Math.PI / 2; en.position.set(-0.25, -0.45, sgn * 1.35); plane.add(en);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.025, 8, 24), dark); lip.rotation.y = Math.PI / 2; lip.position.set(-0.55, -0.45, sgn * 1.35); plane.add(lip); }
  const fS = new THREE.Shape(); fS.moveTo(0, 0); fS.lineTo(0.95, 0); fS.lineTo(1.25, 1.25); fS.lineTo(0.85, 1.25); fS.closePath();
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(fS, { depth: 0.05, bevelEnabled: false }), yel); fin.position.set(2.1, 0.3, -0.025); plane.add(fin);
  const tS = new THREE.Shape(); tS.moveTo(0, 0); tS.lineTo(0.5, 0); tS.lineTo(0.85, 1.1); tS.lineTo(0.6, 1.1); tS.closePath();
  for (const sgn of [1, -1]) { const tp = new THREE.Mesh(new THREE.ExtrudeGeometry(tS, { depth: 0.04, bevelEnabled: false }), white); tp.rotation.x = sgn * Math.PI / 2; tp.position.set(2.5, 0.12, sgn * 0.1); plane.add(tp); }
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g, w) => { g.fillStyle = '#111A24'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#F6B821'; g.font = 'bold 72px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 64, 68); }) })); logo.position.set(2.85, 0.85, 0.03); plane.add(logo);
}
const extClouds = []; { const r = mulberry32(41); for (let i = 0; i < 40; i++) { const c = sprite(GLOW_W, 2.5 + r() * 4, { opacity: 0.8 }); c.scale.y *= 0.4; c.position.set(P3.x - 12 + r() * 24, P3.y - 2 - r() * 2.5, P3.z - 6 + r() * 10); scene.add(c); extClouds.push(c); } }
const extSun = sprite(GLOW_Y, 9, { opacity: 0.9 }); extSun.position.set(P3.x + 9, P3.y + 1.0, P3.z - 25); scene.add(extSun);
const extCold = []; for (let i = 0; i < 9; i++) { const s = sprite(BALL.cold(), 0.14); s.userData = { ph: i * 1.3, bx: -1.4 + (i % 5) * 0.6, by: 0.62 + Math.floor(i / 5) * 0.3 }; scene.add(s); extCold.push(s); }
const extLight = new THREE.DirectionalLight('#ffc48a', 1.8); extLight.position.set(P3.x + 6, P3.y + 3, P3.z + 4); extLight.target.position.copy(P3); scene.add(extLight, extLight.target);

// ===================================================================================
// camera: shots + Segment Zero moves (frame counts at 30 fps from research/05a, 05b)
// ===================================================================================
const S = (pos, tgt, fov = 36, o = {}) => ({ pos, tgt, fov, ...o });
const E = (x, y, z) => v3(P3.x + x, P3.y + y, P3.z + z);
const SH = {
  hook: S(v3(-1.0, 1.32, 1.95), v3(0.0, 0.86, 0.3), 46, { move: 'open' }),
  hookPunch: S(v3(-1.0, 1.32, 1.95), v3(0.0, 0.86, 0.3), 46, { move: 'punch', to: S(v3(-0.32, 0.98, 0.5), v3(0.0, 0.86, 0.02), 34) }),
  dot: S(v3(-0.2, 0.86, 0.62), v3(0.0, 0.78, -0.1), 30, { move: 'push', rate: 0.06 }),
  rowDots: S(v3(-0.85, 1.08, 0.2), v3(3.0, 0.92, 0.0), 40, { move: 'truck', dir: v3(0.12, 0, 0) }),
  ext1: S(E(-3.6, 1.0, 6.6), E(0.2, 0.05, 0), 34, { move: 'truck', dir: v3(0.45, 0.05, 0) }),
  ext2: S(E(0.7, 0.3, 1.7), E(0.15, 0.12, 0.45), 40, { move: 'push', rate: 0.06 }),
  aisle: S(v3(-3.3, 1.5, 1.95), v3(1.5, 1.0, 0.9), 44, { move: 'push', rate: 0.05 }),
  pushWin: S(v3(-0.75, 1.05, 1.05), v3(0.2, 1.0, 0.0), 38, { move: 'orbit', rate: 0.05 }),
  cutWide: S(v3(-1.1, 1.12, -0.38), v3(0.0, 1.0, -0.1), 38, { move: 'push', rate: 0.04 }),
  outerC: S(v3(-1.12, 1.06, -0.36), v3(0.0, 1.0, -0.14), 32, { move: 'push', rate: 0.05 }),
  midC: S(v3(-1.12, 1.05, -0.26), v3(0.0, 1.0, -0.1), 32, { move: 'push', rate: 0.05 }),
  innC: S(v3(-1.12, 1.04, -0.12), v3(0.0, 1.0, -0.06), 32, { move: 'push', rate: 0.05 }),
  trap: S(v3(-1.1, 1.05, -0.3), v3(0.0, 1.0, -0.12), 32, { move: 'push', rate: 0.05 }),
  packet: S(v3(0.0, 1.1, 1.38), v3(-0.38, 0.8, 0.78), 36, { move: 'push', rate: 0.05 }),
  hole: S(v3(-1.0, 0.95, -0.28), v3(0.0, HOLE_Y + 0.04, -0.11), 32, { move: 'punch', to: S(v3(-0.55, HOLE_Y + 0.05, -0.2), v3(0.0, HOLE_Y + 0.02, -0.11), 30) }),
  flowC: S(v3(-1.12, 0.98, -0.24), v3(0.0, 0.94, -0.08), 34, { move: 'push', rate: 0.04 }),
  loadC: S(v3(-1.1, 1.1, -0.45), v3(0.0, 1.0, -0.12), 34, { move: 'orbit', rate: -0.04 }),
  crackC: S(v3(-1.0, 1.05, -0.36), v3(0.0, 1.0, -0.13), 32, { move: 'push', rate: 0.06 }),
  dropC: S(v3(-1.05, 0.95, -0.24), v3(0.0, 0.92, -0.08), 32, { move: 'push', rate: 0.05 }),
  clear: S(v3(-0.3, 1.02, 0.55), v3(0.0, 0.98, -0.05), 34, { move: 'push', rate: 0.05 }),
  find: S(v3(0.55, 1.38, 1.9), v3(-0.05, 0.88, 0.1), 36, { move: 'push', rate: 0.05 }),
  flaw: S(v3(-0.2, 0.86, 0.6), v3(0.0, 0.78, -0.1), 30, { move: 'push', rate: 0.05 }),
  end: S(v3(-1.0, 1.32, 1.95), v3(0.0, 0.86, 0.3), 46, { move: 'none' }),
};
// [start, shot, transition into it, transition frames]   (fly = in-set fly-to; whip = blur whip; cut = hard cut; flash = glint white flash)
const KEYS = [
  [0, SH.hook, 'cut', 0],
  [tw(1, 8) - 0.1, SH.hookPunch, 'cut', 0],
  [LINES[1][0], SH.dot, 'whip', 10],
  [tEvery - 0.15, SH.rowDots, 'fly', 18],
  [tExt, SH.ext1, 'whip', 12],
  [tw(3, 4), SH.ext2, 'fly', 18],
  [tIn, SH.aisle, 'whip', 12],
  [tPush - 0.1, SH.pushWin, 'whip', 10],
  [tCut, SH.cutWide, 'flash', 0],
  [tOuter - 0.1, SH.outerC, 'fly', 18],
  [tMid - 0.1, SH.midC, 'fly', 18],
  [tInn - 0.1, SH.innC, 'fly', 18],
  [tTrap - 0.05, SH.trap, 'fly', 18],
  [tPack - 0.1, SH.packet, 'whip', 10],
  [tHole - 0.05, SH.hole, 'whip', 10],
  [tFlow - 0.05, SH.flowC, 'fly', 18],
  [tLoad - 0.1, SH.loadC, 'fly', 18],
  [LINES[8][0], SH.crackC, 'fly', 18],
  [LINES[9][0], SH.dropC, 'fly', 18],
  [tClear - 0.1, SH.clear, 'whip', 10],
  [LINES[10][0], SH.find, 'whip', 10],
  [tFlaw - 0.05, SH.flaw, 'whip', 10],
  [tDrill - 0.1, SH.end, 'cut', 0],
];
const FLASHES = [[tCut, 'glint']];
const flyCurve = s => (s < 0.72 ? 0.62 * Math.pow(s / 0.72, 2.2) : 0.62 + 0.38 * (1 - Math.pow(1 - (s - 0.72) / 0.28, 2)));
function moveState(c, u, dur) {
  let pos = c.pos.clone(), tgt = c.tgt.clone(), fov = c.fov;
  const off = pos.clone().sub(tgt);
  if (c.move === 'open') { const f = u * FPS; const k = f < 33 ? 0.02 * (f - f * f / 66) : 0.02 * 16.5 + (u - 1.1) * 0.015; off.multiplyScalar(1 / (1 + k)); pos = tgt.clone().add(off); }
  else if (c.move === 'punch') { const k = easeInOut(clamp(u * FPS / 30)); pos.lerp(c.to.pos, k); tgt.lerp(c.to.tgt, k); fov = lerp(fov, c.to.fov, k); const drift = Math.max(0, u - 1) * 0.02; pos.lerp(tgt, drift); }
  else if (c.move === 'push') { const k = (c.rate || 0.05) * u; off.multiplyScalar(1 / (1 + k)); pos = tgt.clone().add(off); }
  else if (c.move === 'truck') { pos.addScaledVector(c.dir, u); tgt.addScaledVector(c.dir, u); }
  else if (c.move === 'orbit') { off.applyAxisAngle(v3(0, 1, 0), (c.rate || 0.05) * u); off.multiplyScalar(1 / (1 + 0.03 * u)); pos = tgt.clone().add(off); }
  return { pos, tgt, fov };
}
function keyIndex(t) { let i = 0; while (i + 1 < KEYS.length && t >= KEYS[i + 1][0]) i++; return i; }
const WHIP_YAW = 0.55;
function camAt(t) {
  const i = keyIndex(t);
  const [t0, c, tr, nf] = KEYS[i];
  const t1 = i + 1 < KEYS.length ? KEYS[i + 1][0] : DURATION;
  let cur = moveState(c, t - t0, t1 - t0), whip = 0;
  if (tr === 'fly' && i > 0 && t - t0 < nf * F) {
    const [pt0, pc] = KEYS[i - 1]; const prev = moveState(pc, t - pt0, t0 - pt0);
    const k = flyCurve((t - t0) / (nf * F));
    cur = { pos: prev.pos.lerp(cur.pos, k), tgt: prev.tgt.lerp(cur.tgt, k), fov: lerp(prev.fov, cur.fov, k) };
  }
  if (tr === 'whip' && t - t0 < (nf / 2) * F) whip = (1 - easeOut((t - t0) / ((nf / 2) * F)));           // arriving: decaying from the opposite side
  if (i + 1 < KEYS.length && KEYS[i + 1][2] === 'whip') { const n2 = KEYS[i + 1][3] / 2 * F; if (t > t1 - n2) whip = -easeIn((t - (t1 - n2)) / n2); } // leaving
  if (whip) { const d = cur.tgt.clone().sub(cur.pos); d.applyAxisAngle(v3(0, 1, 0), whip * WHIP_YAW); cur.tgt = cur.pos.clone().add(d); }
  return { ...cur, whip };
}
function applyCam(c) { camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.tgt); camera.updateMatrixWorld(); }
const screenOf = world => { const p = world.clone().project(camera); return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z }; };

// ---------- composer ----------
const { composer, bokeh, outline, mblur, bloom } = setupComposer({ renderer, scene, camera, width: W, height: H, fxTracker, bokeh: { aperture: 0.006, maxblur: 0.009 }, bloom: { strength: 0.28, radius: 0.55, threshold: 0.97 } });
outline.enabled = false;

// ---------- HUD ----------
const $ = id => document.getElementById(id);
const capEl = $('capWord'), subEl = $('sub'), whiteEl = $('white');
const subBtn = subEl.querySelector('.btn');
const tagEls = [0, 1, 2, 3].map(i => { const el = $('tg' + i); return { el, tx: el.querySelector('.tx'), dot: el.querySelector('.dot') }; });
function setCaption(t) {
  let cur = null; for (const c of CAPS) if (t >= c.t - F) cur = c;
  const hide = whiteEl.style.opacity > 0.5;
  if (!cur || hide) { capEl.textContent = ''; return; }
  if (capEl.textContent !== cur.text) { capEl.textContent = cur.text; capEl.style.fontSize = ''; const w = capEl.offsetWidth; if (w > 780) capEl.style.fontSize = `${82 * 780 / w}px`; }
  const f = (t - (cur.t - F)) / F; capEl.style.transform = `scale(${f < 1 ? 1.12 : f < 2 ? 1.04 : 1})`;
}
const Y = '#f6b821', RD = '#e5483c', CY = '#4fd0ff', GR = '#4fd08a';
const MIDX = 0.0;
// [from, to, text, colour, icon, anchor (world) or [x,y], dx, dy]
const TAGS = [
  [tw(1, 8), LINES[1][0] - 0.05, 'ON PURPOSE', RD, '!', [540, 560]],
  [tDot, tEvery - 0.2, 'THE DOT', Y, '●', HOLE0, 0, -200],
  [tw(3, 4), tIn - 0.1, '−50°C · THIN AIR', CY, '❄', [540, 560]],
  [tIn + 0.2, tPush - 0.15, 'COMFY CABIN', Y, '☺', [540, 560]],
  [tPush + 0.1, tCut - 0.1, 'PUSHING OUT', RD, '➜', [540, 600]],
  [tThree, tOuter - 0.12, '3 PANES', CY, '3', [540, 560]],
  [tOuter, tMid - 0.12, 'OUTER · TAKES THE PUSH', Y, '1', v3(MIDX, WIN.y + 0.26, (Z.outer[0] + Z.outer[1]) / 2), 0, -60],
  [tMid, tInn - 0.12, 'MIDDLE · BACKUP', GR, '2', v3(MIDX, WIN.y + 0.25, (Z.middle[0] + Z.middle[1]) / 2), 0, -60],
  [tInn, tTrap - 0.1, 'INNER · SCRATCH GUARD', CY, '3', v3(MIDX, WIN.y + 0.25, Z.inner[1]), 0, -60],
  [tTrap + 0.1, tPack - 0.15, 'TRAPPED AIR', RD, '!', v3(MIDX, WIN.y + 0.2, g1z), 0, -60],
  [tPack + 0.25, tHole - 0.1, 'CHIP PACKET', Y, '☹', [540, 560]],
  [tHole + 0.05, tFlow - 0.1, 'THE HOLE', Y, '●', v3(MIDX, HOLE_Y, (Z.middle[0] + Z.middle[1]) / 2), 0, -230],
  [tFlow + 0.15, tLoad - 0.12, 'AIR FLOWS THROUGH', CY, '➜', [540, 560]],
  [tLoad, tBk - 0.05, 'OUTER · CARRIES THE LOAD', Y, '1', [540, 560]],
  [tBk, LINES[8][0] - 0.05, 'BACKUP · STAYS FRESH', GR, '2', [540, 640]],
  [tCrack + 0.1, tBkW - 0.1, 'OUTER GIVES OUT', RD, '✕', [540, 560]],
  [tBkW, LINES[9][0] - 0.05, 'BACKUP HOLDS', GR, '✓', [540, 640]],
  [tDrop, tClear - 0.15, 'MOISTURE OUT', CY, '💧', [540, 560]],
  [tClear + 0.05, LINES[10][0] - 0.05, 'NO FOG', GR, '✓', [540, 560]],
  [tFlaw + 0.1, tDrill - 0.15, 'NOT A FLAW', GR, '✓', [540, 560]],
];
function updateTags(t) {
  const act = TAGS.filter(a => t >= a[0] && t < a[1]).slice(0, 4);
  tagEls.forEach((te, i) => {
    const a = act[i];
    if (!a) { te.el.style.opacity = 0; return; }
    const [t0, , text, col, icon, anc, dx = 0, dy = 0] = a;
    if (te.tx.textContent !== text) { te.tx.textContent = text; te.dot.textContent = icon; }
    te.dot.style.background = col; te.dot.style.boxShadow = `0 0 16px ${col}`;
    let x, y;
    if (Array.isArray(anc)) { x = anc[0]; y = anc[1]; } else { const s = screenOf(anc); x = s.x + dx; y = s.y + dy; }
    const hw = te.el.offsetWidth * 0.55;
    x = clamp(x, 54 + hw, 1026 - hw); y = clamp(y, 400, 1200);
    te.el.style.left = x + 'px'; te.el.style.top = y + 'px'; te.el.style.opacity = 1;
    te.el.style.transform = `translate(-50%,-50%) scale(${chipPop(t, t0)})`;
  });
}
function setSubscribe(t) {
  const t0 = DURATION - 1.4, on = t >= t0; subEl.style.opacity = on ? 1 : 0; if (!on) return;
  const press = t >= DURATION - 0.6 && t < DURATION - 0.45 ? 0.92 : 1;
  subEl.style.transform = `translate(-50%,-50%) scale(${chipPop(t, t0) * press})`;
}
function setFlash(t) {
  let o = 0;
  for (const [f] of FLASHES) { if (t >= f - 3 * F && t < f) o = Math.max(o, (t - (f - 3 * F)) / (3 * F)); if (t >= f && t < f + 5 * F) o = Math.max(o, 1 - (t - f) / (5 * F)); }
  whiteEl.style.opacity = o * 0.95;
}

// ---------- helpers ----------
function aim(p, limb, target) { p.group.updateMatrixWorld(true); const loc = p.inner.worldToLocal(target.clone()).sub(limb.position); limb.quaternion.setFromUnitVectors(v3(0, -1, 0), loc.normalize()); }
const _hq = new THREE.Quaternion(), _hp = new THREE.Vector3(), _hd = new THREE.Vector3();
// Segment Zero heads are flat discs that keep their face to the camera: yaw the head toward the lens (plus an acting offset)
function faceCam(p, extra = 0, max = 1.1) {
  p.head.rotation.y = 0; p.group.updateMatrixWorld(true);
  p.head.getWorldPosition(_hp); _hd.copy(camera.position).sub(_hp);
  p.inner.getWorldQuaternion(_hq); _hd.applyQuaternion(_hq.invert());
  p.head.rotation.y = clamp(Math.atan2(_hd.x, _hd.z) + extra, -max, max);
}
const setMap = (s, m) => { if (s.material.map !== m) { s.material.map = m; s.material.needsUpdate = true; } };
const inCut = t => t >= tCut && t < tPack - 0.1 || (t >= tHole - 0.05 && t < tClear - 0.1);
const paneSets = side => bay0.panes[side];
let paneGlow = 0;
const tintPane = (m, base, op) => { m.material.color.set(base); m.material.opacity = op; m.material.emissive.set(base); m.material.emissiveIntensity = paneGlow; };

// ---------- world update ----------
const _w = v3(0, 0, 0);
function updateWorld(t) {
  const cut = inCut(t);
  orderPanes(cab, camera.position.z);
  // cutaway: hide the forward half of bay 0, all of bay -1 and row -1 so the camera can stand in front of the cut face
  bay0.halves['-1'].visible = !cut;
  bayM1.halves['-1'].visible = bayM1.halves['1'].visible = !cut; bayM1.shade.visible = !cut;
  for (const s of rowM1.seats) s.visible = !cut;
  for (const p of EXTRAS) p.group.visible = !(cut && p.k === -1) && !(cut && p.k === -2 && p.userData.z < 1);
  dots.forEach(d => { if (d.k === -1) { d.d.visible = d.g.visible = !cut; } });
  shafts.forEach((s, i) => { s.visible = !cut || cab.bays[i].k > 0; s.material.opacity = 0.38 + 0.06 * Math.sin(t * 0.7 + i); });
  trayT.visible = cup.visible = packet.visible = t >= tPack - 0.6 && t < tHole + 0.1;

  // ===== engineer + drill (hook and loop end) =====
  const tl = t < 3 ? t + 0.45 : t > DURATION - 1.5 ? 0.45 - (DURATION - t) : -9;
  const engOn = t < LINES[1][0] + 0.2 || t > tDrill - 0.2;
  eng.group.visible = engOn; toolbox.visible = engOn;
  const approach = easeOut(seg(tl, 0, 0.5)), retract = seg(tl, 1.15, 1.7);
  const tipZ = lerp(lerp(0.12, Z.inner[1], approach), 0.16, retract);
  const jit = tl > 0.45 && tl < 1.15 ? Math.sin(t * 90) * 0.0012 : 0;
  drill.position.set(HOLE0.x + jit, HOLE_Y + jit, tipZ); drill.visible = engOn && tl > -5;
  aim(eng, eng.armL, drill.localToWorld(v3(0, -0.07, 0.19))); aim(eng, eng.armR, drill.localToWorld(v3(0.02, 0.0, 0.16)));
  faceCam(eng, 0, 1.0); eng.setFace(tl > 0.9 && tl < 1.7 ? 'smug' : 'neutral');
  SPARKS.forEach(s => { const on = engOn && tl > 0.3 && tl < 1.2; s.visible = on; if (!on) return; const a = (((tl - 0.3) * 2.6 + s.userData.ph) % 1 + 1) % 1; s.position.set(HOLE0.x, HOLE_Y, Z.inner[1] + 0.01).addScaledVector(s.userData.dir, a * 0.12).add(v3(0, -a * a * 0.06, 0)); s.material.opacity = (1 - a); s.scale.setScalar(0.014 + 0.026 * (1 - a)); });

  // ===== dots =====
  const dotOn = t > 0.95 && t < DURATION - 0.5;
  dots.forEach((d, i) => {
    const hero = d.k === 0;
    d.d.visible = (hero ? dotOn : t > tEvery - 0.3) && !(cut && d.k === -1);
    const seq = t >= tEvery - 0.2 && t < tExt ? seg(t, tEvery + (Math.abs(d.k) * 0.08) - 0.2, tEvery + Math.abs(d.k) * 0.08) : 0;
    d.g.visible = (hero ? dotOn && (t < tExt || (t > tFind - 0.3 && t < tDrill + 0.5)) && !cut : seq > 0) && !(cut && d.k === -1);
    d.g.material.opacity = hero ? 0.55 + 0.35 * Math.sin(t * 6) : seq * (0.55 + 0.3 * Math.sin(t * 6 + i));
    d.g.scale.setScalar((hero ? 0.05 : 0.07) + 0.008 * Math.sin(t * 6));
  });

  // ===== passengers =====
  const shock = t < LINES[1][0] || t > tDrill;
  faceCam(pax, t > tFind - 0.2 && t < tFlaw ? -0.35 : 0, 1.1);
  pax.head.rotation.x = t > tFind ? 0.1 : 0;
  let pf = 'shock';
  if (t >= LINES[1][0]) pf = 'neutral';
  if (t >= tPack) pf = 'worry';
  if (t >= tHole) pf = 'neutral';
  if (t >= tFind) pf = 'point';
  if (t >= tFlaw) pf = 'smile';
  if (t >= tDrill) pf = 'shock';
  if (t >= tExt && t < tCut && Math.floor(t * 0.5) % 3 === 0 && (t * 30) % 60 < 3) pf = 'blink';
  pax.setFace(pf);
  pax.arms([-0.08, -0.3], [0.08, -0.3]);
  if (t >= tPack && t < tHole) pax.arms([-0.5, -0.9], [0.5, -0.9]);
  if (t >= tFind - 0.1 && t < tFlaw - 0.1) aim(pax, pax.armL, v3(0, HOLE_Y + 0.02, 0.05));
  EXTRAS.forEach((p, i) => {
    const u = p.userData; const ph = t + u.ph;
    p.setFace(((ph * 30) % 110) < 3 ? 'blink' : (t > tIn && t < tCut ? 'smile' : (i % 3 === 0 ? 'neutral' : i % 3 === 1 ? 'smug' : 'think')));
    faceCam(p, 0.25 * Math.sin(ph * 0.4), 0.9); p.arms([-0.08, -0.35], [0.08, -0.35]);
  });
  // attendant walks down the aisle during the cabin wide
  const aw = seg(t, tIn - 0.3, tCut);
  attendant.group.position.x = lerp(-2.4, -0.6, aw); attendant.walk(t * 30 / 23 * Math.PI * 2 * (aw > 0 && aw < 1 ? 1 : 0)); attendant.setFace(t > tIn && t < tCut ? 'smile' : 'neutral'); faceCam(attendant, 0, 1.0);

  // ===== cabin air + push =====
  const airOn = t >= tIn - 0.3 && t < tCut;
  const pushing = t >= tPush - 0.2 && t < tCut;
  cabinAir.forEach(s => { const u = s.userData; s.visible = airOn; if (!airOn) return; const pull = pushing ? clamp(1 - u.base.z / 1.6) * 0.12 : 0; s.position.set(u.base.x + Math.sin(t * 0.8 + u.ph) * 0.03, u.base.y + Math.sin(t * 2 + u.ph) * 0.02, Math.max(0.06, u.base.z - pull - (pushing ? Math.abs(Math.sin(t * 3 + u.ph)) * 0.03 : 0))); setMap(s, pushing && u.base.z < 0.5 ? BALL.angry() : BALL.happy()); });
  pushArrows.forEach((a, i) => { a.visible = pushing; if (!pushing) return; const k = 0.5 + 0.5 * Math.sin(t * 7 + i); a.position.z = 0.16 + 0.05 * k; a.scale.setScalar(Math.max(0.01, chipPop(t, tPush + i * 0.08))); });
  const coldOn = (t >= tCut && t < tPack) || (t >= tHole && t < tClear);
  coldOut.forEach(s => { const u = s.userData; s.visible = coldOn; if (!coldOn) return; s.position.set(u.base.x + Math.sin(t * 40 + u.ph) * 0.003, u.base.y + Math.sin(t * 1.6 + u.ph) * 0.04, u.base.z); });

  // ===== cutaway: panes =====
  const P = [paneSets(1), paneSets(-1)];
  const holo = cut ? seg(t, tCut + 0.15, tCut + 0.15 + 8 * F) : 0;
  paneGlow = 0.55 * holo;
  const pulse = (a, b) => (t >= a && t < b ? 0.5 + 0.5 * Math.sin((t - a) * 9) : 0);
  for (const ps of P) {
    tintPane(ps.outer, '#cfe6f5', 0.07); tintPane(ps.middle, '#d6efe6', 0.06); tintPane(ps.inner, '#e8f3fb', 0.05);
    if (cut) {
      tintPane(ps.outer, new THREE.Color('#cfe6f5').lerp(new THREE.Color('#4FD0FF'), holo), lerp(0.14, 0.42, holo));
      tintPane(ps.middle, new THREE.Color('#d6efe6').lerp(new THREE.Color('#5fe0b0'), holo), lerp(0.12, 0.42, holo));
      tintPane(ps.inner, new THREE.Color('#e8f3fb').lerp(new THREE.Color('#9fdcff'), holo), lerp(0.1, 0.36, holo));
      const ko = Math.max(pulse(tOuter, tMid), t >= tLoad && t < tCrack ? 0.6 + 0.3 * Math.sin(t * 6) : 0);
      if (ko) tintPane(ps.outer, new THREE.Color('#4FD0FF').lerp(new THREE.Color('#F6B821'), ko), 0.6);
      const km = Math.max(pulse(tMid, tInn), (t >= tBk && t < tCrack) || t >= tBkW ? 0.55 : 0);
      if (km) tintPane(ps.middle, new THREE.Color('#5fe0b0').lerp(new THREE.Color('#3ad070'), km), 0.6);
      if (t >= tTrap && t < tHole) tintPane(ps.middle, new THREE.Color('#5fe0b0').lerp(new THREE.Color('#ff4f40'), 0.5 + 0.3 * Math.sin((t - tTrap) * 8)), 0.55);
      const ki = pulse(tInn, tTrap); if (ki) tintPane(ps.inner, new THREE.Color('#9fdcff').lerp(new THREE.Color('#ffffff'), ki), 0.6);
      if (t >= tCrack) tintPane(ps.outer, '#8a96a2', 0.5);
    }
    // the middle pane bulges while air is trapped
    const bulge = t >= tTrap && t < tHole ? 0.004 * (0.5 + 0.5 * Math.sin((t - tTrap) * 8)) : 0;
    ps.middle.position.z = Z.middle[0] + bulge;
  }
  crack.visible = cut && t >= tCrack; crack.scale.set(1, Math.max(0.01, seg(t, tCrack, tCrack + 0.18)), 1);
  scratches.visible = cut && t >= tInn && t < tTrap; scratches.scale.set(Math.max(0.01, seg(t, tInn + 0.2, tInn + 1.0)), 1, 1);
  holeRing.visible = cut && t >= tHole; holeRing.material.opacity = 0.6 + 0.35 * Math.sin(t * 6); holeRing.scale.setScalar(0.05 + 0.008 * Math.sin(t * 6));
  holeFlash.visible = cut && t >= tHole && t < tHole + 0.45; holeFlash.material.opacity = 0.9 * (1 - seg(t, tHole, tHole + 0.4)); holeFlash.scale.setScalar(0.06 + 0.2 * seg(t, tHole, tHole + 0.35));
  const trapOn = cut && t >= tTrap && t < tPack;
  trapped.forEach(s => { const u = s.userData; s.visible = trapOn; if (!trapOn) return; s.position.set(u.x, u.y + Math.sin(t * 6 + u.ph) * 0.01, g1z + Math.sin(t * 9 + u.ph) * 0.006); });
  // flow: cabin → under the inner pane → up the inner gap → through the hole → outer gap → up
  const PATH = [[0.03, HOLE_Y - 0.05], [g2z, HOLE_Y - 0.05], [g2z, HOLE_Y], [g1z, HOLE_Y], [g1z, WIN.y + 0.2]];
  const PL = []; let tot = 0; for (let i = 1; i < PATH.length; i++) { tot += Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); PL.push(tot); }
  const at = (d, out) => { d = clamp(d, 0, tot - 1e-6); let i = 0; while (PL[i] < d) i++; const d0 = i ? PL[i - 1] : 0, k = (d - d0) / (PL[i] - d0); const a = PATH[i], b = PATH[i + 1]; return out.set(0.04, lerp(a[1], b[1], k), lerp(a[0], b[0], k)); };
  const fOn = cut && t >= tFlow && t < LINES[9][0];
  flow.forEach((s, i) => { s.visible = fOn; if (!fOn) return; const d = (((t - tFlow) * 0.12 + i * (tot / flow.length)) % tot + tot) % tot; at(d, _w); s.position.copy(_w); s.position.x = 0.03 + Math.sin(i * 2.3) * 0.02; setMap(s, d > PL[2] ? BALL.calm() : BALL.happy()); });
  const dOn = cut && t >= tDrop - 0.3;
  drops.forEach((s, i) => { s.visible = dOn; if (!dOn) return; const q = seg(t, tDrop + i * 0.1 - 0.3, tDrop + i * 0.1 + 1.6); let z, y; const sy = WIN.y + 0.15 - (i % 4) * 0.06; if (q < 0.45) { z = g1z; y = lerp(sy, HOLE_Y, q / 0.45); } else if (q < 0.6) { z = lerp(g1z, g2z, (q - 0.45) / 0.15); y = HOLE_Y; } else { z = g2z; y = lerp(HOLE_Y, HOLE_Y - 0.06, (q - 0.6) / 0.4); } s.position.set(0.04, y, z); s.material.opacity = q >= 1 ? 0 : 1; });
  loadArrows.forEach((a, i) => { const on = cut && t >= tLoad && t < tCrack; a.visible = on; if (!on) return; a.position.z = Z.outer[1] + 0.045 + 0.015 * Math.sin(t * 8 + i); a.scale.setScalar(0.8 * Math.max(0.01, chipPop(t, tLoad + i * 0.06))); });
  // moisture: the window fogs a little, then clears as the drops leave
  fogPane.material.opacity = t >= tClear - 0.4 && t < LINES[10][0] ? 0.75 * (1 - seg(t, tClear, tClear + 1.2)) : 0;

  // ===== chip packet =====
  const inflate = seg(t, tPack, tHole - 0.25), pk = packet.userData;
  const sx = 1 + inflate * 0.22 + 0.015 * Math.sin(t * 14) * inflate, sy = 1 + inflate * 0.08, sz = 1 + inflate * 2.4;
  pk.body.scale.set(sx, sy, sz); pk.cT.position.y = 0.1 * sy; pk.cB.position.y = -0.1 * sy;

  // ===== outside =====
  plane.position.set(P3.x + Math.sin(t * 0.4) * 0.02, P3.y + Math.sin(t * 0.9) * 0.02, P3.z); plane.rotation.z = 0.02 * Math.sin(t * 0.7);
  extClouds.forEach((c, i) => { c.position.x = P3.x + ((((i - 20) * 0.6 + (t - tExt) * 1.6 + 12) % 24) + 24) % 24 - 12; });
  extCold.forEach(s => { const u = s.userData; s.position.set(P3.x + u.bx + Math.sin(t * 1.3 + u.ph) * 0.1 + Math.sin(t * 40 + u.ph) * 0.008, P3.y + u.by + Math.sin(t * 2.1 + u.ph) * 0.06, P3.z + 0.9 + (u.ph % 1) * 0.3); });
  cloudSea.forEach((c, i) => { c.position.x = ((((i * 0.47) * 1.0 + 14 + t * 0.5) % 28) + 28) % 28 - 14; });
}

// ---------- render ----------
function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  const cPrev = camAt(Math.max(0, t - F)), c = camAt(t);
  applyCam(cPrev); const centre = c.tgt.clone().project(camera); applyCam(c);
  const vel = new THREE.Vector2(centre.x * 0.5, centre.y * 0.5);
  const cap = c.whip ? 0.22 : 0.08; if (vel.length() > cap) vel.setLength(cap);
  if (Math.abs(c.whip) < 0.02 && vel.length() > 0.05 && c.pos.distanceTo(cPrev.pos) > 2) vel.set(0, 0); // hard cut: no smear
  mblur.uniforms.uVel.value.copy(vel.length() < 0.0025 ? vel.set(0, 0) : vel);
  const fd = c.pos.distanceTo(c.tgt); bokeh.uniforms.focus.value = fd; bokeh.uniforms.aperture.value = 0.006 * clamp(fd / 2.0, 0.08, 1);
  updateWorld(t);
  updateTags(t); setFlash(t); setCaption(t); setSubscribe(t);
  composer.render();
}

window.renderAt = renderAt;
window.DURATION = DURATION; window.FPS = FPS; window.gpuInfo = gpuInfo;
window.ANCHORS = { tDot, tEvery, tExt, tIn, tPush, tCut, tThree, tOuter, tMid, tInn, tTrap, tPack, tHole, tFlow, tLoad, tBk, tCrack, tBkW, tDrop, tClear, tFind, tFlaw, tDrill };
renderer.compile(scene, camera);
renderAt(0);
window.__dbg = { camera, scene, SH, KEYS, camAt, applyCam, composer, updateWorld };
window.sceneReady = true;
