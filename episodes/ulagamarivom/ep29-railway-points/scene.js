import * as T from 'three';
import {setupStage,setupComposer,clamp} from '/engine/look.js';
import {makeTrack,mid,RAILS} from './track.js';
import {makeTrain} from './train.js';
import {makeWorld} from './world.js';
import {makeAnalogy} from './analogy.js';
import {makeTitles} from './titles.js';
import {rimGlass,navyBackdrop} from './xray.js';

const timing=await (await fetch('/timing.json')).json();
const duration=timing.duration;
const params=new URLSearchParams(location.search);
const preview=!params.has('render');
const width=preview?720:1080,height=preview?1280:1920;
const {scene,camera,renderer,gpuInfo}=setupStage({width,height,fov:40,near:.02,far:420,exposure:.82,bg:null,fog:null,envIntensity:.32});

// Late-afternoon sky and warm haze down the yard; navy for the X-ray.
const gradient=(stops,h=512)=>{const c=document.createElement('canvas');c.width=4;c.height=h;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,h);stops.forEach(([o,col])=>gr.addColorStop(o,col));g.fillStyle=gr;g.fillRect(0,0,4,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const skyTex=gradient([[0,'#5f97cc'],[.5,'#a8c8dc'],[.78,'#e9d6b8'],[1,'#f2c99a']]);
const navyTex=navyBackdrop();
const fog=new T.FogExp2(0xe6d3b8,.0085),navyFog=new T.FogExp2(0x1d3448,.011);

const hemi=new T.HemisphereLight('#c2dcfb','#857766',1.0);
const sun=new T.DirectionalLight('#ffc48a',3.6);
const SUN_DIR=new T.Vector3(16,11,-32).normalize();
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:120});
sun.shadow.bias=-.00015;sun.shadow.normalBias=.012;
const rim=new T.DirectionalLight('#cfe0ff',.55);rim.position.set(-20,14,30);
const kicker=new T.DirectionalLight('#6edbff',0);kicker.position.set(-3,4,-4);
const bounce=new T.SpotLight('#ffe6cc',0,6,.5,.7,1.4);
const glint=new T.PointLight('#ffb35a',0,.6,2);
const spark=new T.Mesh(new T.SphereGeometry(.012,12,8),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));spark.visible=false;scene.add(spark);
scene.add(hemi,sun,sun.target,rim,kicker,bounce,bounce.target,glint);

const track=makeTrack(scene);
const train=makeTrain(scene);
const world=makeWorld(scene);
const bus=makeAnalogy(scene);
const titles=makeTitles(timing,camera);
// Navy floor and ghosted train body for the X-ray views (EP28 standard).
const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshLambertMaterial({color:0x1b3550}));
floor.material.envMapIntensity=0;floor.rotation.x=-Math.PI/2;floor.position.y=-.215;floor.receiveShadow=true;floor.visible=false;scene.add(floor);
const ghost=rimGlass(.85);
const trainSwaps=[];train.root.traverse(o=>{if(o.isMesh&&!train.solid.has(o.material)&&!(o.material.isMeshBasicMaterial))trainSwaps.push([o,o.material])});
let trainGhost=false;
function ghostTrain(on){if(on===trainGhost)return;trainGhost=on;for(const [o,m] of trainSwaps){o.material=on?ghost:m;o.castShadow=!on}}

const {composer,bokeh,mblur,outline}=setupComposer({
  renderer,scene,camera,width,height,
  gtao:{radius:.18,thickness:.4,blendIntensity:.55,samples:12},
  bokeh:{focus:4,aperture:.0008,maxblur:.004},
  bloom:{strength:.12,radius:.3,threshold:.92},
});
outline.enabled=false;
// Episode 28 grade with a little more cool lift in the shadows.
const grade=composer.passes.at(-1).material;
grade.fragmentShader=`
  uniform sampler2D tDiffuse;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(tDiffuse,vUv).rgb;
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,1.3);
    c*=mix(vec3(.92,.99,1.08),vec3(1.07,1.,.95),smoothstep(.22,.68,l));
    c+=vec3(.04,.052,.072)*(1.-smoothstep(.01,.48,l));
    vec2 d=(vUv-.5)*vec2(.5625,1.);
    gl_FragColor=vec4(c*(1.-.115*smoothstep(.24,.61,length(d))),1.);
  }`;
grade.needsUpdate=true;

const ss=(x,a,b)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mix=(a,b,k)=>a.clone().lerp(b,k);

