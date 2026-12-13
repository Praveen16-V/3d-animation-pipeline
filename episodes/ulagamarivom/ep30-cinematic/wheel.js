import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Dimensions in metres, local +Z faces the observer. All four wheels share
// the same buffers and materials, with independent transforms for rolling.
let prototype;
export function makeWheel() {
  prototype ??= assemble();
  return prototype.clone();
}

function assemble() {
  const wheel=new T.Group();
  const tau=2*Math.PI;
  const finish=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const rubber=finish(0x222529,.87), tread=finish(0x292c2e,.88);
  const recess=finish(0x121416,.92), alloy=finish(0xd5d9db,.26,.83);
  const cast=finish(0x515b66,.36,.78), steel=finish(0x879198,.45,.74);
  const parts=new Map();
  function add(g,m) {
    if(!parts.has(m)) parts.set(m,[]);
    parts.get(m).push(g.index?g.toNonIndexed():g);
  }
  function lathe(points,m,n=80) {
    const profile=points.map(([r,z])=>new T.Vector2(r,z));
    add(new T.LatheGeometry(profile,n).rotateX(Math.PI/2),m);
  }
  function ring(r,z,t,m) {
    add(new T.TorusGeometry(r,t,6,80).translate(0,0,z),m);
  }
  function disc(r,z,h,m,n=64,x=0,y=0) {
    add(new T.CylinderGeometry(r,r,h,n).rotateX(Math.PI/2).translate(x,y,z),m);
  }
  function mesh(g,m,name) {
    const o=new T.Mesh(g,m);
    o.name=name;
    o.castShadow=o.receiveShadow=true;
    wheel.add(o);
    return o;
  }

  // The shoulder rounds off under the moulded tread. Recessed grooves
  // expose the dark carcass between staggered rows of directional blocks.
  const side=[[.218,.092],[.225,.102],[.239,.107],[.251,.109],[.291,.109],
    [.305,.106],[.317,.101],[.325,.094],[.330,.085],[.332,.071],[.333,.044]];
  lathe([...side.map(([r,z])=>[r,-z]),...side.slice().reverse()],rubber,112);
  for (const sign of [-1,1]){
    for(const r of [.241,.246,.296,.299])ring(r,sign*(r>.29?.1081:.1078),.00115,rubber);
  }

  // Each row is one instanced draw, including shallow chamfers around the edges.
  const count=68, pitch=tau/count;
  for(let j=-2;j<=2;j++) {
    const shape=new T.Shape();
    const width=Math.abs(j)===2?.036:.030;
    const skew=Math.sign(j)*.006, length=.027;
    shape.moveTo(-length/2-skew/2,-width/2);
    shape.lineTo(length/2-skew/2,-width/2);
    shape.lineTo(length/2+skew/2,width/2);
    shape.lineTo(-length/2+skew/2,width/2);
    shape.closePath();
    const block=new T.ExtrudeGeometry(shape,{depth:.007,bevelSize:.0007,bevelThickness:.0007,bevelSegments:1});
    const a=block.attributes.position;
    for(let i=0;i<a.count;i++){
      const z=a.getY(i)+j*.036, angle=a.getX(i)/.34;
      const shoulder=Math.max(0,(Math.abs(z)-.062)/.03);
      const r=.3323+a.getZ(i)-.008*shoulder*shoulder;
      a.setXYZ(i,r*Math.cos(angle),r*Math.sin(angle),z);
    }
    block.computeVertexNormals();
    const blocks=new T.InstancedMesh(block,tread,count);
    for(let i=0;i<count;i++){
      blocks.setMatrixAt(i,new T.Matrix4().makeRotationZ((i+.22*Math.abs(j))*pitch));
    }
    blocks.name='Tread';
    blocks.castShadow=blocks.receiveShadow=true;
    wheel.add(blocks);
  }

  // A radial height map makes the mould marks cast a small moving highlight.
  const label=document.createElement('canvas');
  label.width=label.height=1024;
  const ctx=label.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024);
  ctx.translate(512,512);ctx.fillStyle='#bbb';ctx.textAlign='center';
  ctx.textBaseline='middle';
  for (const [word,angle,size] of [['TOURING',0,38],['225 / 50   R18',Math.PI,26],['RADIAL',Math.PI/2,22],['TUBELESS',-Math.PI/2,22]]){
    ctx.font='bold '+size+'px Arial';
    [...word].forEach((ch,i)=>{
      ctx.save();
      ctx.rotate(angle+(i-(word.length-1)/2)*size*.8/478);
      ctx.fillText(ch,0,-476);ctx.restore();
    });
  }
  const stamp=new T.CanvasTexture(label);
  const embossed=rubber.clone();
  embossed.bumpMap=stamp;embossed.bumpScale=.001;
  const annulus=new T.RingGeometry(.252,.29,112);
  mesh(annulus.translate(0,0,.10912),embossed,'Sidewall');

  // Turned rim lip, recessed graphite barrel, rotor and two-tone split spokes.
  lathe([[.197,.094],[.195,.076],[.196,-.076],[.205,-.096],[.222,-.099],
    [.224,-.092],[.224,.092],[.218,.098],[.197,.094]],cast);
  ring(.221,.096,.005,alloy);
  ring(.198,.094,.0028,alloy);
  disc(.166,.012,.018,steel);
  disc(.091,.028,.030,cast);
  for(let i=0;i<5;i++)ring(.115+.009*i,.021,.00055,cast);
  for(let i=0;i<30;i++) {
    const a=i*tau/30,r=.148+(i%2)*.009;
    disc(.003,.0215,.001,recess,8,r*Math.cos(a),r*Math.sin(a));
  }
  const spokeShape=new T.Shape();
  spokeShape.moveTo(.049,-.012);
  spokeShape.quadraticCurveTo(.129,-.019,.209,-.012);
  spokeShape.lineTo(.209,.012);
  spokeShape.quadraticCurveTo(.117,.008,.049,.02);
  spokeShape.closePath();
  for(let i=0;i<5;i++){
    const angle=i*tau/5;
    for (const sign of [-1,1]){
      const g=new T.ExtrudeGeometry(spokeShape,{depth:.018,bevelSegments:2,bevelSize:.002,bevelThickness:.002});
      const p=g.attributes.position;
      for(let k=0;k<p.count;k++){
        const x=p.getX(k), y=p.getY(k), z=p.getZ(k);
        const u=(x-.05)/.16;
        p.setXYZ(k,x,y+sign*(.004+.036*u*u),z+.047+.031*u+.006*Math.sin(Math.PI*u));
      }
      g.computeVertexNormals();
      add(g.rotateZ(angle),alloy);
    }
    const boltAngle=angle+Math.PI/5;
    const x=.052*Math.cos(boltAngle),y=.052*Math.sin(boltAngle);
    disc(.012,.071,.004,recess,20,x,y);
    disc(.0085,.074,.011,alloy,6,x,y);
  }
  disc(.073,.052,.036,cast);
  ring(.071,.069,.0025,alloy);
  disc(.032,.071,.007,alloy);
  disc(.0275,.075,.003,cast);
  ring(.022,.077,.0009,alloy);
  for(const [mat,list] of parts)mesh(mergeGeometries(list),mat,'Wheel assembly');
  return wheel;
}
