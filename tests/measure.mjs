import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base=process.env.BASE||'http://127.0.0.1:8795';
const prefix=process.env.PREFIX||'after';
const outDir=process.env.OUT||new URL('../screenshots/',import.meta.url).pathname;
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
const sizes=[[390,844],[768,1024],[1280,800],[1920,1080]];
const games=[['re','/'],['ginkgo','/ginkgo'],['floor','/floor']];
let all={};
for(const [w,h] of sizes){
 for(const [name,path] of games){
  const page=await browser.newPage({viewport:{width:w,height:h}});
  await page.goto(base+path,{waitUntil:'load'}); await page.waitForTimeout(900);
  const geo=await page.evaluate(()=>{
   const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}};
   const navItems=[...document.querySelectorAll('#pb-site-nav .pb-nav-item')].map(e=>{const b=e.getBoundingClientRect();return Math.round(b.width)+'x'+Math.round(b.height)});
   return{nav:r('#pb-site-nav'),navItems,viewport:r('.viewport'),stage:r('.stage'),title:r('#title'),home:r('#home'),coverFrame:r('.cover-frame'),wrap:r('.wrap'),cover:r('#cover'),top:r('.top'),foot:r('.foot,footer.foot'),lang:r('#pb-locale')||r('#language')||r('.locale-picker'),ranking:r('.home-ranking'),links:r('.site-info-links'),start:r('#openIntro')||r('#open-intro')||r('#storyBtn'),bodyBg:getComputedStyle(document.body).backgroundColor,scrollW:document.documentElement.scrollWidth};
  });
  // frame selector per game
  geo.frame = name==='floor'? geo.cover : geo.stage;
  all[`${name} ${w}x${h}`]=geo;
  console.log(name,w+'x'+h,'frame',JSON.stringify(geo.frame),'nav',JSON.stringify(geo.nav),geo.navItems.join(','),'lang',JSON.stringify(geo.lang),'rank',JSON.stringify(geo.ranking),'links',JSON.stringify(geo.links||geo.foot),'start',JSON.stringify(geo.start));
  await page.screenshot({path:`${outDir}${prefix}-${name}-${w}x${h}.png`});
  await page.close();
 }
}
import fs from 'node:fs'; fs.writeFileSync(`${outDir}${prefix}-measurements.json`,JSON.stringify(all,null,1));
let fail=0; for(const [w,h] of sizes){const fs=games.map(([n])=>all[`${n} ${w}x${h}`].frame); const eq=fs.every(f=>Math.abs(f.x-fs[0].x)<=1&&Math.abs(f.y-fs[0].y)<=1&&Math.abs(f.w-fs[0].w)<=1&&Math.abs(f.h-fs[0].h)<=1); console.log('FRAME-EQUALITY',w+'x'+h,eq?'PASS':'FAIL',JSON.stringify(fs)); if(!eq)fail++;}
await browser.close(); process.exit(fail?1:0);
