// Run: node server/cloudflare/test.mjs  (Node 22+, uses node:sqlite as a stand-in for D1)
import { DatabaseSync } from 'node:sqlite'; import fs from 'fs';
const W=(await import(new URL('./worker.js',import.meta.url))).default;
const db=new DatabaseSync(':memory:'); db.exec(fs.readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const stmt=(sql)=>({_a:[],bind(...a){this._a=a;return this;},first(){return db.prepare(sql).get(...this._a)||null;},run(){db.prepare(sql).run(...this._a);return {success:true};},all(){return {results:db.prepare(sql).all(...this._a)};}});
const sent=[];
const env={DB:{prepare:stmt,batch:async(s)=>s.map(x=>x.run())},SECRET:'s3cret',OWNER_EMAIL:'owner@example.com',GOOGLE_CLIENT_ID:'cid.apps.googleusercontent.com',ORIGINS:'https://karansandhu700-chairman.github.io',
  EMAIL:{send:async m=>sent.push(m)},MAIL_FROM:'kc@example.org'};
globalThis.fetch=async(u)=>{const t=decodeURIComponent(u.split('id_token=')[1]); const [email,aud]=t.split('|'); return {ok:true,json:async()=>({email,aud,email_verified:'true',name:'Test '+email,exp:String(Math.floor(Date.now()/1000)+600)})};};
const call=async(o,origin='https://karansandhu700-chairman.github.io')=>{const r=await W.fetch(new Request('https://w/',{method:'POST',headers:{Origin:origin},body:JSON.stringify(o)}),env);return {cors:r.headers.get('access-control-allow-origin'),...(await r.json())};};
const ok=(c,l)=>console.log((c?'PASS ':'FAIL ')+l);
let r=await call({action:'google',idToken:'Ann@X.com|cid.apps.googleusercontent.com',country:'United Kingdom',lang:'en',tz:'Europe/London'}); ok(r.ok&&r.session&&r.email==='ann@x.com'&&!r.owner&&r.cors==='https://karansandhu700-chairman.github.io','google sign-in customer');
const ann=r.session;
r=await call({action:'google',idToken:'a@x.com|wrong'}); ok(!r.ok&&/not set up/.test(r.error),'rejects wrong client id');
r=await call({action:'list',session:ann}); ok(!r.ok&&/Only the owner/.test(r.error),'customer cannot list');
r=await call({action:'google',idToken:'owner@example.com|cid.apps.googleusercontent.com'}); const own=r.session; ok(r.owner,'owner recognised');
r=await call({action:'sendCode',email:'bo@y.com'}); ok(r.ok&&sent.length===1,'code emailed'); const code=/(\d{6})/.exec(sent[0].subject)[1];
r=await call({action:'sendCode',email:'bo@y.com'}); ok(!r.ok&&/Wait a minute/.test(r.error),'resend throttled');
r=await call({action:'verifyCode',email:'bo@y.com',code:'000000'}); ok(!r.ok,'wrong code refused');
r=await call({action:'verifyCode',email:'bo@y.com',code,name:'Bo',country:'India'}); ok(r.ok&&r.session,'right code signs in'); const bo=r.session;
r=await call({action:'verifyCode',email:'bo@y.com',code}); ok(!r.ok,'code cannot be reused');
r=await call({action:'ping',session:ann,plan:'month',until:'2027-01-06'}); ok(r.ok,'ping');
r=await call({action:'list',session:own}); ok(r.ok&&r.rows.length===3&&r.rows.find(x=>x[0]==='ann@x.com')[7]==='Pro monthly','owner list with plan');
r=await call({action:'pdf',session:own}); ok(r.ok&&atob(r.base64).startsWith('%PDF'),'owner pdf'); fs.writeFileSync('/tmp/kc-customers-test.pdf',Buffer.from(r.base64,'base64'));
r=await call({action:'syncPut',session:ann,k:'resume',v:'{"name":"Ann"}'}); ok(r.ok,'sync put');
r=await call({action:'syncGet',session:ann}); ok(r.ok&&r.items[0].v.includes('Ann'),'sync get same account');
r=await call({action:'syncGet',session:bo}); ok(r.ok&&r.items.length===0,'other account cannot see it');
r=await call({action:'ping',session:ann.slice(0,-2)+'xx'}); ok(!r.ok&&/sign in again/.test(r.error),'tampered session refused');
r=await call({action:'list',session:own},'https://evil.example'); ok(!r.ok,'other website refused');
r=await call({action:'deleteAccount',session:bo}); r=await call({action:'list',session:own}); ok(r.rows.length===2,'delete account removes row');
// ---- email + password accounts ----
r=await call({action:'signup',email:'Cara@Z.com',password:'short'}); ok(!r.ok&&/8 characters/.test(r.error),'short password refused');
r=await call({action:'signup',email:'cara@z.com',password:'password123'}); ok(!r.ok&&/easy/.test(r.error),'easy password refused');
r=await call({action:'signup',email:'Cara@Z.com',password:'Blue-river-77',name:'Cara',country:'Australia'}); ok(r.ok&&r.session&&r.email==='cara@z.com'&&/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(r.recovery),'signup gives session and recovery code'); const rec=r.recovery;
r=await call({action:'signup',email:'cara@z.com',password:'Another-pass-1'}); ok(!r.ok&&/already/.test(r.error),'duplicate signup refused');
r=await call({action:'login',email:'cara@z.com',password:'wrong-pass-1'}); ok(!r.ok&&/Wrong email or password/.test(r.error),'wrong password refused');
r=await call({action:'login',email:'nobody@z.com',password:'whatever-1'}); ok(!r.ok&&/Wrong email or password/.test(r.error),'unknown email gives same message');
r=await call({action:'login',email:' CARA@z.com ',password:'Blue-river-77'}); ok(r.ok&&r.session,'login works, email case-insensitive'); const cara=r.session;
r=await call({action:'syncPut',session:cara,k:'settings',v:'{"t":1}'}); r=await call({action:'login',email:'cara@z.com',password:'Blue-river-77'}); r=await call({action:'syncGet',session:r.session}); ok(r.items.length===1,'second device sees same data');
for(let i=0;i<5;i++) r=await call({action:'login',email:'cara@z.com',password:'bad-guess-'+i}); r=await call({action:'login',email:'cara@z.com',password:'Blue-river-77'}); ok(!r.ok&&/Too many/.test(r.error),'locked after 5 wrong tries');
db.prepare("UPDATE passwords SET locked_until=0").run();
r=await call({action:'resetPassword',email:'cara@z.com',code:'AAAA-BBBB-CCCC-DDDD',password:'New-river-88'}); ok(!r.ok,'wrong recovery code refused');
r=await call({action:'resetPassword',email:'cara@z.com',code:rec.toLowerCase().replace(/-/g,' '),password:'New-river-88'}); ok(r.ok&&r.recovery&&r.recovery!==rec,'recovery code resets password, new code issued');
r=await call({action:'login',email:'cara@z.com',password:'Blue-river-77'}); ok(!r.ok,'old password stops working');
r=await call({action:'login',email:'cara@z.com',password:'New-river-88'}); ok(r.ok,'new password works');
r=await call({action:'resetPassword',email:'cara@z.com',code:rec,password:'Third-river-99'}); ok(!r.ok,'old recovery code is used up');
r=await call({action:'changePassword',session:r.session||cara,old:'nope',password:'Fourth-river-1'}); ok(!r.ok&&/current password/.test(r.error),'change needs current password');
r=await call({action:'changePassword',session:cara,old:'New-river-88',password:'Fourth-river-1'}); ok(r.ok,'change password');
r=await call({action:'login',email:'cara@z.com',password:'Fourth-river-1'}); ok(r.ok,'changed password works');
ok(!JSON.stringify(db.prepare("SELECT * FROM passwords").all()).includes('Fourth-river-1'),'password never stored in plain text');
r=await call({action:'deleteAccount',session:cara}); ok(!db.prepare("SELECT 1 FROM passwords WHERE email='cara@z.com'").get(),'delete removes password too');

// ---- checkout and getLicence ----
r=await call({action:'checkout',session:ann,plan:'month',cur:'usd',origin:'https://kc-app.pages.dev'}); ok(!r.ok&&/not set up/.test(r.error),'checkout without STRIPE_SECRET fails gracefully');
r=await call({action:'getLicence',session:ann}); ok(r.ok&&r.code===null,'getLicence returns null before any payment');
db.prepare("INSERT INTO licences(email,code,plan,stripe_session,created_at) VALUES(?,?,?,?,?)").run('ann@x.com','KC-test.sig','month','cs_test',Date.now());
r=await call({action:'getLicence',session:ann}); ok(r.ok&&r.code==='KC-test.sig'&&r.plan==='month','getLicence returns stored code after payment');

// ---- KC backup AI (Workers AI) ----
{
  const sse=(parts)=>new ReadableStream({start(c){const e=new TextEncoder();for(const p of parts)c.enqueue(e.encode(p));c.close();}});
  let lastRun=null;
  env.AI={run:async(model,opts)=>{lastRun={model,opts};return sse(['data: {"response":"Nam"}\n\ndata: {"respo','nse":"aste"}\n\n','data: [DONE]\n\n']);}};
  const ai=async(o)=>{const r=await W.fetch(new Request('https://w/ai',{method:'POST',headers:{Origin:'https://karansandhu700-chairman.github.io'},body:JSON.stringify(o)}),env);return {status:r.status,type:r.headers.get('content-type'),text:await r.text()};};
  let r=await ai({provider:'kc',body:{messages:[{role:'user',content:'hi'}]}}); ok(r.status===401,'backup AI needs sign-in');
  r=await ai({session:ann,provider:'kc',body:{messages:[{role:'system',content:'Be brief'},{role:'user',content:[{type:'text',text:'hello'},{type:'image_url',image_url:{url:'data:x'}}]}],stream:true}});
  const txt=r.text.split('\n').filter(l=>l.startsWith('data: {')).map(l=>JSON.parse(l.slice(6)).choices[0].delta.content).join('');
  ok(r.status===200&&/event-stream/.test(r.type)&&txt==='Namaste'&&r.text.includes('[DONE]'),'backup AI streams in OpenAI format, split chunks joined');
  ok(lastRun.model.includes('llama-4-scout')&&lastRun.opts.messages[1].content==='hello'&&lastRun.opts.messages.length===2,'photos stripped, text kept, system kept');
  for(let i=0;i<19;i++) await ai({session:ann,provider:'kc',body:{messages:[{role:'user',content:'q'+i}]}});
  r=await ai({session:ann,provider:'kc',body:{messages:[{role:'user',content:'one more'}]}}); ok(r.status===429&&/20 times/.test(r.text),'backup AI capped at 20 a day per user');
  r=await ai({session:own,provider:'groq',body:{messages:[{role:'user',content:'x'}]}}); ok(r.status===403&&/Pro/.test(r.text),'other providers still need Pro');
  delete env.AI; r=await ai({session:own,provider:'kc',body:{messages:[{role:'user',content:'x'}]}}); ok(r.status===503&&/not switched on/.test(r.text),'clear message when the AI binding is missing');
}
