import {finish,unwrap} from './surfaces.js';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeTitles} from './titles.js';
const timing=await (await fetch('/timing.json')).json(), V=(...a)=>new T.Vector3(...a),cl=T.MathUtils.clamp,S=T.MathUtils.smoothstep;
const r=new T.WebGLRenderer({canvas:document.querySelector('#c'),antialias:true,preserveDrawingBuffer:true});
if(!location.search.includes('render'))r.setSize(720,1280,false);if(location.search.includes('audit'))r.setSize(270,480,false);
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.92;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,9/16,.004,190),titles=makeTitles(timing,cam);
const env=new RoomEnvironment(),pm=new T.PMREMGenerator(r);
scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.22;env.dispose();pm.dispose();
scene.background=new T.Color(0x9bd9fa);scene.fog=new T.FogExp2(0xffe4bd,.027);
const sun=new T.DirectionalLight(0xffe0bd,2.15),hemi=new T.HemisphereLight(0xcbeaff,0x705440,1.28);
sun.position.set(-4,6,3);scene.add(sun,hemi,sun.target);
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.2,far:19});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.0018;sun.shadow.bias=-.0001;
let seed=77;function rand(){return (seed=seed*16807%2147483647)/2147483647}
function mat(color,metalness=.03,roughness=.82,map=null){return new T.MeshStandardMaterial({color,metalness,roughness,map})}
const black=finish('paint',0x21232a,.025,.0005),iron=finish('oxide',0xffffff,.12,.00072),
steel=finish('paint',0x91999e,.45,.0003),running=finish('running',0xffffff,.68,.00015),
cement=finish('stone',0xffffff,0,.0013),brass=finish('paint',0xd68926,.13,.0007),
gold=new T.MeshBasicMaterial({color:0xffbe24,toneMapped:false}),dark=finish('paint',0x474444,.2,.0006),
red=finish('paint',0xb93021,.07,.0005),white=finish('paint',0xeee7d9,.06,.0006);
const group=(p=scene)=>{let o=new T.Group();p.add(o);return o};
function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function mesh(p,g,m,...a){let o=put(p,new T.Mesh(g,m),...a);o.castShadow=o.receiveShadow=true;return o}
const cube=new T.BoxGeometry();
function box(p,m,x,y,z,w,h,d,b=0){let o=mesh(p,b?new RoundedBoxGeometry(w,h,d,2,b):cube,m,x,y,z);if(!b)o.scale.set(w,h,d);else unwrap(o.geometry,m===cement?.48:m===iron?.23:1.9);return o}
function cyl(p,m,x,y,z,a,l,axis='y',n=24){const o=mesh(p,new T.CylinderGeometry(a,a,l,n),m,x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o}
function tube(p,m,pts,a){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),36,a,9,false),m)}
const exterior=group(),track=group(),ends=[],marks=[],joint=group(track),weld=group(track),rig=group(track),stress=group(),train=group();
const bend={value:0};
function deform(m){m.onBeforeCompile=s=>{
 s.uniforms.bend=bend;s.vertexShader='uniform float bend;\n'+s.vertexShader.replace('#include <project_vertex>',`
 vec4 mvPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition;
 #endif
 mvPosition=modelMatrix*mvPosition;
 mvPosition.x+=bend*exp(-.15*mvPosition.z*mvPosition.z);
 mvPosition=viewMatrix*mvPosition;
 gl_Position=projectionMatrix*mvPosition;`)}}
