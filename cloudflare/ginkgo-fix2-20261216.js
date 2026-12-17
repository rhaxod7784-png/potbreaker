// pb-ginkgo-fix2-20261216
// Ginkgo-only fix overlay on live #248 (unified frame). Scoped to /ginkgo*
// HTML only; needle-checked (marker absent + #ginkgo-stage + </head> +
// </body>), otherwise the upstream response is returned untouched.
// Fixes: intro fits unified frame (no natural-height jump), title start
// centred clamp(240px,42%,340px)x56-64, ranking bottom-left clear of info
// links, play board never rotated and cells ~square (13x7) in portrait,
// end/rankings centred panel max-560 with >=120x48 buttons and one
// background, and #retry actually restarts via the existing #begin flow
// (same difficulty radio, same start API/local engine; rules untouched).
(() => {
  const CSS = `
/* ---- frame: reassert unified frame in every state, kill rotation ---- */
body:has(#ginkgo-stage) .viewport{width:100vw!important;height:var(--pb-avail-h)!important;min-height:0!important;position:relative!important;inset:auto!important;top:auto!important;display:block!important;overflow:hidden!important;background:#263452!important}
body:has(#ginkgo-stage) #ginkgo-stage.stage,body.is-playing #ginkgo-stage.stage,body.is-ginkgo-subview #ginkgo-stage.stage{width:var(--pb-frame-w)!important;height:var(--pb-frame-h)!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;aspect-ratio:auto!important;position:relative!important;left:auto!important;top:auto!important;right:auto!important;transform:none!important;transform-origin:center!important;margin:0 auto!important;overflow:hidden!important;background:#263452!important;border-radius:0!important}
#ginkgo-stage .container{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;padding:0!important;overflow:hidden!important}
#ginkgo-stage #home,#ginkgo-stage #intro,#ginkgo-stage #play{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;margin:0!important;overflow:hidden!important}
#ginkgo-stage .topbar{position:absolute!important;top:10px!important;right:12px!important;left:auto!important;width:auto!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;z-index:70!important}
#ginkgo-stage #language{position:static!important;height:40px!important;min-height:40px!important;max-width:112px!important;padding:4px 24px 4px 12px!important;border-radius:999px!important}
body.is-playing #ginkgo-stage .topbar{display:none!important}

/* ---- title ---- */
#ginkgo-stage #home[hidden],#ginkgo-stage #intro[hidden],#ginkgo-stage #play[hidden],#ginkgo-stage #end[hidden],#ginkgo-stage #rankings[hidden]{display:none!important}
#ginkgo-stage #home:not([hidden]){display:block!important;background:#263452!important}
#ginkgo-stage .cover-frame{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
#ginkgo-stage .cover-image{width:100%!important;height:100%!important;object-fit:cover!important;object-position:center 50%!important;display:block!important}
#ginkgo-stage .cover-actions{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;display:block!important;pointer-events:none!important}
#ginkgo-stage .cover-copy{position:absolute!important;left:6%!important;right:6%!important;top:6%!important;text-align:center!important;pointer-events:none!important}
#ginkgo-stage #open-intro{position:absolute!important;left:50%!important;top:47%!important;transform:translate(-50%,-50%)!important;width:clamp(240px,42%,340px)!important;max-width:calc(100% - 32px)!important;height:clamp(56px,11%,64px)!important;min-height:56px!important;margin:0!important;padding:0 16px!important;display:flex!important;align-items:center!important;justify-content:center!important;pointer-events:auto!important;z-index:30!important}
#ginkgo-stage #open-intro:hover{transform:translate(-50%,-50%)!important}
#ginkgo-stage #ranks-from-home{position:absolute!important;left:12px!important;bottom:12px!important;right:auto!important;top:auto!important;transform:none!important;width:auto!important;min-width:120px!important;height:48px!important;min-height:48px!important;margin:0!important;padding:0 16px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;pointer-events:auto!important;z-index:50!important;font-size:14px!important}
#ginkgo-stage .site-info-links{position:absolute!important;right:12px!important;bottom:12px!important;left:auto!important;top:auto!important;transform:none!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:6px!important;pointer-events:auto!important;z-index:40!important;max-width:calc(100% - 156px)!important}
#ginkgo-stage .site-info-links a{min-height:44px!important;display:inline-flex!important;align-items:center!important;padding:4px 10px!important;font-size:11px!important}
#ginkgo-stage #potbreaker-link{display:none!important}

/* ---- intro: inside frame, comic contain, panel scrolls internally ---- */
#ginkgo-stage #intro:not([hidden]){display:flex!important;align-items:center!important;justify-content:center!important;padding:12px!important;background:linear-gradient(145deg,#a8dcfb,#77bdf0)!important;border:0!important;border-radius:0!important}
#ginkgo-stage .intro-layout{width:100%!important;height:100%!important;max-width:none!important;margin:0!important;display:grid!important;grid-template-columns:minmax(0,1fr) clamp(300px,38%,430px)!important;grid-template-rows:minmax(0,1fr)!important;gap:14px!important;padding:0!important;align-items:stretch!important}
#ginkgo-stage .intro-art{position:relative!important;width:100%!important;height:100%!important;max-height:none!important;min-height:0!important;margin:0!important;display:block!important;overflow:hidden!important;border:3px solid #fff!important;border-radius:18px!important;background:#f6eedf!important}
#ginkgo-stage .intro-comic-image{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;display:block!important}
#ginkgo-stage .intro-panel{height:100%!important;max-height:100%!important;min-height:0!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch!important;padding:16px!important;border:2px solid #fff!important;border-radius:20px!important;background:#fffdf7!important;color:#302a27!important;text-align:left!important}
#ginkgo-stage .intro-panel .episode{margin:0 0 6px!important;font-size:11px!important}
#ginkgo-stage .intro-panel h2{font-size:clamp(19px,2.2cqw,30px)!important;line-height:1.2!important;margin:4px 0!important}
#ginkgo-stage .intro-copy{font-size:13px!important;line-height:1.45!important;margin:6px 0!important}
#ginkgo-stage .intro-panel .difficulties{display:grid!important;grid-template-columns:1fr!important;gap:8px!important;margin:12px 0!important}
#ginkgo-stage .intro-panel .difficulties label{min-height:48px!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:8px!important;padding:8px 12px!important;font-size:13px!important;box-sizing:border-box!important}
#ginkgo-stage .intro-panel .action{width:100%!important;margin:6px 0!important;pointer-events:auto!important}
#ginkgo-stage #begin{min-height:52px!important;height:52px!important}
#ginkgo-stage #intro-back{min-height:44px!important;height:44px!important}
#ginkgo-stage .intro-help{font-size:12px!important;line-height:1.5!important;margin:10px 0 0!important}
@media (orientation:portrait){
 #ginkgo-stage .intro-layout{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1.08fr) minmax(0,1fr)!important;gap:10px!important}
 #ginkgo-stage .intro-panel{height:100%!important;max-height:100%!important}
 #ginkgo-stage .intro-panel .difficulties{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important}
 #ginkgo-stage .intro-panel .difficulties label{justify-content:center!important;padding:6px 4px!important;font-size:11px!important;text-align:center!important}
}
@media (orientation:landscape) and (max-height:560px){
 #ginkgo-stage #intro:not([hidden]){padding:10px!important}
 #ginkgo-stage .intro-panel{padding:10px 12px!important}
 #ginkgo-stage .intro-panel h2{font-size:18px!important}
 #ginkgo-stage .intro-copy{font-size:12px!important;margin:3px 0!important}
 #ginkgo-stage .intro-panel .difficulties{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:5px!important;margin:7px 0!important}
 #ginkgo-stage .intro-panel .difficulties label{min-height:44px!important;justify-content:center!important;padding:4px 2px!important;font-size:10px!important;text-align:center!important}
 #ginkgo-stage #begin{min-height:48px!important;height:48px!important}
 #ginkgo-stage .intro-panel .action{margin:4px 0!important}
}

/* ---- play: no rotation, board 13x7 ~square cells, HUD above ---- */
#ginkgo-stage #play:not([hidden]){display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:10px!important;padding:12px!important;background:linear-gradient(145deg,#a8dcfb,#77bdf0)!important;border:0!important;border-radius:0!important;box-shadow:none!important}
#ginkgo-stage .hud{width:min(100%,calc((var(--pb-frame-h) - 96px)*13/7))!important;max-width:100%!important;height:54px!important;min-height:54px!important;margin:0!important;display:flex!important;gap:8px!important;flex:0 0 auto!important}
#ginkgo-stage .hud .stat{flex:1 1 0!important;min-width:0!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:5px!important;padding:4px 8px!important;font-size:clamp(11px,1.4cqw,16px)!important;white-space:nowrap!important}
#ginkgo-stage .board-wrap{width:min(100%,calc((var(--pb-frame-h) - 96px)*13/7))!important;aspect-ratio:13/7!important;height:auto!important;max-height:calc(100% - 76px)!important;flex:0 0 auto!important;margin:0!important;padding:6px!important;box-sizing:border-box!important}
#ginkgo-stage #board{width:100%!important;height:100%!important;display:grid!important;grid-template-columns:repeat(13,minmax(0,1fr))!important;grid-template-rows:repeat(7,minmax(0,1fr))!important;gap:clamp(1px,.3cqw,4px)!important;aspect-ratio:auto!important}
#ginkgo-stage #board .cell{min-width:0!important;min-height:0!important}

/* ---- end / rankings: one bg, centred panel max-560, big buttons ---- */
body:has(#ginkgo-stage):has(#end:not([hidden])) #ginkgo-stage.stage,body:has(#ginkgo-stage):has(#rankings:not([hidden])) #ginkgo-stage.stage{background:linear-gradient(145deg,#a8dcfb,#77bdf0)!important}
#ginkgo-stage #end:not([hidden]),#ginkgo-stage #rankings:not([hidden]){display:block!important;position:absolute!important;left:50%!important;top:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%)!important;width:min(560px,calc(100% - 24px))!important;height:auto!important;max-height:calc(100% - 24px)!important;margin:0!important;padding:20px!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch!important;background:#fffdf7!important;border:3px solid #fff!important;border-radius:22px!important;box-shadow:0 5px 0 #6f5e4844!important;text-align:center!important;color:#302a27!important}
#ginkgo-stage #end h2,#ginkgo-stage #rankings h2{margin:2px 0 12px!important;font-size:clamp(20px,2.6cqw,30px)!important}
#ginkgo-stage .end-grid{margin:10px 0!important;gap:10px!important}
#ginkgo-stage #nickname{width:min(100%,320px)!important;height:48px!important;min-height:48px!important;margin:8px 0 4px!important}
#ginkgo-stage #end>div:not(.end-grid){position:sticky!important;bottom:-20px!important;display:flex!important;gap:10px!important;justify-content:center!important;flex-wrap:wrap!important;background:#fffdf7!important;padding:10px 0 2px!important}
#ginkgo-stage #submit,#ginkgo-stage #retry,#ginkgo-stage #back{min-width:120px!important;min-height:48px!important;height:48px!important;padding:0 18px!important;margin:0!important;pointer-events:auto!important}
#ginkgo-stage #rankings:not([hidden]){top:calc(50% + 24px)!important;max-height:calc(100% - 84px)!important}
#ginkgo-stage #rank-difficulty{height:44px!important;min-height:44px!important;margin:6px 0!important}
#ginkgo-stage #back{background:#fffdf7!important;position:sticky!important;bottom:-20px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;margin-top:10px!important;box-shadow:0 -6px 12px #fffdf7!important}
@media (orientation:landscape) and (max-height:560px){
 #ginkgo-stage #end:not([hidden]),#ginkgo-stage #rankings:not([hidden]){padding:12px 16px!important;max-height:calc(100% - 20px)!important}
 #ginkgo-stage #end>div:not(.end-grid){bottom:-12px!important}
 #ginkgo-stage #back{bottom:-12px!important}
 #ginkgo-stage #rankings:not([hidden]){top:calc(50% + 20px)!important;max-height:calc(100% - 72px)!important}
}
/* Specificity lift vs sixfix natural-height intro rules
   (body:has(#ginkgo-stage):has(#intro:not([hidden])) .intro-layout etc.),
   which otherwise stack the landscape-coarse intro off-screen. */
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .viewport,body:has(#ginkgo-stage):has(#intro:not([hidden])) .viewport{height:var(--pb-avail-h)!important;overflow:hidden!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage.stage{width:var(--pb-frame-w)!important;height:var(--pb-frame-h)!important;overflow:hidden!important;transform:none!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .container{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;overflow:hidden!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage #intro{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;overflow:hidden!important;padding:12px!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-layout{width:100%!important;height:100%!important;max-width:none!important;margin:0!important;display:grid!important;grid-template-columns:minmax(0,1fr) clamp(300px,38%,430px)!important;grid-template-rows:minmax(0,1fr)!important;gap:14px!important;padding:0!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-art{width:100%!important;height:100%!important;max-height:none!important;min-height:0!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-art{position:relative!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-comic-image{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-height:100%!important;object-fit:contain!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-panel{height:100%!important;max-height:100%!important;min-height:0!important;overflow-y:auto!important}
body:has(#ginkgo-stage):has(#intro:not([hidden])) .topbar{position:absolute!important;height:auto!important;min-height:0!important}
@media (orientation:portrait){
 body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-layout{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1.08fr) minmax(0,1fr)!important;gap:10px!important}
 body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage .intro-panel{height:100%!important;max-height:100%!important}
}
@media (orientation:landscape) and (max-height:560px){
 body:has(#ginkgo-stage):has(#intro:not([hidden])) #ginkgo-stage #intro{padding:10px!important}
}
`;
  const SCRIPT = `<script id="pb-ginkgo-fix2-20261216-js">
(() => {
  // '다시 시작' must restart, not go home: swallow the upstream home
  // handler in capture phase and re-enter through the existing #begin
  // flow (keeps selected difficulty, start API/local engine, timers).
  document.addEventListener("click", (event) => {
    const retry = event.target && event.target.closest ? event.target.closest("#retry") : null;
    if (!retry) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const begin = document.getElementById("begin");
    if (begin && !begin.disabled) begin.click();
  }, true);
})();
</script>`;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    let pathname = "";
    try { pathname = new URL(request.url).pathname; } catch { return response; }
    if (!/^\/ginkgo(\/|$)/.test(pathname)) return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-ginkgo-fix2-20261216") || !before.includes('id="ginkgo-stage"') || !before.includes("</head>") || !before.includes("</body>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before
      .replace("</head>", "<style id=\"pb-ginkgo-fix2-20261216-css\">\n" + CSS + "\n</style></head>")
      .replace("</body>", SCRIPT + "</body>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-ginkgo-fix2", "20261216");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
