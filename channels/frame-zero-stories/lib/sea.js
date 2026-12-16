// Stylized ocean to the horizon + ship wake (Emden Short).
//
//   import { makeSea, makeWake } from './lib/sea.js';
//   const sea = makeSea('night');               // a PRESETS name or a preset object; sea.setPreset(p) switches look
//   scene.add(sea.mesh);  sea.update(t, camera) // every frame (the mesh follows the camera; waves are in world space)
//   sea.height(x, z, t) → metres above y = 0;  sea.slope(x, z, t) → { dx: ∂h/∂x, dz: ∂h/∂z }  (exactly the shader's swell)
//   sea.shipPose(x, z, yaw, t, length = 118, beam = 12) → { heave, pitch, roll }   (averaged over the hull, ship.js signs:
//        pitch + = bow up, roll + = starboard (+Z) side down → plain group: rotation.z = pitch, rotation.x = roll)
//   const wake = makeWake({ length: 118, width: 12, seed });  ship.group.add(wake.group);  wake.update(t, speedMps)
//
// Options: makeSea(preset, { swell = 1 (wave height ×), fogScale = .55 (sea fog vs scene FogExp2), radius = 5500 })
// The decal helpers (wake, torpedo wake, splash ring in fx.js) displace their vertices with the same waves, so they ride
// the swell instead of cutting into it.
import * as THREE from 'three';
import { PRESETS } from './presets.js';
import { rng, FX_LAYER } from './core.js';

// ---------------------------------------------------------------- the swell (shared by JS and GLSL)
const G = 9.81, SHARP = 1.6;
// [direction (rad), wavelength m, amplitude m]
const SWELL = [[.30, 92, .46], [-.55, 57, .30], [1.10, 37, .18], [-1.45, 23, .10], [2.35, 14.5, .055]];
const DETAIL = [[.9, 9.3, .03], [-.2, 6.1, .018], [2.0, 4.3, .013], [-1.9, 2.9, .009], [.4, 1.9, .006], [2.8, 1.3, .004], [-.9, .9, .003], [1.5, .62, .002]];
const mkW = ([a, L, A], i) => { const k = 2 * Math.PI / L; return { dx: Math.cos(a), dz: Math.sin(a), k, A, L, om: Math.sqrt(G * k) * .8, ph: i * 1.7 }; };
const WV = SWELL.map(mkW), WD = DETAIL.map((w, i) => mkW(w, i + 7));
// mean of 2·((sin+1)/2)^SHARP − 1, so the sharpened wave stays centred on y = 0
const MEAN = (() => { let s = 0; const n = 4096; for (let i = 0; i < n; i++) s += 2 * Math.pow((Math.sin(i / n * 2 * Math.PI) + 1) / 2, SHARP) - 1; return s / n; })();

function waveSum(list, x, z, t, amp, out) {
  let h = 0, gx = 0, gz = 0;
  for (const w of list) {
    const th = w.k * (w.dx * x + w.dz * z) - w.om * t + w.ph, b = (Math.sin(th) + 1) / 2;
    h += w.A * (2 * Math.pow(b, SHARP) - 1 - MEAN);
    const d = w.A * SHARP * Math.pow(b, SHARP - 1) * Math.cos(th) * w.k; gx += d * w.dx; gz += d * w.dz;
  }
  if (out) { out.h = h * amp; out.dx = gx * amp; out.dz = gz * amp; } return h * amp;
}

const f = x => (Math.round(x * 1e6) / 1e6).toFixed(6);
const glslW = (w, i, fade) => `  { float th = ${f(w.k)} * dot(p, vec2(${f(w.dx)}, ${f(w.dz)})) - ${f(w.om)} * t + ${f(w.ph)}; float b = sin(th) * .5 + .5;
    float A = ${f(w.A)} * ${fade ? `clamp((${f(w.L)} / sp - 4.) / 4., 0., 1.)` : '1.'};
    h += A * (2. * pow(max(b, 0.), ${f(SHARP)}) - 1. - (${f(MEAN)}));
    g += A * ${f(SHARP)} * pow(max(b, 1e-5), ${f(SHARP - 1)}) * cos(th) * ${f(w.k)} * vec2(${f(w.dx)}, ${f(w.dz)}); }\n`;
// seaWave(p, t, sp): vertex displacement; sp = vertex spacing in metres (waves shorter than ~4 spacings fade out).
// seaGradFull(p, t, fw): swell + detail gradient for shading; fw = pixel footprint (detail waves fade before they alias).
export const WAVE_GLSL = `
uniform float uSwell;
vec3 seaWave(vec2 p, float t, float sp) { float h = 0.; vec2 g = vec2(0.);
${WV.map((w, i) => glslW(w, i, true)).join('')}  return vec3(h, g) * uSwell; }
float seaSpacing(vec2 wp) { return max(.6, length(wp - cameraPosition.xz) * .034); }
vec3 seaDetail(vec2 p, float t, float fw) { float h = 0.; vec2 g = vec2(0.);
${WD.map(w => glslW(w, 0, false).replace(`float A = ${f(w.A)} * 1.;`, `float A = ${f(w.A)} * clamp(${f(w.L)} / (fw * 3.) - 1., 0., 1.);`)).join('')}  return vec3(h, g); }
`;

