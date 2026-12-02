/* Device-linking tests. Two halves:

   1. The pairing codec, in Node. It is pure, so it can be checked without a
      browser, and it is the part a person actually handles — a damaged or
      mistyped code has to produce a sentence, not a stack trace.

   2. A real link, in a real browser, between two pages. Mocking WebRTC would
      only prove the mock works; this opens two pages, moves a pairing code
      between them the way a person would, and then sends text and a file.

   Run with: node .github/devices-test.cjs
   Needs playwright. Serves the repository itself, so no server need be running.
*/
const assert = require("assert");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const PORT = 8787;
let pass = 0, fail = 0;
const ok = (cond, label) => { if (cond) { pass++; } else { fail++; console.log("FAIL  " + label); } };

/* ---------- 1. the codec, with just enough browser shimmed ---------- */

function loadEngine() {
  const store = new Map();
  global.localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  /* Node 21+ ships a read-only navigator of its own, so it has to be replaced. */
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1" },
    configurable: true, writable: true
  });
  global.CustomEvent = class { constructor(t, o) { this.type = t; Object.assign(this, o); } };
  global.window = { dispatchEvent() {}, CustomEvent: global.CustomEvent };
  /* RTCPeerConnection is deliberately absent: loading must not throw without it. */
  delete require.cache[require.resolve("../devices.js")];
  require("../devices.js");
  return global.window.KeyChatDevices;
}

/* A data-channel SDP of the shape browsers actually emit. */
const SDP = [
  "v=0", "o=- 4611731400430051336 2 IN IP4 127.0.0.1", "s=-", "t=0 0",
  "a=group:BUNDLE 0", "a=extmap-allow-mixed", "a=msid-semantic: WMS",
  "m=application 54321 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 192.168.1.42",
  "a=candidate:1 1 udp 2113937151 192.168.1.42 54321 typ host generation 0",
  "a=ice-ufrag:4ZcD", "a=ice-pwd:2/1muCWoOi3uLifh0NuRHlpw", "a=ice-options:trickle",
  "a=fingerprint:sha-256 7B:8A:3C:1D:4E:5F:60:71:82:93:A4:B5:C6:D7:E8:F9:0A:1B:2C:3D:4E:5F:60:71:82:93:A4:B5:C6:D7:E8:F9",
  "a=setup:actpass", "a=mid:0", "a=sctp-port:5000", "a=max-message-size:262144", ""
].join("\r\n");

async function codecTests() {
  const D = loadEngine();
  ok(!!D, "devices.js loads with no WebRTC implementation present");
  ok(D.supported === false, "it reports linking unsupported rather than throwing");
  ok(D.self.id && D.self.name === "iPhone · Safari", "the device names itself from the user agent: " + D.self.name);
  ok(Array.isArray(D.list()) && D.list().length === 0, "a fresh install has no linked devices");

  const code = await D._codec.packCode("o", SDP);
  ok(/^KC1o[rdp]\./.test(code), "an invitation code is labelled KC1o with an encoding flag");
  ok(code.length < SDP.length, `the code is shorter than the SDP inside it (${code.length} < ${SDP.length})`);
  ok(!/\s/.test(code), "the code holds no whitespace, so copy and paste cannot break it");

  const back = await D._codec.unpackCode(code);
  ok(back.kind === "offer", "an invitation decodes as an invitation");
  ok(back.sdp === SDP, "the SDP survives the round trip byte for byte");

  const answer = await D._codec.packCode("a", SDP);
  ok((await D._codec.unpackCode(answer)).kind === "answer", "a reply decodes as a reply");
  ok(code !== answer, "an invitation and a reply are distinguishable");

  const wrapped = code.slice(0, 20) + "\n   " + code.slice(20);
  ok((await D._codec.unpackCode(wrapped)).sdp === SDP, "a code wrapped across lines by email still decodes");

  /* Every wrong input a person can supply must come back as a sentence. */
  for (const [bad, label] of [
    ["", "an empty box"],
    ["hello", "something that is not a code"],
    ["KC1or.!!!not-base64!!!", "a damaged payload"],
    ["KC1xr.AAAA", "a code with an unknown kind"]
  ]) {
    let msg = null;
    try { await D._codec.unpackCode(bad); } catch (e) { msg = e.message; }
    ok(msg && msg.length > 20 && !/undefined|\[object/.test(msg), label + " explains itself: " + msg);
  }
  let msg = null;
  try { await D._codec.unpackCode(await D._codec.packCode("o", "not an sdp")); } catch (e) { msg = e.message; }
  ok(msg && /connection offer/.test(msg), "a well-formed code with no SDP inside is refused");

  /* The six characters a person compares across two screens. */
  const print = D._codec.shortPrint(SDP);
  ok(/^[0-9ACDEFGHJKLMNPQRTUVWXY]{3}-[0-9ACDEFGHJKLMNPQRTUVWXY]{3}$/.test(print), "the safety code is six readable characters: " + print);
  ok(!/[BIOSZ]/.test(print.replace("-", "")), "it avoids B, I, O, S and Z, which are misread across two screens");
  ok(D._codec.shortPrint(SDP) === print, "the same fingerprint always gives the same safety code");
  ok(D._codec.shortPrint(SDP.replace("7B:8A", "AA:BB")) !== print, "a different fingerprint gives a different safety code");
  ok(D._codec.shortPrint("no fingerprint") === "", "an SDP with no fingerprint yields no safety code");
}

/* ---------- 2. a real link between two real pages ---------- */

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end("not found");
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(fs.readFileSync(file));
  });
  return new Promise(r => server.listen(PORT, () => r(server)));
}

