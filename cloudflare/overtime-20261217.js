// pb-overtime-20261217
// New 4th game '야근 브레이커' (/overtime), Jang spec 2026-12-17 20:31 KST.
// Overlay delta on live #255: serves /overtime + /guide/overtime,
// /api/overtime/rankings (D1 table overtime_rankings, created lazily),
// inserts 4th nav item + nav grid CSS on every HTML page (frame/nav
// height unchanged: desktop 57, mobile 106), appends sitemap URLs.
// Game/guide HTML injected at build time from game/*.html (JSON).
(() => {
  const GAME_HTML = __OVERTIME_HTML_JSON__;
  const GUIDE_HTML = __GUIDE_HTML_JSON__;
  const NAV_ITEM = '<a class="pb-nav-item pb-nav-game" href="/overtime">🌙 야근 브레이커</a>';
  const NAV_CSS = '<style id="pb-overtime-20261217-nav-css">'
    + '#pb-site-nav{grid-template-columns:repeat(4,minmax(0,1fr)) 88px 88px 88px!important}'
    + '@media (max-width:700px){#pb-site-nav{grid-template-columns:repeat(4,minmax(0,1fr))!important}'
    + '#pb-site-nav .pb-nav-item:nth-child(5){grid-column:span 2}}'
    + '</style>';
  const previousFetch = worker_default.fetch;
  async function ensureTable(env) {
    await env.POTBREAKER_DB.prepare(
      'CREATE TABLE IF NOT EXISTS overtime_rankings (id INTEGER PRIMARY KEY AUTOINCREMENT, nickname TEXT NOT NULL, character TEXT NOT NULL, survival_ms INTEGER NOT NULL, level INTEGER NOT NULL, kills INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)'
    ).run();
  }
  worker_default.fetch = async function (request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/overtime' && request.method === 'GET') {
      return new Response(GAME_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-pb-overtime': '20261217' } });
    }
    if (path === '/guide/overtime' && request.method === 'GET') {
      return new Response(GUIDE_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-pb-overtime': '20261217' } });
    }
    if (path === '/api/overtime/rankings') {
      try {
        await ensureTable(env);
        if (request.method === 'GET') {
          const { results } = await env.POTBREAKER_DB.prepare(
            'SELECT nickname, character, survival_ms, level, kills, created_at FROM overtime_rankings ORDER BY survival_ms DESC LIMIT 20'
          ).all();
          return Response.json({ rankings: results || [] });
        }
        if (request.method === 'POST') {
          const b = await request.json().catch(() => null);
          if (!b) return Response.json({ error: 'bad json' }, { status: 400 });
          const nickname = String(b.nickname || '').trim().slice(0, 12);
          const character = ['gimyo', 'keuda', 'yi', 'ho'].includes(b.character) ? b.character : null;
          const survival = Math.max(0, Math.min(6 * 3600 * 1000, Math.round(Number(b.survival_ms) || 0)));
          const level = Math.max(1, Math.min(20, Math.round(Number(b.level) || 1)));
          const kills = Math.max(0, Math.min(100000, Math.round(Number(b.kills) || 0)));
          if (!nickname || !character || survival <= 0) return Response.json({ error: 'invalid' }, { status: 400 });
          await env.POTBREAKER_DB.prepare(
            'INSERT INTO overtime_rankings (nickname, character, survival_ms, level, kills) VALUES (?, ?, ?, ?, ?)'
          ).bind(nickname, character, survival, level, kills).run();
          return Response.json({ ok: true });
        }
      } catch (e) {
        return Response.json({ error: 'db unavailable' }, { status: 503 });
      }
      return Response.json({ error: 'method' }, { status: 405 });
    }
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== 'GET' || response.status !== 200) return response;
    const ct = response.headers.get('content-type') || '';
    if (path === '/sitemap.xml') {
      const before = await response.text();
      if (before.includes('/overtime')) return new Response(before, { headers: response.headers });
      const add = '<url><loc>https://potbreaker.com/overtime</loc></url>'
        + '<url><loc>https://potbreaker.com/guide/overtime</loc></url>';
      const text = before.replace('</urlset>', add + '</urlset>');
      const headers = new Headers(response.headers); headers.delete('content-length');
      return new Response(text, { status: 200, headers });
    }
    if (!ct.includes('text/html')) return response;
    const before = await response.text();
    if (before.includes('pb-overtime-20261217-nav-css') || !before.includes('id="pb-site-nav"') || !before.includes('</head>')) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    let text = before.replace('</head>', NAV_CSS + '</head>');
    // insert nav item right after the floor game link (first occurrence in nav)
    const floorLink = /(<a class="pb-nav-item pb-nav-game" href="\/floor"[^>]*>[^<]*<\/a>)/;
    if (floorLink.test(text) && !text.includes('href="/overtime"')) {
      text = text.replace(floorLink, '$1' + NAV_ITEM);
    }
    // guide index: add overtime guide link if a floor guide link exists
    if (path === '/guide' && text.includes('/guide/floor') && !text.includes('/guide/overtime')) {
      text = text.replace(/(<a[^>]*href="\/guide\/floor"[^>]*>[^<]*<\/a>)/, '$1 <a href="/guide/overtime">🌙 야근 브레이커 가이드</a>');
    }
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.set('cache-control', 'no-store, max-age=0');
    headers.set('x-pb-overtime', '20261217');
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
