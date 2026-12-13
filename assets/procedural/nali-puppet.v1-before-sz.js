// Nali Animations puppet kit (Segment Zero style): a flat white round head with a swappable face,
// rigid capsule body, thin stick limbs, mitten hands, near-black warm outline (about 3% of head width).
// Faces swap in one frame (no in-betweens), bodies never squash or stretch, no lip-sync.
import * as THREE from 'three';
import { canvasTex, cached } from '/engine/materials.js';

export const INK = '#2a1620';
const INK_MAT = () => cached('puppet-ink', () => new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));

function sweat(g, x, y) {
  g.fillStyle = '#7fd0ff';
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x, y - 26);
  g.bezierCurveTo(x + 22, y + 2, x + 18, y + 24, x, y + 24);
  g.bezierCurveTo(x - 18, y + 24, x - 22, y + 2, x, y - 26);
  g.fill();
  g.stroke();
}

function drawFace(g, kind) {
  g.clearRect(0, 0, 256, 256);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = INK;
  g.fillStyle = INK;
  g.lineWidth = 9;
  const dot = (x, y, r = 10) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const line = (x1, y1, x2, y2) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  if (kind === 'neutral' || kind === 'point') {
    dot(88, 112);
    dot(168, 112);
    if (kind === 'point') {
      g.beginPath();
      g.ellipse(128, 176, 12, 9, 0, 0, Math.PI * 2);
      g.fill();
    } else line(106, 176, 150, 176);
  } else if (kind === 'smile') {
    dot(88, 108);
    dot(168, 108);
    g.beginPath();
    g.arc(128, 144, 36, 0.18 * Math.PI, 0.82 * Math.PI);
    g.stroke();
  } else if (kind === 'shock') {
    g.fillStyle = '#ffffff';
    for (const x of [86, 170]) {
      g.beginPath();
      g.arc(x, 106, 24, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.fillStyle = INK;
    dot(88, 108, 8);
    dot(168, 108, 8);
    line(60, 62, 104, 70);
    line(152, 70, 196, 62);
    g.beginPath();
    g.ellipse(128, 184, 17, 24, 0, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'worry') {
    dot(88, 116);
    dot(168, 116);
    line(64, 96, 108, 80);
    line(148, 80, 192, 96);
    g.beginPath();
    g.moveTo(96, 182);
    g.lineTo(112, 170);
    g.lineTo(128, 182);
    g.lineTo(144, 170);
    g.lineTo(160, 182);
    g.stroke();
    sweat(g, 208, 78);
  } else if (kind === 'smug') {
    for (const x of [88, 168]) {
      g.beginPath();
      g.arc(x, 112, 16, Math.PI, 2 * Math.PI);
      g.fill();
    }
    line(100, 170, 152, 160);
  } else if (kind === 'think') {
    dot(94, 100);
    dot(174, 100);
    line(106, 176, 146, 176);
    line(66, 78, 106, 78);
  } else if (kind === 'blink') {
    line(70, 112, 106, 112);
    line(150, 112, 186, 112);
    line(108, 176, 148, 176);
  } else if (kind === 'relief') {
    g.beginPath();
    g.arc(88, 114, 15, 1.08 * Math.PI, 1.92 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(168, 114, 15, 1.08 * Math.PI, 1.92 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(128, 150, 30, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
  }
}

export const faceTexture = kind =>
  cached('puppet-face-' + kind, () => canvasTex(256, 256, g => drawFace(g, kind)));

export const FACES = ['neutral', 'point', 'smile', 'shock', 'worry', 'smug', 'think', 'blink', 'relief'];

function hull(mesh, scale = 1.07) {
  const o = new THREE.Mesh(mesh.geometry, INK_MAT());
  o.scale.setScalar(scale);
  o.userData.outline = true;
  return o;
}

export function makePuppet({
  shirt = '#F6B821',
  pants = '#2f3d5a',
  hair = null,
  hat = null,
  skin = '#f4f0ea',
  scale = 1,
} = {}) {
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  g.scale.setScalar(scale);

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.15, 0.27, 8, 20),
    new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.78 })
  );
  body.position.y = 0.62;
  body.castShadow = true;
  const bodyHull = hull(body, 1.075);
  bodyHull.position.copy(body.position);
  g.add(body, bodyHull);

  const head = new THREE.Group();
  head.position.y = 1.07;
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 32, 24),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.8 })
  );
  skull.castShadow = true;
  head.add(skull, hull(skull, 1.065));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.34),
    new THREE.MeshBasicMaterial({ map: faceTexture('neutral'), transparent: true, toneMapped: false, depthWrite: false })
  );
  face.position.z = 0.205;
  face.userData.fx = true;
  head.add(face);

  if (hair) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.222, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
      new THREE.MeshStandardMaterial({ color: hair, roughness: 0.9 })
    );
    cap.rotation.x = -0.28;
    cap.position.y = 0.012;
    head.add(cap);
  }
  if (hat === 'hardhat') {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffc21a', roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.235, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
    dome.position.y = 0.075;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.026, 28), mat);
    brim.position.set(0, 0.078, 0.03);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.46), mat);
    ridge.position.y = 0.3;
    head.add(dome, brim);
    dome.castShadow = true;
  }
  g.add(head);

  const stick = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.7 });
  const limb = (x, y, len) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 8), stick);
    bar.position.y = -len / 2;
    pivot.add(bar);
    return pivot;
  };
  const armL = limb(-0.185, 0.8, 0.34);
  const armR = limb(0.185, 0.8, 0.34);
  for (const a of [armL, armR]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), white);
    hand.position.y = -0.36;
    hand.castShadow = true;
    a.add(hand, hull(hand, 1.12));
    a.children[a.children.length - 1].position.y = -0.36;
    g.add(a);
  }
  const legL = limb(-0.075, 0.34, 0.34);
  const legR = limb(0.075, 0.34, 0.34);
  for (const l of [legL, legR]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: pants, roughness: 0.7 }));
    shoe.scale.set(0.9, 0.6, 1.5);
    shoe.position.set(0, -0.35, 0.04);
    l.add(shoe);
    g.add(l);
  }

  const api = {
    group: root,
    inner: g,
    head,
    body,
    face,
    armL,
    armR,
    legL,
    legR,
    setFace(kind) {
      const m = faceTexture(kind);
      if (face.material.map !== m) {
        face.material.map = m;
        face.material.needsUpdate = true;
      }
    },
    // arm = [rotZ, rotX] in radians; rotZ swings the arm sideways (positive raises the right arm away from the body)
    arms(l, r) {
      armL.rotation.set(l[1] || 0, 0, l[0] || 0);
      armR.rotation.set(r[1] || 0, 0, r[0] || 0);
    },
    sit(on) {
      for (const l of [legL, legR]) l.rotation.x = on ? -Math.PI / 2 : 0;
    },
    walk(phase) {
      const s = Math.sin(phase) * 0.55;
      legL.rotation.x = s;
      legR.rotation.x = -s;
      armL.rotation.x = -s * 0.8;
      armR.rotation.x = s * 0.8;
    },
  };
  return api;
}
