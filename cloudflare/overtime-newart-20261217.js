// pb-overtime-newart-20261217
// 야근 브레이커 NEW generated art integration (Jang rejected reused/cropped art,
// 2026-12-17): brand-new title illustration, 2x2 intro comic, character +
// awakened sprites, zombie/crow/gem sprites. Overlay on live #257: intercepts
// /overtime + /guide/overtime with new-art HTML, everything else (rankings API,
// nav, sitemap) falls through unchanged. Rollback = #257.
(() => {
  const GAME_HTML = __OVERTIME_HTML_JSON__;
  const GUIDE_HTML = __GUIDE_HTML_JSON__;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (request.method === 'GET' && path === '/overtime') {
      return new Response(GAME_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-pb-overtime-newart': '20261217' } });
    }
    if (request.method === 'GET' && path === '/guide/overtime') {
      return new Response(GUIDE_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-pb-overtime-newart': '20261217' } });
    }
    return previousFetch.call(worker_default, request, env, ctx);
  };
})();
