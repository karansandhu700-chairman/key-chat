/* KEY CHAT Devices surface: the screen where you link your own devices.

   The engine is in devices.js. This file is only the screen, and it holds one
   opinion of its own: every permission starts off, and the row that moves your
   API keys says in red what it moves, because a person turning that on should
   know it is the one switch here that carries something worth money.

   Receiving is deliberately visible. A chat or a key that arrives is merged and
   then announced in the list of what arrived, so a sync is never something that
   happened to your data without a trace you can read. */
(()=>{
"use strict";
if(window.KeyChatDevicesUI)return;

const D=()=>window.KeyChatDevices;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const say=t=>{try{(window.toast||window.__keychat?.toast||(()=>{}))(t)}catch(_){}};

/* ---------- when a device was last reachable ---------- */
const ago=ms=>{
 if(!ms)return "not yet connected";
 const s=Math.floor((Date.now()-ms)/1000);
 if(s<60)return "seconds ago";
 if(s<3600)return Math.floor(s/60)+" min ago";
 if(s<86400)return Math.floor(s/3600)+" h ago";
 return Math.floor(s/86400)+" days ago";
};
const STATE_WORD={connected:"Connected",connecting:"Connecting…",failed:"Could not connect",offline:"Offline"};

/* ---------- what each permission actually does, in plain words ---------- */
const GRANT_WHAT={
 clipboard:"Send a piece of text from one device and have it appear on the other.",
 chats:"Copy a conversation across, so you can carry on where you left off.",
 files:"Send a file straight across — it never touches anyone's server.",
 keys:"Moves your provider API keys to that device. Only turn this on for a device you own and still have."
};

let sheet=null,root=null,inbox=null,pair=null,unsubscribe=null;

/* Which device panels the person has expanded. The list redraws whenever a
   device connects, drops or is changed, and without this a panel would shut
   under the finger that just turned a permission on. */
const expanded=new Set();

/* ---------- the sheet ---------- */

const build=()=>{
 if(sheet)return sheet;
 sheet=el("div","sheet");sheet.id="kcDevices";
 sheet.innerHTML=
  '<div class="card"><div class="hd">'+
   '<button class="iconbtn" data-kcd-back aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'+
   '<b>Devices</b><span style="width:44px"></span>'+
  '</div><div class="bd" data-kcd-body></div></div>';
 document.body.appendChild(sheet);
 root=sheet.querySelector("[data-kcd-body]");

 sheet.addEventListener("click",e=>{
  if(e.target===sheet||e.target.closest("[data-kcd-back]"))close();
 });
 return sheet;
};

const close=()=>{
 if(pair){D().cancelPair(pair.pairId);pair=null}
 sheet&&sheet.classList.remove("show");
};

/* ---------- the device list ---------- */

const renderList=()=>{
 root.textContent="";

 if(!D().supported){
  const n=el("div","kcd-note");
  n.innerHTML="<b>This browser cannot link devices.</b> Key Chat links devices with WebRTC, which this browser does not provide. Nothing is wrong with your other devices — try Safari or Chrome here.";
  root.appendChild(n);
  return;
 }

 const note=el("div","kcd-note");
 note.innerHTML="<b>Your devices talk directly to each other.</b> There is no sync server and no account: a link is a direct connection between two browsers you own, so nothing in the middle ever holds your chats or your keys.<br><br>Because nothing is in the middle, both devices must be on the <b>same Wi-Fi</b>, with Key Chat open on each.";
 root.appendChild(note);

 /* this device's own name, which the other end displays */
 const self=el("div","kcd-self");
 const lbl=el("div",null,"This device");
 lbl.style.cssText="font-size:13px;color:var(--muted);flex:none";
 const input=el("input");
 input.value=D().self.name;input.maxLength=60;
 input.setAttribute("aria-label","This device's name");
 const commit=()=>{const v=input.value.trim();if(v&&v!==D().self.name){D().renameSelf(v);say("Other devices will see this one as "+v+".")}};
 input.addEventListener("change",commit);
 input.addEventListener("blur",commit);
 self.append(lbl,input);
 root.append(self);

 const devices=D().list();
 if(!devices.length){
  const empty=el("div","kcd-empty","No devices linked yet.\nLink one and your text, files, chats and keys can move between them directly.");
  root.appendChild(empty);
 }
 for(const dev of devices)root.appendChild(deviceRow(dev));

 const add=el("button","kcd-btn pri","Add a device");
 add.type="button";
 add.style.cssText="width:100%;margin-top:6px;padding:13px";
 add.onclick=()=>renderPairChoice();
 root.appendChild(add);

 inbox=el("div","kcd-inbox");
 inbox.style.marginTop="22px";
 root.appendChild(inbox);
 for(const item of received)inbox.appendChild(item);
};

const deviceRow=dev=>{
 const wrap=el("div","kcd-dev");
 wrap.dataset.id=dev.id;

 const head=el("button","kcd-head");head.type="button";
 const dot=el("span","kcd-dot");dot.dataset.s=dev.state;
 const name=el("span","kcd-name",dev.name);
 const st=el("span","kcd-state",dev.state==="connected"?STATE_WORD.connected:(STATE_WORD[dev.state]||"")+(dev.state==="offline"?" · "+ago(dev.lastSeen):""));
 head.innerHTML='';
 head.append(dot,name,st);
 const chev=document.createElementNS("http://www.w3.org/2000/svg","svg");
 chev.setAttribute("viewBox","0 0 24 24");chev.setAttribute("fill","none");
 chev.setAttribute("stroke","currentColor");chev.setAttribute("stroke-width","2");
 chev.classList.add("kcd-chev");
 chev.innerHTML='<path d="m9 6 6 6-6 6"/>';
 head.append(chev);
 if(expanded.has(dev.id))wrap.setAttribute("data-open","");
 head.onclick=()=>{
  const open=wrap.toggleAttribute("data-open");
  if(open)expanded.add(dev.id);else expanded.delete(dev.id);
 };
 wrap.appendChild(head);

 const body=el("div","kcd-body");

 /* rename */
 const nameRow=el("div","kcd-self");
 nameRow.style.margin="12px 0 4px";
 const ni=el("input");ni.value=dev.name;ni.maxLength=60;
 ni.setAttribute("aria-label","Name for this device");
 ni.addEventListener("change",()=>{const v=ni.value.trim();if(v){D().rename(dev.id,v);name.textContent=v}});
 nameRow.appendChild(ni);
 body.appendChild(nameRow);

 /* safety code, so a person can confirm which device this is. Built with DOM
    nodes rather than markup: the code is generated from a fixed alphabet and so
    cannot carry markup, but a device name and anything else arriving over a link
    is written by the other end, and the habit of never concatenating remote
    values into innerHTML is what keeps that true as this file changes. */
 if(dev.print){
  const s=el("div","kcd-sub");
  s.append("Safety code ",el("span","kcd-print",dev.print)," — it matches on both devices.");
  body.appendChild(s);
 }

 const gl=el("div","kcd-sub","What may cross this link");
 body.appendChild(gl);

 for(const kind of D().kinds){
  const row=el("label","kcd-grant");
  row.dataset.kind=kind;
  const text=el("span");
  text.appendChild(el("span",null,D().kindLabel(kind)));
  text.appendChild(el("em",null,GRANT_WHAT[kind]||""));
  const box=el("input");box.type="checkbox";box.checked=dev.grants[kind]===true;
  box.addEventListener("change",()=>{
   D().grant(dev.id,kind,box.checked);
   if(kind==="keys"&&box.checked)say("API keys may now move to "+dev.name+". Turn it off when you no longer need it.");
  });
  row.append(text,box);
  body.appendChild(row);
 }

 /* actions */
 const acts=el("div","kcd-acts");
 const connected=dev.state==="connected";

 const sendText=el("button","kcd-btn","Send text");sendText.type="button";
 sendText.disabled=!connected;
 sendText.onclick=()=>{
  const t=prompt("Text to send to "+dev.name+":");
  if(t===null||!t)return;
  try{D().sendText(dev.id,t);say("Sent to "+dev.name+".")}catch(e){say(e.message)}
 };

 const sendFile=el("button","kcd-btn","Send a file");sendFile.type="button";
 sendFile.disabled=!connected;
 sendFile.onclick=()=>{
  const f=el("input");f.type="file";
  f.onchange=async()=>{
   const file=f.files&&f.files[0];
   if(!file)return;
   const bar=el("div","kcd-prog");const fill=el("i");bar.appendChild(fill);
   acts.after(bar);
   try{
    const off=D().on(ev=>{
     if(ev.type==="progress"&&ev.id===dev.id&&ev.direction==="out")fill.style.width=Math.round(ev.got/ev.total*100)+"%";
    });
    await D().sendFile(dev.id,file);
    off();
    say(file.name+" sent to "+dev.name+".");
   }catch(e){say(e.message)}
   bar.remove();
  };
  f.click();
 };

 const sendChat=el("button","kcd-btn","Send this chat");sendChat.type="button";
 sendChat.disabled=!connected;
 sendChat.onclick=()=>{
  const S=window.__keychat&&window.__keychat.S;
  const chat=S&&Array.isArray(S.chats)?S.chats.find(c=>c.id===S.cur):null;
  if(!chat)return say("There is no chat open to send.");
  try{D().sendChat(dev.id,chat);say('"'+(chat.title||"Chat")+'" sent to '+dev.name+".")}catch(e){say(e.message)}
 };

 const sendKeys=el("button","kcd-btn","Send API keys");sendKeys.type="button";
 sendKeys.disabled=!connected;
 sendKeys.onclick=()=>{
  const S=window.__keychat&&window.__keychat.S;
  const keys=S&&S.keys?S.keys:null;
  if(!keys)return say("There are no keys on this device to send.");
  /* Only the secret and the address travel. Cached model lists and the last
     error belong to this device and would be wrong on the other one. */
  const slim={};
  for(const p in keys)if(keys[p]&&keys[p].key)slim[p]={key:keys[p].key,base:keys[p].base||""};
  const n=Object.keys(slim).length;
  if(!n)return say("No provider on this device has a key saved.");
  if(!confirm("Send "+n+" provider key"+(n===1?"":"s")+" to "+dev.name+"?\n\nThey travel directly to that device over an encrypted link. Only do this on a device you own."))return;
  try{D().sendKeys(dev.id,slim);say(n+" key"+(n===1?"":"s")+" sent to "+dev.name+".")}catch(e){say(e.message)}
 };

 const forget=el("button","kcd-btn bad","Forget this device");forget.type="button";
 forget.onclick=()=>{
  if(!confirm("Forget "+dev.name+"?\n\nThe link is dropped and this device will not reconnect to it. Nothing already received is deleted."))return;
  expanded.delete(dev.id);
  D().forget(dev.id);
 };

 acts.append(sendText,sendFile,sendChat,sendKeys,forget);
 body.appendChild(acts);

 if(!connected){
  const hint=el("div","kcd-sub","Both devices need Key Chat open on the same Wi-Fi to send anything.");
  body.appendChild(hint);
 }

 wrap.appendChild(body);
 return wrap;
};

/* ---------- pairing ---------- */

const renderPairChoice=()=>{
 root.textContent="";
 const h=el("div","kcd-step");
 h.innerHTML="Linking two devices means moving a code between them once. Pick where you are:";
 root.appendChild(h);

 const a=el("button","kcd-btn pri","Start here — make a code");
 a.type="button";a.style.cssText="width:100%;margin-bottom:10px;padding:13px";
 a.onclick=()=>renderOffer();

 const b=el("button","kcd-btn","I already have a code from my other device");
 b.type="button";b.style.cssText="width:100%;padding:13px";
 b.onclick=()=>renderAccept();

 const back=el("button","kcd-btn","Back");
 back.type="button";back.style.cssText="width:100%;margin-top:18px";
 back.onclick=()=>renderList();

 root.append(a,b,back);
};

/* a copy button that tells the truth about whether it copied */
const copyBtn=(label,getText)=>{
 const b=el("button","kcd-btn pri",label);b.type="button";
 b.onclick=async()=>{
  const text=getText();
  try{
   await navigator.clipboard.writeText(text);
   b.textContent="Copied";
   setTimeout(()=>{b.textContent=label},1600);
  }catch(_){
   /* Clipboard access is refused in plenty of situations. Saying so and
      selecting the text is more use than a button that silently did nothing. */
   b.textContent="Select it and copy";
   const ta=b.parentNode.parentNode.querySelector(".kcd-code");
   if(ta){ta.focus();ta.select()}
  }
 };
 return b;
};

const renderOffer=async()=>{
 root.textContent="";
 root.appendChild(el("div","kcd-step","Making a code…"));
 let made;
 try{made=await D().offer()}
 catch(e){
  root.textContent="";
  const err=el("div","kcd-err","This device could not start a link: "+e.message);
  const back=el("button","kcd-btn","Back");back.type="button";back.onclick=()=>renderList();
  root.append(err,back);
  return;
 }
 pair=made;

 root.textContent="";
 const s1=el("div","kcd-step");
 s1.innerHTML="<b>Step 1 of 2.</b> Copy this code and paste it into Key Chat on your other device, under Devices → Add a device → <i>I already have a code</i>.";
 root.appendChild(s1);

 const ta=el("textarea","kcd-code");
 ta.readOnly=true;ta.value=made.code;
 ta.setAttribute("aria-label","Your pairing code");
 root.appendChild(ta);

 const acts=el("div","kcd-acts");
 acts.appendChild(copyBtn("Copy code",()=>made.code));
 if(navigator.share){
  const sh=el("button","kcd-btn","Share");sh.type="button";
  sh.onclick=()=>{navigator.share({title:"Key Chat pairing code",text:made.code}).catch(()=>{})};
  acts.appendChild(sh);
 }
 root.appendChild(acts);

 const s2=el("div","kcd-step");
 s2.style.marginTop="22px";
 s2.innerHTML="<b>Step 2 of 2.</b> That device will show you a reply code. Paste it here.";
 root.appendChild(s2);

 const reply=el("textarea","kcd-code");
 reply.placeholder="Paste the reply code from your other device";
 reply.setAttribute("aria-label","Reply code");
 root.appendChild(reply);

 const err=el("div","kcd-err");
 root.appendChild(err);

 const acts2=el("div","kcd-acts");
 const link=el("button","kcd-btn pri","Link device");link.type="button";
 link.onclick=async()=>{
  err.textContent="";
  if(!reply.value.trim())return err.textContent="Paste the reply code first.";
  link.disabled=true;link.textContent="Linking…";
  try{
   const done=await D().complete(pair.pairId,reply.value);
   pair=null;
   renderLinked(done.print);
  }catch(e){
   err.textContent=e.message;
   link.disabled=false;link.textContent="Link device";
  }
 };
 const cancel=el("button","kcd-btn","Cancel");cancel.type="button";
 cancel.onclick=()=>{if(pair){D().cancelPair(pair.pairId);pair=null}renderList()};
 acts2.append(link,cancel);
 root.appendChild(acts2);
};

const renderAccept=()=>{
 root.textContent="";
 const s=el("div","kcd-step");
 s.innerHTML="Paste the code from your other device. This device will then show you a reply code to carry back to it.";
 root.appendChild(s);

 const ta=el("textarea","kcd-code");
 ta.placeholder="Paste the code from your other device";
 ta.setAttribute("aria-label","Code from your other device");
 root.appendChild(ta);

 const err=el("div","kcd-err");
 root.appendChild(err);

 const acts=el("div","kcd-acts");
 const go=el("button","kcd-btn pri","Read code");go.type="button";
 go.onclick=async()=>{
  err.textContent="";
  if(!ta.value.trim())return err.textContent="Paste the code first.";
  go.disabled=true;go.textContent="Reading…";
  let out;
  try{out=await D().accept(ta.value)}
  catch(e){
   err.textContent=e.message;
   go.disabled=false;go.textContent="Read code";
   return;
  }

  root.textContent="";
  const done=el("div","kcd-step");
  done.innerHTML="<b>Almost there.</b> Copy this reply code and paste it back into the device that made the first code.";
  root.appendChild(done);

  const rta=el("textarea","kcd-code");
  rta.readOnly=true;rta.value=out.code;
  rta.setAttribute("aria-label","Your reply code");
  root.appendChild(rta);

  const a2=el("div","kcd-acts");
  a2.appendChild(copyBtn("Copy reply code",()=>out.code));
  if(navigator.share){
   const sh=el("button","kcd-btn","Share");sh.type="button";
   sh.onclick=()=>{navigator.share({title:"Key Chat reply code",text:out.code}).catch(()=>{})};
   a2.appendChild(sh);
  }
  root.appendChild(a2);

  root.appendChild(safetyBox(out.print));

  const fin=el("button","kcd-btn pri","Done");fin.type="button";
  fin.style.cssText="width:100%;margin-top:14px;padding:13px";
  fin.onclick=()=>renderList();
  root.appendChild(fin);
 };
 const back=el("button","kcd-btn","Cancel");back.type="button";
 back.onclick=()=>renderList();
 acts.append(go,back);
 root.appendChild(acts);
};

const safetyBox=print=>{
 const box=el("div","kcd-safety");
 const big=el("span","big",print||"—");
 const lbl=el("span","lbl","Both devices should show these six characters. If they differ, the wrong code was pasted — forget the device and start again.");
 box.append(big,lbl);
 return box;
};

const renderLinked=print=>{
 root.textContent="";
 const h=el("div","kcd-step");
 h.innerHTML="<b>Linked.</b> Check that your other device shows the same six characters.";
 root.append(h,safetyBox(print));

 const note=el("div","kcd-note");
 note.innerHTML="Nothing can cross this link yet. Open the device below and turn on only what you want to move.";
 root.appendChild(note);

 const go=el("button","kcd-btn pri","Choose what may cross");go.type="button";
 go.style.cssText="width:100%;padding:13px";
 go.onclick=()=>{
  /* open the device that was just linked, and keep it open through the
     redraws that follow as it connects and permissions are turned on */
  const newest=D().list().slice(-1)[0];
  if(newest)expanded.add(newest.id);
  renderList();
 };
 root.appendChild(go);
};

/* ---------- what arrived ---------- */

const received=[];
const remember=node=>{
 received.unshift(node);
 /* A received file is held as a blob URL so it can be saved. Dropping the oldest
    entries without releasing those URLs would keep every file ever received in
    memory for as long as the tab lives, so each one is revoked as it falls off. */
 while(received.length>12){
  const gone=received.pop();
  const link=gone&&gone.querySelector&&gone.querySelector("a[href^=blob]");
  if(link)try{URL.revokeObjectURL(link.href)}catch(_){}
 }
 if(inbox&&inbox.isConnected){
  inbox.prepend(node);
  while(inbox.children.length>12)inbox.lastChild.remove();
 }
};

const item=(from,build)=>{
 const box=el("div","kcd-item");
 box.appendChild(el("div","from","From "+from));
 build(box);
 return box;
};

const onEvent=ev=>{
 switch(ev.type){
  case "text":{
   remember(item(ev.from,box=>{
    const t=el("div","txt",ev.text);
    box.appendChild(t);
    const acts=el("div","kcd-acts");
    const c=el("button","kcd-btn","Copy");c.type="button";
    c.onclick=async()=>{try{await navigator.clipboard.writeText(ev.text);c.textContent="Copied"}catch(_){c.textContent="Select it above"}};
    acts.appendChild(c);
    box.appendChild(acts);
   }));
   say("Text arrived from "+ev.from+".");
   break;
  }
  case "file":{
   const url=URL.createObjectURL(ev.blob);
   remember(item(ev.from,box=>{
    const a=el("a",null,ev.name+" · "+Math.max(1,Math.round(ev.size/1024))+" KB");
    a.href=url;a.download=ev.name;
    box.appendChild(a);
   }));
   say(ev.name+" arrived from "+ev.from+".");
   break;
  }
  case "chat":{
   /* Merged, then announced. A chat that is already here and newer is left
      alone, so receiving the same chat twice never loses the later version. */
   const S=window.__keychat&&window.__keychat.S;
   let what="A chat arrived but Key Chat was not ready to store it.";
   if(S&&Array.isArray(S.chats)&&ev.chat&&ev.chat.id){
    const mine=S.chats.find(c=>c.id===ev.chat.id);
    if(mine&&(mine.updated||0)>=(ev.chat.updated||0))what='"'+(ev.chat.title||"Chat")+'" was already here and newer, so it was left as it is.';
    else{
     if(mine)S.chats.splice(S.chats.indexOf(mine),1);
     S.chats.unshift(ev.chat);
     try{window.__keychat.flush()}catch(_){}
     what='"'+(ev.chat.title||"Chat")+'" was added to your chats.';
    }
   }
   remember(item(ev.from,box=>box.appendChild(el("div","txt",what))));
   say(what);
   break;
  }
  case "keys":{
   const S=window.__keychat&&window.__keychat.S;
   let what="Keys arrived but Key Chat was not ready to store them.";
   if(S&&ev.keys&&typeof ev.keys==="object"){
    S.keys=S.keys||{};
    const added=[];
    for(const p in ev.keys){
     const k=ev.keys[p];
     if(!k||!k.key)continue;
     /* ok is cleared so this device tests the key itself rather than trusting
        a result that was true on another machine. */
     S.keys[p]=Object.assign({},S.keys[p],{key:k.key,base:k.base||(S.keys[p]&&S.keys[p].base)||"",ok:undefined,err:null});
     added.push(p);
    }
    try{window.__keychat.flush()}catch(_){}
    what=added.length
     ?added.length+" provider key"+(added.length===1?"":"s")+" added: "+added.join(", ")+". Open AI providers and press Test on each."
     :"No usable keys were in what arrived.";
   }
   remember(item(ev.from,box=>box.appendChild(el("div","txt",what))));
   say(what);
   break;
  }
  case "refused":{
   const kind=D().kindLabel(ev.kind);
   say(ev.from+" has "+kind.toLowerCase()+" turned off, so nothing was sent. Turn it on for this device there too.");
   break;
  }
  case "link":
  case "added":
  case "removed":
  case "changed":
  case "self":
   /* Only redraw when the list is the thing on screen: redrawing mid-pairing
      would throw away a code the person is in the middle of pasting. */
   if(sheet&&sheet.classList.contains("show")&&!pair&&root&&root.querySelector(".kcd-self"))renderList();
   break;
 }
};

/* Events are handled whenever the app is open, not only while this screen is,
   so a file sent to a device that is sitting on the chat screen still arrives. */
const listen=()=>{
 if(unsubscribe||!D())return;
 unsubscribe=D().on(onEvent);
};

/* ---------- opening ---------- */

const open=()=>{
 if(!D()){say("Devices is still loading.");return false}
 build();
 listen();
 renderList();
 sheet.classList.add("show");
 return true;
};

window.KeyChatDevicesUI={open,close,get element(){return sheet}};

/* Start listening as soon as the app is up, so nothing is missed. */
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",listen,{once:true});
else listen();
})();
