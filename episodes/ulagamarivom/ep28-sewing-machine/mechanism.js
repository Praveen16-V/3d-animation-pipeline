import {twistTube,cottonNap} from './thread.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const vec = (x, y, z) => new T.Vector3(x,y,z);
const tau = Math.PI * 2;
const ramp = (n, a, b) => T.MathUtils.smootherstep(n,a,b);
const metal = (color, roughness=.29, metalness=.83) =>
  new T.MeshStandardMaterial({color,roughness,metalness});
const steel = metal('#afc1cc');
const chrome = metal('#e8e5db',.19);
const graphite = metal('#243448',.38,.65);
const brass = metal('#e69938',.31,.68);
const blueSteel = metal('#42637b',.35);

function add(parent, object, x=0,y=0,z=0) {
  parent.add(object);
  object.position.set(x,y,z);
  return object;
}
function part(parent,geo,mat,...at) {
  const obj = add(parent,new T.Mesh(geo,mat),...at);
  obj.castShadow = obj.receiveShadow = true;
  return obj;
}
function box(parent,mat,size,at,edge=.4) {
  return part(parent,new RoundedBoxGeometry(...size,3,edge),mat,...at);
}
function disc(parent,mat,r,h,...at) {
  return part(parent,new T.CylinderGeometry(r,r,h,48),mat,...at);
}
function ring(parent,mat,r,tube,...at) {
  const item = part(parent,new T.TorusGeometry(r,tube,10,72),mat,...at);
  item.rotation.x = -Math.PI/2;
  return item;
}
function gear(parent,r,teeth,mat,x,y,z) {
  const hub = add(parent,new T.Group(),x,y,z);
  disc(hub,mat,r,3);
  ring(hub,graphite,r*.7,.44,0,1.5,0);
  disc(hub,steel,r*.33,5);
  disc(hub,graphite,r*.2,5.5);
  const tooth = new T.BoxGeometry(r*2.82/teeth,2.85,1.8);
  const teethMesh = new T.InstancedMesh(tooth,mat,teeth);
  const stamp = new T.Object3D();
  for(let i=0;i<teeth;i++) {
    const angle=tau*i/teeth;
    stamp.rotation.y=angle;
    stamp.position.set(Math.sin(angle)*(r+.5),0,Math.cos(angle)*(r+.5));
    stamp.updateMatrix();
    teethMesh.setMatrixAt(i,stamp.matrix);
  }
  hub.add(teethMesh);
  return hub;
}

export function cord(parent,mat,radius,napColor=null) {
  const nap=napColor?cottonNap(parent,napColor):null;
  const line = add(parent,new T.Mesh(new T.BufferGeometry(),mat));
  return points => {
    line.geometry.dispose();
    const path = new T.CatmullRomCurve3(points);
    const length=path.getLength();
    const segments=Math.max(points.length*5,Math.min(480,Math.max(42,Math.ceil(length/radius*1.85))));
    line.geometry=twistTube(new T.TubeGeometry(path,segments,radius,12,false),length,radius,12);
    nap?.(line.geometry);
  };
}

