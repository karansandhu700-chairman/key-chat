/* Key Chat Platinum Native: additions use the original app's state and router. */
(()=>{
"use strict";
const q=(x,r=document)=>r.querySelector(x);
const mk=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e};
const btn=(t,fn)=>{const e=mk("button","",t);e.type="button";e.onclick=fn;return e};
const go=(path)=>location.assign(path);
const close=()=>{try{closeSide()}catch(_){}};
function openSettingsPage(page){close();renderSettings();openSheet("#settings");window.kcSettingsGo?.(page);}
function openHub(tab){const b=q(`[data-open-kc="${tab}"]`);if(b)b.click();else toast("This feature is not available in this view.");}
const catalog=[
 ["✎","Writing","Draft, revise and polish text.","kc-v28-writing"],
 ["⌘","Code","Review, debug and explain code.","kc-v28-coding"],
 ["▥","Data analyst","Analyze data and check calculations.","kc-v28-analysis"],
 ["◎","Research planner","Organize questions and evaluate evidence.","kc-v28-research"],
];
const definition={
 "kc-v28-writing":"Match the user's requested audience and tone. Preserve facts and identify missing details.",
 "kc-v28-coding":"Explain causes, propose minimal safe fixes and tests. Never claim execution without evidence.",
 "kc-v28-analysis":"Verify calculations, explain assumptions and recommend reproducible analysis.",
 "kc-v28-research":"Distinguish facts, assumptions and open questions. Cite only retrieved sources."
};
const apps=[
 ["↗","GitHub","Existing Workspace repository settings; separate permission required.",()=>{q("#agentBtn").click()}],
 ["⇄","Webhook connectors","Configure and test HTTPS webhooks.",()=>openHub("connectors")],
 ["☁","Sync","Configure a compatible sync endpoint.",()=>openHub("sync")],
 ["▧","Artifacts","Review local HTML version history.",()=>openHub("artifacts")],
 ["◉","Live media","Open media workspace.",()=>openHub("media")],
 ["⚙","AI providers","Configure model credentials and relay.",()=>openSettingsPage("providers")]
];
const panel=mk("div","sheet");panel.id="kcNativeDiscover";
const card=mk("div","card"),head=mk("div","hd"),title=mk("b","","Discover");
const x=btn("×",()=>panel.classList.remove("show"));x.className="iconbtn";x.setAttribute("aria-label","Close discovery");
head.append(title,x);const body=mk("div","bd"), search=mk("input");search.type="search";search.placeholder="Search skills and connections";search.setAttribute("aria-label","Search skills and connections");
const tabs=mk("div","seg"),rows=mk("div","kc-native-directory"),note=mk("p","hint","Skills enhance instructions; they do not grant access to external services. Connections require separate configuration.");
const importBtn=btn("Manage imported skills",()=>{panel.classList.remove("show");openSettingsPage("plugins")});importBtn.className="kc-native-action";
let tab="Featured";
function row(icon,name,desc,action,fn){
 const b=btn("",fn),mark=mk("span","mark",icon),info=mk("span");info.append(mk("b","",name),mk("small","",desc));b.append(mark,info,mk("span","",action));return b;
}
function render(){
 const query=search.value.trim().toLowerCase(), match=(name,desc)=>`${name} ${desc}`.toLowerCase().includes(query);
 for(const t of tabs.children)t.setAttribute("aria-pressed",String(t.textContent===tab));rows.replaceChildren();
 const list=plugs();
 if(tab==="Featured"||tab==="Skills"){
  for(const [icon,name,desc,id] of catalog){
   if(!match(name,desc))continue;
   const p=list.find(x=>x.id===id);
   rows.append(row(icon,name,desc,p?.on?"✓":"+",()=>{
    const e=plugs().find(x=>x.id===id);
    if(e)e.on=!e.on;else plugs().push({id,pkg:id,name,on:true,files:{[id+"/SKILL.md"]:definition[id]}});
    save();window.__chief?.render?.();render();
   }));
  }
 }
 if(tab==="Installed"){
  for(const p of list){if(match(p.name,p.pkg||""))rows.append(row("◇",p.name||p.pkg,"Imported instruction skill",p.on?"Enabled":"Off",()=>{p.on=!p.on;save();window.__chief?.render?.();render()}));}
 }
 if(tab==="Featured"||tab==="Connections"){
  for(const [icon,name,desc,fn] of apps)if(match(name,desc))rows.append(row(icon,name,desc,"›",()=>{panel.classList.remove("show");fn()}));
 }
 if(!rows.children.length)rows.append(mk("p","hint","No matching items."));
}
for(const name of ["Featured","Installed","Skills","Connections"])tabs.append(btn(name,()=>{tab=name;render()}));
search.oninput=render;body.append(search,tabs,note,rows,importBtn);card.append(head,body);panel.append(card);document.body.append(panel);
panel.onclick=e=>{if(e.target===panel)panel.classList.remove("show")};
function discover(){close();tab="Featured";search.value="";render();panel.classList.add("show")}
const settings=q("#quickSettings");if(settings)settings.onclick=()=>{close();q("#openSettings").click()}
const attach=q("#attachBtn");
if(attach)attach.onclick=()=>popMenu([
 {label:"Photos & files",sub:"Images, documents and source files",fn:()=>q("#file").click()},
 {label:"Web search",sub:"Search-enabled chat provider",on:searchOn,fn:()=>setToggle("search",!searchOn)},
 {label:"Create image",sub:"Uses your configured image provider",on:imageOn,fn:()=>setToggle("image",!imageOn)},
 {label:"Create a file",sub:"Make a document, presentation, spreadsheet or project",fn:()=>q("[data-open-create]")?.click()},
 {label:"Workspace",sub:"Plan, build and manage a project",fn:()=>q("#agentBtn").click()}
]);
const camera=mk("input");camera.type="file";camera.accept="image/*";camera.setAttribute("capture","environment");camera.hidden=true;document.body.append(camera);camera.onchange=()=>{addFiles([...camera.files]);camera.value=""};
// Test up to three configured chat-capable models, using the same provider functions and stats as chat.
const section=mk("section");section.id="kcNativeHealth";
section.append(mk("b","","Measured model health"),mk("p","","Run a short live request for up to 3 configured chat models. Tests may consume API credits. Counts above show configuration, not live availability."));
const actions=mk("div","kc-health-actions"),out=mk("output");out.setAttribute("aria-live","polite");
let controller=null;
const test=btn("Test 3 models",async()=>{
 if(controller)return;
 const tested=S.chain.filter(e=>e.on&&configured(e.p)&&!NONCHAT.test(e.m)).filter((e,i,a)=>a.findIndex(x=>x.p===e.p&&x.m===e.m)===i).slice(0,3);
 if(!tested.length){out.textContent="No configured chat models.";return}
 controller=new AbortController();test.disabled=true;stop.disabled=false;out.textContent="";
 for(const e of tested){
  if(controller.signal.aborted)break;
  const a=new AbortController(), cancel=()=>a.abort(), t=performance.now();
  controller.signal.addEventListener("abort",cancel,{once:true});const timeout=setTimeout(cancel,15000);
  const state=st(e.p,e.m);
  try{
   const res=await fetch(endpoint(e.p,"/chat/completions"),{method:"POST",headers:authHeaders(e.p),body:JSON.stringify({model:e.m,messages:[{role:"user",content:"Reply OK."}],stream:false,max_tokens:12}),signal:a.signal});
   if(!res.ok){const err=new Error("HTTP "+res.status);err.status=res.status;throw err}
   const result=await res.json();if(!result.choices?.[0]?.message?.content?.trim())throw Error("Empty or invalid response");
   const ms=Math.round(performance.now()-t);state.ok++;state.lat=state.lat?Math.round(state.lat*.7+ms*.3):ms;state.last="ok";state.cool=0;
   out.textContent+=`${e.m}: success · ${ms} ms\n`;
  }catch(err){
   if(controller.signal.aborted)break;
   state.fail++;state.last=err.name==="AbortError"?"timeout":err.message;state.cool=Date.now()+COOLDOWN_MS;
   out.textContent+=`${e.m}: ${state.last}\n`;
  }finally{clearTimeout(timeout);controller.signal.removeEventListener("abort",cancel)}
 }
 if(controller.signal.aborted)out.textContent+="Stopped.\n";
 controller=null;test.disabled=false;stop.disabled=true;save();renderRouting();
});
const stop=btn("Stop",()=>controller?.abort());stop.disabled=true;
actions.append(test,stop,btn("Research model settings",()=>go("kc-intelligence.html")));section.append(actions,out);
q("#routeSummary")?.after(section);
// Opt-in memory-only credentials for the original chat/relay and coding GitHub token.
const security=q('#settings [data-page="security"]');
if(security){
 const wrap=mk("section","kc-v28-section"), label=mk("label"), check=mk("input");check.type="checkbox";check.id="kcSessionCredentials";
 label.append(check,document.createTextNode(" Keep chat credentials only for this session"));
 const detail=mk("p","","When enabled, chat provider keys, relay tokens and Workspace GitHub tokens are omitted from future saves. You must re-enter them after reloading. This does not encrypt existing data or change connector storage.");
 check.onchange=async()=>{if(check.checked&&!confirm("Stop saving chat provider, relay and Workspace GitHub credentials? You will need to enter them again after reloading.")){check.checked=false;return}S.sessionCredentials=check.checked;await flush();};
 const refresh=()=>{check.checked=!!S.sessionCredentials};new MutationObserver(refresh).observe(q("#settings"),{attributes:true,attributeFilter:["data-page","class"]});
 wrap.append(label,detail);security.append(wrap);
}
// Keep workspace themes aligned with the selected main background without reading chat data.
const theme=()=>{try{localStorage.setItem("kc-native-workspace-theme",document.documentElement.hasAttribute("data-light")?"light":"dark")}catch(_){}};
theme();new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:["data-light","data-bg"]});
})();

