/* KC Resume: build a resume on the phone, in five designs, and download it as PDF and Word.
   Every design is one column with standard fonts and real text, which is what job-site screening
   software (ATS) reads reliably. Resumes in other alphabets are drawn as pictures in the PDF so every
   letter shows; the Word file always holds real text.
   Also: fill the resume from an old CV with AI, check it against a job ad, tailor it (Pro), and track
   applications. Everything stays on this device (localStorage "kc-resume-v1"). */
(function(){
"use strict";
if(window.__kcResume) return; window.__kcResume=true;

const KEY="kc-resume-v1";
const TPLS=[
  {id:"classic",  name:"Classic",   free:true },
  {id:"modern",   name:"Modern"},
  {id:"executive",name:"Executive"},
  {id:"compact",  name:"Compact"},
  {id:"bold",     name:"Bold"}
];
const ACCENTS=["#2b59c3","#0f766e","#7c3aed","#be123c","#b45309","#111827"];
const STATUSES=["Applied","Interview","Offer","Rejected"];

const blankR=()=>({name:"",title:"",email:"",phone:"",location:"",links:"",summary:"",
  exp:[{role:"",org:"",place:"",start:"",end:"",bullets:""}], edu:[{degree:"",school:"",place:"",start:"",end:"",notes:""}],
  skills:"",langs:"",extraH:"Certifications",extra:""});
function load(){ try{ const d=JSON.parse(localStorage.getItem(KEY)||"null"); if(d&&d.r) return d; }catch(e){} return {r:blankR(),tpl:"classic",accent:ACCENTS[0],jobs:[],jd:""}; }
let D=load(), tab="edit", busy=false;
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(D)); }catch(e){ say("Couldn't save: storage is full"); } }
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const q=(s,r)=>(r||document).querySelector(s), qa=(s,r)=>[...(r||document).querySelectorAll(s)];
const tr=(s,...a)=>{ let t=(window.kcI18n?kcI18n.t(s):s); a.forEach((v,i)=>t=t.replace("{"+(i+1)+"}",v)); return t; };
function say(t){ try{ if(typeof toast==="function") toast(t); }catch(e){} }
const isPro=()=>!!(window.kcPlan&&kcPlan.pro());
const lines=s=>String(s||"").split("\n").map(x=>x.replace(/^\s*[-•*·]\s*/,"").trim()).filter(Boolean);
const latinOnly=r=>!/[^\u0000-ÿ‘’“”–—…•]/.test(JSON.stringify(r));

