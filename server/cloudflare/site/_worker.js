/* KC on Cloudflare Pages: serves the app at the root of its own address.
   Every request is read from the GitHub Pages copy (karansandhu700-chairman.github.io/key-chat),
   so each push to main is live here too, with nothing to redeploy.
   It also answers /.well-known/assetlinks.json, which lets the Android app open full screen. */
const ORIGIN = "https://karansandhu700-chairman.github.io";
const BASE = "/key-chat";
const ASSETLINKS = [{
  relation: ["delegate_permission/common.handle_all_urls"],
  target: { namespace: "android_app", package_name: "com.keychat.kc",
    sha256_cert_fingerprints: ["C9:67:84:AA:2B:4D:3A:BB:30:85:5E:CB:34:58:1A:BA:98:96:25:D0:C4:24:12:22:E6:02:05:88:82:3B:AE:3E"] }
}];
const TEXT = /^(text\/|application\/(javascript|json|manifest\+json|xml|rss\+xml)|image\/svg)/;

export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/.well-known/assetlinks.json")
      return new Response(JSON.stringify(ASSETLINKS), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" } });
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    if (url.pathname === BASE || url.pathname.startsWith(BASE + "/"))   /* old /key-chat/... links */
      return Response.redirect(url.origin + (url.pathname.slice(BASE.length) || "/") + url.search, 301);
    const up = await fetch(ORIGIN + BASE + url.pathname + url.search, { method: req.method, redirect: "manual", cf: { cacheTtl: 120, cacheEverything: true } });
    const h = new Headers(up.headers);
    ["x-github-request-id", "x-fastly-request-id", "x-served-by", "x-cache", "x-cache-hits", "x-timer", "via", "x-proxy-cache"].forEach(k => h.delete(k));
    const loc = h.get("Location");
    if (loc) h.set("Location", loc.replace(ORIGIN + BASE, url.origin).replace(/^\/key-chat/, ""));
    if (up.status === 404) {
      const nf = await fetch(ORIGIN + BASE + "/404.html");
      if (nf.ok) return new Response(fix(await nf.text(), url.origin), { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    const type = h.get("Content-Type") || "";
    if (req.method === "GET" && up.ok && TEXT.test(type)) {
      h.delete("Content-Length"); h.delete("ETag");
      return new Response(fix(await up.text(), url.origin), { status: up.status, headers: h });
    }
    return new Response(up.body, { status: up.status, headers: h });
  }
};
/* Absolute links to the GitHub copy point here instead, so the app, its share links and SEO tags use this address. */
const fix = (s, here) => s.split(ORIGIN + BASE + "/").join(here + "/").split(ORIGIN + BASE + '"').join(here + '"');
