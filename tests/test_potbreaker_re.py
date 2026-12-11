import json
from web.game import PotBreaker

def test_simulation():
    g=PotBreaker(10)
    for _ in range(2000):
        s=json.loads(g.step(.04,1,0,False,True,1,0))
        assert len(s['pots']) == 3 and 0 <= s['stacks'] <= 3
        if s['phase']!='playing': g.reset()

def test_visibility_ignores_partition():
    g=PotBreaker(1);g.walls={(9,6)};g.boss=[9,5];g.boss_face=[1,0];g.player=[9,7]
    assert g._sees_player()
    g.player=[10,5];assert g._sees_player()
    g.player=[8,5];assert not g._sees_player()

def test_player_wall_jump_without_pot():
    g=PotBreaker(1);g.walls={(9,6)};g.player=[9,5];g.ammo=0;g.jump_stacks=1
    assert g._jump_player(0,1) and g.player==[9,7] and len(g.walls)==1

def test_boss_breach_requires_pot_and_has_cooldown():
    g=PotBreaker(4);g.boss=[9,5];g.player=[9,8];g.boss_face=[1,0];g.walls={(9,6),(9,7)};g.boss_ammo=0
    g._move_boss();assert g.boss_jump_cd==0
    g.boss=[9,5];g.boss_ammo=1;g._move_boss()
    assert g.boss_jump_cd==15 and g.boss==[9,8]

def test_pickup_immediately_replenishes():
    g=PotBreaker(13);g.ammo=0;g.player=list(g.pots[0]);g._pickups()
    assert len(g.pots)==3 and g.ammo==1

def test_boss_front_sight_no_blind_spot():
    # Front of the boss (theta 0) must be seen after the blind-spot fix;
    # the rear (theta 180) must still be unseen.
    g=PotBreaker(1);g.walls=set();g.boss=[9,5];g.boss_face=[1,0]
    g.player=[10,5];assert g._sees_player()
    g.player=[11,5];assert g._sees_player()
    g.player=[12,5];assert g._sees_player()
    g.player=[8,5];assert not g._sees_player()
    g.player=[9,7];assert g._sees_player()

def test_hit_flag_set_on_boss_hit_and_cleared_on_reset():
    g=PotBreaker(1);g.player=[5,5];g.boss=[9,5]
    g.projectiles=[{'x':5.0,'y':5.0,'dx':0,'dy':0,'range':7.3,'boss':True}]
    g._advance_projectiles(.04)
    assert g.phase=='lose' and g.hit is True
    g.reset()
    assert g.phase=='playing' and g.hit is False and g.projectiles==[]

def test_player_hit_does_not_set_hit_flag():
    g=PotBreaker(1);g.player=[5,5];g.boss=[9,5]
    g.projectiles=[{'x':9.0,'y':5.0,'dx':0,'dy':0,'range':4.2,'boss':False}]
    g._advance_projectiles(.04)
    assert g.phase=='win' and g.hit is False

def test_reset_clears_phase_and_hit_after_loss():
    # Regression for issue #5: a restart must never inherit the previous
    # game's ending state. The UI also guards this with a generation
    # token + ending-timer cancel; the engine side is reset() here.
    g=PotBreaker(1);g.phase='lose';g.hit=True;g.projectiles=[{'x':1,'y':1}]
    g.reset()
    assert g.phase=='playing' and g.hit is False and g.projectiles==[]
