// Procedural 3D assets for Episode 29 (ep29-bus-kerb):
// - Chennai golden-hour street corner with exact rounded 3.0m kerb & yellow reference stripe
// - Realistic RHD two-axle Chennai city bus (weathered matte livery + Episode 28 V2 cyan X-ray shell + solid internal steering/axles)
// - Compact Indian hatchback car (2.5m wheelbase)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, heightField, normalFromHeight, weather, mulberry32 } from '/engine/materials.js';
import { BUS, CAR, KERB, STRIPE_POS } from './kinematics.js';

// ---------- Procedural textures ----------
function asphaltTextures() {
  const h = heightField(512, 71, 5, 16, 0.58);
  const bump = normalFromHeight(h, 512, 1.4);
  bump.repeat.set(16, 16);

  const map = canvasTex(512, 512, (g, w, hh) => {
    const rnd = mulberry32(104);
    g.fillStyle = '#474b50';
    g.fillRect(0, 0, w, hh);
    // Fine aggregate mottling
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * w;
      const y = rnd() * hh;
      const v = 56 + Math.floor(rnd() * 34);
      g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      g.fillRect(x, y, 2 + rnd() * 2, 2 + rnd() * 2);
    }
    // Subtle tar cracks
    g.strokeStyle = 'rgba(28,30,33,0.42)';
    g.lineWidth = 1.6;
    for (let c = 0; c < 12; c++) {
      let x = rnd() * w, y = rnd() * hh;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += (rnd() - 0.5) * 44;
        y += (rnd() - 0.5) * 44;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  map.repeat.set(14, 14);
  return { map, bump };
}

function footpathTileTex() {
  const map = canvasTex(256, 256, (g, w, h) => {
    const rnd = mulberry32(88);
    g.fillStyle = '#c4b8a4';
    g.fillRect(0, 0, w, h);
    const step = 64;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const tint = Math.floor((rnd() - 0.5) * 14);
        g.fillStyle = `rgb(${194 + tint},${182 + tint},${164 + tint})`;
        g.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    g.strokeStyle = 'rgba(80,72,62,0.35)';
    g.lineWidth = 3;
    for (let i = 0; i <= w; i += step) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
  });
  map.repeat.set(16, 16);
  return map;
}

function tyreTreadTextures() {
  const map = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#25282c';
    g.fillRect(0, 0, w, h);
    // Longitudinal ribs
    g.fillStyle = '#181a1d';
    for (const rx of [42, 96, 152, 206]) {
      g.fillRect(rx, 0, 12, h);
    }
    // Diagonal sipes / tread blocks
    g.strokeStyle = '#141619';
    g.lineWidth = 6;
    for (let y = 0; y < h; y += 26) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w * 0.45, y + 10); g.stroke();
      g.beginPath(); g.moveTo(w, y); g.lineTo(w * 0.55, y + 10); g.stroke();
    }
    // Subtle dusty wear on centre ribs
    g.fillStyle = 'rgba(130,122,110,0.12)';
    g.fillRect(54, 0, 148, h);
  });
  map.repeat.set(1, 3);
  const bump = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#d0d0d0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#202020';
    for (const rx of [42, 96, 152, 206]) g.fillRect(rx, 0, 12, h);
    g.strokeStyle = '#202020';
    g.lineWidth = 6;
    for (let y = 0; y < h; y += 26) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w * 0.45, y + 10); g.stroke();
      g.beginPath(); g.moveTo(w, y); g.lineTo(w * 0.55, y + 10); g.stroke();
    }
  }, false);
  bump.repeat.set(1, 3);
  return { map, bump };
}

function routeBoardTex() {
  return canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#171c22';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e7a92c';
    g.fillRect(10, 10, 118, h - 20);
    g.fillStyle = '#15181c';
    g.font = '900 50px Segoe UI, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('21G', 69, h / 2 + 2);
    g.fillStyle = '#ffe596';
    g.font = '700 34px Segoe UI, sans-serif';
    g.textAlign = 'left';
    g.fillText('BROADWAY  ·  TAMBARAM', 146, h / 2 + 2);
  });
}

function licencePlateTex(text) {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#f2c138';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d1e20';
    g.lineWidth = 5;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#16181a';
    g.font = '800 32px Segoe UI, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

// ---------- Detailed wheel builder ----------
const sharedTread = tyreTreadTextures();
const tyreMat = new THREE.MeshStandardMaterial({
  map: sharedTread.map,
  bumpMap: sharedTread.bump,
  bumpScale: 0.018,
  roughness: 0.84,
  metalness: 0.04,
});
const sidewallMat = new THREE.MeshStandardMaterial({
  color: '#23262a',
  roughness: 0.82,
  metalness: 0.05,
});
const rimSteelMat = new THREE.MeshStandardMaterial({
  color: '#aeb7c0',
  roughness: 0.42,
  metalness: 0.68,
});
const hubDarkMat = new THREE.MeshStandardMaterial({
  color: '#343b42',
  roughness: 0.55,
  metalness: 0.55,
});

function makeSingleWheel(radius, width, lugCount = 8) {
  const g = new THREE.Group();
  // Main tyre cylinder (axis along X so rolling is rotation.x!)
  const tread = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 32, 1, true),
    tyreMat
  );
  tread.rotation.z = Math.PI / 2;
  tread.castShadow = true;
  tread.receiveShadow = true;
  g.add(tread);

  // Rounded shoulder rings (left & right)
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.035, 0.036, 10, 32),
      sidewallMat
    );
    sh.rotation.y = Math.PI / 2;
    sh.position.x = s * (width * 0.5 - 0.025);
    g.add(sh);

    const wall = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.54, radius - 0.025, 32),
      sidewallMat
    );
    wall.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.position.x = s * (width * 0.5);
    g.add(wall);
  }

  // Rim dish + hub
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.78, 24),
    rimSteelMat
  );
  rim.rotation.z = Math.PI / 2;
  g.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.25, width * 0.92, 16),
    hubDarkMat
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  // Lug nuts on outer face (both sides so left/right wheels both look detailed)
  const lugGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, rimSteelMat);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(side * (width * 0.42), Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36);
      g.add(lug);
    }
  }
  return g;
}

