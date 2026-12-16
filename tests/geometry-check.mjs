// Regression guard: RE title has exactly ONE visible start control (the pill
// drawn in the art) and the transparent #openIntro hit-area tracks it.
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:8794';
const exe = await chromium.executablePath();
const browser = await pw.launch({ executablePath: exe, args: chromium.args });
let fail = 0;
const check = (c, l) => { if (!c) { console.log('FAIL', l); fail++; } };
// Drawn pill bounds in the 1448x1086 art (measured from /_pb_inline/v217/1.webp).
const PILL = { x0: 0.3715, x1: 0.6285, y0: 0.4273, y1: 0.4954 };
for (const [w, h] of [[390,844],[768,1024],[1280,800],[1920,1080],[1024,768],[700,900],[701,900]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const g = await page.evaluate(() => {
    const r = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const btn = document.querySelector('#title .home-start');
    const cs = getComputedStyle(btn);
    const visibleStarts = [...document.querySelectorAll('#title button, #title a')]
      .filter(e => /게임 시작/.test(e.textContent) && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none')
      .map(e => ({ id: e.id, bg: getComputedStyle(e).backgroundImage, color: getComputedStyle(e).color }));
    return { stage: r('.stage'), art: r('#title .title-illustration'), start: r('#title .home-start'),
             ranking: r('#title .home-ranking'), links: r('#title .site-info-links'),
             bg: cs.backgroundImage, bgColor: cs.backgroundColor, color: cs.color, fontSize: cs.fontSize,
             borderTopWidth: cs.borderTopWidth, cursor: cs.cursor, visibleStarts,
             titleHidden: document.querySelector('#title').classList.contains('hidden') };
  });
  const drawn = { x: g.art.x + PILL.x0 * g.art.w, y: g.art.y + PILL.y0 * g.art.h,
                  w: (PILL.x1 - PILL.x0) * g.art.w, h: (PILL.y1 - PILL.y0) * g.art.h };
  const cx = g.start.x + g.start.w / 2, dcx = drawn.x + drawn.w / 2;
  const cy = g.start.y + g.start.h / 2, dcy = drawn.y + drawn.h / 2;
  console.log(`${w}x${h} stage=${Math.round(g.stage.w)}x${Math.round(g.stage.h)} art=${Math.round(g.art.x)},${Math.round(g.art.y)} ${Math.round(g.art.w)}x${Math.round(g.art.h)} hit=${Math.round(g.start.x)},${Math.round(g.start.y)} ${Math.round(g.start.w)}x${Math.round(g.start.h)} drawn=${Math.round(drawn.x)},${Math.round(drawn.y)} ${Math.round(drawn.w)}x${Math.round(drawn.h)}`);
  check(g.visibleStarts.length === 1, `${w} exactly one start control in DOM (${g.visibleStarts.length})`);
  check(g.bg === 'none' && (g.bgColor === 'rgba(0, 0, 0, 0)' || g.bgColor === 'transparent'), `${w} hit-area paints no background (${g.bg}/${g.bgColor})`);
  check(g.color === 'rgba(0, 0, 0, 0)' || g.color === 'transparent', `${w} hit-area text invisible (${g.color})`);
  check(g.borderTopWidth === '0px', `${w} hit-area no border`);
  check(Math.abs(cx - dcx) <= 2, `${w} hit center x tracks drawn pill (${cx} vs ${dcx})`);
  check(Math.abs(cy - dcy) <= 2, `${w} hit center y tracks drawn pill (${cy} vs ${dcy})`);
  check(Math.abs(g.start.w - drawn.w) <= 3, `${w} hit width = drawn width`);
  check(g.start.h >= 48, `${w} hit height >=48 (${g.start.h})`);
  check(g.start.y >= g.art.y + 0.40 * g.art.h, `${w} hit area below subtitle (no title cover)`);
  // Title text span in art approx x 31-72%, y 8-40%: must be inside viewport.
  check(g.art.x + 0.31 * g.art.w >= -1 && g.art.x + 0.72 * g.art.w <= w + 1, `${w} title horizontally inside viewport`);
  check(g.ranking.y + g.ranking.h <= h && g.links.y + g.links.h <= h, `${w} ranking/links inside viewport`);
  await page.close();
}
// Click + keyboard start flow at desktop and mobile.
for (const [w, h, mode] of [[1280,800,'click'],[390,844,'click'],[1280,800,'keyboard']]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.waitForTimeout(900);
  if (mode === 'click') await page.click('#openIntro');
  else { await page.focus('#openIntro'); await page.keyboard.press('Enter'); }
  await page.waitForTimeout(700);
  const state = await page.evaluate(() => ({
    titleHidden: document.querySelector('#title').classList.contains('hidden'),
    introVisible: [...document.querySelectorAll('section,div')].some(e => e.id === 'intro' && !e.hidden && getComputedStyle(e).display !== 'none'),
    bodyClass: document.body.className,
  }));
  console.log(`start-flow ${w}x${h} ${mode}`, JSON.stringify(state));
  check(state.titleHidden || state.introVisible, `start flow ${mode} ${w} leaves title`);
  await page.close();
}
await browser.close();
console.log(fail === 0 ? 'ALL PASS' : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
