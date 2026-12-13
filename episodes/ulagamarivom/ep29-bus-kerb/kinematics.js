// Exact Ackermann / bicycle kinematics for Episode 29 (left-hand traffic Chennai corner).
// All positions are in meters, Y-up. Heading yaw=0 faces -Z; positive yaw turns LEFT toward -X.
// Left-side offset vector at heading yaw: (-cos(yaw), 0, +sin(yaw)).

export const BUS = {
  wheelbase: 5.8,
  halfTrackF: 1.04,
  halfTrackR: 1.06, // outer edge of dual rear tyres sits around 1.18 m
  frontOverhang: 2.15,
  rearOverhang: 3.15,
  width: 2.48,
  height: 3.16,
  wheelRadius: 0.49,
};

export const CAR = {
  wheelbase: 2.5,
  halfTrackF: 0.76,
  halfTrackR: 0.76,
  frontOverhang: 0.72,
  rearOverhang: 0.65,
  width: 1.68,
  height: 1.48,
  wheelRadius: 0.31,
};

// Rounded inner kerb corner for a left turn from northbound (-Z, left lane x < 0)
// onto westbound (-X, left lane z > 0).
// Footpath region: x <= KERB.cx + KERB.r AND z >= KERB.cz - KERB.r, rounded by circle (cx, cz, r).
export const KERB = {
  cx: -7.6,
  cz: 7.6,
  r: 3.0,          // realistic tight Chennai street corner (straight kerbs at x = -4.6, z = +4.6)
  height: 0.145,   // 14.5 cm rounded Chennai kerb
  bevel: 0.16,     // smooth ramp width across kerb edge
  // Hero yellow stripe is right on the 45° corner apex
  stripeAngle: Math.PI * 0.25,
};

export const STRIPE_POS = {
  x: KERB.cx + KERB.r * Math.cos(KERB.stripeAngle), // -6.123
  z: KERB.cz - KERB.r * Math.sin(KERB.stripeAngle), // +6.123
};

// Signed distance OUTSIDE the footpath (>0 = on asphalt, <=0 = on footpath/kerb).
export function kerbSignedDist(x, z) {
  const rx = x - KERB.cx; // positive east of corner centre
  const rz = KERB.cz - z; // positive north of corner centre
  if (rx > 0 && rz > 0) {
    return Math.hypot(rx, rz) - KERB.r;
  }
  if (rx <= 0 && rz > 0) {
    return rz - KERB.r; // north of side-street kerb (z < 4.6 is positive)
  }
  if (rx > 0 && rz <= 0) {
    return rx - KERB.r; // east of main-road kerb (x > -4.6 is positive)
  }
  return -KERB.r;
}

