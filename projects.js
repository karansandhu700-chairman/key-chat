/* KC Projects: a workspace with its own instructions and files.
   Every chat inside a project gets the project's instructions and files automatically,
   so the user never has to explain the same context twice (like Projects in ChatGPT and Claude).
   Data lives in S.projects = [{id,name,instructions,files:[{name,text,size}],created}].
   A chat belongs to a project through c.projectId (c.project keeps the name for the sidebar grouping).
   Older chats that only had a project name are converted once. Nothing leaves the phone. */
(function(){
"use strict";
if(window.__kcProjects) return; window.__kcProjects=true;

const FILE_MAX=8000, CTX_MAX=24000, MAX_FILES=20;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const st=()=>(typeof S!=="undefined"&&S)?S:null;
const list=()=>{ const s=st(); if(!s) return []; if(!Array.isArray(s.projects)) s.projects=[]; return s.projects; };
const byId=id=>list().find(p=>p.id===id);
const nid=()=>"pj_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const persist=()=>{ try{ save(); }catch(_){} };
let nextProject=null, el=null, openId=null;

/* one-time conversion of chats that only carried a project name */
function migrate(){
  const s=st(); if(!s||s.__pjMigrated) return;
  for(const c of (s.chats||[])){
    const name=(c.project||"").trim(); if(!name||c.projectId) continue;
    let p=list().find(x=>x.name.toLowerCase()===name.toLowerCase());
    if(!p){ p={id:nid(),name,instructions:"",files:[],created:Date.now()}; list().push(p); }
    c.projectId=p.id;
  }
  s.__pjMigrated=true; persist();
}

function systemFor(c){
  const p=c&&c.projectId&&byId(c.projectId); if(!p) return "";
  let out="PROJECT: "+p.name+"\nThis chat is inside the user's project \""+p.name+"\".";
  if((p.instructions||"").trim()) out+="\nPROJECT INSTRUCTIONS (follow these in every reply in this project):\n"+p.instructions.trim().slice(0,6000);
  let room=CTX_MAX;
  const fs=(p.files||[]).filter(f=>f.text);
  if(fs.length){ out+="\nPROJECT FILES (reference material from the user; use it, and name the file when you rely on it):";
    for(const f of fs){ if(room<=0) break; const t=f.text.slice(0,Math.min(FILE_MAX,room)); room-=t.length; out+="\n--- "+f.name+" ---\n"+t+(f.text.length>t.length?"\n[file shortened]":""); } }
  return out;
}
function attach(c){
  if(!c||!nextProject) return; const p=byId(nextProject); nextProject=null; if(!p) return;
  c.projectId=p.id; c.project=p.name; persist(); chip();
}

/* ---------- screen ---------- */
const css=document.createElement("style");
css.textContent=`
#kcProj{position:fixed;inset:0;z-index:9998;background:var(--bg,#fff);color:var(--text,#111);display:flex;flex-direction:column}
#kcProj[hidden],#kcProj [hidden]{display:none!important}
#kcProj .ph{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;border-bottom:1px solid var(--line,#e5e5e5)}
#kcProj .ph b{flex:1;font-size:18px;text-align:center}
#kcProj .ib{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:none;border:0;color:inherit}
#kcProj .ib svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#kcProj .pb{flex:1;overflow:auto;padding:16px;-webkit-overflow-scrolling:touch}
#kcProj .new{width:100%;padding:14px;border-radius:14px;border:1px dashed var(--line,#ccc);background:none;font:inherit;font-weight:600;color:inherit;margin-bottom:14px}
#kcProj .pcard{display:block;width:100%;text-align:left;padding:14px 16px;border:1px solid var(--line,#e5e5e5);border-radius:16px;background:var(--panel,#fff);margin-bottom:10px;font:inherit;color:inherit}
#kcProj .pcard b{display:block;font-size:16px}#kcProj .pcard small{color:var(--muted,#777)}
#kcProj .empty{color:var(--muted,#777);text-align:center;margin:30px 10px;line-height:1.5}
#kcProj label{display:block;font-weight:600;margin:16px 0 6px}
#kcProj input[type=text],#kcProj textarea{width:100%;box-sizing:border-box;border:1px solid var(--line,#ddd);border-radius:12px;padding:12px;font:inherit;background:var(--bg2,#fafafa);color:inherit}
#kcProj textarea{min-height:120px;resize:vertical}
#kcProj .hint{color:var(--muted,#777);font-size:13px;margin:6px 0 0}
#kcProj .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#kcProj .btn2{border:1px solid var(--line,#ddd);border-radius:999px;padding:10px 16px;font:inherit;background:var(--panel,#fff);color:inherit}
#kcProj .btn2.main{background:#2f5bd3!important;color:#fff!important;border-color:transparent!important;font-weight:600}
#kcProj .btn2.danger{color:var(--danger,#d93025)}
#kcProj .fl,#kcProj .cl{list-style:none;padding:0;margin:8px 0 0}
#kcProj .fl li,#kcProj .cl li{display:flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid var(--line,#e5e5e5);border-radius:12px;margin-bottom:6px}
#kcProj .fl li span,#kcProj .cl li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#kcProj .cl li{cursor:pointer}
#kcPjChip{display:flex;align-items:center;gap:6px;margin:0 auto 6px;padding:4px 12px;border-radius:999px;background:var(--hover,#eee);font-size:13px;width:max-content;max-width:90%;cursor:pointer}
#kcPjChip[hidden]{display:none}
#projNav{display:flex!important}`;
document.head.appendChild(css);
const I={x:'<path d="M6 6l12 12M18 6 6 18"/>',back:'<path d="m15 18-6-6 6-6"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'};
const ico=k=>`<svg viewBox="0 0 24 24">${I[k]}</svg>`;

function ui(){
  if(el) return;
  el=document.createElement("div"); el.id="kcProj"; el.hidden=true; el.setAttribute("role","dialog");
  el.innerHTML=`<div class="ph"><button class="ib" data-a="back" aria-label="${tr("Back")}">${ico("back")}</button><b></b><button class="ib" data-a="close" aria-label="${tr("Close")}">${ico("x")}</button></div><div class="pb"></div><input type="file" multiple hidden accept=".txt,.md,.csv,.json,.html,.htm,.css,.js,.xml,.yaml,.yml,.pdf,.docx">`;
  document.body.appendChild(el);
  el.addEventListener("click",onClick);
  el.querySelector("input[type=file]").addEventListener("change",onFiles);
  el.addEventListener("input",e=>{ const p=byId(openId); if(!p) return;
    if(e.target.id==="pjName"){ p.name=e.target.value.slice(0,60)||tr("Untitled project"); for(const c of (st().chats||[])) if(c.projectId===p.id) c.project=p.name; el.querySelector(".ph b").textContent=p.name; persist(); try{ renderList(); }catch(_){} }
    if(e.target.id==="pjInst"){ p.instructions=e.target.value.slice(0,6000); persist(); } });
}
function chatsOf(p){ return (st().chats||[]).filter(c=>c.projectId===p.id&&!c.archived).sort((a,b)=>(b.updated||0)-(a.updated||0)); }
function home(){
  openId=null; el.querySelector(".ph b").textContent=tr("Projects"); el.querySelector('[data-a="back"]').style.visibility="hidden";
  const P=list();
  el.querySelector(".pb").innerHTML=`<button class="new" data-a="new">+ ${tr("New project")}</button>`+
    (P.length?P.map(p=>`<button class="pcard" data-open="${p.id}"><b>${E(p.name)}</b><small>${chatsOf(p).length} ${tr("chats")} · ${(p.files||[]).length} ${tr("files")}${(p.instructions||"").trim()?" · "+tr("instructions set"):""}</small></button>`).join("")
     :`<p class="empty">${tr("A project keeps instructions and files together. Every chat in it already knows them, so you never repeat yourself.")}</p>`);
}
function detail(id){
  const p=byId(id); if(!p) return home(); openId=id;
  el.querySelector(".ph b").textContent=p.name; el.querySelector('[data-a="back"]').style.visibility="visible";
  const cs=chatsOf(p);
  el.querySelector(".pb").innerHTML=`
    <button class="btn2 main" data-a="chat" style="width:100%">+ ${tr("New chat in this project")}</button>
    <label for="pjName">${tr("Name")}</label><input type="text" id="pjName" value="${E(p.name)}" maxlength="60">
    <label for="pjInst">${tr("Instructions")}</label><textarea id="pjInst" placeholder="${E(tr("e.g. I run a sweet shop in Mohali. Answer in Hinglish, keep prices in rupees, always suggest a WhatsApp order button."))}">${E(p.instructions||"")}</textarea>
    <p class="hint">${tr("Every chat in this project follows these. Saved as you type.")}</p>
    <label>${tr("Files")} <small style="font-weight:400;color:var(--muted)">(${(p.files||[]).length}/${MAX_FILES})</small></label>
    <ul class="fl">${(p.files||[]).map((f,i)=>`<li><span>📄 ${E(f.name)}</span><small>${Math.max(1,Math.round((f.text||"").length/1000))}k</small><button class="btn2" data-rmf="${i}" aria-label="${tr("Remove")} ${E(f.name)}">${tr("Remove")}</button></li>`).join("")}</ul>
    <div class="row"><button class="btn2" data-a="add">+ ${tr("Add files")}</button></div>
    <p class="hint">${tr("Text, Markdown, CSV, PDF or Word. Chats in this project read them.")}</p>
    <label>${tr("Chats")}</label>
    <ul class="cl">${cs.length?cs.map(c=>`<li data-chat="${c.id}"><span>💬 ${E(c.title||tr("Chat"))}</span></li>`).join(""):`<li style="cursor:default"><span style="color:var(--muted)">${tr("No chats yet")}</span></li>`}</ul>
    <div class="row" style="margin-top:24px"><button class="btn2 danger" data-a="del">${tr("Delete project")}</button></div>
    <p class="hint">${tr("Deleting a project keeps its chats; they move to Unfiled.")}</p>`;
}
async function onFiles(e){
  const p=byId(openId); const files=[...e.target.files]; e.target.value=""; if(!p||!files.length) return;
  p.files=p.files||[];
  for(const f of files){
    if(p.files.length>=MAX_FILES){ say(tr("A project can hold up to 20 files.")); break; }
    try{
      let text="";
      if(/\.pdf$/i.test(f.name)&&typeof pdfText==="function") text=await pdfText(f);
      else if(/\.docx$/i.test(f.name)&&typeof docxText==="function") text=await docxText(f);
      else text=await f.text();
      text=String(text||"").replace(/\u0000/g,"").trim();
      if(!text){ say(tr("No readable text in ")+f.name); continue; }
      p.files.push({name:f.name.slice(0,80),text:text.slice(0,60000),size:f.size});
    }catch(err){ say(tr("Couldn't read ")+f.name); }
  }
  persist(); detail(p.id);
}
function say(t){ try{ toast(t); }catch(_){} }
function onClick(e){
  const t=e.target;
  const o=t.closest("[data-open]"); if(o) return detail(o.dataset.open);
  const ch=t.closest("[data-chat]"); if(ch){ const s=st(); s.cur=ch.dataset.chat; close(); try{ renderAll(); closeSide(); }catch(_){} return; }
  const rf=t.closest("[data-rmf]"); if(rf){ const p=byId(openId); if(p){ p.files.splice(+rf.dataset.rmf,1); persist(); detail(p.id); } return; }
  const a=t.closest("[data-a]"); if(!a) return;
  const k=a.dataset.a;
  if(k==="close") close();
  else if(k==="back") home();
  else if(k==="new"){ const p={id:nid(),name:tr("New project"),instructions:"",files:[],created:Date.now()}; list().unshift(p); persist(); detail(p.id); setTimeout(()=>{ const n=el.querySelector("#pjName"); if(n){ n.focus(); n.select(); } },30); }
  else if(k==="add") el.querySelector("input[type=file]").click();
  else if(k==="chat") newChatIn(openId);
  else if(k==="del"){ const p=byId(openId); if(!p) return; if(!confirm(tr("Delete this project? Its chats are kept and move to Unfiled."))) return;
    for(const c of (st().chats||[])) if(c.projectId===p.id){ delete c.projectId; c.project=""; }
    st().projects=list().filter(x=>x.id!==p.id); persist(); try{ renderList(); }catch(_){} home(); }
}
function newChatIn(id){
  const p=byId(id); if(!p) return; close();
  try{ newChat(); }catch(_){}
  nextProject=p.id; chip();
  say(tr("New chat in ")+p.name);
  setTimeout(()=>{ const i=document.getElementById("input"); if(i) i.focus(); },60);
}
function open(id){ migrate(); ui(); el.hidden=false; if(id&&byId(id)) detail(id); else home(); }
function close(){ if(el) el.hidden=true; }

/* small "in project" chip above the composer */
function chip(){
  const box=document.querySelector(".composer"); if(!box) return;
  let c=document.getElementById("kcPjChip");
  if(!c){ c=document.createElement("div"); c.id="kcPjChip"; c.addEventListener("click",()=>{ const id=c.dataset.id; if(id) open(id); }); box.insertBefore(c,box.firstChild); }
  let cur=null; try{ cur=curChat(); }catch(_){}
  const id=(cur&&cur.projectId)||(!cur&&nextProject)||null, p=id&&byId(id);
  if(!p){ c.hidden=true; return; }
  c.hidden=false; c.dataset.id=p.id; c.innerHTML=`${ico("folder").replace("<svg ",'<svg width="14" height="14" style="stroke:currentColor;fill:none;stroke-width:2" ')} ${E(p.name)}`;
}

/* sidebar entry, next to Code / Plans */
function nav(){
  if(document.getElementById("projNav")) return;
  /* the sidebar shows only Settings and chats; Projects sits right under Settings and stays visible */
  const anchor=document.getElementById("quickSettings");
  if(!anchor||!anchor.parentNode) return setTimeout(nav,500);
  const b=document.createElement("button"); b.className="navitem"; b.id="projNav"; b.type="button";
  b.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${I.folder}</svg>${tr("Projects")}`;
  b.onclick=()=>{ open(); try{ closeSide(); }catch(_){} };
  anchor.parentNode.insertBefore(b,anchor.nextSibling);
}

/* hook rendering so the chip follows the open chat; wait for the app to load S */
function boot(){
  if(!(window.__keychat&&window.__keychat.ready)) return setTimeout(boot,200);
  migrate(); nav();
  if(typeof renderAll==="function"){ const prev=renderAll; renderAll=function(){ prev.apply(this,arguments); try{ chip(); }catch(_){} }; }
  chip();
}
boot();
window.kcProjects={open,close,systemFor,attach,newChatIn,list,get next(){ return nextProject; }};
})();
