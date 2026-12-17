// Floor evade harness (leap 3 / summon 2 / gimyo evade vs keuda bite).
// Serves the same-SHA local build; drives the real page JS via Playwright.
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:8834';
const exe = await chromium.executablePath();
const browser = await pw.launch({ executablePath: exe, args: chromium.args });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem('floor_locale', 'ko'); } catch {} });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto(base + '/floor', { waitUntil: 'load' }); await page.waitForTimeout(700);
await page.screenshot({ path: 'screenshots/floor-choose-390.png' });
await page.click('#storyBtn'); await page.waitForTimeout(300);
await page.click('#chooseBtn'); await page.waitForTimeout(300);
const chooseText = await page.evaluate(() => document.querySelector('#choose').textContent);
let fail = 0; const check = (c, l) => { console.log(c ? 'PASS' : 'FAIL', l); if (!c) fail++; };
check(chooseText.includes('우다다 도약 · 3회') && chooseText.includes('지원 요청 · 2회') && chooseText.includes('물어뜯기 · 1회'),
  'choose cards: 도약 3회 / 지원 2회 / 물어뜯기 1회');
await page.screenshot({ path: 'screenshots/floor-choose-cards-390.png' });
await page.click('#playBtn'); await page.waitForTimeout(1000);

const idx = (x, y) => y * 11 + x;
async function setup(characters, pieces, extra = {}) {
  await page.evaluate(({ characters, pieces, extra }) => {
    if (typeof aiId !== 'undefined' && aiId) clearTimeout(aiId);
    game.characters = characters;
    game.mode = extra.mode || 'ai'; game.team = extra.team ?? 0; game.phase = 'playing'; game.winner = null;
    game.selected = null; game.armed = false; game.comboRemaining = 0; game.pendingExtra = false;
    game.pendingEvade = null; game.evadeDeclined = false;
    game.gimyoUses = extra.uses || [0, 0, 0, 0];
    game.crownHolder = extra.crownHolder ?? null; game.crownOwner = extra.crownOwner ?? null;
    game.crownAt = pos(5, 5);
    game.items = new Map(extra.items || []);
    game.alive = [true, true, true, true]; game.handoff = false;
    game.remaining = 60; game.graceUntil = performance.now() + 60000;
    game.turn = 1; game.rounds = extra.rounds || 0; game.roundSteps = 0;
    game.pieces = pieces.map(p => ({ id: p.id, team: p.team, at: pos(p.x, p.y), role: p.role }));
    if (!game.pieces.some(p => p.role === 'king') && game.crownHolder === null)
      game.pieces.push({ id: -1, team: -1, at: pos(5, 5), role: 'king' });
    game.lastMove = null;
    if (extra.actBite) { // AI keuda bites: select attacker, armed, act
      const attacker = game.pieces.find(p => p.id === extra.actBite.attackerId);
      const target = game.pieces.find(p => p.id === extra.actBite.targetId);
      game.team = attacker.team; game.selected = attacker.id; game.armed = true;
      act(target.at, 'bite');
    } else render();
  }, { characters, pieces, extra });
  await page.waitForTimeout(200);
}
const clickCell = async (x, y) => {
  await page.evaluate(({ x, y }) => { document.querySelector('#board').children[y * 11 + x].click(); }, { x, y });
  await page.waitForTimeout(200);
};
const state = () => page.evaluate(() => ({
  uses: [...game.gimyoUses], team: game.team, pendingExtra: game.pendingExtra,
  crownOwner: game.crownOwner, crownHolder: game.crownHolder,
  pending: game.pendingEvade ? { cells: [...game.pendingEvade.cells], destination: game.pendingEvade.destination } : null,
  pieces: game.pieces.map(p => ({ id: p.id, team: p.team, x: p.at % 11, y: Math.floor(p.at / 11), role: p.role })),
  items: [...game.items.keys()],
  count: document.querySelector('#pb-ability-count')?.textContent,
  hint: document.querySelector('#skillHint')?.textContent,
  evadeIdx: [...document.querySelectorAll('#board .cell')].map((c, i) => c.classList.contains('pb-evade-cell') ? i : -1).filter(i => i >= 0),
  evadeLabels: [...document.querySelectorAll('.pb-evade-label')].map(e => e.textContent),
  declineVisible: (() => { const b = document.querySelector('#pb-evade-decline'); return !!b && b.style.display !== 'none'; })(),
  abilityIdx: [...document.querySelectorAll('#board .cell')].map((c, i) => c.classList.contains('pb-ability-auto') ? i : -1).filter(i => i >= 0),
}));
const others = [{ id: 20, team: 2, x: 0, y: 0, role: 'basic' }, { id: 30, team: 3, x: 10, y: 0, role: 'basic' }];
const G = ['gimyo', 'keuda', 'yi', 'ho'];   // human gimyo, AI keuda team1
const K = ['keuda', 'gimyo', 'yi', 'ho'];   // human keuda, AI gimyo team1

