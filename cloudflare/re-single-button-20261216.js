// pb-re-single-button-20261216
// RE title: single start button. The drawn pill in the title art is the
// visible button; #openIntro becomes a transparent hit-area tracking the
// art rect via shared CSS variables (see docs/re-single-button-20261216.md).
(() => {
  const CSS = "/* RE title single start button (2026-12-16).\n   Cause of the duplicate: the title art (1448x1086) already contains a drawn\n   yellow \"게임 시작\" pill (x 37.15-62.85%, y 42.73-49.54% of the art), and\n   #openIntro was originally a transparent hit-area over it\n   (.start-art-button). Later overlays restyled .home-start as a visible\n   fixed-size yellow button (300x64 desktop / 240x60 mobile, top 43%/37.5%)\n   while the art scaled with the stage, so at most sizes the HTML button sat\n   above/smaller than the drawn one and both showed.\n   Fix: one geometry source. --pb-art-w/h/cx/cy describe the rendered art\n   rect; the illustration and the transparent hit-area both derive from it,\n   so the clickable area always covers exactly the drawn pill at any size.\n   The button keeps its text/aria-label for assistive tech and keyboard\n   focus, but paints nothing itself. */\n#title{--pb-art-w:min(100cqw,133.333cqh);--pb-art-h:calc(var(--pb-art-w)*.75);--pb-art-cx:50cqw;--pb-art-cy:50cqh}\n/* Blurred extension must not read as a second, clipped title. */\n#title::before{filter:blur(38px) saturate(1.08)!important;opacity:.92!important}\n/* Fill the letterbox band around the 16:9 desktop/tablet stage (e.g.\n   768x1024) with the same blurred art instead of a huge empty pale band. */\nbody:has(#title:not(.hidden)) .viewport::before{content:\"\";position:absolute;inset:-6%;background:url('/_pb_inline/v217/1.webp') center/cover no-repeat;filter:blur(38px) saturate(1.08);opacity:.92;z-index:0;pointer-events:none}\nbody:has(#title:not(.hidden)) .stage{z-index:1}\n#title img.title-illustration{left:var(--pb-art-cx)!important;right:auto!important;top:var(--pb-art-cy)!important;width:var(--pb-art-w)!important;height:var(--pb-art-h)!important;max-width:none!important;max-height:none!important;transform:translate(-50%,-50%)!important;object-fit:fill!important}\n#title button.home-start.start-art-button{left:calc(var(--pb-art-cx) - var(--pb-art-w)*.1285)!important;top:calc(var(--pb-art-cy) - var(--pb-art-h)*.0387 - max(24px,calc(var(--pb-art-h)*.0341)))!important;width:calc(var(--pb-art-w)*.257)!important;height:max(48px,calc(var(--pb-art-h)*.0682))!important;min-height:48px!important;transform:none!important;background:transparent!important;border:0!important;box-shadow:none!important;color:transparent!important;font-size:0!important;text-shadow:none!important;border-radius:999px!important;cursor:pointer!important;z-index:30!important;padding:0!important}\n#title button.home-start.start-art-button::before{display:none!important;content:none!important}\n#title button.home-start.start-art-button:hover{transform:none!important;box-shadow:0 0 0 3px #ffffff66!important}\n#title button.home-start.start-art-button:focus-visible{outline:4px solid #ffd26d!important;outline-offset:3px!important;box-shadow:0 0 0 7px #26345288!important}\n@media (orientation:portrait) and (max-width:700px){\n  /* Same composition as before (art 205% wide, top 2.5%, title fully\n     visible, sides cropped); only the button becomes the drawn pill. */\n  #title{--pb-art-w:205cqw;--pb-art-cy:calc(2.5cqh + var(--pb-art-h)/2)}\n}\n@media (orientation:portrait) and (min-width:701px){\n  /* Portrait tablet/desktop window: the 16:9 title stage left a huge empty\n     band above/below (768x1024: stage only 432 tall). Fill the area below\n     the nav like the <=700px portrait layout; art contain + blurred fill\n     keeps the whole title visible. Gameplay/intro stages are untouched\n     (this only applies while #title is shown). Nav border is 3px beyond\n     --pb-nav-h, hence the -3px so the bottom links stay in view. */\n  body:has(#title:not(.hidden)) .viewport{height:calc(100dvh - var(--pb-nav-h,54px) - 3px)!important}\n  body:has(#title:not(.hidden)) .stage{width:100vw!important;height:calc(100dvh - var(--pb-nav-h,54px) - 3px)!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important}\n}\n";
  const NEEDLE = '<button class="start-art-button home-start" id="openIntro"';
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-re-single-button-20261216")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    if (!before.includes(NEEDLE) || !before.includes("</head>")) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before.replace("</head>", "<style id=\"pb-re-single-button-20261216-css\">\n" + CSS + "\n</style></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-re-single-button", "20261216");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
