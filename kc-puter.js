/* KC + Puter: free answers when every free model is busy, and free photo editing, with no keys and no server.
   Puter (puter.com, js.puter.com) uses a "user-pays" model: each person signs in once to their own free
   Puter account, and their AI use runs on that account. KC pays nothing and holds no key.
   - Chat: tried only after every free shared model has failed. Text only.
   - Photo edits other than backgrounds: when the user has no Google/OpenAI key of their own.
   Nothing goes to Puter until the person taps "Continue for free" and signs in. Private profile and
   local-only mode never use it. Docs: docs.puter.com/AI/chat, docs.puter.com/AI/txt2img */
(function(){
"use strict";
if(window.kcPuter) return;
const SRC="https://js.puter.com/v2/", FLAG="kc-puter-on";
const CHAT_MODEL="openai/gpt-5.4-nano";          /* small and cheap, so a free Puter allowance lasts */
const EDIT_MODEL="gemini-3.1-flash-image";        /* Puter's documented image-editing example model */
const tr=x=>{ try{ return window.kcI18n?window.kcI18n.t(x):x; }catch(_){ return x; } };
const say=m=>{ try{ toast(tr(m)); }catch(_){} };
const esc=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
try{ if(typeof PROVIDERS==="object" && !PROVIDERS.puter) PROVIDERS.puter={id:"puter",name:"Puter",base:"",tier:"free",signup:"https://puter.com",note:"Free through your own Puter account.",defaults:[],keyless:true}; }catch(_){}

let loading=null;
function load(){
  if(window.puter&&window.puter.ai) return Promise.resolve(window.puter);
  if(loading) return loading;
  loading=new Promise((res,rej)=>{
    const s=document.createElement("script"); s.src=SRC; s.async=true;
    s.onload=()=>window.puter?res(window.puter):(loading=null,rej(new Error("Puter didn't load")));
    s.onerror=()=>{ loading=null; rej(new Error("Puter couldn't be reached")); };
    document.head.appendChild(s);
  });
  return loading;
}
const signedIn=()=>{ try{ return !!(window.puter&&puter.auth&&puter.auth.isSignedIn()); }catch(_){ return false; } };
const blocked=()=>{ try{ return S.platinum?.profile==="private"||!!window.KeyChatLocalOnly?.enabled; }catch(_){ return false; } };
/* someone who signed in before: load Puter quietly so the backup is ready without a tap */
try{ if(localStorage.getItem(FLAG)==="1" && !blocked()) setTimeout(()=>load().catch(()=>{}),1500); }catch(_){}

/* ---------- chat: last resort after every free model failed ---------- */
const textOf=c=>typeof c==="string"?c:Array.isArray(c)?c.filter(x=>x&&x.type==="text").map(x=>x.text).join("\n"):String(c||"");
async function puterChat(messages,onToken,signal,why){
  const t0=performance.now();
  const msgs=(messages||[]).map(m=>({role:["system","assistant","user"].includes(m.role)?m.role:"user",content:textOf(m.content)})).filter(m=>m.content);
  const resp=await puter.ai.chat(msgs,{model:CHAT_MODEL,stream:true});
  let got="";
  for await (const part of resp){
    if(signal&&signal.aborted) break;
    if(part&&part.type==="error") throw new Error(part.message||"Puter couldn't answer");
    const t=part&&part.text; if(t){ got+=t; onToken(got); }
  }
  if(!got) throw why;
  const trail=(why&&why.trail)||[];
  return {text:got,meta:{p:"puter",provider:"Puter",model:CHAT_MODEL,ms:Math.round(performance.now()-t0),failovers:trail.length,trail,fallback:true}};
}
const origRoute=window.routeChat;
if(typeof origRoute==="function"){
  window.routeChat=async function(messages,opts,onToken,signal){
    try{ return await origRoute.apply(this,arguments); }
    catch(e){
      const o=opts||{};
      if(!e||e.stopped||(signal&&signal.aborted)||blocked()||o.vision||e.fix==="search") throw e;
      if(!signedIn()){ load().catch(()=>{}); try{ e.fix="puter"; }catch(_){} throw e; }
      try{ return await puterChat(messages,onToken||(()=>{}),signal,e); }
      catch(_){ throw e; }   /* Puter failed too: show the original busy message */
    }
  };
}

/* ---------- photo edits without a key of the user's own ---------- */
const NEED_EDIT="KC can make this edit for free through Puter. Tap “Edit for free” below to sign in once; after that, photo edits just work.";
async function toDataUrl(src){
  if(String(src).startsWith("data:")) return src;
  try{ const b=await (await fetch(src)).blob(); return await new Promise((r,j)=>{ const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.onerror=j; fr.readAsDataURL(b); }); }
  catch(_){ return src; }
}
const origEdit=window.editPhoto;
if(typeof origEdit==="function"){
  window.editPhoto=async function(pic,instruction,signal){
    let own=false; try{ own=EDIT_ROUTES.some(r=>configured(r.p)); }catch(_){}
    if(own||blocked()) return origEdit.apply(this,arguments);
    if(!signedIn()){ load().catch(()=>{}); throw Object.assign(new Error(tr(NEED_EDIT)),{soft:true,puter:true}); }
    const t0=performance.now(), m=/^data:([^;,]+);base64,(.*)$/.exec(pic||"");
    if(!m) throw new Error("that photo couldn't be read");
    const img=await puter.ai.txt2img("Edit this photo: "+instruction+". Keep everything else in the photo exactly the same.",{model:EDIT_MODEL,input_image:m[2],input_image_mime_type:m[1]});
    if(signal&&signal.aborted) throw Object.assign(new Error("Stopped."),{stopped:true});
    const src=img&&(img.src||String(img)); if(!src) throw new Error("no picture came back");
    let data=await toDataUrl(src);
    if(data.startsWith("data:")) try{ data=await shrinkDataUrl(data,1536,.9); }catch(_){}
    return {data,meta:{p:"puter",provider:"Puter",model:EDIT_MODEL,ms:Math.round(performance.now()-t0),failovers:0,trail:[]}};
  };
}

/* ---------- the one-tap button in the chat ---------- */
function decorate(){
  if(typeof msgHtml!=="function"||msgHtml.__kcPuter) return;
  const prev=msgHtml;
  msgHtml=function(m,i,last){
    let h=prev.apply(this,arguments);
    if(!m||m.role==="user"||!last||blocked()) return h;
    let block="";
    if(m.error&&m.fix==="puter") block=`<div class="fixit kc-puter"><p>${esc(tr("Keep going for free: sign in to Puter once (free). After that KC answers even when it's busy."))}</p><button class="btn" data-kcputer="chat" type="button">${esc(tr("Continue for free"))}</button></div>`;
    else if(m.noEdit&&/Puter/.test(m.content||"")) block=`<button class="btn kc-puter-edit" data-kcputer="edit" type="button">${esc(tr("Edit for free"))}</button>`;
    if(block){ load().catch(()=>{}); h=h.replace('<div class="acts">',block+'<div class="acts">'); }
    return h;
  };
  msgHtml.__kcPuter=true;
  try{ renderThread(); }catch(_){}
}
document.addEventListener("click",async ev=>{
  const b=ev.target.closest&&ev.target.closest("[data-kcputer]"); if(!b) return;
  ev.preventDefault(); ev.stopPropagation();
  if(!(window.puter&&window.puter.auth)){
    b.disabled=true; const t=b.textContent; b.textContent=tr("Getting ready…");
    try{ await load(); b.textContent=tr("Tap again to sign in"); }catch(_){ b.textContent=t; say("Puter couldn't be reached. Check your internet and try again."); }
    b.disabled=false; return;
  }
  try{ if(!signedIn()) await puter.auth.signIn(); }catch(_){ say("Puter sign-in was closed."); return; }
  if(!signedIn()){ say("Puter sign-in didn't finish."); return; }
  try{ localStorage.setItem(FLAG,"1"); }catch(_){}
  const r=document.querySelector("#thread [data-regen]"); if(r) r.click();
},true);
decorate();
window.kcPuter={load,signedIn,CHAT_MODEL,EDIT_MODEL};
})();
