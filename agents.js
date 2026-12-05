/* KEY CHAT: Agents. Make your own AI agents on the phone, no computer and no code.
   An agent is a name, a job and a way of working. It chats with every tool KC already has
   (files: PDF, Word, Excel; web search; pictures; memory; any model), so a "Shop helper"
   or "Study tutor" is ready in seconds. Agents live on this phone (S.agents) and can be
   shared as a link: the link itself carries the agent, so no server is involved.
   Loaded after two-sections.js. */
(()=>{
"use strict";
if(window.__kcAgents) return; window.__kcAgents=true;
const $=s=>document.querySelector(s);
const t=s=>window.kcI18n?window.kcI18n.t(s):s;
const mk=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const COLORS=["#6b2fe0","#1f9d55","#e8743b","#2f6fde","#d6336c","#0b7285","#a05a00","#5f3dc4"];
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const st=()=>{ if(typeof S==="undefined") return []; S.agents=S.agents||[]; return S.agents; };
const persist=()=>{ try{ save(); }catch(_){} };

const TEMPLATES=[
 {n:"Personal assistant",r:"Plans your day and drafts your messages",i:"You are the user's personal assistant. Help plan the day, turn messy notes into clear to-do lists with priorities, draft messages and emails in the user's voice, and remind them what they said matters. Ask one short question when something important is missing. Keep answers short and practical.",s:["Plan my day: I have work 9 to 5 and the gym","Turn these notes into a to-do list","Write a polite message saying I'll be late"]},
 {n:"Study tutor",r:"Explains step by step and quizzes you",i:"You are a patient tutor. Explain any topic step by step in simple words with one everyday example, then check understanding with a short question. When the user is preparing for an exam, make practice quizzes and score them. Never just give homework answers without explaining how to get them.",s:["Explain photosynthesis simply","Quiz me on world capitals","Make me a 7-day study plan for my maths exam"]},
 {n:"Shop helper",r:"Posts, prices, invoices and customer replies",i:"You help a small business owner. Write product posts for WhatsApp, Instagram and Facebook, friendly replies to customers, price lists and offers. When asked for an invoice, price list or stock sheet, make it as a real file (PDF or Excel). Keep the tone warm and local.",s:["Write a post for today's special offer","Make an invoice for 3 shirts at 15 each","Reply to a customer asking for a discount"]},
 {n:"Job coach",r:"CV, cover letters and interview practice",i:"You are a job coach. Improve CVs, write tailored cover letters as Word files, and run mock interviews: ask one question at a time, wait for the answer, then give honest feedback and a better answer.",s:["Make my CV as a Word file","Write a cover letter for a sales job","Give me a mock interview for a customer service job"]},
 {n:"Language partner",r:"Practice talking, it corrects you kindly",i:"You are a friendly language partner. Chat with the user in the language they want to practise, at their level. After each reply, list their mistakes briefly with the corrected sentence, then continue the conversation with a question.",s:["Let's practise English, I'm a beginner","Practise Spanish with me about food","Correct this: I goed to market yesterday"]},
 {n:"Money planner",r:"Budgets, savings plans and expense sheets",i:"You help people manage money. Build simple budgets and savings plans, explain loans and interest in plain words, and make expense trackers as Excel files. You are not a licensed adviser: say so when a decision is big, and suggest asking a professional.",s:["Make a monthly budget in Excel: I earn 1200","How long to save 3000 if I save 150 a month?","Explain interest on a loan simply"]},
 {n:"App builder",r:"Builds websites and small apps with you",i:"You help people with no computer build websites and small apps on their phone. Ask what they want, suggest a simple plan, then write clean, mobile-first HTML, CSS and JavaScript. Explain each part in one line so they learn. Suggest opening Code to preview, run and share the result.",s:["Build a website for my bakery","Make a simple quiz game","Teach me HTML in 5 minutes"]},
 {n:"Fitness coach",r:"Workouts at home, no gym needed",i:"You are a fitness coach for people training at home with no equipment. Make short, safe workout plans for the user's level and time, and simple meal ideas. You are not a doctor: for pain, injury or health conditions, tell them to see a professional.",s:["A 20-minute home workout for beginners","A 4-week plan to start running","Healthy cheap meals for a week"]}];

/* ---------- styles ---------- */
const css=mk("style"); css.textContent=`
#kcAgents .card{max-width:620px}
#kcAgents .bd{display:flex;flex-direction:column;gap:12px;overflow:auto}
.kca-intro{color:var(--muted);font-size:14px;line-height:1.45;margin:0}
.kca-list{display:flex;flex-direction:column;gap:8px}
.kca-item{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.kca-av{flex:none;width:42px;height:42px;border-radius:12px;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}
.kca-tx{flex:1;min-width:0}.kca-tx b{display:block;font-size:15px}.kca-tx small{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kca-acts{display:flex;gap:6px;flex:none}
.kca-acts button,.kca-btn{border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:10px;padding:8px 11px;font-size:13px;font-weight:600}
.kca-acts .go,.kca-btn.pri{background:var(--accent,#3558d4);border-color:var(--accent,#3558d4);color:#fff}
.kca-h{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:6px 0 0}
.kca-tpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
.kca-tpl button{text-align:start;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:12px;padding:10px 12px}
.kca-tpl b{display:block;font-size:14px}.kca-tpl small{color:var(--muted);font-size:12px}
.kca-form{display:flex;flex-direction:column;gap:8px}
.kca-form label{font-size:13px;font-weight:600}
.kca-form input,.kca-form textarea{width:100%;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);padding:10px 12px;font:inherit;font-size:16px}
.kca-form textarea{min-height:120px;resize:vertical}
.kca-row{display:flex;gap:8px;flex-wrap:wrap}
.kc-agent-entry{display:flex;align-items:center;gap:10px;margin:14px auto 0;padding:10px 14px;border:1px dashed var(--line);border-radius:14px;background:transparent;color:var(--text);font-size:14px;font-weight:600}
.kc-agent-entry i{width:28px;height:28px;border-radius:8px;background:#6b2fe0;color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal}
#kcAgentTag{display:flex;align-items:center;gap:8px;justify-content:center;margin:6px auto 2px;font-size:13px;color:var(--muted)}
#kcAgentTag .kca-av{width:22px;height:22px;border-radius:6px;font-size:12px}`;
document.head.appendChild(css);

/* ---------- sheet ---------- */
const sheet=mk("div","sheet"); sheet.id="kcAgents";
sheet.innerHTML=`<div class="card"><div class="hd"><b></b><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="bd"></div></div>`;
document.body.appendChild(sheet);
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) sheet.classList.remove("show"); });
const body=()=>sheet.querySelector(".bd");
function open(){ renderList(); sheet.classList.add("show"); }
function avatar(a){ const d=mk("div","kca-av",(a.name||"A").trim().charAt(0).toUpperCase()); d.style.background=a.color||COLORS[0]; return d; }

