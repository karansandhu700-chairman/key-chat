/* KC Browser: see the site you are coding the way visitors will, without a computer.
   Full-screen, browser-like view of the Code project:
   - address bar with the current page; links between your pages work (about.html, contact.html…)
   - reload, back
   - Phone / Tablet / Desktop: Desktop draws the page at 1280px wide and scales it to fit,
     so you can see how it looks on a laptop from your phone
   - an error counter that shows JavaScript errors from the page
   - "Open in new tab" opens the built page in the phone's real browser
   The page is built from the project's own files (CSS and JS inlined) and runs in a sandboxed frame. */
(function(){
"use strict";
if(window.__kcBrowser) return; window.__kcBrowser=true;
if(typeof A!=="function") return;

const SIZES={phone:390,tablet:820,desktop:1280};
let cur="index.html", hist=[], size="phone", errs=[], el=null, frame=null, nonce="", zoomFit=true;

const css=document.createElement("style");
css.textContent=`
#kcB{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:var(--bg2,#f2f2f2);color:var(--text,#111)}
#kcB[hidden],#kcB [hidden]{display:none!important}
#kcB .bar{display:flex;align-items:center;gap:6px;padding:calc(env(safe-area-inset-top,0px) + 8px) 8px 8px;background:var(--panel,#fff);border-bottom:1px solid var(--line,#ddd)}
#kcB .ib{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:none;background:none;border:0;color:inherit}
#kcB .ib:disabled{opacity:.35}
#kcB .ib svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#kcB .addr{flex:1;min-width:0;display:flex;align-items:center;gap:6px;background:var(--bg,#f4f4f4);border:1px solid var(--line,#ddd);border-radius:999px;padding:0 12px;height:38px}
#kcB .addr svg{width:14px;height:14px;stroke:var(--ok,#1a7f37);fill:none;stroke-width:2.2;flex:none}
#kcB .addr select{flex:1;min-width:0;border:0;background:none;font:inherit;font-size:14px;color:inherit;appearance:none;-webkit-appearance:none;text-overflow:ellipsis}
#kcB .tools{display:flex;align-items:center;gap:6px;padding:8px;background:var(--panel,#fff);border-bottom:1px solid var(--line,#ddd);overflow-x:auto}
#kcB .seg{display:flex;background:var(--bg,#f1f1f1);border-radius:999px;padding:3px;flex:none}
#kcB .seg button{border:0;background:none;border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;color:inherit}
#kcB .seg button.on{background:var(--panel,#fff);box-shadow:0 1px 4px #0002;font-weight:600}
#kcB .pill{border:1px solid var(--line,#ddd);border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;background:var(--panel,#fff);color:inherit;flex:none;white-space:nowrap}
#kcB .pill.bad{border-color:var(--danger,#d93025);color:var(--danger,#d93025)}
#kcB .pill.good{color:var(--ok,#1a7f37)}
#kcB .stage{flex:1;min-height:0;overflow:auto;display:flex;justify-content:center;align-items:flex-start;background:repeating-conic-gradient(#0000000a 0 25%,#0000 0 50%) 0 0/20px 20px}
#kcB .vp{background:#fff;transform-origin:top left;box-shadow:0 6px 30px #0003;flex:none}
#kcB .vp iframe{display:block;border:0;width:100%;height:100%;background:#fff}
#kcB .errs{max-height:30vh;overflow:auto;background:#1e1e1e;color:#ffb4ab;font:12px/1.5 ui-monospace,Menlo,monospace;padding:8px 12px;white-space:pre-wrap}
#kcB .errs[hidden]{display:none}`;
document.head.appendChild(css);

const I={back:'<path d="m15 18-6-6 6-6"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',reload:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'};
const svg=k=>`<svg viewBox="0 0 24 24">${I[k]}</svg>`;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };

function files(){ return (A().files)||{}; }
function pages(){ return Object.keys(files()).filter(n=>/\.html?$/i.test(n)).sort((a,b)=>a==="index.html"?-1:b==="index.html"?1:a.localeCompare(b)); }
function resolve(from,href){ try{ const u=new URL(href,"https://site.local/"+from); return decodeURIComponent(u.pathname.replace(/^\//,""))||"index.html"; }catch(_){ return null; } }

/* Build one page with its local CSS/JS inlined, plus a small probe for errors and in-site links. */
function build(name){
  const F=files(); let h=F[name]; if(h==null) return null;
  h=h.replace(/<link[^>]*>/g,m=>{ const p=(m.match(/href=["']([^"']+)["']/)||[])[1]; const f=p&&resolve(name,p); return f&&F[f]!=null&&/stylesheet/.test(m)?`<style>${F[f]}</style>`:m; });
  h=h.replace(/<script([^>]*)><\/script>/g,(m,at)=>{ const p=(at.match(/src=["']([^"']+)["']/)||[])[1]; const f=p&&resolve(name,p); return f&&F[f]!=null?`<script${at.replace(/src=["'][^"']+["']/,"")}>${F[f].replace(/<\/script/gi,"<\\/script")}<\/script>`:m; });
  nonce=Math.random().toString(36).slice(2);
  const probe=`<script>(function(){var N=${JSON.stringify(nonce)};function s(t,d){try{parent.postMessage({kcB:N,t:t,d:d},"*")}catch(e){}}
window.addEventListener("error",function(e){s("err",(e.message||"A file failed to load")+(e.lineno?" (line "+e.lineno+")":""))},true);
window.addEventListener("unhandledrejection",function(e){s("err","Promise: "+((e.reason&&e.reason.message)||e.reason))});
var ce=console.error;console.error=function(){s("err",[].map.call(arguments,String).join(" "));ce.apply(console,arguments)};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"";
if(/^#/.test(h))return; if(/^(https?:|mailto:|tel:|sms:|whatsapp:)/i.test(h)){a.target="_blank";a.rel="noopener";return;}
e.preventDefault();s("nav",h)},true);})()<\/script>`;
  return /<head[^>]*>/i.test(h)?h.replace(/<head[^>]*>/i,m=>m+probe):probe+h;
}

function ui(){
  if(el) return;
  el=document.createElement("div"); el.id="kcB"; el.hidden=true; el.setAttribute("role","dialog"); el.setAttribute("aria-label",tr("Browser preview"));
  el.innerHTML=`<div class="bar"><button class="ib" data-b="close" aria-label="${tr("Close")}">${svg("close")}</button>
    <button class="ib" data-b="back" aria-label="${tr("Back")}">${svg("back")}</button>
    <label class="addr">${svg("lock")}<select aria-label="${tr("Page")}"></select></label>
    <button class="ib" data-b="reload" aria-label="${tr("Reload")}">${svg("reload")}</button></div>
    <div class="tools"><div class="seg" role="tablist">${Object.keys(SIZES).map(k=>`<button data-s="${k}" role="tab">${tr(k[0].toUpperCase()+k.slice(1))}</button>`).join("")}</div>
    <button class="pill" data-b="zoom" hidden></button><button class="pill" data-b="errs"></button><button class="pill" data-b="tab">${tr("New tab")}</button></div>
    <div class="errs" hidden><div class="et"></div><button class="pill" data-b="fix" style="margin-top:8px;color:#fff;border-color:#fff6">${tr("Ask AI to fix")}</button></div>
    <div class="stage"><div class="vp"><iframe title="${tr("Your site")}" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-popups-to-escape-sandbox"></iframe></div></div>`;
  document.body.appendChild(el); frame=el.querySelector("iframe");
  el.addEventListener("click",e=>{
    const s=e.target.closest("[data-s]"); if(s){ size=s.dataset.s; fit(); return; }
    const b=e.target.closest("[data-b]"); if(!b) return;
    const k=b.dataset.b;
    if(k==="close") close();
    else if(k==="back"){ if(hist.length){ cur=hist.pop(); load(); } }
    else if(k==="reload") load();
    else if(k==="errs"){ const box=el.querySelector(".errs"); box.hidden=!box.hidden||!errs.length; }
    else if(k==="tab") openTab();
    else if(k==="zoom"){ zoomFit=!zoomFit; fit(); }
    else if(k==="fix") askFix();
  });
  el.querySelector("select").addEventListener("change",e=>go(e.target.value));
  addEventListener("message",e=>{ if(!frame||e.source!==frame.contentWindow||!e.data||e.data.kcB!==nonce) return;
    if(e.data.t==="err"){ errs.push(String(e.data.d).slice(0,300)); paintErrs(); }
    else if(e.data.t==="nav"){ const f=resolve(cur,e.data.d); if(f&&files()[f]!=null) go(f); else { errs.push(tr("Link goes to a page that doesn't exist yet: ")+e.data.d); paintErrs(); } } });
  addEventListener("resize",()=>{ if(!el.hidden) fit(); });
  addEventListener("keydown",e=>{ if(e.key==="Escape"&&el&&!el.hidden) close(); });
}
function paintErrs(){
  const b=el.querySelector('[data-b="errs"]'), box=el.querySelector(".errs");
  b.className="pill "+(errs.length?"bad":"good"); b.textContent=errs.length?`⚠ ${errs.length} ${tr(errs.length===1?"error":"errors")}`:"✓ "+tr("No errors");
  box.querySelector(".et").textContent=errs.join("\n"); if(!errs.length) box.hidden=true;
}
function fit(){
  el.querySelectorAll("[data-s]").forEach(b=>b.classList.toggle("on",b.dataset.s===size));
  const stage=el.querySelector(".stage"), vp=el.querySelector(".vp");
  const W=SIZES[size], avail=stage.clientWidth, H=stage.clientHeight;
  const z=el.querySelector('[data-b="zoom"]'); z.hidden=size==="phone"; z.textContent=zoomFit?tr("Zoom: fit"):tr("Zoom: 100%");
  const sc=zoomFit?Math.min(1,avail/W):1;
  vp.style.width=W+"px"; vp.style.height=Math.round(H/sc)+"px"; vp.style.transform=sc<1?`scale(${sc})`:"none";
  vp.style.marginRight=sc<1?(-(W-W*sc))+"px":"0"; stage.style.justifyContent=sc<1?"flex-start":"center";
}
function load(){
  const html=build(cur);
  const sel=el.querySelector("select"), list=pages();
  sel.innerHTML=list.map(n=>`<option value="${n.replace(/"/g,"&quot;")}"${n===cur?" selected":""}>preview.kc/${n==="index.html"?"":n}</option>`).join("");
  el.querySelector('[data-b="back"]').disabled=!hist.length;
  errs=[]; paintErrs();
  frame.srcdoc=html==null?`<p style="font:16px sans-serif;padding:24px">${tr("This page doesn't exist yet.")}</p>`:html;
  fit();
}
function askFix(){
  const inp=document.getElementById("aIn"), go=document.getElementById("aGo"); if(!inp||!go||!errs.length) return;
  const msg="The page "+cur+" shows these errors in the browser preview. Find the cause and fix them:\n"+errs.slice(0,5).join("\n");
  close(); inp.value=msg; inp.dispatchEvent(new Event("input",{bubbles:true})); go.click();
}
function go(name){ if(name===cur) return load(); hist.push(cur); cur=name; load(); }
function openTab(){
  const html=build(cur); if(html==null) return;
  const url=URL.createObjectURL(new Blob([html],{type:"text/html"}));
  const w=window.open(url,"_blank","noopener"); if(!w&&typeof toast==="function") toast(tr("Allow pop-ups to open it in a new tab."));
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function open(page){
  if(!pages().length){ if(typeof toast==="function") toast(tr("No page yet. Ask Code to build one.")); return false; }
  ui(); hist=[]; cur=page&&files()[page]!=null?page:(files()["index.html"]!=null?"index.html":pages()[0]);
  el.hidden=false; document.documentElement.style.overflow="hidden"; load(); return true;
}
function close(){ if(!el) return; el.hidden=true; frame.srcdoc=""; document.documentElement.style.overflow=""; }
window.kcBrowser={open,close,refresh:()=>{ if(el&&!el.hidden) load(); }};
})();
