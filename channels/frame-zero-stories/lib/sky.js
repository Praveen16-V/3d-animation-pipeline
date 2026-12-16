// Painted sky dome (Emden Short): preset gradient, chunky cream cumulus, sun glow, stars + moon with halo at night.
//
//   import { makeSky } from './lib/sky.js';
//   const sky = makeSky('golden');    // a PRESETS name or a preset object
//   scene.add(sky.mesh); sky.update(t, camera);   // every frame: the dome follows the camera
//   sky.setPreset('night')            // switch look on the same mesh
//   sky.uniforms.uCloudAmt.value      // override cloud cover (preset sky.clouds), uCloudShift (vec2, slide the clouds)
//
// Below the horizon and in the last few degrees above it the dome fades to the scene fog colour, so the sea and the
// sky meet in one haze line whatever fog the stage set. The dome has fog: false for distance (it only reads the colour).
import * as THREE from 'three';
import { PRESETS } from './presets.js';

const asPreset = p => (typeof p === 'string' ? PRESETS[p] : p) || PRESETS.golden;
const lin = c => new THREE.Color(c);

const VS = `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`;
const FS = `
uniform float uTime, uCloudAmt, uStars, uMoonSize, uSunGlow, uGain, uHaze;
uniform vec2 uCloudShift;
uniform vec3 uTop, uMid, uHor, uCloud, uShade, uSunDir, uSunCol, uMoonDir, uMoonCol, uFogCol;
varying vec3 vDir;
#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity;
#endif
float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
vec2 h22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .103, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float worley(vec2 p) { vec2 i = floor(p), f = fract(p); float d = 1.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 r = g + h22(i + g) * .85 - f; d = min(d, dot(r, r)); }
  return sqrt(d); }
// chunky cumulus: big lumps (cellular) where a low-frequency mask allows, cauliflower detail on the edges
float cloudField(vec2 p) {
  float mask = n2(p * .22) * .65 + n2(p * .5 + 5.) * .35;
  float lumps = (1. - worley(p * .9)) * .55 + (1. - worley(p * 2.2 + 3.)) * .3 + (1. - worley(p * 5.3 + 7.)) * .15;
  return mask * .7 + lumps * .55;
}
vec2 deck(vec3 d) { return d.xz / (d.y + .2) * 2.4 + uCloudShift + vec2(uTime * .02, uTime * .006); }
float cloudDens(vec3 d) {
  float c = cloudField(deck(d));
  float cov = mix(1.02, .74, uCloudAmt);
  return smoothstep(cov, cov + .05, c);
}
void main() {
  vec3 d = normalize(vDir); float h = d.y;
  vec3 fogC = uFogCol;
#ifdef USE_FOG
  fogC = fogColor;
#endif
  // gradient
  vec3 col = mix(uHor, uMid, smoothstep(0., .13, h));
  col = mix(col, uTop, smoothstep(.08, .55, h));
  // sun glow (warm band on the horizon toward the sun)
  vec3 S = normalize(uSunDir); float sd = max(dot(d, S), 0.);
  float az = max(dot(normalize(d.xz + 1e-5), normalize(S.xz + 1e-5)), 0.);
  col += uSunCol * uSunGlow * (pow(sd, 10.) * .14 + pow(sd, 60.) * .35 + pow(sd, 600.) * 1.2 + pow(az, 4.) * exp(-max(h, 0.) * 12.) * .12);
  float sunDisc = smoothstep(.9994, .9997, sd) * uSunGlow;
  col += uSunCol * sunDisc * 6.;
  // stars
  if (uStars > 0.) {
    vec3 g = d * 260.; vec3 c = floor(g); vec3 f = fract(g) - .5;
    float r = h13(c), r2 = h13(c + 17.3);
    vec3 off = (vec3(r2, h13(c + 3.1), h13(c + 9.7)) - .5) * .6;
    float st = smoothstep(.09, .0, length(f - off)) * step(.93, r);
    float tw = .65 + .35 * sin(uTime * (2. + 5. * r2) + r * 40.);
    col += vec3(.85, .9, 1.) * st * tw * (1.5 + 4. * r2) * uStars * smoothstep(.02, .2, h);
    // faint milky band
    col += vec3(.06, .08, .14) * uStars * pow(n3(d * 3.) * n3(d * 7. + 2.), 1.5) * smoothstep(.1, .5, h);
  }
  // moon + halo
  float moonA = 0.;
  if (uMoonSize > 0.) {
    vec3 M = normalize(uMoonDir); float md = dot(d, M);
    float rad = .03 * uMoonSize, ang = acos(clamp(md, -1., 1.));
    col += uMoonCol * (exp(-ang / (rad * 1.6)) * .22 + exp(-ang / (rad * 7.)) * .07);
    moonA = smoothstep(rad, rad * .9, ang);
    vec3 tang = normalize(cross(M, vec3(0, 1, 0))), bit = cross(tang, M);
    vec2 mp = vec2(dot(d - M, tang), dot(d - M, bit)) / rad;
    float maria = n2(mp * 2.2 + 3.) * .6 + n2(mp * 5.) * .4;
    vec3 moonC = uMoonCol * mix(2.4, 1.6, smoothstep(.45, .7, maria));
    col = mix(col, moonC, moonA);
  }
  // clouds: density, bottom shade (cloud continues above → lit top), sun-side rim
  if (uCloudAmt > 0. && h > -.02) {
    float dens = cloudDens(d);
    if (dens > 0.) {
      float below = cloudDens(normalize(d - vec3(0., .02 + .05 * h, 0.)));
      float above = cloudDens(normalize(d + vec3(0., .02 + .05 * h, 0.)));
      float top = 1. - above;                 // near a top edge → brightest
      float bottom = 1. - below;              // near the flat base → shade
      float lit = clamp(.55 + .45 * top - .55 * bottom, 0., 1.);
      vec3 cc = mix(uShade, uCloud, lit);
      cc += uSunCol * uSunGlow * pow(sd, 4.) * top * .5;                 // silver lining toward the sun
      if (uMoonSize > 0.) cc += uMoonCol * pow(max(dot(d, normalize(uMoonDir)), 0.), 6.) * top * .5;
      float fade = smoothstep(-.01, .06, h);
      cc = mix(cc, mix(col, fogC, .5), (1. - fade) * .7);
      col = mix(col, cc, dens * fade * (1. - moonA * .7));
    }
  }
  // horizon haze into the fog colour; fog colour below the horizon
  float hz = smoothstep(-.005, .05 + .1 * uHaze, h);
  col = mix(fogC, col, hz);
  gl_FragColor = vec4(col * uGain, 1.);
}`;

