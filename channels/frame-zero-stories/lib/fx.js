// Effects for the Emden Short: fire, smoke, explosions, muzzle flashes, tracers, splashes, searchlight, torpedo wake.
// Every effect is { group, update(t, ...) } and is a pure function of its inputs: particles are GPU billboards whose
// position is computed in the vertex shader from (time, per-particle seed), never stepped. Transparent parts are on
// FX_LAYER. Lights stay in the scene with intensity 0 when idle (toggling lights recompiles every lit shader).
//
//   makeFire({ size = 10 (base radius m), height = size*3, seed, light = true, lightIntensity })   update(t, intensity 0..1)
//   makeSmoke({ seed, rate = 1, rise = 5, spread = .35, wind = [3,0,0], color = 'black'|'grey'|'white'|hex, size = 8,
//               life = 14, opacity = .9, litBy: { color, strength = 1, height = 40 } | null })      update(t, intensity 0..1)
//   makeExplosion({ size = 10 (fireball radius), seed, light = true, smoke = true, wind = [2,0,0], ground = .3 (world y of the
//        shockwave ring) })   update(t, t0)
//   makeMuzzleFlash({ size = 1, seed, smoke = true, light = false })   (+Z = barrel axis)           update(t, fireTimes[])
//   makeTracer({ shots: [{ from, to, t0, dur, arc }] | from, to, t0, dur, arc, width = .6, tail = .08 (fraction of the path),
//        color, intensity })   update(t)   (width in m, clamped to ~2.5..10 px on screen)
//        tracer.setShots(shots) replaces the list; from/to are THREE.Vector3 or [x,y,z] in the tracer group's frame
//   makeSplash({ size = 1 (1 → 22 m column), seed })                                                   update(t, t0)
//   makeSearchlight({ length = 600, radius = 20, color, seed, light = false, lightIntensity = 40 })   (+Z = aim)
//        update(t, { on = 1, flicker = 0 }); setHit(worldPoint | null) → clips the beam there and places .hotspot
//        (add .hotspot to the scene yourself; it is a world-space object). .light is a SpotLight if light: true.
//   makeTorpedoWake({ from, to, t0, dur, width = 3, seed })   (world xz; rides the swell)              update(t)
import * as THREE from 'three';
import { rng, hash1, noise1, clamp01, fxLayer, FX_LAYER, PAL } from './core.js';
import { makeWaterDecalMaterial, NOISE_GLSL } from './sea.js';

const TAU = Math.PI * 2;
const V3 = a => (a && a.isVector3 ? a.clone() : new THREE.Vector3(...(a || [0, 0, 0])));
const fogU = () => ({ fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 2000 } });
const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);

// ---------------------------------------------------------------- puff atlas (2×2 lumpy cumulus blobs, drawn once)
let PUFF = null;
function puffTex() {
  if (PUFF) return PUFF;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = rng(77);
  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * 128 + 64, oy = Math.floor(cell / 2) * 128 + 64;
    for (let i = 0; i < 22; i++) {
      const a = r() * TAU, d = Math.pow(r(), .7) * 30, x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d * .85, rad = 14 + r() * 22 * (1 - d / 45);
      const v = Math.floor(205 + r() * 50);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${v},${v},${v},.95)`); gr.addColorStop(.55, `rgba(${v},${v},${v},.7)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    }
  }
  PUFF = new THREE.CanvasTexture(c); PUFF.colorSpace = THREE.NoColorSpace; return PUFF;
}

