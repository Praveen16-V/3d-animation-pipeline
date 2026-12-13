import { MathUtils } from 'three';

// Word groups are anchored to breaths in the nine recorded Tamil takes.
const phrases=[
  [[0,7],[2.68,11],[4.67,14]],
  [[0,9],[3.10,15],[5.88,19],[7.45,26]],
  [[0,3],[1.21,7],[2.64,12],[4.50,16],[5.59,20],[7.12,23]],
  [[0,6],[1.95,11],[4.06,12],[4.61,17],[6.21,19],[7.14,23],[8.68,27]],
  [[0,1],[.70,6],[2.88,10],[4.16,12],[5.51,16],[6.86,23],[9.98,25]],
  [[0,3],[1.15,5],[2.34,10],[4.29,18],[7.43,21],[8.78,24],[10.34,29]],
  [[0,3],[1.05,7],[2.54,10],[3.56,15],[5.56,22],[8.60,27]],
  [[0,3],[.78,8],[2.24,11]],
  [[0,2],[.74,9],[3.56,12],[4.57,14]],
];

export function makeTitles(timing,camera){
  const el=id=>document.getElementById(id);
  const word=el('word'),name=el('partName'),pin=el('pin'),leader=el('leader');
  const captions=[];
  timing.lines.forEach((line,i)=>{
    const tokens=line.text.split(/\s+/);
    let first=0;
    phrases[i].forEach(([start,count],j)=>{
      const next=phrases[i][j+1];
      const end=next?next[0]:line.speechSeconds;
      const limit=next?count:tokens.length;
      const group=tokens.slice(first,limit);
      const weights=group.map(token=>Math.sqrt(token.length+1));
      const unit=(end-start)/weights.reduce((a,b)=>a+b,0);
      let time=line.start+start;
      group.forEach((token,k)=>{
        captions.push({token,time,end:time+weights[k]*unit});
        time+=weights[k]*unit;
      });
      first=limit;
    });
  });
  return function update(t,tag,marker,flash){
    const beat=t-timing.lines[8].start;
    const sub=el('sub');
    const show=MathUtils.smoothstep(beat,3.17,3.52);
    const pressed=beat>=4.64;
    const ring=Math.max(0,beat-5.05);
    const down=Math.exp(-Math.pow((beat-4.64)/.088,2));
    sub.style.opacity=show;
    sub.style.transform='translate(-50%,-50%) scale('+(.78+.22*show-.069*down)+')';
    el('subscribeLabel').classList.toggle('done',pressed);
    el('subscribeLabel').textContent=pressed?'✓ SUBSCRIBED':'SUBSCRIBE';
    el('tap').style.opacity=MathUtils.smoothstep(beat,3.9,4.18)*(1-MathUtils.smoothstep(beat,5.06,5.22));
    const move=MathUtils.smoothstep(beat,4.71,5.04);
    el('tap').style.transform='translate('+(move*207)+'px,'+(84*(1-MathUtils.smoothstep(beat,3.9,4.56))-19*move)+'px)';
    el('bell').style.transform='rotate('+(Math.sin(26*ring)*33*Math.exp(-3.1*ring))+'deg)';
    el('bell').style.color=ring?'#d38b0d':'#163042';
    el('chime').style.opacity=ring?1:0;
    el('effect').style.opacity=flash;
    el('hook').style.opacity=1-MathUtils.smoothstep(t,2.1,2.48);
    const active=captions.find(c=>c.time<=t && t<c.end);
    word.textContent=active?.token??'';
    word.style.color=/வளைய|பிடிச்ச|இழுக்|மாட்டி|நிக்குது|பிரியல|சிவப்பு|வேகமா/.test(word.textContent)?'#ffce57':/நீல/.test(word.textContent)?'#72e5ff':'white';
    word.style.transform='scale('+(active?1+.06*(1-MathUtils.smoothstep(t-active.time,0,.1)):1)+')';
    const result=el('result');
    result.textContent=marker?.[0]??'';
    result.style.opacity=marker?1:0;
    if(marker){
      result.style.left=marker[1]+'px';
      result.style.top=marker[2]+'px';
      result.style.color=marker[0]==='×'?'#ff6152':'#5ef0aa';
    }
    name.style.opacity=leader.style.opacity=0;
    if(!tag)return;
    const [text,target,x,y,opacity]=tag;
    const p=target.clone().project(camera);
    const tx=(1+p.x)*540,ty=(1-p.y)*960;
    if(tx<35||tx>980||ty<335||ty>1340||p.z>1)return;
    name.style.opacity=leader.style.opacity=opacity;
    name.textContent=text;
    name.style.left=x+'px';
    name.style.top=y+'px';
    pin.setAttribute('cx',tx);
    pin.setAttribute('cy',ty);
    el('line').setAttribute('d','M'+x+' '+y+' V'+(y+(ty-y)*.34)+' L'+tx+' '+ty);
  };
}
