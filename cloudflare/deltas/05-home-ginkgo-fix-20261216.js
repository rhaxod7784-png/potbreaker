// pb-home-ginkgo-fix-20261216
// 1) Home game invisible (Jang 2026-12-16): six-fix Ginkgo-intro CSS used
//    body:has(#intro:not([hidden])). Ginkgo toggles the hidden ATTRIBUTE,
//    but Pot home (and Floor) toggle class="hidden" with no attribute, so
//    the portrait rules matched home permanently: .viewport/.stage
//    height:auto with absolutely-positioned .screen children => stage
//    collapsed to 0 and only SEO/guide text showed. Scope those rules to
//    the Ginkgo page via #ginkgo-stage, which only /ginkgo has.
// 2) Ginkgo all green (Jang 2026-12-16): leaf1 (yellow leaf) was recoloured
//    #ffc62f -> #a9d94a in an earlier QA round, making leaf0/leaf1 both
//    near-identical greens. Restore distinct stages (below); ripe fruit
//    stays unmistakable via small round shape + red ring + star badge, so
//    yellow leaf vs ripe fruit no longer relies on colour alone.
(() => {
  const SELECTOR_NEEDLE = "body:has(#intro:not([hidden]))";
  const SELECTOR_FIXED = "body:has(#ginkgo-stage):has(#intro:not([hidden]))";
  const CSS = `<style id="pb-home-ginkgo-fix-20261216-css">
/* Home: start button must stay absolutely positioned over the title art
   (six-fix set position:relative !important, which breaks the portrait
   centring rules). */
#title .home-start{position:absolute!important;pointer-events:auto!important;z-index:30}
@media (orientation:portrait) and (max-width:900px){
  body:has(#title) .viewport{height:calc(100dvh - var(--pb-nav-h,98px))!important;min-height:320px!important}
  body:has(#title) .stage{width:100vw!important;height:100%!important;max-height:100%!important}
}
/* Ginkgo stages: leaf0 deep green / leaf1 yellow leaf (diamond marker) /
   fruit2 ripe (small, red ring, star) / fruit3 rotten (dark, cross). */
body:has(#ginkgo-stage) .tree.leaf0{background:radial-gradient(circle at 40% 30%,#b7e986,#3f9e4d 65%,#1f6b35)!important;border-color:#14532d!important}
body:has(#ginkgo-stage) .tree.leaf1{background:radial-gradient(circle at 40% 30%,#fff3b0,#ffd23f 60%,#e8a317)!important;border-color:#9a6b12!important}
body:has(#ginkgo-stage) .tree.leaf1:after{content:'◆';color:#8a5a00;font-size:clamp(10px,1.6vw,18px);text-shadow:0 1px 0 #fff8}
body:has(#ginkgo-stage) .tree.fruit2{background:radial-gradient(circle at 34% 27%,#fff7ae,#ffb703 55%,#fb8500)!important;border:clamp(2px,.35cqw,4px) solid #d90429!important;box-shadow:0 0 0 2px #fff6dd,0 0 10px #ffb703aa,0 3px 0 #ffffff65 inset!important}
body:has(#ginkgo-stage) .tree.fruit2:after{content:'★';color:#d90429;text-shadow:0 0 3px #fff,0 1px 0 #fff;font-size:clamp(12px,2.2vw,26px)}
body:has(#ginkgo-stage) .tree.fruit3{background:radial-gradient(circle at 35% 20%,#8a7a63,#4a3b2f 74%,#241c16)!important;border-color:#17110d!important;filter:saturate(.35)}
body:has(#ginkgo-stage) .tree.fruit3:after{content:'×';color:#f2d5ac;font-size:clamp(14px,2.4vw,28px)}
</style>`;
  const GUIDE_NEEDLE = "노란 열매를 누르면 점수와 연속 성공 횟수가 올라갑니다.";
  const GUIDE_FIXED = "나무는 초록잎, 노란잎(◆ 표시), 빨간 테두리와 ★ 표시가 있는 노란 열매, × 표시가 있는 썩은 열매 순서로 바뀝니다. 노란 열매를 누르면 점수와 연속 성공 횟수가 올라갑니다.";
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    if (!response.headers.get("content-type")?.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-home-ginkgo-fix-20261216")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    let html = before.split(SELECTOR_NEEDLE).join(SELECTOR_FIXED);
    const path = new URL(request.url).pathname;
    if (path === "/guide/ginkgo" && html.includes(GUIDE_NEEDLE)) {
      html = html.replace(GUIDE_NEEDLE, GUIDE_FIXED);
    }
    if (html.includes("</head>")) html = html.replace("</head>", CSS + "</head>");
    if (html === before) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-home-fix", "20261216");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
