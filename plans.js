/* KC plans.

   KC does not resell model usage: every user pays their own provider, or uses the free
   no-key models. So there is no margin on tokens, and the money has to come from the app itself.
   That means a small monthly (or yearly) Pro plan for the app itself, plus an optional monthly
   charge for hosted sync and backup on the Worker.

   Each code carries an expiry date (x, YYYY-MM-DD): 31 days for monthly, 366 for yearly.
   Codes without x are lifetime licences sold earlier, and keep working.

   PAYMENT. The buyer pays on Revolut, puts their email in the payment note, and gets a licence code
   by email. A code is a payload signed with an ECDSA P-256 private key that only the owner holds;
   this file carries just the public key, so a code cannot be made here, only checked.
   Pro is on only while a code that verifies is stored. */
(function(){
"use strict";
if(window.__kcPlans) return; window.__kcPlans=true;

const KEY="kc-plan-v1";
/* Prices are proposals. Reference checked 24 Nov 2026: TypingMind, the main bring-your-own-key
   chat app, sells a one-time licence at $39 Standard / $79 Extended / $99 Premium, with model
   usage billed separately by the provider, and charges separately for cloud sync and for teams. */
const TIERS=[
 {id:"free", name:"Free", price:{usd:0,inr:0,eur:0,gbp:0,aed:0}, kind:"", tag:"",
  line:"Chat with the free models, or plug in your own API keys",
  has:["Free no-key models","Your own API keys, no markup","Unlimited chats on this device","Artifacts and plugins"],
  not:["Studio coding","Earn desk","Cross-device sync"]},
 {id:"pro", name:"Pro", price:{usd:5,inr:299,eur:5,gbp:4,aed:19}, kind:"month", tag:"Monthly",
  line:"Everything KC can do, for less than a coffee a month.",
  has:["Everything in Free","KC Cloud AI: web search, Groq, Gemini, Mistral — no keys needed","500 AI requests/day through KC servers","Studio: plan, build and spec","Pursue goal mode, 3 tasks at once","Earn desk: offers, leads, invoices","Deep research with cited reports","Every new feature while you are subscribed"],
  not:[]},
 {id:"proyear", name:"Pro yearly", price:{usd:49,inr:2999,eur:49,gbp:39,aed:179}, kind:"year", tag:"2 months free",
  line:"The same Pro, paid once a year.",
  has:["Everything in Pro","KC Cloud AI included — 500 requests/day","Two months free compared with monthly"],
  not:[]},
 {id:"sync", name:"Sync", price:{usd:3,inr:249,eur:3,gbp:3,aed:11}, kind:"month", tag:"Included with Pro",
  line:"Your chats, settings and resume sync between all your devices.",
  has:["Chats and settings on every device","Hosted backup, restorable if the phone is lost","Included with Pro"],
  not:[]}
];

/* Currency: what the buyer chose, else a guess from the phone's region. Prices are set per
   currency at round local price points, not converted daily. */
const CURS={USD:{k:"usd",sym:"$",loc:"en-US"},EUR:{k:"eur",sym:"€",loc:"de-DE"},GBP:{k:"gbp",sym:"£",loc:"en-GB"},INR:{k:"inr",sym:"₹",loc:"en-IN"},AED:{k:"aed",sym:"AED ",loc:"en-AE"}};
const EURO=/^(AT|BE|CY|DE|EE|ES|FI|FR|GR|HR|IE|IT|LT|LU|LV|MT|NL|PT|SI|SK)$/;
function guessCur(){ try{ const langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""];
  for(const l of langs){ const r=(String(l).split("-")[1]||"").toUpperCase(); if(!r) continue;
    if(r==="IN") return "INR"; if(r==="GB") return "GBP"; if(r==="AE") return "AED"; if(EURO.test(r)) return "EUR"; return "USD"; } }catch(e){}
  return "USD"; }
function load(){ try{ const d=JSON.parse(localStorage.getItem(KEY)||"null"); if(d&&typeof d==="object"){ const o=Object.assign({pro:false,sync:false,used:{}},d); if(!CURS[o.cur]||!o.curSet) o.cur=guessCur(); return o; } }catch(e){}
  return {pro:false,sync:false,cur:guessCur(),used:{}}; }
let D=load();
/* Licence check. Public key only: the matching private key never enters this repository. */
const LIC_PUB={kty:"EC",crv:"P-256",x:"RW8W4T6wRp0ye1j511iMS05SH_MT6j92iXo8F5pjCTk",y:"CJDC-ipz4Ld6nEzlY9QoZ0sfXn8TuRFNqQQeFwAhQ2Q"};
const b64u=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4)),c=>c.charCodeAt(0));
async function verify(code){
  try{
    const m=/^KC-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(code||"").replace(/\s+/g,""));
    if(!m||!(window.crypto&&crypto.subtle)) return null;
    const key=await crypto.subtle.importKey("jwk",LIC_PUB,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    const ok=await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,b64u(m[2]),new TextEncoder().encode(m[1]));
    if(!ok) return null;
    const p=JSON.parse(new TextDecoder().decode(b64u(m[1])));
    if(!p||p.t!=="pro") return null;
    /* x is the last day the code works; no x means a lifetime licence */
    if(p.x&&new Date().toISOString().slice(0,10)>p.x) p.expired=true;
    return p;
  }catch(e){ return null; }
}
/* Pro from the old test buttons is not a licence: it stays off until a stored code verifies. */
D.pro=false;
verify(D.lic).then(p=>{ D.pro=!!(p&&!p.expired); D.licFor=p?p.n:""; D.licUntil=p&&p.x||""; D.licExpired=!!(p&&p.expired); D.licYear=!!(p&&p.p==="y"); if(!D.pro) D.sync=false; save(); if(sheet.classList.contains("show")) render(); });
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){} }
function say(t){ try{ if(typeof toast==="function") toast(t); }catch(e){} }
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr=(k,...a)=>window.kcI18n?window.kcI18n.t(k,...a):a.reduce((s,v,i)=>s.replace("{"+(i+1)+"}",v),k);
const q=(s,r)=>(r||document).querySelector(s);
const today=()=>new Date().toISOString().slice(0,10);

