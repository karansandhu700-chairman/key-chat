/* KC tools — what the chat models cannot do themselves.
   No dependencies and no network: everything here is built in the browser.
   Exposed as window.KCTools, and as module.exports so it can be tested in node. */
(function (root) {
  "use strict";

  /* ---------- text helpers ---------- */

  // PDF Type1 fonts use WinAnsi. Map what we can, drop the rest to "?" rather than
  // writing bytes that render as mojibake.
  const WINANSI = { "‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "--", "…": "...", " ": " ", "•": "-", "₹": "Rs." };
  function toWinAnsi(s) {
    let out = "";
    for (const ch of String(s)) {
      const m = WINANSI[ch];
      if (m !== undefined) { out += m; continue; }
      const c = ch.codePointAt(0);
      out += c <= 0xff ? ch : "?";
    }
    return out;
  }
  const pdfEscape = s => toWinAnsi(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

  // Helvetica advance widths (1000-unit em) for the ASCII range, so wrapping is
  // measured rather than guessed at a fixed character count.
  const W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  function widthOf(str, size, bold) {
    const t = bold ? BOLD : W;
    let w = 0;
    for (const ch of toWinAnsi(str)) {
      const c = ch.charCodeAt(0);
      w += (c >= 32 && c <= 126) ? t[c - 32] : (bold ? 556 : 556);
    }
    return w * size / 1000;
  }
  function wrap(text, size, bold, maxW) {
    const lines = [];
    for (const para of String(text).split("\n")) {
      if (!para.trim()) { lines.push(""); continue; }
      let line = "";
      for (const word of para.split(/\s+/)) {
        const next = line ? line + " " + word : word;
        if (widthOf(next, size, bold) <= maxW) { line = next; continue; }
        if (line) lines.push(line);
        // a single word longer than the line: break it by character
        if (widthOf(word, size, bold) > maxW) {
          let chunk = "";
          for (const ch of word) {
            if (widthOf(chunk + ch, size, bold) > maxW) { lines.push(chunk); chunk = ch; }
            else chunk += ch;
          }
          line = chunk;
        } else line = word;
      }
      lines.push(line);
    }
    return lines;
  }

  /* ---------- markdown -> a simple block list ---------- */
  // Deliberately small: headings, bullets, numbered items, code and paragraphs.
  // Anything else becomes a paragraph rather than being dropped.
  function blocks(md) {
    const out = [];
    let inCode = false, code = [];
    for (const raw of String(md).replace(/\r/g, "").split("\n")) {
      const line = raw.replace(/\t/g, "    ");
      if (/^\s*```/.test(line)) {
        if (inCode) { out.push({ t: "code", s: code.join("\n") }); code = []; inCode = false; }
        else inCode = true;
        continue;
      }
      if (inCode) { code.push(line); continue; }
      const h = /^(#{1,4})\s+(.*)$/.exec(line);
      if (h) { out.push({ t: "h" + h[1].length, s: strip(h[2]) }); continue; }
      const b = /^\s*[-*+]\s+(.*)$/.exec(line);
      if (b) { out.push({ t: "li", s: strip(b[1]) }); continue; }
      const n = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
      if (n) { out.push({ t: "li", s: strip(n[2]), n: n[1] }); continue; }
      if (/^\s*\|.*\|\s*$/.test(line)) { out.push({ t: "p", s: strip(line.replace(/\|/g, "  ").trim()) }); continue; }
      if (!line.trim()) { out.push({ t: "gap" }); continue; }
      out.push({ t: "p", s: strip(line) });
    }
    if (inCode && code.length) out.push({ t: "code", s: code.join("\n") });
    return out;
  }
  const strip = s => String(s)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1")
    .replace(/(^|\W)\*([^*]+)\*/g, "$1$2").replace(/`([^`]+)`/g, "$1")
    .trim();

  /* ---------- PDF ---------- */
  function pdf(opts) {
    const o = opts || {};
    const title = o.title || "Document";
    const PW = 595.28, PH = 841.89, M = 56;      // A4 points, ~20mm margin
    const maxW = PW - M * 2;
    const pages = [];
    let cur = [], y = PH - M;

    const newPage = () => { if (cur.length) pages.push(cur); cur = []; y = PH - M; };
    function put(text, size, bold, gapBefore, indent, mono) {
      const lead = size * 1.42;
      if (gapBefore && y < PH - M) y -= gapBefore;
      const avail = maxW - (indent || 0);
      for (const ln of wrap(text, size, bold, avail)) {
        if (y - lead < M) { newPage(); }
        y -= lead;
        if (ln) cur.push({ x: M + (indent || 0), y, s: ln, size, bold, mono: !!mono });
      }
    }

    put(title, 20, true, 0, 0);
    y -= 6;
    if (o.subtitle) put(o.subtitle, 10, false, 2, 0);
    y -= 10;

    for (const b of blocks(o.text || "")) {
      if (b.t === "gap") { y -= 5; continue; }
      if (b.t === "h1") put(b.s, 17, true, 14, 0);
      else if (b.t === "h2") put(b.s, 14, true, 12, 0);
      else if (b.t === "h3") put(b.s, 12, true, 10, 0);
      else if (b.t === "h4") put(b.s, 11, true, 8, 0);
      else if (b.t === "li") put((b.n ? b.n + ". " : "- ") + b.s, 10.5, false, 2, 14);
      else if (b.t === "code") put(b.s, 9, false, 6, 14, true);
      else put(b.s, 10.5, false, 4, 0);
    }
    newPage();
    if (!pages.length) pages.push([]);

    /* assemble */
    const objs = [];
    const FONT = 3, FONTB = 4, FONTM = 5;
    objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    const firstPage = 6;
    const kids = pages.map((_, i) => `${firstPage + i * 2} 0 R`).join(" ");
    objs[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`;
    objs[FONT] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
    objs[FONTB] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
    objs[FONTM] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>";

    pages.forEach((items, i) => {
      const pid = firstPage + i * 2, cid = pid + 1;
      objs[pid] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW.toFixed(2)} ${PH.toFixed(2)}] ` +
        `/Resources << /Font << /F1 ${FONT} 0 R /F2 ${FONTB} 0 R /F3 ${FONTM} 0 R >> >> /Contents ${cid} 0 R >>`;
      let s = "BT\n";
      let lastFont = "", lastSize = 0;
      for (const it of items) {
        const f = it.mono ? "/F3" : it.bold ? "/F2" : "/F1";
        if (f !== lastFont || it.size !== lastSize) { s += `${f} ${it.size} Tf\n`; lastFont = f; lastSize = it.size; }
        s += `1 0 0 1 ${it.x.toFixed(2)} ${it.y.toFixed(2)} Tm (${pdfEscape(it.s)}) Tj\n`;
      }
      s += "ET";
      objs[cid] = { stream: s };
    });

    const enc = str => { const a = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 0xff; return a; };
    const parts = [];
    let len = 0;
    const push = str => { const a = enc(str); parts.push(a); len += a.length; return a.length; };
    const offsets = [];
    push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    for (let i = 1; i < objs.length; i++) {
      if (!objs[i]) continue;
      offsets[i] = len;
      if (typeof objs[i] === "object" && objs[i].stream !== undefined) {
        const body = objs[i].stream;
        push(`${i} 0 obj\n<< /Length ${enc(body).length} >>\nstream\n${body}\nendstream\nendobj\n`);
      } else push(`${i} 0 obj\n${objs[i]}\nendobj\n`);
    }
    const xref = len;
    const n = objs.length;
    let x = `xref\n0 ${n}\n0000000000 65535 f \n`;
    for (let i = 1; i < n; i++) x += String(offsets[i] || 0).padStart(10, "0") + " 00000 n \n";
    push(x);
    push(`trailer\n<< /Size ${n} /Root 1 0 R /Info << /Title (${pdfEscape(title)}) /Producer (KC) >> >>\nstartxref\n${xref}\n%%EOF\n`);

    const out = new Uint8Array(len);
    let p = 0;
    for (const a of parts) { out.set(a, p); p += a.length; }
    return out;
  }

  /* ---------- ZIP (stored, no compression — correct and dependency-free) ---------- */
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; }
    return t;
  })();
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const utf8 = s => new TextEncoder().encode(s);

  function zip(files) {
    const list = (files || []).map(f => ({
      name: String(f.name || "file").replace(/^\/+/, ""),
      data: typeof f.data === "string" ? utf8(f.data) : new Uint8Array(f.data || [])
    }));
    const chunks = [], central = [];
    let offset = 0;
    const u16 = v => [v & 0xff, (v >>> 8) & 0xff];
    const u32 = v => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];

    for (const f of list) {
      const nm = utf8(f.name), crc = crc32(f.data), sz = f.data.length;
      const local = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0),
        ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), ...u16(0)]);
      chunks.push(local, nm, f.data);
      central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0),
        ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]),
        nm);
      offset += local.length + nm.length + sz;
    }
    const cdStart = offset;
    let cdLen = 0;
    for (const c of central) cdLen += c.length;
    const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(list.length), ...u16(list.length), ...u32(cdLen), ...u32(cdStart), ...u16(0)]);

    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Uint8Array(total + cdLen + end.length);
    let p = 0;
    for (const c of chunks) { out.set(c, p); p += c.length; }
    for (const c of central) { out.set(c, p); p += c.length; }
    out.set(end, p);
    return out;
  }

  /* ---------- intent ---------- */
  // Decides which tool a message wants. Conservative on purpose: when in doubt it
  // returns "chat", because a wrong route is worse than no route.
  const MAKE = "(?:make|create|generate|produce|build|write|draw|design|give me|send me|export|save|turn this into|turn it into|convert this to|convert it to|i want|i need)";
  const IMAGE_NOUN = "(?:image|picture|photo|illustration|logo|icon|artwork|drawing|poster|wallpaper|avatar|banner|graphic|render)";
  const EDIT_VERB = "(?:change|replace|remove|edit|swap|erase|cut out|blur|retouch|fix|clean up|improve|enhance|crop|resize|recolou?r|add|design|redesign)";
  // Things an edit verb must actually be acting on. Without this, "fix this error"
  // beside a screenshot was read as an image edit and got a canned refusal.
  const PIC_OBJ = "(?:background|backdrop|image|picture|photo|photograph|pic|shot|portrait|selfie|headshot|logo)(?!\\s*(?:path|url|src|link|tag|name|field|column|size|format|picker|gallery|upload))";
  // A format word introduced by this is an EXISTING file the user is talking about,
  // not one to produce: "summarise this pdf" must stay chat.
  const REF = /\b(?:this|that|these|those|my|your|our|the|an?)\s+(?:\w+\s+){0,2}?(?:pdf|csv|xlsx|excel|spread ?sheet|docx|word|document|file|attachment)\b\s*(?:has|have|is|are|says|contains|shows|looks|seems|won'?t|does)?/;
  const USES_EXISTING = /\b(?:summari[sz]e|summary of|translate|read|open|parse|extract|explain|review|check|analy[sz]e|fix|correct|debug|edit|update|convert)\b/;

  // The format noun must be the direct object of a make verb, and either end the
  // clause or be followed by a connector. "build an image gallery in html" fails
  // this, because "gallery" follows the noun — and it should, it wants code.
  const TAIL = "(?:\\s+(?:file|files|sheet|doc|document|version|copy|format))?";
  const AFTER = "(?=\\s*(?:$|[.,;:!?]|of\\b|about\\b|for\\b|with\\b|from\\b|on\\b|containing\\b|listing\\b|showing\\b|summari[sz]ing\\b|that\\b|which\\b|please\\b|using\\b|based\\b))";
  const LEAD = "(?:me\\s+|us\\s+)?(?:a|an|the|one|some)?\\s*(?:\\w+\\s+){0,2}?";
  const objectOf = (low, noun) =>
    new RegExp(`\\b${MAKE}\\s+${LEAD}${noun}\\b${TAIL}${AFTER}`).test(low) ||
    new RegExp(`\\b(?:export|save|download|output)\\s+(?:this|it|that)?\\s*(?:as|to|in)\\s+${LEAD}${noun}\\b${TAIL}`).test(low) ||
    new RegExp(`\\bconvert\\s+(?:this|it|that)\\s+(?:in)?to\\s+${LEAD}${noun}\\b`).test(low);

  // A slash prefix is an override: no rule reads every sentence, so let the user
  // say it outright. Also the only way to steer a bare follow-up like "Create".
  const SLASH = { pdf:"pdf", xlsx:"xlsx", excel:"xlsx", sheet:"xlsx", csv:"csv",
                  docx:"docx", word:"docx", doc:"docx", zip:"zip",
                  image:"image", img:"image", pic:"image", draw:"image", chat:"chat" };
  // Hindi and Hinglish put the verb last: "pdf bana do", "iska excel banao".
  const HI_MAKE = /(?:banao|bana\s*do|bana\s*de|banado|chahiye|chaahiye|बनाओ|बना\s*दो|बना\s*दे|चाहिए|बनाइए)/;
  const HI_NOUN = [[/(?:पीडीएफ|\bpdf\b)/, "pdf"],
                   [/(?:एक्सेल|स्प्रेडशीट|\bexcel\b|\bxlsx\b)/, "xlsx"],
                   [/(?:\bcsv\b|सीएसवी)/, "csv"],
                   [/(?:वर्ड|\bdocx\b|\bword\b)/, "docx"],
                   [/(?:तस्वीर|इमेज|चित्र|फोटो|\bimage\b|\bphoto\b)/, "image"]];
  // The same for ten more languages. A request needs one make-verb (an imperative or
  // "I want") and one format noun from this list; questions use other verb forms
  // ("¿cómo hago…?", "как сделать…?") and so stay chat.
  const W_ = w => `(?:^|[\\s,.!?¡¿"'(«:;])(?:${w})(?=$|[\\s,.!?:;"')»])`;
  const ML_MAKE = new RegExp([
    // Spanish, Portuguese, French, Indonesian, Turkish (Latin script, whole words)
    W_("haz|hazme|házmelo|crea|créame|creame|genera|genérame|prepara|prepárame|dibuja|dibújame|quiero|necesito|faz|faça|faca|faz-me|crie|cria|gere|gera|prepare|desenhe|desenha|quero|preciso|fais|fais-moi|crée|crée-moi|cree|créer|génère|genere|prépare|prepare-moi|dessine|dessine-moi|je veux|buat|buatkan|bikin|bikinin|bikinkan|siapkan|gambarkan|tolong buat|saya mau|aku mau|yap|yapar mısın|oluştur|olustur|hazırla|hazirla|çiz|ciz|üret|uret|istiyorum"),
    // Russian
    "(?:сделай|сделайте|создай|создайте|подготовь|сгенерируй|нарисуй|сформируй|хочу|нужен|нужна|нужно)",
    // Arabic
    "(?:اعمل|اعملي|اصنع|أنشئ|انشئ|سوي|سوّي|جهز|جهّز|حضر|حضّر|ارسم|ولد|ولّد|أريد|اريد|ابغى|أبغى|عايز|اكتب لي)",
    // Urdu
    "(?:بناؤ|بنا دو|بنادو|بنائیں|بنا دیں|تیار کرو|تیار کریں|چاہیے|بنا کر دو)",
    // Bengali
    "(?:বানাও|বানিয়ে দাও|তৈরি করো|তৈরি কর|তৈরি করুন|বানান|আঁকো|চাই)",
    // Chinese
    "(?:做一个|做个|做一份|做成|帮我做|给我做|生成|制作|创建|画一张|画一幅|画个|我要|我想要)"
  ].join("|"), "i");
  const ML_NOUN = [
    [/(?:excel|xlsx|hoja de c[aá]lculo|planilha|tableur|feuille de calcul|lembar kerja|elektronik tablo|таблиц[уаы]?|эксель|экселе?|إكسل|اكسل|جدول بيانات|ایکسل|এক্সেল|স্প্রেডশিট|表格|电子表格)/i, "xlsx"],
    [/(?:\bcsv\b|سي اس في)/i, "csv"],
    [/(?:\bdocx\b|documento (?:de )?word|document word|dokumen word|word belgesi|ворд|документ word|ملف وورد|وورد|ورڈ|ওয়ার্ড|word文档|word 文档)/i, "docx"],
    [/(?:\bpdf\b|пдф|بي دي إف|بي دي اف|پی ڈی ایف|পিডিএফ)/i, "pdf"],
    [/(?:\bzip\b|архив|ملف مضغوط|压缩包)/i, "zip"],
    [/(?:imagen|imagem|image|dessin|gambar|foto|resim|görsel|gorsel|картинк[уа]|изображени[ея]|рисунок|صورة|صوره|رسمة|تصویر|ছবি|图片|图像|插画)/i, "image"]
  ];

  // A picture word inside a web-page instruction is CSS, not a photograph.
  const CODE_CTX = /\b(?:html|css|js|javascript|react|vue|svelte|button|header|footer|navbar|div|span|class|classname|style|stylesheet|selector|tailwind|bootstrap|component|element|page|website|site|landing|hero|section)\b/;

  function intent(text, opts) {
    const t = String(text || "").trim();
    const o = opts || {};

    const sl = /^\s*\/([a-z]+)\b\s*([\s\S]*)$/i.exec(t);
    if (sl && SLASH[sl[1].toLowerCase()]) {
      const tool = SLASH[sl[1].toLowerCase()];
      return tool === "chat" ? { tool: "chat" } : { tool, prompt: sl[2].trim(), forced: true };
    }

    const hiLow = t.toLowerCase();
    if (HI_MAKE.test(hiLow)) for (const [re, tool] of HI_NOUN)
      if (re.test(hiLow)) return { tool, prompt: t };
    // "I want to know / understand…" is a question, not an order.
    const ML_ASK = /(?:saber|entender|aprender|conocer|savoir|comprendre|apprendre|знать|понять|узнать|أعرف|اعرف|أفهم|افهم|知道|了解|明白|bilmek|öğrenmek|ogrenmek|anlamak|tahu|tau|mengerti|جاننا|سمجھنا|জানতে|বুঝতে)/i;
    if (ML_MAKE.test(hiLow) && !ML_ASK.test(hiLow)) for (const [re, tool] of ML_NOUN)
      if (re.test(hiLow) && !(tool === "image" && (o.imageNow || (o.hasImage && !/(?:dibuja|desenh|dessine|gambarkan|çiz|ciz|нарисуй|ارسم|আঁকো|画)/i.test(hiLow))))) return { tool, prompt: t };

    const low = t.toLowerCase().replace(/^\s*(?:please|pls|hey|hi|ok|okay|now)[,\s]+/, "").replace(/^\s*(?:can|could|would)\s+you\s+(?:please\s+)?/, "");
    if (!t) return { tool: "chat" };

    // An edit verb counts only when it acts on a picture, is not describing a web
    // page, and is not asking for something new to be made instead.
    const wantsNew = objectOf(low, IMAGE_NOUN);
    const editsPic = !CODE_CTX.test(low) && !wantsNew && (
      new RegExp(`\\b${EDIT_VERB}\\b(?:\\s+\\w+){0,3}\\s+(?:\\w+\\s+){0,2}?${PIC_OBJ}\\b`).test(low) ||
      new RegExp(`^\\s*${EDIT_VERB}\\s+${PIC_OBJ}\\b`).test(low));
    if (o.hasImage && editsPic) return { tool: "edit-image", reason: "editing an attached picture" };

    // A question about a format, or an instruction to act on a file that already
    // exists, is never a request to build a new one.
    if (/^\s*(?:how|what|why|when|where|which|who|explain|describe|tell me about|is|are|does|do|should|can you tell)\b/.test(low) &&
        !new RegExp(`\\b${MAKE}\\b`).test(low))
      return { tool: "chat" };
    if (REF.test(low) && USES_EXISTING.test(low) && !objectOf(low, "(?:pdf|xlsx|csv|docx)"))
      return { tool: "chat" };

    // A CV, résumé or cover letter is a document even when the verb is "redesign" or "upgrade".
    if (/\b(?:cv|resume|résumé|curriculum vitae|cover letter|biodata)\b/.test(low) &&
        /\b(?:make|create|build|write|redesign|design|upgrade|improve|update|rewrite|redo|fix|polish|format|prepare|generate|draft|modernize|modernise|refresh)\b/.test(low) &&
        !objectOf(low, "(?:\\.?xlsx|excel|spread ?sheet|workbook|\\.?csv)"))
      return { tool: /\bpdf\b/.test(low) ? "pdf" : "docx", prompt: t, doc: "cv" };
    if (objectOf(low, "(?:\\.?xlsx|excel|spread ?sheet|workbook)")) return { tool: "xlsx", prompt: t };
    if (objectOf(low, "(?:\\.?csv)")) return { tool: "csv", prompt: t };
    if (objectOf(low, "(?:\\.?docx|word\\s+(?:document|doc|file))")) return { tool: "docx", prompt: t };
    if (objectOf(low, "(?:\\.?pdf)")) return { tool: "pdf", prompt: t };
    if (objectOf(low, "(?:\\.?zip|zip file|zip archive|archive)") || (/^\s*zip\b/.test(low) && !/\bzip\s*code/.test(low)))
      return { tool: "zip", prompt: t };
    // With a photo attached, a plain command about what is IN it is an edit too:
    // "remove the man on the left", "make it look like night". Not when it is about
    // code, text or a problem in a screenshot, which the chat model should answer.
    if (o.hasImage && !CODE_CTX.test(low) &&
        /^(?:remove|erase|delete|add|put|replace|swap|turn|make|change|recolou?r|colou?r|brighten|darken|blur|sharpen|restore|colori[sz]e)\b/.test(low) &&
        !/\b(?:error|bug|code|text|typo|grammar|spelling|translate|summar|explain|wrong|formula|equation|question|answer|list|table|email|message|notes?|calendar|reminder|memory)\b/.test(low) &&
        !/\bto\s+(?:my|our|the)\s+(?!photo|picture|image|pic|background)/.test(low))
      return { tool: "edit-image", reason: "editing an attached picture" };
    if (!o.imageNow && objectOf(low, IMAGE_NOUN)) return { tool: "image", prompt: t };
    if (!o.imageNow && /^(?:draw|illustrate|sketch)\s+(?:me\s+)?(?:a|an|the)?\s*\w/.test(low) && !/\b(?:in|using|with)\s+(?:html|css|js|javascript|react|svg|code)\b/.test(low))
      return { tool: "image", prompt: t };
    return { tool: "chat" };
  }

  // Strip the instruction wrapper so "make me a pdf about X" prompts the model for X.
  function topicOf(text) {
    const orig = String(text || "").trim();
    let t = orig;
    // Peel the instruction wrapper off the front until only the subject is left,
    // so "create a word document about our Q3 pricing" names the file q3-pricing.
    const peels = [
      new RegExp(`^\\s*${MAKE}\\b\\s*`, "i"),
      /^\s*(?:me|us)\b\s*/i,
      /^\s*(?:a|an|the|some)\b\s*/i,
      /^\s*(?:new|simple|quick|short|small|basic)\b\s*/i,
      /^\s*(?:pdf|zip|archive|xlsx|excel|spread ?sheet|sheet|csv|docx|word|document|doc|file|report|table|list)\b\s*/i,
      /^\s*(?:of|on|about|for|with|containing|listing|showing)\b\s*/i,
      /^\s*(?:my|our|their|its|his|her)\b\s*/i
    ];
    for (let pass = 0; pass < 8; pass++) {
      const before = t;
      for (const re of peels) t = t.replace(re, "");
      if (t === before) break;
    }
    t = t.replace(/[\s.,:;!?]+$/, "").trim();
    return t || orig;
  }

  /* ---------- CSV ---------- */
  // RFC 4180. The BOM is deliberate: without it Excel mangles non-ASCII.
  function csv(rows, opts) {
    const o = opts || {};
    const cell = v => {
      const s = v === null || v === undefined ? "" : String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const body = (rows || []).map(r => (Array.isArray(r) ? r : [r]).map(cell).join(",")).join("\r\n");
    return (o.bom === false ? "" : "﻿") + body + "\r\n";
  }

  /* ---------- Office Open XML ----------
     .xlsx and .docx are both a ZIP of XML parts, and we already write ZIP, so
     these cost no new dependency at all — only the part templates below. */
  const xmlEsc = s => String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;")
    // XML 1.0 forbids most control characters outright; strip rather than emit a corrupt file
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  const colName = n => { let s = ""; n += 1; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = (n - r - 1) / 26; } return s; };
  const isNum = v => typeof v === "number" ? Number.isFinite(v)
    : typeof v === "string" && v.trim() !== "" && /^-?\d+(\.\d+)?$/.test(v.trim());

  function xlsx(opts) {
    const o = opts || {};
    const sheets = (o.sheets && o.sheets.length ? o.sheets : [{ name: "Sheet1", rows: o.rows || [] }])
      .map((s, i) => ({
        // Excel rejects these characters in a sheet name, and caps it at 31
        name: String(s.name || `Sheet${i + 1}`).replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 31) || `Sheet${i + 1}`,
        rows: s.rows || []
      }));

    const sheetXml = sh => {
      let rowsXml = "";
      sh.rows.forEach((row, r) => {
        const cells = (Array.isArray(row) ? row : [row]).map((v, c) => {
          const ref = colName(c) + (r + 1);
          if (v === null || v === undefined || v === "") return "";
          return isNum(v)
            ? `<c r="${ref}"><v>${xmlEsc(String(v).trim())}</v></c>`
            : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
        }).join("");
        rowsXml += `<row r="${r + 1}">${cells}</row>`;
      });
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<sheetData>${rowsXml}</sheetData></worksheet>`;
    };

    const files = [
      { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
        `</Types>` },
      { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>` },
      { name: "xl/workbook.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>` +
        sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") +
        `</sheets></workbook>` },
      { name: "xl/_rels/workbook.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
        `</Relationships>` }
    ];
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) }));
    return zip(files);
  }

  // Right-to-left scripts: Hebrew, Arabic (with Urdu and Persian letters) and their presentation forms.
  const RTL_CH = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/g;
  const LTR_CH = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0900-\u097F\u4E00-\u9FFF]/g;
  function isRtl(t) {
    const r = (String(t || "").match(RTL_CH) || []).length;
    if (!r) return false;
    return r >= (String(t).match(LTR_CH) || []).length;
  }
  function rtlLang(t) {
    const s = String(t || "");
    if (/[\u0590-\u05FF]/.test(s)) return "he-IL";
    if (/[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06D2]/.test(s)) return "ur-PK";
    if (/[\u067E\u0686\u0698\u06AF\u06CC]/.test(s)) return "fa-IR";
    return "ar-SA";
  }

  function docx(opts) {
    const o = opts || {};
    // Direct formatting rather than named styles, so no styles.xml part is needed.
    // Arabic, Urdu, Persian and Hebrew read right to left: such a paragraph is marked bidi,
    // its runs rtl, so Word lays it out from the right and keeps punctuation in place.
    const run = (t, sz, bold, mono) => {
      const r = !mono && isRtl(t);
      return `<w:r><w:rPr>${mono ? `<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>` : ""}${bold ? "<w:b/><w:bCs/>" : ""}` +
        `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>${r ? `<w:rtl/><w:lang w:bidi="${rtlLang(t)}"/>` : ""}` +
        `</w:rPr><w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`;
    };
    const para = (t, sz, bold, mono, indent) => {
      const r = !mono && isRtl(t);
      return `<w:p><w:pPr>${r ? "<w:bidi/>" : ""}<w:spacing w:after="120"/>${indent ? `<w:ind w:${r ? "right" : "left"}="${indent}"/>` : ""}</w:pPr>${t ? run(t, sz, bold, mono) : ""}</w:p>`;
    };

    let body = "";
    if (o.title) body += para(o.title, 40, true);
    if (o.subtitle) body += para(o.subtitle, 18, false);
    for (const b of blocks(o.text || "")) {
      if (b.t === "gap") continue;
      else if (b.t === "h1") body += para(b.s, 34, true);
      else if (b.t === "h2") body += para(b.s, 28, true);
      else if (b.t === "h3") body += para(b.s, 25, true);
      else if (b.t === "h4") body += para(b.s, 23, true);
      else if (b.t === "li") body += para((b.n ? b.n + ". " : "• ") + b.s, 22, false, false, 360);
      else if (b.t === "code") for (const ln of String(b.s).split("\n")) body += para(ln, 18, false, true, 360);
      else body += para(b.s, 22, false);
    }
    if (!body) body = para("", 22, false);

    return zip([
      { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
        `</Types>` },
      { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
        `</Relationships>` },
      { name: "word/document.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
        `<w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>` +
        `<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>` }
    ]);
  }

  /* Pull a markdown table, or fenced csv, out of model prose into rows. */
  function rowsFrom(text) {
    const t = String(text || "");
    const fence = /```(?:csv|tsv)?\n([\s\S]*?)```/i.exec(t);
    const src = fence ? fence[1] : t;
    const pipes = src.split("\n").filter(l => /^\s*\|.*\|\s*$/.test(l));
    if (pipes.length >= 2) {
      return pipes
        .filter(l => !/^\s*\|[\s:|-]+\|\s*$/.test(l))           // drop the --- separator row
        .map(l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => strip(c.trim())));
    }
    const lines = src.split("\n").map(l => l.trim()).filter(Boolean);
    const sep = lines.some(l => l.includes("\t")) ? "\t" : ",";
    if (lines.length && lines.some(l => l.includes(sep)))
      return lines.map(l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, "")));
    return lines.map(l => [l]);
  }


  /* ---------- PDF from page pictures ----------
     For scripts the built-in fonts cannot draw (Arabic, Hindi, Chinese and the rest), the page
     drawing the phone's browser already does — joining, conjuncts, right to left — becomes the PDF:
     each page is one JPEG. Text in it is a picture, so it can't be selected or searched. */
  function pdfImages(opts) {
    const o = opts || {}, pagesIn = o.pages || [];
    const PW = 595.28, PH = 841.89;
    const enc = str => { const a = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 0xff; return a; };
    const parts = []; let len = 0; const offsets = [];
    const push = a => { if (typeof a === "string") a = enc(a); parts.push(a); len += a.length; };
    const n = 3 + pagesIn.length * 3;
    push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const kids = pagesIn.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
    offsets[1] = len; push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    offsets[2] = len; push(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pagesIn.length} >>\nendobj\n`);
    pagesIn.forEach((pg, i) => {
      const pid = 3 + i * 3, cid = pid + 1, iid = pid + 2;
      offsets[pid] = len;
      push(`${pid} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${iid} 0 R >> >> /Contents ${cid} 0 R >>\nendobj\n`);
      const cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
      offsets[cid] = len; push(`${cid} 0 obj\n<< /Length ${cs.length} >>\nstream\n${cs}\nendstream\nendobj\n`);
      offsets[iid] = len;
      push(`${iid} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpeg.length} >>\nstream\n`);
      push(pg.jpeg); push("\nendstream\nendobj\n");
    });
    const xref = len;
    let x = `xref\n0 ${n}\n0000000000 65535 f \n`;
    for (let i = 1; i < n; i++) x += String(offsets[i] || 0).padStart(10, "0") + " 00000 n \n";
    push(x);
    push(`trailer\n<< /Size ${n} /Root 1 0 R /Info << /Producer (KC) >> >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(len); let p = 0;
    for (const a of parts) { out.set(a, p); p += a.length; }
    return out;
  }

  // The PDF uses Type1 WinAnsi fonts, so anything above U+00FF becomes "?".
  // Devanagari, CJK and most non-Latin scripts cannot be rendered without an
  // embedded font, which this file deliberately does not carry.
  function pdfWouldLose(text) {
    for (const ch of String(text || "")) {
      const c = ch.codePointAt(0);
      if (c > 0xff && WINANSI[ch] === undefined) return true;
    }
    return false;
  }

  /* ---------- email ---------- */
  // A browser page cannot send mail, but it can open the phone's own mail app with the
  // message filled in. emailOf spots a request to write one; emailParts splits the reply.
  const ADDR = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  function emailOf(text) {
    const low = String(text || "").toLowerCase().trim();
    if (!low) return null;
    if (/^\s*(?:what|why|how|is|are|does|do|which|who|when|where|should)\b/.test(low) && !ADDR.test(String(text))) return null;
    ADDR.lastIndex = 0;
    const asks =
      /\b(?:write|draft|send|compose|prepare|create|make|reply|respond|type)\b[^.?!]{0,40}\b(?:e-?mail|mail)\b/.test(low) ||
      /\b(?:e-?mail|mail)\s+(?:to|for)\b/.test(low) ||
      /^\s*(?:e-?mail)\s+\S/.test(low) ||
      /\b(?:e-?mail|mail|ईमेल|मेल)\b[^.?!]{0,30}(?:likho|likh\s*do|bhejo|bhej\s*do|banao|bana\s*do|लिखो|भेजो|बनाओ)/.test(low);
    if (!asks) return null;
    if (/\b(?:e-?mail|mail)\s+(?:address|id|marketing|list|campaign|server|client|app|template)s?\b/.test(low) && !/\bto\s+\S+@/.test(low)) return null;
    const to = (String(text).match(ADDR) || []).filter((v, i, a) => a.indexOf(v) === i);
    return { to };
  }
  function emailParts(reply) {
    let t = String(reply || "").replace(/^```[a-z]*\n?|\n?```\s*$/g, "").trim();
    const m = /^[ \t>*_#-]*subject[*_]*\s*:[ \t]*[*_]*[ \t]*(.+)$/im.exec(t);
    if (!m) return { subject: "", body: t };
    const subject = m[1].replace(/[*_]+$/g, "").trim();
    let body = t.slice(m.index + m[0].length).replace(/^\s*\n/, "").trim();
    body = body.replace(/^[ \t>*_#-]*(?:body)[*_]*\s*:\s*/i, "").replace(/\*\*(.+?)\*\*/g, "$1");
    return { subject, body };
  }
  function mailtoLink(to, subject, body) {
    const q = [];
    if (subject) q.push("subject=" + encodeURIComponent(subject));
    if (body) q.push("body=" + encodeURIComponent(body.replace(/\r?\n/g, "\r\n")));
    return "mailto:" + (to || []).map(encodeURIComponent).join(",") + (q.length ? "?" + q.join("&") : "");
  }
  function gmailLink(to, subject, body) {
    return "https://mail.google.com/mail/?view=cm&fs=1" + (to && to.length ? "&to=" + encodeURIComponent(to.join(",")) : "") +
      (subject ? "&su=" + encodeURIComponent(subject) : "") + (body ? "&body=" + encodeURIComponent(body) : "");
  }

  /* Image skill: turns a short request ("a cat") into a prompt an image model draws well,
     and reads the shape and size the user wants. Rules only, so it works with every model,
     offline included; KC also asks a chat model to write a richer prompt when one answers. */
  const IMG_LEAD = /^\s*(?:please\s+|kc,?\s+)?(?:can you\s+|could you\s+)?(?:create|make|generate|draw|design|paint|render|give me|show me)\s+(?:me\s+)?(?:an?\s+|the\s+|some\s+)?(?:(?:4k|8k|hd|high[- ]?res|realistic|photo-?realistic|beautiful|nice|cool)\s+)*(?:image|picture|photo(?:graph)?|pic|illustration|drawing|artwork|art|wallpaper|poster|logo|icon)s?\s+(?:of|showing|with|for|about)\s+/i;
  const IMG_ART = /\b(logo|icon|illustration|cartoon|anime|manga|painting|watercolou?r|oil paint|sketch|drawing|3d|render|pixel art|vector|flat design|comic|clip ?art|minimalist|line art|sticker|emoji|mascot|infographic|poster)\b/i;
  function imagePlan(raw) {
    const said = String(raw || "").trim();
    const low = said.toLowerCase();
    const subject = said.replace(IMG_LEAD, "").replace(/\s+/g, " ").replace(/[.\s]+$/, "") || said;
    const shape = /\b(portrait|vertical|story|stories|reel|reels|tiktok|shorts|phone wallpaper|mobile wallpaper|poster|9:16|4:5|2:3|3:4)\b/i.test(low) ? "portrait"
      : /\b(landscape|wide|widescreen|banner|cover|header|thumbnail|youtube|desktop wallpaper|wallpaper|panorama|panoramic|16:9|3:2|21:9)\b/i.test(low) ? "landscape" : "square";
    const hi = /\b(4k|8k|uhd|ultra[- ]?hd|high[- ]?res(olution)?|hi[- ]?res|print|full[- ]?hd|1080p|2k)\b/i.test(low);
    const asked8k = /\b8k\b/i.test(low);
    const logo = /\b(logo|icon|mascot|sticker|emoji)\b/i.test(low);
    const style = logo ? "logo" : IMG_ART.test(low) ? "art" : "photo";
    const wantsText = /["“”'‘’«»].+["“”'‘’«»]|\b(that says|saying|with (?:the )?(?:text|words|title|name)|written|caption|headline)\b/i.test(said);
    const look = style === "photo"
      ? "Professional photograph, photorealistic, natural light, accurate colours, sharp focus, fine detail and realistic textures, balanced composition, shot on a full-frame camera with a prime lens, shallow depth of field."
      : style === "logo"
        ? "Clean professional design, simple bold shapes, centred on a plain background, crisp vector edges, balanced spacing, works at small sizes."
        : "High quality, clean composition, rich detail, crisp edges, harmonious colours, professional finish.";
    const prompt = (subject + ". " + look + (wantsText ? " Spell any text exactly as written." : " No text, letters or watermark.")).slice(0, 900);
    return { subject, prompt, shape, hi, asked8k, style };
  }
  const IMAGE_SKILL = "You write prompts for image models. Turn the user's request into ONE detailed prompt in English. Keep their subject, their style and any words they want shown, exactly. Add what a top photographer or designer would decide: subject details, setting, composition and camera angle, lighting, colour palette, mood, and the medium (for photos: camera and lens; otherwise the art style they asked for, or the best one for the job). No text in the image unless they asked for it. Under 90 words. Reply with the prompt only, no quotes, no preamble.";

  const api = { pdf, pdfImages, zip, csv, xlsx, docx, rowsFrom, intent, blocks, wrap, widthOf, crc32, topicOf, pdfWouldLose, isRtl, emailOf, emailParts, mailtoLink, gmailLink, imagePlan, IMAGE_SKILL };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.KCTools = api;
})(typeof window !== "undefined" ? window : globalThis);