/* ---------- layout: one engine, two ways of drawing ---------- */
const PW=595.28, PH=841.89;
const STYLE={
  classic:  {serif:true, nameAlign:"c", nameSize:24, head:"rule",  body:10.5, m:50},
  modern:   {serif:false,nameAlign:"l", nameSize:26, head:"accent",body:10,   m:46},
  executive:{serif:true, nameAlign:"l", nameSize:25, head:"caps",  body:10.5, m:52},
  compact:  {serif:false,nameAlign:"l", nameSize:20, head:"dot",   body:9.3,  m:38},
  bold:     {serif:false,nameAlign:"l", nameSize:26, head:"accent",body:10,   m:44, band:true}
};
/* measure(text,size,bold,serif) → width in points. ops go to drawPdf or drawCanvas. */
function layout(R, tplId, accent, measure){
  const S=STYLE[tplId]||STYLE.classic, M=S.m, W=PW-2*M, pages=[]; let ops=[], y=M;
  const LEAD=1.38, sz=S.body;
  const newPage=()=>{ pages.push(ops); ops=[]; y=M; };
  const room=h=>{ if(y+h>PH-M) newPage(); };
  const wrap=(t,size,bold,avail)=>{ const out=[]; for(const para of String(t).split("\n")){ const units=/[　-鿿가-힯฀-๿]/.test(para)?[...para]:para.split(/(\s+)/); let line="";
      for(const u of units){ const n=line+u; if(measure(n.trimEnd(),size,bold,S.serif)>avail&&line.trim()){ out.push(line.trimEnd()); line=u.trimStart(); } else line=n; }
      if(line.trim()) out.push(line.trimEnd()); } return out; };
  const text=(t,x,size,o={})=>ops.push({k:"t",t,x,y:y+size*0.8,size,bold:!!o.bold,italic:!!o.italic,color:o.color||"#1f2328",serif:o.serif!==undefined?o.serif:S.serif,align:o.align||"l"});
  const para=(t,x,size,o={})=>{ const avail=(o.w||W)-(x-M); for(const ln of wrap(t,size,o.bold,avail)){ room(size*LEAD); text(ln,x,size,o); y+=size*LEAD; } };
  const contact=[R.email,R.phone,R.location,...lines(R.links)].filter(Boolean).join("  ·  ");
  // header
  if(S.band){ const h=96; ops.push({k:"r",x:0,y:0,w:PW,h,color:accent}); y=26;
    text(R.name||"Your Name",M,S.nameSize,{bold:true,color:"#ffffff"}); y+=S.nameSize*1.15;
    if(R.title){ text(R.title,M,12,{color:"#ffffff"}); y+=16; }
    y=h+12; if(contact) para(contact,M,9,{color:"#3b3f45"}); y+=4;
  } else {
    const al=S.nameAlign==="c"?"c":"l", x=al==="c"?PW/2:M;
    text(R.name||"Your Name",x,S.nameSize,{bold:true,align:al,color:tplId==="classic"?"#111":accent}); y+=S.nameSize*1.2;
    if(R.title){ text(R.title,x,12,{align:al,color:"#3b3f45"}); y+=17; }
    if(contact){ if(al==="c"){ for(const ln of wrap(contact,9,false,W)){ text(ln,x,9,{align:"c",color:"#555"}); y+=9*LEAD; } } else para(contact,M,9,{color:"#555"}); }
    y+=4; if(tplId==="executive"){ ops.push({k:"l",x1:M,y1:y,x2:PW-M,y2:y,w:1.4,color:accent}); y+=6; }
  }
  const heading=h=>{ room(40); y+=sz*1.1;
    if(S.head==="rule"){ text(h.toUpperCase(),M,10.5,{bold:true,color:"#111"}); y+=14; ops.push({k:"l",x1:M,y1:y-2,x2:PW-M,y2:y-2,w:.7,color:"#111"}); y+=5; }
    else if(S.head==="caps"){ text(h.toUpperCase(),M,10.5,{bold:true,color:accent}); y+=16; }
    else if(S.head==="dot"){ ops.push({k:"r",x:M,y:y+2.5,w:5,h:5,color:accent}); text(h,M+10,10.5,{bold:true,color:"#111",serif:false}); y+=15; }
    else { text(h,M,12,{bold:true,color:accent,serif:false}); y+=16; ops.push({k:"l",x1:M,y1:y-3,x2:PW-M,y2:y-3,w:.6,color:"#d5d9e0"}); y+=4; } };
  const entry=(left,leftSub,dates,bullets,notes)=>{ room(sz*LEAD*3);
    const dw=dates?measure(dates,9,false,false)+6:0;
    const l1=wrap(left,sz+.5,true,W-dw); l1.forEach((ln,i)=>{ room(sz*LEAD); text(ln,M,sz+.5,{bold:true,color:"#111"}); if(!i&&dates) text(dates,PW-M,9,{align:"r",color:"#555",serif:false}); y+=(sz+.5)*LEAD; });
    if(leftSub) para(leftSub,M,sz-.5,{italic:true,color:"#4a4f57"});
    for(const b of bullets){ const ind=12; const ls=wrap(b,sz,false,W-ind); ls.forEach((ln,i)=>{ room(sz*LEAD); if(!i) text("•",M+2,sz,{color:accent}); text(ln,M+ind,sz); y+=sz*LEAD; }); }
    if(notes) para(notes,M,sz-.5,{color:"#3b3f45"});
    y+=sz*0.45; };
  if(R.summary){ heading(hd("Summary")); para(R.summary,M,sz); }
  const exps=(R.exp||[]).filter(e=>e.role||e.org); if(exps.length){ heading(hd("Experience"));
    for(const e of exps) entry([e.role,e.org].filter(Boolean).join(" — "),e.place,[e.start,e.end].filter(Boolean).join(" – "),lines(e.bullets)); }
  const edus=(R.edu||[]).filter(e=>e.degree||e.school); if(edus.length){ heading(hd("Education"));
    for(const e of edus) entry([e.degree,e.school].filter(Boolean).join(" — "),e.place,[e.start,e.end].filter(Boolean).join(" – "),[],e.notes); }
  if(R.skills){ heading(hd("Skills")); para(R.skills.split(/\s*[,\n]\s*/).filter(Boolean).join("  ·  "),M,sz); }
  if(R.langs){ heading(hd("Languages")); para(R.langs.split(/\s*[,\n]\s*/).filter(Boolean).join("  ·  "),M,sz); }
  if(R.extra){ heading(R.extraH||"More"); for(const b of lines(R.extra)){ const ls=wrap(b,sz,false,W-12); ls.forEach((ln,i)=>{ room(sz*LEAD); if(!i) text("•",M+2,sz,{color:accent}); text(ln,M+12,sz); y+=sz*LEAD; }); } }
  pages.push(ops); return pages;
}
const hd=s=>tr(s);

