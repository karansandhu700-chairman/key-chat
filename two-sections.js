/* KEY CHAT: two sections only, Chat and Code.
   Everything else (files, photos, pictures) happens inside them, and every other screen
   (models, Key Chat model, skills, research, earn, plans, centres) lives in Settings.
   Loaded last, so it can tidy what earlier files added. Nothing is deleted: each screen
   still opens, just from Settings instead of its own section. */
(()=>{
"use strict";
if(window.__kcTwo) return; window.__kcTwo=true;
const $=s=>document.querySelector(s);
const css=document.createElement("style");
css.textContent=`
#platinumBtn,#platinumNav,#agentNav,#earnNav,#plansNav,#kcCentresNav,#kcSkillsNav{display:none!important}
.composer #routeBtn{display:none!important}
/* iPhone Safari zooms the page whenever a text box under 16px gets focus, which slid screens
   sideways (seen on Earn > Get paid). On phone-width screens every text box is 16px. */
@media (max-width:820px){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}
#kcCodeSeg{margin:0 auto}#kcCodeSeg #aTitleBtn{flex:none;font-size:16px;font-weight:500;padding:9px 18px}#kcMore .srow{width:100%}#kcMore .chev{margin-left:auto;color:var(--muted);flex:none}`;
document.head.appendChild(css);

function tidy(){
  const code=$("#agentBtn"); if(code&&code.textContent!=="Code") code.textContent="Code";
  /* any section button a later script adds to the sidebar is hidden the same way */
  document.querySelectorAll(".snav .navitem").forEach(b=>{ if(b.id!=="quickSettings"&&b.id!=="archiveView") b.style.display="none"; });
}

/* Earn is the owner's own business desk, not a feature for people using Key Chat.
   It shows only on a phone where the owner has opened Key Chat once with #owner (and #user turns it off).
   Its data was always kept on that phone only. */
try{ if(location.hash==="#owner"){ localStorage.setItem("kc-owner","1"); history.replaceState(null,"",location.pathname); }
     if(location.hash==="#user"){ localStorage.removeItem("kc-owner"); history.replaceState(null,"",location.pathname); } }catch(_){}
const OWNER=(()=>{try{return localStorage.getItem("kc-owner")==="1"}catch(_){return false}})();
const SV=d=>`<i class="sic"><svg viewBox="0 0 24 24">${d}</svg></i>`;
const ICONS={"Models":SV('<path d="M4 7h16M4 12h16M4 17h10"/>'),"Deep thinking":SV('<path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3zM10 20h4"/>'),"Speed":SV('<path d="M13 3 4 14h7l-1 7 9-11h-7z"/>'),"Key Chat model":SV('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'),
 "Devices":SV('<rect x="2" y="5" width="13" height="9" rx="1.5"/><path d="M2 17h13"/><rect x="17" y="8" width="5" height="11" rx="1.5"/>'),
 "Research":SV('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),"Skill catalogue":SV('<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z"/>'),"Earn (owner only)":SV('<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'),
 "Plans":SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>'),"What Key Chat can do":SV('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>')};
const ROWS=[
 ["Models",()=>{ if(typeof renderRouting==="function") renderRouting(); if(typeof openSheet==="function") openSheet("#routing"); }],
 ["Deep thinking",()=>{ const K=window.__keychat; if(!K?.S) return; const order=["auto","always","off"], cur=K.S.deep||"auto"; K.S.deep=order[(order.indexOf(cur)+1)%3]; try{K.flush()}catch(_){}
   const say={auto:"Deep thinking: Auto. Hard questions go to several models, then one compares them.",always:"Deep thinking: Always. Every message goes to several models first (slower).",off:"Deep thinking: Off. One model answers."}[K.S.deep];
   (K.toast||window.toast||alert)(say); document.querySelectorAll("[data-deepst]").forEach(e=>e.textContent=K.S.deep[0].toUpperCase()+K.S.deep.slice(1)); }],
 ["Speed",()=>{ const b=$("#routeBtn"); if(b&&b.onclick) b.onclick(); }],
 ["Key Chat model",()=>{ window.KeyChatLocalAI?.open?.(); }],
 ["Devices",()=>{ window.KeyChatDevicesUI?.open?.(); }],
 ["Research",()=>$("#platinumNav")?.click()],
 ["Skill catalogue",()=>$("#kcSkillsNav")?.click()],
 ...(OWNER?[["Earn (owner only)",()=>$("#earnNav")?.click()]]:[]),
 ["Plans",()=>$("#plansNav")?.click()],
 ["What Key Chat can do",()=>$("#kcCentresNav")?.click()]];

function addSettingsRows(){
  if($("#kcMore")) return;
  const first=$('#settings [data-page="home"] .sgrp, #settings .sgrp'); if(!first) return;
  const grp=document.createElement("div"); grp.className="sgrp"; grp.id="kcMore";
  ROWS.forEach(([label],i)=>{ const b=document.createElement("button"); b.type="button"; b.className="srow"; b.dataset.more=i;
    b.innerHTML=`${ICONS[label]||''}<span>${label}</span>${label==="Deep thinking"?`<em data-deepst style="margin-left:auto;color:var(--muted);font-style:normal">${((window.__keychat?.S?.deep)||"auto").replace(/^./,c=>c.toUpperCase())}</em>`:""}<svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg>`; grp.appendChild(b); });
  grp.addEventListener("click",e=>{ const b=e.target.closest("[data-more]"); if(!b) return;
    if(ROWS[+b.dataset.more][0]==="Deep thinking"){ ROWS[+b.dataset.more][1](); return; }
    document.querySelectorAll(".sheet.show").forEach(s=>s.classList.remove("show"));
    setTimeout(()=>ROWS[+b.dataset.more][1](),60); });
  first.parentNode.insertBefore(grp,first);
}

function codeSwitch(){
  const t=$("#aTitleBtn"); if(!t||$("#kcCodeSeg")) return;
  const seg=document.createElement("div"); seg.className="seg2"; seg.id="kcCodeSeg";
  const chat=document.createElement("button"); chat.type="button"; chat.textContent="Chat";
  chat.onclick=()=>{ $("#aMenuBtn")?.click(); };
  t.parentNode.insertBefore(seg,t); seg.append(chat,t); t.classList.add("on");
}
function run(){ tidy(); addSettingsRows(); codeSwitch(); }
run();
new MutationObserver(()=>{ tidy(); if(!$("#kcMore")) addSettingsRows(); codeSwitch(); }).observe(document.body,{childList:true,subtree:true});
})();