// 1 human gimyo: AI keuda bites knight -> pause + auto-display, tap escape cell = evade
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others],
  { actBite: { attackerId: 10, targetId: 0 } });
let s = await state(); console.log('pending', s.pending, s.count, s.hint);
check(!!s.pending && s.pending.destination === idx(5, 8), 'human gimyo: bite pauses with pendingEvade');
check(s.evadeIdx.length === s.pending.cells.length && s.evadeIdx.length > 0, 'escape cells auto-displayed highlighted');
check(s.evadeLabels.length === s.evadeIdx.length && s.evadeLabels.every(t => t === '회피'), 'escape cells labelled 회피');
check(s.declineVisible, "'회피 안 함' button visible");
check(s.count.includes('회피') && s.count.includes('도약 2회'), 'chip shows 회피 · 도약 2회 소모');
check(s.uses[0] === 0 && s.uses[1] === 0, 'no charges spent before choice');
await page.screenshot({ path: 'screenshots/floor-evade-auto-390.png' });
await clickCell(4, 9); s = await state();
check(s.pieces.some(p => p.id === 0 && p.x === 4 && p.y === 9), 'evade: gimyo knight escaped to tapped cell');
check(s.uses[0] === 2 && s.uses[1] === 1, 'evade charges: leap 3->1 left (uses 2), bite 1->0 (uses 1)');
check(s.pieces.some(p => p.id === 10 && p.x === 5 && p.y === 7), 'evade: keuda attacker stays in place (헛물기)');
check(!s.pending && !s.declineVisible, 'pending cleared, decline button hidden');
check(s.team === 2, 'turn ends after evade (next team)');

// 2 decline by tapping the targeted piece itself
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others],
  { actBite: { attackerId: 10, targetId: 0 } });
s = await state(); check(!!s.pending, 'decline-target: pending shown');
await clickCell(5, 8); s = await state();
check(!s.pieces.some(p => p.id === 0) && s.pieces.some(p => p.id === 10 && p.x === 5 && p.y === 8),
  'decline by tapping own piece: bite lands, attacker moves in');
check(s.uses[0] === 0 && s.uses[1] === 1, 'decline: leap charges kept, bite consumed');

// 3 decline via '회피 안 함' button; other taps ignored while pending
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'queen' }, { id: 10, team: 1, x: 5, y: 7, role: 'special' }, ...others],
  { actBite: { attackerId: 10, targetId: 0 } });
await clickCell(0, 10); s = await state();
check(!!s.pending && s.pieces.some(p => p.id === 0), 'unrelated tap ignored while evade pending');
await page.evaluate(() => document.querySelector('#pb-evade-decline').click()); await page.waitForTimeout(200);
s = await state();
check(!s.pieces.some(p => p.id === 0) && s.uses[1] === 1, "decline via '회피 안 함' button: queen captured");

// 4 insufficient leap charges (1 left): no evade, captured
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others],
  { uses: [2, 0, 0, 0], actBite: { attackerId: 10, targetId: 0 } });
s = await state();
check(!s.pending && !s.pieces.some(p => p.id === 0) && s.uses[0] === 2 && s.uses[1] === 1,
  'insufficient charges (<2): no evade, captured, charges unchanged');

// 5 surrounded (no empty adjacent): no evade
const surround = [];
for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
  if (!dx && !dy) continue; if (dx === 0 && dy === -1) continue;
  surround.push({ id: 40 + surround.length, team: 2, x: 5 + dx, y: 8 + dy, role: 'basic' });
}
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...surround,
  { id: 30, team: 3, x: 10, y: 0, role: 'basic' }], { actBite: { attackerId: 10, targetId: 0 } });
