/* KC v28 — scope-limited, network-first shell caching. */
const CACHE="keychat-v110-fold-code";
const BASE=new URL(self.registration.scope);
const FILES=["index.html", "local-only.js", "two-sections.js", "phone-build.js", "agents.js", "live-preview.js", "kc-browser.js", "open-routes.js", "projects.js", "deep-research.js", "charts.js", "study.js", "tasks.js", "live-video.js", "connected-apps.js", "kc-glass.js","kc-files.js","kc-search.js","kc-cloud.js","kc-puter.js","kc-publish.js", "kc-glass.css", "kc-mark.png", "fonts/bricolage-grotesque-latin-600-normal.woff2", "fonts/bricolage-grotesque-latin-700-normal.woff2", "account.js","kc-config.js", "resume.js", "setup.js", "phone-model.js", "photo-edit.js", "kc-tools.js", "keychat-premium.css", "premium-features.css", "premium-features.js", "studio-live.html", "studio-preview.html", "studio-polish.css", "studio-polish.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "monogram.png", "key.webp", "fx.js", "keychat-v28.css", "keychat-v28.js", "kc29-studio.html", "kc29-studio.css", "kc29-studio.js", "kc29-core.js", "kc29-templates.js", "kc29-logo.png", "kc-intelligence.html", "kc-intelligence.css", "kc-intelligence.js", "kc-intelligence-core.js", "native.css", "native.js", "local-ai.js", "centres.js", "skills/catalog.json", "skills/sh-index.json", "skills/packs.json", "skills/policy.json", "earn.js", "plans.js", "i18n.js", "studio-gate.js", "workspace-theme.js", "workspace-native.css", "vendor/fonts/KaTeX_AMS-Regular.woff2", "vendor/fonts/KaTeX_Caligraphic-Bold.woff2", "vendor/fonts/KaTeX_Caligraphic-Regular.woff2", "vendor/fonts/KaTeX_Fraktur-Bold.woff2", "vendor/fonts/KaTeX_Fraktur-Regular.woff2", "vendor/fonts/KaTeX_Main-Bold.woff2", "vendor/fonts/KaTeX_Main-BoldItalic.woff2", "vendor/fonts/KaTeX_Main-Italic.woff2", "vendor/fonts/KaTeX_Main-Regular.woff2", "vendor/fonts/KaTeX_Math-BoldItalic.woff2", "vendor/fonts/KaTeX_Math-Italic.woff2", "vendor/fonts/KaTeX_SansSerif-Bold.woff2", "vendor/fonts/KaTeX_SansSerif-Italic.woff2", "vendor/fonts/KaTeX_SansSerif-Regular.woff2", "vendor/fonts/KaTeX_Script-Regular.woff2", "vendor/fonts/KaTeX_Size1-Regular.woff2", "vendor/fonts/KaTeX_Size2-Regular.woff2", "vendor/fonts/KaTeX_Size3-Regular.woff2", "vendor/fonts/KaTeX_Size4-Regular.woff2", "vendor/fonts/KaTeX_Typewriter-Regular.woff2", "vendor/github-dark.min.css", "vendor/github.min.css", "vendor/highlight.min.js", "vendor/katex-auto-render.min.js", "vendor/katex.min.css", "vendor/katex.min.js", "vendor/mammoth.browser.min.js", "vendor/marked.min.js", "vendor/pdf.min.js", "vendor/pdf.worker.min.js", "vendor/purify.min.js"];
const PATHS=new Set(FILES.map(f=>new URL(f,BASE).pathname));
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(FILES.map(f=>new Request(new URL(f,BASE),{cache:"reload"})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k.startsWith("keychat-")&&k!==CACHE) await caches.delete(k); /* drop old versions */
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==BASE.origin)return;
  const isRoot=url.pathname===BASE.pathname||url.pathname===new URL("index.html",BASE).pathname;
  const isNav=req.mode==="navigate"&&isRoot;
  if(!isNav&&!PATHS.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(req);
      if(response.ok&&!response.redirected&&(!isNav||response.headers.get("content-type")?.includes("text/html"))){
        try{await cache.put(req,response.clone());}catch(_){}
      }
      return response;
    }catch(err){
      const cached=isNav?await cache.match(new URL("index.html",BASE)):await cache.match(req)||await cache.match(req,{ignoreSearch:true});
      return cached||new Response("KC resource unavailable offline.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
    }
  })());
});
