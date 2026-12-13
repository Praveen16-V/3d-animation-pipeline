// Steel almirah (Tamil Nadu "beero"): pressed panels, chrome handle, brass lock, hinges,
// mirror inside the door, zari-bordered sarees, locker box.
import * as THREE from 'three';
import { mulberry32, canvasTex, MAT, shadowAll, box, at } from '/engine/materials.js';

function sareeTex(base, border) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const rnd = mulberry32(base.length * 7 + border.length);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,220,140,${0.18 + rnd() * 0.2})`; g.beginPath(); g.arc(rnd() * w, 34 + rnd() * (h - 68), 2.2, 0, Math.PI * 2); g.fill(); }
    for (const y of [0, h - 26]) {
      g.fillStyle = border; g.fillRect(0, y, w, 26);
      g.fillStyle = '#e8c15a'; g.fillRect(0, y + 4, w, 4); g.fillRect(0, y + 18, w, 4);
      for (let x = 4; x < w; x += 16) { g.beginPath(); g.moveTo(x, y + 13); g.lineTo(x + 5, y + 9); g.lineTo(x + 10, y + 13); g.lineTo(x + 5, y + 17); g.fill(); }
    }
  });
}

export function makeAlmirah({ w = 0.92, h = 1.9, d = 0.5, color = '#5f7f71' } = {}) {
  const group = new THREE.Group();
  const paint = MAT.paint(color, 0.34, 0.35), inner = MAT.paint('#7f978c', 0.6, 0.1), dark = MAT.paint('#3b423f', 0.6, 0.2);
  const T = 0.02, y0 = 0.07;
  group.add(at(box(w, h, T, inner), 0, y0 + h / 2, -d / 2 + T / 2));
  for (const s of [-1, 1]) group.add(at(box(T, h, d, paint), s * (w / 2 - T / 2), y0 + h / 2, 0));
  group.add(at(box(w, T, d, paint), 0, y0 + h - T / 2, 0), at(box(w, T, d, paint), 0, y0 + T / 2, 0));
  for (const s of [-1, 1]) group.add(at(box(0.03, h, 0.012, paint), s * (w / 2 - 0.015), y0 + h / 2, d / 2 - 0.006));
  group.add(at(box(w, 0.035, 0.012, paint), 0, y0 + h - 0.0175, d / 2 - 0.006), at(box(w, 0.035, 0.012, paint), 0, y0 + 0.0175, d / 2 - 0.006));
  group.add(at(box(w + 0.03, 0.035, d + 0.03, paint, 0.01), 0, y0 + h + 0.017, 0));
  group.add(at(box(w - 0.06, y0, d - 0.08, dark), 0, y0 / 2, -0.01));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) group.add(at(box(0.004, 0.012, 0.16, dark), s * (w / 2 + 0.001), y0 + 1.55 + i * 0.03, 0));
  const shelves = [0.62, 0.98, 1.4];
  for (const y of shelves) {
    group.add(at(box(w - 2 * T, 0.012, d - T - 0.01, inner), 0, y0 + y, 0.005));
    group.add(at(box(w - 2 * T, 0.03, 0.01, paint), 0, y0 + y - 0.009, d / 2 - 0.03));
  }
  const sarees = [['#b0124f', '#5b0d2a'], ['#f2a900', '#8a1a1a'], ['#1f5fae', '#d33d2a'], ['#1d7a4a', '#7a1f6b'], ['#8e1fa3', '#e0a21c']];
  sarees.forEach(([b, br], i) => {
    const m = new THREE.MeshPhysicalMaterial({ map: sareeTex(b, br), roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#ffe7b0') });
    const s = box(0.36, 0.05, 0.34, m, 0.018, 3); s.position.set(-0.2, y0 + 1.4 + 0.032 + i * 0.052, -0.02); s.rotation.y = (i % 2 ? 0.03 : -0.025); group.add(s);
  });
  for (let i = 0; i < 3; i++) { const s = box(0.3, 0.07, 0.3, MAT.plastic(['#f4efe4', '#d9d1c2', '#c9e1ef'][i], 0.9), 0.02, 3); s.position.set(0.22, y0 + 1.4 + 0.042 + i * 0.072, -0.03); group.add(s); }
  const locker = new THREE.Group(); locker.position.set(0.17, y0 + 0.62 + 0.006, -0.05); group.add(locker);
  locker.add(at(box(0.46, 0.2, 0.34, paint, 0.008), 0, 0.1, 0));
  locker.add(at(box(0.42, 0.16, 0.01, MAT.paint('#6c8379', 0.3, 0.35), 0.004), 0, 0.1, 0.172));
  const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 20), MAT.brass()); kh.rotation.x = Math.PI / 2; kh.position.set(0.15, 0.1, 0.18); locker.add(kh);
  for (let i = 0; i < 3; i++) group.add(at(box(0.78, 0.07, 0.38, MAT.plastic(['#e8e0cf', '#c97b5a', '#7aa6c2'][i], 0.95), 0.025, 3), 0, y0 + 0.02 + 0.04 + i * 0.072, -0.02));
  function door(sign) {
    const pivot = new THREE.Group(); pivot.position.set(sign * w / 2, 0, d / 2); group.add(pivot);
    const dw = w / 2 - 0.004, dh = h - 0.03, dt = 0.022, cx = -sign * dw / 2;
    pivot.add(at(box(dw, dh, dt, paint, 0.006), cx, y0 + h / 2, dt / 2));
    for (const [py, ph] of [[1.32, 0.86], [0.46, 0.62]]) pivot.add(at(box(dw - 0.09, ph, 0.008, paint, 0.004, 3), cx, y0 + py, dt + 0.003));
    pivot.add(at(box(dw - 0.02, dh - 0.02, 0.004, inner), cx, y0 + h / 2, -0.002));
    if (sign < 0) pivot.add(at(box(dw - 0.14, 0.7, 0.004, new THREE.MeshStandardMaterial({ color: '#dbe6ec', roughness: 0.03, metalness: 1 })), cx, y0 + 1.25, -0.005));
    for (const hy of [0.25, 0.95, 1.65]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 14), MAT.chrome()); hg.position.set(0.004 * sign, y0 + hy, 0.008); pivot.add(hg); }
    if (sign > 0) {
      const hx = -dw + 0.055;
      pivot.add(at(box(0.022, 0.26, 0.016, MAT.chrome(), 0.008, 3), hx, y0 + 0.98, dt + 0.042));
      for (const sy of [0.87, 1.09]) pivot.add(at(box(0.016, 0.016, 0.04, MAT.chrome(), 0.005), hx, y0 + sy, dt + 0.02));
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.016, 24), MAT.brass()); lock.rotation.x = Math.PI / 2; lock.position.set(hx, y0 + 1.19, dt + 0.008); pivot.add(lock);
      const slot = box(0.003, 0.014, 0.004, dark); slot.position.set(hx, y0 + 1.19, dt + 0.017); pivot.add(slot);
    } else {
      const latch = box(0.014, 0.05, 0.012, MAT.chrome(), 0.004); latch.position.set(dw - 0.03, y0 + 0.98, dt + 0.006); pivot.add(latch);
    }
    return pivot;
  }
  const doorL = door(-1), doorR = door(1);
  shadowAll(group);
  return { group, doorL, doorR, shelfTop: y0 + 0.98 + 0.006 };
}