// ---------------------------------------------------------------- GPU billboard particles
// body: GLSL defining  void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit)
// r = 4 static randoms per particle, idx = i / count. P in the group's local frame, S = half... full width/height in metres.
const HASH_GLSL = `float hh(float x) { return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
vec4 cyc4(vec4 r, float c) { return vec4(hh(c * 1.31 + r.x * 91.7), hh(c * 2.17 + r.y * 57.3), hh(c * .73 + r.z * 33.1), hh(c * 3.7 + r.w * 71.9)); }`;
const P_VS = body => `
attribute vec4 aR; attribute float aI;
uniform float uTime, uPx;
varying vec2 vUv; varying vec4 vC; varying vec3 vLit; varying float vFog, vRot, vR;
${HASH_GLSL}
${body}
void main() {
  vec3 P; vec2 S; float rot = 0.; vec4 C = vec4(1.); vec3 lit = vec3(0.);
  particle(aR, aI, P, S, rot, C, lit);
  vec4 mv = modelViewMatrix * vec4(P, 1.);
  S = max(S, vec2(-mv.z * uPx));                  // never thinner than ~2 px (sparks far away still read)
  mv.xy += position.xy * S;
  vUv = position.xy + .5; vC = C; vLit = lit; vFog = -mv.z; vRot = rot; vR = aR.w;
  gl_Position = projectionMatrix * mv;
  if (C.a <= .002) gl_Position = vec4(0., 0., 2., 1.);
}`;
const FOG_F = `
#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity;
float fogF() { float d = fogDensity * vFog; return 1. - exp(-d * d); }
#else
vec3 fogColor = vec3(0.); float fogF() { return 0.; }
#endif`;
const P_FS = {
  puff: `uniform sampler2D uTex; varying vec2 vUv; varying vec4 vC; varying vec3 vLit; varying float vFog, vRot, vR;
${FOG_F}
void main() {
  vec2 uv = vUv - .5; float c = cos(vRot), s = sin(vRot); vec2 tu = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y) + .5;
  vec2 cell = vec2(step(.5, fract(vR * 2.)), step(.5, vR));
  vec4 tx = texture2D(uTex, clamp(tu, .01, .99) * .5 + cell * .5);
  float shade = mix(.6, 1.12, vUv.y) * (.78 + .3 * tx.r);
  vec3 col = vC.rgb * shade + vLit * pow(clamp(1. - vUv.y, 0., 1.), 1.3) * (.55 + .45 * tx.r);
  float a = tx.a * vC.a; if (a < .004) discard;
  col = mix(col, fogColor, fogF());
  gl_FragColor = vec4(col, a);
}`,
  fire: `uniform sampler2D uTex; varying vec2 vUv; varying vec4 vC; varying vec3 vLit; varying float vFog, vRot, vR;
${FOG_F}
void main() {
  vec2 uv = vUv - .5; float c = cos(vRot), s = sin(vRot); vec2 tu = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y) + .5;
  vec2 cell = vec2(step(.5, fract(vR * 2.)), step(.5, vR));
  vec4 tx = texture2D(uTex, clamp(tu, .01, .99) * .5 + cell * .5);
  vec3 col = vC.rgb * (.75 + .35 * tx.r) + vLit * pow(tx.a, 3.);
  float a = tx.a * vC.a; if (a < .004) discard;
  gl_FragColor = vec4(col * (1. - fogF() * .8), a);
}`,
  glow: `varying vec2 vUv; varying vec4 vC; varying vec3 vLit; varying float vFog, vRot, vR;
${FOG_F}
void main() {
  float d = length(vUv - .5) * 2.; float a = exp(-d * d * 3.5) * (1. - smoothstep(.75, 1., d)) + vLit.x * exp(-d * d * 40.);
  gl_FragColor = vec4(vC.rgb * a * vC.a * (1. - fogF()), 1.);
}`,
  flame: `uniform sampler2D uTex; varying vec2 vUv; varying vec4 vC; varying vec3 vLit; varying float vFog, vRot, vR;
${FOG_F}
void main() {
  vec2 cell = vec2(step(.5, fract(vR * 2.)), step(.5, vR));
  vec4 tx = texture2D(uTex, clamp(vUv, .01, .99) * .5 + cell * .5);
  float a = tx.a * vC.a * smoothstep(0., .35, vUv.y + .1);
  vec3 col = vC.rgb * a + vec3(1., .85, .55) * pow(tx.a, 4.) * vC.a * vLit.x;
  gl_FragColor = vec4(col * (1. - fogF()), 1.);
}`,
};
function sprites({ count, body, uniforms = {}, mode = 'puff', seed = 1, renderOrder = 5, depthTest = true }) {
  const plane = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.instanceCount = count;
  const r = rng(seed * 7919 + 13), aR = new Float32Array(count * 4), aI = new Float32Array(count);
  for (let i = 0; i < count; i++) { for (let k = 0; k < 4; k++) aR[i * 4 + k] = r(); aI[i] = i / count; }
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4)); g.setAttribute('aI', new THREE.InstancedBufferAttribute(aI, 1));
  const u = { ...fogU(), uTime: { value: 0 }, uPx: { value: .0009 }, uTex: { value: mode === 'glow' ? null : puffTex() }, ...uniforms };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: P_VS(body), fragmentShader: P_FS[mode], transparent: true, depthWrite: false, depthTest,
    fog: true, blending: (mode === 'puff' || mode === 'fire') ? THREE.NormalBlending : THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = renderOrder; mesh.layers.set(FX_LAYER);
  return { mesh, u };
}
const colorOf = c => new THREE.Color(({ black: '#1F1A1A', grey: '#6E6A68', gray: '#6E6A68', white: '#E9E6E1' })[c] || c);
const SMOKE_BODY = `
uniform float uLife, uRise, uSpread, uSize, uOpacity, uInt, uLitStr, uLitH;
uniform vec3 uWind, uCol, uLitCol;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float tt = uTime + r.x * uLife, cy = floor(tt / uLife), a = tt - cy * uLife, u = a / uLife;
  vec4 q = cyc4(r, cy);
  float y = uRise * a * (1. - .28 * u);
  vec2 dir = normalize(q.xy - .5 + 1e-3);
  P = vec3(dir.x, 0., dir.y) * (uSize * .45 * q.z + uSpread * y * (.35 + .65 * q.w)) + vec3(0., y, 0.)
    + uWind * a * (.2 + .8 * u) * (.8 + .4 * q.z);
  P.x += sin(a * .5 + q.x * 6.3) * uSize * .3; P.z += cos(a * .45 + q.y * 6.3) * uSize * .3;
  float s = uSize * (.45 + 2. * u) * (.55 + .7 * q.y); S = vec2(s);
  rot = q.x * 6.283 + a * .15 * (q.y - .5);
  float on = smoothstep(r.z - .15, r.z, uInt);
  C = vec4(uCol * (.85 + .3 * q.w), smoothstep(0., .06, u) * pow(1. - u, 1.2) * uOpacity * on);
  lit = uLitCol * uLitStr * exp(-y / uLitH);
}`;

