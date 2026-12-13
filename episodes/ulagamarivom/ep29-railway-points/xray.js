import * as T from 'three';

// EP28 X-ray glass: nearly clear in the middle, bright cyan at the silhouette (Fresnel rim).
export function rimGlass(strength=1){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{amount:{value:strength}},
    vertexShader:`varying vec3 n,p;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        n=normalize(normalMatrix*normal);p=view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec3 n,p;uniform float amount;
      void main(){
        float edge=pow(1.-abs(dot(normalize(n),normalize(p))),2.5);
        gl_FragColor=vec4(mix(vec3(.10,.52,.71),vec3(.46,1.40,1.65),edge),amount*(.085+.61*edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// EP28 navy backdrop: a soft radial glow behind the subject.
export function navyBackdrop(){
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const g=c.getContext('2d'),r=g.createRadialGradient(128,230,0,128,230,300);
  r.addColorStop(0,'#43657d');r.addColorStop(.66,'#233f54');r.addColorStop(1,'#13232f');
  g.fillStyle=r;g.fillRect(0,0,256,512);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
