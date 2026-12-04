/* KC screen language. The app is written in English; this swaps the words on screen for the
   user's language, picked from the phone (or chosen in Settings, General). Chat messages, code
   and anything the user types are never touched. Arabic also turns the layout right to left.
   Add a language by adding a dictionary below: keys are the exact English on screen, and a key
   with {1} matches a sentence with a value in it, such as a price. */
(function(){
"use strict";
if(window.kcI18n) return;

const LANGS={en:"English",ar:"العربية",es:"Español"};
const RTL={ar:true};

const D={
ar:{
 "Follow up":"اطلب تعديلًا آخر","What should we build?":"ماذا نبني؟","Pick a file":"اختر ملفًا","Write or paste your content here…":"اكتب أو الصق المحتوى هنا…","Chat":"الدردشة","Code":"الكود","What should we work on?":"على ماذا نعمل اليوم؟",
 "Explain a topic simply":"اشرح موضوعًا ببساطة","Draft a professional email":"اكتب بريدًا إلكترونيًا احترافيًا",
 "Summarise a PDF":"لخّص ملف PDF","Create an image":"أنشئ صورة","Write code for a task":"اكتب كودًا لمهمة",
 "Running on free shared models. For answers that never depend on them, get":"يعمل على نماذج مجانية مشتركة. لإجابات لا تعتمد عليها، احصل على",
 "KC's own model":"نموذج KC الخاص","(one download, then offline).":"(تنزيل واحد، ثم بلا إنترنت).",
 "Free models can make mistakes. Check important answers.":"قد تخطئ النماذج المجانية. تحقّق من الإجابات المهمة.",
 "Welcome":"أهلًا بك","Your private AI workspace. Everything stays on this phone.":"مساحة عملك الخاصة بالذكاء الاصطناعي. كل شيء يبقى على هذا الهاتف.",
 "Get started":"ابدأ","Set a PIN first":"عيّن رمز PIN أولًا","Open sidebar":"افتح القائمة","New chat":"دردشة جديدة",
 "Message KC":"اكتب رسالة إلى KC","Attach photo or file":"أرفق صورة أو ملفًا","Voice input":"إدخال صوتي","Talk with KC":"تحدّث مع KC",
 "Settings":"الإعدادات","Show archived chats":"عرض الدردشات المؤرشفة","No chats in this view.":"لا توجد دردشات هنا.",
 "Search chats":"ابحث في الدردشات","KC settings and AI providers":"إعدادات KC ومزوّدو الذكاء الاصطناعي",
 "Models":"النماذج","Deep thinking":"التفكير العميق","Auto":"تلقائي","Speed":"السرعة","KC model":"نموذج KC",
 "Research":"البحث","Skill catalogue":"دليل المهارات","Plans":"الخطط","What KC can do":"ماذا يستطيع KC أن يفعل",
 "Skills":"المهارات","None":"لا شيء","Memory":"الذاكرة","Empty":"فارغة","Personality":"الشخصية","Default":"افتراضي",
 "General":"عام","Voice":"الصوت","Security and login":"الأمان وتسجيل الدخول","Off":"معطّل","On":"مفعّل","Storage":"التخزين",
 "AI providers":"مزوّدو الذكاء الاصطناعي","Close":"إغلاق","Text size":"حجم النص","Language":"اللغة","Performance":"الأداء",
 "Pay once on Revolut, no subscription":"ادفع مرة واحدة عبر Revolut، بلا اشتراك",
 "Why there is no monthly fee for the models":"لماذا لا توجد رسوم شهرية على النماذج",
 "KC never resells model usage. You use the free models, or your own API key at the provider's own price, with nothing added on top. So the app is what you buy, not the tokens — the same way TypingMind sells a one-time licence and leaves the API bill to you.":"لا يعيد KC بيع استخدام النماذج أبدًا. تستخدم النماذج المجانية، أو مفتاح API الخاص بك بسعر المزوّد نفسه دون أي إضافة. أنت تشتري التطبيق، لا الرموز.",
 "messages today":"رسائل اليوم","Studio steps today":"خطوات الاستوديو اليوم",
 "Free":"مجاني","Chat with the free models, or plug in your own API keys":"دردش مع النماذج المجانية، أو استخدم مفاتيح API الخاصة بك",
 "Free no-key models":"نماذج مجانية بلا مفتاح","Your own API keys, no markup":"مفاتيح API الخاصة بك، بلا زيادة في السعر",
 "Unlimited chats on this device":"دردشات غير محدودة على هذا الجهاز","Artifacts and plugins":"الصفحات والإضافات",
 "Studio coding":"البرمجة في الاستوديو","Earn desk":"مكتب الأعمال","Sync between devices":"المزامنة بين الأجهزة",
 "Your plan":"خطتك","Pro licence":"ترخيص Pro","Pay once":"دفعة واحدة","once":"لمرة واحدة",
 "Buy the app once. Every update after that is included.":"اشترِ التطبيق مرة واحدة. كل التحديثات بعدها مشمولة.",
 "Everything in Free":"كل ما في المجاني","Studio: plan, build and spec":"الاستوديو: التخطيط والبناء والمواصفات",
 "Pursue goal mode, 3 tasks at once":"وضع تحقيق الهدف، 3 مهام معًا","Earn desk: offers, leads, invoices":"مكتب الأعمال: عروض وعملاء وفواتير",
 "Unlimited plugins and MCP":"إضافات و MCP بلا حدود","Lifetime updates, no subscription":"تحديثات مدى الحياة، بلا اشتراك",
 "Pay {1} on Revolut (card, Apple Pay or Revolut).":"ادفع {1} عبر Revolut (بطاقة أو Apple Pay أو Revolut).",
 "Put your email in the payment note.":"اكتب بريدك الإلكتروني في ملاحظة الدفع.",
 "Your licence code arrives by email, usually within 24 hours. Paste it below.":"يصلك رمز الترخيص بالبريد الإلكتروني، عادةً خلال 24 ساعة. الصقه أدناه.",
 "Pay {1} with Revolut":"ادفع {1} عبر Revolut","Activate":"تفعيل","Licence code":"رمز الترخيص",
 "Sync":"المزامنة","Optional":"اختياري","/ month":"/ شهريًا",
 "The only part with a real monthly cost: your chats on a server, not just this phone.":"الجزء الوحيد بتكلفة شهرية حقيقية: دردشاتك على خادم، لا على هذا الهاتف فقط.",
 "Chats and settings on every device":"الدردشات والإعدادات على كل جهاز","Hosted backup, restorable if the phone is lost":"نسخة احتياطية يمكن استعادتها إذا ضاع الهاتف",
 "Needs the Pro licence":"يتطلب ترخيص Pro","Coming later":"قريبًا",
 "One payment, yours for good: every update is included and there is never a fee for model usage.":"دفعة واحدة، لك إلى الأبد: كل التحديثات مشمولة ولا رسوم أبدًا على استخدام النماذج.",
 "Payment is by Revolut on Revolut's own secure page. Your licence code works on any device: paste it in again on a new phone.":"الدفع عبر صفحة Revolut الآمنة. رمز الترخيص يعمل على أي جهاز: الصقه مجددًا على هاتف جديد.",
 "Licensed to {1}. Thank you.":"مرخّص باسم {1}. شكرًا لك.",
 "Open in email app":"افتح في تطبيق البريد","Open in Gmail":"افتح في Gmail",
 "To {1}. Check it, then tap Send there.":"إلى {1}. راجعه، ثم اضغط إرسال هناك.",
 "Add who it's to in your email app. Check it, then tap Send there.":"أضف المستلم في تطبيق البريد. راجعه، ثم اضغط إرسال هناك.",
 "Answer in chat instead":"أجب في الدردشة بدلًا من ذلك","Copy":"نسخ","Read aloud":"اقرأ بصوت عالٍ","Share":"مشاركة","Try again":"حاول مجددًا",
 "{1} ready":"{1} جاهزة",
 "Studio needs the Pro licence":"الاستوديو يتطلب ترخيص Pro","Earn desk needs the Pro licence":"مكتب الأعمال يتطلب ترخيص Pro",
 "That code is not valid. Copy it again from the email, all of it":"هذا الرمز غير صالح. انسخه مجددًا من البريد كاملًا","Pro is on. Thank you":"تم تفعيل Pro. شكرًا لك"
},
es:{
 "Follow up":"Pide otro cambio","What should we build?":"¿Qué construimos?","Pick a file":"Elige un archivo","Write or paste your content here…":"Escribe o pega tu contenido aquí…","Chat":"Chat","Code":"Código","What should we work on?":"¿En qué trabajamos hoy?",
 "Explain a topic simply":"Explica un tema con sencillez","Draft a professional email":"Redacta un correo profesional",
 "Summarise a PDF":"Resume un PDF","Create an image":"Crea una imagen","Write code for a task":"Escribe código para una tarea",
 "Running on free shared models. For answers that never depend on them, get":"Funciona con modelos gratuitos compartidos. Para respuestas que no dependan de ellos, consigue",
 "KC's own model":"el modelo propio de KC","(one download, then offline).":"(una descarga y luego sin conexión).",
 "Free models can make mistakes. Check important answers.":"Los modelos gratuitos pueden equivocarse. Comprueba las respuestas importantes.",
 "Welcome":"Te damos la bienvenida","Your private AI workspace. Everything stays on this phone.":"Tu espacio privado de IA. Todo se queda en este teléfono.",
 "Get started":"Empezar","Set a PIN first":"Primero crea un PIN","Open sidebar":"Abrir menú","New chat":"Nuevo chat",
 "Message KC":"Escribe a KC","Attach photo or file":"Adjuntar foto o archivo","Voice input":"Dictado por voz","Talk with KC":"Habla con KC",
 "Settings":"Ajustes","Show archived chats":"Ver chats archivados","No chats in this view.":"No hay chats aquí.",
 "Search chats":"Buscar chats","KC settings and AI providers":"Ajustes de KC y proveedores de IA",
 "Models":"Modelos","Deep thinking":"Pensamiento profundo","Auto":"Automático","Speed":"Velocidad","KC model":"Modelo KC",
 "Research":"Investigación","Skill catalogue":"Catálogo de habilidades","Plans":"Planes","What KC can do":"Qué puede hacer KC",
 "Skills":"Habilidades","None":"Ninguna","Memory":"Memoria","Empty":"Vacía","Personality":"Personalidad","Default":"Predeterminada",
 "General":"General","Voice":"Voz","Security and login":"Seguridad e inicio de sesión","Off":"Desactivado","On":"Activado","Storage":"Almacenamiento",
 "AI providers":"Proveedores de IA","Close":"Cerrar","Text size":"Tamaño del texto","Language":"Idioma","Performance":"Rendimiento",
 "Pay once on Revolut, no subscription":"Paga una vez con Revolut, sin suscripción",
 "Why there is no monthly fee for the models":"Por qué no hay cuota mensual por los modelos",
 "KC never resells model usage. You use the free models, or your own API key at the provider's own price, with nothing added on top. So the app is what you buy, not the tokens — the same way TypingMind sells a one-time licence and leaves the API bill to you.":"KC nunca revende el uso de los modelos. Usas los modelos gratuitos o tu propia clave API al precio del proveedor, sin recargo. Lo que compras es la app, no los tokens.",
 "messages today":"mensajes hoy","Studio steps today":"pasos de Studio hoy",
 "Free":"Gratis","Chat with the free models, or plug in your own API keys":"Chatea con los modelos gratuitos o usa tus propias claves API",
 "Free no-key models":"Modelos gratuitos sin clave","Your own API keys, no markup":"Tus propias claves API, sin recargo",
 "Unlimited chats on this device":"Chats ilimitados en este dispositivo","Artifacts and plugins":"Páginas y complementos",
 "Studio coding":"Programación en Studio","Earn desk":"Panel de negocio","Sync between devices":"Sincronización entre dispositivos",
 "Your plan":"Tu plan","Pro licence":"Licencia Pro","Pay once":"Pago único","once":"una vez",
 "Buy the app once. Every update after that is included.":"Compra la app una vez. Todas las actualizaciones futuras están incluidas.",
 "Everything in Free":"Todo lo de Gratis","Studio: plan, build and spec":"Studio: planificar, construir y especificar",
 "Pursue goal mode, 3 tasks at once":"Modo objetivo, 3 tareas a la vez","Earn desk: offers, leads, invoices":"Panel de negocio: ofertas, clientes, facturas",
 "Unlimited plugins and MCP":"Complementos y MCP ilimitados","Lifetime updates, no subscription":"Actualizaciones de por vida, sin suscripción",
 "Pay {1} on Revolut (card, Apple Pay or Revolut).":"Paga {1} con Revolut (tarjeta, Apple Pay o Revolut).",
 "Put your email in the payment note.":"Escribe tu correo en la nota del pago.",
 "Your licence code arrives by email, usually within 24 hours. Paste it below.":"Tu código de licencia llega por correo, normalmente en 24 horas. Pégalo abajo.",
 "Pay {1} with Revolut":"Pagar {1} con Revolut","Activate":"Activar","Licence code":"Código de licencia",
 "Sync":"Sincronización","Optional":"Opcional","/ month":"/ mes",
 "The only part with a real monthly cost: your chats on a server, not just this phone.":"Lo único con un coste mensual real: tus chats en un servidor, no solo en este teléfono.",
 "Chats and settings on every device":"Chats y ajustes en todos tus dispositivos","Hosted backup, restorable if the phone is lost":"Copia de seguridad recuperable si pierdes el teléfono",
 "Needs the Pro licence":"Requiere la licencia Pro","Coming later":"Próximamente",
 "One payment, yours for good: every update is included and there is never a fee for model usage.":"Un solo pago, tuyo para siempre: todas las actualizaciones incluidas y nunca una cuota por el uso de los modelos.",
 "Payment is by Revolut on Revolut's own secure page. Your licence code works on any device: paste it in again on a new phone.":"El pago se hace en la página segura de Revolut. Tu código de licencia funciona en cualquier dispositivo: vuelve a pegarlo en un teléfono nuevo.",
 "Licensed to {1}. Thank you.":"Licencia a nombre de {1}. Gracias.",
 "Open in email app":"Abrir en la app de correo","Open in Gmail":"Abrir en Gmail",
 "To {1}. Check it, then tap Send there.":"Para {1}. Revísalo y pulsa Enviar allí.",
 "Add who it's to in your email app. Check it, then tap Send there.":"Añade el destinatario en tu app de correo. Revísalo y pulsa Enviar allí.",
 "Answer in chat instead":"Responder en el chat","Copy":"Copiar","Read aloud":"Leer en voz alta","Share":"Compartir","Try again":"Reintentar",
 "{1} ready":"{1} listos",
 "Studio needs the Pro licence":"Studio requiere la licencia Pro","Earn desk needs the Pro licence":"El panel de negocio requiere la licencia Pro",
 "That code is not valid. Copy it again from the email, all of it":"Ese código no es válido. Cópialo de nuevo del correo, completo","Pro is on. Thank you":"Pro activado. Gracias"
}};

/* Keys with {1}: compiled once into a regex per language. */
const PAT={};
for(const l of Object.keys(D)){ PAT[l]=Object.keys(D[l]).filter(k=>k.includes("{1}")).map(k=>{
  const [a,b]=k.split("{1}"); const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return {re:new RegExp("^"+esc(a)+"(.+?)"+esc(b)+"$"), to:D[l][k]}; }); }

function pick(){
  try{ const s=localStorage.getItem("kc-lang"); if(s&&(s==="en"||D[s])) return s; }catch(e){}
  const langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||"en"];
  for(const l of langs){ const c=String(l).slice(0,2).toLowerCase(); if(c==="en") return "en"; if(D[c]) return c; }
  return "en";
}
let lang=pick();

function look(en){
  if(lang==="en"||!en) return null;
  const d=D[lang]; const k=en.trim();
  if(d[k]!=null) return en.replace(k,d[k]);
  for(const p of PAT[lang]){ const m=p.re.exec(k); if(m) return en.replace(k,p.to.replace("{1}",m[1])); }
  return null;
}
/* t() for sentences built in code: t("Pay {1} with Revolut", amount). */
function t(key,...args){
  const d=lang!=="en"&&D[lang]&&D[lang][key]; let s=d||key;
  args.forEach((a,i)=>{ s=s.replace("{"+(i+1)+"}",a); });
  return s;
}

/* Never translate what people wrote: chat bubbles, code, inputs, the user's own files. */
const SKIP="#thread .b, .msg.user, pre, code, textarea, [contenteditable], [data-noi18n], .genimg, .art-body";
const SKIP_ATTR="#thread .b, .msg.user, pre, code, [data-noi18n], .genimg, .art-body";
const ATTRS=["placeholder","aria-label","title"];
const orig=new WeakMap(), hits=new WeakMap();
/* If another script keeps writing English back into the same spot, stop after a few rounds
   instead of fighting it forever (that would freeze the page). */
function tooMany(o){ const n=(hits.get(o)||0)+1; hits.set(o,n); if(n===12&&window.kcI18nDebug) console.log("kc-i18n gave up on",o.nodeValue||o.outerHTML?.slice(0,80)); return n>12; }

function doText(n){
  const el=n.parentElement; if(!el||el.closest(SKIP)||/^(SCRIPT|STYLE)$/.test(el.tagName)) return;
  let en=orig.get(n);
  if(en==null||(n.nodeValue!==en&&n.nodeValue!==n.__kcTo)){ en=n.nodeValue; orig.set(n,en); }
  const to=look(en)||en;
  if(n.nodeValue!==to){ if(tooMany(n)) return; n.__kcTo=to; n.nodeValue=to; }
}
function doAttrs(el){
  if(el.closest&&el.closest(SKIP_ATTR)) return;
  for(const a of ATTRS){ if(!el.hasAttribute(a)) continue;
    const key="__kcEn_"+a, cur=el.getAttribute(a);
    if(el[key]==null||(cur!==el[key]&&cur!==el["__kcTo_"+a])) el[key]=cur;
    const to=look(el[key])||el[key];
    if(cur!==to){ if(tooMany(el)) return; el["__kcTo_"+a]=to; el.setAttribute(a,to); } }
}
function walk(root){
  if(!root) return;
  if(root.nodeType===3){ doText(root); return; }
  if(root.nodeType!==1) return;
  doAttrs(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let n; while((n=w.nextNode())){ if(n.nodeType===3){ if(n.nodeValue.trim()) doText(n); } else doAttrs(n); }
}

let busy=false;
const mo=new MutationObserver(list=>{
  if(busy) return; busy=true;
  try{ for(const m of list){
    if(m.type==="characterData") doText(m.target);
    else if(m.type==="attributes") doAttrs(m.target);
    else m.addedNodes.forEach(walk); } }
  finally{ busy=false; }
});

function setDir(){
  document.documentElement.lang=lang;
  document.documentElement.dir=RTL[lang]?"rtl":"ltr";
}
function apply(){ setDir(); walk(document.body); }
function set(l){
  if(l!=="en"&&!D[l]) return;
  lang=l; try{ localStorage.setItem("kc-lang",l); }catch(e){}
  apply(); renderRow();
}

/* Settings, General: a Language row with the phone's native picker. */
function renderRow(){
  const page=document.querySelector('.spage[data-page="general"] .sgrp'); if(!page) return;
  let row=document.getElementById("kcLangRow");
  if(!row){
    row=document.createElement("label"); row.className="srow"; row.id="kcLangRow";
    row.innerHTML=`<i class="sic"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg></i><span>Language</span><select id="kcLangSel" data-noi18n aria-label="Language" style="margin-inline-start:auto;font:inherit;color:inherit;background:none;border:0;max-width:50%"></select>`;
    page.insertBefore(row,page.firstChild);
    row.querySelector("select").addEventListener("change",e=>set(e.target.value));
  }
  const sel=row.querySelector("select");
  sel.innerHTML=Object.keys(LANGS).map(k=>`<option value="${k}"${k===lang?" selected":""}>${LANGS[k]}</option>`).join("");
}

const css=document.createElement("style");
css.textContent=`html[dir=rtl] .srow>svg:last-child,html[dir=rtl] .srow>svg:last-of-type{transform:scaleX(-1)}
html[dir=rtl] #thread .msg .b{unicode-bidi:plaintext;text-align:start}`;
document.head.appendChild(css);

function start(){
  apply(); renderRow();
  mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();

window.kcI18n={t, set, get lang(){ return lang; }, langs:LANGS, look};
})();
