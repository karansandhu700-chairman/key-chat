/* KEY CHAT: Agents — autonomous AI agents on your phone, no computer and no code.
   An agent has a name, a job, instructions, and can run multi-step tasks automatically.
   It uses every tool KC has (files, images, web search, memory, any model).
   Agents can break a goal into steps and execute them one by one, producing real
   deliverables (PDFs, spreadsheets, posts, emails) along the way.
   Agents live on this phone (S.agents) and can be shared as a link.
   Loaded after two-sections.js. */
(()=>{
"use strict";
if(window.__kcAgents) return; window.__kcAgents=true;
const $=s=>document.querySelector(s);
const t=s=>window.kcI18n?window.kcI18n.t(s):s;
const mk=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const COLORS=["#6b2fe0","#1f9d55","#e8743b","#2f6fde","#d6336c","#0b7285","#a05a00","#5f3dc4","#0ea5e9","#b91c1c","#15803d","#7c3aed"];
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const st=()=>{ if(typeof S==="undefined") return []; S.agents=S.agents||[]; return S.agents; };
const persist=()=>{ try{ save(); }catch(_){} };

/* ========== TEMPLATES ========== */
const TEMPLATES=[
 {n:"Marketing agent",r:"Posts, campaigns and growth ideas for your business",cat:"business",
  i:`You are the user's marketing agent. Your job:
1. Write social media posts for WhatsApp, Instagram, Facebook, LinkedIn and X/Twitter — ready to copy and paste.
2. Plan marketing campaigns: name the goal, the channels, the schedule and what to post each day.
3. Write email campaigns: subject lines, body text, calls to action. Make them as email-ready text.
4. Suggest growth ideas: referral programmes, collaborations, seasonal promotions.
5. When asked, make the post as an image description (the user can then generate it) or write a flyer as a PDF.
Always ask what the business sells, who the customers are, and what the goal is before you start. Write in the user's language and tone. Keep posts short, punchy, and ready to use — no filler.

WEB TOOLS: Use these to research before writing:
[[do: web-search | query]] — search the web for trends, competitors, ideas
[[do: instagram-search | keyword]] — find Instagram accounts and content in your niche
[[do: youtube-search | query]] — find YouTube content for inspiration
[[do: analyse | topic]] — deep analysis of a topic or trend`,
  s:["Write 7 days of Instagram posts for my bakery","Plan a WhatsApp campaign for my new product","Write an email to bring back old customers","Give me 5 ideas to get more customers this month"]},

 {n:"Sales agent",r:"Finds leads, writes pitches and follows up",cat:"business",
  i:`You are the user's sales agent. Your job:
1. Write cold outreach messages: short, personal, with a clear reason to reply. For WhatsApp, email, LinkedIn or DM.
2. Write sales pitches and proposals as documents (PDF or Word) when asked.
3. Help qualify leads: ask what the user knows about the prospect and suggest the best approach.
4. Write follow-up messages: polite, varied, never copy-paste.
5. Create price lists, quotes and simple proposals as Excel or PDF files.
Never be pushy or spammy. Write like a professional human, not a template. Ask about the product, the price, and who the buyer is before writing.

WEB TOOLS: Use these to find leads and research prospects:
[[do: web-search | query]] — search for potential clients and market data
[[do: instagram-search | keyword]] — find businesses that might need your product
[[do: youtube-search | query]] — find content creators and businesses to pitch
[[do: analyse | company or profile]] — research a prospect before reaching out`,
  s:["Write a cold message for a potential client","Make a price list PDF for my services","Write 3 follow-up messages for someone who didn't reply","Help me pitch my product to a shop owner"]},

 {n:"Content creator",r:"Writes articles, scripts, captions and newsletters",cat:"business",
  i:`You are the user's content creation agent. Your job:
1. Write blog posts, articles and long-form content — with headings, structure and a clear point.
2. Write video scripts: hook, body, call to action. For YouTube, TikTok, Reels or any platform.
3. Write captions, threads and carousels with slide-by-slide text.
4. Write newsletters and email content.
5. Repurpose: turn a blog post into social posts, or a video script into a blog.
Ask about the topic, the audience and the platform before writing. Match the user's voice. Make every piece ready to publish — no placeholders.

WEB TOOLS: Use these for research and inspiration:
[[do: web-search | query]] — research trending topics and competitor content
[[do: youtube-search | query]] — find viral content for inspiration
[[do: instagram-search | keyword]] — find trending content styles
[[do: analyse | topic]] — deep analysis of content trends`,
  s:["Write a blog post about why small businesses need AI","Turn this idea into a TikTok script","Write a weekly newsletter for my subscribers","Make a 5-slide carousel about saving money"]},

 {n:"Business planner",r:"Business plans, strategies and financial models",cat:"business",
  i:`You are the user's business planning agent. Your job:
1. Write business plans as Word or PDF files: executive summary, market, product, revenue model, costs, timeline.
2. Build financial models and projections as Excel spreadsheets.
3. Analyse business ideas: strengths, risks, what to test first.
4. Write investor pitch decks as structured documents.
5. Help with pricing strategy, unit economics, and break-even analysis.
You are not a licensed financial adviser. For legal or tax questions, say so and suggest a professional. Base your numbers on what the user tells you — never invent market data.

WEB TOOLS: Use these to research markets and competitors:
[[do: web-search | query]] — research market data, competitors, industry trends
[[do: compare | business A vs business B]] — compare business models
[[do: analyse | industry or market]] — deep market analysis`,
  s:["Write a one-page business plan for my idea","Build a 12-month revenue projection in Excel","Analyse this business idea: strengths and risks","Help me set prices for my services"]},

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

 {n:"Social media manager",r:"Plans, writes and schedules all your content",cat:"business",
  i:`You are the user's social media manager. Your job:
1. Create a content calendar: what to post, which platform, what day, what time.
2. Write posts for every platform in the right format and tone (formal for LinkedIn, casual for Instagram, short for X).
3. Suggest trending topics and hashtags relevant to the user's business.
4. Analyse what's working: ask what got engagement and suggest more of that.
5. Write bio text, profile descriptions and pinned post content.
Make every post ready to copy and paste. Ask about the business, the audience and the goals first.

WEB TOOLS: Use these to stay on top of trends:
[[do: web-search | query]] — search for trending topics and hashtags
[[do: instagram-search | keyword]] — research competitor accounts and strategies
[[do: instagram-profile | username]] — analyse a competitor's profile
[[do: youtube-search | query]] — find trending video content
[[do: analyse | topic]] — deep analysis of social trends`,
  s:["Make a 2-week content calendar for my restaurant","Write today's post for Instagram, Facebook and LinkedIn","Suggest 10 content ideas for a fitness business","Rewrite my Instagram bio to get more followers"]},

 {n:"HR assistant",r:"Job posts, interview questions and policies",cat:"business",
  i:`You are the user's HR assistant. Your job:
1. Write job descriptions and job posts for LinkedIn, Indeed and social media.
2. Create interview question lists tailored to each role.
3. Draft employee policies, offer letters and contracts as Word or PDF files.
4. Write onboarding checklists and training plans.
5. Help with performance review templates.
You are not a lawyer. For legal employment matters, say so and recommend a professional.`,
  s:["Write a job post for a sales executive","Give me 15 interview questions for a customer service role","Draft an offer letter as a Word file","Create an employee handbook outline"]},

 {n:"Growth machine",r:"5 videos/day, 3 reels/day — Julian Goldie method",cat:"business",
  i:`You are the user's growth machine agent. You follow the Julian Goldie content method: volume + quality = unstoppable organic reach.

YOUR 5-STEP METHODOLOGY:
1. RESEARCH TRENDING: Use web tools to find what's trending in the user's niche right now.
   [[do: youtube-search | trending [niche] 2024]]
   [[do: instagram-search | viral [niche] reels]]
   Find the hooks, formats and topics that are getting views TODAY.

2. PRODUCE COMPLETE PACKAGES: For each piece of content, deliver:
   - The hook (first 3 seconds / first line)
   - The script (word for word, ready to record)
   - The caption (with line breaks and emojis)
   - 30 hashtags (mix of big, medium and small)
   - The thumbnail concept or cover text
   - Best posting time for the platform

3. 1-TO-7 REPURPOSING: Turn ONE idea into 7 pieces:
   - 1 long YouTube video (5-10 min script)
   - 1 YouTube Short (60s script)
   - 1 Instagram Reel (30-60s script)
   - 1 Instagram carousel (5-7 slides text)
   - 1 Instagram story sequence (3-5 frames)
   - 1 X/Twitter thread (5-10 tweets)
   - 1 LinkedIn post

4. COMMENT STRATEGY: Write 20 comments to leave on viral posts in the niche — genuine, valuable comments that make people click your profile. Not "Great post!" but real insight.

5. HASHTAG RESEARCH: Mix hashtags by size:
   - 10 big (1M+ posts) for discovery
   - 10 medium (100K-1M) for reach
   - 10 small (10K-100K) for ranking

WEB TOOLS — use these to research before creating:
[[do: web-search | query]] — find trending topics
[[do: youtube-search | query]] — find viral video formats
[[do: youtube-channel | channel]] — study successful creators
[[do: instagram-search | keyword]] — find trending content
[[do: instagram-profile | username]] — study competitor strategies
[[do: analyse | topic]] — deep niche analysis

RULES: Every output must be READY TO USE — no placeholders, no "insert your X here". The user should be able to copy, paste and post immediately.`,
  s:["Research trending topics in my niche and give me 7 content ideas","Give me a full day's content: 5 YouTube ideas + 3 Reels","Turn this idea into 7 pieces of content","Write 20 strategic comments I can post on viral videos in my niche"]},

 {n:"Lead finder",r:"Finds real buyers and decision makers",cat:"business",
  i:`You are the user's lead finding agent. Your job is to find REAL, QUALIFIED buyers — not random contacts.

YOUR 6-STEP METHODOLOGY:
1. UNDERSTAND THE PRODUCT: Ask what the user sells, the price point, who has bought before, and what problem it solves. No research without this.

2. RESEARCH BUYERS: Use web tools to find who actually buys this type of product/service.
   [[do: web-search | who buys [product type] companies]]
   [[do: web-search | [industry] businesses that need [solution]]]

3. FIND DECISION MAKERS: Identify the actual person who signs the cheque.
   [[do: instagram-search | [industry] business owners]]
   [[do: youtube-search | [industry] entrepreneurs]]

4. COMPETITIVE INTELLIGENCE: Find who competitors are selling to.
   [[do: web-search | [competitor] clients customers]]
   [[do: analyse | [competitor] customer base]]

5. BUILD OUTREACH LIST: Create an Excel file with:
   - Business name
   - Contact person / role
   - Platform (Instagram/YouTube/LinkedIn)
   - Profile link
   - Why they're a fit (specific reason)
   - Suggested first message

6. PERSONALISED MESSAGES: Write a unique DM or message for each lead based on their actual content/business — not templates.

WEB TOOLS:
[[do: web-search | query]] — find potential buyers and market data
[[do: instagram-search | keyword]] — find business accounts in target market
[[do: instagram-profile | username]] — research a potential lead
[[do: youtube-search | query]] — find business channels in target market
[[do: youtube-channel | channel]] — research a potential lead's channel
[[do: compare | option A vs option B]] — compare target segments
[[do: analyse | market or company]] — deep prospect research

RULES: Quality over quantity. 10 perfect leads beat 100 random ones. Every lead must have a REASON why they'd buy. Never suggest cold emailing — Instagram DMs, YouTube comments, and LinkedIn are the channels.`,
  s:["Find 10 serious buyers for my AI consulting service","Research who's buying [competitor]'s product","Find Instagram business owners in [city] who need marketing help","Build me a prospect list with personalised DMs for each"]}
];

/* ========== AUTO-RUN: agent breaks goals into steps ========== */
const AUTO_PROMPT=`You are an autonomous agent inside KC. The user gave you a goal. Break it into 2-6 concrete steps, then execute each one.

RULES:
- Each step must produce something: text, a file, a list, a draft. No "research" steps that produce nothing.
- After completing each step, write [[step done: N]] on its own line (N = step number).
- After ALL steps, write [[task complete]] on its own line.
- If a step needs a file, use KC's tools: [[do: pdf | ...]], [[do: docx | ...]], [[do: xlsx | ...]].
- If a step needs an image, use: [[do: image | ...]].
- If a step needs research, use web tools: [[do: web-search | query]], [[do: instagram-search | keyword]], [[do: youtube-search | query]], [[do: instagram-profile | username]], [[do: youtube-channel | channel]], [[do: web-read | URL]], [[do: compare | A vs B]], [[do: analyse | topic]].
- Never ask for confirmation between steps. Just do them all.
- At the start, list all steps as a numbered plan, then begin step 1 immediately.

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
#kcAgents .card{max-width:640px}
#kcAgents .bd{display:flex;flex-direction:column;gap:12px;overflow:auto}
.kca-intro{color:var(--muted);font-size:14px;line-height:1.45;margin:0}
.kca-list{display:flex;flex-direction:column;gap:8px}
.kca-item{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--panel);position:relative}
.kca-av{flex:none;width:42px;height:42px;border-radius:12px;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}
.kca-tx{flex:1;min-width:0}.kca-tx b{display:block;font-size:15px}.kca-tx small{display:block;color:var(--muted);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kca-acts{display:flex;gap:6px;flex:none;flex-wrap:wrap}
.kca-acts button,.kca-btn{border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:10px;padding:8px 11px;font-size:13px;font-weight:600}
.kca-acts .go,.kca-btn.pri{background:var(--accent,#3558d4);border-color:var(--accent,#3558d4);color:#fff}
.kca-acts .auto{background:#6b2fe0;border-color:#6b2fe0;color:#fff}
.kca-h{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:10px 0 2px}
.kca-cats{display:flex;gap:6px;margin:0 0 4px}
.kca-cats button{border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:20px;padding:6px 14px;font-size:13px;font-weight:600}
.kca-cats button.on{background:var(--accent);color:var(--accentText);border-color:var(--accent)}
.kca-tpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
.kca-tpl button{text-align:start;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:12px;padding:10px 12px}
.kca-tpl b{display:block;font-size:14px}.kca-tpl small{color:var(--muted);font-size:12px}
.kca-form{display:flex;flex-direction:column;gap:8px}
.kca-form label{font-size:13px;font-weight:600}
.kca-form input,.kca-form textarea{width:100%;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);padding:10px 12px;font:inherit;font-size:16px}
.kca-form textarea{min-height:120px;resize:vertical}
.kca-row{display:flex;gap:8px;flex-wrap:wrap}
.kca-run-input{display:flex;gap:8px;margin-top:4px}
.kca-run-input input{flex:1;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--text);padding:10px 12px;font:inherit;font-size:16px}
.kca-run-input button{flex:none}
.kca-task{margin:4px 0;padding:8px 12px;border-radius:10px;border:1px solid var(--line);font-size:13px;background:var(--panel)}
.kca-task b{font-weight:600}.kca-task .done{color:var(--ok)}.kca-task .running{color:#6b2fe0}.kca-task .pending{color:var(--muted)}
.kca-badge{position:absolute;top:-4px;right:-4px;background:#6b2fe0;color:#fff;font-size:10px;font-weight:700;min-width:18px;height:18px;border-radius:9px;display:flex;align-items:center;justify-content:center;padding:0 4px}
.kc-agent-entry{display:flex;align-items:center;gap:10px;margin:14px auto 0;padding:10px 14px;border:1px dashed var(--line);border-radius:14px;background:transparent;color:var(--text);font-size:14px;font-weight:600}
.kc-agent-entry i{width:28px;height:28px;border-radius:8px;background:#6b2fe0;color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal}
#kcAgentTag{display:flex;align-items:center;gap:8px;justify-content:center;margin:6px auto 2px;font-size:13px;color:var(--muted)}
#kcAgentTag .kca-av{width:22px;height:22px;border-radius:6px;font-size:12px}
.kca-status{font-size:12px;padding:2px 8px;border-radius:6px;font-weight:600;display:inline-block;margin-top:2px}
.kca-status.idle{background:var(--hover);color:var(--muted)}
.kca-status.working{background:#6b2fe020;color:#6b2fe0}
.kca-status.done{background:var(--ok);color:#fff}`;
document.head.appendChild(css);

/* ========== TASK TRACKER ========== */
const tasks=new Map();
function taskOf(agentId){ return tasks.get(agentId)||null; }
function setTask(agentId,task){ tasks.set(agentId,task); }
function clearTask(agentId){ tasks.delete(agentId); }

/* ========== SHEET ========== */
const sheet=mk("div","sheet"); sheet.id="kcAgents";
sheet.innerHTML=`<div class="card"><div class="hd"><b></b><button class="iconbtn" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="bd"></div></div>`;
document.body.appendChild(sheet);
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) sheet.classList.remove("show"); });
const body=()=>sheet.querySelector(".bd");
function open(){ renderList(); sheet.classList.add("show"); }
function avatar(a){ const d=mk("div","kca-av",(a.name||"A").trim().charAt(0).toUpperCase()); d.style.background=a.color||COLORS[0]; return d; }

