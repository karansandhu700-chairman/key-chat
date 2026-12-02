const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
 const browser=await chromium.launch({headless:true});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const page=await browser.newPage({viewport});
  await page.route("https://**/*",route=>route.abort());
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text()))errors.push(m.text())});
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
  if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
  // KC-S02.3-A: session-only saves must scrub archived Studio GitHub credentials.
  await page.evaluate(async()=>{
   const s=window.__keychat.S;
   s.sessionCredentials=true;
   s.agentList=[{id:"kc-s02-3a-archived",title:"Archived Studio test",gh:{repo:"example/repo",branch:"main",token:"KC_S02_TEST_SECRET"},files:{"README.md":"preserve me"},msgs:[]}];
   await window.__keychat.flush();
  });
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__keychat?.ready,{timeout:20000});
  const archivedAfterReload=await page.evaluate(()=>{
   const p=(window.__keychat.S.agentList||[]).find(x=>x.id==="kc-s02-3a-archived");
   return p?{token:p.gh?.token,repo:p.gh?.repo,branch:p.gh?.branch,file:p.files?.["README.md"]}:null;
  });
  assert.deepEqual(archivedAfterReload,{token:"",repo:"example/repo",branch:"main",file:"preserve me"});
  await page.evaluate(()=>{let x=window.__keychat.S;x.chats=[{id:"test-a",title:"Existing chat",msgs:[{role:"user",content:"hello"},{role:"assistant",content:"```html\n<!doctype html><title>Launch board</title><h1>Ready</h1>\n```"}],updated:Date.now()},{id:"test-b",title:"Archived chat",msgs:[],archived:true,updated:Date.now()}];x.cur="test-a";renderAll();});
  if(viewport.width<820)await page.locator("#menu").click();
  await page.locator('[data-chatmenu="test-a"]').click();page.once("dialog",d=>d.accept("Work"));await page.getByRole("button",{name:"Move to project"}).click();
  assert.ok(await page.getByRole("heading",{name:"Work",exact:true,level:6}).isVisible());
  await page.locator('[data-chatmenu="test-a"]').click();await page.getByRole("button",{name:"Archive chat",exact:true}).click();await page.locator("#archiveView").click();
  assert.ok(await page.getByText("Existing chat",{exact:true}).isVisible());
  await page.locator('[data-chatmenu="test-a"]').click();await page.getByRole("button",{name:"Restore chat",exact:true}).click();await page.locator("#archiveView").click();
  if(viewport.width<820 && await page.locator("#scrim").isVisible()) await page.locator("#scrim").click();
  assert.equal(await page.getByText("Incognito",{exact:true}).count(),0);
  for(const action of ["media","artifacts","connectors","sync"])assert.equal(await page.locator('[data-open-kc="'+action+'"]').count(),1);
  await page.evaluate(()=>document.querySelector('[data-open-kc="artifacts"]').click());await page.waitForTimeout(150);assert.ok(await page.locator("#kcArtifactList summary").filter({hasText:"Launch board"}).isVisible());
  await page.locator('[data-kc-tab="connectors"]').click();assert.ok(await page.getByRole("heading",{name:"Tools & connectors"}).isVisible());
  await page.locator('[data-kc-tab="sync"]').click();assert.ok(await page.getByText("model API keys are excluded",{exact:false}).isVisible());
  await page.locator("#kcClose").click();
  assert.equal(await page.locator("[data-open-create]").count(),1);
  await page.evaluate(()=>document.querySelector("[data-open-create]").click());
  assert.ok(await page.getByText("Create a file",{exact:true}).isVisible());
  assert.equal(await page.locator("#kcTypeList [data-type]").count(),7);
  const signatures=await page.evaluate(async()=>{
    const out={};
    for(const t of KeyChatCreate.types){const b=await KeyChatCreate.build(t,"Verified file","alpha,beta\n1,2");out[t]=Array.from(b.slice(0,8))}
    return out;
  });
  assert.deepEqual(signatures.pdf.slice(0,4),[37,80,68,70]);
  assert.deepEqual(signatures.html.slice(0,4),[60,33,100,111]);
  for(const t of ["docx","pptx","xlsx","zip"]) assert.deepEqual(signatures[t].slice(0,4),[80,75,3,4]);
  assert.deepEqual(signatures.png.slice(0,8),[137,80,78,71,13,10,26,10]);
  await page.locator("#kcCreateClose").click();

  // Skills & Resources Centre: local catalogue, search, save approval and offline policy.
  if(viewport.width<820) await page.locator("#menu").click();
  // Two sections only: the header shows Chat and Code, and every other screen opens from Settings.
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll(".seg2 button")].filter(b=>b.offsetParent).map(b=>b.textContent.trim())),["Chat","Code"],"header must show only Chat and Code");
  assert.ok(await page.locator("#kcMore [data-more]").count()>=7,"Settings must list the moved screens");
  assert.equal(await page.locator("#kcSkillsNav").count(),1);
  await page.evaluate(()=>document.getElementById("kcSkillsNav").click()); // opened from Settings now
  await page.waitForFunction(()=>document.querySelectorAll("#kcResourceCentre .kc-resource-item").length>=20,{timeout:10000});
  assert.ok(await page.getByRole("heading",{name:"Skills & Resources"}).isVisible());
  assert.ok(await page.getByText("Add to Key Chat puts a skill",{exact:false}).isVisible());
  await page.locator("#kcResourceCentre input[type=search]").fill("llama.cpp");
  assert.equal(await page.locator("#kcResourceCentre .kc-resource-item").count(),1);
  await page.locator("#kcResourceCentre input[type=search]").fill("");
  const saveRef=page.locator("#kcResourceCentre .kc-resource-save").first();
  page.once("dialog",d=>d.accept());
  await saveRef.click();
  const savedCount=await page.evaluate(()=>JSON.parse(localStorage.getItem("keychat.skills-resource-centre.v1")||"[]").length);
  assert.equal(savedCount,1);
  assert.ok(await page.locator("#kcResourceCentre a[rel='noopener noreferrer'][target='_blank']").count()>0);
  const policy=await page.evaluate(async()=>{const r=await fetch("skills/policy.json");return r.ok?await r.json():null});
  assert.equal(policy.defaults.autoExecute,false);
  assert.equal(policy.approval.requiredBeforeExecution,true);
  // The whole public listing ships with the app. Opening it must not call
  // skills.sh, GitHub or anything else: nothing leaves Key Chat.
  const offsite=[];
  const watch=r=>{const u=r.url();if(!/^http:\/\/127\.0\.0\.1:8765\//.test(u)&&!/^data:|^blob:/.test(u))offsite.push(u)};
  page.on("request",watch);
  await page.locator("#kcResourceCentre input[type=search]").fill("playwright");
  await page.waitForTimeout(400);
  await page.locator("#kcResourceCentre input[type=search]").fill("");
  await page.waitForTimeout(400);
  page.off("request",watch);
  assert.equal(offsite.length,0,"Skills Centre called offsite: "+offsite.join(", "));
  const catalogue=await page.evaluate(async()=>{const r=await fetch("skills/catalog.json");const d=await r.json();
    return {total:d.items.length, listed:d.items.filter(x=>x.category==="Directory listing").length,
            curated:d.items.filter(x=>x.category!=="Directory listing").length,
            executable:d.items.filter(x=>x.installable===true).length};});
  assert.ok(catalogue.total>=500,"catalogue should carry the public listing, got "+catalogue.total);
  assert.ok(catalogue.curated>=20,"curated entries lost");
  assert.equal(catalogue.executable,0,"no catalogue entry may be marked installable");
  // Rendering is capped so a phone is not asked to paint hundreds of cards.
  assert.ok(await page.locator("#kcResourceCentre .kc-resource-item").count()<=60,"render cap not applied");

  // Real descriptions, real rankings, and an audit status that never reads clean.
  const quality=await page.evaluate(async()=>{const d=await (await fetch("skills/catalog.json")).json();
    return {described:d.items.filter(x=>x.summary&&!/No description published/.test(x.summary)).length,
            trended:d.items.filter(x=>typeof x.trend==="number").length,
            audited:d.items.filter(x=>x.audit&&x.audit!=="unknown").length,
            unknownAudit:d.items.filter(x=>x.audit==="unknown").length};});
  assert.ok(quality.described>=140,"too few real descriptions: "+quality.described);
  // The ten skills picked for Key Chat's own gaps must be present, each with the
  // author's description. A per-repo de-duplication bug once dropped six of them.
  const mustHave=["sh-mattpocock-skills-diagnosing-bugs","sh-mattpocock-skills-codebase-design",
   "sh-mattpocock-skills-tdd","sh-anthropics-skills-webapp-testing","sh-microsoft-playwright-cli-playwright-cli",
   "sh-anthropics-skills-skill-creator","sh-anthropics-skills-docx","sh-anthropics-skills-pdf",
   "sh-anthropics-skills-xlsx","sh-anthropics-skills-pptx"];
  const present=await page.evaluate(async ids=>{const d=await (await fetch("skills/catalog.json")).json();
    const by=new Map(d.items.map(x=>[x.id,x]));
    return ids.map(id=>({id,found:by.has(id),described:!!by.get(id)&&!/No description published/.test(by.get(id).summary)}));},mustHave);
  for(const r of present){
    assert.ok(r.found,"recommended skill missing from catalogue: "+r.id);
    assert.ok(r.described,"recommended skill has no real description: "+r.id);
  }
  assert.ok(quality.trended>=400,"trend data missing: "+quality.trended);
  assert.equal(quality.audited,0,"an audit result was claimed without one");
  assert.ok(quality.unknownAudit>=400,"audit status not recorded");
  // The hub must say outright that a missing audit is not a pass.
  const centreText=await page.locator("#kcResourceCentre").innerText();
  assert.ok(/no audit result/i.test(centreText),"audit status not shown to the reader");
  assert.ok(/not safety/i.test(centreText),"popularity is not flagged as distinct from safety");
  // Ranking: switching to Trending must reorder the list.
  const firstByInstalls=await page.locator("#kcResourceCentre .kc-resource-item b").first().innerText();
  await page.locator("#kcResourceCentre select[aria-label='Order results']").selectOption("trending");
  await page.waitForTimeout(300);
  const firstByTrend=await page.locator("#kcResourceCentre .kc-resource-item b").first().innerText();
  assert.notEqual(firstByInstalls,firstByTrend,"Trending did not reorder the list");
  await page.locator("#kcResourceCentre select[aria-label='Order results']").selectOption("installs");
  // Official-only browsing: the tab must show first-party skills and nothing else.
  await page.getByRole("button",{name:"Official",exact:true}).click();
  await page.waitForTimeout(300);
  const officialOnly=await page.evaluate(()=>[...document.querySelectorAll("#kcResourceCentre .kc-resource-item")]
    .every(el=>[...el.querySelectorAll(".kc-resource-tag")].some(t=>t.textContent.trim()==="Official")));
  assert.ok(officialOnly,"Official tab showed a skill without the official badge");
  assert.ok(await page.locator("#kcResourceCentre .kc-resource-item").count()>0,"Official tab is empty");
  await page.getByRole("button",{name:"All",exact:true}).click();

  // FMHY link directory: only the allowed sections, and nothing piracy-adjacent.
  // A listing Key Chat puts its name to must not point at that material.
  {
    const d=await page.evaluate(async()=>{const r=await fetch("skills/directory.json");return r.ok?await r.json():null});
    assert.ok(d&&Array.isArray(d.items)&&d.items.length>500,"link directory missing or too small");
    const banned=/\b(torrent|pirate|piracy|crack|warez|rom|roms|nsfw|porn|movies|anime|manga)\b/i;
    const bannedHost=/(1337x|thepiratebay|rarbg|nyaa|fitgirl|libgen|annas-archive|sci-hub|z-lib|yts|eztv)/i;
    const offenders=d.items.filter(x=>banned.test(x.name+" "+x.summary+" "+(x.section||""))||bannedHost.test(x.repository));
    assert.equal(offenders.length,0,"piracy-adjacent entries in the directory: "+offenders.slice(0,3).map(x=>x.name).join(", "));
    const cats=new Set(d.items.map(x=>x.category));
    for(const c of cats) assert.ok(["AI","Privacy & security","Learning","Linux & self-hosting","Mobile"].includes(c),"unexpected section shipped: "+c);
    assert.ok(d.items.every(x=>x.installable===false),"a link was marked installable");
    assert.ok(d.items.every(x=>/^https:\/\//.test(x.repository)),"a link is not https");
    // It must not be precached: it is a list of websites and is useless offline.
    const sw=await page.evaluate(async()=>(await (await fetch("sw.js")).text()));
    assert.ok(!/directory\.json/.test(sw),"the link directory should not be precached");
    // The tab must load it on demand.
    await page.getByRole("button",{name:"Links",exact:true}).click();
    await page.waitForFunction(()=>[...document.querySelectorAll("#kcResourceCentre .kc-resource-item")].length>0,{timeout:15000});
    await page.getByRole("button",{name:"All",exact:true}).click();
  }

  await page.locator("#kcResourceCentre [aria-label='Close Skills & Resources']").click();

  // Principle: local-first and offline-capable. Loading the app must not reach
  // any third-party host, and every library it renders with must be same-origin.
  // Run once, at phone width: cutting the network and waiting for the worker is
  // slow, and the result does not differ by viewport.
  if(viewport.width<820){
    const off=[];
    const w=r=>{const u=r.url();if(!/^http:\/\/127\.0\.0\.1:8765\//.test(u)&&!/^data:|^blob:/.test(u))off.push(u)};
    page.on("request",w);
    await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
    await page.waitForTimeout(1200);
    page.off("request",w);
    assert.equal(off.length,0,"app load reached third-party hosts: "+off.join(", "));
    const vendored=await page.evaluate(()=>({
      marked: typeof window.marked!=="undefined",
      purify: typeof window.DOMPurify!=="undefined",
      hljs: typeof window.hljs!=="undefined",
      cdn: [...document.querySelectorAll("script[src],link[href]")]
             .map(e=>e.src||e.href).filter(u=>/^https?:\/\//.test(u)&&!u.startsWith("http://127.0.0.1:8765/"))
    }));
    assert.ok(vendored.marked&&vendored.purify&&vendored.hljs,"render libraries did not load from vendor/");
    assert.deepEqual(vendored.cdn,[],"page still references an external asset: "+vendored.cdn.join(", "));

    // Now cut the network entirely and reload: the app must still come up and
    // still render markdown, which is what "offline-capable" has to mean.
    // Cut the network entirely and reload: the app must still come up and still
    // render markdown, which is what "offline-capable" has to mean.
    await page.evaluate(async()=>{await navigator.serviceWorker.ready});
    await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
    assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller),"service worker never took control");
    await page.context().setOffline(true);
    try{
      await page.reload({waitUntil:"domcontentloaded",timeout:20000});
      const o=await page.evaluate(()=>({booted:!!document.querySelector("#menu"),
        marked:typeof window.marked!=="undefined",hljs:typeof window.hljs!=="undefined"}));
      assert.ok(o.booted,"app did not boot with the network off");
      assert.ok(o.marked&&o.hljs,"render libraries unavailable offline");
    } finally {
      await page.context().setOffline(false);
      await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
      if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
    }
  }

  // Principle: no external model-provider dependency at runtime. Local-only mode
  // must refuse every cross-origin route, not just the one the chat happens to use.
  {
    await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
    if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
    assert.ok(await page.evaluate(()=>typeof window.KeyChatLocalOnly==="object"),"local-only guard did not load");
    const probe=await page.evaluate(async()=>{
      window.KeyChatLocalOnly.set(true);
      const out={};
      out.fetch=await fetch("https://api.openai.com/v1/models").then(()=>"ALLOWED").catch(e=>e.name);
      try{const x=new XMLHttpRequest();x.open("GET","https://api.groq.com/openai/v1/models");out.xhr="ALLOWED"}catch(e){out.xhr=e.name}
      try{new WebSocket("wss://example.com/x");out.ws="ALLOWED"}catch(e){out.ws=e.name}
      try{new EventSource("https://example.com/stream");out.es="ALLOWED"}catch(e){out.es=e.name}
      out.sameOrigin=await fetch("skills/policy.json").then(r=>r.ok?"OK":"BAD").catch(()=>"BLOCKED");
      out.blocked=window.KeyChatLocalOnly.blocked.length;
      window.KeyChatLocalOnly.set(false);
      return out;
    });
    for(const route of ["fetch","xhr","ws","es"]){
      assert.equal(probe[route],"LocalOnlyBlocked","local-only let "+route+" through: "+probe[route]);
    }
    assert.equal(probe.sameOrigin,"OK","local-only wrongly blocked a same-origin request");
    assert.ok(probe.blocked>=4,"blocked requests were not recorded: "+probe.blocked);
    // With it on, nothing at all may leave the origin while the app is used.
    const esc=[];
    const w=r=>{const u=r.url();if(!/^http:\/\/127\.0\.0\.1:8765\//.test(u)&&!/^data:|^blob:/.test(u))esc.push(u)};
    page.on("request",w);
    await page.evaluate(async()=>{
      window.KeyChatLocalOnly.set(true);
      await Promise.allSettled([fetch("https://api.openai.com/v1/models"),fetch("https://api.anthropic.com/v1/messages")]);
    });
    await page.waitForTimeout(600);
    page.off("request",w);
    await page.evaluate(()=>window.KeyChatLocalOnly.set(false));
    assert.equal(esc.length,0,"requests escaped in local-only mode: "+esc.join(", "));
  }

  // Principle: own intelligence. The probe must measure, never assume, and must
  // not claim Key Chat has a model when it does not.
  {
    const r=await page.evaluate(async()=>await window.KeyChatLocalAI.probe());
    const names=r.checks.map(c=>c.name);
    for(const need of ["WebGPU","Device memory","Storage available","Private file storage","Cross-origin isolation"]){
      assert.ok(names.includes(need),"probe does not measure "+need);
    }
    for(const c of r.checks){
      assert.ok(["pass","warn","fail"].includes(c.state),"bad state on "+c.name);
      assert.ok(c.detail&&c.detail.length>15,"check gives no explanation: "+c.name);
    }
    assert.ok(["yes","maybe","no"].includes(r.verdict.state),"no verdict");
    // A verdict of yes is only allowed when WebGPU actually passed.
    const gpu=r.checks.find(c=>c.name==="WebGPU");
    if(r.verdict.state!=="no") assert.equal(gpu.state,"pass","verdict better than 'no' without WebGPU");
    // Key Chat's own model must not claim to be on the phone before it has been downloaded.
    const ph=await page.evaluate(()=>({has:!!window.kcPhone,ready:!!window.kcPhone?.ready,text:window.kcPhone?window.kcPhone.section().textContent:""}));
    assert.ok(ph.has,"Key Chat model module did not load");
    assert.ok(!ph.ready,"Key Chat model claims to be downloaded on a fresh phone");
    assert.ok(/Not downloaded/.test(ph.text),"Key Chat model section does not say it is not downloaded");
    // The screen must open and must not claim a model exists.
    await page.evaluate(()=>document.getElementById("kcCentresNav")?.click()).catch(()=>{});
  }

  // Principle: native skills. An installed skill must actually reach the model,
  // and must not be sent when it is not installed. Anything else is a bookmark.
  if(viewport.width<820){
    const bodies=[];
    const handler=async route=>{
      const u=route.request().url();
      if(u.startsWith("http://127.0.0.1:8765/")) return route.continue();
      if(route.request().method()==="POST") bodies.push(route.request().postData()||"");
      return route.fulfill({status:200,contentType:"application/json",
        body:JSON.stringify({choices:[{message:{role:"assistant",content:"ok"}}]})});
    };
    await page.route("**/*",handler);
    try{
      // 1. not installed: the skill text must not be sent
      await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
      if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
      await page.evaluate(async()=>{const S=window.__keychat.S;S.plugins=[];await window.__keychat.flush()});
      bodies.length=0;
      await page.fill("#input","hello");
      await page.click("#sendBtn");
      await page.waitForTimeout(5000);
      assert.ok(bodies.length>0,"no provider request was made at all");
      assert.ok(!/red .{0,3} green loop/i.test(bodies.join("\n")),"skill text was sent while no skill was installed");

      // 2. installed: the same text must be present
      const pk=await page.evaluate(async()=>{
        const d=await (await fetch("skills/packs.json")).json();
        const pack=d.packs.find(x=>x.pkg.endsWith("/tdd"));
        const S=window.__keychat.S;S.plugins=[{id:pack.id,pkg:pack.pkg,name:pack.name,files:Object.assign({},pack.files),on:true}];
        await window.__keychat.flush();
        return {licence:pack.licence,source:pack.source,chars:pack.files[pack.pkg+"/SKILL.md"].length};
      });
      assert.ok(["MIT","Apache-2.0","BSD"].includes(pk.licence),"a pack was shipped under an unclear licence: "+pk.licence);
      assert.ok(/^https:\/\/github\.com\//.test(pk.source),"a pack has no source attribution");
      assert.ok(pk.chars>1000,"pack text looks truncated");
      await page.reload({waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
      if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
      bodies.length=0;
      await page.fill("#input","hello again");
      await page.click("#sendBtn");
      await page.waitForTimeout(5000);
      const sent=bodies.join("\n");
      assert.ok(bodies.length>0,"no provider request after installing a skill");
      assert.ok(/red .{0,3} green loop/i.test(sent),"installed skill never reached the model");
      assert.ok(/"role":"system"/.test(sent),"skill text was not sent as a system message");
    } finally {
      await page.unroute("**/*",handler);
      await page.evaluate(async()=>{try{const S=window.__keychat.S;S.plugins=[];await window.__keychat.flush()}catch(_){}}).catch(()=>{});
      await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
      if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
    }
  }

  // Centres hub: every tile must state a real status, and every action must open
  // a surface that exists. A tile that only renders proves nothing (PR #9 lesson).
  // Reload first: the previous block leaves the sidebar scrim over #menu. A fresh
  // load shows the welcome overlay again, which swallows clicks until dismissed.
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
  if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
  if(viewport.width<820) await page.locator("#menu").click();
  assert.equal(await page.locator("#kcCentresNav").count(),1);
  await page.evaluate(()=>document.getElementById("kcCentresNav").click()); // opened from Settings now
  assert.ok(await page.getByRole("heading",{name:"Centres"}).isVisible());
  const tiles = page.locator("#kcCentres .kc-centre");
  assert.equal(await tiles.count(),11,"expected eleven Centres");
  // Devices is the eleventh, and its tile has to name the limit it works under:
  // a person reading only this tile must learn that a link is same-Wi-Fi.
  const devicesTile = page.locator("#kcCentres .kc-centre",{hasText:"Devices"});
  assert.equal(await devicesTile.count(),1,"expected a Devices centre");
  assert.match(await devicesTile.innerText(),/same Wi-Fi/,"Devices tile must state the same-Wi-Fi limit");
  // Every tile carries a status word and a non-empty explanation.
  const states = await page.evaluate(()=>[...document.querySelectorAll("#kcCentres .kc-centre")].map(el=>({
    n: el.getAttribute("data-centre"),
    tag: el.querySelector(".kc-centre-tag").textContent.trim(),
    what: el.querySelector(".kc-centre-what").textContent.trim().length,
    note: el.querySelector(".kc-centre-note").textContent.trim().length,
    opens: !!el.querySelector("[data-centre-open]")
  })));
  for(const st of states){
    assert.ok(["Ready","Partly built","Not built"].includes(st.tag),"bad status on "+st.n+": "+st.tag);
    assert.ok(st.what>20,"empty description on "+st.n);
    assert.ok(st.note>20,"empty explanation on "+st.n);
    // A tile either opens something, or explains in full where the feature is or
    // why it does not exist. No silent dead ends, no bare "coming soon".
    assert.ok(st.opens || st.note>80,"tile "+st.n+" has no action and no real explanation");
  }
  assert.ok(states.filter(x=>x.opens).length>=5,"too few Centres actually open something");
  // No placeholder language anywhere in the hub.
  const hubText = await page.locator("#kcCentres").innerText();
  assert.ok(!/coming soon|TBD|placeholder|lorem/i.test(hubText),"placeholder text in Centres hub");

  // Tap each openable tile and assert a real surface appears. Reload between
  // tiles: an open sheet leaves a scrim that swallows the next click.
  const opens = states.filter(x=>x.opens).map(x=>x.n);
  assert.ok(opens.length>=5,"too few Centres actually open something");
  for(const n of opens){
    await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
    if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();
    if(viewport.width<820) await page.locator("#menu").click();
    await page.evaluate(()=>document.getElementById("kcCentresNav").click()); // opened from Settings now
    await page.locator('#kcCentres [data-centre-open="'+n+'"]').click();
    // The action is done when the hub closes. Some surfaces mount a moment after
    // load, so wait for completion rather than guessing a delay.
    await page.waitForFunction(
      ()=>!document.querySelector("#kcCentres")?.classList.contains("show"),
      {timeout:8000}
    ).catch(()=>{});
    const opened = await page.evaluate(()=>{
      const hub=document.querySelector("#kcCentres");
      const hubOpen = !!hub && hub.classList.contains("show");
      const anyOpen = ["#settings","#kcResourceCentre","#kcCreateHub","#kcLocalAI","#kcDevices"].some(sel=>{
        const el=document.querySelector(sel);
        return !!el && (el.classList.contains("show")||getComputedStyle(el).display!=="none");
      });
      return {hubOpen, anyOpen, url: location.pathname};
    });
    assert.equal(opened.hubOpen,false,"Centre "+n+" left the hub open");
    assert.ok(opened.anyOpen || /studio/.test(opened.url),"Centre "+n+" opened nothing");
  }
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__keychat?.ready&&document.querySelector("[data-open-kc=artifacts]"),{timeout:20000});
  if(await page.locator("#welcome.show").count()) await page.locator("#wGo").click();

  assert.equal(errors.length,0,errors.join("\n"));
  console.log("PASS",viewport.width,"advanced features and project lifecycle");
  await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
