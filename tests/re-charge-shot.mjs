import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base=process.env.BASE||'http://127.0.0.1:8834';
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
for(const [w,h,name] of [[390,844,'390'],[1280,800,'1280']]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700});
  const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',name,e.message));
  await page.goto(base+'/',{waitUntil:'load'}); await page.waitForTimeout(1500);
  const info=await page.evaluate(()=>{
    const state={phase:'playing',player:[9,5],boss:[2,5],face:[1,0],boss_face:[1,0],
      walls:[[5,2],[5,3],[13,7],[13,8]],moving_walls:[],pots:[[7,5],[11,5]],projectiles:[],
      crow_flight:null,crow_bombs:[],mystery_pots:[],special_pots:[],
      player_hp:3,boss_hp:5,player_dash_cd:0,boss_dash_cd:0,ammo:1,ammo_cap:5,boss_ammo:3,
      charge_active:true,charge_count:2,charge_cap:3,charge_pending:false,throw_cd:0,
      boss_hp_cap:5,difficulty:'normal',dash_effect:null,notice:'기모으기 2/3 — 놓으면 대형 화분!',
      clock:10,hits:[],pot_breaks:[],vision_radius:4};
    window.__potBreakerVisualCheck(state);
    const n=document.getElementById('notice'); n.textContent=state.notice; n.classList.remove('hidden');
    const c=document.getElementById('board'),b=c.getBoundingClientRect();
    return {canvas:{x:b.x,y:b.y,w:b.width,h:b.height,aspect:+(b.width/b.height).toFixed(3)},
      boardAspect:+(19/11).toFixed(3), scaleX:+(b.width/19).toFixed(2), scaleY:+(b.height/11).toFixed(2),
      notice:n.textContent, noticeBox:(()=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})()};
  });
  await page.waitForTimeout(400);
  console.log(name,JSON.stringify(info));
  await page.screenshot({path:`screenshots/re-charge-${name}.png`});
  await ctx.close();
}
await browser.close();
