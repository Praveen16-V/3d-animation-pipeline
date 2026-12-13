import {cottonThread} from './thread.js';
import * as T from 'three';
import {cord,vec} from './mechanism.js';

// A flattened cuff is a continuous tube split along its length at the torn seam.
export function buildSleeve(surface) {
  const group = new T.Group();
  const cloth = surface.clone();
  cloth.map=surface.map.clone();
  cloth.map.repeat.set(29,14);
  cloth.color.set('#c3d6ea');
  cloth.side = T.DoubleSide;
  const geometry = new T.PlaneGeometry(1, 1, 72, 30);
  const pos = geometry.attributes.position;
  const rest = [];
  for (let i = 0; i < pos.count; i++) {
    const u = geometry.attributes.uv.getX(i);
    const v = geometry.attributes.uv.getY(i);
    const angle = u * 2 * Math.PI;
    const curl = Math.sin(v * Math.PI);
    const cuff = 1 + .12 * Math.sin(v * 19) * Math.exp(-v * 13);
    const x = Math.sin(angle) * (.067 + v * .015) * cuff;
    const y = .020 + Math.cos(angle) * .015 + .0018 * Math.sin(angle * 6 + v * 9);
    const z = (v - .5) * .174;
    rest.push([x,y,z, Math.max(0,Math.cos(angle)) ** 10 * Math.sign(.5-u) * curl]);
    pos.setXYZ(i,x,y,z);
  }
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry,cloth);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  // Shadowed inner face behind the split, so the two blue edges remain distinct.
  const lining=new T.Mesh(new T.PlaneGeometry(.040,.170),
    new T.MeshStandardMaterial({color:'#101623',roughness:1}));
  lining.rotation.x=-Math.PI/2;
  lining.position.y=.012;
  group.add(lining);
  const red = cottonThread('#e43b23');
  const stitches = new T.InstancedMesh(new T.CapsuleGeometry(.0007,.0038,3,6),red,30);
  const uv=stitches.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*2.4,uv.getX(i));
  const stitch = new T.Object3D();
  for(let i=0;i<30;i++){
    const v=(i+.5)/30;
    stitch.position.set(.0006,.035+.0018*Math.sin(v*9)+.0005,(v-.5)*.174);
    stitch.rotation.set(Math.PI/2,0,-.48);
    stitch.updateMatrix();
    stitches.setMatrixAt(i,stitch.matrix);
  }
  group.add(stitches);
  group.position.set(-.49,.002,.10);
  group.rotation.y=.32;
  const needle = new T.Group();
  const metal = new T.MeshStandardMaterial({color:'#ccd5d9',metalness:.94,roughness:.23});
  const shaft = new T.Mesh(new T.CylinderGeometry(.0007,.00085,.038,20),metal);
  shaft.position.y=-.0015;
  const needleEye=new T.Mesh(new T.TorusGeometry(.00086,.00034,10,24),metal);
  needleEye.scale.y=1.95;
  needleEye.position.y=.0192;
  const tip = new T.Mesh(new T.ConeGeometry(.00085,.007,16),metal);
  tip.rotation.z=Math.PI;tip.position.y=-.024;
  needle.add(shaft,tip,needleEye);
  const threadGroup=new T.Group(); group.add(threadGroup);
  const tail=cord(threadGroup,red,.00054);
  const loose=new T.Group();
  group.add(loose);
  const fibers=new T.MeshStandardMaterial({color:'#8496ae',roughness:.9});
  const fringe=new T.InstancedMesh(new T.CylinderGeometry(.00007,.00016,1,5),fibers,96);
  loose.add(fringe);
  const whisker=new T.Object3D();
  group.add(needle);
  return {group, update(gap,sewn,needleY){
    for(let i=0;i<pos.count;i++){
      const [x,y,z,w]=rest[i];
      pos.setXYZ(i,x+w*gap,y+Math.abs(w)*gap*.21,z);
    }
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
    stitches.visible=sewn;
    needle.visible=!sewn && needleY<.175;
    const baseX=-gap-.003;
    needle.position.set(baseX,needleY,.002);
    needle.rotation.z=-.12;
    const eye=vec(baseX+.0023,needleY+.0191,.002);
    const rise=T.MathUtils.clamp((eye.y-.040)/.045,0,1);
    const drawn=T.MathUtils.smoothstep(eye.y,.073,.129);
    const below=T.MathUtils.smoothstep(.035-eye.y,0,.025);
    tail([eye.clone().add(vec(-.001,.002,-.003)),eye,
      vec(eye.x+.002*(1-below),eye.y+.002,.0035),
      vec(.010-.011*below,.042+rise*.015+drawn*.125,.008),
      vec(.023-.010*drawn,.036+rise*.008+drawn*.12,.012),
      vec(.034-.013*drawn,.034+rise*.004+drawn*.116,.015)]);
    threadGroup.visible=needle.visible;
    loose.visible=!sewn;
    for(let i=0;i<96;i++){
      const side=i%2?1:-1;
      const v=(i+.5)/96;
      const space=gap*Math.sin(v*Math.PI);
      whisker.position.set(side*(space-.0006),.035+.0018*Math.sin(v*9)+space*.21,(v-.5)*.174);
      whisker.rotation.set(.45*Math.cos(i*13),.25*Math.sin(i*5),side*(1.38+.36*Math.sin(i)));
      whisker.scale.y=.001+.002*Math.abs(Math.cos(i*8));
      whisker.updateMatrix();
      fringe.setMatrixAt(i,whisker.matrix);
    }
    fringe.instanceMatrix.needsUpdate=true;
  }};
}
