// Shared Segment Zero rendering stage, golden-hour lighting, post-processing composer,
// FX depth-pass tracker, and timing/texture helpers.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { canvasTex } from './materials.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const easeOut = k => 1 - Math.pow(1 - k, 3);
export const easeIn = k => k * k * k;
export const easeInOut = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

// chip pop measured on Segment Zero: 6 frames, 35 -> 80 -> 100 -> 105 -> 100 %
export function chipPop(t, t0, fps = 30) {
  const f = (t - t0) * fps;
  if (f < 0) return 0;
  const keys = [0.35, 0.8, 1.0, 1.05, 1.02, 1.0];
  if (f >= keys.length - 1) return 1;
  const i = Math.floor(f);
  return lerp(keys[i], keys[i + 1], f - i);
}

export function glowTex(inner, outer) {
  return canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, inner);
    r.addColorStop(0.45, outer);
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
}

export function wavyTex(color) {
  return canvasTex(64, 256, (g, w, h) => {
    g.strokeStyle = color;
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.beginPath();
    for (let y = h - 10; y > 10; y -= 4) {
      const x = w / 2 + Math.sin(y / 22) * 16;
      if (y === h - 10) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  });
}

// Sprites & see-through FX objects: hidden from GTAO + Bokeh depth passes
export function createFxTracker() {
  const list = [];
  const fx = o => {
    o.userData.fx = true;
    if (!list.includes(o)) list.push(o);
    return o;
  };
  const sprite = (map, opts = {}) =>
    fx(new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, ...opts })));
  const collectFrom = root => {
    root.traverse(o => {
      if (o.userData.fx && !list.includes(o)) list.push(o);
    });
  };
  const hideFxDuring = pass => {
    const r = pass.render.bind(pass);
    pass.render = (...a) => {
      const hid = [];
      for (const o of list) {
        if (o.visible) {
          o.visible = false;
          hid.push(o);
        }
      }
      r(...a);
      for (const o of hid) o.visible = true;
    };
  };
  return { list, fx, sprite, collectFrom, hideFxDuring };
}

export function setupStage({
  canvas = document.getElementById('c'),
  width = 1080,
  height = 1920,
  fov = 40,
  near = 0.03,
  far = 60,
  exposure = 0.72,
  bg = '#e8e2d6',
  fog = ['#d9dde2', 4.5, 14],
  envIntensity = 0.65,
} = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  if (bg) scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  const camera = new THREE.PerspectiveCamera(fov, width / height, near, far);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = envIntensity;

  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuInfo = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

  return { renderer, scene, camera, gpuInfo };
}

export function setupGoldenHourLights(scene, { shadowMapSize = 4096 } = {}) {
  const hemi = new THREE.HemisphereLight('#a9c6ff', '#8a7c6c', 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#ffbf80', 3.4);
  sun.position.set(-4.6, 2.9, 2.4);
  sun.target.position.set(0.2, 0, -1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const cool = new THREE.PointLight('#9ec4ff', 3.2, 7, 2);
  cool.position.set(2.2, 2.2, 1.0);
  scene.add(cool);

  const rim = new THREE.DirectionalLight('#ffd2a0', 1.6);
  rim.position.set(3, 3.5, -4);
  scene.add(rim);

  return { hemi, sun, cool, rim };
}

export function setupComposer({
  renderer,
  scene,
  camera,
  width = 1080,
  height = 1920,
  fxTracker = null,
  gtao: gtaoOpts = {},
  bokeh: bokehOpts = {},
  outline: outlineOpts = {},
  bloom: bloomOpts = {},
} = {}) {
  const rt = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));

  const gtao = new GTAOPass(scene, camera, width, height);
  gtao.updateGtaoMaterial({
    radius: gtaoOpts.radius ?? 0.25,
    distanceExponent: gtaoOpts.distanceExponent ?? 1.3,
    thickness: gtaoOpts.thickness ?? 1.0,
    scale: gtaoOpts.scale ?? 1.0,
    samples: gtaoOpts.samples ?? 16,
  });
  gtao.blendIntensity = gtaoOpts.blendIntensity ?? 0.8;
  if (fxTracker) fxTracker.hideFxDuring(gtao);
  composer.addPass(gtao);

  const bokeh = new BokehPass(scene, camera, {
    focus: bokehOpts.focus ?? 1.5,
    aperture: bokehOpts.aperture ?? 0.0045,
    maxblur: bokehOpts.maxblur ?? 0.005,
  });
  if (fxTracker) fxTracker.hideFxDuring(bokeh);
  composer.addPass(bokeh);

  const outline = new OutlinePass(new THREE.Vector2(width, height), scene, camera);
  Object.assign(outline, {
    edgeStrength: outlineOpts.edgeStrength ?? 3.2,
    edgeGlow: outlineOpts.edgeGlow ?? 0.2,
    edgeThickness: outlineOpts.edgeThickness ?? 1.2,
    pulsePeriod: outlineOpts.pulsePeriod ?? 0,
  });
  outline.visibleEdgeColor.set(outlineOpts.visibleEdgeColor ?? '#ffd23f');
  outline.hiddenEdgeColor.set(outlineOpts.hiddenEdgeColor ?? '#000000');
  composer.addPass(outline);

  const bloom = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    bloomOpts.strength ?? 0.2,
    bloomOpts.radius ?? 0.5,
    bloomOpts.threshold ?? 0.95
  );
  composer.addPass(bloom);

  const MotionBlur = {
    uniforms: { tDiffuse: { value: null }, uVel: { value: new THREE.Vector2() } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uVel; varying vec2 vUv;
      void main(){ vec4 acc=vec4(0.); for(int i=0;i<24;i++){ float k=(float(i)/23.)-.5; acc+=texture2D(tDiffuse, vUv+uVel*k); } gl_FragColor=acc/24.; }`,
  };
  const mblur = new ShaderPass(MotionBlur);
  composer.addPass(mblur);

  composer.addPass(new OutputPass());

  const Grade = {
    uniforms: { tDiffuse: { value: null } },
    vertexShader: MotionBlur.vertexShader,
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
        float l = dot(c, vec3(.2126,.7152,.0722));
        c = mix(vec3(l), c, 1.55);
        c *= mix(vec3(.86,.97,1.18), vec3(1.04,1.0,.95), smoothstep(.1,.55,l));
        c = c*0.95 + 0.03;
        c = (c-.5)*1.06+.5;
        vec2 d=vUv-.5; d.x*=0.5625; float v=smoothstep(.8,.3,length(d)*1.2); c*=mix(.88,1.,v);
        gl_FragColor=vec4(c,1.); }`,
  };
  composer.addPass(new ShaderPass(Grade));

  return { composer, gtao, bokeh, outline, bloom, mblur };
}
