/* KEY CHAT Devices: your own devices, linked directly to each other.

   The promise is the same one the rest of the app makes — nothing in the middle.
   A link here is a real peer-to-peer connection between two browsers you own:
   no account, no sync server, no relay, and no company holding your chats.

   How that is achieved, and what it costs:

   * `iceServers: []` is deliberate. Every sync product uses STUN to discover its
     public address and TURN to relay when that fails, which means two servers
     see that your devices talk and when. With an empty list the browser offers
     only host candidates — the addresses of the machine itself — so a link forms
     over your own network and contacts nothing else. That keeps local-only mode
     honest: turn it on and these links still work, because there is no origin to
     block. The cost is stated plainly in the UI: both devices must be on the same
     Wi-Fi. This is a deliberate trade, not an unfinished feature.

   * Pairing is a code you move yourself. WebRTC cannot connect without first
     exchanging a description, and every other app exchanges it through its own
     server. Here the description is compressed into a short code that you copy
     from one device and paste into the other, the way Syncthing and KDE Connect
     pair. Two pastes, then the devices remember each other.

   * The code carries a DTLS fingerprint, and both devices show the same six
     characters once connected. Comparing them is what proves you linked the
     device you meant to and not something a mistyped paste reached. WebRTC
     encrypts every channel with DTLS, so a matching fingerprint means the
     transport is both private and the device you looked at.

   What crosses the link is decided per device and per kind, in `grants`. Nothing
   is on by default. API keys in particular stay off until you turn them on for
   one named device, because a key is the one thing in this app that is worth
   money, and a sync default that moves it quietly would be indefensible. */
(()=>{
"use strict";
if(window.KeyChatDevices)return;

const STORE="keychat.devices.v1";
const SELF="keychat.device-self.v1";

/* ---------- this device ---------- */

/* A device needs a name a person recognises in a list, and the browser will not
   tell us one. Guess from the user agent, let it be renamed, and keep it. */
const guessName=()=>{
 const u=navigator.userAgent||"";
 const platform=
  /iPhone/.test(u)?"iPhone":
  /iPad/.test(u)?"iPad":
  /Android/.test(u)?"Android phone":
  /Macintosh|Mac OS X/.test(u)?"Mac":
  /Windows/.test(u)?"Windows PC":
  /CrOS/.test(u)?"Chromebook":
  /Linux/.test(u)?"Linux PC":"This device";
 const browser=
  /CriOS|Chrome\//.test(u)?"Chrome":
  /FxiOS|Firefox\//.test(u)?"Firefox":
  /Edg\//.test(u)?"Edge":
  /Safari\//.test(u)?"Safari":"";
 return browser?platform+" · "+browser:platform;
};

const rid=()=>{
 /* crypto.randomUUID needs a secure context and is missing on older WebKit. */
 try{if(crypto.randomUUID)return crypto.randomUUID()}catch(_){}
 const b=new Uint8Array(16);
 try{crypto.getRandomValues(b)}catch(_){for(let i=0;i<16;i++)b[i]=Math.floor(Math.random()*256)}
 return [...b].map(x=>x.toString(16).padStart(2,"0")).join("");
};

const readJSON=(k,fallback)=>{try{const t=localStorage.getItem(k);return t?JSON.parse(t):fallback}catch(_){return fallback}};
const writeJSON=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){return false}};

let me=readJSON(SELF,null);
if(!me||!me.id){me={id:rid(),name:guessName()};writeJSON(SELF,me)}

/* ---------- the pairing code ---------- */

/* An SDP for a data channel is about 800 bytes of highly repetitive text, which
   deflates to roughly a third of that. Compression is attempted and the result
   is labelled, because CompressionStream is absent on older WebKit and a code
   that cannot be produced is worse than a longer one. */

const b64url=bytes=>{
 let s="";for(const b of bytes)s+=String.fromCharCode(b);
 return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
};
const unb64url=text=>{
 const s=atob(text.replace(/-/g,"+").replace(/_/g,"/"));
 const out=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);
 return out;
};

