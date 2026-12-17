import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base=process.env.BASE||'http://127.0.0.1:8833';
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
await page.addInitScript(()=>{try{localStorage.setItem('floor_locale','ko')}catch{}});
page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto(base+'/floor',{waitUntil:'load'}); await page.waitForTimeout(700);
await page.click('#storyBtn'); await page.waitForTimeout(300);
await page.click('#chooseBtn'); await page.waitForTimeout(300);
await page.click('#playBtn'); await page.waitForTimeout(1200);
let fail=0; const check=(c,l)=>{console.log(c?'PASS':'FAIL',l); if(!c)fail++};
async function setup(ch, pieces, extra={}){
  await page.evaluate(({ch,pieces,extra})=>{
    game.characters=[ch,'yi','ho','keuda'].filter((v,i,a)=>a.indexOf(v)===i);
    while(game.characters.length<4) game.characters.push(['gimyo','keuda','yi','ho'].find(c=>!game.characters.includes(c)));
    game.mode='ai'; game.team=0; game.phase='playing'; game.winner=null;
    game.selected=null; game.armed=false; game.comboRemaining=0; game.pendingExtra=false;
    game.gimyoUses=extra.uses||[0,0,0,0]; game.crownHolder=extra.crownHolder??null;
    game.crownOwner=extra.crownOwner??null; game.crownAt=pos(5,5);
    game.items=new Map(); game.alive=[true,true,true,true]; game.handoff=false;
    game.remaining=60; game.graceUntil=performance.now()+60000; game.turn=1; game.rounds=0; game.roundSteps=0;
    game.pieces=pieces.map(p=>({id:p.id,team:p.team,at:pos(p.x,p.y),role:p.role}));
    if(!game.pieces.some(p=>p.role==='king')&&game.crownHolder===null) game.pieces.push({id:-1,team:-1,at:pos(5,5),role:'king'});
    game.lastMove=null;
    render();
  },{ch,pieces,extra});
  await page.waitForTimeout(250);
}
const clickCell=async(x,y)=>{ await page.evaluate(({x,y})=>{ document.querySelector('#board').children[y*11+x].click(); },{x,y}); await page.waitForTimeout(300); };
const state=()=>page.evaluate(()=>({
  uses:[...game.gimyoUses], team:game.team, selected:game.selected,
  crownOwner:game.crownOwner, crownHolder:game.crownHolder,
  pieces:game.pieces.map(p=>({id:p.id,team:p.team,x:p.at%11,y:Math.floor(p.at/11),role:p.role})),
  count:document.querySelector('#pb-ability-count')?.textContent,
  hint:document.querySelector('#skillHint')?.textContent,
  abilityIdx:[...document.querySelectorAll('#board .cell')].map((c,i)=>c.classList.contains('pb-ability-auto')?i:-1).filter(i=>i>=0),
  landIdx:[...document.querySelectorAll('#board .cell')].map((c,i)=>c.classList.contains('pb-ability-land')?i:-1).filter(i=>i>=0),
}));
const idx=(x,y)=>y*11+x;
const others=[{id:20,team:2,x:0,y:0,role:'basic'},{id:30,team:3,x:10,y:0,role:'basic'}];

// 1 keuda pawn bites knight (hierarchy break), orthogonal 1 cell
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'basic'},{id:10,team:1,x:3,y:7,role:'special'},...others]);
await clickCell(3,8); let s=await state(); console.log('bite pawn>knight selected',s.abilityIdx,s.count,s.hint);
check(s.abilityIdx.includes(idx(3,7)),'bite auto-display adjacent knight');
check(s.landIdx.length===0,'no push landing marker');
check(s.count.includes('물어뜯기')&&s.count.includes('1회'),'chip 물어뜯기 · 1회');
await page.screenshot({path:'screenshots/floor-bite-auto-390.png'});
await clickCell(3,7); s=await state();
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===10)&&s.pieces.some(p=>p.id===0&&p.x===3&&p.y===7),'pawn bit knight, moved in, uses 1/1');

// 2 diagonal 1 cell counts (knight bites queen diagonally)
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'special'},{id:10,team:1,x:4,y:7,role:'queen'},...others]);
await clickCell(3,8); s=await state();
check(s.abilityIdx.includes(idx(4,7)),'bite auto-display diagonal queen');
await clickCell(4,7); s=await state();
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===10),'knight bit queen diagonally');

// 3 knight bites crown holder -> crown transfers
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'special'},{id:10,team:1,x:3,y:7,role:'basic'},...others],{crownHolder:10,crownOwner:1});
await clickCell(3,8); s=await state();
check(s.abilityIdx.includes(idx(3,7)),'bite auto-display crown holder');
await clickCell(3,7); s=await state(); console.log('bite holder after',s.uses,s.crownOwner,s.crownHolder);
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===10)&&s.crownOwner===0&&s.crownHolder===0,'knight bit holder, crown transferred to biter');

// 4 knight bites neutral crown -> claim
await setup('keuda',[{id:0,team:0,x:5,y:6,role:'special'},{id:10,team:1,x:0,y:5,role:'basic'},...others]);
await clickCell(5,6); s=await state();
check(s.abilityIdx.includes(idx(5,5)),'bite auto-display neutral crown');
await clickCell(5,5); s=await state();
check(s.uses[0]===1&&s.crownOwner===0&&s.crownHolder===0&&s.pieces.some(p=>p.id===0&&p.x===5&&p.y===5),'knight bit neutral crown, claimed');

