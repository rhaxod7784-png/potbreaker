// Potbreaker Floor AI-vs-AI simulation (2026-12-17 keuda bite).
// before = push x3, after = bite x1 (Jang 2026-12-17 16:50; was x2 in #252).
// Core rules FIXED (never varied here): 11x11, 4 factions, king centre (5,5),
// 30 rounds (overtime: first claim), pawn6+knight3+queen1, blessings
// extra-turn x4 + pawn x2 hidden in central 7x7 minus centre, holder at end wins.
// Placement = live rotation-symmetrised setup. AI weights = live tier-1 weights
// unless a parameter below says otherwise (AI weights only affect AI factions).
//
// mode:'old' = live abilities (gimyo dash x2 / keuda pawn double-attack x1 /
//              yi swap-with-own-pawn x1 / ho queen-sacrifice knight king-attack x1)
// mode:'new' = redesigned abilities (see design doc):
//   gimyo  leap-capture (pounce over adjacent enemy to empty cell, capture it)
//   keuda  charge-shove (adjacent enemy pushed, pusher advances; blocked = capture)
//   yi     revive (spawn pawn at home) [swap/promote variants kept for experiments]
//   ho     queen sacrifice + knight king-attack, holder role -> pawn
// Final tuned parameters (v30): gimyo leap x2 / keuda charge-shove dist2 x3 /
// yi revive x3 (reviveScore 55) / ho range1 + queen adjacent to knight x1,
// holder role basic, no shockwave. See design doc.
'use strict';
const COL = 11, ROWS = 11, TEAMS = 4;
const pos = (x, y) => y * COL + x, xy = i => [i % COL, Math.floor(i / COL)],
  inside = (x, y) => x >= 0 && x < COL && y >= 0 && y < ROWS;
const cheb = (a, b) => { const [ax, ay] = xy(a), [bx, by] = xy(b); return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// --- gimyo evade vs keuda bite (Jang 2026-12-17 17:31) ---
// Rule: when bite targets a gimyo piece and gimyo has >= evadeCost leap
// charges left, gimyo may spend evadeCost charges to escape to an adjacent
// (8-dir) empty cell. Vacant crown cell is not a legal escape cell (same
// block as leap landing). No empty adjacent cell -> evade unavailable.
// Bite charge is consumed (attempt made) unless evadeBiteConsumed=false.
// Attacker does not move on a whiffed bite; turn ends.
function evadeCells(pieces, target, crownAt, crownHolder) {
  const [sx, sy] = xy(target.at), out = [];
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    if (!dx && !dy) continue;
    const nx = sx + dx, ny = sy + dy; if (!inside(nx, ny)) continue;
    const i = pos(nx, ny);
    if (pieces.some(p => p.at === i)) continue;
    if (i === crownAt && crownHolder === null) continue; // vacant crown cell blocked
    out.push(i);
  }
  return out;
}
// AI gimyo heuristic: evade for knight/queen/king-holder; for a pawn only
// late (round >= 24, charges likely to go unused) — spending 2 charges to
// save an early pawn is not worth it.
function shouldEvade(targetRole, rounds) {
  return targetRole === 'special' || targetRole === 'queen' || targetRole === 'king' || rounds >= 24;
}
// AI destination: maximise min Chebyshev distance to enemies, tie-break
// closer to crown cell, then lower index. Deterministic (no rng draw).
function pickEvadeCell(cells, pieces, targetTeam, crownCellPos) {
  let best = null, bestKey = null;
  for (const c of cells) {
    const enemies = pieces.filter(p => p.team >= 0 && p.team !== targetTeam);
    const minD = enemies.length ? Math.min(...enemies.map(p => cheb(c, p.at))) : 99;
    const key = [minD, -cheb(c, crownCellPos), -c];
    if (!bestKey || key[0] > bestKey[0] || (key[0] === bestKey[0] && (key[1] > bestKey[1] || (key[1] === bestKey[1] && key[2] > bestKey[2])))) { best = c; bestKey = key; }
  }
  return best;
}

const BASE = {
  mode: 'old',
  // live AI weights (tier-1, six-fix)
  kingAttack: 1200, queenAttack: 85, knightAttack: 32, pawnAttack: 12,
  demoteKing: 330, demoteKnight: 35, approachPawn: 25, approachOther: 6, approachHo: 15,
  centerBonus: 2, holderFlee: 3, guard: 3, danger: -430, safeHolder: 65,
  threatQueen: 55, threatKnight: 23, threatPawn: 8,
  hoPenalty: 100, gimyoPenalty: 20, yiPenalty: 25, keudaBonus: 25,
  recentPenalty: 5, jitter: 1.2, swapApproach: 10,
  // ability parameters (old mode uses gimyoUses=2, others 1)
  gimyoUses: 2, keudaUses: 1, yiUses: 1, hoUses: 1,
  // new-ability parameters
  gimyoLeapKing: true,        // leap may capture holder / neutral king
  gimyoLeapQueen: true,       // leap may capture queen
  keudaPushCaptureBlocked: false, // shove into blocked/off-board cell captures instead
  keudaPushQueen: false,      // queen may shove too
  yiSwapQueen: true,          // swap target may be queen
  yiSwapHolder: true,         // holder may be swapped (escape)
  yiSwapEnemyPawn: false,     // swap target may also be an enemy pawn (not holder)
  yiMode: 'swap',             // 'swap' | 'promote' (pawn->knight) | 'revive' (spawn pawn at home)
  yiSwapHolderMaxDist: 99,    // holder swap only within this Chebyshev distance
  promoteScore: 45, reviveScore: 40,
  hoHolderRole: 'basic',      // role of ho knight after claiming ('special' = old)
  hoShockwave: true,          // push adjacent enemies away on claim
  hoQueenSacrifice: true,     // queen removed on claim (false = queen demoted to pawn)
  hoRange: 2,                 // max Chebyshev distance knight->king for ho claim (new mode)
  hoQueenAdjacent: false,     // queen must be adjacent to the claiming knight
  hoQueenMaxDist: 1,          // if hoQueenAdjacent, queen within this Chebyshev distance of knight
  keudaPushDist: 1,           // shove distance in cells
  keudaBite: false,           // bite (x1 since 2026-12-17 16:50) replaces push: 1-cell capture regardless of hierarchy
  gimyoEvade: false,          // gimyo evade vs keuda bite: spend evadeCost leap charges, escape to adjacent empty cell
  evadeCost: 2,               // leap charges consumed per evade (Jang 2026-12-17 17:31)
  evadeBiteConsumed: true,    // keuda bite charge consumed even when evaded (attempt made)
  evadeAwareAI: false,        // keuda AI avoids biting an evadable gimyo piece
  keudaCharge: false,         // pusher advances into target cell (capture if beyond blocked)
  // AI scoring for new abilities (shipped in overlay aiScore/queueAI too)
  leapPenalty: 10, pushPenalty: 0,
  pushKing: 170, pushQueen: 55, pushKnight: 38, pushPawn: 14, pushSetup: 120, pushRelief: 150,
  swapWQueen: 8, swapWKnight: 5, swapWPawn: 2, swapEscape: 250, swapQueenThreat: 120,
  hoShockBonus: 25,
};
function homeCells(team) { // live rotation-symmetrised placement
  const back = ['special', 'special', 'queen', 'special'], cells = [];
  for (let n = 0; n < 6; n++) {
    let front;
    if (team === 0) front = pos(3 + n, 9); else if (team === 1) front = pos(2 + n, 1);
    else if (team === 2) front = pos(1, 3 + n); else front = pos(9, 2 + n);
    cells.push({ front });
  }
  for (let n = 0; n < 4; n++) {
    let rear;
    if (team === 0) rear = pos(4 + n, 10); else if (team === 1) rear = pos(3 + n, 0);
    else if (team === 2) rear = pos(0, 4 + n); else rear = pos(10, 3 + n);
    cells.push({ rear, role: back[n] });
  }
  return cells;
}

