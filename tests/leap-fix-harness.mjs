// Leap/bite/summon tap-ambiguity harness.
// EXPECT=bug   -> reproduce Jang's bug on the #254 build (adjacent-enemy tap leaps)
// EXPECT=fixed -> regression suite for the leap-fix build (normal intent always wins)
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:8835';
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

async function setup(characters, pieces, extra = {}) {
  await page.evaluate(({ characters, pieces, extra }) => {
    if (typeof aiId !== 'undefined' && aiId) clearTimeout(aiId);
    game.characters = characters;
    game.mode = 'local'; game.team = extra.team ?? 0; game.phase = 'playing'; game.winner = null;
    game.selected = null; game.armed = false; game.comboRemaining = 0; game.pendingExtra = false;
    game.pendingEvade = null; game.evadeDeclined = false;
    game.gimyoUses = extra.uses || [0, 0, 0, 0];
    game.abilityUsed = [false, false, false, false];
    game.crownHolder = null; game.crownOwner = null; game.crownAt = pos(5, 5);
    game.items = new Map(); game.alive = [true, true, true, true]; game.handoff = false;
    game.remaining = 60; game.graceUntil = performance.now() + 60000;
    game.turn = 1; game.rounds = 0; game.roundSteps = 0;
    game.pieces = pieces.map(p => ({ id: p.id, team: p.team, at: pos(p.x, p.y), role: p.role }));
    if (!game.pieces.some(p => p.role === 'king'))
      game.pieces.push({ id: -1, team: -1, at: pos(5, 5), role: 'king' });
    game.lastMove = null; render();
  }, { characters, pieces, extra });
  await page.waitForTimeout(200);
}
const clickCell = async (x, y) => {
  await page.evaluate(({ x, y }) => { document.querySelector('#board').children[y * 11 + x].click(); }, { x, y });
  await page.waitForTimeout(200);
};
const state = () => page.evaluate(() => ({
  uses: [...game.gimyoUses], team: game.team, selected: game.selected,
  pieces: game.pieces.map(p => ({ id: p.id, team: p.team, x: p.at % 11, y: Math.floor(p.at / 11), role: p.role })),
  hint: document.querySelector('#skillHint')?.textContent,
  cellCls: [...document.querySelectorAll('#board .cell')].map(c => c.className),
  leapLabels: [...document.querySelectorAll('.pb-leap-label')].map(e => e.textContent),
  revive: (() => { try { const c = reviveCell(game.team); return c === undefined ? null : { x: c % 11, y: Math.floor(c / 11) }; } catch { return null; } })(),
}));
const at = (s, id, x, y) => s.pieces.some(p => p.id === id && p.x === x && p.y === y);
const gone = (s, id) => !s.pieces.some(p => p.id === id);
const others = [{ id: 20, team: 2, x: 0, y: 0, role: 'basic' }, { id: 30, team: 3, x: 10, y: 0, role: 'basic' }];
const G = ['gimyo', 'keuda', 'yi', 'ho'];
const K = ['keuda', 'yi', 'gimyo', 'ho']; // enemy team1 = yi (no evade pause in local mode)
const Y = ['yi', 'keuda', 'gimyo', 'ho'];
const H = ['ho', 'keuda', 'yi', 'gimyo'];

// 1 Jang repro: gimyo pawn, enemy pawn adjacent, landing empty. Tap the ENEMY (one-cell intent).
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others]);
await clickCell(5, 8);
let s = await state();
console.log('display hint:', s.hint, '| leapLabels:', s.leapLabels);
console.log('landing cls:', s.cellCls[6 * 11 + 5], '| enemy cls:', s.cellCls[7 * 11 + 5], '| normal cls:', s.cellCls[8 * 11 + 4]);
await page.screenshot({ path: 'screenshots/floor-leap-display-390.png' });
if (EXPECT === 'fixed') {
  check(s.cellCls[6 * 11 + 5].includes('pb-ability-auto'), 'leap landing cell highlighted as ability target');
  check(!s.cellCls[7 * 11 + 5].includes('pb-ability-auto'), 'enemy mid cell NOT ability-highlighted (it is a normal capture)');
  check(s.leapLabels.includes('도약'), 'landing cell labelled 도약');
}
await clickCell(5, 7); s = await state();
console.log('after enemy tap:', JSON.stringify(s.pieces.filter(p => p.id <= 10)), 'uses', s.uses);
if (EXPECT === 'bug') {
  check(at(s, 0, 5, 6) && s.uses[0] === 1, 'BUG REPRODUCED: one-cell enemy tap leapt 2 cells, charge spent');
} else {
  check(at(s, 0, 5, 7) && gone(s, 10), 'fixed: enemy tap = one-cell normal capture');
  check(s.uses[0] === 0, 'fixed: leap charges unchanged after normal capture');
}
if (EXPECT === 'bug') { await browser.close(); console.log(fail === 0 ? 'REPRO OK' : 'REPRO FAILED'); process.exit(fail ? 1 : 0); }

