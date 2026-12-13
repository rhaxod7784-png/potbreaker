import worker from "../build/production-sixfix-v1.0.94.mjs";

const env = {
  POTBREAKER_DB: {
    prepare: () => ({
      bind: () => ({ all: async () => ({ results: [] }), first: async () => null, run: async () => ({}) }),
      all: async () => ({ results: [] }),
      first: async () => null,
    }),
  },
};
const pages = ["/", "/ginkgo", "/floor", "/about", "/contact",
  "/guide/pot-breaker-re", "/guide/ginkgo", "/guide/floor", "/guide/strategy",
  "/world", "/faq", "/updates", "/privacy", "/health", "/sitemap.xml", "/ads.txt", "/en", "/ginkgo/en"];
let fail = 0;
for (const p of pages) {
  const res = await worker.fetch(new Request("https://potbreaker.com" + p), env, {});
  const body = await res.text();
  const isHtml = (res.headers.get("content-type") || "").includes("text/html");
  const nav = body.includes('id="pb-site-nav"');
  const guideNav = body.includes('id="pb-guide-nav"');
  const ads = (body.match(/pagead2\.googlesyndication/g) || []).length;
  const current = (body.match(/aria-current="page"/g) || []).length;
  console.log(p, res.status, "html=" + isHtml, "nav=" + nav, "guideNav=" + guideNav, "adsScript=" + ads, "ariaCurrent=" + current, "len=" + body.length);
  if (res.status !== 200) fail++;
  if (isHtml && !nav) fail++;
  if (["/ginkgo", "/floor", "/privacy"].includes(p) && ads !== 0) fail++;
  if (["/", "/about", "/contact", "/guide/floor"].includes(p) && ads !== 1) fail++;
  if (p === "/health" && !body.includes('"version":"1.0.94"')) fail++;
  if (p === "/" && body.includes("v1.0.93")) fail++;
}
// every nav target resolves
for (const p of ["/", "/ginkgo", "/floor", "/guide/strategy", "/about", "/contact",
                 "/guide/pot-breaker-re", "/guide/ginkgo", "/guide/floor", "/world", "/faq", "/updates", "/privacy"]) {
  const res = await worker.fetch(new Request("https://potbreaker.com" + p), env, {});
  await res.text();
  if (res.status !== 200) { console.log("NAV TARGET FAIL", p, res.status); fail++; }
}

// six-fix markers
const checks=[
 ["/",["pb-sixfix-20261213-css",".viewport{top:auto!important}","pb-sixfix-pot-start","main.js?sixfix=1"]],
 ["/ginkgo",["pb-sixfix-20261213-css","gfix=221","intro-comic-image","height:auto!important"]],
 ["/floor",["id=\"crownStatus\"","♛ 왕","♕ Q","ability-target","연속 공격 종료","front=pos(2+n,1)","option,true)-25"]],
 ["/modules/ginkgo/board-view.js",["const writes"]],
 ["/modules/ginkgo/main.js?gfix=221",["renderLocalState._cells","board-view.js?sixfix=1"]],
 ["/modules/shared/ui-components.js?sixfix=1",["setTimeout(r, 700)"]],
 ["/modules/potbreaker/main.js?sixfix=1",["i<50&&!window.loadPyodide"]],
];
for(const [p,markers] of checks){
 const res=await worker.fetch(new Request("https://potbreaker.com"+p),env,{}); const body=await res.text();
 for(const m of markers){const ok=res.status===200&&body.includes(m); console.log("SIXFIX",p,m,ok?"OK":"MISSING"); if(!ok)fail++;}
 if(p==="/floor"&&(body.match(/pagead2\.googlesyndication/g)||[]).length!==0){console.log("SIXFIX floor ads FAIL");fail++;}
}
console.log(fail === 0 ? "ALL PASS" : `FAILURES=${fail}`);
process.exit(fail === 0 ? 0 : 1);
