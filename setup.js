/* KC setup: makes KC dependable for every person, not just the owner.
   The no-key models are shared by everyone, so they run out at busy times. A free key is the person's
   own allowance on their own account (Groq: about 1,000 requests a day per model on the free plan,
   Gemini: free Flash-Lite, reads photos; both checked 2026-12-02). KC's own model is the offline
   backstop. Shown once after the password is created, and from any "busy" error card. */
(()=>{
const SEEN="kc-setup-v1";
const STEPS=[
  {p:"groq",   title:"Groq · fast answers",  note:"Free, no card. Your own allowance, about 1,000 messages a day per model.", get:"https://console.groq.com/keys"},
  {p:"google", title:"Google Gemini · reads photos", note:"Free key from Google AI Studio. Lets KC read photos and documents.", get:"https://aistudio.google.com/apikey"}
];
const ok=p=>{ try{ return !!S.keys?.[p]?.ok; }catch(_){ return false; } };
const errOf=p=>{ try{ return S.keys?.[p]?.err||""; }catch(_){ return ""; } };
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let el;
function phoneLine(){
  const P=window.kcPhone; if(!P) return "";
  if(P.ready) return `<div class="su-ok">✓ KC's own model is on this phone</div>`;
  const mb=(P.SIZES?.[P.size]||{}).mb||"";
  return `<button class="btn ghost" id="suPhone" type="button">Download KC's own model${mb?` (${mb} MB, once)`:""}</button>`;
}
function render(){
  const done=STEPS.filter(s=>ok(s.p)).length;
  el.querySelector(".su-body").innerHTML=`
    <h2>Make KC answer every time</h2>
    <p class="su-lead">The free shared models get busy when everyone uses them. A free key gives you <b>your own</b> allowance. It takes about a minute, needs no card, and the key stays on this phone.</p>
    ${STEPS.map(s=>`<div class="su-step" data-p="${s.p}">
      <div class="su-t">${ok(s.p)?"✓ ":""}${esc(s.title)}</div><div class="su-n">${esc(s.note)}</div>
      ${ok(s.p)?`<div class="su-ok">Connected</div>`:`
      <a class="btn ghost su-get" href="${s.get}" target="_blank" rel="noopener">1 · Get your free key</a>
      <div class="su-row"><input class="field" data-key type="password" placeholder="2 · Paste the key here" autocomplete="off" spellcheck="false"><button class="btn" data-test type="button">Save</button></div>
      ${errOf(s.p)?`<div class="su-err">${esc(errOf(s.p))}</div>`:""}`}
    </div>`).join("")}
    <div class="su-step"><div class="su-t">KC's own model · works offline</div><div class="su-n">Runs on this phone with no server, so KC still answers with no signal.</div>${phoneLine()}</div>
    <button class="btn" id="suDone" type="button">${done?"Done":"Skip for now"}</button>`;
}
function open(){
  if(!el){ el=document.createElement("div"); el.className="ov"; el.id="kcSetup"; el.innerHTML=`<div class="su-card"><div class="su-body"></div></div>`; document.body.appendChild(el);
    el.addEventListener("click",async e=>{
      const t=e.target;
      if(t.closest("#suDone")){ try{ localStorage.setItem(SEEN,"1"); }catch(_){}; el.classList.remove("show"); return; }
      const save=t.closest("[data-test]");
      if(save){ const card=save.closest(".su-step"), p=card.dataset.p;
        if(!card.querySelector("[data-key]").value.trim()) return;
        save.textContent="Checking…"; save.disabled=true;
        try{ await testProvider(p, card); }catch(_){}
        if(ok(p) && typeof S!=="undefined" && S.mode==="fixed") S.mode="auto";
        render(); return; }
      if(t.closest("#suPhone")&&window.kcPhone){ const b=t.closest("#suPhone"); b.disabled=true;
        const off=kcPhone.on(st=>{ b.textContent=st.error?"Couldn't download: "+st.error:st.ready?"Ready":"Downloading "+(st.pct||0)+"%"; if(st.error){ b.disabled=false; off(); } });
        kcPhone.load().then(()=>{ off(); render(); }).catch(()=>{}); }
    });
  }
  render(); el.classList.add("show");
}
window.kcSetup={open, needed:()=>!STEPS.some(s=>ok(s.p))};
document.addEventListener("click",e=>{ if(e.target.closest("[data-kcsetup]")){ e.preventDefault(); open(); } });
/* First run: once the password screen is gone, if no free key is set yet. Automated test browsers skip it. */
function first(){
  try{ if(localStorage.getItem(SEEN)) return; }catch(_){ return; }
  if(document.querySelector("#lock.show,#recov.show,#welcome.show")) return setTimeout(first,1500);
  if(!window.kcSetup.needed()){ try{ localStorage.setItem(SEEN,"1"); }catch(_){}; return; }
  open();
}
if(!navigator.webdriver) setTimeout(first,1800);
})();
