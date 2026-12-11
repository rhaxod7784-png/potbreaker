"""Build the deployable Worker with the balance/mobile-QA SURFACE overlay.

Never deploys; never modifies cloudflare/worker.js or any game source.

This builds ONLY the surface-overlay branch (A) of game-balance-mobile-qa:
CSS/viewport changes for the live d-pad. It does NOT ship the engine or
UI-JS fixes in web/game.py / web/index.html — those cannot be shipped by
overlay and need a separate bundle restore/rebuild decision
(see cloudflare/game-balance-mobile-qa-DEPLOY.md section 6).

Base: cloudflare/worker.js as committed on main at 9b1119405cd791886cb2f7a6c4e45f2d1bdf437b
(live Cloudflare Worker #239, app v1.0.93, downloaded content/v2).
Patch: cloudflare/game-balance-mobile-qa-20261211.js
(marker POTBREAKER_GAME_BALANCE_MOBILE_QA_20261211).

The patch is inserted before the `export { worker_default as default };`
anchor, following the same pattern as scripts/restore_potbreaker_worker_v219.py,
scripts/restore_potbreaker_worker_v220.py and
scripts/restore_potbreaker_worker_v1_0_94.py.

If the AdSense P0 overlay (v1.0.94) was deployed first, the base for this
script is that P0 production file instead: update BASE_SHA256 to the
recorded SHA-256 of the P0 production file and verify both markers appear
exactly once in the output.

Output: cloudflare/production-balance-qa.js + its SHA-256, printed for the
record. The operator must record that SHA-256 in deployments/ and in
cloudflare/game-balance-mobile-qa-DEPLOY.md before uploading, and verify
it again after download. Upload itself is a separate, manual step.
"""
from hashlib import sha256
from pathlib import Path

root = Path(__file__).resolve().parents[1]
base_path = root / "cloudflare" / "worker.js"
patch_path = root / "cloudflare" / "game-balance-mobile-qa-20261211.js"
output_path = root / "cloudflare" / "production-balance-qa.js"

BASE_SHA256 = "2d84aecd7769a614cc833ab1b46367fa39899c534de9bb14b61c98f17c8147df"
MARKER = b"POTBREAKER_GAME_BALANCE_MOBILE_QA_20261211"
ANCHOR = b"\nexport {\n  worker_default as default\n};"
ANCHOR_CRLF = b"\nexport {\r\n  worker_default as default\r\n};"  # base bundle mixes LF before export with CRLF inside the block

base = base_path.read_bytes()
patch = patch_path.read_bytes()

if sha256(base).hexdigest() != BASE_SHA256:
    raise SystemExit("Base cloudflare/worker.js mismatch: not the verified 2026-12-05 live bundle. Refusing to build.")
ANCHOR_ACTUAL = ANCHOR if base.count(ANCHOR) == 1 else (ANCHOR_CRLF if base.count(ANCHOR_CRLF) == 1 else None)
if ANCHOR_ACTUAL is None:
    raise SystemExit("Export anchor not found exactly once in base. Refusing to build.")
if base.count(MARKER) != 0:
    raise SystemExit("Base already contains the balance-QA marker. Refusing to double-apply.")
if not patch.startswith(b"/* ") or patch.count(MARKER) != 1:
    raise SystemExit("Balance-QA patch marker invalid. Refusing to build.")

updated = base.replace(ANCHOR_ACTUAL, b"\n" + patch + b"\n" + ANCHOR_ACTUAL, 1)
if updated.count(MARKER) != 1 or updated.count(ANCHOR_ACTUAL) != 1:
    raise SystemExit("Built file failed marker/anchor check. Refusing to write.")
# The multipart content/v2 framing must survive untouched.
if not updated.startswith(base[:60]) or not updated.rstrip().endswith(b"--"):
    raise SystemExit("Built file framing check failed. Refusing to write.")

output_path.write_bytes(updated)
print(f"Built {output_path} ({len(updated):,} bytes, SHA-256 {sha256(updated).hexdigest()})")
print("Record this SHA-256 in deployments/ and cloudflare/game-balance-mobile-qa-DEPLOY.md before uploading.")
print("Reminder: this overlay ships surface CSS only. Engine/UI-JS fixes need the separate bundle rebuild path.")
