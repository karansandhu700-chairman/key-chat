/* KC Voice with live video: talk to KC while it sees what your camera sees.
   A Camera button joins talk mode (both the in-chat bar and the full screen). While the camera is on,
   each time you finish speaking KC takes the current camera picture and sends it with your words,
   so a vision model answers about what is in front of you ("what is this plant?", "read this bill").
   Front/back switch, small live preview, camera turns off when talk mode ends.
   Pictures go only to the AI provider that answers, like any attached photo. */
(function(){
"use strict";
if(window.__kcLiveVideo) return; window.__kcLiveVideo=true;
if(typeof vTurn!=="function"||typeof vStop!=="function") return;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
let cam=null, facing="environment", video=null, box=null, frames=0;

const css=document.createElement("style");
css.textContent=`#kcCamBox{position:fixed;z-index:10001;right:12px;top:calc(env(safe-area-inset-top,0px) + 70px);width:120px;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px #0005;background:#000}
#kcCamBox[hidden]{display:none!important}
#kcCamBox video{display:block;width:100%;height:160px;object-fit:cover}
#kcCamBox .cb{display:flex}#kcCamBox .cb button{flex:1;border:0;padding:6px 0;background:#111;color:#fff;font:inherit;font-size:12px}
#kcCamBox.big{width:min(86vw,340px);right:50%;transform:translateX(50%);top:calc(env(safe-area-inset-top,0px) + 14px)}
#kcCamBox.big video{height:min(40vh,340px)}
#vfull.kc-cam{justify-content:flex-end!important;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 40px)}
#vfull.kc-cam .orb{width:80px!important;height:80px!important;margin:0 auto 6px}
.kcCamBtn{border:1px solid currentColor;border-radius:999px;padding:6px 12px;background:none;color:inherit;font:inherit;font-size:14px;margin-left:6px}
.kcCamBtn.on{background:#e8f0ff;color:#1d3fa8;border-color:#1d3fa8}`;
document.head.appendChild(css);

function ui(){
  if(box) return;
  box=document.createElement("div"); box.id="kcCamBox"; box.hidden=true;
  box.innerHTML=`<video playsinline muted autoplay aria-label="${tr("Camera preview")}"></video><div class="cb"><button type="button" data-k="flip">${tr("Flip")}</button><button type="button" data-k="off">${tr("Camera off")}</button></div>`;
  document.body.appendChild(box); video=box.querySelector("video");
  box.addEventListener("click",e=>{ const b=e.target.closest("[data-k]"); if(!b) return; if(b.dataset.k==="flip"){ facing=facing==="environment"?"user":"environment"; start(); } else stop(); });
  for(const host of [document.getElementById("vbar"),document.getElementById("vfull")]){
    if(!host) continue;
    const b=document.createElement("button"); b.type="button"; b.className="kcCamBtn"; b.textContent="📷 "+tr("Camera");
    b.addEventListener("click",e=>{ e.stopPropagation(); cam?stop():start(); });
    const end=host.querySelector("#vend,#vfullEnd"); host.insertBefore(b,end||null);
  }
}
function paint(){
  document.querySelectorAll(".kcCamBtn").forEach(b=>{ b.classList.toggle("on",!!cam); b.textContent="📷 "+tr(cam?"Camera on":"Camera"); });
  const full=document.getElementById("vfull"), big=!!(cam&&full&&full.classList.contains("show"));
  if(full) full.classList.toggle("kc-cam",big);
  if(box){ box.hidden=!cam; box.classList.toggle("big",big); }
}
async function start(){
  ui();
  try{
    if(cam) cam.getTracks().forEach(t=>t.stop());
    cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}},audio:false});
    video.srcObject=cam; await video.play().catch(()=>{});
    try{ toast(tr("Camera on. KC will see what you show it each time you speak.")); }catch(_){}
  }catch(e){ cam=null; try{ toast(tr("Camera blocked. Allow it in your browser settings.")); }catch(_){} }
  paint();
}
function stop(){ if(cam) cam.getTracks().forEach(t=>t.stop()); cam=null; if(video) video.srcObject=null; paint(); }
function frame(){
  if(!cam||!video||!video.videoWidth) return null;
  const max=896, sc=Math.min(1,max/Math.max(video.videoWidth,video.videoHeight));
  const c=document.createElement("canvas"); c.width=Math.round(video.videoWidth*sc); c.height=Math.round(video.videoHeight*sc);
  c.getContext("2d").drawImage(video,0,0,c.width,c.height); return c.toDataURL("image/jpeg",.8);
}
/* each spoken turn carries the current camera picture */
const prevTurn=vTurn;
vTurn=async function(text){
  if(cam&&text){ const d=frame(); if(d){ frames++; try{ pendingAtt.push({kind:"img",name:"camera-"+frames+".jpg",data:d}); }catch(_){} } }
  return prevTurn.apply(this,arguments);
};
const prevStop=vStop;
vStop=function(){ stop(); return prevStop.apply(this,arguments); };
/* the End buttons were bound to the original vStop at load time, so watch them too */
document.addEventListener("click",e=>{ if(e.target.closest&&e.target.closest("#vend,#vfullEnd")) stop(); },true);
const vb=document.getElementById("voiceBtn"); if(vb) vb.addEventListener("click",()=>setTimeout(()=>{ ui(); paint(); },50));
window.kcLiveVideo={start,stop,frame,get on(){ return !!cam; }};
})();
