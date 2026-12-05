/* KC customers: a tiny server that runs inside the owner's own Google account.

   What it is: a Google Apps Script web app bound to a Google Sheet in the owner's Drive.
   No other company, no cost. The sheet IS the customer database.

   What it does:
   - Sign-in: checks a "Sign in with Google" token, or a 6-digit code sent by email.
   - Keeps one row per customer: email, name, country, language, time zone,
     signed up, last active, plan, Pro until, sign-in method.
   - Gives the owner (and only the owner) the customer list and a PDF of it.
   - Emails the owner a PDF of all customers every morning.
   - Deletes a customer's row when they delete their account.

   Setup, once (the KC repo has the full steps in docs/customers-setup.md):
   1. Create a Google Sheet, then Extensions > Apps Script, paste this file.
   2. Project Settings > Script properties: OWNER_EMAIL, GOOGLE_CLIENT_ID.
   3. Run setup() once and allow the permissions it asks for.
   4. Deploy > New deployment > Web app: Execute as Me, Who has access: Anyone.
      Give the web app URL to KC.

   Limits worth knowing: a normal Gmail account can send 100 emails a day from
   Apps Script, so email codes are capped; Google sign-in has no such cap. */

const SHEET = 'Customers';
const HEAD = ['Email', 'Name', 'Country', 'Language', 'Time zone', 'Signed up', 'Last active',
              'Plan', 'Pro until', 'Sign-in', 'Status'];
const SESSION_DAYS = 90;

function prop(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }

function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold'); }
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'dailyReport') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyReport').timeBased().everyDays(1).atHour(8).create();
  return 'KC customers is set up. Now deploy it as a web app.';
}

/* ---------- web app ---------- */
function doGet() { return out({ ok: true, service: 'kc-customers' }); }

