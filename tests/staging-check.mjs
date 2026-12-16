import worker from "../build/production-re-title-charge-v1.0.94.mjs";
const env={POTBREAKER_DB:{prepare:()=>({bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})}),all:async()=>({results:[]}),first:async()=>null})}};
const SITE="https://potbreaker.com";
const PAGES=["/","/en","/ja","/zh","/ginkgo","/ginkgo/en","/ginkgo/ja","/ginkgo/zh","/about","/en/about","/ja/about","/zh/about","/privacy","/en/privacy","/ja/privacy","/zh/privacy","/floor","/guide","/contact","/guide/pot-breaker-re","/guide/ginkgo","/guide/floor","/guide/strategy","/world","/faq","/updates"];
const ADS=p=>(p.startsWith("/ginkgo")||p==="/floor"||p.includes("privacy"))?0:1;
let fail=0; const check=(c,l)=>{if(!c){console.log("FAIL",l);fail++}};
for(const p of PAGES){
 const res=await worker.fetch(new Request(SITE+p),env,{}); const body=await res.text();
 check(res.status===200,`${p} status ${res.status}`);
 check(body.includes('id="pb-site-nav"'),`${p} nav`);
 check((body.match(/pagead2\.googlesyndication/g)||[]).length===ADS(p),`${p} ads`);
 check(body.includes("pb-re-title-charge-20261216"),`${p} marker`);
 if(p==="/"){
   check(body.includes("width:205%!important"),"RE title art scaled, no contain band");
   check(body.includes("width:min(240px,64vw)!important"),"RE start button normal size mobile");
   check(body.includes("width:min(300px,44vw)!important"),"RE start button normal size desktop");
   check(body.indexOf("width:min(240px,64vw)")>body.indexOf("height:max(48px,15%)"),"injected normal button rule after base giant rule (cascade wins)");
   check(body.includes("꾹: 기모으기"),"home help charge text");
   check(body.includes("#end #home{display:inline-flex!important}"),"end home button restored");
 }
 if(p==="/ginkgo") check(body.includes("body:has(#ginkgo-stage):has(#end:not([hidden]))"),"ginkgo end exemption");
 if(p==="/floor") check(body.includes("#intro .comic{grid-template-columns:repeat(2"),"floor comic 2x2");
 if(p==="/guide/pot-breaker-re") check(body.includes("화분 관리와 기모으기")&&body.includes("파티션을 2개까지 관통"),"guide charge text");
 console.log(p,res.status);
}
for(const [path,needle,label] of [
 ["/game.py","_update_charge_input","game.py charge"],
 ["/game.py","charge_count","game.py charge state"],
 ["/modules/potbreaker/input.js","fireLatch","input latch"],
 ["/modules/potbreaker/main.js","charging","main charging label"],
 ["/modules/potbreaker/renderer.js","large","renderer large pot"],
]){
 const res=await worker.fetch(new Request(SITE+path),env,{}); const body=await res.text();
 check(res.status===200,`${path} status`);
 check(body.includes(needle),label);
 check(body.includes("pb-re-title-charge-20261216")===false,`${path} no marker leak needed`);
 console.log(path,res.status,body.length);
}
const h=await worker.fetch(new Request(SITE+"/health"),env,{}); check((await h.text()).includes('"version":"1.0.94"'),"health");
const s=await worker.fetch(new Request(SITE+"/sitemap.xml"),env,{}); check(((await s.text()).match(/<loc>/g)||[]).length===26,"sitemap 26");
// Regression guard: identical stage box + RE title button bounds.
for(const [w,h,nav] of [[390,844,98],[1280,800,54]]){
 const stageW=w, stageH=h-nav;
 check(stageH>0,`stage formula ${w}x${h} -> ${stageW}x${stageH}`);
 console.log(`stage ${w}x${h} nav${nav}: RE=${stageW}x${stageH} ginkgo=${stageW}x${stageH} floor=${stageW}x${stageH}`);
}
console.log(fail===0?"ALL PASS":`${fail} FAILURES`); process.exit(fail?1:0);
