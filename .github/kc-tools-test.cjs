/* Router and file-builder tests. keychat-check.cjs drives the UI and never touches
   these, which is how a classifier that answered "summarise this pdf" by building a
   new PDF went green. Run with: node .github/kc-tools-test.cjs */
const T = require("../kc-tools.js");
const assert = require("assert");
const zlib = require("zlib");

let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; } else { fail++; console.log("FAIL  " + label); } };

/* ---------- intent ---------- */
// [text, imageNow, hasImage(recent), expected]
const CASES = [
  // ten more languages: a make-verb plus a format noun builds the file
  ["hazme un pdf sobre nuestros precios", 0, 0, "pdf"],
  ["faça uma planilha excel dos preços", 0, 0, "xlsx"],
  ["crée un pdf de notre offre", 0, 0, "pdf"],
  ["buatkan pdf tentang harga", 0, 0, "pdf"],
  ["fiyatlar için bir excel tablosu hazırla", 0, 0, "xlsx"],
  ["сделай pdf о ценах", 0, 0, "pdf"],
  ["اعمل لي ملف بي دي إف عن الأسعار", 0, 0, "pdf"],
  ["اعمل ملف اكسل للعملاء", 0, 0, "xlsx"],
  ["قیمتوں کی پی ڈی ایف بنا دو", 0, 0, "pdf"],
  ["দামের একটি পিডিএফ বানাও", 0, 0, "pdf"],
  ["帮我做一个关于价格的PDF", 0, 0, "pdf"],
  ["crea un documento word sobre el proyecto", 0, 0, "docx"],
  ["dibuja una imagen de un gato", 0, 0, "image"],
  ["ارسم صورة قطة", 0, 0, "image"],
  // ...but questions in those languages stay chat
  ["¿cómo hago un pdf?", 0, 0, "chat"],
  ["как сделать pdf?", 0, 0, "chat"],
  ["ما هو ملف بي دي إف", 0, 0, "chat"],
  ["我的PDF打不开", 0, 0, "chat"],
  ["帮我看看这个PDF", 0, 0, "chat"],
  ["quiero saber qué es un pdf", 0, 0, "chat"],
  ["je veux comprendre ce pdf", 0, 0, "chat"],
  // photo attached: commands about what is in it are edits
  ["remove the man on the left", 0, 1, "edit-image"],
  ["make it look like night", 0, 1, "edit-image"],
  ["add a hat to him", 0, 1, "edit-image"],
  ["brighten this", 0, 1, "edit-image"],
  ["remove the man on the left", 0, 0, "chat"],
  ["fix the error in this", 0, 1, "chat"],
  ["make a pdf of this", 0, 1, "pdf"],
  ["explain this chart", 0, 1, "chat"],
  ["change the text to say hello", 0, 1, "chat"],
  ["make the button blue", 0, 1, "chat"],
  // builds a file
  ["make a pdf of our pricing", 0, 0, "pdf"],
  ["can you make me a pdf", 0, 0, "pdf"],
  ["export this as a pdf", 0, 0, "pdf"],
  ["make a pdf file of the plan", 0, 0, "pdf"],
  ["make an excel of our pricing", 0, 0, "xlsx"],
  ["create an excel sheet of the tiers", 0, 0, "xlsx"],
  ["give me a spreadsheet of the tiers", 0, 0, "xlsx"],
  ["export as xlsx", 0, 0, "xlsx"],
  ["make a csv of the leads", 0, 0, "csv"],
  ["create a word document about the plan", 0, 0, "docx"],
  ["make a word file", 0, 0, "docx"],
  ["make a docx", 0, 0, "docx"],
  ["zip these up", 0, 0, "zip"],
  ["make a zip of the project", 0, 0, "zip"],
  // generates an image
  ["create an image of a sunset", 0, 0, "image"],
  ["make a beautiful image of a mountain", 0, 0, "image"],
  ["create a high quality logo for a cafe", 0, 0, "image"],
  ["make me a logo for a coffee shop", 0, 0, "image"],
  ["draw a cat", 0, 0, "image"],
  ["please draw a cat", 0, 0, "image"],
  ["generate a poster for the launch", 0, 0, "image"],
  // honest refusal: editing a picture we cannot edit
  ["change background", 0, 1, "edit-image"],
  ["remove the background from this photo", 1, 1, "edit-image"],
  ["Design background accordingly", 0, 1, "edit-image"],
  ["blur the background", 1, 1, "edit-image"],
  ["how do I change the background of this photo", 1, 1, "edit-image"],
  // imperatives beside a screenshot must stay chat
  ["fix this error", 1, 1, "chat"],
  ["add this to my notes", 1, 1, "chat"],
  ["improve this paragraph", 1, 1, "chat"],
  ["what is wrong with this code", 1, 1, "chat"],
  ["translate this to Hindi", 1, 1, "chat"],
  ["fix the image path in this code", 1, 1, "chat"],
  ["what does this picture show", 1, 1, "chat"],
  // acting on a file that already exists
  ["summarise this pdf", 0, 0, "chat"],
  ["translate this pdf", 0, 0, "chat"],
  ["this spreadsheet has an error", 0, 0, "chat"],
  ["fix my excel formula", 0, 0, "chat"],
  ["read the attached csv", 0, 0, "chat"],
  ["explain this document", 0, 0, "chat"],
  // code requests that merely mention picture words
  ["build an image gallery in html", 0, 0, "chat"],
  ["create a landing page with a hero banner", 0, 0, "chat"],
  ["design a logo concept in css", 0, 0, "chat"],
  ["draw a chart using react", 0, 0, "chat"],
  // questions about a format
  ["what is the capital of France", 0, 0, "chat"],
  ["how do I use excel formulas", 0, 0, "chat"],
  ["explain what a csv file is", 0, 0, "chat"],
  ["what is a pdf", 0, 0, "chat"],
  ["tell me about zip codes", 0, 0, "chat"],
  ["zip code for Delhi", 0, 0, "chat"],
  ["how do I unzip a file on mac", 0, 0, "chat"],
  ["why is excel so slow", 0, 0, "chat"],
  // a picture in the chat must not block making a new one
  ["create an image of a dog", 0, 1, "image"],
  // a slash prefix overrides everything, including a bare follow-up
  ["/pdf our pricing", 0, 0, "pdf"],
  ["/xlsx", 0, 0, "xlsx"],
  ["/image a cat", 0, 0, "image"],
  ["/docx the plan", 0, 0, "docx"],
  ["/chat what is this", 0, 1, "chat"],
  ["/image a cat", 1, 1, "image"],          // forced even with a picture attached
  // Hindi and Hinglish: the verb comes last
  ["एक पीडीएफ बनाओ", 0, 0, "pdf"],
  ["pdf bana do", 0, 0, "pdf"],
  ["iska excel banao", 0, 0, "xlsx"],
  ["ek image banao", 0, 0, "image"],
  ["मुझे एक pdf चाहिए", 0, 0, "pdf"],
  // a picture word inside web-page talk is CSS, not a photograph
  ["add a background colour to the header", 1, 1, "chat"],
  ["change the background color of this button", 1, 1, "chat"],
  ["make the background red in my css", 1, 1, "chat"],
  // asking for something new is not an edit of what is attached
  ["design a logo for my cafe", 0, 1, "image"],
];
for (const [text, imageNow, hasImage, want] of CASES) {
  const got = T.intent(text, { imageNow: !!imageNow, hasImage: !!hasImage }).tool;
  ok(got === want, `intent "${text}" (imageNow=${imageNow}) want ${want} got ${got}`);
}

