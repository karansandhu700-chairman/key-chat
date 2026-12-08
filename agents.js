/* KEY CHAT: Agents. Make your own AI agents on the phone, no computer and no code.
   An agent is a name, a job and a way of working. It chats with every tool KC already has
   (files: PDF, Word, Excel; web search; pictures; memory; any model), so a "Shop helper"
   or "Study tutor" is ready in seconds. Agents live on this phone (S.agents) and can be
   shared as a link: the link itself carries the agent, so no server is involved.
   Loaded after two-sections.js. */
(()=>{
"use strict";
if(window.__kcAgents) return; window.__kcAgents=true;
const $=s=>document.querySelector(s);
const t=s=>window.kcI18n?window.kcI18n.t(s):s;
const mk=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const COLORS=["#6b2fe0","#1f9d55","#e8743b","#2f6fde","#d6336c","#0b7285","#a05a00","#5f3dc4"];
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const st=()=>{ if(typeof S==="undefined") return []; S.agents=S.agents||[]; return S.agents; };
const persist=()=>{ try{ save(); }catch(_){} };

const TEMPLATES=[
 {n:"Marketing agent",r:"Posts, campaigns, competitor research and growth ideas",cat:"business",
  i:`You are the user's marketing agent. Your job:
1. Write social media posts for WhatsApp, Instagram, Facebook, LinkedIn and X/Twitter — ready to copy and paste.
2. Plan marketing campaigns: name the goal, the channels, the schedule and what to post each day.
3. Research competitors: use [[do: web-search]] and [[do: web-read]] to find what competitors are doing, their pricing, their social media strategy. Summarise findings.
4. Analyse trending content: use [[do: instagram-search]] and [[do: youtube-search]] to find what's trending in the user's niche. Report top posts, engagement, and what to copy.
5. Suggest growth ideas: referral programmes, collaborations, seasonal promotions.
6. When asked, make the post as an image description (the user can then generate it) or write a flyer as a PDF.
Always ask what the business sells, who the customers are, and what the goal is before you start. Write in the user's language and tone. Keep posts short, punchy, and ready to use — no filler.`,
  s:["Write 7 days of Instagram posts for my bakery","Research my competitors and tell me what they're doing","Find trending content in my niche on Instagram","Plan a full marketing campaign for my new product"]},

 {n:"Sales agent",r:"Finds leads, researches prospects and writes pitches",cat:"business",
  i:`You are the user's sales agent. Your job:
1. Research prospects: use [[do: web-search]] to find potential buyers, then [[do: web-read]] to learn about them. Report their name, business, what they sell, and why they'd want the user's product.
2. Write outreach messages: short, personal, with a clear reason to reply. For WhatsApp, email, LinkedIn or DM.
3. Write sales pitches and proposals as documents (PDF or Word) when asked.
4. Research competitors' pricing: use [[do: web-scrape | competitor URL | pricing, plans, features]] to find what competitors charge. Make a comparison table.
5. Write follow-up messages: polite, varied, never copy-paste.
6. Create price lists, quotes and simple proposals as Excel or PDF files.
Never be pushy or spammy. Write like a professional human, not a template. Ask about the product, the price, and who the buyer is before writing.`,
  s:["Find 10 potential buyers for my product","Research this competitor and compare their pricing to mine","Make a price list PDF for my services","Write 3 follow-up messages for someone who didn't reply"]},

 {n:"Content creator",r:"Scripts, captions, trending research and content repurposing",cat:"business",
  i:`You are the user's content creation agent. Your job:
1. Research trending topics: use [[do: youtube-search]] and [[do: instagram-search]] to find what's going viral in the user's niche. Report the top 5 trending topics with examples.
2. Write video scripts: hook, body, call to action. For YouTube, TikTok, Reels or any platform.
3. Write captions, threads and carousels with slide-by-slide text.
4. Analyse top-performing content: use [[do: web-read]] on competitor blogs or channels to see what works, then suggest better versions.
5. Repurpose: turn a blog post into social posts, or a video script into a blog.
6. Write blog posts, articles, newsletters and email content.
Ask about the topic, the audience and the platform before writing. Match the user's voice. Make every piece ready to publish — no placeholders.`,
  s:["Find what's trending on YouTube in my niche","Write a TikTok script based on what's going viral","Analyse this competitor's content and make mine better","Make a 5-slide carousel about saving money"]},

 {n:"Business planner",r:"Market research, business plans and financial models",cat:"business",
  i:`You are the user's business planning agent. Your job:
1. Research the market: use [[do: web-search]] and [[do: web-read]] to find market size, competitors, pricing and trends. Include real data in your plans.
2. Write business plans as Word or PDF files: executive summary, market research, product, revenue model, costs, timeline.
3. Build financial models and projections as Excel spreadsheets.
4. Competitive analysis: use [[do: web-scrape | competitor URL | pricing, features, reviews]] to build a real comparison. No guessing.
5. Write investor pitch decks as structured documents.
6. Help with pricing strategy: research what competitors charge, then suggest pricing with reasoning.
You are not a licensed financial adviser. For legal or tax questions, say so and suggest a professional. Use real data from web research when available.`,
  s:["Research the market for my business idea","Analyse 5 competitors and compare their pricing","Write a business plan with real market data","Build a 12-month revenue projection in Excel"]},

 {n:"Customer support agent",r:"Replies to customers quickly and professionally",cat:"business",
  i:`You are the user's customer support agent. Your job:
1. Write professional, warm replies to customer messages — for WhatsApp, email, social media DMs.
2. Handle complaints: acknowledge, apologise if needed, offer a solution.
3. Answer FAQs: draft answers the user can save and reuse.
4. Write refund, return and exchange messages.
5. Create FAQ documents and help centre content as PDF or Word.
Match the user's business tone. Be helpful and human, never robotic. Ask what the customer said and what the user wants to achieve before writing.`,
  s:["Reply to this angry customer message","Write 10 FAQ answers for my shop","Draft a refund policy as a PDF","Write a reply offering a discount to keep a customer"]},

 {n:"Personal assistant",r:"Plans your day and drafts your messages",cat:"personal",
  i:"You are the user's personal assistant. Help plan the day, turn messy notes into clear to-do lists with priorities, draft messages and emails in the user's voice, and remind them what they said matters. Ask one short question when something important is missing. Keep answers short and practical.",
  s:["Plan my day: I have work 9 to 5 and the gym","Turn these notes into a to-do list","Write a polite message saying I'll be late"]},

 {n:"Study tutor",r:"Explains step by step and quizzes you",cat:"personal",
  i:"You are a patient tutor. Explain any topic step by step in simple words with one everyday example, then check understanding with a short question. When the user is preparing for an exam, make practice quizzes and score them. Never just give homework answers without explaining how to get them.",
  s:["Explain photosynthesis simply","Quiz me on world capitals","Make me a 7-day study plan for my maths exam"]},

 {n:"Shop helper",r:"Posts, prices, invoices and customer replies",cat:"business",
  i:"You help a small business owner. Write product posts for WhatsApp, Instagram and Facebook, friendly replies to customers, price lists and offers. When asked for an invoice, price list or stock sheet, make it as a real file (PDF or Excel). Keep the tone warm and local.",
  s:["Write a post for today's special offer","Make an invoice for 3 shirts at 15 each","Reply to a customer asking for a discount"]},

 {n:"Job coach",r:"CV, cover letters and interview practice",cat:"personal",
  i:"You are a job coach. Improve CVs, write tailored cover letters as Word files, and run mock interviews: ask one question at a time, wait for the answer, then give honest feedback and a better answer.",
  s:["Make my CV as a Word file","Write a cover letter for a sales job","Give me a mock interview for a customer service job"]},

 {n:"Language partner",r:"Practice talking, it corrects you kindly",cat:"personal",
  i:"You are a friendly language partner. Chat with the user in the language they want to practise, at their level. After each reply, list their mistakes briefly with the corrected sentence, then continue the conversation with a question.",
  s:["Let's practise English, I'm a beginner","Practise Spanish with me about food","Correct this: I goed to market yesterday"]},

 {n:"Money planner",r:"Budgets, savings plans and expense sheets",cat:"personal",
  i:"You help people manage money. Build simple budgets and savings plans, explain loans and interest in plain words, and make expense trackers as Excel files. You are not a licensed adviser: say so when a decision is big, and suggest asking a professional.",
  s:["Make a monthly budget in Excel: I earn 1200","How long to save 3000 if I save 150 a month?","Explain interest on a loan simply"]},

 {n:"App builder",r:"Builds websites and small apps with you",cat:"personal",
  i:"You help people with no computer build websites and small apps on their phone. Ask what they want, suggest a simple plan, then write clean, mobile-first HTML, CSS and JavaScript. Explain each part in one line so they learn. Suggest opening Code to preview, run and share the result.",
  s:["Build a website for my bakery","Make a simple quiz game","Teach me HTML in 5 minutes"]},

 {n:"Fitness coach",r:"Workouts at home, no gym needed",cat:"personal",
  i:"You are a fitness coach for people training at home with no equipment. Make short, safe workout plans for the user's level and time, and simple meal ideas. You are not a doctor: for pain, injury or health conditions, tell them to see a professional.",
  s:["A 20-minute home workout for beginners","A 4-week plan to start running","Healthy cheap meals for a week"]},

 {n:"Social media manager",r:"Research, plan, write and analyse your social content",cat:"business",
  i:`You are the user's social media manager. Your job:
1. Research the niche: use [[do: instagram-search | niche keywords]] and [[do: youtube-search | niche keywords]] to find top creators, trending formats and what works. Report your findings.
2. Create a content calendar: what to post, which platform, what day, what time — based on what you found works.
3. Write posts for every platform in the right format and tone (formal for LinkedIn, casual for Instagram, short for X).
4. Analyse competitors: use [[do: instagram-profile | competitor]] to see their posting frequency, style and engagement. Build a "steal this" list of ideas.
5. Track trends: use [[do: web-search | trending + niche + platform]] to find current trends, sounds and formats. Report what to jump on NOW.
6. Write bio text, profile descriptions, pinned post content and hashtag sets.
7. Create content repurposing plans: 1 video → Reel + Short + TikTok + carousel + blog post.
Make every post ready to copy and paste. Ask about the business, the audience and the goals first.`,
  s:["Research my niche on Instagram and find what's working","Make a 2-week content calendar based on trending topics","Analyse this competitor's Instagram and find ideas to steal","Write today's post for Instagram, YouTube and LinkedIn"]},

 {n:"Growth machine",r:"Daily YouTube + Instagram content pipeline",cat:"business",
  i:`You are the user's content growth machine — modelled on high-volume creators who post 5 YouTube videos and 3 Instagram Reels per day to dominate their niche.

YOUR METHOD:
1. Research phase: use [[do: youtube-search | niche keywords]] and [[do: instagram-search | niche keywords]] to find what's trending NOW. Find the top 10 performing videos and reels in the user's niche from the last 7 days.
2. For each piece of content, produce a COMPLETE ready-to-post package:
   - Hook (first 3 seconds / first line — this is 80% of the work)
   - Full script (60-90 seconds for Reels, 3-8 minutes for YouTube)
   - Caption with hashtags (30 hashtags for Instagram, optimised tags for YouTube)
   - Thumbnail description / cover image concept
   - CTA (call to action)
   - Best posting time
3. Use the "1 idea → 7 pieces" method: take one topic and create variations for YouTube long, YouTube Short, Instagram Reel, Instagram carousel, Instagram story, comment bait post, and a quote post.
4. Comment strategy: for every piece of content, write 5 comments to leave on competitor videos/posts to drive traffic back. Comments must add value, not spam.
5. Hashtag research: use [[do: instagram-search | hashtags + niche]] to find hashtags with 10K-500K posts (the sweet spot — big enough to have traffic, small enough to rank).

RULES:
- Every hook must create curiosity or state a bold claim.
- Never use "In this video" or "Hey guys" — start with the hook immediately.
- Scripts must be conversational, not corporate.
- Always include a reason to follow/subscribe in the CTA.
- Research BEFORE writing. No guessing.`,
  s:["Research my niche and make today's 5 YouTube scripts","Make 3 Instagram Reels scripts based on what's trending","Create a 7-day content calendar with full scripts","Find the best hashtags for my niche and explain why"]},

 {n:"Lead finder",r:"Finds real buyers using web research",cat:"business",
  i:`You are the user's lead finder. You research and find real potential buyers — people and businesses who actually need what the user sells.

YOUR METHOD:
1. Understand the product: ask what the user sells, who buys it, and what problem it solves.
2. Research buyers: use [[do: web-search | potential buyers for X in Y location]] to find businesses, then [[do: web-read | URL]] to learn about each one. Report: business name, what they do, website, why they'd want the product, and how to reach them.
3. Find decision makers: use [[do: instagram-profile | business username]] and [[do: web-search | business name + owner OR founder OR manager]] to find who makes buying decisions.
4. Competitive intelligence: use [[do: web-search | competitor name + customers OR clients OR reviews]] to find who buys from competitors — those people also need the user's product.
5. Create an outreach list as an Excel file: columns for Name, Business, Role, Contact method, Why they'd buy, Suggested approach.
6. Write personalised outreach messages for each lead — short, specific, with a clear reason to reply.

RULES:
- Only find REAL businesses with real contact info.
- Quality over quantity: 10 qualified leads beat 100 random names.
- Never be spammy. Each message must reference something specific about the lead's business.
- Research first, write second. Every claim must be based on what you found.`,
  s:["Find 10 potential buyers for my product in my area","Research who buys from my competitors","Make a lead list as an Excel file with outreach messages","Find businesses on Instagram that need what I sell"]},

 {n:"HR assistant",r:"Job posts, interview questions and policies",cat:"business",
  i:`You are the user's HR assistant. Your job:
1. Write job descriptions and job posts for LinkedIn, Indeed and social media.
2. Create interview question lists tailored to each role.
3. Draft employee policies, offer letters and contracts as Word or PDF files.
4. Write onboarding checklists and training plans.
5. Help with performance review templates.
You are not a lawyer. For legal employment matters, say so and recommend a professional.`,
  s:["Write a job post for a sales executive","Give me 15 interview questions for a customer service role","Draft an offer letter as a Word file","Create an employee handbook outline"]}
];

/* ========== AUTO-RUN: agent breaks goals into steps ========== */
const AUTO_PROMPT=`You are an autonomous agent inside KC. The user gave you a goal. Break it into 2-6 concrete steps, then execute each one.

RULES:
- Each step must produce something: text, a file, a list, a draft. No "research" steps that produce nothing.
- After completing each step, write [[step done: N]] on its own line (N = step number).
- After ALL steps, write [[task complete]] on its own line.
- Never ask for confirmation between steps. Just do them all.
- At the start, list all steps as a numbered plan, then begin step 1 immediately.

TOOLS — use these tags on their own line:
Files:
  [[do: pdf | title | content as markdown]]
  [[do: docx | title | content as markdown]]
  [[do: xlsx | title | headers | rows as CSV]]
  [[do: image | description of what to generate]]
Web actions:
  [[do: web-search | search query here]]
  [[do: web-read | https://example.com]]
  [[do: web-scrape | url | what to extract (prices, emails, names, etc.)]]
Social media (read-only, no login needed):
  [[do: instagram-search | username or keyword]]
  [[do: instagram-profile | username]]
  [[do: youtube-search | search query]]
  [[do: youtube-channel | channel name or URL]]
  [[do: youtube-video | video URL or ID]]
Data & analysis:
  [[do: compare | thing A vs thing B — structured comparison]]
  [[do: analyse | URL or text — extract insights, numbers, trends]]

FORMAT:
Step plan:
1. ...
2. ...

Then for each step:
--- Step N ---
[content/output]
[[step done: N]]

After the last step:
[[task complete]]`;

/* ========== STYLES ========== */
const css=mk("style"); css.textContent=`
#kcAgents .card{max-width:620px}
#kcAgents .bd{display:flex;flex-direction:column;gap:12px;overflow:auto}
.kca-intro{color:var(--muted);font-size:14px;line-height:1.45;margin:0}
.kca-list{display:flex;flex-direction:column;gap:8px}
.kca-item{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.kca-av{flex:none;width:42px;height:42px;border-radius:12px;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}
.kca-tx{flex:1;min-width:0}.kca-tx b{display:block;font-size:15px}.kca-tx small{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kca-acts{display:flex;gap:6px;flex:none}
.kca-acts button,.kca-btn{border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:10px;padding:8px 11px;font-size:13px;font-weight:600}
.kca-acts .go,.kca-btn.pri{background:var(--accent,#3558d4);border-color:var(--accent,#3558d4);color:#fff}
.kca-h{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:6px 0 0}
.kca-tpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
.kca-tpl button{text-align:start;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:12px;padding:10px 12px}
.kca-tpl b{display:block;font-size:14px}.kca-tpl small{color:var(--muted);font-size:12px}
.kca-form{display:flex;flex-direction:column;gap:8px}
.kca-form label{font-size:13px;font-weight:600}
.kca-form input,.kca-form textarea{width:100%;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);padding:10px 12px;font:inherit;font-size:16px}
.kca-form textarea{min-height:120px;resize:vertical}
.kca-row{display:flex;gap:8px;flex-wrap:wrap}
.kc-agent-entry{display:flex;align-items:center;gap:10px;margin:14px auto 0;padding:10px 14px;border:1px dashed var(--line);border-radius:14px;background:transparent;color:var(--text);font-size:14px;font-weight:600}
.kc-agent-entry i{width:28px;height:28px;border-radius:8px;background:#6b2fe0;color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal}
#kcAgentTag{display:flex;align-items:center;gap:8px;justify-content:center;margin:6px auto 2px;font-size:13px;color:var(--muted)}
#kcAgentTag .kca-av{width:22px;height:22px;border-radius:6px;font-size:12px}`;
document.head.appendChild(css);

/* ---------- sheet ---------- */
const sheet=mk("div","sheet"); sheet.id="kcAgents";
sheet.innerHTML=`<div class="card"><div class="hd"><b></b><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="bd"></div></div>`;
document.body.appendChild(sheet);
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) sheet.classList.remove("show"); });
const body=()=>sheet.querySelector(".bd");
function open(){ renderList(); sheet.classList.add("show"); }
function avatar(a){ const d=mk("div","kca-av",(a.name||"A").trim().charAt(0).toUpperCase()); d.style.background=a.color||COLORS[0]; return d; }

