import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const port=Number(process.argv[2]);
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-angle=d3d11','--force_high_performance_gpu']});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
 await page.setViewport({width:360,height:704});
 await page.goto('http://127.0.0.1:'+port+'/',{waitUntil:'networkidle0'});
 await page.waitForFunction('window.sceneReady',{timeout:10000});
 await page.click('#play');
 await page.waitForFunction('document.querySelector("audio").currentTime>.35');
 await page.evaluate(()=>document.querySelector('audio').pause());
 for(const t of [0.6,2.7,16,24,38]){
   await page.evaluate(t=>window.renderAt(t),t);
   await page.screenshot({path:'out/ulagamarivom/phone-'+port+'-'+t+'.jpg',quality:90});
 }
 const report=await page.evaluate(async full=>{
   const data=await (await fetch('/timing.json')).json();
   const canvas=document.querySelector('canvas'), tiny=document.createElement('canvas');
   tiny.width=36;tiny.height=64;
   const ctx=tiny.getContext('2d',{willReadFrequently:true});
   const sheet=document.createElement('canvas');sheet.width=800;sheet.height=710;
   const out=sheet.getContext('2d');
   const issues={flat:0,frozen:0,unsafe:0};
   let prev;
   for(let b=0;b<8;b++){
     const l=data.lines[b];
     renderAt(l.start+l.slotSeconds*(b===0?.55:.62));
     out.drawImage(canvas,(b%4)*200,Math.floor(b/4)*355,200,355);
   }
   const count=full?Math.round(DURATION*30):0;
   for(let i=0;i<count;i++){
     renderAt(i/30);
     ctx.drawImage(canvas,0,0,36,64);
     const px=ctx.getImageData(0,0,36,64).data;
     let lo=255,hi=0,diff=0;
     for(let j=0;j<px.length;j+=4){
       lo=Math.min(lo,px[j]);hi=Math.max(hi,px[j]);
       if(prev)diff+=Math.abs(px[j]-prev[j]);
     }
     if(hi-lo<5)issues.flat++;
     if(prev&&!diff)issues.frozen++;
     prev=px;
     for(const node of document.querySelectorAll('#word,#hook,#handles,#partName,#sub')){
       if(+getComputedStyle(node).opacity===0)continue;
       const r=node.getBoundingClientRect();
       if(r.left<17.99||r.right>295.4||r.bottom>489.7||r.top<67.3)issues.unsafe++;
     }
   }
   return {gpuInfo,DURATION,count,issues,audio:document.querySelector('audio').duration,sheet:sheet.toDataURL('image/jpeg',.92)};
 },process.argv.includes('--full'));
 fs.writeFileSync('out/ulagamarivom/review-'+port+'.jpg',Buffer.from(report.sheet.split(',')[1],'base64'));
 delete report.sheet;console.log(report,errors);
}finally{await browser.close()}
