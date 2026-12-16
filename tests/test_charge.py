#!/usr/bin/env python3
"""Simulate patched game.py: tap, hold-gather, pickup-while-charging, release,
pierce 2 / block 3rd, damage=count on hit, miss=no damage, cooldown, 0-ammo charge."""
import importlib.util, json, pathlib, sys
ROOT = pathlib.Path(__file__).parent
spec = importlib.util.spec_from_file_location("patched_game", ROOT / "patched/game.py")
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
results = []
def check(name, cond, detail=""):
    results.append((name, bool(cond), detail)); print(("PASS " if cond else "FAIL ") + name + (" | " + detail if detail else ""))

def fresh(ammo=0, player=(2,5), boss=(10,5), walls=(), difficulty='normal'):
    g = mod.PotBreaker(7, difficulty)
    g.player, g.boss = list(player), list(boss)
    g.walls, g.moving_walls = set(), set(walls)
    g.ammo, g.boss_ammo = ammo, 0
    g.throw_cd = g.boss_throw_cd = 0.0
    g.boss_move_cd = g.partition_timer = g.crow_spawn_timer = 999.0
    g.boss_invuln = g.player_invuln = 0.0
    g.projectiles, g.crow_flight, g.crow_bombs, g.mystery_pots = [], None, [], []
    g.pots = [[0,0],[18,0],[0,10],[18,10]]  # far field pots
    g.special_pots = [{'x':18,'y':5,'effect':'heal'}]
    return g
def step(g, fire=False, n=1):
    s = None
    for _ in range(n):
        g.boss_move_cd = g.partition_timer = g.crow_spawn_timer = 999.0
        if g.boss_throw_cd < 900: g.boss_throw_cd = 999.0
        s = json.loads(g.step(.04, 0, 0, False, fire, 0, 0))
    return s
def hold_to_charge(g):
    return step(g, True, 6)   # 6*0.04=0.24s >= 0.18 threshold (begins on 5th tick)

# 1 tap throw (2 ticks held, release) -> normal pot, ammo-1, cooldown set
g = fresh(ammo=2); step(g, True, 2); s = step(g, False)
check("tap-throw-normal", len(s['projectiles'])==1 and not s['projectiles'][0].get('large')
      and s['ammo']==1 and s['throw_cd']>0 and not s['charge_active'], str(s['projectiles']))

# 2 hold gather 3, no projectile while holding, release -> one large damage=3
g = fresh(ammo=3); s = step(g, True, 4)
check("below-threshold-no-charge-yet", not s['charge_active'] and s['ammo']==3 and not s['projectiles'])
s = step(g, True, 2)
check("hold-gather-3", s['charge_active'] and s['charge_count']==3 and s['ammo']==0
      and not s['projectiles'] and '기모으기 3/3' in s['notice'], s['notice'])
s = step(g, False)
p = s['projectiles'][0] if s['projectiles'] else {}
check("release-one-large-damage3", len(s['projectiles'])==1 and p.get('large') and p.get('charged')
      and p.get('damage')==3 and s['throw_cd']>0 and not s['charge_active'], str(p))

# 3 pickup while charging adds to charge up to 3, overflow to ammo
g = fresh(ammo=1); s = hold_to_charge(g)
check("charge-starts-at-1", s['charge_active'] and s['charge_count']==1 and s['ammo']==0)
for expect in (2, 3):
    g.pots[0] = list(g.player); s = step(g, True)
    check(f"pickup-while-charging->{expect}", s['charge_count']==expect and s['ammo']==0, str(s['charge_count']))
g.pots[0] = list(g.player); s = step(g, True)
check("charge-full-overflow-to-ammo", s['charge_count']==3 and s['ammo']==1, f"charge={s['charge_count']} ammo={s['ammo']}")

# 4 pierce 2 partitions, hit boss, damage = count (3), only on hit
g = fresh(ammo=3, boss=(11,5), walls={(4,5),(6,5)}); hp0 = g.boss_hp
s = hold_to_charge(g)
check("no-damage-while-gathering", s['boss_hp']==hp0)
s = step(g, False)
check("no-instant-damage-on-release", s['boss_hp']==hp0)
maxpen = 0
for _ in range(60):
    s = step(g, False)
    for pr in s['projectiles']: maxpen = max(maxpen, pr.get('penetrated',0))
    if not s['projectiles']: break
