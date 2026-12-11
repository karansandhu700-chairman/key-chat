/* KC Scheduled tasks: "every morning at 8, give me 3 Instagram post ideas for my shop".
   Each task has a prompt, how often (once / daily / weekly), a time, and optional web search.
   When a task is due it runs through KC's normal router and the answer is saved as a new chat
   (marked ⏰), with a toast and, if allowed, a phone notification.
   HONEST LIMIT: a web page cannot run while it is closed. Tasks run while KC is open, or the next
   time it is opened (missed runs are caught up once). Running with the phone locked needs a server,
   which KC does not have yet; the screen says so. Data: S.tasks. */
(function(){
"use strict";
if(window.__kcTasks) return; window.__kcTasks=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const st=()=>(typeof S!=="undefined"&&S)?S:null;
const list=()=>{ const s=st(); if(!s) return []; if(!Array.isArray(s.tasks)) s.tasks=[]; return s.tasks; };
const persist=()=>{ try{ save(); }catch(_){} };
const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
let el=null, running=false;

/* next run time after `from` */
function nextRun(t,from){
  const [h,m]=(t.time||"08:00").split(":").map(Number); const d=new Date(from);
  if(t.freq==="once"){ const x=new Date((t.date||new Date(from).toISOString().slice(0,10))+"T"+(t.time||"08:00")); return x.getTime(); }
  d.setSeconds(0,0); d.setHours(h,m);
  if(t.freq==="weekly"){ const want=+t.day||0; let add=(want-d.getDay()+7)%7; if(add===0&&d.getTime()<=from) add=7; d.setDate(d.getDate()+add); return d.getTime(); }
  if(d.getTime()<=from) d.setDate(d.getDate()+1);
  return d.getTime();
}
function when(t){
  const time=t.time||"08:00";
  return t.freq==="daily"?tr("Every day at ")+time : t.freq==="weekly"?tr("Every ")+tr(DAYS[+t.day||0])+tr(" at ")+time : tr("Once on ")+(t.date||"")+" "+time;
}

async function runTask(t,manual){
  if(typeof routeChat!=="function") return;
  const label="⏰ "+t.title;
  try{
    /* the task's own context only: the user's instructions and memory, never the chat that happens to be open */
    const s0=st(); let sys=[(s0.system||"").trim(),(s0.memory||[]).length?"WHAT YOU KNOW ABOUT THE USER:\n- "+s0.memory.join("\n- "):"",typeof LANG_RULE==="string"?LANG_RULE:""].filter(Boolean).join("\n\n");
    const r=await routeChat([{role:"system",content:(sys?sys+"\n\n":"")+"This is a scheduled task the user set up earlier ("+when(t)+"). Do it now and give the finished result. Today is "+new Date().toDateString()+"."},{role:"user",content:t.prompt}],{vision:false,search:!!t.search},()=>{},new AbortController().signal);
    const c={id:"tk"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),title:(label+" · "+new Date().toLocaleDateString()).slice(0,60),msgs:[{role:"user",content:t.prompt},{role:"assistant",content:r.text||"",model:r.meta&&r.meta.model,ts:Date.now()}],updated:Date.now(),task:t.id};
    st().chats.unshift(c); t.lastChat=c.id; t.lastOk=true;
    note(tr("Scheduled task finished: ")+t.title,(r.text||"").slice(0,120));
  }catch(e){
    t.lastOk=false; t.lastErr=String(e&&e.message||e).slice(0,200);
    note(tr("Scheduled task couldn't run: ")+t.title, t.lastErr);
  }
  t.last=Date.now();
  if(!manual){ if(t.freq==="once") t.on=false; else t.next=nextRun(t,Date.now()); }
  persist(); try{ renderAll(); }catch(_){} if(el&&!el.hidden) home();
}
function note(title,body){
  try{ toast(title); }catch(_){}
  try{ if("Notification" in window&&Notification.permission==="granted"&&document.hidden) new Notification(title,{body,icon:"icon-192.png"}); }catch(_){}
}
async function tick(){
  if(running||!st()) return; running=true;
  try{ const now=Date.now(); for(const t of list()) if(t.on&&t.next&&t.next<=now) await runTask(t,false); }
  finally{ running=false; }
}

/* ---------- screen ---------- */
const css=document.createElement("style");
css.textContent=`#kcTasks{position:fixed;inset:0;z-index:9998;background:var(--bg,#fff);color:var(--text,#111);display:flex;flex-direction:column}
#kcTasks[hidden],#kcTasks [hidden]{display:none!important}
#kcTasks .ph{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;border-bottom:1px solid var(--line,#e5e5e5)}
#kcTasks .ph b{flex:1;font-size:18px;text-align:center}
#kcTasks .ib{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:none;border:0;color:inherit;font-size:22px}
#kcTasks .pb{flex:1;overflow:auto;padding:16px}
#kcTasks .note{background:#fff6dd;color:#6b4e00;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;margin-bottom:12px}
#kcTasks .tk{border:1px solid var(--line,#e5e5e5);border-radius:16px;padding:12px 14px;margin-bottom:10px;background:var(--panel,#fff)}
#kcTasks .tk b{display:block}#kcTasks .tk small{color:var(--muted,#777);display:block;margin-top:2px}
#kcTasks .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}
#kcTasks .b2{border:1px solid var(--line,#ddd);border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;background:var(--panel,#fff);color:inherit}
#kcTasks .b2.main{background:#2f5bd3!important;color:#fff!important;border-color:transparent!important;font-weight:600}
#kcTasks .b2.danger{color:var(--danger,#d93025)}
#kcTasks label{display:block;font-weight:600;margin:14px 0 6px}
#kcTasks input[type=text],#kcTasks textarea,#kcTasks select,#kcTasks input[type=time],#kcTasks input[type=date]{width:100%;box-sizing:border-box;border:1px solid var(--line,#ddd);border-radius:12px;padding:11px;font:inherit;background:var(--bg2,#fafafa);color:inherit}
#kcTasks textarea{min-height:90px}
#kcTasks .chk{display:flex;gap:8px;align-items:center;font-weight:400;margin-top:12px}
#kcTasks .err{color:var(--danger,#d93025);font-size:14px;min-height:18px;margin-top:8px}
#kcTasks .ok{color:var(--ok,#1a7f37)}#kcTasks .bad{color:var(--danger,#d93025)}
#tasksNav{display:flex!important}`;
document.head.appendChild(css);

function ui(){
  if(el) return;
  el=document.createElement("div"); el.id="kcTasks"; el.hidden=true; el.setAttribute("role","dialog");
  el.innerHTML=`<div class="ph"><button class="ib" data-a="back" aria-label="${tr("Back")}">‹</button><b>${tr("Scheduled tasks")}</b><button class="ib" data-a="close" aria-label="${tr("Close")}">×</button></div><div class="pb"></div>`;
  document.body.appendChild(el);
  el.addEventListener("click",onClick);
  el.addEventListener("change",e=>{ if(e.target.id==="tkFreq") freqVis(); });
}
function home(){
  el.querySelector('[data-a="back"]').style.visibility="hidden";
  const T=list();
  el.querySelector(".pb").innerHTML=`<div class="note">${tr("Tasks run while KC is open, or the next time you open it. Running while your phone is locked needs a server, which isn't set up yet.")}</div>
   <button class="b2 main" data-a="new" style="width:100%">+ ${tr("New scheduled task")}</button><div style="height:12px"></div>`+
   (T.length?T.map(t=>`<div class="tk"><b>${E(t.title)}</b><small>${E(when(t))}${t.search?" · "+tr("web search"):""}${t.on?"":" · "+tr("paused")}</small>
     <small>${t.next&&t.on?tr("Next: ")+new Date(t.next).toLocaleString():""}${t.last?` · ${tr("Last run")}: <span class="${t.lastOk?"ok":"bad"}">${new Date(t.last).toLocaleString()}${t.lastOk?"":" ("+tr("failed")+")"}</span>`:""}</small>
     <div class="row"><button class="b2" data-run="${t.id}">${tr("Run now")}</button>${t.lastChat?`<button class="b2" data-see="${t.lastChat}">${tr("See result")}</button>`:""}<button class="b2" data-tog="${t.id}">${t.on?tr("Pause"):tr("Resume")}</button><button class="b2 danger" data-del="${t.id}">${tr("Delete")}</button></div></div>`).join("")
    :`<p style="color:var(--muted);text-align:center;margin:24px 8px;line-height:1.5">${tr("Example: every morning at 8, give me 3 Instagram post ideas for my shop.")}</p>`);
}
function form(){
  el.querySelector('[data-a="back"]').style.visibility="visible";
  const today=new Date().toISOString().slice(0,10);
  el.querySelector(".pb").innerHTML=`
   <label for="tkTitle">${tr("Name")}</label><input type="text" id="tkTitle" maxlength="60" placeholder="${E(tr("Morning post ideas"))}">
   <label for="tkPrompt">${tr("What should KC do?")}</label><textarea id="tkPrompt" placeholder="${E(tr("Give me 3 Instagram post ideas for my sweet shop in Mohali, with captions in Hinglish."))}"></textarea>
   <label for="tkFreq">${tr("How often")}</label><select id="tkFreq"><option value="daily">${tr("Every day")}</option><option value="weekly">${tr("Every week")}</option><option value="once">${tr("Once")}</option></select>
   <div id="tkDayBox" hidden><label for="tkDay">${tr("Day")}</label><select id="tkDay">${DAYS.map((d,i)=>`<option value="${i}">${tr(d)}</option>`).join("")}</select></div>
   <div id="tkDateBox" hidden><label for="tkDate">${tr("Date")}</label><input type="date" id="tkDate" value="${today}"></div>
   <label for="tkTime">${tr("Time")}</label><input type="time" id="tkTime" value="08:00">
   <label class="chk"><input type="checkbox" id="tkSearch"> ${tr("Use web search (needs KC Pro or a free Groq key)")}</label>
   <div class="err" id="tkErr"></div>
   <div class="row"><button class="b2 main" data-a="save">${tr("Save task")}</button><button class="b2" data-a="back">${tr("Cancel")}</button></div>`;
  freqVis();
}
function freqVis(){ const f=el.querySelector("#tkFreq").value; el.querySelector("#tkDayBox").hidden=f!=="weekly"; el.querySelector("#tkDateBox").hidden=f!=="once"; }
function saveForm(){
  const v=id=>el.querySelector("#"+id).value.trim(), err=el.querySelector("#tkErr");
  const prompt=v("tkPrompt"); if(!prompt){ err.textContent=tr("Write what KC should do."); return; }
  const t={id:"t"+Date.now().toString(36),title:v("tkTitle")||prompt.slice(0,40),prompt:prompt.slice(0,2000),freq:v("tkFreq"),day:+v("tkDay"),date:v("tkDate"),time:v("tkTime")||"08:00",search:el.querySelector("#tkSearch").checked,on:true,created:Date.now()};
  t.next=nextRun(t,Date.now());
  if(t.freq==="once"&&t.next<=Date.now()){ err.textContent=tr("Pick a time in the future."); return; }
  list().unshift(t); persist();
  try{ if("Notification" in window&&Notification.permission==="default") Notification.requestPermission(); }catch(_){}
  try{ toast(tr("Saved. Next run: ")+new Date(t.next).toLocaleString()); }catch(_){}
  home();
}
function onClick(e){
  const g=a=>e.target.closest(a);
  if(g('[data-a="close"]')) return close();
  if(g('[data-a="back"]')) return home();
  if(g('[data-a="new"]')) return form();
  if(g('[data-a="save"]')) return saveForm();
  const r=g("[data-run]"); if(r){ const t=list().find(x=>x.id===r.dataset.run); if(t){ r.disabled=true; r.textContent=tr("Running…"); runTask(t,true); } return; }
  const s=g("[data-see]"); if(s){ st().cur=s.dataset.see; close(); try{ renderAll(); closeSide(); }catch(_){} return; }
  const tg=g("[data-tog]"); if(tg){ const t=list().find(x=>x.id===tg.dataset.tog); if(t){ t.on=!t.on; if(t.on) t.next=nextRun(t,Date.now()); persist(); home(); } return; }
  const d=g("[data-del]"); if(d){ if(!confirm(tr("Delete this scheduled task?"))) return; st().tasks=list().filter(x=>x.id!==d.dataset.del); persist(); home(); }
}
function open(){ ui(); el.hidden=false; home(); }
function close(){ if(el) el.hidden=true; }
function nav(){
  if(document.getElementById("tasksNav")) return;
  const anchor=document.getElementById("projNav")||document.getElementById("quickSettings");
  if(!anchor||!anchor.parentNode) return setTimeout(nav,500);
  const b=document.createElement("button"); b.className="navitem"; b.id="tasksNav"; b.type="button"; b.style.setProperty("display","flex","important");
  b.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>${tr("Scheduled")}`;
  b.onclick=()=>{ open(); try{ closeSide(); }catch(_){} };
  anchor.parentNode.insertBefore(b,anchor.nextSibling);
}
function boot(){
  if(!(window.__keychat&&window.__keychat.ready)) return setTimeout(boot,200);
  setTimeout(nav,300); tick(); setInterval(tick,30000);
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) tick(); });
}
boot();
window.kcTasks={open,close,tick,nextRun,runTask,list};
})();