const deflate=async text=>{
 if(typeof CompressionStream!=="function")return null;
 for(const fmt of ["deflate-raw","deflate"]){
  try{
   const cs=new CompressionStream(fmt);
   const w=cs.writable.getWriter();
   w.write(new TextEncoder().encode(text));w.close();
   const buf=await new Response(cs.readable).arrayBuffer();
   return {fmt,bytes:new Uint8Array(buf)};
  }catch(_){ /* try the next format, then give up */ }
 }
 return null;
};
const inflate=async(bytes,fmt)=>{
 const ds=new DecompressionStream(fmt);
 const w=ds.writable.getWriter();
 w.write(bytes);w.close();
 return new Response(ds.readable).text();
};

/* KC1<kind><encoding>.<payload> — kind o=offer a=answer, encoding r/d/p.
   The prefix is readable so a person pasting the wrong thing gets a real error
   rather than a stack trace from atob. */
const FLAG={"deflate-raw":"r",deflate:"d"};
const UNFLAG={r:"deflate-raw",d:"deflate"};

const packCode=async(kind,sdp)=>{
 const z=await deflate(sdp);
 if(z)return "KC1"+kind+FLAG[z.fmt]+"."+b64url(z.bytes);
 return "KC1"+kind+"p."+b64url(new TextEncoder().encode(sdp));
};
const unpackCode=async code=>{
 const text=String(code||"").trim().replace(/\s+/g,"");
 const m=/^KC1([oa])([rdp])\.(.+)$/.exec(text);
 if(!m)throw new Error("That is not a Key Chat pairing code. A code starts with KC1 and has no spaces.");
 const [,kind,enc,payload]=m;
 let bytes;
 try{bytes=unb64url(payload)}catch(_){throw new Error("That pairing code is damaged — some characters are missing. Copy it again.")}
 let sdp;
 if(enc==="p")sdp=new TextDecoder().decode(bytes);
 else{
  if(typeof DecompressionStream!=="function")throw new Error("This browser cannot read a compressed pairing code. Pair from the other device instead.");
  try{sdp=await inflate(bytes,UNFLAG[enc])}catch(_){throw new Error("That pairing code is damaged and could not be read. Copy it again.")}
 }
 if(!/^v=0/m.test(sdp))throw new Error("That pairing code did not contain a connection offer. Copy the whole code.");
 return {kind:kind==="o"?"offer":"answer",sdp};
};

/* The six characters both devices display. Taken from the DTLS fingerprint in
   the SDP, which is what actually secures the channel, so matching characters
   mean a matching key — not merely a matching code. */
const shortPrint=sdp=>{
 const m=/a=fingerprint:[^ ]+ ([0-9A-Fa-f:]+)/.exec(sdp||"");
 if(!m)return "";
 const hex=m[1].replace(/:/g,"").toUpperCase();
 /* Skip look-alike characters so a person comparing two screens is never unsure. */
 const alphabet="0123456789ACDEFGHJKLMNPQRTUVWXY";
 let out="";
 for(let i=0;i<6;i++){
  const byte=parseInt(hex.slice(i*2,i*2+2),16)||0;
  out+=alphabet[byte%alphabet.length];
 }
 return out.slice(0,3)+"-"+out.slice(3);
};

/* ---------- the device registry ---------- */

/* Grants are per device and per kind. Absent means no, so a device added by an
   older version of this file never inherits a permission it was not given. */
const KINDS=["clipboard","chats","files","keys"];
const KIND_LABEL={clipboard:"Text and clipboard",chats:"Chats",files:"Files",keys:"API keys"};

const emptyGrants=()=>({clipboard:false,chats:false,files:false,keys:false});

let devices=readJSON(STORE,[]);
if(!Array.isArray(devices))devices=[];
devices=devices.map(d=>({
 id:String(d&&d.id||""),
 name:String(d&&d.name||"Unnamed device"),
 print:String(d&&d.print||""),
 added:Number(d&&d.added)||Date.now(),
 lastSeen:Number(d&&d.lastSeen)||0,
 grants:Object.assign(emptyGrants(),d&&d.grants&&typeof d.grants==="object"?d.grants:null)
})).filter(d=>d.id);

const save=()=>writeJSON(STORE,devices);
const find=id=>devices.find(d=>d.id===id)||null;

const listeners=new Set();
const emit=(type,detail)=>{
 const ev={type,...detail};
 for(const fn of listeners){try{fn(ev)}catch(_){}}
 try{window.dispatchEvent(new CustomEvent("keychat-devices",{detail:ev}))}catch(_){}
};

/* ---------- live connections ---------- */