function doPost(e) {
  let r;
  try {
    const q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = ACTIONS[q.action];
    r = fn ? fn(q) : { ok: false, error: 'Unknown action' };
  } catch (err) {
    r = { ok: false, error: String(err && err.message || err) };
  }
  return out(r);
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const ACTIONS = {
  google: q => {
    const id = verifyGoogle(q.idToken);
    return signedIn(id.email, id.name, 'Google', q);
  },
  sendCode: q => {
    const email = cleanEmail(q.email);
    const cache = CacheService.getScriptCache();
    if (cache.get('wait:' + email)) return { ok: false, error: 'Wait a minute before asking for another code.' };
    const n = Number(cache.get('count:' + email) || 0);
    if (n >= 5) return { ok: false, error: 'Too many codes today. Try again tomorrow or use Google sign-in.' };
    if (MailApp.getRemainingDailyQuota() < 5) return { ok: false, error: 'Email codes are busy today. Please use Google sign-in.' };
    const code = String(Math.floor(100000 + Math.random() * 900000));
    cache.put('code:' + email, code, 600);
    cache.put('wait:' + email, '1', 60);
    cache.put('count:' + email, String(n + 1), 21600);
    MailApp.sendEmail({ to: email, subject: 'Your KC sign-in code: ' + code,
      body: 'Your KC sign-in code is ' + code + '\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.\n\nKC' });
    return { ok: true };
  },
  verifyCode: q => {
    const email = cleanEmail(q.email);
    const cache = CacheService.getScriptCache();
    const tries = Number(cache.get('tries:' + email) || 0);
    if (tries >= 5) return { ok: false, error: 'Too many wrong codes. Ask for a new one.' };
    const want = cache.get('code:' + email);
    if (!want || String(q.code || '').trim() !== want) { cache.put('tries:' + email, String(tries + 1), 600); return { ok: false, error: 'That code is wrong or has expired.' }; }
    cache.remove('code:' + email); cache.remove('tries:' + email);
    return signedIn(email, String(q.name || '').slice(0, 80), 'Email code', q);
  },
  ping: q => {
    const email = session(q.session);
    upsert(email, { 'Last active': now(), 'Plan': plan(q), 'Pro until': String(q.until || '') });
    return { ok: true, owner: isOwner(email) };
  },
  list: q => {
    const email = session(q.session);
    if (!isOwner(email)) return { ok: false, error: 'Only the owner can see customers.' };
    const v = sheet().getDataRange().getDisplayValues();
    return { ok: true, head: v[0], rows: v.slice(1) };
  },
  pdf: q => {
    const email = session(q.session);
    if (!isOwner(email)) return { ok: false, error: 'Only the owner can download customers.' };
    return { ok: true, name: pdfName(), base64: Utilities.base64Encode(customersPdf().getBytes()) };
  },
  deleteAccount: q => {
    const email = session(q.session);
    const sh = sheet(), row = findRow(sh, email);
    if (row) sh.deleteRow(row);
    return { ok: true };
  }
};

/* ---------- sign-in ---------- */
function verifyGoogle(idToken) {
  if (!idToken) throw new Error('Missing Google token');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Google sign-in failed. Try again.');
  const t = JSON.parse(res.getContentText());
  if (t.aud !== prop('GOOGLE_CLIENT_ID')) throw new Error('Google sign-in is not set up for this app.');
  if (String(t.email_verified) !== 'true') throw new Error('That Google email is not verified.');
  return { email: cleanEmail(t.email), name: String(t.name || '').slice(0, 80) };
}
function signedIn(email, name, method, q) {
  const fields = { 'Name': name, 'Country': String(q.country || '').slice(0, 40), 'Language': String(q.lang || '').slice(0, 12),
    'Time zone': String(q.tz || '').slice(0, 40), 'Last active': now(), 'Sign-in': method, 'Status': 'Active',
    'Plan': plan(q), 'Pro until': String(q.until || '') };
  upsert(email, fields);
  return { ok: true, session: makeSession(email), email: email, name: name, owner: isOwner(email) };
}
function makeSession(email) {
  const body = Utilities.base64EncodeWebSafe(JSON.stringify({ e: email, x: Date.now() + SESSION_DAYS * 864e5 }));
  return body + '.' + sign(body);
}
function session(tok) {
  const parts = String(tok || '').split('.');
  if (parts.length !== 2 || sign(parts[0]) !== parts[1]) throw new Error('Please sign in again.');
  const p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
  if (!p.e || p.x < Date.now()) throw new Error('Please sign in again.');
  return p.e;
}
function sign(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, prop('SECRET'))).replace(/=+$/, '');
}
function isOwner(email) { return !!email && email === cleanEmail(prop('OWNER_EMAIL')); }
function cleanEmail(e) {
  e = String(e || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 120) throw new Error('Type a valid email.');
  return e;
}
function plan(q) { return q.plan === 'year' ? 'Pro yearly' : q.plan === 'month' ? 'Pro monthly' : q.plan === 'life' ? 'Pro lifetime' : 'Free'; }

/* ---------- sheet ---------- */
function sheet() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET); }
function now() { return Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd HH:mm') + ' UTC'; }
function findRow(sh, email) {
  const col = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
  for (let i = 1; i < col.length; i++) if (String(col[i][0]).toLowerCase() === email) return i + 1;
  return 0;
}
function upsert(email, fields) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet();
    let row = findRow(sh, email);
    if (!row) {
      const blank = HEAD.map(h => h === 'Email' ? email : h === 'Signed up' ? now() : '');
      sh.appendRow(blank); row = sh.getLastRow();
    }
    HEAD.forEach((h, i) => { if (fields[h] !== undefined && fields[h] !== '') sh.getRange(row, i + 1).setValue(fields[h]); });
  } finally { lock.releaseLock(); }
}

/* ---------- PDF and daily report ---------- */
function pdfName() { return 'KC customers ' + Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd') + '.pdf'; }
function customersPdf() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=pdf&portrait=false&size=A4' +
    '&fitw=true&gridlines=true&printtitle=false&sheetnames=false&fzr=true&gid=' + sheet().getSheetId();
  const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  return res.getBlob().setName(pdfName());
}
function dailyReport() {
  const owner = prop('OWNER_EMAIL'); if (!owner) return;
  const n = Math.max(sheet().getLastRow() - 1, 0);
  MailApp.sendEmail({ to: owner, subject: 'KC customers: ' + n + ' total', attachments: [customersPdf()],
    body: 'All KC customers are in the attached PDF (' + n + ' in total). The live list is in your Google Sheet.\n\nKC' });
}
