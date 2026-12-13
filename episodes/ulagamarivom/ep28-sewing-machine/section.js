import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cord,vec} from './mechanism.js';

// Magnified longitudinal section. The red loop passes behind and then in front of the blue strand.
export function makeSection(scene,model){
  const group=new T.Group();
  scene.add(group);
  group.position.set(.55,.17,0);
  group.scale.setScalar(.001);
  const fabric=model.cotton.clone();
  fabric.map=fabric.map.clone();
  fabric.map.repeat.set(11,1.8);
  const rows=[];
  for(const side of [-1,1]){
    const row=new T.Group();
    group.add(row);
    const band=new T.Mesh(new RoundedBoxGeometry(132,6,18,4,.9),fabric);
    band.position.z=-9;
    row.add(band);
    const yarn=new T.InstancedMesh(new T.CapsuleGeometry(.76,3.8,4,8),fabric,73);
    const stamp=new T.Object3D();
    for(let i=0;i<73;i++){
      stamp.position.set((i-36)*1.8,0,0);
      stamp.rotation.z=.18*side;
      stamp.updateMatrix();yarn.setMatrixAt(i,stamp.matrix);
    }
    row.add(yarn);
    rows.push(row);
  }
  const red=cord(group,model.red,1.26,'#ff9a89');
  const blue=cord(group,model.blue,1.24,'#82dfff');
  return {group,draw(k){
    const meet=-17+17*k;
    const spread=4.2+7*(1-k);
    rows[0].position.y=-spread;rows[1].position.y=spread;
    red([vec(-70,spread+4,2),vec(-28,spread+4,2),vec(-24,spread+3,2),vec(-22,0,2),
      vec(-19,-1,2),vec(-16,spread+3,2),vec(-12,spread+4,2),vec(-6,spread+4,2),
      vec(-2,spread+2,1),vec(-1,meet+2,.4),vec(0,meet-1,3),vec(1.7,meet+1,5),
      vec(2.5,spread+1,4.5),vec(6,spread+4,2),vec(23,spread+4,2),vec(72,spread+4,2)]);
    blue([vec(-70,-spread-4,3),vec(-28,-spread-4,3),vec(-24,-spread-3,3),vec(-22,.7,4),
      vec(-19,1,4),vec(-16,-spread-3,3),vec(-11,-spread-4,3),vec(-6,-spread-4,3),
      vec(-3,meet+1.5,2.9),vec(1,meet+2,2.9),vec(4,meet+1,2.9),
      vec(9,-spread-4,3),vec(30,-spread-4,3),vec(70,-spread-4,3)]);
  }};
}
