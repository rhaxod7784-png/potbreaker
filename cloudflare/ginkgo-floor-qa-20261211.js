/* POTBREAKER_GINKGO_FLOOR_QA_20261211
 * Ginkgo Tree Breaker + Floor Breaker QA overlay for the live Worker.
 *
 * Why this file exists: the live site is served by the Cloudflare Worker
 * bundle in cloudflare/worker.js (content/v2 download, Worker #239,
 * app v1.0.93). There is no reproducible build from web/index.html:
 * scripts/build_worker.py is archived and generates an old v1.0.0 worker,
 * and web/index.html is a v1.0.0 snapshot that contains only the main
 * Pot Breaker RE game. Ginkgo and Floor live only inside the bundle
 * (GINKGO_PAGES / BROWSER_MODULES and the FLOOR_PAGE string), so, like
 * the earlier ginkgo-tap (v220) and AdSense P0 patches, this change ships
 * as a small overlay that is appended before
 * `export { worker_default as default };`. It never touches rankings,
 * the D1 binding, or the main Pot Breaker RE engine.
 *
 * What it does (all verified against the live bundle text, 2026-12-11):
 *  GINKGO (visual only, no scoring/rule change):
 *   - Leaf stage (phase 1) was yellow (#ffc62f), almost identical to the
 *     ripe fruit (phase 2, #dfaa36) at small sizes, so players tapped
 *     leaves and lost their combo. Leaf 1 is now clearly green.
 *   - The ripe-fruit dots (.tree.fruit2:after) were hidden below 380px
 *     viewport width, removing the one shape cue that separates ripe
 *     from rotten. They are now shown at every width.
 *   - Safe-area bottom inset is honoured (env(safe-area-inset-bottom)).
 *   - No scoring, combo, tick, lock or ranking change. The combo is
 *     intentionally left unbounded (quadratic scoring); changing it
 *     would invalidate existing rankings, so it is a Jang decision.
 *   - The local lock feedback already exists (renderLocalState shows
 *     tr.locked when local.locked flips, within the 50ms local timer),
 *     so no lock-feedback patch was needed.
 *   - Portrait tap targets were NOT "fixed": the Ginkgo stage is
 *     rotated 90deg on portrait coarse-pointer screens, so the 13-col
 *     board is laid out along the phone's long edge and cells are
 *     about 53px. No rotate hint is added for Ginkgo.
 *  FLOOR (two small logic fixes + layout):
 *   - F1: a 'pawn' blessing item was deleted from the board even when
 *     spawnPawn() found no free cell to place the new pawn on, so the
 *     item vanished with nothing in return. It is now only consumed
 *     when a pawn is actually placed; otherwise the item stays on its
 *     cell for a later turn.
 *   - F2: when a crown-holding team was eliminated, the returned king
 *     was put back on crownAt (5,5) even if that cell was already
 *     occupied, creating two pieces on one cell. It now goes to the
 *     closest empty cell to the centre (openCrownCell), the same rule
 *     the queen-demote path already uses.
 *   - F3: on screens <=700px the ability button is position:fixed at
 *     the bottom of the viewport and can cover the bottom of the game
 *     area. The game area now gets 64px (+ safe-area) bottom padding
 *     so its last content can be scrolled clear of the button.
 *   - A small rotate hint is shown on portrait touch screens only:
 *     the Floor board is 11 columns with no rotated stage, so on a
 *     390px phone each cell is about 34px (below the 44px target).
 *     Turning the phone to landscape makes the board larger.
 *
 * What it deliberately does NOT do (open decisions for Jang):
 *   - Floor: teamHasLegalMove() is defined but never called, and
 *     timeouts[] is written but never read, so a team with no legal
 *     move just waits out its 10s, and a game can stall forever in
 *     the extension when the crown is empty. No forfeit/skip rule was
 *     invented; that needs a design decision.
 *   - Floor: a full game is 30 rounds x 4 turns (120 turns); at up to
 *     10s per turn that is up to 20 minutes. No pacing change was made.
 *   - Ginkgo: combo scoring is quadratic and uncapped; a single leaf
 *     tap resets the whole combo. No scoring change was made.
 *   - The AdSense P0 branch's /guide/floor and /guide/strategy pages
 *     describe Floor blessings as four heart/pot effects at 25% each.
 *     That is wrong: Floor actually hides 4 'extra turn' and 2 'pawn'
 *     items in the central 7x7 area. Correct that in the P0 branch,
 *     not here.
 *
 * Deploy: see docs/ginkgo-floor-qa-DEPLOY.md. Never deploy the legacy
 * cloudflare/worker.js on its own. This file is applied after the
 * production bundle (and after the v220 ginkgo-tap patch); every patch
 * below refuses to apply partially if its needle does not match exactly
 * once, and logs the refusal instead.
 */