/* Free keeps working for chat; the licence gates the extras only. */
const GATED={studio:"Studio",earn:"Earn desk",sync:"Sync",resume:"Resume designs and tailoring"};
function has(feature){ if(feature==="sync") return D.pro&&D.sync; return D.pro; }
function need(feature){
  if(has(feature)) return true;
  say((GATED[feature]||"That")+" needs the Pro licence");
  open(); return false;
}
function bump(kind){ const d=today(); if(D.used.d!==d) D.used={d:d}; D.used[kind]=(D.used[kind]||0)+1; save(); return D.used[kind]; }
function usedToday(kind){ return D.used.d===today()?(D.used[kind]||0):0; }

const css=document.createElement("style");
css.textContent=`
#plans .bd{overflow-y:auto;padding:4px 16px 20px}
.pw-hero{text-align:center;margin:6px 0 16px}
.pw-logo{width:56px;height:56px;margin:0 auto 10px;border-radius:16px;background:var(--accent);color:var(--accentText);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px}
.pw-hero h2{font-size:28px;margin:0 0 6px;letter-spacing:-.02em}
.pw-hero p{margin:0;color:var(--muted);font-size:15px}
.pw-status{border:1px solid var(--accent);border-radius:14px;padding:10px 14px;margin:0 0 14px;font-size:13px;line-height:1.5}
.pw-status.warn{border-color:#e5a50a}
.pw-status b{display:block}
.pw-seg{display:flex;background:var(--hover);border-radius:999px;padding:4px;margin:0 0 14px}
.pw-seg button{flex:1;border:0;background:none;border-radius:999px;padding:10px 6px;font-size:14px;font-weight:600;color:var(--muted)}
.pw-seg button.on{background:var(--bg,#fff);color:inherit;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.pw-seg i{font-style:normal;font-size:11px;color:var(--accent);font-weight:700}
.pw-table{border:1px solid var(--line);border-radius:18px;padding:6px 16px;margin:0 0 14px}
.pw-row{display:grid;grid-template-columns:1fr 48px 48px;align-items:center;min-height:46px;font-size:14.5px;line-height:1.35}
.pw-row .c{display:flex;justify-content:center;color:var(--muted)}
.pw-row .c.pro{color:var(--accent)}
.pw-head{color:var(--muted);font-weight:600}
.pw-head span:not(:first-child){text-align:center}
.pw-head .pro{color:var(--accent)}
.pw-ai{border:1px solid var(--line);border-radius:18px;padding:12px 16px;margin:0 0 16px;font-size:13px;line-height:1.5}
.pw-ai>b{display:block;font-size:15px;margin-bottom:6px}
.pw-ai-row{display:flex;gap:10px;margin:8px 0}
.pw-ai-row b{display:block}
.pw-ai .dot{flex:none;width:9px;height:9px;border-radius:50%;margin-top:6px}
.dot.g{background:#2ea043}.dot.y{background:#e5a50a}
.pw-ai p{margin:8px 0 0;color:var(--muted)}
.pw-cta{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:999px;padding:16px;font-size:17px;font-weight:700;background:var(--text,#111);color:var(--bg,#fff);text-decoration:none}
.pw-fine{text-align:center;font-size:12.5px;color:var(--muted);margin:10px 0 12px}
.pw-link{display:block;margin:8px auto;background:none;border:0;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer}
.pw-pay-alt{margin:16px 0;padding:16px;border-radius:14px;background:var(--hover,#f0f0f0)}
.pw-pay-alt p{margin:0 0 8px;font-weight:600;font-size:14px}
.pw-cta.ghost{background:var(--hover,#eee);color:var(--text)}
.pw-pay .pl-steps{margin-bottom:12px}
.pw-foot{margin-top:18px}
.pl-note{font-size:12px;color:var(--muted);line-height:1.5;margin:8px 0 0}
.pl-why{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:0 0 14px;font-size:13px;line-height:1.55}
.pl-why b{display:block;margin-bottom:4px}
.pl-seg{display:flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;max-width:320px;margin:0 0 14px}
.pl-seg button{flex:1;padding:7px 4px;border:0;background:none;color:var(--muted);font-size:13px;font-weight:600}
.pl-seg button.on{background:var(--accent);color:var(--accentText)}
.pl-card{border:1px solid var(--line);border-radius:16px;padding:14px;margin:0 0 10px;background:var(--hover)}
.pl-card.now{border-color:var(--accent)}
.pl-top{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.pl-name{font-size:17px;font-weight:700}
.pl-price{margin-inline-start:auto;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.pl-per{font-size:12px;color:var(--muted);font-weight:400}
.pl-line{color:var(--muted);font-size:13px;margin:5px 0 10px;line-height:1.45}
.pl-has{list-style:none;padding:0;margin:0 0 12px}
.pl-has li{font-size:13.5px;line-height:1.5;padding-inline-start:20px;position:relative}
.pl-has li:before{content:"";position:absolute;inset-inline-start:4px;top:7px;width:6px;height:6px;border-radius:50%;background:var(--accent)}
.pl-has li.no{color:var(--muted)}
.pl-has li.no:before{background:none;border:1px solid var(--muted);width:6px;height:6px}
.pl-tag{font-size:11px;font-weight:700;color:var(--accent);border:1px solid var(--accent);border-radius:999px;padding:1px 8px}
.pl-test{border:1px solid var(--line);border-radius:12px;padding:9px 12px;margin:0 0 14px;font-size:12.5px;color:var(--muted);line-height:1.5}
.pl-use{display:flex;gap:10px;margin:0 0 14px}
.pl-use div{flex:1;border:1px solid var(--line);border-radius:12px;padding:10px}
.pl-use b{display:block;font-size:18px;font-variant-numeric:tabular-nums}
.pl-use span{font-size:11.5px;color:var(--muted)}
.pl-steps{margin:0 0 12px;padding-inline-start:20px;font-size:13.5px;line-height:1.55}
.pl-code{display:flex;gap:8px;margin-top:10px}
.pl-code input{flex:1;min-width:0;font:16px ui-monospace,monospace;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--bg,transparent);color:inherit}
`;
document.head.appendChild(css);

