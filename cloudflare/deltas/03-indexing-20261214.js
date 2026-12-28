/* Pot Breaker indexing (SEO) overlay (2026-12-14).
 *
 * Applied on top of live build #242 (1a3c8f8c..., v1.0.94, six-fix included).
 * Audit basis (live, 2026-12-14): all 25 indexable pages already return 200
 * with self-referencing https://potbreaker.com canonicals, unique
 * title/description, no accidental noindex, and are all listed in
 * /sitemap.xml + /sitemap.txt; robots.txt already allows crawling and
 * references both sitemaps. This overlay only closes the remaining gaps:
 *
 *  1. /guide was a bare 404 -> new guide hub page (indexable, in sitemap,
 *     linked from the guide sub-navigation chips; unified top nav intact).
 *  2. Trailing-slash / duplicate-slash duplicates served 200 for the P0
 *     info pages and /floor (e.g. /contact/, /floor/, //about) while other
 *     pages 308 -> normalize known pages to the canonical path with 308.
 *  3. http:// and www. (if the request ever reaches the Worker) -> 308 to
 *     https://potbreaker.com. NOTE: www currently does not reach the
 *     Worker at all (TLS connection closed live), so DNS/redirect for www
 *     still needs a Cloudflare-side check by Jang; see docs.
 *  4. /privacy language variants had hreflang only in the sitemap, not in
 *     the page head; home/about groups lacked x-default -> complete
 *     hreflang sets in head (ginkgo group was already complete).
 *  5. Open Graph missing on /floor and /about variants, og:url missing on
 *     P0 info pages and pointing at the Korean home on /en /ja /zh, og:image/twitter card missing everywhere, no favicon
 *     anywhere (/favicon.ico 404) -> inject missing tags only, derived
 *     from each page's existing title/description; serve /favicon.svg.
 *  6. Structured data only on P0 info pages -> add WebPage/VideoGame
 *     JSON-LD where absent. Explicit meta robots index,follow where absent.
 *  7. Weak home title (version string only) and short /floor description
 *     -> needle-checked exact replacements, fail-closed per page.
 *  8. /robots.txt, /sitemap.xml, /sitemap.txt served explicitly from one
 *     page list (26 URLs incl. /guide, hreflang alternates incl.
 *     x-default, no lastmod to avoid inaccurate dates). /health and
 *     /api/* get X-Robots-Tag: noindex (API already had it) and stay out
 *     of the sitemap; robots.txt keeps Allow: / so crawlers can see the
 *     noindex headers instead of indexing blocked URLs sight-unseen.
 *
 * No game logic, no Floor balance/ability changes, no AdSense placement
 * changes (the new /guide hub is an info page and carries the same single
 * AdSense script as the other info pages; game screens and /privacy
 * variants remain script-free).
 */
