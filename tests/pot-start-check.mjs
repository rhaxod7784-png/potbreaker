import worker from "../build/production-sixfix-v1.0.94.mjs";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire("/tmp/pb-jsdom/package.json");
const { JSDOM } = require("jsdom");
const env={POTBREAKER_DB:{prepare:()=>({bind:()=>({all:async()=>({results:[]}),first:async()=>null,run:async()=>({})}),all:async()=>({results:[]}),first:async()=>null})}};
async function get(p){const r=await worker.fetch(new Request("https://potbreaker.com"+p),env,{}); if(r.status!==200) throw new Error(p+" "+r.status); return r.text();}
let html=await get("/");
// Keep only sixfix fallback + POT_ASSETS inline scripts; external/module loaded manually below.
html=html.replace(/<script(?![^>]*id="pb-sixfix-pot-start")[^>]*>[\s\S]*?<\/script>/g,(m)=>m.includes("window.POT_ASSETS")?m:"");
const dir="/tmp/pb-start-modules"; fs.mkdirSync(dir+"/shared",{recursive:true}); fs.mkdirSync(dir+"/potbreaker",{recursive:true});
for(const [url,file] of [["/modules/shared/ui-components.js?sixfix=1","shared/ui-components.js"],["/modules/potbreaker/input.js","potbreaker/input.js"],["/modules/potbreaker/renderer.js?sixfix=1","potbreaker/renderer.js"],["/modules/potbreaker/main.js?sixfix=1","potbreaker/main.js"]]){
  let code=await get(url);
  code=code.replaceAll("../shared/ui-components.js?sixfix=1","../shared/ui-components.js").replaceAll("./renderer.js?sixfix=1","./renderer.js");
  fs.writeFileSync(path.join(dir,file),code);
}
const dom=new JSDOM(html,{url:"https://potbreaker.com/",runScripts:"dangerously",pretendToBeVisual:true});
const {window}=dom;
window.matchMedia=q=>({matches:q.includes("coarse"),media:q,addEventListener(){},removeEventListener(){}});
// Worst case from report: fullscreen request never settles on the phone.
window.document.documentElement.requestFullscreen=()=>new Promise(()=>{});
try{Object.defineProperty(window.screen,"orientation",{value:{lock:()=>new Promise(()=>{}),unlock(){}},configurable:true});}catch{}
window.HTMLCanvasElement.prototype.getContext=function(){return new Proxy({canvas:this,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:10})},{get:(t,k)=>k in t?t[k]:(()=>{}),set:(t,k,v)=>{t[k]=v;return true}});};
window.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({width:960,height:540,left:0,top:0,right:960,bottom:540,x:0,y:0,toJSON(){}});
window.Image=class{constructor(){this.complete=true;this.naturalWidth=100;this.naturalHeight=100;}};
window.AudioContext=class{constructor(){this.state="running";this.currentTime=0;this.destination={};}resume(){}};
const state={ammo:3,ammo_cap:3,boss_ammo:5,difficulty:"normal",player_hp:3,boss_hp:5,boss_hp_cap:5,player_dash_cd:0,notice:"",phase:"playing",walls:[],moving_walls:[],crow_bombs:[],crow_flight:null,pots:[],special_pots:[],mystery_pots:[],projectiles:[],boss:[17,5],boss_face:[-1,0],vision_radius:3.4,player:[1,5],pot_breaks:[],hits:[]};
window.loadPyodide=async()=>({runPythonAsync:async()=>{},runPython:()=>({state:()=>JSON.stringify(state),step:()=>JSON.stringify(state),destroy(){}})});
window.fetch=async(url)=>({ok:true,json:async()=>String(url).includes("/api/runs")?{run_id:"test-run"}:{visitor_id:"test-visitor"},text:async()=>"class PotBreaker: pass"});
globalThis.window=window; globalThis.document=window.document; globalThis.localStorage=window.localStorage;
globalThis.matchMedia=window.matchMedia; globalThis.screen=window.screen; globalThis.Image=window.Image;
globalThis.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),16); globalThis.cancelAnimationFrame=clearTimeout;
globalThis.devicePixelRatio=1; globalThis.loadPyodide=window.loadPyodide; globalThis.fetch=window.fetch;
await import(dir+"/potbreaker/main.js?check="+Date.now());
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const doc=window.document; await sleep(150);
console.log("before",doc.getElementById("title").className,doc.getElementById("intro").className,doc.getElementById("openIntro").disabled); doc.getElementById("openIntro").dispatchEvent(new window.MouseEvent("click",{bubbles:true})); await sleep(50); console.log("after",doc.getElementById("title").className,doc.getElementById("intro").className);
const introShown=!doc.getElementById("intro").classList.contains("hidden"); console.log("intro visible",introShown);
doc.getElementById("begin").dispatchEvent(new window.MouseEvent("click",{bubbles:true}));
await sleep(1800);
console.log("gamePanel visible",!doc.getElementById("gamePanel").classList.contains("hidden"));
console.log("loader hidden",doc.getElementById("loader").classList.contains("hidden"));
console.log("loadStatus",doc.getElementById("loadStatus").textContent);
console.log("canvas",doc.getElementById("board").width,doc.getElementById("board").height);
const ok=introShown && !doc.getElementById("gamePanel").classList.contains("hidden") && doc.getElementById("loader").classList.contains("hidden");
console.log(ok?"POT START PASS":"POT START FAIL");
process.exit(ok?0:1);
