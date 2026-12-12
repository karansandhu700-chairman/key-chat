/* KC accounts: KC's own server on the owner's Cloudflare account.
   Same protocol as server/kc-customers.gs, so account.js works with either:
   POST a JSON text body {action, ...} and get {ok, ...} back.

   Bindings (set when deploying, never in this file):
     DB               D1 database "kc-accounts" (schema: server/cloudflare/schema.sql)
     SECRET           secret: signs session tokens
     OWNER_EMAIL      secret: the only account that may list customers and download the PDF
     GOOGLE_CLIENT_ID optional plain text: the OAuth web client ID, only if the Google button is wanted
     EMAIL            optional send_email binding (Cloudflare Email Service, Workers Paid) for 6-digit codes
     MAIL_FROM        optional plain text: sender address for codes, on a domain set up in Email Service
     STRIPE_SECRET    secret: Stripe API key (sk_live_… or sk_test_…) for Checkout
     STRIPE_WEBHOOK    secret: Stripe webhook signing secret (whsec_…)
     LIC_PRIVATE_KEY   secret: JWK of the ECDSA P-256 private key that signs licence codes
     ORIGINS          plain text: comma-separated sites allowed to call this server */

const SESSION_DAYS = 90;
const PW_ITER = 20000; /* kept modest so sign-in fits the free plan's CPU limit; the pepper and the lockout do the rest */
const enc = new TextEncoder();

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = String(env.ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : (allowed[0] || "*"), "Vary": "Origin",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
    const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method === "GET") return out({ ok: true, service: "kc-accounts", backupAI: !!env.AI });
    /* Stripe webhook: raw body, not JSON, verified by signature */
    const url = new URL(req.url);
    if (req.method === "POST" && url.pathname === "/stripe-webhook") {
      try { return await stripeWebhook(req, env, cors); }
      catch (e) { return out({ ok: false, error: String(e && e.message || e) }, 400); }
    }
    /* AI proxy: Pro users send AI requests through KC, we inject our API keys */
    if (req.method === "POST" && url.pathname === "/ai") {
      try { return await aiProxy(req, env, cors); }
      catch (e) { return out({ ok: false, error: String(e && e.message || e) }, 400); }
    }
    if (req.method !== "POST") return out({ ok: false, error: "Use POST" }, 405);
    if (allowed.length && origin && !allowed.includes(origin)) return out({ ok: false, error: "This site may not use KC accounts." }, 403);
    let q;
    try { q = JSON.parse(await req.text() || "{}"); } catch { return out({ ok: false, error: "Bad request" }, 400); }
    const fn = ACTIONS[q.action];
    if (!fn) return out({ ok: false, error: "Unknown action" }, 400);
    try { return out(await fn(q, env)); }
    catch (e) { return out({ ok: false, error: String(e && e.message || e) }); }
  }
};

