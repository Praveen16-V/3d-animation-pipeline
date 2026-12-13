import { MathUtils } from 'three';

export function makeTitles(timing,camera){
  const measure=document.createElement('canvas').getContext('2d');measure.font='700 62px "Nirmala UI"';
  const el=id=>document.getElementById(id);
  const word=el('word'),name=el('partName'),pin=el('pin'),leader=el('leader');
  const captions=[],phrases=timing.lines.map(l=>[[0,0]]);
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
    const beat=(t-timing.lines[8].start)*1.58+1.28;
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
    word.style.color=/வளை|நீளு|வெயி|இடைவெளி|அழுத்தம்|கிளிப்|ஜல்லி|வெப்ப/.test(word.textContent)?'#ffce57':/நீல/.test(word.textContent)?'#72e5ff':'white';
    word.style.fontSize=Math.min(62,62*765/Math.max(1,measure.measureText(word.textContent).width))+'px';word.style.transform='scale('+(active?1+.06*(1-MathUtils.smoothstep(t-active.time,0,.1)):1)+')';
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
