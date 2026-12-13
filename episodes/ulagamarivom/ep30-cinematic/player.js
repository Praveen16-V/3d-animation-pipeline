import * as THREE from 'three';
import {createScene} from '/scene.js';
const params=new URLSearchParams(location.search);
const el=id=>document.getElementById(id);
el('leader').style.display='none';
const timing=await (await fetch('/timing.json')).json();
const renderer=new THREE.WebGLRenderer({canvas:el('c'),antialias:true,preserveDrawingBuffer:true, powerPreference:'high-performance'});
const width=params.has('render')?1080:720;
renderer.setSize(width,width*16/9,false);
const gl=renderer.getContext(), info=gl.getExtension('WEBGL_debug_renderer_info');
window.gpuInfo=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
const draw=createScene(renderer);
window.FPS=30;
window.DURATION=timing.duration;
const bus=false;
const labels=bus?{3:'STEERING',4:'OFF-TRACKING',5:'WHEELBASE'}:{2:'IMPACT HEAD',4:'W-BEAM'};
const clamp=x=>Math.min(1,Math.max(0,x));
window.renderAt=t=>{
  const b=Math.max(0,timing.lines.findLastIndex(l=>l.start<=t));
  const line=timing.lines[b], end=b===8?timing.duration:line.end;
  const u=clamp((t-line.start)/(end-line.start));

  el('hook').style.opacity=b===0?clamp((.32-u)*12):0;
  const label=el('partName');
  label.textContent=labels[b]||'';
  label.style.cssText='left:470px;top:410px;opacity:'+(labels[b]?clamp(Math.min(u,.85-u)*10):0);
  const original=[0,3.267,6.633,10.933,17.033,22.367,25.967,32.733,41.7];
  draw(b-1,u,b===0?t-5.133:original[b-1]+u*(original[b]-original[b-1]));
  const word=el('word');
  const idx=line.starts.findLastIndex(s=>s<=t-line.start);
  const caption=line.text.split(/\s+/)[Math.max(0,idx)];
  if(word.textContent!==caption){
    word.textContent=caption;
    word.style.fontSize='60px';
    word.style.fontSize=Math.min(60,805*60/word.offsetWidth)+'px';
    word.style.color=/சக்கர|மஞ்சள்|தட்டை|வளை|ரிப்பன்|வேக/.test(caption)?'#ffd45a':'white';
  }
  const click=line.starts.at(-2);
  const p=b===8?clamp(.61+(t-line.start-click)/3.5):0;
  el('sub').style.opacity=clamp(p*6);
  el('sub').style.transform='translate(-50%,-50%) scale('+(.85+.15*clamp(p*7))+')';
  el('subscribeLabel').textContent=p>.61?'SUBSCRIBED':'SUBSCRIBE';
  el('subscribeLabel').classList.toggle('done',p>.61);
  el('tap').style.transform='translate('+175*clamp((p-.61)*5)+'px,'+65*(1-clamp(p*2))+ 'px)';
  el('bell').style.transform='rotate('+(p>.8?Math.sin((p-.8)*62)*18:0)+'deg)';
  el('chime').style.opacity=Number(p>.8);
};
window.renderAt(0);
window.sceneReady=true;
if(!params.has('render')){
  document.body.classList.add('preview');
  const get=id=>document.getElementById(id);
  const stage=get('stage'), voice=get('voice'), play=get('play'), scrub=get('scrub');
  function fit(){
    const scale=Math.min((innerHeight-64)/1920,innerWidth/1080);
    stage.style.transform='scale('+scale+')';
    stage.style.marginLeft=Math.max(0,(innerWidth-1080*scale)/2)+'px';
  }
  fit();addEventListener('resize',fit);
  const last=Math.round(window.DURATION*30)-1;
  scrub.max=last;
  let frame=-1;
  function show(index){
    const next=Math.max(0,Math.min(last,index));
    if(next===frame)return;
    frame=next;
    window.renderAt(frame/30);
    scrub.value=frame;
    get('time').textContent=(frame/30).toFixed(1)+' / '+window.DURATION.toFixed(1)+' s';
  }
  function seek(index){
    voice.pause();show(index);voice.currentTime=frame/30;
  }
  async function toggle(){
    if(!voice.paused){voice.pause();return}
    if(voice.ended || frame===last)seek(0);
    try{await voice.play()}catch{play.textContent='Retry audio'}
  }
  play.textContent='▶ Play with sound';
  play.onclick=toggle;
  voice.onplay=()=>play.textContent='⏸ Pause';
  voice.onpause=()=>play.textContent='▶ Play with sound';
  voice.onended=()=>{show(last);play.textContent='↻ Replay'};
  get('fps').textContent=bus?'EP29 · 30 fps':'EP30 · 30 fps';
  get('prev').onclick=()=>seek(frame-1);
  get('next').onclick=()=>seek(frame+1);
  scrub.oninput=()=>seek(Number(scrub.value));
  addEventListener('keydown',event=>{
    if(event.code==='Space'){event.preventDefault();toggle()}
    if(event.code==='ArrowRight'){event.preventDefault();seek(frame+1)}
    if(event.code==='ArrowLeft'){event.preventDefault();seek(frame-1)}
  });
  seek(Math.round((Number(params.get('t'))||0)*30));
  function tick(){
    if(!voice.paused)show(Math.floor(voice.currentTime*30));
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