const HARNESS = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>t</title></head><body>
<script src="/devices.js"></script>
<script>window.__ev=[];window.KeyChatDevices.on(e=>window.__ev.push(e));</script>
</body></html>`;

async function liveTests() {
  let chromium;
  try { ({ chromium } = require("playwright")); }
  catch (_) { console.log("SKIP  live link tests: playwright is not installed"); return; }

  const server = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    const A = await ctx.newPage(), B = await ctx.newPage();
    const errs = [];
    for (const [p, n] of [[A, "A"], [B, "B"]]) {
      p.on("pageerror", e => errs.push(n + ": " + e.message));
      await p.route("**/harness", r => r.fulfill({ contentType: "text/html", body: HARNESS }));
      await p.goto(`http://localhost:${PORT}/harness`);
    }

    ok(await A.evaluate(() => window.KeyChatDevices.supported), "the browser under test provides WebRTC");

    const inv = await A.evaluate(async () => {
      const o = await window.KeyChatDevices.offer();
      window.__pair = o.pairId;
      return { code: o.code, print: o.print };
    });
    ok(inv.code.startsWith("KC1o"), "device A produced an invitation");

    const rep = await B.evaluate(async code => {
      const r = await window.KeyChatDevices.accept(code);
      window.__peer = r.id;
      return { code: r.code, print: r.print };
    }, inv.code);
    ok(rep.code.startsWith("KC1a"), "device B produced a reply");
    ok(rep.print === inv.print, "both devices show the same safety code: " + inv.print);

    await A.evaluate(async code => {
      const r = await window.KeyChatDevices.complete(window.__pair, code);
      window.__peer = r.id;
    }, rep.code);

    const connected = p => p.waitForFunction(
      () => window.KeyChatDevices.list().some(d => d.state === "connected"), null, { timeout: 20000 }
    ).then(() => true).catch(() => false);
    const [ca, cb] = await Promise.all([connected(A), connected(B)]);
    ok(ca && cb, "a real peer-to-peer link formed with no STUN, TURN or signalling server");

    ok(await A.evaluate(() => window.KeyChatDevices.list()[0].name !== "New device"),
      "each device learned the other's name over the link");

    ok(await A.evaluate(() => Object.values(window.KeyChatDevices.list()[0].grants).every(v => v === false)),
      "a newly linked device is granted nothing at all");

    let refusedLocally = null;
    try { await A.evaluate(() => window.KeyChatDevices.sendText(window.__peer, "hi")); }
    catch (e) { refusedLocally = e.message; }
    ok(refusedLocally && /turned off/.test(refusedLocally), "sending before granting is refused by the sender");

    /* Grant on both sides, then send. */
    for (const p of [A, B]) await p.evaluate(() => window.KeyChatDevices.grant(window.__peer, "clipboard", true));
    await A.evaluate(() => window.KeyChatDevices.sendText(window.__peer, "hello from A"));
    const text = await B.waitForFunction(
      () => window.__ev.find(e => e.type === "text")?.text, null, { timeout: 10000 }
    ).then(h => h.jsonValue()).catch(() => null);
    ok(text === "hello from A", "text crossed the link");

    /* The receiver's own settings decide, not the sender's. */
    await A.evaluate(() => window.KeyChatDevices.grant(window.__peer, "chats", true));
    await A.evaluate(() => window.KeyChatDevices.sendChat(window.__peer, { id: "x", title: "secret" }));
    const refused = await A.waitForFunction(
      () => window.__ev.some(e => e.type === "refused" && e.kind === "chats") || null, null, { timeout: 10000 }
    ).then(() => true).catch(() => false);
    ok(refused, "the receiver refuses a kind it never granted, even when the sender allows it");
    ok(!(await B.evaluate(() => window.__ev.some(e => e.type === "chat"))), "the refused chat never reached the receiving app");

    /* A file large enough to span many chunks. */
    for (const p of [A, B]) await p.evaluate(() => window.KeyChatDevices.grant(window.__peer, "files", true));
    await A.evaluate(async () => {
      const big = new Uint8Array(200 * 1024);
      for (let i = 0; i < big.length; i++) big[i] = i % 251;
      await window.KeyChatDevices.sendFile(window.__peer, new File([big], "report.bin"));
    });
    const got = await B.waitForFunction(
      () => { const e = window.__ev.find(x => x.type === "file"); return e ? { name: e.name, size: e.size } : null; },
      null, { timeout: 30000 }
    ).then(h => h.jsonValue()).catch(() => null);
    ok(got && got.name === "report.bin" && got.size === 200 * 1024, "a 200 KB file arrived whole");
    ok(await B.evaluate(async () => {
      const e = window.__ev.find(x => x.type === "file");
      const b = new Uint8Array(await e.blob.arrayBuffer());
      for (let i = 0; i < b.length; i++) if (b[i] !== i % 251) return false;
      return true;
    }), "every byte of the reassembled file is correct");

    ok(await A.evaluate(() => window.__ev.filter(e => e.type === "progress" && e.direction === "out").length) > 5,
      "progress was reported while the file was going out");

    await A.evaluate(() => window.KeyChatDevices.forget(window.__peer));
    ok(await A.evaluate(() => window.KeyChatDevices.list().length) === 0, "forgetting a device removes it and drops the link");

    ok(errs.length === 0, "no uncaught page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
  } finally {
    await browser.close();
    server.close();
  }
}

