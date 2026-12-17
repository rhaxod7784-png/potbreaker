import worker from "../build/production-overtime-newart-v1.0.94.mjs";
// in-memory D1 stub for overtime_rankings
const rows=[];
const env={POTBREAKER_DB:{prepare:(sql)=>({bind:(...a)=>({all:async()=>({results:rows}),first:async()=>null,run:async()=>{
  if(sql.startsWith('INSERT'))rows.push({nickname:a[0],character:a[1],survival_ms:a[2],level:a[3],kills:a[4]});
  return{}}}),all:async()=>({results:rows.slice().sort((x,y)=>y.survival_ms-x.survival_ms)}),first:async()=>null,run:async()=>({})})}};
const SITE="https://potbreaker.com";
const PAGES=["/","/en","/ja","/zh","/ginkgo","/ginkgo/en","/ginkgo/ja","/ginkgo/zh","/about","/en/about","/ja/about","/zh/about","/privacy","/en/privacy","/ja/privacy","/zh/privacy","/floor","/guide","/contact","/guide/pot-breaker-re","/guide/ginkgo","/guide/floor","/guide/strategy","/world","/faq","/updates","/overtime","/guide/overtime"];
const ADS=p=>(p.startsWith("/ginkgo")||p==="/floor"||p==="/overtime"||p.includes("privacy"))?0:1;
let fail=0; const check=(c,l)=>{if(!c){console.log("FAIL",l);fail++}};
for(const p of PAGES){
 const res=await worker.fetch(new Request(SITE+p),env,{}); const body=await res.text();
 check(res.status===200,`${p} status ${res.status}`);
 check(body.includes('id="pb-site-nav"'),`${p} nav`);
 check((body.match(/pb-nav-game/g)||[]).length>=4,`${p} 4 game nav items`);
 check(body.includes('href="/overtime"'),`${p} overtime nav link`);
 check((body.match(/pagead2\.googlesyndication/g)||[]).length===ADS(p),`${p} ads=${ADS(p)}`);
 if(p==="/overtime"){
   for(const n of ["야근 브레이커","기기묘묘","롤링썬더","폭죽타임","호작도","냥냥펀치","깡철이","천조국의 영광","산군","아... 꿈이었다고?","좀비가 가득하잖아","크다부장 뚝"])
     check(body.includes(n),`overtime contains ${n}`);
 }
 if(p==="/guide/overtime")check(body.includes("야근 브레이커 가이드"),"guide overtime title");
 console.log(p,res.status);
}
const h=await worker.fetch(new Request(SITE+"/health"),env,{}); const hb=await h.text();
check(hb.includes('"version":"1.0.94"'),"health version"); console.log("/health",hb.slice(0,120));
const s=await worker.fetch(new Request(SITE+"/sitemap.xml"),env,{}); const sb=await s.text();
check((sb.match(/<loc>/g)||[]).length===28,"sitemap 28");
check(sb.includes("https://potbreaker.com/overtime"),"sitemap overtime");
// ranking API round-trip
let r=await worker.fetch(new Request(SITE+"/api/overtime/rankings",{method:"POST",headers:{"content-type":"application/json"},
 body:JSON.stringify({nickname:"테스트",character:"gimyo",survival_ms:185000,level:14,kills:321})}),env,{});
check(r.status===200,"ranking POST "+r.status);
r=await worker.fetch(new Request(SITE+"/api/overtime/rankings",{method:"POST",headers:{"content-type":"application/json"},
 body:JSON.stringify({nickname:"",character:"bad",survival_ms:-1})}),env,{});
check(r.status===400,"ranking invalid rejected "+r.status);
r=await worker.fetch(new Request(SITE+"/api/overtime/rankings"),env,{});
const d=await r.json();
check(d.rankings.length===1&&d.rankings[0].nickname==="테스트"&&d.rankings[0].survival_ms===185000,"ranking GET round-trip");
console.log(fail===0?"ALL PASS":`${fail} FAILURES`); process.exit(fail?1:0);