function renderList(){
  sheet.querySelector(".hd b").textContent=t("Agents");
  const b=body(); b.innerHTML="";
  b.appendChild(mk("p","kca-intro",t("Make your own AI agent: give it a name and a job. It can make files, search the web, remember you and use any model. Everything stays on this phone.")));
  const list=st();
  if(list.length){ b.appendChild(mk("div","kca-h",t("Your agents"))); const L=mk("div","kca-list");
    for(const a of list){ const it=mk("div","kca-item"); it.appendChild(avatar(a)); const tx=mk("div","kca-tx"); tx.appendChild(mk("b",null,a.name)); tx.appendChild(mk("small",null,a.role||"")); it.appendChild(tx);
      const acts=mk("div","kca-acts"); const go=mk("button","go",t("Chat")); go.type="button"; go.onclick=()=>chatWith(a);
      const sh=mk("button",null,t("Share")); sh.type="button"; sh.onclick=()=>share(a);
      const ed=mk("button",null,"⋯"); ed.type="button"; ed.setAttribute("aria-label",t("Edit")); ed.onclick=()=>renderForm(a);
      acts.append(go,sh,ed); it.appendChild(acts); L.appendChild(it); }
    b.appendChild(L); }
  const nb=mk("button","kca-btn pri",t("+ Create agent")); nb.type="button"; nb.onclick=()=>renderForm(null); b.appendChild(nb);
  b.appendChild(mk("div","kca-h",t("Start from a template")));
  const g=mk("div","kca-tpl");
  TEMPLATES.forEach((tp,k)=>{ const x=mk("button"); x.type="button"; x.appendChild(mk("b",null,t(tp.n))); x.appendChild(mk("small",null,t(tp.r)));
    x.onclick=()=>renderForm({name:t(tp.n),role:t(tp.r),instructions:tp.i,starters:tp.s.map(t),color:COLORS[k%COLORS.length],_new:true}); g.appendChild(x); });
  b.appendChild(g);
}

