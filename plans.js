/* KC plans.

   KC does not resell model usage: every user pays their own provider, or uses the free
   no-key models. So there is no margin on tokens, and the money has to come from the app itself.
   That means a one-time licence for the software, and a small monthly charge only for the one
   thing that genuinely costs money every month — hosted sync and backup on the Worker.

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
  not:["Studio coding","Earn desk","Sync between devices"]},
 {id:"pro", name:"Pro licence", price:{usd:29,inr:2499,eur:29,gbp:25,aed:109}, kind:"once", tag:"Pay once",
  line:"Buy the app once. Every update after that is included.",
  has:["Everything in Free","Studio: plan, build and spec","Pursue goal mode, 3 tasks at once","Earn desk: offers, leads, invoices","Unlimited plugins and MCP","Lifetime updates, no subscription"],
  not:[]},
 {id:"sync", name:"Sync", price:{usd:3,inr:249,eur:3,gbp:3,aed:11}, kind:"month", tag:"Optional",
  line:"The only part with a real monthly cost: your chats on a server, not just this phone.",
  has:["Chats and settings on every device","Hosted backup, restorable if the phone is lost","Needs the Pro licence"],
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
    return p&&p.t==="pro"?p:null;
  }catch(e){ return null; }
}
/* Pro from the old test buttons is not a licence: it stays off until a stored code verifies. */
D.pro=false;
verify(D.lic).then(p=>{ D.pro=!!p; D.licFor=p?p.n:""; if(!p) D.sync=false; save(); if(sheet.classList.contains("show")) render(); });
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){} }
function say(t){ try{ if(typeof toast==="function") toast(t); }catch(e){} }
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr=(k,...a)=>window.kcI18n?window.kcI18n.t(k,...a):a.reduce((s,v,i)=>s.replace("{"+(i+1)+"}",v),k);
const q=(s,r)=>(r||document).querySelector(s);
const today=()=>new Date().toISOString().slice(0,10);

/* Free keeps working for chat; the licence gates the extras only. */
const GATED={studio:"Studio",earn:"Earn desk",sync:"Sync"};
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
  <div class="hd"><div><b>Plans</b><small style="display:block;color:var(--muted);font-size:12px;margin-top:2px">Pay once on Revolut, no subscription</small></div><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="bd" id="plansBody"></div></div>`;
document.body.appendChild(sheet);
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) sheet.classList.remove("show"); });
function open(){ render(); sheet.classList.add("show"); }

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
function held(t){ return t.id==="free"?!D.pro:(t.id==="pro"?D.pro:D.sync&&D.pro); }

function render(){
  let h=`<div class="pl-why"><b>Why there is no monthly fee for the models</b>KC never resells model usage. You use the free models, or your own API key at the provider's own price, with nothing added on top. So the app is what you buy, not the tokens — the same way TypingMind sells a one-time licence and leaves the API bill to you.</div>`;
  h+=`<div class="pl-seg">${Object.keys(CURS).map(c=>`<button data-cur="${c}" class="${D.cur===c?"on":""}">${c}</button>`).join("")}</div>`;
  h+=`<div class="pl-use"><div><b>${usedToday("msgs")}</b><span>messages today</span></div>
      <div><b>${usedToday("studio")}</b><span>Studio steps today</span></div></div>`;
  h+=TIERS.map(t=>{
    const on=held(t);
    const amt=money(t);
    const btn = t.id==="free" ? (on?`<button class="btn ghost" disabled>Your plan</button>`:"")
      : t.id==="pro" ? (D.pro?`<div class="pl-line">${tr("Licensed to {1}. Thank you.",esc(D.licFor||"you"))}</div>`
        : `<ol class="pl-steps"><li>${tr("Pay {1} on Revolut (card, Apple Pay or Revolut).","<b>"+amt+"</b>")}</li><li>${tr("Put your email in the payment note.")}</li><li>Your licence code arrives by email, usually within 24 hours. Paste it below.</li></ol>
           <a class="btn" href="${esc(REVOLUT_LINK)}" target="_blank" rel="noopener">${tr("Pay {1} with Revolut",amt)}</a>
           <div class="pl-code"><input id="plCode" placeholder="KC-…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Licence code"><button class="btn ghost" data-act="code">Activate</button></div>`)
      : `<button class="btn ghost" disabled>Coming later</button>`;
    return `<div class="pl-card${on?" now":""}">
      <div class="pl-top"><span class="pl-name">${esc(t.name)}</span>${t.tag?`<span class="pl-tag">${esc(t.tag)}</span>`:""}${on&&t.id!=="free"?`<span class="pl-tag">Active</span>`:""}
      <span class="pl-price">${price(t)}${t.kind?`<span class="pl-per"> ${t.kind==="once"?"once":"/ month"}</span>`:""}</span></div>
      <div class="pl-line">${esc(t.line)}</div>
      <ul class="pl-has">${t.has.map(f=>`<li>${esc(f)}</li>`).join("")}${t.not.map(f=>`<li class="no">${esc(f)}</li>`).join("")}</ul>
      ${btn}</div>`;
  }).join("");
  h+=`<p class="pl-note">One payment, yours for good: every update is included and there is never a fee for model usage.${D.cur==="INR"?" ₹2,499 is about what one month of ChatGPT Plus costs in India.":""}</p>
      <p class="pl-note">Payment is by Revolut on Revolut's own secure page. Your licence code works on any device: paste it in again on a new phone.</p>`;
  q("#plansBody").innerHTML=h;
}
q("#plansBody").addEventListener("click",async e=>{
  const t=e.target.closest("[data-cur],[data-act]"); if(!t) return;
  if(t.dataset.cur&&CURS[t.dataset.cur]){ D.cur=t.dataset.cur; D.curSet=true; save(); render(); return; }
  if(t.dataset.act==="code"){
    const code=(q("#plCode")||{}).value||"";
    const p=await verify(code);
    if(!p){ say("That code is not valid. Copy it again from the email, all of it"); return; }
    D.lic=code.replace(/\s+/g,""); D.pro=true; D.licFor=p.n||""; save(); render(); say("Pro is on. Thank you");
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

window.kcPlan={ pro:()=>D.pro, sync:()=>D.pro&&D.sync, has:has, need:need, use:bump, usedToday:usedToday, open:open, testMode:()=>false, verify:verify };
})();
