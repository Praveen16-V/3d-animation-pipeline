// Nali Animations puppet kit v2 — built to the Segment Zero character spec (research/11, skills/nali-look).
// Head diameter H = 0.44. Flat-faced cream disc head (as wide as the body), drawn 2D face + hair on one texture,
// thick warm-ink outline, bean body with the costume painted on, thin black stick limbs, tiny round hands, black oval shoes.
// Faces swap whole in one frame; bodies never squash or stretch; no lip-sync.
import * as THREE from 'three';
import { canvasTex, cached } from '/engine/materials.js';

export const INK = '#1b0f08';
const SKIN = '#f2ede3';
const INK_MAT = () => cached('puppet-ink2', () => new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
const HR = 0.22;            // head radius
const FACE_SPAN = 1.3;      // the face plane is 1.3x the head so hair can break the outline
const CR = 512 / FACE_SPAN / 2; // head radius in face-canvas pixels (canvas 512)

export const FACES = ['neutral', 'point', 'smile', 'grin', 'shock', 'worry', 'smug', 'angry', 'think', 'blink', 'relief', 'laugh', 'sleep'];

function shade(hex, k) {
  const c = new THREE.Color(hex); c.r = Math.min(1, c.r * k + 0.04); c.g = Math.min(1, c.g * k + 0.04); c.b = Math.min(1, c.b * k + 0.04); return '#' + c.getHexString();
}

function drawHair(g, style, color) {
  if (!style || style === 'bald') return;
  const cx = 256, cy = 256, R = CR;
  g.fillStyle = color; g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = 'round';
  // soft top light on the hair so it reads as part of a round head, not a paper cut-out
  const hg = g.createRadialGradient(cx - R * 0.3, cy - R * 0.8, R * 0.1, cx, cy - R * 0.4, R * 1.1); hg.addColorStop(0, shade(color, 1.45)); hg.addColorStop(1, color); g.fillStyle = hg;
  g.beginPath();
  if (style === 'spiky') {
    g.moveTo(cx - R * 1.02, cy - R * 0.05);
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (1.02 + 0.96 * i / n);
      const rr = R * (i % 2 ? 1.1 : 1.0);
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.lineTo(cx + R * 1.02, cy - R * 0.05);
    for (let i = 6; i >= 0; i--) { const x = cx - R * 0.95 + (i / 6) * R * 1.9; g.lineTo(x, cy - R * (i % 2 ? 0.5 : 0.36)); }
  } else if (style === 'swept') {
    g.moveTo(cx - R * 1.03, cy + R * 0.05);
    g.arc(cx, cy, R * 1.06, Math.PI * 1.0, Math.PI * 2.0);
    g.quadraticCurveTo(cx + R * 0.6, cy - R * 0.28, cx - R * 0.2, cy - R * 0.62);
    g.quadraticCurveTo(cx - R * 0.6, cy - R * 0.35, cx - R * 0.8, cy + R * 0.0);
  } else if (style === 'bun') {
    g.arc(cx, cy - R * 1.12, R * 0.34, 0, Math.PI * 2);
    g.fill(); g.stroke(); g.beginPath();
    g.moveTo(cx - R * 1.04, cy + R * 0.25);
    g.arc(cx, cy, R * 1.05, Math.PI * 0.92, Math.PI * 2.08);
    g.quadraticCurveTo(cx + R * 0.7, cy - R * 0.55, cx, cy - R * 0.6);
    g.quadraticCurveTo(cx - R * 0.7, cy - R * 0.55, cx - R * 0.86, cy + R * 0.25);
  } else { // short
    g.moveTo(cx - R * 1.04, cy - R * 0.02);
    g.arc(cx, cy, R * 1.06, Math.PI * 1.0, Math.PI * 2.0);
    g.lineTo(cx + R * 0.9, cy - R * 0.25);
    for (let i = 0; i <= 5; i++) { const x = cx + R * 0.9 - (i / 5) * R * 1.8; g.lineTo(x, cy - R * (i % 2 ? 0.58 : 0.44)); }
  }
  g.closePath(); g.fill(); g.stroke();
}

function drawFace(g, kind, o) {
  const cx = 256, cy = 262, R = CR;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 13;
  const ex = R * 0.36, ey = cy + R * 0.0;
  const eye = (x, y, rx = 15, ry = 21) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  const line = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const brows = (dy = -R * 0.3, tilt = 0) => { line([[cx - ex - 24, ey + dy + tilt], [cx - ex + 22, ey + dy - tilt]]); line([[cx + ex - 22, ey + dy - tilt], [cx + ex + 24, ey + dy + tilt]]); };
  const my = cy + R * 0.46;
  switch (kind) {
    case 'shock':
      g.fillStyle = '#ffffff'; g.lineWidth = 8;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 32, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = INK; eye(cx - ex, ey, 11, 11); eye(cx + ex, ey, 11, 11); brows(-R * 0.5, 0);
      g.beginPath(); g.ellipse(cx, my + 6, 22, 30, 0, 0, 7); g.fill();
      break;
    case 'worry':
      eye(cx - ex, ey + 4); eye(cx + ex, ey + 4); brows(-R * 0.32, -9);
      line([[cx - 42, my], [cx - 21, my - 14], [cx, my], [cx + 21, my - 14], [cx + 42, my]]);
      g.fillStyle = '#8fd3ff'; g.lineWidth = 6; g.beginPath(); const sx = cx + R * 0.72, sy = cy - R * 0.32;
      g.moveTo(sx, sy - 26); g.bezierCurveTo(sx + 20, sy, sx + 17, sy + 22, sx, sy + 22); g.bezierCurveTo(sx - 17, sy + 22, sx - 20, sy, sx, sy - 26); g.fill(); g.stroke();
      break;
    case 'smug':
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * ex, ey + 3, 20, 13, 0, 0, Math.PI); g.fill(); line([[cx + s * ex - 24, ey + 2], [cx + s * ex + 24, ey + 2]]); }
      line([[cx - 34, my + 4], [cx + 8, my + 2], [cx + 38, my - 10]]);
      break;
    case 'angry':
      for (const s of [-1, 1]) line([[cx + s * (ex - 18), ey - 10], [cx + s * (ex + 6), ey], [cx + s * (ex - 18), ey + 10]]);
      brows(-R * 0.3, 10);
      g.fillStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.rect(cx - 34, my - 12, 68, 24); g.fill(); g.stroke();
      line([[cx - 11, my - 12], [cx - 11, my + 12]]); line([[cx + 11, my - 12], [cx + 11, my + 12]]);
      break;
    case 'grin':
      eye(cx - ex, ey); eye(cx + ex, ey);
      g.fillStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 40, my - 12); g.quadraticCurveTo(cx, my + 34, cx + 40, my - 12); g.closePath(); g.fill(); g.stroke();
      break;
    case 'laugh':
      for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey + 8, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      g.beginPath(); g.moveTo(cx - 38, my - 14); g.quadraticCurveTo(cx, my + 44, cx + 38, my - 14); g.closePath(); g.fill();
      break;
    case 'smile': case 'relief':
      if (kind === 'relief') for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey + 6, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else { eye(cx - ex, ey); eye(cx + ex, ey); }
      g.beginPath(); g.arc(cx, my - 30, 38, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
      break;
    case 'think':
      eye(cx - ex + 6, ey - 4); eye(cx + ex + 6, ey - 4); line([[cx - ex - 16, ey - R * 0.36], [cx - ex + 18, ey - R * 0.3]]);
      line([[cx - 16, my], [cx + 20, my - 4]]);
      break;
    case 'blink': case 'sleep':
      line([[cx - ex - 20, ey], [cx - ex + 20, ey]]); line([[cx + ex - 20, ey], [cx + ex + 20, ey]]);
      line([[cx - 20, my], [cx + 20, my]]);
      break;
    case 'point':
      eye(cx - ex, ey); eye(cx + ex, ey); brows(-R * 0.34, -3);
      g.beginPath(); g.ellipse(cx, my, 17, 13, 0, 0, 7); g.fill();
      break;
    default: // neutral
      eye(cx - ex, ey); eye(cx + ex, ey);
      g.beginPath(); g.arc(cx, my - 26, 26, 0.3 * Math.PI, 0.7 * Math.PI); g.stroke();
  }
  if (o.glasses) {
    g.lineWidth = 7; g.strokeStyle = INK;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, 36, 0, 7); g.stroke(); }
    line([[cx - ex + 36, ey - 4], [cx + ex - 36, ey - 4]]);
  }
  if (o.moustache) {
    g.fillStyle = o.hairColor || INK; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(cx, my - 18); g.bezierCurveTo(cx + 30, my - 34, cx + 56, my - 12, cx + 52, my - 2); g.bezierCurveTo(cx + 30, my - 12, cx + 12, my - 6, cx, my - 10);
    g.bezierCurveTo(cx - 12, my - 6, cx - 30, my - 12, cx - 52, my - 2); g.bezierCurveTo(cx - 56, my - 12, cx - 30, my - 34, cx, my - 18); g.fill(); g.stroke();
  }
}

