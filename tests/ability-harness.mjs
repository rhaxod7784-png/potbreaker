import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base=process.env.BASE||'http://127.0.0.1:8832';
const exe=await chromium.executablePath();
const browser=await pw.launch({executablePath:exe,args:chromium.args});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto(base+'/floor',{waitUntil:'load'}); await page.waitForTimeout(700);
await page.click('#storyBtn'); await page.waitForTimeout(300);
await page.click('#chooseBtn'); await page.waitForTimeout(300);
await page.click('#playBtn'); await page.waitForTimeout(1200);
let fail=0; const check=(c,l)=>{console.log(c?'PASS':'FAIL',l); if(!c)fail++};

// setup helper injected: minimal board, team0 human, character ch
async function setup(ch, pieces){
  await page.evaluate(({ch,pieces})=>{
    if(window.__aiIdClear){} 
    game.characters=[ch,'yi','ho','keuda'].filter((v,i,a)=>a.indexOf(v)===i);
    while(game.characters.length<4) game.characters.push(['gimyo','keuda','yi','ho'].find(c=>!game.characters.includes(c)));
    game.mode='ai'; game.team=0; game.phase='playing'; game.winner=null;
    game.selected=null; game.armed=false; game.comboRemaining=0; game.pendingExtra=false;
    game.gimyoUses=[0,0,0,0]; game.crownHolder=null; game.crownOwner=null; game.crownAt=pos(5,5);
    game.items=new Map(); game.alive=[true,true,true,true]; game.handoff=false;
    game.remaining=60; game.graceUntil=performance.now()+60000; game.turn=1; game.rounds=0; game.roundSteps=0;
    game.pieces=pieces.map(p=>({id:p.id,team:p.team,at:pos(p.x,p.y),role:p.role}));
    if(!game.pieces.some(p=>p.role==='king')) game.pieces.push({id:-1,team:-1,at:pos(5,5),role:'king'});
    game.lastMove=null;
    render();
  },{ch,pieces});
  await page.waitForTimeout(250);
}
const clickCell=async(x,y)=>{ await page.evaluate(({x,y})=>{ document.querySelector('#board').children[y*11+x].click(); },{x,y}); await page.waitForTimeout(300); };
const state=()=>page.evaluate(()=>({
  uses:[...game.gimyoUses], team:game.team, selected:game.selected, armed:game.armed,
  crownOwner:game.crownOwner, crownHolder:game.crownHolder,
  pieces:game.pieces.map(p=>({id:p.id,team:p.team,x:p.at%11,y:Math.floor(p.at/11),role:p.role})),
  count:document.querySelector('#pb-ability-count')?.textContent,
  hint:document.querySelector('#skillHint')?.textContent,
  abilityCells:[...document.querySelectorAll('#board .cell.pb-ability-auto')].map((c,i)=>c.className),
  abilityIdx:[...document.querySelectorAll('#board .cell')].map((c,i)=>c.classList.contains('pb-ability-auto')?i:-1).filter(i=>i>=0),
  landIdx:[...document.querySelectorAll('#board .cell')].map((c,i)=>c.classList.contains('pb-ability-land')?i:-1).filter(i=>i>=0),
  sacrificeIdx:[...document.querySelectorAll('#board .cell')].map((c,i)=>c.classList.contains('pb-sacrifice')?i:-1).filter(i=>i>=0),
}));
const idx=(x,y)=>y*11+x;

// 1 gimyo leap: own pawn (5,8), enemy pawn (5,7), landing (5,6)
await setup('gimyo',[{id:0,team:0,x:5,y:8,role:'basic'},{id:10,team:1,x:5,y:7,role:'basic'},{id:20,team:2,x:0,y:0,role:'basic'},{id:30,team:3,x:10,y:0,role:'basic'}]);
await clickCell(5,8);
let s=await state(); console.log('gimyo selected',s.abilityIdx,s.count,s.hint);
check(s.abilityIdx.includes(idx(5,7))&&s.abilityIdx.includes(idx(5,6)),'gimyo auto-display enemy+landing');
await page.screenshot({path:'screenshots/floor-ability-auto-390.png'});
await clickCell(5,6);
s=await state(); console.log('gimyo after',s.uses,s.pieces);
check(s.uses[0]===1,'gimyo count decremented (uses=1/2)');
check(!s.pieces.some(p=>p.id===10)&&s.pieces.some(p=>p.id===0&&p.x===5&&p.y===6),'gimyo leap captured + landed');

// 1b gimyo illegal hierarchy: pawn vs knight adjacent -> no ability, tap knight does nothing
await setup('gimyo',[{id:0,team:0,x:5,y:8,role:'basic'},{id:10,team:1,x:5,y:7,role:'special'},{id:20,team:2,x:0,y:0,role:'basic'},{id:30,team:3,x:10,y:0,role:'basic'}]);
await clickCell(5,8); s=await state();
check(s.abilityIdx.length===0,'gimyo pawn-vs-knight no ability display (hierarchy)');
await clickCell(5,7); s=await state();
check(s.uses[0]===0&&s.pieces.some(p=>p.id===10),'gimyo illegal tap blocked, count unchanged');

