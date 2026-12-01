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
#kcMore .srow{width:100%}#kcMore .chev{margin-left:auto;color:var(--muted);flex:none}`;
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
const ICON='<i class="sic"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></i>';
const ROWS=[
 ["Models",()=>{ if(typeof renderRouting==="function") renderRouting(); if(typeof openSheet==="function") openSheet("#routing"); }],
 ["Speed",()=>{ const b=$("#routeBtn"); if(b&&b.onclick) b.onclick(); }],
 ["Key Chat model",()=>{ window.KeyChatLocalAI?.open?.(); }],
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
    b.innerHTML=`${ICON}<span>${label}</span><svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg>`; grp.appendChild(b); });
  grp.addEventListener("click",e=>{ const b=e.target.closest("[data-more]"); if(!b) return;
    document.querySelectorAll(".sheet.show").forEach(s=>s.classList.remove("show"));
    setTimeout(()=>ROWS[+b.dataset.more][1](),60); });
  first.parentNode.insertBefore(grp,first);
}

function run(){ tidy(); addSettingsRows(); }
run();
new MutationObserver(()=>{ tidy(); if(!$("#kcMore")) addSettingsRows(); }).observe(document.body,{childList:true,subtree:true});
})();
