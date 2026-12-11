/* KC Study mode: "/study <topic>" turns the chat into a patient tutor.
   It finds out the learner's level, teaches one small step at a time, asks the learner to try,
   gives hints before answers, and checks understanding with short quizzes.
   "/study off" (or the Exit button on the chip) returns the chat to normal. */
(function(){
"use strict";
if(window.__kcStudy) return; window.__kcStudy=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };

const RULE=`STUDY MODE IS ON. You are a patient tutor, not an answer machine.
- First, if you don't know it yet, ask one short question about the learner's level or goal (exam, class, job, curiosity).
- Teach one small step at a time in plain words with a simple example, then ask the learner to try or to answer a question. Wait for their reply.
- When they are stuck, give a hint first; give the full answer only after they try or ask for it.
- Every few steps, give a 3-question quiz (multiple choice or short answer). Mark their answers, explain mistakes kindly, and say what to review.
- For homework, guide them to the answer instead of writing it for them.
- Keep each reply short. Use the learner's language (Hindi, Hinglish, Punjabi or English as they write).`;
(window.kcExtraRules=window.kcExtraRules||[]).push(c=>c&&c.study?RULE:"");

const css=document.createElement("style");
css.textContent=`#kcStudyChip{display:flex;align-items:center;gap:8px;margin:0 auto 6px;padding:4px 6px 4px 12px;border-radius:999px;background:#e9f3ec;color:#14532d;font-size:13px;width:max-content;max-width:92%}
#kcStudyChip[hidden]{display:none}#kcStudyChip button{border:0;border-radius:999px;padding:3px 10px;background:#fff;color:#14532d;font:inherit;font-size:12px}`;
document.head.appendChild(css);

function chip(){
  const box=document.querySelector(".composer"); if(!box) return;
  let el=document.getElementById("kcStudyChip");
  if(!el){ el=document.createElement("div"); el.id="kcStudyChip"; el.innerHTML=`🎓 <span>${tr("Study mode")}</span><button type="button">${tr("Exit")}</button>`;
    el.querySelector("button").addEventListener("click",()=>stop()); box.insertBefore(el,box.firstChild); }
  let c=null; try{ c=curChat(); }catch(_){}
  el.hidden=!(c&&c.study);
}
function stop(){
  let c=null; try{ c=curChat(); }catch(_){} if(!c) return;
  c.study=false; try{ save(); toast(tr("Study mode off")); }catch(_){} chip();
}
/* returns true when it handled the message */
function handle(text){
  const m=/^\/study\b\s*(.*)$/i.exec(String(text||"").trim()); if(!m) return false;
  const topic=m[1].trim();
  if(/^(off|stop|exit|end)$/i.test(topic)){ stop(); return true; }
  try{ newChat(); }catch(_){}
  const c=ensureChat(tr("Study")+": "+(topic||tr("new topic"))); c.study=true; try{ save(); }catch(_){} chip();
  send(topic?("I want to learn: "+topic):"I want to study something. Ask me what.");
  return true;
}
function boot(){
  if(!(window.__keychat&&window.__keychat.ready)) return setTimeout(boot,200);
  if(typeof renderAll==="function"){ const prev=renderAll; renderAll=function(){ prev.apply(this,arguments); try{ chip(); }catch(_){} }; }
  chip();
}
boot();
window.kcStudy={handle,stop};
})();