const live=new Map();   /* device id -> {pc, ch} */
const pending=new Map(); /* pairing id -> session being set up */

const CHUNK=16*1024;            /* well under every browser's message limit */
const BUFFER_HIGH=1024*1024;    /* pause sending above this, resume when drained */

const state=id=>{
 const c=live.get(id);
 if(!c)return "offline";
 if(c.ch&&c.ch.readyState==="open")return "connected";
 if(c.pc&&c.pc.connectionState==="failed")return "failed";
 return "connecting";
};

const closeLink=id=>{
 const c=live.get(id);
 if(!c)return;
 try{c.ch&&c.ch.close()}catch(_){}
 try{c.pc&&c.pc.close()}catch(_){}
 live.delete(id);
 emit("link",{id,state:"offline"});
};

/* A peer connection with no ICE servers. See the note at the top of this file. */
const newPC=()=>new RTCPeerConnection({iceServers:[]});

/* Non-trickle ICE: the whole candidate set has to be inside the SDP, because
   there is no channel to send a late candidate over. Host-only gathering
   finishes in milliseconds, so the wait is short and the timeout is a guard
   against a browser that never fires the completion event. */
const gathered=pc=>new Promise(resolve=>{
 if(pc.iceGatheringState==="complete")return resolve();
 let done=false;
 const finish=()=>{if(done)return;done=true;clearTimeout(timer);pc.removeEventListener("icecandidate",onCand);resolve()};
 const onCand=e=>{if(!e.candidate)finish()};
 pc.addEventListener("icecandidate",onCand);
 const timer=setTimeout(finish,3000);
 pc.addEventListener("icegatheringstatechange",()=>{if(pc.iceGatheringState==="complete")finish()});
});

/* ---------- the wire format ---------- */

/* Text frames are JSON. A file is announced in a JSON frame, then its bytes
   follow as binary chunks, so a large transfer never has to be held in a string
   and the receiver always knows what it is assembling. */

const incoming=new Map(); /* transfer id -> {meta, parts, got} */

const handleFrame=(deviceId,raw)=>{
 const dev=find(deviceId);
 if(!dev)return;
 dev.lastSeen=Date.now();save();

 if(typeof raw!=="string"){
  /* binary: the chunk belongs to whichever transfer is open on this device */
  const t=incoming.get(deviceId);
  if(!t)return;
  const bytes=raw instanceof ArrayBuffer?new Uint8Array(raw):new Uint8Array(raw.buffer||raw);
  t.parts.push(bytes);t.got+=bytes.length;
  emit("progress",{id:deviceId,name:t.meta.name,got:t.got,total:t.meta.size,direction:"in"});
  if(t.got>=t.meta.size){
   incoming.delete(deviceId);
   const blob=new Blob(t.parts,{type:t.meta.mime||"application/octet-stream"});
   emit("file",{id:deviceId,from:dev.name,name:t.meta.name,size:blob.size,blob});
  }
  return;
 }

 let msg;
 try{msg=JSON.parse(raw)}catch(_){return}
 if(!msg||typeof msg.t!=="string")return;

 /* A sender can only deliver what this device granted that device. Checking on
    receipt as well as on send is the half that matters: the other side's
    settings are not ours to trust. */
 const allowed=kind=>dev.grants&&dev.grants[kind]===true;

 switch(msg.t){
  case "hello":
   if(typeof msg.name==="string"&&msg.name.trim()){dev.name=msg.name.trim().slice(0,60);save()}
   emit("link",{id:deviceId,state:"connected"});
   break;
  case "text":
   if(!allowed("clipboard"))return send(deviceId,{t:"refused",kind:"clipboard"});
   emit("text",{id:deviceId,from:dev.name,text:String(msg.text||"").slice(0,100000)});
   break;
  case "chat":
   if(!allowed("chats"))return send(deviceId,{t:"refused",kind:"chats"});
   emit("chat",{id:deviceId,from:dev.name,chat:msg.chat});
   break;
  case "keys":
   if(!allowed("keys"))return send(deviceId,{t:"refused",kind:"keys"});
   emit("keys",{id:deviceId,from:dev.name,keys:msg.keys});
   break;
  case "file-start":
   if(!allowed("files"))return send(deviceId,{t:"refused",kind:"files"});
   if(!msg.name||!(msg.size>=0))return;
   if(msg.size>512*1024*1024)return send(deviceId,{t:"refused",kind:"files",why:"too big"});
   incoming.set(deviceId,{meta:{name:String(msg.name).slice(0,200),size:Number(msg.size),mime:String(msg.mime||"")},parts:[],got:0});
   break;
  case "refused":
   emit("refused",{id:deviceId,from:dev.name,kind:String(msg.kind||""),why:String(msg.why||"")});
   break;
 }
};

