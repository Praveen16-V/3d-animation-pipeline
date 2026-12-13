import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {finish} from './surfaces.js';
import {mid,slope} from './track.js';

// Generic Indian broad-gauge suburban coach on two-axle bogies. No operator markings.
export const WHEEL_R=.4575, RAIL_TOP=.175, WHEELBASE=2.9, BOGIE_GAP=14.6, BODY_L=21.3, OVERHANG=3.35;
const AXLE_Y=WHEEL_R+RAIL_TOP;

// Wheel section (radius, axial offset; outward positive). Rolling line at 0, flange on the inside.
const SECTION=[[.1,-.1],[.15,-.1],[.17,-.068],[.36,-.058],[.395,-.072],[.468,-.072],[.481,-.067],[.486,-.058],[.483,-.048],[.471,-.039],[.46,-.031],[.4575,0],[.4545,.057],[.446,.064],[.42,.064],[.4,.05],[.37,.032],[.17,.032],[.15,.06],[.1,.06]];
const TREAD=[[.4605,-.03],[.4577,0],[.4548,.054]];
const FLANGE=[[.468,-.0725],[.481,-.067],[.486,-.058],[.483,-.048],[.471,-.039],[.4605,-.03]];

function lathe(points,seg=72){
  const g=new T.LatheGeometry(points.map(([r,a])=>new T.Vector2(r,a)),seg);
  g.rotateZ(-Math.PI/2);// lathe axis (y) becomes the axle (x)
  return g;
}

