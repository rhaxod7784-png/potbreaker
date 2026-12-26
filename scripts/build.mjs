// Assemble canonical live bundle from parts + SHA assert vs MANIFEST.
import {readFileSync, writeFileSync, mkdirSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const man=JSON.parse(readFileSync('cloudflare/live/MANIFEST.json','utf8'));
const parts=readdirSync('cloudflare/live/parts').filter(f=>f.startsWith('worker.part-')).sort();
const buf=Buffer.concat(parts.map(f=>readFileSync('cloudflare/live/parts/'+f)));
const sha=createHash('sha256').update(buf).digest('hex');
if(sha!==man.sha256||buf.length!==man.bytes){console.error('SHA MISMATCH',sha,buf.length);process.exit(1);}
mkdirSync('build',{recursive:true}); writeFileSync('build/worker.js',buf);
console.log('BUILD OK',buf.length,'bytes sha256',sha);
