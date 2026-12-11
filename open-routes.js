/* KC open routes: the "+ Add any provider or router" form in Settings → AI providers.
   The provider logic lives in index.html (kcAddMine, kcRestoreMine); this file only wires the form. */
(function(){
"use strict";
if(window.__kcOpenRoutes) return; window.__kcOpenRoutes=true;
if(typeof kcAddMine!=="function"||typeof renderSettings!=="function") return;
const q=s=>document.querySelector(s);
const btn=q("#addProvBtn"), form=q("#addProvForm"); if(!btn||!form) return;

const css=document.createElement("style");
css.textContent=`.addprov{margin:6px 0 12px}.addprov #addProvBtn{width:100%}
#addProvForm{margin-top:8px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
#addProvPresets{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
#addProvPresets button{border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:14px;background:var(--bg)}
#addProvPresets button.on{border-color:var(--accent);font-weight:600}`;
document.head.appendChild(css);

const presets=q("#addProvPresets");
presets.innerHTML=(window.ROUTE_PRESETS||ROUTE_PRESETS).map(([n,u])=>`<button type="button" data-n="${n}" data-u="${u}">${n}</button>`).join("");
presets.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
  presets.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
  q("#addProvName").value=b.dataset.n; q("#addProvBase").value=b.dataset.u; q("#addProvErr").textContent=""; });

function close(){ form.hidden=true; btn.hidden=false; q("#addProvName").value=""; q("#addProvBase").value=""; q("#addProvErr").textContent=""; presets.querySelectorAll(".on").forEach(x=>x.classList.remove("on")); }
btn.addEventListener("click",()=>{ form.hidden=false; btn.hidden=true; setTimeout(()=>q("#addProvBase").focus(),30); });
q("#addProvX").addEventListener("click",close);
q("#addProvGo").addEventListener("click",()=>{
  const r=kcAddMine(q("#addProvName").value,q("#addProvBase").value);
  if(!/^my_/.test(r)){ q("#addProvErr").textContent=r; return; }
  close(); try{ openGroups.add("mine"); }catch(_){}
  renderSettings(); if(typeof reopen==="function") reopen(r);
  const card=document.querySelector(`.prov[data-p="${r}"]`); if(card){ card.scrollIntoView({block:"center"}); const k=card.querySelector("[data-key]"); if(k) k.focus(); }
  if(typeof toast==="function") toast("Added. Paste the key, then Save & test.");
});
})();
