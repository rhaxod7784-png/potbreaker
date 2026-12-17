import worker from "../build/production-leap-fix-v1.0.94.mjs";
const env={POTBREAKER_DB:{prepare:()=>({bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})}),all:async()=>({results:[]}),first:async()=>null})}};
const SITE="https://potbreaker.com";
const PAGES=["/","/en","/ja","/zh","/ginkgo","/ginkgo/en","/ginkgo/ja","/ginkgo/zh","/about","/en/about","/ja/about","/zh/about","/privacy","/en/privacy","/ja/privacy","/zh/privacy","/floor","/guide","/contact","/guide/pot-breaker-re","/guide/ginkgo","/guide/floor","/guide/strategy","/world","/faq","/updates"];
const ADS=p=>(p.startsWith("/ginkgo")||p==="/floor"||p.includes("privacy"))?0:1;
const HOME=["/","/en","/ja","/zh"];
let fail=0; const check=(c,l)=>{if(!c){console.log("FAIL",l);fail++}};
for(const p of PAGES){
 const res=await worker.fetch(new Request(SITE+p),env,{}); const body=await res.text();
 check(res.status===200,`${p} status ${res.status}`);
 check(body.includes('id="pb-site-nav"'),`${p} nav`);
 check(body.includes("pb-unified-frame-20261216-css"),`${p} unified frame`);
 check(body.includes("pb-skills-fix2-20261217-css"),`${p} skills fix2`);
 check(body.includes("pb-unify-20261217-css"),`${p} unify css`);
 check(body.includes("--pb-frame-w:min(100vw"),`${p} frame vars`);
 check((body.match(/pagead2\.googlesyndication/g)||[]).length===ADS(p),`${p} ads`);
 check(body.includes("pb-re-title-charge-20261216"),`${p} #246 marker kept`);
 check(body.includes("pb-re-fix2-20261216-css")===HOME.includes(p),`${p} re-fix2 scope`);
 check(body.includes("pb-ginkgo-fix2-20261216-css")===p.startsWith("/ginkgo"),`${p} ginkgo-fix2 scope`);
 check(body.includes("pb-floor-fix2-20261216-css")===(p==="/floor"),`${p} floor-fix2 scope`);
 check(body.includes("pb-unify-20261217-ginkgo-js")===p.startsWith("/ginkgo"),`${p} unify ginkgo js scope`);
 check(body.includes("pb-unify-20261217-floor-js")===(p==="/floor"),`${p} unify floor js scope`);
 check(body.includes("pb-no-plabel-20261217-css")===(p==="/floor"),`${p} no-plabel css scope`);
 if(p==="/floor") check(body.includes("#board .cell .team-mark{display:none!important}"),"team-mark hidden rule");
 check(body.includes("pb-keuda-bite-20261217")===["/floor","/guide/floor","/guide/strategy"].includes(p),`${p} keuda-bite scope`);
 check(body.includes("pb-keuda-bite1-20261217")===["/floor","/guide/floor","/guide/strategy"].includes(p),`${p} keuda-bite1 scope`);
 check(body.includes("pb-floor-evade-20261217")===["/floor","/guide/floor","/guide/strategy"].includes(p),`${p} floor-evade scope`);
 check(body.includes("pb-leap-fix-20261217")===["/floor","/guide/floor","/guide/strategy"].includes(p),`${p} leap-fix scope`);
 check(!body.includes("적/너머 칸을 누르면 도약")&&!body.includes("적이나 그 너머 빈칸을 누르면"),`${p} no enemy-tap-leap text left`);
 check(!body.includes("박치기"),`${p} no push text left`);
 if(p==="/floor"){check(body.includes("biteOptions")&&!body.includes("pushOptions"),"bite replaces push");check(body.includes("ABILITY_LIMIT={gimyo:3,keuda:1,yi:2,ho:1}"),"limits leap3/bite1/summon2/ho1");check(body.includes("물어뜯기 · 한 칸 격파 · 1회"),"bite label 1회");check(body.includes("우다다 도약 · 3회")&&body.includes("지원 요청 · 2회"),"leap3/summon2 labels");check(!body.includes("우다다 도약 · 2회")&&!body.includes("지원 요청 · 3회")&&!body.includes("물어뜯기 · 2회")&&!body.includes("Bite · Twice"),"no stale counts left");check(body.includes("pendingEvade")&&body.includes("resolveEvade")&&body.includes("회피 안 함"),"evade logic+UX present");}
 if(p==="/guide/floor"){check(body.includes("도약은 보라색 ✦ 너머 빈칸(도약 표시)을 눌러야 발동"),"guide floor leap landing only");check(body.includes("회피는 물어뜯기에만 발동하고 일반 격파에는 발동하지 않으며"),"guide floor evade bite-only");check(body.includes("한 게임에 세 번 쓸 수 있습니다. 크다의 물어뜯기가 기묘 말을 노릴 때는"),"guide floor leap3+evade");check(body.includes("지원 요청은 본진 빈칸에 폰 1개를 소환하며 한 게임에 두 번"),"guide floor summon2");}
 if(p==="/guide/strategy"){check(body.includes("우다다 도약은 한 게임에 세 번, 이 대리의 지원 요청은 두 번"),"guide strategy leap3/summon2");check(body.includes("도약 두 번을 소모해 인접한 빈칸으로 회피"),"guide strategy evade");}
 if(HOME.includes(p)){
   check((body.match(/id="openIntro"/g)||[]).length===1,`${p} exactly one #openIntro`);
   if(p==="/") check(body.includes("꾹: 기모으기"),"charge help kept");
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
const h=await worker.fetch(new Request(SITE+"/health"),env,{}); const hb=await h.text();
check(hb.includes('"version":"1.0.94"'),"health version"); console.log("/health",hb.slice(0,200));
const s=await worker.fetch(new Request(SITE+"/sitemap.xml"),env,{}); check(((await s.text()).match(/<loc>/g)||[]).length===26,"sitemap 26");
console.log(fail===0?"ALL PASS":`${fail} FAILURES`); process.exit(fail?1:0);