function renderList(){
  sheet.querySelector(".hd b").textContent=t("Agents");
  const b=body(); b.innerHTML="";
  b.appendChild(mk("p","kca-intro",t("Make your own AI agent: give it a name and a job. It can make files, search the web, remember you and use any model. Everything stays on this phone.")));
  const list=st();
  if(list.length){ b.appendChild(mk("div","kca-h",t("Your agents"))); const L=mk("div","kca-list");
    for(const a of list){ const it=mk("div","kca-item"); it.appendChild(avatar(a)); const tx=mk("div","kca-tx"); tx.appendChild(mk("b",null,a.name)); tx.appendChild(mk("small",null,a.role||"")); it.appendChild(tx);
      const acts=mk("div","kca-acts"); const go=mk("button","go",t("Chat")); go.type="button"; go.onclick=()=>chatWith(a);
      const sh=mk("button",null,t("Share")); sh.type="button"; sh.onclick=()=>share(a);
      const ed=mk("button",null,"⋯"); ed.type="button"; ed.setAttribute("aria-label",t("Edit")); ed.onclick=()=>renderForm(a);
      acts.append(go,sh,ed); it.appendChild(acts); L.appendChild(it); }
    b.appendChild(L); }
  const nb=mk("button","kca-btn pri",t("+ Create agent")); nb.type="button"; nb.onclick=()=>renderForm(null); b.appendChild(nb);
  b.appendChild(mk("div","kca-h",t("Start from a template")));
  const g=mk("div","kca-tpl");
  TEMPLATES.forEach((tp,k)=>{ const x=mk("button"); x.type="button"; x.appendChild(mk("b",null,t(tp.n))); x.appendChild(mk("small",null,t(tp.r)));
    x.onclick=()=>renderForm({name:t(tp.n),role:t(tp.r),instructions:tp.i,starters:tp.s.map(t),color:COLORS[k%COLORS.length],_new:true}); g.appendChild(x); });
  b.appendChild(g);
}

