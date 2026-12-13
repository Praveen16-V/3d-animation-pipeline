// Tamil Nadu kitchen room: red-oxide + cream floor, window with grill, counter, stove,
// steel vessels, Tamil calendar.
import * as THREE from 'three';
import { mulberry32, canvasTex, TEX, MAT, shadowAll, box, lathe, at } from '/engine/materials.js';

export function makeRoom() {
  const room = new THREE.Group();
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    const n = 8, s = w / n, rnd = mulberry32(7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const red = (x + y) % 2 === 0, base = red ? [176, 112, 88] : [226, 214, 194], j = (rnd() - 0.5) * 12;
      g.fillStyle = `rgb(${base[0] + j},${base[1] + j},${base[2] + j})`; g.fillRect(x * s, y * s, s, s);
      for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.05})`; g.fillRect(x * s + rnd() * s, y * s + rnd() * s, 2, 2); }
    }
    g.strokeStyle = 'rgba(70,40,25,.5)'; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  });
  floorTex.repeat.set(3, 3);
  const floorMat = new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.08, 0.08) });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; room.add(floor);
  const wallTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e4dccd'; g.fillRect(0, 0, w, h); const rnd = mulberry32(3); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(120,90,50,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); } });
  wallTex.repeat.set(4, 2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.3, 0.3) });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), wallMat); backWall.position.set(0, 2, -2.95); backWall.receiveShadow = true; room.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallMat); leftWall.rotation.y = Math.PI / 2; leftWall.position.set(-2.45, 2, 1); leftWall.receiveShadow = true; room.add(leftWall);
  const rightWall = leftWall.clone(); rightWall.rotation.y = -Math.PI / 2; rightWall.position.set(2.9, 2, 1); room.add(rightWall);
  // lower wall band (common painted dado) + skirting
  const dado = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.9), new THREE.MeshStandardMaterial({ color: '#b9ab95', roughness: 0.7, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.2, 0.2) })); dado.position.set(0, 0.45, -2.945); dado.receiveShadow = true; room.add(dado);
  room.add(at(box(12, 0.1, 0.02, MAT.paint('#8a4a2c', 0.6, 0)), 0, 0.05, -2.94));
  // window with wooden frame + grill + sky
  const skyTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(0.55, '#fff2c4'); gr.addColorStop(1, '#ffe2a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * 0.62, h * 0.32, 4, w * 0.62, h * 0.32, 200); sun.addColorStop(0, '#fff'); sun.addColorStop(0.2, '#fffbe6'); sun.addColorStop(0.5, 'rgba(255,220,140,.5)'); sun.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5a4a32'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(90, h); g.quadraticCurveTo(70, 330, 150, 170); g.stroke();
    g.strokeStyle = '#4f6b35'; g.lineWidth = 10;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.95 + i * 0.27, len = 150; g.beginPath(); g.moveTo(150, 170); g.quadraticCurveTo(150 + Math.cos(a) * len * 0.6, 150 + Math.sin(a) * len * 0.4, 150 + Math.cos(a) * len, 230 + Math.sin(a) * len * 0.35); g.stroke(); }
    g.fillStyle = 'rgba(90,120,70,.55)'; g.fillRect(0, h - 70, w, 70);
  });
  const win = new THREE.Group(); win.position.set(0.45, 1.6, -2.93); room.add(win);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false })); glass.material.color.setScalar(1.2); win.add(glass);
  const wood = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.55, normalMap: TEX.brushed(), normalScale: new THREE.Vector2(0.4, 0.4) });
  for (const [w, h, x, y] of [[1.02, 0.07, 0, 0.46], [1.02, 0.07, 0, -0.46], [0.07, 0.99, -0.48, 0], [0.07, 0.99, 0.48, 0]]) { const b = box(w, h, 0.08, wood, 0.01); b.position.set(x, y, 0.02); b.castShadow = true; win.add(b); }
  for (let i = -3; i <= 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8), MAT.paint('#2c3a3a', 0.4, 0.6)); r.position.set(i * 0.12, 0, 0.03); win.add(r); }
  win.add(at(box(1.1, 0.04, 0.16, MAT.paint('#d8c9ad', 0.6, 0)), 0, -0.5, 0.07));
  // counter + stove + vessels
  const counter = new THREE.Group(); counter.position.set(0.3, 0, -2.6); room.add(counter);
  counter.add(at(box(1.5, 0.82, 0.62, MAT.paint('#a0683e', 0.6, 0), 0.02, 3), 0, 0.41, 0));
  for (const x of [-0.37, 0.37]) { counter.add(at(box(0.7, 0.66, 0.03, MAT.paint('#b77a49', 0.55, 0), 0.01), x, 0.42, 0.315)); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10), MAT.chrome()); k.position.set(x + (x < 0 ? 0.28 : -0.28), 0.5, 0.34); counter.add(k); }
  counter.add(at(box(1.56, 0.05, 0.66, new THREE.MeshPhysicalMaterial({ color: '#1d1f22', roughness: 0.18, clearcoat: 1, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.1, 0.1) }), 0.015), 0, 0.845, 0));
  const tileTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9c2b6'; g.lineWidth = 4; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#2f8f86'; for (let x = 0; x < w; x += 128) g.fillRect(x + 22, 86, 20, 20); });
  tileTex.repeat.set(3, 1);
  counter.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.42), new THREE.MeshPhysicalMaterial({ map: tileTex, roughness: 0.2, clearcoat: 0.8 })), 0, 1.08, -0.32));
  const steel = MAT.steel();
  counter.add(at(box(0.62, 0.07, 0.36, MAT.paint('#2b2e33', 0.3, 0.6), 0.015), 0.25, 0.905, 0));
  for (const x of [0.1, 0.4]) counter.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 24), MAT.plastic('#111', 0.5)), x, 0.95, 0));
  counter.add(at(lathe([[0, 0], [0.11, 0], [0.13, 0.03], [0.13, 0.15], [0.14, 0.16], [0.13, 0.165]], 48, steel), 0.4, 0.96, 0));
  counter.add(at(lathe([[0, 0], [0.035, 0], [0.045, 0.12], [0.047, 0.125]], 32, steel), -0.42, 0.87, 0.05));
  const dabba = lathe([[0, 0], [0.07, 0], [0.07, 0.16], [0.072, 0.165], [0.06, 0.18], [0, 0.185]], 40, steel);
  for (const x of [-0.6, -0.42]) counter.add(at(dabba.clone(), x, 0.87, -0.18));
  shadowAll(counter);
  const calTex = canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62828'; g.fillRect(0, 0, w, 92);
    g.fillStyle = '#fff'; g.font = 'bold 40px "Nirmala UI"'; g.textAlign = 'center'; g.fillText('டிசம்பர்', w / 2, 62);
    g.fillStyle = '#c62828'; g.font = 'bold 150px "Nirmala UI"'; g.fillText('11', w / 2, 250);
    g.fillStyle = '#333'; g.font = 'bold 30px "Nirmala UI"'; g.fillText('வியாழன்', w / 2, 318);
  });
  room.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.36), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.8 })), -0.42, 1.66, -2.94));
  return { room };
}