/* ---------- 3. the feature is wired into the app ---------- */

function wiringTests() {
  const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
  const index = read("index.html"), sw = read("sw.js"), two = read("two-sections.js"), centres = read("centres.js");

  ok(/<script src="devices\.js/.test(index) && /<script src="devices-ui\.js/.test(index), "index.html loads the devices engine and surface");
  ok(index.indexOf('devices.js') < index.indexOf('devices-ui.js'), "the engine loads before the surface that uses it");
  ok(/<link rel="stylesheet" href="devices\.css/.test(index), "index.html loads the devices stylesheet");
  for (const f of ["devices.js", "devices-ui.js", "devices.css"]) {
    ok(sw.includes(`"${f}"`), `the service worker precaches ${f} so Devices works offline`);
  }
  ok(/"Devices",\s*\(\)=>\{\s*window\.KeyChatDevicesUI/.test(two), "a Devices row is listed in Settings");
  ok(/KeyChatDevicesUI/.test(centres) && /same Wi-Fi/.test(centres), "Centres lists Devices and states the same-Wi-Fi limit");

  const engine = read("devices.js");
  ok(/iceServers:\s*\[\]/.test(engine), "no STUN or TURN server is configured, so pairing contacts nothing external");
  ok(!/stun:|turn:/.test(engine), "no STUN or TURN address appears anywhere in the engine");
  ok(/emptyGrants=\(\)=>\(\{clipboard:false,chats:false,files:false,keys:false\}\)/.test(engine), "every permission defaults to off");

  /* Names, file names and text all arrive from the other device, so none of
     them may reach innerHTML. Joining string literals across lines is fine;
     joining in a variable is not. Literals are stripped first, so what remains
     in an assignment should be nothing but whitespace and plus signs. */
  const ui = read("devices-ui.js");
  const noStrings = ui
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");
  const dynamic = [];
  const re = /innerHTML\s*=\s*([^;]*);/g;
  let m;
  while ((m = re.exec(noStrings))) {
    const rhs = m[1].replace(/''|""|``/g, "").replace(/[\s+]/g, "");
    if (rhs) dynamic.push(rhs.slice(0, 40));
  }
  ok(dynamic.length === 0, "no value is concatenated into innerHTML" + (dynamic.length ? ": " + dynamic.join(", ") : ""));
}

(async () => {
  await codecTests();
  wiringTests();
  await liveTests();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("HARNESS ERROR", e); process.exit(1); });