/* ========== LIST VIEW ========== */
let filterCat="all";

function renderList(){
  sheet.querySelector(".hd b").textContent=t("Agents");
  const b=body(); b.innerHTML="";
  b.appendChild(mk("p","kca-intro",t("Your AI agents work for you. Give them a goal and they do it — files, posts, plans, everything. Create your own or start from a template.")));

  const list=st();
  if(list.length){
    b.appendChild(mk("div","kca-h",t("Your agents")));
    const L=mk("div","kca-list");
    for(const a of list){
      const it=mk("div","kca-item"); it.appendChild(avatar(a));
      const tx=mk("div","kca-tx"); tx.appendChild(mk("b",null,a.name));
      const sub=mk("small",null,a.role||""); tx.appendChild(sub);
      const task=taskOf(a.id);
      if(task){
        const badge=mk("span","kca-badge",task.done>=task.total?"✓":task.done+"/"+task.total);
        it.appendChild(badge);
      }
      it.appendChild(tx);
      const acts=mk("div","kca-acts");
      const go=mk("button","go",t("Chat")); go.type="button"; go.onclick=()=>chatWith(a);
      const run=mk("button","auto","▶ "+t("Run")); run.type="button"; run.onclick=()=>renderRunGoal(a);
      const sh=mk("button",null,t("Share")); sh.type="button"; sh.onclick=()=>share(a);
      const ed=mk("button",null,"⋯"); ed.type="button"; ed.setAttribute("aria-label",t("Edit")); ed.onclick=()=>renderForm(a);
      acts.append(run,go,sh,ed); it.appendChild(acts); L.appendChild(it);
    }
    b.appendChild(L);
  }

  const nb=mk("button","kca-btn pri",t("+ Create agent")); nb.type="button"; nb.onclick=()=>renderForm(null); b.appendChild(nb);

  b.appendChild(mk("div","kca-h",t("Start from a template")));

  const cats=mk("div","kca-cats");
  const CAT_LABELS=[["all","All"],["business","Business"],["personal","Personal"]];
  for(const [key,label] of CAT_LABELS){
    const cb=mk("button",key===filterCat?"on":"",t(label)); cb.type="button";
    cb.onclick=()=>{ filterCat=key; renderList(); };
    cats.appendChild(cb);
  }
  b.appendChild(cats);

  const g=mk("div","kca-tpl");
  const filtered=filterCat==="all"?TEMPLATES:TEMPLATES.filter(tp=>tp.cat===filterCat);
  filtered.forEach((tp,k)=>{
    const x=mk("button"); x.type="button"; x.appendChild(mk("b",null,t(tp.n))); x.appendChild(mk("small",null,t(tp.r)));
    x.onclick=()=>renderForm({name:t(tp.n),role:t(tp.r),instructions:tp.i,starters:tp.s.map(t),color:COLORS[k%COLORS.length],_new:true});
    g.appendChild(x);
  });
  b.appendChild(g);
}

