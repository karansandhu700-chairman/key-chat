/* KEY CHAT model: Key Chat's own model, running on this phone.
   The weights (Qwen3-0.6B, Apache-2.0, by the Qwen team) and the WebGPU runtime
   (WebLLM, Apache-2.0, by MLC) are served from Key Chat's own site. After the
   one-time download the model runs offline and no conversation leaves the phone.
   It answers at a same-origin address, so the normal router can use it like any
   other model, and local-only mode never blocks it. */
(()=>{
"use strict";
if(window.kcPhone) return;
const VENDOR=new URL("vendor/",document.baseURI).href;
const API=new URL("__phone/v1/",document.baseURI).href;
const MODEL_ID="keychat";
const FLAG="kc-phone-model-v2", PICK="kc-phone-size", TRYING="kc-phone-trying";
/* Sizes, downloads and memory from huggingface.co/mlc-ai and WebLLM 0.2.89, checked 2026-12-01. All Apache-2.0.
   Coding scores are the makers' own (LiveCodeBench v6): MiniCPM5-2B 69.1, Qwen3.5-4B 55.8. */
const SIZES={
 "Light":{label:"0.8B",mb:447,mem:1.6,hf:"Qwen3.5-0.8B-q4f16_1-MLC",by:"Qwen3.5 0.8B by the Qwen team",note:"Fastest and lightest. Quick questions and short answers."},
 "Coder":{label:"2B",mb:1426,mem:1.6,hf:"MiniCPM5-2B-q4f16_1-MLC",by:"MiniCPM5 2B by OpenBMB",note:"Recommended. The strongest coder that fits a phone: its makers report it beats Qwen3.5-4B at coding with less than half the memory."},
 "Max":{label:"4B",mb:2390,mem:3.9,hf:"Qwen3.5-4B-q4f16_1-MLC",by:"Qwen3.5 4B by the Qwen team",note:"Strongest all-rounder and better at multi-step tasks. Needs about 3.9 GB of memory, above what iPhone Safari is reported to allow a page (about 1.5–1.9 GB), so it may close on iPhone. Try it on Android or iPad."}};
/* iPhone Safari gives a web page far less memory than the phone has (about 1.5–1.9 GB, WebKit bugs 268816/324370)
   and reloads the page mid-answer when a model is too big (reported for a 1B model on iPhone 11 Pro, Safari 26.5).
   So iPhones and iPads start on Light with a shorter memory window, and step down by themselves after a crash. */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const DEF=IOS?"Light":"Coder", DOWN={Max:"Coder",Coder:"Light"};
const sizeOf=()=>{try{const v=localStorage.getItem(PICK);return SIZES[v]?v:DEF}catch(_){return DEF}};
let SIZE=sizeOf();
/* Model files are downloaded from Key Chat's own GitHub Releases (tag model-<name>), copied there by
   .github/workflows/model-mirror.yml. If the phone's browser refuses GitHub's download links, the same
   files come from huggingface.co/mlc-ai instead. The engine asks for a same-origin address and the
   fetch wrapper below picks the source; IndexedDB storage is used so every request passes through it. */
const REPO="karansandhu700-chairman/key-chat";
const MODELS=new URL("__models/",document.baseURI).href;
const ghUrl=(hf,f)=>`https://github.com/${REPO}/releases/download/model-${hf}/${f}`;
const hfUrl=(hf,f)=>`https://huggingface.co/mlc-ai/${hf}/resolve/main/${f}`;
let viaHF=(()=>{try{return localStorage.getItem("kc-models-via")==="hf"}catch(_){return false}})();
const cfg=sz=>({cacheBackend:"indexeddb",model_list:[{
  model:MODELS+SIZES[sz].hf+"/resolve/main/",
  model_id:MODEL_ID+"-"+sz,
  model_lib:VENDOR+"llm/"+SIZES[sz].hf.replace("-MLC","")+"_cs1k-webgpu.wasm",
  required_features:["shader-f16"],
  overrides:{context_window_size:IOS?2048:4096}}]});
let appConfig=cfg(SIZE);
/* a page reload in the middle of loading means the phone ran out of memory for that size */
let crashed=null; try{ crashed=localStorage.getItem(TRYING); localStorage.removeItem(TRYING); if(crashed&&DOWN[crashed]&&SIZE===crashed){ SIZE=DOWN[crashed]; appConfig=cfg(SIZE); localStorage.setItem(PICK,SIZE); } }catch(_){}

const listeners=new Set();
const state={ready:(()=>{try{return localStorage.getItem(FLAG)===SIZE}catch(_){return false}})(),loading:false,pct:0,text:"",error:crashed?(crashed!==SIZE?`Key Chat closed while the ${crashed} model was running, which means this phone ran out of memory for it. Switched to ${SIZE} (${SIZES[SIZE].label}); tap Download to get it.`:`Key Chat closed while the ${crashed} model was running, which usually means this phone ran out of memory. Close other apps and try again.`):"",busy:false};
const emit=()=>listeners.forEach(f=>{try{f(state)}catch(_){}});
let lib=null, engP=null;
const W=()=>lib||(lib=import(VENDOR+"webllm/web-llm.js"));

function load(){
  if(engP) return engP;
  state.loading=true; state.error=""; viaHF=false; state.source=""; emit();
  engP=(async()=>{
    if(!("gpu" in navigator)) throw new Error("this browser has no WebGPU. On iPhone it needs iOS 26 or later");
    const ad=await navigator.gpu.requestAdapter();
    if(!ad) throw new Error("WebGPU is switched off in this browser. On iPhone: Settings › Apps › Safari › Advanced › Feature Flags › WebGPU on");
    if(!ad.features.has("shader-f16")) throw new Error("this browser's WebGPU can't do 16-bit maths (shader-f16), which Key Chat's model needs. Update the phone, or use Chrome on a computer");
    if(IOS&&SIZE!=="Light"&&(ad.limits?.maxBufferSize||0)<(1<<30)){ SIZE="Light"; appConfig=cfg(SIZE); try{localStorage.setItem(PICK,SIZE)}catch(_){}; state.text="Using Light: this iPhone allows less memory per block than the bigger sizes need"; emit(); }
    const L=await W();
    window.__kcModelDownload=true; try{localStorage.setItem(TRYING,SIZE)}catch(_){}
    let e; try{ e=await L.CreateMLCEngine(appConfig.model_list[0].model_id,{appConfig,initProgressCallback:r=>{state.pct=Math.round((r.progress||0)*100);state.text=r.text||"";emit();}}); }
    finally{ window.__kcModelDownload=false; try{localStorage.removeItem(TRYING)}catch(_){} }
    state.ready=true; state.loading=false; state.pct=100; state.text="Ready";
    try{localStorage.setItem(FLAG,SIZE)}catch(_){}
    try{await navigator.storage?.persist?.()}catch(_){}
    emit(); return e;
  })();
  engP.catch(err=>{engP=null; state.loading=false; state.error=err.message||String(err); emit();});
  return engP;
}

async function remove(){
  try{ if(engP){ const e=await engP; await e.unload(); } }catch(_){}
  engP=null;
  try{ const L=await W(); await L.deleteModelAllInfoInCache(appConfig.model_list[0].model_id,appConfig); }catch(_){}
  state.ready=false; state.pct=0; state.text=""; try{localStorage.removeItem(FLAG)}catch(_){}
  emit();
}

/* Is the download really still on the phone? (The phone can clear storage when space runs low.) */
async function check(){
  if(!state.ready) return false;
  try{ const L=await W(); const ok=await L.hasModelInCache(appConfig.model_list[0].model_id,appConfig); if(!ok){ state.ready=false; try{localStorage.removeItem(FLAG)}catch(_){} emit(); } return ok; }catch(_){ return state.ready; }
}

const text=c=>typeof c==="string"?c:Array.isArray(c)?c.map(p=>p&&p.type==="text"?p.text:"").join("\n"):String(c||"");
function clean(messages){
  const sys=messages.filter(m=>m.role==="system").map(m=>text(m.content)).join("\n\n").slice(0,6000);
  const rest=messages.filter(m=>m.role==="user"||m.role==="assistant").map(m=>({role:m.role,content:text(m.content)})).filter(m=>m.content);
  const out=[]; for(const m of rest){ const p=out[out.length-1]; if(p&&p.role===m.role) p.content+="\n\n"+m.content; else out.push(m); }
  while(out.length&&out[0].role!=="user") out.shift();
  /* keep the newest turns inside the small context window */
  let total=sys.length; const keep=[]; for(let i=out.length-1;i>=0;i--){ total+=out[i].content.length; if(total>9000&&keep.length) break; keep.unshift(out[i]); }
  return (sys?[{role:"system",content:sys}]:[]).concat(keep);
}
/* A lost GPU (low memory, app sent to background) kills the engine: drop it so the next message starts a fresh one. */
const dead=e=>/device was lost|lost|disposed|Instance|mapAsync/i.test(String(e&&e.message||e));
let coolUntil=0;
function reset(){ coolUntil=Date.now()+120000; const p=engP; engP=null; state.loading=false; if(p) p.then(e=>{try{e.unload()}catch(_){}}).catch(()=>{}); emit(); }
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json"}});

async function serve(path,init){
  if(path==="models") return json({object:"list",data:state.ready?[{id:MODEL_ID,object:"model",owned_by:"keychat"}]:[]});
  if(path!=="chat/completions") return json({error:{message:"not found"}},404);
  if(!state.ready&&!engP) return json({error:{message:"The Key Chat model is not downloaded on this phone yet. Open Local AI to download it."}},503);
  if(Date.now()<coolUntil) return json({error:{message:"The Key Chat model stopped a moment ago and is resting for two minutes."}},503);
  if(state.busy) return json({error:{message:"The Key Chat model is answering another message."}},429);
  let body={}; try{ body=JSON.parse(init&&init.body||"{}"); }catch(_){}
  let eng; try{ eng=await load(); }catch(e){ return json({error:{message:"The Key Chat model could not start: "+e.message}},503); }
  const req={messages:clean(body.messages||[]),temperature:body.temperature??0.6,max_tokens:Math.min(body.max_tokens||1024,1500),extra_body:{enable_thinking:false}};
  const signal=init&&init.signal;
  state.busy=true; try{localStorage.setItem(TRYING,SIZE)}catch(_){}   /* a reload while answering also means too big */
  const done=()=>{state.busy=false; try{localStorage.removeItem(TRYING)}catch(_){} };
  if(signal) signal.addEventListener("abort",()=>{try{eng.interruptGenerate()}catch(_){}} ,{once:true});
  if(!body.stream){
    try{ const r=await eng.chat.completions.create({...req,stream:false}); r.model="Key Chat "+SIZE; return json(r); }
    catch(e){ if(dead(e)) reset(); return json({error:{message:"The Key Chat model stopped: "+e.message}},503); } finally{ done(); }
  }
  const enc=new TextEncoder();
  const stream=new ReadableStream({async start(ctl){
    let closed=false, last=Date.now();
    const send=t=>{ if(!closed) try{ctl.enqueue(enc.encode(t))}catch(_){} };
    const end=()=>{ if(closed) return; closed=true; clearInterval(dog); done(); try{ctl.close()}catch(_){} };
    /* watchdog: a stuck GPU must not freeze the chat; after 90 s with no words, give up so other models can answer */
    const dog=setInterval(()=>{ if(Date.now()-last>90000){ try{eng.interruptGenerate()}catch(_){} reset(); send("data: "+JSON.stringify({error:{message:"The Key Chat model stopped responding."}})+"\n\n"); end(); } },5000);
    try{
      const chunks=await eng.chat.completions.create({...req,stream:true,stream_options:{include_usage:true}});
      for await(const ch of chunks){ if(closed) break; last=Date.now(); ch.model="Key Chat "+SIZE; send("data: "+JSON.stringify(ch)+"\n\n"); if(signal&&signal.aborted) break; }
      send("data: [DONE]\n\n");
    }catch(e){ if(dead(e)) reset(); send("data: "+JSON.stringify({error:{message:"The Key Chat model stopped: "+e.message}})+"\n\n"); }
    finally{ end(); }
  }});
  return new Response(stream,{status:200,headers:{"Content-Type":"text/event-stream"}});
}

const realFetch=window.fetch;
async function modelFile(url,init){
  const m=url.slice(MODELS.length).match(/^([^/]+)\/resolve\/main\/(.+)$/); if(!m) return new Response("not found",{status:404});
  const [,hf,f]=m, opts={signal:init&&init.signal};
  window.__kcModelDownload=true;
  try{
    if(!viaHF){
      try{ const r=await realFetch(ghUrl(hf,f),opts); if(r.ok){ state.source="your GitHub"; return r; } }
      catch(e){ if(e.name==="AbortError") throw e; }
      viaHF=true; try{localStorage.setItem("kc-models-via","hf")}catch(_){}
    }
    state.source="Hugging Face";
    return await realFetch(hfUrl(hf,f),opts);
  }finally{ window.__kcModelDownload=false; }
}
window.fetch=function(input,init){
  const url=typeof input==="string"?input:input&&input.url||"";
  if(url.startsWith(MODELS)) return modelFile(url,init);
  if(url.startsWith(API)) return serve(url.slice(API.length).split("?")[0],init||(input instanceof Request?{method:input.method,signal:input.signal}:{}));
  return realFetch.apply(this,arguments);
};

async function setSize(sz){
  if(!SIZES[sz]||sz===SIZE||state.loading) return;
  try{ if(engP){ const e=await engP; await e.unload(); } }catch(_){}
  engP=null; SIZE=sz; appConfig=cfg(sz); try{localStorage.setItem(PICK,sz)}catch(_){}
  state.error=""; state.pct=0; state.text=""; state.ready=false; emit();
  let have=false; try{ const L=await W(); have=await L.hasModelInCache(appConfig.model_list[0].model_id,appConfig); }catch(_){}
  state.ready=have; try{ if(have) localStorage.setItem(FLAG,sz); else localStorage.removeItem(FLAG); }catch(_){}
  emit();
}

/* Storage speed test for the big-model route: write 128 MB to this app's private storage,
   read 24 random 8 MB pieces back, report MB/s, then delete it. Nothing leaves the phone. */
const WORKER=`self.onmessage=async()=>{try{
 const root=await navigator.storage.getDirectory(), name="kc-speed-test.bin";
 const fh=await root.getFileHandle(name,{create:true}), h=await fh.createSyncAccessHandle();
 const MB=1<<20, chunk=8*MB, total=128*MB, buf=new Uint8Array(chunk); for(let i=0;i<chunk;i+=4096) buf[i]=i&255;
 let t=performance.now(); for(let o=0;o<total;o+=chunk) h.write(buf,{at:o}); h.flush(); const w=total/MB/((performance.now()-t)/1000);
 const out=new Uint8Array(chunk); t=performance.now(); for(let i=0;i<24;i++){ const at=Math.floor(Math.random()*(total/chunk))*chunk; h.read(out,{at}); }
 const r=24*8/((performance.now()-t)/1000); h.close(); await root.removeEntry(name);
 postMessage({ok:true,write:Math.round(w),read:Math.round(r)});
}catch(e){postMessage({ok:false,error:String(e&&e.message||e)})}};`;
function speedTest(){ return new Promise(res=>{ let w;
  try{ w=new Worker(URL.createObjectURL(new Blob([WORKER],{type:"text/javascript"}))); }catch(e){ res({ok:false,error:e.message}); return; }
  const t=setTimeout(()=>{ w.terminate(); res({ok:false,error:"timed out"}); },60000);
  w.onmessage=e=>{ clearTimeout(t); w.terminate(); res(e.data); }; w.onerror=e=>{ clearTimeout(t); w.terminate(); res({ok:false,error:e.message||"worker failed"}); };
  w.postMessage(1); }); }
let speed=null;

/* the section shown in Local AI */
function section(){
  const box=document.createElement("div"); box.className="kc-phone";
  const esc=t=>String(t).replace(/[<>&"]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;"}[c]));
  const draw=()=>{
    const s=state, z=SIZES[SIZE];
    const status=s.loading?(s.ready?"Starting…":`Downloading… ${s.pct}%`):s.ready?"Downloaded. Works offline.":"Not downloaded";
    box.innerHTML=`<h3>Key Chat model</h3>
      <p>Key Chat's own model, running on this phone. No provider, no key, and your chats never leave the phone.</p>
      <div class="kc-phone-sizes" role="radiogroup" aria-label="Model size">${Object.keys(SIZES).map(k=>`<button type="button" role="radio" aria-checked="${k===SIZE}" class="kc-sz${k===SIZE?" on":""}" data-sz="${k}"${s.loading?" disabled":""}><b>${k}</b><small>${(SIZES[k].mb/1000).toFixed(SIZES[k].mb<1000?2:1)} GB</small></button>`).join("")}</div>
      <p class="kc-phone-note">${esc(z.note)} Needs about ${z.mem} GB of memory while running.</p>
      <p class="kc-phone-st"><b>${status}</b>${s.loading&&s.text?`<br><small>${esc(s.text)}</small>`:""}${s.error?`<br><span class="kc-phone-err">${esc(s.error)}</span>`:""}</p>
      ${s.loading?`<div class="kc-phone-bar"><i style="width:${s.pct}%"></i></div>`:""}
      <div class="kc-phone-row">${!s.ready&&!s.loading?`<button class="btn" data-ph="get">Download ${SIZE} (${z.mb>=1000?(z.mb/1000).toFixed(1)+" GB":z.mb+" MB"}, once)</button>`:""}
      ${s.ready&&!s.loading?`<button class="btn ghost" data-ph="first">${window.kcPhone.first()?"Used first: on":"Used first: off"}</button><button class="btn ghost" data-ph="del">Delete ${SIZE} from phone</button>`:""}</div>
      <div class="kc-speed"><b>Big-model test</b><p>Running models of 35B and more on a phone means reading the needed parts from storage for every word. This measures how fast this phone can do that. It writes 128 MB, reads it back, then deletes it.</p>
      ${speed?speed.ok?`<p><b>Read ${speed.read} MB/s · write ${speed.write} MB/s.</b> A 35B model needs about 260 MB per word, so this phone could manage roughly ${(speed.read/260).toFixed(1)} words per second from storage alone (estimate, before caching).</p>`:`<p class="kc-phone-err">The test could not run: ${esc(speed.error)}</p>`:""}
      <button class="btn ghost" data-ph="speed"${speed===0?" disabled":""}>${speed===0?"Testing…":"Test storage speed"}</button></div>
      <p class="hint">Use Wi-Fi. The model is downloaded once from Key Chat's own GitHub storage${state.source?` (this time: ${esc(state.source)})`:""}; after that it runs offline. "Used first" answers with this model before any cloud model; local-only mode uses nothing else. Needs iOS 26 or later. Model: ${esc(z.by)}, Apache-2.0.</p>`;
  };
  box.addEventListener("click",async e=>{
    const z=e.target.closest("[data-sz]"); if(z){ await setSize(z.dataset.sz); return; }
    const b=e.target.closest("[data-ph]"); if(!b) return;
    if(b.dataset.ph==="get") load().catch(()=>{});
    if(b.dataset.ph==="speed"){ speed=0; draw(); speed=await speedTest(); draw(); }
    if(b.dataset.ph==="del"){ if(confirm(`Delete the Key Chat ${SIZE} model from this phone? You can download it again later.`)) await remove(); }
    if(b.dataset.ph==="first"){ window.kcPhone.setFirst(!window.kcPhone.first()); draw(); }
  });
  listeners.add(draw); draw(); return box;
}

const css=document.createElement("style");
css.textContent=`.kc-phone{border:1px solid var(--line);border-radius:14px;padding:14px;margin:0 0 14px}
.kc-phone h3{margin:0 0 6px;font-size:16px;font-weight:600}.kc-phone p{margin:0 0 8px;font-size:14px;line-height:1.45}
.kc-phone-row{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px}.kc-phone-row .btn{width:auto;margin:0}
.kc-phone-bar{height:6px;border-radius:3px;background:var(--hover);overflow:hidden;margin:0 0 8px}.kc-phone-bar i{display:block;height:100%;background:var(--accent)}
.kc-phone-err{color:var(--danger)}
.kc-phone-sizes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 8px}
.kc-sz{border:1px solid var(--line);background:none;color:var(--text);border-radius:12px;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;min-height:48px}
.kc-sz small{color:var(--muted);font-size:12px}.kc-sz.on{border-color:var(--text);background:var(--hover)}
.kc-phone-note{color:var(--muted)}
.kc-speed{border-top:1px solid var(--line);margin:10px 0;padding-top:10px}.kc-speed .btn{width:auto;margin:0}`;
document.head.appendChild(css);

window.kcPhone={MODEL_ID,API,SIZES,get size(){return SIZE},get config(){return appConfig},setSize,speedTest,get ready(){return state.ready},get state(){return {...state}},load,remove,check,section,
  on:f=>{listeners.add(f);return()=>listeners.delete(f)},
  first:()=>{try{return localStorage.getItem("kc-phone-first")==="1"}catch(_){return false}},
  setFirst:v=>{try{localStorage.setItem("kc-phone-first",v?"1":"0")}catch(_){}}};
setTimeout(()=>{check();},4000);
})();