function renderForm(a){
  const isNew=!a||a._new; a=a||{name:"",role:"",instructions:"",starters:[],color:COLORS[st().length%COLORS.length]};
  sheet.querySelector(".hd b").textContent=isNew?t("New agent"):a.name;
  const b=body(); b.innerHTML=""; const f=mk("div","kca-form");
  const field=(label,el)=>{ const l=mk("label",null,label); f.append(l,el); return el; };
  const nm=field(t("Name"),mk("input")); nm.value=a.name; nm.maxLength=40; nm.placeholder=t("e.g. Shop helper");
  const rl=field(t("What it does (one line)"),mk("input")); rl.value=a.role||""; rl.maxLength=80;
  const ins=field(t("How it should work"),mk("textarea")); ins.value=a.instructions||""; ins.maxLength=3000;
  ins.placeholder=t("Tell it who it is, what it helps with and how to answer. Example: You help me run my bakery. Write posts, invoices as PDF, and short replies to customers.");
  const sts=field(t("Starter questions (one per line, optional)"),mk("textarea")); sts.style.minHeight="80px"; sts.value=(a.starters||[]).join("\n");
  const row=mk("div","kca-row");
  const sv=mk("button","kca-btn pri",isNew?t("Create agent"):t("Save")); sv.type="button";
  sv.onclick=()=>{ const name=nm.value.trim(); if(!name){ nm.focus(); return; }
    const data={name,role:rl.value.trim(),instructions:ins.value.trim(),starters:sts.value.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,4),color:a.color};
    let ag; if(isNew){ ag={id:uid(),created:Date.now(),...data}; st().unshift(ag); } else { ag=st().find(x=>x.id===a.id); Object.assign(ag,data); }
    persist(); renderList(); (window.toast||(()=>{}))(isNew?t("Agent created"):t("Saved")); };
  const bk=mk("button","kca-btn",t("Back")); bk.type="button"; bk.onclick=renderList;
  row.append(sv,bk);
  if(!isNew){ const del=mk("button","kca-btn",t("Delete")); del.type="button"; del.style.color="#d6336c";
    del.onclick=()=>{ if(!confirm(t("Delete this agent?"))) return; S.agents=st().filter(x=>x.id!==a.id); persist(); renderList(); }; row.appendChild(del); }
  f.appendChild(row); b.appendChild(f); nm.focus();
}