// 5 pawn bites pawn; count 1->0 then blocked + normal hierarchy enforced
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'basic'},{id:10,team:1,x:3,y:7,role:'basic'},{id:11,team:1,x:4,y:6,role:'special'},...others]);
await clickCell(3,8); s=await state();
check(s.count.includes('1회'),'chip starts at 1회');
await clickCell(3,7); s=await state();
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===10),'first (only) bite uses=1/1');
// exhausted: adjacent enemy knight, no highlight, tap blocked (normal hierarchy)
await page.evaluate(()=>{game.team=0;game.phase='playing';game.selected=null;game.armed=false;game.graceUntil=performance.now()+60000;render();});
await page.waitForTimeout(200);
await clickCell(3,7); s=await state(); console.log('exhausted setup',s.abilityIdx,s.count);
check(s.abilityIdx.length===0&&s.count.includes('모두 사용'),'exhausted after 1 bite: no bite display, chip spent');
await clickCell(4,6); s=await state();
check(s.uses[0]===1&&s.pieces.some(p=>p.id===11)&&s.pieces.some(p=>p.id===0&&p.x===3&&p.y===7),'exhausted tap blocked, normal hierarchy pawn-vs-knight enforced');
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'basic'},{id:10,team:1,x:3,y:7,role:'special'},...others],{uses:[1,0,0,0]});
await clickCell(3,8); s=await state();
check(s.abilityIdx.length===0&&s.count.includes('모두 사용'),'preset uses=1: no bite display, chip spent');
await clickCell(3,7); s=await state();
check(s.uses[0]===1&&s.pieces.some(p=>p.id===10)&&s.pieces.some(p=>p.id===0&&p.x===3&&p.y===8),'preset exhausted tap blocked, normal hierarchy enforced');

// 6 TWO cells away: not highlighted, tap blocked (range = one cell only)
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'basic'},{id:10,team:1,x:3,y:6,role:'special'},...others]);
await clickCell(3,8); s=await state(); console.log('2-cell check',s.abilityIdx);
check(!s.abilityIdx.includes(idx(3,6))&&s.abilityIdx.length===0,'2-cell-away knight NOT highlighted');
await clickCell(3,6); s=await state();
check(s.uses[0]===0&&s.pieces.some(p=>p.id===10)&&s.pieces.some(p=>p.id===0&&p.x===3&&p.y===8),'2-cell-away tap blocked, no capture, count unchanged');

// 7 crown holder cannot bite; queen cannot bite
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'basic'},{id:10,team:1,x:3,y:7,role:'basic'},...others],{crownHolder:0,crownOwner:0});
await clickCell(3,8); s=await state();
check(s.abilityIdx.length===0,'crown holder cannot bite (no display)');
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'queen'},{id:10,team:1,x:3,y:7,role:'basic'},...others]);
await clickCell(3,8); s=await state();
check(s.abilityIdx.length===0,'queen cannot bite (no display)');

// 8 gimyo leap still works + hierarchy
await setup('gimyo',[{id:0,team:0,x:5,y:8,role:'basic'},{id:10,team:1,x:5,y:7,role:'basic'},...others]);
await clickCell(5,8); s=await state();
check(s.abilityIdx.includes(idx(5,7))&&s.abilityIdx.includes(idx(5,6)),'gimyo leap auto-display kept');
await clickCell(5,6); s=await state();
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===10),'gimyo leap capture kept');
await setup('gimyo',[{id:0,team:0,x:5,y:8,role:'basic'},{id:10,team:1,x:5,y:7,role:'special'},...others]);
await clickCell(5,8); s=await state();
check(s.abilityIdx.length===0,'gimyo pawn-vs-knight leap still blocked');

// 9 yi summon still works
await setup('yi',[{id:0,team:0,x:5,y:9,role:'basic'},{id:10,team:1,x:5,y:1,role:'basic'},{id:20,team:2,x:0,y:5,role:'basic'},{id:30,team:3,x:10,y:5,role:'basic'}]);
s=await state(); check(s.abilityIdx.length===1,'yi summon auto-display kept');
const before=s.pieces.filter(p=>p.team===0).length;
await page.evaluate((i)=>document.querySelector('#board').children[i].click(),s.abilityIdx[0]);
await page.waitForTimeout(300); s=await state();
check(s.uses[0]===1&&s.pieces.filter(p=>p.team===0).length===before+1,'yi summon kept');

// 10 ho sacrifice still works
await setup('ho',[{id:0,team:0,x:5,y:6,role:'special'},{id:1,team:0,x:4,y:6,role:'queen'},{id:10,team:1,x:5,y:1,role:'basic'},{id:20,team:2,x:0,y:5,role:'basic'},{id:30,team:3,x:10,y:5,role:'basic'}]);
await clickCell(5,6); s=await state();
check(s.abilityIdx.includes(idx(5,5)),'ho king auto-display kept');
await clickCell(5,5); s=await state();
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===1)&&s.crownOwner===0,'ho sacrifice kept');

await browser.close();
console.log(fail===0?'ALL PASS':`${fail} FAILURES`); process.exit(fail?1:0);