const ACTIONS = {
  /* Email + password: each customer makes their own account. No Google, no email service needed. */
  async signup(q, env) {
    const email = cleanEmail(q.email), pw = String(q.password || "");
    checkPassword(pw, email);
    if (await env.DB.prepare("SELECT 1 FROM passwords WHERE email=?").bind(email).first()) throw new Error("That email already has a KC account. Sign in instead.");
    const code = recoveryCode(), salt = randHex(16);
    await env.DB.prepare("INSERT INTO passwords(email,salt,hash,rec_hash,fails,locked_until,created_at) VALUES(?,?,?,?,0,0,?)")
      .bind(email, salt, await pwHash(env, pw, salt), await sha("rec:" + email + ":" + normCode(code) + ":" + env.SECRET), Date.now()).run();
    const out = await signedIn(env, email, String(q.name || "").slice(0, 80), "Password", q);
    out.recovery = code;
    return out;
  },
  async login(q, env) {
    const email = cleanEmail(q.email), row = await env.DB.prepare("SELECT * FROM passwords WHERE email=?").bind(email).first();
    const wrong = "Wrong email or password.";
    if (!row) { await pwHash(env, String(q.password || ""), "00"); throw new Error(wrong); }
    if (row.locked_until > Date.now()) throw new Error("Too many wrong tries. Wait " + Math.ceil((row.locked_until - Date.now()) / 60000) + " min and try again.");
    if (await pwHash(env, String(q.password || ""), row.salt) !== row.hash) {
      const f = row.fails + 1;
      await env.DB.prepare("UPDATE passwords SET fails=?, locked_until=? WHERE email=?").bind(f >= 5 ? 0 : f, f >= 5 ? Date.now() + 15 * 60e3 : 0, email).run();
      throw new Error(wrong);
    }
    if (row.fails) await env.DB.prepare("UPDATE passwords SET fails=0 WHERE email=?").bind(email).run();
    return signedIn(env, email, String(q.name || "").slice(0, 80), "Password", q);
  },
  /* Forgot password: the recovery code shown once at sign-up sets a new password and gives a new code. */
  async resetPassword(q, env) {
    const email = cleanEmail(q.email), row = await env.DB.prepare("SELECT * FROM passwords WHERE email=?").bind(email).first();
    const wrong = "That email and recovery code don't match.";
    if (!row) throw new Error(wrong);
    if (row.locked_until > Date.now()) throw new Error("Too many wrong tries. Wait " + Math.ceil((row.locked_until - Date.now()) / 60000) + " min and try again.");
    if (await sha("rec:" + email + ":" + normCode(q.code) + ":" + env.SECRET) !== row.rec_hash) {
      const f = row.fails + 1;
      await env.DB.prepare("UPDATE passwords SET fails=?, locked_until=? WHERE email=?").bind(f >= 5 ? 0 : f, f >= 5 ? Date.now() + 15 * 60e3 : 0, email).run();
      throw new Error(wrong);
    }
    const pw = String(q.password || ""); checkPassword(pw, email);
    const code = recoveryCode(), salt = randHex(16);
    await env.DB.prepare("UPDATE passwords SET salt=?, hash=?, rec_hash=?, fails=0, locked_until=0 WHERE email=?")
      .bind(salt, await pwHash(env, pw, salt), await sha("rec:" + email + ":" + normCode(code) + ":" + env.SECRET), email).run();
    const out = await signedIn(env, email, "", "Password", q);
    out.recovery = code;
    return out;
  },
  async changePassword(q, env) {
    const u = await session(env, q.session), row = await env.DB.prepare("SELECT * FROM passwords WHERE email=?").bind(u.email).first();
    if (row && await pwHash(env, String(q.old || ""), row.salt) !== row.hash) throw new Error("Your current password is wrong.");
    const pw = String(q.password || ""); checkPassword(pw, u.email);
    const salt = randHex(16), h = await pwHash(env, pw, salt);
    if (row) await env.DB.prepare("UPDATE passwords SET salt=?, hash=?, fails=0 WHERE email=?").bind(salt, h, u.email).run();
    else await env.DB.prepare("INSERT INTO passwords(email,salt,hash,rec_hash,fails,locked_until,created_at) VALUES(?,?,?,'',0,0,?)").bind(u.email, salt, h, Date.now()).run();
    return { ok: true };
  },
  async google(q, env) {
    if (!q.idToken) throw new Error("Missing Google token");
    const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(q.idToken));
    if (!r.ok) throw new Error("Google sign-in failed. Try again.");
    const t = await r.json();
    if (t.aud !== env.GOOGLE_CLIENT_ID) throw new Error("Google sign-in is not set up for this app.");
    if (String(t.email_verified) !== "true") throw new Error("That Google email is not verified.");
    if (Number(t.exp || 0) * 1000 < Date.now()) throw new Error("Google sign-in expired. Try again.");
    return signedIn(env, cleanEmail(t.email), String(t.name || "").slice(0, 80), "Google", q);
  },
  async sendCode(q, env) {
    const email = cleanEmail(q.email);
    if (!env.EMAIL || !env.MAIL_FROM) throw new Error("Email codes are not switched on. Please use Google sign-in.");
    const now = Date.now(), row = await env.DB.prepare("SELECT * FROM codes WHERE email=?").bind(email).first();
    let count = 0, windowStart = now;
    if (row) {
      if (now - row.window_start < 6 * 3600e3) { count = row.sent_count; windowStart = row.window_start; }
      if (row.expires - 540e3 > now) throw new Error("Wait a minute before asking for another code.");
    }
    if (count >= 5) throw new Error("Too many codes. Try again later or use Google sign-in.");
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    await env.DB.prepare("INSERT INTO codes(email,code_hash,expires,tries,sent_count,window_start) VALUES(?,?,?,0,?,?) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, expires=excluded.expires, tries=0, sent_count=excluded.sent_count, window_start=excluded.window_start")
      .bind(email, await sha(email + ":" + code + ":" + env.SECRET), now + 600e3, count + 1, windowStart).run();
    await env.EMAIL.send({ from: env.MAIL_FROM, to: email, subject: "Your KC sign-in code: " + code,
      text: "Your KC sign-in code is " + code + "\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.\n\nKC" });
    return { ok: true };
  },
  async verifyCode(q, env) {
    const email = cleanEmail(q.email), row = await env.DB.prepare("SELECT * FROM codes WHERE email=?").bind(email).first();
    if (!row || row.expires < Date.now()) throw new Error("That code is wrong or has expired.");
    if (row.tries >= 5) throw new Error("Too many wrong codes. Ask for a new one.");
    if (await sha(email + ":" + String(q.code || "").trim() + ":" + env.SECRET) !== row.code_hash) {
      await env.DB.prepare("UPDATE codes SET tries=tries+1 WHERE email=?").bind(email).run();
      throw new Error("That code is wrong or has expired.");
    }
    await env.DB.prepare("UPDATE codes SET expires=0 WHERE email=?").bind(email).run();
    return signedIn(env, email, String(q.name || "").slice(0, 80), "Email code", q);
  },
  async ping(q, env) {
    const u = await session(env, q.session);
    await env.DB.prepare("UPDATE users SET last_active=?, plan=?, pro_until=? WHERE id=?").bind(now(), plan(q), String(q.until || ""), u.id).run();
    return { ok: true, owner: isOwner(env, u.email) };
  },
  async list(q, env) {
    const u = await session(env, q.session);
    if (!isOwner(env, u.email)) throw new Error("Only the owner can see customers.");
    const { results } = await env.DB.prepare("SELECT email,name,country,lang,tz,created_at,last_active,plan,pro_until,signin,status FROM users ORDER BY created_at DESC").all();
    return { ok: true, head: HEAD, rows: results.map(rowOf) };
  },
  async pdf(q, env) {
    const u = await session(env, q.session);
    if (!isOwner(env, u.email)) throw new Error("Only the owner can download customers.");
    const { results } = await env.DB.prepare("SELECT email,name,country,lang,tz,created_at,last_active,plan,pro_until,signin,status FROM users ORDER BY created_at DESC").all();
    const name = "KC customers " + now().slice(0, 10) + ".pdf";
    return { ok: true, name, base64: b64(customersPdf(results.map(rowOf))) };
  },
  async deleteAccount(q, env) {
    const u = await session(env, q.session);
    await env.DB.batch([env.DB.prepare("DELETE FROM sync WHERE user_id=?").bind(u.id), env.DB.prepare("DELETE FROM users WHERE id=?").bind(u.id), env.DB.prepare("DELETE FROM passwords WHERE email=?").bind(u.email)]);
    return { ok: true };
  },
  /* Same account on phone, tablet and website: small named blobs (settings, resume, agents). Chats are not synced. */
  async syncPut(q, env) {
    const u = await session(env, q.session), k = String(q.k || "");
    if (!/^[a-z0-9-]{1,40}$/.test(k)) throw new Error("Bad key");
    const v = String(q.v || ""); if (v.length > 200000) throw new Error("Too big to sync");
    const t = Date.now();
    await env.DB.prepare("INSERT INTO sync(user_id,k,v,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,k) DO UPDATE SET v=excluded.v, updated_at=excluded.updated_at").bind(u.id, k, v, t).run();
    return { ok: true, updated_at: t };
  },
  async syncGet(q, env) {
    const u = await session(env, q.session);
    const { results } = await env.DB.prepare("SELECT k,v,updated_at FROM sync WHERE user_id=?").bind(u.id).all();
    return { ok: true, items: results };
  },
  /* Stripe Checkout: creates a session, returns a URL the app opens in a new tab. */
  async checkout(q, env) {
    if (!env.STRIPE_SECRET) throw new Error("Payments are not set up yet.");
    const u = await session(env, q.session);
    const plan = q.plan === "year" ? "year" : "month";
    const prices = { month: { usd: 500, inr: 29900, eur: 500, gbp: 400, aed: 1900 },
                     year:  { usd: 4900, inr: 299900, eur: 4900, gbp: 3900, aed: 17900 } };
    const cur = (q.cur || "usd").toLowerCase();
    const amount = (prices[plan] || prices.month)[cur] || prices[plan].usd;
    const currency = ["usd","inr","eur","gbp","aed"].includes(cur) ? cur : "usd";
    const origin = String(q.origin || "https://kc-app.pages.dev");
    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", origin + "/?paid=1");
    params.set("cancel_url", origin + "/?paid=0");
    params.set("line_items[0][price_data][currency]", currency);
    params.set("line_items[0][price_data][unit_amount]", String(amount));
    params.set("line_items[0][price_data][product_data][name]", "KC Pro " + (plan === "year" ? "Yearly" : "Monthly"));
    params.set("line_items[0][quantity]", "1");
    params.set("customer_email", u.email);
    params.set("metadata[email]", u.email);
    params.set("metadata[plan]", plan);
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST", body: params.toString(),
      headers: { "Authorization": "Basic " + btoa(env.STRIPE_SECRET + ":"), "Content-Type": "application/x-www-form-urlencoded" }
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message || "Stripe error");
    return { ok: true, url: j.url };
  },
  /* Poll: after payment, the app checks if a licence code is ready. */
  async getLicence(q, env) {
    const u = await session(env, q.session);
    const row = await env.DB.prepare("SELECT code,plan,created_at FROM licences WHERE email=? ORDER BY created_at DESC LIMIT 1").bind(u.email).first();
    if (!row) return { ok: true, code: null };
    return { ok: true, code: row.code, plan: row.plan, created_at: row.created_at };
  }
};

