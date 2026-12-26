// pb-floor-fix2-20261216
// Floor-only layout delta on top of #248 unified frame (bd506495...).
// Scoped to /floor by pathname; no rules/gameplay changes, CSS only.
// Play: board sized by frame height so board+controls fit the fold at every
// viewport; 390 ability dock reserved clear of the board. Intro: square
// 1/1 comic panels with overlay captions, CTA in fold. Choose: capped
// cards, opponent >=44px, start in fold. Cover untouched (frame-unified
// in #248); rotate hint only <=600px portrait and never during play;
// end modal above nav; footer static once the cover is hidden.
(() => {
  const CSS = `
/* ---- shared Floor screen shell (cover excluded) ---- */
#intro,#choose,#play{height:var(--pb-frame-h)!important;margin:0!important;overflow-y:auto!important;box-sizing:border-box!important}
body:has(#cover.hidden) .top{display:none!important}
body:has(.wrap>#cover.hidden) .foot{position:static!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;width:min(var(--pb-frame-w),960px)!important;max-width:none!important;margin:0 auto!important;padding:10px 14px!important;background:#fffdf8!important;border-radius:0!important;white-space:normal!important;text-align:center!important;box-sizing:border-box!important}
/* rotate hint: small portrait phones only, never during play */
.pb-qa-rotate-hint{display:none!important}
@media (orientation:portrait) and (max-width:600px){
  .pb-qa-rotate-hint{display:block!important;font-size:12.5px!important;padding:6px 12px!important;left:12px!important;transform:none!important}
  body:has(#play:not(.hidden)) .pb-qa-rotate-hint{display:none!important}
  #intro,#choose{padding-top:48px!important}
}
/* ---- intro 4-cut: square panels, overlay caption, CTA in fold ---- */
#intro:not(.hidden){display:grid!important;grid-template-columns:minmax(0,2fr) minmax(0,1fr)!important;grid-template-areas:"kicker kicker" "h2 h2" "comic comic" "divider divider" "choose back"!important;align-content:center!important;gap:8px 10px!important;padding:14px 18px!important}
#intro .kicker{grid-area:kicker!important}
#intro h2{grid-area:h2!important;margin:0!important;font-size:26px!important;line-height:1.15!important}
#intro .comic{grid-area:comic!important;width:min(100%,calc(var(--pb-frame-h) - 196px))!important;margin:0 auto!important;gap:10px!important;align-items:stretch!important}
#intro .divider{grid-area|divider!important;margin:2px 0!important}
#intro .panel{aspect-ratio:1/1!important;min-height:0!important;padding:0!important;position:relative!important}
body .wrap #intro .comic-art{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;aspect-ratio:1/1!important;object-fit:cover!important;object-position:center!important;display:block!important}
body .wrap #intro .panel small{position:absolute!important;top:6px!important;left:6px!important;z-index:2!important;background:rgba(255,245,218,.95)!important;color:#2f457a!important;padding:3px 9px!important;border-radius:999px!important;border:0!important;font-size:12px!important}
body .wrap #intro .panel p{position:absolute!important;left:0!important;right:0!important;bottom:0!important;z-index:2!important;margin:0!important;padding:20px 10px 8px!important;min-height:0!important;background:linear-gradient(transparent,rgba(24,34,58,.9) 42%)!important;color:#fff!important;border:0!important;font-size:13px!important;line-height:1.35!important;font-weight:800!important}
body .wrap #intro #chooseBtn{grid-area:choose!important;justify-self:end!important;width:min(320px,100%)!important;min-height:52px!important;font-size:17px!important}
body .wrap #intro #introBack{grid-area:back!important;justify-self:start!important;width:min(180px,100%)!important;min-height:52px!important}
/* ---- choose: capped cards, tall opponent select, start in fold ---- */
#choose:not(.hidden){display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-areas:"kicker kicker" "h2 h2" "muted muted" "pick pick" "label opponent" "control control" "error error"!important;align-content:center!important;gap:8px 12px!important;padding:14px 18px!important}
#choose .kicker{grid-area:kicker!important}
#choose h2{grid-area:h2!important;margin:0!important;font-size:26px!important;line-height:1.15!important}
#choose>.muted{grid-area:muted!important;margin:0!important}
#choose .pick{grid-area:pick!important;width:min(100%,880px)!important;margin:0 auto!important;gap:10px!important}
#choose .choice{max-width:210px!important;width:100%!important;justify-self:center!important;padding:8px!important;box-sizing:border-box!important}
#choose .choice img{width:100%!important;height:clamp(90px,17vh,150px)!important;object-fit:contain!important}
#choose label[for="opponent"]{grid-area:label!important;align-self:center!important;justify-self:end!important;font-weight:900!important}
#opponent{grid-area:opponent!important;justify-self:start!important;width:min(320px,100%)!important;height:44px!important;min-height:44px!important;font-size:16px!important;padding:0 12px!important;border-radius:12px!important;box-sizing:border-box!important}
#choose .divider{display:none!important}
#choose .control{grid-area:control!important;display:flex!important;justify-content:center!important;gap:10px!important}
#playBtn{width:min(320px,100%)!important;min-height:52px!important;font-size:17px!important}
#pickBack{min-height:52px!important;min-width:104px!important}
#launchError{grid-area:error!important;margin:0!important;min-height:0!important}
@media (min-width:701px){#choose .pick{grid-template-columns:repeat(4,minmax(0,1fr))!important}}
@media (max-width:700px){
  #choose .pick{grid-template-columns:repeat(2,minmax(0,1fr))!important}
  #choose .choice img{height:104px!important}
  #choose h2,#intro h2{font-size:22px!important}
}
/* ---- play: board capped by frame height, compact banner stack ---- */
#play{--pb-floor-board:min(600px,92vw,calc(var(--pb-frame-h) - 288px));padding:10px 14px!important}
#play>.kicker{display:none!important}
#play>h2{font-size:20px!important;margin:0 0 6px!important;line-height:1.2!important}
#play .battle-bar{height:36px!important;min-height:36px!important;padding:4px 12px!important;margin:0 0 8px!important;flex-wrap:nowrap!important;white-space:nowrap!important;overflow:hidden!important;box-sizing:border-box!important}
#play .battle-status{overflow:hidden!important;text-overflow:ellipsis!important}
#play .time-track{flex:1 1 24px!important;min-width:24px!important}
#play .game{gap:12px!important;align-items:start!important}
#play .arena{display:flex!important;flex-direction:column!important;align-items:center!important;gap:6px!important;min-width:0!important}
#play .goal-rank,#crownStatus,#play .board-legend,#eventToast{width:min(100%,calc(var(--pb-floor-board) + 18px))!important;box-sizing:border-box!important}
#play .goal-rank{margin:0!important;padding:4px 8px!important;font-size:12.5px!important;line-height:1.3!important}
#crownStatus{min-height:34px!important;margin:0!important;padding:4px 10px!important;font-size:15px!important}
#play .board-box{padding:5px!important;width:fit-content!important;max-width:100%!important;box-sizing:border-box!important}
#board{width:var(--pb-floor-board)!important;height:var(--pb-floor-board)!important}
#play .board-legend{padding:2px 6px!important;font-size:12px!important;justify-content:center!important}
#eventToast{min-height:32px!important;margin:0!important;padding:5px 10px!important;font-size:13px!important;line-height:1.35!important;display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important}
#play .side{gap:8px!important;min-width:0!important}
#play .hud{padding:10px!important}
#play .spotlight{min-height:68px!important}
#play .spotlight img{width:60px!important;height:68px!important}
#abilityBtn{min-height:52px!important}
#play .side .control .btn{min-height:44px!important}
#play .rules{margin-top:10px!important}
@media (min-width:701px){#play{--pb-floor-board:min(600px,92vw,calc(var(--pb-frame-h) - 288px),calc(var(--pb-frame-w) - 288px))}}
@media (min-width:701px) and (max-width:900px){#play .game{grid-template-columns:minmax(0,1fr) 220px!important}}
/* phone portrait: bigger cells, dock reserved clear of board+controls */
@media (max-width:700px){
  #play{--pb-floor-board:min(600px,94vw,calc(var(--pb-frame-h) - 252px));padding:8px 8px calc(112px + env(safe-area-inset-bottom,0px))!important}
  #play>h2{display:none!important}
  #play .game{display:block!important;padding-bottom:0!important}
  #play .goal-rank{font-size:11.5px!important;padding:3px 6px!important}
  #crownStatus{min-height:32px!important;font-size:14px!important}
  #play .board-legend{display:none!important}
  #eventToast{min-height:30px!important;font-size:12.5px!important}
  #play .side{position:relative!important;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-areas:"turn recent"!important;gap:8px!important;margin-top:8px!important}
  #play .side .hud:first-child{grid-area:turn!important}
  #play .side .hud:last-child{grid-area:recent!important;grid-column:auto!important}
  #play .spotlight-hud{position:absolute!important;width:0!important;height:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;overflow:visible!important}
  #play .spotlight-hud>*:not(#abilityBtn):not(#skillHint){display:none!important}
  #play .hud{padding:8px 10px!important}
  #turnLabel{font-size:14px!important;margin:0!important}
  #play .turn-sub{display:none!important}
  #timer{font-size:20px!important;line-height:1.2!important}
  #piecesLeft{font-size:12px!important}
  #play .side .hud:last-child>strong,#notice,#lastMoveText,#result{display:none!important}
  #play .side{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)!important}
  #play .side .control{gap:5px!important;flex-wrap:nowrap!important}
  #play .side .control .btn{flex:1 1 0!important;min-width:0!important;padding:5px 3px!important;font-size:12.5px!important;line-height:1.25!important}
  #abilityBtn{position:fixed!important;z-index:950!important;left:50%!important;transform:translateX(-50%)!important;bottom:calc(8px + env(safe-area-inset-bottom,0px))!important;width:min(94vw,390px)!important;height:52px!important;min-height:52px!important;padding:8px 12px!important;font-size:17px!important}
  #skillHint{position:fixed!important;z-index:950!important;left:50%!important;transform:translateX(-50%)!important;bottom:calc(68px + env(safe-area-inset-bottom,0px))!important;width:min(94vw,390px)!important;max-height:64px!important;overflow:hidden!important;padding:6px 10px!important;font-size:12.5px!important;line-height:1.3!important;box-sizing:border-box!important}
}
/* short landscape (844x390): whole board + controls inside the 333px frame */
@media (max-height:520px){
  #intro{padding:8px 14px!important;gap:5px 10px!important}
  #intro .kicker{display:none!important}
  #intro h2{font-size:19px!important}
  #intro .comic{width:min(100%,calc(var(--pb-frame-h) - 142px))!important}
  body .wrap #intro .panel p{font-size:11.5px!important;padding:14px 8px 6px!important}
  body .wrap #intro #chooseBtn,body .wrap #intro #introBack{min-height:48px!important}
  #choose{padding:8px 14px!important;gap:5px 12px!important}
  #choose .kicker,#choose>.muted{display:none!important}
  #choose h2{font-size:19px!important}
  #choose .choice img{height:62px!important}
  #choose .choice small{min-height:0!important}
  #opponent{height:40px!important;min-height:40px!important}
  #playBtn,#pickBack{min-height:48px!important}
  #play{--pb-floor-board:min(600px,92vw,calc(var(--pb-frame-h) - 100px));padding:8px 10px!important}
  #play>h2{display:none!important}
  #play .battle-bar{height:32px!important;min-height:32px!important;margin-bottom:6px!important}
  #play .game{grid-template-columns:minmax(0,1fr) 196px!important;gap:10px!important}
  #play .goal-rank,#play .board-legend,#eventToast{display:none!important}
  #crownStatus{min-height:30px!important;font-size:13.5px!important}
  #play .hud{padding:8px!important}
  #play .turn-sub{display:none!important}
  #timer{font-size:18px!important;line-height:1.2!important}
  #play .spotlight-hud>strong,#play .spotlight,#play .spotlight-hud .divider,#play .skill-title,#selectedLabel{display:none!important}
  #abilityBtn{width:100%!important;min-height:48px!important}
  #skillHint{font-size:12.5px!important;margin-top:6px!important}
  #play .side .hud:last-child>strong,#notice,#lastMoveText,#result{display:none!important}
  #play .side .control{flex-wrap:nowrap!important;gap:5px!important}
  #play .side .control .btn{flex:1 1 0!important;min-width:0!important;padding:5px 3px!important;font-size:12.5px!important;line-height:1.25!important}
  #abilityBtn{font-size:15px!important;padding:6px 8px!important}
}
/* ---- end / handoff above nav, big buttons ---- */
#endModal{z-index:2000!important}
#endModal .end-panel{animation-duration:.3s!important;max-height:calc(100dvh - 36px)!important;overflow-y:auto!important;box-sizing:border-box!important}
#endModal .end-controls .btn{min-height:52px!important;min-width:140px!important;font-size:16px!important}
#handoff{z-index:2000!important}
#handoff .btn{min-height:48px!important}
@media (max-height:520px){
  #endModal .end-panel{padding:12px 16px 16px!important}
  #endModal .end-panel img{height:72px!important;width:auto!important}
  #endModal .end-emblem{font-size:26px!important}
}
`;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    const url = new URL(request.url);
    if (url.pathname !== "/floor" && url.pathname !== "/floor/") return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-floor-fix2-20261216") || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before.replace("</head>", "<style id=\"pb-floor-fix2-20261216-css\">\n" + CSS + "\n</style></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-floor-fix2", "20261216");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