export const faceTexture = (kind, o = {}) =>
  cached(`p3face-${kind}-${o.hair || 'none'}-${o.hairColor || ''}-${o.glasses ? 1 : 0}-${o.moustache ? 1 : 0}`, () =>
    canvasTex(1024, 1024, g => { g.clearRect(0, 0, 1024, 1024); g.save(); g.scale(2, 2); drawHair(g, o.hair, o.hairColor || '#2a1a14'); drawFace(g, kind, o); g.restore(); }));

// costume painted around the body (u = 0.5 is the front, v = 1 the shoulders)
function costumeTexture(kind, c) {
  return cached(`p3body-${kind}-${c.shirt}-${c.accent}`, () => canvasTex(512, 512, (g, w, h) => {
    const fx = w / 2;
    g.fillStyle = c.shirt; g.fillRect(0, 0, w, h);
    // soft side shading baked in (Segment Zero bodies read lit-flat)
    const sh = g.createLinearGradient(0, 0, w, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.16)'); sh.addColorStop(0.3, 'rgba(0,0,0,0)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.16)');
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round'; g.lineCap = 'round';
    const L = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
    const btn = (y) => { g.fillStyle = INK; g.beginPath(); g.arc(fx, y, 8, 0, 7); g.fill(); };
    if (kind === 'labcoat' || kind === 'engineer') {
      L([[fx - 70, 0], [fx, 120], [fx + 70, 0]], c.inner || '#ffffff');
      if (kind === 'labcoat') L([[fx - 10, 40], [fx + 10, 40], [fx + 14, 150], [fx, 175], [fx - 14, 150], [fx - 10, 40]], c.accent || '#c9302c');
      L([[fx, 120], [fx, h]]);
      L([[fx - 120, 300], [fx - 60, 300], [fx - 60, 360], [fx - 120, 360], [fx - 120, 300]]);
      if (kind === 'engineer') { g.fillStyle = '#f6e04a'; g.fillRect(0, 250, w, 26); g.fillRect(0, 360, w, 26); g.fillStyle = c.accent || '#ffffff'; g.fillRect(fx + 60, 290, 70, 46); g.strokeRect(fx + 60, 290, 70, 46); }
    } else if (kind === 'hoodie') {
      L([[fx - 80, 0], [fx - 40, 60], [fx + 40, 60], [fx + 80, 0]]);
      L([[fx - 22, 60], [fx - 26, 150]]); L([[fx + 22, 60], [fx + 26, 150]]);
      L([[fx, 60], [fx, h]]);
      L([[fx - 110, 330], [fx + 110, 330], [fx + 90, 420], [fx - 90, 420], [fx - 110, 330]]);
    } else if (kind === 'attendant') {
      L([[fx - 60, 0], [fx, 110], [fx + 60, 0]], '#ffffff');
      L([[fx - 34, 30], [fx + 34, 30], [fx + 20, 70], [fx - 20, 70], [fx - 34, 30]], c.accent || '#F6B821');
      for (const y of [170, 250, 330]) btn(y);
      g.fillStyle = c.accent || '#F6B821'; g.fillRect(fx + 70, 150, 60, 14);
    } else if (kind === 'vest') {
      L([[fx - 90, 0], [fx, 150], [fx + 90, 0]], c.inner || '#ffffff');
      L([[fx - 8, 30], [fx + 8, 30], [fx + 12, 130], [fx, 150], [fx - 12, 130], [fx - 8, 30]], c.accent || '#2a3a6a');
      for (const y of [200, 270, 340]) btn(y);
    } else { // shirt / tee
      L([[fx - 60, 0], [fx - 30, 50], [fx, 20], [fx + 30, 50], [fx + 60, 0]]);
      if (c.accent) { g.fillStyle = c.accent; g.fillRect(fx + 50, 120, 60, 60); g.strokeRect(fx + 50, 120, 60, 60); }
      for (const y of [110, 190, 270]) btn(y);
    }
    // hem band
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, h - 30, w, 30);
  }));
}