function playGame(rng, P, assign) {
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const g = {
    characters: assign, pieces: [], items: new Map(), nextPieceId: 40, alive: [1, 1, 1, 1],
    aiRecent: [], selected: null, armed: false, uses: [0, 0, 0, 0],
    comboRemaining: 0, pendingExtra: false, turn: 1, team: Math.floor(rng() * TEAMS),
    crownHolder: null, crownOwner: null, crownAt: pos(5, 5), rounds: 0, roundSteps: 0,
    roundLimit: 30, phase: 'playing', winner: null,
  };
  for (let team = 0; team < TEAMS; team++) homeCells(team).forEach((cell, n) =>
    g.pieces.push({ id: team * 10 + n, team, at: cell.front ?? cell.rear, role: cell.front === undefined ? cell.role : 'basic' }));
  g.pieces.push({ id: -1, team: -1, at: g.crownAt, role: 'king' });
  const cells = shuffle(Array.from({ length: 49 }, (_, i) => pos(2 + i % 7, 2 + Math.floor(i / 7))).filter(i => i !== g.crownAt)).slice(0, 6);
  g.items = new Map(cells.map((c, i) => [c, i < 4 ? 'extra' : 'pawn']));
  const st = {
    firstClaimRound: null, firstClaimChar: null, claims: 0, holdTurns: [0, 0, 0, 0],
    abilityUses: { gimyo: 0, keuda: 0, yi: 0, ho: 0 }, blessExtra: 0, blessPawn: 0,
    blessByChar: { gimyo: 0, keuda: 0, yi: 0, ho: 0 }, demoteKing: 0, demoteKnight: 0,
    captures: 0, overtime: false, abilityRound: { gimyo: [], keuda: [], yi: [], ho: [] },
    claimsByChar: { gimyo: 0, keuda: 0, yi: 0, ho: 0 }, lastClaimRound: null,
    biteAttempts: 0, biteSuccess: 0, biteVsGimyo: 0, evades: 0, evadeDeclined: 0, evadeNoCell: 0,
  };
  const usesLimit = t => P[g.characters[t] + 'Uses'];
  const skillSpent = t => g.uses[t] >= usesLimit(t);
  const at = i => g.pieces.find(p => p.at === i), active = t => g.pieces.filter(p => p.team === t);
  const crownPiece = () => g.pieces.find(p => p.id === g.crownHolder), crownCell = () => crownPiece()?.at ?? g.crownAt;
  const aliveTeams = () => g.alive.map((a, i) => a ? i : null).filter(i => i !== null);
  const nextAlive = t => { for (let n = 1; n <= TEAMS; n++) { const c = (t + n) % TEAMS; if (g.alive[c]) return c; } return t; };
  const roleOf = (p, h = g.crownHolder) => p?.id === h ? 'king' : p?.role;
  const recordUse = (team, character) => { g.uses[team]++; st.abilityUses[character]++; st.abilityRound[character].push(g.rounds); };

  function attackKind(attacker, target, boost = false, holderId = g.crownHolder) {
    if (!target || target.team === attacker.team) return null;
    const from = roleOf(attacker, holderId), to = roleOf(target, holderId);
    if (from === 'king') return to === 'special' || to === 'queen' ? 'attack' : null;
    if (from === 'basic') return to === 'special' ? null : 'attack';
    if (from === 'special') {
      if (to === 'basic' || to === 'special') return 'attack';
      if (to === 'king' && boost && g.characters[attacker.team] === 'ho' && !skillSpent(attacker.team) && (P.mode === 'old' || cheb(attacker.at, target.at) <= P.hoRange) &&
        g.pieces.some(p => p.team === attacker.team && p.role === 'queen' && (P.mode === 'old' || !P.hoQueenAdjacent || cheb(p.at, attacker.at) <= P.hoQueenMaxDist))) return 'attack';
      return null;
    }
    if (from === 'queen') return to === 'king' || to === 'special' ? 'demote' : null;
    return null;
  }
  function moveOptions(piece, boost = false, board = g.pieces, holderId = g.crownHolder) {
    if (!piece || piece.team < 0) return [];
    const [sx, sy] = xy(piece.at), out = [];
    const power = P.mode === 'old' && boost && (piece.role === 'special' || piece.role === 'basic') && g.characters[piece.team] === 'gimyo';
    const occupant = i => board.find(q => q.at === i);
    const ray = (dx, dy, max) => {
      for (let d = 1; d <= max; d++) {
        const nx = sx + dx * d, ny = sy + dy * d; if (!inside(nx, ny)) break;
        const i = pos(nx, ny), target = occupant(i);
        if (target) {
          const kind = attackKind(piece, target, boost, holderId);
          if (kind && (piece.role !== 'basic' || d === 1)) out.push({ at: i, kind });
          if (target.team === piece.team || !power || roleOf(target, holderId) === 'king') break;
        } else out.push({ at: i, kind: 'move' });
      }
    };
    if (piece.role === 'queen' || piece.role === 'special' || piece.role === 'basic' && power) {
      const max = piece.role === 'queen' ? 2 : piece.role === 'basic' ? 2 : 2 * (power ? 2 : 1);
      for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (dx || dy) ray(dx, dy, max);
    } else for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (dx || dy) {
      const nx = sx + dx, ny = sy + dy; if (!inside(nx, ny)) continue;
      const i = pos(nx, ny), target = occupant(i);
      if (!target) out.push({ at: i, kind: 'move' });
      else { const kind = attackKind(piece, target, boost, holderId); if (kind) out.push({ at: i, kind }); }
    }
    return out;
  }
  const legalOptions = (piece, boost = false, board = g.pieces, holderId = g.crownHolder) =>
    moveOptions(piece, boost, board, holderId).filter(o => o.at !== g.crownAt || holderId === null || piece.id === holderId || board.some(p => p.at === o.at));

  // --- new ability target generators ---
  function leapOptions(piece) { // gimyo: over adjacent enemy to empty cell, capture it
    if (piece.role !== 'basic' && piece.role !== 'special') return [];
    const [sx, sy] = xy(piece.at), out = [];
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const mx = sx + dx, my = sy + dy, lx = sx + 2 * dx, ly = sy + 2 * dy;
      if (!inside(mx, my) || !inside(lx, ly)) continue;
      const mid = at(pos(mx, my)), land = pos(lx, ly);
      if (!mid || mid.team === piece.team || at(land)) continue;
      if (attackKind(piece, mid) !== 'attack') continue; // capture hierarchy applies to leap
      if (land === g.crownAt && g.crownHolder !== null) continue; // vacant crown cell stays blocked
      out.push({ at: land, kind: 'leap', mid: mid.at });
    }
    return out;
  }
  function pushOptions(piece) { // keuda: adjacent enemy pushed 1 cell straight away
    if (piece.role !== 'basic' && piece.role !== 'special' && !(P.keudaPushQueen && piece.role === 'queen')) return [];
    if (piece.id === g.crownHolder) return []; // holder cannot shove (king hands full)
    const [sx, sy] = xy(piece.at), out = [];
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const tx = sx + dx, ty = sy + dy; if (!inside(tx, ty)) continue;
      const target = at(pos(tx, ty));
      if (!target || target.team === piece.team || target.team < 0) continue; // neutral king cannot be shoved
      const lx = tx + dx * P.keudaPushDist, ly = ty + dy * P.keudaPushDist, landInside = inside(lx, ly);
      const land = landInside ? pos(lx, ly) : -1;
      let pathFree = landInside;
      for (let d = 1; d <= P.keudaPushDist && pathFree; d++) { const c = pos(tx + dx * d, ty + dy * d); if (at(c) || (c === g.crownAt && g.crownHolder !== null)) pathFree = false; }
      const landFree = pathFree;
      if (landFree) out.push({ at: target.at, kind: 'push', land });
      else if (P.keudaPushCaptureBlocked && attackKind(piece, target) === 'attack') out.push({ at: target.at, kind: 'push', land: -1 }); // blocked capture obeys hierarchy; displacement unrestricted
    }
    return out;
  }
  function biteOptions(piece) { // keuda 물어뜯기: one cell only (8-dir incl diagonal), any enemy/neutral crown, hierarchy ignored
    if (piece.role !== 'basic' && piece.role !== 'special') return [];
    if (piece.id === g.crownHolder) return [];
    const [sx, sy] = xy(piece.at), out = [];
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const tx = sx + dx, ty = sy + dy; if (!inside(tx, ty)) continue;
      const target = at(pos(tx, ty));
      if (!target || target.team === piece.team) continue;
      out.push({ at: target.at, kind: 'bite' });
    }
    return out;
  }
  function swapTargets(piece) { // yi new: any own piece (+enemy pawn variant); old: own pawn only
    const own = active(piece.team).filter(p => p.id !== piece.id &&
      (P.mode === 'old' ? p.role === 'basic'
        : (P.yiSwapQueen || p.role !== 'queen') &&
          ((p.id !== g.crownHolder && piece.id !== g.crownHolder) ||
            (P.yiSwapHolder && cheb(piece.at, p.at) <= P.yiSwapHolderMaxDist))));
    const enemy = P.mode === 'new' && P.yiSwapEnemyPawn && piece.id !== g.crownHolder
      ? g.pieces.filter(p => p.team >= 0 && p.team !== piece.team && p.role === 'basic' && p.id !== g.crownHolder) : [];
    return [...own, ...enemy].map(p => ({ at: p.at, kind: 'swap' }));
  }
  function targets() {
    const piece = g.pieces.find(p => p.id === g.selected); if (!piece) return [];
    if (P.mode === 'new' && g.armed) {
      const ch = g.characters[g.team];
      if (ch === 'gimyo') return leapOptions(piece);
      if (ch === 'keuda') return P.keudaBite ? biteOptions(piece) : pushOptions(piece);
      if (ch === 'yi') return P.yiMode === 'promote' ? (piece.role === 'basic' && piece.id !== g.crownHolder ? [{ at: piece.at, kind: 'promote' }] : []) : P.yiMode === 'revive' ? [{ at: piece.at, kind: 'revive' }] : swapTargets(piece);
      if (ch === 'ho') return legalOptions(piece, true).filter(o => o.kind === 'attack' && roleOf(at(o.at)) === 'king');
    }
    const options = legalOptions(piece, g.armed);
    if (g.armed && g.characters[g.team] === 'yi') options.push(...swapTargets(piece));
    return g.comboRemaining ? options.filter(o => o.kind === 'attack') : options;
  }
  function openCrownCell() {
    const c = pos(5, 5), [cx, cy] = xy(c);
    return Array.from({ length: 121 }, (_, i) => i).filter(i => !at(i)).sort((a, b) => {
      const [ax, ay] = xy(a), [bx, by] = xy(b);
      return Math.max(Math.abs(ax - cx), Math.abs(ay - cy)) - Math.max(Math.abs(bx - cx), Math.abs(by - cy)) ||
        Math.abs(ax - cx) + Math.abs(ay - cy) - Math.abs(bx - cx) - Math.abs(by - cy) || a - b;
    })[0];
  }
  function closestEmpty(origin) {
    const [ox, oy] = xy(origin);
    return Array.from({ length: 121 }, (_, i) => i).filter(i => i !== origin && i !== g.crownAt && !at(i)).sort((a, b) => {
      const [ax, ay] = xy(a), [bx, by] = xy(b);
      return Math.max(Math.abs(ax - ox), Math.abs(ay - oy)) - Math.max(Math.abs(bx - ox), Math.abs(by - oy)) ||
        Math.abs(ax - ox) + Math.abs(ay - oy) - Math.abs(bx - ox) - Math.abs(by - oy) || a - b;
    })[0];
  }
  function eliminate(team) {
    if (!g.alive[team]) return;
    if (g.crownOwner === team) {
      g.crownHolder = null; g.crownOwner = null;
      const c = openCrownCell(); if (c !== undefined) { g.crownAt = c; g.pieces.push({ id: -1, team: -1, at: c, role: 'king' }); }
    }
    g.alive[team] = 0; g.pieces = g.pieces.filter(p => p.team !== team);
  }
  const crownWinner = () => { if (g.rounds < g.roundLimit || g.crownOwner === null) return false; g.phase = 'finished'; g.winner = g.crownOwner; return true; };
  function assessAfterMove() { for (const o of aliveTeams()) if (active(o).length === 0) eliminate(o); return crownWinner(); }
  function nextTurn(extra = false) {
    const acting = g.team; g.selected = null; g.armed = false; g.comboRemaining = 0; g.pendingExtra = false;
    if (crownWinner()) return; g.turn++; const next = extra ? acting : nextAlive(acting);
    if (!extra && ++g.roundSteps >= aliveTeams().length) { g.roundSteps = 0; g.rounds++; if (crownWinner()) return; }
    g.team = next;
  }
  function spawnPawn(team) {
    const home = homeCells(team), front = home.map(c => c.front).filter(i => i !== undefined), rear = home.map(c => c.rear).filter(i => i !== undefined);
    const half = Array.from({ length: 121 }, (_, i) => i).filter(i => { const [x, y] = xy(i); return team === 0 ? y >= 5 : team === 1 ? y < 5 : team === 2 ? x < 5 : x >= 5; });
    const cell = [...front, ...rear, ...half].find(i => !at(i) && !g.items.has(i)); if (cell === undefined) return false;
    g.pieces.push({ id: g.nextPieceId++, team, at: cell, role: 'basic' }); return true;
  }
  function claim(piece, team, character) {
    g.crownHolder = piece.id; g.crownOwner = team; st.claims++; st.claimsByChar[character]++; st.lastClaimRound = g.rounds;
    if (st.firstClaimRound === null) { st.firstClaimRound = g.rounds; st.firstClaimChar = character; }
  }
  function blessing(piece, team, character, destination) {
    const blocked = g.crownOwner === team && g.items.has(destination);
    let buff = blocked ? null : g.items.get(destination) || null;
    if (buff) { if (buff === 'pawn') { if (spawnPawn(team)) g.items.delete(destination); else buff = null; } else g.items.delete(destination); }
    if (buff) { if (buff === 'extra') { g.pendingExtra = true; st.blessExtra++; } else st.blessPawn++; st.blessByChar[character]++; }
  }
  function act(destination, kind, opt = {}) {
    const piece = g.pieces.find(x => x.id === g.selected); if (!piece) return;
    if (!targets().some(o => o.at === destination && o.kind === kind)) throw new Error('illegal act ' + kind + ' ' + destination);
    const from = piece.at, character = g.characters[piece.team], team = piece.team;
    if (kind === 'promote') { piece.role = 'special'; recordUse(team, character); nextTurn(false); return; }
    if (kind === 'revive') { if (!spawnPawn(team)) return; recordUse(team, character); nextTurn(false); return; }
    if (kind === 'swap') {
      const other = at(destination); piece.at = destination; other.at = from;
      recordUse(team, character); nextTurn(false); return;
    }
    if (kind === 'bite') { // keuda 물어뜯기: capture 1 cell away regardless of hierarchy, crown transfers
      const target = at(destination);
      st.biteAttempts++;
      // gimyo evade: spend evadeCost leap charges, escape to adjacent empty cell
      if (P.gimyoEvade && target.team >= 0 && g.characters[target.team] === 'gimyo') {
        st.biteVsGimyo++;
        const gimyoTeam = target.team, remaining = usesLimit(gimyoTeam) - g.uses[gimyoTeam];
        const cells = evadeCells(g.pieces, target, g.crownAt, g.crownHolder);
        if (remaining >= P.evadeCost && !cells.length) st.evadeNoCell++;
        if (remaining >= P.evadeCost && cells.length && shouldEvade(roleOf(target), g.rounds)) {
          if (P.evadeBiteConsumed) recordUse(team, character); else { st.abilityUses[character]++; }
          g.uses[gimyoTeam] += P.evadeCost; st.evades++;
          target.at = pickEvadeCell(cells, g.pieces, gimyoTeam, crownCell());
          const finE = assessAfterMove(); if (!finE) nextTurn(false); return;
        }
        if (remaining >= P.evadeCost && cells.length) st.evadeDeclined++;
      }
      recordUse(team, character); st.captures++; st.biteSuccess++;
      const wasKing = roleOf(target) === 'king';
      g.pieces = g.pieces.filter(x => x !== target);
      piece.at = destination;
      if (wasKing) claim(piece, team, character);
      blessing(piece, team, character, destination);
      const fin = assessAfterMove(); if (!fin) nextTurn(g.pendingExtra); return;
    }
    if (kind === 'push') { // keuda new: pusher stays, enemy displaced (or captured if blocked variant)
      const target = at(destination);
      const land = opt.land ?? pushOptions(piece).find(o => o.at === destination)?.land;
      recordUse(team, character);
      const wasKing = roleOf(target) === 'king';
      if (land === -1 || land === undefined) { // capture-blocked variant
        g.pieces = g.pieces.filter(x => x !== target); st.captures++;
        if (P.keudaCharge) { piece.at = destination; if (wasKing) claim(piece, team, character); blessing(piece, team, character, destination); }
        else if (g.crownHolder === target.id) { g.crownHolder = null; g.crownOwner = null; const c = openCrownCell(); g.crownAt = c; g.pieces.push({ id: -1, team: -1, at: c, role: 'king' }); }
      } else { target.at = land; if (P.keudaCharge) { piece.at = destination; blessing(piece, team, character, destination); } }
      const fin = assessAfterMove(); if (!fin) nextTurn(g.pendingExtra); return;
    }
    if (kind === 'leap') { // gimyo new
      const mid = at(opt.mid ?? leapOptions(piece).find(o => o.at === destination)?.mid);
      recordUse(team, character); st.captures++;
      const wasKing = roleOf(mid) === 'king';
      g.pieces = g.pieces.filter(x => x !== mid);
      piece.at = destination;
      if (wasKing) claim(piece, team, character);
      blessing(piece, team, character, destination);
      const fin = assessAfterMove(); if (!fin) nextTurn(g.pendingExtra); return;
    }
    const target = kind === 'move' ? null : at(destination);
    const gimyoPower = P.mode === 'old' && g.armed && character === 'gimyo';
    if (kind === 'demote') {
      const oldRole = roleOf(target), newRole = oldRole === 'king' ? 'special' : 'basic';
      const displaced = closestEmpty(destination); if (displaced === undefined) return;
      target.at = displaced; target.role = newRole; piece.at = destination;
      if (oldRole === 'king') {
        st.demoteKing++; g.crownHolder = null; g.crownOwner = null; g.crownAt = openCrownCell();
        g.pieces.push({ id: -1, team: -1, at: g.crownAt, role: 'king' });
      } else st.demoteKnight++;
      if (gimyoPower) recordUse(team, character);
      const fin = assessAfterMove(); if (!fin) nextTurn(false); return;
    }
    const hoPower = g.armed && character === 'ho' && piece.role === 'special' && roleOf(target) === 'king';
    const keudaFirst = P.mode === 'old' && g.armed && character === 'keuda' && piece.role === 'basic' && kind === 'attack';
    let crownTaken = false;
    if (kind === 'attack') {
      st.captures++;
      if (hoPower) {
        const queen = active(team).find(p => p.role === 'queen');
        if (P.mode === 'new' && !P.hoQueenSacrifice) queen.role = 'basic'; else g.pieces = g.pieces.filter(p => p !== queen);
        recordUse(team, character);
      }
      if (roleOf(target) === 'king') { claim(piece, team, character); crownTaken = true; }
      g.pieces = g.pieces.filter(x => x !== target);
    }
    piece.at = destination;
    if (hoPower && P.mode === 'new') {
      piece.role = P.hoHolderRole;
      if (P.hoShockwave) { // push adjacent enemies 1 cell away from landing cell
        const [px, py] = xy(destination);
        for (const e of [...g.pieces]) {
          if (e.team < 0 || e.team === team) continue;
          const [ex, ey] = xy(e.at), dx = Math.sign(ex - px), dy = Math.sign(ey - py);
          if (Math.max(Math.abs(ex - px), Math.abs(ey - py)) !== 1) continue;
          const lx = ex + dx, ly = ey + dy;
          if (!inside(lx, ly)) continue;
          const land = pos(lx, ly);
          if (!at(land) && !(land === g.crownAt && g.crownHolder !== null)) e.at = land;
        }
      }
    }
    if (gimyoPower) recordUse(team, character);
    if (keudaFirst) recordUse(team, character);
    blessing(piece, team, character, destination);
    const fin = assessAfterMove();
    if (!fin && keudaFirst && !crownTaken) {
      g.armed = false; g.comboRemaining = 1; g.selected = piece.id;
      if (targets().length) return;
      g.comboRemaining = 0;
    }
    if (!fin) nextTurn(g.pendingExtra);
  }
  // fast threat test, equivalent to live moveOptions-based test (validated in six-fix sim)
  function canThreaten(board, occ, holder, team, tgt) {
    return board.some(p => {
      if (p.team < 0 || p.team === team) return false;
      const [ex, ey] = xy(p.at), [gx, gy] = xy(tgt.at), dx = gx - ex, dy = gy - ey, c = Math.max(Math.abs(dx), Math.abs(dy));
      if (!c || c > (p.role === 'basic' ? 1 : 2) || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return false;
      if (!attackKind(p, tgt, false, holder)) return false;
      return c < 2 || !occ.has(pos(ex + Math.sign(dx), ey + Math.sign(dy)));
    });
  }
  function aiScore(piece, option, power) {
    const team = piece.team, character = g.characters[team];
    const crown = crownCell(), before = cheb(piece.at, crown), after = cheb(option.at, crown);
    let score = 0;
    if (option.kind === 'promote') {
      score += P.promoteScore + before * 5 - P.yiPenalty; // prefer rear pawn: front pawns stay claim-capable
    } else if (option.kind === 'revive') {
      score += P.reviveScore - P.yiPenalty;
    } else if (option.kind === 'leap') {
      const mid = at(option.mid), mr = roleOf(mid);
      score += mr === 'king' ? P.kingAttack : mr === 'queen' ? P.queenAttack : mr === 'special' ? P.knightAttack : P.pawnAttack;
      if (g.crownOwner !== team) score += (piece.role === 'basic' ? P.approachPawn : P.approachOther) * (before - after);
      if (piece.role === 'basic') score += Math.max(0, 8 - after) * P.centerBonus;
      score -= P.leapPenalty;
      const board = g.pieces.filter(p => p !== piece && p !== mid).concat({ ...piece, at: option.at });
      const holder = mr === 'king' ? piece.id : g.crownHolder;
      const occ = new Set(board.map(p => p.at));
      const ownHolder = board.find(p => p.id === holder && p.team === team);
      if (ownHolder) score += canThreaten(board, occ, holder, team, ownHolder) ? P.danger : P.safeHolder;
      if (canThreaten(board, occ, holder, team, board[board.length - 1]))
        score -= piece.role === 'queen' ? P.threatQueen : piece.role === 'special' ? P.threatKnight : P.threatPawn;
    } else if (option.kind === 'bite') { // same heuristic as live aiScore bite branch
      const target = at(option.at), tr = roleOf(target);
      score += tr === 'king' ? 1200 : tr === 'queen' ? 85 : tr === 'special' ? 32 : 12;
      if (attackKind(piece, target) === 'attack') score -= 260;
      else score += tr === 'queen' ? 70 : tr === 'special' ? 45 : 0;
      if (tr === 'basic') score -= g.rounds < 12 ? 90 : 35;
      if (P.gimyoEvade && P.evadeAwareAI && target.team >= 0 && g.characters[target.team] === 'gimyo' &&
        usesLimit(target.team) - g.uses[target.team] >= P.evadeCost &&
        evadeCells(g.pieces, target, g.crownAt, g.crownHolder).length && shouldEvade(tr, g.rounds)) score -= 500;
      if (g.crownOwner !== team) {
        score += (piece.role === 'basic' ? P.approachPawn : P.approachOther) * (before - after);
        if (piece.role === 'basic') score += Math.max(0, 8 - after) * P.centerBonus;
      }
      const board = g.pieces.filter(p => p !== piece && p !== target).concat({ ...piece, at: option.at });
      const holder = tr === 'king' ? piece.id : g.crownHolder;
      const occ = new Set(board.map(p => p.at));
      const ownHolder = board.find(p => p.id === holder && p.team === team);
      if (ownHolder) score += canThreaten(board, occ, holder, team, ownHolder) ? P.danger : P.safeHolder;
      if (canThreaten(board, occ, holder, team, board[board.length - 1]))
        score -= piece.role === 'special' ? P.threatKnight : P.threatPawn;
    } else if (option.kind === 'push') {
      const target = at(option.at), tr = roleOf(target);
      score += tr === 'king' ? P.pushKing : tr === 'queen' ? P.pushQueen : tr === 'special' ? P.pushKnight : P.pushPawn;
      if (option.land === -1) score += P.keudaCharge
        ? (tr === 'king' ? P.kingAttack : tr === 'queen' ? P.queenAttack : tr === 'special' ? P.knightAttack : P.pawnAttack)
        : (tr === 'king' ? 600 : tr === 'queen' ? 60 : tr === 'special' ? 25 : 8); // capture-blocked variant value
      if (P.keudaCharge) {
        if (g.crownOwner !== team) score += (piece.role === 'basic' ? P.approachPawn : P.approachOther) * (before - after);
        if (piece.role === 'basic') score += Math.max(0, 8 - after) * P.centerBonus;
        const board = g.pieces.filter(p => p !== piece && !(option.land === -1 && p === target))
          .map(p => p === target && option.land !== -1 ? { ...p, at: option.land } : p).concat({ ...piece, at: option.at });
        const holder = option.land === -1 && tr === 'king' ? piece.id : g.crownHolder;
        const occ = new Set(board.map(p => p.at));
        const ownHolder = board.find(p => p.id === holder && p.team === team);
        if (ownHolder) score += canThreaten(board, occ, holder, team, ownHolder) ? P.danger : P.safeHolder;
        if (canThreaten(board, occ, holder, team, board[board.length - 1]))
          score -= piece.role === 'queen' ? P.threatQueen : piece.role === 'special' ? P.threatKnight : P.threatPawn;
      }
      else {
        if (tr === 'king' && active(team).some(p => p.role === 'basic' && p.id !== piece.id && cheb(p.at, option.land) === 1)) score += P.pushSetup;
        // relief: pushed enemy was threatening our holder, no longer does
        const ownHolder = crownPiece();
        if (ownHolder && ownHolder.team === team) {
          const boardBefore = g.pieces, occB = new Set(boardBefore.map(p => p.at));
          const boardAfter = g.pieces.map(p => p === target ? { ...p, at: option.land } : p);
          const occA = new Set(boardAfter.map(p => p.at));
          const holderAfter = boardAfter.find(p => p.id === ownHolder.id);
          if (canThreaten(boardBefore, occB, g.crownHolder, team, ownHolder) &&
            !canThreaten(boardAfter, occA, g.crownHolder, team, holderAfter)) score += P.pushRelief;
        }
        // push enemy queen/knight away from crown / our side
        score += (cheb(option.land, crown) - cheb(option.at, crown)) * 4;
      }
      score -= P.pushPenalty;
    } else if (option.kind === 'swap' && P.mode === 'new') {
      const other = at(option.at);
      const w = r => r === 'queen' ? P.swapWQueen : r === 'special' ? P.swapWKnight : P.swapWPawn;
      score += (cheb(piece.at, crown) - cheb(other.at, crown)) * w(piece.role);
      score += (cheb(other.at, crown) - cheb(piece.at, crown)) * w(other.role);
      const holderPiece = piece.id === g.crownHolder ? piece : other.id === g.crownHolder ? other : null;
      if (holderPiece) {
        const boardAfter = g.pieces.map(p => p === piece ? { ...p, at: other.at } : p === other ? { ...p, at: piece.at } : p);
        const occB = new Set(g.pieces.map(p => p.at)), occA = new Set(boardAfter.map(p => p.at));
        const holderAfter = boardAfter.find(p => p.id === holderPiece.id);
        const wasThreatened = canThreaten(g.pieces, occB, g.crownHolder, team, holderPiece);
        const nowThreatened = canThreaten(boardAfter, occA, g.crownHolder, team, holderAfter);
        if (wasThreatened && !nowThreatened) score += P.swapEscape;
        if (!wasThreatened && nowThreatened) score -= P.swapEscape;
      }
      // queen arriving in demote range of enemy holder
      const enemyHolder = crownPiece();
      if (enemyHolder && enemyHolder.team !== team) {
        const queenBefore = piece.role === 'queen' ? piece.at : other.role === 'queen' ? other.at : null;
        const queenAfter = piece.role === 'queen' ? other.at : other.role === 'queen' ? piece.at : null;
        if (queenBefore !== null && cheb(queenBefore, enemyHolder.at) > 2 && cheb(queenAfter, enemyHolder.at) <= 2) score += P.swapQueenThreat;
      }
      if (other.team !== team) score += 30; // exiling an enemy pawn to yi's rear
      score -= P.yiPenalty;
    } else {
      const target = at(option.at), role = target ? roleOf(target) : null;
      if (option.kind === 'attack') score += role === 'king' ? P.kingAttack : role === 'queen' ? P.queenAttack : role === 'special' ? P.knightAttack : P.pawnAttack;
      if (option.kind === 'demote') score += role === 'king' ? P.demoteKing : P.demoteKnight;
      if (option.kind === 'swap') score += piece.role === 'special' || piece.role === 'queen' ? (before - after) * P.swapApproach : 0;
      if (g.crownOwner !== team) {
        score += (piece.role === 'basic' ? P.approachPawn : character === 'ho' && piece.role === 'special' ? P.approachHo : P.approachOther) * (before - after);
        if (piece.role === 'basic') score += Math.max(0, 8 - after) * P.centerBonus;
      } else if (piece.id === g.crownHolder) score += after * P.holderFlee;
      else score += Math.max(0, 4 - after) * P.guard;
      if (power && character === 'ho' && role === 'king') {
        score -= P.hoPenalty;
        if (P.mode === 'new' && P.hoShockwave) {
          const [tx, ty] = xy(option.at);
          let pushed = 0;
          for (const e of g.pieces) {
            if (e.team < 0 || e.team === team || e === target) continue;
            const [ex, ey] = xy(e.at);
            if (Math.max(Math.abs(ex - tx), Math.abs(ey - ty)) !== 1) continue;
            const lx = ex + Math.sign(ex - tx), ly = ey + Math.sign(ey - ty);
            if (inside(lx, ly) && !at(pos(lx, ly))) pushed++;
          }
          score += pushed * P.hoShockBonus;
        }
      }
      if (power && character === 'gimyo') score -= P.gimyoPenalty;
      if (power && character === 'keuda') score += P.keudaBonus;
      if (option.kind === 'move' || option.kind === 'attack') {
        const board = g.pieces.filter(p => p !== piece && p !== target).concat({ ...piece, at: option.at });
        const holder = role === 'king' && option.kind === 'attack' ? piece.id : g.crownHolder;
        const occ = new Set(board.map(p => p.at));
        const ownHolder = board.find(p => p.id === holder && p.team === team);
        if (ownHolder) score += canThreaten(board, occ, holder, team, ownHolder) ? P.danger : P.safeHolder;
        if (canThreaten(board, occ, holder, team, board[board.length - 1]))
          score -= piece.role === 'queen' ? P.threatQueen : piece.role === 'special' ? P.threatKnight : P.threatPawn;
      }
    }
    if (g.aiRecent.includes(piece.id)) score -= P.recentPenalty;
    return score + rng() * P.jitter;
  }
  if (P._onInit) P._onInit({ g, st, act, at, roleOf, evadeCells: t => evadeCells(g.pieces, t, g.crownAt, g.crownHolder) });
  let guard = 0;
  while (g.phase === 'playing' && guard++ < 3000) {
    if (g.crownOwner !== null) st.holdTurns[g.crownOwner]++;
    if (g.rounds >= 30) st.overtime = true;
    const team = g.team, character = g.characters[team], options = [];
    const pieces = g.comboRemaining ? [g.pieces.find(p => p.id === g.selected)] : active(team);
    for (const piece of pieces) {
      if (!piece) continue;
      const normal = legalOptions(piece).filter(o => !g.comboRemaining || o.kind === 'attack');
      for (const option of normal) {
        const keuda = P.mode === 'old' && character === 'keuda' && !skillSpent(team) && piece.role === 'basic' && option.kind === 'attack' &&
          g.pieces.some(p => p.team !== team && p.team >= 0 && p.at !== option.at && cheb(p.at, option.at) === 1);
        options.push({ piece, option, power: keuda, score: aiScore(piece, option, keuda) });
      }
      if (!g.comboRemaining && !skillSpent(team)) {
        if (P.mode === 'old') {
          if (['gimyo', 'ho'].includes(character))
            for (const option of legalOptions(piece, true).filter(o => !normal.some(n => n.at === o.at && n.kind === o.kind)))
              options.push({ piece, option, power: true, score: aiScore(piece, option, true) });
          if (character === 'yi')
            for (const pawn of active(team)) if (pawn.role === 'basic' && pawn.id !== piece.id) {
              const option = { at: pawn.at, kind: 'swap' };
              options.push({ piece, option, power: true, score: aiScore(piece, option, true) - P.yiPenalty });
            }
        } else {
          if (character === 'gimyo')
            for (const option of leapOptions(piece)) options.push({ piece, option, power: true, score: aiScore(piece, option, true) });
          if (character === 'keuda')
            for (const option of (P.keudaBite ? biteOptions(piece) : pushOptions(piece))) options.push({ piece, option, power: true, score: aiScore(piece, option, true) });
          if (character === 'ho')
            for (const option of legalOptions(piece, true).filter(o => o.kind === 'attack' && roleOf(at(o.at)) === 'king' && !normal.some(n => n.at === o.at)))
              options.push({ piece, option, power: true, score: aiScore(piece, option, true) });
          if (character === 'yi') {
            if (P.yiMode === 'promote') {
              if (piece.role === 'basic' && piece.id !== g.crownHolder) {
                const option = { at: piece.at, kind: 'promote' };
                options.push({ piece, option, power: true, score: aiScore(piece, option, true) });
              }
            } else if (P.yiMode === 'revive') {
              if (piece === active(team)[0]) { const option = { at: piece.at, kind: 'revive' }; options.push({ piece, option, power: true, score: aiScore(piece, option, true) }); }
            } else for (const option of swapTargets(piece))
              if (at(option.at).team !== team || piece.id < at(option.at).id) // own unordered pairs once; enemy swaps always
                options.push({ piece, option, power: true, score: aiScore(piece, option, true) });
          }
        }
      }
    }
    if (!options.length) { nextTurn(false); continue; }
    options.sort((a, b) => b.score - a.score);
    const pick = options[0];
    g.aiRecent.push(pick.piece.id); if (g.aiRecent.length > 4) g.aiRecent.shift();
    g.selected = pick.piece.id; g.armed = pick.power;
    act(pick.option.at, pick.option.kind, pick.option);
  }
  return {
    winner: g.winner, winnerChar: g.winner === null ? null : g.characters[g.winner],
    rounds: g.rounds, turns: g.turn, finished: g.phase === 'finished', assign,
    piecesLeft: [0, 1, 2, 3].map(t => active(t).length), ...st,
    holdByChar: Object.fromEntries(g.characters.map((c, t) => [c, st.holdTurns[t]])),
  };
}
function run(n, seed, P, label) {
  const chars = ['gimyo', 'keuda', 'yi', 'ho'], perms = [];
  const permute = (a, l = []) => { if (!a.length) perms.push(l); else a.forEach((c, i) => permute(a.filter((_, j) => j !== i), [...l, c])); };
  permute(chars);
  const rng = mulberry32(seed), R = [];
  for (let i = 0; i < n; i++) R.push(playGame(rng, P, perms[i % perms.length]));
  const pct = (a, b) => +(100 * a / b).toFixed(1), avg = a => +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2);
  const winChar = {}, winSeat = [0, 0, 0, 0], firstChar = {}, hold = {}, ability = {}, bless = {};
  chars.forEach(c => { winChar[c] = 0; firstChar[c] = 0; hold[c] = 0; ability[c] = 0; bless[c] = 0; });
  R.forEach(r => {
    if (r.winnerChar) winChar[r.winnerChar]++; if (r.winner !== null) winSeat[r.winner]++;
    if (r.firstClaimChar) firstChar[r.firstClaimChar]++;
    chars.forEach(c => { hold[c] += r.holdByChar[c]; ability[c] += r.abilityUses[c]; bless[c] += r.blessByChar[c]; });
  });
  const sorted = [...R].map(r => r.turns).sort((a, b) => a - b);
  const out = {
    label, n, seed, finished: R.filter(r => r.finished).length,
    winPctByChar: Object.fromEntries(chars.map(c => [c, pct(winChar[c], n)])),
    winPctBySeat: winSeat.map(x => pct(x, n)),
    seatGap: +(Math.max(...winSeat) / n * 100 - Math.min(...winSeat) / n * 100).toFixed(1),
    firstClaimPct: Object.fromEntries(chars.map(c => [c, pct(firstChar[c], n)])),
    avgFirstClaimRound: avg(R.filter(r => r.firstClaimRound !== null).map(r => r.firstClaimRound)),
    avgClaims: avg(R.map(r => r.claims)), avgTurns: avg(R.map(r => r.turns)), medianTurns: sorted[n >> 1],
    overtimePct: pct(R.filter(r => r.overtime).length, n),
    holdTurnsPerGame: Object.fromEntries(chars.map(c => [c, +(hold[c] / n).toFixed(1)])),
    abilityUsesPerGame: Object.fromEntries(chars.map(c => [c, +(ability[c] / n).toFixed(2)])),
    abilityAvgRound: Object.fromEntries(chars.map(c => [c, (() => { const a = R.flatMap(r => r.abilityRound[c]); return a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) : null; })()])),
    blessPerGame: Object.fromEntries(chars.map(c => [c, +(bless[c] / n).toFixed(2)])),
    avgCaptures: avg(R.map(r => r.captures)), avgPiecesLeft: avg(R.flatMap(r => r.piecesLeft)),
    bitePerGame: avg(R.map(r => r.biteAttempts)), biteSuccessPct: pct(R.reduce((s, r) => s + r.biteSuccess, 0), Math.max(1, R.reduce((s, r) => s + r.biteAttempts, 0))),
    biteVsGimyoPerGame: avg(R.map(r => r.biteVsGimyo)), evadesPerGame: avg(R.map(r => r.evades)),
    evadeDeclinedPerGame: avg(R.map(r => r.evadeDeclined)), evadeNoCellPerGame: avg(R.map(r => r.evadeNoCell)),
    params: Object.fromEntries(Object.entries(P).filter(([k, v]) => BASE[k] !== v)),
  };
  console.log(JSON.stringify(out));
  return out;
}
if (require.main === module) {
  const n = +process.argv[2] || 2400, seed = +process.argv[3] || 20261214;
  const which = process.argv[4] || 'all';
  const live = { ...BASE, mode: 'new', keudaUses: 3, keudaPushCaptureBlocked: true, keudaCharge: true, keudaPushDist: 2, yiMode: 'revive', yiUses: 3, reviveScore: 55, hoRange: 1, hoShockwave: false, hoQueenAdjacent: true };
  const bite1 = { ...live, keudaBite: true, keudaUses: 1 };
  if (which === 'A' || which === 'all') run(n, seed, bite1, 'A-live-leap2-yi3-noevade');
  if (which === 'B' || which === 'all') run(n, seed, { ...bite1, gimyoUses: 3, yiUses: 2, gimyoEvade: true }, 'B-leap3-yi2-evade');
  if (which === 'C' || which === 'all') run(n, seed, { ...bite1, gimyoUses: 3, yiUses: 3, gimyoEvade: true }, 'C-leap3-yi3-evade');
  if (which === 'D' || which === 'all') run(n, seed, { ...bite1, gimyoUses: 2, yiUses: 3, gimyoEvade: true }, 'D-leap2-yi3-evade');
  if (which === 'E' || which === 'all') run(n, seed, { ...bite1, gimyoUses: 3, yiUses: 2, gimyoEvade: true, evadeBiteConsumed: false }, 'E-leap3-yi2-evade-bitekept');
  if (which === 'B2' || which === 'all') run(n, seed, { ...bite1, gimyoUses: 3, yiUses: 2, gimyoEvade: true, evadeAwareAI: true }, 'B2-leap3-yi2-evade-awareAI');
  if (which === 'C2' || which === 'all') run(n, seed, { ...bite1, gimyoUses: 3, yiUses: 3, gimyoEvade: true, evadeAwareAI: true }, 'C2-leap3-yi3-evade-awareAI');
}
module.exports = { BASE, playGame, run, mulberry32, evadeCells, shouldEvade, pickEvadeCell };
