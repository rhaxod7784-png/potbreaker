// pb-no-plabel-20261217
// Jang instruction 2026-12-17 14:33 KST: '폿브레이커는 빼' — remove the
// P1/P2/P3/P4 player-number labels (.team-mark) from Floor piece heads.
// Overlay delta on live #250 (112f0cac...). Path-scoped to /floor only.
// Piece identity stays readable via character art + faction colour ring
// (.cell.team-N inset shadow) + bottom piece-band; king banner/♛ pill
// unchanged. No rules/ability/AI change.
(() => {
  const CSS = `
/* no P-labels on piece heads; faction colour ring + band remain */
#board .cell .team-mark{display:none!important}
`;
  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function (request, env, ctx) {
    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (request.method !== "GET" || response.status !== 200) return response;
    let pathname = "";
    try { pathname = new URL(request.url).pathname; } catch { return response; }
    if (pathname !== "/floor" && pathname !== "/floor/") return response;
    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;
    const before = await response.text();
    if (before.includes("pb-no-plabel-20261217") || !before.includes("</head>") || !before.includes('id="abilityBtn"')) {
      return new Response(before, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    const text = before.replace("</head>", "<style id=\"pb-no-plabel-20261217-css\">" + CSS + "</style></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-no-plabel", "20261217");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
