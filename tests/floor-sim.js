// Potbreaker Floor AI-vs-AI simulation, replicating served /floor logic (fetched 2026-12-13).
// Core rules fixed: 11x11, 4 factions, king (5,5), 30 rounds, pawn6+knight3+queen1,
// blessings extra4+pawn2, 4 abilities. Only AI weights / ability-use counts are parameters.
'use strict';
const COL=11,ROWS=11,TEAMS=4;
const pos=(x,y)=>y*COL+x, xy=i=>[i%COL,Math.floor(i/COL)], inside=(x,y)=>x>=0&&x<COL&&y>=0&&y<ROWS;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const BASE={kingAttack:1200,queenAttack:85,knightAttack:32,pawnAttack:12,demoteKing:330,demoteKnight:35,
 approachPawn:25,approachOther:6,approachHo:25,blessMode:'both',rotateSetup:false,hoHolderMove1:false,centerBonus:2,holderFlee:3,guard:3,danger:-430,safeHolder:65,
 threatQueen:55,threatKnight:23,threatPawn:8,hoPenalty:100,gimyoPenalty:10,yiPenalty:4,keudaBonus:0,recentPenalty:5,
 jitter:1.2,gimyoUses:2,keudaUses:1,yiUses:1,hoUses:1,swapApproach:10};
function homeCells(team,rotate=false){const back=['special','special','queen','special'],cells=[];const sh=rotate&&(team===1||team===3)?-1:0;
 for(let n=0;n<6;n++){let front; if(team===0)front=pos(3+n,9);else if(team===1)front=pos(3+n+sh,1);else if(team===2)front=pos(1,3+n);else front=pos(9,3+n+sh);cells.push({front});}
 for(let n=0;n<4;n++){let rear; if(team===0)rear=pos(4+n,10);else if(team===1)rear=pos(4+n+sh,0);else if(team===2)rear=pos(0,4+n);else rear=pos(10,4+n+sh);cells.push({rear,role:back[n]});}
 return cells;}