const sheet=document.createElement("div");
sheet.className="sheet"; sheet.id="plans"; sheet.setAttribute("data-size","full");
sheet.innerHTML=`<div class="card">
  <div class="hd"><div><b>Plans</b></div><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="bd" id="plansBody"></div></div>`;
document.body.appendChild(sheet);
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) sheet.classList.remove("show"); });
function open(){ PAYING=false; if(D.licYear) PICK="proyear"; render(); sheet.classList.add("show"); }

const nav=document.createElement("button");
nav.className="navitem"; nav.id="plansNav"; nav.type="button";
nav.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 14.6 9l6 .9-4.3 4.2 1 6-5.3-2.8L6.7 20l1-6L3.4 9.9 9.4 9z"/></svg>Plans';
const after=q("#earnNav")||q("#agentNav");
if(after&&after.parentNode) after.parentNode.insertBefore(nav,after.nextSibling);
nav.onclick=()=>{ open(); try{ if(typeof closeSide==="function") closeSide(); }catch(e){} };

function money(t){ const c=CURS[D.cur]||CURS.USD; return c.sym+Number(t.price[c.k]||0).toLocaleString(c.loc); }
function price(t){
  if(!t.price.usd) return "Free";
  const v=money(t);
  return v;
}
/* Payments: the owner's Revolut link. The buyer enters the amount and their email in the note. */
const REVOLUT_LINK="https://revolut.me/kittiz0f9";
function held(t){ return t.id==="free"?!D.pro:(t.id==="pro"||t.id==="proyear")?D.pro&&t.id===(D.licYear?"proyear":"pro"):D.sync&&D.pro; }
function daysLeft(){ if(!D.licUntil) return Infinity; return Math.ceil((new Date(D.licUntil+"T23:59:59")-new Date())/864e5); }