const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});deform(depth);
const profile=[[-.075,0],[.075,0],[.075,.012],[.019,.03],[.009,.04],[.009,.125],[.018,.134],[.036,.14],[.036,.166],[.031,.173],[0,.175],[-.031,.173],[-.036,.166],[-.036,.14],[-.018,.134],[-.009,.125],[-.009,.04],[-.019,.03],[-.075,.012]];
function beam(p,length){
 const sh=new T.Shape(profile.map(a=>new T.Vector2(...a)));
 const g=new T.ExtrudeGeometry(sh,{depth:length,steps:Math.ceil(length*6),bevelEnabled:false});
 let uv=g.attributes.uv,pos=g.attributes.position;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+pos.getY(i))*4.3,pos.getZ(i)*4.3+pos.getY(i)*.82);
 mesh(p,g,iron);
 
 const top=new T.BoxGeometry(.069,.01,length,1,1,Math.ceil(length*6));
 for(let i=0;i<top.attributes.uv.count;i++)top.attributes.uv.setY(i,top.attributes.uv.getY(i)*length);
 mesh(p,top,running,0,.171,length/2);
}
for(const side of [-1,1]){
 const e=group(track);ends.push(e);e.rotation.y=side<0?Math.PI:0;beam(e,55);
 const mark=box(e,gold,0,.177,.012,.07,.0015,.007);marks.push(mark);
 const plate=box(joint,iron,side*.023,.082,0,.026,.092,.57,.005);
 for(const z of [-.23,-.09,.09,.23]){
 cyl(joint,dark,side*.041,.082,z,.025,.012,'x');cyl(joint,steel,side*.051,.082,z,.019,.018,'x',6)}
}
const other=group(track);other.position.set(-1.75,0,-55);beam(other,110);
beam(weld,.024);weld.position.z=-.012;weld.scale.set(1.08,1.005,1);
const clipMat=finish("oxide",0xffe6bf,.14,.00035),pad=mat(0x17191a,0,.97);
let sample=group();
box(sample,cement,-.875,-.112,0,2.77,.196,.247,.033);
for(const x of [0,-1.75]){
 box(sample,pad,x,-.007,0,.21,.016,.18);
 for(const sign of [1,-1]){
 let base=group(sample);base.position.x=x;base.scale.x=sign;
 box(base,iron,.118,.012,0,.052,.071,.083,.011);
 tube(base,clipMat,[[.117,.034,-.064],[.117,.035,.035],[.144,.058,.063],[.17,.07,.023],[.154,.063,-.045],[.114,.052,-.065],[.063,.031,-.035],[.06,.026,.034]],.011);
 }}
sample.updateMatrixWorld(true);
sample.traverse(o=>{if(!o.isMesh)return;
 let inst=new T.InstancedMesh(o.geometry,o.material,174);
 for(let i=0;i<174;i++)inst.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,(i-87+.5)*.62).multiply(o.matrixWorld));
 inst.castShadow=inst.receiveShadow=true;track.add(inst)});
track.traverse(o=>{if(o.isMesh){deform(o.material);o.customDepthMaterial=depth}});
const ground=finish('stone',0x686461,0,.007);
unwrap(mesh(exterior,new T.BoxGeometry(5,.28,110),ground,-.875,-.26,0).geometry,.43);
box(exterior,mat(0x63583b),0,-.55,0,180,.6,160);
const chip=new T.IcosahedronGeometry(1,0),cp=chip.attributes.position;
for(let j=0;j<cp.count;j++){
 const v=V().fromBufferAttribute(cp,j);v.multiplyScalar(.93+.26*Math.sin(13*v.x+9*v.y+5*v.z));cp.setXYZ(j,v.x,v.y,v.z)
}
chip.computeVertexNormals();
const rock=finish('stone',0xffffff,0,.00042);
rock.flatShading=true;
const stones=new T.InstancedMesh(chip,rock,26000),obj=new T.Object3D();
for(let i=0;i<stones.count;i++){
 const x=rand()*4.85-3.3,a=.019+rand()*.036;
 let z=(rand()-.5)*(i<11000?8:i<17200?31:5);
 if(x> -2.29&&x<.54){
   const middle=Math.round(z/.62)*.62;
   z=middle+(z-middle)*.39;
 }
 obj.position.set(x,-.114+rand()*.029+(i>=17200?.011:0),z);obj.rotation.set(rand()*4,rand()*3,rand()*4);obj.scale.set(a,a*.77,a*1.25);obj.updateMatrix();
 stones.setMatrixAt(i,obj.matrix);stones.setColorAt(i,new T.Color([0x928c89,0xb2a79e,0xaca7a2,0xc4b5a5,0x807976,0x666669][i%6]))}