// 2 explicit leap: tap the landing cell beyond the enemy
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others]);
await clickCell(5, 8); await clickCell(5, 6); s = await state();
check(at(s, 0, 5, 6) && gone(s, 10) && s.uses[0] === 1, 'landing tap = leap capture, charge -1');

// 3 gimyo knight vs enemy pawn: enemy tap = normal capture, no leap
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others]);
await clickCell(5, 8); await clickCell(5, 7); s = await state();
check(at(s, 0, 5, 7) && gone(s, 10) && s.uses[0] === 0, 'knight enemy tap = normal capture, charges kept');

// 4 gimyo pawn empty adjacent tap = normal move
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others]);
await clickCell(5, 8); await clickCell(4, 8); s = await state();
check(at(s, 0, 4, 8) && s.uses[0] === 0, 'empty adjacent tap = normal move, charges kept');

// 5 keuda pawn vs enemy pawn (normal capture legal): enemy tap must NOT spend bite
await setup(K, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others]);
await clickCell(5, 8); s = await state(); console.log('keuda hint:', s.hint);
await clickCell(5, 7); s = await state();
check(at(s, 0, 5, 7) && gone(s, 10) && s.uses[0] === 0, 'keuda: normally-capturable enemy tap = normal capture, bite kept');

// 6 keuda pawn vs enemy knight (hierarchy-blocked): enemy tap = bite
await setup(K, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'special' }, ...others]);
await clickCell(5, 8); s = await state();
check(s.cellCls[7 * 11 + 5].includes('pb-ability-auto'), 'keuda: hierarchy-blocked enemy highlighted as bite target');
await clickCell(5, 7); s = await state();
check(at(s, 0, 5, 7) && gone(s, 10) && s.uses[0] === 1, 'keuda: blocked enemy tap = bite, charge -1');

// 7 keuda knight vs enemy queen (blocked): bite
await setup(K, [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'queen' }, ...others]);
await clickCell(5, 8); await clickCell(5, 7); s = await state();
check(at(s, 0, 5, 7) && gone(s, 10) && s.uses[0] === 1, 'keuda knight vs queen tap = bite');

// 8 yi: summon cell is also selected pawn's normal destination -> normal move wins
await setup(Y, [{ id: 0, team: 0, x: 0, y: 10, role: 'basic' }, ...others]);
s = await state(); const rc = s.revive; console.log('revive cell', rc);
check(!!rc, 'yi revive cell exists');
const nx = rc.x, ny = rc.y < 10 ? rc.y + 1 : rc.y - 1;
await setup(Y, [{ id: 0, team: 0, x: nx, y: ny, role: 'basic' }, ...others]);
s = await state(); console.log('revive cell after pawn adjacent:', s.revive);
check(s.revive && s.revive.x === rc.x && s.revive.y === rc.y, 'revive cell stable with pawn adjacent');
await clickCell(nx, ny); await clickCell(rc.x, rc.y); s = await state();
check(at(s, 0, rc.x, rc.y) && s.uses[0] === 0, 'yi: summon-cell tap with pawn adjacent = normal move, summon kept');

// 9 yi explicit summon: pawn far away, tap summon cell
await setup(Y, [{ id: 0, team: 0, x: 0, y: 10, role: 'basic' }, ...others]);
s = await state(); const rc2 = s.revive;
await clickCell(rc2.x, rc2.y); s = await state();
check(s.uses[0] === 1 && s.pieces.some(p => p.team === 0 && p.x === rc2.x && p.y === rc2.y && p.id !== 0),
  'yi: summon cell tap (no normal-move overlap) = summon, charge -1');

// 10 ho: knight tap king = sacrifice (unambiguous); empty tap = normal
await setup(H, [{ id: 0, team: 0, x: 5, y: 6, role: 'special' }, { id: 1, team: 0, x: 4, y: 7, role: 'queen' }, ...others]);
await clickCell(5, 6); s = await state(); console.log('ho hint:', s.hint);
await clickCell(5, 5); s = await state();
check(gone(s, 1) && s.uses[0] === 1, 'ho: king tap = queen sacrifice, charge -1');
await setup(H, [{ id: 0, team: 0, x: 5, y: 6, role: 'special' }, { id: 1, team: 0, x: 4, y: 7, role: 'queen' }, ...others]);
await clickCell(5, 6); await clickCell(4, 6); s = await state();
check(at(s, 0, 4, 6) && s.uses[0] === 0 && !gone(s, 1), 'ho: empty tap = normal move, queen kept');

await browser.close();
console.log(fail === 0 ? 'ALL PASS' : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
