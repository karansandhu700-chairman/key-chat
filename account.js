/* KC accounts: every customer makes their own account (email + their own password),
   the same login works on the website and the Android and iPhone apps, and the owner
   gets a customer list.

   The server is server/cloudflare/worker.js on the owner's Cloudflare account.
   The address lives in kc-config.js. Off until it is filled in, so the app keeps working. */
(function(){
"use strict";
if(window.__kcAccount) return; window.__kcAccount=true;

const C=window.KC_CONFIG||{};
const CFG={ url:C.accountsUrl||"", clientId:C.googleClientId||"" };
if(!CFG.url) { window.kcAccount={on:false}; return; }

const KEY="kc-account-v1";
const q=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr=(k,...a)=>window.kcI18n?window.kcI18n.t(k,...a):a.reduce((s,v,i)=>s.replace("{"+(i+1)+"}",v),k);
function say(t){ try{ if(typeof toast==="function") toast(t); }catch(e){} }
function load(){ try{ return JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){ return null; } }
function save(a){ try{ a?localStorage.setItem(KEY,JSON.stringify(a)):localStorage.removeItem(KEY); }catch(e){} }
let A=load();

async function call(action,data){
  /* A plain-text body keeps this a "simple" request, which Apps Script answers without a CORS preflight. */
  let r,j;
  try{ r=await fetch(CFG.url,{method:"POST",body:JSON.stringify(Object.assign({action:action},data||{}))}); }
  catch(e){ throw new Error(tr("Can't reach KC right now. Check your internet connection and try again.")); }
  try{ j=await r.json(); }catch(e){ throw new Error(tr("KC's server didn't answer properly. Please try again in a minute.")); }
  if(!j.ok){ if(/sign in again/i.test(j.error||"")){ save(null); A=null; gate(); } throw new Error(j.error||"Something went wrong"); }
  return j;
}
function context(){
  let plan="free",until="";
  try{ const p=JSON.parse(localStorage.getItem("kc-plan-v1")||"{}"); if(p.pro){ plan=p.licYear?"year":p.licUntil?"month":"life"; until=p.licUntil||""; } }catch(e){}
  const lang=(document.documentElement.lang||navigator.language||"").slice(0,12);
  let country=""; try{ const r=(navigator.language||"").split("-")[1]; if(r) country=new Intl.DisplayNames(["en"],{type:"region"}).of(r.toUpperCase()); }catch(e){}
  let tz=""; try{ tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""; }catch(e){}
  return {plan:plan,until:until,lang:lang,country:country,tz:tz};
}

/* ---------- styles ---------- */
const css=document.createElement("style");
css.textContent=`
#kcGate{position:fixed;inset:0;z-index:100000;background:var(--bg,#fff);color:var(--text,#111);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}
#kcGate .g-card{width:100%;max-width:380px;text-align:center}
#kcGate .g-logo{width:64px;height:64px;margin:0 auto 14px;border-radius:18px;background:var(--accent,#2f5bd3);color:var(--accentText,#fff);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:22px}
#kcGate h1{font-size:26px;margin:0 0 6px;letter-spacing:-.02em}
#kcGate .g-sub{color:var(--muted,#666);margin:0 0 22px;font-size:15px}
#kcGate .g-google{display:flex;justify-content:center;min-height:44px;margin-bottom:14px}
#kcGate .g-google:empty{display:none}
#kcGate [hidden]{display:none!important}
#kcGate .g-or{display:flex;align-items:center;gap:10px;color:var(--muted,#666);font-size:12px;margin:8px 0 14px}
#kcGate .g-or:before,#kcGate .g-or:after{content:"";flex:1;height:1px;background:var(--line,#ddd)}
#kcGate input{width:100%;box-sizing:border-box;font-size:16px;padding:13px 14px;border:1px solid var(--line,#ccc);border-radius:12px;background:transparent;color:inherit;margin-bottom:10px}
#kcGate button.g-btn{width:100%;border:0;border-radius:999px;padding:14px;font-size:16px;font-weight:700;background:var(--text,#111);color:var(--bg,#fff)}
#kcGate button.g-link{background:none;border:0;color:var(--accent,#2f5bd3);font-size:14px;margin-top:10px}
#kcGate .g-err{color:#d33;font-size:13.5px;min-height:1.3em;margin:6px 0}
#kcGate .g-priv{font-size:12px;color:var(--muted,#666);line-height:1.5;margin-top:18px;text-align:left}
.kc-acc .bd{overflow:auto;padding:8px 16px 20px}
.kc-acc table{border-collapse:collapse;font-size:12.5px;width:100%}
.kc-acc th,.kc-acc td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:start;white-space:nowrap}
.kc-acc th{position:sticky;top:0;background:var(--panel,var(--bg))}
.kc-acc .row{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
.kc-acc .stat{font-size:28px;font-weight:800;margin:0 0 2px}
`;
document.head.appendChild(css);

/* ---------- sign-in screen ---------- */
let gateEl=null;
function gate(){
  if(A&&A.session){ if(gateEl){ gateEl.remove(); gateEl=null; } return; }
  if(gateEl) return;
  gateEl=document.createElement("div"); gateEl.id="kcGate";
  gateEl.innerHTML=`<div class="g-card">
    <div class="g-logo">KC</div>
    <h1 id="gTitle">${tr("Create your KC account")}</h1>
    <p class="g-sub" id="gSub">${tr("Free. Use your own email and make your own password. The same login works on the website, Android and iPhone.")}</p>
    <div class="g-google" id="gGoogle"></div>
    <div class="g-or" id="gOr" hidden>${tr("or")}</div>
    <form id="gForm" onsubmit="return false">
      <input id="gName" autocomplete="name" placeholder="${tr("Your name (optional)")}">
      <input id="gEmail" type="email" inputmode="email" autocomplete="email" placeholder="${tr("Your email")}">
      <input id="gCode" autocomplete="off" autocapitalize="characters" placeholder="${tr("Recovery code")}" hidden>
      <input id="gPw" type="password" autocomplete="new-password" placeholder="${tr("Make a password (8+ characters)")}">
      <button class="g-btn" id="gGo" type="submit">${tr("Create account")}</button>
    </form>
    <button class="g-link" id="gSwap">${tr("Already have an account? Sign in")}</button><br>
    <button class="g-link" id="gForgot" hidden>${tr("Forgot password?")}</button>
    <div class="g-err" id="gErr" role="status"></div>
    <div id="gRec" hidden><p><b>${tr("Save your recovery code")}</b></p><p class="g-sub" style="margin-bottom:10px">${tr("If you forget your password, this code lets you set a new one. It is shown only once. Write it down or screenshot it.")}</p>
      <div id="gRecCode" style="font:700 20px/1.6 ui-monospace,Menlo,monospace;letter-spacing:1px;border:1px solid var(--line,#ccc);border-radius:14px;padding:12px;margin-bottom:14px;user-select:all;-webkit-user-select:all"></div>
      <button class="g-btn" id="gRecOk">${tr("I've saved it")}</button></div>
    <p class="g-priv">${tr("KC keeps your email, name, country, language and plan so we can run your account and support you. Your password is stored only as a scrambled hash. Your chats stay on your phone and are never uploaded. You can delete your account any time in the menu, under Account.")}</p>
  </div>`;
  document.body.appendChild(gateEl);
  let mode="signup";
  const err=t=>{ q("#gErr",gateEl).textContent=t||""; };
  const show=m=>{ mode=m; err("");
    const T={signup:["Create your KC account","Free. Use your own email and make your own password. The same login works on the website, Android and iPhone.","Create account","Already have an account? Sign in","Make a password (8+ characters)"],
      login:["Sign in to KC","Use the email and password you made for KC.","Sign in","New to KC? Create an account","Your password"],
      reset:["Set a new password","Type your email, the recovery code you saved, and a new password.","Save new password","Back to sign in","New password (8+ characters)"]}[m];
    q("#gTitle",gateEl).textContent=tr(T[0]); q("#gSub",gateEl).textContent=tr(T[1]); q("#gGo",gateEl).textContent=tr(T[2]); q("#gSwap",gateEl).textContent=tr(T[3]);
    q("#gPw",gateEl).placeholder=tr(T[4]); q("#gPw",gateEl).autocomplete=m==="login"?"current-password":"new-password";
    q("#gName",gateEl).hidden=m!=="signup"; q("#gCode",gateEl).hidden=m!=="reset"; q("#gForgot",gateEl).hidden=m!=="login"; };
  q("#gSwap",gateEl).onclick=()=>show(mode==="signup"?"login":mode==="login"?"signup":"login");
  q("#gForgot",gateEl).onclick=()=>show("reset");
  q("#gForm",gateEl).addEventListener("submit",async()=>{
    const email=q("#gEmail",gateEl).value.trim(), pw=q("#gPw",gateEl).value; err("");
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(tr("Type a valid email."));
    if(pw.length<(mode==="login"?1:8)) return err(tr("Use at least 8 characters for your password."));
    const go=q("#gGo",gateEl);
    try{ go.disabled=true;
      const base=Object.assign({email:email,password:pw},context());
      const j=mode==="signup"?await call("signup",Object.assign(base,{name:q("#gName",gateEl).value.trim()}))
        :mode==="login"?await call("login",base):await call("resetPassword",Object.assign(base,{code:q("#gCode",gateEl).value}));
      q("#gPw",gateEl).value="";
      if(j.recovery){ q("#gForm",gateEl).hidden=q("#gSwap",gateEl).hidden=q("#gForgot",gateEl).hidden=true; q("#gRecCode",gateEl).textContent=j.recovery; q("#gRec",gateEl).hidden=false; q("#gRecOk",gateEl).onclick=()=>done(j); }
      else done(j);
    }catch(e){ err(e.message); } finally{ if(go) go.disabled=false; }
  });
  googleButton();
}
function googleButton(){
  if(!CFG.clientId) return;
  const draw=()=>{ try{
    google.accounts.id.initialize({client_id:CFG.clientId,callback:async r=>{
      try{ const j=await call("google",Object.assign({idToken:r.credential},context())); done(j); }
      catch(e){ const el=gateEl&&q("#gErr",gateEl); if(el) el.textContent=e.message; }
    }});
    const box=gateEl&&q("#gGoogle",gateEl); if(box) google.accounts.id.renderButton(box,{theme:"outline",size:"large",shape:"pill",text:"continue_with",width:320}); const or=gateEl&&q("#gOr",gateEl); if(or) or.hidden=false;
  }catch(e){} };
  if(window.google&&google.accounts) return draw();
  const s=document.createElement("script"); s.src="https://accounts.google.com/gsi/client"; s.async=true; s.onload=draw; document.head.appendChild(s);
}
function done(j){
  A={session:j.session,email:j.email,name:j.name||"",owner:!!j.owner,ping:Date.now()};
  save(A); gate(); nav(); say(tr("Signed in as {1}",j.email));
}

/* ---------- account and customers sheets ---------- */
function sheetEl(id,title){
  let s=q("#"+id); if(s) return s;
  s=document.createElement("div"); s.className="sheet kc-acc"; s.id=id; s.setAttribute("data-size","full");
  s.innerHTML=`<div class="card"><div class="hd"><b>${esc(title)}</b><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="bd"></div></div>`;
  s.addEventListener("click",e=>{ if(e.target===s||e.target.closest("[data-close]")) s.classList.remove("show"); });
  document.body.appendChild(s); return s;
}
function openAccount(){
  const s=sheetEl("kcAccount",tr("Account"));
  q(".bd",s).innerHTML=`<p><b>${esc(A.name||A.email)}</b><br><span style="color:var(--muted)">${esc(A.email)}</span></p>
    <div class="row"><button class="btn ghost" data-a="pw">${tr("Change password")}</button><button class="btn ghost" data-a="out">${tr("Sign out")}</button><button class="btn ghost" data-a="del" style="color:#d33">${tr("Delete my account")}</button></div>
    <p style="font-size:12.5px;color:var(--muted)">${tr("Deleting removes your email, name and plan from KC's customer list. Your chats stay on this phone.")}</p>`;
  q(".bd",s).onclick=async e=>{
    const b=e.target.closest("[data-a]"); if(!b) return;
    if(b.dataset.a==="pw"){ const old=prompt(tr("Your current password")); if(old===null) return; const nw=prompt(tr("New password (8+ characters)")); if(!nw) return;
      try{ await call("changePassword",{session:A.session,old:old,password:nw}); say(tr("Password changed")); }catch(err){ say(err.message); } }
    if(b.dataset.a==="out"){ save(null); A=null; s.classList.remove("show"); nav(); gate(); }
    if(b.dataset.a==="del"){ if(!confirm(tr("Delete your KC account? This cannot be undone."))) return;
      try{ await call("deleteAccount",{session:A.session}); save(null); A=null; s.classList.remove("show"); nav(); gate(); say(tr("Your account is deleted")); }catch(err){ say(err.message); } }
  };
  s.classList.add("show");
}
async function openCustomers(){
  const s=sheetEl("kcCustomers",tr("Customers")); const bd=q(".bd",s);
  bd.innerHTML=`<p>${tr("Loading…")}</p>`; s.classList.add("show");
  try{
    const j=await call("list",{session:A.session});
    const pc=Math.max(j.head.indexOf("Plan"),0), pro=j.rows.filter(r=>/^Pro/.test(r[pc]||"")).length;
    bd.innerHTML=`<div class="row" style="gap:24px"><div><div class="stat">${j.rows.length}</div>${tr("customers")}</div><div><div class="stat">${pro}</div>${tr("on Pro")}</div></div>
      <div class="row"><button class="btn" data-a="pdf">${tr("Download PDF")}</button></div>
      <div style="overflow:auto"><table><thead><tr>${j.head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${j.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    q("[data-a=pdf]",bd).onclick=async()=>{
      try{ say(tr("Making the PDF…")); const p=await call("pdf",{session:A.session});
        const bin=atob(p.base64), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
        const url=URL.createObjectURL(new Blob([u8],{type:"application/pdf"}));
        const a=document.createElement("a"); a.href=url; a.download=p.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),4000);
      }catch(err){ say(err.message); } };
  }catch(err){ bd.innerHTML=`<p>${esc(err.message)}</p>`; }
}
function navBtn(id,label,icon,fn){
  let b=q("#"+id); if(b) return b;
  b=document.createElement("button"); b.className="navitem"; b.id=id; b.type="button";
  b.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>${esc(label)}`;
  const after=q("#plansNav")||q("#earnNav")||q("#agentNav");
  if(after&&after.parentNode) after.parentNode.insertBefore(b,after.nextSibling);
  b.onclick=()=>{ fn(); try{ if(typeof closeSide==="function") closeSide(); }catch(e){} };
  return b;
}
function nav(){
  const acc=navBtn("accountNav",tr("Account"),'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',openAccount);
  acc.hidden=!A;
  const cus=navBtn("customersNav",tr("Customers"),'<path d="M16 19c0-2.2-1.8-4-4-4H6c-2.2 0-4 1.8-4 4M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 19c0-1.9-1.3-3.5-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',openCustomers);
  cus.hidden=!(A&&A.owner);
}

/* ---------- start ---------- */
function start(){
  nav(); gate();
  if(A&&A.session&&Date.now()-(A.ping||0)>6*36e5){
    call("ping",Object.assign({session:A.session},context())).then(j=>{ A.owner=!!j.owner; A.ping=Date.now(); save(A); nav(); }).catch(()=>{});
  }
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else setTimeout(start,0);

window.kcAccount={on:true, user:()=>A, open:openAccount, customers:openCustomers};
})();