function playGame(rng,P,assign){
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const g={characters:assign,pieces:[],items:new Map(),nextPieceId:40,alive:[1,1,1,1],aiRecent:[],
  selected:null,armed:false,abilityUsed:[0,0,0,0],gimyoUses:[0,0,0,0],comboRemaining:0,pendingExtra:false,
  turn:1,team:Math.floor(rng()*TEAMS),crownHolder:null,crownOwner:null,crownAt:pos(5,5),rounds:0,roundSteps:0,roundLimit:30,
  phase:'playing',winner:null};
 for(let team=0;team<TEAMS;team++)homeCells(team,P.rotateSetup).forEach((cell,n)=>g.pieces.push({id:team*10+n,team,at:cell.front??cell.rear,role:cell.front===undefined?cell.role:'basic'}));
 g.pieces.push({id:-1,team:-1,at:g.crownAt,role:'king'});
 const cells=shuffle(Array.from({length:49},(_,i)=>pos(2+i%7,2+Math.floor(i/7))).filter(i=>i!==g.crownAt)).slice(0,6);
 g.items=new Map(cells.map((c,i)=>[c,i<4?'extra':'pawn']).filter(([c,t])=>P.blessMode==='both'||P.blessMode===t));
 const st={firstClaimRound:null,firstClaimChar:null,claims:0,holdTurns:[0,0,0,0],abilityUses:{gimyo:0,keuda:0,yi:0,ho:0},
  abilityByCharTeam:[0,0,0,0],blessExtra:0,blessPawn:0,blessByChar:{gimyo:0,keuda:0,yi:0,ho:0},demoteKing:0,demoteKnight:0,captures:0,overtime:false,abilityRound:{gimyo:[],keuda:[],yi:[],ho:[]},claimsByChar:{gimyo:0,keuda:0,yi:0,ho:0},lastClaimRound:null};
 const usesLimit=t=>g.characters[t]==='gimyo'?P.gimyoUses:g.characters[t]==='keuda'?P.keudaUses:g.characters[t]==='yi'?P.yiUses:P.hoUses;
 const skillSpent=t=>g.characters[t]==='gimyo'?g.gimyoUses[t]>=P.gimyoUses:g.abilityUsed[t]>=usesLimit(t);
 const at=i=>g.pieces.find(p=>p.at===i), active=t=>g.pieces.filter(p=>p.team===t);
 const crownPiece=()=>g.pieces.find(p=>p.id===g.crownHolder), crownCell=()=>crownPiece()?.at??g.crownAt;
 const aliveTeams=()=>g.alive.map((a,i)=>a?i:null).filter(i=>i!==null);
 const nextAlive=t=>{for(let n=1;n<=TEAMS;n++){const c=(t+n)%TEAMS;if(g.alive[c])return c}return t};
 const roleOf=(p,h=g.crownHolder)=>p?.id===h?'king':p?.role;
 function attackKind(attacker,target,boost=false,holderId=g.crownHolder){
  if(!target||target.team===attacker.team)return null;
  const from=roleOf(attacker,holderId),to=roleOf(target,holderId);
  if(from==='king')return to==='special'||to==='queen'?'attack':null;
  if(from==='basic')return to==='special'?null:'attack';
  if(from==='special'){if(to==='basic'||to==='special')return 'attack';
   if(to==='king'&&boost&&g.characters[attacker.team]==='ho'&&!skillSpent(attacker.team)&&g.pieces.some(p=>p.team===attacker.team&&p.role==='queen'))return 'attack';
   return null;}
  if(from==='queen')return to==='king'||to==='special'?'demote':null;
  return null;}
 function moveOptions(piece,boost=false,board=g.pieces,holderId=g.crownHolder){
  if(!piece||piece.team<0)return[];
  const [sx,sy]=xy(piece.at),out=[];
  const power=boost&&(piece.role==='special'||piece.role==='basic')&&g.characters[piece.team]==='gimyo';
  const occupant=i=>board.find(q=>q.at===i);
  const ray=(dx,dy,max)=>{for(let d=1;d<=max;d++){const nx=sx+dx*d,ny=sy+dy*d;if(!inside(nx,ny))break;
   const i=pos(nx,ny),target=occupant(i);
   if(target){const kind=attackKind(piece,target,boost,holderId);
    if(kind&&(piece.role!=='basic'||d===1))out.push({at:i,kind});
    if(target.team===piece.team||!power||roleOf(target,holderId)==='king')break;
   }else out.push({at:i,kind:'move'});}};
  if(piece.role==='queen'||piece.role==='special'||piece.role==='basic'&&power){
   const max=piece.role==='queen'?2:piece.role==='basic'?2:(P.hoHolderMove1&&piece.id===holderId?1:2*(power?2:1));
   for(const dx of[-1,0,1])for(const dy of[-1,0,1])if(dx||dy)ray(dx,dy,max);
  }else for(const dx of[-1,0,1])for(const dy of[-1,0,1])if(dx||dy){
   const nx=sx+dx,ny=sy+dy;if(!inside(nx,ny))continue;const i=pos(nx,ny),target=occupant(i);
   if(!target)out.push({at:i,kind:'move'});else{const kind=attackKind(piece,target,boost,holderId);if(kind)out.push({at:i,kind})}}
  return out;}
 const legalOptions=(piece,boost=false,board=g.pieces,holderId=g.crownHolder)=>
  moveOptions(piece,boost,board,holderId).filter(o=>o.at!==g.crownAt||holderId===null||piece.id===holderId||board.some(p=>p.at===o.at));
 function targets(){const piece=g.pieces.find(p=>p.id===g.selected);if(!piece)return[];
  const options=legalOptions(piece,g.armed);
  if(g.armed&&g.characters[g.team]==='yi')for(const pawn of active(g.team))if(pawn.role==='basic'&&pawn.id!==piece.id)options.push({at:pawn.at,kind:'swap'});
  return g.comboRemaining?options.filter(o=>o.kind==='attack'):options;}
 function openCrownCell(){const c=pos(5,5),[cx,cy]=xy(c);
  return Array.from({length:121},(_,i)=>i).filter(i=>!at(i)).sort((a,b)=>{const[ax,ay]=xy(a),[bx,by]=xy(b);
   return Math.max(Math.abs(ax-cx),Math.abs(ay-cy))-Math.max(Math.abs(bx-cx),Math.abs(by-cy))||Math.abs(ax-cx)+Math.abs(ay-cy)-Math.abs(bx-cx)-Math.abs(by-cy)||a-b})[0];}
 function closestEmpty(origin){const[ox,oy]=xy(origin);
  return Array.from({length:121},(_,i)=>i).filter(i=>i!==origin&&i!==g.crownAt&&!at(i)).sort((a,b)=>{const[ax,ay]=xy(a),[bx,by]=xy(b);
   return Math.max(Math.abs(ax-ox),Math.abs(ay-oy))-Math.max(Math.abs(bx-ox),Math.abs(by-oy))||Math.abs(ax-ox)+Math.abs(ay-oy)-Math.abs(bx-ox)-Math.abs(by-oy)||a-b})[0];}
 function eliminate(team){if(!g.alive[team])return;
  if(g.crownOwner===team){g.crownHolder=null;g.crownOwner=null;const c=openCrownCell();if(c!==undefined){g.crownAt=c;g.pieces.push({id:-1,team:-1,at:c,role:'king'});}}
  g.alive[team]=0;g.pieces=g.pieces.filter(p=>p.team!==team);}
 const crownWinner=()=>{if(g.rounds<g.roundLimit||g.crownOwner===null)return false;g.phase='finished';g.winner=g.crownOwner;return true};
 function assessAfterMove(){for(const o of aliveTeams())if(active(o).length===0)eliminate(o);return crownWinner();}
 function nextTurn(extra=false){const acting=g.team;g.selected=null;g.armed=false;g.comboRemaining=0;g.pendingExtra=false;
  if(crownWinner())return;g.turn++;const next=extra?acting:nextAlive(acting);
  if(!extra&&++g.roundSteps>=aliveTeams().length){g.roundSteps=0;g.rounds++;if(crownWinner())return;}
  g.team=next;}
 function spawnPawn(team){const home=homeCells(team,P.rotateSetup),front=home.map(c=>c.front).filter(i=>i!==undefined),rear=home.map(c=>c.rear).filter(i=>i!==undefined);
  const half=Array.from({length:121},(_,i)=>i).filter(i=>{const[x,y]=xy(i);return team===0?y>=5:team===1?y<5:team===2?x<5:x>=5;});
  const cell=[...front,...rear,...half].find(i=>!at(i)&&!g.items.has(i));if(cell===undefined)return false;
  g.pieces.push({id:g.nextPieceId++,team,at:cell,role:'basic'});return true;}
 function act(destination,kind){
  const piece=g.pieces.find(x=>x.id===g.selected);if(!piece)return;
  if(!targets().some(o=>o.at===destination&&o.kind===kind))throw new Error('illegal act');
  const from=piece.at,character=g.characters[piece.team],team=piece.team;
  if(kind==='swap'){const pawn=at(destination);piece.at=destination;pawn.at=from;g.abilityUsed[team]++;st.abilityUses.yi++;st.abilityRound.yi.push(g.rounds);st.abilityByCharTeam[team]++;nextTurn(false);return;}
  const target=kind==='move'?null:at(destination);
  const gimyoPower=g.armed&&character==='gimyo';
  if(kind==='demote'){const oldRole=roleOf(target),newRole=oldRole==='king'?'special':'basic';
   const displaced=closestEmpty(destination);if(displaced===undefined)return;
   target.at=displaced;target.role=newRole;piece.at=destination;
   if(oldRole==='king'){st.demoteKing++;g.crownHolder=null;g.crownOwner=null;g.crownAt=openCrownCell();g.pieces.push({id:-1,team:-1,at:g.crownAt,role:'king'});}else st.demoteKnight++;
   if(gimyoPower){g.gimyoUses[team]++;st.abilityUses.gimyo++;st.abilityRound.gimyo.push(g.rounds);st.abilityByCharTeam[team]++;}
   const fin=assessAfterMove();if(!fin)nextTurn(false);return;}
  const hoPower=g.armed&&character==='ho'&&piece.role==='special'&&roleOf(target)==='king';
  const keudaFirst=g.armed&&character==='keuda'&&piece.role==='basic'&&kind==='attack';
  let crownTaken=false;
  if(kind==='attack'){st.captures++;
   if(hoPower){const queen=active(team).find(p=>p.role==='queen');g.pieces=g.pieces.filter(p=>p!==queen);g.abilityUsed[team]++;st.abilityUses.ho++;st.abilityRound.ho.push(g.rounds);st.abilityByCharTeam[team]++;}
   if(roleOf(target)==='king'){g.crownHolder=piece.id;g.crownOwner=team;crownTaken=true;st.claims++;st.claimsByChar[character]++;st.lastClaimRound=g.rounds;
    if(st.firstClaimRound===null){st.firstClaimRound=g.rounds;st.firstClaimChar=character;}}
   g.pieces=g.pieces.filter(x=>x!==target);}
  piece.at=destination;
  if(gimyoPower){g.gimyoUses[team]++;st.abilityUses.gimyo++;st.abilityRound.gimyo.push(g.rounds);st.abilityByCharTeam[team]++;}
  if(keudaFirst){g.abilityUsed[team]++;st.abilityUses.keuda++;st.abilityRound.keuda.push(g.rounds);st.abilityByCharTeam[team]++;}
  const blocked=g.crownOwner===team&&g.items.has(destination);
  let buff=blocked?null:g.items.get(destination)||null;
  if(buff){if(buff==='pawn'){if(spawnPawn(team))g.items.delete(destination);else buff=null;}else g.items.delete(destination);}
  if(buff){if(buff==='extra'){g.pendingExtra=true;st.blessExtra++;}else st.blessPawn++;st.blessByChar[character]++;}
  const fin=assessAfterMove();
  if(!fin&&keudaFirst&&!crownTaken){g.armed=false;g.comboRemaining=1;g.selected=piece.id;
   if(targets().length)return; // AI takes 2nd attack next loop iteration (same turn)
   g.comboRemaining=0;}
  if(!fin)nextTurn(g.pendingExtra);}
 function aiScore(piece,option,power){
  const team=piece.team,target=at(option.at),role=target?roleOf(target):null;
  const crown=crownCell(),[cx,cy]=xy(crown),[px,py]=xy(piece.at),[tx,ty]=xy(option.at);
  const before=Math.max(Math.abs(px-cx),Math.abs(py-cy)),after=Math.max(Math.abs(tx-cx),Math.abs(ty-cy));
  let score=0;
  if(option.kind==='attack')score+=role==='king'?P.kingAttack:role==='queen'?P.queenAttack:role==='special'?P.knightAttack:P.pawnAttack;
  if(option.kind==='demote')score+=role==='king'?P.demoteKing:P.demoteKnight;
  if(option.kind==='swap')score+=piece.role==='special'||piece.role==='queen'?(before-after)*P.swapApproach:0;
  if(g.crownOwner!==team){score+=(piece.role==='basic'?P.approachPawn:g.characters[team]==='ho'&&piece.role==='special'?P.approachHo:P.approachOther)*(before-after);
   if(piece.role==='basic')score+=Math.max(0,8-after)*P.centerBonus;}
  else if(piece.id===g.crownHolder)score+=after*P.holderFlee;
  else score+=Math.max(0,4-after)*P.guard;
  if(power&&g.characters[team]==='ho'&&role==='king')score-=P.hoPenalty;
  if(power&&g.characters[team]==='gimyo')score-=P.gimyoPenalty;
  if(power&&g.characters[team]==='keuda')score+=P.keudaBonus;
  if(g.aiRecent.includes(piece.id))score-=P.recentPenalty;
  if(option.kind==='move'||option.kind==='attack'){
   const board=g.pieces.filter(p=>p!==piece&&p!==target).concat({...piece,at:option.at});
   const holder=role==='king'&&option.kind==='attack'?piece.id:g.crownHolder;
   const ownHolder=board.find(p=>p.id===holder&&p.team===team);
   const occ=new Set(board.map(p=>p.at));
   const canThreaten=tgt=>board.some(p=>{if(p.team<0||p.team===team)return false;
     const[ex,ey]=xy(p.at),[gx,gy]=xy(tgt.at),dx=gx-ex,dy=gy-ey,cheb=Math.max(Math.abs(dx),Math.abs(dy));
     if(!cheb||cheb>(p.role==='basic'?1:2)||!(dx===0||dy===0||Math.abs(dx)===Math.abs(dy)))return false;
     if(!attackKind(p,tgt,false,holder))return false;
     return cheb<2||!occ.has(pos(ex+Math.sign(dx),ey+Math.sign(dy)));});
   if(ownHolder)score+=canThreaten(ownHolder)?P.danger:P.safeHolder;
   const moved=board[board.length-1];
   const threatened=canThreaten(moved);
   if(threatened)score-=piece.role==='queen'?P.threatQueen:piece.role==='special'?P.threatKnight:P.threatPawn;}
  return score+rng()*P.jitter;}
 let guard=0;
 while(g.phase==='playing'&&guard++<3000){
  if(g.crownOwner!==null)st.holdTurns[g.crownOwner]++;
  if(g.rounds>=30)st.overtime=true;
  const team=g.team,options=[];
  const pieces=g.comboRemaining?[g.pieces.find(p=>p.id===g.selected)]:active(team);
  for(const piece of pieces){if(!piece)continue;
   const normal=legalOptions(piece).filter(o=>!g.comboRemaining||o.kind==='attack');
   for(const option of normal){
    const keuda=g.characters[team]==='keuda'&&!skillSpent(team)&&piece.role==='basic'&&option.kind==='attack'&&g.pieces.some(p=>p.team!==team&&p.team>=0&&p.at!==option.at&&Math.max(Math.abs(xy(p.at)[0]-xy(option.at)[0]),Math.abs(xy(p.at)[1]-xy(option.at)[1]))===1);
    options.push({piece,option,power:keuda,score:aiScore(piece,option,keuda)});}
   if(!g.comboRemaining&&!skillSpent(team)&&['gimyo','ho'].includes(g.characters[team]))
    for(const option of legalOptions(piece,true).filter(o=>!normal.some(n=>n.at===o.at&&n.kind===o.kind)))
     options.push({piece,option,power:true,score:aiScore(piece,option,true)});
   if(!g.comboRemaining&&!skillSpent(team)&&g.characters[team]==='yi')
    for(const pawn of active(team))if(pawn.role==='basic'&&pawn.id!==piece.id){
     const option={at:pawn.at,kind:'swap'};options.push({piece,option,power:true,score:aiScore(piece,option,true)-P.yiPenalty});}}
  if(!options.length){nextTurn(false);continue;}
  options.sort((a,b)=>b.score-a.score);const pick=options[0];
  g.aiRecent.push(pick.piece.id);if(g.aiRecent.length>4)g.aiRecent.shift();
  g.selected=pick.piece.id;g.armed=pick.power;act(pick.option.at,pick.option.kind);
 }
 return {winner:g.winner,winnerChar:g.winner===null?null:g.characters[g.winner],rounds:g.rounds,turns:g.turn,
  finished:g.phase==='finished',assign,piecesLeft:[0,1,2,3].map(t=>active(t).length),...st,
  holdByChar:Object.fromEntries(g.characters.map((c,t)=>[c,st.holdTurns[t]]))};
}
function run(n,seed,P,label){
 const chars=['gimyo','keuda','yi','ho'];
 const perms=[];const permute=(a,l=[])=>{if(!a.length)perms.push(l);else a.forEach((c,i)=>permute(a.filter((_,j)=>j!==i),[...l,c]))};permute(chars);
 const rng=mulberry32(seed);const R=[];
 for(let i=0;i<n;i++)R.push(playGame(rng,P,perms[i%perms.length])); // balanced char x seat
 const pct=(a,b)=>+(100*a/b).toFixed(1), avg=a=>+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(2);
 const winChar={},winSeat=[0,0,0,0],firstChar={},hold={},ability={},bless={};
 chars.forEach(c=>{winChar[c]=0;firstChar[c]=0;hold[c]=0;ability[c]=0;bless[c]=0});
 R.forEach(r=>{if(r.winnerChar)winChar[r.winnerChar]++;if(r.winner!==null)winSeat[r.winner]++;
  if(r.firstClaimChar)firstChar[r.firstClaimChar]++;
  chars.forEach(c=>{hold[c]+=r.holdByChar[c];ability[c]+=r.abilityUses[c];bless[c]+=r.blessByChar[c]});});
 const sorted=[...R].map(r=>r.turns).sort((a,b)=>a-b);
 console.log(JSON.stringify({label,n,finished:R.filter(r=>r.finished).length,
  winPctByChar:Object.fromEntries(chars.map(c=>[c,pct(winChar[c],n)])),
  winPctBySeat:winSeat.map(x=>pct(x,n)),
  firstClaimPct:Object.fromEntries(chars.map(c=>[c,pct(firstChar[c],n)])),
  avgFirstClaimRound:avg(R.filter(r=>r.firstClaimRound!==null).map(r=>r.firstClaimRound)),
  noClaim:R.filter(r=>r.firstClaimRound===null).length,
  avgClaims:avg(R.map(r=>r.claims)),avgTurns:avg(R.map(r=>r.turns)),medianTurns:sorted[n>>1],
  overtimePct:pct(R.filter(r=>r.overtime).length,n),
  holdTurnsPerGame:Object.fromEntries(chars.map(c=>[c,+(hold[c]/n).toFixed(1)])),
  abilityUsesPerGame:Object.fromEntries(chars.map(c=>[c,+(ability[c]/n).toFixed(2)])),
  blessPerGame:Object.fromEntries(chars.map(c=>[c,+(bless[c]/n).toFixed(2)])),
  avgBlessExtra:avg(R.map(r=>r.blessExtra)),avgBlessPawn:avg(R.map(r=>r.blessPawn)),
  avgDemoteKing:avg(R.map(r=>r.demoteKing)),avgLastClaimRound:avg(R.filter(r=>r.lastClaimRound!==null).map(r=>r.lastClaimRound)),claimsPerGame:Object.fromEntries(chars.map(c=>[c,+(R.reduce((s,r)=>s+r.claimsByChar[c],0)/n).toFixed(2)])),abilityAvgRound:Object.fromEntries(chars.map(c=>[c,(()=>{const a=R.flatMap(r=>r.abilityRound[c]);return a.length?+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(1):null})()])),avgCaptures:avg(R.map(r=>r.captures)),
  avgPiecesLeft:avg(R.flatMap(r=>r.piecesLeft))},null,1));
 return R;
}
if(require.main===module){
 const n=+process.argv[2]||2400, seed=+process.argv[3]||20261213;
 run(n,seed,BASE,'baseline-live-weights');
 run(n,seed,{...BASE,rotateSetup:true,approachHo:15,yiPenalty:25,gimyoPenalty:20,keudaBonus:25},'tier1-combined');
 run(Math.min(n,1200),seed,{...BASE,blessMode:'none'},'ablation-no-blessings-diagnostic-only');
}
module.exports={BASE,playGame,run,mulberry32};
