// Evade harness: unit + integration via _onInit hook. No deploy.
'use strict';
const assert = require('assert');
const { BASE, playGame, mulberry32, evadeCells, shouldEvade } = require('./floor-sim-evade.js');
const pos = (x, y) => y * 11 + x;

// unit: shouldEvade heuristic
assert.strictEqual(shouldEvade('special', 0), true);
assert.strictEqual(shouldEvade('queen', 0), true);
assert.strictEqual(shouldEvade('king', 0), true);
assert.strictEqual(shouldEvade('basic', 0), false);
assert.strictEqual(shouldEvade('basic', 24), true);

// unit: evadeCells excludes occupied + vacant crown cell
{
  const target = { id: 1, team: 0, at: pos(5, 6), role: 'special' };
  const pieces = [target, { id: 2, team: 1, at: pos(5, 5), role: 'king' }, { id: 3, team: 1, at: pos(4, 6), role: 'basic' }];
  const cells = evadeCells(pieces, target, pos(5, 5), null);
  assert.ok(!cells.includes(pos(5, 5)), 'vacant crown blocked');
  assert.ok(!cells.includes(pos(4, 6)), 'occupied blocked');
  assert.strictEqual(cells.length, 6);
}

const live = { ...BASE, mode: 'new', keudaBite: true, keudaUses: 1, gimyoUses: 3, yiUses: 2, yiMode: 'revive', reviveScore: 55, hoRange: 1, hoShockwave: false, hoQueenAdjacent: true, gimyoEvade: true };
// assign: team0 gimyo, team1 keuda, team2 yi, team3 ho
function scenario(setup) {
  let snap = null;
  const P = { ...live, _onInit: api => { snap = setup(api); throw new Error('__done__'); } };
  try { playGame(mulberry32(1), P, ['gimyo', 'keuda', 'yi', 'ho']); } catch (e) { if (e.message !== '__done__') throw e; }
  return snap;
}
function biteSetup(api, { targetRole = 'special', gimyoUsed = 0, surround = false, targetTeam = 0 } = {}) {
  const { g, act } = api;
  // clear board except neutral king, place attacker + target adjacent
  g.pieces = g.pieces.filter(p => p.team < 0);
  const attacker = { id: 100, team: 1, at: pos(5, 7), role: 'basic' };
  const target = { id: 101, team: targetTeam, at: pos(5, 6), role: targetRole };
  g.pieces.push(attacker, target);
  if (surround) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    if (!dx && !dy) continue; const c = pos(5 + dx, 6 + dy);
    if (!g.pieces.some(p => p.at === c)) g.pieces.push({ id: 200 + c, team: 2, at: c, role: 'basic' });
  }
  g.uses = [gimyoUsed, 0, 0, 0]; g.team = 1; g.rounds = 5;
  g.selected = attacker.id; g.armed = true;
  act(target.at, 'bite');
  return { g, attacker, target };
}

// 1. knight evades: charges -2 gimyo, bite consumed, target alive & moved, attacker stays
{
  const { g, attacker, target } = scenario(api => biteSetup(api));
  assert.strictEqual(g.uses[0], 2, 'gimyo spends 2');
  assert.strictEqual(g.uses[1], 1, 'bite consumed');
  assert.ok(g.pieces.includes(target), 'target survives');
  assert.notStrictEqual(target.at, pos(5, 6), 'target escaped');
  assert.strictEqual(attacker.at, pos(5, 7), 'attacker does not move');
  console.log('1 knight evade OK, escaped to', target.at);
}
// 2. insufficient charges (used 2 of 3 -> 1 left): no evade, captured
{
  const { g, target } = scenario(api => biteSetup(api, { gimyoUsed: 2 }));
  assert.ok(!g.pieces.includes(target), 'captured when <2 charges');
  assert.strictEqual(g.uses[0], 2);
  console.log('2 insufficient charges OK');
}
// 3. surrounded (no empty adjacent): evade unavailable, captured, no charge spent
{
  const { g, target } = scenario(api => biteSetup(api, { surround: true }));
  assert.ok(!g.pieces.includes(target), 'captured when surrounded');
  assert.strictEqual(g.uses[0], 0, 'no evade charge spent');
  console.log('3 no empty cell OK');
}
// 4. non-gimyo target (yi knight): no evade
{
  const { g, target } = scenario(api => biteSetup(api, { targetTeam: 2 }));
  assert.ok(!g.pieces.includes(target), 'yi target captured, no evade');
  assert.strictEqual(g.uses[0], 0);
  console.log('4 non-gimyo target OK');
}
// 5. early pawn: AI declines evade, captured, charges kept
{
  const { g, target } = scenario(api => biteSetup(api, { targetRole: 'basic' }));
  assert.ok(!g.pieces.includes(target), 'early pawn not saved');
  assert.strictEqual(g.uses[0], 0);
  console.log('5 early pawn decline OK');
}
// 6. king-holder evades, crown stays with target
{
  const { g, target } = scenario(api => {
    const r = biteSetup(api, { targetRole: 'special' });
    return r;
  });
  // (holder case covered by shouldEvade unit + roleOf king; integration variant below)
  const s2 = scenario(api => {
    const { g, act } = api;
    g.pieces = g.pieces.filter(p => p.team < 0 && p.id !== -1);
    const attacker = { id: 100, team: 1, at: pos(5, 7), role: 'basic' };
    const target = { id: 101, team: 0, at: pos(5, 6), role: 'basic' };
    g.pieces.push(attacker, target);
    g.crownHolder = target.id; g.crownOwner = 0; g.crownAt = pos(5, 5);
    g.uses = [0, 0, 0, 0]; g.team = 1; g.rounds = 5; g.selected = attacker.id; g.armed = true;
    act(target.at, 'bite');
    return { g, target };
  });
  assert.ok(s2.g.pieces.includes(s2.target), 'holder survives');
  assert.strictEqual(s2.g.crownHolder, s2.target.id, 'crown stays');
  assert.strictEqual(s2.g.uses[0], 2);
  console.log('6 king-holder evade OK');
}
console.log('ALL PASS');