/* ---------- topicOf ---------- */
ok(T.topicOf("create a word document about our Q3 pricing") === "Q3 pricing", "topicOf strips format words");
ok(T.topicOf("make a csv of the leads") === "leads", "topicOf strips of/the");

/* ---------- rowsFrom ---------- */
const rows = T.rowsFrom("| Tier | Price |\n| --- | --- |\n| Free | 0 |\n| Pro | 29 |");
ok(rows.length === 3 && rows[0][0] === "Tier" && rows[2][1] === "29", "rowsFrom parses a markdown table");
const ids = T.rowsFrom("| Id | Code |\n| --- | --- |\n| 0012345678901234 | 007 |");
ok(ids[1][0] === "0012345678901234" && ids[1][1] === "007", "rowsFrom keeps leading zeros and long ids verbatim");

/* ---------- CSV ---------- */
const c = T.csv([["a", "b,c"], ['quo"te', "new\nline"]]);
ok(c.charCodeAt(0) === 0xfeff, "csv starts with a BOM so Excel reads UTF-8");
ok(c.includes('"b,c"') && c.includes('"quo""te"'), "csv quotes commas and doubles quotes");

/* ---------- PDF ---------- */
const pdfBytes = T.pdf({ title: "T", subtitle: "s", text: "# H\n\nbody text\n\n- one\n- two" });
const pdfStr = Buffer.from(pdfBytes).toString("latin1");
ok(pdfStr.startsWith("%PDF-"), "pdf has a %PDF header");
ok(pdfStr.trimEnd().endsWith("%%EOF"), "pdf ends with %%EOF");
ok(/\/Type \/Page[ \/]/.test(pdfStr) && pdfStr.includes("startxref"), "pdf has a page object and an xref");

