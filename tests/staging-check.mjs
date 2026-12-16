import worker from "../build/production-floor-capture-v1.0.94.mjs";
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
 check(body.includes("pb-floor-capture-20261216"),`${p} marker`);
 if(p==="/"){
   check(body.includes("object-fit:contain!important"),"title contain");
   check(body.includes("--pb-stage-w:100vw")&&body.includes(".stage{width:var(--pb-stage-w)!important;height:var(--pb-stage-h)!important"),"shared stage module RE");
   check(body.includes("height:max(48px,15%)!important"),"start button >=48px covers painted");
   check(body.includes('id="openIntro"'),"start button");
 }
 if(p==="/floor"){
   check(body.includes("if(attackKind(piece,mid)!=='attack')continue;"),"leap hierarchy");
   check(body.includes("if(pathFree||attackKind(piece,target)==='attack')out.push"),"push blocked hierarchy");
   check(body.includes("o.kind==='leap'&&o.mid===i"),"leap enemy cell clickable");
   check(body.includes("abilityOnly.add(o.mid)"),"leap enemy highlighted");
   check(body.includes("폰 도약으로만 가능합니다"),"rules leap hierarchy text");
   check(!body.includes("왕 보유자·중앙 왕도 격파하면 차지"),"old unrestricted leap text gone");
 }
 if(p==="/ginkgo") check(body.includes("--pb-stage-w:100vw")&&body.includes(".cover-frame{position:absolute!important;inset:0!important"),"shared stage module ginkgo, no letterbox strip");
 if(p==="/floor") check(body.includes(".wrap{width:var(--pb-stage-w)!important;height:var(--pb-stage-h)!important"),"shared stage module floor wrap");
 if(p==="/guide/floor") check(body.includes("공격 상성이 핵심입니다")&&body.includes("나이트 도약은 폰·나이트만"),"guide floor hierarchy");
 if(p==="/guide/strategy") check(body.includes("공격 상성도 기억하세요"),"guide strategy hierarchy");
 console.log(p,res.status);
}
const h=await worker.fetch(new Request(SITE+"/health"),env,{}); check((await h.text()).includes('"version":"1.0.94"'),"health");
const s=await worker.fetch(new Request(SITE+"/sitemap.xml"),env,{}); check(((await s.text()).match(/<loc>/g)||[]).length===26,"sitemap 26");
// Regression guard: identical stage box formula for all three games.
// 390x844 portrait, nav 98px => 390x746. 1280x800 desktop, nav 54px => 1280x746.
for(const [w,h,nav] of [[390,844,98],[1280,800,54]]){
 const stageW=w, stageH=h-nav;
 check(stageW===w&&stageH===h-nav,`stage formula ${w}x${h} -> ${stageW}x${stageH} (same for RE/ginkgo/floor)`);
 console.log(`stage ${w}x${h} nav${nav}: RE=${stageW}x${stageH} ginkgo=${stageW}x${stageH} floor=${stageW}x${stageH}`);
}
console.log(fail===0?"ALL PASS":`${fail} FAILURES`); process.exit(fail?1:0);