const send=(id,obj)=>{
 const c=live.get(id);
 if(!c||!c.ch||c.ch.readyState!=="open")return false;
 try{c.ch.send(JSON.stringify(obj));return true}catch(_){return false}
};

const wire=(deviceId,pc,ch)=>{
 ch.binaryType="arraybuffer";
 ch.bufferedAmountLowThreshold=CHUNK*4;
 live.set(deviceId,{pc,ch});

 ch.onopen=()=>{
  const dev=find(deviceId);
  if(dev){dev.lastSeen=Date.now();save()}
  send(deviceId,{t:"hello",name:me.name});
  emit("link",{id:deviceId,state:"connected"});
 };
 ch.onmessage=e=>handleFrame(deviceId,e.data);
 ch.onclose=()=>{live.delete(deviceId);emit("link",{id:deviceId,state:"offline"})};
 ch.onerror=()=>emit("link",{id:deviceId,state:"failed"});

 pc.onconnectionstatechange=()=>{
  if(pc.connectionState==="failed"||pc.connectionState==="closed"){
   live.delete(deviceId);
   emit("link",{id:deviceId,state:pc.connectionState==="failed"?"failed":"offline"});
  }
 };
};

/* ---------- pairing ---------- */

/* Step 1, on the device that starts: produce a code to carry to the other one. */
const offer=async()=>{
 const pc=newPC();
 const ch=pc.createDataChannel("kc",{ordered:true});
 const sdp=await (async()=>{
  const d=await pc.createOffer();
  await pc.setLocalDescription(d);
  await gathered(pc);
  return pc.localDescription.sdp;
 })();
 const pairId=rid();
 pending.set(pairId,{pc,ch,role:"offer",print:shortPrint(sdp)});
 return {pairId,code:await packCode("o",sdp),print:shortPrint(sdp)};
};

/* Step 2, on the second device: take that code, return one to carry back. */
const accept=async code=>{
 const {kind,sdp}=await unpackCode(code);
 if(kind!=="answer"){
  if(kind!=="offer")throw new Error("That code is not an invitation.");
 }
 const pc=newPC();
 const got=new Promise(resolve=>{pc.ondatachannel=e=>resolve(e.channel)});
 await pc.setRemoteDescription({type:"offer",sdp});
 const answer=await pc.createAnswer();
 await pc.setLocalDescription(answer);
 await gathered(pc);
 const answerSdp=pc.localDescription.sdp;

 /* The fingerprint shown to the person is the remote one, so both devices read
    the same six characters: each displays the fingerprint of the side that made
    the invitation. */
 const print=shortPrint(sdp);
 const id=rid();
 const dev={id,name:"New device",print,added:Date.now(),lastSeen:0,grants:emptyGrants()};
 devices.push(dev);save();

 got.then(ch=>wire(id,pc,ch));
 emit("added",{id,device:dev});
 return {id,code:await packCode("a",answerSdp),print};
};

/* Step 3, back on the first device: paste the returned code and the link forms. */
const complete=async(pairId,code)=>{
 const session=pending.get(pairId);
 if(!session)throw new Error("That pairing has expired. Start again from Add a device.");
 const {kind,sdp}=await unpackCode(code);
 if(kind!=="answer")throw new Error("That is the invitation code, not the reply. Paste the code the other device showed you after it read yours.");
 await session.pc.setRemoteDescription({type:"answer",sdp});
 pending.delete(pairId);

 const id=rid();
 const dev={id,name:"New device",print:session.print,added:Date.now(),lastSeen:0,grants:emptyGrants()};
 devices.push(dev);save();
 wire(id,session.pc,session.ch);
 emit("added",{id,device:dev});
 return {id,print:session.print};
};

const cancelPair=pairId=>{
 const s=pending.get(pairId);
 if(!s)return;
 try{s.ch&&s.ch.close()}catch(_){}
 try{s.pc&&s.pc.close()}catch(_){}
 pending.delete(pairId);
};