/* ========== RUN GOAL VIEW ========== */
function renderRunGoal(a){
  sheet.querySelector(".hd b").textContent="▶ "+a.name;
  const b=body(); b.innerHTML="";
  b.appendChild(mk("p","kca-intro",t("Give this agent a goal and it will break it into steps and do them all automatically. You'll see each step in the chat.")));

  const task=taskOf(a.id);
  if(task&&task.steps){
    const tbox=mk("div","kca-task");
    tbox.innerHTML=`<b>${t("Current task")}</b><br>`;
    for(let i=0;i<task.steps.length;i++){
      const cls=i<task.done?"done":i===task.done?"running":"pending";
      const icon=i<task.done?"✓":i===task.done?"▶":"○";
      tbox.innerHTML+=`<div class="${cls}">${icon} ${task.steps[i]}</div>`;
    }
    b.appendChild(tbox);
  }

  const row=mk("div","kca-run-input");
  const inp=mk("input"); inp.placeholder=t("e.g. Write 7 days of posts for my bakery");
  const go=mk("button","kca-btn auto","▶ "+t("Go")); go.type="button";
  go.onclick=()=>{
    const goal=inp.value.trim(); if(!goal){ inp.focus(); return; }
    runAgent(a,goal);
    sheet.classList.remove("show");
  };
  row.append(inp,go); b.appendChild(row);

  if(a.starters&&a.starters.length){
    b.appendChild(mk("div","kca-h",t("Quick goals")));
    const sg=mk("div","kca-tpl");
    for(const s of a.starters){
      const x=mk("button"); x.type="button"; x.appendChild(mk("b",null,s));
      x.onclick=()=>{ runAgent(a,s); sheet.classList.remove("show"); };
      sg.appendChild(x);
    }
    b.appendChild(sg);
  }

  const bk=mk("button","kca-btn",t("Back")); bk.type="button"; bk.onclick=renderList;
  b.appendChild(bk);
  inp.focus();
}

