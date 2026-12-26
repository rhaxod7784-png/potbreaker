// pb-floor-evade-20261217
// Jang approved 2026-12-17 17:43 KST: '도약3·호출2+회피 배포'.
// Floor balance bundle on live #253 (471de1dc..., bite x1):
// - Gimyo 우다다 도약 2 -> 3 uses, Yi 지원 요청 3 -> 2 uses.
//   Keuda 물어뜯기 1 use and Ho 제물 1 use unchanged.
// - Gimyo evade vs Keuda bite: when the bite targets a Gimyo piece and
//   >=2 leap charges remain, Gimyo may spend 2 leap charges to escape to
//   an adjacent (8-dir) empty cell. The vacant crown cell is not a legal
//   escape; no empty adjacent cell = no evade. The bite charge is consumed
//   either way, Keuda's piece stays in place (헛물기), the turn ends, the
//   crown stays with an evading holder, and no blessing triggers on the
//   escape landing.
// - Human Gimyo: the game pauses (timer held), escape cells auto-display
//   highlighted and labelled 회피; tap a cell to evade, tap the targeted
//   piece itself or the '회피 안 함' button to decline and take the bite.
// - AI Gimyo: knight/queen/king-holder evade, pawn only from round 24;
//   escape cell = max min-distance to enemies, tie closer to crown.
// - Keuda AI is evade-aware (sim variant B2): -500 score for biting an
//   evade-capable Gimyo piece that would evade, so it avoids wasting the
//   bite when alternatives exist.
// Sim (AI-vs-AI n=2400, seed 20261214): B leap3/yi2+evade
// gimyo 26.2 / keuda 24.2 / yi 24.3 / ho 25.3 (gap 2.0); B2 evade-aware
// keuda AI 25.6 / 25.8 / 24.1 / 24.5 (gap 1.7).
// Overlay delta: needle-checked text patches, path-scoped to /floor,
// /guide/floor, /guide/strategy. Any needle mismatch -> original page
// served unchanged (no partial patch).
(() => {
  function replaceOnce(text, needle, replacement) {
    const first = text.indexOf(needle);
    if (first < 0 || text.indexOf(needle, first + needle.length) >= 0) return null;
    return text.slice(0, first) + replacement + text.slice(first + needle.length);
  }
  const FLOOR_PATCHES = [
  [
    "const ABILITY_LIMIT={gimyo:2,keuda:1,yi:3,ho:1};",
    "const ABILITY_LIMIT={gimyo:3,keuda:1,yi:2,ho:1};"
  ],
  [
    "<small>우다다 도약 · 2회</small>",
    "<small>우다다 도약 · 3회</small>"
  ],
  [
    "<small>지원 요청 · 3회</small>",
    "<small>지원 요청 · 2회</small>"
  ],
  [
    "게임당 2회), 크다의 물어뜯기",
    "게임당 3회. 크다의 물어뜯기가 기묘 말을 노릴 때는 도약이 2회 이상 남아 있으면 도약 2회를 소모해 인접한 빈칸으로 회피할 수 있습니다. 회피하면 물어뜯기는 소모되고 크다 말은 이동하지 않으며(헛물기), 빈 왕 칸으로는 회피할 수 없고 회피 칸에서는 가호가 발동하지 않습니다), 크다의 물어뜯기"
  ],
  [
    "이 대리의 지원 요청은 본진 빈칸에 폰 1개를 소환합니다(게임당 3회)",
    "이 대리의 지원 요청은 본진 빈칸에 폰 1개를 소환합니다(게임당 2회)"
  ],
  [
    "gimyo:'우다다 도약 · 적 뛰어넘어 격파 · 2회',keuda:'물어뜯기 · 한 칸 격파 · 1회',yi:'지원 요청 · 본진 폰 소환 · 3회'",
    "gimyo:'우다다 도약 · 적 뛰어넘어 격파 · 3회',keuda:'물어뜯기 · 한 칸 격파 · 1회',yi:'지원 요청 · 본진 폰 소환 · 2회'"
  ],
  [
    "gimyo:'기묘: 보라색 ✦ 적이나 그 너머 빈칸을 누르면 도약 격파 (폰은 폰·퀸·왕, 나이트는 폰·나이트만)',keuda:'크다: 한 칸 안의 적을 상성 없이 물어뜯어 격파 (폰·나이트·퀸·왕 모두 가능, 범위는 한 칸만)'",
    "gimyo:'기묘: 보라색 ✦ 적이나 그 너머 빈칸을 누르면 도약 격파 (폰은 폰·퀸·왕, 나이트는 폰·나이트만) · 크다 물어뜯기는 도약 2회로 회피 가능',keuda:'크다: 한 칸 안의 적을 상성 없이 물어뜯어 격파 (폰·나이트·퀸·왕 모두 가능, 범위는 한 칸만) · 기묘 말은 도약 2회로 회피할 수 있음'"
  ],
  [
    "keuda:'보라색 ✦ 한 칸 안의 적을 누르면 상성 없이 물어뜯어 격파 · 폰·나이트·퀸·왕 모두 가능 (범위는 한 칸만)'",
    "keuda:'보라색 ✦ 한 칸 안의 적을 누르면 상성 없이 물어뜯어 격파 · 폰·나이트·퀸·왕 모두 가능 (범위는 한 칸만, 기묘는 도약 2회로 회피 가능)'"
  ],
  [
    "? '✦ 보라색 적/너머 칸을 누르면 도약 격파 · 다른 칸은 일반 이동'",
    "? '✦ 보라색 적/너머 칸을 누르면 도약 격파 · 크다 물어뜯기는 도약 2회 소모해 회피 · 다른 칸은 일반 이동'"
  ],
  [
    ": '✦ 보라색 한 칸 안의 적을 누르면 상성 없이 물어뜯어 격파 · 다른 칸은 일반 이동';",
    ": '✦ 보라색 한 칸 안의 적을 누르면 상성 없이 물어뜯어 격파 (기묘는 회피 가능) · 다른 칸은 일반 이동';"
  ],
  [
    "}\nfunction reviveCell(team){",
    "}\nfunction evadeCellsFor(target){ // gimyo evade vs keuda bite: adjacent (8-dir) empty cells; vacant crown cell blocked\n const [sx,sy]=xy(target.at),out=[];\n for(const dx of [-1,0,1])for(const dy of [-1,0,1]){\n  if(!dx&&!dy)continue;\n  const nx=sx+dx,ny=sy+dy;if(!inside(nx,ny))continue;\n  const i=pos(nx,ny);\n  if(at(i))continue;\n  if(i===game.crownAt&&game.crownHolder===null)continue; // vacant crown cell is not a legal escape\n  out.push(i);\n }\n return out;\n}\nfunction evadeInfo(target){ // non-null when the bite target is a gimyo piece with >=2 leap charges and an escape cell\n if(!target||target.team<0||game.characters[target.team]!=='gimyo')return null;\n if(skillLeft(target.team)<2)return null;\n const cells=evadeCellsFor(target);\n return cells.length?{gimyoTeam:target.team,cells}:null;\n}\nfunction shouldEvadeAI(target){ // AI gimyo: knight/queen/king-holder evade; pawn only from round 24 (sim heuristic)\n const r=roleOf(target);\n return r==='special'||r==='queen'||r==='king'||game.rounds>=24;\n}\nfunction pickEvadeCell(cells,target){ // AI escape: max min-distance to enemies, tie closer to crown, then lower index\n let best=null,bestKey=null;\n for(const c of cells){\n  const enemies=game.pieces.filter(p=>p.team>=0&&p.team!==target.team);\n  const minD=enemies.length?Math.min(...enemies.map(p=>chebCells(c,p.at))):99;\n  const key=[minD,-chebCells(c,crownCell()),-c];\n  if(!bestKey||key[0]>bestKey[0]||key[0]===bestKey[0]&&(key[1]>bestKey[1]||key[1]===bestKey[1]&&key[2]>bestKey[2])){best=c;bestKey=key}\n }\n return best;\n}\nfunction finishEvade(attacker,target,escapeCell){ // bite consumed, leap -2, attacker stays (헛물기), no blessing on escape landing\n const team=attacker.team,gimyoTeam=target.team,from=attacker.at,origin=target.at;\n game.gimyoUses[team]++;game.gimyoUses[gimyoTeam]+=2;\n target.at=escapeCell;\n game.pendingEvade=null;game.selected=null;game.armed=false;\n game.lastMove={from,to:origin,team,kind:'bite',captured:false,buff:null,evaded:true,evadeFrom:origin,evadeTo:escapeCell,ability:true};\n const finished=assessAfterMove();\n if(!finished)nextTurn(true);\n moveFeedback({from,to:origin,character:'keuda',team,captured:false,buff:null});\n setEvent(`${gimyoTeam+1}P 기묘 회피! 도약 2회 소모 · 크다 헛물기`,'win');playSound('skill');\n}\nfunction resolveEvade(cell){ // human gimyo choice: escape cell = evade, null = decline (the bite lands)\n const pending=game?.pendingEvade;if(!pending)return;\n const attacker=game.pieces.find(p=>p.id===pending.attackerId),target=game.pieces.find(p=>p.id===pending.targetId);\n game.pendingEvade=null;\n if(!attacker||!target)return;\n if(cell!==null&&pending.cells.includes(cell)){finishEvade(attacker,target,cell);return}\n game.selected=attacker.id;game.armed=true;game.evadeDeclined=true;\n act(pending.destination,'bite');\n game.evadeDeclined=false;\n}\nfunction reviveCell(team){"
  ],
  [
    "  }else{ // bite: one cell only, capture regardless of hierarchy (explicit exception, like ho sacrifice)\n   const target=at(destination);\n   if(!game.armed||character!=='keuda'||!target||target.team===team||piece.id===game.crownHolder||chebCells(from,destination)!==1)return;\n   crownTaken=roleOf(target)==='king';",
    "  }else{ // bite: one cell only, capture regardless of hierarchy (explicit exception, like ho sacrifice)\n   const target=at(destination);\n   if(!game.armed||character!=='keuda'||!target||target.team===team||piece.id===game.crownHolder||chebCells(from,destination)!==1)return;\n   const evade=!game.evadeDeclined?evadeInfo(target):null; // gimyo evade: spend 2 leap charges, escape to an adjacent empty cell\n   if(evade){\n    const defenderHuman=game.mode!=='ai'||evade.gimyoTeam===0;\n    if(defenderHuman){ // pause and auto-display escape cells; tap a cell = evade, tap the piece / '회피 안 함' = decline\n     game.pendingEvade={attackerId:piece.id,targetId:target.id,destination,cells:evade.cells,gimyoTeam:evade.gimyoTeam};\n     game.notice='크다 물어뜯기! 초록 회피 칸을 누르면 도약 2회를 소모해 회피합니다. 내 말이나 회피 안 함을 누르면 격파당합니다.';\n     render();cue('✦ 회피 가능!',1500);setEvent(game.notice,'danger');playSound('skill');return;\n    }\n    if(shouldEvadeAI(target)){finishEvade(piece,target,pickEvadeCell(evade.cells,target));return}\n   }\n   crownTaken=roleOf(target)==='king';"
  ],
  [
    "  if(tr==='basic')score-=game.rounds<12?90:35;\n",
    "  if(tr==='basic')score-=game.rounds<12?90:35;\n  const evadeAware=evadeInfo(target); // B2: keuda AI avoids biting an evade-capable gimyo piece (bite would whiff)\n  if(evadeAware&&shouldEvadeAI(target))score-=500;\n"
  ],
  [
    "if(game.handoff||now<game.graceUntil)return;",
    "if(game.handoff||game.pendingEvade||now<game.graceUntil)return;"
  ],
  [
    "function queueAI(){\n if(aiId)clearTimeout(aiId);\n if(!game||game.phase!=='playing'||game.team===0||game.mode!=='ai')return;",
    "function queueAI(){\n if(aiId)clearTimeout(aiId);\n if(!game||game.phase!=='playing'||game.team===0||game.mode!=='ai'||game.pendingEvade)return;"
  ],
  [
    "Gimyo can double a pawn or knight move and jump over an enemy twice per game; a pawn still attacks only an adjacent square.",
    "Gimyo can leap over an adjacent enemy, capturing it, three times per game (the capture hierarchy applies). When Keuda’s bite targets a Gimyo piece and at least two leap charges remain, Gimyo may spend two charges to escape to an adjacent empty square; the bite is consumed and Keuda does not move. The vacant crown square is not a legal escape, and no blessing triggers on the escape square."
  ],
  [
    "Yi’s pawn swap and Ho’s queen sacrifice each work once per game.",
    "Yi can summon a pawn onto an empty home square twice per game; Ho’s queen sacrifice works once per game."
  ],
  [
    "キミョはポーンかナイトの移動を2倍にし、敵を飛び越える能力を2回使えます。ただしポーンの攻撃は隣接1マスのみです。",
    "キミョは隣接する敵を飛び越えて取る跳躍を3回使えます（相性に従います）。クダのかみつきがキミョの駒を狙ったとき、跳躍が2回以上残っていれば2回分を消費して隣接する空きマスへ回避できます。かみつきは消費され、クダは移動しません。空の王マスへは回避できず、回避先で加護は発動しません。"
  ],
  [
    "イー代理の位置交換、ホー社員のクイーン犠牲は各1回。",
    "イー代理は本陣の空きマスにポーンを2回召喚でき、ホー社員のクイーン犠牲は1回。"
  ],
  [
    "奇妙每局可使用2次能力，让兵或骑士移动距离翻倍并跳过敌人，但兵仍只能攻击相邻1格。",
    "奇妙每局可使用3次跳跃，越过相邻敌棋并将其吃掉（遵循克制关系）。当克达的撕咬以奇妙棋子为目标且跳跃次数剩余至少2次时，奇妙可消耗2次跳跃逃到相邻空格；撕咬被消耗，克达不移动。不能逃到空的王冠格，逃生格不触发祝福。"
  ],
  [
    "李代理的兵换位、虎职员的牺牲后能力各限1次。",
    "李代理每局可使用2次支援，在本阵空格召唤一个兵；虎职员的牺牲后能力限1次。"
  ],
  [
    "\nconst rules = {",
    "\nObject.assign(catalog, {\n '우다다 도약 · 3회':['Leap · Three times','跳躍 · 3回','跳跃 · 3次'],\n '지원 요청 · 2회':['Call support · Twice','支援要請 · 2回','支援请求 · 2次'],\n '우다다 도약 · 적 뛰어넘어 격파 · 3회':['Leap · Jump an enemy to capture · Three times','跳躍 · 敵を飛び越えて取る · 3回','跳跃 · 越过敌棋吃掉 · 3次'],\n '지원 요청 · 본진 폰 소환 · 2회':['Call support · Summon a home pawn · Twice','支援要請 · 本陣にポーン召喚 · 2回','支援请求 · 在本阵召唤兵 · 2次'],\n '회피':['Evade','回避','回避'],\n '회피 안 함':['Don’t evade','回避しない','不回避'],\n '회피 칸':['escape square','回避マス','逃生格'],\n '✦ 회피 · 도약 2회 소모':['✦ Evade · Spend 2 leaps','✦ 回避 · 跳躍2回消費','✦ 回避 · 消耗2次跳跃'],\n '크다 물어뜯기! 초록 회피 칸을 누르면 도약 2회를 소모해 회피합니다. 내 말이나 회피 안 함을 누르면 격파당합니다.':['Keuda is biting! Tap a green escape square to spend 2 leaps and evade. Tap your piece or Don’t evade to take the capture.','クダのかみつき！緑の回避マスを押すと跳躍2回を消費して回避します。自分の駒か「回避しない」を押すと取られます。','克达正在撕咬！点击绿色逃生格，消耗2次跳跃回避。点击自己的棋子或“不回避”则被吃掉。']\n});\nconst rules = {"
  ],
  [
    "</script></body></html>",
    "</script><script id=\"pb-floor-evade-20261217-js\">\n(() => {\n  if (window.__pbFloorEvade) return;\n  window.__pbFloorEvade = true;\n  const $id = (id) => document.getElementById(id);\n  const style = document.createElement('style');\n  style.id = 'pb-floor-evade-20261217-css';\n  style.textContent = '#board .cell.pb-evade-cell{box-shadow:inset 0 0 0 4px #0e9f6e,inset 0 0 0 7px #ffe184!important;cursor:pointer}'\n    + '#board .cell.pb-evade-cell .pb-evade-label{position:absolute;left:50%;bottom:1px;transform:translateX(-50%);z-index:7;background:#0e9f6e;color:#fff;font-size:10px;font-weight:900;line-height:1.2;padding:1px 4px;border-radius:999px;pointer-events:none;white-space:nowrap}'\n    + '#board .cell.pb-evade-target{box-shadow:inset 0 0 0 4px #e02424,inset 0 0 0 7px #ffe184!important;cursor:pointer}'\n    + '#pb-evade-decline{min-height:44px;padding:6px 12px;border-radius:999px;background:#fff;border:2px solid #e02424;color:#b91c1c;font-weight:900;flex:none;cursor:pointer}';\n  document.head.append(style);\n  let declineBtn = null;\n  const ensureDecline = () => {\n    const bar = $id('pb-ability-bar');\n    if (!bar) return null;\n    if (!declineBtn) {\n      declineBtn = document.createElement('button');\n      declineBtn.id = 'pb-evade-decline';\n      declineBtn.type = 'button';\n      declineBtn.textContent = '회피 안 함';\n      declineBtn.onclick = () => { try { resolveEvade(null); } catch {} };\n      bar.append(declineBtn);\n    }\n    return declineBtn;\n  };\n  const decorateEvade = () => {\n    let pending = null;\n    try { pending = typeof game !== 'undefined' && game ? game.pendingEvade : null; } catch {}\n    const btn = ensureDecline();\n    if (btn) btn.style.display = pending ? '' : 'none';\n    if (!pending) return;\n    const board = $id('board');\n    if (!board) return;\n    for (const i of pending.cells) {\n      const c = board.children[i];\n      if (!c) continue;\n      c.classList.add('pb-evade-cell');\n      const s = document.createElement('span');\n      s.className = 'pb-evade-label';\n      s.textContent = '회피';\n      c.append(s);\n      c.setAttribute('aria-label', (c.getAttribute('aria-label') || '') + ' 회피 칸');\n    }\n    const t = board.children[pending.destination];\n    if (t) t.classList.add('pb-evade-target');\n    const chip = $id('pb-ability-count');\n    if (chip) { chip.textContent = '✦ 회피 · 도약 2회 소모'; chip.classList.remove('spent'); }\n    const hint = $id('skillHint');\n    if (hint) hint.textContent = '크다 물어뜯기! 초록 회피 칸을 누르면 도약 2회를 소모해 회피합니다. 내 말이나 회피 안 함을 누르면 격파당합니다.';\n  };\n  try {\n    if (typeof render === 'function' && !render.__pbEvade) {\n      const orig = render;\n      const wrapped = function () { orig(); try { decorateEvade(); } catch {} };\n      wrapped.__pbEvade = true;\n      render = wrapped;\n    }\n  } catch {}\n  try {\n    if (typeof cellClick === 'function' && !cellClick.__pbEvade) {\n      const orig = cellClick;\n      const wrapped = function (i) {\n        try {\n          const p = typeof game !== 'undefined' && game ? game.pendingEvade : null;\n          if (p) {\n            if (p.cells.includes(i)) resolveEvade(i);\n            else if (i === p.destination) resolveEvade(null);\n            return; // any other tap is ignored while the evade choice is pending\n          }\n        } catch {}\n        orig(i);\n      };\n      wrapped.__pbEvade = true;\n      cellClick = wrapped;\n    }\n  } catch {}\n})();\n</script></body></html>"
  ]
];
  const GUIDE_FLOOR_PATCHES = [
  [
    "나이트 도약은 폰·나이트만 격파할 수 있습니다. 한 게임에 두 번 쓸 수 있습니다.",
    "나이트 도약은 폰·나이트만 격파할 수 있습니다. 한 게임에 세 번 쓸 수 있습니다. 크다의 물어뜯기가 기묘 말을 노릴 때는 도약이 두 번 이상 남아 있으면 도약 두 번을 소모해 인접한 빈칸으로 회피할 수 있습니다. 회피하면 물어뜯기는 소모되고 크다 말은 이동하지 않으며(헛물기), 빈 왕 칸으로는 회피할 수 없고 회피 칸에서 가호는 발동하지 않습니다."
  ],
  [
    "이 대리의 지원 요청은 본진 빈칸에 폰 1개를 소환하며 한 게임에 세 번 쓸 수 있습니다.",
    "이 대리의 지원 요청은 본진 빈칸에 폰 1개를 소환하며 한 게임에 두 번 쓸 수 있습니다."
  ],
  [
    "붙기만 하면 한 번은 확실한 격파가 됩니다.",
    "붙기만 하면 한 번은 확실한 격파가 됩니다. 다만 기묘 말은 도약이 두 번 이상 남아 있으면 인접 빈칸으로 회피할 수 있으니, 물기 전에 기묘의 도약 잔여를 확인하세요."
  ]
];
  const GUIDE_STRATEGY_PATCHES = [
  [
    "기묘의 우다다 도약은 한 게임에 두 번, 이 대리의 지원 요청은 세 번, 크다의 물어뜯기는 한 번, 호 사원의 제물 왕탈환은 한 번뿐입니다.",
    "기묘의 우다다 도약은 한 게임에 세 번, 이 대리의 지원 요청은 두 번, 크다의 물어뜯기는 한 번, 호 사원의 제물 왕탈환은 한 번뿐입니다. 크다의 물어뜯기가 기묘 말을 노리면 기묘는 도약 두 번을 소모해 인접한 빈칸으로 회피할 수 있어, 도약을 아껴 두는 것 자체가 방어 자원이 됩니다."
  ]
];
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    let pathname = "";
    try { pathname = new URL(request.url).pathname; } catch { return response; }
    const patches = (pathname === "/floor" || pathname === "/floor/") ? FLOOR_PATCHES
      : pathname === "/guide/floor" ? GUIDE_FLOOR_PATCHES
      : pathname === "/guide/strategy" ? GUIDE_STRATEGY_PATCHES : null;
    if (!patches) return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-floor-evade-20261217") || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    let html = before;
    for (const [needle, replacement] of patches) {
      const next = replaceOnce(html, needle, replacement);
      if (next === null) {
        return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
      }
      html = next;
    }
    html = html.replace("</head>", "<!-- pb-floor-evade-20261217 --></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-floor-evade", "20261217");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
