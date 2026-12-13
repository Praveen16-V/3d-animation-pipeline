import * as THREE from 'three';
import { setupStage, setupComposer, clamp } from '/engine/look.js';
import { makeMachine } from './assets.js';

import { createSequence } from './sequence.js';
const timing = await (await fetch('/timing.json')).json();
const duration = timing.duration;
const preview = !new URLSearchParams(location.search).has('render');
const width = preview ? 720 : 1080;
const height = preview ? 1280 : 1920;
const { scene, camera, renderer } = setupStage({
  width, height, fov: 33, near: .002, far: 12, exposure: .79,
  bg: '#bac2bc', fog: null, envIntensity: .65,
});
const machine = makeMachine(scene);
const room = new THREE.Group();
scene.add(room);

function panel(width, height, depth, color, x, y, z) {
  const item = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: .85 }));
  item.position.set(x, y, z);
  item.receiveShadow = true;
  room.add(item);
  return item;
}

const table = panel(2.7, .035, 1.42, '#79604f', 0, -.018, 0);
const wood = document.createElement('canvas');
wood.width = 512;
wood.height = 256;
const grain = wood.getContext('2d');
grain.fillStyle = '#85634b';
grain.fillRect(0, 0, 512, 256);
for (let i = 0; i < 900; i++) {
  const y = i * 83.472 % 256;
  const x = i * 137.618 % 512;
  grain.strokeStyle = i % 3 ? '#41291916' : '#efe0c012';
  grain.beginPath();
  grain.moveTo(x - 100, y);
  grain.quadraticCurveTo(x + 70, y + Math.sin(i) * 5, x + 410, y - 1.5);
  grain.stroke();
}
const woodMap = new THREE.CanvasTexture(wood);
woodMap.colorSpace = THREE.SRGBColorSpace;
table.material.map = woodMap;
table.material.color.set('#c1aa98');
panel(3, 1.4, .06, '#a3ada2', 0, .55, -.59);
panel(.76, .63, .027, '#d9d5be', -.19, .55, -.549);
panel(.707, .578, .021, '#d4e0dd', -.19, .55, -.529);
panel(.022, .6, .017, '#d9d5be', -.19, .55, -.51);
panel(.73, .024, .017, '#d9d5be', -.19, .55, -.509);
const windowLight = new THREE.DirectionalLight('#ffdfb8', 2.0);
windowLight.position.set(-.73, .78, .49);
windowLight.target.position.set(-.08, .12, .02);
windowLight.castShadow = true;
windowLight.shadow.mapSize.set(2048, 2048);
Object.assign(windowLight.shadow.camera, {
  left: -.43, right: .43, top: .43, bottom: -.43, near: .15, far: 2.4,
});
windowLight.shadow.normalBias = .0004;
scene.add(windowLight, windowLight.target);
const fill = new THREE.HemisphereLight('#daeafe', '#a19b8b', .62);
const edge = new THREE.DirectionalLight('#c4dfff', .76);
edge.position.set(.43, .46, -.36);
scene.add(fill, edge);

const { composer, bokeh, mblur, outline } = setupComposer({
  renderer, scene, camera, width, height,
  gtao: { radius: .012, thickness: .018, blendIntensity: .35, samples: 8 },
  bokeh: { focus: 1, aperture: .012, maxblur: .004 },
  bloom: { strength: .13, radius: .25, threshold: .91 },
});

outline.enabled=false;
outline.visibleEdgeColor.set('#ffbd37');
outline.edgeGlow=0;
outline.edgeThickness=1.15;
outline.pulsePeriod=0;
// Keep the blue thread distinct from the navy background in the interior shots.
const grade=composer.passes.at(-1).material;
grade.fragmentShader=`
  uniform sampler2D tDiffuse;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(tDiffuse,vUv).rgb;
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,1.14);
    c*=mix(vec3(.94,1.,1.055),vec3(1.07,1.,.95),smoothstep(.22,.68,l));
    c+=vec3(.047,.055,.069)*(1.-smoothstep(.01,.48,l));
    vec2 d=(vUv-.5)*vec2(.5625,1.);
    gl_FragColor=vec4(c*(1.-.115*smoothstep(.24,.61,length(d))),1.);
  }`;
grade.needsUpdate=true;
const accent = new THREE.PointLight('#ffae53',0,.054,2);
const kicker = new THREE.DirectionalLight('#6edbff',0);
kicker.position.set(-.5,.5,-.8);
scene.add(accent,kicker);
const gradient=document.createElement('canvas');
gradient.width=256;gradient.height=512;
const g=gradient.getContext('2d');
const bloom=g.createRadialGradient(108,224,0,108,224,296);
bloom.addColorStop(0,'#43657d');
bloom.addColorStop(.66,'#233f54');
bloom.addColorStop(1,'#13232f');
g.fillStyle=bloom;
g.fillRect(0,0,256,512);
const navy=new THREE.CanvasTexture(gradient);
navy.colorSpace=THREE.SRGBColorSpace;
const daylight=scene.background;
const draw = createSequence({scene,machine,camera,timing});
function renderAt(seconds) {
  const {dark,focus,glint,pulse,blur,part,edgeAlpha}=draw(clamp(seconds,0,duration));
  outline.enabled=Boolean(part) && edgeAlpha>0;
  outline.selectedObjects=part?[part]:[];
  outline.edgeStrength=1.85*edgeAlpha;
  room.visible=!dark;
  scene.background=dark?navy:daylight;
  scene.environmentIntensity=dark?.59:.67;
  windowLight.intensity=dark?1.16:2.05;
  fill.intensity=dark?.54:.62;
  kicker.intensity=dark?2.65:.35;
  accent.position.copy(glint);
  accent.position.y+=.009;
  accent.position.z+=.008;
  accent.intensity=.00055*pulse;
  bokeh.uniforms.focus.value=focus;
  bokeh.uniforms.aperture.value=.0028/Math.max(.065,focus);
  mblur.enabled=blur>.0001;
  mblur.uniforms.uVel.value.set(blur*.4,blur);
  composer.render();
}
Object.assign(window,{renderAt,DURATION:duration,FPS:30});
renderAt(0);
window.sceneReady=true;