// A rim-lit translucent outline keeps the machine registered around its workings.
function ghostShell(nodes) {
  const rim = new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{amount:{value:0}},
    vertexShader:`varying vec3 n, p;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        n=normalize(normalMatrix*normal); p=view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec3 n,p; uniform float amount;
      void main(){
        float edge=pow(1.-abs(dot(normalize(n),normalize(p))),2.5);
        gl_FragColor=vec4(mix(vec3(.10,.52,.71),vec3(.46,1.40,1.65),edge),amount*(.085+.61*edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const surfaces=[];
  for(const root of nodes) root.traverse(obj=>{
    if(obj.isMesh) surfaces.push([obj,obj.material]);
  });
  return intensity=>{
    rim.uniforms.amount.value=intensity;
    for(const [mesh,original] of surfaces){
      mesh.material=intensity>0 ? rim : original;
      mesh.castShadow=intensity===0;
    }
  };
}

export function buildWorks(model) {
  // Millimetres, centered on the puncture in the needle plate.
  const root=add(model.machine,new T.Group(),model.needleX,0,model.needleZ);
  root.scale.setScalar(.001);
  const chamber=add(root,new T.Group());
  box(chamber,graphite,[84,46,4],[0,36,-19],2);
  box(chamber,graphite,[84,4,86],[0,14,18],2);
  for(const x of [-33,33]){
    box(chamber,blueSteel,[4,36,63],[x,34,14],1);
    for(const z of [-10,36]){
      disc(chamber,steel,2.8,39,x,35,z);
      disc(chamber,graphite,1.45,1,x,55,z);
    }
  }
  const drive=gear(chamber,22,40,blueSteel,0,19,20);
  const pinion=gear(chamber,9,16,brass,32.5,19,20);
  disc(chamber,graphite,22,3,0,22,20);
  ring(chamber,steel,21,.88,0,23.6,20);
  disc(chamber,steel,4,6,0,26,20);

  const bobbin=add(root,new T.Group(),0,33,20);
  const blueThread=model.blue.clone();
  blueThread.emissive.set('#003b72');
  disc(bobbin,blueThread,13,10);
  for(let i=-8;i<=8;i++){
    const winding=ring(bobbin,blueThread,13,.30,0,i*.56,0);
    const uv=winding.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*70);
  }
  for(const y of [-5.4,5.4]){
    const face = new T.Shape();
    face.absarc(0,0,14.5,0,tau,false);
    for(let i=0;i<9;i++){
      const hole=new T.Path();
      hole.absarc(Math.cos(i*tau/9)*9.6,Math.sin(i*tau/9)*9.6,2.35,0,tau,true);
      face.holes.push(hole);
    }
    const flange=part(bobbin,new T.ExtrudeGeometry(face,{depth:.58,bevelSegments:2,bevelSize:.14,bevelThickness:.12,curveSegments:20}),steel,0,y,0);
    flange.rotation.x=-Math.PI/2;
    ring(bobbin,chrome,14.45,.3,0,y+.3,0);
  }
  disc(bobbin,brass,4.7,1.4,0,6.2,0);
  disc(bobbin,graphite,2.65,1.6,0,6.3,0);
  ring(bobbin,chrome,3.5,.22,0,6.9,0);

  // Taper the hook to an actual tip at the needle's scarf.
  const hook=add(root,new T.Group(),0,44,22);
  const profile=new T.Shape();
  profile.moveTo(0,20);
  profile.bezierCurveTo(-11,20,-20,13,-20,0);
  profile.absarc(0,0,20,Math.PI,Math.PI*2.12,false);
  profile.lineTo(16,5);
  profile.absarc(0,0,16.7,.29,-Math.PI,true);
  profile.bezierCurveTo(-16.7,11,-10,17,0,20);
  const bill=part(hook,new T.ExtrudeGeometry(profile,{depth:1.35,bevelSize:.23,bevelThickness:.20,bevelSegments:3,curveSegments:40}),brass);
  bill.rotation.x=-Math.PI/2;
  for(const a of [0,1.3,2.6,3.7]){
    disc(hook,chrome,.94,1,18.3*Math.cos(a),1.4,18.3*Math.sin(a));
  }
  const tip=add(hook,new T.Object3D(),0,1,-20);
  const needle=add(root,new T.Group());
  disc(needle,steel,3.9,88,0,79,0);
  box(needle,graphite,[15,9,11],[0,36,0],1.8);
  disc(needle,chrome,3.6,5,8,36,0).rotation.z=Math.PI/2;
  disc(needle,chrome,1.03,30,0,16.8,0);
  const eye=ring(needle,chrome,1.05,.31,0,0,0);
  eye.rotation.set(0,0,0);
  eye.scale.y=1.85;
  part(needle,new T.CylinderGeometry(.91,.04,4.8,18),chrome,0,-4.3,0);

  const plate=add(root,new T.Group());
  box(plate,steel,[87,3.4,36],[1,62,-13],1);
  box(plate,graphite,[7,.2,3],[0,63.8,0],.1);
  for(const x of [-31,32]){
    disc(plate,graphite,3.7,.5,x,63.9,-6);
    disc(plate,chrome,3.15,.65,x,64,-6);
    box(plate,graphite,[4.5,.2,.7],[x,64.4,-6],.1).rotation.y=.54;
  }
  for(let i=0;i<12;i++)box(plate,graphite,[.24,.08,i%4?4:8],[16+i*2,63.8,0],.02);
  const feed=add(root,new T.Group());
  for(const x of [-9,9]){
    box(plate,graphite,[5.6,.5,23],[x,63.9,-6],.25);
    box(feed,blueSteel,[4.6,3,21],[x,61,-6]);
    for(let i=0;i<8;i++)box(feed,brass,[4.2,2.1,1.55],[x,63.4,2.5-i*2.5],.16).rotation.x=.35;
  }
  const foot=add(root,new T.Group());
  disc(foot,steel,3.4,85,0,119,-12);
  box(foot,chrome,[14,5,6],[0,74,-9],1.5);
  for(const x of [-4.8,4.8]){
    box(foot,chrome,[4.1,3.6,19],[x,71.4,-.5],1.1);
    box(foot,chrome,[4.1,3.6,7],[x,72.5,10.5],1.2).rotation.x=-.37;
  }
  const cloth=add(root,new T.Group());
  const denim=model.cotton.clone();
  denim.map=model.cotton.map.clone();
  denim.map.repeat.set(12,15);
  denim.bumpMap=denim.map;
  box(cloth,denim,[146,2.2,210],[-38,66,-74],.66);
  box(cloth,denim,[140,2.45,210],[-38,68.35,-74],.64);
  // Section the near edge of the fabric over the feed rail in the side view.
  const edgeSwatch=add(root,new T.Group());
  const edgeDenim=denim.clone();
  edgeDenim.map=denim.map.clone();
  edgeDenim.map.repeat.x=3.6;
  edgeDenim.bumpMap=edgeDenim.map;
  box(edgeSwatch,edgeDenim,[44,2.2,210],[13.1,66,-74],.48);
  box(edgeSwatch,edgeDenim,[43,2.45,210],[13.4,68.35,-74],.48);
  const selvedge=add(edgeSwatch,new T.Group());
  const yarn=new T.MeshStandardMaterial({color:'#a6b8c8',roughness:.91});
  for(let i=0;i<20;i++){
    box(selvedge,yarn,[.33,.32,1.6],[-8.13,68.1,13-3.5*i],.13);
  }
  const head=add(root,new T.Group());
  const crank=gear(head,23,34,steel,0,201,0);
  crank.rotation.x=Math.PI/2;
  const wheel=gear(head,16.5,24,brass,40.8,201,0);
  wheel.rotation.x=Math.PI/2;
  disc(head,steel,5,169,102,201,-8).rotation.z=Math.PI/2;
  const rod=box(head,brass,[6,55,4],[0,176,6],1);
  const hinge=disc(head,graphite,4,5,0,184,9);
  hinge.rotation.x=Math.PI/2;
  const lever=add(root,new T.Group(),-24,210,47);
  box(lever,steel,[7,4,21],[0,0,-9],1.6);
  ring(lever,chrome,2.7,1,0,0,3).rotation.x=0;
  const arm=box(root,blueSteel,[5,5,48],[-24,209,17],1.3);
  const xray=ghostShell([model.casing,model.base,model.cover,plate,foot]);
  const fabricXray=ghostShell([cloth]);
  const footXray=ghostShell([foot]);
  const topThread=cord(root,model.red,.43);
  const loop=cord(root,model.red,.49);
  const lowerStrand=add(root,new T.Group());
  const bottom=cord(lowerStrand,blueThread,.51);
  const puncture=disc(root,graphite,1.45,.18,0,69.62,0);
  const stitches=add(root,new T.Group());
  for(let i=0;i<36;i++){
    const z=i*4.5;
    cord(stitches,model.red,.64)([vec(0,68,z),vec(0,70,z-1),vec(0,70,z-3.5),vec(0,68,z-4.5)]);
  }

  function animate(state){
    const {phase,turn,miss,insert,travel,feedRise,ghost,open,fabric,view,edgeView}=state;
    xray(ghost);
    fabricXray(fabric);
    if(state.trail)footXray(.69);
    cloth.visible=!edgeView;
    edgeSwatch.visible=edgeView;
    selvedge.position.z=-travel;
    edgeDenim.map.offset.y=-15*travel/210;
    edgeSwatch.position.y=feedRise*.55;
    model.cover.position.set(-.104+.20*open,.038+.025*open,.069+.095*open);
    model.cover.rotation.y=-.55*open;
    model.cover.visible=open<.999;
    head.visible=view==='scan'||view==='head';
    model.casing.visible=view!=='overhead';
    lowerStrand.visible=insert<.68;
    const sweep=ramp(phase,.514,.80);
    const approach=.76*(1-ramp(phase,.417,.514));
    const pull=ramp(phase,.80,.965);
    const angle=tau*(turn+sweep);
    const eyeY=98-58*ramp(phase,.07,.425)+4*ramp(phase,.425,.51)+54*ramp(phase,.51,.85);
    const lift=1-ramp(phase,.02,.50)+ramp(phase,.78,.96);
    needle.position.y=eyeY;
    lever.position.y=202+32*lift;
    arm.position.y=lever.position.y;
    crank.rotation.y=tau*phase;
    wheel.rotation.y=-tau*phase*34/24;
    hinge.position.set(14*Math.sin(phase*tau),201+14*Math.cos(phase*tau),9);
    const pivot=vec(0,eyeY+112,6);
    rod.position.lerpVectors(pivot,hinge.position,.5);
    rod.scale.y=pivot.distanceTo(hinge.position)/55;
    rod.quaternion.setFromUnitVectors(vec(0,1,0),hinge.position.clone().sub(pivot).normalize());
    drive.rotation.y=-angle;
    pinion.rotation.y=angle*2.5;
    hook.rotation.y=miss?1.2:approach-angle-.76*ramp(phase,.86,1);
    bobbin.position.y=33+insert*19;
    bobbin.position.x=insert*78;
    bobbin.rotation.y=angle*.12;
    // Let the weave pass through a fixed viewport while each stitch travels with it.
    denim.map.offset.y=-15*travel/210;
    feed.position.y=feedRise*1.57-.66;
    feed.position.z=-4.5*(ramp(phase,.84,.975)+1-ramp(phase,0,.14));
    stitches.children.forEach((obj,i)=>{obj.visible=i*4.5<=travel+.001 && travel-i*4.5<168;});
    stitches.position.z=-travel;
    puncture.visible=view==='room' && !travel;
    puncture.scale.setScalar(turn===0?.77:1.25);
    topThread([vec(106,316,-22),vec(72,300,15),vec(32,289,42),vec(-21,lever.position.y+3,52),
      vec(-24,lever.position.y,50),vec(-23,lever.position.y-6,43),vec(-17,150,41),
      vec(0,eyeY+35,6),vec(0,eyeY+9,1.5),vec(0,eyeY,0)]);
    const seat=vec(0,67,-4.5);
    const catchPoint=vec(20*Math.sin(angle),45,22-20*Math.cos(angle));
    const path=[vec(0,eyeY,0)];
    if(eyeY>69)path.push(vec(0,69,0));
    const growth=ramp(phase,.42,.498);
    if(miss || phase<.514){
      const size=growth*(miss?1-ramp(phase,.5,.68):1);
      const low=Math.min(eyeY,67);
      path.push(vec(-size*1.3,low+size*.8,1+size*4),
        vec(size*2.5,low+size*3.6,1+size*5.2),vec(size*2,low+size*7,1+size*2.5));
    }else if(phase<.965){
      // The leading leg stays on the moving hook. The trailing leg clears the far rim.
      const wrapped=vec(-1.3,45.8,5).lerp(seat,pull);
      path.push(wrapped);
      for(let i=0;i<=28;i++){
        const a=sweep*tau*i/28;
        const p=vec(20*Math.sin(a),46.7,22-20*Math.cos(a));
        if(i===28)p.copy(catchPoint);
        p.lerp(vec(1.2*Math.sin(i*Math.PI/28),66,-4.5+Math.cos(i*Math.PI/28)),pull);
        path.push(p);
      }
      path.push(vec(catchPoint.x*.54+2,51,catchPoint.z*.57+2).lerp(seat,pull));
    }
    path.push(vec(.8,66.2,-4.5),seat,vec(0,69.9,-4.7),vec(0,69.9,-4.8));
    loop(path);
    bottom([vec(bobbin.position.x+12,bobbin.position.y,27),vec(16,42,30),vec(15,51,16),
      vec(3,57+pull*7,-4),vec(0,67,-4.5),vec(0,65,-9)]);
    root.updateMatrixWorld(true);
    return {eyeY,tip:tip.getWorldPosition(new T.Vector3()),leverY:lever.position.y};
  }
  const namedParts={
    'NEEDLE EYE':eye, 'ROTARY HOOK':bill, BOBBIN:bobbin,
    'TAKE-UP LEVER':lever, 'FEED DOGS':feed,
  };
  return {root,animate,namedParts};
}
