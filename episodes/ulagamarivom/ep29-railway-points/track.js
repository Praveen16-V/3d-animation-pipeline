import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {rimGlass} from './xray.js';
import {finish,unwrap} from './surfaces.js';

// Right-hand facing turnout, broad gauge. Distance s runs from the switch toe (s = 0) toward -z.
// Straight route centre x = 0. Diverging route centre x = mid(s). Rail centres are 1.75 m apart.
export const G=.875, GF=.839, R=150, D=4.725, THROW=.115, LB=9, FW=.117;
export const SI=Math.sqrt(D*R);
export const offset=s=>s<=0?0:s<SI?s*s/(2*R):s<2*SI?D-(2*SI-s)**2/(2*R):D;
export const bladeW=s=>Math.min(.07,.004+.0143*Math.max(0,s));
export const mid=s=>s<=0?0:Math.max(offset(s),bladeW(s));
export const slope=(f,s)=>(f(s+.04)-f(s-.04))/.08;
export const S_THROAT=Math.sqrt((2*G-FW)*2*R), S_NOSE=Math.sqrt((2*G+.02)*2*R);
const fall=s=>s<LB?(1-Math.max(0,s)/LB)**2:0;
const V3=(x,y,z)=>new T.Vector3(x,y,z);
const smooth=(x,a,b)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)};

// p = 0: set for the branch (left curved blade closed). p = 1: set straight (right blade closed).
export const RAILS={
  SL:{from:-90,to:230,x:()=>-G},
  DR:{from:-90,to:230,x:s=>G+mid(s)},
  LB:{from:0,to:S_NOSE+2.4,blade:true,x:(s,p)=>s<LB?-GF+mid(s)-bladeW(s)/2+p*THROW*fall(s):Math.min(-G+mid(s),G-FW)},
  RB:{from:0,to:S_NOSE+2.4,blade:true,x:(s,p)=>s<LB?GF+bladeW(s)/2-(1-p)*THROW*fall(s):Math.max(G,-G+mid(s)+FW)},
  NS:{from:S_NOSE,to:230,x:()=>G},
  ND:{from:S_NOSE,to:230,x:s=>-G+mid(s)},
  CL:{from:S_NOSE-3,to:S_NOSE+2.6,x:()=>-G+FW},
  CR:{from:S_NOSE-3,to:S_NOSE+2.6,x:s=>G+mid(s)-FW},
};
const bladeScale=(key,s)=>RAILS[key].blade&&s<LB?bladeW(s)/.072:1;
const bladeHeight=(key,s)=>RAILS[key].blade?.9+.1*smooth(s,0,3.2):1;

const PROFILE=[[-.075,0],[.075,0],[.075,.012],[.019,.03],[.009,.04],[.009,.125],[.018,.134],[.036,.14],[.036,.166],[.031,.173],[0,.175],[-.031,.173],[-.036,.166],[-.036,.14],[-.018,.134],[-.009,.125],[-.009,.04],[-.019,.03],[-.075,.012]];
const BAND=[[-.026,.1756],[.026,.1756]];

