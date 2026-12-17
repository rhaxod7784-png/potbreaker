import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
import fs from 'node:fs';
const base=process.env.BASE||'http://127.0.0.1:8832';
const outDir=new URL('../screenshots/',import.meta.url).pathname;
fs.mkdirSync(outDir,{recursive:true});
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
const sizes=[[390,844],[1280,800]];
const expected={'390x844':{x:0,y:106,w:390,h:738},'1280x800':{x:0,y:57,w:1280,h:720}};
const games=[
 ['re','/','#openIntro',['#begin']],
 ['ginkgo','/ginkgo','#open-intro',['#begin']],
 ['floor','/floor','#storyBtn',['#chooseBtn','#playBtn']],
];
let fail=0; const check=(c,l)=>{console.log(c?'PASS':'FAIL',l); if(!c)fail++};
const all={};
for(const [w,h] of sizes){
 const frames={};
 for(const [name,path,startBtn,playBtns] of games){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700});
  const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',name,w,e.message));
  await page.goto(base+path,{waitUntil:'load'}); await page.waitForTimeout(1000);
  const geo=await page.evaluate(()=>{
   const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}};
   return {stage:r('.stage'),cover:r('#cover'),nav:r('#pb-site-nav'),scrollW:document.documentElement.scrollWidth,
     bodyFont:getComputedStyle(document.body).fontFamily};
  });
  const frame=name==='floor'?geo.cover:geo.stage;
  frames[name]=frame; all[`${name}-title-${w}x${h}`]={frame,nav:geo.nav,scrollW:geo.scrollW,bodyFont:geo.bodyFont};
  console.log(name,w+'x'+h,'title frame',JSON.stringify(frame),'font',geo.bodyFont);
  await page.screenshot({path:`${outDir}title-${name}-${w}x${h}.png`});
  await page.click(startBtn,{timeout:5000}); await page.waitForTimeout(700);
  const introVis=await page.evaluate(()=>{const e=document.querySelector('#intro');if(!e)return false;const s=getComputedStyle(e);const b=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&b.width>0&&b.height>0&&!e.classList.contains('hidden')&&!e.hasAttribute('hidden')});
  check(introVis,`${name} ${w}x${h} start->intro`);
  // CTA computed style of intro primary button
  const cta=await page.evaluate(()=>{
    const e=document.querySelector('#begin')||document.querySelector('#chooseBtn');
    if(!e)return null; const cs=getComputedStyle(e);
    return {id:e.id,bg:cs.backgroundImage,color:cs.color,radius:cs.borderRadius,border:cs.borderTopColor+' '+cs.borderTopWidth,shadow:cs.boxShadow,font:cs.fontFamily};
  });
  all[`${name}-cta-${w}x${h}`]=cta; console.log(name,w,'cta',JSON.stringify(cta));
  await page.screenshot({path:`${outDir}intro-${name}-${w}x${h}.png`});
  for(const b of playBtns){ await page.click(b,{timeout:5000}); await page.waitForTimeout(1100); }
  const playVis=await page.evaluate(()=>{const e=document.querySelector('#play')||document.querySelector('#gamePanel');if(!e)return false;const s=getComputedStyle(e);const b=e.getBoundingClientRect();return s.display!=='none'&&b.width>0&&b.height>0&&!e.classList.contains('hidden')&&!e.hasAttribute('hidden')});
  check(playVis,`${name} ${w}x${h} gameplay visible`);
  if(name!=='re'){
    const cellInfo=await page.evaluate(()=>{
      const cells=[...document.querySelectorAll('#board .cell')];
      const c=cells[0].getBoundingClientRect();
      const board=document.querySelector('#board').getBoundingClientRect();
      const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return{x:+b.x.toFixed(1),y:+b.y.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1),bottom:+b.bottom.toFixed(1)}};
      return {count:cells.length,cellW:+c.width.toFixed(2),cellH:+c.height.toFixed(2),
        board:{x:+board.x.toFixed(1),y:+board.y.toFixed(1),w:+board.width.toFixed(1),h:+board.height.toFixed(1),bottom:+board.bottom.toFixed(1)},
        abilityBtn:(()=>{const e=document.querySelector('#abilityBtn');return e?getComputedStyle(e).display:null})(),
        abilityBar:r('#pb-ability-bar'),toast:r('#eventToast'),skillHint:r('#skillHint'),
        countText:document.querySelector('#pb-ability-count')?.textContent||null,
        hintText:document.querySelector('#skillHint')?.textContent||null};
    });
    all[`${name}-play-${w}x${h}`]=cellInfo;
    console.log(name,w+'x'+h,'cells',JSON.stringify(cellInfo));
    if(name==='floor'){
      check(cellInfo.abilityBtn==='none',`floor ${w} dock button hidden`);
      check(cellInfo.abilityBar && cellInfo.abilityBar.y>=cellInfo.board.bottom-1,`floor ${w} ability bar below board (no overlap)`);
      check(cellInfo.toast && cellInfo.toast.y>=cellInfo.board.bottom-1,`floor ${w} toast below board`);
    }
  }
  await page.screenshot({path:`${outDir}play-${name}-${w}x${h}.png`});
  await ctx.close();
 }
 const exp=expected[`${w}x${h}`];
 for(const [name] of games){
  const f=frames[name];
  check(f&&Math.abs(f.x-exp.x)<=1&&Math.abs(f.y-exp.y)<=1&&Math.abs(f.w-exp.w)<=1&&Math.abs(f.h-exp.h)<=1,
        `${name} ${w}x${h} frame == ${JSON.stringify(exp)} got ${JSON.stringify(f)}`);
 }
}
fs.writeFileSync(`${outDir}measurements.json`,JSON.stringify(all,null,1));
await browser.close();
console.log(fail===0?'ALL PASS':`${fail} FAILURES`); process.exit(fail?1:0);
