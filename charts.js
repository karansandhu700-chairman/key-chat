/* KC charts: data analysis answers with real charts.
   The model is told (window.kcExtraRules) to answer chart requests with a fenced block:
     ```chart
     {"type":"bar","title":"Sales by month","labels":["Jan","Feb"],"series":[{"name":"Sales","values":[120,180]}],"unit":"₹"}
     ```
   This file turns every such block in the chat into an SVG chart (bar, line or pie) with a legend,
   a "Table" toggle that shows the numbers, and "Save image" (PNG). Runs on the phone, no server. */
(function(){
"use strict";
if(window.__kcCharts) return; window.__kcCharts=true;
const tr=s=>{ try{ return window.kcI18n?window.kcI18n.t(s):s; }catch(_){ return s; } };
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const COLORS=["#2f5bd3","#e8833a","#2a9d6f","#c2417a","#7a5cd6","#c9a227"];

const RULE=`CHARTS: When the user asks for a chart or graph, or when a chart clearly helps explain numbers (for example data from a file they attached), include exactly one fenced code block with the language "chart" containing only JSON like:
{"type":"bar","title":"Monthly sales 2026","labels":["Jan","Feb","Mar"],"series":[{"name":"Sales","values":[120,180,150]}],"unit":"₹"}
type is "bar", "line" or "pie" (pie uses only the first series). Up to 12 labels and 4 series. values must be plain numbers computed from the user's data; never invent data. Put a one-line takeaway in your text, outside the block. KC draws the chart itself.`;
(window.kcExtraRules=window.kcExtraRules||[]).push(()=>RULE);

const css=document.createElement("style");
css.textContent=`.kcChart{border:1px solid var(--line,#e5e5e5);border-radius:16px;padding:12px;margin:8px 0;background:var(--panel,#fff)}
.kcChart h4{margin:0 0 8px;font-size:15px}
.kcChart svg{display:block;width:100%!important;height:auto!important;stroke:none;stroke-width:0;fill:currentColor}
.kcChart svg text{stroke:none}
.kcChart .lg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:13px}
.kcChart .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.kcChart .ca{display:flex;gap:8px;margin-top:10px}
.kcChart .ca button{border:1px solid var(--line,#ddd);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;background:var(--bg,#fafafa);color:inherit}
.kcChart table{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px}
.kcChart td,.kcChart th{border-bottom:1px solid var(--line,#eee);padding:6px;text-align:right}
.kcChart td:first-child,.kcChart th:first-child{text-align:left}
.kcChart .err{color:var(--muted,#777);font-size:13px}`;
document.head.appendChild(css);

function nice(max){ if(max<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(max))); const n=max/p; return ([1,1.5,2,2.5,3,4,5,6,8,10].find(x=>n<=x)||10)*p; }
function fmt(v,unit){ const a=Math.abs(v); const s=a>=1e7?(v/1e7).toFixed(1)+"Cr":a>=1e5?(v/1e5).toFixed(1)+"L":a>=1e3?(v/1e3).toFixed(1)+"k":String(Math.round(v*100)/100); return (unit&&unit.length<=2?unit:"")+s; }

function validate(d){
  if(!d||typeof d!=="object") throw 0;
  const type=["bar","line","pie"].includes(d.type)?d.type:"bar";
  const labels=(Array.isArray(d.labels)?d.labels:[]).slice(0,12).map(String);
  const series=(Array.isArray(d.series)?d.series:[]).slice(0,4).map((s,i)=>({name:String(s&&s.name||("Series "+(i+1))),values:labels.map((_,j)=>{ const v=Number(s&&s.values&&s.values[j]); return isFinite(v)?v:0; })}));
  if(!labels.length||!series.length) throw 0;
  return {type,title:String(d.title||""),labels,series,unit:String(d.unit||"")};
}
function svgFor(d){
  const W=360,H=240,L=44,R=10,T=12,B=d.labels.length>6?54:30, pw=W-L-R, ph=H-T-B;
  let g="";
  if(d.type==="pie"){
    const vals=d.series[0].values.map(v=>Math.max(0,v)), tot=vals.reduce((a,b)=>a+b,0)||1; let a0=-Math.PI/2; const cx=W/2,cy=H/2,r=Math.min(W,H)/2-14;
    vals.forEach((v,i)=>{ const a1=a0+v/tot*Math.PI*2, large=a1-a0>Math.PI?1:0;
      const x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1);
      g+= vals.length===1||v===tot?`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COLORS[i%6]}"/>`:`<path d="M${cx},${cy}L${x0.toFixed(1)},${y0.toFixed(1)}A${r},${r} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)}Z" fill="${COLORS[i%6]}" stroke="#fff" stroke-width="1.5"><title>${E(d.labels[i])}: ${E(fmt(v,d.unit))} (${Math.round(v/tot*100)}%)</title></path>`;
      if(v/tot>0.06){ const am=(a0+a1)/2; g+=`<text x="${(cx+r*0.62*Math.cos(am)).toFixed(1)}" y="${(cy+r*0.62*Math.sin(am)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="#fff" font-weight="600">${Math.round(v/tot*100)}%</text>`; }
      a0=a1; });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(d.title||"Pie chart")}">${g}</svg>`;
  }
  const all=d.series.flatMap(s=>s.values), mx=nice(Math.max(0,...all)), mn=Math.min(0,...all)<0?-nice(-Math.min(...all)):0, span=mx-mn||1;
  const y=v=>T+ph-(v-mn)/span*ph;
  for(let i=0;i<=4;i++){ const v=mn+span*i/4, yy=y(v).toFixed(1); g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="#8884" stroke-width="1"/><text x="${L-6}" y="${yy}" text-anchor="end" dominant-baseline="middle" font-size="10" fill="currentColor" opacity=".7">${E(fmt(v,d.unit))}</text>`; }
  const n=d.labels.length, step=pw/n;
  d.labels.forEach((lb,i)=>{ const x=L+step*i+step/2, t=lb.length>10?lb.slice(0,9)+"…":lb;
    g+= n>6?`<text transform="translate(${x.toFixed(1)},${T+ph+10}) rotate(-40)" text-anchor="end" font-size="10" fill="currentColor" opacity=".8">${E(t)}</text>`:`<text x="${x.toFixed(1)}" y="${T+ph+16}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".8">${E(t)}</text>`; });
  if(d.type==="bar"){
    const k=d.series.length, bw=Math.max(3,step*0.72/k);
    d.series.forEach((s,si)=>s.values.forEach((v,i)=>{ const x=L+step*i+step*0.14+bw*si, y0=y(Math.max(0,v)), h=Math.abs(y(v)-y(0));
      g+=`<rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" rx="2" fill="${COLORS[si%6]}"><title>${E(s.name)} · ${E(d.labels[i])}: ${E(fmt(v,d.unit))}</title></rect>`; }));
  } else {
    d.series.forEach((s,si)=>{ const pts=s.values.map((v,i)=>`${(L+step*i+step/2).toFixed(1)},${y(v).toFixed(1)}`);
      g+=`<polyline points="${pts.join(" ")}" fill="none" stroke="${COLORS[si%6]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      s.values.forEach((v,i)=>{ g+=`<circle cx="${(L+step*i+step/2).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" fill="${COLORS[si%6]}"><title>${E(s.name)} · ${E(d.labels[i])}: ${E(fmt(v,d.unit))}</title></circle>`; }); });
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(d.title||d.type+" chart")}">${g}</svg>`;
}
function tableFor(d){
  return `<table><thead><tr><th></th>${d.series.map(s=>`<th>${E(s.name)}</th>`).join("")}</tr></thead><tbody>${d.labels.map((l,i)=>`<tr><td>${E(l)}</td>${d.series.map(s=>`<td>${E((d.unit.length<=2?d.unit:"")+s.values[i].toLocaleString())}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function savePng(box,d){
  const svg=box.querySelector("svg"); if(!svg) return;
  const clone=svg.cloneNode(true); clone.setAttribute("xmlns","http://www.w3.org/2000/svg"); clone.setAttribute("width","720"); clone.setAttribute("height","480");
  clone.style.color="#222"; clone.insertAdjacentHTML("afterbegin",`<rect width="100%" height="100%" fill="#fff"/>`);
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:"image/svg+xml"}));
  const img=new Image(); img.onload=()=>{ const c=document.createElement("canvas"); c.width=720; c.height=480; c.getContext("2d").drawImage(img,0,0); URL.revokeObjectURL(url);
    c.toBlob(b=>{ const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=(d.title||"chart").replace(/[^\w\- ]+/g,"").trim().slice(0,40)+".png"; document.body.appendChild(a); a.click(); a.remove(); },"image/png"); };
  img.src=url;
}
function upgrade(code){
  const pre=code.closest("pre"); if(!pre||pre.dataset.kcChart) return;
  let d; try{ d=validate(JSON.parse(code.textContent)); }catch(_){ return; } /* still streaming or not valid: leave the code as is */
  pre.dataset.kcChart="1";
  const box=document.createElement("div"); box.className="kcChart";
  box.innerHTML=(d.title?`<h4>${E(d.title)}</h4>`:"")+svgFor(d)+
    `<div class="lg">${(d.type==="pie"?d.labels.map((l,i)=>[l,i]):d.series.map((s,i)=>[s.name,i])).map(([n,i])=>`<span><i style="background:${COLORS[i%6]}"></i>${E(n)}</span>`).join("")}</div>`+
    `<div class="ca"><button type="button" data-c="table">${tr("Table")}</button><button type="button" data-c="png">${tr("Save image")}</button></div><div class="tb" hidden>${tableFor(d)}</div>`;
  box.addEventListener("click",e=>{ const b=e.target.closest("[data-c]"); if(!b) return;
    if(b.dataset.c==="table"){ const t=box.querySelector(".tb"); t.hidden=!t.hidden; } else savePng(box,d); });
  pre.replaceWith(box);
}
function scan(root){ (root||document).querySelectorAll('code.language-chart').forEach(upgrade); }
new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes) if(n.nodeType===1){ if(n.matches&&n.matches("code.language-chart")) upgrade(n); else if(n.querySelector) scan(n); } }).observe(document.documentElement,{childList:true,subtree:true});
scan();
window.kcCharts={svgFor,validate,scan};
})();