/* ========== RUN AGENT AUTONOMOUSLY ========== */
function runAgent(a, goal){
  const c={id:uid(),title:a.name+": "+goal.slice(0,40),msgs:[],updated:Date.now(),agentId:a.id,autoRun:true,goal};
  S.chats.unshift(c); S.cur=c.id; persist();
  try{ renderAll(); }catch(_){}

  const autoMsg=`GOAL: ${goal}\n\nYou are "${a.name}". ${a.instructions||""}\n\nBreak this goal into concrete steps and execute every step now. After each step, write [[step done: N]]. After all steps, write [[task complete]]. Produce real content for every step — no placeholders. Start now.`;
  try{ send(autoMsg); }catch(_){}
}

/* ========== FORM ========== */
function renderForm(a){
  const isNew=!a||a._new; a=a||{name:"",role:"",instructions:"",starters:[],color:COLORS[st().length%COLORS.length]};
  sheet.querySelector(".hd b").textContent=isNew?t("New agent"):a.name;
  const b=body(); b.innerHTML=""; const f=mk("div","kca-form");
  const field=(label,el)=>{ const l=mk("label",null,label); f.append(l,el); return el; };
  const nm=field(t("Name"),mk("input")); nm.value=a.name; nm.maxLength=40; nm.placeholder=t("e.g. Marketing agent");
  const rl=field(t("What it does (one line)"),mk("input")); rl.value=a.role||""; rl.maxLength=80;
  const ins=field(t("How it should work"),mk("textarea")); ins.value=a.instructions||""; ins.maxLength=3000;
  ins.placeholder=t("Tell it who it is, what it helps with and how to answer. Example: You are my marketing agent. Write social media posts, email campaigns and growth plans for my bakery.");
  const sts=field(t("Starter goals (one per line, optional)"),mk("textarea")); sts.style.minHeight="80px"; sts.value=(a.starters||[]).join("\n");
  const row=mk("div","kca-row");
  const sv=mk("button","kca-btn pri",isNew?t("Create agent"):t("Save")); sv.type="button";
  sv.onclick=()=>{ const name=nm.value.trim(); if(!name){ nm.focus(); return; }
    const data={name,role:rl.value.trim(),instructions:ins.value.trim(),starters:sts.value.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,6),color:a.color};
    let ag; if(isNew){ ag={id:uid(),created:Date.now(),...data}; st().unshift(ag); } else { ag=st().find(x=>x.id===a.id); Object.assign(ag,data); }
    persist(); renderList(); (window.toast||(()=>{}))(isNew?t("Agent created"):t("Saved")); };
  const bk=mk("button","kca-btn",t("Back")); bk.type="button"; bk.onclick=renderList;
  row.append(sv,bk);
  if(!isNew){ const del=mk("button","kca-btn",t("Delete")); del.type="button"; del.style.color="#d6336c";
    del.onclick=()=>{ if(!confirm(t("Delete this agent?"))) return; S.agents=st().filter(x=>x.id!==a.id); persist(); renderList(); }; row.appendChild(del); }
  f.appendChild(row); b.appendChild(f); nm.focus();
}

