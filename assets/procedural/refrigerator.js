// Hermetic reciprocating compressor + single-door direct-cool refrigerator with opaque cutaway panels.
import * as THREE from 'three';
import { v3, mulberry32, cached, canvasTex, normalFromHeight, heightFromCanvas, TEX, weather, MAT, shadowAll, box, lathe, at, tube } from '/engine/materials.js';
import { makeCurdTray } from './curd-tray.js';

function labelTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e25b17'; g.fillRect(0, 0, w, 58);
    g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.fillText('HERMETIC COMPRESSOR', 18, 43);
    g.fillStyle = '#222'; g.font = 'bold 34px Arial'; g.fillText('R600a   220-240V ~ 50Hz', 18, 110);
    g.font = '28px Arial'; g.fillText('LBP   1/6 HP   1.0 A', 18, 152);
    g.fillStyle = '#111'; for (let x = 18; x < 320; x += 6) g.fillRect(x, 178, (x * 7) % 3 + 1, 54);
    g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(360, 178, 120, 54); g.font = 'bold 30px Arial'; g.fillText('CE', 392, 216);
  });
}

export function makeCompressor() {
  const g = new THREE.Group();
  const shellMat = weather(new THREE.MeshStandardMaterial({ color: '#1d2024', roughness: 0.6, metalness: 0.3, normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.4, 0.4) }), { mottle: 0.1, grime: 0.15, grimeH: 0.1 });
  const shell = new THREE.Group(); shell.position.y = 0.035; g.add(shell);
  const R = 0.105;
  const lower = lathe([[0, 0], [R * 0.55, 0], [R * 0.86, 0.008], [R * 0.98, 0.03], [R, 0.06], [R, 0.085]], 64, shellMat);
  const upper = lathe([[R, 0.085], [R * 1.0, 0.11], [R * 0.95, 0.145], [R * 0.8, 0.172], [R * 0.55, 0.19], [R * 0.25, 0.198], [0, 0.2]], 64, shellMat);
  shell.add(lower, upper);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(R + 0.003, 0.0045, 10, 72), shellMat); seam.rotation.x = Math.PI / 2; seam.position.y = 0.085; shell.add(seam);
  shell.scale.set(1.18, 1, 0.92);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.005, R * 1.005, 0.05, 32, 1, true, -0.55, 1.1), new THREE.MeshStandardMaterial({ map: labelTex(), roughness: 0.6, side: THREE.DoubleSide }));
  lab.position.y = 0.035 + 0.115; lab.scale.set(1.18, 1, 0.92); g.add(lab);
  const cu = MAT.copper();
  const stubs = {};
  for (const [name, x, z, r, len] of [['suction', -0.045, 0.03, 0.0075, 0.07], ['discharge', 0.04, 0.035, 0.0055, 0.06], ['process', 0.0, -0.04, 0.0055, 0.05]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), cu); s.position.set(x, 0.035 + 0.195 + len / 2 - 0.01, z); g.add(s);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.7, r * 1.9, 0.012, 16), shellMat); collar.position.set(x, 0.035 + 0.19, z); g.add(collar);
    stubs[name] = v3(x, 0.035 + 0.195 + len - 0.01, z);
  }
  const crimp = box(0.016, 0.01, 0.004, cu, 0.002); crimp.position.copy(stubs.process).add(v3(0, 0.004, 0)); g.add(crimp);
  const termMat = MAT.plastic('#2a2c30', 0.55);
  const tc = box(0.07, 0.075, 0.05, termMat, 0.012, 3); tc.position.set(0.0, 0.035 + 0.075, R * 0.92 + 0.02); g.add(tc);
  const clip = box(0.074, 0.012, 0.012, MAT.steel(0.4), 0.003); clip.position.set(0, 0.035 + 0.11, R * 0.92 + 0.045); g.add(clip);
  for (let i = 0; i < 4; i++) g.add(at(box(0.05, 0.004, 0.003, MAT.plastic('#1b1c1f', 0.6)), 0, 0.035 + 0.08 + i * 0.01, R * 0.92 + 0.046));
  const cable = tube([v3(0.03, 0.035 + 0.07, R * 0.92 + 0.04), v3(0.07, 0.04, R + 0.06), v3(0.12, 0.012, R + 0.08), v3(0.25, 0.01, R + 0.06)], 0.006, MAT.rubber('#303236'), 40);
  g.add(cable);
  const plate = box(0.34, 0.01, 0.26, new THREE.MeshStandardMaterial({ color: '#b9bec2', roughness: 0.45, metalness: 0.85, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.3, 0.3) }), 0.004); plate.position.y = 0.005; g.add(plate);
  for (const [x, z] of [[-0.13, -0.09], [0.13, -0.09], [-0.13, 0.09], [0.13, 0.09]]) {
    const foot = box(0.07, 0.006, 0.04, shellMat, 0.002); foot.position.set(x * 0.82, 0.04, z * 0.86); foot.rotation.y = Math.atan2(z, x); g.add(foot);
    const grom = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.03, 20), MAT.rubber()); grom.position.set(x, 0.025, z); g.add(grom);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6), MAT.steel(0.3)); bolt.position.set(x, 0.046, z); g.add(bolt);
    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.002, 20), MAT.steel(0.3)); washer.position.set(x, 0.04, z); g.add(washer);
  }
  shadowAll(g);
  const hiMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.BackSide, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const hi = new THREE.Group(); hi.position.y = 0.035; hi.scale.set(1.18 * 1.09, 1.07, 0.92 * 1.09); g.add(hi);
  hi.add(new THREE.Mesh(lower.geometry, hiMat), new THREE.Mesh(upper.geometry, hiMat));
  hi.children.forEach(m => (m.userData.fx = true));
  return { group: g, stubs, hiMat, size: { r: R } };
}

