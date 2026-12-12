/* KC Publish: one tap puts the website you built in Code on the internet at a real link
   (name.puter.site), through the user's own free Puter account (Puter Hosting, user-pays).
   No GitHub account, no token, no server of KC's. Publishing again updates the same link.
   The first time, Puter asks the person to sign in (one tap, free). The old GitHub Pages
   option stays in the Code menu for people who want their own repository.
   Docs: docs.puter.com/Hosting/create, docs.puter.com/FS/write */
(function(){
"use strict";
if(window.kcPublish) return;
const MAP="kc-sites-v1";
const tr=x=>{ try{ return window.kcI18n?window.kcI18n.t(x):x; }catch(_){ return x; } };
const say=m=>{ try{ toast(tr(m)); }catch(_){} };
const esc=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const getMap=()=>{ try{ return JSON.parse(localStorage.getItem(MAP)||"{}"); }catch(_){ return {}; } };
const setMap=m=>{ try{ localStorage.setItem(MAP,JSON.stringify(m)); }catch(_){} };
const blocked=()=>{ try{ return S.platinum?.profile==="private"||!!window.KeyChatLocalOnly?.enabled; }catch(_){ return false; } };
const loadPuter=()=>window.kcPuter?window.kcPuter.load():Promise.reject(new Error("Puter isn't available"));
const signedIn=()=>{ try{ return !!(window.puter&&puter.auth&&puter.auth.isSignedIn()); }catch(_){ return false; } };

function slug(html){
  const t=(/<title[^>]*>([^<]*)<\/title>/i.exec(html||"")||[])[1]||"my-site";
  const s=t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,24)||"my-site";
  return s+"-"+Math.random().toString(36).slice(2,6);
}
function current(){ try{ const a=A(); const h=buildPage(a); return h==null?null:{id:a.id||"default",html:h}; }catch(_){ return null; } }

async function publish(btn){
  if(blocked()){ say("Publishing is off in private and local-only mode."); return; }
  const p=current(); if(!p){ say("Build something first: there's no page to publish yet."); return; }
  if(!(window.puter&&window.puter.hosting)){
    btn.disabled=true; btn.textContent=tr("Getting ready…");
    try{ await loadPuter(); btn.textContent=tr("Tap again to publish"); }
    catch(_){ btn.textContent=tr("Publish"); say("Couldn't reach Puter. Check your internet and try again."); }
    btn.disabled=false; return;
  }
  try{ if(!signedIn()) await puter.auth.signIn(); }catch(_){ say("Sign-in was closed, so nothing was published."); return; }
  if(!signedIn()){ say("Sign-in didn't finish, so nothing was published."); return; }
  try{ localStorage.setItem("kc-puter-on","1"); }catch(_){}
  btn.disabled=true; btn.textContent=tr("Publishing…");
  try{
    const map=getMap(); let sub=map[p.id], fresh=!sub;
    if(fresh) sub=slug(p.html);
    await puter.fs.write("kc-sites/"+sub+"/index.html",p.html,{createMissingParents:true,overwrite:true});
    if(fresh){
      let made=null;
      for(let i=0;i<3&&!made;i++){
        try{ made=await puter.hosting.create(sub,"kc-sites/"+sub); }
        catch(e){ if(i===2) throw e; sub=slug(p.html); await puter.fs.write("kc-sites/"+sub+"/index.html",p.html,{createMissingParents:true,overwrite:true}); }   /* name taken: try another */
      }
      sub=(made&&made.subdomain)||sub;
      map[p.id]=sub; setMap(map);
    }
    const url="https://"+sub+".puter.site";
    show(btn,url,fresh);
    say(fresh?"Your site is live.":"Your site is updated.");
  }catch(e){
    say("Publishing didn't work: "+String(e&&e.message||e).slice(0,120));
  }finally{ btn.disabled=false; btn.textContent=tr("Publish"); }
}
function show(btn,url,fresh){
  const host=btn.closest("#aLive")||btn.closest(".preview-controls")||document.body;
  let out=host.querySelector(".kc-pub-out");
  if(!out){ out=document.createElement("div"); out.className="kc-pub-out"; (host.id==="aLive"?host.querySelector(".lh"):host).after(out); }
  out.innerHTML=`<span>${esc(tr(fresh?"Live at":"Updated at"))}</span> <a href="${esc(url)}" target="_blank" rel="noopener">${esc(url.replace("https://",""))}</a>`+
    `<button type="button" data-pub="copy">${esc(tr("Copy link"))}</button><button type="button" data-pub="share">${esc(tr("Share"))}</button>`;
  out.dataset.url=url;
}
function mount(){
  const lh=document.querySelector("#aLive .lh");
  if(lh&&!lh.querySelector(".kc-pub")){ const b=document.createElement("button"); b.type="button"; b.className="kc-pub"; b.textContent=tr("Publish"); lh.appendChild(b); }
  const pc=document.querySelector("#preview .preview-controls");
  if(pc&&!pc.querySelector(".kc-pub")){ const b=document.createElement("button"); b.type="button"; b.className="kc-pub"; b.textContent=tr("Publish"); pc.appendChild(b); }
  /* get Puter ready in the background once there is a page, so the first tap can open the sign-in */
  if((lh||pc)&&!blocked()&&!window.puter&&current()) loadPuter().catch(()=>{});
}
document.addEventListener("click",async ev=>{
  const t=ev.target;
  const pb=t.closest&&t.closest(".kc-pub"); if(pb){ ev.preventDefault(); ev.stopPropagation(); publish(pb); return; }
  const a=t.closest&&t.closest("[data-pub]"); if(!a) return;
  const url=a.closest(".kc-pub-out")?.dataset.url; if(!url) return;
  ev.preventDefault();
  if(a.dataset.pub==="copy"){ try{ await navigator.clipboard.writeText(url); say("Link copied."); }catch(_){ say(url); } return; }
  try{ if(navigator.share){ await navigator.share({title:tr("My website"),url}); return; } }catch(e){ if(e&&e.name==="AbortError") return; }
  open("https://wa.me/?text="+encodeURIComponent(url),"_blank","noopener");
},true);
if(typeof renderAgent==="function"){ const prev=renderAgent; renderAgent=function(){ const r=prev.apply(this,arguments); try{ mount(); }catch(_){} return r; }; }
let tm=0; new MutationObserver(()=>{ clearTimeout(tm); tm=setTimeout(()=>{ try{ mount(); }catch(_){} },400); }).observe(document.body,{childList:true,subtree:true});
window.kcPublish={publish,mount,slug};
})();
