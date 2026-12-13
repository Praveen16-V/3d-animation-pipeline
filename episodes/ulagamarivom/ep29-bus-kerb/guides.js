// 3D floor trails, ICR concentric radius circles, off-tracking wedge, wheelbase calipers & kerb pulse
// for Episode 29 (ep29-bus-kerb). Zero per-frame geometry allocation — 100% deterministic.
import * as THREE from 'three';
import {
  BUS, CAR, KERB, STRIPE_POS,
  TIGHT_BUS_PATH, CAR_PATH, WIDE_BUS_PATH, samplePath,
} from './kinematics.js';

// Build a clean flat road ribbon from an array of {x, y, z} points (supports solid or dashed via alpha!).
function buildTrailRibbon(points, width, colorHex, { dashed = false, dashLen = 0.55, gapLen = 0.30, yLift = 0.032 } = {}) {
  const n = points.length;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)];
    const cur = points[i];
    const next = points[Math.min(n - 1, i + 1)];
    if (i > 0) dist += Math.hypot(cur.x - prev.x, cur.z - prev.z);

    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    // Perpendicular in XZ plane
    const nx = -tz * (width * 0.5);
    const nz = tx * (width * 0.5);

    const y = cur.y + yLift;
    const vi = i * 6;
    positions[vi + 0] = cur.x + nx;
    positions[vi + 1] = y;
    positions[vi + 2] = cur.z + nz;
    positions[vi + 3] = cur.x - nx;
    positions[vi + 4] = y;
    positions[vi + 5] = cur.z - nz;

    const ui = i * 4;
    uvs[ui + 0] = dist;
    uvs[ui + 1] = 0;
    uvs[ui + 2] = dist;
    uvs[ui + 3] = 1;

    if (i < n - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  // Use a lightweight ShaderMaterial so dashed trails stay razor sharp at any zoom!
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 1.0 },
      uDashed: { value: dashed ? 1.0 : 0.0 },
      uPeriod: { value: dashLen + gapLen },
      uDuty: { value: dashLen / (dashLen + gapLen) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uDashed;
      uniform float uPeriod;
      uniform float uDuty;
      varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float dash = 1.0;
        if (uDashed > 0.5) {
          float p = fract(vUv.x / uPeriod);
          dash = smoothstep(0.0, 0.06, p) * (1.0 - smoothstep(uDuty - 0.06, uDuty, p));
        }
        float a = edge * dash * uOpacity;
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.fx = true;
  mesh.renderOrder = 4;

  function setRange(sStart, sEnd, ds, opacity = 1) {
    if (opacity <= 0.01 || sEnd <= sStart) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mat.uniforms.uOpacity.value = opacity;
    const i0 = Math.max(0, Math.floor(sStart / ds));
    const i1 = Math.min(n - 1, Math.ceil(sEnd / ds));
    geo.setDrawRange(i0 * 6, Math.max(0, (i1 - i0) * 6));
  }

  return { mesh, mat, setRange };
}

// Build a clean ground circular arc around (cx, cz) with radius R and thickness w
function buildGroundArc(cx, cz, radius, width, colorHex, y = 0.175) {
  const segs = 96;
  const inner = Math.max(0.2, radius - width * 0.5);
  const outer = radius + width * 0.5;
  const geo = new THREE.RingGeometry(inner, outer, segs, 1, 0, Math.PI * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, y, cz);
  mesh.userData.fx = true;
  mesh.renderOrder = 5;
  return { mesh, mat };
}

// Build a 3D line bar on the ground between two XZ points
function buildGroundBar(width, colorHex, y = 0.19) {
  const geo = new THREE.PlaneGeometry(1, width);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.fx = true;
  mesh.renderOrder = 6;
  function setEndpoints(x0, z0, x1, z1, opacity = 1) {
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (opacity <= 0.01 || len < 0.05) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mat.opacity = opacity;
    mesh.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
    mesh.scale.set(len, 1, 1);
    mesh.rotation.y = -Math.atan2(dz, dx);
  }
  return { mesh, mat, setEndpoints };
}

// Build a glowing Wheelbase caliper bar (with end ticks) mounted above a vehicle!
function makeCaliper(length, colorHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, depthWrite: false });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, length), mat);
  bar.position.z = -length * 0.5;
  g.add(bar);
  for (const ez of [0, -length]) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.14), mat);
    tick.position.z = ez;
    g.add(tick);
  }
  g.userData.fx = true;
  g.visible = false;
  return { group: g, mat };
}