(() => {
  const SITE = "https://potbreaker.com";
  const OG_IMAGE = SITE + "/_pb_inline/v217/0.webp"; // verified live 200, image/webp
  const ADS_SCRIPT =
    '<meta name="google-adsense-account" content="ca-pub-7687564326575687">' +
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7687564326575687" crossorigin="anonymous"></script>';

  // Every indexable page. Groups share hreflang alternates.
  const GROUPS = {
    home: [["ko", "/"], ["en", "/en"], ["ja", "/ja"], ["zh", "/zh"]],
    ginkgo: [["ko", "/ginkgo"], ["en", "/ginkgo/en"], ["ja", "/ginkgo/ja"], ["zh-CN", "/ginkgo/zh"]],
    about: [["ko", "/about"], ["en", "/en/about"], ["ja", "/ja/about"], ["zh", "/zh/about"]],
    privacy: [["ko", "/privacy"], ["en", "/en/privacy"], ["ja", "/ja/privacy"], ["zh", "/zh/privacy"]],
  };
  const SINGLES = ["/floor", "/guide", "/contact", "/guide/pot-breaker-re",
    "/guide/ginkgo", "/guide/floor", "/guide/strategy", "/world", "/faq", "/updates"];
  const PAGES = []; // {path, group|null}
  for (const [group, members] of Object.entries(GROUPS))
    for (const [, path] of members) PAGES.push({ path, group });
  for (const path of SINGLES) PAGES.push({ path, group: null });
  const KNOWN = new Set(PAGES.map((p) => p.path));
  const GROUP_OF = {};
  for (const p of PAGES) if (p.group) GROUP_OF[p.path] = p.group;
  const GAME_PAGES = new Set(["/", "/en", "/ja", "/zh", "/ginkgo", "/ginkgo/en",
    "/ginkgo/ja", "/ginkgo/zh", "/floor"]);

  const ROBOTS_TXT =
    "User-agent: *\nAllow: /\n" +
    "Sitemap: " + SITE + "/sitemap.xml\n" +
    "Sitemap: " + SITE + "/sitemap.txt\n";

  function sitemapXml() {
    const esc = (s) => s.replace(/&/g, "&amp;");
    let out = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ' +
      'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
    for (const p of PAGES) {
      out += "<url><loc>" + esc(SITE + p.path) + "</loc>";
      if (p.group) {
        for (const [lang, alt] of GROUPS[p.group])
          out += '<xhtml:link rel="alternate" hreflang="' + lang + '" href="' + esc(SITE + alt) + '"/>';
        out += '<xhtml:link rel="alternate" hreflang="x-default" href="' +
          esc(SITE + GROUPS[p.group][0][1]) + '"/>';
      }
      out += "</url>\n";
    }
    return out + "</urlset>\n";
  }
  const SITEMAP_TXT = PAGES.map((p) => SITE + p.path).join("\n") + "\n";

  const FAVICON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    '<text y=".9em" font-size="90">🪴</text></svg>';

  function langOf(path) {
    if (/^\/en(\/|$)/.test(path) || path === "/ginkgo/en") return "en";
    if (/^\/ja(\/|$)/.test(path) || path === "/ginkgo/ja") return "ja";
    if (/^\/zh(\/|$)/.test(path) || path === "/ginkgo/zh") return "zh";
    return "ko";
  }
  const LOCALES = { ko: "ko_KR", en: "en_US", ja: "ja_JP", zh: "zh_CN" };
  const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
    .replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&amp;/g, "&");

  // Exact needle replacements; a missing needle fails closed for that page.
  const NEEDLE_PATCHES = {
    "/": [["<title>POT BREAKER RE v1.0.94 · CBZP</title>",
           "<title>폿브레이커 RE | 기묘와 크다 부장의 사무실 미로 무료 브라우저 게임</title>"]],
    "/floor": [['<meta name="description" content="CBZP 플로어 브레이커: 11×11 4인 난장체스 게임.">',
                '<meta name="description" content="플로어 브레이커는 CBZP 캐릭터 4명이 11×11 보드에서 겨루는 무료 브라우저 난장체스 게임입니다. 왕을 잡으면 승리하고, 캐릭터마다 다른 능력을 쓸 수 있습니다.">']],
  };

  function headInjection(path, title, description, html) {
    const lang = langOf(path);
    const canonical = SITE + path;
    let out = '<meta name="robots" content="index,follow">';
    out += '<link rel="icon" type="image/svg+xml" href="/favicon.svg">';
    const group = GROUP_OF[path];
    if (group) {
      for (const [hreflang, alt] of GROUPS[group]) {
        if (!html.includes('hreflang="' + hreflang + '"'))
          out += '<link rel="alternate" hreflang="' + hreflang + '" href="' + SITE + alt + '">';
      }
      if (!html.includes('hreflang="x-default"'))
        out += '<link rel="alternate" hreflang="x-default" href="' + SITE + GROUPS[group][0][1] + '">';
    }
    const og = {
      "og:type": "website",
      "og:site_name": "폿브레이커 POT BREAKER",
      "og:locale": LOCALES[lang],
      "og:title": title,
      "og:description": description,
      "og:url": canonical,
      "og:image": OG_IMAGE,
    };
    for (const [prop, value] of Object.entries(og)) {
      if (!html.includes('property="' + prop + '"'))
        out += '<meta property="' + prop + '" content="' + escAttr(value) + '">';
    }
    if (!html.includes('name="twitter:card"'))
      out += '<meta name="twitter:card" content="summary_large_image">';
    if (!html.includes("application/ld+json")) {
      const ld = {
        "@context": "https://schema.org",
        "@type": GAME_PAGES.has(path) ? "VideoGame" : "WebPage",
        name: title,
        description: description,
        url: canonical,
        inLanguage: lang,
      };
      if (GAME_PAGES.has(path)) {
        ld.gamePlatform = "Web browser";
        ld.applicationCategory = "Game";
        ld.operatingSystem = "Any";
        ld.offers = { "@type": "Offer", price: "0", priceCurrency: "KRW" };
      }
      out += '<script type="application/ld+json">' +
        JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>";
    }
    return '<!-- pb-indexing-20261214 -->' + out;
  }

  const GUIDE_NAV =
    '<nav id="pb-site-nav" aria-label="사이트 이동">' +
    '<a class="pb-nav-item pb-nav-game" href="/">🪴 폿 브레이커 RE</a>' +
    '<a class="pb-nav-item pb-nav-game" href="/ginkgo">🍂 깅코트리</a>' +
    '<a class="pb-nav-item pb-nav-game" href="/floor">♟ 플로어</a>' +
    '<a class="pb-nav-item pb-nav-info" href="/guide/strategy" aria-current="page">📖 가이드</a>' +
    '<a class="pb-nav-item pb-nav-info" href="/about">소개</a>' +
    '<a class="pb-nav-item pb-nav-info" href="/contact">문의</a></nav>' +
    '<nav id="pb-guide-nav" aria-label="가이드 목차">' +
    '<a href="/guide" aria-current="page">가이드 홈</a>' +
    '<a href="/about">전체 가이드</a><a href="/guide/pot-breaker-re">폿 공략</a>' +
    '<a href="/guide/ginkgo">깅코 공략</a><a href="/guide/floor">플로어 공략</a>' +
    '<a href="/guide/strategy">공통 전략</a><a href="/world">세계관</a>' +
    '<a href="/faq">FAQ</a><a href="/updates">업데이트</a>' +
    '<a href="/privacy">개인정보·광고</a></nav>';

  const GUIDE_PAGE = (() => {
    const title = "폿브레이커 가이드 | 세 게임 공략과 조작법 모음";
    const description = "폿 브레이커 RE, 깅코트리 브레이커, 플로어 브레이커의 공략과 조작법, 공통 전략, 세계관, 자주 묻는 질문을 한곳에 모은 가이드 홈입니다.";
    const head = '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      "<title>" + title + "</title>" +
      '<meta name="description" content="' + description + '">' +
      '<link rel="canonical" href="' + SITE + '/guide">' +
      ADS_SCRIPT +
      "<style>body{margin:0;background:#eaf4ff;color:#29365c;font-family:system-ui,'Malgun Gothic',sans-serif;line-height:1.75}" +
      "#pb-site-nav{position:sticky;top:0;z-index:1000;display:flex;gap:6px;box-sizing:border-box;width:100%;min-height:54px;padding:5px clamp(6px,2vw,20px);background:#263452;border-bottom:3px solid #141c30;font:800 14px/1.2 system-ui,'Malgun Gothic',sans-serif}" +
      "#pb-site-nav .pb-nav-item{flex:1 1 0;display:flex;align-items:center;justify-content:center;min-height:44px;padding:6px 8px;border-radius:10px;background:#fffaf0;color:#263452;text-align:center;text-decoration:none;white-space:nowrap}" +
      "#pb-site-nav .pb-nav-info{flex:0 1 auto;background:#354466;color:#e8f6ff}" +
      '#pb-site-nav .pb-nav-item[aria-current="page"]{background:#ffdc78;color:#222a43;box-shadow:inset 0 0 0 2px #765637}' +
      "#pb-guide-nav{position:sticky;top:54px;z-index:999;display:flex;gap:6px;overflow-x:auto;box-sizing:border-box;width:100%;padding:7px clamp(6px,2vw,20px);background:#e8f6ff;border-bottom:2px solid #b9cbe4;font:700 13px/1.2 system-ui,'Malgun Gothic',sans-serif}" +
      "#pb-guide-nav a{flex:0 0 auto;display:flex;align-items:center;min-height:36px;padding:5px 12px;border:1.5px solid #8da8cd;border-radius:999px;background:#fffdf8;color:#27518d;text-decoration:none;white-space:nowrap}" +
      '#pb-guide-nav a[aria-current="page"]{background:#ffdc78;color:#222a43;border-color:#765637}' +
      "@media(max-width:700px){#pb-site-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:5px}#pb-site-nav .pb-nav-item{font-size:13px;white-space:normal}#pb-guide-nav{top:98px}}" +
      "main{max-width:960px;margin:0 auto;padding:28px 18px 40px;background:#fffdf8}h1{font-size:28px;line-height:1.3}h2{font-size:21px;margin:28px 0 8px}p{margin:8px 0}a{color:#27518d}footer{max-width:960px;margin:0 auto;padding:18px;font-size:14px;color:#56647c}</style>";
    const body = "</head><body>" + GUIDE_NAV + "<main>" +
      "<h1>폿브레이커 가이드</h1>" +
      "<p>폿브레이커는 CBZP 사무실을 배경으로 한 무료 브라우저 게임 세 편, 폿 브레이커 RE와 깅코트리 브레이커, 플로어 브레이커를 모아 둔 사이트입니다. 이 페이지는 세 게임의 조작법과 공략, 공통 전략, 세계관과 자주 묻는 질문으로 가는 길잡이입니다. 처음 방문했다면 <a href=\"/about\">전체 가이드와 조작법</a>부터 읽으면 각 게임의 승리 규칙을 빠르게 파악할 수 있습니다.</p>" +
      "<h2>게임별 심화 공략</h2>" +
      "<p><a href=\"/guide/pot-breaker-re\">폿 브레이커 RE 심화 공략</a>에서는 고양이 인턴 기묘를 조작해 크다 부장의 추격을 피하며 사무실 미로를 빠져나가는 동선과 아이템 활용을 다룹니다. <a href=\"/guide/ginkgo\">깅코트리 브레이커 심화 공략</a>에서는 60초 안에 노란 은행을 터치하는 연속 성공 점수와 난이도별 판정 요령을 정리했습니다. <a href=\"/guide/floor\">플로어 브레이커 심화 공략</a>에서는 11×11 보드에서 네 캐릭터가 겨루는 난장체스의 왕 사냥과 능력 사용 타이밍을 설명합니다.</p>" +
      "<h2>공통 전략과 세계관</h2>" +
      "<p>세 게임에 공통으로 적용되는 판단 기준은 <a href=\"/guide/strategy\">공통 전략과 감 과장의 가호</a>에서 확인할 수 있습니다. 기묘, 크다 부장, 감 과장 등 등장인물과 CBZP 사무실의 배경 이야기는 <a href=\"/world\">세계관과 캐릭터</a> 페이지에 정리되어 있습니다. 게임이 열리지 않거나 기록이 남지 않는 등 자주 나오는 질문은 <a href=\"/faq\">자주 묻는 질문</a>에서 먼저 확인해 보세요.</p>" +
      "<h2>바로 플레이하기</h2>" +
      "<p>설치 없이 브라우저에서 바로 시작할 수 있습니다. <a href=\"/\">폿 브레이커 RE</a>는 사무실 미로 추격전, <a href=\"/ginkgo\">깅코트리 브레이커</a>는 60초 터치 게임, <a href=\"/floor\">플로어 브레이커</a>는 4인 난장체스입니다. 변경 기록은 <a href=\"/updates\">업데이트 노트</a>에, 문의 방법은 <a href=\"/contact\">문의하기</a> 페이지에 안내되어 있습니다.</p>" +
      "</main><footer>폿브레이커 POT BREAKER · <a href=\"/privacy\">개인정보 및 광고 안내</a></footer></body></html>";
    // headInjection adds robots/OG/JSON-LD/favicon for /guide like any page.
    return head + headInjection("/guide", title, description, head) + body;
  })();

  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (method === "GET" || method === "HEAD") {
      // Canonical host/scheme (only if such a request reaches the Worker).
      if (url.hostname === "www.potbreaker.com" ||
          (url.protocol === "http:" && url.hostname === "potbreaker.com")) {
        return Response.redirect(SITE + path + url.search, 308);
      }
      // Trailing-slash / duplicate-slash duplicates -> canonical path.
      let normalized = path.replace(/\/{2,}/g, "/");
      if (normalized.length > 1) normalized = normalized.replace(/\/+$/, "");
      if (normalized === "/index.html") normalized = "/";
      if (normalized !== path && KNOWN.has(normalized)) {
        return Response.redirect(SITE + normalized + url.search, 308);
      }
      const text = (body, type) => new Response(method === "HEAD" ? null : body, {
        status: 200,
        headers: { "content-type": type, "cache-control": "public, max-age=300",
                   "x-pb-indexing": "1" },
      });
      if (path === "/robots.txt") return text(ROBOTS_TXT, "text/plain; charset=utf-8");
      if (path === "/sitemap.xml") return text(sitemapXml(), "application/xml; charset=utf-8");
      if (path === "/sitemap.txt") return text(SITEMAP_TXT, "text/plain; charset=utf-8");
      if (path === "/favicon.svg" || path === "/favicon.ico")
        return text(FAVICON_SVG, "image/svg+xml; charset=utf-8");
      if (path === "/guide") {
        return new Response(method === "HEAD" ? null : GUIDE_PAGE, {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8",
                     "cache-control": "no-store, max-age=0", "x-pb-indexing": "1" },
        });
      }
    }

    const response = await previousFetch.call(worker_default, request, env, ctx);

    if (path === "/health" || path.startsWith("/api/")) {
      if (response.headers.get("x-robots-tag")) return response;
      const headers = new Headers(response.headers);
      headers.set("x-robots-tag", "noindex");
      return new Response(response.body, { status: response.status,
        statusText: response.statusText, headers });
    }
    if (method !== "GET" || response.status !== 200 || !KNOWN.has(path) ||
        !response.headers.get("content-type")?.includes("text/html")) return response;

    const before = await response.text();
    const passThrough = (mark) => {
      const h = new Headers(response.headers);
      h.set("x-pb-indexing", mark);
      return new Response(before, { status: response.status,
        statusText: response.statusText, headers: h });
    };
    if (before.includes("pb-indexing-20261214")) return passThrough("already");

    let html = before;
    for (const [needle, replacement] of NEEDLE_PATCHES[path] || []) {
      if (html.split(needle).length !== 2) return passThrough("skipped-needle");
      html = html.replace(needle, replacement);
    }
    // Canonical must exist exactly once and be self-referencing; fix or fail closed.
    const canonicals = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/g)];
    if (canonicals.length > 1 || !html.includes("</head>")) return passThrough("skipped-canonical");
    if (canonicals.length === 1) {
      const href = canonicals[0][0].match(/href="([^"]*)"/)?.[1];
      if (href !== SITE + path) {
        html = html.replace(canonicals[0][0],
          '<link rel="canonical" href="' + SITE + path + '">');
      }
    }
    const title = unesc(html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1] || "");
    const description = unesc(
      html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/)?.[1] ||
      html.match(/<meta[^>]*content="([^"]*)"[^>]*name="description"/)?.[1] || "");
    if (!title || !description) return passThrough("skipped-meta");

    // /en, /ja, /zh ship og:url pointing at the Korean home; normalize any
    // existing og:url to this page's canonical.
    html = html.replace(/<meta[^>]*property="og:url"[^>]*>/g,
      '<meta property="og:url" content="' + SITE + path + '">');
    // Drop any existing meta robots on indexable pages; injection re-adds
    // an explicit index,follow so an accidental noindex cannot survive.
    html = html.replace(/<meta[^>]*name="robots"[^>]*>/g, "");
    let injection = headInjection(path, title, description, html);
    if (canonicals.length === 0)
      injection += '<link rel="canonical" href="' + SITE + path + '">';
    html = html.replace("</head>", injection + "</head>");
    // Internal link to the new guide hub from existing guide chips.
    if (html.includes('<nav id="pb-guide-nav"') && !html.includes('href="/guide"')) {
      html = html.replace(/(<nav id="pb-guide-nav"[^>]*>)/,
        '$1<a href="/guide">가이드 홈</a>');
    }
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-indexing", "1");
    return new Response(html, { status: response.status,
      statusText: response.statusText, headers });
  };
})();
