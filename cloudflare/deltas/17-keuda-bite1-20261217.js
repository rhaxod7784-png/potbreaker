// pb-keuda-bite1-20261217
// Jang instruction 2026-12-17 16:50 KST: '크다 1회로 바꾸고 시뮬 돌려봐'
// — Keuda's 물어뜯기 (bite) goes from 2 uses to 1 use. Rule otherwise
// unchanged: one cell only (8 directions incl. diagonal), capture
// pawn/knight/queen/crown holder/neutral crown ignoring hierarchy,
// crown transfers, Keuda pawn/knight only, auto-display + one-tap.
// Overlay delta on live #252 (05f70804..., bite x2): needle-checked text
// patches, path-scoped to /floor, /guide/floor, /guide/strategy. Any
// needle mismatch -> page served unchanged (no partial patch). AI
// heuristic unchanged (pawn-bite early penalty now conserves the single
// bite; only its comment wording is updated).
(() => {
  function replaceOnce(text, needle, replacement) {
    const first = text.indexOf(needle);
    if (first < 0 || text.indexOf(needle, first + needle.length) >= 0) return null;
    return text.slice(0, first) + replacement + text.slice(first + needle.length);
  }
  const FLOOR_PATCHES = [
    ["const ABILITY_LIMIT={gimyo:2,keuda:2,yi:3,ho:1};", "const ABILITY_LIMIT={gimyo:2,keuda:1,yi:3,ho:1};"],
    ["keuda:'물어뜯기 · 한 칸 격파 · 2회'", "keuda:'물어뜯기 · 한 칸 격파 · 1회'"],
    ["<small>물어뜯기 · 2회</small>", "<small>물어뜯기 · 1회</small>"],
    ["왕 보유 말과 퀸은 불가, 게임당 2회)", "왕 보유 말과 퀸은 불가, 게임당 1회)"],
    ["regardless of the capture hierarchy, twice per game; the crown holder", "regardless of the capture hierarchy, once per game; the crown holder"],
    ["を相性無視でかみついて取れる能力を2回使えます", "を相性無視でかみついて取れる能力を1回使えます"],
    ["克达每局可使用2次撕咬", "克达每局可使用1次撕咬"],
    ["'물어뜯기 · 2회':['Bite · Twice','かみつき · 2回','撕咬 · 2次']", "'물어뜯기 · 1회':['Bite · Once','かみつき · 1回','撕咬 · 1次']"],
    ["'물어뜯기 · 한 칸 격파 · 2회':['Bite · Capture one square away · Twice','かみつき · 1マス先を取る · 2回','撕咬 · 吃掉1格内敌棋 · 2次']", "'물어뜯기 · 한 칸 격파 · 1회':['Bite · Capture one square away · Once','かみつき · 1マス先を取る · 1回','撕咬 · 吃掉1格内敌棋 · 1次']"],
    ["so both bites are not spent on pawns early.", "so the single bite is not spent on a pawn early."],
  ];
  const GUIDE_FLOOR_PATCHES = [
    ["왕을 가진 말과 퀸은 쓸 수 없으며, 한 게임에 두 번 쓸 수 있습니다", "왕을 가진 말과 퀸은 쓸 수 없으며, 한 게임에 한 번 쓸 수 있습니다"],
    ["붙기만 하면 두 번까지 확실한 격파가 됩니다", "붙기만 하면 한 번은 확실한 격파가 됩니다"],
  ];
  const GUIDE_STRATEGY_PATCHES = [
    ["크다의 물어뜯기는 두 번,", "크다의 물어뜯기는 한 번,"],
    ["게임당 두 번)와 호의 제물 왕탈환은 예외입니다", "게임당 한 번)와 호의 제물 왕탈환은 예외입니다"],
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
    if (before.includes("pb-keuda-bite1-20261217") || !before.includes("</head>")) {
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
    html = html.replace("</head>", "<!-- pb-keuda-bite1-20261217 --></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-keuda-bite1", "20261217");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
