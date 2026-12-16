// The shared renderer + post stack (Segment Zero look: soft sun shadows, depth of field, bloom, warm grade, vignette, grain,
// motion blur on whip-pans by sub-frame averaging). One stage per page.
//
//   const st = makeStage({ canvas });            // 1080×1920, PerspectiveCamera fov 38
//   st.setPreset('night')                        // lights, fog, exposure, bloom, grade, fallback sky (see presets.js)
//   st.fitShadow(centerVec3, radius)             // aim the sun's shadow box at what's in shot (call after setPreset)
//   st.aim(posVec3, targetVec3, roll = 0, fov?)  // place the camera
//   st.setDOF({ focus, aperture, maxblur })      // focus = metres to the subject; st.setDOF(null) turns it off
//   st.render(t)                                 // one frame
//   st.renderAccum(t, shutter, n, drawAt)        // motion blur: drawAt(ti) must set the whole scene + camera for time ti
//   st.renderLayers(t, [{ w, draw }])            // weighted mix of full renders (dissolves, blur across a cut)
//   st.project(vec3) → {x, y, visible}           // px on the 1080×1920 frame, for DOM labels
//   st.grade.uniforms.fade / fadeColor           // fade to black or white flash, 0..1
//   await st.finish()                            // end of renderFrame (waits for the GPU)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { PRESETS } from './presets.js';
import { mulberry32, ctex, FX_LAYER } from './core.js';

