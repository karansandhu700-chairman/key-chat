/* KC's own backup AI: the last answer route, so customers never meet "every model is busy".
   When every free shared model has failed, KC asks its own server (server/cloudflare/worker.js, /ai with
   provider "kc"), which answers with Cloudflare Workers AI from KC's free daily allowance.
   For signed-in users only (KC requires an account anyway), text questions only, a small daily
   cap per user on the server. Private profile and local-only mode never use it. */
(function(){
"use strict";
if(window.kcCloudBackup) return;
try{
  if(typeof PROVIDERS==="object" && !PROVIDERS.kc)
    PROVIDERS.kc={id:"kc",name:"KC's server",base:"",tier:"free",signup:"",note:"KC's own backup AI, used only when the free models are busy.",defaults:[],keyless:true};
}catch(_){}
const MODEL="kc-backup";
const signedIn=()=>{ try{ return !!(window.KC_CONFIG?.accountsUrl && window.kcAccount?.user()?.session); }catch(_){ return false; } };
const blocked=()=>{ try{ return S.platinum?.profile==="private" || !!window.KeyChatLocalOnly?.enabled; }catch(_){ return false; } };
/* use the backup only once KC's server says it has it (an older server would answer "Pro needed") */
let ready=false;
try{ const u=window.KC_CONFIG?.accountsUrl; if(u) fetch(u,{method:"GET"}).then(r=>r.json()).then(j=>{ ready=!!(j&&j.backupAI); }).catch(()=>{}); }catch(_){}
const orig=window.candidates;
if(typeof orig!=="function") return;
window.candidates=function(opts){
  const list=orig.apply(this,arguments)||[];
  const o=opts||{};
  if(!ready||o.search||o.vision||blocked()||!signedIn()) return list;
  if(list.some(e=>e.p==="kc")) return list;
  return [...list,{p:"kc",m:MODEL,on:true,kcCloud:true}];
};
window.kcCloudBackup={MODEL,signedIn,ready:()=>ready};
})();