// ---------- 1. CHENNAI STREET ENVIRONMENT ----------
export function makeStreet(scene) {
  const street = new THREE.Group();
  scene.add(street);

  // Weathered asphalt plane (covers entire junction + approaches)
  const { map: aspMap, bump: aspBump } = asphaltTextures();
  const roadMat = new THREE.MeshStandardMaterial({
    map: aspMap,
    normalMap: aspBump,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88,
    metalness: 0.02,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(88, 88), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(-8, 0, 4);
  road.receiveShadow = true;
  street.add(road);

  // Road markings (dashed white centrelines + stop line + crosswalk bars)
  const lineMat = new THREE.MeshStandardMaterial({ color: '#ddd8c8', roughness: 0.78 });
  // Main northbound/southbound centreline along x = 0 (south of junction z >= 6.5 and north z <= -6.5)
  for (let z = 6.2; z <= 30; z += 4.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.2), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.006, z);
    dash.receiveShadow = true;
    street.add(dash);
  }
  for (let z = -6.2; z >= -24; z -= 4.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.2), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.006, z);
    street.add(dash);
  }
  // Side street centreline along z = 0 (west x <= -6.2 and east x >= 6.2)
  for (let x = -6.2; x >= -34; x -= 4.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.18), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.006, 0);
    dash.receiveShadow = true;
    street.add(dash);
  }
  for (let x = 6.2; x <= 22; x += 4.2) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.18), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.006, 0);
    street.add(dash);
  }
  // Subtle zebra crossing stripes on main avenue approach (z = 9.8)
  for (let x = -4.1; x <= 4.1; x += 0.92) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.8), lineMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(x, 0.005, 11.4);
    bar.receiveShadow = true;
    street.add(bar);
  }

  // ---------- HERO INNER CORNER FOOTPATH + ROUNDED KERB ----------
  // Shape in 2D (sx = world x, sy = -world z), rotated -PI/2 around X so (sx, sy) -> (sx, 0, -sy)!
  // Footpath occupies x <= -4.6, z >= +4.6, rounded at (cx=-7.6, cz=7.6) with r=3.0!
  const tileMap = footpathTileTex();
  const footpathMat = new THREE.MeshStandardMaterial({
    map: tileMap,
    color: '#d4c9b6',
    roughness: 0.85,
  });

  function addFootpathQuadrant(shapeFn, height = KERB.height) {
    const shape = new THREE.Shape();
    shapeFn(shape);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height - 0.025,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 36,
    });
    // Rotate so extrusion goes UP along +Y, and (x, y) in shape maps to (x, z = -y)
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0.025, 0);
    // Normalize top UVs to world meters so footpath tiles stay uniform
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.18, pos.getZ(i) * 0.18);
    }
    const mesh = new THREE.Mesh(geo, footpathMat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    street.add(mesh);
    return mesh;
  }

  // SW Hero Corner Footpath (x <= -4.6, z >= 4.6, rounded arc centred at (-7.6, 7.6), r = 3.0)
  // Remember in shape coords: sy = -z! So z=+4.6 -> sy=-4.6; z=+7.6 -> sy=-7.6; z=+34 -> sy=-34.
  addFootpathQuadrant(s => {
    s.moveTo(-40, -36);
    s.lineTo(-4.6, -36);
    s.lineTo(-4.6, -KERB.cz);
    // Arc centred at (KERB.cx, -KERB.cz), r = KERB.r, from angle 0 (east: -4.6, -7.6) to PI/2 (north: -7.6, -4.6)
    s.absarc(KERB.cx, -KERB.cz, KERB.r, 0, Math.PI / 2, false);
    s.lineTo(-40, -4.6);
    s.closePath();
  });

  // Other three road-bounding footpaths (NW, NE, SE) so the Chennai junction feels complete!
  // NW (x <= -4.6, z <= -4.6) -> sy >= +4.6
  addFootpathQuadrant(s => {
    s.moveTo(-40, 4.6);
    s.lineTo(-7.6, 4.6);
    s.absarc(-7.6, 7.6, 3.0, -Math.PI / 2, 0, false);
    s.lineTo(-4.6, 30);
    s.lineTo(-40, 30);
    s.closePath();
  });
  // NE (x >= 4.6, z <= -4.6)
  addFootpathQuadrant(s => {
    s.moveTo(4.6, 30);
    s.lineTo(4.6, 7.6);
    s.absarc(7.6, 7.6, 3.0, Math.PI, Math.PI * 1.5, false);
    s.lineTo(28, 4.6);
    s.lineTo(28, 30);
    s.closePath();
  });
  // SE (x >= 4.6, z >= 4.6)
  addFootpathQuadrant(s => {
    s.moveTo(4.6, -36);
    s.lineTo(28, -36);
    s.lineTo(28, -4.6);
    s.lineTo(7.6, -4.6);
    s.absarc(7.6, -7.6, 3.0, Math.PI / 2, Math.PI, false);
    s.closePath();
  });

  // ---------- BLACK & YELLOW CHENNAI KERB BLOCKS + HERO YELLOW STRIPE ----------
  const kerbBlack = new THREE.MeshStandardMaterial({ color: '#2b2f34', roughness: 0.78 });
  const kerbYellow = new THREE.MeshStandardMaterial({ color: '#d7a82e', roughness: 0.72 });
  const heroYellow = new THREE.MeshStandardMaterial({
    color: '#ffce34',
    emissive: '#6e4d00',
    emissiveIntensity: 0.25,
    roughness: 0.56,
  });

  // Curved kerb blocks along the hero SW corner (11 crisp painted kerb stones standing cleanly above footpath top y=0.170!)
  const numArcBlocks = 11;
  for (let i = 0; i < numArcBlocks; i++) {
    const a0 = (i / numArcBlocks) * (Math.PI / 2);
    const a1 = ((i + 1) / numArcBlocks) * (Math.PI / 2);
    const am = (a0 + a1) * 0.5;
    const isHero = i === 5; // exact centre 45° corner apex!
    const arcLen = KERB.r * (a1 - a0) * 0.96;
    const blockH = KERB.height + (isHero ? 0.044 : 0.036);
    const block = new THREE.Mesh(
      new RoundedBoxGeometry(0.28, blockH, arcLen, 2, 0.03),
      isHero ? heroYellow : (i % 2 === 0 ? kerbBlack : kerbYellow)
    );
    const rMid = KERB.r - 0.02;
    block.position.set(
      KERB.cx + rMid * Math.cos(am),
      blockH * 0.5,
      KERB.cz - rMid * Math.sin(am)
    );
    block.rotation.y = am;
    block.castShadow = true;
    block.receiveShadow = true;
    street.add(block);
  }

  // Straight black-and-yellow kerb stones leading into & out of the hero corner
  for (let i = 0; i < 16; i++) {
    const mat = i % 2 === 0 ? kerbYellow : kerbBlack;
    const bh = KERB.height + 0.034;
    const b1 = new THREE.Mesh(new RoundedBoxGeometry(0.26, bh, 0.88, 2, 0.025), mat);
    b1.position.set(-4.62, bh * 0.5, KERB.cz + 0.45 + i * 0.92);
    b1.receiveShadow = true;
    street.add(b1);

    const b2 = new THREE.Mesh(new RoundedBoxGeometry(0.88, bh, 0.26, 2, 0.025), mat);
    b2.position.set(KERB.cx - 0.45 - i * 0.92, bh * 0.5, 4.62);
    b2.receiveShadow = true;
    street.add(b2);
  }

  // Extra bold hero yellow reference paint stripe sitting cleanly ABOVE footpath top (y=0.170) -> zero z-fighting!
  const stripeBand = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.016, 0.54),
    heroYellow
  );
  stripeBand.position.set(
    STRIPE_POS.x - 0.48,
    KERB.height + 0.038,
    STRIPE_POS.z + 0.48
  );
  stripeBand.rotation.y = Math.PI * 0.25;
  stripeBand.receiveShadow = true;
  street.add(stripeBand);

  // ---------- CHENNAI STREET DRESSING (kept clear of overhead camera cone) ----------
  const wallPalette = ['#dccab0', '#d2a684', '#cfd7cf', '#d7c3a8', '#c89b7e'];
  function addBuilding(x, z, w, h, d, colorHex, awningColor) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
    weather(mat, { mottle: 0.07, top: 0.06, grime: 0.28, grimeH: 1.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Parapet roof wall
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, 0.35, d + 0.16),
      new THREE.MeshStandardMaterial({ color: '#8f8476', roughness: 0.85 })
    );
    parapet.position.y = h + 0.15;
    g.add(parapet);

    // Subtle shop awning facing the junction
    if (awningColor) {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.82, 0.14, 1.1),
        new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.68 })
      );
      awning.position.set(0, 3.0, d * 0.5 + 0.45);
      awning.rotation.x = 0.22;
      g.add(awning);
    }

    // Simple recessed dark windows on upper floor
    const winMat = new THREE.MeshStandardMaterial({ color: '#2b3d4c', roughness: 0.35, metalness: 0.2 });
    const cols = Math.max(2, Math.floor(w / 2.6));
    for (let c = 0; c < cols; c++) {
      const wx = -w * 0.36 + (c / Math.max(1, cols - 1)) * w * 0.72;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.25, 0.12), winMat);
      win.position.set(wx, h * 0.62, d * 0.5 + 0.02);
      g.add(win);
      const winBack = win.clone();
      winBack.position.z = -d * 0.5 - 0.02;
      g.add(winBack);
    }

    g.position.set(x, KERB.height, z);
    street.add(g);
  }

  // SW corner buildings pushed cleanly back past (-13.5, +13.5) so overhead shots stay 100% unobstructed!
  addBuilding(-15.5, 15.8, 8.2, 7.2, 6.4, wallPalette[0], '#b84b36');
  addBuilding(-24.8, 13.6, 8.5, 6.0, 6.2, wallPalette[1], '#2d6870');
  addBuilding(-13.8, 24.5, 7.6, 6.8, 7.0, wallPalette[2], '#c4892f');

  // NW & NE & SE background buildings framing low-angle kerb shots (Beat 1, Beat 7, Beat 8/9!)
  addBuilding(-14.2, -11.8, 9.0, 7.5, 6.5, wallPalette[3], '#325a72');
  addBuilding(-24.5, -11.5, 8.8, 6.4, 6.0, wallPalette[4], '#b54f34');
  addBuilding(11.8, -11.8, 8.4, 8.2, 6.8, wallPalette[0], '#2c6858');
  addBuilding(12.2, 13.5, 8.6, 7.0, 7.2, wallPalette[2], '#c27e30');
  addBuilding(12.5, 23.0, 8.2, 6.2, 7.4, wallPalette[1], '#39556e');

  // Simple stylized Chennai tropical street trees (trunk + layered matte foliage spheres)
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#614a38', roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: '#4c7342', roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: '#5c844a', roughness: 0.78 });
  function addTree(x, z, scale = 1) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 2.8 * scale, 10), trunkMat);
    trunk.position.y = 1.4 * scale;
    trunk.castShadow = true;
    t.add(trunk);
    const puffs = [
      [0, 3.4, 0, 1.35, leafMat1],
      [-0.7, 3.0, 0.45, 0.95, leafMat2],
      [0.75, 3.1, -0.35, 1.0, leafMat2],
      [0.1, 4.1, 0.2, 0.9, leafMat1],
    ];
    for (const [px, py, pz, r, m] of puffs) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), m);
      s.position.set(px * scale, py * scale, pz * scale);
      s.castShadow = true;
      t.add(s);
    }
    t.position.set(x, KERB.height, z);
    street.add(t);
  }
  addTree(-14.2, 14.2, 0.95);
  addTree(-19.5, 8.4, 1.05);
  addTree(-9.2, -8.5, 1.0);
  addTree(8.4, -8.5, 1.05);
  addTree(8.5, 9.2, 0.95);
  addTree(-8.6, 20.5, 0.95);

  // Subtle corner footpath bollards set back cleanly behind the Beat 1/7 footpath POV camera (-8.55, 8.55)
  const bollardMat = new THREE.MeshStandardMaterial({ color: '#d8a62a', roughness: 0.6 });
  for (const [bx, bz] of [[-9.8, 9.8], [-10.8, 6.6], [-6.6, 10.8]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.76, 12), bollardMat);
    b.position.set(bx, KERB.height + 0.38, bz);
    b.castShadow = true;
    street.add(b);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), kerbBlack);
    cap.position.set(bx, KERB.height + 0.62, bz);
    street.add(cap);
  }

  return { group: street };
}