// Word times from timing.json (line, word index).
const W=(line,i)=>timing.lines[line-1].start+timing.lines[line-1].starts[i];
const L=n=>timing.lines[n-1].start;
const SHOT={
  s2:1.62,s3:3.0,s4:L(2),s5:5.85,s6:W(2,8),s7:L(3),s8:W(3,8),
  s9:L(4),s10:W(4,5),s11:W(4,12),s11b:W(4,15),
  s12:L(5),s13:W(5,7),s14:W(5,14),
  s15:L(6),s16:W(6,7),s17:W(6,16),
  s18:L(7),s19:W(7,7),s20:W(7,11),s21:L(8),
};

// ---- story state ---------------------------------------------------------------------------
const RAMP=1.65,S_SLOW0=5.5+.5*(SHOT.s14-30);
function rampS(t){const k=clamp((t-SHOT.s14)/RAMP);return S_SLOW0+.5*(t-SHOT.s14)+5.5*(RAMP*(k**3-k**4/2)+Math.max(0,t-SHOT.s14-RAMP))}
function trainAt(t){
  if(t<SHOT.s4)return {s:-4+6*t,route:'div',show:true};
  if(t<SHOT.s5)return {s:T.MathUtils.lerp(-4+6*SHOT.s4,-6,ss(t,SHOT.s4,5.6)),route:'div',show:true};
  if(t<SHOT.s9)return {s:-6+.25*(t-SHOT.s5),route:'div',show:true};
  if(t<SHOT.s12)return {s:-45,route:'div',show:false};
  if(t<SHOT.s14)return {s:5.5+.5*(t-30),route:'div',show:true};
  if(t<SHOT.s15)return {s:rampS(t),route:'div',show:true};
  if(t<SHOT.s19)return {s:-45,route:'str',show:false};
  const s0=-4+6*(SHOT.s21-SHOT.s19);
  if(t<SHOT.s21)return {s:-4+6*(t-SHOT.s19),route:'str',show:true};
  const u=t-SHOT.s21;return {s:s0+6*u-.375*u*u,route:'str',show:true};
}
function pointsAt(t){
  if(t<SHOT.s9)return 0;
  if(t<SHOT.s12)return 1-ss(t,W(4,9),W(4,11));
  if(t<SHOT.s16)return 0;
  if(t<SHOT.s17)return 1-ss(t,W(6,10),W(6,12));
  if(t<SHOT.s18)return 0;
  return ss(t,W(7,5)+.15,W(7,6)+.35);
}