// ---------------------------------------------------------------- noise (GLSL)
export const NOISE_GLSL = `
float sq(float x) { return x * x; }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y); }
float fbm2(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
`;

const FOG_PARS = `
#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity;
#endif
`;
const fogUniforms = () => ({ fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 2000 } });
const asPreset = p => (typeof p === 'string' ? PRESETS[p] : p) || PRESETS.golden;
const lin = c => new THREE.Color(c);

// ---------------------------------------------------------------- sea
const SEA_VS = `
uniform float uTime; varying vec3 vW; varying float vH;
${WAVE_GLSL}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vec3 s = seaWave(w.xz, uTime, seaSpacing(w.xz));
  w.y += s.x; vW = w.xyz; vH = s.x;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SEA_FS = `
uniform float uTime, uFogScale, uGlint, uFoamAmt, uNight;
uniform vec3 uDeep, uShallow, uFoam, uGlintCol, uSkyTop, uSkyMid, uSkyHor, uSunDir, uSunCol, uHemi;
varying vec3 vW; varying float vH;
${FOG_PARS}
${WAVE_GLSL}
${NOISE_GLSL}
void main() {
  vec2 p = vW.xz; float dist = length(vW - cameraPosition);
  float fw = max(length(fwidth(p)), .01);
  vec3 sw = seaWave(p, uTime, max(fw * 2., .3));
  vec3 dt = seaDetail(p, uTime, fw);
  vec2 g = sw.yz + dt.yz * (1. + .6 * uNight);
  // painterly break-up: a slow noise slope so the small waves never read as a regular grid
  vec2 np = p * .09 + vec2(uTime * .03, 0.); float e = .35;
  float n0 = fbm2(np), nx = fbm2(np + vec2(e, 0.)), nz = fbm2(np + vec2(0., e));
  g += vec2(nx - n0, nz - n0) / e * .09 * (1. - smoothstep(200., 900., dist) * .7);
  vec3 N = normalize(vec3(-g.x, 1., -g.y));
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(uSunDir);
  float ndv = max(dot(N, V), 0.);
  // body: deep looking down, shallow-green on crests and grazing
  float crest = clamp(vH / (.9 * uSwell) + .45, 0., 1.);
  vec3 body = mix(uDeep, uShallow, clamp(.25 + .55 * crest + .35 * (1. - ndv), 0., 1.));
  float diff = .55 + .45 * max(dot(N, L), 0.);
  body *= diff * mix(vec3(1.), uHemi, .35);
  // subsurface glow on wave faces toward the light
  body += uShallow * pow(max(dot(-V, L) * .5 + .5, 0.), 4.) * crest * .35;
  // sky reflection (painterly: just the preset gradient)
  vec3 R = reflect(-V, N); float ry = max(R.y, 0.);
  vec3 sky = mix(uSkyHor, uSkyMid, smoothstep(0., .25, ry)); sky = mix(sky, uSkyTop, smoothstep(.25, .8, ry));
  float fres = .04 + .96 * pow(clamp(1. - ndv, 0., 1.), 4.);
  vec3 col = mix(body, sky, clamp(fres * .7, 0., .6));
  // crest foam, broken by moving noise
  float fn = fbm2(p * vec2(.5, .9) + vec2(uTime * .15, -uTime * .1));
  float foam = smoothstep(.8, .98, crest) * smoothstep(.6, .78, fn) * uFoamAmt * .7;
  foam *= 1. - smoothstep(60., 260., dist);
  col = mix(col, uFoam * (.75 + .25 * diff), foam * .8);
  // glint path: broad sheen + sharp sparkles from the small waves
  float rl = max(dot(R, L), 0.);
  float sheen = pow(rl, 30. + 50. * uNight) * .25 + pow(rl, 160.) * .9;
  float spark = pow(rl, 900.) * 14.;
  float glit = step(.9, hash12(floor(p * 2.3) + floor(uTime * 9.) * 17.)) * pow(rl, 70. + 80. * uNight) * 4.;
  vec3 glint = uGlintCol * (sheen + spark + glit) * uGlint * step(0., L.y);
  float fogF = 0.;
#ifdef USE_FOG
  float fd = fogDensity * uFogScale * dist; fogF = 1. - exp(-fd * fd);
  col = mix(col, fogColor, fogF);
#endif
  col += glint * (1. - fogF * .75);
  gl_FragColor = vec4(col, 1.);
}`;

function polarGrid(radius, segs = 192) {
  const rings = []; let r = .5; rings.push(0); while (r < radius) { rings.push(r); r = r * 1.055 + .35; } rings.push(radius);
  const pos = [], idx = [];
  for (let i = 0; i < rings.length; i++) for (let j = 0; j < segs; j++) {
    const a = j / segs * Math.PI * 2, rr = rings[i]; pos.push(Math.cos(a) * rr, 0, Math.sin(a) * rr);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * segs + j, b = i * segs + (j + 1) % segs, c = (i + 1) * segs + j, d = (i + 1) * segs + (j + 1) % segs;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  return geo;
}

export function makeSea(preset = 'golden', { swell = 1, fogScale = .55, radius = 5500 } = {}) {
  const u = {
    ...fogUniforms(), uTime: { value: 0 }, uSwell: { value: swell }, uFogScale: { value: fogScale }, uGlint: { value: 1 }, uFoamAmt: { value: 1 },
    uNight: { value: 0 }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() },
    uGlintCol: { value: new THREE.Color() }, uSkyTop: { value: new THREE.Color() }, uSkyMid: { value: new THREE.Color() },
    uSkyHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uHemi: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SEA_VS, fragmentShader: SEA_FS, fog: true });
  const mesh = new THREE.Mesh(polarGrid(radius), mat); mesh.frustumCulled = false; mesh.name = 'sea'; mesh.renderOrder = -10;
  const amp = () => u.uSwell.value;

  function setPreset(p) {
    p = asPreset(p); const s = p.sea, k = p.sky, night = (k.stars || 0) > .5;
    u.uDeep.value.copy(lin(s.deep)); u.uShallow.value.copy(lin(s.shallow)); u.uFoam.value.copy(lin(s.foam));
    u.uGlintCol.value.copy(lin(s.glint)).multiplyScalar(night ? 1.6 : 2.2);
    u.uSkyTop.value.copy(lin(k.top)); u.uSkyMid.value.copy(lin(k.mid)); u.uSkyHor.value.copy(lin(k.horizon));
    u.uSunDir.value.set(...(p.moon ? p.moon.dir : p.sun.dir)).normalize(); u.uSunCol.value.copy(lin(p.sun.color)); u.uHemi.value.copy(lin(p.hemi.sky));
    u.uNight.value = night ? 1 : 0; u.uFoamAmt.value = night ? .3 : 1;
  }
  setPreset(preset);
  const _o = {};
  return {
    mesh, material: mat, uniforms: u, setPreset,
    height: (x, z, t) => waveSum(WV, x, z, t, amp()),
    slope: (x, z, t) => { waveSum(WV, x, z, t, amp(), _o); return { dx: _o.dx, dz: _o.dz }; },
    // hull-averaged pose: samples along the keel and across the beam (long ships ignore the short waves)
    shipPose(x, z, yaw, t, length = 118, beam = 12) {
      const cx = Math.cos(yaw), sx = -Math.sin(yaw);       // bow direction in world for group.rotation.y = yaw
      const at = (a, b) => waveSum(WV, x + cx * a - sx * b, z + sx * a + cx * b, t, amp());   // a along bow, b to starboard
      const L = length * .42, B = beam * .5;
      const bow = (at(L, 0) + at(L * .5, 0)) / 2, stern = (at(-L, 0) + at(-L * .5, 0)) / 2;
      const stb = (at(0, B) + at(L * .3, B) + at(-L * .3, B)) / 3, prt = (at(0, -B) + at(L * .3, -B) + at(-L * .3, -B)) / 3;
      const heave = (bow + stern + stb + prt + at(0, 0)) / 5;
      return { heave, pitch: Math.atan2(bow - stern, L * 1.5), roll: Math.atan2(prt - stb, B * 2) * .8 };
    },
    update(t, camera) {
      u.uTime.value = t;
      if (camera) { const s = 8; mesh.position.set(Math.round(camera.position.x / s) * s, 0, Math.round(camera.position.z / s) * s); }
    },
  };
}

// ---------------------------------------------------------------- decals riding the swell
// makeWaterDecalMaterial({ uniforms, fragment, lift }) → ShaderMaterial. The vertex shader puts every vertex on the sea
// surface (+lift) in world space; the fragment shader gets vL (object-space position, before displacement), vW (world),
// uTime, fog uniforms and NOISE_GLSL. The fragment string must set gl_FragColor.
export function makeWaterDecalMaterial({ uniforms = {}, fragment, lift = .18, blending = THREE.NormalBlending, swell = 1 }) {
  const u = { ...fogUniforms(), uTime: { value: 0 }, uSwell: { value: swell }, uLift: { value: lift }, ...uniforms };
  const vs = `uniform float uTime, uLift; varying vec3 vL; varying vec3 vW; varying float vFog;
