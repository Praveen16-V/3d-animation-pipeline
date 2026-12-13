// Episode 29 (ep29-bus-kerb) deterministic 52.20 s choreography synced to timing.json.
import * as THREE from 'three';
import { clamp, lerp, seg, easeOut, easeInOut } from '/engine/look.js';
import {
  BUS, CAR, STRIPE_POS,
  TIGHT_BUS_PATH, CAR_PATH, WIDE_BUS_PATH, samplePath,
} from './kinematics.js';
import { makeTitles } from './titles.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function lerpV(a, b, k) {
  return new THREE.Vector3(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));
}

export function createSequence({ camera, bus, car, guides, timing }) {
  const updateTitles = makeTitles(timing, camera);

  // Exact beat start timestamps from timing.json:
  // L1 Surprise:  0.00 -  3.433
  // L2 Replay:    3.433 -  6.933
  // L3 Evidence:  6.933 - 11.167
  // L4 X-ray:    11.167 - 17.133
  // L5 Why:      17.133 - 26.967
  // L6 Car comp: 26.967 - 34.267
  // L7 Payoff:   34.267 - 42.233
  // L8 Recap:    42.233 - 46.500
  // L9 Sub:      46.500 - 52.200
  const L = timing.lines.map(l => l.start);

  // Reusable kerb-height hero camera (Beat 1a, Beat 1b match-cut, AND Beat 7b payoff match-cut!)
  // Standing footpath POV on the 45° inner corner looking directly across the bright yellow kerb stripe
  // at the passing wheels — 100% unobstructed by the bus nose at every turn angle!
  const KERB_CAM_A = v3(-8.55, 1.82, 8.55);
  const KERB_CAM_B = v3(-8.20, 1.88, 8.20);
  const KERB_TGT = v3(-5.25, 0.56, 5.25);

  return function draw(t) {
    // Reset dynamic guides & visibility every frame (100% deterministic renderAt(t))
    bus.root.visible = true;
    bus.setXray(0);
    car.root.visible = false;
    guides.tightFL.setRange(0, 0, TIGHT_BUS_PATH.ds, 0);
    guides.tightRL.setRange(0, 0, TIGHT_BUS_PATH.ds, 0);
    guides.carRL.setRange(0, 0, CAR_PATH.ds, 0);
    guides.wideFL.setRange(0, 0, WIDE_BUS_PATH.ds, 0);
    guides.wideRL.setRange(0, 0, WIDE_BUS_PATH.ds, 0);
    guides.icrGroup.visible = false;
    guides.kerbPulse.visible = false;
    guides.carCaliper.group.visible = false;
    guides.busCaliper.group.visible = false;

    let dark = false;
    let darkMix = 0;
    let camPos = KERB_CAM_A.clone();
    let camTgt = KERB_TGT.clone();
    let fov = 36;
    let focus = 4.2;
    let blur = 0;
    let flash = 0;
    let part = null;
    let edgeAlpha = 0;
    let tag = null;
    let metric = null;
    let marker = null;

    // ==================== BEAT 1 · SURPRISE (0.00 – 3.433 s) ====================
    if (t < L[1]) {
      if (t < 1.20) {
        // 1a: Left front tyre rolls right past the bright yellow kerb stripe with clean asphalt margin!
        const u = seg(t, 0, 1.20);
        const s = lerp(5.5, 8.9, u);
        bus.setPose(samplePath(TIGHT_BUS_PATH, s));
        camPos = lerpV(KERB_CAM_A, KERB_CAM_B, u * 0.65);
        camTgt = lerpV(v3(-5.00, 0.60, 5.45), v3(-5.30, 0.56, 5.15), u);
        fov = 38;
        focus = 4.6;
      } else {
        // 1b: Match cut at exact same stripe -> twin rear tyre climbs the yellow kerb!
        const u = seg(t, 1.20, L[1]);
        const s = lerp(11.4, 15.0, easeOut(u * 0.92));
        const st = samplePath(TIGHT_BUS_PATH, s);
        bus.setPose(st);

        // Crisp brief flash on match-cut (1.20 -> 1.38 s)
        flash = 0.38 * (1 - seg(t, 1.20, 1.38));

        // Subtle red contact pulse ring as rear tyre mounts kerb (1.45 -> 2.40 s)
        const pIn = seg(t, 1.45, 1.70) * (1 - seg(t, 2.25, 2.60));
        if (pIn > 0.01) {
          guides.kerbPulse.visible = true;
          const sc = 0.85 + 0.55 * seg(t, 1.45, 2.30);
          guides.kerbPulse.scale.set(sc, sc, sc);
          guides.pulseMat.opacity = 0.88 * pIn;
        }

        if (t < 2.20) {
          // Hold exact footpath kerb POV while twin rear tyre visibly mounts the yellow kerb!
          const k = seg(t, 1.20, 2.20);
          camPos = lerpV(KERB_CAM_A, KERB_CAM_B, 0.12 + k * 0.78);
          camTgt = lerpV(v3(-5.35, 0.56, 5.55), v3(-5.65, 0.64, 5.35), k);
          fov = 38;
          focus = 4.0;
        } else {
          // Pull up & back to reveal the whole Chennai city bus mid-turn!
          const k = easeInOut(seg(t, 2.20, L[1]));
          camPos = lerpV(KERB_CAM_B, v3(-1.4, 8.8, 15.2), k);
          camTgt = lerpV(v3(-5.65, 0.64, 5.35), v3(-5.6, 1.1, 5.6), k);
          fov = 38;
          focus = lerp(4.0, 12.0, k);
        }
      }
    }

    // ==================== BEAT 2 · REPLAY (3.433 – 6.933 s) ====================
    else if (t < L[2]) {
      const u = seg(t, L[1], L[2]);
      if (t < 5.15) {
        // Rewind bus backward to just before the turn while rising into overhead tracking shot!
        const r = easeInOut(seg(t, L[1], 5.15));
        const s = lerp(15.2, 2.4, r);
        bus.setPose(samplePath(TIGHT_BUS_PATH, s));
        camPos = lerpV(v3(-1.4, 8.8, 15.2), v3(-5.2, 21.8, 11.4), r);
        camTgt = lerpV(v3(-5.6, 1.1, 5.6), v3(-5.5, 0.2, 6.2), r);
        fov = lerp(38, 35, r);
        focus = lerp(12.0, 22.0, r);
        blur = 0.0022 * Math.sin(r * Math.PI);
      } else {
        // Roll forward into the turn drawing bright gold front-left tyre ribbon!
        const f = easeInOut(seg(t, 5.15, L[2]));
        const s = lerp(2.4, 7.9, f);
        bus.setPose(samplePath(TIGHT_BUS_PATH, s));
        guides.tightFL.setRange(0.5, s, TIGHT_BUS_PATH.ds, 0.95);
        camPos = lerpV(v3(-5.2, 21.8, 11.4), v3(-5.6, 20.6, 9.8), f);
        camTgt = lerpV(v3(-5.5, 0.2, 6.2), v3(-5.7, 0.2, 5.8), f);
        fov = 35;
        focus = 21.0;
      }
    }

    // ==================== BEAT 3 · EVIDENCE (6.933 – 11.167 s) ====================
    else if (t < L[3]) {
      const u = seg(t, L[2], L[3]);
      const s = lerp(7.9, 16.4, easeInOut(u));
      bus.setPose(samplePath(TIGHT_BUS_PATH, s));

      // Gold front trail continues cleanly past stripe
      guides.tightFL.setRange(0.5, s, TIGHT_BUS_PATH.ds, 0.95);
      // Cyan dashed rear trail appears right as voice says "ஆனா பின் சக்கரம்..." (~8.2 s) and draws to current s!
      const rearFade = seg(t, 7.6, 8.4);
      guides.tightRL.setRange(1.5, s, TIGHT_BUS_PATH.ds, 0.98 * rearFade);

      // Pulse kerb stripe as rear crosses it (~9.1 s)
      const kp = seg(t, 8.9, 9.4) * (1 - seg(t, 10.4, 11.0));
      if (kp > 0.01) {
        guides.kerbPulse.visible = true;
        const sc = 0.95 + 0.35 * Math.sin((t - 8.9) * 5.0);
        guides.kerbPulse.scale.set(sc, sc, sc);
        guides.pulseMat.opacity = 0.72 * kp;
      }

      camPos = lerpV(v3(-5.6, 20.6, 9.8), v3(-6.1, 18.6, 7.9), u);
      camTgt = lerpV(v3(-5.7, 0.2, 5.8), v3(-6.0, 0.2, 5.4), u);
      fov = 35;
      focus = 19.5;
    }

    // ==================== BEAT 4 · EP28 V2 NAVY X-RAY REVEAL (11.167 – 17.133 s) ====================
    else if (t < L[4]) {
      dark = true;
      darkMix = 1;
      bus.setXray(1);
      // Crisp brief white flash entering X-ray mode (11.17 -> 11.38 s)
      flash = 0.42 * (1 - seg(t, L[3], L[3] + 0.22));

      // Keep bus steadily rolling mid-turn with full left steer so linkage & tyres read clearly!
      const u = seg(t, L[3], L[4]);
      const s = lerp(10.6, 13.8, u);
      const st = samplePath(TIGHT_BUS_PATH, s);
      bus.setPose(st);

      // Compute bus-local-to-world camera positions so framing stays locked to the moving RHD steering, front axle & rear axle!
      const wPt = (x, y, z) => bus.localToWorld(x, y, z);

      if (t < 12.68) {
        // 4a: Tight closeup on RHD steering wheel & column pivoting left ("ஸ்டியரிங்கைத் திருப்புனதும்,")
        const k = seg(t, L[3], 12.68);
        camPos = lerpV(wPt(2.35, 2.25, -8.85), wPt(2.15, 2.05, -8.35), k);
        camTgt = lerpV(wPt(0.62, 1.52, -7.02), wPt(0.55, 1.32, -6.75), k);
        fov = 34;
        focus = 2.6;
        part = bus.steeringGroup;
        edgeAlpha = seg(t, L[3] + 0.15, L[3] + 0.45);
        tag = ['Steering Column', wPt(0.72, 1.65, -7.08), 320, 470, edgeAlpha];
      } else if (t < 15.55) {
        // 4b: Smooth glide to tight elevated closeup of Front Steering Axle & linkage pivoting BOTH front tyres left!
        const k = easeInOut(seg(t, 12.68, 15.55));
        const g1 = easeInOut(seg(t, 12.68, 13.40));
        camPos = lerpV(
          wPt(2.15, 2.05, -8.35),
          lerpV(wPt(-2.45, 2.28, -9.85), wPt(-2.80, 2.10, -9.15), k),
          g1
        );
        camTgt = lerpV(
          wPt(0.55, 1.32, -6.75),
          lerpV(wPt(0.0, 0.55, -5.80), wPt(0.0, 0.52, -5.80), k),
          g1
        );
        fov = 34;
        focus = 4.6;
        part = bus.frontAxleGroup;
        edgeAlpha = seg(t, 12.85, 13.25) * (1 - seg(t, 15.25, 15.55));
        tag = ['Front Steering Axle', wPt(-0.15, 0.55, -5.80), 470, 420, edgeAlpha];
      } else {
        // 4c: Smooth glide down the ladder chassis rails to the rigid Fixed Rear Axle + twin tyres!
        const k = easeInOut(seg(t, 15.55, L[4]));
        const g2 = easeInOut(seg(t, 15.55, 16.15));
        camPos = lerpV(
          wPt(-2.80, 2.10, -9.15),
          lerpV(wPt(-2.75, 2.25, 3.75), wPt(-2.45, 2.08, 4.10), k),
          g2
        );
        camTgt = lerpV(
          wPt(0.0, 0.52, -5.80),
          wPt(0.0, 0.54, 0.0),
          g2
        );
        fov = 34;
        focus = 4.6;
        part = bus.rearAxleGroup;
        edgeAlpha = seg(t, 15.70, 16.05) * (1 - seg(t, L[4] - 0.18, L[4]));
        tag = ['Fixed Rear Axle', wPt(0.0, 0.56, 0.0), 470, 420, edgeAlpha];
      }
    }

    // ==================== BEAT 5 · WHY: ICR & OFF-TRACKING (17.133 – 26.967 s) ====================
    else if (t < L[5]) {
      // Crisp brief white flash returning from navy X-ray to sunlit overhead
      flash = 0.36 * (1 - seg(t, L[4], L[4] + 0.22));
      const u = seg(t, L[4], L[5]);
      const s = lerp(11.6, 13.9, easeInOut(u));
      const st = samplePath(TIGHT_BUS_PATH, s);
      bus.setPose(st);

      // Keep trails softly visible beneath the geometric arcs
      guides.tightFL.setRange(1.0, s, TIGHT_BUS_PATH.ds, 0.55);
      guides.tightRL.setRange(1.5, s, TIGHT_BUS_PATH.ds, 0.65);

      // Reveal ICR + concentric arcs synced to exact L5 phrase timestamps:
      // 18.40s: large gold front circle | 21.22s: small cyan rear circle | 23.14s: Off-tracking band & tag!
      const icrAlpha = seg(t, 18.10, 18.60);
      const frontArcA = seg(t, 18.40, 19.20);
      const rearArcA = seg(t, 21.10, 21.85);
      const bandA = seg(t, 22.50, 23.10);

      if (icrAlpha > 0.01) {
        guides.icrGroup.visible = true;
        guides.frontArc.mat.opacity = 0.88 * frontArcA;
        guides.rearArc.mat.opacity = 0.92 * rearArcA;
        guides.bandMat.opacity = 0.30 * bandA;
        guides.radiusFrontBar.setEndpoints(guides.icrX, guides.icrZ, st.fl.x, st.fl.z, 0.95 * frontArcA);
        guides.radiusRearBar.setEndpoints(guides.icrX, guides.icrZ, st.rl.x, st.rl.z, 0.98 * rearArcA);
      }

      if (t < 24.45) {
        // High overhead framing ICR centre + ENTIRE turning bus + concentric gold & cyan arcs!
        const k = seg(t, L[4], 24.45);
        camPos = lerpV(v3(-7.7, 26.8, 9.8), v3(-7.5, 25.8, 9.2), k);
        camTgt = lerpV(v3(-7.6, 0.2, 6.5), v3(-7.4, 0.2, 6.2), k);
        fov = 38;
        focus = 26.5;

        if (bandA > 0.05) {
          // Point leader right to the off-tracking gap between front & rear arcs at the corner!
          tag = ['Off-tracking', v3(STRIPE_POS.x + 0.35, 0.25, STRIPE_POS.z - 0.35), 480, 415, bandA];
          metric = ['Δ 2.2 m Off-tracking', 470, 515, bandA];
        }
      } else {
        // Push closer onto the yellow kerb stripe as rear tyre climbs right inside the cyan circle!
        const k = easeInOut(seg(t, 24.45, L[5]));
        camPos = lerpV(v3(-7.5, 25.8, 9.2), v3(-4.0, 9.2, 11.0), k);
        camTgt = lerpV(v3(-7.4, 0.2, 6.2), v3(-5.8, 0.35, 5.7), k);
        fov = lerp(38, 35, k);
        focus = lerp(26.5, 11.0, k);

        const kp = seg(t, 24.6, 24.95) * (1 - seg(t, 26.5, L[5]));
        if (kp > 0.01) {
          guides.kerbPulse.visible = true;
          const sc = 0.92 + 0.32 * Math.sin((t - 24.6) * 5.0);
          guides.kerbPulse.scale.set(sc, sc, sc);
          guides.pulseMat.opacity = 0.78 * kp;
        }
      }
    }

    // ==================== BEAT 6 · CAR vs BUS WHEELBASE (26.967 – 34.267 s) ====================
    else if (t < L[6]) {
      const u = seg(t, L[5], L[6]);
      camPos = lerpV(v3(-5.4, 21.8, 10.6), v3(-6.1, 20.4, 8.8), u);
      camTgt = lerpV(v3(-5.7, 0.2, 5.9), v3(-6.0, 0.2, 5.5), u);
      fov = 35;
      focus = 21.0;

      // Keep gold front-left reference path visible so viewers see BOTH vehicles use the exact same front path!
      guides.tightFL.setRange(0.5, 22.0, TIGHT_BUS_PATH.ds, 0.78);

      if (t < 29.45) {
        // 6a: Compact Indian hatchback drives the corner first -> emerald rear trail clears the kerb!
        bus.root.visible = false;
        car.root.visible = true;
        const cU = easeInOut(seg(t, L[5], 29.45));
        const sCar = lerp(3.2, 20.5, cU);
        const cSt = samplePath(CAR_PATH, sCar);
        car.setPose(cSt);

        guides.carRL.setRange(1.5, sCar, CAR_PATH.ds, 0.96);

        // Glowing green wheelbase caliper on top of the car (2.5 m)
        guides.carCaliper.group.visible = true;
        guides.carCaliper.group.position.set(cSt.xr, 1.66, cSt.zr);
        guides.carCaliper.group.rotation.y = cSt.yaw;

        const mA = seg(t, L[5] + 0.25, L[5] + 0.65);
        metric = ['Car Wheelbase · 2.5 m', 470, 415, mA];
      } else {
        // 6b: Keep car's safe green rear trail glowing on road; bus enters on SAME front path with huge Wheelbase!
        const bU = easeInOut(seg(t, 29.45, L[6]));
        const sBus = lerp(3.6, 16.4, bU);
        const bSt = samplePath(TIGHT_BUS_PATH, sBus);
        bus.root.visible = true;
        bus.setPose(bSt);

        // Keep parked car visible near top-left exit so scale contrast reads effortlessly!
        car.root.visible = true;
        car.setPose(samplePath(CAR_PATH, 21.8));

        guides.carRL.setRange(1.5, 22.0, CAR_PATH.ds, 0.88);
        guides.tightRL.setRange(1.5, sBus, TIGHT_BUS_PATH.ds, 0.98);

        // Glowing golden wheelbase caliper bar atop the bus (5.8 m!)
        const calA = seg(t, 29.65, 30.15);
        guides.busCaliper.group.visible = true;
        guides.busCaliper.group.position.set(bSt.xr, 3.35, bSt.zr);
        guides.busCaliper.group.rotation.y = bSt.yaw;
        guides.busCaliper.mat.opacity = 0.96 * calA;

        const busMidWorld = bus.localToWorld(0, 3.45, -BUS.wheelbase * 0.5);
        tag = ['Wheelbase · 5.8 m', busMidWorld, 470, 515, calA];
        metric = ['Car 2.5 m  vs  Bus 5.8 m', 470, 415, calA];
      }
    }

    // ==================== BEAT 7 · PAYOFF: WIDE TURN & CLEAN KERB PASS (34.267 – 42.233 s) ====================
    else if (t < L[7]) {
      if (t < 39.25) {
        // 7a: Overhead shows the driver pulling deeper into the junction before turning wide!
        const u = seg(t, L[6], 39.25);
        const s = lerp(2.0, 12.6, easeInOut(u));
        bus.setPose(samplePath(WIDE_BUS_PATH, s));

        guides.wideFL.setRange(0.5, s, WIDE_BUS_PATH.ds, 0.90);
        guides.wideRL.setRange(1.5, s, WIDE_BUS_PATH.ds, 0.96 * seg(t, 35.8, 36.5));

        camPos = lerpV(v3(-5.1, 22.0, 10.4), v3(-5.8, 20.2, 8.6), u);
        camTgt = lerpV(v3(-5.5, 0.2, 6.0), v3(-5.8, 0.2, 5.4), u);
        fov = 35;
        focus = 21.0;
      } else {
        // 7b: EXACT match-cut to Beat 1 footpath POV camera -> twin rear tyre glides cleanly past the yellow stripe!
        const u = seg(t, 39.25, L[7]);
        const s = lerp(11.4, 16.0, easeOut(u * 0.94));
        bus.setPose(samplePath(WIDE_BUS_PATH, s));
        guides.wideRL.setRange(1.5, s, WIDE_BUS_PATH.ds, 0.82);

        flash = 0.30 * (1 - seg(t, 39.25, 39.43));
        camPos = lerpV(KERB_CAM_A, KERB_CAM_B, 0.12 + u * 0.80);
        camTgt = lerpV(v3(-5.15, 0.58, 5.35), v3(-5.45, 0.62, 5.05), u);
        fov = 38;
        focus = 4.6;

        // Green check pops right as the rear tyre clears the stripe cleanly (~40.35 s)!
        if (t >= 40.35) {
          marker = ['✓', 470, 520];
        }
      }
    }

    // ==================== BEAT 8 · RECAP (42.233 – 46.500 s) ====================
    else if (t < L[8]) {
      const u = seg(t, L[7], L[8]);
      const s = lerp(16.6, 24.4, u);
      const st = samplePath(WIDE_BUS_PATH, s);
      bus.setPose(st);

      // Smooth rising golden-hour 3/4 tracking shot alongside the complete sunlit bus!
      const k = easeInOut(u);
      const busCenter = v3(st.xr - 2.4 * Math.sin(st.yaw), 1.45, st.zr - 2.4 * Math.cos(st.yaw));
      const startOff = v3(4.2, 1.8, 5.2);
      const endOff = v3(2.5, 4.2, 8.8);
      camPos = busCenter.clone().add(lerpV(startOff, endOff, k));
      camTgt = busCenter.clone();
      fov = lerp(36, 38, k);
      focus = 9.5;
    }

    // ==================== BEAT 9 · SUBSCRIBE CTA (46.500 – 52.200 s) ====================
    else {
      const u = seg(t, L[8], timing.duration);
      const s = lerp(24.4, 33.8, u);
      const st = samplePath(WIDE_BUS_PATH, s);
      bus.setPose(st);

      // Continuous smooth sunlit tracking orbit around the moving bus while SUBSCRIBE pill clicks & bell rings!
      const busCenter = v3(st.xr - 2.2 * Math.sin(st.yaw), 1.45, st.zr - 2.2 * Math.cos(st.yaw));
      const ang = lerp(0.28, 0.92, u);
      const dist = lerp(9.2, 10.6, u);
      camPos = busCenter.clone().add(v3(Math.sin(ang) * dist, lerp(4.2, 4.9, u), Math.cos(ang) * dist));
      camTgt = busCenter.clone().add(v3(0, 0.35, 0));
      fov = 38;
      focus = dist;
    }

    // Apply camera state (force=true so camera.matrixWorldInverse is 100% deterministic for HUD projections!)
    camera.fov = fov;
    camera.position.copy(camPos);
    camera.lookAt(camTgt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    // Update all HUD elements (captions, hook, part leader, metrics, outcome, subscribe CTA)
    updateTitles(t, { tag, metric, marker, flash });

    return { dark, darkMix, focus, blur, part, edgeAlpha };
  };
}
