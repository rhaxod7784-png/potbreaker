import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base='http://127.0.0.1:8841';
const out=new URL('../screenshots/',import.meta.url).pathname;
const browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args});
for(const [w,h] of [[390,844],[1280,800]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700});
 const page=await ctx.newPage();page.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await page.goto(base+'/overtime',{waitUntil:'load'});await page.waitForTimeout(900);
 await page.screenshot({path:`${out}title-overtime-${w}x${h}.png`,timeout:60000});
 await page.click('#startBtn');await page.waitForTimeout(700);
 await page.screenshot({path:`${out}intro-overtime-${w}x${h}.png`,timeout:60000});
 await page.click('#toSelectBtn');await page.waitForTimeout(500);
 await page.screenshot({path:`${out}select-overtime-${w}x${h}.png`,timeout:60000});
 await ctx.close();
}
// each character transformed gameplay with zombie kinds around
for(const ch of ['gimyo','keuda','yi','ho']){
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await ctx.newPage();page.on('pageerror',e=>console.log('PAGEERROR',ch,e.message));
 await page.goto(base+'/overtime',{waitUntil:'load'});await page.waitForTimeout(700);
 await page.evaluate((c)=>{const OT=window.__OT;OT.start(c);OT.setLevel(20);const G=OT.G;G.paused=true;
  for(const [kind,dx,dy] of [[0,-190,-80],[1,200,-110],[2,-230,110],[3,250,90],[0,90,170]]){OT.spawn(kind);const e=G.enemies[G.enemies.length-1];e.x=G.px+dx;e.y=G.py+dy;}
  G.gems.push({x:G.px-70,y:G.py+60,v:1},{x:G.px+120,y:G.py-40,v:1});
  OT.draw();},ch);
 await page.waitForTimeout(400);
 await page.evaluate(()=>window.__OT.draw());
 await page.screenshot({path:`${out}play-${ch}-1280x800.png`,timeout:60000});
 await ctx.close();
}
await browser.close();console.log('ART SHOTS DONE');
