// Dead-code removal transform, mirrors build_deadcode.py exactly.
// Used inside Cloudflare execute: fetch live, transform, SHA-assert, PUT.
export async function sha256hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const URI_RE = /data:image\/(?:webp|png);base64,[A-Za-z0-9+/=]+/g;
async function dedupeRegion(text, startMarker, endMarker, expandStmt, label, endTrim = 0) {
  if (text.split(startMarker).length !== 2) throw new Error(label + ' start marker');
  const rs = text.indexOf(startMarker);
  if (text.split(endMarker).length !== 2) throw new Error(label + ' end marker');
  const re = text.indexOf(endMarker) + endMarker.length - endTrim;
  let region = text.slice(rs, re);
  const counts = new Map();
  for (const u of region.match(URI_RE) || []) counts.set(u, (counts.get(u) || 0) + 1);
  const dups = [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[0].length - a[0].length);
  const consts = [], expansions = [];
  for (const [uri] of dups) {
    const h = (await sha256hex(uri)).slice(0, 8);
    const token = `__PB_IMG_${h}__`;
    if (text.includes(token)) throw new Error('token exists ' + token);
    consts.push(`const PB_IMG_${h} = "${uri}";`);
    expansions.push([token, h]);
    region = region.replaceAll(uri, token);
  }
  const header = `// pb-deadcode-20261228 ${label}: canonical copies of duplicate images\n` + consts.join('\n') + '\n';
  const footer = '\n' + expandStmt(expansions) + '\n';
  return text.slice(0, rs) + header + region + footer + text.slice(re);
}
export async function transformDeadcode(text) {
  const startMarker = '\n// pb-overtime-art-20261217\n';
  const endMarker = '\n// pb-overtime-newart-20261217\n';
  if (text.split(startMarker).length !== 2 || text.split(endMarker).length !== 2) throw new Error('art markers');
  const s = text.indexOf(startMarker), e = text.indexOf(endMarker);
  const segment = text.slice(s, e);
  if (!segment.trimEnd().endsWith('})();')) throw new Error('art segment end');
  if (!segment.includes('x-pb-overtime-art')) throw new Error('art header needle');
  const newart = text.slice(e, e + 1200000);
  if (!(newart.indexOf("path === '/overtime'") < newart.indexOf('previousFetch.call'))) throw new Error('newart intercept proof');
  text = text.slice(0, s) + '\n' + text.slice(e + 1);
  if (text.includes('pb-overtime-art')) throw new Error('art remains');
  if (text.includes('__PB_IMG_')) throw new Error('token preexists');
  text = await dedupeRegion(text, 'var PAGE = `',
    '\r\n`;\r\nvar GAME = `"""',
    ex => ex.map(([t, h]) => `PAGE = PAGE.replaceAll('${t}', PB_IMG_${h});`).join('\n'),
    're-page', '\r\nvar GAME = `"""'.length);
  const handlerMarker = "  const previousFetch = worker_default.fetch;\n  worker_default.fetch = async function (request, env, ctx) {\n    const url = new URL(request.url);\n    const path = url.pathname.replace(/\\/+$/, '') || '/';\n    if (request.method === 'GET' && path === '/overtime') {";
  text = await dedupeRegion(text, '// pb-overtime-newart-20261217\n', handlerMarker,
    ex => ex.map(([t, h]) => `  GAME_HTML = GAME_HTML.replaceAll('${t}', PB_IMG_${h});\n  GUIDE_HTML = GUIDE_HTML.replaceAll('${t}', PB_IMG_${h});`).join('\n'),
    'overtime-newart', handlerMarker.length);
  const na = text.indexOf('// pb-deadcode-20261228 overtime-newart');
  for (const name of ['GAME_HTML', 'GUIDE_HTML']) {
    const needle = `  const ${name} = "`;
    const idx = text.indexOf(needle, na);
    if (idx < 0) throw new Error('let convert ' + name);
    text = text.slice(0, idx) + `  let ${name} = "` + text.slice(idx + needle.length);
  }
  return text;
}