// ---------- 2. REALISTIC RHD TWO-AXLE CHENNAI CITY BUS ----------
// Local coordinates:
//   Rear axle centre = (0, 0, 0)
//   Front axle centre = (0, 0, -5.80)
//   Forward = -Z, Left = -X, Right = +X (Driver sits on RIGHT at x = +0.72!)
export function makeBus(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Body & chassis group lifts/rolls naturally when a rear tyre climbs the kerb
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const shellGroup = new THREE.Group();
  const chassisGroup = new THREE.Group();
  bodyRig.add(shellGroup, chassisGroup);

  const L = BUS.wheelbase; // 5.8
  const zFront = -L - BUS.frontOverhang; // -7.95
  const zRear = BUS.rearOverhang;        // +3.15
  const totalLen = zRear - zFront;       // 11.10
  const zMid = (zFront + zRear) * 0.5;   // -2.40
  const W = BUS.width;                   // 2.48
  const H = BUS.height;                  // 3.16

  // Track all exterior materials so setXray(k) can smoothly turn the bus body into Episode 28 V2 cyan translucent glass!
  const shellMats = [];
  function regShell(mat) {
    mat.userData.origColor = mat.color.clone();
    mat.userData.origEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000);
    mat.userData.origEmissiveI = mat.emissiveIntensity ?? 0;
    mat.userData.origRough = mat.roughness ?? 0.65;
    mat.userData.origMetal = mat.metalness ?? 0.05;
    mat.userData.origOpacity = mat.opacity ?? 1;
    mat.userData.origTransparent = mat.transparent ?? false;
    shellMats.push(mat);
    return mat;
  }

  // Chennai MTC-inspired weathered matte livery (warm terracotta-ochre lower + cream upper + navy stripe)
  const lowerPaint = regShell(new THREE.MeshStandardMaterial({ color: '#c84d2c', roughness: 0.64, metalness: 0.06 }));
  weather(lowerPaint, { mottle: 0.055, top: 0.05, grime: 0.25, grimeH: 0.85 });

  const upperPaint = regShell(new THREE.MeshStandardMaterial({ color: '#e6dcc5', roughness: 0.62, metalness: 0.04 }));
  weather(upperPaint, { mottle: 0.045, top: 0.07, grime: 0.08, grimeH: 0.3 });

  const stripePaint = regShell(new THREE.MeshStandardMaterial({ color: '#1e3c56', roughness: 0.58, metalness: 0.08 }));
  const roofPaint = regShell(new THREE.MeshStandardMaterial({ color: '#ddd5c2', roughness: 0.68, metalness: 0.04 }));
  const trimDark = regShell(new THREE.MeshStandardMaterial({ color: '#272c32', roughness: 0.65, metalness: 0.2 }));
  const glassMat = regShell(new THREE.MeshStandardMaterial({
    color: '#233544', roughness: 0.14, metalness: 0.28, transparent: true, opacity: 0.86,
  }));
  const headLightMat = regShell(new THREE.MeshStandardMaterial({
    color: '#fff4d2', emissive: '#ffdf9a', emissiveIntensity: 0.55, roughness: 0.2,
  }));
  const tailLightMat = regShell(new THREE.MeshStandardMaterial({
    color: '#c92a24', emissive: '#941812', emissiveIntensity: 0.4, roughness: 0.3,
  }));
  const amberLightMat = regShell(new THREE.MeshStandardMaterial({
    color: '#f09a24', emissive: '#995500', emissiveIntensity: 0.35, roughness: 0.3,
  }));

  // --- Lower skirt panels (leaving real wheel-arch cutouts around z = -5.8 and z = 0!) ---
  function addBoxShell(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.035), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    shellGroup.add(m);
    return m;
  }

  // Main upper body box above wheel arches (y = 1.24 .. 2.98)
  addBoxShell(W, 0.64, totalLen, lowerPaint, 0, 1.48, zMid);          // waist band
  addBoxShell(W + 0.02, 0.16, totalLen + 0.01, stripePaint, 0, 1.84, zMid); // navy belt stripe
  addBoxShell(W - 0.02, 1.06, totalLen - 0.06, upperPaint, 0, 2.42, zMid);  // upper window band
  addBoxShell(W - 0.18, 0.20, totalLen - 0.35, roofPaint, 0, 3.02, zMid);   // curved roof crown

  // Lower skirt sections between wheel arches (y = 0.44 .. 1.22)
  // Front skirt (before front arch: z = -7.95 .. -6.55)
  addBoxShell(W, 0.76, 1.38, lowerPaint, 0, 0.82, -7.26);
  // Mid skirt (between front arch -5.05 and rear arch -0.82)
  addBoxShell(W, 0.76, 4.18, lowerPaint, 0, 0.82, -2.93);
  // Rear skirt (behind rear arch +0.82 .. +3.15)
  addBoxShell(W, 0.76, 2.30, lowerPaint, 0, 0.82, 1.99);

  // Dark rubber wheel-arch eyebrows + inner dark wheel-well backing (no sky gap behind tyres!)
  const archGeo = new THREE.TorusGeometry(0.68, 0.055, 8, 20, Math.PI);
  for (const side of [-1, 1]) {
    for (const az of [-L, 0]) {
      const arch = new THREE.Mesh(archGeo, trimDark);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(side * (W * 0.5 - 0.01), 0.56, az);
      shellGroup.add(arch);
    }
  }
  // Inner dark floor/underbody pan inside shellGroup so daylight shots show solid dark wheel wells,
  // while Beat 4 X-ray turns them translucent cleanly!
  addBoxShell(W - 0.85, 0.65, 1.48, trimDark, 0, 0.92, -L);
  addBoxShell(W - 0.92, 0.65, 1.54, trimDark, 0, 0.92, 0);

  // Front & rear bumpers
  addBoxShell(W + 0.08, 0.24, 0.22, trimDark, 0, 0.52, zFront - 0.06);
  addBoxShell(W + 0.08, 0.24, 0.22, trimDark, 0, 0.52, zRear + 0.06);

  // Front grille + headlights + Chennai yellow licence plate
  addBoxShell(1.42, 0.42, 0.06, trimDark, 0, 0.94, zFront - 0.02);
  for (const sx of [-0.94, 0.94]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), headLightMat);
    hl.position.set(sx, 0.90, zFront - 0.02);
    shellGroup.add(hl);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), amberLightMat);
    ind.position.set(sx * 1.18, 0.90, zFront - 0.02);
    shellGroup.add(ind);

    // Tail lights
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.06), tailLightMat);
    tl.position.set(sx, 1.05, zRear + 0.02);
    shellGroup.add(tl);
  }
  const plateMat = regShell(new THREE.MeshStandardMaterial({ map: licencePlateTex('TN 01 N 4829'), roughness: 0.45 }));
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
  fPlate.position.set(0, 0.53, zFront - 0.18);
  fPlate.rotation.y = Math.PI;
  shellGroup.add(fPlate);
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
  rPlate.position.set(0, 0.62, zRear + 0.18);
  shellGroup.add(rPlate);

  // Panoramic windshield + route destination board (21G BROADWAY)
  const wind = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.88, 0.06), glassMat);
  wind.position.set(0, 2.34, zFront - 0.01);
  shellGroup.add(wind);

  const boardMat = regShell(new THREE.MeshStandardMaterial({
    map: routeBoardTex(), emissive: '#6e5218', emissiveIntensity: 0.35, roughness: 0.4,
  }));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.28), boardMat);
  board.position.set(0, 2.91, zFront - 0.04);
  board.rotation.y = Math.PI;
  shellGroup.add(board);

  // Rear window
  const rWin = new THREE.Mesh(new THREE.BoxGeometry(W - 0.34, 0.78, 0.06), glassMat);
  rWin.position.set(0, 2.40, zRear + 0.01);
  shellGroup.add(rWin);

  // Side passenger windows (7 recessed bays per side with dark pillars!)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const wz = zFront + 1.05 + i * 1.48;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.80, 1.24), glassMat);
      win.position.set(side * (W * 0.5 - 0.005), 2.42, wz);
      shellGroup.add(win);
    }
    // Side wing mirrors on stalks
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), trimDark);
    stalk.rotation.z = side * Math.PI * 0.38;
    stalk.position.set(side * (W * 0.5 + 0.12), 2.25, zFront + 0.12);
    shellGroup.add(stalk);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.34, 0.16, 2, 0.02), trimDark);
    mirror.position.set(side * (W * 0.5 + 0.26), 2.15, zFront + 0.06);
    shellGroup.add(mirror);
  }

  // Left-side passenger doors (India LHT = doors on LEFT side, x = -W/2!)
  for (const dz of [-6.95, 1.55]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.98, 0.92), trimDark);
    door.position.set(-W * 0.5 - 0.005, 1.52, dz);
    shellGroup.add(door);
    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.74), glassMat);
    dGlass.position.set(-W * 0.5 - 0.01, 2.02, dz);
    shellGroup.add(dGlass);
  }

  // Roof hatches & AC/vent pods (gives silhouette richness in overhead shots!)
  for (const rz of [-5.2, -1.8, 1.4]) {
    addBoxShell(1.15, 0.10, 0.85, roofPaint, 0, 3.14, rz);
  }
  // Roof destination strip painted subtly on top for overhead readability
  addBoxShell(0.14, 0.04, totalLen - 1.2, stripePaint, -0.78, 3.13, zMid);
  addBoxShell(0.14, 0.04, totalLen - 1.2, stripePaint, 0.78, 3.13, zMid);

  // ---------- SOLID WARM INTERNAL CHASSIS, RHD STEERING & AXLES ----------
  // Always mounted inside the real bus! Shines warm steel & bronze during Beat 4's Episode 28 V2 cyan X-ray!
  const steelMat = new THREE.MeshStandardMaterial({ color: '#9aa7b4', roughness: 0.42, metalness: 0.72 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#df9a42', roughness: 0.38, metalness: 0.65 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#586470', roughness: 0.52, metalness: 0.65 });
  const wheelGripMat = new THREE.MeshStandardMaterial({ color: '#262b30', roughness: 0.65 });

  // Twin C-channel ladder frame rails running full wheelbase + overhangs
  for (const rx of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, totalLen - 0.65), ironMat);
    rail.position.set(rx, 0.74, zMid);
    chassisGroup.add(rail);
  }
  for (const cz of [-7.2, -5.8, -4.1, -2.4, -0.8, 0.0, 1.6, 2.6]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.12), ironMat);
    cross.position.set(0, 0.74, cz);
    chassisGroup.add(cross);
  }

  // Engine block + spinning driveshaft connecting front engine to rear differential
  const engineBlock = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.62, 1.18, 2, 0.06), ironMat);
  engineBlock.position.set(0, 0.82, -6.55);
  chassisGroup.add(engineBlock);

  const propshaftGeo = new THREE.CylinderGeometry(0.055, 0.055, L - 0.5, 12);
  propshaftGeo.rotateX(Math.PI / 2); // bake Z-axis orientation into geometry so rotation.z spins cleanly in place!
  const propshaft = new THREE.Mesh(propshaftGeo, steelMat);
  propshaft.position.set(0, 0.55, -L * 0.5);
  chassisGroup.add(propshaft);

  // --- RIGHT-HAND DRIVE (RHD) STEERING WHEEL + COLUMN (x = +0.72, right side for Chennai!) ---
  const steeringGroup = new THREE.Group();
  chassisGroup.add(steeringGroup);

  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0.72, 1.68, -7.12);
  steeringPivot.rotation.x = -0.68; // tilted comfortably toward driver
  steeringGroup.add(steeringPivot);

  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.026, 10, 28), bronzeMat);
  swRim.rotation.x = Math.PI / 2;
  steeringPivot.add(swRim);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 14), wheelGripMat);
  steeringPivot.add(swHub);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.22), steelMat);
    sp.rotation.y = (i / 3) * Math.PI * 2;
    sp.position.set(Math.sin(sp.rotation.y) * 0.11, 0, Math.cos(sp.rotation.y) * 0.11);
    steeringPivot.add(sp);
  }

  // Steering column descending to steering gear box
  const swCol = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 1.18, 12), steelMat);
  swCol.position.set(0.72, 1.14, -6.78);
  swCol.rotation.x = -0.58;
  steeringGroup.add(swCol);

  const steerBox = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.26, 0.30, 2, 0.04), bronzeMat);
  steerBox.position.set(0.72, 0.66, -6.45);
  steeringGroup.add(steerBox);

  // Pitman arm + drag link connecting steering box to right steering knuckle
  const pitmanPivot = new THREE.Group();
  pitmanPivot.position.set(0.72, 0.60, -6.45);
  steeringGroup.add(pitmanPivot);
  const pitmanArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), bronzeMat);
  pitmanArm.position.y = -0.10;
  pitmanPivot.add(pitmanArm);

  const dragLink = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 10), bronzeMat);
  dragLink.rotation.x = Math.PI / 2;
  dragLink.position.set(0.78, 0.50, -6.10);
  steeringGroup.add(dragLink);

  // --- FRONT STEERING AXLE + TIE ROD + PIVOTING KNUCKLES (z = -5.80) ---
  const frontAxleGroup = new THREE.Group();
  chassisGroup.add(frontAxleGroup);

  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 0.14), steelMat);
  frontBeam.position.set(0, 0.49, -L);
  frontAxleGroup.add(frontBeam);

  // Leaf spring packs on front axle
  for (const lx of [-0.52, 0.52]) {
    const spring = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 1.15), bronzeMat);
    spring.position.set(lx, 0.59, -L);
    frontAxleGroup.add(spring);
  }

  // Articulating tie rod behind front axle
  const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.72, 10), bronzeMat);
  tieRod.rotation.z = Math.PI / 2;
  tieRod.position.set(0, 0.47, -L + 0.24);
  frontAxleGroup.add(tieRod);

  // Left & right front steering knuckles + wheels
  const wheelFLPivot = new THREE.Group();
  wheelFLPivot.position.set(-BUS.halfTrackF, BUS.wheelRadius, -L);
  bodyRig.add(wheelFLPivot);
  const wheelFLSpin = makeSingleWheel(BUS.wheelRadius, 0.31);
  wheelFLPivot.add(wheelFLSpin);
  const knuckleL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10), bronzeMat);
  knuckleL.position.set(0.20, 0, 0);
  wheelFLPivot.add(knuckleL);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.28), bronzeMat);
  armL.position.set(0.20, -0.02, 0.14);
  wheelFLPivot.add(armL);

  const wheelFRPivot = new THREE.Group();
  wheelFRPivot.position.set(BUS.halfTrackF, BUS.wheelRadius, -L);
  bodyRig.add(wheelFRPivot);
  const wheelFRSpin = makeSingleWheel(BUS.wheelRadius, 0.31);
  wheelFRPivot.add(wheelFRSpin);
  const knuckleR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10), bronzeMat);
  knuckleR.position.set(-0.20, 0, 0);
  wheelFRPivot.add(knuckleR);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.28), bronzeMat);
  armR.position.set(-0.20, -0.02, 0.14);
  wheelFRPivot.add(armR);

  // --- FIXED RIGID REAR AXLE + DIFFERENTIAL + TWIN DUAL TYRES (z = 0) ---
  const rearAxleGroup = new THREE.Group();
  chassisGroup.add(rearAxleGroup);

  const rearTube = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.98, 14), steelMat);
  rearTube.rotation.z = Math.PI / 2;
  rearTube.position.set(0, BUS.wheelRadius, 0);
  rearAxleGroup.add(rearTube);

  const diffPumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), bronzeMat);
  diffPumpkin.position.set(0, BUS.wheelRadius, 0);
  rearAxleGroup.add(diffPumpkin);

  for (const lx of [-0.52, 0.52]) {
    const rSpring = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 1.32), bronzeMat);
    rSpring.position.set(lx, 0.62, 0);
    rearAxleGroup.add(rSpring);
  }

  // Twin dual rear tyres on left and right!
  const wheelRLGroup = new THREE.Group();
  wheelRLGroup.position.set(-BUS.halfTrackR, BUS.wheelRadius, 0);
  bodyRig.add(wheelRLGroup);
  const rlInner = makeSingleWheel(BUS.wheelRadius, 0.27);
  rlInner.position.x = 0.15;
  const rlOuter = makeSingleWheel(BUS.wheelRadius, 0.27);
  rlOuter.position.x = -0.15;
  wheelRLGroup.add(rlInner, rlOuter);

  const wheelRRGroup = new THREE.Group();
  wheelRRGroup.position.set(BUS.halfTrackR, BUS.wheelRadius, 0);
  bodyRig.add(wheelRRGroup);
  const rrInner = makeSingleWheel(BUS.wheelRadius, 0.27);
  rrInner.position.x = -0.15;
  const rrOuter = makeSingleWheel(BUS.wheelRadius, 0.27);
  rrOuter.position.x = 0.15;
  wheelRRGroup.add(rrInner, rrOuter);

  // Smooth Episode 28 V2 X-ray mode controller (0 = solid daylight bus, 1 = cyan rim-lit translucent shell)
  const xrayTint = new THREE.Color('#47c8e6');
  const xrayEmissive = new THREE.Color('#279fc2');

  function setXray(amount) {
    const k = Math.max(0, Math.min(1, amount));
    for (const m of shellMats) {
      if (k < 0.005) {
        m.color.copy(m.userData.origColor);
        if (m.emissive) {
          m.emissive.copy(m.userData.origEmissive);
          m.emissiveIntensity = m.userData.origEmissiveI;
        }
        m.opacity = m.userData.origOpacity;
        m.transparent = m.userData.origTransparent;
        m.depthWrite = true;
      } else {
        m.color.copy(m.userData.origColor).lerp(xrayTint, k * 0.85);
        if (m.emissive) {
          m.emissive.copy(m.userData.origEmissive).lerp(xrayEmissive, k);
          m.emissiveIntensity = m.userData.origEmissiveI * (1 - k) + 0.36 * k;
        }
        m.transparent = true;
        m.depthWrite = k < 0.35;
        m.opacity = m.userData.origOpacity * (1 - k) + 0.15 * k;
      }
    }
    // Keep shadows off when shell is ghostly
    shellGroup.traverse(o => {
      if (o.isMesh) o.castShadow = k < 0.35;
    });
  }

  // Apply kinematic pose (position, yaw, Ackermann wheel steer angles, rolling, and realistic kerb climb lift/roll!)
  function setPose(st) {
    root.position.set(st.xr, 0, st.zr);
    root.rotation.y = st.yaw;

    // Physical tyre elevation from kerb contact -> lifts & gently tilts the bus chassis!
    const yL = (st.fl.y + st.rl.y) * 0.5;
    const yR = (st.fr.y + st.rr.y) * 0.5;
    const yAvg = (yL + yR) * 0.5;
    const rollZ = Math.atan2(yL - yR, BUS.halfTrackR * 2); // left higher -> tilts right (negative Z roll)
    const pitchX = Math.atan2((st.fl.y + st.fr.y) * 0.5 - (st.rl.y + st.rr.y) * 0.5, L);

    bodyRig.position.y = yAvg;
    bodyRig.rotation.z = -rollZ * 0.88;
    bodyRig.rotation.x = pitchX * 0.85;

    // Subtle rubber sidewall flex squash right as the rear-left tyre mounts the kerb!
    const climbRatio = Math.min(1, st.rl.y / KERB.height);
    const edgeFlex = Math.sin(climbRatio * Math.PI); // peaks at half-climb
    wheelRLGroup.scale.set(1 + 0.04 * edgeFlex, 1 - 0.055 * edgeFlex, 1 + 0.025 * edgeFlex);

    // Steering wheel, linkage & Ackermann front wheels
    steeringPivot.rotation.y = st.delta * 4.2;
    pitmanPivot.rotation.x = st.delta * 0.65;
    tieRod.position.x = -Math.sin(st.delta) * 0.19;
    wheelFLPivot.rotation.y = st.deltaL;
    wheelFRPivot.rotation.y = st.deltaR;

    // Rolling wheels + driveshaft
    wheelFLSpin.rotation.x = -st.roll;
    wheelFRSpin.rotation.x = -st.roll;
    wheelRLGroup.rotation.x = -st.roll;
    wheelRRGroup.rotation.x = -st.roll;
    propshaft.rotation.z = st.roll * 3.5;
  }

  function localToWorld(x, y, z) {
    root.updateMatrixWorld(true);
    return new THREE.Vector3(x, y, z).applyMatrix4(bodyRig.matrixWorld);
  }

  return {
    root,
    bodyRig,
    shellGroup,
    chassisGroup,
    steeringGroup,
    frontAxleGroup,
    rearAxleGroup,
    wheelFLPivot,
    wheelFRPivot,
    wheelRLGroup,
    setXray,
    setPose,
    localToWorld,
  };
}

