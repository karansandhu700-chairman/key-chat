/* KC file reading: Excel (.xlsx), PowerPoint (.pptx) and voice recordings.
   Excel and PowerPoint files are zip archives of XML, so they are opened here on the phone
   with the browser's own DecompressionStream: nothing is uploaded to read them.
   Voice recordings become text through a speech-to-text route the user has set up.
   Any other file that is not text is refused with a plain message, instead of
   sending unreadable bytes to the AI (which made it answer nonsense). */
(function(){
"use strict";
if(window.kcFiles) return;
const LIM=60000, MAXROWS=3000;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const say=m=>{ try{ toast(tr(m)); }catch(_){} };

/* ---- zip ---- */
const u16=(d,o)=>d[o]|d[o+1]<<8, u32=(d,o)=>(d[o]|d[o+1]<<8|d[o+2]<<16|d[o+3]<<24)>>>0;
async function unzip(buf, want){
  const d=new Uint8Array(buf); let e=d.length-22;
  while(e>=0 && u32(d,e)!==0x06054b50) e--;
  if(e<0) throw new Error("not a valid file (damaged or not really this format)");
  let n=u16(d,e+10), p=u32(d,e+16); const out={}, td=new TextDecoder();
  for(let i=0;i<n;i++){
    if(u32(d,p)!==0x02014b50) break;
    const meth=u16(d,p+10), csz=u32(d,p+20), nl=u16(d,p+28), xl=u16(d,p+30), cl=u16(d,p+32), lho=u32(d,p+42);
    const name=td.decode(d.subarray(p+46,p+46+nl)); p+=46+nl+xl+cl;
    if(want && !want(name)) continue;
    const ds=lho+30+u16(d,lho+26)+u16(d,lho+28), raw=d.subarray(ds,ds+csz);
    if(meth===0) out[name]=td.decode(raw);
    else if(meth===8) out[name]=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
  }
  return out;
}
const xml=s=>new DOMParser().parseFromString(s,"application/xml");
const byTag=(n,t)=>Array.from(n.getElementsByTagNameNS("*",t));
const num=s=>+((s.match(/(\d+)\.xml$/)||[0,0])[1]);

/* ---- Excel ---- */
const colIdx=r=>{ const m=/^[A-Z]+/.exec(r||""); if(!m) return -1; let n=0; for(const ch of m[0]) n=n*26+ch.charCodeAt(0)-64; return n-1; };
const csv=v=>/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
async function xlsxText(file){
  const z=await unzip(await file.arrayBuffer(), n=>/^xl\/(sharedStrings|workbook)\.xml$|^xl\/_rels\/workbook\.xml\.rels$|^xl\/worksheets\/[^/]+\.xml$/.test(n));
  const ss=z["xl/sharedStrings.xml"]?byTag(xml(z["xl/sharedStrings.xml"]),"si").map(si=>byTag(si,"t").map(t=>t.textContent).join("")):[];
  const rel={}; if(z["xl/_rels/workbook.xml.rels"]) byTag(xml(z["xl/_rels/workbook.xml.rels"]),"Relationship").forEach(r=>{ rel[r.getAttribute("Id")]=r.getAttribute("Target").replace(/^\/?(xl\/)?/,"xl/"); });
  let sheets=[];
  if(z["xl/workbook.xml"]) sheets=byTag(xml(z["xl/workbook.xml"]),"sheet").map(s=>({name:s.getAttribute("name"),path:rel[s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||s.getAttribute("r:id")]}));
  if(!sheets.length||sheets.some(s=>!z[s.path])) sheets=Object.keys(z).filter(k=>/^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort((a,b)=>num(a)-num(b)).map((k,i)=>({name:"Sheet "+(i+1),path:k}));
  let out="";
  for(const sh of sheets){
    const doc=xml(z[sh.path]||""); const rows=byTag(doc,"row"); let lines=[], cut=false;
    for(const r of rows){
      if(lines.length>=MAXROWS){ cut=true; break; }
      const vals=[];
      for(const c of byTag(r,"c")){
        const t=c.getAttribute("t"), v=byTag(c,"v")[0]?.textContent??"", i=colIdx(c.getAttribute("r"));
        let val= t==="s"?(ss[+v]??""): t==="inlineStr"?byTag(c,"t").map(x=>x.textContent).join(""): t==="b"?(v==="1"?"TRUE":"FALSE"): v;
        if(i>=0){ while(vals.length<i) vals.push(""); vals[i]=val; } else vals.push(val);
      }
      if(vals.some(x=>String(x).trim())) lines.push(vals.map(x=>csv(String(x))).join(","));
    }
    out+=`\n--- sheet: ${sh.name} (${lines.length}${cut?"+":""} rows) ---\n`+lines.join("\n")+(cut?`\n[only the first ${MAXROWS} rows were read]`:"")+"\n";
  }
  return out;
}

/* ---- PowerPoint ---- */
async function pptxText(file){
  const z=await unzip(await file.arrayBuffer(), n=>/^ppt\/(slides|notesSlides)\/[^/]+\.xml$/.test(n));
  const slides=Object.keys(z).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>num(a)-num(b));
  const para=s=>byTag(xml(s),"p").map(p=>byTag(p,"t").map(t=>t.textContent).join("")).filter(x=>x.trim()).join("\n");
  return slides.map(k=>{ const n=num(k), notes=z[`ppt/notesSlides/notesSlide${n}.xml`]; const nt=notes?para(notes).replace(/^\d+$/m,"").trim():"";
    return `\n--- slide ${n} ---\n`+para(z[k])+(nt?`\nSpeaker notes: ${nt}`:""); }).join("\n");
}

/* ---- voice recordings ---- */
const AUDIO=/\.(mp3|m4a|wav|ogg|oga|opus|webm|aac|flac|amr|3gp)$/i;
async function audioText(file){
  let routes=[]; try{ routes=STT_ROUTES.filter(r=>configured(r.p)); }catch(_){}
  if(!routes.length) throw Object.assign(new Error("Voice recordings can't be read yet without a speech-to-text key. Add a free Groq key in Settings → AI providers, or paste the words as text."),{plain:true});
  say("Listening to "+file.name+"…");
  return await transcribe(file, (file.name.split(".").pop()||"m4a").toLowerCase());
}

/* ---- anything else that is not text ---- */
async function looksBinary(file){
  const b=new Uint8Array(await file.slice(0,4096).arrayBuffer()); if(!b.length) return false;
  let bad=0; for(const x of b){ if(x===0) return true; if(x<9||(x>13&&x<32)) bad++; }
  return bad/b.length>0.1;
}
const OLD={xls:"Excel",ppt:"PowerPoint",doc:"Word"};

function cap(t,name){ const cut=t.length>LIM; return t.slice(0,LIM)+(cut?`\n[…file truncated: only the first ${LIM.toLocaleString()} characters were sent]`:""); }

const orig=window.addFiles;
if(typeof orig!=="function") return;
window.addFiles=async function(files){
  const rest=[];
  for(const f of Array.from(files||[])){
    const ext=(f.name.split(".").pop()||"").toLowerCase();
    try{
      if(/^(xlsx|xlsm)$/.test(ext)){ say("Reading "+f.name+"…"); const t=await xlsxText(f); if(!t.replace(/---[^\n]*---/g,"").trim()) throw new Error("the sheets are empty"); pendingAtt.push({kind:"doc",name:f.name,text:cap(t)}); }
      else if(ext==="pptx"){ say("Reading "+f.name+"…"); const t=await pptxText(f); if(!t.replace(/---[^\n]*---/g,"").trim()) throw new Error("the slides have no text (pictures only?)"); pendingAtt.push({kind:"doc",name:f.name,text:cap(t)}); }
      else if(AUDIO.test(f.name)||/^audio\//.test(f.type)){ const t=await audioText(f); if(!t.trim()) throw new Error("no speech heard"); pendingAtt.push({kind:"doc",name:f.name,text:cap("Transcript of the voice recording:\n"+t)}); }
      else if(OLD[ext]){ say(`${f.name} is an old ${OLD[ext]} format. Save it as .${ext}x and send it again.`); }
      else if(!f.type.startsWith("image/") && !/\.(pdf|docx)$/i.test(f.name) && await looksBinary(f)){ say(`KC can't read ${f.name} yet. Send it as PDF, Word, Excel, PowerPoint, text or a photo.`); }
      else rest.push(f);
    }catch(e){ say(e.plain?e.message:`Couldn't read ${f.name}: ${e.message}`); }
  }
  if(rest.length) return orig(rest);
  try{ renderPending(); updateSend(); }catch(_){}
};
/* let the picker offer the new kinds */
try{ const inp=document.getElementById("file"); if(inp) inp.accept=inp.accept+",.xlsx,.xlsm,.pptx,.csv,audio/*,.m4a,.mp3,.wav,.ogg,.opus"; }catch(_){}
window.kcFiles={xlsxText,pptxText,unzip};
})();
