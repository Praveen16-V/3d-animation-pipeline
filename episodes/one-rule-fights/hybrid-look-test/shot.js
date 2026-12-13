import * as T from './assets/three.module.min.js';
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#screen'),antialias:true,preserveDrawingBuffer:true});
renderer.setSize(720,1280,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,9/16,.05,65);
scene.background=new T.Color(0x82949a);scene.fog=new T.FogExp2(0x949b96,.060);
let seed=31;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
function material(color,roughness=.8){return new T.MeshStandardMaterial({color,roughness});}
function box(x,y,z,w,h,d,mat){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
function surface(brick){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle=brick?'#534b43':'#454b50';g.fillRect(0,0,512,512);
 if(brick)for(let y=0;y<16;y++)for(let x=-1;x<9;x++){const v=Math.floor(rand()*24);g.fillStyle='rgb('+[103+v,87+v,73+v]+')';g.fillRect(x*64+(y%2)*32,y*32,62,29);}
 for(let i=0;i<22000;i++){g.fillStyle=rand()<.5?'rgba(8,11,12,.12)':'rgba(220,218,202,.11)';g.fillRect(rand()*512,rand()*512,rand()*3,1+rand()*3);}
 if(!brick)for(let i=0;i<15;i++){let x=rand()*512,y=rand()*512;g.beginPath();g.moveTo(x,y);for(let j=0;j<8;j++){x+=rand()*19-4;y+=rand()*12-3;g.lineTo(x,y);}g.strokeStyle='#363c40';g.stroke();}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(brick?3:9,brick?2:9);return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:brick?.055:.024,roughness:brick?.92:.58});}
const ground=box(0,-.1,-5,36,.20,44,surface(false)),brick=surface(true),steel=material(0x485454),trim=material(0x777569),dark=material(0x28383d),glass=material(0x35484d,.36);
box(0,4.4,-5.3,23,8.8,.45,brick);
for(let i=-3;i<=3;i++){
 const x=i*3.15;box(x,1.58,-4.99,2.45,3.16,.16,steel);
 for(let j=0;j<25;j++)box(x,.16+j*.119,-4.883,2.40,.025,.028,dark);
 box(x,3.24,-4.88,2.68,.18,.34,trim);
 for(const y of [4.45,6.25]){box(x,y,-5.01,1.76,1.24,.19,dark);for(const dx of [-.38,.38])box(x+dx,y,-4.90,.70,1.06,.03,glass);box(x,y-.61,-4.85,1.9,.1,.27,trim);}
 box(x+1.4,2.7,-4.86,.08,5.4,.09,dark);
}
for(const s of [-1,1]){box(s*8,3,-.5,.4,6,11,brick);box(s*7.7,.12,-.5,.66,.24,12,trim);}
box(0,.08,-4.35,24,.16,.88,trim);
const stripe=material(0xc7bc93);for(let j=0;j<13;j++)box(.67,.003,-1.8+j*.30,.038,.005,.29,stripe);
for(let j=0;j<16;j++)box(-1.18+j*.045,.012,.77,.021,.025,.38,dark);
scene.add(new T.HemisphereLight(0xffe9cd,0x7993ab,1.7));
const sun=new T.DirectionalLight(0xffce91,2.7);sun.position.set(-6,7,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-8});sun.shadow.normalBias=.012;scene.add(sun);
const radial=document.createElement('canvas');radial.width=radial.height=128;const ctx=radial.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(12,17,21,.65)');grad.addColorStop(.6,'rgba(12,17,21,.29)');grad.addColorStop(1,'rgba(12,17,21,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
function shadow(w,d){const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:new T.CanvasTexture(radial),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.014;scene.add(m);return m;}
const shadows=[shadow(2.4,.97),shadow(1.35,.57)];
const atlas=await Promise.all(['hulk-coil','hulk-drive','saitama-rest','saitama-block'].map(n=>new T.TextureLoader().loadAsync('assets/'+n+'.png')));
function figure(tex,height){tex.colorSpace=T.SRGBColorSpace;const w=height*tex.image.width/tex.image.height;
 const geo=new T.PlaneGeometry(w,height,28,32);geo.translate(0,height/2,0);const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.035,depthWrite:false}));m.userData.rest=geo.attributes.position.array.slice();m.userData.w=w;scene.add(m);return m;}
