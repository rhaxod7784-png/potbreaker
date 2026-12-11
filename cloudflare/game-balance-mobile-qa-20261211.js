/* POTBREAKER_GAME_BALANCE_MOBILE_QA_20261211
 * Balance + mobile QA overlay — SURFACE-ONLY patch for the live Worker.
 *
 * What this file can and cannot do (read this first):
 *  - It CAN ship surface CSS/viewport changes to the live site: d-pad and
 *    action-button sizing/translucency, safe-area insets, hiding the
 *    overlapping help line on narrow screens, and allowing pinch zoom.
 *  - It CANNOT ship the engine or UI-JS fixes in web/game.py and
 *    web/index.html on this branch (boss front blind spot, hit flag,
 *    ending-timer/launch guard, pointerId tracking, atan2 d-pad,
 *    red hit vignette, loader retry). Those live inside the bundled
 *    game code in cloudflare/worker.js (Worker #239, app v1.0.93), and
 *    there is no reproducible build from web/index.html:
 *    scripts/build_worker.py is archived and generates an old v1.0.0
 *    worker, and web/index.html is a v1.0.0 snapshot, not the live
 *    source. Shipping the engine/UI-JS fixes live needs the bundle
 *    restore/rebuild path decided separately — see
 *    cloudflare/game-balance-mobile-qa-DEPLOY.md. Do NOT claim this
 *    overlay alone fixes the balance or the d-pad input logic.
 *
 * Why this file exists: the live site is served by the Cloudflare Worker
 * bundle in cloudflare/worker.js (content/v2 download, Worker #239,
 * app v1.0.93). Like the earlier mobile-ui / seo / ginkgo-tap patches
 * and the AdSense P0 overlay, this change ships as a small overlay
 * that wraps worker_default.fetch. It never touches game logic,
 * rankings, or the D1 binding, and it does not change /health.
 *
 * What it does, on game pages only (/, /en, /zh, /ja, /ginkgo(+locale),
 * /floor):
 *  - Injects one <style> block targeting BOTH the live control module
 *    (#gamePanel .dpad, served from /modules/potbreaker/controls.css)
 *    and the snapshot control markup (.pad): buttons
 *    clamp(48px, 8vw, 72px) square, background rgba(255,255,255,.5),
 *    safe-area-aware pad/actions placement, help line hidden below
 *    700px width.
 *  - Removes user-scalable=no from the viewport meta so pinch zoom
 *    works again.
 *  - Adds #hitFlash CSS (red vignette) so the element works if the
 *    live bundle ever renders it; the live bundle currently does not
 *    emit a hit event, so no flash is wired up here.
 *
 * Deploy: see cloudflare/game-balance-mobile-qa-DEPLOY.md. Never
 * deploy the legacy cloudflare/worker.js on its own; use
 * scripts/restore_potbreaker_worker_balance_qa.py to build
 * cloudflare/production-balance-qa.js from the verified base + this file.
 */
(() => {
  const MARK = "pb-balance-mobile-qa-20261211";
  const CSS =
    '<style id="' + MARK + '">'
    + "#gamePanel .pad,#gamePanel .dpad{display:grid!important}"
    + "#gamePanel .pad button,#gamePanel .dpad button{min-width:48px!important;min-height:48px!important;width:clamp(48px,8vw,72px)!important;height:clamp(48px,8vw,72px)!important;background:rgba(255,255,255,.5)!important}"
    + "#gamePanel .pad{bottom:max(8px,env(safe-area-inset-bottom))!important;left:max(11px,env(safe-area-inset-left))!important}"
    + "#gamePanel .actions{bottom:max(13px,env(safe-area-inset-bottom))!important;right:max(13px,env(safe-area-inset-right))!important}"
    + "@media (max-width:700px){#gamePanel .help,.help{display:none!important}}"
    + "#hitFlash{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at center,transparent 35%,rgba(220,40,40,.55) 100%)}"
    + "#hitFlash.show{opacity:1}"
    + "</style>";
  const GAME_PATHS = new Set([
    "/", "/en", "/zh", "/ja",
    "/ginkgo", "/ginkgo/en", "/ginkgo/ja", "/ginkgo/zh",
    "/floor",
  ]);

  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    const contentType = response.headers.get("content-type") || "";
    if (!GAME_PATHS.has(path) || !contentType.includes("text/html")) return response;
    let html = await response.text();
    if (html.includes(MARK)) return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    if (!html.includes("</head>")) return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    let changed = false;
    if (html.includes(",user-scalable=no")) {
      html = html.replace(",user-scalable=no", "");
      changed = true;
    }
    html = html.replace("</head>", CSS + "</head>");
    changed = true;
    if (!changed) return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("etag");
    headers.set("cache-control", "no-store, max-age=0");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
