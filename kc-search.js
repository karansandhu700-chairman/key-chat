/* KC free web search: questions about today get fresh results without any key.
   Sources, all free, keyless and open to browsers (CORS):
     - GDELT DOC 2.0 news index (api.gdeltproject.org): headlines from world news, last few days
     - Wikipedia (en.wikipedia.org API): facts and background
     - Open-Meteo (open-meteo.com): weather for a named place
   How it works: when a question needs the web (the Web search toggle, deep research,
   or a question about news / today / weather / prices / scores), KC first uses a search
   model if the user has one (Groq key or KC Pro). If not, it fetches results here,
   hands them to the free model with numbered sources, and adds a Sources list to the answer.
   Only the search words leave the phone, never the chat. Private profile and
   local-only mode never search. */
(function(){
"use strict";
if(window.kcFreeSearch) return;

const NEEDS=/\b(today|tonight|yesterday|tomorrow|this (week|month|year)|latest|recent(ly)?|breaking|news|headlines?|currently|current (news|events|price|rate|situation|status|president|prime minister|chief minister|ceo|champion|weather)|right now|at the moment|live (score|scores|updates?|match)|scores?|result of|results of|weather|forecast|temperature (in|at|of|today)|rain(ing)? (in|today|tomorrow)|price of|prices of|price today|gold rate|petrol price|stock price|share price|exchange rate|dollar rate|election|trending|who won|who is the (current|new)|what happened|aaj|khabar|mausam)\b/i;
const STOP=new Set("a an the of in on at to for from by with and or is are was were be been what whats what's who whom which when where why how do does did can could should would will please tell me give show find search latest recent current today news about any some this that these those i my we our you your it its there here now right live update updates happened happening".split(" "));

let gdeltNext=0;
async function gdeltSlot(){ const w=gdeltNext-Date.now(); gdeltNext=Math.max(Date.now(),gdeltNext)+5200; if(w>0) await new Promise(r=>setTimeout(r,w)); }
async function getJSON(url, signal, ms=9000){
  const ac=new AbortController(), t=setTimeout(()=>ac.abort(),ms);
  const stop=()=>ac.abort(); signal?.addEventListener?.("abort",stop);
  try{ const r=await fetch(url,{signal:ac.signal}); if(!r.ok) throw new Error(r.status); const tx=await r.text(); try{ return JSON.parse(tx); }catch(_){ return null; } }
  finally{ clearTimeout(t); signal?.removeEventListener?.("abort",stop); }
}
function keywords(q){
  return String(q).toLowerCase().replace(/https?:\/\/\S+/g," ").replace(/[^\p{L}\p{N}\s-]/gu," ").split(/\s+/).filter(w=>w.length>2&&!STOP.has(w)).slice(0,8);
}
const gDate=s=>{ const m=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/.exec(s||""); return m?`${m[1]}-${m[2]}-${m[3]}`:""; };

async function news(q, signal){
  const kw=keywords(q); if(!kw.length) return [];
  const tries=[kw.slice(0,4), kw.slice(0,2)].filter((t,i,a)=>t.length&&(i===0||t.join()!==a[0].join()));
  for(const t of tries){
    await gdeltSlot();
    const query=t.map(w=>w.includes("-")?`"${w}"`:w).join(" ")+" sourcelang:english";
    let failed=false;
    const j=await getJSON("https://api.gdeltproject.org/api/v2/doc/doc?format=json&mode=artlist&maxrecords=8&sort=hybridrel&timespan=7d&query="+encodeURIComponent(query),signal).catch(()=>{ failed=true; return null; });
    if(failed) return [];   /* offline or GDELT down: don't queue a second try */
    const arts=(j&&j.articles)||[];
    const seen=new Set(), out=[];
    for(const a of arts){ const k=(a.title||"").toLowerCase().slice(0,60); if(!a.url||!a.title||seen.has(k)) continue; seen.add(k); out.push({title:a.title.trim(),url:a.url,site:a.domain||"",date:gDate(a.seendate),kind:"news"}); }
    if(out.length) return out.slice(0,6);
  }
  return [];
}
async function wiki(q, signal){
  const kw=keywords(q).slice(0,5).join(" "); if(!kw) return [];
  const j=await getJSON("https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=3&prop=extracts|info&exintro=1&explaintext=1&exlimit=3&exchars=900&inprop=url&gsrsearch="+encodeURIComponent(kw),signal).catch(()=>null);
  const pages=Object.values((j&&j.query&&j.query.pages)||{}).sort((a,b)=>(a.index||0)-(b.index||0));
  return pages.filter(p=>p.extract).map(p=>({title:p.title+" (Wikipedia)",url:p.fullurl||("https://en.wikipedia.org/wiki/"+encodeURIComponent(p.title)),site:"wikipedia.org",text:p.extract.replace(/\s+/g," ").trim(),kind:"wiki"}));
}
const WMO={0:"clear sky",1:"mainly clear",2:"partly cloudy",3:"overcast",45:"fog",48:"fog",51:"light drizzle",53:"drizzle",55:"heavy drizzle",61:"light rain",63:"rain",65:"heavy rain",71:"light snow",73:"snow",75:"heavy snow",80:"rain showers",81:"rain showers",82:"heavy showers",95:"thunderstorm",96:"thunderstorm with hail",99:"thunderstorm with hail"};
async function weather(q, signal){
  if(!/\b(weather|forecast|temperature|rain(ing)?|mausam|hot|cold)\b/i.test(q)) return [];
  const m=/\b(?:in|at|for|of)\s+([\p{L}][\p{L} .'-]{1,40}?)(?:\s+(?:today|tomorrow|now|this|right|next|weather|forecast)\b|[?.!,]|$)/iu.exec(q);
  const place=m?m[1].trim():""; if(!place) return [];
  const g=await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name="+encodeURIComponent(place),signal).catch(()=>null);
  const loc=g&&g.results&&g.results[0]; if(!loc) return [];
  const w=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`,signal).catch(()=>null);
  if(!w||!w.current) return [];
  const c=w.current, d=w.daily||{};
  const days=(d.time||[]).map((t,i)=>`${t}: ${WMO[d.weather_code[i]]||"—"}, ${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°C, rain chance ${d.precipitation_probability_max?.[i]??"?"}%`).join("; ");
  const name=[loc.name,loc.admin1,loc.country].filter(Boolean).join(", ");
  return [{title:`Weather for ${name} (Open-Meteo)`,url:`https://open-meteo.com/en/docs#latitude=${loc.latitude}&longitude=${loc.longitude}`,site:"open-meteo.com",kind:"weather",
    text:`Now (${c.time} local): ${Math.round(c.temperature_2m)}°C, ${WMO[c.weather_code]||"—"}, humidity ${c.relative_humidity_2m}%, wind ${Math.round(c.wind_speed_10m)} km/h. Next days: ${days}.`}];
}

async function search(q, signal){
  const [w,n,k]=await Promise.all([weather(q,signal).catch(()=>[]), news(q,signal).catch(()=>[]), wiki(q,signal).catch(()=>[])]);
  return [...w,...n,...k].slice(0,10);
}

const textOf=c=>typeof c==="string"?c:Array.isArray(c)?c.filter(x=>x&&x.type==="text").map(x=>x.text).join(" "):"";
function lastUser(msgs){ for(let i=msgs.length-1;i>=0;i--) if(msgs[i].role==="user") return i; return -1; }
const blocked=()=>{ try{ return S.platinum?.profile==="private" || !!window.KeyChatLocalOnly?.enabled; }catch(_){ return false; } };
function hasSearchModel(opts){ try{ return candidates({vision:!!opts.vision,search:true}).length>0; }catch(_){ return false; } }

const orig=window.routeChat;
if(typeof orig!=="function") return;
window.routeChat=async function(messages, opts, onToken, signal){
  opts=opts||{}; onToken=onToken||(()=>{});
  const li=lastUser(messages||[]); const q=li>=0?textOf(messages[li].content):"";
  const auto=!opts.search && !opts.vision && q.length<600 && NEEDS.test(q.replace(/\[Attached file:[\s\S]*$/,""));
  if((!opts.search && !auto) || blocked() || !q.trim()) return orig(messages,opts,onToken,signal);
  if(hasSearchModel(opts)) return orig(messages,{...opts,search:true},onToken,signal);
  onToken("_Searching the web…_");
  let items=[]; try{ items=await search(q.slice(0,300),signal); }catch(_){}
  if(signal?.aborted) return orig(messages,{...opts,search:false},onToken,signal);
  onToken("");
  /* an explicit search (toggle, deep research, research tools) that found nothing stops here, so nothing is written from memory as if it were searched */
  if(!items.length && opts.search) throw Object.assign(new Error("Web search found no results right now. Try again in a minute, or ask in other words."),{fix:"search"});
  const today=new Date().toISOString().slice(0,10);
  const block=items.length
    ? `WEB RESULTS fetched just now (${today}). Use them to answer. Cite them inline as [1], [2]. Headlines are titles only: say what they report, do not invent details beyond them. If they do not answer the question, say so plainly and do not guess.\n`+items.map((it,i)=>`[${i+1}] ${it.title} — ${it.site}${it.date?" — "+it.date:""}\n${it.url}${it.text?"\n"+it.text:""}`).join("\n\n")
    : `WEB SEARCH found nothing for this just now (${today}). Tell the user that plainly. Do not make up news, prices, scores or events. Answer only what you know for certain, and say it may be out of date.`;
  const msgs=messages.map((m,i)=>i===li?{...m,content:typeof m.content==="string"?m.content+"\n\n"+block:Array.isArray(m.content)?m.content.concat([{type:"text",text:"\n\n"+block}]):m.content}:m);
  const r=await orig(msgs,{...opts,search:false},onToken,signal);
  /* list only the sources the answer actually used ([n] citations); none cited means none listed */
  const used=new Set(Array.from(String(r&&r.text||"").matchAll(/\[(\d{1,2})\]/g)).map(m=>+m[1]).filter(n=>n>=1&&n<=items.length));
  if(r && used.size){
    r.text=(r.text||"")+"\n\n**Sources**\n"+items.map((it,i)=>used.has(i+1)?`${i+1}. [${it.title.replace(/[\[\]]/g,"")}](${it.url})${it.date?" · "+it.date:""}`:"").filter(Boolean).join("\n");
    r.meta={...(r.meta||{}),freeSearch:items.length};
  }
  return r;
};
window.kcFreeSearch={search,news,wiki,weather,keywords,NEEDS};
})();