// ---- cameras -------------------------------------------------------------------------------
function shot(t,s){
  const z=-s;
  const k=(a,b)=>ss(t,a,b);
  if(t<SHOT.s2){const q=k(0,SHOT.s2);return {pos:V(2.6-.1*q,1.55+.05*q,-17.5+.8*q),target:V(-.4,1.2,4-1.2*q),fov:34,focus:18}}
  if(t<SHOT.s3){const q=(t-SHOT.s2)/(SHOT.s3-SHOT.s2),zc=z-.15;return {pos:V(-.5,1.0,zc-2.7-.4*q),target:V(-.79,.26,zc+.1),fov:34,focus:2.8,edgeL:1}}
  if(t<SHOT.s5){const q=k(SHOT.s3,SHOT.s5);return {pos:V(2.4,10.5+.8*q,-50+1.5*q),target:V(1.0,0,-9),fov:42,focus:40}}
  if(t<SHOT.s6){const q=k(SHOT.s5,SHOT.s6);return {...bus.camera(q),fov:40,focus:4.6,bus:true}}
  if(t<SHOT.s7){const q=k(SHOT.s6,SHOT.s7);return {pos:V(1.75-.1*q,.6+.05*q,z+1.9-.3*q),target:V(.55,.28,z-2.6),fov:46,focus:2.0,fill:1.8}}
  if(t<SHOT.s8){const q=k(SHOT.s7,SHOT.s8);return {pos:mix(V(.35,.95,z-2.7),V(.05,.75,z-1.9),q),target:V(-.85,.4,z),fov:40,focus:2.1,fill:4}}
  if(t<SHOT.s9){const q=k(SHOT.s8,SHOT.s9);return {pos:mix(V(-.88,.33,z-1.75),V(-.83,.3,z-1.35),q),target:V(-.84,.2,z),fov:30,focus:1.5,tx:1}}
  if(t<SHOT.s10){const q=k(SHOT.s9,SHOT.s10);return {pos:mix(V(-.6,6.5,6),V(-.2,5.0,2.4),q),target:mix(V(0,0,-2),V(0,0,-1.4),q),fov:40,focus:6,tx:1}}
  if(t<SHOT.s11){const q=k(SHOT.s10,SHOT.s11);return {pos:mix(V(-2.6,1.7,2.5),V(-2.2,1.45,1.9),q),target:V(0,.05,-1.6),fov:38,focus:3.4,tx:1}}
  if(t<SHOT.s11b){const q=k(SHOT.s11,SHOT.s11b);return {pos:mix(V(-2.0,1.35,1.7),V(-1.75,1.15,1.2),q),target:V(-.25,.08,-1.5),fov:38,focus:2.8,tx:1}}
  if(t<SHOT.s12){const q=k(SHOT.s11b,SHOT.s12);return {pos:mix(V(2.3,1.3,1.7),V(2.0,1.1,1.2),q),target:V(.5,.08,-1.9),fov:38,focus:3,tx:1}}
  if(t<SHOT.s13){const zc=z-.15;return {pos:V(-.45,1.25,zc-2.0),target:V(-.8,.2,zc+.05),fov:34,focus:2.3,tx:1,contact:V(-.75,.16,zc),side:-1}}
  if(t<SHOT.s14){const zc=z-.15,xr=mid(s)-.01+.87;return {pos:V(xr-.5,1.45,zc-1.55),target:V(xr-.02,.13,zc+.05),fov:34,focus:2.0,tx:1,contact:V(xr-.04,.16,zc),side:1}}
  if(t<SHOT.s15){const q=k(SHOT.s14,SHOT.s15);return {pos:mix(V(9.5,5,9),V(10.5,8,5),q),target:mix(V(1.5,0,-10),V(2.5,0,-16),q),fov:42,focus:20}}
  if(t<SHOT.s16){const q=k(SHOT.s15,SHOT.s16);return {pos:mix(V(-1.85,.6,.9),V(-2.0,.8,.1),q),target:mix(V(-1.5,.05,-.95),V(-2.28,.2,-.95),q),fov:40,focus:1.6}}
  if(t<SHOT.s17){const q=k(SHOT.s16,SHOT.s17);return {pos:mix(V(-1.55,2.0,1.25),V(-1.7,1.65,.85),q),target:V(-2.2,.14,-.95),fov:36,focus:2.4,xray:true,tx:1}}
  if(t<SHOT.s18){const q=k(SHOT.s17,SHOT.s18);return {pos:mix(V(-1.5,5.3,31.2),V(-1.9,5.9,30.2),q),target:V(-2.6,6.3,26),fov:34,focus:5}}
  if(t<SHOT.s19){const q=k(SHOT.s18,SHOT.s19);return {pos:mix(V(-.2,5.6,3.2),V(.1,4.6,1.6),q),target:mix(V(0,0,-1.6),V(.1,0,-1.2),q),fov:40,focus:5,tx:1}}
  if(t<SHOT.s20){const q=k(SHOT.s19,SHOT.s20);return {pos:V(2.6-.1*q,1.55+.05*q,-17.5+.8*q),target:V(-.4,1.2,4-1.2*q),fov:34,focus:18}}
  if(t<SHOT.s21){const q=k(SHOT.s20,SHOT.s21);return {pos:V(2.4,10.5+.8*q,-50+1.5*q),target:V(1.0,0,-9),fov:42,focus:40}}
  const q=k(SHOT.s21,duration);
  return {pos:V(-7-4*q,3+9*q,-s+16),target:V(.5,.5,-s-12-6*q),fov:44+4*q,focus:28};
}

