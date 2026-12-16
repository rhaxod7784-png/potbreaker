#!/usr/bin/env python3
"""Generate overlay delta JS from title-single-button.css."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
css = (root / "title-single-button.css").read_text()
delta = """// pb-re-single-button-20261216
// RE title: single start button. The drawn pill in the title art is the
// visible button; #openIntro becomes a transparent hit-area tracking the
// art rect via shared CSS variables (see docs/re-single-button-20261216.md).
(() => {
  const CSS = %s;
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
    const text = before.replace("</head>", "<style id=\\"pb-re-single-button-20261216-css\\">\\n" + CSS + "\\n</style></head>");
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, max-age=0");
    headers.set("x-pb-re-single-button", "20261216");
    return new Response(text, { status: response.status, statusText: response.statusText, headers });
  };
})();
""" % json.dumps(css, ensure_ascii=False)
out = root / "cloudflare/re-single-button-20261216.js"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(delta)
print(f"wrote {out} {len(delta)} bytes")
