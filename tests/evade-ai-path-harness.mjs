// Evade via the REAL AI turn path (queueAI -> aiScore -> act), human gimyo.
// EXPECT=bug   -> #254: AI keuda suppresses bite vs human knight (-500), no evade UI
// EXPECT=fixed -> bite happens, evade UI appears before bite resolves
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:8836';
const EXPECT = process.env.EXPECT || 'fixed';
const exe = await chromium.executablePath();
const browser = await pw.launch({ executablePath: exe, args: chromium.args });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem('floor_locale', 'ko'); } catch {} });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto(base + '/floor', { waitUntil: 'load' }); await page.waitForTimeout(700);
await page.click('#storyBtn'); await page.waitForTimeout(300);
await page.click('#chooseBtn'); await page.waitForTimeout(300);
await page.click('#playBtn'); await page.waitForTimeout(1000);
let fail = 0; const check = (c, l) => { console.log(c ? 'PASS' : 'FAIL', l); if (!c) fail++; };

// human gimyo team0, AI keuda team1 to move; keuda pawn next to gimyo knight
async function setupAI(pieces, extra = {}) {
  await page.evaluate(({ pieces, extra }) => {
    if (typeof aiId !== 'undefined' && aiId) clearTimeout(aiId);
    game.characters = ['gimyo', 'keuda', 'yi', 'ho'];
    game.mode = 'ai'; game.team = 1; game.phase = 'playing'; game.winner = null;
    game.selected = null; game.armed = false; game.comboRemaining = 0; game.pendingExtra = false;
    game.pendingEvade = null; game.evadeDeclined = false;
    game.gimyoUses = extra.uses || [0, 0, 0, 0];
    game.abilityUsed = [false, false, false, false];
    game.crownHolder = extra.crownHolder ?? null; game.crownOwner = extra.crownOwner ?? null;
    game.crownAt = pos(5, 5); game.items = new Map();
    game.alive = [true, true, true, true]; game.handoff = false;
    game.remaining = 60; game.graceUntil = performance.now() + 60000;
    game.turn = 1; game.rounds = extra.rounds || 0; game.roundSteps = 0; game.aiRecent = [];
    game.pieces = pieces.map(p => ({ id: p.id, team: p.team, at: pos(p.x, p.y), role: p.role }));
    if (!game.pieces.some(p => p.role === 'king') && game.crownHolder === null)
      game.pieces.push({ id: -1, team: -1, at: pos(5, 5), role: 'king' });
    game.lastMove = null; render(); queueAI();
  }, { pieces, extra });
  await page.waitForTimeout(1100); // queueAI fires at 650ms
}
const state = () => page.evaluate(() => ({
  uses: [...game.gimyoUses], team: game.team,
  pending: game.pendingEvade ? { cells: [...game.pendingEvade.cells], destination: game.pendingEvade.destination } : null,
  pieces: game.pieces.map(p => ({ id: p.id, team: p.team, x: p.at % 11, y: Math.floor(p.at / 11), role: p.role })),
  crownHolder: game.crownHolder, crownOwner: game.crownOwner,
  evadeCells: document.querySelectorAll('.pb-evade-cell').length,
  declineVisible: (() => { const b = document.querySelector('#pb-evade-decline'); return !!b && b.style.display !== 'none'; })(),
  hint: document.querySelector('#skillHint')?.textContent,
  chip: document.querySelector('#pb-ability-count')?.textContent,
}));
const clickCell = async (x, y) => {
  await page.evaluate(({ x, y }) => { document.querySelector('#board').children[y * 11 + x].click(); }, { x, y });
  await page.waitForTimeout(200);
};
const others = [{ id: 20, team: 2, x: 0, y: 0, role: 'basic' }, { id: 30, team: 3, x: 10, y: 0, role: 'basic' }];
const basePieces = [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others];

// charges 3 (uses 0): evade UI must appear via AI path
await setupAI(basePieces, { uses: [0, 0, 0, 0] });
let s = await state(); console.log('charges3 pending', s.pending, 'evadeCells', s.evadeCells, 'chip', s.chip);
if (EXPECT === 'bug') {
  check(!s.pending, 'BUG REPRODUCED: AI keuda never bites evadable human knight, evade UI never appears');
  await browser.close(); console.log(fail === 0 ? 'REPRO OK' : 'REPRO FAILED'); process.exit(fail ? 1 : 0);
}
check(!!s.pending && s.evadeCells > 0 && s.declineVisible, 'charges 3: AI bite pauses, evade UI visible before bite resolves');
check(s.pieces.some(p => p.id === 0 && p.x === 5 && p.y === 8), 'charges 3: gimyo knight not yet captured while choosing');
await page.screenshot({ path: 'screenshots/floor-evade-ai-path-390.png' });
await clickCell(4, 9); s = await state();
check(s.pieces.some(p => p.id === 0 && p.x === 4 && p.y === 9) && s.uses[0] === 2 && s.uses[1] === 1,
  'evade tap: escaped, leap -2, bite consumed, attacker whiffs');
check(s.pieces.some(p => p.id === 10 && p.x === 5 && p.y === 7), 'evade: keuda attacker stays');

// charges 2 (uses 1): still offered; decline via button -> bite lands
await setupAI(basePieces, { uses: [1, 0, 0, 0] });
s = await state(); check(!!s.pending, 'charges 2: evade offered');
await page.evaluate(() => document.querySelector('#pb-evade-decline').click()); await page.waitForTimeout(200);
s = await state();
check(!s.pieces.some(p => p.id === 0) && s.uses[0] === 1 && s.uses[1] === 1, 'decline: bite lands, leap charges kept');

// charges 1 (uses 2): no evade (needs 2), bite lands
await setupAI(basePieces, { uses: [2, 0, 0, 0] });
s = await state(); console.log('charges1 pending', s.pending, 'uses', s.uses);
check(!s.pending && !s.pieces.some(p => p.id === 0), 'charges 1: no evade offered, bite lands');

// charges 0 (uses 3): no evade, bite lands
await setupAI(basePieces, { uses: [3, 0, 0, 0] });
s = await state();
check(!s.pending && !s.pieces.some(p => p.id === 0), 'charges 0: no evade offered, bite lands');

// surrounded (no empty adjacent), charges 3: no evade, bite lands
const surround = [];
for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
  if (!dx && !dy) continue; if (dx === 0 && dy === -1) continue;
  surround.push({ id: 40 + surround.length, team: 2, x: 5 + dx, y: 8 + dy, role: 'basic' });
}
await setupAI([{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...surround, { id: 30, team: 3, x: 10, y: 0, role: 'basic' }], { uses: [0, 0, 0, 0] });
s = await state();
check(!s.pending && !s.pieces.some(p => p.id === 0), 'surrounded: no evade offered, bite lands');

// king-holder human gimyo, charges 3: keuda KNIGHT bites (normal capture of
// king is hierarchy-blocked for a knight, so bite is the capture path);
// evade offered, crown kept after evade. (A keuda pawn would normal-capture
// the holder instead - evade is bite-only by design, stated in hint/guide.)
await setupAI([{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'special' }, ...others],
  { uses: [0, 0, 0, 0], crownHolder: 0, crownOwner: 0 });
s = await state(); check(!!s.pending, 'king-holder: evade offered via AI path');
await clickCell(4, 9); s = await state();
check(s.pieces.some(p => p.id === 0 && p.x === 4 && p.y === 9) && s.crownHolder === 0 && s.crownOwner === 0,
  'king-holder evade: escaped with crown kept');

await browser.close();
console.log(fail === 0 ? 'ALL PASS' : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
