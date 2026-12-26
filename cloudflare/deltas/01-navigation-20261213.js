/* Pot Breaker unified navigation overlay (2026-12-13).
 *
 * Applied on top of the combined v1.0.94 build (e479f4dc...).
 * Problem found live: the shared game switcher (#pb-theme-tabs) is
 * display:none on coarse-pointer / mobile UI and while a game is started
 * (body.pb-game-started), and the fallback #pb-game-mode switcher has CSS
 * but no element in the served HTML, so on phones there was no visible way
 * to move between the three games. Guide pages linked only back to "/"
 * (Pot Breaker RE), never directly to Ginkgo/Floor.
 *
 * Fix: one persistent top navigation on every HTML page (3 games +
 * guide + about + contact, current page highlighted), plus a guide
 * sub-navigation on info pages. The old theme tabs are hidden to avoid
 * duplication. Game viewports are shrunk by the nav height instead of
 * being covered by it. No game logic, D1, or ad placement changes.
 */
(() => {
  const LABELS = {
    ko: { pot: "🪴 폿 브레이커 RE", ginkgo: "🍂 깅코트리", floor: "♟ 플로어", guide: "📖 가이드", about: "소개", contact: "문의", aria: "사이트 이동" },
    en: { pot: "🪴 Pot Breaker RE", ginkgo: "🍂 Ginkgo", floor: "♟ Floor", guide: "📖 Guide", about: "About", contact: "Contact", aria: "Site navigation" },
    ja: { pot: "🪴 ポットブレイカー RE", ginkgo: "🍂 ギンコツリー", floor: "♟ フロア", guide: "📖 ガイド", about: "紹介", contact: "お問い合わせ", aria: "サイト移動" },
    zh: { pot: "🪴 POT BREAKER RE", ginkgo: "🍂 银杏树", floor: "♟ 地板", guide: "📖 指南", about: "介绍", contact: "联系", aria: "站点导航" },
  };
  const SUBNAV = [
    ["/about", "전체 가이드"],
    ["/guide/pot-breaker-re", "폿 공략"],
    ["/guide/ginkgo", "깅코 공략"],
    ["/guide/floor", "플로어 공략"],
    ["/guide/strategy", "공통 전략"],
    ["/world", "세계관"],
    ["/faq", "FAQ"],
    ["/updates", "업데이트"],
    ["/privacy", "개인정보·광고"],
  ];

  function langOf(path) {
    if (/^\/en(\/|$)/.test(path) || path === "/ginkgo/en") return "en";
    if (/^\/ja(\/|$)/.test(path) || path === "/ginkgo/ja") return "ja";
    if (/^\/zh(\/|$)/.test(path) || path === "/ginkgo/zh") return "zh";
    return "ko";
  }
  function sectionOf(path) {
    if (path === "/" || /^\/(en|ja|zh)$/.test(path)) return "pot";
    if (/^\/ginkgo(\/(en|ja|zh))?$/.test(path)) return "ginkgo";
    if (path === "/floor") return "floor";
    if (path === "/contact") return "contact";
    if (/^(\/(en|ja|zh))?\/about$/.test(path)) return "about";
    if (/^\/(guide\/|world$|faq$|updates$)/.test(path)) return "guide";
    return "";
  }
  function isInfoPage(path) {
    return /^\/(guide\/|world$|faq$|updates$|contact$|privacy$)/.test(path) ||
      /^(\/(en|ja|zh))?\/(about|privacy)$/.test(path);
  }

  function navHtml(path) {
    const L = LABELS[langOf(path)];
    const cur = sectionOf(path);
    const item = (key, href, label, cls) =>
      `<a class="pb-nav-item ${cls || ""}" href="${href}"${cur === key ? ' aria-current="page"' : ""}>${label}</a>`;
    let html = `<nav id="pb-site-nav" aria-label="${L.aria}">` +
      item("pot", "/", L.pot, "pb-nav-game") +
      item("ginkgo", "/ginkgo", L.ginkgo, "pb-nav-game") +
      item("floor", "/floor", L.floor, "pb-nav-game") +
      item("guide", "/guide/strategy", L.guide, "pb-nav-info") +
      item("about", "/about", L.about, "pb-nav-info") +
      item("contact", "/contact", L.contact, "pb-nav-info") +
      `</nav>`;
    if (isInfoPage(path)) {
      html += `<nav id="pb-guide-nav" aria-label="가이드 목차">` +
        SUBNAV.map(([href, label]) =>
          `<a href="${href}"${path === href ? ' aria-current="page"' : ""}>${label}</a>`).join("") +
        `</nav>`;
    }
    return html;
  }

  const CSS = `<style id="pb-site-nav-css">
html:root{--pb-nav-h:54px;--pb-tabs-height:var(--pb-nav-h)!important}
#pb-theme-tabs{display:none!important}
#pb-site-nav{position:sticky;top:0;z-index:1000;display:flex;gap:6px;align-items:stretch;box-sizing:border-box;width:100%;min-height:var(--pb-nav-h);padding:5px clamp(6px,2vw,20px);padding-top:max(5px,env(safe-area-inset-top));background:#263452;border-bottom:3px solid #141c30;font:800 14px/1.2 system-ui,'Malgun Gothic',sans-serif}
#pb-site-nav .pb-nav-item{flex:1 1 0;display:flex;align-items:center;justify-content:center;min-height:44px;padding:6px 8px;border-radius:10px;background:#fffaf0;color:#263452;text-align:center;text-decoration:none;white-space:nowrap}
#pb-site-nav .pb-nav-info{flex:0 1 auto;background:#354466;color:#e8f6ff}
#pb-site-nav .pb-nav-item:hover{filter:brightness(1.07)}
#pb-site-nav .pb-nav-item[aria-current="page"]{background:#ffdc78;color:#222a43;box-shadow:inset 0 0 0 2px #765637}
#pb-site-nav .pb-nav-item:focus-visible,#pb-guide-nav a:focus-visible{outline:3px solid #dd7a34;outline-offset:2px}
#pb-guide-nav{position:sticky;top:var(--pb-nav-h);z-index:999;display:flex;gap:6px;overflow-x:auto;box-sizing:border-box;width:100%;padding:7px clamp(6px,2vw,20px);background:#e8f6ff;border-bottom:2px solid #b9cbe4;font:700 13px/1.2 system-ui,'Malgun Gothic',sans-serif;-webkit-overflow-scrolling:touch}
#pb-guide-nav a{flex:0 0 auto;display:flex;align-items:center;min-height:36px;padding:5px 12px;border:1.5px solid #8da8cd;border-radius:999px;background:#fffdf8;color:#27518d;text-decoration:none;white-space:nowrap}
#pb-guide-nav a[aria-current="page"]{background:#ffdc78;color:#222a43;border-color:#765637}
.pb-p0-head{display:none!important}
.top nav[aria-label="Site"]{display:none!important}
.viewport{height:calc(100dvh - var(--pb-nav-h))!important}
.viewport[style],div.viewport{top:var(--pb-nav-h)}
.stage{max-height:calc(100dvh - var(--pb-nav-h))!important;max-width:calc((100dvh - var(--pb-nav-h))*1.77778)!important}
@media(max-width:700px){
 html:root{--pb-nav-h:98px}
 #pb-site-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:5px}
 #pb-site-nav .pb-nav-item{min-height:44px;padding:5px 2px;font-size:13px;white-space:normal}
 #pb-guide-nav{top:var(--pb-nav-h)}
}
</style>`;

  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    const path = new URL(request.url).pathname;
    if (request.method !== "GET" || response.status !== 200 ||
        !response.headers.get("content-type")?.includes("text/html")) return response;
    let html = await response.text();
    if (html.includes('id="pb-site-nav"')) {
      return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    // Version label consistency (home title still said v1.0.93).
    html = html.split("POT BREAKER RE v1.0.93").join("POT BREAKER RE v1.0.94");
    html = html.replace("</head>", CSS + "</head>");
    html = html.replace(/<body([^>]*)>/, (m) => m + navHtml(path));
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
