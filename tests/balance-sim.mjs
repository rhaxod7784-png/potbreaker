import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base=process.env.BASE||'http://127.0.0.1:8841';
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
const page=await (await browser.newContext({viewport:{width:1280,height:800}})).newPage();
await page.goto(base+'/overtime',{waitUntil:'load'});await page.waitForTimeout(500);
for(const ch of ['gimyo','keuda','yi','ho']){
 const runs=[];
 for(let run=0;run<5;run++){
  const r=await page.evaluate((ch)=>{
   const OT=window.__OT;OT.start(ch);const G=OT.G;G.paused=false;
   const dt=1/30;let lv10=null,lv20=null;
   for(let i=0;i<30*60*20&&!G.over;i++){
    // bot: flee nearest enemies, drift to gems
    let fx=0,fy=0;
    for(const e of G.enemies){const dx=G.px-e.x,dy=G.py-e.y,d=Math.hypot(dx,dy)||1;
     if(d<120){const w=(120-d)/120*2.2;fx+=dx/d*w;fy+=dy/d*w}}
    let bg=null,bd=1e9;for(const g of G.gems){const d=Math.hypot(g.x-G.px,g.y-G.py);if(d<bd){bd=d;bg=g}}
    if(bg&&bd<420){fx+=(bg.x-G.px)/(bd||1)*0.9;fy+=(bg.y-G.py)/(bd||1)*0.9}
    let be=null,bed=1e9;for(const e of G.enemies){const d=Math.hypot(e.x-G.px,e.y-G.py);if(d<bed){bed=d;be=e}}
    if(be&&bed>95){fx+=(be.x-G.px)/bed*0.8;fy+=(be.y-G.py)/bed*0.8}
    const m=Math.hypot(fx,fy)||1;OT.setMove(fx/m,fy/m);
    OT.step(dt);
    if(G.paused){const c=document.querySelector('#choices .choice');if(c)c.click();G.paused=false}
    if(lv10===null&&G.level>=10)lv10=G.t;
    if(lv20===null&&G.level>=20)lv20=G.t;
   }
   return {survival:G.t,level:G.level,kills:G.kills,lv10,lv20,over:G.over};
  },ch);
  runs.push(r);
 }
 const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
 console.log(ch,'median survival',med(runs.map(r=>r.survival)).toFixed(0)+'s',
  'level',med(runs.map(r=>r.level)),'kills',med(runs.map(r=>r.kills)),
  'lv10',runs.map(r=>r.lv10?r.lv10.toFixed(0):'-').join('/'),
  'lv20',runs.map(r=>r.lv20?r.lv20.toFixed(0):'-').join('/'));
}
await browser.close();