// ---------------------------------------------------------------- smoke
export function makeSmoke({ seed = 1, rate = 1, rise = 5, spread = .35, wind = [3, 0, 0], color = 'black', size = 8, life = 14, opacity = .9, litBy = null } = {}) {
  const count = Math.max(8, Math.round(130 * rate));
  const { mesh, u } = sprites({ count, seed, body: SMOKE_BODY, mode: 'puff', uniforms: {
    uLife: { value: life }, uRise: { value: rise }, uSpread: { value: spread }, uSize: { value: size }, uOpacity: { value: opacity }, uInt: { value: 1 },
    uWind: { value: V3(wind) }, uCol: { value: colorOf(color) }, uLitCol: { value: new THREE.Color(litBy?.color ?? PAL.fire) },
    uLitStr: { value: litBy ? (litBy.strength ?? 1) : 0 }, uLitH: { value: litBy?.height ?? 40 } } });
  const group = new THREE.Group(); group.add(mesh); group.name = 'smoke';
  return { group, uniforms: u, update(t, intensity = 1) { u.uTime.value = t + 1000; u.uInt.value = intensity; mesh.visible = intensity > 0; } };
}

// ---------------------------------------------------------------- fire
export function makeFire({ size = 10, height, seed = 1, light = true, lightIntensity, wind = [1.5, 0, 0] } = {}) {
  const H = height ?? size * 3;
  const flames = sprites({ count: 110, seed, mode: 'fire', renderOrder: 6, uniforms: { uSize: { value: size }, uH: { value: H }, uInt: { value: 1 }, uWind: { value: V3(wind) } },
    body: `uniform float uSize, uH, uInt; uniform vec3 uWind;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float life = .8 + .7 * r.y; float tt = uTime + r.x * life, cy = floor(tt / life), a = tt - cy * life, u = a / life;
  vec4 q = cyc4(r, cy);
  float rr = sqrt(q.x) * uSize, an = q.y * 6.283; vec3 b = vec3(cos(an) * rr, 0., sin(an) * rr);
  float y = uH * pow(u, .85) * (.55 + .55 * q.z) * (1. - .55 * rr / uSize);
  P = b * (1. - .55 * u) + vec3(0., y + uSize * .15, 0.) + uWind * a * u;
  P.x += sin(a * 7. + q.w * 6.3) * uSize * .12 * u; P.z += cos(a * 6. + q.z * 6.3) * uSize * .12 * u;
  S = vec2(uSize * .6, uSize * 1.35) * (1. - .45 * u) * (.6 + .6 * q.w) * (.6 + .4 * uInt);
  float temp = (1. - u) * (1. - .45 * rr / uSize);
  vec3 c = mix(vec3(.75, .12, .02), vec3(1., .42, .07), smoothstep(.05, .45, temp));
  c = mix(c, vec3(1., .82, .45), smoothstep(.55, .9, temp));
  C = vec4(c * (.75 + .9 * temp), smoothstep(0., .08, u) * pow(1. - u, .9) * .8 * uInt * step(r.z, .25 + .75 * uInt));
  lit = vec3(1., .8, .45) * temp * .55; rot = (q.x - .5) * .5;
}` });
  const embers = sprites({ count: 70, seed: seed + 5, mode: 'glow', renderOrder: 7, uniforms: { uSize: { value: size }, uH: { value: H }, uInt: { value: 1 }, uWind: { value: V3(wind) } },
    body: `uniform float uSize, uH, uInt; uniform vec3 uWind;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float life = 2.5 + 2. * r.y; float tt = uTime + r.x * life, cy = floor(tt / life), a = tt - cy * life, u = a / life;
  vec4 q = cyc4(r, cy);
  float rr = sqrt(q.x) * uSize * .9, an = q.y * 6.283;
  P = vec3(cos(an) * rr, uSize * .5 + uH * 2.2 * u * (.5 + .7 * q.z), sin(an) * rr) + uWind * a * 1.6;
  P.x += sin(a * 2.3 + q.w * 9.) * uSize * .5 * u; P.z += cos(a * 1.9 + q.z * 9.) * uSize * .5 * u;
  S = vec2(.22 + .25 * q.w) * (uSize / 10.);
  float fl = .6 + .4 * sin(a * 23. + q.x * 40.);
  C = vec4(vec3(1., .55, .15) * 7. * fl, (1. - u) * uInt);
}` });
  const glow = sprites({ count: 2, seed: seed + 9, mode: 'glow', renderOrder: 4, uniforms: { uSize: { value: size }, uK: { value: 1 } },
    body: `uniform float uSize, uK;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  P = vec3(0., uSize * (.4 + idx * 1.2), 0.); S = vec2(uSize * (5.5 - idx * 1.5));
  C = vec4(vec3(1., .42, .1) * (.22 - idx * .1), uK);
}` });
  const group = new THREE.Group(); group.name = 'fire'; group.add(glow.mesh, flames.mesh, embers.mesh);
  let pl = null;
  if (light) { pl = new THREE.PointLight(PAL.fire, 0, size * 30, 1.3); pl.position.set(0, size * .9, 0); group.add(pl); }
  const LI = lightIntensity ?? size * size * 1.2;
  return {
    group, light: pl,
    update(t, intensity = 1) {
      const k = clamp01(intensity), fl = .8 + .14 * noise1(t * 9, seed) + .06 * noise1(t * 23, seed + 3);
      for (const s of [flames, embers, glow]) { s.u.uTime.value = t + 500 + seed * 13; s.mesh.visible = k > 0; }
      flames.u.uInt.value = k; embers.u.uInt.value = k; glow.u.uK.value = k * fl;
      if (pl) pl.intensity = LI * k * fl;
    },
  };
}