/* ---------- ZIP, read back with zlib ---------- */
function zipEntries(buf) {
  const out = {};
  let i = 0;
  while (i < buf.length - 4) {
    if (buf.readUInt32LE(i) !== 0x04034b50) break;
    const nameLen = buf.readUInt16LE(i + 26), extraLen = buf.readUInt16LE(i + 28);
    const size = buf.readUInt32LE(i + 18);
    const name = buf.slice(i + 30, i + 30 + nameLen).toString("utf8");
    const start = i + 30 + nameLen + extraLen;
    out[name] = buf.slice(start, start + size);
    i = start + size;
  }
  return out;
}
const z = Buffer.from(T.zip([{ name: "a.txt", data: "hello" }, { name: "d/b.md", data: "# hi" }]));
const ze = zipEntries(z);
ok(ze["a.txt"] && ze["a.txt"].toString() === "hello", "zip stores a file verbatim");
ok(ze["d/b.md"] && ze["d/b.md"].toString() === "# hi", "zip stores a nested path");
ok(z.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])) > 0, "zip has a central directory");

/* ---------- XLSX / DOCX are ZIPs of XML ---------- */
const xe = zipEntries(Buffer.from(T.xlsx({ sheets: [{ name: "S", rows: [["Tier", "Price"], ["Pro", 29]] }] })));
ok(!!xe["[Content_Types].xml"] && !!xe["xl/workbook.xml"] && !!xe["xl/worksheets/sheet1.xml"], "xlsx has its required parts");
const sheet = xe["xl/worksheets/sheet1.xml"].toString();
ok(sheet.includes("<v>29</v>"), "xlsx writes numbers as numeric cells, not text");
ok(sheet.includes(">Tier<"), "xlsx writes text as an inline string");
const de = zipEntries(Buffer.from(T.docx({ title: "T", text: "# H\n\nbody" })));
ok(!!de["word/document.xml"] && !!de["[Content_Types].xml"], "docx has its required parts");
ok(de["word/document.xml"].toString().includes("body"), "docx contains the body text");
const rd = zipEntries(Buffer.from(T.docx({ title: "تقرير", text: "مرحبا بالعالم\n\nEnglish line\n\n- بند أول" })))["word/document.xml"].toString();
const rparas = rd.match(/<w:p>.*?<\/w:p>/g) || [];
ok(rparas.length === 4, "rtl docx: four paragraphs");
ok(rparas[0].includes("<w:bidi/>") && rparas[0].includes("<w:rtl/>") && rparas[0].includes('w:bidi="ar-SA"'), "rtl docx: Arabic title is right to left");
ok(!rparas[2].includes("<w:bidi/>") && !rparas[2].includes("<w:rtl/>"), "rtl docx: English paragraph stays left to right");
ok(rparas[3].includes('<w:ind w:right="360"/>'), "rtl docx: an Arabic list item indents from the right");
ok(/<w:szCs w:val="\d+"\/><w:rtl\/><w:lang /.test(rd), "rtl docx: rtl and lang come after the sizes, as Word's schema requires");
ok(T.isRtl("مرحبا") && !T.isRtl("Hello") && !T.isRtl("Hello world, this is a long line مرحبا"), "isRtl follows the main script of the text");
// every XML part must at least be balanced enough to parse as well-formed
for (const [name, buf] of Object.entries({ ...xe, ...de })) {
  if (!name.endsWith(".xml") && !name.endsWith(".rels")) continue;
  const t = buf.toString();
  ok(t.startsWith("<?xml") && !/&(?!amp;|lt;|gt;|quot;|apos;|#)/.test(t), `well-formed XML: ${name}`);
}


/* ---------- Skills & Resources Centre catalogue and policy ---------- */
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "skills/catalog.json"), "utf8"));
const policy = JSON.parse(fs.readFileSync(path.join(root, "skills/policy.json"), "utf8"));
ok(catalogue.schemaVersion === 1 && Array.isArray(catalogue.items) && catalogue.items.length >= 20, "skills catalogue has a versioned curated inventory");
const resourceIds = catalogue.items.map(x => x.id);
ok(resourceIds.every(Boolean) && new Set(resourceIds).size === resourceIds.length, "skills catalogue IDs are present and unique");
ok(catalogue.items.every(x => typeof x.name === "string" && typeof x.summary === "string" && /^https:\/\//.test(x.repository)), "catalogue entries have names, summaries and HTTPS sources");
ok(catalogue.items.filter(x => x.kind === "skill").every(x => x.installable === false), "third-party skills are references, not auto-installable payloads");
ok(policy.defaults.autoInstall === false && policy.defaults.autoExecute === false && policy.defaults.telemetry === false, "skills policy disables automatic installation, execution and telemetry");
ok(policy.approval.requiredBeforeImport && policy.approval.requiredBeforeEnable && policy.approval.requiredBeforeExecution, "skills policy gates import, enablement and execution");
ok(policy.isolation.untrustedSkillsAreDataOnly && policy.isolation.denyNetworkByDefault, "skills policy treats untrusted skills as data and denies network by default");
const swSource = fs.readFileSync(path.join(root, "sw.js"), "utf8");
ok(swSource.includes('"skills/catalog.json"') && swSource.includes('"skills/policy.json"'), "service worker precaches catalogue and policy for offline access");
const skillReadme = fs.readFileSync(path.join(root, "skills/README.md"), "utf8");
ok(skillReadme.includes("does not fetch third-party skill files") && skillReadme.includes("metadata in local browser storage"), "skills documentation explains reference-only behavior");


// email: spot the request, split the reply, build links
{
  const E = [
    ["write an email to sam@acme.com about the late invoice", ["sam@acme.com"]],
    ["draft a mail to my landlord asking for a repair", []],
    ["email raj@x.in and priya@y.com the meeting notes", ["raj@x.in","priya@y.com"]],
    ["boss ko leave ke liye mail likho", []],
    ["reply to this email politely", []],
    ["what is an email address", null],
    ["how do I write a good email", null],
    ["build an email marketing list", null],
    ["make a pdf of the pricing", null],
  ];
  for (const [txt, want] of E) {
    const got = T.emailOf(txt);
    const ok = want === null ? got === null : (got && JSON.stringify(got.to) === JSON.stringify(want));
    if (ok) pass++; else { fail++; console.log(`FAIL  emailOf "${txt}" want ${JSON.stringify(want)} got ${JSON.stringify(got)}`); }
  }
  const p = T.emailParts("**Subject:** Late invoice #42\n\nHi Sam,\n\nThe invoice is **two weeks** late.\n\nThanks,\nKaran");
  const okp = p.subject === "Late invoice #42" && p.body.startsWith("Hi Sam,") && p.body.includes("two weeks late") && !p.body.includes("**");
  if (okp) pass++; else { fail++; console.log("FAIL  emailParts", JSON.stringify(p)); }
  const none = T.emailParts("Hi there, no subject line here.");
  if (none.subject === "" && none.body === "Hi there, no subject line here.") pass++; else { fail++; console.log("FAIL  emailParts without subject", JSON.stringify(none)); }
  const ml = T.mailtoLink(["a@b.com"], "Hi & bye", "Line 1\nLine 2");
  if (ml === "mailto:a%40b.com?subject=Hi%20%26%20bye&body=Line%201%0D%0ALine%202") pass++; else { fail++; console.log("FAIL  mailtoLink", ml); }
  const gl = T.gmailLink([], "S", "B");
  if (gl === "https://mail.google.com/mail/?view=cm&fs=1&su=S&body=B") pass++; else { fail++; console.log("FAIL  gmailLink", gl); }
}
{ // pdfImages: valid structure, one image per page, xref offsets point at objects
  const jpg = Uint8Array.from([0xff,0xd8,0xff,0xd9]);
  const u = T.pdfImages({pages:[{w:10,h:14,jpeg:jpg},{w:10,h:14,jpeg:jpg}]});
  const s = Buffer.from(u).toString("latin1");
  const okHead = s.startsWith("%PDF-1.4") && s.trimEnd().endsWith("%%EOF");
  const okCount = /\/Count 2\b/.test(s) && (s.match(/\/Subtype \/Image/g)||[]).length === 2;
  const xref = +/startxref\n(\d+)/.exec(s)[1];
  const okXref = s.slice(xref, xref+4) === "xref";
  const offs = [...s.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map(m=>+m[1]);
  const okOffs = offs.every((o,i)=>s.slice(o).startsWith((i+1)+" 0 obj"));
  if (okHead && okCount && okXref && okOffs) pass++; else { fail++; console.log("FAIL  pdfImages", {okHead, okCount, okXref, okOffs}); }
}
{ // i18n.js: every screen language is complete for its key list, keeps {1}, and has no blanks
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "i18n.js"), "utf8");
  const D = new Function(src.slice(src.indexOf("const D="), src.indexOf("/* Keys with")) + ";return D;")();
  const bad = [];
  for (const [l, d] of Object.entries(D)) for (const [k, v] of Object.entries(d)) {
    if (!v || !String(v).trim()) bad.push(l + ": empty " + k);
    if (k.includes("{1}") !== String(v).includes("{1}")) bad.push(l + ": {1} lost in " + k);
  }
  const langs = Object.keys(D);
  if (!bad.length && langs.length >= 13) pass++; else { fail++; console.log("FAIL  i18n dictionaries", langs.length, bad.slice(0, 5)); }
}

/* ---------- image skill ---------- */
{
  const P = T.imagePlan;
  const a = P("create an image of a sunset over the mountains");
  ok(a.subject === "a sunset over the mountains", "imagePlan strips the ask: " + a.subject);
  ok(a.style === "photo" && /photorealistic/i.test(a.prompt) && /No text/.test(a.prompt) && a.shape === "square" && !a.hi, "imagePlan photo defaults");
  ok(P("make a 4k wallpaper of a city at night").hi && P("make a 4k wallpaper of a city at night").shape === "landscape", "imagePlan 4k wallpaper is wide and hi-res");
  ok(P("instagram story image of a coffee cup, vertical").shape === "portrait", "imagePlan story is portrait");
  ok(P("design a logo for Noor Bakery").style === "logo", "imagePlan logo style");
  ok(P("a watercolor painting of a fox").style === "art", "imagePlan art style");
  ok(/exactly as written/.test(P('a poster that says "Grand Opening"').prompt), "imagePlan keeps wanted text");
  ok(P("draw me an 8k picture of a lion").asked8k, "imagePlan notices 8k");
  ok(P("ارسم صورة قطة").prompt.startsWith("ارسم صورة قطة"), "imagePlan leaves other languages to the chat model");
  ok(typeof T.IMAGE_SKILL === "string" && T.IMAGE_SKILL.length > 100, "IMAGE_SKILL exists");
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