/* ---------- PDF with real text (Latin alphabets) ---------- */
const WA={"‘":"'","’":"'","“":'"',"”":'"',"–":"\x96","—":"\x97","…":"...","•":"\x95"};
const wa=s=>[...String(s)].map(c=>WA[c]!==undefined?WA[c]:(c.codePointAt(0)<=0xff?c:"?")).join("");
const pdfStr=s=>"("+wa(s).replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")+")";
const SERIF_K=0.92; /* Times is narrower than Helvetica; scale the Helvetica widths so right-aligned and centred text lands right */
function pdfMeasure(t,size,bold,serif){ return KCTools.widthOf(wa(t).replace(/[\x95-\x97]/g,"-"),size,bold)*(serif?SERIF_K:1); }
function rgb(hex){ let h=hex.slice(1); if(h.length===3) h=h.replace(/./g,c=>c+c); const n=parseInt(h,16); return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255].map(v=>v.toFixed(3)).join(" "); }
function buildPdf(pages, meta){
  const FONTS=["Helvetica","Helvetica-Bold","Helvetica-Oblique","Times-Roman","Times-Bold","Times-Italic"];
  const fid=o=>"F"+((o.serif?3:0)+(o.bold?1:o.italic?2:0)+1);
  const objs=[]; const add=s=>{ objs.push(s); return objs.length; };
  const catalog=add(null), pagesId=add(null);
  const fontIds=FONTS.map(f=>add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
  const res=`<< /Font << ${fontIds.map((id,i)=>`/F${i+1} ${id} 0 R`).join(" ")} >> >>`;
  const kids=[];
  for(const ops of pages){
    let c="";
    for(const o of ops){
      if(o.k==="r") c+=`${rgb(o.color)} rg ${o.x.toFixed(2)} ${(PH-o.y-o.h).toFixed(2)} ${o.w.toFixed(2)} ${o.h.toFixed(2)} re f\n`;
      else if(o.k==="l") c+=`${rgb(o.color)} RG ${o.w} w ${o.x1.toFixed(2)} ${(PH-o.y1).toFixed(2)} m ${o.x2.toFixed(2)} ${(PH-o.y2).toFixed(2)} l S\n`;
      else { const w=pdfMeasure(o.t,o.size,o.bold,o.serif); const x=o.align==="c"?o.x-w/2:o.align==="r"?o.x-w:o.x;
        c+=`BT /${fid(o)} ${o.size} Tf ${rgb(o.color)} rg ${x.toFixed(2)} ${(PH-o.y).toFixed(2)} Td ${pdfStr(o.t)} Tj ET\n`; }
    }
    const bytes=latin1(c); const cs=add(`<< /Length ${bytes.length} >>\nstream\n${c}endstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources ${res} /Contents ${cs} 0 R >>`));
  }
  const info=add(`<< /Title ${pdfStr(meta.title||"Resume")} /Producer (KC) >>`);
  objs[catalog-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+" 0 R").join(" ")}] /Count ${kids.length} >>`;
  let out="%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"; const offs=[];
  objs.forEach((o,i)=>{ offs.push(out.length); out+=`${i+1} 0 obj\n${o}\nendobj\n`; });
  const xref=out.length; out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("");
  out+=`trailer\n<< /Size ${objs.length+1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return latin1(out);
}
function latin1(s){ const b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i)&255; return b; }

/* ---------- canvas: preview, and PDF pages for any alphabet ---------- */
const SANS='Helvetica,Arial,"Noto Sans","Noto Sans Arabic","Noto Sans Devanagari","Noto Sans Bengali","Noto Sans CJK SC",sans-serif';
const SERIF='"Times New Roman",Times,Georgia,"Noto Serif","Noto Sans Arabic","Noto Sans Devanagari","Noto Serif CJK SC",serif';
const mctx=document.createElement("canvas").getContext("2d");
const cfont=(size,bold,italic,serif)=>`${italic?"italic ":""}${bold?"700":"400"} ${size}px ${serif?SERIF:SANS}`;
function canvasMeasure(t,size,bold,serif){ mctx.font=cfont(size,bold,false,serif); return mctx.measureText(t).width; }
function drawCanvas(ops, scale){
  const cv=document.createElement("canvas"); cv.width=Math.round(PW*scale); cv.height=Math.round(PH*scale);
  const g=cv.getContext("2d"); g.scale(scale,scale); g.fillStyle="#fff"; g.fillRect(0,0,PW,PH); g.textBaseline="alphabetic";
  for(const o of ops){
    if(o.k==="r"){ g.fillStyle=o.color; g.fillRect(o.x,o.y,o.w,o.h); }
    else if(o.k==="l"){ g.strokeStyle=o.color; g.lineWidth=o.w; g.beginPath(); g.moveTo(o.x1,o.y1); g.lineTo(o.x2,o.y2); g.stroke(); }
    else { g.font=cfont(o.size,o.bold,o.italic,o.serif); g.fillStyle=o.color; const rtl=window.KCTools?.isRtl?.(o.t);
      g.direction=rtl?"rtl":"ltr"; g.textAlign=o.align==="c"?"center":o.align==="r"?"right":rtl?"right":"left";
      g.fillText(o.t, rtl&&o.align==="l"?PW-o.x:o.x, o.y); }
  }
  return cv;
}