s = await state();
check(!s.pending && !s.pieces.some(p => p.id === 0) && s.uses[0] === 0, 'surrounded: no empty cell, captured, no charge spent');

// 6 king-holder evades, crown kept
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'special' }, ...others],
  { crownHolder: 0, crownOwner: 0, actBite: { attackerId: 10, targetId: 0 } });
s = await state(); check(!!s.pending, 'king-holder: evade offered');
await clickCell(6, 9); s = await state();
check(s.pieces.some(p => p.id === 0 && p.x === 6 && p.y === 9) && s.crownHolder === 0 && s.crownOwner === 0,
  'king-holder evaded and keeps crown');

// 7 vacant crown cell is not an escape cell; no blessing on escape landing
await setup(G, [{ id: 0, team: 0, x: 5, y: 6, role: 'special' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others],
  { items: [[idx(4, 6), 'extra']], actBite: { attackerId: 10, targetId: 0 } });
s = await state();
check(!!s.pending && !s.pending.cells.includes(idx(5, 5)), 'vacant crown cell excluded from escape cells');
await clickCell(4, 6); s = await state();
check(s.pieces.some(p => p.id === 0 && p.x === 4 && p.y === 6) && s.items.includes(idx(4, 6)) && !s.pendingExtra && s.team === 2,
  'no blessing on escape landing (item stays, no extra turn)');

// 8 human keuda bites AI gimyo knight: AI evades automatically
await setup(K, [{ id: 0, team: 0, x: 5, y: 7, role: 'basic' }, { id: 10, team: 1, x: 5, y: 8, role: 'special' }, ...others]);
await clickCell(5, 7); s = await state();
check(s.abilityIdx.includes(idx(5, 8)), 'human keuda: bite target auto-displayed');
await clickCell(5, 8); s = await state(); console.log('ai evade', s.uses, s.pieces.filter(p => p.id <= 10));
check(s.pieces.some(p => p.id === 10 && !(p.x === 5 && p.y === 8)), 'AI gimyo knight evaded automatically');
check(s.uses[0] === 1 && s.uses[1] === 2, 'AI evade charges: bite consumed, leap -2');
check(s.pieces.some(p => p.id === 0 && p.x === 5 && p.y === 7), 'AI evade: human keuda stays in place');

// 9 AI gimyo pawn: early declines, round >=24 evades
await setup(K, [{ id: 0, team: 0, x: 5, y: 7, role: 'basic' }, { id: 10, team: 1, x: 5, y: 8, role: 'basic' }, ...others]);
await clickCell(5, 7); await clickCell(5, 8); s = await state();
check(!s.pieces.some(p => p.id === 10) && s.uses[1] === 0, 'AI gimyo early pawn declines evade, captured');
// leap-fix: a pawn is always normally capturable, so the tap is now a
// normal capture (bite kept) and no evade is triggered, even at round 24.
await setup(K, [{ id: 0, team: 0, x: 5, y: 7, role: 'basic' }, { id: 10, team: 1, x: 5, y: 8, role: 'basic' }, ...others],
  { rounds: 24 });
await clickCell(5, 7); await clickCell(5, 8); s = await state();
check(!s.pieces.some(p => p.id === 10) && s.uses[0] === 0 && s.uses[1] === 0,
  'leap-fix: pawn tap = normal capture, bite+leap charges kept, no evade');

// 10 bite vs non-gimyo unaffected
await setup(K, [{ id: 0, team: 0, x: 5, y: 7, role: 'basic' }, { id: 20, team: 2, x: 5, y: 8, role: 'special' },
  { id: 10, team: 1, x: 0, y: 10, role: 'basic' }, { id: 30, team: 3, x: 10, y: 0, role: 'basic' }]);
await clickCell(5, 7); await clickCell(5, 8); s = await state();
check(!s.pieces.some(p => p.id === 20) && s.uses[0] === 1 && s.uses[2] === 0, 'bite vs yi knight: captured, no evade');

// 11 leap limit 3: chip, third leap works, then spent
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others]);
s = await state(); check(s.count.includes('우다다 도약') && s.count.includes('3회'), 'gimyo chip: 우다다 도약 · 3회');
await page.screenshot({ path: 'screenshots/floor-gimyo-chip-390.png' });
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others],
  { uses: [2, 0, 0, 0] });