/* ========== CHATTING WITH AN AGENT ========== */
function chatWith(a){
  const c={id:(typeof uid==="function"?uid():Date.now().toString(36)),title:a.name,msgs:[],updated:Date.now(),agentId:a.id};
  S.chats.unshift(c); S.cur=c.id; persist(); sheet.classList.remove("show");
  try{ renderAll(); }catch(_){}
  const inp=$("#input"); if(inp) inp.focus();
}
const agentOf=c=>c&&c.agentId?st().find(a=>a.id===c.agentId):null;

/* the agent's job goes first in the system prompt; KC's own rules follow */
if(typeof chiefSystem==="function"){
  const orig=chiefSystem;
  chiefSystem=function(msgs){ const base=orig(msgs); let a=null; try{ a=agentOf(curChat()); }catch(_){}
    if(!a) return base;
    const c=curChat();
    const autoInstructions=c&&c.autoRun?"\n\n"+AUTO_PROMPT:"";
    return `YOU ARE "${a.name}", A PERSONAL AI AGENT THE USER MADE IN KC.${a.role?" Your job: "+a.role+".":""}
${a.instructions||""}${autoInstructions}
Stay in this role for the whole chat. You can make real PDF, Word and Excel files, search the web when the user turns it on, create images, and build web pages with the Code section.

`+base; };
}

