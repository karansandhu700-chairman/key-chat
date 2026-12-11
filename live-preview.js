/* KC Code: live preview.
   Phone coding only makes sense if you can see the result while it is being built.
   As soon as the project has an index.html, a preview panel sits above the Code composer
   and redraws itself every time the agent writes or edits a file. Full screen opens the
   existing preview sheet. Nothing is sent anywhere: the page is built from the project's
   own files with buildPage() and shown in a sandboxed frame. */
(function(){
"use strict";
if(window.__kcLive) return; window.__kcLive=true;
if(typeof renderAgent!=="function"||typeof buildPage!=="function"||typeof A!=="function") return;

const css=document.createElement("style");
css.textContent=`
#aLive{flex:none;border-top:1px solid var(--line);background:var(--bg2,var(--bg))}
#aLive .lh{display:flex;align-items:center;gap:8px;padding:6px 12px}
#aLive .lh b{flex:1;font-size:14px}
#aLive .dot{width:8px;height:8px;border-radius:50%;background:var(--ok,#1a7f37)}
#aLive.flash .dot{animation:kcLive .5s ease-in-out 3}
@keyframes kcLive{50%{transform:scale(1.9);opacity:.6}}
#aLive button{border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:13px;background:var(--panel,#fff);color:var(--text)}
#aLive iframe{display:block;width:100%;height:36vh;border:0;background:#fff}
#aLive.min iframe{display:none}`;
document.head.appendChild(css);

let lastPage=null, lastChat=null;
function tr(s){ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } }
function dock(){
  const pane=document.getElementById("aChatPane"); if(!pane) return;
  const a=A(), page=buildPage(a);
  let el=document.getElementById("aLive");
  if(page==null){ if(el) el.hidden=true; lastPage=null; return; }
  if(!el){
    el=document.createElement("div"); el.id="aLive";
    el.innerHTML=`<div class="lh"><span class="dot" aria-hidden="true"></span><b>${tr("Live preview")}</b>`+
      `<button type="button" data-l="min">${tr("Hide")}</button><button type="button" data-l="full">${tr("Open browser")}</button></div>`+
      `<iframe title="${tr("Live preview")}" sandbox="allow-scripts allow-forms allow-popups allow-modals"></iframe>`;
    pane.insertBefore(el,pane.querySelector(".acomp"));
    el.addEventListener("click",e=>{
      const b=e.target.closest("[data-l]"); if(!b) return;
      if(b.dataset.l==="full"){ if(window.kcBrowser&&window.kcBrowser.open()) return; if(typeof openPreview==="function") openPreview(); return; }
      el.classList.toggle("min"); b.textContent=tr(el.classList.contains("min")?"Show":"Hide");
    });
  }
  el.hidden=false;
  const id=a.id||"";
  if(page!==lastPage||id!==lastChat){
    el.querySelector("iframe").srcdoc=page;
    if(lastPage!=null&&id===lastChat){ el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
    lastPage=page; lastChat=id;
    if(window.kcBrowser) window.kcBrowser.refresh();
    const log=document.getElementById("aLog"); if(log) log.scrollTop=log.scrollHeight;
  }
}
const prev=renderAgent;
renderAgent=function(){ prev.apply(this,arguments); try{ dock(); }catch(_){} };
window.kcLivePreview={refresh:dock};
})();