function hull(mesh, scale = 1.06) {
  const o = new THREE.Mesh(mesh.geometry, INK_MAT());
  o.scale.copy(mesh.scale).multiplyScalar(scale);
  o.position.copy(mesh.position); o.rotation.copy(mesh.rotation);
  o.userData.outline = true;
  return o;
}

const BODY_PROFILE = (() => {
  const pts = [];
  const prof = [[0, 0], [0.18, 0.0], [0.215, 0.03], [0.225, 0.1], [0.218, 0.26], [0.2, 0.42], [0.175, 0.52], [0.14, 0.585], [0.08, 0.622], [0.0, 0.632]];
  for (const [x, y] of prof) pts.push(new THREE.Vector2(x, y));
  return pts;
})();

export function makePuppet({
  shirt = '#F6B821', accent = null, inner = null, costume = 'shirt',
  pants = '#1b0f08', hair = 'short', hairColor = '#2a1a14', hat = null, hatColor = null,
  glasses = false, moustache = false, scale = 1,
} = {}) {
  // back-compat: v1 passed hair as a colour
  if (hair && hair.startsWith && hair.startsWith('#')) { hairColor = hair; hair = 'short'; }
  if (hair === null) hair = 'bald';
  const root = new THREE.Group();
  const g = new THREE.Group(); root.add(g); g.scale.setScalar(scale);

  const costumeMap = costumeTexture(costume, { shirt, accent, inner });
  const bodyMat = new THREE.MeshStandardMaterial({ map: costumeMap, roughness: 0.85, emissive: '#ffffff', emissiveMap: costumeMap, emissiveIntensity: 0.22 });
  const body = new THREE.Mesh(new THREE.LatheGeometry(BODY_PROFILE, 40, Math.PI), bodyMat);
  body.scale.set(1, 1, 0.78);
  body.position.y = 0.36; body.castShadow = true;
  g.add(body, hull(body, 1.035));

  const head = new THREE.Group(); head.position.y = 0.36 + 0.63 + HR * 0.82;
  const skullMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 1, emissive: SKIN, emissiveIntensity: 0.42 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(HR, 40, 28), skullMat);
  skull.scale.set(1, 1, 0.52); skull.castShadow = true;
  head.add(skull, hull(skull, 1.06));
  if (hair !== 'bald' && !hat) {
    // hair on the back half of the skull only (a full cap z-fights the skull front under the face plane)
    const back = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.035, 40, 20, Math.PI - 0.5, Math.PI + 1.0, 0, Math.PI * 0.64), new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8, emissive: hairColor, emissiveIntensity: 0.25 }));
    back.scale.set(1, 1, 0.6); back.position.z = -0.006; head.add(back);
  }
  const faceOpts = { hair: hat ? 'bald' : hair, hairColor, glasses, moustache };
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(HR * 2 * FACE_SPAN, HR * 2 * FACE_SPAN),
    new THREE.MeshBasicMaterial({ map: faceTexture('neutral', faceOpts), transparent: true, depthWrite: false, toneMapped: false, alphaTest: 0.02 })
  );
  face.position.z = HR * 0.52 + 0.004; face.renderOrder = 2; face.userData.fx = true;
  head.add(face);

  const hatMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  if (hat === 'hardhat') {
    const m = hatMat(hatColor || '#ffc21a');
    const dome = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.08, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), m); dome.scale.set(1, 0.9, 0.82); dome.position.y = HR * 0.18;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.2, HR * 1.2, 0.022, 32), m); brim.scale.set(1, 1, 0.82); brim.position.set(0, HR * 0.2, 0.02);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, HR * 1.6), m); ridge.position.y = HR * 1.12;
    head.add(dome, hull(dome, 1.05), brim, hull(brim, 1.06), ridge);
  } else if (hat === 'cap' || hat === 'pilot' || hat === 'attendant') {
    const m = hatMat(hatColor || (hat === 'cap' ? '#2f4a7a' : '#1f2a44'));
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.86, HR * 0.95, HR * 0.5, 32), m); crown.scale.set(1, 1, 0.62); crown.position.y = HR * 0.82;
    const peak = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.7, HR * 0.7, 0.016, 24, 1, false, -Math.PI * 0.5, Math.PI), new THREE.MeshStandardMaterial({ color: INK, roughness: 0.5 })); peak.position.set(0, HR * 0.6, HR * 0.24); peak.scale.set(1, 1, 0.8);
    head.add(crown, hull(crown, 1.06), peak);
    if (hat !== 'cap') { const band = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.955, HR * 0.955, 0.03, 32), hatMat('#F6B821')); band.scale.set(1, 1, 0.63); band.position.y = HR * 0.63; head.add(band); }
  }
  g.add(head);

  const stick = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.6 });
  const handMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 1, emissive: SKIN, emissiveIntensity: 0.42 });
  const limb = (x, y, len) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, len, 8), stick); bar.position.y = -len / 2; bar.castShadow = true;
    pivot.add(bar); pivot.userData.len = len; return pivot;
  };
  // arms leave the body at the top third, outside the silhouette (Segment Zero), hanging slightly open
  const armL = limb(-0.215, 0.36 + 0.47, 0.36), armR = limb(0.215, 0.36 + 0.47, 0.36);
  armL.rotation.z = -0.14; armR.rotation.z = 0.14;
  for (const a of [armL, armR]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), handMat); hand.position.y = -0.375; hand.castShadow = true;
    a.add(hand, hull(hand, 1.22)); g.add(a);
  }
  const legL = limb(-0.075, 0.38, 0.37), legR = limb(0.075, 0.38, 0.37);
  for (const l of [legL, legR]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshStandardMaterial({ color: pants, roughness: 0.6 }));
    shoe.scale.set(0.85, 0.55, 1.45); shoe.position.set(0, -0.375, 0.03); shoe.castShadow = true; l.add(shoe); g.add(l);
  }

  const api = {
    group: root, inner: g, head, body, face, armL, armR, legL, legR,
    setFace(kind) { const m = faceTexture(kind, faceOpts); if (face.material.map !== m) { face.material.map = m; face.material.needsUpdate = true; } },
    // arm = [rotZ, rotX] radians; rotZ swings sideways (positive raises the right arm away)
    arms(l, r) { armL.rotation.set(l[1] || 0, 0, (l[0] || 0) - 0.14); armR.rotation.set(r[1] || 0, 0, (r[0] || 0) + 0.14); },
    sit(on) { for (const l of [legL, legR]) l.rotation.x = on ? -Math.PI / 2 : 0; },
    walk(phase) { const s = Math.sin(phase) * 0.5; legL.rotation.x = s; legR.rotation.x = -s; armL.rotation.x = -s * 0.8; armR.rotation.x = s * 0.8; },
    seatHeight: 0.38, // hip height above the seat surface when sitting
  };
  return api;
}