const HEAD = ["Email", "Name", "Country", "Language", "Time zone", "Signed up", "Last active", "Plan", "Pro until", "Sign-in", "Status"];
const rowOf = r => [r.email, r.name || "", r.country || "", r.lang || "", r.tz || "", r.created_at, r.last_active, r.plan || "Free", r.pro_until || "", r.signin || "", r.status || "Active"];

async function signedIn(env, email, name, method, q) {
  const t = now(), id = await sha("user:" + email);
  await env.DB.prepare(`INSERT INTO users(id,email,name,country,lang,tz,plan,pro_until,signin,created_at,last_active,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'Active')
    ON CONFLICT(email) DO UPDATE SET name=COALESCE(NULLIF(excluded.name,''),users.name), country=COALESCE(NULLIF(excluded.country,''),users.country),
    lang=COALESCE(NULLIF(excluded.lang,''),users.lang), tz=COALESCE(NULLIF(excluded.tz,''),users.tz), plan=excluded.plan, pro_until=excluded.pro_until,
    signin=excluded.signin, last_active=excluded.last_active, status='Active'`)
    .bind(id, email, name, String(q.country || "").slice(0, 40), String(q.lang || "").slice(0, 12), String(q.tz || "").slice(0, 40), plan(q), String(q.until || ""), method, t, t).run();
  return { ok: true, session: await makeSession(env, id, email), email, name, owner: isOwner(env, email) };
}
async function makeSession(env, id, email) {
  const body = b64url(enc.encode(JSON.stringify({ i: id, e: email, x: Date.now() + SESSION_DAYS * 864e5 })));
  return body + "." + await hmac(env.SECRET, body);
}
async function session(env, tok) {
  const [body, sig] = String(tok || "").split(".");
  if (!body || !sig || sig !== await hmac(env.SECRET, body)) throw new Error("Please sign in again.");
  const p = JSON.parse(new TextDecoder().decode(unb64url(body)));
  if (!p.e || p.x < Date.now()) throw new Error("Please sign in again.");
  return { id: p.i, email: p.e };
}
const isOwner = (env, e) => !!e && e === String(env.OWNER_EMAIL || "").trim().toLowerCase();
function cleanEmail(e) {
  e = String(e || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 120) throw new Error("Type a valid email.");
  return e;
}
function checkPassword(pw, email) {
  if (pw.length < 8) throw new Error("Use at least 8 characters for your password.");
  if (pw.length > 200) throw new Error("That password is too long.");
  if (pw.toLowerCase() === email || /^(12345678|password|qwertyui|11111111)/i.test(pw)) throw new Error("That password is too easy to guess. Pick another.");
}
/* PBKDF2 with a per-user salt, keyed with the server SECRET as a pepper: a copied database alone can't be cracked. */
async function pwHash(env, pw, saltHex) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const salt = enc.encode(saltHex + ":" + String(env.SECRET || ""));
  return b64url(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PW_ITER }, k, 256)));
}
const randHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
function recoveryCode() { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let c = ""; for (const x of crypto.getRandomValues(new Uint8Array(16))) c += A[x % 32]; return c.match(/.{4}/g).join("-"); }
const normCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const plan = q => q.plan === "year" ? "Pro yearly" : q.plan === "month" ? "Pro monthly" : q.plan === "life" ? "Pro lifetime" : "Free";
const now = () => new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";

