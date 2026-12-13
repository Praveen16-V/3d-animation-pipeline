import * as T from 'three';
export function impact(scene){
 const root=new T.Group();scene.add(root);
 const steel=new T.MeshStandardMaterial({color:0xbacdda,roughness:.26,metalness:.78,side:T.DoubleSide});
 const v=[],ix=[];
 for(let i=0;i<=48;i++){
  const t=i/48;
  for(let x of [0,12])v.push(x,.654+(t-.5)*.32,-.046*Math.cos(t*4*Math.PI));
  const j=i*2;if(j)ix.push(j-2,j-1,j,j,j-1,j+1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();
 const beam=new T.Mesh(geo,steel);beam.castShadow=beam.receiveShadow=true;root.add(beam);
 for(let x of [.31,1.18,2.04,3.21,4.02]){
  for(let side of [-1,1]){
   const stud=new T.Mesh(new T.SphereGeometry(.017,16,10),steel);
   stud.scale.z=.53;stud.position.set(x,.655+side*.08,.046);root.add(stud);
  }
 }
 const nose=new T.PointLight(0xff7d32,.54,.79);nose.position.set(.05,.73,.07);root.add(nose);
 const glow=new T.PointLight(0xff5424,1,1.3,1.5);root.add(glow);
 const chips=[];
 for(let i=0;i<68;i++){
  const g=new T.TetrahedronGeometry(.009+.021*(i%11)/11),m=new T.Mesh(g,new T.MeshStandardMaterial({color:[0xe2fbff,0x315468,0x89b6cf,0xffffff][i%4],metalness:.55,roughness:.2}));
  m.scale.set(1.4,.25,1);root.add(m);chips.push(m)
 }
 return (active,h,u)=>{
  root.visible=active;if(!active)return;
  glow.position.set(h+.06,.76,.11);glow.intensity=1.05+.46*Math.sin(u*9);
  chips.forEach((m,i)=>{
   const k=u*.78+.065-(i%14)*.012;
   m.visible=k>0;
   const y=.69+(.9+2.35*Math.abs(Math.sin(i*89)))*k-4.905*k*k;
   m.position.set(.05+k*(.33+Math.cos(32*i)),Math.max(.012,y),Math.sin(i*34)*(.11+1.84*k));
   m.rotation.set(i+6*k,i*15+11*k,7*k)
  })
 }
}