(() => {
  const MARK = "pb-ginkgo-floor-qa-20261211";
  const count = (src, needle) => typeof src === "string" ? src.split(needle).length - 1 : 0;
  const replaceOnce = (src, needle, replacement, label) => {
    if (count(src, needle) !== 1) {
      console.error("[ginkgo-floor-qa] unexpected shape, skipping " + label);
      return src;
    }
    return src.replace(needle, replacement);
  };

  /* ---- Floor engine patches on the live FLOOR_PAGE string ---- */
  if (typeof FLOOR_PAGE === "string") {
    // F1: only consume a 'pawn' blessing when a pawn is actually placed.
    FLOOR_PAGE = replaceOnce(FLOOR_PAGE,
      "if(buff){game.items.delete(destination);if(buff==='pawn')spawnPawn(team)}",
      "if(buff){if(buff==='pawn'){if(spawnPawn(team))game.items.delete(destination);else buff=null;}else game.items.delete(destination);}",
      "floor pawn blessing");
    // F2: returned king goes to the closest empty cell, not crownAt.
    FLOOR_PAGE = replaceOnce(FLOOR_PAGE,
      "if(game.crownOwner===team){game.crownHolder=null;game.crownOwner=null;game.pieces.push({id:-1,team:-1,at:game.crownAt,role:'king'});}",
      "if(game.crownOwner===team){game.crownHolder=null;game.crownOwner=null;const __qaCell=openCrownCell();if(__qaCell!==undefined){game.crownAt=__qaCell;game.pieces.push({id:-1,team:-1,at:game.crownAt,role:'king'});}}",
      "floor eliminated crown");
  } else {
    console.error("[ginkgo-floor-qa] FLOOR_PAGE not found, skipping floor engine patches");
  }

  /* ---- HTML/CSS patches served through the fetch wrapper ---- */
  const GINKGO_CSS = '<style>.tree.leaf1{background:radial-gradient(circle at 40% 30%,#e8f7a8,#a9d94a 68%,#6da32e)!important;border-color:#5d8a2a!important}.viewport{padding-bottom:env(safe-area-inset-bottom,0px)}</style>';
  const FLOOR_CSS = '<style>@media(max-width:700px){.game{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))}}.pb-qa-rotate-hint{display:none}@media(orientation:portrait) and (pointer:coarse){.pb-qa-rotate-hint{display:block;position:sticky;top:0;z-index:30;background:#fff3c4;color:#5b4517;border-bottom:2px solid #d9a441;padding:8px 12px;text-align:center;font-weight:800;font-size:14px}}</style>';
  const FLOOR_HINT = '<div class="pb-qa-rotate-hint">\uD83D\uDCF1 \uAC00\uB85C\uB85C \uB3CC\uB9AC\uBA74 \uAC8C\uC784\uD310\uC774 \uB354 \uD06C\uAC8C \uBCF4\uC785\uB2C8\uB2E4</div>';

  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function(request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    const path = new URL(request.url).pathname;
    if (request.method !== "GET" || response.status !== 200 ||
        !response.headers.get("content-type")?.includes("text/html")) return response;
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    if (/^\/ginkgo(?:\/(?:en|ja|zh))?$/.test(path)) {
      let html = await response.text();
      // G1: leaf stage green, clearly distinct from ripe yellow fruit.
      html = replaceOnce(html,
        ".tree.leaf1{background:radial-gradient(circle at 40% 30%,#fff5a8,#ffc62f 68%,#d99e22);border-color:#9f6d14}",
        ".tree.leaf1{background:radial-gradient(circle at 40% 30%,#e8f7a8,#a9d94a 68%,#6da32e);border-color:#5d8a2a}",
        "ginkgo leaf1 colour");
      // G2: keep the ripe-fruit dots visible below 380px width.
      html = replaceOnce(html,
        "@media(max-width:380px){.tree.fruit2:after{display:none}}",
        "@media(max-width:380px){.tree.fruit2:after{display:block}}",
        "ginkgo fruit dots");
      html = html.replace("</head>", GINKGO_CSS + "</head>");
      return new Response(html, { status: response.status, statusText: response.statusText, headers });
    }
    if (path === "/floor") {
      let html = await response.text();
      html = replaceOnce(html,
        '<body><nav id="pb-theme-tabs"',
        FLOOR_HINT + '<body><nav id="pb-theme-tabs"',
        "floor rotate hint");
      html = html.replace("</head>", FLOOR_CSS + "</head>");
      return new Response(html, { status: response.status, statusText: response.statusText, headers });
    }
    return response;
  };
})();
