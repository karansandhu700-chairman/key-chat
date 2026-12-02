/* KEY CHAT Centres: one hub listing every part of the app.
   Each entry either opens a surface that exists today, or states plainly what it
   needs and why. Nothing here is a placeholder: a entry with no working surface
   says so in its own words rather than promising a later release. */
(()=>{"use strict";
 const nav=document.querySelector(".snav");
 if(!nav||document.getElementById("kcCentresNav"))return;

 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 const button=(text,cls,fn)=>{const b=make("button",cls,text);b.type="button";b.addEventListener("click",fn);return b};
 const closeSidebar=()=>{try{closeSide()}catch(_){}};

 /* Openers. Each one is a surface verified to exist in this build. */
 const openSettings=page=>{closeSidebar();try{renderSettings();openSheet("#settings");window.kcSettingsGo?.(page)}catch(_){ }};
 /* A hidden button is not an opener: clicking one does nothing a person can see,
    which would make the tile a silent dead end. Require a visible target. */
 const openKcTab=tab=>{closeSidebar();const b=document.querySelector('[data-open-kc="'+tab+'"]');
  if(!b||!b.offsetParent)return false;b.click();return true};
 const clickNav=id=>{const b=document.getElementById(id);if(b){b.click();return true}return false};

 /* Some surfaces mount a moment after the page loads. Tapping before one is ready
    must not leave the person staring at a button that did nothing, so wait for it
    briefly and only then report failure. */
 const waitFor=(get,ms=3000)=>new Promise(resolve=>{
  const started=Date.now();
  (function poll(){
   const found=get();
   if(found)return resolve(found);
   if(Date.now()-started>ms)return resolve(null);
   setTimeout(poll,100);
  })();
 });

 /* status: "ready" (works now) | "partial" (works, with a stated limit) | "blocked" (not built, with the reason) */
 const CENTRES=[
  {n:"01",name:"AI Model Centre",status:"ready",
   what:"Key Chat's own model runs on this phone: download it once and it answers offline, with no provider and nothing sent anywhere. Cloud providers stay available: 54 of them, with failover.",
   note:"Three sizes, all Apache-2.0: Light (Qwen3.5 0.8B), Coder (MiniCPM5 2B, the strongest small coder) and Max (Qwen3.5 4B, may be too big for iPhone Safari). Turn on local-only mode to use nothing else.",
   action:"Key Chat model",run:async()=>{closeSidebar();const api=await waitFor(()=>window.KeyChatLocalAI?.open);if(!api)return false;return api()},
   extra:{label:"Cloud providers",run:()=>openSettings("providers")}},

  {n:"02",name:"Agent Centre",status:"blocked",
   what:"Specialist agents that pick their own tools and hand work to each other.",
   note:"Not built. The router dispatches tools with a hardcoded if/else, so a fourth tool means a fourth branch. This needs a tool registry first; over-triggering is the failure every similar app hits.",
   action:null},

  {n:"03",name:"Skills & Resources Centre",status:"ready",
   what:"567 skills and tools \u2014 the public skills.sh listing plus curated entries from FMHY and project repositories.",
   note:"The whole catalogue ships inside the app, so searching it sends nothing anywhere. With 3 or more imported skills on, Key Chat picks up to 2 that fit each message, on this phone, plus any you set to Always. Saving stores a bookmark in this browser. It never downloads or runs third-party code.",
   action:"Open",run:()=>clickNav("kcSkillsNav")},

  {n:"04",name:"Developer Studio",status:"partial",
   what:"A code workspace with per-file diffs and a live preview.",
   note:"There is no terminal and no test runner. A browser page cannot start a shell, so building and running code needs a real machine.",
   action:"Open Studio",run:()=>{closeSidebar();location.assign("kc29-studio.html")}},

  {n:"05",name:"File & Document Studio",status:"ready",
   what:"Real PDF, DOCX, XLSX, PPTX, CSV and ZIP files, written byte by byte in your browser.",
   note:"No server and no library downloaded. Non-Latin scripts cannot go in a PDF, so those build a DOCX instead and tell you why. There is no OCR yet.",
   action:"Open file studio",run:async()=>{
    closeSidebar();
    /* The studio publishes its open() before it has built its panel, so waiting on
       the function alone can call it while the element is still missing. */
    const open=await waitFor(()=>document.querySelector("#kcCreateHub")&&window.KeyChatCreate?.open);
    if(!open)return false;
    /* open() also renders a preview, which can throw while the studio is still
       mounting. The file studio is still on screen when it does, so judge success
       by what the person can see, not by whether the call returned cleanly. */
    try{open()}catch(_){}
    return !!document.querySelector("#kcCreateHub.show");
   }},

  {n:"06",name:"Media Studio",status:"partial",
   what:"Image generation, camera capture, microphone input and voice output.",
   note:"Camera, microphone and voice output are in the composer, and typing “create an image of…” generates one. It cannot edit a photo you send it: no provider reachable from a browser offers image editing on a free tier. Video and audio processing are not built.",
   action:null,whereLabel:"Already in the composer"},

  {n:"07",name:"Research Centre",status:"blocked",
   what:"Web search with sources you can check.",
   note:"Not built. A browser page cannot fetch most sites directly — they refuse cross-origin requests — so this needs a search API key, and that key would be yours.",
   action:null},

  {n:"08",name:"Security Centre",status:"partial",
   what:"Keys held in a local vault, and a written permission policy for anything the Skills Centre lists.",
   note:"Your keys stay in this browser and go straight to the provider. There is no audit log and no dependency scanning yet.",
   action:"Open providers",run:()=>openSettings("providers")},

  {n:"09",name:"Automation Centre",status:"blocked",
   what:"Scheduled tasks that run on their own.",
   note:"Not possible here, and saying otherwise would be a lie. A browser page cannot reliably run while it is closed. This needs a server or a native app.",
   action:null},

  {n:"10",name:"Learning Centre",status:"blocked",
   what:"Courses, references and roadmaps.",
   note:"Not built. The Skills & Resources catalogue already links the directories this would draw from.",
   action:null},

  {n:"11",name:"Devices",status:"partial",
   what:"Your own phone, tablet and computer linked straight to each other. Send text, files, a whole chat or your provider keys between them, with no sync server and no account.",
   note:"Both devices must be on the same Wi-Fi, with Key Chat open on each. That is the price of having nothing in the middle: Key Chat uses no STUN or TURN server, so a link forms over your own network and no third party ever learns your devices talk. Linking means copying one code across and one back. Nothing crosses a link until you turn it on for that device, and API keys stay off until you say so.",
   action:"Open Devices",run:async()=>{const api=await waitFor(()=>window.KeyChatDevicesUI?.open);if(!api)return false;return api()}}
 ];

 const LABEL={ready:"Ready",partial:"Partly built",blocked:"Not built"};

 const sheet=make("section","sheet");sheet.id="kcCentres";
 sheet.setAttribute("role","dialog");sheet.setAttribute("aria-modal","true");sheet.setAttribute("aria-labelledby","kcCentresTitle");
 const card=make("div","card kc-centres-card"),header=make("div","hd"),heading=make("h2","","Centres");
 heading.id="kcCentresTitle";
 const close=button("×","iconbtn",()=>sheet.classList.remove("show"));
 close.setAttribute("aria-label","Close Centres");
 header.append(heading,close);

 const body=make("div","bd");
 const intro=make("p","hint","Every part of Key Chat, and the honest state of each. Where something is not built, the reason is stated instead of a release date.");
 const summary=make("p","hint kc-centres-summary","");
 const list=make("div","kc-centres-list");

 /* Local-only switch. The guard in local-only.js does the enforcing; this is
    just the control, put where the state of the app is being reported. */
 const lo=make("div","kc-localonly");
 const loLabel=make("label","kc-localonly-row");
 const loBox=make("input");loBox.type="checkbox";loBox.id="kcLocalOnly";
 const loText=make("span","");
 loText.append(make("b","","Local-only mode"));
 const loWhy=make("small","","Refuse every request that leaves this device. Cloud providers stop working while it is on.");
 loText.append(loWhy);
 loLabel.append(loBox,loText);
 const loState=make("p","hint kc-localonly-state","");
 function paintLocalOnly(){
  const api=window.KeyChatLocalOnly;
  if(!api){loState.textContent="The local-only guard did not load, so this switch would not be enforced.";loBox.disabled=true;return}
  loBox.checked=api.enabled;
  const n=api.blocked.length;
  loState.textContent=api.enabled
   ? ("On. Nothing may leave this device"+(n?" \u2014 "+n+" request"+(n===1?"":"s")+" refused so far.":"."))
   : "Off. Providers you have configured can be reached.";
 }
 loBox.addEventListener("change",()=>{window.KeyChatLocalOnly?.set(loBox.checked);paintLocalOnly()});
 window.addEventListener("keychat-local-only",paintLocalOnly);
 lo.append(loLabel,loState);

 let ready=0,partial=0,blocked=0;
 for(const c of CENTRES){
  if(c.status==="ready")ready++;else if(c.status==="partial")partial++;else blocked++;

  const item=make("article","kc-centre kc-centre-"+c.status);
  item.setAttribute("data-centre",c.n);
  const top=make("div","kc-centre-top");
  const num=make("span","kc-centre-num",c.n);
  const name=make("b","",c.name);
  const tag=make("span","kc-centre-tag",LABEL[c.status]);
  top.append(num,name,tag);

  const what=make("p","kc-centre-what",c.what);
  const note=make("p","kc-centre-note",c.note);
  const actions=make("div","kc-centre-actions");

  if(c.action){
   const go=button(c.action,"kc-centre-go",async()=>{
    go.disabled=true;
    try{
     const ok=await c.run();
     if(ok===false){note.textContent="That part of the app is not available from this view. Open Key Chat's main screen and try again.";return}
     sheet.classList.remove("show");
    }finally{go.disabled=false}
   });
   go.setAttribute("data-centre-open",c.n);
   actions.append(go);
   if(c.extra){
    const second=button(c.extra.label,"kc-centre-go kc-centre-go2",async()=>{
     const ok=await c.extra.run();
     if(ok===false){note.textContent="That part of the app is not available from this view.";return}
     sheet.classList.remove("show");
    });
    actions.append(second);
   }
  }else{
   const why=make("span","kc-centre-blocked",c.whereLabel||"Nothing to open yet");
   actions.append(why);
  }

  item.append(top,what,note,actions);
  list.append(item);
 }

 summary.textContent=ready+" ready · "+partial+" partly built · "+blocked+" not built";

 body.append(intro,lo,summary,list);
 card.append(header,body);
 sheet.append(card);
 document.body.append(sheet);
 sheet.addEventListener("click",e=>{if(e.target===sheet)sheet.classList.remove("show")});
 sheet.addEventListener("keydown",e=>{if(e.key==="Escape")sheet.classList.remove("show")});

 paintLocalOnly();

 const launch=button("Centres","navitem");
 launch.id="kcCentresNav";
 launch.addEventListener("click",()=>{paintLocalOnly();sheet.classList.add("show");close.focus()});
 nav.append(launch);
})();
