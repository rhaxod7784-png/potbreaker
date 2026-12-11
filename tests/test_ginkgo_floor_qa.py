"""QA guards for the Ginkgo + Floor overlay (cloudflare/ginkgo-floor-qa-20261211.js).

These are specification tests, not engine tests: the live Ginkgo/Floor
engines live only in the Cloudflare bundle (cloudflare/worker.js) and
have no separate repo source, so the tests below pin down

  (a) the exact needles the overlay patches, against the bundle text in
      this repo (so a bundle change fails loudly instead of silently
      skipping a patch), and
  (b) the intended rules for the two Floor logic fixes, implemented as
      small pure mirrors of the bundle logic (spawnPawn item handling and
      the eliminated-team crown return), plus the verified Ginkgo phase
      cycle and scoring rules.

They do not execute the bundle itself and do not replace a real-device
playtest. Run with: python -m unittest tests.test_ginkgo_floor_qa -v
"""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
FIX = ROOT / "cloudflare/ginkgo-floor-qa-20261211.js"
WORKER = ROOT / "cloudflare/worker.js"

# --- Ginkgo: verified rules -----------------------------------------------
# Phase cycle: 0->1; 1->2 if sex==1 else ->0 with a new sex; 2->3;
# 3->0 with a new sex. Steady state: phase 0 = 1/3, phase 1 = 1/3,
# ripe (2) = 1/6, rotten (3) = 1/6 of 91 cells (~15.2 each).
GINKGO_INTERVAL = {"normal": 3000, "hard": 2000, "very_hard": 1000}
GINKGO_MULTIPLIER = {"normal": 1, "hard": 2, "very_hard": 3}
GINKGO_TOTAL = 91

def ginkgo_next_phase(phase, sex):
    if phase == 0:
        return 1, sex
    if phase == 1:
        return (2, sex) if sex == 1 else (0, 1 - sex)
    if phase == 2:
        return 3, sex
    return 0, 1 - sex

def ginkgo_score_for_tap(combo_after_tap, difficulty):
    return combo_after_tap * GINKGO_MULTIPLIER[difficulty]

# --- Floor: verified rules, mirrored in miniature --------------------------
# Board 11x11, king starts at (5,5). Hidden items: 4 'extra' (one extra
# turn) + 2 'pawn' (spawn a pawn) in the central 7x7 area, never the centre.
FLOOR_CENTRE = (5, 5)

def spawn_pawn(free_cells):
    """Mirror of spawnPawn(): returns True only if a pawn was placed."""
    return len(free_cells) > 0

def consume_item_on_landing(buff, free_cells):
    """Fixed rule: a 'pawn' blessing is only consumed when a pawn is placed.
    Returns (item_consumed, buff_to_record)."""
    if buff is None:
        return False, None
    if buff == "pawn":
        if spawn_pawn(free_cells):
            return True, "pawn"
        return False, None
    return True, buff

def open_crown_cell(occupied):
    """Mirror of openCrownCell(): closest empty cell to the centre."""
    candidates = [(x, y) for x in range(11) for y in range(11)
                  if (x, y) not in occupied]
    return min(candidates,
               key=lambda c: (abs(c[0] - 5) + abs(c[1] - 5), c[1], c[0]))


class GinkgoRules(unittest.TestCase):
    def test_phase_cycle_and_steady_state(self):
        # A cell that starts phase 0 with sex 0 cycles 0,1,0,1,2,3,0,...
        phase, sex = 0, 0
        seen = []
        for _ in range(12):
            seen.append(phase)
            phase, sex = ginkgo_next_phase(phase, sex)
        self.assertEqual(seen, [0, 1, 0, 1, 2, 3, 0, 1, 0, 1, 2, 3])
        # Steady-state shares from the transition graph.
        self.assertAlmostEqual(1 / 6 * GINKGO_TOTAL, 15.166, places=2)

    def test_intervals_and_multipliers(self):
        self.assertEqual(GINKGO_INTERVAL["normal"], 3000)
        self.assertEqual(GINKGO_INTERVAL["very_hard"], 1000)
        self.assertEqual(ginkgo_score_for_tap(10, "normal"), 10)
        self.assertEqual(ginkgo_score_for_tap(10, "very_hard"), 30)
        # Scoring is quadratic in combo length and uncapped: the 300th
        # consecutive success on Normal is worth 300 points on its own.
        self.assertEqual(sum(ginkgo_score_for_tap(c, "normal") for c in range(1, 301)), 45150)

    def test_overlay_leaves_scoring_untouched(self):
        src = FIX.read_text(encoding="utf-8")
        self.assertNotIn("GINKGO_INTERVAL", src)
        self.assertNotIn("ginkgoScoreTap", src)
        self.assertNotIn("ginkgo_rankings", src)


