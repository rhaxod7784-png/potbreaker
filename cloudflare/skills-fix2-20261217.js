// pb-skills-fix2-20261217
// 4-skill audit clear-cut fixes (motion_interaction / visual_qa_loop),
// CSS only, all HTML pages, needle-checked. No gameplay/design restyle:
// tap highlight removal, sticky-hover reset on touch, >=44px touch
// targets, language select 16px (iOS zoom), press feedback, Floor
// reduced-motion gaps, RE title bottom-link clipping, safe-area bottom.
(() => {
  const CSS = `
*{-webkit-tap-highlight-color:transparent}
@media (hover:none){
 .cover-start:hover,.action:hover,.btn:hover,#pb-site-nav .pb-nav-item:hover,#pb-theme-tabs a:hover,.site-info-links a:hover,.menu-list a:hover{filter:none!important;transform:none!important}
}
#pb-site-nav .pb-nav-item,.home-ranking,#ranks-from-home,.site-info-links a{transition:transform .12s cubic-bezier(.23,1,.32,1)}
#pb-site-nav .pb-nav-item:active,.home-ranking:active,.site-info-links a:active{transform:scale(.97)}
#intro .difficulty-picker button{min-height:44px!important}
#ginkgo-stage #language,.locale-control select,.locale-picker select{min-height:44px!important;height:44px!important;font-size:16px!important}
.site-info-links{max-width:calc(100% - 156px)!important;flex-wrap:wrap!important;justify-content:flex-end!important}
.site-info-links a{min-height:44px!important;display:inline-flex!important;align-items:center!important}
.foot a{display:inline-flex!important;min-height:44px!important;align-items:center!important;padding:0 6px!important}
#pb-guide-nav a{min-height:44px!important}
.ranking-head button{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important}
.home-ranking,#ranks-from-home{bottom:max(12px,env(safe-area-inset-bottom))!important}
.site-info-links{bottom:max(12px,env(safe-area-inset-bottom))!important}
@media (prefers-reduced-motion:reduce){
 .cell.checked-king,.cleric-beam,.cell.hint:after,.cell.attack{animation:none!important}
}
@media (max-width:700px){
 body:has(#introBack) #intro:not(.hidden){grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)!important}
 body:has(#introBack) #introBack{white-space:normal!important}
}
@media (max-width:700px){.site-info-links{right:12px!important;left:auto!important;transform:none!important}}
`;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-skills-fix2-20261217") || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before.replace("</head>", "<style id=\"pb-skills-fix2-20261217-css\">\n" + CSS + "\n</style></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-skills-fix2", "20261217");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
