import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {finish} from './surfaces.js';

// Everyday comparison: a town bus front wheel turning on its steering knuckle, on a small road set
// well away from the yard. Shown only for the "the driver turns the wheels" phrase.
export function makeAnalogy(scene){
  const group=new T.Group();group.position.set(-70,0,24);group.rotation.y=Math.PI/2;group.visible=false;scene.add(group);
  const mesh=(g,m,parent=group,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
  const box=(parent,m,x,y,z,w,h,d,r=0)=>mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,parent,x,y,z);
  const asphalt=finish('stone',0x5a5c5b,0,.0016),kerb=finish('stone',0xd8d1c0,0,.001);
  const red=finish('paint',0xa8342a,.04,.0004),cream=finish('paint',0xe9dcbc,.04,.0004),black=finish('paint',0x1f2122,.06,.0005);
  const chrome=finish('paint',0xb9bcbd,.6,.0002);
  const rubber=finish('stone',0x262626,0,.0006);rubber.roughness=1;
  const glass=new T.MeshPhysicalMaterial({color:0x223038,roughness:.1,metalness:.1,clearcoat:1,transparent:true,opacity:.85});
  box(group,asphalt,0,-.05,0,24,.1,14);
  for(let x=-10;x<10;x+=3)box(group,new T.MeshStandardMaterial({color:0xe9e3cf,roughness:.8}),x,.002,-2.2,1.6,.006,.14);
  box(group,kerb,0,.08,4.6,24,.22,.35,.02);
  // bus front corner: body, windscreen, bumper, lamp and wheel arch
  const bus=new T.Group();bus.position.set(0,0,1.2);group.add(bus);
  // Body: the side profile (rounded nose, raked windscreen, two wheel arches) extruded across the width
  // with bevelled edges, so the shell is one smooth panel rather than stacked boxes.
  const W=2.5,BEV=.07;
  const side=new T.Shape();
  side.moveTo(-8.2,.34);
  side.lineTo(-6.95,.34);side.lineTo(-6.95,.5);side.absarc(-6.3,.5,.65,Math.PI,0,true);side.lineTo(-5.65,.34);
  side.lineTo(-1.8,.34);side.lineTo(-1.8,.5);side.absarc(-1.15,.5,.65,Math.PI,0,true);side.lineTo(-.5,.34);
  side.lineTo(.12,.34);side.quadraticCurveTo(.36,.34,.36,.6);
  side.lineTo(.36,1.35);side.lineTo(.46,2.62);
  side.quadraticCurveTo(.5,3.18,-.1,3.2);
  side.lineTo(-8.2,3.2);side.lineTo(-8.2,.34);
  const bodyGeo=new T.ExtrudeGeometry(side,{depth:W-2*BEV,bevelEnabled:true,bevelThickness:BEV,bevelSize:BEV,bevelSegments:4,curveSegments:28});
  bodyGeo.translate(0,0,-(W-2*BEV)/2);
  mesh(bodyGeo,red,bus);
  // dark wheel wells so the arches read as openings
  const wellMat=new T.MeshStandardMaterial({color:0x111213,roughness:.95,side:T.DoubleSide});
  for(const x of [-1.15,-6.3]){const well=mesh(new T.CylinderGeometry(.68,.68,W-.12,28,1,true,-Math.PI/2,Math.PI),wellMat,bus,x,.5,0);well.rotation.x=-Math.PI/2}
  // cream roof band, skirt line, side windows with pillars, door
  const skin=W/2+.002;
  for(const z of [-skin,skin]){
    box(bus,cream,-4.1,2.92,z,8.2,.42,.012);
    box(bus,cream,-4.1,1.32,z,8.2,.07,.012);
    box(bus,glass,-4.4,2.2,z,7.0,.9,.014,.005);
    for(let x=-7.6;x<=-1.4;x+=1.15)box(bus,black,x,2.2,z*1.003,.07,.92,.012);
  }
  box(bus,glass,-.25,1.55,skin+.004,.62,1.6,.012,.005);// front door glass
  // windscreen, raked like the nose; destination board above it
  const ws=box(bus,new T.MeshPhysicalMaterial({color:0x1a262d,roughness:.06,metalness:.2,clearcoat:1}),.505,2.0,0,.03,1.15,2.15,.01);ws.rotation.z=-.08;
  box(bus,black,.565,2.84,0,.03,.26,1.7,.01);
  for(let i=0;i<7;i++)box(bus,new T.MeshStandardMaterial({color:0x332211,emissive:0xff9a2a,emissiveIntensity:1.1}),.583,2.84,-.72+i*.24,.008,.1,.16);
  for(let i=0;i<4;i++)box(bus,chrome,.445,1.0+i*.07,0,.02,.025,1.1);
  box(bus,black,.42,.55,0,.14,.3,2.45,.05);// bumper
  box(bus,black,.7,2.35,1.38,.06,.36,.17,.02);// mirror
  box(bus,chrome,.55,2.62,1.3,.3,.025,.025);
  // rear wheel (static) under the second arch
  const rear=new T.Group();rear.position.set(-6.3,.5,1.05);bus.add(rear);
  for(const z of [-.95,.95])mesh(new T.CylinderGeometry(.12,.12,.05,24),new T.MeshStandardMaterial({color:0xfff2c8,emissive:0xffe2a0,emissiveIntensity:1.4}),bus,.445,.95,z).rotation.z=Math.PI/2;
  // steering knuckle + tyre; the group turns about the kingpin
  const knuckle=new T.Group();knuckle.position.set(-1.15,.5,1.05);bus.add(knuckle);
  const tyre=new T.LatheGeometry([[.3,-.14],[.42,-.15],[.5,-.13],[.52,-.08],[.52,.08],[.5,.13],[.42,.15],[.3,.14]].map(([r,a])=>new T.Vector2(r,a)),48);
  tyre.rotateX(Math.PI/2);
  const spin=new T.Group();knuckle.add(spin);
  mesh(tyre,rubber,spin);
  mesh(tyre,rubber,rear);mesh(new T.CylinderGeometry(.3,.3,.2,32),chrome,rear).rotation.x=Math.PI/2;
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const b=box(spin,rubber,Math.cos(a)*.512,Math.sin(a)*.512,0,.02,.016,.24);b.rotation.z=a}
  mesh(new T.CylinderGeometry(.3,.3,.2,32),chrome,spin).rotation.x=Math.PI/2;
  // steel disc with vent holes, a hub cap and a raised sidewall ring
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2;mesh(new T.CylinderGeometry(.028,.028,.21,14),new T.MeshStandardMaterial({color:0x4a4c4e,roughness:.6}),spin,Math.cos(a)*.22,Math.sin(a)*.22,0).rotation.x=Math.PI/2}
  mesh(new T.CylinderGeometry(.1,.12,.24,24),chrome,spin).rotation.x=Math.PI/2;
  mesh(new T.TorusGeometry(.41,.012,8,64),new T.MeshStandardMaterial({color:0x3a3a3a,roughness:.9}),spin,0,0,.15);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;mesh(new T.CylinderGeometry(.022,.022,.06,6),black,spin,Math.cos(a)*.18,Math.sin(a)*.18,.11).rotation.x=Math.PI/2}
  box(knuckle,black,0,.05,-.25,.12,.3,.12);
  const arm=box(knuckle,chrome,.25,-.05,-.3,.5,.05,.05);
  return {
    group,
    update(t,k){
      knuckle.rotation.y=Math.sin(k*Math.PI*1.6)*.48;// steering the tyre left and right
      spin.rotation.z=-t*1.4;
    },
    camera(k){
      const p=new T.Vector3(7.6-.7*k,2.1-.2*k,5.6-.4*k),q=new T.Vector3(-.9,1.15,1.7);
      group.updateMatrixWorld(true);
      return {pos:group.localToWorld(p),target:group.localToWorld(q)};
    },
  };
}
