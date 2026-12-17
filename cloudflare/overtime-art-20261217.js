// pb-overtime-art-20261217
// 야근 브레이커 illustration integration (Jang 2026-12-17 21:01 KST):
// reuse existing Potbreaker character art (Floor sprites, title illustration,
// RE intro comic panels) instead of shape-drawn characters. Overlay on live
// #256: intercepts /overtime + /guide/overtime with art-integrated HTML,
// everything else (rankings API, nav, sitemap) falls through unchanged.
(() => {
  const GAME_HTML = __OVERTIME_HTML_JSON__;
  const GUIDE_HTML = __GUIDE_HTML_JSON__;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (request.method === 'GET' && path === '/overtime') {
      return new Response(GAME_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-pb-overtime-art': '20261217' } });
    }
    if (request.method === 'GET' && path === '/guide/overtime') {
      return new Response(GUIDE_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-pb-overtime-art': '20261217' } });
    }
    return previousFetch.call(worker_default, request, env, ctx);
  };
})();