// ---------------------------------------------------------------- explosion
export function makeExplosion({ size = 10, seed = 1, light = true, smoke = true, wind = [2, 0, 0], smokeColor = '#1C1615', ground = .3 } = {}) {
  const common = { uSize: { value: size }, uAge: { value: -1 } };
  const flash = sprites({ count: 2, seed, mode: 'glow', renderOrder: 9, uniforms: { ...common },
    body: `uniform float uSize, uAge;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float a = uAge; float k = a < 0. ? 0. : (a < .045 ? 1. : exp(-(a - .045) / .035));
  P = vec3(0., uSize * .4, 0.); S = vec2(uSize * (idx < .5 ? 2.4 : 4.5));
  C = vec4((idx < .5 ? vec3(1., .97, .9) * 9. : vec3(1., .8, .55) * 1.3), k); lit = vec3(idx < .5 ? 1. : 0.);
}` });
  const fire = sprites({ count: 46, seed: seed + 1, mode: 'fire', renderOrder: 8, uniforms: { ...common },
    body: `uniform float uSize, uAge;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float a = uAge;
  vec3 dir = normalize(vec3(r.x - .5, abs(r.y - .5) * 1.5 + .12, r.z - .5));
  float e = 1. - pow(1. - clamp(a / .45, 0., 1.), 3.);
  P = dir * uSize * e * (.35 + .75 * r.w) + vec3(0., uSize * (.3 + .55 * a), 0.);
  S = vec2(uSize * (.55 + .55 * sqrt(clamp(a, 0., 1.6))) * (.6 + .5 * r.x));
  float T = exp(-max(a, 0.) / .3);
  vec3 c = mix(vec3(.7, .12, .02), vec3(1., .42, .06), smoothstep(.04, .35, T)); c = mix(c, vec3(1., .9, .72), smoothstep(.5, .9, T));
  C = vec4(c * (1. + 1.4 * T), step(0., a) * (1. - smoothstep(.5, 1.5, a * (.75 + .5 * r.y))) * .9);
  lit = vec3(1., .9, .6) * T * 2.; rot = r.z * 6.283;
}` });
  const sparks = sprites({ count: 50, seed: seed + 2, mode: 'glow', renderOrder: 9, uniforms: { ...common },
    body: `uniform float uSize, uAge;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float a = max(uAge, 0.);
  float an = r.x * 6.283, el = .15 + r.y * 1.25;
  vec3 v = vec3(cos(an) * cos(el), sin(el), sin(an) * cos(el)) * uSize * (2.2 + 3.5 * r.z);
  P = v * a + vec3(0., -4.9 * a * a + uSize * .4, 0.);
  S = vec2(uSize * .05 * (1. + r.w));
  C = vec4(vec3(1., .7, .3) * 9., step(0., uAge) * exp(-a / (.5 + .9 * r.w)) * step(0., P.y + 1.));
}` });
  const parts = [flash, fire, sparks];
  let sm = null;
  if (smoke) {
    sm = sprites({ count: 54, seed: seed + 3, mode: 'puff', renderOrder: 6, uniforms: { ...common, uWind: { value: V3(wind) }, uCol: { value: new THREE.Color(smokeColor) } },
      body: `uniform float uSize, uAge; uniform vec3 uWind, uCol;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float st = .1 + .3 * r.x, a = uAge - st;
  vec3 dir = normalize(vec3(r.y - .5, abs(r.z - .5) * 1.2 + .1, r.w - .5));
  float aa = max(a, 0.);
  float e = 1. - pow(1. - clamp(aa / 1.6, 0., 1.), 3.);
  P = dir * uSize * (.6 + 1.1 * e) * (.5 + .6 * r.x) + vec3(0., uSize * (.5 + .55 * aa - .012 * aa * aa), 0.) + uWind * aa;
  S = vec2(uSize * (.75 + .32 * aa) * (.7 + .5 * r.y));
  rot = r.z * 6.283 + aa * .2 * (r.w - .5);
  C = vec4(uCol * (.8 + .4 * r.z), step(0., a) * smoothstep(0., .3, aa) * (1. - smoothstep(5., 12., aa)) * .95);
  lit = vec3(1., .4, .08) * 1.3 * exp(-aa / .45);
}` });
    parts.push(sm);
  }
  // shockwave ring on the ground / water
  const ringMat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uK; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = smoothstep(.7, .93, d) * (1. - smoothstep(.93, 1., d)); gl_FragColor = vec4(vec3(1., .88, .7) * a * uK * 1.1, 1.); }' });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = .4; ring.layers.set(FX_LAYER);
  // debris chunks (solid, lit)
  const DN = 26, debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x2A2422, roughness: .9 }), DN);
  debris.frustumCulled = false; const r = rng(seed * 31 + 7), dv = [];
  for (let i = 0; i < DN; i++) { const an = r() * TAU, el = .35 + r() * 1.1, sp = size * (1.6 + r() * 2.6);
    dv.push({ v: new THREE.Vector3(Math.cos(an) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(an) * Math.cos(el) * sp), s: size * (.03 + r() * .07), w: new THREE.Vector3(r(), r(), r()).multiplyScalar(8) }); }
  const group = new THREE.Group(); group.name = 'explosion';
  for (const p of parts) group.add(p.mesh); group.add(ring, debris);
  let pl = null;
  if (light) { pl = new THREE.PointLight(0xFFB070, 0, size * 40, 1.2); pl.position.set(0, size * .6, 0); group.add(pl); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  return {
    group, light: pl,
    update(t, t0) {
      const a = t - t0, on = a >= 0 && a < 14;
      for (const p of parts) { p.u.uAge.value = a; p.mesh.visible = on; }
      fire.mesh.visible = on && a < 1.6; flash.mesh.visible = on && a < .35; sparks.mesh.visible = on && a < 4;
      group.updateWorldMatrix(true, false); ring.position.y = (ground - group.matrixWorld.elements[13]) / (group.matrixWorld.elements[5] || 1);
      ring.visible = on && a < .55; const k = clamp01(a / .5); ring.scale.setScalar(size * (.5 + 7.5 * easeOut(k))); ringMat.uniforms.uK.value = Math.pow(1 - k, 2);
      debris.visible = on && a < 6;
      if (debris.visible) for (let i = 0; i < DN; i++) {
        const d = dv[i]; pos.copy(d.v).multiplyScalar(a); pos.y += size * .4 - 4.9 * a * a;
        const s = pos.y < -1 ? 0 : d.s; e.set(d.w.x * a, d.w.y * a, d.w.z * a); q.setFromEuler(e); sc.setScalar(s);
        debris.setMatrixAt(i, m4.compose(pos, q, sc));
      }
      debris.instanceMatrix.needsUpdate = true;
      if (pl) pl.intensity = !on ? 0 : size * size * 4 * ((a < .05 ? 1 : Math.exp(-(a - .05) / .06)) + .35 * Math.exp(-a / .5) * (.85 + .15 * noise1(t * 20, seed)));
    },
  };
}