check("pierce-2-then-hit-damage3", maxpen==2 and s['boss_hp']==hp0-3, f"maxpen={maxpen} hp {hp0}->{s['boss_hp']}")

# 5 third partition blocks: no boss damage
g = fresh(ammo=3, boss=(12,5), walls={(4,5),(6,5),(8,5)}); hp0 = g.boss_hp
hold_to_charge(g); step(g, False); maxpen = 0
for _ in range(80):
    s = step(g, False)
    for pr in s['projectiles']: maxpen = max(maxpen, pr.get('penetrated',0))
    if not s['projectiles']: break
check("blocked-on-3rd-partition-no-damage", maxpen==2 and s['boss_hp']==hp0 and not s['projectiles'],
      f"maxpen={maxpen} hp={s['boss_hp']}")

# 6 miss (boss sidesteps after release) -> no damage, projectile expires
g = fresh(ammo=2, boss=(10,5)); hp0 = g.boss_hp
hold_to_charge(g); step(g, False); g.boss = [10,1]
for _ in range(90):
    s = step(g, False)
    if not s['projectiles']: break
check("miss-no-damage", s['boss_hp']==hp0 and not s['projectiles'], f"hp={s['boss_hp']}")

# 7 cooldown respected: tap during cooldown throws nothing; hold begins charge only after cd ends
g = fresh(ammo=2); g.throw_cd = .30; step(g, True, 2); s = step(g, False)
check("tap-during-cooldown-no-throw", not s['projectiles'] and s['ammo']==2)
g = fresh(ammo=2); g.throw_cd = .30; s = step(g, True, 6)  # hold .24s, cd still >0 partway
early = s['charge_active']
s = step(g, True, 6)
check("hold-waits-for-cooldown-then-charges", s['charge_active'] and s['charge_count']==2,
      f"active@0.24s={early} count={s['charge_count']}")

# 8 zero-ammo hold: charge starts empty, field pickup fills it, release fires damage=1 large
g = fresh(ammo=0); s = hold_to_charge(g)
check("zero-ammo-charge-starts", s['charge_active'] and s['charge_count']==0)
g.pots[0] = list(g.player); s = step(g, True)
check("zero-ammo-pickup-fills-charge", s['charge_count']==1)
s = step(g, False)
check("zero-ammo-release-large-damage1", len(s['projectiles'])==1 and s['projectiles'][0].get('damage')==1
      and s['projectiles'][0].get('large'))
# 8b zero-ammo release with nothing gathered: no projectile, no cooldown
g = fresh(ammo=0); hold_to_charge(g); s = step(g, False)
check("empty-release-nothing", not s['projectiles'] and s['throw_cd']==0)

# 9 hard difficulty cap 3 (PR #13) + state exposes charge fields
g = fresh(ammo=3, difficulty='hard'); s = hold_to_charge(g)
check("hard-cap3-and-state-fields", s['ammo_cap']==3 and s['charge_cap']==3 and s['charge_count']==3
      and 'charge_pending' in s and 'throw_cd' in s, f"ammo_cap={s['ammo_cap']}")

# 10 normal (tap) pot still blocked by first partition (no pierce regression)
g = fresh(ammo=1, boss=(11,5), walls={(4,5)}); hp0 = g.boss_hp
step(g, True, 1); step(g, False)
for _ in range(60):
    s = step(g, False)
    if not s['projectiles']: break
check("normal-pot-blocked-by-partition", s['boss_hp']==hp0 and not s['projectiles'])

# 11 long soak with random-ish input: invariants hold
g = mod.PotBreaker(42); ok = True
for i in range(2500):
    s = json.loads(g.step(.04, 1 if i % 6 < 3 else -1, 0, False, (i % 50) < 20, 0, 0))
    ok &= len(s['pots']) == mod.FIELD_POT_COUNT and 0 <= s['charge_count'] <= 3 and 0 <= s['ammo'] <= 3
    if s['phase'] != 'playing': g.reset()
check("soak-2500-ticks-invariants", ok)

failed = [r for r in results if not r[1]]
print(f"\n{len(results)-len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
