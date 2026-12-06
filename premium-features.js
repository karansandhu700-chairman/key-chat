(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const STORE="keychat.continuity.v2", defaults={artifacts:[],connectors:[],sync:{url:"",token:"",auto:false,lastVerified:0,lastSync:0}};
let P;try{P=Object.assign(structuredClone(defaults),JSON.parse(localStorage.getItem(STORE)||"{}"))}catch{P=structuredClone(defaults)}
const persist=()=>{
 const snapshot=structuredClone(P);
 const saveClean=()=>{try{localStorage.setItem(STORE,JSON.stringify(snapshot))}catch(e){toast("Could not save connector settings: "+e.message)}};
 if(window.KCVault?.hasPremium(P)){
  window.KCVault.migratePremium({syncToken:P.sync?.token||"",connectors:P.connectors||[]}).then(ok=>{
   if(!ok){toast("Credential vault is locked; existing connector credentials were preserved.");return}
   if(snapshot.sync)snapshot.sync.token="";
   for(const item of snapshot.connectors||[])item.token="";
   saveClean();
  }).catch(e=>toast("Credential vault save failed; existing credentials were preserved: "+e.message));
 }else saveClean();
};
const app=()=>window.__keychat, state=()=>app()?.S;
function toast(t){const e=$("#toast");if(e){e.textContent=t;e.classList.add("show");clearTimeout(window.__kct2);window.__kct2=setTimeout(()=>e.classList.remove("show"),2600)}}
function download(name,text,type="application/json"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
const ART=/```html[^\n]*\n([\s\S]*?)```/gi;
function captureArtifacts(){const S=state();if(!S)return;let changed=false;for(const chat of S.chats||[])for(let mi=0;mi<(chat.msgs||[]).length;mi++){const m=chat.msgs[mi];if(m.role!=="assistant")continue;let n=0;(m.content||"").replace(ART,(_,code)=>{const title=((code.match(/<title>([^<]{1,80})<\/title>/i)||[])[1]||"HTML artifact").trim(),finger=hash(code),id=chat.id+":"+mi+":"+n++;if(!P.artifacts.some(a=>a.finger===finger)){P.artifacts.push({id,finger,title,code,chatId:chat.id,chatTitle:chat.title||"Chat",created:new Date().toISOString()});changed=true}return""})}if(changed){P.artifacts=P.artifacts.slice(-100);persist()}}
function cleanState(){const S=structuredClone(state()||{});delete S.keys;if(S.relay)S.relay={url:S.relay.url||"",token:""};if(S.agent?.gh)S.agent.gh={...S.agent.gh,token:""};return{schema:"keychat-sync-v1",updated:new Date().toISOString(),chats:S.chats||[],current:S.cur||null}}
function mergeRemote(data){if(!data||data.schema!=="keychat-sync-v1"||!Array.isArray(data.chats))throw Error("Endpoint returned an invalid KC sync document");const S=state(),by=new Map((S.chats||[]).map(c=>[c.id,c]));for(const c of data.chats){if(!c?.id)continue;const local=by.get(c.id);if(!local||Number(c.updated||0)>Number(local.updated||0))by.set(c.id,c)}S.chats=[...by.values()];if(!S.cur&&data.current)S.cur=data.current;app().flush();window.renderAll?.();return data.chats.length}
/* ---------- KC account sync (uses syncPut / syncGet on the accounts server) ---------- */
function kcSession(){const a=window.kcAccount; return a&&a.user&&a.user();}
function kcUrl(){const c=window.KC_CONFIG; return c&&c.accountsUrl||"";}
async function kcCall(action,data){
  const url=kcUrl(), sess=kcSession();
  if(!url||!sess||!sess.session) throw Error("Sign in to sync");
  const r=await fetch(url,{method:"POST",body:JSON.stringify(Object.assign({action,session:sess.session},data||{}))});
  const j=await r.json();
  if(!j.ok) throw Error(j.error||"Sync error");
  return j;
}
const SYNC_KEYS=["settings","resume","agents"];
async function pushKC(silent=false){
  try{
    const S=state(); if(!S) return;
    const data=cleanState();
    await kcCall("syncPut",{k:"chats",v:JSON.stringify(data)});
    for(const key of SYNC_KEYS){
      const raw=localStorage.getItem(key==="settings"?"keychat-v28":key==="resume"?"kc-resume-v1":key==="agents"?"kc-state"+"":"");
      if(raw) await kcCall("syncPut",{k:key,v:raw});
    }
    P.sync.lastSync=Date.now(); persist(); renderSync();
    if(!silent) toast("Synced to your KC account");
  }catch(e){ if(!silent) toast("Push failed: "+e.message); }
}
async function pullKC(silent=false){
  try{
    const j=await kcCall("syncGet",{});
    const items=new Map((j.items||[]).map(i=>[i.k,i.v]));
    const chatsRaw=items.get("chats");
    if(chatsRaw){
      try{ const data=JSON.parse(chatsRaw); mergeRemote(data); }catch(_){}
    }
    for(const key of SYNC_KEYS){
      const v=items.get(key);
      if(!v) continue;
      const lsKey=key==="settings"?"keychat-v28":key==="resume"?"kc-resume-v1":"";
      if(lsKey) try{ localStorage.setItem(lsKey,v); }catch(_){}
    }
    P.sync.lastSync=Date.now(); persist(); renderSync();
    if(!silent) toast("Pulled from your KC account");
  }catch(e){ if(!silent) toast("Pull failed: "+e.message); }
}
async function autoSyncKC(){
  if(!P.sync.auto) return;
  const sess=kcSession();
  if(!sess||!sess.session) return;
  try{ await pullKC(true); await pushKC(true); }catch(_){}
}
/* ---------- legacy manual endpoint (kept for advanced users) ---------- */
async function endpoint(method,body){const cfg=P.sync;if(!/^https:\/\//i.test(cfg.url))throw Error("Enter an HTTPS sync endpoint");const h={"Accept":"application/json"};if(body)h["Content-Type"]="application/json";if(cfg.token)h.Authorization="Bearer "+cfg.token;const r=await fetch(cfg.url,{method,headers:h,body:body?JSON.stringify(body):undefined});if(!r.ok)throw Error("HTTP "+r.status);return method==="GET"?r.json():r}
async function verifySync(){try{await endpoint("GET");P.sync.lastVerified=Date.now();persist();renderSync();toast("Sync endpoint verified")}catch(e){P.sync.lastVerified=0;persist();renderSync();toast("Not connected: "+e.message)}}
async function pullSync(silent=false){try{const n=mergeRemote(await endpoint("GET"));P.sync.lastSync=Date.now();persist();renderSync();if(!silent)toast("Pulled "+n+" remote chats")}catch(e){if(!silent)toast("Pull failed: "+e.message)}}
async function pushSync(silent=false){try{await endpoint("PUT",cleanState());P.sync.lastSync=Date.now();persist();renderSync();if(!silent)toast("Secure transport push complete")}catch(e){if(!silent)toast("Push failed: "+e.message)}}
async function autoSync(){
  if(!P.sync.auto) return;
  if(kcSession()&&kcUrl()){ autoSyncKC(); return; }
  if(!P.sync.lastVerified) return;
  await pullSync(true); await pushSync(true);
}
function openArtifact(a){
  const existing=document.getElementById("kcArtifactPreview");
  if(existing)existing.remove();
  const overlay=document.createElement("div");
  overlay.id="kcArtifactPreview";
  Object.assign(overlay.style,{position:"fixed",inset:"0",zIndex:"2147483000",background:"rgba(4,8,18,.88)",display:"flex",flexDirection:"column",padding:"max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom))",boxSizing:"border-box"});
  const bar=document.createElement("div");
  Object.assign(bar.style,{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",padding:"10px 12px",background:"#111827",color:"#fff",borderRadius:"12px 12px 0 0",font:"600 14px system-ui"});
  const label=document.createElement("span");label.textContent="Preview · "+String(a.title||"HTML artifact").slice(0,100);
  const close=document.createElement("button");close.type="button";close.textContent="Close";close.setAttribute("aria-label","Close artifact preview");
  Object.assign(close.style,{border:"0",borderRadius:"8px",padding:"9px 14px",background:"#d1a94b",color:"#111827",font:"600 14px system-ui",cursor:"pointer"});
  bar.append(label,close);
  const frame=document.createElement("iframe");
  frame.title="Isolated HTML artifact preview";
  frame.setAttribute("sandbox","allow-scripts");
  frame.setAttribute("referrerpolicy","no-referrer");
  frame.setAttribute("loading","eager");
  Object.assign(frame.style,{width:"100%",height:"100%",minHeight:"0",flex:"1",border:"0",background:"#fff",borderRadius:"0 0 12px 12px"});
  const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; navigate-to 'none'";
  const meta='<meta http-equiv="Content-Security-Policy" content="'+policy+'">';
  const source=String(a.code||"");
  const hasHead=/<head\b[^>]*>/i.test(source);
  frame.srcdoc=hasHead?source.replace(/<head\b[^>]*>/i,m=>m+meta):'<!doctype html><html><head>'+meta+'</head><body>'+source+'</body></html>';
  const dismiss=()=>{frame.srcdoc="";overlay.remove();document.removeEventListener("keydown",onKey)};
  const onKey=e=>{if(e.key==="Escape")dismiss()};
  close.addEventListener("click",dismiss);
  overlay.addEventListener("click",e=>{if(e.target===overlay)dismiss()});
  document.addEventListener("keydown",onKey);
  overlay.append(bar,frame);document.body.appendChild(overlay);close.focus();
}
function renderArtifacts(){captureArtifacts();const list=$("#kcArtifactList");if(!list)return;const groups={};for(const a of P.artifacts)(groups[a.title]??=[]).push(a);list.innerHTML=Object.entries(groups).reverse().map(([title,vs])=>`<details class="kc-group"><summary>${esc(title)} <small>${vs.length} version${vs.length===1?"":"s"}</small></summary>${vs.slice().reverse().map(v=>`<div class="kc-row"><span><b>${esc(v.chatTitle)}</b><small>${new Date(v.created).toLocaleString()}</small></span><button data-open-art="${esc(v.finger)}">Open</button><button data-dl-art="${esc(v.finger)}">Export</button></div>`).join("")}</details>`).join("")||'<p class="kc-empty">No generated HTML artifacts yet.</p>'}
function renderConnectors(){const list=$("#kcConnectorList");if(!list)return;list.innerHTML=P.connectors.map(c=>`<div class="kc-row"><span><b>${esc(c.name)}</b><small>${c.verified?"Connected · live request passed":"Not verified"}</small></span><button data-test-con="${c.id}">Test</button><button data-run-con="${c.id}" ${c.verified?"":"disabled"}>Run</button><button data-del-con="${c.id}">×</button></div>`).join("")||'<p class="kc-empty">No connectors configured.</p>'}
async function callConnector(c,payload){const h={"Content-Type":"application/json","Accept":"application/json"};if(c.token)h.Authorization="Bearer "+c.token;const r=await fetch(c.url,{method:"POST",headers:h,body:JSON.stringify(payload)});if(!r.ok)throw Error("HTTP "+r.status);const type=r.headers.get("content-type")||"";return type.includes("json")?r.json():{text:await r.text()}}
async function testConnector(id){const c=P.connectors.find(x=>x.id===id);if(!c)return;try{await callConnector(c,{type:"keychat.ping",sentAt:new Date().toISOString()});c.verified=true;c.verifiedAt=Date.now();persist();renderConnectors();toast(c.name+" connected")}catch(e){c.verified=false;persist();renderConnectors();toast("Test failed: "+e.message)}}
async function runConnector(id){const c=P.connectors.find(x=>x.id===id),S=state(),chat=(S.chats||[]).find(x=>x.id===S.cur);if(!c||!chat)return toast("Open a chat first");try{const out=await callConnector(c,{type:"keychat.chat",chat:{id:chat.id,title:chat.title,messages:chat.msgs}}),text=typeof out==="string"?out:(out.text||out.message||JSON.stringify(out));chat.msgs.push({role:"assistant",content:"**"+c.name+"**\n\n"+text,updated:Date.now()});chat.updated=Date.now();app().flush();window.renderAll?.();toast(c.name+" returned a response")}catch(e){toast("Connector failed: "+e.message)}}
function renderSync(){
  const s=P.sync, st=$("#kcSyncStatus"), a=$("#kcAuto");
  if(a) a.checked=!!s.auto;
  const sess=kcSession(), hasKC=!!(sess&&kcUrl());
  const manual=$("#kcSyncManual"), kcBlock=$("#kcSyncKC");
  if(manual) manual.hidden=hasKC;
  if(kcBlock) kcBlock.hidden=!hasKC;
  if(st){
    if(hasKC) st.textContent=s.lastSync?"Synced with your KC account · "+new Date(s.lastSync).toLocaleString():"Signed in as "+sess.email+". Tap Sync now.";
    else st.textContent=s.lastVerified?"Connected · last live check "+new Date(s.lastVerified).toLocaleString():"Sign in to sync, or use a custom endpoint below.";
  }
}
let stream=null;
async function openCamera(){openPanel("media");const v=$("#kcVideo");try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:true});v.srcObject=stream;await v.play();$("#kcMediaState").textContent="Live camera and microphone active"}catch(e){$("#kcMediaState").textContent="Permission unavailable: "+e.message}}
function stopCamera(){stream?.getTracks().forEach(t=>t.stop());stream=null;const v=$("#kcVideo");if(v)v.srcObject=null}
function captureFrame(){const v=$("#kcVideo");if(!stream||!v.videoWidth)return toast("Start live media first");const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);c.toBlob(blob=>{const input=$("#file");if(!input)return toast("File attachment control unavailable");try{const dt=new DataTransfer();dt.items.add(new File([blob],"live-capture-"+Date.now()+".jpg",{type:"image/jpeg"}));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));toast("Frame attached to this chat")}catch{toast("This browser cannot attach the captured frame")}},"image/jpeg",.88)}
function openPanel(name){$("#kcHub")?.classList.add("show");document.querySelectorAll(".kc-page").forEach(x=>x.classList.toggle("on",x.dataset.kcPage===name));document.querySelectorAll("[data-kc-tab]").forEach(x=>x.classList.toggle("on",x.dataset.kcTab===name));if(name==="artifacts")renderArtifacts();if(name==="connectors")renderConnectors();if(name==="sync")renderSync()}
function mount(){if($("#kcHub"))return;const tools=document.createElement("div");tools.className="kc-premium-tools";tools.innerHTML='<button class="kc-tool" data-open-kc="media">Live media</button><button class="kc-tool" data-open-kc="artifacts">Artifact history</button><button class="kc-tool" data-open-kc="connectors">Tools & connectors</button><button class="kc-tool" data-open-kc="sync">Device sync</button>';const head=$("main header")||$("header");head?.insertAdjacentElement("afterend",tools);
const hub=document.createElement("div");hub.id="kcHub";hub.className="kc-hub";hub.innerHTML=`<div class="kc-shell"><header><b>KC command center</b><button id="kcClose" aria-label="Close">×</button></header><nav><button data-kc-tab="media">Live media</button><button data-kc-tab="artifacts">Artifacts</button><button data-kc-tab="connectors">Connectors</button><button data-kc-tab="sync">Sync</button></nav>
<section class="kc-page" data-kc-page="media"><h2>Live media</h2><p id="kcMediaState">Camera is off. Nothing is uploaded until you attach and send a frame.</p><video id="kcVideo" playsinline muted></video><div class="kc-actions"><button id="kcStartMedia">Start camera + mic</button><button id="kcCapture">Capture frame</button><button id="kcStopMedia">Stop</button></div></section>
<section class="kc-page" data-kc-page="artifacts"><h2>Artifact version history</h2><p>Generated HTML is versioned on this device and can be opened or exported.</p><div id="kcArtifactList"></div></section>
<section class="kc-page" data-kc-page="connectors"><h2>Tools & connectors</h2><p>HTTPS webhooks stay off until a live test succeeds. Tokens remain on this device.</p><button id="kcAddConnector">Add webhook connector</button><div id="kcConnectorList"></div></section>
<section class="kc-page" data-kc-page="sync"><h2>Cross-device sync</h2><p>Your chats, settings and resume sync between all your devices through your KC account. API keys are never uploaded.</p>
<div id="kcSyncKC"><div class="kc-actions"><button id="kcSyncNow">Sync now</button><button id="kcPullKC">Pull from cloud</button><button id="kcPushKC">Push to cloud</button></div></div>
<label class="kc-check"><input id="kcAuto" type="checkbox"> Auto-sync every two minutes while KC is open</label><p id="kcSyncStatus">Not connected</p>
<details id="kcSyncManual"><summary>Advanced: custom endpoint</summary><label>Endpoint URL<input id="kcSyncUrl" type="url" autocomplete="url" placeholder="https://your-endpoint.example/key-chat"></label><label>Bearer token<input id="kcSyncToken" type="password" autocomplete="off" placeholder="Optional"></label><div class="kc-actions"><button id="kcVerifySync">Verify</button><button id="kcPull">Pull & merge</button><button id="kcPush">Push</button></div></details></section></div>`;document.body.appendChild(hub);
tools.onclick=e=>{const b=e.target.closest("[data-open-kc]");if(!b)return;b.dataset.openKc==="media"?openCamera():openPanel(b.dataset.openKc)};
$("#kcClose").onclick=()=>{stopCamera();hub.classList.remove("show")};hub.addEventListener("click",e=>{if(e.target===hub){stopCamera();hub.classList.remove("show")}});
hub.querySelector("nav").onclick=e=>{const b=e.target.closest("[data-kc-tab]");if(b)openPanel(b.dataset.kcTab)};
$("#kcStartMedia").onclick=openCamera;$("#kcStopMedia").onclick=()=>{stopCamera();$("#kcMediaState").textContent="Camera is off"};$("#kcCapture").onclick=captureFrame;
$("#kcAddConnector").onclick=()=>{const name=prompt("Connector name","My webhook");if(!name)return;const url=prompt("HTTPS webhook URL");if(!url)return;if(!/^https:\/\//i.test(url))return toast("Connector URL must use HTTPS");const token=prompt("Bearer token (optional)","")||"";P.connectors.push({id:crypto.randomUUID?.()||String(Date.now()),name:name.trim().slice(0,60),url:url.trim(),token,verified:false});persist();renderConnectors()};
$("#kcConnectorList").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.testCon)testConnector(b.dataset.testCon);if(b.dataset.runCon)runConnector(b.dataset.runCon);if(b.dataset.delCon){P.connectors=P.connectors.filter(x=>x.id!==b.dataset.delCon);persist();renderConnectors()}};
$("#kcArtifactList").onclick=e=>{const b=e.target.closest("button");if(!b)return;const f=b.dataset.openArt||b.dataset.dlArt,a=P.artifacts.find(x=>x.finger===f);if(!a)return;if(b.dataset.openArt)openArtifact(a);else download((a.title.replace(/[^a-z0-9]+/gi,"-")||"artifact").toLowerCase()+"-"+a.finger+".html",a.code,"text/html")};
$("#kcSyncNow").onclick=async()=>{await pullKC();await pushKC()};
$("#kcPullKC").onclick=()=>pullKC();
$("#kcPushKC").onclick=()=>pushKC();
$("#kcSyncUrl").value=P.sync.url||"";$("#kcSyncToken").value=P.sync.token||"";const readCfg=()=>{P.sync.url=$("#kcSyncUrl").value.trim();P.sync.token=$("#kcSyncToken").value;persist()};$("#kcSyncUrl").onchange=readCfg;$("#kcSyncToken").onchange=readCfg;$("#kcAuto").onchange=e=>{P.sync.auto=e.target.checked;persist()};$("#kcVerifySync").onclick=()=>{readCfg();verifySync()};$("#kcPull").onclick=()=>{readCfg();pullSync()};$("#kcPush").onclick=()=>{readCfg();pushSync()};
openPanel("media");hub.classList.remove("show");renderSync();renderConnectors();captureArtifacts();setInterval(captureArtifacts,4000);setInterval(autoSync,120000)}
async function ready(){
 if(!app()?.ready){setTimeout(ready,100);return}
 try{
  const restored=await window.KCVault?.restore();
  if(restored?.premium){
   const saved=restored.premium;
   if(saved.syncToken)P.sync.token=saved.syncToken;
   const secure=new Map((saved.connectors||[]).map(c=>[c.id,c]));
   P.connectors=(P.connectors||[]).map(c=>({...c,token:secure.get(c.id)?.token||c.token||""}));
  }
  if(window.KCVault?.hasPremium(P)){
   const ok=await window.KCVault.migratePremium({syncToken:P.sync?.token||"",connectors:P.connectors||[]});
   if(ok){const clean=structuredClone(P);if(clean.sync)clean.sync.token="";for(const item of clean.connectors||[])item.token="";localStorage.setItem(STORE,JSON.stringify(clean))}
  }
 }catch(e){toast("Credential vault could not unlock: "+e.message)}
 mount();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ready,{once:true});else ready();
})();
;(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s), enc=new TextEncoder();
const x=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&apos;"}[c]));
const clean=s=>String(s??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"");
const u8=v=>v instanceof Uint8Array?v:enc.encode(v), le=(n,l)=>{const a=new Uint8Array(l);for(let i=0;i<l;i++)a[i]=(n>>>8*i)&255;return a}, join=xs=>{const n=xs.reduce((a,b)=>a+b.length,0),o=new Uint8Array(n);let p=0;for(const b of xs){o.set(b,p);p+=b.length}return o};
let crcTable;function crc32(data){if(!crcTable)crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});let c=0xffffffff;for(const b of data)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function zip(entries){let off=0,locals=[],centrals=[];for(const [name,val] of Object.entries(entries)){const n=enc.encode(name),d=u8(val),crc=crc32(d),local=join([le(0x04034b50,4),le(20,2),le(0,2),le(0,2),le(0,2),le(0,2),le(crc,4),le(d.length,4),le(d.length,4),le(n.length,2),le(0,2),n,d]);locals.push(local);centrals.push(join([le(0x02014b50,4),le(20,2),le(20,2),le(0,2),le(0,2),le(0,2),le(0,2),le(crc,4),le(d.length,4),le(d.length,4),le(n.length,2),le(0,2),le(0,2),le(0,2),le(0,2),le(0,4),le(off,4),n]));off+=local.length}const cd=join(centrals);return join([...locals,cd,le(0x06054b50,4),le(0,2),le(0,2),le(centrals.length,2),le(centrals.length,2),le(cd.length,4),le(off,4),le(0,2)])}
function paragraphs(body){return clean(body).split(/\n+/).filter(Boolean).map(p=>'<w:p><w:r><w:t xml:space="preserve">'+x(p)+'</w:t></w:r></w:p>').join("")||'<w:p/>'}
function docx(title,body){return zip({"[Content_Types].xml":'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',"_rels/.rels":'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',"word/document.xml":'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:b/><w:sz w:val="36"/></w:rPr><w:t>'+x(title)+'</w:t></w:r></w:p>'+paragraphs(body)+'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>'})}
function rows(body){const lines=clean(body).split(/\n/).filter(Boolean), cells=lines.map((line,r)=>'<row r="'+(r+1)+'">'+line.split(/\t|,/).map((v,c)=>'<c r="'+String.fromCharCode(65+c)+(r+1)+'" t="inlineStr"><is><t>'+x(v.trim())+'</t></is></c>').join("")+'</row>').join("");return cells||'<row r="1"><c r="A1" t="inlineStr"><is><t>KC</t></is></c></row>'}
function xlsx(title,body){return zip({"[Content_Types].xml":'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',"_rels/.rels":'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',"xl/workbook.xml":'<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+x(title).slice(0,31)+'" sheetId="1" r:id="rId1"/></sheets></workbook>',"xl/_rels/workbook.xml.rels":'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',"xl/worksheets/sheet1.xml":'<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows(body)+'</sheetData></worksheet>'})}
function pptx(title,body){const lines=clean(body).split(/\n+/).filter(Boolean).slice(0,12),ps=lines.map(t=>'<a:p><a:r><a:rPr lang="en-US" sz="2200"/><a:t>'+x(t)+'</a:t></a:r><a:endParaRPr lang="en-US"/></a:p>').join("");return zip({"[Content_Types].xml":'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>',"_rels/.rels":'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>',"ppt/presentation.xml":'<?xml version="1.0"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>',"ppt/_rels/presentation.xml.rels":'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/></Relationships>',"ppt/slides/slide1.xml":'<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="700000" y="500000"/><a:ext cx="10800000" cy="1200000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr sz="3200" b="1"/><a:t>'+x(title)+'</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="800000" y="1900000"/><a:ext cx="10400000" cy="4000000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>'+ps+'</p:txBody></p:sp></p:spTree></p:cSld></p:sld>'})}
function pdf(title,body){const lines=[title,...clean(body).split(/\n/)].slice(0,42),ops=lines.map((t,i)=>'BT /F1 '+(i?12:22)+' Tf 54 '+(760-i*17)+' Td ('+t.replace(/[\\()]/g,"\\$&").replace(/[^\x20-\x7e]/g,"?")+') Tj ET').join("\n"),objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Length '+ops.length+' >>\nstream\n'+ops+'\nendstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];let out='%PDF-1.4\n',offs=[0];for(let i=0;i<objs.length;i++){offs.push(out.length);out+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'}const xo=out.length;out+='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+offs.slice(1).map(n=>String(n).padStart(10,"0")+' 00000 n \n').join("")+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xo+'\n%%EOF';return enc.encode(out)}
function html(title,body){return enc.encode('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+x(title)+'</title><style>body{font:17px system-ui;max-width:850px;margin:60px auto;padding:24px;color:#10202d}h1{font-size:48px}main{white-space:pre-wrap;line-height:1.65}</style></head><body><h1>'+x(title)+'</h1><main>'+x(body)+'</main></body></html>')}
function project(title,body){return zip({"README.md":"# "+title+"\n\nCreated with KC.","index.html":new TextDecoder().decode(html(title,body)),"content.md":body})}
function image(title,body){const c=document.createElement("canvas");c.width=1600;c.height=900;const g=c.getContext("2d"),gr=g.createLinearGradient(0,0,1600,900);gr.addColorStop(0,"#020a14");gr.addColorStop(.55,"#071a25");gr.addColorStop(1,"#06352f");g.fillStyle=gr;g.fillRect(0,0,1600,900);g.strokeStyle="#41f1ce";g.lineWidth=3;g.strokeRect(90,90,1420,720);g.fillStyle="#fff";g.font="700 76px system-ui";g.fillText(title.slice(0,30),140,250);g.fillStyle="#b8cbd8";g.font="34px system-ui";wrap(g,body,140,350,1280,52,8);return new Promise(res=>c.toBlob(async b=>res(new Uint8Array(await b.arrayBuffer())),"image/png"))}
function wrap(g,t,x0,y,w,lh,max){let line="",n=0;for(const word of clean(t).split(/\s+/)){const test=line+word+" ";if(g.measureText(test).width>w){g.fillText(line,x0,y+n++*lh);line=word+" ";if(n>=max)return}else line=test}if(n<max)g.fillText(line,x0,y+n*lh)}
const TYPES={docx:{label:"Word document",ext:"docx",mime:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",build:docx},pdf:{label:"PDF",ext:"pdf",mime:"application/pdf",build:pdf},pptx:{label:"Presentation",ext:"pptx",mime:"application/vnd.openxmlformats-officedocument.presentationml.presentation",build:pptx},xlsx:{label:"Spreadsheet",ext:"xlsx",mime:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",build:xlsx},html:{label:"Website",ext:"html",mime:"text/html",build:html},zip:{label:"Code project",ext:"zip",mime:"application/zip",build:project},png:{label:"Image",ext:"png",mime:"image/png",build:image}};
let type="docx";
function slug(s){return(s||"key-chat-file").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"").toLowerCase()||"key-chat-file"}
async function build(t=type,title=$("#kcFileTitle")?.value||"Untitled",body=$("#kcFileBody")?.value||""){return await TYPES[t].build(title,body)}
async function exportFile(){
  const button=$("#kcExportFile"), status=$("#kcExportState");
  if(button.disabled)return;
  button.disabled=true; status.textContent="Preparing…";
  try{
    const selected=type,title=$("#kcFileTitle").value.trim()||"Untitled",body=$("#kcFileBody").value,o=TYPES[selected];
    if(selected==="pdf" && (/[^\\x20-\\x7e\\r\\n]/.test(title+"\\n"+body) || body.split(/\\n/).length>41 || [title,...body.split(/\\n/)].some(line=>line.length>85)))
      throw Error("Basic PDF export cannot safely fit this text. Try Word instead.");
    if(selected==="pptx" && body.split(/\\n+/).filter(Boolean).length>12)
      throw Error("Single-slide export supports up to 12 lines. Shorten the text or export to Word.");
    const data=await build(selected,title,body);
    if(!data?.length)throw Error("No file data was generated");
    const url=URL.createObjectURL(new Blob([data],{type:o.mime})), a=document.createElement("a");
    a.href=url;a.download=slug(title)+"."+o.ext;document.body.append(a);
    try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
    status.textContent="Download requested";
  }catch(e){status.textContent=e.message||"Export failed";console.error("KC export",e)}
  finally{button.disabled=false}
}
function preview(){const title=$("#kcFileTitle")?.value||"Untitled",body=$("#kcFileBody")?.value||"Start writing…";$("#kcPaper").innerHTML='<span>'+x(TYPES[type].label)+'</span><h1>'+x(title)+'</h1><div>'+x(body).replace(/\n/g,"<br>")+'</div>'}
function mount(){if($("#kcCreateHub"))return;const tools=$(".kc-premium-tools");if(!tools){setTimeout(mount,100);return}{const b=document.createElement("button");b.className="kc-tool kc-create-launch";b.dataset.openCreate="1";b.innerHTML='<i>✦</i> Create';tools.prepend(b);b.onclick=()=>open()}
const hub=document.createElement("div");hub.id="kcCreateHub";hub.className="kc-create-hub";hub.innerHTML='<div class="kc-create-shell"><header><div><small>KEY CHAT STUDIO</small><b>Create a file</b></div><button id="kcCreateClose" aria-label="Close">×</button></header><div class="kc-create-grid"><aside><p>Choose output</p><div id="kcTypeList">'+Object.entries(TYPES).map(([k,v])=>'<button data-type="'+k+'"><i>'+({docx:"W",pdf:"P",pptx:"S",xlsx:"X",html:"⌘",zip:"{}",png:"◇"}[k])+'</i><span>'+v.label+'<small>.'+v.ext+'</small></span></button>').join("")+'</div></aside><main><div class="kc-create-fields"><input id="kcFileTitle" value="Untitled project" aria-label="File title"><textarea id="kcFileBody" aria-label="File content" placeholder="Write or paste your content here…">Created with KC.\n\nEdit this content, preview it, then export a genuine file.</textarea></div><div class="kc-create-preview"><div class="kc-preview-bar"><span>LIVE PREVIEW</span><em id="kcExportState">Ready</em></div><article id="kcPaper"></article></div></main></div><footer><span>Stored on this device until you export.</span><button id="kcExportFile">Create & download</button></footer></div>';document.body.appendChild(hub);
$("#kcCreateClose").onclick=()=>hub.classList.remove("show");hub.onclick=e=>{if(e.target===hub)hub.classList.remove("show")};$("#kcTypeList").onclick=e=>{const b=e.target.closest("[data-type]");if(!b)return;type=b.dataset.type;document.querySelectorAll("#kcTypeList button").forEach(x=>x.classList.toggle("on",x===b));preview()};$("#kcFileTitle").oninput=preview;$("#kcFileBody").oninput=preview;$("#kcExportFile").onclick=exportFile;$("#kcTypeList button").classList.add("on");preview()}
function open(){$("#kcCreateHub").classList.add("show");preview()}
window.KeyChatCreate={build,types:Object.keys(TYPES),open};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount()
})();