function samples(a,b){
  const out=[];
  for(let s=a;s<b;){out.push(s);s+=Math.abs(s)<14?.05:Math.abs(s)<40?.2:.8}
  out.push(b);return out;
}
// Sweep a 2D section along a centreline x(s); the section stays perpendicular to the rail.
function sweep(prof,xf,wf,hf,ss,closed,uvf){
  const P=prof.length,pos=[],uv=[],idx=[];
  for(const s of ss){
    const cx=xf(s),k=slope(xf,s),inv=1/Math.hypot(1,k),wx=wf(s),hy=hf(s);
    prof.forEach(([px,py],j)=>{
      const X=px*wx;
      pos.push(cx+X*inv,py*hy,-s+X*k*inv);
      uv.push(...uvf(px,py,s,j));
    });
  }
  const loop=closed?P:P-1;
  for(let i=0;i<ss.length-1;i++)for(let j=0;j<loop;j++){
    const a=i*P+j,b=i*P+(j+1)%P,c=a+P,d=b+P;
    idx.push(a,c,b,b,c,d);
  }
  if(closed){
    const tri=T.ShapeUtils.triangulateShape(prof.map(([x,y])=>new T.Vector2(x,y)),[]);
    for(const [ring,dir] of [[0,1],[ss.length-1,-1]]){
      const base=pos.length/3;
      for(let j=0;j<P;j++){pos.push(...pos.slice((ring*P+j)*3,(ring*P+j)*3+3));uv.push(prof[j][0]*4,prof[j][1]*4)}
      const v=j=>new T.Vector3(...pos.slice((base+j)*3,(base+j)*3+3));
      for(const [a,b,c] of tri){
        const n=new T.Vector3().crossVectors(v(b).sub(v(a)),v(c).sub(v(a)));
        // the first ring faces back along +z, the last faces forward along -z
        (n.z*dir>0)?idx.push(base+a,base+b,base+c):idx.push(base+a,base+c,base+b);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}
const bodyUV=(px,py,s)=>[(px+py)*4.3,s*4.3+py*.82];
const bandUV=(px,py,s)=>[px/.052+.5,s];

export function makeTrack(scene){
  const group=new T.Group();scene.add(group);
  const iron=finish('oxide',0x9c8676,.1,.0011);
  const running=finish('running',0xffffff,.72,.00015);
  const cement=finish('stone',0xe0dbd1,0,.0013);
  const steel=finish('paint',0x8e979b,.45,.0003);
  const greasy=finish('oxide',0x7d7a74,.3,.0004);
  const pad=new T.MeshStandardMaterial({color:0x17191a,roughness:.97});
  const clipMat=finish('oxide',0xd9c7a8,.16,.00035);
  const mesh=(g,m,parent=group)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o};

  const blades={};
  for(const [key,r] of Object.entries(RAILS)){
    const ss=samples(r.from,r.to);
    const xf=s=>r.x(s,0),wf=s=>bladeScale(key,s),hf=s=>bladeHeight(key,s);
    const body=mesh(sweep(PROFILE,xf,wf,hf,ss,true,bodyUV),iron);
    const band=mesh(sweep(BAND,xf,wf,hf,ss,false,bandUV),running);
    band.castShadow=false;
    body.userData.role=band.userData.role=r.blade?'blade':'rail';
    if(r.blade)blades[key]={body,band,ss,wf,hf};
  }
  let current=0;
  function setPoints(p){
    if(Math.abs(p-current)<1e-4)return;current=p;
    for(const [key,b] of Object.entries(blades)){
      const xf=s=>RAILS[key].x(s,p);
      for(const [m,prof,closed,uvf] of [[b.body,PROFILE,true,bodyUV],[b.band,BAND,false,bandUV]]){
        const g=sweep(prof,xf,b.wf,b.hf,b.ss,closed,uvf);
        m.geometry.attributes.position.array.set(g.attributes.position.array);
        m.geometry.attributes.position.needsUpdate=true;
        m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere();g.dispose();
      }
    }
    moveLinkage(p);
  }

  // Concrete sleepers: long turnout sleepers until the two routes separate, then one per track.
  const sleeperGeo=unwrap(new RoundedBoxGeometry(2.75,.196,.247,2,.03),.48);
  const plain=[];
  const fasten=[];// [x, s, yaw, gaugeSide] for pads and clips
  const railsAt=s=>Object.entries(RAILS).filter(([k,r])=>s>=r.from&&s<=r.to);
  for(let s=-88.5;s<228;s+=.6){
    const o=offset(s);
    if(s>-1.2&&o<2.95){
      const left=s>-.4&&s<1.8?-2.95:-1.42, right=Math.max(1.42,G+mid(s)+.56);
      const g=unwrap(new RoundedBoxGeometry(right-left,.196,.247,2,.03),.48);
      const m=mesh(g,cement);m.position.set((left+right)/2,-.112,-s);
    }else{
      plain.push([0,s,0]);
      if(s>0)plain.push([o,s,-Math.atan(slope(offset,s))]);
    }
    if(s>-30&&s<64){
      const here=railsAt(s).map(([key,r])=>[key,r,r.x(s,0)]);
      for(const [key,r,x] of here){
        if(r.blade&&s<LB)continue;
        // a clip goes only where no other rail or blade sits within reach on that side
        const sides=[-1,1].filter(side=>!here.some(([k2,,x2])=>k2!==key&&(x2-x)*side>0&&Math.abs(x2-x)<.3)&&!(s>-.3&&s<LB&&side*x<0));
        if(sides.length)fasten.push([x,s,-Math.atan(slope(q=>r.x(q,0),s)),key,sides]);
      }
    }
  }
  const inst=(geo,mat,list,fn)=>{
    const im=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();
    list.forEach((it,i)=>{fn(o,it);o.updateMatrix();im.setMatrixAt(i,o.matrix)});
    im.castShadow=im.receiveShadow=true;group.add(im);return im;
  };
  inst(sleeperGeo,cement,plain,(o,[x,s,yaw])=>{o.position.set(x,-.112,-s);o.rotation.set(0,yaw,0)});
  // Rubber pad, cast insert and elastic clip on both sides of each rail seat.
  const clipCurve=new T.CatmullRomCurve3([[.117,.034,-.064],[.117,.035,.035],[.144,.058,.063],[.17,.07,.023],[.154,.063,-.045],[.114,.052,-.065],[.063,.031,-.035],[.06,.026,.034]].map(a=>new T.Vector3(...a)));
  const clipGeo=new T.TubeGeometry(clipCurve,40,.0105,8,false);
  const insertGeo=new RoundedBoxGeometry(.052,.071,.083,2,.011);
  const seats=[];
  for(const f of fasten)for(const side of f[4])seats.push([f[0],f[1],f[2],f[3],side]);
  inst(new T.BoxGeometry(.2,.016,.19),pad,fasten,(o,[x,s,yaw])=>{o.position.set(x,-.007,-s);o.rotation.set(0,yaw,0);o.scale.set(1,1,1)});
  inst(insertGeo,iron,seats,(o,[x,s,yaw,k,side])=>{o.position.set(x+side*.118*Math.cos(yaw),.012,-s+side*.118*Math.sin(-yaw));o.rotation.set(0,yaw,0);o.scale.set(1,1,1)});
  inst(clipGeo,clipMat,seats,(o,[x,s,yaw,k,side])=>{o.position.set(x,0,-s);o.rotation.set(0,yaw,0);o.scale.set(side,1,1)});

  // Slide plates carry the blades across; greased steel with a stock-rail clip on the outside.
  for(let s=.3;s<LB;s+=.6)for(const side of [-1,1]){
    const plate=mesh(new T.BoxGeometry(.42,.02,.2),greasy);
    plate.position.set(side*(GF-.13),-.004,-s);
    const clip=mesh(clipGeo,clipMat);clip.position.set(side*G,0,-s);clip.scale.x=side;
    const ins=mesh(insertGeo,iron);ins.position.set(side*(G+.118),.012,-s);
  }

  // Two stretcher bars tie the blades so they move together; a drive rod runs to the point machine.
  const bars=[.62,1.82].map(s=>{
    const bar=mesh(new T.BoxGeometry(1,.052,.018),steel);bar.userData.role='blade';
    const lugs=[-1,1].map(()=>{const l=mesh(new RoundedBoxGeometry(.06,.07,.05,2,.008),steel);return l});
    const bolts=[-1,1].map(()=>{const b=mesh(new T.CylinderGeometry(.013,.013,.09,6),steel);b.rotation.z=Math.PI/2;return b});
    return {s,bar,lugs,bolts};
  });
  const machine=new T.Group();group.add(machine);
  machine.position.set(-2.28,0,-.95);
  const housingPaint=finish('paint',0x6c786c,.05,.0005);
  const casting=finish('oxide',0x6a6f68,.18,.0006);
  const base=mesh(new T.BoxGeometry(1.15,.05,.7),casting,machine);base.position.y=.01;
  const shell=mesh(new RoundedBoxGeometry(1.0,.27,.5,3,.04),housingPaint,machine);shell.position.y=.17;
  for(let i=-2;i<=2;i++){const rib=mesh(new RoundedBoxGeometry(.035,.03,.46,2,.01),housingPaint,machine);rib.position.set(i*.18,.312,0)}
  for(const x of [-.46,.46])for(const z of [-.2,.2]){const b=mesh(new T.CylinderGeometry(.017,.017,.035,6),steel,machine);b.position.set(x,.3,z)}
  for(const x of [-.53,.53])for(const z of [-.3,.3]){const b=mesh(new T.CylinderGeometry(.02,.02,.04,6),steel,machine);b.position.set(x,.05,z)}
  const hasp=mesh(new T.BoxGeometry(.06,.08,.02),steel,machine);hasp.position.set(-.3,.2,.255);
  const conduit=mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.5,.12,-.12],[-.75,.1,-.12],[-.9,-.02,-.2],[-1.2,-.12,-.3]].map(a=>new T.Vector3(...a))),20,.03,8),pad,machine);
  const rod=mesh(new T.CylinderGeometry(.018,.018,1,10),steel);rod.rotation.z=Math.PI/2;
  const crank=mesh(new RoundedBoxGeometry(.05,.1,.06,2,.01),steel);
  rod.userData.role=crank.userData.role='blade';
  function moveLinkage(p){
    for(const b of bars){
      const xl=RAILS.LB.x(b.s,p),xr=RAILS.RB.x(b.s,p);
      b.bar.scale.x=xr-xl-.03;b.bar.position.set((xl+xr)/2,.075,-b.s);
      b.lugs[0].position.set(xl+.03,.075,-b.s);b.lugs[1].position.set(xr-.03,.075,-b.s);
      b.bolts[0].position.set(xl+.02,.075,-b.s);b.bolts[1].position.set(xr-.02,.075,-b.s);
    }
    const tip=RAILS.LB.x(.95,p)+.05;
    const from=-1.78;
    rod.scale.y=tip-from;rod.position.set((tip+from)/2,-.03,-.95);
    crank.position.set(tip,.02,-.95);
  }
  current=-1;setPoints(0);

  // Gold edge along the gauge corner of each blade when it is closed (shown one at a time).
  const goldMat=new T.MeshBasicMaterial({color:0xffbe24,toneMapped:false});
  const edges={};
  for(const [key,sign] of [['LB',1],['RB',-1]]){
    const pts=[];
    for(let s=.02;s<=LB;s+=.1){const p=key==='LB'?0:1,x=RAILS[key].x(s,p)+sign*bladeW(s)/2;pts.push(new T.Vector3(x-sign*.002,.175*bladeHeight(key,s)-.004,-s))}
    const e=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),200,.0095,8),goldMat);
    e.visible=false;group.add(e);edges[key]=e;
  }

  // Approach rails: gold gauge corners for "the track turns the wheels".
  const approach=new T.Group();approach.visible=false;group.add(approach);
  for(const x of [-GF+.003,GF-.003]){
    const pts=[V3(x,.172,14),V3(x,.172,-.2)];
    approach.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),8,.0095,8),goldMat));
  }

  // Inside the point machine: motor, reduction gears, throw slide (moves the drive rod) and lock slide.
  const inner=new T.Group();inner.visible=false;machine.add(inner);
  const copper=finish('paint',0xb8743a,.5,.0004),gearSteel=new T.MeshStandardMaterial({color:0xe0a032,roughness:.3,metalness:.75}),warm=new T.MeshStandardMaterial({color:0xffb347,emissive:0xff9a2a,emissiveIntensity:.0,roughness:.4,metalness:.3});
  const motor=new T.Group();motor.position.set(-.24,.17,-.09);inner.add(motor);
  const can=mesh(new T.CylinderGeometry(.085,.085,.3,28),new T.MeshStandardMaterial({color:0xc4622a,roughness:.35,metalness:.6,transparent:true,opacity:.55}),motor);can.rotation.z=Math.PI/2;
  const rotor=new T.Group();motor.add(rotor);
  for(let i=0;i<10;i++){const w=mesh(new T.BoxGeometry(.28,.02,.03),copper,rotor);const a=i/10*Math.PI*2;w.position.set(0,Math.cos(a)*.06,Math.sin(a)*.06);w.rotation.x=a}
  const gear=(r,teeth,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);inner.add(g);
    mesh(new T.CylinderGeometry(r,r,.03,32),gearSteel,g).rotation.z=Math.PI/2;
    for(let i=0;i<teeth;i++){const a=i/teeth*Math.PI*2;const t=mesh(new T.BoxGeometry(.03,.018,.018),gearSteel,g);t.position.set(0,Math.cos(a)*(r+.008),Math.sin(a)*(r+.008));t.rotation.x=a}
    return g};
  const g1=gear(.04,12,-.06,.17,-.09),g2=gear(.075,22,-.02,.17,.03);
  const throwSlide=mesh(new T.BoxGeometry(.62,.05,.06),gearSteel,inner);throwSlide.position.set(.18,.12,.06);
  const notch=mesh(new T.BoxGeometry(.05,.052,.062),new T.MeshStandardMaterial({color:0x2a2f33,roughness:.6}),throwSlide);notch.position.set(.12,0,0);
  const lockSlide=mesh(new T.BoxGeometry(.05,.04,.3),warm,inner);lockSlide.position.set(.3,.12,-.12);
  const xrayMat=rimGlass(1);
  const shellParts=machine.children.filter(o=>o!==inner&&o!==base);
  const shellMats=shellParts.map(o=>o.material);
  const rims=new T.Group();rims.visible=false;machine.add(rims);
  for(const o of shellParts.filter(o=>o===shell||o.geometry.parameters?.width>.03)){const e=new T.LineSegments(new T.EdgesGeometry(o.geometry,30),new T.LineBasicMaterial({color:0x8fe8ff,transparent:true,opacity:.9}));e.position.copy(o.position);e.rotation.copy(o.rotation);rims.add(e)}
  function setMachine({xray=0,p=0,lock=1,glow=0}){
    inner.visible=xray>0;rims.visible=false;
    shellParts.forEach((o,i)=>{o.material=xray>0?xrayMat:shellMats[i]});
    rotor.rotation.x=(1-p)*38;g1.rotation.x=(1-p)*38;g2.rotation.x=-(1-p)*38*.04/.075;
    throwSlide.position.x=.18+p*THROW;
    lockSlide.position.z=-.12+.18*lock*(1-p);// the lock enters the notch only with the blades home
    warm.emissiveIntensity=glow;
  }
  setMachine({});

  // EP28-style X-ray of the turnout: fixed rails as cyan glass, the moving blades and linkage as solid
  // brass, sleepers as navy blocks; small fittings drop out so the mechanism reads alone.
  const glassMat=rimGlass(1);
  const brass=new T.MeshStandardMaterial({color:0xe0a032,roughness:.3,metalness:.75,envMapIntensity:1.4});
  const brassTop=new T.MeshStandardMaterial({color:0xffd27a,roughness:.18,metalness:.85});
  const navy=new T.MeshLambertMaterial({color:0x2a4c6b});
  const swaps=[];
  group.traverse(o=>{
    if(!o.isMesh||o.material===goldMat)return;
    let inMachine=false;for(let p=o.parent;p;p=p.parent)if(p===machine)inMachine=true;
    if(inMachine)return;
    const role=o.userData.role;
    let to=null;
    if(role==='blade')to=o.material===running?brassTop:brass;
    else if(role==='rail')to=glassMat;
    else if(o.material===cement)to=navy;
    else to='hide';
    swaps.push([o,o.material,to]);
  });
  let xrayOn=false;
  function setXray(on){
    if(on===xrayOn)return;xrayOn=on;
    for(const [o,orig,to] of swaps){
      if(to==='hide')o.visible=!on;
      else o.material=on?to:orig;
      if(o.userData.role==='rail')o.castShadow=!on;
    }
  }

  return {group,setPoints,machine,blades,bars,edges,approach,setMachine,setXray};
}