export function makeTrain(scene){
  const root=new T.Group();scene.add(root);
  const web=finish('oxide',0x5c4a3f,.25,.0007);
  const polished=finish('running',0xffffff,.82,.0001);
  const flangeMat=finish('running',0xc9c3bb,.7,.00015);
  const black=finish('paint',0x26282a,.08,.0006);
  const dusty=finish('oxide',0x46403a,.12,.0007);
  const blue=finish('paint',0x2f5f9e,.04,.0004);
  const cream=finish('paint',0xe9dcbc,.04,.0004);
  const grey=finish('paint',0x8f9495,.06,.0004);
  const glass=new T.MeshPhysicalMaterial({color:0x1c2a33,roughness:.08,metalness:.1,clearcoat:1,transparent:true,opacity:.86});
  const rubber=new T.MeshStandardMaterial({color:0x151617,roughness:.95});
  const yellow=finish('paint',0xe8b828,.04,.0004);
  const lamp=new T.MeshStandardMaterial({color:0xfff2c8,emissive:0xffe2a0,emissiveIntensity:2.4,roughness:.3});
  const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
  const box=(parent,m,x,y,z,w,h,d,r=0)=>mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,parent,x,y,z);

  const wheelGeo=lathe(SECTION),treadGeo=lathe(TREAD),flangeGeo=lathe(FLANGE);
  function wheelset(){
    const g=new T.Group(),spin=new T.Group();g.add(spin);
    mesh(new T.CylinderGeometry(.085,.085,2.1,24),dusty,spin).rotation.z=Math.PI/2;
    for(const side of [-1,1]){
      const w=new T.Group();w.position.x=side*.87;w.scale.x=side;spin.add(w);
      mesh(wheelGeo,web,w);
      const tread=mesh(treadGeo,polished,w);tread.scale.setScalar(1.0008);
      mesh(flangeGeo,flangeMat,w).scale.setScalar(1.0006);
      // painted balance marks and hub bolts make the rotation readable
      for(let i=0;i<6;i++){const a=i*Math.PI/3;const b=mesh(new T.CylinderGeometry(.016,.016,.03,6),dusty,w,.065,Math.cos(a)*.13,Math.sin(a)*.13);b.rotation.z=Math.PI/2}
      const mark=mesh(new T.BoxGeometry(.004,.12,.03),cream,w,.036,.25,0);
      // axle box and its end cover stay upright outside the wheel
      const boxGroup=new T.Group();boxGroup.position.x=side*1.04;g.add(boxGroup);
      box(boxGroup,black,0,0,0,.2,.27,.32,.02);
      mesh(new T.CylinderGeometry(.1,.1,.04,24),dusty,boxGroup,side*.12,0,0).rotation.z=Math.PI/2;
      for(let i=0;i<4;i++){const a=i*Math.PI/2+.6;mesh(new T.CylinderGeometry(.012,.012,.03,6),dusty,boxGroup,side*.145,Math.cos(a)*.065,Math.sin(a)*.065).rotation.z=Math.PI/2}
    }
    const rings=[-1,1].map(side=>{
      const ring=new T.Mesh(new T.TorusGeometry(.488,.011,10,120),new T.MeshBasicMaterial({color:0xff3b30,toneMapped:false}));
      ring.rotation.y=Math.PI/2;ring.position.x=side*(.87-.058);ring.visible=false;spin.add(ring);return ring});
    g.userData.spin=spin;g.userData.ring=rings[0];g.userData.rings=rings;root.add(g);return g;
  }
  function spring(parent,x,y,z,h){
    const pts=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*2*5.5;pts.push(new T.Vector3(Math.cos(a)*.075,i/120*h,Math.sin(a)*.075))}
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),180,.014,6),black,parent,x,y,z);
  }
  function bogie(){
    const g=new T.Group();root.add(g);
    for(const side of [-1,1]){
      const x=side*1.04;
      box(g,black,x,1.0,0,.15,.2,3.9,.025);
      box(g,black,x,.84,0,.13,.12,1.0,.02);
      for(const z of [-WHEELBASE/2,WHEELBASE/2])for(const dz of [-.2,.2])spring(g,x,.77,z+dz,.16);
      box(g,dusty,x,.62,0,.06,.28,.7,.01);// equaliser
      // brake blocks on the tread, toward the bogie centre
      for(const z of [-WHEELBASE/2,WHEELBASE/2]){
        const blockZ=z-Math.sign(z)*(WHEEL_R+.055);
        box(g,dusty,side*.87,AXLE_Y,blockZ,.09,.32,.07,.012);
        box(g,black,side*.87,AXLE_Y+.12,blockZ-Math.sign(z)*.08,.05,.05,.2);
      }
    }
    for(const z of [-.48,.48])box(g,black,0,.99,z,2.2,.16,.14,.02);
    box(g,dusty,0,.92,0,2.5,.2,.5,.03);// bolster
    for(const x of [-.75,.75])spring(g,x,1.02,0,.2);
    for(const z of [-WHEELBASE/2+.5,WHEELBASE/2-.5])box(g,dusty,0,.72,z,1.72,.05,.05);// brake beams
    return g;
  }
  function body(withCab){
    const g=new T.Group();root.add(g);
    const L=BODY_L,W=3.24,half=W/2;
    box(g,black,0,1.13,0,W-.16,.24,L-.2);
    box(g,blue,0,1.71,0,W,.88,L,.04);
    box(g,cream,0,2.62,0,W+.002,.96,L,.02);
    box(g,blue,0,3.22,0,W+.001,.26,L,.02);
    const roof=mesh(new T.CylinderGeometry(half,half,L,40,1,false,-Math.PI/2,Math.PI),grey,g,0,3.35,0);
    roof.rotation.x=-Math.PI/2;roof.scale.set(1,1,.32);
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        const z=-L/2+2.3+i*2.1;
        if(i===2||i===6)continue;
        box(g,glass,side*(half+.006),2.68,z,.02,.66,1.05);
        for(let k=0;k<4;k++)box(g,grey,side*(half+.02),2.43+k*.17,z,.012,.014,1.05);
      }
      for(const z of [-L/2+2.3+2*2.1,-L/2+2.3+6*2.1]){
        box(g,black,side*(half-.08),2.15,z,.2,1.9,1.4);
        for(const dz of [-.62,.62])mesh(new T.CylinderGeometry(.018,.018,1.7,10),grey,g,side*(half+.02),2.15,z+dz);
        box(g,yellow,side*(half+.005),1.22,z,.02,.06,1.4);
      }
    }
    // underframe equipment between the bogies
    for(const [z,w,l] of [[-3.5,1.6,2.2],[-.6,1.9,1.6],[2.3,1.4,2.6]])box(g,dusty,0,.86,z,w,.42,l,.03);
    if(withCab){
      const f=-L/2;
      box(g,blue,0,1.71,f-.06,W-.04,.88,.14,.04);
      box(g,yellow,0,2.32,f-.08,W-.06,.34,.14,.03);
      box(g,cream,0,2.95,f-.07,W-.06,.95,.12,.03);
      for(const x of [-.78,.78])box(g,glass,x,3.02,f-.14,1.28,.72,.02);
      box(g,grey,0,3.02,f-.15,.08,.74,.02);
      mesh(new T.CylinderGeometry(.11,.11,.06,24),lamp,g,0,3.52,f-.06).rotation.x=Math.PI/2;
      for(const x of [-1.25,1.25])mesh(new T.CylinderGeometry(.075,.075,.05,20),lamp,g,x,1.62,f-.14).rotation.x=Math.PI/2;
      box(g,black,0,.98,f-.36,.34,.26,.7,.03);// coupler
      box(g,rubber,0,1.62,f-.17,.5,.3,.06,.02);
      // destination board, wipers, grab rails and steps
      box(g,black,0,3.52,f-.16,1.1,.22,.04,.02);
      for(let i=0;i<9;i++)box(g,new T.MeshStandardMaterial({color:0x332211,emissive:0xff9a2a,emissiveIntensity:1.2}),-.4+i*.1,3.52,f-.185,.05,.1,.01);
      for(const x of [-.78,.78]){const w=box(g,black,x+.2,2.8,f-.16,.02,.62,.02);w.rotation.z=.5}
      for(const x of [-1.5,1.5]){mesh(new T.CylinderGeometry(.018,.018,1.2,8),grey,g,x,2.2,f-.2);box(g,dusty,x*.95,.95,f-.22,.42,.04,.2)}
    }else{
      box(g,rubber,0,2.3,-L/2-.18,1.3,2.3,.4,.06);// gangway bellows
    }
    return g;
  }

  // Two coaches: index 0 leads with a cab.
  const cars=[0,1].map(i=>({
    body:body(i===0),
    bogies:[bogie(),bogie()],
    sets:[wheelset(),wheelset(),wheelset(),wheelset()],
  }));

  const centreAt=(s,route)=>{
    if(s<=0||route==='none')return 0;
    return route==='div'?mid(s)-.01:.01;// flange hugs the closed blade
  };
  let nudge=0;
  const place=(obj,s,route)=>{
    const x=centreAt(s,route)+nudge,k=slope(q=>centreAt(q,route),s);
    obj.position.set(x,AXLE_Y,-s);obj.rotation.set(0,-Math.atan(k),0);
    obj.userData.spin.rotation.x=-s/WHEEL_R;
    return new T.Vector2(x,s);
  };
  const between=(obj,a,b,y=0)=>{
    obj.position.set((a.x+b.x)/2,y,-(a.y+b.y)/2);
    obj.rotation.set(0,-Math.atan2(a.x-b.x,a.y-b.y),0);
    return new T.Vector2((a.x+b.x)/2,(a.y+b.y)/2);
  };
  // sLead: position of the leading wheelset; route: 'div' or 'str'.
  function update(sLead,route,lateral=0){
    nudge=lateral;
    cars.forEach((car,i)=>{
      const front=sLead-i*(BODY_L+.9);
      const axles=[front,front-WHEELBASE,front-BOGIE_GAP,front-BOGIE_GAP-WHEELBASE];
      const p=axles.map((s,j)=>place(car.sets[j],s,route));
      const b0=between(car.bogies[0],p[0],p[1]),b1=between(car.bogies[1],p[2],p[3]);
      between(car.body,b0,b1);
    });
  }
  return {root,update,cars,solid:new Set([web,polished,flangeMat,dusty])};
}