// ---------------------------------------------------------------- muzzle flash
export function makeMuzzleFlash({ size = 1, seed = 1, smoke = true, light = false, smokeColor = '#ECE8E2' } = {}) {
  const uAges = { value: [1e3, 1e3, 1e3, 1e3] };
  const flash = sprites({ count: 9, seed, mode: 'glow', renderOrder: 9, uniforms: { uSize: { value: size }, uAges },
    body: `uniform float uSize; uniform float uAges[4];
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float a = uAges[0]; float k = a < 0. ? 0. : (a < .035 ? 1. : exp(-(a - .035) / .03));
  float i = floor(idx * 9. + .5);
  if (i < 6.) { P = vec3(0., 0., uSize * (.4 + i * 1.05)); S = vec2(uSize * (2.4 - i * .3)); C = vec4(mix(vec3(1., .9, .65), vec3(1., .5, .12), i / 5.) * (4.5 - i * .6), k); }
  else { float an = (i - 6.) * 2.094 + r.x; P = vec3(cos(an), sin(an), .3) * uSize * 1.4; S = vec2(uSize * 2.); C = vec4(vec3(1., .6, .2) * 4., k); }
  lit = vec3(i < 1. ? 1. : 0.);
}` });
  const parts = [flash];
  if (smoke) parts.push(sprites({ count: 48, seed: seed + 1, mode: 'puff', renderOrder: 6, uniforms: { uSize: { value: size }, uAges, uCol: { value: new THREE.Color(smokeColor) } },
    body: `uniform float uSize; uniform float uAges[4]; uniform vec3 uCol;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  int sl = int(floor(idx * 4.)); float a = uAges[sl];
  float aa = max(a, 0.);
  float out_ = (1. - exp(-aa * 3.5)) * uSize * (3. + 9. * r.y);
  P = vec3((r.x - .5) * uSize * (1. + 2. * aa), (r.z - .5) * uSize * (1. + 2. * aa) + aa * uSize * .6, out_ + uSize * 1.2);
  S = vec2(uSize * (1.3 + 2.6 * sqrt(aa)) * (.6 + .6 * r.w));
  rot = r.x * 6.283;
  C = vec4(uCol * (.85 + .2 * r.w), step(0., a) * smoothstep(0., .04, aa) * (1. - smoothstep(.6, 3.2, aa)) * .75);
  lit = vec3(1., .6, .25) * 3. * exp(-aa / .08);
}` }));
  const group = new THREE.Group(); group.name = 'muzzleFlash'; for (const p of parts) group.add(p.mesh);
  let pl = null; if (light) { pl = new THREE.PointLight(0xFFC080, 0, size * 60, 1.5); pl.position.set(0, 0, size * 2); group.add(pl); }
  return {
    group, light: pl,
    update(t, fireTimes = []) {
      const past = fireTimes.filter(x => x <= t).sort((a, b) => b - a).slice(0, 4);
      const ag = [0, 1, 2, 3].map(i => (past[i] !== undefined ? t - past[i] : 1e3));
      uAges.value = ag; for (const p of parts) p.u.uAges.value = ag;
      flash.mesh.visible = ag[0] < .3; if (parts[1]) parts[1].mesh.visible = ag.some(a => a < 3.5);
      if (pl) pl.intensity = ag[0] < .3 ? size * size * 60 * (ag[0] < .035 ? 1 : Math.exp(-(ag[0] - .035) / .03)) : 0;
    },
  };
}

