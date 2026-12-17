import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
import fs from 'node:fs';
const base=process.env.BASE||'http://127.0.0.1:8841';
const outDir=new URL('../screenshots/',import.meta.url).pathname;
fs.mkdirSync(outDir,{recursive:true});
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
let fail=0; const check=(c,l)=>{console.log(c?'PASS':'FAIL',l);if(!c)fail++};
const expected={'390x844':{x:0,y:106,w:390,h:738},'1280x800':{x:0,y:57,w:1280,h:720}};
// frame equality 4 games
for(const [w,h] of [[390,844],[1280,800]]){
 const frames={};
 for(const [name,path,sel] of [['re','/','.stage'],['ginkgo','/ginkgo','.stage'],['floor','/floor','#cover'],['overtime','/overtime','.stage']]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700});
  const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',name,w,e.message));
  await page.goto(base+path,{waitUntil:'load'});await page.waitForTimeout(900);
  frames[name]=await page.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;
   const b=e.getBoundingClientRect();return{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}},sel);
  const nav=await page.evaluate(()=>{const e=document.querySelector('#pb-site-nav');const b=e.getBoundingClientRect();
   const items=[...e.children].map(c=>{const r=c.getBoundingClientRect();return{w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right)}});
   return{h:Math.round(b.height),items,scrollW:document.documentElement.scrollWidth}});
  console.log(name,w+'x'+h,'frame',JSON.stringify(frames[name]),'navH',nav.h,'items',JSON.stringify(nav.items));
  check(nav.items.length===7,`${name} ${w} nav 7 items`);
  check(nav.items.every(i=>i.right<=w+1),`${name} ${w} nav no clip`);
  check(nav.scrollW<=w+1,`${name} ${w} no h-overflow`);
  if(name==='overtime')await page.screenshot({timeout:60000,path:`${outDir}title-overtime-${w}x${h}.png`});
  await ctx.close();
 }
 const exp=expected[w+'x'+h];
 for(const n of Object.keys(frames))
  check(JSON.stringify(frames[n])===JSON.stringify(exp),`${n} ${w}x${h} frame == ${JSON.stringify(exp)} got ${JSON.stringify(frames[n])}`);
}
// gameplay flow + screenshots (mobile + desktop)
for(const [w,h] of [[390,844],[1280,800]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700});
 const page=await ctx.newPage();
 page.on('pageerror',e=>console.log('PAGEERROR overtime',w,e.message));
 await page.goto(base+'/overtime',{waitUntil:'load'});await page.waitForTimeout(600);
 await page.click('#startBtn');await page.waitForTimeout(400);
 check(await page.evaluate(()=>document.querySelector('#scr-intro').classList.contains('on')),`overtime ${w} intro`);
 await page.screenshot({timeout:60000,path:`${outDir}intro-overtime-${w}x${h}.png`});
 await page.click('#toSelectBtn');await page.waitForTimeout(400);
 await page.screenshot({timeout:60000,path:`${outDir}select-overtime-${w}x${h}.png`});
 await page.click('.card[data-char="gimyo"]');await page.waitForTimeout(2500);
 const st=await page.evaluate(()=>({t:window.__OT.G.t,hp:window.__OT.G.hp,enemies:window.__OT.G.enemies.length}));
 console.log('play state',w,JSON.stringify(st));
 check(st.hp===6&&st.enemies>0,`overtime ${w} playing hp6 enemies spawn`);
 await page.keyboard.down('d');await page.waitForTimeout(700);await page.keyboard.up('d');
 await page.screenshot({timeout:60000,path:`${outDir}play-overtime-${w}x${h}.png`});
 // level-up UI
 await page.evaluate(()=>{window.__OT.G.xp=999;window.__OT.step(0.01)});
 await page.waitForTimeout(300);
 // gainXp only via gems; force via hook path: set level and open choices through xp gem
 await page.evaluate(()=>{const G=window.__OT.G;G.gems.push({x:G.px,y:G.py,v:50});window.__OT.step(0.05)});
 await page.waitForTimeout(400);
 const lvOn=await page.evaluate(()=>document.querySelector('#levelup').classList.contains('on'));
 check(lvOn,`overtime ${w} levelup UI`);
 await page.screenshot({timeout:60000,path:`${outDir}levelup-overtime-${w}x${h}.png`});
 if(lvOn)await page.click('#choices .choice');
 // game over
 await page.evaluate(()=>{const G=window.__OT.G;G.invuln=0;G.hp=0.5;G.revives=3;window.__OT.hurt(5)});
 await page.waitForTimeout(500);
 check(await page.evaluate(()=>document.querySelector('#gameover').classList.contains('on')),`overtime ${w} gameover`);
 await page.screenshot({timeout:60000,path:`${outDir}gameover-overtime-${w}x${h}.png`});
 await ctx.close();
}
// character ability harness
{
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await ctx.newPage();
 await page.goto(base+'/overtime',{waitUntil:'load'});await page.waitForTimeout(500);
 const results=await page.evaluate(()=>{
  const out={};const OT=window.__OT;
  const setup=(ch,lv)=>{OT.start(ch);OT.setLevel(lv);const G=OT.G;G.paused=true;return G};
  // gimyo passive + revive x3 limit
  let G=setup('gimyo',10);
  out.gimyoSpeed=G.speed;out.gimyoDef=G.def;
  G.hp=0.5;G.invuln=0;OT.hurt(5);out.revive1={hp:G.hp,revives:G.revives,over:G.over};
  G.a1Cd=0;G.hp=0.5;G.invuln=0;OT.hurt(5);
  G.a1Cd=0;G.hp=0.5;G.invuln=0;OT.hurt(5);
  G.a1Cd=0;G.hp=0.5;G.invuln=0;OT.hurt(5);
  out.reviveLimit={revives:G.revives,over:G.over};
  // keuda instant kill strongest
  G=setup('keuda',10);out.keudaDef=G.def;out.keudaSpeed=G.speed;
  OT.spawn(0);OT.spawn(3);
  const elite=G.enemies.find(e=>e.kind===3);elite.x=G.px+80;elite.y=G.py;
  OT.triggerA1();out.rolling={eliteDead:!!elite.dead||elite.hp<=0,kills:G.kills};
  // yi fireworks + passive cap
  G=setup('yi',10);for(let i=0;i<10;i++)OT.spawn(0);
  G.enemies.forEach((e,i)=>{e.x=G.px+(i-5)*30;e.y=G.py+40;e.hp=5});
  const before=G.kills;OT.triggerA1();OT.step(0.01);
  out.fireworks={killsDelta:G.kills-before};
  // ho crow path trample
  G=setup('ho',10);for(let i=0;i<6;i++)OT.spawn(0);
  G.enemies.forEach((e,i)=>{e.x=G.px+40*i;e.y=G.py;e.hp=10});
  OT.triggerA1();out.hoPath=!!G.hoPath;
  for(let i=0;i<220;i++)OT.step(1/60);
  out.hoKills=G.kills;
  // transforms at 20
  for(const ch of ['gimyo','keuda','yi','ho']){G=setup(ch,20);out['transform_'+ch]=G.transformed}
  // ho roar / keuda flame / yi auto fireworks
  G=setup('ho',20);OT.spawn(0);const e0=G.enemies[0];e0.x=G.px+60;e0.y=G.py;e0.hp=1;
  for(let i=0;i<70;i++)OT.step(1/60);out.roarKills=G.kills;
  G=setup('keuda',20);for(let i=0;i<30;i++)OT.step(1/60);out.flameShots=G.shots.length;
  G=setup('yi',20);G.fireT=0;OT.step(0.01);out.yiAutoFx=G.fx.length>0;
  return out;
 });
 console.log('ability harness',JSON.stringify(results,null,1));
 check(results.gimyoSpeed>180&&results.gimyoDef===-0.05,'gimyo passive speed+10 def-5');
 check(results.revive1.hp===3&&results.revive1.revives===1&&!results.revive1.over,'gimyo revive');
 check(results.reviveLimit.revives===3&&results.reviveLimit.over,'gimyo revive limit 3 then death');
 check(results.keudaDef===0.10&&results.rolling.eliteDead,'keuda passive + rolling thunder instant kill');
 check(results.fireworks.killsDelta>0,'yi fireworks damage');
 check(results.hoPath&&results.hoKills>0,'ho crow path trample');
 check(['gimyo','keuda','yi','ho'].every(c=>results['transform_'+c]),'all transform at 20');
 check(results.roarKills>0,'ho roar');
 check(results.flameShots>0,'keuda flame');
 check(results.yiAutoFx,'yi auto fireworks');
 await ctx.close();
}
await browser.close();
console.log(fail===0?'ALL PASS':fail+' FAILURES');process.exit(fail?1:0);