/* KEY CHAT Skills & Resources Centre: catalogue references only; never executes imported content. */
(()=>{"use strict";
 const nav=document.querySelector(".snav");if(!nav||document.getElementById("kcSkillsNav"))return;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 const button=(text,cls,fn)=>{const b=make("button",cls,text);b.type="button";b.addEventListener("click",fn);return b};
 const sheet=make("section","sheet");sheet.id="kcResourceCentre";sheet.setAttribute("role","dialog");sheet.setAttribute("aria-modal","true");sheet.setAttribute("aria-labelledby","kcResourceTitle");
 const card=make("div","card kc-resource-card"),header=make("div","hd"),heading=make("h2","", "Skills & Resources");
 heading.id="kcResourceTitle";const close=button("×","iconbtn",()=>sheet.classList.remove("show"));close.setAttribute("aria-label","Close Skills & Resources");
 header.append(heading,close);
 const body=make("div","bd"),intro=make("p","hint","Every skill, tool and link Key Chat holds: its own skill library, the skills.sh listing and the lists you chose. Add to Key Chat puts a skill\u2019s instructions into your chats (text only, nothing is run), and the licence is shown first. Install counts are popularity, not safety; \u201cno audit result\u201d means nobody has checked.");
 const search=make("input","field");search.type="search";search.placeholder="Search skills, tools and resources";search.setAttribute("aria-label","Search skills and resources");
 const controls=make("div","kc-resource-controls"),category=make("select","field");category.setAttribute("aria-label","Filter by category");
 const order=make("select","field");order.setAttribute("aria-label","Order results");
 for(const [v,t] of [["installs","Most installed"],["trending","Trending"],["name","Name"]]){const o=make("option","",t);o.value=v;order.append(o)}
 const all=make("option","", "All categories");all.value="";category.append(all);
 const tabs=make("div","seg"),list=make("div","kc-resource-list"),status=make("p","hint","Loading the local catalogue…");
 const savedKey="keychat.skills-resource-centre.v1";let items=[],mode="All";
 const packs=new Map();
 /* The FMHY link directory is big and is a list of other people's websites, so
    it is fetched only when asked for and deliberately not precached: links are
    of no use offline. */
 let linksLoaded=false;
 async function loadLinks(){
  if(linksLoaded)return;
  status.textContent="Loading the link directory\u2026";
  try{
   const r=await fetch(new URL("skills/directory.json",document.baseURI),{cache:"no-store"});
   if(!r.ok)throw new Error("Link directory unavailable ("+r.status+")");
   const d=await r.json();
   if(d.schemaVersion!==1||!Array.isArray(d.items))throw new Error("Link directory format is invalid");
   /* the 48 lists Karan chose (awesome.json): names and links, descriptions only where the list's licence allows */
   try{const ar=await fetch(new URL("skills/awesome.json",document.baseURI));if(ar.ok){const ad=await ar.json();if(ad.schemaVersion===1&&Array.isArray(ad.items)){
    for(const it of ad.items){const L=ad.lists?.[it.source]||{};it.directory="https://github.com/"+it.source;it.risk="review-required";if(!it.summary)it.summary=(it.section?it.section+" \u00b7 ":"")+"Listed in "+it.source+(L.licence?"":" (no licence file: name and link only)")+".";d.items.push(it)}}}}catch(_){}
   const have=new Set(items.map(x=>x.id));
   for(const it of d.items)if(!have.has(it.id)&&safeUrl(it.repository)){items.push(it);have.add(it.id)}
   const cats=new Set([...category.options].map(o=>o.value));
   for(const c of [...new Set(d.items.map(x=>x.category).filter(Boolean))].sort())
    if(!cats.has(c)){const o=make("option","",c);o.value=c;category.append(o)}
   for(const L of readLists()) addListItems(L.items||[]);
   linksLoaded=true;
  }catch(err){status.textContent=err.message;}
 }
 const installed=()=>{try{return (window.__keychat?.S?.plugins)||[]}catch(_){return []}};
 const isInstalled=id=>installed().some(p=>p.id===id);
 async function install(pk){
  const S=window.__keychat?.S;
  if(!S)return "Key Chat is still starting. Try again in a moment.";
  S.plugins=S.plugins||[];
  if(S.plugins.some(p=>p.id===pk.id))return null;
  S.plugins.push({id:pk.id,pkg:pk.pkg,name:pk.name,files:Object.assign({},pk.files),on:true});
  try{await window.__keychat.flush()}catch(_){}
  return null;
 }
 /* Any skill listed on skills.sh can be added: its SKILL.md is read from the skill's own GitHub
    repository (raw.githubusercontent.com) at the moment the user adds it, and kept on this phone. */
 const RAW="https://raw.githubusercontent.com/";
 async function getText(u){try{const r=await fetch(u,{cache:"no-store"});return r.ok?await r.text():null}catch(_){return null}}
 async function fetchSkill(path){
  const [owner,repo,skill]=path.split("/"), base=RAW+owner+"/"+repo+"/HEAD/";
  const tries=["skills/"+skill+"/SKILL.md",skill+"/SKILL.md",".claude/skills/"+skill+"/SKILL.md","plugin/skills/"+skill+"/SKILL.md","plugins/"+skill+"/SKILL.md","SKILL.md"];
  let text=null,where=null;
  for(const t of tries){ text=await getText(base+t); if(text&&/^---[\s\S]*?name:/m.test(text)){ if(t!=="SKILL.md"||repo===skill||text.includes("name: "+skill)){where=t;break} } text=null; }
  if(!text){ /* last try: ask GitHub for the repository's file list (60 lookups an hour without an account) */
   try{const r=await fetch("https://api.github.com/repos/"+owner+"/"+repo+"/git/trees/HEAD?recursive=1");if(r.ok){const j=await r.json();
    const hit=(j.tree||[]).map(x=>x.path).find(x=>x.endsWith("/"+skill+"/SKILL.md"))||(j.tree||[]).map(x=>x.path).find(x=>/(^|\/)SKILL\.md$/.test(x)&&x.toLowerCase().includes(skill.toLowerCase()));
    if(hit){text=await getText(base+hit);where=hit}}}catch(_){}
  }
  if(!text) return {error:"Could not find "+skill+"'s instructions in "+owner+"/"+repo+". Open its source to check."};
  let lic=null; for(const f of ["LICENSE","LICENSE.md","LICENSE.txt","license"]){ const t=await getText(base+f); if(t){ lic=t.split("\n").map(x=>x.trim()).filter(Boolean)[0].slice(0,60); break; } }
  return {text,where,licence:lic};
 }
 async function addFromSkillsSh(item){
  const got=await fetchSkill(item.shPath); if(got.error) return got.error;
  const lic=got.licence?got.licence:"No licence file found: for your own use only";
  if(!confirm("Add "+item.name+" to Key Chat?\n\nFetched from github.com/"+item.shPath.split("/").slice(0,2).join("/")+" ("+got.where+").\nLicence: "+lic+"\n\nIts instructions will be sent with your messages when they fit. Text only, no code is run."))return null;
  return install({id:item.id,pkg:item.name,name:item.name,files:{[item.name+"/SKILL.md"]:got.text},licence:lic});
 }
 /* Texts copied into Key Chat (skills/lib/…) under their own licence, or one exact file on GitHub when the list has no licence. */
 async function addFromLib(item){
  let text=null,where,lic;
  if(item.lib){ text=await getText(new URL(item.lib,document.baseURI).href); where="Key Chat's own copy"; lic=item.licence||"See source"; }
  else if(item.ghFile){ const [o,r,...rest]=item.ghFile.split("/"); text=await getText(RAW+o+"/"+r+"/HEAD/"+rest.join("/")); where="github.com/"+o+"/"+r; lic="No licence file found: for your own use only"; }
  if(!text) return "Could not read "+item.name+". Check your connection and try again.";
  if(!confirm("Add "+item.name+" to Key Chat?\n\nFrom "+where+".\nLicence: "+lic+"\n\nIts instructions will be sent with your messages when they fit. Text only, no code is run."))return null;
  const nm=item.name.replace(/[^\w .-]/g,"").slice(0,60)||"skill";
  return install({id:item.id,pkg:nm,name:item.name,files:{[nm+"/SKILL.md"]:text},licence:lic});
 }
 async function uninstall(id){
  const S=window.__keychat?.S;if(!S||!S.plugins)return;
  S.plugins=S.plugins.filter(p=>p.id!==id);
  try{await window.__keychat.flush()}catch(_){}
 }
 const readSaved=()=>{try{const x=JSON.parse(localStorage.getItem(savedKey)||"[]");return Array.isArray(x)?x.filter(v=>v&&typeof v.id==="string"&&typeof v.name==="string").slice(0,100):[]}catch(_){return[]}};
 const writeSaved=x=>{try{localStorage.setItem(savedKey,JSON.stringify(x.slice(0,100)));return true}catch(_){status.textContent="Could not save locally. Browser storage may be unavailable or full.";return false}};
 const safeUrl=s=>{try{const u=new URL(s);return u.protocol==="https:"?u.href:null}catch(_){return null}};
 function render(){
  const query=search.value.trim().toLowerCase(),cat=category.value,saved=readSaved(),savedIds=new Set(saved.map(x=>x.id));
  list.replaceChildren();
  const filtered=items.filter(x=>(mode==="All"||(mode==="Official"&&x.official===true)||(mode==="Skills"&&x.kind==="skill")||(mode==="Tools"&&x.kind==="software")||(mode==="Links"&&x.kind==="directory")||(mode==="Saved"&&savedIds.has(x.id)))&&(!cat||x.category===cat)&&(!query||[x.name,x.summary,x.category,x.source,x.repository].join(" ").toLowerCase().includes(query)));
  /* The catalogue holds the whole public listing, so rendering every match would
     stall a phone. Show a page of them and say plainly how many were found. */
  const by=order.value;
  filtered.sort((a,b)=>{
   if(by==="name")return a.name.localeCompare(b.name);
   if(by==="trending"){const t=x=>typeof x.trend==="number"?x.trend:-1e9;return t(b)-t(a)}
   return (b.installs||0)-(a.installs||0);
  });
  const CAP=60,shown=filtered.slice(0,CAP);
  status.textContent=(filtered.length>CAP?"Showing "+CAP+" of "+filtered.length:filtered.length+" resources")+" · local catalogue · no automatic downloads";
  if(!filtered.length){list.append(make("p","hint","No matching resources."));return}
  for(const item of shown){
   const article=make("article","kc-resource-item"),top=make("div","kc-resource-top"),name=make("b","",item.name),tag=make("span","kc-resource-tag",item.kind==="skill"?"Skill":item.kind==="directory"?"Directory":"Software");
   top.append(name,tag);const desc=make("p","",item.summary);
   const bits=[item.category,item.source||"Community",item.risk||"review-required"];
   if(typeof item.installs==="number")bits.push(item.installs.toLocaleString()+" installs");
   if(typeof item.trend==="number")bits.push((item.trend>0?"+":"")+item.trend+"% this fortnight");
   /* A missing audit is not a pass. Say "no audit result", never "clean". */
   bits.push(item.audit&&item.audit!=="unknown"?"audit: "+item.audit:"no audit result");
   const meta=make("p","kc-resource-meta",bits.join(" · "));
   if(item.official)tag.after(make("span","kc-resource-tag","Official"));
   const actions=make("div","kc-resource-actions"),repoUrl=safeUrl(item.repository),directoryUrl=safeUrl(item.directory);
   if(repoUrl){const a=make("a","kc-resource-link","Source repository");a.href=repoUrl;a.target="_blank";a.rel="noopener noreferrer";actions.append(a)}
   if(directoryUrl){const a=make("a","kc-resource-link",/skills\.sh/.test(directoryUrl)?"Find on skills.sh":"Open the list");a.href=directoryUrl;a.target="_blank";a.rel="noopener noreferrer";actions.append(a)}
   const savedItem=savedIds.has(item.id);
   const save=button(savedItem?"Remove saved reference":"Save reference","kc-resource-save",()=>{
    const current=readSaved();
    if(savedItem){if(!confirm("Remove this saved reference from this browser?"))return;writeSaved(current.filter(x=>x.id!==item.id));render();return}
    if(current.length>=100){status.textContent="Saved-reference limit reached (100). Remove an item first.";return}
    if(!confirm("Save "+item.name+" as a local reference? This does not install or execute it."))return;
    const metadata={id:item.id,name:item.name,kind:item.kind,category:item.category,summary:item.summary,source:item.source||"",repository:repoUrl||"",savedAt:new Date().toISOString()};
    if(writeSaved([...current,metadata]))render();
   });
   const pk=packs.get(item.id);
   if(pk){
    const have=isInstalled(pk.id);
    const act=button(have?"Remove from Key Chat":"Add to Key Chat","kc-resource-install"+(have?" on":""),async()=>{
     if(have){await uninstall(pk.id);render();return}
     if(!confirm("Add "+pk.name+" to Key Chat?\n\nIts instructions will be sent with your messages so the model follows them. It is text only \u2014 no code is run.\n\nLicence: "+pk.licence))return;
     const err=await install(pk);
     if(err){status.textContent=err;return}
     render();
    });
    act.setAttribute("data-install",pk.id);
    actions.append(act);
    const lic=make("span","kc-resource-meta","Text included under "+pk.licence);
    actions.append(lic);
   }
   if(!pk&&(item.lib||item.ghFile)){
    const have=isInstalled(item.id);
    const act=button(have?"Remove from Key Chat":"Add to Key Chat","kc-resource-install"+(have?" on":""),async()=>{
     if(have){await uninstall(item.id);render();return}
     act.disabled=true;act.textContent="Adding\u2026";
     const err=await addFromLib(item); if(err)status.textContent=err; render();
    });
    act.setAttribute("data-install",item.id);actions.append(act);
    if(item.licence)actions.append(make("span","kc-resource-meta","Text included under "+item.licence));
   }
   if(!pk&&item.shPath){
    const have=isInstalled(item.id);
    const act=button(have?"Remove from Key Chat":"Add to Key Chat","kc-resource-install"+(have?" on":""),async()=>{
     if(have){await uninstall(item.id);render();return}
     act.disabled=true;act.textContent="Fetching from GitHub…";
     const err=await addFromSkillsSh(item);
     if(err)status.textContent=err;
     render();
    });
    act.setAttribute("data-install",item.id);actions.append(act);
   }
   actions.append(save);article.append(top,desc,meta,actions);list.append(article);
  }
  if(filtered.length>CAP)list.append(make("p","hint","Narrow the search to see the rest. "+(filtered.length-CAP)+" more match."));
 }
 for(const name of ["All","Official","Skills","Tools","Links","Saved"])tabs.append(button(name,"kc-resource-tab"+(name===mode?" on":""),async()=>{mode=name;for(const b of tabs.children)b.classList.toggle("on",b.textContent===mode);if(name==="Links")await loadLinks();render()}));
 category.addEventListener("change",render);order.addEventListener("change",render);search.addEventListener("input",render);
 /* Paste any GitHub link: every SKILL.md in it is added to Key Chat (licence shown first). A list with no
    skills (an "awesome" list) has the links in its README added to Links instead, kept on this phone. */
 const ghRow=make("div","kc-gh-row"),ghIn=make("input","field");ghIn.type="url";ghIn.placeholder="Paste a GitHub link to add everything in it";ghIn.setAttribute("aria-label","GitHub link to add");
 const USERLISTS="keychat.user-lists.v1";
 const readLists=()=>{try{return JSON.parse(localStorage.getItem(USERLISTS)||"[]")}catch(_){return []}};
 function addListItems(arr){const have=new Set(items.map(x=>x.id));for(const it of arr)if(!have.has(it.id)&&safeUrl(it.repository)){items.push(it);have.add(it.id)}}
 async function addFromGitHub(link){
  const m=String(link).trim().match(/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(?:tree|blob)\/[^/]+\/?(.*))?\/?$/i);
  if(!m) return "That isn't a GitHub repository link. It should look like github.com/owner/repo.";
  const [,o,r,sub=""]=m; status.textContent="Reading "+o+"/"+r+" from GitHub\u2026";
  let tree;
  try{const t=await fetch("https://api.github.com/repos/"+o+"/"+r+"/git/trees/HEAD?recursive=1");
   if(t.status===403||t.status===429) return "GitHub allows 60 lookups an hour without an account and that's used up. Try again in an hour.";
   if(!t.ok) return "GitHub couldn't find "+o+"/"+r+" (it may be private or misspelt).";
   tree=((await t.json()).tree||[]).map(x=>x.path);}catch(_){return "Couldn't reach GitHub. Check your connection."}
  const base=RAW+o+"/"+r+"/HEAD/";
  let lic=null; const lf=tree.find(x=>/^(licen[cs]e|copying)(\.\w+)?$/i.test(x)); if(lf){const t=await getText(base+lf); if(t) lic=t.split("\n").map(x=>x.trim()).filter(Boolean)[0].slice(0,60);}
  const licTxt=lic||"No licence file found: for your own use only";
  const skills=tree.filter(x=>/(^|\/)SKILL\.md$/i.test(x)&&(!sub||x.startsWith(sub)));
  if(skills.length){
   const take=skills.slice(0,60);
   if(!confirm("Add "+take.length+" skill"+(take.length>1?"s":"")+" from "+o+"/"+r+(skills.length>60?" (the first 60 of "+skills.length+")":"")+"?\n\nLicence: "+licTxt+"\n\nTheir instructions are used in your chats when they fit. Text only, no code is run.")) return null;
   let n=0; for(const pth of take){ status.textContent="Adding "+(n+1)+" of "+take.length+"\u2026"; const text=await getText(base+pth); if(!text) continue;
    const name=(text.match(/^name:\s*(.+)$/m)||[])[1]?.trim().replace(/^["']|["']$/g,"")||pth.split("/").slice(-2,-1)[0]||r;
    const nm=name.replace(/[^\w .-]/g,"").slice(0,60)||"skill";
    const err=await install({id:"gh-"+o+"/"+r+"/"+pth,pkg:nm,name,files:{[nm+"/SKILL.md"]:text},licence:licTxt}); if(!err) n++; }
   return "Added "+n+" skill"+(n===1?"":"s")+" from "+o+"/"+r+". Key Chat uses them when a message fits.";
  }
  const rd=tree.find(x=>/^readme\.md$/i.test(x)); const md=rd?await getText(base+rd):null;
  if(!md) return "No skills or README links found in "+o+"/"+r+".";
  const out=[]; let sec="", seen=new Set();
  for(const line of md.split("\n")){ const h=line.match(/^#{1,4}\s+(.*)/); if(h){sec=h[1].replace(/[\[\]()#*`]/g,"").trim().slice(0,60);continue}
   const k=line.match(/\[([^\]]{2,100})\]\((https:\/\/[^)\s]+)\)/); if(!k||/shields\.io|badge|awesome\.re/.test(k[2])||seen.has(k[2])) continue; seen.add(k[2]);
   out.push({id:"ul-"+o+"/"+r+"-"+out.length,name:k[1].replace(/[`*_]/g,""),kind:"directory",category:o+"/"+r,section:sec,summary:(sec?sec+" \u00b7 ":"")+"From "+o+"/"+r+(lic?"":" (no licence file)"),source:o+"/"+r,repository:k[2],directory:"https://github.com/"+o+"/"+r,risk:"review-required"}); }
  if(!out.length) return "No skills or links found in "+o+"/"+r+".";
  if(!confirm("No skills in "+o+"/"+r+". Add its "+out.length+" links to Links instead?\n\nLicence: "+licTxt)) return null;
  const lists=readLists().filter(x=>x.repo!==o+"/"+r); lists.push({repo:o+"/"+r,items:out.slice(0,3000)});
  try{localStorage.setItem(USERLISTS,JSON.stringify(lists))}catch(_){return "Not enough space on this phone to keep that list."}
  addListItems(out); return "Added "+out.length+" links from "+o+"/"+r+" to Links.";
 }
 const ghBtn=button("Add","kc-resource-install",async()=>{ ghBtn.disabled=true; const msg=await addFromGitHub(ghIn.value); ghBtn.disabled=false; if(msg){ ghIn.value=""; render(); status.textContent=msg; } });
 ghRow.append(ghIn,ghBtn);
 controls.append(category,order);body.append(intro,ghRow,search,tabs,controls,status,list);
 card.append(header,body);sheet.append(card);document.body.append(sheet);
 sheet.addEventListener("click",e=>{if(e.target===sheet)sheet.classList.remove("show")});
 const launch=button("Skills & Resources","navitem");launch.id="kcSkillsNav";launch.addEventListener("click",async()=>{
  sheet.classList.add("show");search.value="";mode="All";for(const b of tabs.children)b.classList.toggle("on",b.textContent===mode);
  if(items.length){render();return}
  try{
   const response=await fetch(new URL("skills/catalog.json",document.baseURI),{cache:"no-store"});
   if(!response.ok)throw new Error("Catalogue unavailable ("+response.status+")");
   const data=await response.json();
   if(data.schemaVersion!==1||!Array.isArray(data.items))throw new Error("Catalogue format is invalid");
   try{
    const pr=await fetch(new URL("skills/packs.json",document.baseURI),{cache:"no-store"});
    if(pr.ok){const pd=await pr.json();if(pd.schemaVersion===1&&Array.isArray(pd.packs))for(const pk of pd.packs)packs.set(pk.id,pk)}
   }catch(_){ /* the catalogue still works without installable packs */ }
   const seen=new Set();items=data.items.filter(x=>x&&typeof x.id==="string"&&!seen.has(x.id)&&typeof x.name==="string"&&typeof x.summary==="string"&&safeUrl(x.repository));items.forEach(x=>seen.add(x.id));
   try{
    const lr=await fetch(new URL("skills/lib-index.json",document.baseURI));
    if(lr.ok){const ld=await lr.json();if(ld.schemaVersion===1&&Array.isArray(ld.items)){const have=new Set(items.map(x=>x.id));for(const x of ld.items)if(!have.has(x.id)&&safeUrl(x.repository))items.push(x)}}
   }catch(_){ /* the catalogue still works without the library */ }
   try{
    const sr=await fetch(new URL("skills/sh-index.json",document.baseURI));
    if(sr.ok){const sd=await sr.json(); if(sd.schemaVersion===1&&Array.isArray(sd.skills)){
     const shOf=x=>(x.directory||"").replace(/^https:\/\/(www\.)?skills\.sh\//,"").replace(/\/$/,"");
     for(const x of items){ const p=shOf(x); if(x.kind==="skill"&&p.split("/").length===3) x.shPath=p; }
     const have=new Set(items.map(shOf));
     sd.skills.forEach((p,i)=>{ if(typeof p!=="string"||p.split("/").length!==3||have.has(p))return; const [o,r,k]=p.split("/");
      items.push({id:"shx-"+p,name:k,kind:"skill",category:"skills.sh",summary:"From "+o+"/"+r+". Add it and Key Chat fetches its instructions from GitHub.",source:o,repository:"https://github.com/"+o+"/"+r,directory:"https://www.skills.sh/"+p,risk:"review-required",shPath:p,rank:i}); });
    }}
   }catch(_){ /* the curated catalogue still works without the full index */ }
   for(const c of [...new Set(items.map(x=>x.category).filter(Boolean))].sort()){const o=make("option","",c);o.value=c;category.append(o)}
   render();
  }catch(err){status.textContent=err.message+"; reconnect or refresh the app to retry.";list.replaceChildren()}
 });
 nav.append(launch);
})();