// ---------------------------------------------------------------- tracers (many shells, one draw)
const TR_VS = `
attribute vec3 aFrom, aTo, aT;
uniform float uTime, uTail, uWidth, uPx, uMaxPx;
varying vec2 vQ; varying float vFog, vK;
vec3 path(float s) { return mix(aFrom, aTo, s) + vec3(0., aT.z * 4. * s * (1. - s), 0.); }
void main() {
  float u = (uTime - aT.x) / aT.y;
  if (u < 0. || u > 1.) { gl_Position = vec4(0., 0., 2., 1.); return; }
  float al = position.x + .5;
  vec3 hd = (modelViewMatrix * vec4(path(u), 1.)).xyz, tl = (modelViewMatrix * vec4(path(max(u - uTail, 0.)), 1.)).xyz;
  vec3 dir = normalize(hd - tl + vec3(1e-4));
  vec3 c = mix(tl, hd, al);
  float w = clamp(uWidth, -c.z * uPx, -c.z * uMaxPx) * (.35 + .65 * al);
  c += dir * w * .6 * step(.99, al);
  vec3 sd = cross(dir, normalize(c)); float sl = length(sd);
  vec3 side = sl > 1e-3 ? sd / sl : vec3(1., 0., 0.);   // shell flying straight along the view ray
  c += side * position.y * w;
  vQ = vec2(al, position.y * 2.); vFog = -c.z; vK = smoothstep(1., .96, u);
  gl_Position = projectionMatrix * vec4(c, 1.);
}`;
const TR_FS = `uniform vec3 uCol; varying vec2 vQ; varying float vFog, vK;
${FOG_F}
void main() { float a = pow(clamp(vQ.x, 0., 1.), 1.6) * (1. - vQ.y * vQ.y); a += smoothstep(.85, 1., vQ.x) * (1. - abs(vQ.y)) * 1.5;
  gl_FragColor = vec4(uCol * a * vK * (1. - fogF() * .7), 1.); }`;
export function makeTracer({ shots, from, to, t0 = 0, dur = 2, arc = 40, width = .6, tail = .08, color = '#FFB45A', intensity = 7, seed = 1 } = {}) {
  const plane = new THREE.PlaneGeometry(1, 1, 8, 1), g = new THREE.InstancedBufferGeometry();
  g.index = plane.index; g.setAttribute('position', plane.attributes.position);
  const u = { ...fogU(), uTime: { value: 0 }, uTail: { value: tail }, uWidth: { value: width }, uPx: { value: .0009 }, uMaxPx: { value: .0035 },
    uCol: { value: new THREE.Color(color).multiplyScalar(intensity) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: TR_VS, fragmentShader: TR_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.layers.set(FX_LAYER);
  function setShots(list) {
    const n = Math.max(1, list.length), A = new Float32Array(n * 3), B = new Float32Array(n * 3), T = new Float32Array(n * 3);
    list.forEach((s, i) => { V3(s.from).toArray(A, i * 3); V3(s.to).toArray(B, i * 3); T[i * 3] = s.t0 ?? 0; T[i * 3 + 1] = s.dur ?? 2; T[i * 3 + 2] = s.arc ?? 40; });
    if (!list.length) T[1] = 1, T[0] = -1e6;
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aTo', new THREE.InstancedBufferAttribute(B, 3));
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 3)); g.instanceCount = n;
  }
  setShots(shots || (from && to ? [{ from, to, t0, dur, arc }] : []));
  const group = new THREE.Group(); group.name = 'tracers'; group.add(mesh);
  return { group, setShots, uniforms: u, update(t) { u.uTime.value = t; } };
}