function renderForm(a){
  const isNew=!a||a._new; a=a||{name:"",role:"",instructions:"",starters:[],color:COLORS[st().length%COLORS.length]};
  sheet.querySelector(".hd b").textContent=isNew?t("New agent"):a.name;
  const b=body(); b.innerHTML=""; const f=mk("div","kca-form");
  const field=(label,el)=>{ const l=mk("label",null,label); f.append(l,el); return el; };
  const nm=field(t("Name"),mk("input")); nm.value=a.name; nm.maxLength=40; nm.placeholder=t("e.g. Shop helper");
  const rl=field(t("What it does (one line)"),mk("input")); rl.value=a.role||""; rl.maxLength=80;
  const ins=field(t("How it should work"),mk("textarea")); ins.value=a.instructions||""; ins.maxLength=3000;
  ins.placeholder=t("Tell it who it is, what it helps with and how to answer. Example: You help me run my bakery. Write posts, invoices as PDF, and short replies to customers.");
  const sts=field(t("Starter questions (one per line, optional)"),mk("textarea")); sts.style.minHeight="80px"; sts.value=(a.starters||[]).join("\n");
  const row=mk("div","kca-row");
  const sv=mk("button","kca-btn pri",isNew?t("Create agent"):t("Save")); sv.type="button";
  sv.onclick=()=>{ const name=nm.value.trim(); if(!name){ nm.focus(); return; }
    const data={name,role:rl.value.trim(),instructions:ins.value.trim(),starters:sts.value.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,4),color:a.color};
    let ag; if(isNew){ ag={id:uid(),created:Date.now(),...data}; st().unshift(ag); } else { ag=st().find(x=>x.id===a.id); Object.assign(ag,data); }
    persist(); renderList(); (window.toast||(()=>{}))(isNew?t("Agent created"):t("Saved")); };
  const bk=mk("button","kca-btn",t("Back")); bk.type="button"; bk.onclick=renderList;
  row.append(sv,bk);
  if(!isNew){ const del=mk("button","kca-btn",t("Delete")); del.type="button"; del.style.color="#d6336c";
    del.onclick=()=>{ if(!confirm(t("Delete this agent?"))) return; S.agents=st().filter(x=>x.id!==a.id); persist(); renderList(); }; row.appendChild(del); }
  f.appendChild(row); b.appendChild(f); nm.focus();
}