export function makeGuides(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // 1. Tyre trails (tight bus gold front + cyan dashed rear; car emerald rear; wide bus gold front + emerald rear)
  const tightFL = buildTrailRibbon(TIGHT_BUS_PATH.samples.map(s => s.fl), 0.30, '#f7c542', { dashed: false, yLift: 0.042 });
  const tightRL = buildTrailRibbon(TIGHT_BUS_PATH.samples.map(s => s.rl), 0.34, '#42e3ff', { dashed: true, dashLen: 0.58, gapLen: 0.28, yLift: 0.062 });
  const carRL = buildTrailRibbon(CAR_PATH.samples.map(s => s.rl), 0.26, '#50eb9b', { dashed: false, yLift: 0.045 });
  const wideFL = buildTrailRibbon(WIDE_BUS_PATH.samples.map(s => s.fl), 0.28, '#f7c542', { dashed: false, yLift: 0.042 });
  const wideRL = buildTrailRibbon(WIDE_BUS_PATH.samples.map(s => s.rl), 0.34, '#50eb9b', { dashed: true, dashLen: 0.58, gapLen: 0.28, yLift: 0.056 });

  root.add(tightFL.mesh, tightRL.mesh, carRL.mesh, wideFL.mesh, wideRL.mesh);

  // 2. Beat 5 steady-state ICR + concentric arcs + shaded off-tracking band
  // Sample exact steady-state turning pose right at the peak corner turn (s = 12.6 m)
  const steadySt = samplePath(TIGHT_BUS_PATH, 12.6);
  const icrX = steadySt.icrX;
  const icrZ = steadySt.icrZ;
  const rRear = Math.hypot(steadySt.rl.x - icrX, steadySt.rl.z - icrZ);
  const rFront = Math.hypot(steadySt.fl.x - icrX, steadySt.fl.z - icrZ);

  const icrGroup = new THREE.Group();
  icrGroup.visible = false;
  root.add(icrGroup);

  // ICR glowing centre disc + outer ring
  const icrDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 28),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false })
  );
  icrDot.rotation.x = -Math.PI / 2;
  icrDot.position.set(icrX, 0.20, icrZ);
  icrDot.userData.fx = true;
  icrGroup.add(icrDot);

  const icrRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.64, 32),
    new THREE.MeshBasicMaterial({ color: '#ffcf48', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })
  );
  icrRing.rotation.x = -Math.PI / 2;
  icrRing.position.set(icrX, 0.20, icrZ);
  icrRing.userData.fx = true;
  icrGroup.add(icrRing);

  // Concentric arcs around ICR: large gold front arc + smaller cyan rear arc (strictly above footpath top y=0.170)
  const frontArc = buildGroundArc(icrX, icrZ, rFront, 0.24, '#f7c542', 0.205);
  const rearArc = buildGroundArc(icrX, icrZ, rRear, 0.26, '#42e3ff', 0.210);

  // Shaded off-tracking annular band between rRear and rFront in the corner quadrant!
  const bandGeo = new THREE.RingGeometry(rRear + 0.12, rFront - 0.12, 48, 1, 0, Math.PI * 0.56);
  bandGeo.rotateX(-Math.PI / 2);
  const bandMat = new THREE.MeshBasicMaterial({
    color: '#ff9640',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const offtrackBand = new THREE.Mesh(bandGeo, bandMat);
  offtrackBand.position.set(icrX, 0.196, icrZ);
  offtrackBand.userData.fx = true;
  offtrackBand.renderOrder = 3;

  // Radial lines from ICR to current bus FL & RL wheels
  const radiusFrontBar = buildGroundBar(0.16, '#f7c542', 0.215);
  const radiusRearBar = buildGroundBar(0.18, '#42e3ff', 0.220);

  icrGroup.add(frontArc.mesh, rearArc.mesh, offtrackBand, radiusFrontBar.mesh, radiusRearBar.mesh);

  // 3. Red kerb-contact pulse ring at STRIPE_POS (shows the problem visually, no problem text tag!)
  const pulseGeo = new THREE.RingGeometry(0.32, 0.58, 32);
  pulseGeo.rotateX(-Math.PI / 2);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: '#ff4b3e',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const kerbPulse = new THREE.Mesh(pulseGeo, pulseMat);
  kerbPulse.position.set(STRIPE_POS.x - 0.18, KERB.height + 0.065, STRIPE_POS.z + 0.18);
  kerbPulse.userData.fx = true;
  kerbPulse.renderOrder = 7;
  root.add(kerbPulse);

  // 4. Wheelbase caliper bars for Beat 6 (Car 2.5 m vs Bus 5.8 m)
  const carCaliper = makeCaliper(CAR.wheelbase, '#50eb9b');
  const busCaliper = makeCaliper(BUS.wheelbase, '#ffcf48');
  root.add(carCaliper.group, busCaliper.group);

  return {
    tightFL, tightRL, carRL, wideFL, wideRL,
    icrGroup, icrX, icrZ, rRear, rFront,
    frontArc, rearArc, offtrackBand, bandMat,
    radiusFrontBar, radiusRearBar,
    kerbPulse, pulseMat,
    carCaliper, busCaliper,
  };
}