function floralTex() {
  return cached('floral', () => {
    const W = 512, H = 1024;
    const color = document.createElement('canvas'); color.width = W; color.height = H;
    const g = color.getContext('2d');
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#7a1626'); grd.addColorStop(1, '#5c0f1c');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const flowers = [[150, 620, 1.0], [330, 760, 0.8], [250, 880, 0.6], [400, 560, 0.55], [120, 830, 0.5]];
    const vine = (fill, stroke) => {
      g.strokeStyle = stroke; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(60, 1000); g.bezierCurveTo(140, 860, 90, 760, 180, 640); g.bezierCurveTo(260, 540, 380, 560, 430, 470); g.stroke();
      g.beginPath(); g.moveTo(200, 1010); g.bezierCurveTo(260, 900, 360, 860, 340, 770); g.stroke();
      for (const [x, y, s] of flowers) {
        for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; g.fillStyle = fill; g.beginPath(); g.ellipse(x + Math.cos(a) * 34 * s, y + Math.sin(a) * 34 * s, 30 * s, 15 * s, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = stroke; g.beginPath(); g.arc(x, y, 13 * s, 0, Math.PI * 2); g.fill();
      }
      for (const [x, y, a] of [[110, 900, -0.6], [160, 720, 0.7], [300, 560, -0.4], [380, 520, 0.9], [300, 840, -0.9]]) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, 34, 12, a, 0, Math.PI * 2); g.fill(); }
    };
    vine('rgba(190,70,90,.55)', 'rgba(232,170,120,.7)');
    const map = new THREE.CanvasTexture(color); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const hc = document.createElement('canvas'); hc.width = hc.height = 512; const hg = hc.getContext('2d', { willReadFrequently: true });
    hg.fillStyle = '#000'; hg.fillRect(0, 0, 512, 512); hg.save(); hg.scale(1, 0.5); hg.filter = 'blur(2px)';
    hg.drawImage(color, 0, 0); hg.restore();
    const img = hg.getImageData(0, 0, 512, 512); for (let i = 0; i < img.data.length; i += 4) { const v = img.data[i] > 140 ? 255 : 0; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; } hg.putImageData(img, 0, 0);
    const nrm = normalFromHeight(heightFromCanvas(hc), 512, 0.35);
    return { map, nrm };
  });
}

function milkTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f5f8fb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, 70); g.fillRect(0, h - 40, w, 40);
    g.fillStyle = '#fff'; g.font = 'bold 54px "Nirmala UI"'; g.textAlign = 'center'; g.fillText('பால்', w / 2, 54);
    g.fillStyle = '#1f5fbf'; g.font = 'bold 40px Arial'; g.fillText('500 ml', w / 2, 150);
    g.fillStyle = '#2aa0e0'; g.beginPath(); g.ellipse(w / 2, 190, 60, 18, 0, 0, Math.PI * 2); g.fill();
  });
}

export function makeFridge({ W = 0.6, H = 1.5, D = 0.62 } = {}) {
  const group = new THREE.Group();
  const T = 0.045, base = 0.09;
  const { map: floral, nrm: floralN } = floralTex();
  const maroon = weather(new THREE.MeshPhysicalMaterial({ color: '#86303a', roughness: 0.62, metalness: 0.04, normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.15, 0.15) }), { grimeH: 0.25 });
  const doorMat = new THREE.MeshPhysicalMaterial({ map: floral, normalMap: floralN, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.58, metalness: 0.04 });
  const liner = MAT.plastic('#bfcfd9', 0.5), foam = MAT.foam(), dark = MAT.plastic('#2b2d31', 0.6);
  const backSteel = weather(new THREE.MeshStandardMaterial({ color: '#b8b3a8', roughness: 0.7, metalness: 0.1, normalMap: TEX.orangePeel(), normalScale: new THREE.Vector2(0.1, 0.1) }), { grimeH: 0.3 });
  function panel(w, h, d, outerFace, innerFace, skin = maroon, skinEdges = []) {
    const mats = [foam, foam, foam, foam, foam, foam]; mats[outerFace] = skin; mats[innerFace] = liner; for (const e of skinEdges) mats[e] = skin;
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  }
  const cab = new THREE.Group(); group.add(cab);
  const ch = H - base, cy = base + ch / 2;
  const left = panel(T, ch, D, 1, 0, maroon, [5]); left.position.set(-W / 2 + T / 2, cy, 0); cab.add(left);
  const back = panel(W - 2 * T, ch, T, 5, 4, backSteel); back.position.set(0, cy, -D / 2 + T / 2); cab.add(back);
  const bottom = panel(W - 2 * T, T, D - T, 3, 2); bottom.position.set(0, base + T / 2, T / 2); cab.add(bottom);
  const right = panel(T, ch, D, 0, 1, maroon, [5]); right.position.set(W / 2 - T / 2, cy, 0); cab.add(right);
  const top = panel(W - 2 * T, T, D, 2, 3, maroon, [5]); top.position.set(0, H - T / 2, 0); cab.add(top);
  const topTrim = box(W + 0.004, 0.012, D + 0.004, maroon, 0.005); topTrim.position.set(0, H - 0.004, 0); cab.add(topTrim);
  const plinth = box(W - 0.02, base, D - 0.06, dark, 0.008); plinth.position.set(0, base / 2, -0.02); group.add(plinth);
  for (let i = 0; i < 9; i++) group.add(at(box(0.04, 0.012, 0.005, MAT.plastic('#141517', 0.7)), -0.2 + i * 0.05, base / 2, D / 2 - 0.048));
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 16), MAT.rubber()); f.position.set(x, 0.01, D / 2 - 0.09); group.add(f); }
  const door = new THREE.Group(); door.position.set(0, 0, D / 2); group.add(door);
  const dH = ch - 0.01, dy = base + dH / 2 + 0.005;
  const slabMats = [maroon, maroon, maroon, maroon, doorMat, liner];
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W, dH, 0.055), slabMats); slab.position.set(0, dy, 0.0275); door.add(slab);
  const dl = box(W - 0.06, dH - 0.07, 0.012, liner, 0.01); dl.position.set(0, dy, -0.004); door.add(dl);
  const handle = box(0.03, 0.34, 0.03, MAT.chrome(), 0.01, 3); handle.position.set(-W / 2 + 0.045, dy + 0.12, 0.07); door.add(handle);
  for (const sy of [-0.15, 0.15]) door.add(at(box(0.02, 0.02, 0.03, MAT.chrome(), 0.006), -W / 2 + 0.045, dy + 0.12 + sy, 0.055));
  { const pin = MAT.paint('#eadcb9', 0.5, 0.1), ins = 0.028, zf = 0.0555 + 0.0008, pw = 0.005;
    door.add(at(box(W - 2 * ins, pw, 0.0016, pin), 0, dy + dH / 2 - ins, zf), at(box(W - 2 * ins, pw, 0.0016, pin), 0, dy - dH / 2 + ins, zf),
      at(box(pw, dH - 2 * ins, 0.0016, pin), -W / 2 + ins, dy, zf), at(box(pw, dH - 2 * ins, 0.0016, pin), W / 2 - ins, dy, zf)); }
  const badge = box(0.14, 0.022, 0.006, MAT.chrome(), 0.004); badge.position.set(0.12, base + dH - 0.06, 0.058); door.add(badge);
  const binMat = MAT.plastic('#f6f8f9', 0.3), clear = new THREE.MeshPhysicalMaterial({ color: '#dff3ff', roughness: 0.08, transparent: true, opacity: 0.35, depthWrite: false });
  for (const by of [0.42, 0.82, 1.18]) {
    door.add(at(box(W - 0.1, 0.012, 0.09, binMat, 0.004), 0, by, -0.055));
    door.add(at(box(W - 0.1, 0.07, 0.006, clear, 0.003), 0, by + 0.035, -0.1));
  }
  const bottleMat = new THREE.MeshPhysicalMaterial({ color: '#cfe9f7', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false });
  const capMat = MAT.plastic('#1d6fd1', 0.4);
  for (let i = 0; i < 3; i++) {
    const b = lathe([[0, 0], [0.035, 0], [0.037, 0.02], [0.037, 0.2], [0.03, 0.24], [0.014, 0.27], [0.014, 0.29], [0, 0.29]], 32, bottleMat); b.position.set(-0.16 + i * 0.09, 0.426, -0.055); door.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16), capMat); c.position.set(-0.16 + i * 0.09, 0.426 + 0.3, -0.055); door.add(c);
  }
  const eggMat = MAT.plastic('#f3e6d2', 0.6);
  for (let i = 0; i < 5; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), eggMat); e.scale.y = 1.3; e.position.set(-0.2 + i * 0.045, 1.18 + 0.03, -0.055); door.add(e); }

  const inside = new THREE.Group(); group.add(inside);
  const iW = W - 2 * T, iD = D - T, iz = T / 2 - 0.02;
  const alu = new THREE.MeshStandardMaterial({ color: '#dfe6ea', map: TEX.frost(), roughness: 0.38, metalness: 0.7, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.2, 0.2) });
  const fz = { w: iW - 0.06, h: 0.2, d: iD - 0.1, y: H - T - 0.13 };
  const freezer = box(fz.w, fz.h, fz.d, alu, 0.01); freezer.position.set(0, fz.y, iz - 0.03); inside.add(freezer);
  const flap = box(fz.w, fz.h - 0.01, 0.012, MAT.plastic('#d5dde2', 0.3), 0.004); flap.position.set(0, fz.y, iz - 0.03 + fz.d / 2 + 0.008); inside.add(flap);
  const flapLogo = box(0.12, 0.015, 0.003, MAT.chrome()); flapLogo.position.set(0, fz.y - 0.06, iz - 0.03 + fz.d / 2 + 0.015); inside.add(flapLogo);
  const iceTray = box(0.2, 0.03, 0.1, MAT.plastic('#9fd8f5', 0.3), 0.006); iceTray.position.set(-0.05, fz.y - 0.07, iz - 0.05); inside.add(iceTray);
  const chill = box(fz.w, 0.05, fz.d * 0.95, MAT.plastic('#e6eef2', 0.35), 0.006); chill.position.set(0, fz.y - fz.h / 2 - 0.045, iz - 0.03); inside.add(chill);
  const shelfYs = [0.58, 0.86];
  for (const y of shelfYs) {
    const gl = box(iW - 0.01, 0.006, iD - 0.06, MAT.glass()); gl.position.set(0, y, iz); gl.userData.fx = true; inside.add(gl);
    inside.add(at(box(iW - 0.01, 0.018, 0.016, MAT.plastic('#f7f9fa', 0.3), 0.004), 0, y, iz + (iD - 0.06) / 2));
    inside.add(at(box(iW - 0.01, 0.012, 0.012, MAT.plastic('#f7f9fa', 0.3)), 0, y, iz - (iD - 0.06) / 2));
  }
  const crisp = new THREE.Group(); crisp.position.set(0, base + T + 0.005, iz); inside.add(crisp);
  const crispMat = new THREE.MeshPhysicalMaterial({ color: '#e7f3ef', roughness: 0.25, transparent: true, opacity: 0.6, depthWrite: false });
  crisp.add(at(box(iW - 0.02, 0.005, iD - 0.08, crispMat), 0, 0.003, 0));
  for (const s of [-1, 1]) crisp.add(at(box(0.005, 0.15, iD - 0.08, crispMat), s * (iW / 2 - 0.012), 0.075, 0));
  crisp.add(at(box(iW - 0.02, 0.15, 0.006, crispMat), 0, 0.075, (iD - 0.08) / 2));
  crisp.add(at(box(iW - 0.02, 0.012, 0.012, MAT.plastic('#f7f9fa', 0.3)), 0, 0.15, (iD - 0.08) / 2));
  const veg = mulberry32(5);
  const tomato = new THREE.MeshPhysicalMaterial({ color: '#d8301e', roughness: 0.3, clearcoat: 0.8 });
  const chilli = MAT.plastic('#2f8a2a', 0.35), brinjal = new THREE.MeshPhysicalMaterial({ color: '#4a1f5c', roughness: 0.25, clearcoat: 0.9 }), lemon = MAT.plastic('#e8c51f', 0.5);
  for (let i = 0; i < 6; i++) { const tm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 14), tomato); tm.scale.y = 0.82; tm.position.set(-0.13 + (i % 3) * 0.07, 0.035 + Math.floor(i / 3) * 0.05, -0.1 + veg() * 0.06); crisp.add(tm); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 6), chilli); st.position.copy(tm.position).add(v3(0, 0.028, 0)); crisp.add(st); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14), brinjal); b.scale.set(1, 1, 1.9); b.position.set(0.12, 0.04 + i * 0.03, -0.12 + i * 0.12); b.rotation.y = 0.3 * i; crisp.add(b); }
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.07, 4, 8), chilli); c.rotation.set(Math.PI / 2, veg() * 3, 0.3); c.position.set(-0.05 + veg() * 0.12, 0.09, 0.05 + veg() * 0.08); crisp.add(c); }
  const fc = makeCurdTray(); fc.ice.visible = false; fc.puddle.visible = false; fc.drops.visible = false; fc.sliver.visible = false; fc.whey.visible = false; fc.bubbles.visible = false;
  fc.group.position.set(0, shelfYs[0] + 0.004, iz + 0.02); fc.group.scale.setScalar(0.85); inside.add(fc.group);
  const mt = milkTex();
  for (let i = 0; i < 2; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshPhysicalMaterial({ map: mt, roughness: 0.3, clearcoat: 0.6 }));
    p.scale.set(1.25, 0.42, 0.9); p.position.set(-0.08 + i * 0.13, shelfYs[1] + 0.035, iz + 0.04 - i * 0.12); p.rotation.y = 0.4 - i * 0.6; inside.add(p);
  }
  const dabba = lathe([[0, 0], [0.06, 0], [0.06, 0.12], [0.063, 0.125], [0.05, 0.14], [0, 0.145]], 40, MAT.steel()); dabba.position.set(0.14, shelfYs[0] + 0.004, iz - 0.12); inside.add(dabba);
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), lemon); l.scale.set(1, 1, 1.25); l.position.set(0.15 - i * 0.05, shelfYs[1] + 0.024, iz + 0.12); inside.add(l); }
  const lamp = box(0.08, 0.04, 0.05, MAT.plastic('#fdfdf7', 0.2), 0.01); lamp.position.set(iW / 2 - 0.04, fz.y - fz.h / 2 - 0.1, iz - 0.1); inside.add(lamp);
  const lampLight = new THREE.PointLight('#fff3dc', 0, 1.2, 2); lampLight.position.set(0.05, 0.95, 0.05); group.add(lampLight);

  const backZ = -D / 2;
  const comp = makeCompressor(); comp.group.position.set(0.08, 0.0, backZ - 0.16); comp.group.rotation.y = Math.PI; group.add(comp.group);
  const condMat = new THREE.MeshStandardMaterial({ color: '#1a1b1d', roughness: 0.5, metalness: 0.4 }); condMat.name = 'condenser';
  const cz = backZ - 0.03, cTop = H - 0.1, cBot = 0.42, rows = 11;
  const condPts = [];
  for (let i = 0; i < rows; i++) {
    const y = cBot + (cTop - cBot) * i / (rows - 1);
    const [a, b] = i % 2 === 0 ? [W / 2 - 0.06, -W / 2 + 0.06] : [-W / 2 + 0.06, W / 2 - 0.06];
    condPts.push(v3(a, y, cz), v3(b, y, cz));
  }
  const condPath = new THREE.CurvePath();
  for (let i = 0; i < condPts.length - 1; i++) {
    const p = condPts[i], q = condPts[i + 1];
    if (p.y === q.y) condPath.add(new THREE.LineCurve3(p, q));
    else { const mid = v3(p.x + Math.sign(p.x) * 0.035, (p.y + q.y) / 2, cz); condPath.add(new THREE.QuadraticBezierCurve3(p, mid, q)); }
  }
  group.add(new THREE.Mesh(new THREE.TubeGeometry(condPath, 600, 0.0055, 10, false), condMat));
  const wireGeo = new THREE.CylinderGeometry(0.0017, 0.0017, cTop - cBot + 0.04, 5);
  const nW = 26; const wires = new THREE.InstancedMesh(wireGeo, condMat, nW * 2); const m4 = new THREE.Matrix4();
  for (let i = 0; i < nW; i++) for (let s = 0; s < 2; s++) { m4.makeTranslation(-W / 2 + 0.07 + i * (W - 0.14) / (nW - 1), (cTop + cBot) / 2, cz + (s ? 0.007 : -0.007)); wires.setMatrixAt(i * 2 + s, m4); }
  group.add(wires);
  for (const y of [cBot - 0.02, cTop + 0.02]) for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) group.add(at(box(0.02, 0.02, 0.035, MAT.steel(0.4)), x, y, backZ - 0.015));
  const cu = MAT.copper();
  const drier = lathe([[0, -0.07], [0.004, -0.07], [0.004, -0.06], [0.013, -0.045], [0.013, 0.045], [0.004, 0.06], [0.004, 0.07], [0, 0.07]], 24, cu);
  drier.position.set(-W / 2 + 0.08, 0.34, cz - 0.02); group.add(drier);
  const capPts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 5; capPts.push(v3(-W / 2 + 0.12 + Math.cos(a) * 0.035, 0.6 + i / 120 * 0.4, cz - 0.04 + Math.sin(a) * 0.02)); }
  const capTubeMat = cu.clone(); capTubeMat.name = 'capillary'; group.add(tube(capPts, 0.0022, capTubeMat, 600, false, 6));

  const cmpW = p => p.clone().applyAxisAngle(v3(0, 1, 0), Math.PI).add(comp.group.position);
  const dis = cmpW(comp.stubs.discharge), suc = cmpW(comp.stubs.suction);
  const evX = iW / 2 - 0.035, evTop = fz.y + fz.h / 2 - 0.02, evBot = fz.y - fz.h / 2 + 0.02, evZ0 = iz - 0.03 - fz.d / 2 + 0.03, evZ1 = iz - 0.03 + fz.d / 2 - 0.05;
  const pts = [
    dis, dis.clone().add(v3(0, 0.08, 0)), v3(condPts[0].x + 0.02, condPts[0].y - 0.06, cz),
    ...condPts.flatMap((p, i) => i % 2 === 1 && i < condPts.length - 1 ? [p, v3(p.x + Math.sign(p.x) * 0.03, (p.y + condPts[i + 1].y) / 2, cz)] : [p]),
    v3(condPts[condPts.length - 1].x - 0.02, cTop + 0.05, cz),
    v3(-W / 2 + 0.1, cTop + 0.05, cz), v3(-W / 2 + 0.1, 0.42, cz - 0.02), v3(-W / 2 + 0.08, 0.27, cz - 0.02),
    v3(-W / 2 + 0.12, 0.6, cz - 0.04), v3(-W / 2 + 0.12, 1.0, cz - 0.04),
    v3(-W / 2 + 0.12, evTop, backZ + 0.01), v3(evX, evTop, evZ0),
    v3(evX, evTop, evZ1), v3(evX, (evTop + evBot) / 2 + 0.03, evZ1), v3(evX, (evTop + evBot) / 2 + 0.03, evZ0),
    v3(evX, (evTop + evBot) / 2 - 0.03, evZ0), v3(evX, (evTop + evBot) / 2 - 0.03, evZ1), v3(evX, evBot, evZ1), v3(evX, evBot, evZ0),
    v3(W / 2 - 0.1, evBot - 0.02, backZ - 0.02), v3(W / 2 - 0.1, 0.5, backZ - 0.05),
    suc.clone().add(v3(0, 0.12, 0)), suc,
  ];
  const loop = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
  const evap = new THREE.CatmullRomCurve3(pts.slice(pts.indexOf(pts.find(p => p.x === evX && p.y === evTop)), pts.length - 4), false, 'centripetal');
  group.add(new THREE.Mesh(new THREE.TubeGeometry(evap, 300, 0.007, 10, false), Object.assign(new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: 0.25, metalness: 0.9 }), { name: 'evaporator' })));
  const lines = [[dis, dis.clone().add(v3(0, 0.08, 0)), v3(condPts[0].x + 0.02, condPts[0].y - 0.06, cz), condPts[0]], [v3(W / 2 - 0.1, evBot - 0.02, backZ - 0.02), v3(W / 2 - 0.1, 0.5, backZ - 0.05), suc.clone().add(v3(0, 0.12, 0)), suc]];
  for (const l of lines) group.add(tube(l, 0.0055, cu, 60, false, 10));
  shadowAll(group);
  group.traverse(o => { if (o.isMesh && o.material && o.material.transparent) { o.castShadow = false; o.userData.fx = true; } });
  return {
    group, door, right, top, inside, lampLight, comp, loop,
    zones: { condenserEnd: 0.0, evapStart: 0.0 },
    loopPts: pts, dims: { W, H, D, T, base, fz },
  };
}