// Smooth ground height under a tyre contact point (x, z).
export function kerbHeight(x, z) {
  const d = kerbSignedDist(x, z);
  if (d >= KERB.bevel) return 0;
  if (d <= -KERB.bevel * 0.5) return KERB.height;
  const u = (KERB.bevel - d) / (KERB.bevel * 1.5);
  const s = u * u * (3 - 2 * u);
  return KERB.height * s;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Integrate a rigid bicycle-model vehicle driven by a steer-angle profile delta(s).
// Returns dense lookup table sampled every ds = 0.05 m with exact tyre positions, ICR, roll, pitch.
function integratePath({ startXr, startZr, wheelbase, halfTrackF, halfTrackR, wheelRadius, steerFn, totalDist = 36, ds = 0.05 }) {
  const steps = Math.round(totalDist / ds);
  const samples = [];
  let xr = startXr;
  let zr = startZr;
  let yaw = 0; // facing -Z
  let rollAngle = 0;

  for (let i = 0; i <= steps; i++) {
    const s = i * ds;
    const delta = steerFn(s, yaw);
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    // Forward = (-sinY, -cosY), Left = (-cosY, +sinY)
    const fx = -sinY, fz = -cosY;
    const lx = -cosY, lz = sinY;

    const xf = xr + fx * wheelbase;
    const zf = zr + fz * wheelbase;

    const fl = { x: xf + lx * halfTrackF, z: zf + lz * halfTrackF };
    const fr = { x: xf - lx * halfTrackF, z: zf - lz * halfTrackF };
    const rl = { x: xr + lx * halfTrackR, z: zr + lz * halfTrackR };
    const rr = { x: xr - lx * halfTrackR, z: zr - lz * halfTrackR };

    // Outer edge of twin rear left tyre climbs slightly earlier than tyre centre
    const hFL = kerbHeight(fl.x, fl.z);
    const hFR = kerbHeight(fr.x, fr.z);
    const hRL = Math.max(kerbHeight(rl.x, rl.z), kerbHeight(rl.x + lx * 0.14, rl.z + lz * 0.14));
    const hRR = kerbHeight(rr.x, rr.z);

    // Exact Ackermann inner/outer front wheel steer angles
    let deltaL = delta, deltaR = delta;
    let Rc = Infinity, icrX = null, icrZ = null;
    if (Math.abs(delta) > 1e-4) {
      Rc = wheelbase / Math.tan(delta);
      icrX = xr + lx * Rc;
      icrZ = zr + lz * Rc;
      deltaL = Math.atan2(wheelbase, Rc - halfTrackF);
      deltaR = Math.atan2(wheelbase, Rc + halfTrackF);
    }

    samples.push({
      s, xr, zr, xf, zf, yaw, delta, deltaL, deltaR,
      roll: rollAngle,
      fl: { ...fl, y: hFL, d: kerbSignedDist(fl.x, fl.z) },
      fr: { ...fr, y: hFR, d: kerbSignedDist(fr.x, fr.z) },
      rl: { ...rl, y: hRL, d: kerbSignedDist(rl.x, rl.z) },
      rr: { ...rr, y: hRR, d: kerbSignedDist(rr.x, rr.z) },
      Rc, icrX, icrZ,
    });

    // RK2 midpoint step along arc length ds
    const k1Yaw = Math.tan(delta) / wheelbase;
    const midYaw = yaw + 0.5 * ds * k1Yaw;
    const deltaMid = steerFn(s + 0.5 * ds, midYaw);
    const k2Yaw = Math.tan(deltaMid) / wheelbase;

    xr += -Math.sin(midYaw) * ds;
    zr += -Math.cos(midYaw) * ds;
    yaw += k2Yaw * ds;
    rollAngle += ds / wheelRadius;
  }

  return { samples, ds, totalDist };
}

// Integrate a compact car so its LEFT-FRONT tyre follows the EXACT same (x, z) path as the tight bus!
function integrateCarMatchingFrontLeft(busPath) {
  const { samples: bSamples, ds } = busPath;
  const L = CAR.wheelbase;
  const h = CAR.halfTrackF;

  // Start straight with car's FL tyre at the exact same x,z as bus's FL tyre at s = 0
  const fl0 = bSamples[0].fl;
  let yaw = 0;
  // Since FL = (xr - L sinY - h cosY, zr - L cosY + h sinY), at yaw=0: xr = fl0.x + h, zr = fl0.z + L
  let xr = fl0.x + h;
  let zr = fl0.z + L;
  let rollAngle = 0;
  const samples = [];

  for (let i = 0; i < bSamples.length; i++) {
    const targetFL = bSamples[i].fl;
    // Align car so its front-left tyre sits right on targetFL while rear axle trails naturally (tractor/tractrix step)
    if (i > 0) {
      // Vector from current rear-left corner to targetFL gives the exact new heading!
      // More accurately, solve yaw so that (xr, zr) moves along forward vector (-sinY, -cosY)
      // and FL(xr, zr, yaw) == targetFL.
      for (let iter = 0; iter < 6; iter++) {
        const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
        const curFLx = xr - L * sinY - h * cosY;
        const curFLz = zr - L * cosY + h * sinY;
        const ex = targetFL.x - curFLx;
        const ez = targetFL.z - curFLz;
        // Project error onto forward (advances xr,zr) and left (rotates yaw)
        const fwd = ex * (-sinY) + ez * (-cosY);
        const lat = ex * (-cosY) + ez * (sinY);
        xr += (-sinY) * fwd;
        zr += (-cosY) * fwd;
        yaw += lat / L;
      }
      rollAngle += ds / CAR.wheelRadius;
    }

    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const fx = -sinY, fz = -cosY;
    const lx = -cosY, lz = sinY;
    const xf = xr + fx * L;
    const zf = zr + fz * L;

    // Estimate steer angle from yaw rate
    let delta = 0;
    if (i > 0 && samples[i - 1]) {
      const dyaw = yaw - samples[i - 1].yaw;
      delta = Math.atan((dyaw / ds) * L);
    }

    const fl = { x: xf + lx * h, z: zf + lz * h };
    const fr = { x: xf - lx * h, z: zf - lz * h };
    const rl = { x: xr + lx * h, z: zr + lz * h };
    const rr = { x: xr - lx * h, z: zr - lz * h };

    samples.push({
      s: bSamples[i].s,
      xr, zr, xf, zf, yaw, delta,
      deltaL: delta, deltaR: delta,
      roll: rollAngle,
      fl: { ...fl, y: kerbHeight(fl.x, fl.z), d: kerbSignedDist(fl.x, fl.z) },
      fr: { ...fr, y: kerbHeight(fr.x, fr.z), d: kerbSignedDist(fr.x, fr.z) },
      rl: { ...rl, y: kerbHeight(rl.x, rl.z), d: kerbSignedDist(rl.x, rl.z) },
      rr: { ...rr, y: kerbHeight(rr.x, rr.z), d: kerbSignedDist(rr.x, rr.z) },
    });
  }
  return { samples, ds, totalDist: busPath.totalDist };
}

// 1. TIGHT BUS TURN: enters hugging the left lane, steers left through 90° so FL NEVER touches the kerb
//    (clears yellow stripe by ~0.75 m), while RL climbs ~0.65 m onto the rounded kerb right at the stripe,
//    then exits cleanly back onto the side street!
export const TIGHT_BUS_PATH = integratePath({
  startXr: -3.15,
  startZr: 17.6,
  wheelbase: BUS.wheelbase,
  halfTrackF: BUS.halfTrackF,
  halfTrackR: BUS.halfTrackR,
  wheelRadius: BUS.wheelRadius,
  totalDist: 34,
  steerFn(s, yaw) {
    const maxDelta = 0.725; // ~41.5° steer => Rc ≈ 6.56 m, steady off-tracking ≈ 2.29 m
    const rampIn = smoothstep(6.35, 8.35, s);
    const rampOut = 1 - smoothstep(Math.PI * 0.435, Math.PI * 0.502, yaw);
    return maxDelta * rampIn * rampOut;
  },
});

// 2. COMPACT CAR PATH: front-left tyre matches TIGHT_BUS_PATH.fl millimeter-for-millimeter!
export const CAR_PATH = integrateCarMatchingFrontLeft(TIGHT_BUS_PATH);

// 3. WIDE BUS TURN (Payoff): driver pulls deeper into the junction and slightly right in the lane (x_r = -2.45),
//    steering slightly later so the bus stays cleanly inside the road while RL clears the yellow stripe by ~0.55 m!
export const WIDE_BUS_PATH = integratePath({
  startXr: -2.45,
  startZr: 17.6,
  wheelbase: BUS.wheelbase,
  halfTrackF: BUS.halfTrackF,
  halfTrackR: BUS.halfTrackR,
  wheelRadius: BUS.wheelRadius,
  totalDist: 36,
  steerFn(s, yaw) {
    const maxDelta = 0.665; // ~38.1° steer => Rc ≈ 7.40 m
    const rampIn = smoothstep(7.15, 9.35, s);
    const rampOut = 1 - smoothstep(Math.PI * 0.435, Math.PI * 0.502, yaw);
    return maxDelta * rampIn * rampOut;
  },
});

// Linear interpolation along any integrated path
export function samplePath(path, sRaw) {
  const { samples, ds, totalDist } = path;
  const s = Math.max(0, Math.min(totalDist, sRaw));
  const f = s / ds;
  const i0 = Math.min(samples.length - 2, Math.floor(f));
  const a = samples[i0];
  const b = samples[i0 + 1];
  const k = f - i0;
  const lerp = (u, v) => u + (v - u) * k;
  const lerpPt = (p, q) => ({ x: lerp(p.x, q.x), y: lerp(p.y, q.y), z: lerp(p.z, q.z), d: lerp(p.d, q.d) });
  return {
    s,
    xr: lerp(a.xr, b.xr),
    zr: lerp(a.zr, b.zr),
    xf: lerp(a.xf, b.xf),
    zf: lerp(a.zf, b.zf),
    yaw: lerp(a.yaw, b.yaw),
    delta: lerp(a.delta, b.delta),
    deltaL: lerp(a.deltaL, b.deltaL),
    deltaR: lerp(a.deltaR, b.deltaR),
    roll: lerp(a.roll, b.roll),
    fl: lerpPt(a.fl, b.fl),
    fr: lerpPt(a.fr, b.fr),
    rl: lerpPt(a.rl, b.rl),
    rr: lerpPt(a.rr, b.rr),
    Rc: Number.isFinite(a.Rc) && Number.isFinite(b.Rc) ? lerp(a.Rc, b.Rc) : a.Rc,
    icrX: a.icrX !== null && b.icrX !== null ? lerp(a.icrX, b.icrX) : a.icrX,
    icrZ: a.icrZ !== null && b.icrZ !== null ? lerp(a.icrZ, b.icrZ) : a.icrZ,
  };
}
