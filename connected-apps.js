/* KC Connected apps: plug KC into thousands of apps through MCP (Model Context Protocol),
   the standard that Zapier MCP (9,000+ apps), Pipedream, Composio and many companies use.
   - "Apps" in the sidebar: add an MCP server address (+ optional key), Connect, see its tools.
   - Chat can use the tools: the model replies with <app server="ID" tool="NAME">{json}</app>,
     KC runs it and the model answers from the result (up to 3 tool steps per message).
   - Read-only tools run directly; anything that may change data asks for approval first.
   - Browsers may only call servers that allow it (CORS). Servers that refuse can go through the
     user's own KC relay (Settings > AI providers > Personal relay) with "Use my relay".
   Speaks MCP Streamable HTTP (JSON or SSE replies). Data: S.apps. Keys are stored like other keys. */
(function(){
"use strict";
if(window.__kcApps) return; window.__kcApps=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const st=()=>(typeof S!=="undefined"&&S)?S:null;
const list=()=>{ const s=st(); if(!s) return []; if(!Array.isArray(s.apps)) s.apps=[]; return s.apps; };
const persist=()=>{ try{ save(); }catch(_){} };
const PROTO="2025-06-18";
const TAG_RE=/<app\s+server="([^"]+)"\s+tool="([^"]+)"\s*>([\s\S]*?)<\/app>/i;
let el=null;

/* ---------- MCP over Streamable HTTP ---------- */
function target(a){
  const s=st(); if(a.relay&&s&&s.relay&&s.relay.url) return s.relay.url.replace(/\/+$/,"")+"/"+a.url.replace(/^https?:\/\//,"");
  return a.url;
}
async function rpc(a,method,params,isNote){
  const h={"Content-Type":"application/json","Accept":"application/json, text/event-stream","MCP-Protocol-Version":PROTO};
  if(a.token) h.Authorization="Bearer "+a.token;
  if(a.session) h["Mcp-Session-Id"]=a.session;
  const s=st(); if(a.relay&&s&&s.relay&&s.relay.token) h["X-Relay-Token"]=s.relay.token;
  const body=isNote?{jsonrpc:"2.0",method,params:params||{}}:{jsonrpc:"2.0",id:Date.now()+Math.floor(Math.random()*1e4),method,params:params||{}};
  let r;
  try{ r=await fetch(target(a),{method:"POST",headers:h,body:JSON.stringify(body)}); }
  catch(e){ throw new Error(a.relay?tr("Couldn't reach it through your relay. Check the relay in Settings."):tr("Couldn't reach it. The server may not allow apps in a browser (CORS); turn on 'Use my relay'.")); }
  const sid=r.headers.get("mcp-session-id"); if(sid) a.session=sid;
  if(isNote) return null;
  if(r.status===401||r.status===403) throw new Error(tr("The server refused the key (")+r.status+")");
  if(!r.ok) throw new Error(tr("Server error ")+r.status);
  const ct=r.headers.get("content-type")||""; const text=await r.text(); let msg=null;
  if(ct.includes("text/event-stream")){
    for(const line of text.split(/\r?\n/)){ if(!line.startsWith("data:")) continue; try{ const j=JSON.parse(line.slice(5).trim()); if(j&&(j.result||j.error)&&j.id===body.id){ msg=j; } else if(j&&(j.result||j.error)&&!msg) msg=j; }catch(_){} }
  } else { try{ msg=JSON.parse(text); }catch(_){} }
  if(!msg) throw new Error(tr("The server's reply wasn't MCP."));
  if(msg.error) throw new Error((msg.error.message||"MCP error")+(msg.error.code?" ("+msg.error.code+")":""));
  return msg.result;
}
async function connect(a){
  a.session=""; a.err=""; a.ok=false;
  const init=await rpc(a,"initialize",{protocolVersion:PROTO,capabilities:{},clientInfo:{name:"KC",version:"1.0"}});
  a.serverName=(init&&init.serverInfo&&init.serverInfo.name)||"";
  try{ await rpc(a,"notifications/initialized",{},true); }catch(_){}
  const tl=await rpc(a,"tools/list",{});
  a.tools=((tl&&tl.tools)||[]).slice(0,200).map(t=>({name:String(t.name),description:String(t.description||"").slice(0,300),schema:t.inputSchema||{},ro:!!(t.annotations&&t.annotations.readOnlyHint)}));
  a.ok=true; a.checked=Date.now(); persist(); return a.tools.length;
}
async function callTool(a,tool,args){
  let res;
  try{ res=await rpc(a,"tools/call",{name:tool,arguments:args||{}}); }
  catch(e){ if(/session|404|400/i.test(e.message)){ await connect(a); res=await rpc(a,"tools/call",{name:tool,arguments:args||{}}); } else throw e; }
  const parts=(res&&res.content)||[];
  const out=parts.map(p=>p.type==="text"?p.text:p.type==="resource"?(p.resource&&(p.resource.text||p.resource.uri))||"":"["+p.type+"]").join("\n").trim()||JSON.stringify(res&&res.structuredContent||res||{});
  return {text:out.slice(0,12000),isError:!!(res&&res.isError)};
}

/* ---------- tell the model what it can use ---------- */
(window.kcExtraRules=window.kcExtraRules||[]).push(()=>{
  const on=list().filter(a=>a.on!==false&&a.ok&&(a.tools||[]).length); if(!on.length) return "";
  let s="CONNECTED APPS: the user connected these apps. To use one, reply with ONLY this tag and nothing else:\n<app server=\"SERVER_ID\" tool=\"TOOL_NAME\">{\"arg\":\"value\"}</app>\nKC runs it (asking the user first when it changes data) and sends you the result; then answer the user. Use a tool only when it is needed for the request. Never claim a tool ran unless you got its result.\n";
  for(const a of on){ s+="\nServer "+a.id+" ("+a.name+"):"; for(const t of a.tools.slice(0,40)){ const props=Object.keys((t.schema&&t.schema.properties)||{}).slice(0,8).join(", "); s+="\n- "+t.name+(props?"("+props+")":"")+": "+t.description.slice(0,140); } }
  return s;
});

/* ---------- run tool calls that appear in answers ---------- */
let busyTools=false;
async function afterAnswer(c){
  if(busyTools||!c) return; busyTools=true;
  try{
    for(let step=0;step<3;step++){
      const m=c.msgs[c.msgs.length-1]; if(!m||m.role!=="assistant"||!m.content) break;
      const g=TAG_RE.exec(m.content); if(!g) break;
      const a=list().find(x=>x.id===g[1]||x.name===g[1]); const tool=g[2]; let args={};
      try{ args=JSON.parse(g[3].trim()||"{}"); }catch(_){ args={}; }
      const label=(a?a.name:g[1])+" · "+tool;
      if(!a||!a.ok){ m.content=m.content.replace(TAG_RE,"🔌 "+label+" — "+tr("that app isn't connected.")); break; }
      const t=(a.tools||[]).find(x=>x.name===tool);
      if(!t){ m.content=m.content.replace(TAG_RE,"🔌 "+label+" — "+tr("that tool doesn't exist on this app.")); break; }
      if(!t.ro){
        const rows=Object.entries(args).slice(0,6).map(([k,v])=>[k,typeof v==="string"?v.slice(0,120):JSON.stringify(v).slice(0,120),""]);
        const ok=typeof approve==="function"?await approve({tag:tr("Uses a connected app"),who:a.name,title:tr("Allow KC to run ")+tool+"?",rows}):confirm(tr("Allow KC to run ")+label+"?");
        if(!ok){ m.content=m.content.replace(TAG_RE,"🔌 "+label+" — "+tr("you said no, so nothing was run.")); try{ save(); renderAll(); }catch(_){} break; }
      }
      const base=m.content.replace(TAG_RE,"🔌 **"+label+"**");
      m.content=base+" — "+tr("running…"); try{ renderAll(); }catch(_){}
      let result;
      try{ result=await callTool(a,tool,args); }
      catch(e){ result={text:String(e.message||e),isError:true}; }
      m.content=base+" — "+(result.isError?"⚠️ "+tr("failed"):"✓ "+tr("done"))+"\n\n<details><summary>"+tr("Result")+"</summary>\n\n```\n"+result.text.slice(0,3000).replace(/```/g,"ʼʼʼ")+"\n```\n</details>";
      m.toolResult=result.text.slice(0,8000);
      /* ask the model to answer from the result */
      const ai={role:"assistant",content:"",ts:Date.now()}; c.msgs.push(ai); try{ renderAll(); }catch(_){}
      let sys=""; try{ sys=chiefSystem(c.msgs); }catch(_){}
      const hist=c.msgs.slice(0,-1).slice(-16).map(x=>({role:x.role,content:x.toolResult?("[I called "+label+"]"):(typeof x.content==="string"?x.content:"")}));
      hist.push({role:"user",content:"TOOL RESULT from "+label+(result.isError?" (error)":"")+":\n"+result.text.slice(0,8000)+"\n\nNow answer my request using this result. If another tool call is needed, reply with only the tag."});
      try{
        const r=await routeChat([{role:"system",content:sys},...hist],{vision:false,search:false},t2=>{ ai.content=t2; try{ renderAll(); }catch(_){} },new AbortController().signal);
        ai.content=r.text||""; ai.model=r.meta&&r.meta.model;
      }catch(e){ ai.content="⚠️ "+(e.message||e); break; }
      try{ save(); renderAll(); }catch(_){}
    }
  }finally{ busyTools=false; try{ save(); renderAll(); }catch(_){} }
}
function hook(){
  if(typeof answer!=="function") return setTimeout(hook,200);
  const prev=answer;
  answer=async function(c){ const r=await prev.apply(this,arguments); try{ await afterAnswer(c); }catch(_){} return r; };
}

/* ---------- screen ---------- */
const css=document.createElement("style");
css.textContent=`#kcApps{position:fixed;inset:0;z-index:9998;background:var(--bg,#fff);color:var(--text,#111);display:flex;flex-direction:column}
#kcApps[hidden],#kcApps [hidden]{display:none!important}
#kcApps .ph{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;border-bottom:1px solid var(--line,#e5e5e5)}
#kcApps .ph b{flex:1;font-size:18px;text-align:center}
#kcApps .ib{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:none;border:0;color:inherit;font-size:22px}
#kcApps .pb{flex:1;overflow:auto;padding:16px}
#kcApps .note{background:var(--bg2,#f4f4f4);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;margin-bottom:12px;color:var(--muted,#555)}
#kcApps .ap{border:1px solid var(--line,#e5e5e5);border-radius:16px;padding:12px 14px;margin-bottom:10px;background:var(--panel,#fff)}
#kcApps .ap b{display:block}#kcApps .ap small{display:block;color:var(--muted,#777);margin-top:2px;word-break:break-all}
#kcApps .ok{color:var(--ok,#1a7f37)}#kcApps .bad{color:var(--danger,#d93025)}
#kcApps .tl{margin:8px 0 0;padding-left:18px;font-size:13px;max-height:160px;overflow:auto}
#kcApps .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}
#kcApps .b2{border:1px solid var(--line,#ddd);border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;background:var(--panel,#fff);color:inherit}
#kcApps .b2.main{background:#2f5bd3!important;color:#fff!important;border-color:transparent!important;font-weight:600}
#kcApps .b2.danger{color:var(--danger,#d93025)}
#kcApps label{display:block;font-weight:600;margin:14px 0 6px}
#kcApps input[type=text],#kcApps input[type=password],#kcApps input[type=url]{width:100%;box-sizing:border-box;border:1px solid var(--line,#ddd);border-radius:12px;padding:11px;font:inherit;background:var(--bg2,#fafafa);color:inherit}
#kcApps .chk{display:flex;gap:8px;align-items:center;font-weight:400;margin-top:12px}
#kcApps .err{color:var(--danger,#d93025);font-size:14px;min-height:18px;margin-top:8px}
#kcApps .presets{display:flex;flex-wrap:wrap;gap:6px}
#kcApps .presets button{border:1px solid var(--line,#ddd);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;background:var(--bg,#fafafa);color:inherit}
#appsNav{display:flex!important}`;
document.head.appendChild(css);
const GUIDES=[["Zapier MCP","https://mcp.zapier.com/","9,000+ apps. Get your server address at mcp.zapier.com."],["Composio","https://","1,000+ toolkits. Copy your MCP URL from the Composio dashboard."],["Pipedream","https://","3,000+ apps. Copy your MCP URL from Pipedream."],["My own server","https://","Any MCP server that speaks Streamable HTTP."]];
function ui(){
  if(el) return;
  el=document.createElement("div"); el.id="kcApps"; el.hidden=true; el.setAttribute("role","dialog");
  el.innerHTML=`<div class="ph"><button class="ib" data-a="back" aria-label="${tr("Back")}">‹</button><b>${tr("Connected apps")}</b><button class="ib" data-a="close" aria-label="${tr("Close")}">×</button></div><div class="pb"></div>`;
  document.body.appendChild(el); el.addEventListener("click",onClick);
}
function home(){
  el.querySelector('[data-a="back"]').style.visibility="hidden";
  const A=list();
  el.querySelector(".pb").innerHTML=`<div class="note">${tr("Connect KC to your apps through MCP, the standard used by Zapier (9,000+ apps), Pipedream and Composio. Chat can then use them; anything that changes data asks you first.")}</div>
    <button class="b2 main" data-a="new" style="width:100%">+ ${tr("Connect an app")}</button><div style="height:12px"></div>`+
    (A.length?A.map(a=>`<div class="ap"><b>${E(a.name)}</b><small>${E(a.url)}${a.relay?" · "+tr("through my relay"):""}</small>
      <small class="${a.ok?"ok":"bad"}">${a.ok?"✓ "+tr("Connected")+" · "+(a.tools||[]).length+" "+tr("tools"):(a.err?"✗ "+E(a.err):tr("Not connected yet"))}</small>
      ${a.ok&&(a.tools||[]).length?`<ul class="tl">${a.tools.slice(0,30).map(t=>`<li><b style="display:inline">${E(t.name)}</b>${t.ro?" · "+tr("read-only"):""} — ${E(t.description.slice(0,90))}</li>`).join("")}</ul>`:""}
      <div class="row"><button class="b2" data-test="${a.id}">${a.ok?tr("Refresh"):tr("Connect")}</button><button class="b2" data-tog="${a.id}">${a.on===false?tr("Turn on in chat"):tr("Turn off in chat")}</button><button class="b2 danger" data-del="${a.id}">${tr("Remove")}</button></div></div>`).join("")
     :`<p style="color:var(--muted);text-align:center;margin:24px 8px;line-height:1.5">${tr("Example: connect Zapier MCP, then ask \"add a row to my Google Sheet\" or \"find my last email from Ravi\".")}</p>`);
}
function form(){
  el.querySelector('[data-a="back"]').style.visibility="visible";
  el.querySelector(".pb").innerHTML=`<div class="presets">${GUIDES.map(([n,u,h],i)=>`<button type="button" data-g="${i}">${E(n)}</button>`).join("")}</div><p class="note" id="apHint" style="margin-top:10px">${tr("Pick one above, or paste any MCP server address.")}</p>
    <label for="apName">${tr("Name")}</label><input type="text" id="apName" maxlength="40" placeholder="Zapier">
    <label for="apUrl">${tr("MCP server address")}</label><input type="url" id="apUrl" placeholder="https://…/mcp" autocapitalize="off" spellcheck="false">
    <label for="apTok">${tr("Key or token (if the server needs one)")}</label><input type="password" id="apTok" autocomplete="off">
    <label class="chk"><input type="checkbox" id="apRelay"> ${tr("Use my relay (for servers that block browser apps)")}</label>
    <div class="err" id="apErr"></div>
    <div class="row"><button class="b2 main" data-a="save">${tr("Connect")}</button><button class="b2" data-a="back">${tr("Cancel")}</button></div>`;
}
async function test(a,btn){
  if(btn){ btn.disabled=true; btn.textContent=tr("Connecting…"); }
  try{ const n=await connect(a); try{ toast(a.name+" "+tr("connected")+" · "+n+" "+tr("tools")); }catch(_){} }
  catch(e){ a.ok=false; a.err=String(e.message||e).slice(0,200); persist(); }
  home();
}
async function onClick(e){
  const g=s=>e.target.closest(s);
  if(g('[data-a="close"]')){ el.hidden=true; return; }
  if(g('[data-a="back"]')) return home();
  if(g('[data-a="new"]')) return form();
  const gd=g("[data-g]"); if(gd){ const [n,u,h]=GUIDES[+gd.dataset.g]; el.querySelector("#apName").value=n==="My own server"?"":n; if(u!=="https://") el.querySelector("#apUrl").value=u; el.querySelector("#apHint").textContent=tr(h); el.querySelector("#apUrl").focus(); return; }
  if(g('[data-a="save"]')){
    const url=el.querySelector("#apUrl").value.trim(), err=el.querySelector("#apErr");
    if(!/^https:\/\/[^\s/]+\.[^\s]+/i.test(url)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(url)){ err.textContent=tr("Paste the full https:// address of the MCP server."); return; }
    let name=el.querySelector("#apName").value.trim(); if(!name){ try{ name=new URL(url).hostname.replace(/^(www|mcp|api)\./,""); }catch(_){ name="App"; } }
    const id=name.toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,16)||"app";
    const a={id:list().some(x=>x.id===id)?id+list().length:id,name,url,token:el.querySelector("#apTok").value.trim(),relay:el.querySelector("#apRelay").checked,on:true,tools:[]};
    if(a.relay&&!(st().relay&&st().relay.url)){ err.textContent=tr("Set up your relay first: Settings → AI providers → Personal relay."); return; }
    list().push(a); persist(); return test(a,g('[data-a="save"]'));
  }
  const t=g("[data-test]"); if(t){ const a=list().find(x=>x.id===t.dataset.test); if(a) test(a,t); return; }
  const tg=g("[data-tog]"); if(tg){ const a=list().find(x=>x.id===tg.dataset.tog); if(a){ a.on=a.on===false; persist(); home(); } return; }
  const d=g("[data-del]"); if(d){ if(!confirm(tr("Remove this app from KC?"))) return; st().apps=list().filter(x=>x.id!==d.dataset.del); persist(); home(); }
}
function open(){ ui(); el.hidden=false; home(); }
function nav(){
  if(document.getElementById("appsNav")) return;
  const anchor=document.getElementById("tasksNav")||document.getElementById("projNav")||document.getElementById("quickSettings");
  if(!anchor||!anchor.parentNode) return setTimeout(nav,500);
  const b=document.createElement("button"); b.className="navitem"; b.id="appsNav"; b.type="button";
  b.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/></svg>${tr("Apps")}`;
  b.onclick=()=>{ open(); try{ closeSide(); }catch(_){} };
  anchor.parentNode.insertBefore(b,anchor.nextSibling);
}
function boot(){ if(!(window.__keychat&&window.__keychat.ready)) return setTimeout(boot,200); setTimeout(nav,600); hook(); }
boot();
window.kcApps={open,connect,callTool,list,afterAnswer};
})();