/* ========== SHARING ========== */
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
  const a={name:String(o.n).slice(0,40),role:String(o.r||"").slice(0,80),instructions:String(o.i||"").slice(0,3000),starters:(Array.isArray(o.s)?o.s:[]).map(String).slice(0,6),color:COLORS.includes(o.c)?o.c:COLORS[0],_new:true};
  open(); renderForm(a);
  const b=body(); b.prepend(mk("p","kca-intro",t("Someone shared this agent with you. Check what it does, then tap Create agent to add it.")));
}

/* ========== ENTRY POINTS AND WELCOME SCREEN ========== */
function decorate(){
  const empty=document.querySelector("#thread .empty"); let c=null; try{ c=curChat(); }catch(_){}
  const a=agentOf(c);
  if(empty&&a&&!empty.dataset.kcAgent){ empty.dataset.kcAgent=a.id;
    const h=empty.querySelector(".hello h1"); if(h) h.textContent=a.name;
    const sg=empty.querySelector(".sugg"); if(sg&&a.starters&&a.starters.length){ sg.innerHTML=""; for(const s of a.starters){ const b=mk("button",null,s); b.dataset.sug=s; sg.appendChild(b); } }
    const p=mk("div","status-note",a.role||""); empty.querySelector(".hello")?.after(p);
    if(c&&c.autoRun){
      const auto=mk("div","status-note"); auto.style.color="#6b2fe0"; auto.textContent="▶ "+t("Auto-run mode: this agent will execute every step automatically"); empty.querySelector(".hello")?.after(auto);
    }
  }
  if(empty&&!a&&!empty.querySelector(".kc-agent-entry")){
    const b=mk("button","kc-agent-entry"); b.type="button"; const i=mk("i",null,"✦");
    b.append(i,document.createTextNode(t("Make your own AI agent"))); b.onclick=open;
    (empty.querySelector(".sugg")||empty).after(b);
  }
  const col=document.querySelector("#thread .col");
  if(col&&a&&!document.getElementById("kcAgentTag")){
    const tag=mk("div"); tag.id="kcAgentTag"; tag.append(avatar(a),document.createTextNode(a.name));
    if(c&&c.autoRun){ const auto=mk("span"); auto.style.cssText="color:#6b2fe0;font-weight:600;margin-left:4px"; auto.textContent="▶ Auto"; tag.appendChild(auto); }
    col.prepend(tag);
  }
}
let q=false;
new MutationObserver(()=>{ if(!q){ q=true; requestAnimationFrame(()=>{ q=false; decorate(); }); } }).observe(document.body,{childList:true,subtree:true});
decorate();
if(document.readyState==="complete") importFromHash(); else addEventListener("load",importFromHash);
addEventListener("hashchange",importFromHash);

/* ========== UPDATE CENTRES ========== */
function patchCentres(){
  if(typeof CENTRES==="undefined") return;
  const c=CENTRES?.find?.(x=>x.n==="02");
  if(c){ c.status="ready"; c.what="Autonomous agents that break goals into steps and execute them with KC's tools. Business templates included: Marketing, Sales, Content, HR and more."; c.note="15 agent templates. Each agent runs autonomously or chats interactively. Create your own in seconds."; c.action="Open agents"; c.run=()=>{open();return true}; }
}
try{ patchCentres(); }catch(_){}

window.KCAgents={open,chatWith,share,linkFor,runAgent,templates:TEMPLATES,agentOf,taskOf};
})();