// ---- render --------------------------------------------------------------------------------
const leadL=()=>train.cars[0].sets[0];
function renderAt(seconds){
  const t=clamp(seconds,0,duration);
  const tr=trainAt(t),p=pointsAt(t),cam=shot(t,tr.s);
  const nudge=t>=W(3,15)&&t<SHOT.s9?-.008*Math.sin(Math.PI*ss(t,W(3,15),W(3,17)+.25)):0;
  track.setPoints(p);
  train.update(tr.s,tr.route,nudge);
  train.root.visible=tr.show&&!cam.xray&&!cam.bus;
  const xr=Boolean(cam.xray||cam.tx);
  world.group.visible=!xr;floor.visible=xr;
  track.setXray(Boolean(cam.tx));ghostTrain(Boolean(cam.tx));
  bus.group.visible=Boolean(cam.bus);bus.update(t,ss(t,SHOT.s5,SHOT.s6));

  // X-ray of the point machine (navy, cyan rim), lock glows as it goes in.
  const lock=t<SHOT.s16||t>=SHOT.s17?1:ss(t,W(6,14),W(6,14)+.25);
  track.setMachine({xray:cam.xray?1:0,p:cam.xray?p:0,lock,glow:cam.xray?1.6*ss(t,W(6,14),W(6,14)+.2):0});
  scene.background=xr?navyTex:skyTex;scene.fog=xr?navyFog:fog;
  kicker.intensity=xr?2.6:0;sun.intensity=xr?2.2:3.6;hemi.intensity=xr?.7:1.0;rim.intensity=xr?0:.55;

  // signal on the approach: red until the lock is proven, then yellow with the route indicator
  const clear=t<SHOT.s9||t>=W(6,19);
  world.signal.aspects[0].emissiveIntensity=clear?0:3;
  world.signal.aspects[1].emissiveIntensity=clear?3:0;
  world.signal.indicator.forEach(m=>m.emissiveIntensity=clear&&t<SHOT.s18?2.2:0);

  // gold: one highlight at a time
  track.edges.LB.visible=Boolean(cam.edgeL)||(t>=W(4,11)&&t<SHOT.s11b)||(t>=SHOT.s12&&t<SHOT.s13);
  track.edges.RB.visible=t>=W(7,6)+.35&&t<SHOT.s19;
  track.approach.visible=t>=W(2,12)&&t<SHOT.s7;
  const [ringL,ringR]=leadL().userData.rings;
  ringL.visible=(t>=W(3,5)&&t<SHOT.s9)||(t>=SHOT.s12&&t<SHOT.s13);
  ringR.visible=t>=SHOT.s13&&t<SHOT.s14;

  camera.fov=cam.fov;camera.position.copy(cam.pos);camera.lookAt(cam.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const focus=cam.pos.clone().lerp(cam.target,.55);focus.y=0;
  sun.target.position.copy(focus);sun.position.copy(focus).addScaledVector(SUN_DIR,60);sun.target.updateMatrixWorld();
  bounce.intensity=cam.contact?1.6:(cam.fill||0);glint.intensity=cam.contact?.5:0;bounce.distance=cam.fill?9:6;bounce.angle=cam.fill?.9:.5;
  if(cam.fill){bounce.position.copy(cam.pos).add(V(.2,.25,-.3));bounce.target.position.copy(cam.target);bounce.target.updateMatrixWorld()}
  if(cam.contact){bounce.position.copy(cam.pos).add(V(-.35*cam.side,.35,-.35));bounce.target.position.copy(cam.contact);bounce.target.updateMatrixWorld();glint.position.copy(cam.contact).add(V(-.05*cam.side,.03,-.08))}
  spark.visible=Boolean(cam.contact);if(cam.contact)spark.position.copy(cam.contact).add(V(.03*cam.side,.0,-.02));
  bokeh.uniforms.focus.value=cam.focus;
  bokeh.uniforms.aperture.value=(xr?.0005:.0011)/Math.max(.6,cam.focus);
  const rewind=t>=SHOT.s4&&t<5.65?Math.sin(Math.PI*ss(t,SHOT.s4,5.65)):0;
  mblur.enabled=rewind>.01;mblur.uniforms.uVel.value.set(.02*rewind,.004*rewind);

  // HUD
  let tag=null;
  if(t>=W(3,9)&&t<SHOT.s9-.15)tag={text:'Flange',point:V(nudge+leadL().position.x-.812,.152,-tr.s),x:560,y:640,opacity:ss(t,W(3,9),W(3,9)+.2)};
  if(t>=W(4,13)&&t<SHOT.s11b-.1)tag={text:'Switch Rail',point:V(RAILS.LB.x(1.7,p),.17,-1.7),x:640,y:600,opacity:ss(t,W(4,13),W(4,13)+.2)};
  if(t>=W(6,8)&&t<SHOT.s17-.1)tag={text:'Point Machine',point:V(-1.86,.3,-.76),x:400,y:520,opacity:ss(t,W(6,8),W(6,8)+.2)};
  const marker=t>=W(7,13)&&t<SHOT.s21?{text:'நேரா!',x:540,y:760,color:'#5ef0aa',opacity:ss(t,W(7,13),W(7,13)+.15)}:null;
  const flashAt=[SHOT.s4,SHOT.s8,SHOT.s14,SHOT.s16,SHOT.s17,SHOT.s18,SHOT.s19];
  const flash=Math.max(0,...flashAt.map(a=>t>=a&&t<a+.25?.85*(1-(t-a)/.25):0));
  titles(t,{hook:1-ss(t,2.2,2.6),flash,tag,marker});
  composer.render();
}
Object.assign(window,{renderAt,DURATION:duration,FPS:30,gpuInfo});
renderAt(Number(params.get('t'))||0);
window.sceneReady=true;