async function hmac(secret, s) {
  const k = await crypto.subtle.importKey("raw", enc.encode(String(secret || "")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(s))));
}
async function sha(s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32); }
function b64url(u8) { let s = ""; u8.forEach(c => s += String.fromCharCode(c)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64url(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
function b64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); }

/* ---------- Stripe webhook: payment completed → auto-generate licence ---------- */
async function stripeWebhook(req, env, cors) {
  const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  if (!env.STRIPE_SECRET || !env.STRIPE_WEBHOOK) return out({ ok: false, error: "Not configured" }, 500);
  const body = await req.text();
  const sig = req.headers.get("Stripe-Signature") || "";
  const event = await verifyStripeSignature(body, sig, env.STRIPE_WEBHOOK);
  if (!event) return out({ ok: false, error: "Bad signature" }, 400);
  if (event.type === "checkout.session.completed") {
    const s = event.data.object;
    if (s.payment_status === "paid") {
      const email = cleanEmail(s.metadata?.email || s.customer_email || "");
      const plan = s.metadata?.plan === "year" ? "year" : "month";
      const code = await signLicence(env, email, plan);
      const t = Date.now();
      await env.DB.prepare("INSERT INTO licences(email,code,plan,stripe_session,created_at) VALUES(?,?,?,?,?)")
        .bind(email, code, plan, s.id, t).run();
      await env.DB.prepare("UPDATE users SET plan=?, pro_until=?, last_active=? WHERE email=?")
        .bind(plan === "year" ? "Pro yearly" : "Pro monthly", licExpiry(plan), now(), email).run();
    }
  }
  return out({ ok: true, received: true });
}
async function verifyStripeSignature(body, sigHeader, secret) {
  const parts = Object.fromEntries(sigHeader.split(",").map(p => { const [k, v] = p.split("="); return [k, v]; }));
  const t = parts.t, v1 = parts.v1;
  if (!t || !v1) return null;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return null;
  const payload = t + "." + body;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload)))].map(b => b.toString(16).padStart(2, "0")).join("");
  return sig === v1 ? JSON.parse(body) : null;
}
async function signLicence(env, email, plan) {
  if (!env.LIC_PRIVATE_KEY) throw new Error("Licence key not configured");
  const jwk = JSON.parse(env.LIC_PRIVATE_KEY);
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const days = plan === "year" ? 366 : 31;
  const expiry = new Date(Date.now() + days * 864e5);
  const payload = { n: email, t: "pro", d: new Date().toISOString().slice(0, 10), x: expiry.toISOString().slice(0, 10), p: plan === "year" ? "y" : "m" };
  const pl = b64url(enc.encode(JSON.stringify(payload)));
  const sig = b64url(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(pl))));
  return "KC-" + pl + "." + sig;
}
function licExpiry(plan) {
  const d = new Date(Date.now() + (plan === "year" ? 366 : 31) * 864e5);
  return d.toISOString().slice(0, 10);
}