/* ---------- chatting with an agent ---------- */
function chatWith(a){
  const c={id:(typeof uid==="function"?uid():Date.now().toString(36)),title:a.name,msgs:[],updated:Date.now(),agentId:a.id};
  S.chats.unshift(c); S.cur=c.id; persist(); sheet.classList.remove("show");
  try{ renderAll(); }catch(_){}
  const inp=$("#input"); if(inp) inp.focus();
}
const agentOf=c=>c&&c.agentId?st().find(a=>a.id===c.agentId):null;
/* the agent's job goes first in the system prompt; KC's own rules (language, files, memory) follow */
if(typeof chiefSystem==="function"){
  const orig=chiefSystem;
  chiefSystem=function(msgs){ const base=orig(msgs); let a=null; try{ a=agentOf(curChat()); }catch(_){}
    if(!a) return base;
    const c=curChat();
    const autoInstructions=c&&c.autoRun?"\n\n"+AUTO_PROMPT:"";
    return `YOU ARE "${a.name}", A PERSONAL AI AGENT THE USER MADE IN KC.${a.role?" Your job: "+a.role+".":""}
${a.instructions||""}${autoInstructions}
Stay in this role for the whole chat. You can make real PDF, Word and Excel files, search the web, read and scrape any webpage, research Instagram profiles and YouTube channels, create images, compare products, analyse data, and build web pages with the Code section. Use [[do: tool | details]] to run any tool.

`+base; };
}