// 1c normal move not forced: leap available, tap normal empty cell
await setup('gimyo',[{id:0,team:0,x:5,y:8,role:'basic'},{id:10,team:1,x:5,y:7,role:'basic'},{id:20,team:2,x:0,y:0,role:'basic'},{id:30,team:3,x:10,y:0,role:'basic'}]);
await clickCell(5,8); await clickCell(4,8); s=await state();
check(s.uses[0]===0&&s.pieces.some(p=>p.id===0&&p.x===4&&p.y===8)&&s.pieces.some(p=>p.id===10),'normal move works, ability not forced');

// 2 keuda push: own pawn (5,8), enemy pawn (5,7), path (5,6)(5,5 is king!) use x=3: own(3,8) enemy(3,7) land(3,5)
await setup('keuda',[{id:0,team:0,x:3,y:8,role:'basic'},{id:10,team:1,x:3,y:7,role:'basic'},{id:20,team:2,x:0,y:0,role:'basic'},{id:30,team:3,x:10,y:0,role:'basic'}]);
await clickCell(3,8); s=await state(); console.log('keuda selected',s.abilityIdx,s.landIdx,s.count,s.hint);
check(s.abilityIdx.includes(idx(3,7))&&s.landIdx.includes(idx(3,5)),'keuda auto-display target+landing');
await clickCell(3,7); s=await state();
check(s.uses[0]===1&&s.pieces.some(p=>p.id===10&&p.x===3&&p.y===5)&&s.pieces.some(p=>p.id===0&&p.x===3&&p.y===7),'keuda push executed, count 1/3');

// 3 yi summon: no selection, tap highlighted home cell
await setup('yi',[{id:0,team:0,x:5,y:9,role:'basic'},{id:10,team:1,x:5,y:1,role:'basic'},{id:20,team:2,x:0,y:5,role:'basic'},{id:30,team:3,x:10,y:5,role:'basic'}]);
s=await state(); console.log('yi initial',s.abilityIdx,s.count,s.hint);
check(s.abilityIdx.length===1,'yi summon cell auto-displayed without selection');
const before=s.pieces.filter(p=>p.team===0).length;
const summonIdx=s.abilityIdx[0];
await page.evaluate((i)=>document.querySelector('#board').children[i].click(),summonIdx);
await page.waitForTimeout(300); s=await state();
check(s.uses[0]===1&&s.pieces.filter(p=>p.team===0).length===before+1,'yi summon executed one tap, count 1/3');

// 4 ho sacrifice: knight (5,6) adjacent king (5,5), queen (4,6) adjacent knight
await setup('ho',[{id:0,team:0,x:5,y:6,role:'special'},{id:1,team:0,x:4,y:6,role:'queen'},{id:10,team:1,x:5,y:1,role:'basic'},{id:20,team:2,x:0,y:5,role:'basic'},{id:30,team:3,x:10,y:5,role:'basic'}]);
await clickCell(5,6); s=await state(); console.log('ho selected',s.abilityIdx,s.sacrificeIdx,s.count,s.hint);
check(s.abilityIdx.includes(idx(5,5)),'ho king auto-displayed');
check(s.sacrificeIdx.includes(idx(4,6)),'ho queen sacrifice marked');
await page.screenshot({path:'screenshots/floor-ability-ho-390.png'});
await clickCell(5,5); s=await state(); console.log('ho after',s.uses,s.crownOwner,s.pieces);
check(s.uses[0]===1&&!s.pieces.some(p=>p.id===1)&&s.crownOwner===0&&s.pieces.some(p=>p.id===0&&p.role==='basic'),'ho sacrifice executed, queen lost, king claimed, count 1/1');

// 5 forgiving tap: click in board margin/gap snaps to nearest cell (gimyo select via margin click)
await setup('gimyo',[{id:0,team:0,x:5,y:8,role:'basic'},{id:10,team:1,x:5,y:7,role:'basic'},{id:20,team:2,x:0,y:0,role:'basic'},{id:30,team:3,x:10,y:0,role:'basic'}]);
const box=await page.evaluate(()=>{const b=document.querySelector('#board').getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}});
await page.mouse.click(box.x+box.w*(5.5/11), box.y+box.h*(8.5/11)); // centre of own pawn cell (real pointer)
await page.waitForTimeout(300); s=await state();
check(s.selected===0,'real pointer tap selects piece');
// margin tap: just left of board, aligned with row 8 -> nearest col0 row8 empty, should not crash / deselect via cellClick empty
await page.mouse.click(box.x-6, box.y+box.h*(8.5/11));
await page.waitForTimeout(300); s=await state(); console.log('margin tap state selected',s.selected,'uses',s.uses);
check(s.uses[0]===0,'margin snap tap no accidental ability');

await browser.close();
console.log(fail===0?'ALL PASS':`${fail} FAILURES`); process.exit(fail?1:0);