Math.random = mulberry32(424242);   // some three.js passes use Math.random: keep every render worker identical

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, warmth: { value: 0 }, sat: { value: 1 }, contrast: { value: 1 },
    vignette: { value: .4 }, grain: { value: .02 }, fade: { value: 0 }, fadeColor: { value: new THREE.Color(0, 0, 0) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, warmth, sat, contrast, vignette, grain, fade; uniform vec3 fadeColor; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c += vec3(warmth, warmth * .35, -warmth);
      float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, sat);
      c = (c - .5) * contrast + .5;
      float d = length((vUv - .5) * vec2(.5625, 1.)); c *= 1. - vignette * .8 * pow(d * 1.6, 2.5);
      c += (h(vUv * vec2(1080., 1920.) + fract(t * 7.13) * 91.) - .5) * grain;
      c = mix(c, fadeColor, fade);
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }` };

const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function makeStage({ canvas, W = 1080, H = 1920, fov = 38 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, W / H, .1, 6000);
  camera.layers.enable(FX_LAYER);

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
  const sunDir = new THREE.Vector3(0, 1, 0);

  // post: render → depth of field → bloom → tone map/sRGB → grade
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: .00025, maxblur: .006 }); bokeh.enabled = false;
  const bokehRender = bokeh.render.bind(bokeh);
  bokeh.render = (...a) => { camera.layers.disable(FX_LAYER); try { bokehRender(...a); } finally { camera.layers.enable(FX_LAYER); } };
  composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .35, .5, .85); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader); composer.addPass(grade);

  // fallback sky (a screen-space gradient) until a sky dome covers it
  const skyCache = {};
  const skyTex = (name, s) => skyCache[name] || (skyCache[name] = ctex(4, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, s.top); gr.addColorStop(.55, s.mid); gr.addColorStop(1, s.horizon);
    g.fillStyle = gr; g.fillRect(0, 0, w, h); }));

  let presetName = null, preset = null;
  function setPreset(name, over = {}) {
    if (name === presetName && !Object.keys(over).length) return preset;
    const p = { ...PRESETS[name], ...over }; if (!PRESETS[name]) throw new Error('unknown preset ' + name);
    presetName = Object.keys(over).length ? null : name; preset = p;
    sunDir.set(...p.sun.dir).normalize();
    sun.color.set(p.sun.color); sun.intensity = p.sun.intensity;
    hemi.color.set(p.hemi.sky); hemi.groundColor.set(p.hemi.ground); hemi.intensity = p.hemi.intensity;
    scene.fog = new THREE.FogExp2(p.fog.color, p.fog.density);
    scene.background = skyTex(name, p.sky);
    renderer.toneMappingExposure = p.exposure;
    bloom.strength = p.bloom.strength; bloom.radius = p.bloom.radius; bloom.threshold = p.bloom.threshold;
    const u = grade.uniforms; u.warmth.value = p.grade.warmth; u.sat.value = p.grade.sat; u.contrast.value = p.grade.contrast;
    u.vignette.value = p.grade.vignette; u.grain.value = p.grade.grain;
    return p;
  }
  function fitShadow(center, radius) {
    sun.position.copy(center).addScaledVector(sunDir, radius * 3); sun.target.position.copy(center); sun.target.updateMatrixWorld();
    const c = sun.shadow.camera; c.left = c.bottom = -radius; c.right = c.top = radius; c.near = .1; c.far = radius * 6; c.updateProjectionMatrix();
  }
  function aim(pos, target, roll = 0, fovDeg) {
    if (fovDeg && fovDeg !== camera.fov) { camera.fov = fovDeg; camera.updateProjectionMatrix(); }
    camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(target); if (roll) camera.rotateZ(roll);
    camera.updateMatrixWorld();
  }
  function setDOF(o) {
    if (!o) { bokeh.enabled = false; return; }
    bokeh.enabled = true; const u = bokeh.uniforms;
    u.focus.value = o.focus; u.aperture.value = o.aperture ?? .00025; u.maxblur.value = o.maxblur ?? .006;
  }
  function render(t) { grade.uniforms.t.value = t; composer.renderToScreen = true; composer.render(); }

  // motion blur: average n full renders over [t - shutter, t]
  const acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const addMat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, k: { value: 1 } }, vertexShader: QUAD_VS,
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * k, 1.); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
    depthTest: false, depthWrite: false });
  const copyMat = new THREE.ShaderMaterial({ uniforms: { map: { value: acc.texture } }, vertexShader: QUAD_VS,
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.); }',
    depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  function renderAccum(t, shutter, n, drawAt) {
    if (n <= 1 || shutter <= 0) { drawAt(t); return render(t); }
    grade.uniforms.t.value = t; composer.renderToScreen = false;
    renderer.setRenderTarget(acc); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (let i = 0; i < n; i++) {
      drawAt(t - shutter * (1 - (i + .5) / n));
      composer.render();
      quad.material = addMat; addMat.uniforms.map.value = composer.readBuffer.texture; addMat.uniforms.k.value = 1 / n;
      renderer.setRenderTarget(acc); const ac = renderer.autoClear; renderer.autoClear = false;   // keep earlier samples
      renderer.render(qScene, qCam); renderer.autoClear = ac;
    }
    drawAt(t);   // leave the scene at t (DOM labels read it)
    quad.material = copyMat; renderer.setRenderTarget(null); renderer.render(qScene, qCam);
    composer.renderToScreen = true;
  }

  // general weighted mix: layers = [{ w, draw }] → Σ w·render(draw). Dissolves (two shots), motion blur (sub-frames),
  // or both: a whip-pan across a cut is sub-frames that land on either side of the cut. Weights should sum to 1.
  function renderLayers(t, layers) {
    if (layers.length === 1) { layers[0].draw(); return render(t); }
    grade.uniforms.t.value = t; composer.renderToScreen = false;
    renderer.setRenderTarget(acc); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (const L of layers) {
      if (L.w <= 0) continue;
      L.draw(); composer.render();
      quad.material = addMat; addMat.uniforms.map.value = composer.readBuffer.texture; addMat.uniforms.k.value = L.w;
      renderer.setRenderTarget(acc); const ac = renderer.autoClear; renderer.autoClear = false;
      renderer.render(qScene, qCam); renderer.autoClear = ac;
    }
    quad.material = copyMat; renderer.setRenderTarget(null); renderer.render(qScene, qCam);
    composer.renderToScreen = true;
  }

  const _v = new THREE.Vector3();
  function project(p) {
    _v.copy(p).project(camera);
    return { x: (_v.x * .5 + .5) * W, y: (-_v.y * .5 + .5) * H, visible: _v.z > -1 && _v.z < 1 };
  }
  async function finish() { renderer.getContext().finish(); }

  return { renderer, scene, camera, sun, hemi, composer, bokeh, bloom, grade, W, H,
    setPreset, fitShadow, aim, setDOF, render, renderAccum, renderLayers, project, finish, get preset() { return preset; } };
}
