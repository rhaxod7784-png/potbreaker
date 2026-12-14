import worker from "../build/production-ability-indexing-v1.0.94.mjs";
const env={POTBREAKER_DB:{prepare:()=>({bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})}),all:async()=>({results:[]}),first:async()=>null})}};
let fail=0; const check=(c,l)=>{if(!c){console.log("FAIL",l);fail++}};
for(const p of ["/floor","/guide/floor","/guide/strategy"]){
  const r=await worker.fetch(new Request("https://potbreaker.com"+p),env,{});
  const t=await r.text();
  check(r.status===200,p+" status");
  check(r.headers.get("x-pb-floor-ability")==="20261214",p+" floor header "+r.headers.get("x-pb-floor-ability"));
  check(r.headers.get("x-pb-indexing")==="1",p+" indexing header");
  console.log(p,r.status,"floor-hdr",r.headers.get("x-pb-floor-ability"),"idx-hdr",r.headers.get("x-pb-indexing"));
  if(p==="/floor") for(const s of ["ABILITY_LIMIT={gimyo:2,keuda:3,yi:3,ho:1}","우다다 도약","몸통 박치기","지원 요청","제물 왕탈환","leapOptions","pushOptions","reviveCell"]) check(t.includes(s),"/floor missing "+s);
  if(p==="/guide/floor") check(t.includes("우다다 도약은 인접한 적을"),"guide/floor new copy");
  if(p==="/guide/strategy") check(t.includes("크다의 몸통 박치기와 이 대리의 지원 요청은 세 번"),"guide/strategy new copy");
}
for(const p of ["/robots.txt","/sitemap.xml","/health","/guide","/floor/","/contact/"]){
  const r=await worker.fetch(new Request("https://potbreaker.com"+p),env,{});
  const t=await r.text();
  console.log(p,r.status,"loc",r.headers.get("location"),"x-robots",r.headers.get("x-robots-tag"),"len",t.length);
  if(p==="/robots.txt"){check(t.includes("Allow: /"),"robots allow");check(t.includes("sitemap"),"robots sitemap ref");}
  if(p==="/sitemap.xml"){check((t.match(/<loc>/g)||[]).length===26,"sitemap 26 urls got "+(t.match(/<loc>/g)||[]).length);check(t.includes("https://potbreaker.com/guide<"),"sitemap /guide");}
  if(p==="/health") check(t.includes('"version":"1.0.94"'),"health version "+t);
  if(p.endsWith("/")&&p!=="/") check(r.status===308,p+" 308");
}
console.log(fail?("FAILURES "+fail):"FLOOR+INDEXING COMBINED ALL PASS");
process.exit(fail?1:0);