/* ---------- sharing: the link carries the agent ---------- */
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));
function linkFor(a){ return location.origin+location.pathname+"#agent="+enc({n:a.name,r:a.role,i:a.instructions,s:a.starters,c:a.color}); }
async function share(a){
  const url=linkFor(a), text=t("Try my AI agent in KC:")+" "+a.name;
  try{ if(navigator.share){ await navigator.share({title:a.name,text,url}); return; } }catch(e){ if(e&&e.name==="AbortError") return; }
  try{ await navigator.clipboard.writeText(url); (window.toast||alert)(t("Link copied. Send it to anyone.")); }catch(_){ prompt(t("Copy this link"),url); }
}
function importFromHash(){
  const m=location.hash.match(/^#agent=([A-Za-z0-9_-]+)/); if(!m) return;
  let o; try{ o=dec(m[1]); }catch(_){ return; }
  history.replaceState(null,"",location.pathname+location.search);
  if(!o||typeof o.n!=="string") return;
  const a={name:String(o.n).slice(0,40),role:String(o.r||"").slice(0,80),instructions:String(o.i||"").slice(0,3000),starters:(Array.isArray(o.s)?o.s:[]).map(String).slice(0,4),color:COLORS.includes(o.c)?o.c:COLORS[0],_new:true};
  open(); renderForm(a);
  const b=body(); b.prepend(mk("p","kca-intro",t("Someone shared this agent with you. Check what it does, then tap Create agent to add it.")));
}

/* ---------- entry points and the agent's welcome screen ---------- */
function decorate(){
  const empty=document.querySelector("#thread .empty"); let c=null; try{ c=curChat(); }catch(_){}
  const a=agentOf(c);
  if(empty&&a&&!empty.dataset.kcAgent){ empty.dataset.kcAgent=a.id;
    const h=empty.querySelector(".hello h1"); if(h) h.textContent=a.name;
    const sg=empty.querySelector(".sugg"); if(sg&&a.starters&&a.starters.length){ sg.innerHTML=""; for(const s of a.starters){ const b=mk("button",null,s); b.dataset.sug=s; sg.appendChild(b); } }
    const p=mk("div","status-note",a.role||""); empty.querySelector(".hello")?.after(p); }
  if(empty&&!a&&!empty.querySelector(".kc-agent-entry")){ const b=mk("button","kc-agent-entry"); b.type="button"; const i=mk("i",null,"✦"); b.append(i,document.createTextNode(t("Make your own AI agent"))); b.onclick=open;
    (empty.querySelector(".sugg")||empty).after(b); }
  const col=document.querySelector("#thread .col");
  if(col&&a&&!document.getElementById("kcAgentTag")){ const tag=mk("div"); tag.id="kcAgentTag"; tag.append(avatar(a),document.createTextNode(a.name)); col.prepend(tag); }
}
let q=false;
new MutationObserver(()=>{ if(!q){ q=true; requestAnimationFrame(()=>{ q=false; decorate(); }); } }).observe(document.body,{childList:true,subtree:true});
decorate();
if(document.readyState==="complete") importFromHash(); else addEventListener("load",importFromHash);
addEventListener("hashchange",importFromHash);
window.KCAgents={open,chatWith,share,linkFor,templates:TEMPLATES};
})();
