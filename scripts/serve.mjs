import http from 'node:http';
import fs from 'node:fs';
const buildPath = process.argv[2];
const port = Number(process.argv[3]||8831);
const worker = (await import(buildPath)).default;
const env={POTBREAKER_DB:{prepare:()=>({bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})}),all:async()=>({results:[]}),first:async()=>null})}};
http.createServer(async (req,res)=>{
  try{
    const url='https://potbreaker.com'+req.url;
    let body; if(req.method!=='GET'&&req.method!=='HEAD'){ const chunks=[]; for await(const c of req) chunks.push(c); body=Buffer.concat(chunks); }
    const r=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body:body&&body.length?body:undefined}),env,{waitUntil(){}});
    res.writeHead(r.status,Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){ res.writeHead(500); res.end(String(e&&e.stack||e)); }
}).listen(port,'127.0.0.1',()=>console.log('serving',buildPath,port));