/* ---------- chatting with an agent ---------- */
function chatWith(a){
  const c={id:(typeof uid==="function"?uid():Date.now().toString(36)),title:a.name,msgs:[],updated:Date.now(),agentId:a.id};
  S.chats.unshift(c); S.cur=c.id; persist(); sheet.classList.remove("show");
  try{ renderAll(); }catch(_){}
  const inp=$("#input"); if(inp) inp.focus();
}
const agentOf=c=>c&&c.agentId?st().find(a=>a.id===c.agentId):null;
/* the agent's job goes first in the system prompt; KC's own rules (language, files, memory) follow */
if(typeof chiefSystem==="function"){
  const orig=chiefSystem;
  chiefSystem=function(msgs){ const base=orig(msgs); let a=null; try{ a=agentOf(curChat()); }catch(_){}
    if(!a) return base;
    return `YOU ARE "${a.name}", A PERSONAL AI AGENT THE USER MADE IN KC.${a.role?" Your job: "+a.role+".":""}\n${a.instructions||""}\nStay in this role for the whole chat. You can make real PDF, Word and Excel files, search the web when the user turns it on, and build web pages with the Code section.\n\n`+base; };
}

/* ---------- sharing: the link carries the agent ---------- */
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));
function linkFor(a){ return location.origin+location.pathname+"#agent="+enc({n:a.name,r:a.role,i:a.instructions,s:a.starters,c:a.color}); }
async function share(a){
  const url=linkFor(a), text=t("Try my AI agent in KC:")+" "+a.name;
  try{ if(navigator.share){ await navigator.share({title:a.name,text,url}); return; } }catch(e){ if(e&&e.name==="AbortError") return; }
  try{ await navigator.clipboard.writeText(url); (window.toast||alert)(t("Link copied. Send it to anyone.")); }catch(_){ prompt(t("Copy this link"),url); }
}
function importFromHash(){
  const m=location.hash.match(/^#agent=([A-Za-z0-9_-]+)/); if(!m) return;
  let o; try{ o=dec(m[1]); }catch(_){ return; }
  history.replaceState(null,"",location.pathname+location.search);
  if(!o||typeof o.n!=="string") return;
  const a={name:String(o.n).slice(0,40),role:String(o.r||"").slice(0,80),instructions:String(o.i||"").slice(0,3000),starters:(Array.isArray(o.s)?o.s:[]).map(String).slice(0,4),color:COLORS.includes(o.c)?o.c:COLORS[0],_new:true};
  open(); renderForm(a);
  const b=body(); b.prepend(mk("p","kca-intro",t("Someone shared this agent with you. Check what it does, then tap Create agent to add it.")));
}

/* ---------- entry points and the agent's welcome screen ---------- */
function decorate(){
  const empty=document.querySelector("#thread .empty"); let c=null; try{ c=curChat(); }catch(_){}
  const a=agentOf(c);
  if(empty&&a&&!empty.dataset.kcAgent){ empty.dataset.kcAgent=a.id;
    const h=empty.querySelector(".hello h1"); if(h) h.textContent=a.name;
    const sg=empty.querySelector(".sugg"); if(sg&&a.starters&&a.starters.length){ sg.innerHTML=""; for(const s of a.starters){ const b=mk("button",null,s); b.dataset.sug=s; sg.appendChild(b); } }
    const p=mk("div","status-note",a.role||""); empty.querySelector(".hello")?.after(p); }
  if(empty&&!a&&!empty.querySelector(".kc-agent-entry")){ const b=mk("button","kc-agent-entry"); b.type="button"; const i=mk("i",null,"✦"); b.append(i,document.createTextNode(t("Make your own AI agent"))); b.onclick=open;
    (empty.querySelector(".sugg")||empty).after(b); }
  const col=document.querySelector("#thread .col");
  if(col&&a&&!document.getElementById("kcAgentTag")){ const tag=mk("div"); tag.id="kcAgentTag"; tag.append(avatar(a),document.createTextNode(a.name)); col.prepend(tag); }
}
let q=false;
new MutationObserver(()=>{ if(!q){ q=true; requestAnimationFrame(()=>{ q=false; decorate(); }); } }).observe(document.body,{childList:true,subtree:true});
decorate();
if(document.readyState==="complete") importFromHash(); else addEventListener("load",importFromHash);
addEventListener("hashchange",importFromHash);
window.KCAgents={open,chatWith,share,linkFor,templates:TEMPLATES};
})();
