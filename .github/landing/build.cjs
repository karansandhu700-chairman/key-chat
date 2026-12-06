/* Builds one landing page per language (/<code>/index.html) plus sitemap.xml, from pages.json.
   Run: node .github/landing/build.cjs   Pages are plain HTML with no script, so they load fast
   and search engines read every word. Each page's button opens KC in that language. */
const fs=require("fs"), path=require("path");
const ROOT=path.join(__dirname,"..",".."), BASE="https://karansandhu700-chairman.github.io/key-chat/";
const P=JSON.parse(fs.readFileSync(path.join(__dirname,"pages.json"),"utf8"));
const RTL={ar:1,ur:1};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const codes=Object.keys(P);
const alt=codes.map(c=>`<link rel="alternate" hreflang="${c}" href="${BASE}${c}/">`).join("\n")+`\n<link rel="alternate" hreflang="x-default" href="${BASE}en/">`;
for(const c of codes){
  const p=P[c], app=`../?lang=${c}`;
  const faqLd={"@context":"https://schema.org","@type":"FAQPage","mainEntity":p.faq.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))};
  const appLd={"@context":"https://schema.org","@type":"SoftwareApplication","name":"KC","applicationCategory":"ProductivityApplication","operatingSystem":"Android, iOS, Web","inLanguage":c,"url":BASE+c+"/","description":p.desc,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}};
  const html=`<!doctype html>
<html lang="${c}" dir="${RTL[c]?"rtl":"ltr"}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${BASE}${c}/">
${alt}
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}">
<meta property="og:image" content="${BASE}icon-512.png"><meta property="og:url" content="${BASE}${c}/"><meta property="og:type" content="website">
<link rel="icon" href="../icon-192.png"><link rel="apple-touch-icon" href="../apple-touch-icon.png">
<script type="application/ld+json">${JSON.stringify(appLd)}</script>
<script type="application/ld+json">${JSON.stringify(faqLd)}</script>
<style>
:root{color-scheme:light dark;--bg:light-dark(#fafafa,#111);--ink:light-dark(#141414,#eee);--mute:light-dark(#5c5c5c,#a8a8a8);--card:light-dark(#fff,#1b1b1b);--line:light-dark(#e3e3e3,#2c2c2c);--acc:#2f5bd8}
*{box-sizing:border-box;min-width:0}body{margin:0;overflow-x:clip;background:var(--bg);color:var(--ink);font:17px/1.6 -apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
main{max-width:680px;margin:0 auto;padding:28px 20px 48px}
.top{display:flex;align-items:center;gap:10px;margin-bottom:28px}.top img{border-radius:10px}.top b{font-size:20px}
h1{font-size:clamp(28px,6vw,40px);line-height:1.15;margin:0 0 14px;text-wrap:balance}
.lead{font-size:19px;color:var(--mute);margin:0 0 22px}
.cta{display:inline-block;background:var(--acc);color:#fff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px;font-size:18px}
.cta:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
ul.b{list-style:none;padding:0;margin:30px 0}ul.b li{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 16px;margin:0 0 8px}
h2{font-size:21px;margin:30px 0 10px}ol{padding-inline-start:22px}ol li{margin:0 0 6px}
.price{border-inline-start:4px solid var(--acc);padding:6px 14px;margin:24px 0}
details{border-bottom:1px solid var(--line);padding:10px 0}summary{font-weight:700;cursor:pointer}details p{margin:8px 0 0;color:var(--mute)}
nav{margin-top:40px;font-size:15px;display:flex;flex-wrap:wrap;gap:6px 14px}nav a{color:var(--mute);white-space:nowrap}nav a[aria-current]{color:var(--ink);font-weight:700}
</style></head><body><main>
<div class="top"><img src="../icon-192.png" alt="" width="40" height="40"><b>KC</b></div>
<h1>${esc(p.h1)}</h1>
<p class="lead">${esc(p.lead)}</p>
<a class="cta" href="${app}">${esc(p.cta)}</a>
<ul class="b">${p.b.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
<h2>${esc(p.st)}</h2>
<ol>${p.s.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
<p class="price">${esc(p.price)}</p>
<h2>FAQ</h2>
${p.faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
<p style="margin-top:28px"><a class="cta" href="${app}">${esc(p.cta)}</a></p>
<nav aria-label="Languages">${codes.map(k=>`<a href="../${k}/" hreflang="${k}" lang="${k}"${k===c?' aria-current="page"':""}>${esc(P[k].name)}</a>`).join("")}</nav>
</main></body></html>
`;
  fs.mkdirSync(path.join(ROOT,c),{recursive:true});
  fs.writeFileSync(path.join(ROOT,c,"index.html"),html);
}
const today=new Date().toISOString().slice(0,10);
fs.writeFileSync(path.join(ROOT,"sitemap.xml"),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url><loc>${BASE}</loc><lastmod>${today}</lastmod></url>
${codes.map(c=>`<url><loc>${BASE}${c}/</loc><lastmod>${today}</lastmod>${codes.map(k=>`<xhtml:link rel="alternate" hreflang="${k}" href="${BASE}${k}/"/>`).join("")}</url>`).join("\n")}
<url><loc>${BASE}download.html</loc><lastmod>${today}</lastmod></url>
</urlset>
`);
console.log("built",codes.length,"pages + sitemap.xml");
