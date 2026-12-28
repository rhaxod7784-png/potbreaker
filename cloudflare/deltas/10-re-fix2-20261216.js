// pb-re-fix2-20261216
// Pot Breaker RE only (/, /en, /ja, /zh) fix overlay on top of
// pb-unified-frame-20261216 (base #248). Append after the unified-frame
// overlay, before the export. No deploy/branch here; parent combines.
// Fixes: portrait intro layout (768/390), portrait-coarse gameplay fallback
// (upright inside the unified frame, controls in a deck below the board),
// desktop fine-pointer dpad/notice, end-screen home button.
// Keeps: single drawn start button, charge (기모으기), guide text, AdSense.
(() => {
  const CSS = `
/* ---- RE intro: difficulty touch targets everywhere ---- */
#intro .difficulty-picker button{min-height:40px!important;font-size:clamp(12px,1.05cqw,15px)!important;display:inline-flex!important;align-items:center!important;justify-content:center!important}
#intro #begin{min-height:52px!important}
/* ---- RE intro portrait (390 coarse, 768 coarse/fine): fill the frame ---- */
@media (orientation:portrait){
 #intro:not(.hidden){display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto minmax(0,1fr)!important;gap:10px!important;padding:14px!important;align-items:stretch!important}
 #intro>.comic-cover-wrap,#intro>.comic-cover{width:100%!important;height:min(calc((100cqw - 28px)*.75),54cqh)!important;max-height:none!important;min-height:0!important;margin:0!important}
 #intro .comic-cover{width:100%!important;height:100%!important;object-fit:contain!important;display:block!important}
 #intro>.intro-side{width:min(100%,560px)!important;height:auto!important;max-height:none!important;min-height:0!important;margin:0 auto!important;padding:14px!important;overflow-y:auto!important;align-items:stretch!important;justify-content:center!important;gap:clamp(10px,2cqh,18px)!important;background:rgba(255,252,245,.72)!important;border:2px solid rgba(255,255,255,.85)!important;border-radius:20px!important;box-shadow:0 6px 17px #456f9540!important}
 #intro .intro-side .paper{width:min(100%,420px)!important;margin:0 auto!important;padding:12px 16px!important}
 #intro .intro-side h2{font-size:clamp(20px,5.4cqw,26px)!important}
 #intro .intro-side p{font-size:13px!important}
 #intro .difficulty-picker{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important;width:min(100%,480px)!important;margin:0 auto!important}
 #intro .difficulty-picker span{grid-column:1/-1!important;font-size:12px!important}
 #intro .difficulty-picker button{width:100%!important;padding:8px 6px!important}
 #intro #begin{width:min(100%,480px)!important;margin:0 auto!important;font-size:16px!important}
 #intro .intro-side small{display:block!important;font-size:12.5px!important;line-height:1.55!important;text-align:center!important}
}
/* ---- RE intro short landscape (844x390 coarse): help fully reachable ---- */
@media (orientation:landscape) and (max-height:560px){
 #intro{grid-template-columns:minmax(0,1fr) minmax(216px,36%)!important;gap:12px!important;padding:8px 12px!important;align-items:stretch!important}
 #intro>.comic-cover-wrap,#intro>.comic-cover{width:100%!important;height:100%!important;min-height:0!important;max-height:none!important}
 #intro .comic-cover{width:100%!important;height:100%!important;object-fit:contain!important}
 #intro>.intro-side{height:auto!important;max-height:100%!important;min-height:0!important;overflow-y:auto!important;align-items:stretch!important;justify-content:flex-start!important;gap:5px!important;padding:2px!important}
 #intro .intro-side .paper{padding:6px 10px!important}
 #intro .intro-side h2{font-size:17px!important}
 #intro .intro-side p{font-size:11px!important}
 #intro .difficulty-picker{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:5px!important}
 #intro .difficulty-picker span{grid-column:1/-1!important;font-size:12px!important}
 #intro .difficulty-picker button{width:100%!important;padding:6px 4px!important}
 #intro #begin{width:100%!important;min-height:48px!important}
 #intro .intro-side small{display:block!important;font-size:11px!important;line-height:1.4!important}
 #gamePanel .status-pill{top:27%!important}
}
/* ---- RE gameplay: pause target + dpad cells never overlap ---- */
#gamePanel .hud-pause{width:max(40px,clamp(26px,3cqw,38px))!important;height:max(40px,clamp(26px,3cqw,38px))!important;min-width:40px!important;min-height:40px!important}
#gamePanel .dpad .dpad-button{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important}
/* ---- RE gameplay desktop fine pointer: keyboard only, no dpad ---- */
@media (pointer:fine){
 #gamePanel #directionPad.dpad{display:none!important}
}
/* ---- RE gameplay landscape coarse: controls fit the 16:9 frame ---- */
@media (orientation:landscape) and (pointer:coarse){
 #gamePanel #directionPad.dpad{left:2%!important;bottom:4%!important;width:min(252px,64cqh,34cqw)!important;height:min(252px,64cqh,34cqw)!important}
 #gamePanel .actions{right:2%!important;bottom:5%!important}
 #gamePanel .action.fire{width:clamp(72px,24cqh,96px)!important}
 #gamePanel .action.dash{width:clamp(64px,21cqh,84px)!important}
 #gamePanel .hud-pause{width:44px!important;height:44px!important}
}
/* ---- RE gameplay portrait coarse fallback: upright inside the frame.
   Board on top, control deck below; nothing rotated or off-frame.
   (Landscape lock success switches to the landscape rules above.) ---- */
@media (orientation:portrait) and (pointer:coarse){
 body.is-playing .viewport{position:relative!important;inset:auto!important;top:auto!important;width:100vw!important;height:var(--pb-avail-h,calc(100dvh - 106px))!important;display:block!important;overflow:hidden!important}
 body.is-playing #stage.stage{position:relative!important;left:auto!important;top:auto!important;width:var(--pb-frame-w,100vw)!important;height:var(--pb-frame-h,calc(100dvh - 106px))!important;transform:none!important;margin:0 auto!important}
 #gamePanel{--pb-deck-h:clamp(238px,36cqh,300px);--pb-board-top:62px;background:linear-gradient(180deg,#f3eada 0%,#f3eada calc(100% - var(--pb-deck-h)),#dbe9f7 calc(100% - var(--pb-deck-h)),#b9d4f2 100%)!important}
 #gamePanel #board{top:var(--pb-board-top)!important;left:0!important;width:100%!important;height:calc(100% - var(--pb-board-top) - var(--pb-deck-h))!important}
 #gamePanel .hudbar{top:8px!important;left:8px!important;right:8px!important}
 #gamePanel .hud-pause{width:44px!important;height:44px!important}
 #gamePanel .touch-layer{top:auto!important;left:0!important;right:0!important;bottom:0!important;height:var(--pb-deck-h)!important}
 #gamePanel #directionPad.dpad{left:14px!important;bottom:16px!important;width:clamp(150px,44cqw,196px)!important;height:clamp(150px,44cqw,196px)!important}
 #gamePanel .actions{right:14px!important;bottom:22px!important}
 #gamePanel .action.fire{width:clamp(80px,23cqw,96px)!important}
 #gamePanel .action.dash{width:clamp(68px,19cqw,84px)!important}
 #gamePanel .status-pill{top:calc(var(--pb-board-top) + 8px)!important;max-width:92%!important;white-space:normal!important;text-align:center!important}
 #gamePanel::after{content:"가로로 돌려주세요";position:absolute;left:50%;bottom:calc(var(--pb-deck-h) - 38px);transform:translateX(-50%);z-index:6;pointer-events:none;background:rgba(38,52,82,.82);color:#fff;font-size:12px;font-weight:900;line-height:1;padding:7px 14px;border-radius:999px;white-space:nowrap}
 @media (max-width:700px){#gamePanel .hud-center>div{display:none!important}}
 @media (min-width:701px){#gamePanel{--pb-board-top:96px}}
 html[lang="en"] #gamePanel::after{content:"Rotate to landscape"}
 html[lang="ja"] #gamePanel::after{content:"横向きにしてください"}
 html[lang="zh"] #gamePanel::after{content:"请旋转到横屏"}
}
/* ---- RE end screen: 처음으로 next to 다시 도전, >=48px, frame-aligned ---- */
body:has(#end:not(.hidden)) .viewport{position:relative!important;inset:auto!important;top:auto!important;width:100vw!important;height:var(--pb-avail-h,calc(100dvh - 57px))!important;display:block!important;overflow:hidden!important}
body:has(#end:not(.hidden)) #stage.stage{position:relative!important;left:auto!important;top:auto!important;width:var(--pb-frame-w,100vw)!important;height:var(--pb-frame-h,calc(100dvh - 57px))!important;transform:none!important;margin:0 auto!important}
#end .end-btns{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;align-items:center!important;gap:10px!important}
#end .end-btns .cta:not(.hidden){display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:48px!important;min-width:118px!important}
@media (orientation:portrait){
 #end{background:linear-gradient(180deg,#8ec9f5 0%,#c8e8ff 55%,#f6eedf 100%)!important}
 #end .ending-art{position:absolute!important;left:50%!important;top:9%!important;width:min(94%,660px)!important;height:auto!important;transform:translateX(-50%)!important;object-fit:contain!important;border:3px solid rgba(255,255,255,.8)!important;border-radius:18px!important;box-shadow:0 12px 28px #2b467655!important}
 #end .end-panel{left:50%!important;right:auto!important;top:auto!important;bottom:9%!important;transform:translateX(-50%)!important;width:max-content!important;max-width:96%!important}
}
`;
  // Fine-pointer notice/help must name the Shift key, not a dash button
  // (fire/dash buttons are hidden on fine pointers; Space/Shift are used).
  const CLIENT_JS = `
(() => {
  if (!window.matchMedia || !matchMedia("(pointer:fine)").matches) return;
  const MAP = {
    "대시 버튼: 3칸 돌진 · 3초 재사용 대기": "Shift 대시: 3칸 돌진 · 3초 재사용 대기",
    "Dash: move 3 tiles · 3-second cooldown": "Shift dash: move 3 tiles · 3-second cooldown",
    "ダッシュ：3マス移動 · クールダウン3秒": "Shiftダッシュ：3マス移動 · クールダウン3秒",
    "冲刺：移动3格 · 冷却3秒": "Shift冲刺：移动3格 · 冷却3秒"
  };
  const fixNotice = () => {
    const n = document.getElementById("notice");
    if (n && MAP[n.textContent]) n.textContent = MAP[n.textContent];
  };
  const start = () => {
    const help = document.querySelector("#intro .intro-side small");
    if (help && help.innerHTML.includes("대시 버튼")) {
      help.innerHTML = help.innerHTML.replace("대시 버튼: 3칸 돌진", "Shift 대시: 3칸 돌진");
    }
    const n = document.getElementById("notice");
    if (n) new MutationObserver(fixNotice).observe(n, { childList: true, characterData: true, subtree: true });
    fixNotice();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
`;
  const RE_PATH = /^\/(en|ja|zh)?\/?$/;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    let pathname = "/";
    try { pathname = new URL(request.url).pathname; } catch {}
    if (!RE_PATH.test(pathname)) return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-re-fix2-20261216") || !before.includes('id="gamePanel"') || !before.includes('id="intro"') || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before.replace("</head>", "<style id=\"pb-re-fix2-20261216-css\">\n" + CSS + "\n</style><script id=\"pb-re-fix2-20261216-js\">" + CLIENT_JS + "</script></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-re-fix2", "20261216");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