stones.castShadow=stones.receiveShadow=true;exterior.add(stones);
const leaf=finish('stone',0x517535,0,.004),treeGeo=new T.IcosahedronGeometry(1,2);
for(let i=0;i<treeGeo.attributes.position.count;i++){
 const q=V().fromBufferAttribute(treeGeo.attributes.position,i);q.multiplyScalar(1+Math.sin(q.x*57+q.y*43+q.z*67)*.148);treeGeo.attributes.position.setXYZ(i,q.x,q.y,q.z)
}treeGeo.computeVertexNormals();
for(let i=0;i<105;i++){
 let x=(rand()*24+10)*(i%2?1:-1),z=rand()*110-55,h=rand()*4+1;
 mesh(exterior,treeGeo,leaf,x,h*.38,z).scale.set(1+h*.48,h*.75,2.5);
}
for(let z=-48;z<=48;z+=12){
 box(exterior,cement,2.75,3.5,z,.22,8,.21);
 box(exterior,dark,1,6.2,z,3.7,.08,.08);
 tube(exterior,dark,[[2.7,7.2,z],[1,6.2,z],[-.875,5.9,z]],.025);
 for(let i=0;i<3;i++)cyl(exterior,black,2.5,6.38+i*.085,z,.088,.046);
}
box(exterior,iron,-.875,5.9,0,.019,.019,107);
// Hydraulic rail tensor with opposed grips and retracting cylinders.
const grips=[],rods=[];
for(const side of [-1,1]){
 const grip=group(rig);grips.push(grip);
 box(grip,brass,0,.213,0,.44,.085,.12,.012);
 for(const x of [-1,1]){
 box(grip,brass,x*.095,.133,0,.11,.145,.12,.009);
 box(grip,dark,x*.03,.084,0,.042,.06,.12,.004);
 cyl(grip,steel,x*.128,.26,0,.024,.034,'y',6);
 cyl(grip,dark,x*.2,.155,0,.068,.128,'z');
 cyl(grip,steel,x*.2,.155,.065*side,.035,.038,'z',6);
 }}
