/* KC Deep research: type "/research <question>" in chat.
   1. plans 4-5 focused web searches for the question
   2. runs them one after another through KC's search-capable models, showing progress
   3. writes a structured report from the findings, with numbered citations [n] and a Sources list
   Uses the same router and keys as normal chat (web search needs KC Pro or a free Groq key).
   The report can be saved with /pdf or /docx like any other answer. */
(function(){
"use strict";
if(window.__kcResearch) return; window.__kcResearch=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const URL_RE=/https?:\/\/[^\s<>"')\]]+/g;

function parseList(t){
  try{ const m=String(t).match(/\[[\s\S]*\]/); if(m){ const a=JSON.parse(m[0]); if(Array.isArray(a)) return a.map(String).map(s=>s.trim()).filter(Boolean); } }catch(_){}
  return String(t).split("\n").map(s=>s.replace(/^[\s\-*\d.)"]+|"\s*,?$/g,"").trim()).filter(s=>s.length>8);
}
function cleanUrl(u){ return u.replace(/[.,;:]+$/,""); }

async function run(question){
  question=String(question||"").trim();
  if(!question){ try{ toast(tr("Type a question after /research, e.g. /research sweet shop marketing ideas in Punjab")); }catch(_){} return; }
  if(typeof routeChat!=="function"||typeof ensureChat!=="function") return;
  const c=ensureChat("Research: "+question);
  c.msgs.push({role:"user",content:"/research "+question});
  const ai={role:"assistant",content:"",ts:Date.now()}; c.msgs.push(ai);
  const ctl=new AbortController(); try{ setBusy(ctl); }catch(_){}
  const steps=[]; const show=()=>{ ai.content="🔎 **"+tr("Deep research")+"**\n\n"+steps.map(s=>"- "+s).join("\n"); try{ renderAll(); }catch(_){} };
  try{
    /* 1. plan */
    steps.push(tr("Planning the searches…")); show();
    let qs=[];
    try{
      const plan=await routeChat([{role:"system",content:"You plan web research. Reply ONLY with a JSON array of 4 or 5 short, specific web search queries that together answer the user's question from different angles (facts and numbers, recent news, comparisons, expert or official sources). Use the user's language for local topics."},{role:"user",content:question}],{vision:false,search:false},()=>{},ctl.signal);
      qs=parseList(plan.text).slice(0,5);
    }catch(e){ if(ctl.signal.aborted) throw e; }
    if(qs.length<3) qs=[question,question+" latest 2026",question+" statistics data",question+" comparison"];
    steps[0]="✓ "+tr("Planned")+" "+qs.length+" "+tr("searches"); show();

    /* 2. search */
    const findings=[], sources=[]; let keyProblem=false;
    for(let i=0;i<qs.length&&!ctl.signal.aborted;i++){
      steps.push(tr("Searching")+` ${i+1}/${qs.length}: ${qs[i]}`); show();
      try{
        const r=await routeChat([{role:"user",content:"Search the web for: "+qs[i]+"\nReturn the most important facts with numbers and dates, in short bullet points. After each fact put its source as [Source: URL]. Only include facts you found."}],{vision:false,search:true},()=>{},ctl.signal);
        const text=(r.text||"").slice(0,6000);
        for(const u of (text.match(URL_RE)||[]).map(cleanUrl)) if(!sources.includes(u)) sources.push(u);
        findings.push({q:qs[i],text});
        steps[steps.length-1]="✓ "+qs[i];
      }catch(e){
        if(ctl.signal.aborted) throw e;
        if(e.fix==="key"||/key/i.test(e.message||"")) keyProblem=true;
        steps[steps.length-1]="✗ "+qs[i]+" — "+tr("no result");
      }
      show();
    }
    if(!findings.length){
      ai.content=keyProblem
        ? "🔑 **"+tr("Deep research needs web search")+"**\n\n"+tr("Turn it on with KC Pro, or add a free Groq key in Settings → AI providers, then try again.")
        : "⚠️ "+tr("None of the searches returned results right now. Try again in a minute.");
      return;
    }

    /* 3. write the report */
    steps.push(tr("Writing the report…")); show();
    const numbered=sources.slice(0,30).map((u,i)=>`[${i+1}] ${u}`).join("\n");
    const notes=findings.map(f=>"### "+f.q+"\n"+f.text).join("\n\n").slice(0,24000);
    const head="🔎 **"+tr("Deep research")+"** · "+findings.length+" "+tr("searches")+" · "+sources.length+" "+tr("sources")+"\n\n";
    const r=await routeChat([
      {role:"system",content:"You write research reports from search notes. Structure: a title (# ), a 3-5 sentence Summary, then 3-6 sections with ## headings, then 'Key takeaways' as bullets. Cite sources with numbers like [3] that match the numbered source list. Use ONLY facts from the notes; if the notes disagree, say so; if something is unknown, say it is unknown. Write in the language of the question. Do not add your own Sources list (it is added automatically)."},
      {role:"user",content:"QUESTION: "+question+"\n\nNUMBERED SOURCES:\n"+(numbered||"(none found)")+"\n\nSEARCH NOTES:\n"+notes}
    ],{vision:false,search:false},t=>{ ai.content=head+t; try{ renderAll(); }catch(_){} },ctl.signal);
    let body=(r.text||"").trim()||findings.map(f=>"## "+f.q+"\n"+f.text).join("\n\n");
    ai.content=head+body+(sources.length?"\n\n---\n**"+tr("Sources")+"**\n"+sources.slice(0,30).map((u,i)=>`${i+1}. ${u}`).join("\n"):"")+"\n\n_"+tr("Type /pdf to save this report as a PDF, or /docx for Word.")+"_";
    ai.model=r.meta&&r.meta.model;
  }catch(e){
    ai.content=ctl.signal.aborted?(ai.content+"\n\n_"+tr("Stopped.")+"_"):("⚠️ "+tr("Research stopped: ")+(e.message||e));
  }finally{
    try{ setBusy(null); }catch(_){}
    c.updated=Date.now(); try{ save(); renderAll(); }catch(_){}
  }
}
window.kcDeepResearch=run;
})();