/* ---------- AI Proxy: Pro users get API access through KC's keys ---------- */
const AI_PROVIDERS = {
  groq:    { base: "https://api.groq.com/openai/v1", envKey: "GROQ_KEY" },
  google:  { base: "https://generativelanguage.googleapis.com/v1beta/openai", envKey: "GOOGLE_KEY" },
  mistral: { base: "https://api.mistral.ai/v1", envKey: "MISTRAL_KEY" },
  openrouter: { base: "https://openrouter.ai/api/v1", envKey: "OPENROUTER_KEY" },
  cerebras: { base: "https://api.cerebras.ai/v1", envKey: "CEREBRAS_KEY" },
};
const AI_DAILY_LIMIT = 500; /* requests per user per day across all providers */
const KC_BACKUP_LIMIT = 20;  /* backup answers per signed-in user per day (the free Workers AI allowance is shared by everyone) */
const KC_BACKUP_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";

/* Workers AI streams {"response":"..."} lines; KC's app reads the OpenAI chat format. Convert, and pass through
   anything that is already in OpenAI format. */
function toOpenAIStream(src, model) {
  const dec = new TextDecoder(), enc2 = new TextEncoder(); let buf = "";
  const chunk = t => enc2.encode("data: " + JSON.stringify({ object: "chat.completion.chunk", model, choices: [{ index: 0, delta: { content: t } }] }) + "\n\n");
  return src.pipeThrough(new TransformStream({
    transform(c, ctl) {
      buf += dec.decode(c, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop();
      for (const ln of lines) {
        const l = ln.trim(); if (!l.startsWith("data:")) continue;
        const d = l.slice(5).trim(); if (!d) continue;
        if (d === "[DONE]") { ctl.enqueue(enc2.encode("data: [DONE]\n\n")); continue; }
        try { const j = JSON.parse(d); if (j.choices) ctl.enqueue(enc2.encode("data: " + d + "\n\n")); else if (typeof j.response === "string" && j.response) ctl.enqueue(chunk(j.response)); } catch (_) {}
      }
    },
    flush(ctl) { ctl.enqueue(enc2.encode("data: [DONE]\n\n")); }
  }));
}
async function kcBackup(q, env, u, day, out, corsHeaders) {
  if (!env.AI) return out({ ok: false, error: "KC's backup AI is not switched on yet." }, 503);
  const used = (await env.DB.prepare("SELECT requests FROM ai_usage WHERE email=? AND day=? AND provider='kc'").bind(u.email, day).first())?.requests || 0;
  if (used >= KC_BACKUP_LIMIT) return out({ ok: false, error: "KC's backup AI has answered " + KC_BACKUP_LIMIT + " times for you today. The free servers usually free up in a few minutes; try again soon." }, 429);
  /* text only, last 12 turns, capped size: keeps the shared free allowance going further */
  const msgs = (Array.isArray(q.body?.messages) ? q.body.messages : []).map(m => ({
    role: m.role === "assistant" || m.role === "system" ? m.role : "user",
    content: typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.filter(x => x && x.type === "text").map(x => x.text).join("\n") : ""
  })).filter(m => m.content).slice(-12).map(m => ({ ...m, content: m.content.slice(0, 12000) }));
  if (!msgs.length) return out({ ok: false, error: "Nothing to answer." }, 400);
  let res;
  try { res = await env.AI.run(KC_BACKUP_MODEL, { messages: msgs, stream: true, max_tokens: 1200 }); }
  catch (e) { return out({ ok: false, error: "KC's backup AI is busy too: " + String(e && e.message || e).slice(0, 120) }, 503); }
  await env.DB.prepare("INSERT INTO ai_usage(email,day,provider,requests,tokens_in,tokens_out) VALUES(?,?,'kc',1,0,0) ON CONFLICT(email,day,provider) DO UPDATE SET requests=requests+1").bind(u.email, day).run();
  return new Response(toOpenAIStream(res, KC_BACKUP_MODEL), { status: 200, headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
}

async function aiProxy(req, env, corsHeaders) {
  const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  let q;
  try { q = JSON.parse(await req.text()); } catch { return out({ ok: false, error: "Bad request" }, 400); }

  /* Auth: every caller must be signed in */
  if (!q.session) return out({ ok: false, error: "Sign in to use KC AI" }, 401);
  const u = await session(env, q.session);
  const day = new Date().toISOString().slice(0, 10);

  /* KC's own backup AI (Cloudflare Workers AI, free daily allowance): any signed-in user, small daily cap,
     used by the app only after every free shared model has failed. No outside key is involved. */
  if (q.provider === "kc" || q.provider === "cf") return await kcBackup(q, env, u, day, out, corsHeaders);

  const row = await env.DB.prepare("SELECT plan, pro_until FROM users WHERE email=?").bind(u.email).first();
  if (!row || !/pro/i.test(row.plan || "")) return out({ ok: false, error: "KC Pro needed. Upgrade in Plans to use KC AI models.", fix: "pro" }, 403);
  if (row.pro_until && row.pro_until < day) return out({ ok: false, error: "Your Pro has expired. Renew to keep using KC AI.", fix: "pro" }, 403);

  /* Rate limit: daily cap */
  const usage = await env.DB.prepare("SELECT SUM(requests) as total FROM ai_usage WHERE email=? AND day=?").bind(u.email, day).first();
  const used = usage?.total || 0;
  if (used >= AI_DAILY_LIMIT) return out({ ok: false, error: `Daily limit reached (${AI_DAILY_LIMIT} requests). Resets at midnight UTC.` }, 429);

  /* Provider: which AI to call */
  const provider = AI_PROVIDERS[q.provider];
  if (!provider) return out({ ok: false, error: "Unknown provider: " + q.provider }, 400);
  const apiKey = env[provider.envKey];
  if (!apiKey) return out({ ok: false, error: "This AI provider is not configured yet." }, 503);

  /* Forward the request */
  const path = q.path || "/chat/completions";
  const target = provider.base + path;
  const headers = { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey };
  if (q.provider === "openrouter") headers["X-Title"] = "KC";
  if (q.provider === "google") { headers["x-goog-api-key"] = apiKey; delete headers.Authorization; }
  const body = JSON.stringify(q.body || {});

  const resp = await fetch(target, { method: "POST", headers, body });

  /* Track usage */
  const tokIn = 0, tokOut = 0; /* actual token counts come from the response, but we track requests for now */
  await env.DB.prepare("INSERT INTO ai_usage(email,day,provider,requests,tokens_in,tokens_out) VALUES(?,?,?,1,0,0) ON CONFLICT(email,day,provider) DO UPDATE SET requests=requests+1")
    .bind(u.email, day, q.provider).run();

  /* Stream or return */
  if (q.body?.stream) {
    const outHeaders = { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" };
    return new Response(resp.body, { status: resp.status, headers: outHeaders });
  }
  const result = await resp.json();
  return new Response(JSON.stringify(result), { status: resp.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

/* A landscape A4 table of every customer, real text (Helvetica). */
function customersPdf(rows) {
  const PW = 841.89, PH = 595.28, M = 28, cols = [0, 1, 2, 3, 5, 6, 7, 8, 9], widths = [170, 95, 80, 50, 92, 92, 70, 70, 60];
  const head = cols.map(i => HEAD[i]);
  const esc = s => String(s).replace(/[^\x20-\x7e]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const fit = (s, w, size) => { s = String(s || ""); const max = Math.floor(w / (size * 0.5)); return s.length > max ? s.slice(0, max - 1) + "." : s; };
  const pages = []; let c = "", y = PH - M;
  const line = (cells, bold, size) => { let x = M; cells.forEach((v, i) => { c += `BT /${bold ? "F2" : "F1"} ${size} Tf ${x} ${y} Td (${esc(fit(v, widths[i] - 4, size))}) Tj ET\n`; x += widths[i]; }); };
  const start = () => { c = ""; y = PH - M;
    c += `BT /F2 14 Tf ${M} ${y} Td (KC customers: ${rows.length} total, ${esc(now())}) Tj ET\n`; y -= 22;
    line(head, true, 8); y -= 4; c += `0.6 w ${M} ${y} m ${PW - M} ${y} l S\n`; y -= 11; };
  start();
  for (const r of rows) { if (y < M) { pages.push(c); start(); } line(cols.map(i => r[i]), false, 7.5); y -= 11; }
  pages.push(c);
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", null, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids = [];
  for (const pc of pages) { objs.push(`<< /Length ${pc.length} >>\nstream\n${pc}endstream`); objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objs.length} 0 R >>`); kids.push(objs.length); }
  objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return enc.encode(out);
}
