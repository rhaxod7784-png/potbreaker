import worker from "../build/production-unified-frame-v1.0.94.mjs";
const env={POTBREAKER_DB:{prepare:()=>({bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})}),all:async()=>({results:[]}),first:async()=>null})}};
const SITE="https://potbreaker.com";
const PAGES=["/","/en","/ja","/zh","/ginkgo","/ginkgo/en","/ginkgo/ja","/ginkgo/zh","/about","/en/about","/ja/about","/zh/about","/privacy","/en/privacy","/ja/privacy","/zh/privacy","/floor","/guide","/contact","/guide/pot-breaker-re","/guide/ginkgo","/guide/floor","/guide/strategy","/world","/faq","/updates"];
const ADS=p=>(p.startsWith("/ginkgo")||p==="/floor"||p.includes("privacy"))?0:1;
const HOME=["/","/en","/ja","/zh"];
let fail=0; const check=(c,l)=>{if(!c){console.log("FAIL",l);fail++}};
for(const p of PAGES){
 const res=await worker.fetch(new Request(SITE+p),env,{}); const body=await res.text();
 check(res.status===200,`${p} status ${res.status}`);
 check(body.includes('id="pb-site-nav"'),`${p} nav`); check(body.includes("pb-unified-frame-20261216-css"),`${p} unified frame`); check(body.includes("--pb-frame-w:min(100vw"),`${p} frame vars`); check(body.includes("grid-template-columns:repeat(3,minmax(0,1fr)) 88px 88px 88px"),`${p} nav grid`);
 check((body.match(/pagead2\.googlesyndication/g)||[]).length===ADS(p),`${p} ads`);
 check(body.includes("pb-re-title-charge-20261216"),`${p} #246 marker kept`);
 if(HOME.includes(p)){
   check(body.includes("pb-re-single-button-20261216"),`${p} single-button marker`);
   // Regression guard: exactly one start control, and it must be the
   // transparent hit-area (no visible second HTML button).
   check((body.match(/id="openIntro"/g)||[]).length===1,`${p} exactly one #openIntro`);
   check(body.includes("#title button.home-start.start-art-button{"),`${p} hit-area rule`);
   check(body.includes("background:transparent!important"),`${p} hit-area transparent`);
   check(body.includes("--pb-art-w:min(100cqw,133.333cqh)"),`${p} art geometry vars`);
   check(body.indexOf("pb-re-single-button-20261216-css")>body.indexOf("pb-re-title-charge-20261216-css"),`${p} single-button CSS after #246 CSS (cascade wins)`);
   if(p==="/") check(body.includes("꾹: 기모으기"),"charge help kept");
 } else {
   check(!body.includes("pb-re-single-button-20261216-css"),`${p} no single-button CSS leak`);
 }
 console.log(p,res.status);
}
for(const [path,needle,label] of [
 ["/game.py","_update_charge_input","game.py charge kept"],
 ["/modules/potbreaker/input.js","fireLatch","input latch kept"],
]){
 const res=await worker.fetch(new Request(SITE+path),env,{}); const body=await res.text();
 check(res.status===200,`${path} status`); check(body.includes(needle),label);
 console.log(path,res.status,body.length);
}
const h=await worker.fetch(new Request(SITE+"/health"),env,{}); check((await h.text()).includes('"version":"1.0.94"'),"health");
const s=await worker.fetch(new Request(SITE+"/sitemap.xml"),env,{}); check(((await s.text()).match(/<loc>/g)||[]).length===26,"sitemap 26");
console.log(fail===0?"ALL PASS":`${fail} FAILURES`); process.exit(fail?1:0);