${WAVE_GLSL}
void main() { vL = position; vec4 w = modelMatrix * vec4(position, 1.);
  w.y = seaWave(w.xz, uTime, seaSpacing(w.xz)).x + uLift; vW = w.xyz;
  vec4 mv = viewMatrix * w; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const fs = `uniform float uTime; varying vec3 vL; varying vec3 vW; varying float vFog;
${FOG_PARS}
${NOISE_GLSL}
float fogFactor() {
#ifdef USE_FOG
  float d = fogDensity * vFog; return 1. - exp(-d * d);
#else
  return 0.;
#endif
}
${fragment}`;
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, fog: true,
    blending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  return m;
}

// ---------------------------------------------------------------- ship wake
// Bow wave, hull-side foam, Kelvin arms and the white trail behind the stern, in the ship frame (bow +X, origin amidships).
// Add the group to the ship's OUTER group (the one you position/turn), not the heaving body.
export function makeWake({ length = 118, width = 12, seed = 1, trail = 520, color = '#F6F4EE' } = {}) {
  const L = length, B = width, front = 14, back = trail, half = B / 2 + back * .36 + 10;
  const geo = new THREE.PlaneGeometry(L + front + back, half * 2, 220, 64); geo.rotateX(-Math.PI / 2);
  geo.translate((L / 2 + front - (L / 2 + back)) / 2, 0, 0);
  const r = rng(seed);
  const mat = makeWaterDecalMaterial({
    lift: .16,
    uniforms: { uL: { value: L }, uB: { value: B }, uK: { value: 0 }, uDist: { value: 0 }, uCol: { value: new THREE.Color(color) }, uSeed: { value: r() * 100 } },
    fragment: `uniform float uL, uB, uK, uDist, uSeed; uniform vec3 uCol;
void main() {
  if (uK <= 0.) discard;
  float x = vL.x, z = abs(vL.z), xb = uL * .5, d = xb - x;           // d: metres behind the bow
  float e = clamp(x / xb, -1., 1.);
  float hw = uB * .5 * pow(max(1. - pow(abs(e), 3.), 0.), .45);      // hull half-width at x (pointed bow, round stern)
  if (z < hw * .92 && d > 0. && x > -xb) discard;
  vec2 wp = vec2(x + uDist, vL.z);                                     // water-fixed coordinates (the ship moves through them)
  float n = fbm2(wp * vec2(.12, .3) + uSeed), n2 = fbm2(wp * vec2(.45, 1.) - uSeed);
  // bow wave: a white roll at the stem
  float bow = exp(-pow(max(z - hw, 0.) / (1.5 + 2.5 * uK), 2.)) * exp(-sq(d / (8. + 6. * uK))) * smoothstep(-3., 1., d);
  // hull-side foam band
  float side = exp(-pow(max(z - hw, 0.) / (1.2 + 1.4 * uK), 2.)) * step(-xb, x) * smoothstep(-2., 6., d) * .8;
  // Kelvin arms (19.5°)
  float armZ = uB * .5 + max(d, 0.) * .354, aw = 1.2 + max(d, 0.) * .028;
  float arms = exp(-sq((z - armZ) / aw)) * smoothstep(0., 10., d) * exp(-max(d, 0.) / (160. + 160. * uK));
  arms *= .55 + .6 * n;
  // stern trail: turbulent band widening and fading
  float ds = max(-xb - x, 0.);
  float tw = uB * .42 + ds * .06;
  float trailF = exp(-pow(z / tw, 2.)) * smoothstep(-xb + 6., -xb - 4., x) * exp(-ds / (140. + 220. * uK));
  trailF *= smoothstep(.2, .75, n * .8 + n2 * .45 + .25 * exp(-ds / 60.));
  float a = max(max(bow * (.75 + .5 * n2), side * (.6 + .5 * n2)), max(arms * .75, trailF));
  a = clamp(a * uK, 0., 1.);
  a *= smoothstep(.05, .35, a * (.7 + .6 * n2));                       // streaky breakup, soft edges
  gl_FragColor = vec4(uCol * (.9 + .15 * n2), a * (1. - fogFactor()));
}`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.name = 'wake';
  const group = new THREE.Group(); group.add(mesh); group.traverse(o => o.layers.set(FX_LAYER));
  return {
    group, material: mat,
    // speed in m/s (Emden's top speed ≈ 12 m/s). Constant speed → the foam pattern is a pure function of t.
    update(t, speed = 8) { mat.uniforms.uTime.value = t; mat.uniforms.uK.value = Math.min(1.3, Math.max(0, speed / 10)); mat.uniforms.uDist.value = speed * t; },
  };
}
