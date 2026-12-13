import {MathUtils} from 'three';
const ss=MathUtils.smoothstep;

// One Tamil word at a time on its measured start; key words in gold.
const KEY=/ஸ்டியரிங்|தண்டவாள|விளிம்பு|Flange|Switch|Rail|பாயிண்ட்|தள்ளுது|இடைவெளி|மாறுது|மோட்டார்|Point|Machine|லாக்|சிக்னல்|நேரா|சப்ஸ்க்ரைப்/;
export function makeTitles(timing,camera){
  const el=id=>document.getElementById(id);
  const word=el('word'),name=el('partName'),pin=el('pin'),leader=el('leader'),result=el('result');
  const captions=[];
  for(const line of timing.lines){
    const tokens=line.text.split(/\s+/);
    tokens.forEach((token,i)=>{
      const time=line.start+line.starts[i];
      const end=i+1<tokens.length?line.start+line.starts[i+1]:line.start+line.speechSeconds+.12;
      captions.push({token:token.replace(/[.,!…]+$/,''),time,end});
    });
  }
  const last=timing.lines.at(-1);
  const subWord=last.start+last.starts[last.text.split(/\s+/).findIndex(w=>w.startsWith('சப்ஸ்க்ரைப்'))];
  return function update(t,{hook=0,flash=0,tag=null,marker=null}={}){
    el('hook').style.opacity=hook;
    el('effect').style.opacity=flash;
    const active=captions.find(c=>c.time<=t&&t<c.end);
    word.textContent=active?.token??'';
    word.style.color=KEY.test(word.textContent)?'#ffce57':'white';
    word.style.transform='scale('+(active?1+.06*(1-ss(t-active.time,0,.1)):1)+')';

    // Subscribe: appears on "உலகம்", pressed on "சப்ஸ்க்ரைப்", bell rings after.
    const sub=el('sub'),beat=t-subWord;
    const show=ss(beat,-1.2,-.85);
    const pressed=beat>=0;
    const down=Math.exp(-Math.pow(beat/.088,2));
    const ring=Math.max(0,beat-.42);
    sub.style.opacity=show;
    sub.style.transform='translate(-50%,-50%) scale('+(.78+.22*show-.069*down)+')';
    el('subscribeLabel').classList.toggle('done',pressed);
    el('subscribeLabel').textContent=pressed?'✓ SUBSCRIBED':'SUBSCRIBE';
    el('tap').style.opacity=ss(beat,-.75,-.5)*(1-ss(beat,.45,.6));
    const move=ss(beat,.08,.4);
    el('tap').style.transform='translate('+(move*207)+'px,'+(84*(1-ss(beat,-.75,-.08))-19*move)+'px)';
    el('bell').style.transform='rotate('+(Math.sin(26*ring)*33*Math.exp(-3.1*ring))+'deg)';
    el('bell').style.color=ring?'#d38b0d':'#163042';
    el('chime').style.opacity=ring?1:0;

    result.style.opacity=marker?marker.opacity:0;
    if(marker){result.textContent=marker.text;result.style.left=marker.x+'px';result.style.top=marker.y+'px';result.style.color=marker.color}

    name.style.opacity=leader.style.opacity=0;
    if(!tag)return;
    const p=tag.point.clone().project(camera);
    const tx=(1+p.x)*540,ty=(1-p.y)*960;
    if(tx<35||tx>1045||ty<300||ty>1360||p.z>1)return;
    name.style.opacity=leader.style.opacity=tag.opacity;
    name.textContent=tag.text;
    name.style.left=tag.x+'px';name.style.top=tag.y+'px';
    pin.setAttribute('cx',tx);pin.setAttribute('cy',ty);
    el('line').setAttribute('d','M'+tag.x+' '+(tag.y+(ty>tag.y?28:-28))+' V'+(tag.y+(ty-tag.y)*.34)+' L'+tx+' '+ty);
  };
}