export function makeSky(preset = 'golden', { radius = 4500 } = {}) {
  const u = {
    uTime: { value: 0 }, uCloudAmt: { value: .5 }, uStars: { value: 0 }, uMoonSize: { value: 0 }, uSunGlow: { value: 1 }, uGain: { value: 1 }, uHaze: { value: .5 },
    uCloudShift: { value: new THREE.Vector2() },
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() },
    uShade: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
    uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonCol: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() },
    fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 2000 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false, fog: true });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 32), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.name = 'sky';

  function setPreset(p) {
    p = asPreset(p); const k = p.sky;
    u.uTop.value.copy(lin(k.top)); u.uMid.value.copy(lin(k.mid)); u.uHor.value.copy(lin(k.horizon));
    u.uCloud.value.copy(lin(k.cloudColor)); u.uShade.value.copy(lin(k.cloudShade)); u.uCloudAmt.value = k.clouds ?? .5;
    u.uStars.value = k.stars || 0; u.uFogCol.value.copy(lin(p.fog.color));
    u.uSunDir.value.set(...p.sun.dir).normalize(); u.uSunCol.value.copy(lin(p.sun.color));
    if (p.moon) {
      u.uMoonDir.value.set(...p.moon.dir).normalize(); u.uMoonCol.value.copy(lin(p.moon.color)); u.uMoonSize.value = p.moon.size ?? 1; u.uSunGlow.value = 0;
    } else {
      u.uMoonSize.value = 0;
      const elev = u.uSunDir.value.y;   // low sun → strong glow (golden, dawn); high sun → a soft one
      u.uSunGlow.value = elev < .5 ? 1 : .45;
    }
    u.uHaze.value = p.fog.density / .003 * .5;
  }
  setPreset(preset);
  return {
    mesh, material: mat, uniforms: u, setPreset,
    update(t, camera) { u.uTime.value = t; if (camera) mesh.position.copy(camera.position); },
  };
}