/* ---------- Word (real text, one column) ---------- */
function resumeMarkdown(R){
  const out=[]; const contact=[R.email,R.phone,R.location,...lines(R.links)].filter(Boolean).join(" | ");
  if(R.title) out.push(R.title); if(contact) out.push(contact);
  if(R.summary) out.push("","## "+hd("Summary"),R.summary);
  const exps=(R.exp||[]).filter(e=>e.role||e.org); if(exps.length){ out.push("","## "+hd("Experience"));
    for(const e of exps){ out.push("### "+[e.role,e.org].filter(Boolean).join(" — ")+([e.start,e.end].filter(Boolean).length?" ("+[e.start,e.end].filter(Boolean).join(" – ")+")":"")); if(e.place) out.push(e.place); lines(e.bullets).forEach(b=>out.push("- "+b)); } }
  const edus=(R.edu||[]).filter(e=>e.degree||e.school); if(edus.length){ out.push("","## "+hd("Education"));
    for(const e of edus){ out.push("### "+[e.degree,e.school].filter(Boolean).join(" — ")+([e.start,e.end].filter(Boolean).length?" ("+[e.start,e.end].filter(Boolean).join(" – ")+")":"")); if(e.place) out.push(e.place); if(e.notes) out.push(e.notes); } }
  if(R.skills) out.push("","## "+hd("Skills"),R.skills.split(/\s*[,\n]\s*/).filter(Boolean).join(", "));
  if(R.langs) out.push("","## "+hd("Languages"),R.langs.split(/\s*[,\n]\s*/).filter(Boolean).join(", "));
  if(R.extra){ out.push("","## "+(R.extraH||"More")); lines(R.extra).forEach(b=>out.push("- "+b)); }
  return out.join("\n");
}

