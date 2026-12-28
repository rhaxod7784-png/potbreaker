// pb-leap-fix-20261217
// Jang bug report 2026-12-17 18:08 KST on live #254: '기묘 우다다를 왜
// 갑자기 실행함? 난 한칸이동인데 2칸 이동해서 죽음'.
// Root cause: auto-display one-tap (unify overlay) treated a tap on the
// adjacent enemy (leap 'mid' cell) as a leap. That cell is ALWAYS also a
// legal one-cell normal capture (leap capture obeys the hierarchy), so a
// normal-capture intent silently became a 2-cell leap + charge spent.
// Same ambiguity audited for the other abilities:
// - Keuda bite: target is an adjacent enemy; when a normal capture is
//   already legal the tap spent the bite charge for the same outcome.
// - Yi summon: the home cell can also be the selected piece's normal
//   move destination; the tap summoned instead of moving.
// - Ho sacrifice: king cell is never a legal normal destination for the
//   knight (hierarchy), so it was already unambiguous; kept as-is.
// Fix (normal intent always wins; abilities only on unambiguous taps):
// - Gimyo leap: ONLY the landing cell beyond the enemy (labelled 도약,
//   purple ring) triggers leap. Enemy cell tap = one-cell normal capture.
//   Landing is never a normal destination (pawn range 1; knight ray is
//   blocked by the enemy), so it is unambiguous.
// - Keuda bite: only hierarchy-blocked enemies (labelled 물기, purple)
//   trigger bite. Normally-capturable enemy tap = normal capture, bite
//   charge kept. Bite loses nothing: its value is exactly the blocked
//   captures (pawn->knight, knight->queen/king).
// - Yi summon: if the summon cell is the selected piece's normal move
//   destination, the tap moves normally; otherwise it summons.
// Evade-no-trigger root cause (Jang 18:11 KST): the AI-vs-AI sim B2
// suppression (keuda AI -500 score for biting an evade-capable gimyo
// knight/queen/king) also applied against the HUMAN gimyo, so AI keuda
// almost never bit those pieces and the evade choice UI never appeared
// in real play; auto-leap charge drain could also drop charges below
// the 2 needed. Fix: -500 suppression only vs AI gimyo (sim balance
// unchanged); vs human the bite happens and the pause/choice UI MUST
// appear before it resolves (act() pendingEvade path, verified through
// the real queueAI path). Hint now states evade readiness explicitly
// (charges >=2: choice window on bite, normal captures do not trigger;
// charges ==1: evade unavailable, needs 2).
// - Display: ability highlight/labels only on unambiguous ability cells;
//   hints rewritten to state the rule. Hierarchy/AI/counts unchanged.
// Overlay delta on live #254 (551293bd...): needle-checked text patches,
// path-scoped to /floor, /guide/floor, /guide/strategy. Any needle
// mismatch -> original page served unchanged (no partial patch).
(() => {
  function replaceOnce(text, needle, replacement) {
    const first = text.indexOf(needle);
    if (first < 0 || text.indexOf(needle, first + needle.length) >= 0) return null;
    return text.slice(0, first) + replacement + text.slice(first + needle.length);
  }
  const LABEL_JS = `
(() => {
  if (window.__pbLeapFix) return;
  window.__pbLeapFix = true;
  const style = document.createElement('style');
  style.id = 'pb-leap-fix-20261217-css';
  style.textContent = '#board .cell.pb-leap-land{box-shadow:inset 0 0 0 3px #7c3aed,inset 0 0 0 6px #ffe184!important;cursor:pointer}'
    + '#board .cell .pb-leap-label,#board .cell .pb-bite-label{position:absolute;left:50%;bottom:1px;transform:translateX(-50%);z-index:7;background:#7c3aed;color:#fff;font-size:10px;font-weight:900;line-height:1.2;padding:1px 4px;border-radius:999px;pointer-events:none;white-space:nowrap}';
  document.head.append(style);
  const decorateLabels = () => {
    try {
      if (typeof game === 'undefined' || !game || game.phase !== 'playing') return;
      if (game.mode === 'ai' && game.team !== 0) return;
      const ch = game.characters[game.team];
      if (ch === 'gimyo' && !game.pendingEvade) {
        const hintEl = document.getElementById('skillHint');
        const left = skillLeft(game.team);
        const note = left >= 2 ? ' · 회피 가능: 물어뜯기 당하면 도약 2회로 회피 선택창이 뜹니다 (일반 격파에는 발동 안 함)'
          : left === 1 ? ' · 회피 불가: 도약 2회가 필요한데 1회만 남았습니다' : '';
        if (hintEl && note && !hintEl.textContent.includes('회피 가능:') && !hintEl.textContent.includes('회피 불가:'))
          hintEl.textContent += note;
      }
      if (game.selected === null || skillSpent(game.team)) return;
      if (ch !== 'gimyo' && ch !== 'keuda') return;
      const piece = game.pieces.find((p) => p.id === game.selected);
      const board = document.getElementById('board');
      if (!piece || !board) return;
      const normal = new Set(legalOptions(piece).map((o) => o.at));
      const opts = (ch === 'gimyo' ? leapOptions(piece) : biteOptions(piece))
        .filter((o) => !normal.has(o.at));
      for (const o of opts) {
        const c = board.children[o.at];
        if (!c) continue;
        if (ch === 'gimyo') c.classList.add('pb-leap-land');
        const s = document.createElement('span');
        s.className = ch === 'gimyo' ? 'pb-leap-label' : 'pb-bite-label';
        s.textContent = ch === 'gimyo' ? '도약' : '물기';
        c.append(s);
      }
    } catch {}
  };
  try {
    if (typeof render === 'function' && !render.__pbLeapFix) {
      const orig = render;
      const wrapped = function () { orig(); decorateLabels(); };
      wrapped.__pbLeapFix = true;
      render = wrapped;
    }
  } catch {}
})();
`;
  const FLOOR_PATCHES = [
  [
    "const hit = abilityOptions(piece).find((o) => o.at === i || (o.kind === 'leap' && o.mid === i));",
    "const hit = legalOptions(piece).some((o) => o.at === i) ? null : abilityOptions(piece).find((o) => o.at === i); // pb-leap-fix: normal one-cell intent always wins; leap only via the landing cell"
  ],
  [
    "if (c !== undefined && i === c && !at(i)) {",
    "if (c !== undefined && i === c && !at(i) && !(() => { const sp = game.pieces.find((p) => p.id === game.selected); return !!sp && legalOptions(sp).some((o) => o.at === c); })()) { // pb-leap-fix: summon cell that is also a normal move destination moves normally"
  ],
  [
    "const opts = piece ? abilityOptions(piece) : [];",
    "const optsAll = piece ? abilityOptions(piece) : []; const normalCells = piece ? new Set(legalOptions(piece).map((o) => o.at)) : new Set(); const opts = optsAll.filter((o) => !normalCells.has(o.at)); // pb-leap-fix: highlight only unambiguous ability cells"
  ],
  [
    "          if (o.kind === 'leap' && o.mid !== undefined) { mark(o.mid, 'ability-target'); mark(o.mid, 'pb-ability-auto'); }\n",
    ""
  ],
  [
    "for (const p of mine) if (abilityOptions(p).length) mark(p.at, 'pb-ability-ready');",
    "for (const p of mine) { const nc = new Set(legalOptions(p).map((o) => o.at)); if (abilityOptions(p).some((o) => !nc.has(o.at))) mark(p.at, 'pb-ability-ready'); }"
  ],
  [
    "} else if (mine.some((p) => abilityOptions(p).length)) {",
    "} else if (optsAll.length) { readyText = '한 칸 격파는 일반 공격으로 됩니다 · 능력 횟수는 아껴집니다'; } else if (mine.some((p) => abilityOptions(p).length)) {"
  ],
  [
    "? '✦ 보라색 적/너머 칸을 누르면 도약 격파 · 크다 물어뜯기는 도약 2회 소모해 회피 · 다른 칸은 일반 이동'",
    "? '✦ 보라색 너머 칸(도약)을 누르면 도약 격파 · 적 칸은 한 칸 일반 격파'"
  ],
  [
    ": '✦ 보라색 한 칸 안의 적을 누르면 상성 없이 물어뜯어 격파 (기묘는 회피 가능) · 다른 칸은 일반 이동';",
    ": '✦ 보라색 적(상성으로 못 잡는 적)을 누르면 물어뜯기 격파 · 일반 격파 가능한 적은 일반 공격';"
  ],
  [
    "        const c = reviveCell(game.team);\n        if (c !== undefined) {\n          mark(c, 'ability-target'); mark(c, 'pb-ability-auto');\n          readyText = '✦ 본진 칸을 누르면 폰 소환 · 다른 칸은 일반 이동';",
    "        const c = reviveCell(game.team);\n        if (c !== undefined) {\n          const sp = game.pieces.find((p) => p.id === game.selected);\n          if (!(sp && legalOptions(sp).some((o) => o.at === c))) { mark(c, 'ability-target'); mark(c, 'pb-ability-auto'); }\n          readyText = '✦ 본진 칸을 누르면 폰 소환 · 선택한 말의 이동 칸이면 일반 이동이 우선';"
  ],
  [
    "const option=targets().find(o=>o.at===i||o.kind==='leap'&&o.mid===i);if(option)act(option.at,option.kind);",
    "const option=targets().find(o=>o.at===i);if(option)act(option.at,option.kind);"
  ],
  [
    "forEach(o=>{abilityOnly.add(o.at);if(o.kind==='leap')abilityOnly.add(o.mid)})",
    "forEach(o=>{abilityOnly.add(o.at)})"
  ],
  [
    "기묘: 보라색 ✦ 적이나 그 너머 빈칸을 누르면 도약 격파",
    "기묘: 보라색 ✦ 너머 빈칸(도약)을 누르면 도약 격파 · 적 칸은 한 칸 일반 격파"
  ],
  [
    "보라색 ✦ 적 또는 그 너머 빈칸을 누르면 도약 격파",
    "보라색 ✦ 너머 빈칸(도약)을 누르면 도약 격파 · 적 칸은 한 칸 일반 격파"
  ],
  [
    "보라색 ✦ 적이나 그 너머 빈칸을 누르면 됩니다.",
    "도약은 보라색 ✦ 너머 빈칸(도약 표시)을 눌러야 발동하고, 적 칸을 누르면 한 칸 일반 격파가 됩니다."
  ],
  [
    "'회피':['Evade','回避','回避'],",
    "'도약':['Leap','跳躍','跳跃'],'물기':['Bite','かみつき','撕咬'],'회피':['Evade','回避','回避'],"
  ],
  [
    "if(evadeAware&&shouldEvadeAI(target))score-=500;",
    "if(evadeAware&&shouldEvadeAI(target)&&!(game.mode==='ai'&&evadeAware.gimyoTeam===0))score-=500; // pb-leap-fix: vs human gimyo the bite must happen so the evade choice UI appears; -500 suppression is AI-vs-AI only"
  ],
  [
    "회피하면 물어뜯기는 소모되고 크다 말은 이동하지 않으며(헛물기)",
    "회피는 물어뜯기에만 발동하고 일반 격파에는 발동하지 않으며, 회피하면 물어뜯기는 소모되고 크다 말은 이동하지 않습니다(헛물기)"
  ]
  ];
  const GUIDE_FLOOR_PATCHES = [
  [
    "보라색 ✦ 표시가 있는 적이나 그 너머 빈칸을 누르면 됩니다.",
    "도약은 보라색 ✦ 너머 빈칸(도약 표시)을 눌러야 발동하고, 적 칸을 누르면 한 칸 일반 격파가 됩니다."
  ],
  [
    "한 게임에 한 번 쓸 수 있습니다. 이 대리의 지원 요청은",
    "한 게임에 한 번 쓸 수 있습니다. 일반 격파가 가능한 적을 누르면 물어뜯기를 쓰지 않고 일반 공격이 되며, 물어뜯기는 상성으로 잡을 수 없는 적에게만 발동합니다. 이 대리의 지원 요청은"
  ],
  [
    "회피하면 물어뜯기는 소모되고 크다 말은 이동하지 않으며(헛물기)",
    "회피는 물어뜯기에만 발동하고 일반 격파에는 발동하지 않으며, 회피하면 물어뜯기는 소모되고 크다 말은 이동하지 않습니다(헛물기)"
  ]
  ];
  const GUIDE_STRATEGY_PATCHES = [
  [
    "도약의 격파도 같은 상성을 따르지만,",
    "도약은 적 너머 칸을 눌러야 발동하고 적 칸을 누르면 한 칸 일반 격파가 되며, 도약의 격파도 같은 상성을 따르지만,"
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
    if (before.includes("pb-leap-fix-20261217") || !before.includes("</head>")) {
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
    html = html.replace("</head>", "<!-- pb-leap-fix-20261217 --></head>");
    if (patches === FLOOR_PATCHES && html.includes("</body>")) {
      html = html.replace("</body>", "<script id=\"pb-leap-fix-20261217-js\">" + LABEL_JS + "</script></body>");
    }
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-leap-fix", "20261217");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
