// pb-floor-capture-20261216
// Floor capture hierarchy enforcement + RE title screen fix (Jang 2026-12-16).
// Normal attackKind already encoded hierarchy; leap/push bypassed it.
// Leap now requires attackKind==='attack'; push displacement unrestricted,
// blocked capture requires attackKind==='attack'; ho sacrifice = explicit
// exception. Leap target clickable on enemy cell or landing cell, both ✦.
// RE title: 4:3 art was cover-cropped in tall portrait stage (title clipped)
// and visible start button offset from painted button (double button).
(() => {
  function replaceOnce(text, needle, replacement) {
    const first = text.indexOf(needle);
    if (first < 0 || text.indexOf(needle, first + needle.length) >= 0) return null;
    return text.slice(0, first) + replacement + text.slice(first + needle.length);
  }
  const FLOOR_PATCHES = [["  if(!mid||mid.team===piece.team||at(land))continue;\n  if(land===game.crownAt&&game.crownHolder!==null)continue;", "  if(!mid||mid.team===piece.team||at(land))continue;\n  if(attackKind(piece,mid)!=='attack')continue; // leap capture obeys hierarchy: pawn->pawn/queen/king, knight->pawn/knight, holder->knight/queen\n  if(land===game.crownAt&&game.crownHolder!==null)continue;"], ["  out.push({at:target.at,kind:'push',land:pathFree?land:-1});", "  if(pathFree||attackKind(piece,target)==='attack')out.push({at:target.at,kind:'push',land:pathFree?land:-1}); // displacement unrestricted; blocked capture obeys hierarchy"], ["   if(!mid||mid.team===team||at(destination))return;", "   if(!mid||mid.team===team||at(destination)||attackKind(piece,mid)!=='attack')return;"], ["   if(pathFree)target.at=land;\n   else{", "   if(pathFree)target.at=land;\n   else if(attackKind(piece,target)!=='attack')return;\n   else{"], [" const option=targets().find(o=>o.at===i);if(option)act(i,option.kind);\n}", " const option=targets().find(o=>o.at===i||o.kind==='leap'&&o.mid===i);if(option)act(option.at,option.kind);\n}"], ["targets().filter(o=>o.kind==='leap'||o.kind==='push'||o.kind==='revive'||ch==='ho'&&o.kind==='attack').forEach(o=>abilityOnly.add(o.at))", "targets().filter(o=>o.kind==='leap'||o.kind==='push'||o.kind==='revive'||ch==='ho'&&o.kind==='attack').forEach(o=>{abilityOnly.add(o.at);if(o.kind==='leap')abilityOnly.add(o.mid)})"], ["기묘: 적을 뛰어넘어 그 너머 빈칸으로 도약 격파", "기묘: 보라색 ✦ 적이나 그 너머 빈칸을 누르면 도약 격파 (폰은 폰·퀸·왕, 나이트는 폰·나이트만)"], ["보라색 ✦ 빈칸을 누르면 적을 뛰어넘어 격파", "보라색 ✦ 적 또는 그 너머 빈칸을 누르면 도약 격파 · 폰은 폰·퀸·왕, 나이트는 폰·나이트만 격파"], ["뛰어넘을 적과 그 너머 빈칸이 필요합니다.", "상성상 격파할 수 있는 인접한 적과 그 너머 빈칸이 필요합니다. 폰은 나이트를, 나이트는 퀸·왕을 격파할 수 없습니다."], ["보라색 ✦ 적을 누르면 2칸 밀어내고 전진 · 막히면 격파", "보라색 ✦ 적을 누르면 2칸 밀어내고 전진 · 막히면 상성상 가능한 경우만 격파 (폰은 나이트, 나이트는 퀸·왕 격파 불가)"], ["중앙 왕은 폰이 차지할 수 있고, 기묘의 우다다 도약(인접한 적을 뛰어넘어 그 너머 빈칸으로 이동하며 뛰어넘은 적을 격파, 왕 보유자·중앙 왕도 격파하면 차지, 게임당 2회), 크다의 몸통 박치기(인접한 적을 2칸 밀어내고 그 자리로 전진, 밀려날 길이 막히면 적을 격파하며 왕 보유자를 격파하면 차지, 왕 보유 말은 사용 불가, 게임당 3회)", "중앙 왕은 폰이 차지할 수 있고, 기묘의 우다다 도약(인접한 적을 뛰어넘어 그 너머 빈칸으로 이동하며 뛰어넘은 적을 격파하되 공격 상성을 따릅니다. 폰은 폰·퀸·왕을, 나이트는 폰·나이트만 격파할 수 있어 왕 탈환은 폰 도약으로만 가능합니다. 보라색 ✦ 적이나 그 너머 빈칸을 누르면 됩니다. 게임당 2회), 크다의 몸통 박치기(인접한 적을 2칸 밀어내고 그 자리로 전진합니다. 밀어내기는 상성과 무관하지만, 밀려날 길이 막혀 격파할 때는 상성을 따릅니다. 폰은 나이트를, 나이트는 퀸·왕을 격파할 수 없습니다. 왕 보유 말은 사용 불가, 게임당 3회)"]];
  const GUIDE_FLOOR_PATCHES = [["기묘의 우다다 도약은 인접한 적을 뛰어넘어 그 너머 빈칸으로 이동하며 뛰어넘은 적을 격파합니다. 왕 보유자나 중앙 왕을 뛰어넘어 격파하면 왕을 차지합니다. 한 게임에 두 번 쓸 수 있습니다. 크다 부장의 몸통 박치기는 인접한 적을 2칸 밀어내고 그 자리로 전진합니다. 밀려날 길이 막혀 있으면 적을 격파하며, 왕 보유자를 격파하면 왕을 차지합니다. 왕을 가진 말은 쓸 수 없고 한 게임에 세 번 쓸 수 있습니다.", "공격 상성이 핵심입니다. 폰은 폰·퀸·왕을 공격할 수 있지만 나이트는 공격할 수 없습니다. 나이트는 폰·나이트만 잡을 수 있고 퀸과 왕은 공격할 수 없습니다. 왕을 가진 말은 나이트·퀸을 잡을 수 있지만 폰은 공격할 수 없습니다. 퀸은 폰을 잡지 못하고, 왕을 나이트로, 나이트를 폰으로 강등시킵니다. 특수능력의 격파도 같은 상성을 따릅니다. 기묘의 우다다 도약은 인접한 적을 뛰어넘어 그 너머 빈칸으로 이동하며 뛰어넘은 적을 격파합니다. 보라색 ✦ 표시가 있는 적이나 그 너머 빈칸을 누르면 됩니다. 폰 도약은 폰·퀸·왕을 격파할 수 있어 왕 보유자나 중앙 왕을 뛰어넘으면 왕을 차지하지만, 나이트 도약은 폰·나이트만 격파할 수 있습니다. 한 게임에 두 번 쓸 수 있습니다. 크다 부장의 몸통 박치기는 인접한 적을 2칸 밀어내고 그 자리로 전진합니다. 밀어내기 자체는 상성과 무관하지만, 밀려날 길이 막혀 격파할 때는 상성을 따릅니다. 폰은 나이트를, 나이트는 퀸·왕을 격파할 수 없습니다. 왕을 가진 말은 쓸 수 없고 한 게임에 세 번 쓸 수 있습니다."]];
  const GUIDE_STRATEGY_PATCHES = [["기묘의 우다다 도약은 한 게임에 두 번, 크다의 몸통 박치기와 이 대리의 지원 요청은 세 번, 호 사원의 제물 왕탈환은 한 번뿐입니다.", "기묘의 우다다 도약은 한 게임에 두 번, 크다의 몸통 박치기와 이 대리의 지원 요청은 세 번, 호 사원의 제물 왕탈환은 한 번뿐입니다. 플로어 브레이커의 공격 상성도 기억하세요. 폰은 폰·퀸·왕을 공격하지만 나이트는 못 잡고, 나이트는 폰·나이트만 잡으며, 왕 보유자는 폰을 못 잡고, 퀸은 왕과 나이트를 강등시킵니다. 도약과 몸통 박치기의 격파도 같은 상성을 따릅니다."]];
  const CSS = "<style id=\"pb-floor-capture-20261216-css\">\n/* Shared stage module for all three games: identical stage box below nav.\n   RE .stage, Ginkgo .stage, Floor .wrap all use --pb-stage-w/h.\n   Text-bearing artwork uses contain (no clipping/over-zoom). */\n:root{--pb-stage-w:100vw;--pb-stage-h:calc(100dvh - var(--pb-nav-h,54px))}\n@media(max-width:700px){:root{--pb-stage-h:calc(100dvh - var(--pb-nav-h,98px))}}\n.viewport{width:var(--pb-stage-w)!important;height:var(--pb-stage-h)!important;min-height:0!important;position:relative!important;inset:auto!important;display:grid!important;place-items:center!important;overflow:hidden!important}\n.stage{width:var(--pb-stage-w)!important;height:var(--pb-stage-h)!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;position:relative!important;left:auto!important;top:auto!important;transform:none!important;margin:0!important;flex:0 0 auto!important}\n.wrap{width:var(--pb-stage-w)!important;height:var(--pb-stage-h)!important;max-width:none!important;margin:0!important;display:grid!important;place-items:center!important;overflow:hidden!important}\n.wrap .screen{width:min(100%,950px)!important;max-height:100%!important;overflow-y:auto!important}\n#title .title-illustration,.ending-art{object-fit:contain!important;object-position:center!important}\n.cover-frame{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;aspect-ratio:auto!important}\n.cover-image{width:100%!important;height:100%!important;object-fit:cover!important;object-position:center 50%!important}\n#title .home-start{position:absolute!important;left:50%!important;top:44%!important;width:max(42%,min(80%,340px))!important;height:max(48px,15%)!important;transform:translate(-50%,-50%)!important;z-index:30!important}\n#title .home-start:hover{transform:translate(-50%,-50%)!important}\nbody:has(#ginkgo-stage):has(#intro:not([hidden])) .viewport{height:var(--pb-stage-h)!important;overflow:hidden!important}\nbody:has(#ginkgo-stage):has(#intro:not([hidden])) .stage{width:var(--pb-stage-w)!important;height:var(--pb-stage-h)!important;max-height:none!important;max-width:none!important;aspect-ratio:auto!important;overflow:hidden!important}\nbody:has(#ginkgo-stage):has(#intro:not([hidden])) .container{position:relative!important;inset:auto!important;width:100%!important;height:100%!important;overflow:hidden!important}\nbody:has(#ginkgo-stage):has(#intro:not([hidden])) .intro-screen{position:relative!important;inset:auto!important;width:100%!important;height:100%!important;overflow-y:auto!important}\n@media (orientation:portrait) and (pointer:coarse){\n  body.is-playing .viewport{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;display:block!important}\n  body.is-playing .stage{position:absolute!important;left:50%!important;top:50%!important;width:min(100dvh,177.778vw)!important;height:min(100vw,56.25dvh)!important;max-width:none!important;max-height:none!important;transform:translate(-50%,-50%) rotate(90deg)!important;transform-origin:center center!important;margin:0!important}\n}\n</style>";
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    if (!response.headers.get("content-type")?.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-floor-capture-20261216")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const path = new URL(request.url).pathname;
    const patches = path === "/floor" ? FLOOR_PATCHES
      : path === "/guide/floor" ? GUIDE_FLOOR_PATCHES
      : path === "/guide/strategy" ? GUIDE_STRATEGY_PATCHES : null;
    let html = before;
    if (patches) {
      for (const [needle, replacement] of patches) {
        const next = replaceOnce(html, needle, replacement);
        if (next === null) {
          return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
        }
        html = next;
      }
    }
    if (html.includes("</head>")) html = html.replace("</head>", CSS + "</head>");
    if (html === before) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-floor-capture", "20261216");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
