/* KC Glass — the parts of the new design that CSS alone can't do:
   the KC orb, a personal greeting with four quick starts on the home screen, an "i" button that
   shows model details under an answer only when asked, and a calmer sidebar
   (New chat on top, Projects / Scheduled / Apps, profile + Settings at the bottom).
   Works on top of the existing app; every original button keeps working. */
(function(){
"use strict";
if(window.__kcGlass) return; window.__kcGlass=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* display font is bundled in fonts/ (works offline) */
const orb=(cls="")=>`<span class="kc-orb ${cls}" aria-hidden="true"><img src="kc-mark.png" alt="" width="64" height="64" draggable="false"></span>`;

function account(){ try{ return JSON.parse(localStorage.getItem("kc-account-v1")||"null")||{}; }catch(_){ return {}; } }
function firstName(){ const a=account(); const n=(a.name||"").trim()||(a.email||"").split("@")[0]||""; return n?n.split(/[\s._-]+/)[0].replace(/^./,c=>c.toUpperCase()):""; }
function greeting(){ const h=new Date().getHours(), n=firstName();
  const g=h<5?tr("Up late"):h<12?tr("Good morning"):h<17?tr("Good afternoon"):tr("Good evening");
  return n?g+", "+n:g; }

const ICON={
  image:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  site:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 14l-2 2 2 2M15 14l2 2-2 2"/></svg>',
  research:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M11 8v6M8 11h6"/></svg>',
  study:'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/></svg>'
};
const QUICK=[
  {k:"image",t:"Create an image",s:"Posters, logos, photos",tint:"#c2417a"},
  {k:"site",t:"Build a website",s:"See it live as it's made",tint:"#3d4fd6"},
  {k:"research",t:"Research a topic",s:"A report with sources",tint:"#1f8f84"},
  {k:"study",t:"Learn something",s:"Step by step, with quizzes",tint:"#c7861c"}
];
function startQuick(k){
  const inp=document.getElementById("input");
  if(k==="site"){ const b=document.getElementById("agentBtn"); if(b) b.click(); return; }
  const pre={image:tr("Create an image of "),research:"/research ",study:"/study "}[k];
  if(inp){ inp.value=pre; inp.dispatchEvent(new Event("input",{bubbles:true})); inp.focus(); try{ inp.setSelectionRange(pre.length,pre.length); }catch(_){} }
}
function home(){
  const e=document.querySelector("#thread .empty"); if(!e||e.dataset.kcGlass) return;
  e.dataset.kcGlass="1";
  const h=e.querySelector(".hello"); if(h){ h.insertAdjacentHTML("beforebegin",orb("kc-home-orb")); const h1=h.querySelector("h1"); if(h1) h1.textContent=greeting(); h.insertAdjacentHTML("afterend",`<p class="kc-sub">${E(tr("What are we making today?"))}</p>`); }
  const sg=e.querySelector(".sugg");
  if(sg){ sg.innerHTML=QUICK.map(q=>`<button type="button" data-kcq="${q.k}" style="--kc-tint:${q.tint}">${ICON[q.k]}<span>${E(tr(q.t))}<small>${E(tr(q.s))}</small></span></button>`).join("");
    sg.addEventListener("click",ev=>{ const b=ev.target.closest("[data-kcq]"); if(!b) return; ev.preventDefault(); ev.stopPropagation(); startQuick(b.dataset.kcq); },true); }
}
/* "i" button: show which model answered, only when asked */
const INFO='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
function infoButtons(){
  document.querySelectorAll("#thread .msg.ai").forEach(m=>{
    if(!m.querySelector(".meta")) return; const acts=m.querySelector(".acts"); if(!acts||acts.querySelector("[data-kcinfo]")) return;
    const b=document.createElement("button"); b.type="button"; b.dataset.kcinfo="1"; b.setAttribute("aria-label",tr("Answer details")); b.setAttribute("aria-pressed","false"); b.innerHTML=INFO;
    b.addEventListener("click",()=>{ const on=m.classList.toggle("kc-showmeta"); b.setAttribute("aria-pressed",on?"true":"false"); });
    acts.appendChild(b);
  });
}
/* header orb + sidebar */
function chrome(){
  const hd=document.querySelector("main header");
  if(hd&&!hd.querySelector(".kc-orb")){ hd.insertAdjacentHTML("afterbegin",orb()); const o=hd.querySelector(".kc-orb"); o.style.cursor="pointer"; o.setAttribute("role","button"); o.setAttribute("aria-label",tr("New chat")); o.removeAttribute("aria-hidden"); o.addEventListener("click",()=>{ const n=document.getElementById("newChat"); if(n) n.click(); }); }
  const top=document.querySelector("#side .top");
  if(top&&!top.querySelector(".kc-sidenew")){
    const b=document.createElement("button"); b.type="button"; b.className="kc-sidenew"; b.innerHTML=orb()+E(tr("New chat"));
    b.addEventListener("click",()=>{ const n=document.getElementById("newChat2")||document.getElementById("newChat"); if(n) n.click(); });
    top.insertBefore(b,top.firstChild);
  }
  const foot=document.querySelector("#side .sfoot");
  if(foot&&!foot.querySelector(".kc-profile")){
    const a=account(), n=firstName()||tr("Your account"), ini=(n[0]||"K").toUpperCase();
    const b=document.createElement("button"); b.type="button"; b.className="kc-profile";
    b.innerHTML=`<i class="kc-av" style="font-style:normal">${E(ini)}</i><span><b>${E(n)}</b><small>${E(a.email||tr("Settings and AI providers"))}</small></span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
    b.setAttribute("aria-label",tr("Settings and AI providers"));
    b.addEventListener("click",()=>{ const s=document.getElementById("openSettings")||document.getElementById("quickSettings"); if(s) s.click(); });
    foot.appendChild(b);
  }
}
function labels(){ document.querySelectorAll("#chats h6, #chats h5, #chats h4, #chats .grp, #chats .group").forEach(x=>{ if(x.childElementCount===0&&x.textContent.trim()==="Unfiled") x.textContent=tr("Recent"); }); }
function pass(){ try{ document.body.style.setProperty("background","transparent","important"); chrome(); home(); infoButtons(); labels(); document.body.classList.toggle("kc-home",!!document.querySelector("#thread .empty")); }catch(_){} }
function boot(){
  if(!(window.__keychat&&window.__keychat.ready)) return setTimeout(boot,150);
  if(typeof renderThread==="function"){ const prev=renderThread; renderThread=function(){ const r=prev.apply(this,arguments); pass(); return r; }; }
  new MutationObserver(()=>{ infoButtons(); home(); document.body.classList.toggle("kc-home",!!document.querySelector("#thread .empty")); }).observe(document.getElementById("thread")||document.body,{childList:true,subtree:true});
  const ch=document.getElementById("chats"); if(ch) new MutationObserver(labels).observe(ch,{childList:true,subtree:true});
  pass();
}

/* ---------- plain words: errors say what happened and what to do; the technical text stays behind "Details" ---------- */
const tt=x=>{ try{ return window.kcI18n?window.kcI18n.t(x):x; }catch(_){ return x; } };
const PLAIN=[
  [/All free AI models are busy|Every free model.{0,12}busy|No model answered/i,"KC's free AI is very busy right now. Tap Try again in a few seconds."],
  [/None of your active models can read photos/i,"KC couldn't read this photo right now. Tap Try again, or type what the photo shows."],
  [/Web search needs/i,"Web search couldn't run right now. Tap Try again in a minute."],
  [/Failed to fetch|NetworkError|Load failed|ERR_INTERNET|offline/i,"KC couldn't reach the internet. Check your connection and tap Try again."],
  [/\b(401|403)\b|invalid.{0,12}key|incorrect api key|unauthori[sz]ed/i,"The AI service didn't accept the key saved in Settings. Check it in Settings → AI providers, or remove it to use KC's free AI."],
  [/\b429\b|rate.?limit|quota|too many requests/i,"KC's free AI has reached its limit for the moment. Tap Try again in a minute."],
  [/\b5\d\d\b|Unexpected token|not valid JSON|timed? ?out|aborted/i,"The AI service had a problem. Tap Try again."]
];
const TECH=/\b(api|provider|endpoint|http|json|token|model id|stack|undefined|null)\b/i;
function plain(msg){
  const m=String(msg||""); for(const [re,say] of PLAIN) if(re.test(m)) return say;
  return TECH.test(m)?"Something went wrong. Tap Try again.":null;
}
const escH=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function plainWords(){
  if(typeof msgHtml!=="function"||msgHtml.__kc) return;
  const prev=msgHtml;
  msgHtml=function(m,i,last){
    let h=prev.apply(this,arguments);
    if(m&&m.role!=="user"&&m.error){
      const say=plain(m.error);
      if(say) h=h.replace(/<div class="err">[\s\S]*?<\/div>/,`<div class="err kc-err"><span>${escH(tt(say))}</span>${m.trail&&m.trail.length?"":`<details class="kc-errd"><summary>${escH(tt("Details"))}</summary>${escH(m.error)}</details>`}</div>`);
      else h=h.replace('<div class="err">','<div class="err kc-err">');
      h=h.replace(/<div class="fixit"><p>The free shared servers are busy[\s\S]*?<\/p>/,()=>{
        const mb=((window.kcPhone&&kcPhone.SIZES&&kcPhone.SIZES[kcPhone.size])||{}).mb||1426, gb=(mb/1024).toFixed(1);
        return `<div class="fixit"><p>${escH(tt(`To never wait, download KC's own AI to this phone once (${gb} GB): it then answers even offline.`))}</p>`;
      }).replace(/>Use KC's own model</,">"+escH(tt("Download KC's AI"))+"<").replace(/>Add a free key \(1 min\)</,">"+escH(tt("Add a free key"))+"<");
      /* no "download the AI" or "add a key" asks in the chat: ChatGPT never asks that. Both stay in Settings. */
      h=h.replace(/(<div class="fixit">)<p>[\s\S]*?<\/p>/,"$1").replace(/<button class="btn" data-phoneget[^>]*>[\s\S]*?<\/button>\s*/,"").replace(/<button class="btn ghost" data-kcsetup[^>]*>[\s\S]*?<\/button>\s*/,"");
      h=h.replace('<details class="trail" open><summary>What was tried</summary>','<details class="trail"><summary>'+escH(tt("Details"))+'</summary>');
    }
    return h;
  };
  msgHtml.__kc=true;
  try{ renderThread(); }catch(_){}
}

/* Code chat: hide the grey "wrote x (614 chars)" rows when the same change already shows as a line below */
function tidySteps(){ document.querySelectorAll("#aLog .steps").forEach(st=>{ if(!st.querySelector(".adiff")) return;
  st.querySelectorAll(".astep:not(.chk) summary b").forEach(b=>{ if(/^(wrote|edited|deleted)\s/i.test(b.textContent.trim())) b.closest(".astep").classList.add("kc-dup"); }); }); }
if(typeof renderAgent==="function"){ const prevRA=renderAgent; renderAgent=function(){ const r=prevRA.apply(this,arguments); try{ tidySteps(); }catch(_){} return r; }; }
/* Code chat: tap a change's header to show or hide its code (Undo still works) */
document.addEventListener("click",e=>{ const h=e.target.closest&&e.target.closest("#aLog .adiff .adh"); if(!h||e.target.closest("[data-undo]")) return; h.parentElement.classList.toggle("kc-open"); });

boot();
plainWords();
window.kcGlass={pass,plain};
})();