/* ---------- downloads ---------- */
const fileBase=()=>{ const a=((D.r.name||"").trim()+" resume").normalize("NFKD").replace(/[^A-Za-z0-9]+/g,"-").replace(/^-|-$/g,"").toLowerCase(); return a&&a!=="resume"?a:"my-resume"; };
async function deliver(bytes,name,mime){
  if(typeof saveBlob==="function") return saveBlob(bytes,name,mime);
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([bytes],{type:mime})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
async function makePdf(){
  const tpl=allowedTpl(), R=D.r;
  if(latinOnly(R)) return buildPdf(layout(R,tpl,D.accent,pdfMeasure),{title:(R.name||"Resume")+" – Resume"});
  const pages=[]; for(const ops of layout(R,tpl,D.accent,canvasMeasure)){ const cv=drawCanvas(ops,2.5); const b=await new Promise(r=>cv.toBlob(r,"image/jpeg",.9)); pages.push({w:cv.width,h:cv.height,jpeg:new Uint8Array(await b.arrayBuffer())}); }
  return KCTools.pdfImages({pages});
}
async function downloadPdf(){ try{ await deliver(await makePdf(),fileBase()+".pdf","application/pdf"); if(!latinOnly(D.r)) say(tr("Saved. In this alphabet the PDF pages are pictures; send the Word file to job sites.")); }catch(e){ say(tr("Couldn't make the PDF: ")+e.message); } }
async function downloadDocx(){ try{ const b=KCTools.docx({title:D.r.name||"Resume",text:resumeMarkdown(D.r)}); await deliver(b,fileBase()+".docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document"); }catch(e){ say(tr("Couldn't make the Word file: ")+e.message); } }
function allowedTpl(){ const t=TPLS.find(x=>x.id===D.tpl)||TPLS[0]; return (t.free||isPro())?t.id:"classic"; }

/* ---------- job-ad match (on the phone, no AI) ---------- */
const STOP=new Set("a an the and or for with to of in on at by from as is are be will you your we our us this that these those it its their they them who what which can may must should would able ability strong excellent good great work working team role job position candidate candidates experience years year plus including include etc using use within across new other more most all any such well also into about over per via who's we're you'll looking join company opportunity responsibilities requirements required preferred qualifications skills skill knowledge understanding".split(" "));
const GENERIC=new Set("hiring hire own run build grow partner daily bonus must plus nice great help helps make makes ensure drive drives manage managing deliver delivering support supporting develop developing create creating maintain day days week weeks month months time full part remote hybrid office based location salary benefits apply today want wants need needs ideal someone person people everyone environment culture fast paced growing world leading best top high level levels senior junior mid entry closely partner partners stakeholders mobile app apps".split(" "));
const SKILLWORDS=/^(sql|nosql|aws|gcp|azure|ux|ui|seo|sem|ppc|crm|erp|api|apis|css|html|java|javascript|typescript|python|excel|figma|sketch|react|node|vue|angular|swift|kotlin|flutter|php|ruby|go|rust|c\+\+|c#|\.net|docker|kubernetes|linux|git|jira|salesforce|hubspot|tableau|power ?bi|sap|fintech|saas|b2b|b2c|agile|scrum|kanban|prototyping|wireframing|accessibility|wcag|analytics|a\/b|copywriting|bookkeeping|accounting|gst|vat|tally|quickbooks|negotiation|recruiting|nursing|teaching|autocad|revit|photoshop|illustrator|premiere|canva|marketing|sales|forecasting|budgeting|logistics|procurement|english|arabic|hindi|urdu|spanish|french|german|portuguese|mandarin|chinese|japanese|russian|turkish|bengali|indonesian|malay|tamil|telugu|punjabi)$/;
function keywords(jd){
  const low=String(jd||"").toLowerCase(); const counts={};
  const toks=(low.match(/[a-z][a-z0-9+#.\-/]{0,30}/g)||[]).map(t=>t.replace(/[.\-/]+$/,"")).map(t=>t.length>4&&/[^s]s$/.test(t)&&!SKILLWORDS.test(t)?t.slice(0,-1):t);
  const ok=t=>t&&t.length>1&&!STOP.has(t)&&!GENERIC.has(t)&&!/^\d/.test(t);
  toks.forEach((t,i)=>{ if(!ok(t)) return; counts[t]=(counts[t]||0)+1; const n=toks[i+1]; if(ok(n)) { const bg=t+" "+n; counts[bg]=(counts[bg]||0)+1; } });
  if(/\ba\/b\b/.test(low)) counts["a/b testing"]=(counts["a/b testing"]||0)+2;
  let ks=Object.entries(counts).filter(([k,v])=>k.includes(" ")?v>=2:(v>=2||SKILLWORDS.test(k))).sort((a,b)=>b[1]-a[1]).map(([k])=>k);
  ks=ks.filter(k=>k.includes(" ")||!ks.some(o=>o.includes(" ")&&o.split(" ").includes(k))); /* "design" is covered by "design systems" */
  return ks.slice(0,24);
}
function matchScore(R,jd){
  const hay=JSON.stringify(R).toLowerCase(); const ks=keywords(jd);
  const hit=ks.filter(k=>hay.includes(k)), miss=ks.filter(k=>!hay.includes(k));
  return {score:ks.length?Math.round(hit.length/ks.length*100):0, hit, miss};
}

/* ---------- AI ---------- */
const SCHEMA=`{"name":"","title":"","email":"","phone":"","location":"","links":"one per line","summary":"","exp":[{"role":"","org":"","place":"","start":"","end":"","bullets":"one achievement per line"}],"edu":[{"degree":"","school":"","place":"","start":"","end":"","notes":""}],"skills":"comma separated","langs":"comma separated","extraH":"Certifications","extra":"one per line"}`;
function parseJson(t){ const m=/\{[\s\S]*\}/.exec(String(t||"")); if(!m) throw new Error(tr("the AI didn't send a resume back")); return JSON.parse(m[0]); }
async function ai(system,user){
  if(typeof routeChat!=="function") throw new Error(tr("The AI isn't ready yet. Reload and try again."));
  const ctl=new AbortController(); const r=await routeChat([{role:"system",content:system},{role:"user",content:user}],{vision:false,search:false},()=>{},ctl.signal); return r.text;
}
function merge(x){ const b=blankR(); const r=Object.assign(b,x||{}); r.exp=(Array.isArray(r.exp)&&r.exp.length?r.exp:b.exp).map(e=>Object.assign({role:"",org:"",place:"",start:"",end:"",bullets:""},e,{bullets:Array.isArray(e.bullets)?e.bullets.join("\n"):String(e.bullets||"")}));
  r.edu=(Array.isArray(r.edu)&&r.edu.length?r.edu:b.edu).map(e=>Object.assign({degree:"",school:"",place:"",start:"",end:"",notes:""},e));
  ["skills","langs","links","extra"].forEach(k=>{ if(Array.isArray(r[k])) r[k]=r[k].join(k==="links"||k==="extra"?"\n":", "); r[k]=String(r[k]||""); }); return r; }
async function aiFill(src){
  const sys="You turn a person's old CV, LinkedIn text or notes into a resume. Reply with JSON only, exactly this shape: "+SCHEMA+". Keep every fact true: never invent employers, dates, numbers or degrees. Write in the same language as the source. Rewrite duties as short achievement bullets starting with a strong verb; keep numbers that are given. Summary: 2-3 sentences. Leave a field empty if it is unknown.";
  return merge(parseJson(await ai(sys,src)));
}
async function aiTailor(R,jd){
  const sys="You tailor a resume to a job ad. Reply with JSON only, the same shape as the resume given. Keep every fact true: never add employers, dates, degrees, numbers or skills the person does not have. You may reword the title, summary and bullets, reorder bullets so the most relevant come first, and use the job ad's words where they honestly describe the same thing. Keep the same language.";
  return merge(parseJson(await ai(sys,"JOB AD:\n"+jd+"\n\nRESUME JSON:\n"+JSON.stringify(R))));
}

/* ---------- UI ---------- */
const css=document.createElement("style");
css.textContent=`
#kcResume .bd{overflow-y:auto;padding:0 14px 28px}
.rs-tabs{display:flex;gap:6px;position:sticky;top:0;z-index:2;background:var(--bg,#fff);padding:8px 0 10px}
.rs-tabs button{flex:1;border:1px solid var(--line,#e3e3e8);background:transparent;color:inherit;border-radius:999px;padding:9px 4px;font-family:inherit;font-weight:600;font-size:13px;line-height:1;white-space:nowrap}
.rs-tabs button.on{background:var(--ink,#111);color:var(--bg,#fff);border-color:transparent}
.rs-card{border:1px solid var(--line,#e3e3e8);border-radius:14px;padding:12px;margin:10px 0}
.rs-card h4{margin:0 0 8px;font-size:14px}
.rs-f{width:100%;box-sizing:border-box;border:1px solid var(--line,#ddd);border-radius:10px;padding:9px 10px;margin:4px 0;font-family:inherit;font-size:15px;line-height:1.35;background:transparent;color:inherit}
textarea.rs-f{min-height:70px;resize:vertical}
.rs-2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.rs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.rs-chip{border:1px solid var(--line,#ddd);background:transparent;color:inherit;border-radius:999px;padding:7px 12px;font-family:inherit;font-weight:600;font-size:13px}
.rs-chip.on{border-color:var(--accent,#2b59c3);box-shadow:0 0 0 1.5px var(--accent,#2b59c3) inset}
.rs-sw{width:28px;height:28px;border-radius:50%;border:2px solid transparent}
.rs-sw.on{border-color:var(--ink,#111)}
.rs-pages img{width:100%;border-radius:6px;box-shadow:0 2px 14px rgba(0,0,0,.14);margin:10px 0;display:block;background:#fff}
.rs-note{font-size:12px;opacity:.7;margin:6px 0}
.rs-score{font-family:inherit;font-weight:800;font-size:40px;line-height:1}
.rs-k{display:inline-block;border-radius:999px;padding:4px 9px;margin:3px;font-size:12px;background:rgba(16,163,74,.12)}
.rs-k.miss{background:rgba(220,38,38,.1)}
.rs-job{display:flex;justify-content:space-between;gap:8px;align-items:center}
.rs-x{border:0;background:transparent;color:inherit;opacity:.6;font-size:18px}`;
document.head.appendChild(css);

const sheet=document.createElement("div"); sheet.className="sheet"; sheet.id="kcResume"; sheet.setAttribute("data-size","full");
sheet.innerHTML=`<div class="card"><div class="hd"><div><b>${tr("Resume")}</b></div><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="bd"></div></div>`;
document.body.appendChild(sheet);
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) sheet.classList.remove("show"); });
const bd=q(".bd",sheet);

const F=(k,ph,o={})=>o.area?`<textarea class="rs-f" data-k="${k}" placeholder="${esc(tr(ph))}">${esc(o.v!==undefined?o.v:D.r[k])}</textarea>`:`<input class="rs-f" data-k="${k}" placeholder="${esc(tr(ph))}" value="${esc(o.v!==undefined?o.v:D.r[k])}"${o.type?` type="${o.type}"`:""}>`;
function viewEdit(){
  const R=D.r;
  return `<div class="rs-card"><h4>✨ ${tr("Start from your old CV")}</h4><p class="rs-note">${tr("Paste your old CV, LinkedIn About and jobs, or just write about yourself in any language. KC fills everything in.")}</p>
    <textarea class="rs-f" id="rsSrc" placeholder="${esc(tr("Paste here"))}"></textarea><div class="rs-row"><button class="btn" data-act="fill">${busy?tr("Working…"):tr("Fill my resume")}</button></div></div>
  <div class="rs-card"><h4>${tr("About you")}</h4>${F("name","Full name")}${F("title","Job title, for example Sales Manager")}<div class="rs-2">${F("email","Email",{type:"email"})}${F("phone","Phone",{type:"tel"})}</div>${F("location","City, country")}${F("links","Links, one per line (LinkedIn, portfolio)",{area:1})}</div>
  <div class="rs-card"><h4>${tr("Summary")}</h4>${F("summary","2–3 sentences: who you are and what you're best at",{area:1})}</div>
  <div class="rs-card"><h4>${tr("Experience")}</h4>${R.exp.map((e,i)=>`<div data-list="exp" data-i="${i}" style="${i?"border-top:1px dashed var(--line,#ddd);padding-top:8px;margin-top:8px":""}">
    <div class="rs-2"><input class="rs-f" data-f="role" placeholder="${esc(tr("Role"))}" value="${esc(e.role)}"><input class="rs-f" data-f="org" placeholder="${esc(tr("Company"))}" value="${esc(e.org)}"></div>
    <div class="rs-2"><input class="rs-f" data-f="start" placeholder="${esc(tr("Start, e.g. 2021"))}" value="${esc(e.start)}"><input class="rs-f" data-f="end" placeholder="${esc(tr("End, or Present"))}" value="${esc(e.end)}"></div>
    <input class="rs-f" data-f="place" placeholder="${esc(tr("City (optional)"))}" value="${esc(e.place)}">
    <textarea class="rs-f" data-f="bullets" placeholder="${esc(tr("What you achieved, one per line"))}">${esc(e.bullets)}</textarea>
    <button class="rs-chip" data-act="del" data-list="exp" data-i="${i}">${tr("Remove")}</button></div>`).join("")}
    <div class="rs-row"><button class="btn ghost" data-act="add" data-list="exp">+ ${tr("Add a job")}</button></div></div>
  <div class="rs-card"><h4>${tr("Education")}</h4>${R.edu.map((e,i)=>`<div data-list="edu" data-i="${i}" style="${i?"border-top:1px dashed var(--line,#ddd);padding-top:8px;margin-top:8px":""}">
    <div class="rs-2"><input class="rs-f" data-f="degree" placeholder="${esc(tr("Degree or course"))}" value="${esc(e.degree)}"><input class="rs-f" data-f="school" placeholder="${esc(tr("School or university"))}" value="${esc(e.school)}"></div>
    <div class="rs-2"><input class="rs-f" data-f="start" placeholder="${esc(tr("Start"))}" value="${esc(e.start)}"><input class="rs-f" data-f="end" placeholder="${esc(tr("End"))}" value="${esc(e.end)}"></div>
    <input class="rs-f" data-f="notes" placeholder="${esc(tr("Grade, awards (optional)"))}" value="${esc(e.notes)}">
    <button class="rs-chip" data-act="del" data-list="edu" data-i="${i}">${tr("Remove")}</button></div>`).join("")}
    <div class="rs-row"><button class="btn ghost" data-act="add" data-list="edu">+ ${tr("Add education")}</button></div></div>
  <div class="rs-card"><h4>${tr("Skills")}</h4>${F("skills","Skills, separated by commas",{area:1})}${F("langs","Languages, e.g. English (fluent), Hindi (native)")}</div>
  <div class="rs-card"><h4>${tr("More (optional)")}</h4>${F("extraH","Heading, e.g. Certifications")}${F("extra","One per line",{area:1})}</div>
  <div class="rs-row"><button class="btn" data-tab="preview">${tr("See my resume")} →</button></div>`;
}
function viewPreview(){
  const pro=isPro();
  return `<div class="rs-card"><h4>${tr("Design")}</h4><div class="rs-row">${TPLS.map(t=>`<button class="rs-chip${D.tpl===t.id?" on":""}" data-tpl="${t.id}">${tr(t.name)}${!t.free&&!pro?" 🔒":""}</button>`).join("")}</div>
    <div class="rs-row">${ACCENTS.map(a=>`<button class="rs-sw${D.accent===a?" on":""}" data-accent="${a}" style="background:${a}" aria-label="Colour"></button>`).join("")}</div>
    ${!pro?`<p class="rs-note">${tr("Classic is free. Modern, Executive, Compact and Bold come with Pro.")}</p>`:""}</div>
  <div class="rs-row"><button class="btn" data-act="pdf">${tr("Download PDF")}</button><button class="btn ghost" data-act="docx">${tr("Download Word")}</button></div>
  <p class="rs-note">${tr("One column, standard fonts and real text: what job sites' screening software reads best. If a site asks for Word, send the Word file.")}</p>
  <div class="rs-pages" id="rsPages"></div>`;
}
function viewMatch(){
  const m=D.jd?matchScore(D.r,D.jd):null;
  return `<div class="rs-card"><h4>${tr("Check against a job ad")}</h4><p class="rs-note">${tr("Paste the job ad. KC shows which of its key words your resume already has and which are missing.")}</p>
    <textarea class="rs-f" id="rsJd" style="min-height:120px" placeholder="${esc(tr("Paste the job ad here"))}">${esc(D.jd)}</textarea><div class="rs-row"><button class="btn" data-act="match">${tr("Check")}</button></div></div>
  ${m?`<div class="rs-card"><div class="rs-score">${m.score}%</div><p class="rs-note">${tr("of the job ad's key words are in your resume")}</p>
    ${m.hit.length?`<div><b>${tr("Already there")}</b><br>${m.hit.map(k=>`<span class="rs-k">${esc(k)}</span>`).join("")}</div>`:""}
    ${m.miss.length?`<div style="margin-top:8px"><b>${tr("Missing")}</b><br>${m.miss.map(k=>`<span class="rs-k miss">${esc(k)}</span>`).join("")}</div><p class="rs-note">${tr("Add only the ones that are true for you.")}</p>`:""}
    <div class="rs-row"><button class="btn" data-act="tailor">${busy?tr("Working…"):tr("Tailor my resume to this job")}${isPro()?"":" 🔒"}</button></div>
    <p class="rs-note">${tr("Tailoring rewrites your title, summary and bullets in the job's words. It never adds jobs, dates or skills you don't have.")}</p></div>`:""}`;
}
function viewJobs(){
  const c=s=>D.jobs.filter(j=>j.s===s).length;
  return `<div class="rs-card"><h4>${tr("Track your applications")}</h4><div class="rs-2"><input class="rs-f" id="rjCo" placeholder="${esc(tr("Company"))}"><input class="rs-f" id="rjRole" placeholder="${esc(tr("Role"))}"></div>
    <input class="rs-f" id="rjLink" placeholder="${esc(tr("Link to the job (optional)"))}"><div class="rs-row"><button class="btn" data-act="addjob">+ ${tr("Add")}</button></div></div>
  <p class="rs-note">${STATUSES.map(s=>`${tr(s)}: ${c(s)}`).join(" · ")}</p>
  ${D.jobs.map((j,i)=>`<div class="rs-card rs-job"><div><b>${esc(j.co)}</b><div class="rs-note" style="margin:2px 0">${esc(j.role)} · ${esc(j.d)}${j.link?` · <a href="${esc(j.link)}" target="_blank" rel="noopener">${tr("link")}</a>`:""}</div></div>
    <div style="display:flex;gap:4px;align-items:center"><select class="rs-f" style="width:auto;margin:0" data-jobs="${i}">${STATUSES.map(s=>`<option${j.s===s?" selected":""} value="${s}">${tr(s)}</option>`).join("")}</select><button class="rs-x" data-deljob="${i}" aria-label="Delete">×</button></div></div>`).join("")}`;
}
function render(){
  bd.innerHTML=`<div class="rs-tabs">${[["edit","Edit"],["preview","Design"],["match","Job match"],["jobs","Tracker"]].map(([k,l])=>`<button data-tab="${k}" class="${tab===k?"on":""}">${tr(l)}</button>`).join("")}</div>`+
    (tab==="edit"?viewEdit():tab==="preview"?viewPreview():tab==="match"?viewMatch():viewJobs());
  if(tab==="preview") paint();
}
function paint(){
  const box=q("#rsPages"); if(!box) return; box.innerHTML="";
  for(const ops of layout(D.r,allowedTpl(),D.accent,canvasMeasure)){ const img=new Image(); img.alt=tr("Resume preview"); img.src=drawCanvas(ops,1.6).toDataURL("image/jpeg",.9); box.appendChild(img); }
}
bd.addEventListener("input",e=>{
  const t=e.target;
  if(t.dataset.k){ D.r[t.dataset.k]=t.value; save(); return; }
  const it=t.closest("[data-list]"); if(it&&t.dataset.f){ D.r[it.dataset.list][+it.dataset.i][t.dataset.f]=t.value; save(); }
});
bd.addEventListener("change",e=>{ const s=e.target.closest("[data-jobs]"); if(s){ D.jobs[+s.dataset.jobs].s=s.value; save(); render(); } });
bd.addEventListener("click",async e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.tab){ tab=b.dataset.tab; render(); bd.scrollTop=0; return; }
  if(b.dataset.tpl){ const t=TPLS.find(x=>x.id===b.dataset.tpl); if(!t.free&&!isPro()){ if(window.kcPlan) kcPlan.need("resume"); return; } D.tpl=t.id; save(); render(); return; }
  if(b.dataset.accent){ D.accent=b.dataset.accent; save(); render(); return; }
  if(b.dataset.deljob!==undefined){ D.jobs.splice(+b.dataset.deljob,1); save(); render(); return; }
  const act=b.dataset.act; if(!act) return;
  if(act==="add"){ D.r[b.dataset.list].push(b.dataset.list==="exp"?{role:"",org:"",place:"",start:"",end:"",bullets:""}:{degree:"",school:"",place:"",start:"",end:"",notes:""}); save(); render(); }
  else if(act==="del"){ D.r[b.dataset.list].splice(+b.dataset.i,1); if(!D.r[b.dataset.list].length) D.r[b.dataset.list]=blankR()[b.dataset.list]; save(); render(); }
  else if(act==="pdf") downloadPdf();
  else if(act==="docx") downloadDocx();
  else if(act==="match"){ D.jd=q("#rsJd").value; save(); render(); }
  else if(act==="addjob"){ const co=q("#rjCo").value.trim(); if(!co){ say(tr("Add the company name")); return; } D.jobs.unshift({co,role:q("#rjRole").value.trim(),link:/^https?:\/\//.test(q("#rjLink").value.trim())?q("#rjLink").value.trim():"",s:"Applied",d:new Date().toISOString().slice(0,10)}); save(); render(); }
  else if((act==="fill"||act==="tailor")&&!busy){
    if(act==="tailor"&&!isPro()){ if(window.kcPlan) kcPlan.need("resume"); return; }
    const src=act==="fill"?q("#rsSrc").value.trim():D.jd;
    if(act==="fill"&&src.length<30){ say(tr("Paste a bit more about yourself first")); return; }
    busy=true; render(); if(act==="fill") q("#rsSrc").value=src;
    try{ D.r=act==="fill"?await aiFill(src):await aiTailor(D.r,D.jd); save(); tab="preview"; say(act==="fill"?tr("Done. Check every detail before you send it."):tr("Tailored. Check every line is still true.")); }
    catch(err){ say(tr("Couldn't do that: ")+err.message); }
    finally{ busy=false; render(); }
  }
});

/* sidebar entry, next to Earn */
const nav=document.createElement("button"); nav.className="navitem"; nav.id="resumeNav"; nav.type="button";
nav.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5"/><circle cx="12" cy="11.5" r="2"/><path d="M8.5 17c.6-1.6 2-2.5 3.5-2.5s2.9.9 3.5 2.5"/></svg>'+tr("Resume");
function placeNav(){ const after=q("#earnNav")||q("#agentNav"); if(after&&after.parentNode){ after.parentNode.insertBefore(nav,after.nextSibling); return true; } return false; }
if(!placeNav()) document.addEventListener("DOMContentLoaded",placeNav);
nav.onclick=()=>open();
function open(t){ if(t) tab=t; render(); sheet.classList.add("show"); try{ if(typeof closeSide==="function") closeSide(); }catch(e){} }

window.kcResume={open, data:()=>D, layout, buildPdf, pdfMeasure, canvasMeasure, keywords, matchScore, resumeMarkdown, merge};
})();