/* ---------- sending ---------- */

const requireGrant=(id,kind)=>{
 const dev=find(id);
 if(!dev)throw new Error("That device is not linked.");
 if(dev.grants[kind]!==true)throw new Error(KIND_LABEL[kind]+" is turned off for "+dev.name+". Turn it on for that device first.");
 if(state(id)!=="connected")throw new Error(dev.name+" is not connected. Both devices need Key Chat open on the same Wi-Fi.");
 return dev;
};

const sendText=(id,text)=>{
 requireGrant(id,"clipboard");
 if(!send(id,{t:"text",text:String(text)}))throw new Error("That did not send. The link dropped.");
 return true;
};

const sendChat=(id,chat)=>{
 requireGrant(id,"chats");
 if(!send(id,{t:"chat",chat}))throw new Error("That did not send. The link dropped.");
 return true;
};

const sendKeys=(id,keys)=>{
 requireGrant(id,"keys");
 if(!send(id,{t:"keys",keys}))throw new Error("That did not send. The link dropped.");
 return true;
};

/* Files go out in chunks, pausing whenever the channel's buffer fills. Without
   the pause a large file grows the buffer until the browser tears the channel
   down, which looks to a person like a transfer that stopped for no reason. */
const sendFile=async(id,file)=>{
 requireGrant(id,"files");
 const c=live.get(id);
 send(id,{t:"file-start",name:file.name,size:file.size,mime:file.type||""});

 const drain=()=>new Promise(resolve=>{
  if(c.ch.bufferedAmount<BUFFER_HIGH)return resolve();
  const on=()=>{c.ch.removeEventListener("bufferedamountlow",on);resolve()};
  c.ch.addEventListener("bufferedamountlow",on);
 });

 let sent=0;
 const total=file.size;
 while(sent<total){
  if(c.ch.readyState!=="open")throw new Error("The link dropped part way through. Nothing was saved on the other device.");
  await drain();
  const slice=file.slice(sent,Math.min(sent+CHUNK,total));
  const buf=await slice.arrayBuffer();
  c.ch.send(buf);
  sent+=buf.byteLength;
  emit("progress",{id,name:file.name,got:sent,total,direction:"out"});
 }
 return true;
};

/* ---------- registry edits ---------- */

const rename=(id,name)=>{
 const dev=find(id);if(!dev)return false;
 dev.name=String(name||"").trim().slice(0,60)||dev.name;
 save();emit("changed",{id,device:dev});return true;
};

const grant=(id,kind,on)=>{
 if(!KINDS.includes(kind))return false;
 const dev=find(id);if(!dev)return false;
 dev.grants[kind]=!!on;
 save();emit("changed",{id,device:dev});return true;
};

const forget=id=>{
 closeLink(id);
 const before=devices.length;
 devices=devices.filter(d=>d.id!==id);
 if(devices.length===before)return false;
 save();emit("removed",{id});return true;
};

const renameSelf=name=>{
 me.name=String(name||"").trim().slice(0,60)||me.name;
 writeJSON(SELF,me);
 for(const d of devices)send(d.id,{t:"hello",name:me.name});
 emit("self",{self:{...me}});
 return me.name;
};

/* ---------- what the rest of the app sees ---------- */

window.KeyChatDevices={
 /* capability, so a surface can explain itself rather than fail silently */
 supported:typeof RTCPeerConnection==="function",
 kinds:KINDS.slice(),
 kindLabel:k=>KIND_LABEL[k]||k,

 get self(){return {...me}},
 renameSelf,

 list(){return devices.map(d=>({...d,grants:{...d.grants},state:state(d.id)}))},
 get(id){const d=find(id);return d?{...d,grants:{...d.grants},state:state(d.id)}:null},
 state,

 offer,accept,complete,cancelPair,
 rename,grant,forget,closeLink,

 sendText,sendChat,sendKeys,sendFile,

 on(fn){if(typeof fn==="function")listeners.add(fn);return()=>listeners.delete(fn)},

 /* exposed for the test suite: the codec is the part most worth checking, and
    it is pure, so it can be exercised without a peer connection */
 _codec:{packCode,unpackCode,shortPrint,b64url,unb64url}
};
})();