/* Comparison rows: [feature, free, pro]. true = included, false = not, a string = what you get. */
const ROWS=[
 ["Chat with free AI models",true,true],
 ["Your own API keys, no markup",true,true],
 ["Files, PDFs, photos and voice",true,true],
 ["Code and run on your phone",true,true],
 ["Personal AI agents",true,true],
 ["KC Cloud AI (no keys needed)",false,true],
 ["Web search, Instagram, YouTube research",false,true],
 ["500 AI requests/day through KC",false,true],
 ["Studio: plan, build and spec",false,true],
 ["Pursue goal mode, 3 tasks at once",false,true],
 ["Earn desk: offers, leads, invoices",false,true],
 ["Deep research with cited reports","With a free key",true],
 ["Cross-device sync",false,true],
 ["Every new feature first",false,true]
];
const TICK='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg>';
let PICK="pro", PAYING=false;
function render(){
  const t=TIERS.find(x=>x.id===PICK)||TIERS[1], amt=money(t), left=daysLeft();
  let h=`<div class="pw-hero"><div class="pw-logo">KC</div><h2>${D.pro&&left>5?tr("You have KC Pro"):tr("Get KC Pro")}</h2><p>${tr("Build, code and run AI agents on your phone")}</p></div>`;
  if(D.pro){
    h+=`<div class="pw-status${left<=5?" warn":""}"><b>${left<=5?tr("Pro ends on {1}.",esc(D.licUntil)):tr("You have Pro")}</b>
      <span>${tr("Licensed to {1}. Thank you.",esc(D.licFor||"you"))}${D.licUntil&&left>5?" "+tr("Pro until {1}.",esc(D.licUntil)):""}${left<=5?" "+tr("Pay again to keep it."):""}</span></div>`;
  } else if(D.licExpired){
    h+=`<div class="pw-status warn"><b>${tr("Your Pro has ended.")}</b><span>${tr("Pay again to keep it.")}</span></div>`;
  }
  if(!D.pro||left<=5) h+=`<div class="pw-seg" role="tablist">
      <button data-pick="pro" class="${PICK==="pro"?"on":""}">${tr("Monthly")}</button>
      <button data-pick="proyear" class="${PICK==="proyear"?"on":""}">${tr("Yearly")} <i>${tr("2 months free")}</i></button></div>`;
  h+=`<div class="pw-table"><div class="pw-row pw-head"><span>${tr("Features")}</span><span>${tr("Free")}</span><span class="pro">Pro</span></div>
      ${ROWS.map(r=>`<div class="pw-row"><span>${tr(r[0])}</span><span class="c">${r[1]===true?TICK:r[1]?`<small style="font-size:11px;line-height:1.2">${tr(r[1])}</small>`:"–"}</span><span class="c pro">${r[2]===true?TICK:r[2]?`<small style="font-size:11px;line-height:1.2">${tr(r[2])}</small>`:"–"}</span></div>`).join("")}</div>`;
  h+=`<div class="pw-ai"><b>${tr("Who pays for the AI?")}</b>
      <div class="pw-ai-row"><span class="dot g"></span><div><b>${tr("Free models")}</b>${tr("Work with no key and no payment. They have daily limits set by the provider.")}</div></div>
      <div class="pw-ai-row"><span class="dot g"></span><div><b>${tr("KC Cloud AI (Pro)")}</b>${tr("Pro includes Groq, Gemini and Mistral through KC — no API keys needed. 500 requests/day, web search included.")}</div></div>
      <div class="pw-ai-row"><span class="dot g"></span><div><b>${tr("Free keys")}</b>${tr("Google, Groq and others give free API keys. Paste one in Settings for even faster, direct access.")}</div></div>
      <div class="pw-ai-row"><span class="dot y"></span><div><b>${tr("Paid models")}</b>${tr("Top models like GPT, Claude and Gemini Pro charge for use. You add your own key and pay the provider directly. KC adds nothing on top.")}</div></div>
      <p>${tr("Free users bring their own keys. Pro includes KC Cloud AI so you can start chatting and searching instantly.")}</p></div>`;
  if(!D.pro||left<=5){
    h+=`<button class="pw-cta" data-act="pay">${tr("Upgrade for {1}",amt+(t.kind==="year"?" / "+tr("year"):" / "+tr("month")))}</button>`;
    if(PAYING){
      h+=`<div class="pw-pay-alt"><p>${tr("Or pay with Revolut:")}</p><ol class="pl-steps"><li>${tr("Pay {1} on Revolut (card, Apple Pay or Revolut).","<b>"+amt+"</b>")}</li><li>${tr("Put your email in the payment note.")}</li><li>${tr("Your licence code arrives by email, usually within 24 hours. Paste it below.")}</li></ol>
        <a class="pw-cta ghost" href="${esc(REVOLUT_LINK)}" target="_blank" rel="noopener">${tr("Pay {1} with Revolut",amt)}</a></div>`;
    } else {
      h+=`<button class="pw-link" data-act="revolut">${tr("Other payment methods")}</button>`;
    }
    h+=`<p class="pw-fine">${tr("Renews only when you pay again. Nothing is charged automatically.")}</p>
      <div class="pl-code"><input id="plCode" placeholder="${tr("Have a code? KC-…")}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Licence code"><button class="btn ghost" data-act="code">${tr("Activate")}</button></div>`;
  }
  h+=`<div class="pw-foot"><div class="pl-seg">${Object.keys(CURS).map(c=>`<button data-cur="${c}" class="${D.cur===c?"on":""}">${c}</button>`).join("")}</div>
      <p class="pl-note">${tr("Monthly Pro lasts 31 days from your code, yearly lasts 366 days. To renew, pay again and you get a new code. Nothing is ever charged automatically, so you stop simply by not paying.")}</p>
      <p class="pl-note">${tr("Card, Apple Pay, Google Pay and Revolut accepted. Your code works on any device.")}</p></div>`;
  q("#plansBody").innerHTML=h;
}
async function stripeCheckout(){
  const acct=window.kcAccount&&window.kcAccount.user&&window.kcAccount.user();
  if(!acct||!acct.session){ say(tr("Sign in first to upgrade")); return; }
  const cfg=window.KC_CONFIG||{};
  if(!cfg.accountsUrl){ say("Payments are not set up yet"); return; }
  const plan=PICK==="proyear"?"year":"month";
  try{
    const r=await fetch(cfg.accountsUrl,{method:"POST",body:JSON.stringify({action:"checkout",session:acct.session,plan:plan,cur:D.cur.toLowerCase(),origin:location.origin})});
    const j=await r.json();
    if(!j.ok) throw new Error(j.error||"Payment error");
    window.open(j.url,"_blank");
    say(tr("Opening secure checkout…"));
    pollForLicence(acct.session);
  }catch(e){ say(e.message); PAYING=true; render(); }
}
let pollTimer=0;
function pollForLicence(sess){
  clearInterval(pollTimer); let tries=0;
  pollTimer=setInterval(async()=>{
    if(++tries>60){ clearInterval(pollTimer); return; }
    try{
      const cfg=window.KC_CONFIG||{};
      const r=await fetch(cfg.accountsUrl,{method:"POST",body:JSON.stringify({action:"getLicence",session:sess})});
      const j=await r.json();
      if(j.ok&&j.code){ clearInterval(pollTimer); activateCode(j.code); }
    }catch(_){}
  },5000);
}
function activateCode(code){
  verify(code).then(p=>{
    if(!p){ say("Code verification failed"); return; }
    if(p.expired){ say("That code has expired"); return; }
    D.lic=code.replace(/\s+/g,""); D.pro=true; D.licFor=p.n||""; D.licUntil=p.x||""; D.licExpired=false; D.licYear=p.p==="y"; save(); render(); say(tr("Pro is on. Thank you"));
  });
}
q("#plansBody").addEventListener("click",async e=>{
  const t=e.target.closest("[data-cur],[data-act],[data-pick]"); if(!t) return;
  if(t.dataset.pick){ PICK=t.dataset.pick; render(); return; }
  if(t.dataset.act==="pay"){ stripeCheckout(); return; }
  if(t.dataset.act==="revolut"){ PAYING=true; render(); return; }
  if(t.dataset.cur&&CURS[t.dataset.cur]){ D.cur=t.dataset.cur; D.curSet=true; save(); render(); return; }
  if(t.dataset.act==="code"){
    const code=(q("#plCode")||{}).value||"";
    const p=await verify(code);
    if(!p){ say("That code is not valid. Copy it again from the email, all of it"); return; }
    if(p.expired){ say("That code has expired. Pay again to get a new one"); return; }
    D.lic=code.replace(/\s+/g,""); D.pro=true; D.licFor=p.n||""; D.licUntil=p.x||""; D.licExpired=false; D.licYear=p.p==="y"; save(); render(); say("Pro is on. Thank you");
  }
});
q("#plansBody").addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target.id==="plCode"){ const b=q('[data-act="code"]'); if(b) b.click(); } });

/* Pro features: the Earn desk and Studio open only with a licence. Capture phase, so this runs
   before the handlers that open them. */
document.addEventListener("click",e=>{
  const earn=e.target.closest("#earnNav");
  const studio=e.target.closest('a[href*="kc29-studio.html"]');
  if((earn&&!has("earn"))||(studio&&!has("studio"))){ e.preventDefault(); e.stopImmediatePropagation(); need(earn?"earn":"studio"); }
},true);

/* Studio sends unlicensed visitors here with #plans. */
if(location.hash==="#plans") setTimeout(open,0);

/* After Stripe checkout redirect (?paid=1): poll for the licence. */
if(new URLSearchParams(location.search).get("paid")==="1"){
  history.replaceState(null,"",location.pathname+location.hash);
  setTimeout(()=>{
    const acct=window.kcAccount&&window.kcAccount.user&&window.kcAccount.user();
    if(acct&&acct.session){ say(tr("Checking your payment…")); open(); pollForLicence(acct.session); }
  },500);
}

window.kcPlan={ pro:()=>D.pro, sync:()=>D.pro&&D.sync, has:has, need:need, use:bump, usedToday:usedToday, open:open, testMode:()=>false, verify:verify };
})();