// ---------------------------------------------------------------- shell splash (tall white water column)
export function makeSplash({ size = 1, seed = 1, color = '#F4F7F8' } = {}) {
  const H = 22 * size;
  const col = sprites({ count: 120, seed, mode: 'puff', renderOrder: 6, uniforms: { uSize: { value: size }, uH: { value: H }, uAge: { value: -1 }, uCol: { value: new THREE.Color(color) } },
    body: `uniform float uSize, uH, uAge; uniform vec3 uCol;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float a = max(uAge, 0.);
  float ta = 1.15, gg = 2. * uH / (ta * ta);
  float vy = gg * ta * (.3 + .7 * pow(r.x, .45));
  float y = vy * a - .5 * gg * a * a;
  float an = r.z * 6.283, rr = uSize * (.6 + 2.6 * r.y * r.y) * (1. + a * .7);
  P = vec3(cos(an) * rr, max(y, 0.) + uSize, sin(an) * rr);
  S = vec2(uSize * (2. + 2.2 * a) * (.5 + .7 * r.w));
  rot = r.x * 6.283 + a * (r.y - .5);
  C = vec4(uCol, step(0., uAge) * smoothstep(0., .04, a) * (1. - smoothstep(1.6, 4., a)) * smoothstep(-3., 0., y) * .92);
}` });
  const ringMat = makeWaterDecalMaterial({ lift: .2, uniforms: { uAge: { value: -1 }, uSize: { value: size }, uCol: { value: new THREE.Color(color) } },
    fragment: `uniform float uAge, uSize; uniform vec3 uCol;
void main() { if (uAge < 0.) discard; float a = uAge; float d = length(vL.xz);
  float R = uSize * (3. + 11. * (1. - exp(-a / 1.6)));
  float n = fbm2(vL.xz * .4 / uSize + 3.);
  float disc = smoothstep(R, R * .75, d) * (smoothstep(R * .35, R * .9, d) * .7 + .3 + .5 * exp(-a / .6));
  float al = disc * smoothstep(.3, .6, n + .25) * exp(-a / 3.5);
  gl_FragColor = vec4(uCol, al * (1. - fogFactor())); }` });
  const ringGeo = new THREE.PlaneGeometry(32 * size, 32 * size, 24, 24); ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, ringMat); ring.frustumCulled = false; ring.renderOrder = 3; ring.layers.set(FX_LAYER);
  const group = new THREE.Group(); group.name = 'splash'; group.add(ring, col.mesh);
  return {
    group,
    update(t, t0) {
      const a = t - t0, on = a >= 0 && a < 9;
      col.u.uAge.value = a; ringMat.uniforms.uAge.value = a; ringMat.uniforms.uTime.value = t; col.mesh.visible = on && a < 5.2; ring.visible = on;
    },
  };
}

// ---------------------------------------------------------------- searchlight
const BEAM_VS = `varying float vZ; varying vec3 vN, vV; varying float vFog;
void main() { vZ = position.z; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vFog = -mv.z;
  gl_Position = projectionMatrix * mv; }`;
const BEAM_FS = `uniform float uL, uK; uniform vec3 uCol; varying float vZ; varying vec3 vN, vV; varying float vFog;
${FOG_F}
void main() { float z = clamp(vZ / uL, 0., 1.); float f = abs(dot(normalize(vN), normalize(vV)));
  float core = pow(clamp(f, 0., 1.), 1.8); float a = core * (1. - z * .6) * (.45 + .55 * exp(-z * 5.)) * smoothstep(1., .93, z);
  gl_FragColor = vec4(uCol * a * uK * (1. - fogF() * .6), 1.); }`;