const figs=atlas.map((tex,i)=>figure(tex,[2.37,2.13,1.84,1.84][i]));
const chips=Array.from({length:40},()=>{const m=new T.Mesh(new T.DodecahedronGeometry(.008+rand()*.029,0),material(0x665e50));scene.add(m);return {m,dx:rand()*4-2,dz:rand()*2-1,vy:.4+rand()*2.8};});
const smooth=(a,b,t)=>{const v=Math.min(1,Math.max(0,(t-a)/(b-a)));return v*v*(3-2*v);};
window.drawShot=t=>{
 const charge=smooth(3.45,6,t),reaction=smooth(6.1,8.1,t);
 const h=figs[t<4.55?0:1],s=figs[t<5.48?2:3];for(const f of figs)f.visible=f===h||f===s;
 const sx=1.00,hEnd=sx-s.userData.w*.50-h.userData.w*.49+.10;
 const hx=-3.8+(hEnd+3.8)*charge-.09*reaction, bob=t>3.45&&t<6?Math.abs(Math.sin((t-3.45)*9))*.105:0;
 h.scale.y=1-.21*smooth(5.48,6,t); h.position.set(hx,bob,0);s.position.set(sx,0,.015);
 for(const [m,isH] of [[h,true],[s,false]]){
 const p=m.geometry.attributes.position,base=m.userData.rest;
 for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],amount=isH?y/2.4:y/1.84;
 const cape=isH?0:Math.max(0,x/m.userData.w)*Math.sin(y*7-t*6)*(.018+.12*Math.exp(-Math.abs(t-6)*1.6));
 const stride=isH&&t>3.45&&t<6 ? Math.pow(Math.max(0,1-y/.82),1.5)*Math.sin((t-3.45)*11)*Math.sin(Math.PI*(t-3.45)/2.55)*.21*Math.tanh(x*8):0; p.setXYZ(i,x+stride+amount*(isH?.025:.009)*Math.sin(t*3)+cape,y+amount*(isH?.022:.008)*Math.sin(t*4),0);}p.needsUpdate=true;}
 shadows[0].position.x=hx;shadows[1].position.x=sx;shadows[0].position.z=shadows[1].position.z=.04;
 const e=t-6;for(const {m,dx,dz,vy} of chips){m.visible=e>=0&&e<1.55;m.position.set(.45+dx*e,Math.max(.015,vy*e-3*e*e),dz*e);m.rotation.x=e*5;}
 let eye,aim,fov;
 if(t<1.8){eye=[hx-.12,1.71,3.35-.39*t];aim=[hx+.14,1.58,.02];fov=40;}
 else if(t<3.45){eye=[sx+.10,1.55,2.26-.18*(t-1.8)];aim=[sx-.05,1.51,0];fov=35;}
 else if(t<5.46){eye=[hx-.22,1.24,4.60];aim=[hx+.17,1.14,0];fov=46;}
 else if(t<7.65){const kick=e>=0?Math.exp(-9*e):0;eye=[(hEnd+sx)*.5+.06+kick*.065*Math.sin(e*87),1.27+kick*.05*Math.cos(e*77),5.4-.12*(t-5.46)];aim=[(hEnd+sx)*.5,1.13,0];fov=50;}
 else{eye=[sx+.11,1.39,2.87-.23*(t-7.65)];aim=[sx-.21,1.46,0];fov=39;}
 cam.position.set(...eye);cam.lookAt(...aim);cam.fov=fov;cam.updateProjectionMatrix();renderer.render(scene,cam);
};window.drawShot(window.clockPose.t);window.sceneReady=true;

