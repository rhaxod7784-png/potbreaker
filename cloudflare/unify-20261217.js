// pb-unify-20261217
// Jang decision 2026-12-17: unify board-cell approach + fonts/button
// colours across RE/Ginkgo/Floor, and Floor abilities become
// auto-display + one-tap confirm (fixed ability dock removed).
// Overlay delta on live #249 (994a4e75...). Needle-checked, path-scoped.
// Rules/timing/scoring/hierarchy/ability counts/AI unchanged: Floor
// execution still goes through the existing cellClick/act path with
// game.armed set only for the executing tap.
(() => {
  const CSS = `
/* ===== unified UI font + CTA system (all pages) ===== */
:root{
 --pb-ui-font:system-ui,"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif;
 --pb-cta-bg:linear-gradient(180deg,#ffe57b 0%,#ffc63d 76%,#f2a92b 100%);
 --pb-cta-border:#583a22;--pb-cta-color:#302b31;
 --pb-cta-shadow:0 5px 0 #633f23,0 8px 14px #263c5360;
 --pb-sec-bg:#fffdf7;--pb-sec-border:#c2d8ee;--pb-sec-color:#273858;
 --pb-sec-shadow:0 4px 0 #90b4d1;
 --pb-press:cubic-bezier(.23,1,.32,1);
}
body,button,input,select,textarea{font-family:var(--pb-ui-font)!important}
#pb-site-nav,#pb-site-nav .pb-nav-item,.hud,.battle-bar,#crownStatus,#eventToast,#skillHint,.site-info-links a,.foot a,#pb-guide-nav a{font-family:var(--pb-ui-font)!important;font-variant-numeric:tabular-nums}
/* artwork titles keep their display faces */
.logo{font-family:'Nunito',system-ui,sans-serif!important}
#ginkgo-stage .cover-copy h1{font-family:"Gungsuh","궁서","궁서체","Nanum Myeongjo","Batang",serif!important}
/* primary CTA: one gold pill everywhere */
.cta:not(.secondary),#ginkgo-stage .action:not(.secondary),#storyBtn,#chooseBtn,#playBtn,#handoffBtn,#endAgain{
 background:var(--pb-cta-bg)!important;color:var(--pb-cta-color)!important;
 border:3px solid var(--pb-cta-border)!important;border-radius:999px!important;
 box-shadow:var(--pb-cta-shadow)!important;font-weight:1000!important;
 text-shadow:0 1px #fff8d8!important;font-family:var(--pb-ui-font)!important}
/* secondary: one white/blue pill everywhere */
.cta.secondary,#ginkgo-stage .action.secondary,.btn.alt,#introBack,#pickBack,#endChange,#handoffExit,#quitBtn,#soundBtn,.home-ranking,#ranks-from-home{
 background:var(--pb-sec-bg)!important;color:var(--pb-sec-color)!important;
 border:2px solid var(--pb-sec-border)!important;border-radius:999px!important;
 box-shadow:var(--pb-sec-shadow)!important;font-weight:900!important;
 text-shadow:none!important;font-family:var(--pb-ui-font)!important}
#restartBtn{background:var(--pb-sec-bg)!important;color:var(--pb-sec-color)!important;border:2px solid var(--pb-sec-border)!important;border-radius:999px!important;box-shadow:var(--pb-sec-shadow)!important;font-weight:900!important;font-family:var(--pb-ui-font)!important}
#play .side .control{align-items:center!important}
#turnCue{top:8px!important;transform:translateX(-50%)!important;font-size:clamp(13px,2vw,18px)!important;padding:7px 12px!important;max-width:94%!important;white-space:normal!important;text-align:center!important}
/* press feedback: scale(.97), <=300ms, strong ease-out */
.cta,#ginkgo-stage .action,.btn,#pb-site-nav .pb-nav-item,.home-ranking,.site-info-links a,.choice,#intro .difficulty-picker button,#ginkgo-stage .difficulties label{
 transition:transform .12s var(--pb-press),filter .12s var(--pb-press)!important}
.cta:active,#ginkgo-stage .action:active,.btn:active,#pb-site-nav .pb-nav-item:active,.home-ranking:active,.site-info-links a:active,.choice:active,#intro .difficulty-picker button:active{
 transform:scale(.97)!important}
#ginkgo-stage #open-intro:active{transform:translate(-50%,-50%) scale(.97)!important}
@media (hover:hover) and (pointer:fine){
 .cta:hover,#ginkgo-stage .action:hover,.btn:hover{filter:brightness(1.05)!important}
}
@media (prefers-reduced-motion:reduce){
 .cta,#ginkgo-stage .action,.btn,#pb-site-nav .pb-nav-item,.home-ranking,.site-info-links a,.choice{transition:none!important}
 .cta:active,#ginkgo-stage .action:active,.btn:active,.choice:active{transform:none!important}
 #ginkgo-stage #open-intro:active{transform:translate(-50%,-50%)!important}
 #board .cell{transition:none!important}
}
/* ===== board cells: one design language (Ginkgo + Floor) ===== */
#board .cell{touch-action:manipulation;-webkit-user-select:none;user-select:none}
#board .cell.pb-pressed{transform:scale(.94)!important;box-shadow:inset 0 0 0 3px #f5a623!important}
#board .cell:focus-visible{outline:3px solid #f5a623!important;outline-offset:-3px!important}
#board .cell.ability-target,#board .cell.pb-ability-auto{
 box-shadow:inset 0 0 0 3px #7c3aed,inset 0 0 0 6px #ffe184!important;cursor:pointer!important}
#board .cell.pb-ability-land{outline:3px dashed #7c3aed!important;outline-offset:-3px!important}
#board .cell.pb-ability-ready{box-shadow:inset 0 0 0 2px #7c3aed!important}
#board .cell.pb-sacrifice{box-shadow:inset 0 0 0 3px #c0392b,inset 0 0 0 6px #ffd9d2!important}
#board .cell.pb-sacrifice:after{content:'♕ 희생'!important;position:absolute!important;right:1px!important;bottom:1px!important;z-index:6!important;background:#c0392b!important;color:#fff!important;font-size:10px!important;font-weight:950!important;line-height:1.3!important;padding:1px 4px!important;border-radius:4px!important;white-space:nowrap!important}

/* ===== Ginkgo board: maximise area, shrink chrome ===== */
#ginkgo-stage #play:not([hidden]){padding:8px 4px!important;gap:6px!important}
#ginkgo-stage .hud{width:min(100%,calc((var(--pb-frame-h) - 66px)*13/7))!important;height:44px!important;min-height:44px!important}
#ginkgo-stage .board-wrap{width:min(100%,calc((var(--pb-frame-h) - 66px)*13/7))!important;max-height:calc(100% - 58px)!important;padding:3px!important;border-width:2px!important;border-radius:14px!important;position:relative!important}
#ginkgo-stage #board{gap:1px!important}
#ginkgo-stage #board .cell{border-radius:6px!important;transition:transform .1s var(--pb-press)!important}
#ginkgo-stage #board .cell:active{transform:scale(.94)!important;box-shadow:inset 0 0 0 3px #f5a623!important}

/* ===== Floor board: maximise area, shrink chrome, dock removed ===== */
#abilityBtn{display:none!important}
#play{padding:8px 10px!important}
#play>h2{display:none!important}
#play .battle-bar{height:32px!important;min-height:32px!important;margin:0 0 6px!important}
#play .arena{gap:4px!important}
#play .goal-rank{padding:3px 8px!important}
#crownStatus{min-height:30px!important;padding:3px 10px!important}
#play .board-box{padding:3px!important;border-width:2px!important;position:relative!important}
#play .board-legend{display:none!important}
#eventToast{min-height:28px!important;padding:4px 10px!important}
#board .cell{border-radius:4px!important;transition:transform .1s var(--pb-press),filter .14s!important}
#board .cell:not(:disabled):active{transform:scale(.94)!important;box-shadow:inset 0 0 0 3px #f5a623!important}
#board .cell.selected{box-shadow:inset 0 0 0 3px #f5a623,0 0 9px #f5a62388!important}
/* compact ability count + hint bar, in flow below the board */
#pb-ability-bar{display:flex!important;align-items:center!important;gap:8px!important;width:min(100%,calc(var(--pb-floor-board) + 10px))!important;box-sizing:border-box!important;margin:0!important;padding:4px 10px!important;background:#fffdf5!important;border:2px solid #7c3aed!important;border-radius:12px!important;color:#3b2a63!important;font-size:12.5px!important;line-height:1.3!important}
#pb-ability-count{flex:0 0 auto!important;font-weight:1000!important;white-space:nowrap!important;background:#7c3aed!important;color:#fff!important;border-radius:999px!important;padding:2px 9px!important;font-variant-numeric:tabular-nums!important}
#pb-ability-count.spent{background:#9a93ad!important}
#play #skillHint{position:static!important;transform:none!important;width:auto!important;max-height:none!important;overflow:visible!important;flex:1 1 auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:#3b2a63!important;font-size:12.5px!important;font-weight:800!important;line-height:1.3!important;text-align:left!important}
@media (min-width:701px){
 #play{--pb-floor-board:min(560px,calc(var(--pb-frame-h) - 200px),calc(var(--pb-frame-w) - 340px))!important}
 #play .goal-rank{display:none!important}
}
@media (max-width:700px){
 #play{--pb-floor-board:min(600px,calc(100vw - 14px),calc(var(--pb-frame-h) - 300px))!important;padding:6px 2px calc(6px + env(safe-area-inset-bottom,0px))!important}
 #play .side{margin-top:6px!important}
 #play .hud{padding:6px 8px!important}
 #pb-ability-bar{font-size:12px!important;padding:4px 8px!important}
 #play #skillHint{font-size:12px!important}
}
@media (max-height:520px){
 #play{--pb-floor-board:min(600px,92vw,calc(var(--pb-frame-h) - 100px))!important;padding:6px 8px!important}
 #pb-ability-bar{display:none!important}
}
`;
  const GINKGO_JS = `
(() => {
  const wrap = document.querySelector('#ginkgo-stage .board-wrap');
  const board = document.getElementById('board');
  if (!wrap || !board || wrap.dataset.pbUnify) return;
  wrap.dataset.pbUnify = '1';
  let pressed = null;
  const nearest = (x, y) => {
    const r = board.getBoundingClientRect();
    const col = Math.min(12, Math.max(0, Math.floor((x - r.left) / (r.width / 13))));
    const row = Math.min(6, Math.max(0, Math.floor((y - r.top) / (r.height / 7))));
    return board.children[row * 13 + col];
  };
  wrap.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest ? e.target.closest('.cell') : null;
    const t = cell || nearest(e.clientX, e.clientY);
    if (t) { pressed = t; t.classList.add('pb-pressed'); }
  }, true);
  const clear = () => { if (pressed) pressed.classList.remove('pb-pressed'); pressed = null; };
  wrap.addEventListener('pointerup', clear, true);
  wrap.addEventListener('pointercancel', clear, true);
  wrap.addEventListener('pointerleave', clear, true);
  wrap.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.cell')) return;
    const r = board.getBoundingClientRect(); const m = 14;
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
    const t = nearest(e.clientX, e.clientY);
    if (t && !t.disabled) t.click();
  });
})();
`;
  const FLOOR_JS = `
(() => {
  if (window.__pbUnifyFloor) return;
  window.__pbUnifyFloor = true;
  const $id = (id) => document.getElementById(id);
  /* --- compact count + hint bar in flow below the board --- */
  const arena = $id('arena') || document.querySelector('#play .arena');
  const boardBox = document.querySelector('#play .board-box');
  const hint = $id('skillHint');
  let bar = $id('pb-ability-bar');
  if (arena && boardBox && hint && !bar) {
    bar = document.createElement('div');
    bar.id = 'pb-ability-bar';
    const chip = document.createElement('span');
    chip.id = 'pb-ability-count';
    chip.textContent = '✦ 능력';
    bar.append(chip);
    boardBox.after(bar);
    bar.append(hint);
  }
  const NAMES = { gimyo: '우다다 도약', keuda: '몸통 박치기', yi: '지원 요청', ho: '제물 왕탈환' };
  const humanTurn = () => {
    try {
      return typeof game !== 'undefined' && game && game.phase === 'playing' &&
        !game.comboRemaining && !(game.mode === 'ai' && game.team !== 0);
    } catch { return false; }
  };
  const abilityOptions = (piece) => {
    if (!piece || !humanTurn() || skillSpent(game.team)) return [];
    const ch = game.characters[game.team];
    if (ch === 'gimyo') return leapOptions(piece);
    if (ch === 'keuda') return pushOptions(piece);
    if (ch === 'yi') { const c = reviveCell(game.team); return c === undefined ? [] : [{ at: c, kind: 'revive' }]; }
    if (ch === 'ho') {
      if (piece.role !== 'special') return [];
      return legalOptions(piece, true).filter((o) => o.kind === 'attack' && roleOf(at(o.at)) === 'king');
    }
    return [];
  };
  const decorate = () => {
    const chip = $id('pb-ability-count');
    const hintEl = $id('skillHint');
    if (!chip || typeof game === 'undefined' || !game) return;
    const ch = game.characters[game.team];
    const left = skillLeft(game.team);
    chip.textContent = left > 0 ? '✦ ' + NAMES[ch] + ' · ' + left + '회' : '✦ 능력 모두 사용';
    chip.classList.toggle('spent', left <= 0);
    if (!humanTurn()) {
      if (hintEl) hintEl.textContent = game.phase === 'playing' ? '상대 차례입니다.' : '';
      return;
    }
    const board = $id('board');
    if (!board) return;
    const cells = board.children;
    const mark = (i, cls) => { if (cells[i]) cells[i].classList.add(cls); };
    let readyText = '';
    if (left > 0) {
      if (ch === 'yi') {
        const c = reviveCell(game.team);
        if (c !== undefined) {
          mark(c, 'ability-target'); mark(c, 'pb-ability-auto');
          readyText = '✦ 본진 칸을 누르면 폰 소환 · 다른 칸은 일반 이동';
        }
      } else {
        const mine = active(game.team);
        for (const p of mine) if (abilityOptions(p).length) mark(p.at, 'pb-ability-ready');
        const piece = game.pieces.find((p) => p.id === game.selected);
        const opts = piece ? abilityOptions(piece) : [];
        for (const o of opts) {
          mark(o.at, 'ability-target'); mark(o.at, 'pb-ability-auto');
          if (o.kind === 'leap' && o.mid !== undefined) { mark(o.mid, 'ability-target'); mark(o.mid, 'pb-ability-auto'); }
          if (o.kind === 'push' && o.land !== undefined && o.land >= 0) mark(o.land, 'pb-ability-land');
        }
        if (ch === 'ho' && opts.length) {
          const queen = active(game.team).find((p) => p.role === 'queen');
          if (queen) mark(queen.at, 'pb-sacrifice');
          readyText = '✦ 왕을 누르면 퀸을 희생하고 차지합니다 · 다른 칸은 일반 이동';
        } else if (opts.length) {
          readyText = ch === 'gimyo'
            ? '✦ 보라색 적/너머 칸을 누르면 도약 격파 · 다른 칸은 일반 이동'
            : '✦ 보라색 적을 누르면 2칸 밀어내고 전진 · 다른 칸은 일반 이동';
        } else if (mine.some((p) => abilityOptions(p).length)) {
          readyText = '✦ 보라색 테두리 말을 선택하면 능력 칸이 자동으로 나타납니다';
        }
      }
    }
    if (hintEl) {
      hintEl.textContent = left <= 0 ? '능력을 모두 사용했습니다.'
        : readyText || '내 말을 선택하세요.';
    }
  };
  /* wrap render: auto-display after every upstream render */
  try {
    if (typeof render === 'function' && !render.__pbUnify) {
      const origRender = render;
      const wrapped = function () { origRender(); try { decorate(); } catch {} };
      wrapped.__pbUnify = true;
      render = wrapped;
    }
  } catch {}
  /* wrap cellClick: one tap on a highlighted cell executes through the
     existing armed/act path; any other tap is a normal move/cancel. */
  try {
    if (typeof cellClick === 'function' && !cellClick.__pbUnify) {
      const origCellClick = cellClick;
      const wrappedClick = function (i) {
        try {
          if (humanTurn() && !skillSpent(game.team)) {
            const ch = game.characters[game.team];
            if (ch === 'yi') {
              const c = reviveCell(game.team);
              if (c !== undefined && i === c && !at(i)) {
                if (game.selected === null) {
                  const first = active(game.team)[0];
                  if (first) game.selected = first.id;
                }
                if (game.selected !== null) { game.armed = true; act(c, 'revive'); return; }
              }
            }
            const piece = game.pieces.find((p) => p.id === game.selected);
            if (piece) {
              const hit = abilityOptions(piece).find((o) => o.at === i || (o.kind === 'leap' && o.mid === i));
              if (hit) { game.armed = true; origCellClick(i); return; }
            }
          }
          if (humanTurn()) game.armed = false;
        } catch { try { game.armed = false; } catch {} }
        origCellClick(i);
      };
      wrappedClick.__pbUnify = true;
      cellClick = wrappedClick;
    }
  } catch {}
  /* forgiving tap: gaps/margin snap to the nearest cell */
  const board = $id('board');
  if (boardBox && board && !boardBox.dataset.pbUnify) {
    boardBox.dataset.pbUnify = '1';
    let pressed = null;
    const nearest = (x, y) => {
      const r = board.getBoundingClientRect();
      const col = Math.min(10, Math.max(0, Math.floor((x - r.left) / (r.width / 11))));
      const row = Math.min(10, Math.max(0, Math.floor((y - r.top) / (r.height / 11))));
      return board.children[row * 11 + col];
    };
    boardBox.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest ? e.target.closest('.cell') : null;
      const t = cell || nearest(e.clientX, e.clientY);
      if (t) { pressed = t; t.classList.add('pb-pressed'); }
    }, true);
    const clear = () => { if (pressed) pressed.classList.remove('pb-pressed'); pressed = null; };
    boardBox.addEventListener('pointerup', clear, true);
    boardBox.addEventListener('pointercancel', clear, true);
    boardBox.addEventListener('pointerleave', clear, true);
    boardBox.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('.cell')) return;
      const r = board.getBoundingClientRect(); const m = 14;
      if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
      const t = nearest(e.clientX, e.clientY);
      if (t && !t.disabled) t.click();
    });
  }
})();
`;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    let pathname = "";
    try { pathname = new URL(request.url).pathname; } catch { return response; }
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-unify-20261217") || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    let text = before.replace("</head>", "<style id=\"pb-unify-20261217-css\">\n" + CSS + "\n</style></head>");
    if (/^\/ginkgo(\/|$)/.test(pathname) && before.includes('id="ginkgo-stage"') && text.includes("</body>")) {
      text = text.replace("</body>", "<script id=\"pb-unify-20261217-ginkgo-js\">" + GINKGO_JS + "</script></body>");
    } else if ((pathname === "/floor" || pathname === "/floor/") && before.includes('id="abilityBtn"') && text.includes("</body>")) {
      text = text.replace("</body>", "<script id=\"pb-unify-20261217-floor-js\">" + FLOOR_JS + "</script></body>");
    }
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-unify", "20261217");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