export function makeSearchlight({ length = 600, radius = 20, color = '#EEF3FF', seed = 1, light = false, lightIntensity = 40, lens = .9 } = {}) {
  const L = length;
  const coneG = new THREE.CylinderGeometry(lens * .7, radius, L, 48, 24, true); coneG.translate(0, -L / 2, 0); coneG.rotateX(-Math.PI / 2);
  const bu = { ...fogU(), uL: { value: L }, uK: { value: 1 }, uCol: { value: new THREE.Color(color).multiplyScalar(1.1) } };
  const beamMat = new THREE.ShaderMaterial({ uniforms: bu, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true });
  const beam = new THREE.Mesh(coneG, beamMat); beam.renderOrder = 7; beam.frustumCulled = false;
  const motes = sprites({ count: 260, seed, mode: 'glow', renderOrder: 8, uniforms: { uL: { value: Math.min(L, 90) }, uR: { value: radius * Math.min(L, 90) / L }, uK: { value: 1 } },
    body: `uniform float uL, uR, uK;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  float z = fract(r.x + uTime * .004 * (r.y - .3)) * uL; float rad = (.15 + z / uL * uR) * sqrt(r.y);
  float an = r.z * 6.283 + uTime * .05 * (r.w - .5);
  P = vec3(cos(an) * rad, sin(an) * rad + sin(uTime * .3 + r.w * 9.) * .3, z);
  S = vec2(.05 + .07 * r.w);
  C = vec4(vec3(1.) * 2.2 * (1. - z / uL), uK * (.4 + .6 * sin(uTime * 2. + r.x * 30.) * .5 + .3));
}` });
  const lensS = sprites({ count: 2, seed: seed + 1, mode: 'glow', renderOrder: 9, uniforms: { uSz: { value: lens }, uK: { value: 1 } },
    body: `uniform float uSz, uK;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  vec3 wp = (modelMatrix * vec4(0., 0., 0., 1.)).xyz; vec3 ax = normalize((modelMatrix * vec4(0., 0., 1., 0.)).xyz);
  float face = dot(ax, normalize(cameraPosition - wp));
  float k = .25 + .75 * smoothstep(-.1, .9, face);
  P = vec3(0., 0., .15); S = vec2(uSz * (idx < .5 ? 2.2 : 9.) * (.6 + .4 * k));
  C = vec4((idx < .5 ? vec3(1.) * 16. : vec3(.85, .9, 1.) * 1.6), uK * k); lit = vec3(idx < .5 ? 1. : 0.);
}` });
  const group = new THREE.Group(); group.name = 'searchlight'; group.add(beam, motes.mesh, lensS.mesh);
  fxLayer(group);
  // hotspot where the beam lands (world space; add searchlight.hotspot to the scene)
  const hot = sprites({ count: 2, seed: seed + 2, mode: 'glow', renderOrder: 9, uniforms: { uR: { value: radius }, uK: { value: 0 } },
    body: `uniform float uR, uK;
void particle(vec4 r, float idx, out vec3 P, out vec2 S, out float rot, out vec4 C, out vec3 lit) {
  P = vec3(0.); S = vec2(uR * (idx < .5 ? 2.2 : 4.5)); C = vec4(vec3(1., .98, .92) * (idx < .5 ? .25 : .08), uK);
}` });
  const hotspot = new THREE.Group(); hotspot.name = 'searchlightHotspot'; hotspot.add(hot.mesh); hotspot.visible = false;
  let spot = null;
  if (light) {
    spot = new THREE.SpotLight(color, lightIntensity, 0, Math.atan(radius / L) * 1.25, .55, 0);
    spot.target.position.set(0, 0, L); group.add(spot, spot.target); spot.layers.set(0);
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  let hitDist = null;
  return {
    group, hotspot, light: spot,
    // aim the hotspot / clip the beam at a world point (the caller aims the anchor; this only measures the distance)
    setHit(p) {
      if (!p) { hitDist = null; hotspot.visible = false; beam.scale.setScalar(1); bu.uL.value = L; return; }
      group.updateWorldMatrix(true, false); group.getWorldPosition(_a); hitDist = _a.distanceTo(p);
      const s = Math.min(1.2, hitDist / L); beam.scale.setScalar(s); bu.uL.value = L;
      hotspot.position.copy(p).addScaledVector(_b.subVectors(_a, p).normalize(), Math.min(radius * hitDist / L, hitDist * .5)); hot.u.uR.value = radius * hitDist / L; hotspot.visible = true;
    },
    update(t, { on = 1, flicker = 0 } = {}) {
      const k = clamp01(+on) * (1 - flicker * (.5 + .5 * noise1(t * 14, seed)) * (hash1(Math.floor(t * 30) + seed) < .15 ? 1 : .3));
      bu.uK.value = k; motes.u.uK.value = k; lensS.u.uK.value = k; hot.u.uK.value = k * .8;
      for (const s of [motes, lensS, hot]) s.u.uTime.value = t;
      group.visible = k > 0.001; hotspot.visible = hitDist !== null && k > .001;
      if (spot) spot.intensity = lightIntensity * k;
    },
  };
}

// ---------------------------------------------------------------- torpedo wake
export function makeTorpedoWake({ from, to, t0 = 0, dur = 3, width = 3, seed = 1, color = '#F4F7F6' } = {}) {
  const A = V3(from), B = V3(to); A.y = B.y = 0;
  const len = A.distanceTo(B), W = width * 5;
  const geo = new THREE.PlaneGeometry(len, W, Math.max(40, Math.round(len / 2)), 6); geo.rotateX(-Math.PI / 2); geo.translate(len / 2, 0, 0);
  const mat = makeWaterDecalMaterial({ lift: .15, uniforms: { uLen: { value: len }, uW: { value: width }, uT0: { value: t0 }, uDur: { value: dur }, uSeed: { value: seed * 9.1 }, uCol: { value: new THREE.Color(color) } },
    fragment: `uniform float uLen, uW, uT0, uDur, uSeed; uniform vec3 uCol;
void main() {
  float u = (uTime - uT0) / uDur; float s = vL.x / uLen;
  if (u < 0. || s > u) discard;
  float age = (min(u, 1.) - s) * uDur + max(uTime - uT0 - uDur, 0.);
  float w = uW * (.35 + .65 * min(age / 2.5, 1.)) * (1. + age * .06);
  float c = abs(vL.z) / w;
  float n = fbm2(vec2(vL.x * .7 - uTime * 1.5, vL.z * 1.4) + uSeed), n2 = vnoise(vL.xz * 3.1 + uTime * 2.);
  float a = smoothstep(1., .35, c) * smoothstep(.2, .55, n * .8 + n2 * .4) * exp(-age / 6.);
  float head = exp(-sq((u * uLen - vL.x) / 3.)) * smoothstep(1.2, 0., c) * step(u, 1.);
  a = clamp(a + head, 0., 1.);
  gl_FragColor = vec4(uCol, a * (1. - fogFactor()));
}` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.layers.set(FX_LAYER);
  mesh.position.copy(A); mesh.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
  const group = new THREE.Group(); group.name = 'torpedoWake'; group.add(mesh);
  const head = new THREE.Vector3();
  return {
    group, head,   // head: world position of the torpedo at the last update
    update(t) { mat.uniforms.uTime.value = t; const u = clamp01((t - t0) / dur); head.lerpVectors(A, B, u); mesh.visible = t >= t0 && t < t0 + dur + 15; },
  };
}