// ---------- 3. COMPACT INDIAN HATCHBACK CAR (2.5 m Wheelbase) ----------
export function makeCar(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const L = CAR.wheelbase; // 2.50
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#426b7c', roughness: 0.56, metalness: 0.14 });
  weather(bodyMat, { mottle: 0.05, top: 0.06, grime: 0.2, grimeH: 0.45 });
  const cabinGlass = new THREE.MeshStandardMaterial({ color: '#1f2e3b', roughness: 0.15, metalness: 0.35 });
  const trim = new THREE.MeshStandardMaterial({ color: '#24292e', roughness: 0.68 });
  const head = new THREE.MeshStandardMaterial({ color: '#fff3d4', emissive: '#ffde95', emissiveIntensity: 0.4 });
  const tail = new THREE.MeshStandardMaterial({ color: '#c42e28', emissive: '#7a1510', emissiveIntensity: 0.35 });

  // Lower body (z = -3.22 .. +0.65, centre = -1.28)
  const lower = new THREE.Mesh(new RoundedBoxGeometry(CAR.width, 0.58, 3.86, 3, 0.09), bodyMat);
  lower.position.set(0, 0.62, -1.28);
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  // Cabin greenhouse
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(CAR.width - 0.22, 0.56, 2.02, 3, 0.10), bodyMat);
  cabin.position.set(0, 1.12, -0.82);
  cabin.castShadow = true;
  root.add(cabin);

  // Dark glass wrap
  const glass = new THREE.Mesh(new RoundedBoxGeometry(CAR.width - 0.18, 0.40, 1.84, 2, 0.06), cabinGlass);
  glass.position.set(0, 1.12, -0.82);
  root.add(glass);

  // Bumpers & lights
  const fBump = new THREE.Mesh(new RoundedBoxGeometry(CAR.width + 0.04, 0.20, 0.18, 2, 0.05), trim);
  fBump.position.set(0, 0.42, -3.22);
  root.add(fBump);
  const rBump = fBump.clone();
  rBump.position.z = 0.65;
  root.add(rBump);

  for (const sx of [-0.58, 0.58]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), head);
    hl.position.set(sx, 0.68, -3.22);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.06), tail);
    tl.position.set(sx, 0.72, 0.66);
    root.add(tl);
  }

  // Wheels
  const flPiv = new THREE.Group();
  flPiv.position.set(-CAR.halfTrackF, CAR.wheelRadius, -L);
  const flSpin = makeSingleWheel(CAR.wheelRadius, 0.21, 5);
  flPiv.add(flSpin);

  const frPiv = new THREE.Group();
  frPiv.position.set(CAR.halfTrackF, CAR.wheelRadius, -L);
  const frSpin = makeSingleWheel(CAR.wheelRadius, 0.21, 5);
  frPiv.add(frSpin);

  const rlSpin = makeSingleWheel(CAR.wheelRadius, 0.21, 5);
  rlSpin.position.set(-CAR.halfTrackR, CAR.wheelRadius, 0);
  const rrSpin = makeSingleWheel(CAR.wheelRadius, 0.21, 5);
  rrSpin.position.set(CAR.halfTrackR, CAR.wheelRadius, 0);

  root.add(flPiv, frPiv, rlSpin, rrSpin);

  function setPose(st) {
    root.position.set(st.xr, 0, st.zr);
    root.rotation.y = st.yaw;
    flPiv.rotation.y = st.deltaL;
    frPiv.rotation.y = st.deltaR;
    flSpin.rotation.x = -st.roll;
    frSpin.rotation.x = -st.roll;
    rlSpin.rotation.x = -st.roll;
    rrSpin.rotation.x = -st.roll;
  }

  function localToWorld(x, y, z) {
    root.updateMatrixWorld(true);
    return new THREE.Vector3(x, y, z).applyMatrix4(root.matrixWorld);
  }

  return { root, setPose, localToWorld };
}
