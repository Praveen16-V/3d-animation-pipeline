import * as T from 'three';

// Seamless 3-ply cotton. Horizontal UV runs along the length, vertical wraps around it.
// Mipmaps average away individual filaments in the wide machine shots.
const size=256;
function makeTexture(normal){
  const pixels=new Uint8Array(size*size*4);
  const tau=Math.PI*2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const twist=tau*(3*v-u)+.11*Math.sin(tau*(u+v));
    const hairs=.5*Math.sin(twist*8+tau*v)+.3*Math.cos(twist*11-tau*u)+.2*Math.sin(twist*19+tau*v);
    const valley=((1-Math.cos(twist))/2)**4;
    const fiber=1-.44*valley+.17*hairs+.045*Math.sin(tau*(11*u+7*v));
    const slope=.34*Math.sin(twist)*(1+valley)+.09*hairs;
    const nz=1/Math.sqrt(1+1.25*slope*slope);
    const i=4*(x+y*size);
    if(normal){
      pixels[i]=128-63*slope*nz;
      pixels[i+1]=128+127*slope*nz;
      pixels[i+2]=128+127*nz;
    }else pixels[i]=pixels[i+1]=pixels[i+2]=Math.min(255,226*fiber);
    pixels[i+3]=255;
  }
  const map=new T.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
const map=makeTexture(false), normalMap=makeTexture(true);
export function cottonThread(color){
  return new T.MeshStandardMaterial({color,roughness:.94,metalness:0,map,normalMap});
}

export function twistTube(geometry, length, radius, sides){
  const uv=geometry.attributes.uv;
  const pos=geometry.attributes.position, n=geometry.attributes.normal;
  const repeats=length/(radius*3.9);
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i)*repeats, v=uv.getY(i);
    uv.setX(i,u);
    // Taper the relief where longitudinal sampling gets too coarse.
    const amp=Math.min(1,pos.count/(sides+1)/repeats/6);
    const d=radius*amp*(.048*Math.cos(2*Math.PI*(3*v-u))+.018*Math.sin(u*3.7));
    pos.setXYZ(i,pos.getX(i)+d*n.getX(i),pos.getY(i)+d*n.getY(i),pos.getZ(i)+d*n.getZ(i));
  }
  return geometry;
}

// A sparse nap at the silhouette of the magnified lockstitch. Use stable strand
// indices so the fibres move with the same part of the thread as it tightens.
export function cottonNap(parent, color) {
  const count=780;
  const positions=new T.BufferAttribute(new Float32Array(count*6),3);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',positions);
  const nap=new T.LineSegments(geometry,new T.LineBasicMaterial({
    color,transparent:true,opacity:.31,depthWrite:false,
  }));
  nap.frustumCulled=false;
  parent.add(nap);
  const random=i=>T.MathUtils.euclideanModulo(Math.sin(i*34.731)*38435.4,1);
  return tube=>{
    const p=tube.attributes.position,n=tube.attributes.normal;
    const last=tube.parameters.tubularSegments;
    for(let i=0;i<count;i++){
      const v=Math.floor(random(i+900)*12);
      const k=Math.floor(random(i+120)*last);
      const a=k*13+v,b=a+13;
      const h=.09+.34*random(i+1900)**3;
      positions.setXYZ(2*i,p.getX(a),p.getY(a),p.getZ(a));
      positions.setXYZ(2*i+1,p.getX(b)+h*n.getX(b),p.getY(b)+h*n.getY(b),p.getZ(b)+h*n.getZ(b));
    }
    positions.needsUpdate=true;
  };
}
