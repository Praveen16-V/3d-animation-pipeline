import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const P=Math.PI,V=(...a)=>new T.Vector3(...a);
const mat=(color,metalness=.7,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(g,geo,m,x=0,y=0,z=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;
}
function box(g,m,x,y,z,w,h,d,r=.004){return mesh(g,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)}
function texture(wood=false){
 let n=8765;const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
 ctx.fillStyle=wood?'#bb9366':'#dddfe0';ctx.fillRect(0,0,512,512);
 for(let i=0;i<33000;i++){
  ctx.fillStyle=rand()>.45?'#ffffff24':'#311c121f';ctx.fillRect(rand()*512,rand()*512,rand()*3,wood?rand()*35:rand()*4)
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
export function terminal(scene){
 const zinc=mat(0xc3cdda,.78,.265),chrome=mat(0xf7faff,.86,.21),iron=mat(0x3c4b56,.74,.38),dark=mat(0x17202a,.44,.52),amber=mat(0xffac14,.16,.4);
 zinc.map=zinc.bumpMap=texture();zinc.bumpScale=.00012;
 const head=new T.Group();scene.add(head);
 const hex=new T.CylinderGeometry(.018,.018,.014,6),washer=new T.CylinderGeometry(.026,.026,.005,32);
 function bolt(g,x,y,z,side=1){
  mesh(g,washer,iron,x,y,z).rotation.x=P/2;mesh(g,hex,chrome,x,y,z+.008*side).rotation.x=P/2;
 }
 const shell=zinc.clone(),frame=iron.clone();
 box(head,frame,.029,.63,0,.058,.62,.58,.014);
 box(head,dark,-.001,.63,0,.005,.582,.54);
 const hazard=document.createElement('canvas');hazard.width=hazard.height=512;
 let ctx=hazard.getContext('2d');ctx.fillStyle='#161b22';ctx.fillRect(0,0,512,512);
 ctx.rotate(-.72);ctx.fillStyle='#ffb514';for(let i=-600;i<600;i+=140)ctx.fillRect(i,0,70,800);
 const decal=new T.CanvasTexture(hazard);decal.colorSpace=T.SRGBColorSpace;
 mesh(head,new T.PlaneGeometry(.54,.58),new T.MeshStandardMaterial({map:decal}),-.005,.63,0).rotation.y=-P/2;
 for(let k of [-1,1]){
  box(head,shell,.52,.63+k*.211,.024,.95,.027,.49);
  box(head,frame,.125,.63,.018+k*.17,.137,.455,.027);
  box(head,shell,.773,.63,k*.087,.46,.402,.013);
  box(head,iron,.773,.63+k*.201,.085,.46,.022,.032);
  box(head,frame,.982,.63,k*.087,.026,.401,.023);
  for(let x of [.63,.85,.94])for(let y of [.49,.77])bolt(head,x,y,k*.095,k);
  for(let y of [.38,.88])mesh(head,hex,chrome,.064,y,k*.23).rotation.z=P/2;
  box(head,iron,1.1,.63+k*.178,0,.38,.024,.16);
  box(head,shell,1.1,.63+k*.157,-.075,.38,.047,.012);
 }
 // Tangent-continuous quarter bend. Material distance is measured from the rail end.
 const rad=.255, corner=.546, arc=rad*P/2, cy=.63;
 function path(d){
  let a=T.MathUtils.clamp(d/rad,0,P/2);
  return [corner-Math.min(d,0)-rad*Math.sin(a),rad*(1-Math.cos(a))+Math.max(0,d-arc),a];
 }
 const guide=chrome.clone(),die=mat(0x274357,.56,.38),lip=mat(0xd78c39,.67,.29);
 die.side=T.DoubleSide;
 for(let side of [-1,1]){
  const v=[],ix=[];
  for(let i=0;i<=60;i++){
   const d=-.22+i*.012,[x,z,a]=path(d),gap=side*(.015+.052*T.MathUtils.smoothstep(-d,0,.22));
   for(let y of [-.19,.19])v.push(x+gap*Math.sin(a),cy+y,z+gap*Math.cos(a));
   let j=i*2;if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();guide.side=T.DoubleSide;mesh(head,geo,side<0?die:guide);
  // The far die and the upper and lower flange edges remain solid in the cutaway.
  for(const sign of [-1,1]){
    const pts=[];
    for(let j=0;j<=60;j++){
      const depth=-.22+j*.012,[x,z,a]=path(depth);
      const gap=side*(.016+.052*T.MathUtils.smoothstep(-depth,0,.22));
      pts.push(V(x+gap*Math.sin(a),cy+sign*.187,z+gap*Math.cos(a)));
    }
    mesh(head,new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,.008,10,false),side===1?lip:die);
  }
 }
 const railMat=zinc.clone();railMat.roughness=.31;railMat.bumpScale=.00006;railMat.side=T.DoubleSide;
 const rows=460,cols=36,geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((rows+1)*(cols+1)*3),3),uv=[],ix=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  let k=i*(cols+1)+j;uv.push(i/45,j/cols);
  if(i&&j)ix.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
 }
 geo.setIndex(ix);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('position',pos);
 const beam=mesh(scene,geo,railMat);beam.frustumCulled=false;
 // A dark ring keeps the tracked material point readable against a bright reflection.
 const marker=mesh(scene,new T.SphereGeometry(.021,24,14),new T.MeshBasicMaterial({color:0xff9200}));
 const hot=new T.PointLight(0xff621d,1,.84,1.6);hot.position.set(.46,.71,.16);head.add(hot);
 const halo=mesh(marker,new T.RingGeometry(.029,.033,48),new T.MeshBasicMaterial({color:0xffe26a,side:T.DoubleSide,depthTest:false}));
 halo.renderOrder=10;halo.castShadow=false;
 const ring=mesh(halo,new T.RingGeometry(.033,.041,48),new T.MeshBasicMaterial({color:0x241607,side:T.DoubleSide,depthTest:false}));ring.renderOrder=11;ring.castShadow=false;
 const posts=[],wood=mat(0xffffff,0,.91);wood.map=texture(true);
 for(let i=0;i<9;i++){
  let g=new T.Group();scene.add(g);g.position.set(1.18+i*1.9,0,-.19);posts.push(g);
  box(g,wood,0,.409,0,.152,.818,.195,.006);box(g,iron,0,.015,0,.215,.028,.245);
  box(g,zinc,0,.63,.115,.105,.13,.052);bolt(g,0,.63,.145);
  box(g,amber,0,.772,.1,.091,.028,.008)
 }
 const outlines=[];
 for(const o of head.children){
  if(o.material!==shell&&o.material!==frame)continue;
  const l=new T.LineSegments(new T.EdgesGeometry(o.geometry,28),new T.LineBasicMaterial({color:0x77faff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  o.add(l);l.renderOrder=4;outlines.push(l)
 }
 function pose(h,cut,showMark,contact){
  for(const l of outlines)l.material.opacity=cut*.84;
  head.position.x=h;hot.intensity=contact?.08+cut*.23:0;
  for(const m of [shell,frame,guide]){m.transparent=true;m.opacity=1-cut*(m===shell?.88:m===guide?.85:.15);m.depthWrite=cut<.3;m.color.set(m===frame?0x3c4b56:0xedf4fb).lerp(new T.Color(0x4ddafa),cut*.8)}
  for(const part of head.children)if(part.geometry===hex||part.geometry===washer)part.visible=cut<.65;
  for(let g of posts){const f=T.MathUtils.smoothstep(h-g.position.x,-1.1,-.32);g.rotation.x=-f*1.49;g.rotation.z=-.21*Math.sin(f*Math.PI);g.visible=true}
  for(let i=0;i<=rows;i++){
   let s=i<=400?i*.0225:9+(i-400)*.16,d=h+corner-s;
   const [x,z,a]=path(d),fold=T.MathUtils.smoothstep(-d,.015,.245);
   for(let j=0;j<=cols;j++){
    const t=j/cols,off=fold*(-.039*Math.cos(4*P*t));
    pos.setXYZ(i*(cols+1)+j,h+x+off*Math.sin(a),cy+(t-.5)*(.366-.056*fold),z+off*Math.cos(a));
    if(i===154&&j===27)marker.position.set(h+x+(off+.008)*Math.sin(a),cy+.25*(.366-.056*fold),z+(off+.008)*Math.cos(a));
   }
  }
  marker.visible=showMark>0;
  marker.scale.setScalar(Number(showMark));pos.needsUpdate=true;geo.computeVertexNormals();
 }
 return {pose,marker,head,halo};
}
