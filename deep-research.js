/* KC Deep research: "/research <question>" (deep) or "/research quick <question>" (fast).
   Deep:  plans 8-10 web searches and runs them 3 at a time, then a second round of follow-up
          searches aimed at gaps and contradictions, then opens the most useful source pages and
          reads them in full, then writes a long structured report with numbered citations,
          a "What is uncertain" section and a Sources list.
   Quick: 4 searches and a short report.
   Uses KC's router: searching needs a search-capable model (KC Pro, or a free Groq key).
   The report can be saved with /pdf or /docx like any other answer. */
(function(){
"use strict";
if(window.__kcResearch) return; window.__kcResearch=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const URL_RE=/https?:\/\/[^\s<>"')\]]+/g;
const host=u=>{ try{ return new URL(u).hostname.replace(/^www\./,""); }catch(_){ return u; } };

function parseList(t){
  try{ const m=String(t).match(/\[[\s\S]*\]/); if(m){ const a=JSON.parse(m[0]); if(Array.isArray(a)) return a.map(String).map(s=>s.trim()).filter(Boolean); } }catch(_){}
  return String(t).split("\n").map(s=>s.replace(/^[\s\-*\d.)"]+|"\s*,?$/g,"").trim()).filter(s=>s.length>8);
}
const cleanUrl=u=>u.replace(/[.,;:]+$/,"");

async function run(input){
  let question=String(input||"").trim(), quick=false;
  const qm=/^quick\b\s*(.*)$/i.exec(question); if(qm){ quick=true; question=qm[1].trim(); }
  if(!question){ try{ toast(tr("Type a question after /research, e.g. /research sweet shop marketing ideas in Punjab")); }catch(_){} return; }
  if(typeof routeChat!=="function"||typeof ensureChat!=="function") return;
  const c=ensureChat("Research: "+question);
  c.msgs.push({role:"user",content:"/research "+(quick?"quick ":"")+question});
  const ai={role:"assistant",content:"",ts:Date.now()}; c.msgs.push(ai);
  const ctl=new AbortController(); try{ setBusy(ctl); }catch(_){}
  const steps=[]; const title="🔎 **"+tr(quick?"Quick research":"Deep research")+"**";
  const show=()=>{ ai.content=title+"\n\n"+steps.map(s=>"- "+s).join("\n"); try{ renderAll(); }catch(_){} };
  const ask=(msgs,search,onTok)=>routeChat(msgs,{vision:false,search},onTok||(()=>{}),ctl.signal);
  const findings=[], sources=[]; let keyProblem=false, failedPages=0;
  const addSources=text=>{ for(const u of (String(text).match(URL_RE)||[]).map(cleanUrl)) if(!sources.includes(u)) sources.push(u); };

  async function searchOne(q){
    const i=steps.push("… "+q)-1; show();
    try{
      const r=await ask([{role:"user",content:"Search the web for: "+q+"\nReturn the most important facts with numbers and dates, in short bullet points. After each fact put its source as [Source: URL]. Only include facts you actually found."}],true);
      const text=(r.text||"").slice(0,6000); addSources(text); findings.push({q,text}); steps[i]="✓ "+q;
    }catch(e){
      if(ctl.signal.aborted) throw e;
      if(e.fix==="key"||/key/i.test(e.message||"")) keyProblem=true;
      steps[i]="✗ "+q+" — "+tr("no result");
    }
    show();
  }
  async function batch(qs){ for(let i=0;i<qs.length&&!ctl.signal.aborted;i+=3) await Promise.all(qs.slice(i,i+3).map(searchOne)); }

  try{
    /* 1. plan */
    steps.push(tr("Planning the searches…")); show();
    const want=quick?4:9; let qs=[];
    try{
      const plan=await ask([{role:"system",content:`You plan web research. Reply ONLY with a JSON array of ${want} short, specific web search queries that together answer the user's question from different angles: key facts and numbers, recent news (this year), official or expert sources, comparisons and alternatives, costs, risks or criticism, and local context if the question is local. Use the user's language for local topics.`},{role:"user",content:question}],false);
      qs=parseList(plan.text).slice(0,want);
    }catch(e){ if(ctl.signal.aborted) throw e; }
    if(qs.length<3) qs=[question,question+" latest news",question+" statistics data",question+" comparison alternatives",question+" cost",question+" risks problems"].slice(0,want);
    steps[0]="✓ "+tr("Planned")+" "+qs.length+" "+tr("searches"); show();

    /* 2. search round 1 */
    await batch(qs);
    if(!findings.length){
      ai.content=keyProblem
        ? "🔑 **"+tr("Deep research needs web search")+"**\n\n"+tr("Turn it on with KC Pro, or add a free Groq key in Settings → AI providers, then try again.")
        : "⚠️ "+tr("None of the searches returned results right now. Try again in a minute.");
      return;
    }

    if(!quick&&!ctl.signal.aborted){
      /* 3. follow-up round: gaps and contradictions */
      const gi=steps.push(tr("Looking for gaps and contradictions…"))-1; show();
      let more=[];
      try{
        const g=await ask([{role:"system",content:"You review research notes. Reply ONLY with a JSON array of 3 or 4 new web search queries that would fill the most important gaps, check claims that disagree, or find more recent or more authoritative data. Do not repeat earlier queries."},{role:"user",content:"QUESTION: "+question+"\nEARLIER QUERIES: "+qs.join(" | ")+"\nNOTES:\n"+findings.map(f=>f.text).join("\n").slice(0,9000)}],false);
        more=parseList(g.text).filter(x=>!qs.includes(x)).slice(0,4);
      }catch(e){ if(ctl.signal.aborted) throw e; }
      steps[gi]=more.length?"✓ "+tr("Follow-up searches")+": "+more.length:"✓ "+tr("No big gaps found");
      show(); await batch(more);

      /* 4. read the most useful pages in full (different sites) */
      const picks=[], seen=new Set(); for(const u of sources){ const h=host(u); if(!seen.has(h)){ seen.add(h); picks.push(u); } if(picks.length>=4) break; }
      for(let i=0;i<picks.length&&!ctl.signal.aborted;i+=2){
        await Promise.all(picks.slice(i,i+2).map(async u=>{
          const k=steps.push("… "+tr("Reading")+" "+host(u))-1; show();
          try{
            const r=await ask([{role:"user",content:"Open and read this page: "+u+"\nExtract the facts, numbers and dates on it that help answer: "+question+"\nUse short bullet points and end each with [Source: "+u+"]. If you cannot open the page, reply only UNREADABLE."}],true);
            const text=(r.text||"").slice(0,6000);
            if(/^\s*UNREADABLE/i.test(text)||!text.trim()){ failedPages++; steps[k]="✗ "+tr("Couldn't open")+" "+host(u); }
            else { findings.push({q:tr("Page")+": "+host(u),text}); steps[k]="✓ "+tr("Read")+" "+host(u); }
          }catch(e){ if(ctl.signal.aborted) throw e; failedPages++; steps[k]="✗ "+tr("Couldn't open")+" "+host(u); }
          show();
        }));
      }
    }

    /* 5. write the report */
    steps.push(tr("Writing the report…")); show();
    const numbered=sources.slice(0,40).map((u,i)=>`[${i+1}] ${u}`).join("\n");
    const notes=findings.map(f=>"### "+f.q+"\n"+f.text).join("\n\n").slice(0,quick?16000:40000);
    const nSearch=findings.filter(f=>!/^Page|^पेज/.test(f.q)).length, nPages=findings.length-nSearch;
    const head=title+" · "+nSearch+" "+tr("searches")+(nPages?" · "+nPages+" "+tr("pages read"):"")+(failedPages?" · "+failedPages+" "+tr(failedPages===1?"page couldn't be opened":"pages couldn't be opened"):"")+" · "+sources.length+" "+tr("sources")+"\n\n";
    const sys=quick
      ? "You write short research summaries from search notes: a title (# ), a 3-4 sentence summary, then 2-4 short sections with ## headings and 'Key takeaways' bullets. Cite with numbers like [3] matching the numbered sources. Use ONLY facts from the notes. Write in the language of the question. Do not add a Sources list."
      : "You write thorough research reports from search notes and page extracts. Structure: a title (# ); 'Summary' (5-7 sentences); 4-8 sections with ## headings covering the main angles; a comparison table in Markdown when the topic compares options, prices or numbers; 'What is uncertain' (where sources disagree, are old, or data is missing); 'Key takeaways' as bullets; 'Next steps' when the question is practical. Cite every fact with numbers like [3] that match the numbered source list. Use ONLY facts from the notes; never invent numbers. Write in the language of the question. Do not add your own Sources list (it is added automatically).";
    const r=await ask([{role:"system",content:sys},{role:"user",content:"QUESTION: "+question+"\n\nNUMBERED SOURCES:\n"+(numbered||"(none found)")+"\n\nNOTES:\n"+notes}],false,t=>{ ai.content=head+t; try{ renderAll(); }catch(_){} });
    const body=(r.text||"").trim()||findings.map(f=>"## "+f.q+"\n"+f.text).join("\n\n");
    ai.content=head+body+(sources.length?"\n\n---\n**"+tr("Sources")+"**\n"+sources.slice(0,40).map((u,i)=>`${i+1}. [${host(u)}${(()=>{ try{ const p=new URL(u).pathname; return p&&p!=="/"?p.slice(0,28)+(p.length>28?"…":""):""; }catch(_){ return ""; } })()}](${u})`).join("\n"):"")+"\n\n_"+tr("Type /pdf to save this report as a PDF, or /docx for Word.")+"_";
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
