// Stub-harness check for home+ginkgo fix on top of live build #243.
import worker from "../build/production-home-ginkgo-fix-v1.0.94.mjs";
const env = { POTBREAKER_DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }), all: async () => ({ results: [] }), first: async () => null }) } };
const SITE = "https://potbreaker.com";
const PAGES = ["/","/en","/ja","/zh","/ginkgo","/ginkgo/en","/ginkgo/ja","/ginkgo/zh","/about","/en/about","/ja/about","/zh/about","/privacy","/en/privacy","/ja/privacy","/zh/privacy","/floor","/guide","/contact","/guide/pot-breaker-re","/guide/ginkgo","/guide/floor","/guide/strategy","/world","/faq","/updates"];
const ADS = (p) => (p.startsWith("/ginkgo") || p === "/floor" || p.includes("privacy")) ? 0 : 1;
let fail = 0;
const check = (c, label) => { if (!c) { console.log("FAIL", label); fail++; } };
for (const p of PAGES) {
  const res = await worker.fetch(new Request(SITE + p), env, {});
  const body = await res.text();
  check(res.status === 200, `${p} status ${res.status}`);
  check(body.includes('id="pb-site-nav"'), `${p} nav`);
  check((body.match(/pagead2\.googlesyndication/g) || []).length === ADS(p), `${p} ads count`);
  check(!body.includes("body:has(#intro:not([hidden]))"), `${p} unscoped sixfix selector gone`);
  check(body.includes("pb-home-ginkgo-fix-20261216"), `${p} fix marker`);
  if (p === "/") {
    check(body.includes('class="viewport"') && body.includes('id="stage"'), "home viewport+stage");
    check(body.includes('id="openIntro"'), "home start button");
    check(body.includes("body:has(#ginkgo-stage):has(#intro:not([hidden]))"), "home selector ginkgo-scoped");
    check(body.indexOf('id="stage"') < body.indexOf("폿 브레이커 RE 플레이 가이드"), "home game above guide text");
    const head = body.slice(0, body.indexOf("</head>"));
    check(head.includes('rel="canonical"') && head.includes("https://potbreaker.com/"), "home canonical");
  }
  if (p === "/ginkgo") {
    for (const s of [".tree.leaf0{", ".tree.leaf1{", ".tree.fruit2{", ".tree.fruit3{", "#ffd23f", "#1f6b35", "★", "◆"])
      check(body.includes(s), `ginkgo stage style ${s}`);
    check(body.includes('id="ginkgo-stage"'), "ginkgo stage id");
  }
  if (p === "/guide/ginkgo") check(body.includes("초록잎, 노란잎(◆ 표시)"), "guide stage colours described");
  console.log(p, res.status);
}
{
  const h = await worker.fetch(new Request(SITE + "/health"), env, {});
  const t = await h.text(); check(h.status === 200 && t.includes('"version":"1.0.94"'), "health 1.0.94 " + t);
  const s = await worker.fetch(new Request(SITE + "/sitemap.xml"), env, {});
  const x = await s.text(); check((x.match(/<loc>/g) || []).length === 26, "sitemap 26");
  const r = await worker.fetch(new Request(SITE + "/robots.txt"), env, {});
  check((await r.text()).includes("Allow: /"), "robots allow");
  const nf = await worker.fetch(new Request(SITE + "/no-such-page-xyz"), env, {});
  check(nf.status === 404, "404 real " + nf.status);
}
console.log(fail === 0 ? "ALL PASS" : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