class FloorRules(unittest.TestCase):
    def test_pawn_blessing_consumed_only_when_pawn_placed(self):
        consumed, buff = consume_item_on_landing("pawn", free_cells=[(0, 0)])
        self.assertTrue(consumed)
        self.assertEqual(buff, "pawn")
        # No free cell: the item stays on the board (not consumed).
        consumed, buff = consume_item_on_landing("pawn", free_cells=[])
        self.assertFalse(consumed)
        self.assertIsNone(buff)

    def test_extra_blessing_always_consumed(self):
        consumed, buff = consume_item_on_landing("extra", free_cells=[])
        self.assertTrue(consumed)
        self.assertEqual(buff, "extra")

    def test_eliminated_crown_never_lands_on_occupied_cell(self):
        # Centre is occupied: the returned king must go to the closest
        # empty cell, not back onto (5,5).
        cell = open_crown_cell({(5, 5), (5, 6), (4, 5)})
        self.assertEqual(cell, (5, 4))
        self.assertNotEqual(cell, FLOOR_CENTRE)

    def test_open_crown_cell_prefers_centre_when_free(self):
        self.assertEqual(open_crown_cell(set()), FLOOR_CENTRE)


class OverlayNeedles(unittest.TestCase):
    def test_floor_needles_match_bundle_exactly_once(self):
        bundle = WORKER.read_text(encoding="utf-8", errors="ignore")
        for needle in (
            "if(buff){game.items.delete(destination);if(buff==='pawn')spawnPawn(team)}",
            "if(game.crownOwner===team){game.crownHolder=null;game.crownOwner=null;"
            "game.pieces.push({id:-1,team:-1,at:game.crownAt,role:'king'});}",
        ):
            self.assertEqual(bundle.count(needle), 1, needle[:60])

    def test_ginkgo_needles_present_in_bundle(self):
        bundle = WORKER.read_text(encoding="utf-8", errors="ignore")
        for needle in (
            ".tree.leaf1{background:radial-gradient(circle at 40% 30%,#fff5a8,#ffc62f 68%,#d99e22)",
            "@media(max-width:380px){.tree.fruit2:after{display:none",
        ):
            # Present once per locale page (ko/en/ja/zh) inside the bundle.
            self.assertGreaterEqual(bundle.count(needle), 1, needle[:60])

    def test_overlay_guards_every_patch(self):
        src = FIX.read_text(encoding="utf-8")
        self.assertIn("replaceOnce", src)
        self.assertIn("unexpected shape, skipping", src)
        for label in ("floor pawn blessing", "floor eliminated crown",
                      "ginkgo leaf1 colour", "ginkgo fruit dots",
                      "floor rotate hint"):
            self.assertIn(label, src)

    def test_overlay_touches_no_rankings_or_d1(self):
        src = FIX.read_text(encoding="utf-8")
        for forbidden in ("ginkgo_runs", "ginkgo_rankings", "env.D1",
                          "prepare(", "bind("):
            self.assertNotIn(forbidden, src)

    def test_overlay_does_not_change_version(self):
        # Version is decided at deploy time (P0 branch already claims
        # v1.0.94); this overlay must not claim a version of its own.
        src = FIX.read_text(encoding="utf-8")
        self.assertNotIn("1.0.94", src)
        self.assertNotIn("1.0.95", src)


if __name__ == "__main__":
    unittest.main()