for(const x of [-.2,.2]){
 cyl(rig,brass,x,.155,-.11,.055,.32,'z');
 cyl(rig,black,x,.155,.055,.056,.035,'z');
 rods.push(cyl(rig,steel,x,.155,.18,.033,.26,'z'));
 tube(rig,black,[[x,.20,-.16],[x*1.3,.27,-.17],[x*1.9,.19,-.14],[x*3,.02,-.23],[x*6,-.03,-.4]],.009)
}
const arrows=[];
for(const sign of [1,-1]){
 let a=group(stress);arrows.push(a);a.rotation.x=sign*Math.PI/2;
 cyl(a,gold,0,-.087,0,.011,.17);
 mesh(a,new T.ConeGeometry(.039,.08,24),gold,0,.027,0);
}
const glow=new T.MeshBasicMaterial({color:0xff8c26,transparent:true,depthWrite:false,toneMapped:false});
const seam=box(scene,glow,0,.084,0,.081,.195,.016);
const glass=mat(0x162f43,.32,.35),light=new T.MeshBasicMaterial({color:0xfff5cd});
const wheels=[];
function coach(z,loco){
 const car=group(train);car.position.z=z;
 box(car,black,0,1.05,0,2.87,.32,13.7,.07);
 box(car,loco?white:red,0,2.59,0,3.12,2.89,13.65,.22);
 box(car,steel,0,4.02,0,2.95,.28,13.45,.14);
 box(car,loco?red:white,0,2.21,0,3.14,.34,13.67,.048);
 for(const k of [-1,1]){
 for(let j=0;j<10;j++){
 let z=j*1.28-5.72;
 if(loco&&j>0&&j<9){
 box(car,dark,k*1.56,3.33,z,.035,.72,1.17);
 for(let h=0;h<6;h++)box(car,steel,k*1.58,3.03+h*.114,z,.035,.035,1.16)
 }else box(car,glass,k*1.555,3.11,z,.08,.91,.92,.035);
 }
 for(let b of [-4.35,4.35]){
 box(car,dark,k*1.13,.75,b,.29,.44,3.67,.075);
 for(let a of [-1.21,0,1.21]){
 const w=group(car);w.position.set(k*.875,.70,b+a);wheels.push(w);
 cyl(w,steel,0,0,0,.524,.146,'x',40);cyl(w,black,k*.057,0,0,.47,.071,'x');
 cyl(w,iron,k*.429,0,0,.173,.117,'x');cyl(w,steel,k*.5,0,0,.093,.041,'x',6);
 if(loco){
  for(let n=0;n<6;n++)cyl(w,dark,k*.49,.13*Math.sin(n*Math.PI/3),.13*Math.cos(n*Math.PI/3),.019,.036,'x',6);
  for(let j=0;j<2;j++){
    const spring=new T.CatmullRomCurve3(Array.from({length:85},(_,n)=>V(k*1.335+.075*Math.cos(n*.45),.77+n*.0033,b+a+(j?1:-1)*.27+.075*Math.sin(n*.45))));
    mesh(car,new T.TubeGeometry(spring,84,.018,7,false),steel)
  }
 }
 }
 }}
 if(!loco)return;
 for(const k of [-1,1]){
 box(car,black,k*.71,3.17,6.82,1.29,.99,.076,.037);
 box(car,glass,k*.71,3.17,6.864,1.17,.87,.025);
 for(let j=0;j<7;j++)box(car,dark,k*.71,2.82+j*.118,6.888,1.2,.018,.018);
 cyl(car,dark,k*1.06,1.18,6.98,.209,.44,'z');
 cyl(car,black,k*1.06,1.18,7.21,.28,.061,'z');
 cyl(car,dark,k*1.25,1.75,6.85,.136,.06,'z');
 cyl(car,light,k*1.25,1.75,6.9,.101,.04,'z');
 cyl(car,light,k*.122,2.22,6.88,.093,.041,'z');
 tube(car,red,[[k*.48,4.23,1],[k*.48,5.1,-.5],[k*.48,5.84,1.2]],.045)
 }
 box(car,dark,0,5.86,1.2,2,.06,.13);
 box(car,black,0,.68,6.84,2.88,.62,.2);
 for(let j=-8;j<=8;j++)box(car,steel,j*.16,.68,6.96,.051,.6,.07);
 const c=document.createElement('canvas');c.width=512;c.height=112;
 let ctx=c.getContext('2d');ctx.fillStyle='#f6edd8';ctx.fillRect(0,0,512,112);ctx.fillStyle='#252328';ctx.font='bold 75px Arial';ctx.textAlign='center';ctx.fillText('WAP 7    30318',256,84);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 mesh(car,new T.PlaneGeometry(1.86,.407),mat(0xffffff,0,.65,t),0,1.73,6.86);
}
coach(0,true);for(let i=1;i<=4;i++)coach(-14*i,false);
const shade=mesh(train,new T.PlaneGeometry(3.12,69),new T.MeshBasicMaterial({color:0x101522,transparent:true,opacity:.48,depthWrite:false}),0,.18,-28);shade.rotation.x=-Math.PI/2;shade.castShadow=false;
const look=new T.Vector3();
function camera(a,b){cam.position.set(...a);look.set(...b);cam.lookAt(look);cam.updateMatrixWorld();sun.target.position.copy(look);sun.position.copy(look).add(V(-4,6,3))}
window.DURATION=timing.duration;
window.renderAt=t=>{
 const i=Math.max(0,timing.lines.findLastIndex(l=>l.start<=t)),line=timing.lines[i],u=cl((t-line.start)/line.slotSeconds,0,1),v=t-line.start;
 let gap=0,tag=null,heat=0;
 const label=(name,x,y,z)=>tag=[name,V(x,y,z),478,485,S(v,0,.16)*(1-S(u,.93,1))];
 const xr=i===4||i===3&&u<.65;
 exterior.visible=!xr;scene.background.set(xr?0x06192c:0xa0d6ff);scene.fog.color.set(xr?0x04142a:0xffead1);scene.fog.density=xr?(i===3&&u>=.32?.148:.46):.027;
 for(const m of [iron,steel,running,cement,pad]){
 m.transparent=xr;m.opacity=xr?(m===cement?.68:.4):1;m.depthWrite=!xr;
 m.emissive.set(xr?0x127ca9:0);
 }
 clipMat.emissive.set(i===3&&u<.35?0x802804:0);
 bend.value=i===6?1.06*S(u,.52,.77):0;
 train.visible=i>=7;rig.visible=i===5&&u<.83;stress.visible=i===4;
 seam.visible=false;joint.visible=i===1||i===0&&u<.41;
 weld.visible=!joint.visible&&(!rig.visible||u>.78);
 marks.forEach(m=>m.visible=i<3||i===5);
 if(i===0){
 if(u<.41){
 gap=.069-.059*S(u,-.05,.39);
 camera([.4-.3*u,.37,.13-.29*u],[0,.139,0]);
 }else if(u<.73){
 camera([.32,.34+(u-.41)*.41,-.1],[0,.133,0]);label('WELD',0,.177,0)
 }else{
 let z=5-17*(u-.73);camera([.16,.65,z],[0,.14,z-2.3])
 }
 }else if(i===1){
 gap=.058-.052*S(u,.34,.94);
 if(u<.38)camera([.99-u,.54,.56-u],[0,.08,0]);
 else{camera([.33-.16*u,.48-.12*u,.14-.18*u],[0,.15,0]);label('GAP',0,.173,0)}
 }else if(i===2){
 if(u<.57){camera([.55-.35*u,.31,-.19+.39*u],[0,.106,0]);seam.visible=true;glow.opacity=.86*Math.sin(Math.PI*u/.57);label('WELD',.036,.145,0)}
 else camera([.4-u*.58,1.4+2*(u-.57),4-8*(u-.57)],[0,0,-.4-8*(u-.57)])
 }else if(i===3){
 if(u<.32){camera([.56,.36,.61-u*.63],[.115,.045,.31]);label('RAIL CLIP',.147,.068,.31)}
 else if(u<.65){camera([1.5-u*2.6,3+u*1.3,2.5],[-.875,0,.31]);label('SLEEPER',-.7,-.01,.31)}
 else{camera([1.53-u*.54,.29+.37*(1-u),.93-.38*u],[.46,-.055,.31]);label('BALLAST',.573,-.06,.31)}
 }else if(i===4){
 const k=S(u,.21,.89);heat=k;
 arrows.forEach((a,n)=>{a.position.set(0,.099,(n?1:-1)*(.19-.112*k+.019*Math.sin(6*v)))});
 camera([1.55-.53*u,.58-.19*u,.32-.67*u],[0,.1,0]);label('COMPRESSION',0,.106,0);
 }else if(i===5){
 let pull=S(u,.25,.76);
 gap=.099-.099*pull;
 grips.forEach((a,j)=>a.position.z=(j?1:-1)*(.343+.049*(1-pull)));
 rods.forEach(o=>o.scale.y=1.32-.32*pull);
 if(u<.44){camera([1.9-u,1.8,.67-u],[0,.1,0]);label('RAIL TENSOR',.2,.175,-.15)}
 else if(u<.83)camera([.24,.88-u*.33,-.36+.43*u],[0,.167,0]);
 else{camera([.46,.33,u-.9],[0,.13,0]);seam.visible=true;glow.opacity=(1-u)*5}
 }else if(i===6){
 heat=.75;
 if(u<.45)camera([-.875,2.3+u*3,6-u*6],[-.875,.1,0]);
 else{camera([-.87,12-u*2,3-u*2],[-.5,0,0]);if(u>.62)label('BUCKLING',bend.value,.18,0)}
 }else{
 const time=t-timing.lines[7].start;
 train.position.set(-.875,0,-35+time*8.6);wheels.forEach(w=>w.rotation.x=time*8.6/.524);
 if(time<2.8)camera([1.6-.36*time,1.15+.32*time,3],[-.875,2,train.position.z+6]);
 else if(time<4.9)camera([2.48,.45+.45*(time-2.8),5+time*.5],[.24,1.05,Math.min(3,train.position.z+6)]);
 else camera([-7-.62*(time-5),8+(time-5)*1.4,train.position.z+18],[-.875,1.7,train.position.z+1])
 }
 iron.emissive.set(xr?0x127ca9:0);iron.emissive.r+=heat*.17;
 ends[0].position.z=-gap/2;ends[1].position.z=gap/2;
 r.render(scene,cam);titles(t,tag,null,.26*(1-S(v,0,.13))*(i>0));
};
window.renderAt(0);window.sceneReady=true;
