/* Pot Breaker six-fix overlay (2026-12-13), on top of nav build #241.
 * 1 Pot start, 2 Ginkgo comic, 3 Ginkgo batch render,
 * 4 Floor king clarity, 5 Floor ability UX, 6 Floor balance.
 * Served-response needle replacements only; fail-closed per module.
 */
(() => {
  const CSS = `<style id="pb-sixfix-20261213-css">
/* #1/#2 root cause: nav overlay shifted .viewport down by nav height while
   nav already occupies flow height, pushing stage/intro/start below fold. */
.viewport{top:auto!important}
#title .home-start,#begin{pointer-events:auto!important;position:relative;z-index:30}
#intro .intro-side{overflow-y:auto;-webkit-overflow-scrolling:touch}
@media(max-width:700px){
  #intro{padding-top:12px!important}
  #begin{min-height:52px;width:100%}
}
/* #2 Ginkgo intro: natural height + page scroll on portrait/short screens */
@media (max-width:900px) and (orientation:portrait){
  body:has(#intro:not([hidden])) .viewport{height:auto!important;min-height:0!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .stage{width:100%!important;height:auto!important;max-height:none!important;max-width:none!important;aspect-ratio:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .container{position:relative!important;inset:auto!important;width:100%!important;height:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .intro-screen{position:relative!important;inset:auto!important;height:auto!important;overflow:visible!important;padding:12px!important}
  body:has(#intro:not([hidden])) .intro-layout{height:auto!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:none!important;gap:12px!important;padding:0!important}
  body:has(#intro:not([hidden])) .intro-art{height:auto!important;max-height:none!important}
  body:has(#intro:not([hidden])) .intro-comic-image{width:100%!important;height:auto!important;max-height:none!important;object-fit:contain!important}
  body:has(#intro:not([hidden])) .intro-panel{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .topbar{position:relative!important;height:auto!important;min-height:44px}
}
@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){
  body:has(#intro:not([hidden])) .viewport{height:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .stage{width:100%!important;height:auto!important;max-height:none!important;max-width:none!important;aspect-ratio:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .container{position:relative!important;inset:auto!important;height:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .intro-screen{position:relative!important;inset:auto!important;height:auto!important;overflow:visible!important;padding:12px!important}
  body:has(#intro:not([hidden])) .intro-layout{height:auto!important;max-width:min(92vw,560px);margin:0 auto;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:none!important;gap:12px!important;padding:0!important}
  body:has(#intro:not([hidden])) .intro-art{height:auto!important;max-height:none!important}
  body:has(#intro:not([hidden])) .intro-comic-image{width:100%!important;height:auto!important;max-height:none!important;object-fit:contain!important}
  body:has(#intro:not([hidden])) .intro-panel{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .topbar{position:relative!important;height:auto!important;min-height:44px}
}
/* #3 isolate per-cell paint so 91-cell flip rasters as one batch */
body:has(#ginkgo-stage) #board{contain:layout paint}
body:has(#ginkgo-stage) #board .cell{contain:size layout paint style}
body:has(#ginkgo-stage) #board .tree{transition:none!important;animation:none!important}
</style>`;

  const POT_JS = `<script id="pb-sixfix-pot-start">
(() => {
  // Fallback only: if module handler did not move title->intro, do it.
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#openIntro')) return;
    setTimeout(() => {
      const title = document.getElementById('title');
      const intro = document.getElementById('intro');
      if (title && intro && !title.classList.contains('hidden') && intro.classList.contains('hidden')) {
        title.classList.add('hidden'); intro.classList.remove('hidden');
        document.body.classList.add('is-pot-subview');
        intro.scrollIntoView({block:'start'});
      }
    }, 700);
  }, true);
})();
</script>`;

  function replaceOnce(text, needle, replacement) {
    const first = text.indexOf(needle);
    if (first < 0 || text.indexOf(needle, first + needle.length) >= 0) return null;
    return text.slice(0, first) + replacement + text.slice(first + needle.length);
  }

  const MODULE_PATCHES = {
    "/modules/ginkgo/board-view.js": [[
`  render(phases) {
    this.mount();
    phases.forEach((phase, index) => {
      if (this.cells[index]) this.cells[index].className = \`tree \${['leaf0', 'leaf1', 'fruit2', 'fruit3'][phase] || 'leaf0'}\`;
    });
  }`,
`  render(phases) {
    this.mount();
    const names = ['leaf0', 'leaf1', 'fruit2', 'fruit3'];
    const writes = [];
    for (let index = 0; index < phases.length; index++) {
      const cell = this.cells[index];
      if (!cell) continue;
      const next = \`tree \${names[phases[index]] || 'leaf0'}\`;
      if (cell.className !== next) writes.push([cell, next]);
    }
    for (const [cell, next] of writes) cell.className = next;
  }`
    ]],
    "/modules/ginkgo/main.js": [[
`function renderLocalState(){
 if(!localEngine)return null;
 const local=localEngine.state();
 paintStates(local.cells);
 $("score").textContent=local.score;
 $("combo").textContent=local.combo;
 $("timer").textContent=(Math.max(0,local.remaining_ms)/1000).toFixed(1);
 if(Boolean(local.locked)!==localLockShown){localLockShown=Boolean(local.locked);showFeedback(localLockShown?tr.locked:"");}
 if(local.phase==="finished")finishGame({...local,done:true});
 return local;
}`,
`function renderLocalState(){
 if(!localEngine)return null;
 const local=localEngine.state();
 const cellsKey=local.cells.join("");
 if(cellsKey!==renderLocalState._cells){renderLocalState._cells=cellsKey;paintStates(local.cells);}
 if(local.score!==renderLocalState._score){renderLocalState._score=local.score;$("score").textContent=local.score;}
 if(local.combo!==renderLocalState._combo){renderLocalState._combo=local.combo;$("combo").textContent=local.combo;}
 const timerText=(Math.max(0,local.remaining_ms)/1000).toFixed(1);
 if(timerText!==renderLocalState._timer){renderLocalState._timer=timerText;$("timer").textContent=timerText;}
 if(Boolean(local.locked)!==localLockShown){localLockShown=Boolean(local.locked);showFeedback(localLockShown?tr.locked:"");}
 if(local.phase==="finished")finishGame({...local,done:true});
 return local;
}`
    ], ['from "./board-view.js";', 'from "./board-view.js?sixfix=1";'], ['from "../shared/ui-components.js";', 'from "../shared/ui-components.js?sixfix=1";']],
    "/modules/shared/ui-components.js": [[
"          await enter.call(this.root, {navigationUI: 'hide'});",
"          await Promise.race([enter.call(this.root, {navigationUI: 'hide'}), new Promise(r => setTimeout(r, 700))]);"
    ], [
"        await screen.orientation.lock('landscape');",
"        await Promise.race([screen.orientation.lock('landscape'), new Promise(r => setTimeout(r, 700))]);"
    ]],
    "/modules/potbreaker/renderer.js": [[
"from '../shared/ui-components.js';", "from '../shared/ui-components.js?sixfix=1';"
    ]],
    "/modules/potbreaker/main.js": [[
"from '../shared/ui-components.js';", "from '../shared/ui-components.js?sixfix=1';"
    ], [
"from './renderer.js';", "from './renderer.js?sixfix=1';"
    ], [
"  if(!window.loadPyodide)throw new Error('Pyodide를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');",
"  for(let i=0;i<50&&!window.loadPyodide;i++)await new Promise(r=>setTimeout(r,100)); if(!window.loadPyodide)throw new Error('Pyodide를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');"
    ]]
  };

  const FLOOR_PATCHES = [[".cell.swap-hint:after{content:\"⇄\";position:absolute;color:#8c3295;font-size:22px;font-weight:950;z-index:5}", ".cell.swap-hint:after{content:\"⇄\";position:absolute;color:#8c3295;font-size:22px;font-weight:950;z-index:5}\n.cell.piece-queen:after{content:'♕ Q'!important}\n.cell.neutral-king{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #8d5b21,0 0 14px #ffd34d!important}\n.crown-emblem{font-size:clamp(28px,7vw,45px);color:#6b3410}\n.cell.crown-holder{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px var(--team),0 0 0 2px #ffd34d!important;background:radial-gradient(circle,#fffbe6 0 38%,#f3c94f 72%)!important;z-index:2}\n.cell.crown-holder:before{content:\"♛ 왕\";left:50%;top:1px;transform:translateX(-50%);padding:1px 5px;border-radius:999px;background:#7a1f1f;color:#fff;font-size:10px;font-weight:950;line-height:1.35;white-space:nowrap;z-index:6;text-shadow:none}\n.cell.crown-holder:after{content:\"\"!important}\n#crownStatus{display:flex;align-items:center;justify-content:center;min-height:44px;margin:6px 0;padding:6px 10px;border:3px solid #8d5b21;border-radius:12px;background:#fff3b8;color:#5b3410;font-size:16px;font-weight:950;text-align:center}\n#crownStatus[data-owner=\"0\"]{background:#dc5656;border-color:#7a1f1f;color:#fff}\n#crownStatus[data-owner=\"1\"]{background:#4279d7;border-color:#1d3f73;color:#fff}\n#crownStatus[data-owner=\"2\"]{background:#d2a71b;border-color:#7a5c05;color:#302500}\n#crownStatus[data-owner=\"3\"]{background:#3ba265;border-color:#175c36;color:#fff}\n.cell.ability-target{box-shadow:inset 0 0 0 4px #7c3aed,inset 0 0 0 7px #ffe184!important}\n.cell.ability-target:before{content:\"✦\";position:absolute;right:1px;top:0;z-index:6;color:#7c3aed;font-size:14px;font-weight:950;text-shadow:0 1px #fff}\n@media(max-width:700px){\n .game{padding-bottom:calc(140px + env(safe-area-inset-bottom,0px))}\n #abilityBtn{position:fixed;z-index:46;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom,0px));width:min(92vw,390px);min-height:56px;padding:10px 12px;font-size:17px;box-shadow:0 5px 18px #241b5b88}\n #abilityBtn:disabled{opacity:.8;background:#e8e2f2;color:#4a3f63}\n #skillHint{position:fixed;z-index:46;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));width:min(92vw,390px);padding:7px 10px;border:2px solid #7c3aed;border-radius:12px;background:#fffdf5;color:#3b2a63;font-size:14px;font-weight:850;line-height:1.35;text-align:center;pointer-events:none;box-shadow:0 4px 14px #241b5b55}\n}"], ["<div class=\"goal-rank goal-opponent\">♛ 30바퀴 끝에 왕을 가진 진영 승리</div>", "<div class=\"goal-rank goal-opponent\">♛ 30바퀴 끝에 왕을 가진 진영 승리</div><div id=\"crownStatus\" role=\"status\" aria-live=\"polite\">♛ 왕: 중앙 (주인 없음) · 폰으로 차지</div>"], ["$('piecesLeft').textContent=`왕 ${game.crownOwner===null?'중앙':(game.crownOwner+1)+'P'} · 말 ${[0,1,2,3].map(team=>active(team).length).join(' : ')}`;", "$('piecesLeft').textContent=`왕 ${game.crownOwner===null?'중앙':(game.crownOwner+1)+'P'} · 말 ${[0,1,2,3].map(team=>active(team).length).join(' : ')}`;const cs=$('crownStatus');if(cs){cs.dataset.owner=game.crownOwner===null?'':game.crownOwner;cs.textContent=game.crownOwner===null?'♛ 왕: 중앙 (주인 없음) · 폰으로 차지':`♛ 왕 보유: ${game.crownOwner+1}P ${CHAR[game.characters[game.crownOwner]]} · ${game.roundLimit-game.rounds}바퀴 남음`}"], ["const options=new Map(targets().map(o=>[o.at,o.kind]));", "const options=new Map(targets().map(o=>[o.at,o.kind]));const selPiece=game.pieces.find(p=>p.id===game.selected);const abilityOnly=new Set();if(game.armed&&selPiece){const ch=game.characters[game.team];if(ch==='yi')targets().filter(o=>o.kind==='swap').forEach(o=>abilityOnly.add(o.at));else if(ch==='keuda')targets().filter(o=>o.kind==='attack').forEach(o=>abilityOnly.add(o.at));else if(ch==='ho')targets().filter(o=>o.kind==='attack'&&roleOf(at(o.at))==='king').forEach(o=>abilityOnly.add(o.at));else{const normal=new Set(legalOptions(selPiece,false).map(o=>o.at+o.kind));targets().filter(o=>!normal.has(o.at+o.kind)).forEach(o=>abilityOnly.add(o.at))}}"], ["if(options.has(i))el.classList.add(options.get(i)==='attack'||options.get(i)==='demote'?'attack':options.get(i)==='swap'?'swap-hint':'hint');", "if(options.has(i))el.classList.add(options.get(i)==='attack'||options.get(i)==='demote'?'attack':options.get(i)==='swap'?'swap-hint':'hint');if(abilityOnly.has(i))el.classList.add('ability-target');"], ["$('abilityBtn').disabled=game.phase!=='playing'||skillSpent(game.team)||!selectedPiece||game.comboRemaining>0||game.mode==='ai'&&game.team!==0||currentChar==='gimyo'&&selectedPiece.role!=='special'&&selectedPiece.role!=='basic'||currentChar==='keuda'&&(selectedPiece.role!=='basic'||!legalOptions(selectedPiece).some(o=>o.kind==='attack'))||currentChar==='yi'&&!active(game.team).some(p=>p.role==='basic'&&p.id!==selectedPiece.id)||currentChar==='ho'&&(selectedPiece.role!=='special'||!active(game.team).some(p=>p.role==='queen'));$('abilityBtn').textContent=game.armed?'✕ 능력 취소':`✦ 능력 사용 · ${skillLeft(game.team)}회 남음`;$('abilityBtn').classList.toggle('armed',game.armed);$('skillHint').textContent=skillSpent(game.team)?'능력 사용 완료':game.armed?'빛나는 칸을 누르세요.':selectedPiece?'능력 버튼 → 빛나는 칸':'말을 선택하세요.';$('notice').textContent=game.notice;", "const comboEnd=game.comboRemaining>0;$('abilityBtn').disabled=!comboEnd&&(game.phase!=='playing'||skillSpent(game.team)||!selectedPiece||game.mode==='ai'&&game.team!==0||currentChar==='gimyo'&&selectedPiece.role!=='special'&&selectedPiece.role!=='basic'||currentChar==='keuda'&&(selectedPiece.role!=='basic'||!legalOptions(selectedPiece).some(o=>o.kind==='attack'))||currentChar==='yi'&&!active(game.team).some(p=>p.role==='basic'&&p.id!==selectedPiece.id)||currentChar==='ho'&&(selectedPiece.role!=='special'||!active(game.team).some(p=>p.role==='queen')));$('abilityBtn').textContent=comboEnd?'⚔ 연속 공격 종료':game.armed?(currentChar==='ho'?'✕ 취소 · 왕 공격 시 퀸 희생':'✕ 능력 취소'):`✦ 능력 사용 · ${skillLeft(game.team)}회 남음`;$('abilityBtn').classList.toggle('armed',game.armed||comboEnd);$('skillHint').textContent=comboEnd?'보라색 ✦ 적을 눌러 한 번 더 공격하거나, 아래 버튼으로 종료하세요.':skillSpent(game.team)?'능력을 모두 사용했습니다.':game.armed?({gimyo:'보라색 ✦ 칸 = 2배 이동·뛰어넘기 목적지',keuda:'보라색 ✦ 적을 누르면 연속 공격 시작',yi:'보라색 ⇄ 내 폰을 누르면 자리 교체',ho:'보라색 ✦ 왕을 누르면 퀸을 희생하고 차지'})[currentChar]:!selectedPiece?({gimyo:'① 내 폰·나이트 선택 → ② 능력 버튼',keuda:'① 공격 가능한 내 폰 선택 → ② 능력 버튼',yi:'① 내 말 선택 → ② 능력 버튼 → ③ 교체할 폰',ho:'① 내 나이트 선택 → ② 능력 버튼 (퀸 필요)'})[currentChar]:$('abilityBtn').disabled?({gimyo:'폰·나이트만 능력을 쓸 수 있습니다.',keuda:'지금 이 폰은 공격할 적이 없습니다.',yi:'교체할 다른 폰이 없습니다.',ho:'나이트를 선택하고 퀸이 살아 있어야 합니다.'})[currentChar]:'② 능력 버튼을 누르세요.';$('notice').textContent=game.notice;"], ["function skill(){\n if(!game||game.phase!=='playing'||game.selected===null||skillSpent(game.team)||game.comboRemaining||game.mode==='ai'&&game.team!==0)return;", "function skill(){\n if(game&&game.comboRemaining){nextTurn(true,game.pendingExtra);return}\n if(!game||game.phase!=='playing'||game.selected===null||skillSpent(game.team)||game.comboRemaining||game.mode==='ai'&&game.team!==0)return;"], ["game.selected=game.selected===piece.id?null:piece.id;game.armed=false;game.notice='빛나는 이동·공격 칸을 누르세요.';", "game.selected=game.selected===piece.id?null:piece.id;game.notice=game.armed?'능력을 취소했습니다. 빛나는 이동·공격 칸을 누르세요.':'빛나는 이동·공격 칸을 누르세요.';game.armed=false;"], ["else if(team===1)front=pos(3+n,1);", "else if(team===1)front=pos(2+n,1);"], ["else front=pos(9,3+n);", "else front=pos(9,2+n);"], ["else if(team===1)rear=pos(4+n,0);", "else if(team===1)rear=pos(3+n,0);"], ["else rear=pos(10,4+n);", "else rear=pos(10,3+n);"], ["score+=(piece.role==='basic'||game.characters[team]==='ho'&&piece.role==='special'?25:6)*(before-after);", "score+=(piece.role==='basic'?25:game.characters[team]==='ho'&&piece.role==='special'?15:6)*(before-after);"], ["if(power&&game.characters[team]==='gimyo')score-=10;", "if(power&&game.characters[team]==='gimyo')score-=20;if(power&&game.characters[team]==='keuda')score+=25;"], ["score:aiScore(piece,option,true)-4", "score:aiScore(piece,option,true)-25"]];

  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    const path = new URL(request.url).pathname;
    if (request.method !== "GET" || response.status !== 200) return response;

    if (MODULE_PATCHES[path]) {
      const before = await response.text();
      let js = before;
      for (const [needle, replacement] of MODULE_PATCHES[path]) {
        const next = replaceOnce(js, needle, replacement);
        if (next === null) {
          // fail-closed: serve original module rather than a partial patch
          return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
        }
        js = next;
      }
      const headers = new Headers(response.headers);
      headers.delete("content-length");
      headers.set("cache-control", "no-store, max-age=0");
      headers.set("x-pb-sixfix", "1");
      return new Response(js, { status: response.status, statusText: response.statusText, headers });
    }

    if (!response.headers.get("content-type")?.includes("text/html")) return response;
    let html = await response.text();
    if (html.includes('id="pb-sixfix-20261213-css"')) {
      return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    if (path === "/floor") {
      for (const [needle, replacement] of FLOOR_PATCHES) {
        const next = replaceOnce(html, needle, replacement);
        if (next === null) {
          return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
        }
        html = next;
      }
    }
    html = html.replace("/modules/ginkgo/main.js?gfix=220", "/modules/ginkgo/main.js?gfix=221");
    html = html.replace('src="/modules/potbreaker/main.js"', 'src="/modules/potbreaker/main.js?sixfix=1"');
    html = html.replace("</head>", CSS + "</head>");
    if (path === "/" || /^\/(en|ja|zh)$/.test(path)) {
      html = html.replace("</body>", POT_JS + "</body>");
    }
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-sixfix", "1");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