await clickCell(5, 8); s = await state();
check(s.abilityIdx.includes(idx(5, 6)), 'third leap still auto-displayed (uses 2/3)');
await clickCell(5, 6); s = await state();
check(s.uses[0] === 3 && !s.pieces.some(p => p.id === 10), 'third leap captures, uses 3/3');
await setup(G, [{ id: 0, team: 0, x: 5, y: 8, role: 'basic' }, { id: 10, team: 1, x: 5, y: 7, role: 'basic' }, ...others],
  { uses: [3, 0, 0, 0] });
await clickCell(5, 8); s = await state();
check(s.abilityIdx.length === 0 && s.count.includes('모두 사용'), 'leap exhausted at 3: no display, chip spent');

// 12 summon limit 2: chip, second summon works, then spent
const Y = ['yi', 'gimyo', 'keuda', 'ho'];
await setup(Y, [{ id: 0, team: 0, x: 5, y: 9, role: 'basic' },
  { id: 10, team: 1, x: 0, y: 0, role: 'basic' }, { id: 20, team: 2, x: 10, y: 0, role: 'basic' },
  { id: 30, team: 3, x: 10, y: 10, role: 'basic' }]);
s = await state(); console.log('yi chip', s.count, s.abilityIdx);
check(s.count.includes('지원 요청') && s.count.includes('2회'), 'yi chip: 지원 요청 · 2회');
await page.screenshot({ path: 'screenshots/floor-yi-chip-390.png' });
const summonCell = s.abilityIdx[0];
check(summonCell !== undefined, 'yi summon cell auto-displayed');
await page.evaluate(i => document.querySelector('#board').children[i].click(), summonCell);
await page.waitForTimeout(200); s = await state();
check(s.uses[0] === 1, 'first summon uses 1/2');
await setup(Y, [{ id: 0, team: 0, x: 5, y: 9, role: 'basic' },
  { id: 10, team: 1, x: 0, y: 0, role: 'basic' }, { id: 20, team: 2, x: 10, y: 0, role: 'basic' },
  { id: 30, team: 3, x: 10, y: 10, role: 'basic' }], { uses: [1, 0, 0, 0] });
s = await state();
await page.evaluate(i => document.querySelector('#board').children[i].click(), s.abilityIdx[0]);
await page.waitForTimeout(200); s = await state();
check(s.uses[0] === 2, 'second summon uses 2/2');
await setup(Y, [{ id: 0, team: 0, x: 5, y: 9, role: 'basic' },
  { id: 10, team: 1, x: 0, y: 0, role: 'basic' }, { id: 20, team: 2, x: 10, y: 0, role: 'basic' },
  { id: 30, team: 3, x: 10, y: 10, role: 'basic' }], { uses: [2, 0, 0, 0] });
s = await state();
check(s.abilityIdx.length === 0 && s.count.includes('모두 사용'), 'summon exhausted at 2: no display, chip spent');

// 13 B2: keuda AI score penalises biting evade-capable gimyo by ~500
const b2 = await page.evaluate(() => {
  game.characters = ['keuda', 'gimyo', 'yi', 'ho']; game.mode = 'ai'; game.phase = 'playing';
  game.crownHolder = null; game.crownOwner = null; game.crownAt = pos(5, 5); game.rounds = 5;
  game.pieces = [
    { id: 0, team: 0, at: pos(5, 7), role: 'basic' },
    { id: 10, team: 1, at: pos(5, 8), role: 'special' },
    { id: -1, team: -1, at: pos(5, 5), role: 'king' },
  ];
  const piece = game.pieces[0], option = { at: pos(5, 8), kind: 'bite' };
  game.gimyoUses = [0, 0, 0, 0];
  const evadable = aiScore(piece, option, true);
  game.gimyoUses = [0, 2, 0, 0]; // gimyo 1 leap left: cannot evade
  const notEvadable = aiScore(piece, option, true);
  return { evadable, notEvadable, diff: notEvadable - evadable };
});
console.log('B2 scores', b2);
check(b2.diff > 400 && b2.diff < 600, 'B2 evade-aware: bite score -500 vs evade-capable gimyo');

await browser.close();
console.log(fail === 0 ? 'ALL PASS' : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
