// pb-unified-frame-20261216
// One visible stage frame for RE / Ginkgo / Floor at every viewport.
// Nav height is the real rendered height (incl. 3px border): 57 desktop,
// 106 mobile. Frame: portrait fills below nav; landscape is exactly 16:9,
// centred horizontally, top directly under nav. Side/letterbox fill is flat
// nav navy #263452 everywhere (no blur, no light-blue bands).
(() => {
  const CSS = `
html:root{--pb-stage-w:var(--pb-frame-w)!important;--pb-stage-h:var(--pb-frame-h)!important;--pb-stage-max-width:var(--pb-frame-w)!important;--pb-tabs-height:var(--pb-nav-h)!important;--pb-nav-h:57px;--pb-avail-h:calc(100dvh - var(--pb-nav-h));--pb-frame-w:min(100vw,calc(var(--pb-avail-h)*16/9));--pb-frame-h:calc(var(--pb-frame-w)*9/16)}
@media (max-aspect-ratio:1/1){html:root{--pb-frame-w:100vw;--pb-frame-h:var(--pb-avail-h)}}
@media (max-width:700px){html:root{--pb-nav-h:106px}}
/* ---- nav: identical on every page, info items never clip ---- */
#pb-site-nav{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr)) 88px 88px 88px!important;gap:6px!important;padding:5px 12px!important;height:57px!important;min-height:57px!important;box-sizing:border-box!important}
#pb-site-nav .pb-nav-item{min-height:0!important;height:44px!important;box-sizing:border-box!important;white-space:nowrap!important;overflow:visible!important;flex:none!important}
@media (max-width:700px){
 #pb-site-nav{grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-template-rows:44px 44px!important;gap:5px!important;padding:5px!important;height:106px!important;min-height:106px!important}
}
/* ---- shared frame ---- */
body:has(.viewport),body:has(.wrap>#cover){background:#263452!important}
.viewport{height:var(--pb-avail-h)!important;background:#263452!important;position:relative!important;overflow:hidden!important;display:block!important;top:auto!important}
.viewport::before{display:none!important;background:none!important}
.stage{width:var(--pb-frame-w)!important;height:var(--pb-frame-h)!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;margin:0 auto!important;position:relative!important;top:auto!important;left:auto!important;right:auto!important;transform:none!important;aspect-ratio:auto!important;background:#263452!important;overflow:hidden!important}

body:has(#title:not(.hidden)) .viewport,body:has(#home:not(.hidden)) .viewport,body:has(#title) .viewport{width:100vw!important;height:var(--pb-avail-h)!important;display:block!important;background:#263452!important}
body:has(#title:not(.hidden)) .stage,body:has(#home:not(.hidden)) .stage,#stage.stage,#ginkgo-stage.stage{width:var(--pb-frame-w)!important;height:var(--pb-frame-h)!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0 auto!important;position:relative!important;left:auto!important;top:auto!important;transform:none!important}
.stage .site-info-links{position:absolute!important;right:12px!important;bottom:12px!important;left:auto!important;top:auto!important;margin:0!important;z-index:40!important}
.stage .home-ranking{position:absolute!important;left:12px!important;bottom:12px!important;right:auto!important;top:auto!important;margin:0!important;z-index:40!important}
#title .locale-control{position:absolute!important;top:10px!important;right:12px!important;left:auto!important;margin:0!important;z-index:40!important}
#title .actual-version{right:12px!important;bottom:56px!important;left:auto!important;top:auto!important}
@media (max-width:700px){.stage .site-info-links{bottom:56px!important;right:12px!important}}
/* ---- RE title ---- */
#title{height:100%!important;background:#263452!important;--pb-art-w:max(100cqw,133.333cqh);--pb-art-h:calc(var(--pb-art-w)*.75);--pb-art-cx:50cqw;--pb-art-cy:62.5cqh}
#title::before{display:none!important;background:none!important;filter:none!important}
@media (orientation:portrait) and (min-width:701px){#title{--pb-art-cy:50cqh}}
@media (orientation:portrait) and (max-width:700px){#title{--pb-art-w:222cqw;--pb-art-cy:calc(1.5cqh + var(--pb-art-h)/2)}}
/* ---- Ginkgo title ---- */
#ginkgo-stage .container{height:100%!important;max-width:none!important;margin:0!important;padding:0!important}
#ginkgo-stage #home{height:100%!important;position:relative!important;overflow:hidden!important;background:#263452!important}
#ginkgo-stage .cover-frame{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important}
#ginkgo-stage .cover-image{width:100%!important;height:100%!important;object-fit:cover!important;object-position:center!important;display:block!important}
#ginkgo-stage .topbar{position:absolute!important;top:10px!important;right:12px!important;z-index:60!important;background:transparent!important;border:0!important;padding:0!important;margin:0!important;height:auto!important;min-height:0!important}
#open-intro{width:280px!important;max-width:calc(100% - 32px)!important;height:56px!important;min-height:56px!important}
@media (max-width:700px){#open-intro{width:240px!important;height:54px!important;min-height:54px!important}}
/* ---- Floor ---- */
.pb-qa-rotate-hint{position:fixed!important;top:calc(var(--pb-nav-h) + 8px)!important;left:50%!important;transform:translateX(-50%)!important;z-index:900!important;border-radius:999px!important;white-space:nowrap!important}
body:has(.wrap>#cover){position:relative}
.wrap{width:var(--pb-frame-w)!important;max-width:none!important;min-height:var(--pb-frame-h)!important;margin:0 auto!important;padding:0!important;position:relative!important;background:#263452!important;box-sizing:border-box!important}
#cover{width:100%!important;height:var(--pb-frame-h)!important;min-height:0!important;margin:0!important;padding:0!important;position:relative!important;overflow:hidden!important}
#cover .hero{height:100%!important;min-height:0!important;background-size:cover!important;background-position:center!important}
body:has(.wrap>#cover) .top{position:absolute!important;top:calc(var(--pb-nav-h) + 10px)!important;left:calc((100vw - var(--pb-frame-w))/2 + 12px)!important;right:calc((100vw - var(--pb-frame-w))/2 + 12px)!important;width:auto!important;z-index:60!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;display:flex!important;justify-content:flex-end!important;pointer-events:none!important}
body:has(.wrap>#cover) .top .brand-link,body:has(.wrap>#cover) .top .pill{display:none!important}
body:has(.wrap>#cover) .top .locale-picker{pointer-events:auto!important;padding:4px 8px!important}body:has(.wrap>#cover) .top .locale-picker span{display:none!important}body:has(.wrap>#cover) .top .locale-picker select{height:36px!important}
body:has(.wrap>#cover) .foot{bottom:auto!important;height:auto!important;line-height:1.4!important;font-size:12px!important;white-space:nowrap!important;max-width:calc(var(--pb-frame-w) - 24px)!important;overflow:hidden!important;text-overflow:ellipsis!important;position:absolute!important;top:calc(var(--pb-nav-h) + var(--pb-frame-h) - 38px)!important;right:calc((100vw - var(--pb-frame-w))/2 + 12px)!important;left:auto!important;width:auto!important;z-index:60!important;background:rgba(255,250,240,.92)!important;border-radius:999px!important;padding:6px 14px!important;margin:0!important}
#storyBtn{white-space:nowrap!important;font-size:17px!important;padding:0 12px!important;width:280px!important;max-width:calc(100% - 32px)!important;height:56px!important;min-height:56px!important}
@media (max-width:700px){#cover .hero{padding-top:52px!important;box-sizing:border-box!important}#storyBtn{width:260px!important;height:54px!important;min-height:54px!important}}
.pb-extra-help,.site-footer{background:#fffdf8!important}
`;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-unified-frame-20261216") || !before.includes('id="pb-site-nav"') || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before.replace("</head>", "<style id=\"pb-unified-frame-20261216-css\">\n" + CSS + "\n</style></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-unified-frame", "20261216");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
