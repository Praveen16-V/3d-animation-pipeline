import * as T from 'three';
// Seamless seeded surface fields. Red encodes relief and green encodes roughness.
const N=512;
let seed=3164;
const random=()=>(seed=seed*16807%2147483647)/2147483647;
const lattice=Float32Array.from({length:N*N},()=>random()-.5);
function noise(x,y,w,h=w){
 x*=w;y*=h;
 const i=x|0,j=y|0,k=(i+1)%w,l=((j+1)%h)*N;
 let a=x-i,b=y-j;a*=a*(3-2*a);b*=b*(3-2*b);
 return (1-b)*((1-a)*lattice[j*N+i]+a*lattice[j*N+k])+b*((1-a)*lattice[l+i]+a*lattice[l+k]);
}
function texture(bytes,srgb){
 const t=new T.DataTexture(new Uint8Array(bytes.buffer),N,N);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 if(srgb)t.colorSpace=T.SRGBColorSpace;
 t.needsUpdate=true;return t;
}
function maps(kind){
 const rgb=new Uint8ClampedArray(N*N*4),data=new Uint8ClampedArray(rgb.length);
 for(let i=0;i<N*N;i++){
 const x=(i%N)/N,y=(i>>9)/N,d=4*i;
 let large=noise(x,y,5),spots=noise(x,y,21),dust=noise(x,y,74),fine=lattice[i];
 let a=large*.65+spots*.43+dust*.28+fine*.17;
 let col,rough,height;
 switch(kind){
 case 'oxide':{
 const rust=T.MathUtils.smoothstep(a,.12,.44)*.15;
 const pit=Math.max(0,-dust-fine*.6-.26);
 let l=spots*10+fine*10+dust*12-24*pit;
 col=[145+rust*32+l,144+rust*12+l,142+rust*2+l];
 height=115+dust*25+spots*22+fine*15-45*pit;rough=190+rust*55;break}
 case 'stone':{
 const pore=Math.max(0,-noise(x,y,127)-fine*.36-.32);
 let l=171+large*38+spots*23+dust*28+fine*32-pore*305;
 col=[l+4,l,l-8];height=135+dust*65+fine*38-pore*420;rough=243+fine*20;break}
 case 'running':{
 const streak=noise(x,y,230,3)*40+noise(x,y,61,5)*24;
 let edge=T.MathUtils.smoothstep(Math.abs(x-.5),.29,.49);
 let l=187+streak+fine*18+large*11;
 col=[l-72*edge,l+7-106*edge,l+9-124*edge];height=125+streak;
 rough=107+streak+edge*94;break}
 default:{
 let grime=Math.max(0,noise(x,y,82,3)+large-.32);
 let l=237+large*19+dust*9+fine*11-52*grime;
 col=[l,l-8*grime,l-17*grime];height=130+fine*15+dust*13;rough=209+large*35+grime*48;
 }}
 rgb.set([...col,255],d);data.set([height,rough,0,255],d);
 }
 return {map:texture(rgb,true),detail:texture(data,false)};
}
const library={};
export function finish(kind,color,metalness,relief){
 const {map,detail}=library[kind]??=maps(kind);
 return new T.MeshStandardMaterial({color,metalness,roughness:1,map,roughnessMap:detail,bumpMap:detail,bumpScale:relief});
}
// Map the long faces of concrete and body panels at physical scale.
export function unwrap(g,period){
 const {position:p,normal:n,uv}=g.attributes;
 for(let j=0;j<p.count;j++){
 const x=Math.abs(n.getX(j)),y=Math.abs(n.getY(j)),z=Math.abs(n.getZ(j));
 uv.setXY(j,(x>y&&x>z?p.getZ(j):p.getX(j))/period,(y>x&&y>z?p.getZ(j):p.getY(j))/period);
 }
 return g;
}

