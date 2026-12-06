/* KC screen language. The app is written in English; this swaps the words on screen for the
   user's language, picked from the phone (or chosen in Settings, General). Chat messages, code
   and anything the user types are never touched. Arabic also turns the layout right to left.
   Add a language by adding a dictionary below: keys are the exact English on screen, and a key
   with {1} matches a sentence with a value in it, such as a price. */
(function(){
"use strict";
if(window.kcI18n) return;

const LANGS={en:"English",ar:"العربية",es:"Español",hi:"हिन्दी",fr:"Français",pt:"Português",de:"Deutsch",id:"Bahasa Indonesia",tr:"Türkçe",ru:"Русский",ur:"اردو",bn:"বাংলা",zh:"中文",ja:"日本語"};
const RTL={ar:true,ur:true};
/* What voice typing listens for in each screen language. */
const SPEECH={en:"en-US",ar:"ar-SA",es:"es-ES",hi:"hi-IN",fr:"fr-FR",pt:"pt-BR",de:"de-DE",id:"id-ID",tr:"tr-TR",ru:"ru-RU",ur:"ur-PK",bn:"bn-IN",zh:"zh-CN",ja:"ja-JP"};

const D={
ar:{
 "Type or speak in any language. KC answers in yours.":"اكتب أو تحدّث بأي لغة. يجيبك KC بلغتك.","Follow up":"اطلب تعديلًا آخر","What should we build?":"ماذا نبني؟","Pick a file":"اختر ملفًا","Write or paste your content here…":"اكتب أو الصق المحتوى هنا…","Chat":"الدردشة","Code":"الكود","What should we work on?":"على ماذا نعمل اليوم؟",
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
 "Type or speak in any language. KC answers in yours.":"Escribe o habla en cualquier idioma. KC te responde en el tuyo.","Follow up":"Pide otro cambio","What should we build?":"¿Qué construimos?","Pick a file":"Elige un archivo","Write or paste your content here…":"Escribe o pega tu contenido aquí…","Chat":"Chat","Code":"Código","What should we work on?":"¿En qué trabajamos hoy?",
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

/* More screen languages: the 78 strings people see most, in the order of MORE_KEYS.
   Anything not listed shows in English. */
const MORE_KEYS=["Chat", "Code", "What should we work on?", "Explain a topic simply", "Draft a professional email", "Summarise a PDF", "Create an image", "Write code for a task", "Free models can make mistakes. Check important answers.", "Type or speak in any language. KC answers in yours.", "Language", "Welcome", "Your private AI workspace. Everything stays on this phone.", "Get started", "Set a PIN first", "Message KC", "Attach photo or file", "Voice input", "Talk with KC", "New chat", "Open sidebar", "Search chats", "Settings", "Show archived chats", "No chats in this view.", "Models", "Deep thinking", "Speed", "KC model", "Research", "Skill catalogue", "Plans", "What KC can do", "Skills", "Memory", "Personality", "General", "Voice", "Security and login", "Storage", "AI providers", "Close", "Text size", "Performance", "On", "Off", "Auto", "Default", "None", "Empty", "Copy", "Read aloud", "Share", "Try again", "Answer in chat instead", "Open in email app", "Open in Gmail", "Pay once on Revolut, no subscription", "Free", "Pro licence", "Pay once", "once", "Your plan", "Activate", "Licence code", "Coming later", "Pay {1} with Revolut", "Pay {1} on Revolut (card, Apple Pay or Revolut).", "Put your email in the payment note.", "Your licence code arrives by email, usually within 24 hours. Paste it below.", "Buy the app once. Every update after that is included.", "Lifetime updates, no subscription", "Everything in Free", "Sync", "Optional", "/ month", "Needs the Pro licence", "messages today"];
const MORE={
 hi:["चैट", "कोड", "आज किस पर काम करें?", "किसी विषय को आसान भाषा में समझाएँ", "एक प्रोफ़ेशनल ईमेल लिखें", "PDF का सारांश बनाएँ", "एक तस्वीर बनाएँ", "किसी काम के लिए कोड लिखें", "मुफ़्त मॉडल गलती कर सकते हैं। ज़रूरी जवाब जाँच लें।", "किसी भी भाषा में लिखें या बोलें। KC आपकी भाषा में जवाब देगा।", "भाषा", "स्वागत है", "आपका निजी AI वर्कस्पेस। सब कुछ इसी फ़ोन पर रहता है।", "शुरू करें", "पहले PIN सेट करें", "KC को संदेश लिखें", "फ़ोटो या फ़ाइल जोड़ें", "बोलकर लिखें", "KC से बात करें", "नई चैट", "मेन्यू खोलें", "चैट खोजें", "सेटिंग्स", "आर्काइव की गई चैट दिखाएँ", "यहाँ कोई चैट नहीं है।", "मॉडल", "गहरी सोच", "गति", "KC मॉडल", "रिसर्च", "स्किल सूची", "प्लान", "KC क्या कर सकता है", "स्किल", "मेमोरी", "व्यक्तित्व", "सामान्य", "आवाज़", "सुरक्षा और लॉगिन", "स्टोरेज", "AI प्रदाता", "बंद करें", "टेक्स्ट का आकार", "परफ़ॉर्मेंस", "चालू", "बंद", "ऑटो", "डिफ़ॉल्ट", "कोई नहीं", "खाली", "कॉपी करें", "पढ़कर सुनाएँ", "शेयर करें", "फिर से कोशिश करें", "इसके बजाय चैट में जवाब दें", "ईमेल ऐप में खोलें", "Gmail में खोलें", "Revolut पर एक बार भुगतान, कोई सब्सक्रिप्शन नहीं", "मुफ़्त", "Pro लाइसेंस", "एक बार भुगतान", "एक बार", "आपका प्लान", "चालू करें", "लाइसेंस कोड", "जल्द आ रहा है", "Revolut से {1} भुगतान करें", "Revolut पर {1} भुगतान करें (कार्ड, Apple Pay या Revolut)।", "भुगतान नोट में अपना ईमेल लिखें।", "आपका लाइसेंस कोड ईमेल से आएगा, आमतौर पर 24 घंटे में। उसे नीचे पेस्ट करें।", "ऐप एक बार खरीदें। उसके बाद के सभी अपडेट शामिल हैं।", "हमेशा के लिए अपडेट, कोई सब्सक्रिप्शन नहीं", "मुफ़्त प्लान की हर चीज़", "सिंक", "वैकल्पिक", "/ महीना", "Pro लाइसेंस ज़रूरी है", "आज के संदेश"],
 fr:["Discussion", "Code", "Sur quoi travaillons-nous ?", "Explique un sujet simplement", "Rédige un e-mail professionnel", "Résume un PDF", "Crée une image", "Écris du code pour une tâche", "Les modèles gratuits peuvent se tromper. Vérifiez les réponses importantes.", "Écrivez ou parlez dans n'importe quelle langue. KC répond dans la vôtre.", "Langue", "Bienvenue", "Votre espace d'IA privé. Tout reste sur ce téléphone.", "Commencer", "Créer d'abord un code PIN", "Écrire à KC", "Joindre une photo ou un fichier", "Saisie vocale", "Parler avec KC", "Nouvelle discussion", "Ouvrir le menu", "Rechercher dans les discussions", "Réglages", "Voir les discussions archivées", "Aucune discussion ici.", "Modèles", "Réflexion approfondie", "Vitesse", "Modèle KC", "Recherche", "Catalogue de compétences", "Offres", "Ce que KC sait faire", "Compétences", "Mémoire", "Personnalité", "Général", "Voix", "Sécurité et connexion", "Stockage", "Fournisseurs d'IA", "Fermer", "Taille du texte", "Performances", "Activé", "Désactivé", "Auto", "Par défaut", "Aucune", "Vide", "Copier", "Lire à voix haute", "Partager", "Réessayer", "Répondre dans la discussion", "Ouvrir dans l'app e-mail", "Ouvrir dans Gmail", "Paiement unique via Revolut, sans abonnement", "Gratuit", "Licence Pro", "Paiement unique", "une fois", "Votre offre", "Activer", "Code de licence", "Bientôt", "Payer {1} avec Revolut", "Payez {1} via Revolut (carte, Apple Pay ou Revolut).", "Indiquez votre e-mail dans la note du paiement.", "Votre code de licence arrive par e-mail, en général sous 24 heures. Collez-le ci-dessous.", "Achetez l'app une fois. Toutes les mises à jour sont incluses.", "Mises à jour à vie, sans abonnement", "Tout ce qui est dans Gratuit", "Synchronisation", "Facultatif", "/ mois", "Nécessite la licence Pro", "messages aujourd'hui"],
 pt:["Chat", "Código", "No que vamos trabalhar?", "Explique um assunto de forma simples", "Escreva um e-mail profissional", "Resuma um PDF", "Crie uma imagem", "Escreva código para uma tarefa", "Modelos gratuitos podem errar. Confira respostas importantes.", "Escreva ou fale em qualquer idioma. O KC responde no seu.", "Idioma", "Boas-vindas", "Seu espaço de IA privado. Tudo fica neste celular.", "Começar", "Crie um PIN primeiro", "Mensagem para o KC", "Anexar foto ou arquivo", "Entrada por voz", "Falar com o KC", "Novo chat", "Abrir menu", "Buscar chats", "Configurações", "Ver chats arquivados", "Nenhum chat aqui.", "Modelos", "Raciocínio profundo", "Velocidade", "Modelo KC", "Pesquisa", "Catálogo de habilidades", "Planos", "O que o KC faz", "Habilidades", "Memória", "Personalidade", "Geral", "Voz", "Segurança e login", "Armazenamento", "Provedores de IA", "Fechar", "Tamanho do texto", "Desempenho", "Ativado", "Desativado", "Automático", "Padrão", "Nenhuma", "Vazia", "Copiar", "Ler em voz alta", "Compartilhar", "Tentar de novo", "Responder no chat", "Abrir no app de e-mail", "Abrir no Gmail", "Pague uma vez pelo Revolut, sem assinatura", "Grátis", "Licença Pro", "Pagamento único", "uma vez", "Seu plano", "Ativar", "Código de licença", "Em breve", "Pagar {1} com Revolut", "Pague {1} pelo Revolut (cartão, Apple Pay ou Revolut).", "Coloque seu e-mail na observação do pagamento.", "Seu código de licença chega por e-mail, geralmente em até 24 horas. Cole abaixo.", "Compre o app uma vez. Todas as atualizações estão incluídas.", "Atualizações vitalícias, sem assinatura", "Tudo do Grátis", "Sincronização", "Opcional", "/ mês", "Requer a licença Pro", "mensagens hoje"],
 de:["Chat", "Code", "Woran arbeiten wir heute?", "Erkläre ein Thema einfach", "Schreibe eine professionelle E-Mail", "Fasse ein PDF zusammen", "Erstelle ein Bild", "Schreibe Code für eine Aufgabe", "Kostenlose Modelle können Fehler machen. Prüfe wichtige Antworten.", "Schreib oder sprich in jeder Sprache. KC antwortet in deiner.", "Sprache", "Willkommen", "Dein privater KI-Arbeitsplatz. Alles bleibt auf diesem Handy.", "Los geht's", "Zuerst eine PIN festlegen", "Nachricht an KC", "Foto oder Datei anhängen", "Spracheingabe", "Mit KC sprechen", "Neuer Chat", "Menü öffnen", "Chats durchsuchen", "Einstellungen", "Archivierte Chats anzeigen", "Hier gibt es keine Chats.", "Modelle", "Gründliches Nachdenken", "Tempo", "KC-Modell", "Recherche", "Skill-Katalog", "Tarife", "Was KC kann", "Skills", "Gedächtnis", "Persönlichkeit", "Allgemein", "Stimme", "Sicherheit und Anmeldung", "Speicher", "KI-Anbieter", "Schließen", "Textgröße", "Leistung", "An", "Aus", "Automatisch", "Standard", "Keine", "Leer", "Kopieren", "Vorlesen", "Teilen", "Erneut versuchen", "Stattdessen im Chat antworten", "In der Mail-App öffnen", "In Gmail öffnen", "Einmal über Revolut zahlen, kein Abo", "Kostenlos", "Pro-Lizenz", "Einmalzahlung", "einmalig", "Dein Tarif", "Aktivieren", "Lizenzcode", "Kommt bald", "{1} mit Revolut zahlen", "Zahle {1} über Revolut (Karte, Apple Pay oder Revolut).", "Gib deine E-Mail-Adresse im Verwendungszweck an.", "Dein Lizenzcode kommt per E-Mail, meist innerhalb von 24 Stunden. Füge ihn unten ein.", "Kauf die App einmal. Alle künftigen Updates sind inklusive.", "Lebenslange Updates, kein Abo", "Alles aus Kostenlos", "Synchronisierung", "Optional", "/ Monat", "Erfordert die Pro-Lizenz", "Nachrichten heute"],
 id:["Chat", "Kode", "Kita kerjakan apa hari ini?", "Jelaskan suatu topik dengan sederhana", "Tulis email profesional", "Ringkas sebuah PDF", "Buat gambar", "Tulis kode untuk suatu tugas", "Model gratis bisa salah. Periksa jawaban yang penting.", "Ketik atau bicara dalam bahasa apa pun. KC menjawab dalam bahasamu.", "Bahasa", "Selamat datang", "Ruang kerja AI pribadimu. Semuanya tetap di ponsel ini.", "Mulai", "Atur PIN dulu", "Kirim pesan ke KC", "Lampirkan foto atau file", "Input suara", "Bicara dengan KC", "Chat baru", "Buka menu", "Cari chat", "Pengaturan", "Lihat chat yang diarsipkan", "Tidak ada chat di sini.", "Model", "Berpikir mendalam", "Kecepatan", "Model KC", "Riset", "Katalog keahlian", "Paket", "Yang bisa dilakukan KC", "Keahlian", "Memori", "Kepribadian", "Umum", "Suara", "Keamanan dan login", "Penyimpanan", "Penyedia AI", "Tutup", "Ukuran teks", "Performa", "Aktif", "Nonaktif", "Otomatis", "Default", "Tidak ada", "Kosong", "Salin", "Bacakan", "Bagikan", "Coba lagi", "Jawab di chat saja", "Buka di aplikasi email", "Buka di Gmail", "Bayar sekali lewat Revolut, tanpa langganan", "Gratis", "Lisensi Pro", "Bayar sekali", "sekali", "Paketmu", "Aktifkan", "Kode lisensi", "Segera hadir", "Bayar {1} dengan Revolut", "Bayar {1} lewat Revolut (kartu, Apple Pay, atau Revolut).", "Tulis emailmu di catatan pembayaran.", "Kode lisensimu dikirim lewat email, biasanya dalam 24 jam. Tempel di bawah.", "Beli aplikasinya sekali. Semua pembaruan sudah termasuk.", "Pembaruan seumur hidup, tanpa langganan", "Semua yang ada di Gratis", "Sinkronisasi", "Opsional", "/ bulan", "Perlu lisensi Pro", "pesan hari ini"],
 tr:["Sohbet", "Kod", "Bugün ne üzerinde çalışalım?", "Bir konuyu basitçe açıkla", "Profesyonel bir e-posta yaz", "Bir PDF'i özetle", "Bir görsel oluştur", "Bir iş için kod yaz", "Ücretsiz modeller hata yapabilir. Önemli yanıtları kontrol edin.", "Herhangi bir dilde yazın veya konuşun. KC sizin dilinizde yanıt verir.", "Dil", "Hoş geldiniz", "Özel yapay zekâ çalışma alanınız. Her şey bu telefonda kalır.", "Başla", "Önce PIN belirleyin", "KC'ye mesaj yazın", "Fotoğraf veya dosya ekle", "Sesle yazma", "KC ile konuş", "Yeni sohbet", "Menüyü aç", "Sohbetlerde ara", "Ayarlar", "Arşivlenmiş sohbetleri göster", "Burada sohbet yok.", "Modeller", "Derin düşünme", "Hız", "KC modeli", "Araştırma", "Beceri kataloğu", "Planlar", "KC neler yapabilir", "Beceriler", "Hafıza", "Kişilik", "Genel", "Ses", "Güvenlik ve giriş", "Depolama", "Yapay zekâ sağlayıcıları", "Kapat", "Yazı boyutu", "Performans", "Açık", "Kapalı", "Otomatik", "Varsayılan", "Yok", "Boş", "Kopyala", "Sesli oku", "Paylaş", "Tekrar dene", "Bunun yerine sohbette yanıtla", "E-posta uygulamasında aç", "Gmail'de aç", "Revolut ile tek seferlik ödeme, abonelik yok", "Ücretsiz", "Pro lisans", "Tek seferlik ödeme", "tek sefer", "Planınız", "Etkinleştir", "Lisans kodu", "Yakında", "Revolut ile {1} öde", "Revolut üzerinden {1} ödeyin (kart, Apple Pay veya Revolut).", "Ödeme notuna e-posta adresinizi yazın.", "Lisans kodunuz e-postayla gelir, genellikle 24 saat içinde. Aşağıya yapıştırın.", "Uygulamayı bir kez satın alın. Sonraki tüm güncellemeler dahildir.", "Ömür boyu güncelleme, abonelik yok", "Ücretsiz plandaki her şey", "Senkronizasyon", "İsteğe bağlı", "/ ay", "Pro lisans gerekir", "bugünkü mesaj"],
 ru:["Чат", "Код", "Над чем поработаем?", "Объясни тему простыми словами", "Напиши деловое письмо", "Кратко перескажи PDF", "Создай картинку", "Напиши код для задачи", "Бесплатные модели могут ошибаться. Проверяйте важные ответы.", "Пишите или говорите на любом языке. KC ответит на вашем.", "Язык", "Добро пожаловать", "Ваше личное пространство для работы с ИИ. Всё остаётся на этом телефоне.", "Начать", "Сначала задайте PIN", "Сообщение для KC", "Прикрепить фото или файл", "Голосовой ввод", "Поговорить с KC", "Новый чат", "Открыть меню", "Поиск по чатам", "Настройки", "Показать архив чатов", "Здесь нет чатов.", "Модели", "Глубокое мышление", "Скорость", "Модель KC", "Исследование", "Каталог навыков", "Тарифы", "Что умеет KC", "Навыки", "Память", "Характер", "Общие", "Голос", "Безопасность и вход", "Хранилище", "Провайдеры ИИ", "Закрыть", "Размер текста", "Производительность", "Вкл.", "Выкл.", "Авто", "По умолчанию", "Нет", "Пусто", "Копировать", "Прочитать вслух", "Поделиться", "Повторить", "Ответить в чате", "Открыть в почте", "Открыть в Gmail", "Разовая оплата через Revolut, без подписки", "Бесплатно", "Лицензия Pro", "Разовая оплата", "разово", "Ваш тариф", "Активировать", "Код лицензии", "Скоро", "Оплатить {1} через Revolut", "Оплатите {1} через Revolut (карта, Apple Pay или Revolut).", "Укажите свой email в комментарии к платежу.", "Код лицензии придёт на почту, обычно в течение 24 часов. Вставьте его ниже.", "Купите приложение один раз. Все обновления включены.", "Обновления навсегда, без подписки", "Всё из бесплатного тарифа", "Синхронизация", "Необязательно", "/ мес.", "Нужна лицензия Pro", "сообщений сегодня"],
 ur:["چیٹ", "کوڈ", "آج کس چیز پر کام کریں؟", "کسی موضوع کو آسان الفاظ میں سمجھائیں", "ایک پیشہ ورانہ ای میل لکھیں", "PDF کا خلاصہ بنائیں", "ایک تصویر بنائیں", "کسی کام کے لیے کوڈ لکھیں", "مفت ماڈلز غلطی کر سکتے ہیں۔ اہم جوابات کی تصدیق کریں۔", "کسی بھی زبان میں لکھیں یا بولیں۔ KC آپ کی زبان میں جواب دے گا۔", "زبان", "خوش آمدید", "آپ کی نجی AI ورک اسپیس۔ سب کچھ اسی فون پر رہتا ہے۔", "شروع کریں", "پہلے PIN بنائیں", "KC کو پیغام لکھیں", "تصویر یا فائل منسلک کریں", "آواز سے لکھیں", "KC سے بات کریں", "نئی چیٹ", "مینو کھولیں", "چیٹس میں تلاش کریں", "ترتیبات", "محفوظ شدہ چیٹس دکھائیں", "یہاں کوئی چیٹ نہیں۔", "ماڈلز", "گہری سوچ", "رفتار", "KC ماڈل", "تحقیق", "مہارتوں کی فہرست", "پلانز", "KC کیا کر سکتا ہے", "مہارتیں", "یادداشت", "شخصیت", "عمومی", "آواز", "سیکیورٹی اور لاگ اِن", "اسٹوریج", "AI فراہم کنندگان", "بند کریں", "متن کا سائز", "کارکردگی", "آن", "آف", "خودکار", "ڈیفالٹ", "کوئی نہیں", "خالی", "کاپی کریں", "پڑھ کر سنائیں", "شیئر کریں", "دوبارہ کوشش کریں", "اس کے بجائے چیٹ میں جواب دیں", "ای میل ایپ میں کھولیں", "Gmail میں کھولیں", "Revolut پر ایک بار ادائیگی، کوئی سبسکرپشن نہیں", "مفت", "Pro لائسنس", "ایک بار ادائیگی", "ایک بار", "آپ کا پلان", "فعال کریں", "لائسنس کوڈ", "جلد آ رہا ہے", "Revolut سے {1} ادا کریں", "Revolut پر {1} ادا کریں (کارڈ، Apple Pay یا Revolut)۔", "ادائیگی کے نوٹ میں اپنا ای میل لکھیں۔", "آپ کا لائسنس کوڈ ای میل سے آئے گا، عموماً 24 گھنٹوں میں۔ اسے نیچے پیسٹ کریں۔", "ایپ ایک بار خریدیں۔ اس کے بعد کی تمام اپ ڈیٹس شامل ہیں۔", "تاحیات اپ ڈیٹس، کوئی سبسکرپشن نہیں", "مفت پلان کی ہر چیز", "سنک", "اختیاری", "/ ماہ", "Pro لائسنس درکار ہے", "آج کے پیغامات"],
 bn:["চ্যাট", "কোড", "আজ কী নিয়ে কাজ করব?", "একটি বিষয় সহজ করে বুঝিয়ে দাও", "একটি পেশাদার ইমেল লেখো", "একটি PDF-এর সারাংশ করো", "একটি ছবি তৈরি করো", "একটি কাজের জন্য কোড লেখো", "ফ্রি মডেল ভুল করতে পারে। গুরুত্বপূর্ণ উত্তর যাচাই করুন।", "যেকোনো ভাষায় লিখুন বা বলুন। KC আপনার ভাষায় উত্তর দেবে।", "ভাষা", "স্বাগতম", "আপনার ব্যক্তিগত AI ওয়ার্কস্পেস। সবকিছু এই ফোনেই থাকে।", "শুরু করুন", "আগে একটি PIN সেট করুন", "KC-কে বার্তা লিখুন", "ছবি বা ফাইল যুক্ত করুন", "ভয়েস ইনপুট", "KC-র সাথে কথা বলুন", "নতুন চ্যাট", "মেনু খুলুন", "চ্যাট খুঁজুন", "সেটিংস", "আর্কাইভ করা চ্যাট দেখান", "এখানে কোনো চ্যাট নেই।", "মডেল", "গভীর চিন্তা", "গতি", "KC মডেল", "গবেষণা", "দক্ষতার তালিকা", "প্ল্যান", "KC কী করতে পারে", "দক্ষতা", "মেমরি", "ব্যক্তিত্ব", "সাধারণ", "ভয়েস", "নিরাপত্তা ও লগইন", "স্টোরেজ", "AI প্রদানকারী", "বন্ধ করুন", "লেখার আকার", "পারফরম্যান্স", "চালু", "বন্ধ", "স্বয়ংক্রিয়", "ডিফল্ট", "কোনোটি নয়", "খালি", "কপি করুন", "পড়ে শোনান", "শেয়ার করুন", "আবার চেষ্টা করুন", "বরং চ্যাটে উত্তর দিন", "ইমেল অ্যাপে খুলুন", "Gmail-এ খুলুন", "Revolut-এ একবার পেমেন্ট, কোনো সাবস্ক্রিপশন নেই", "ফ্রি", "Pro লাইসেন্স", "একবার পেমেন্ট", "একবার", "আপনার প্ল্যান", "চালু করুন", "লাইসেন্স কোড", "শীঘ্রই আসছে", "Revolut দিয়ে {1} পেমেন্ট করুন", "Revolut-এ {1} পেমেন্ট করুন (কার্ড, Apple Pay বা Revolut)।", "পেমেন্ট নোটে আপনার ইমেল লিখুন।", "আপনার লাইসেন্স কোড ইমেলে আসবে, সাধারণত ২৪ ঘণ্টার মধ্যে। নিচে পেস্ট করুন।", "অ্যাপটি একবার কিনুন। পরের সব আপডেট অন্তর্ভুক্ত।", "আজীবন আপডেট, কোনো সাবস্ক্রিপশন নেই", "ফ্রি প্ল্যানের সবকিছু", "সিঙ্ক", "ঐচ্ছিক", "/ মাস", "Pro লাইসেন্স লাগবে", "আজকের বার্তা"],
 zh:["聊天", "代码", "今天要做什么？", "用简单的话解释一个主题", "写一封专业邮件", "总结一份 PDF", "生成一张图片", "为一项任务写代码", "免费模型可能出错，重要答案请自行核实。", "用任何语言输入或说话，KC 会用你的语言回答。", "语言", "欢迎", "你的私人 AI 工作区。所有内容都只保存在这部手机上。", "开始使用", "先设置 PIN", "给 KC 发消息", "添加照片或文件", "语音输入", "与 KC 对话", "新聊天", "打开菜单", "搜索聊天", "设置", "显示已归档的聊天", "这里没有聊天。", "模型", "深度思考", "速度", "KC 模型", "研究", "技能目录", "套餐", "KC 能做什么", "技能", "记忆", "个性", "通用", "语音", "安全与登录", "存储", "AI 服务商", "关闭", "文字大小", "性能", "开", "关", "自动", "默认", "无", "空", "复制", "朗读", "分享", "重试", "改为在聊天中回答", "在邮件应用中打开", "在 Gmail 中打开", "通过 Revolut 一次付清，无需订阅", "免费", "Pro 许可证", "一次付清", "一次性", "你的套餐", "激活", "许可证代码", "即将推出", "用 Revolut 支付 {1}", "通过 Revolut 支付 {1}（银行卡、Apple Pay 或 Revolut）。", "在付款备注中填写你的邮箱。", "许可证代码会通过邮件发送，通常在 24 小时内。请粘贴到下方。", "一次购买，之后的所有更新都包含在内。", "终身更新，无需订阅", "包含免费版的全部功能", "同步", "可选", "/ 月", "需要 Pro 许可证", "今日消息"],
 ja:["チャット", "コード", "今日は何をしましょう？", "トピックをわかりやすく説明して", "ビジネスメールを書いて", "PDFを要約して", "画像を作成して", "タスク用のコードを書いて", "無料モデルは間違えることがあります。重要な回答は確認してください。", "どの言語でも入力・音声入力できます。KCはあなたの言語で答えます。", "言語", "ようこそ", "あなた専用のAIワークスペース。すべてこのスマホの中に保存されます。", "始める", "先にPINを設定", "KCにメッセージ", "写真やファイルを添付", "音声入力", "KCと話す", "新しいチャット", "メニューを開く", "チャットを検索", "設定", "アーカイブしたチャットを表示", "ここにはチャットがありません。", "モデル", "じっくり思考", "速度", "KCモデル", "リサーチ", "スキル一覧", "プラン", "KCでできること", "スキル", "メモリー", "パーソナリティ", "一般", "音声", "セキュリティとログイン", "ストレージ", "AIプロバイダー", "閉じる", "文字サイズ", "パフォーマンス", "オン", "オフ", "自動", "デフォルト", "なし", "空", "コピー", "読み上げ", "共有", "再試行", "チャットで回答する", "メールアプリで開く", "Gmailで開く", "Revolutで一回払い、サブスクなし", "無料", "Proライセンス", "一回払い", "一回", "現在のプラン", "有効にする", "ライセンスコード", "近日公開", "Revolutで{1}を支払う", "Revolutで{1}を支払ってください（カード、Apple Pay、Revolut）。", "支払いメモにメールアドレスを書いてください。", "ライセンスコードはメールで届きます（通常24時間以内）。下に貼り付けてください。", "アプリは一度購入するだけ。今後のアップデートもすべて含まれます。", "永久アップデート、サブスクなし", "無料プランのすべて", "同期", "任意", "/ 月", "Proライセンスが必要です", "今日のメッセージ"],
};
for(const l in MORE){ D[l]={}; MORE_KEYS.forEach((k,i)=>{ D[l][k]=MORE[l][i]; }); }
for(const [l,v] of Object.entries({"hi": ["मुफ़्त साझा मॉडलों पर चल रहा है। ऐसे जवाबों के लिए जो उन पर निर्भर न हों, पाएँ", "KC का अपना मॉडल", "(एक बार डाउनलोड, फिर बिना इंटरनेट)।"], "fr": ["Fonctionne avec des modèles gratuits partagés. Pour des réponses qui n'en dépendent jamais, installez", "le modèle de KC", "(un seul téléchargement, puis hors ligne)."], "pt": ["Usando modelos gratuitos compartilhados. Para respostas que nunca dependam deles, baixe", "o modelo próprio do KC", "(um download, depois funciona offline)."], "de": ["Läuft mit kostenlosen geteilten Modellen. Für Antworten, die nie von ihnen abhängen, hol dir", "KCs eigenes Modell", "(einmal herunterladen, dann offline)."], "id": ["Berjalan dengan model gratis bersama. Untuk jawaban yang tidak bergantung padanya, pakai", "model milik KC", "(sekali unduh, lalu offline)."], "tr": ["Ücretsiz paylaşılan modellerle çalışıyor. Onlara hiç bağlı olmayan yanıtlar için", "KC'nin kendi modelini", "edinin (bir kez indirin, sonra çevrimdışı)."], "ru": ["Работает на бесплатных общих моделях. Чтобы ответы от них не зависели, установите", "собственную модель KC", "(один раз скачать, дальше без интернета)."], "ur": ["مفت مشترکہ ماڈلز پر چل رہا ہے۔ ایسے جوابات کے لیے جو ان پر منحصر نہ ہوں، حاصل کریں", "KC کا اپنا ماڈل", "(ایک بار ڈاؤن لوڈ، پھر بغیر انٹرنیٹ)۔"], "bn": ["ফ্রি শেয়ার করা মডেলে চলছে। এমন উত্তরের জন্য যা এগুলোর উপর নির্ভর করে না, নিন", "KC-র নিজস্ব মডেল", "(একবার ডাউনলোড, তারপর অফলাইনে)।"], "zh": ["正在使用免费共享模型。想要完全不依赖它们的回答，请获取", "KC 自带模型", "（下载一次，之后可离线使用）。"], "ja": ["無料の共有モデルで動作中です。それに頼らない回答には", "KC専用モデル", "をどうぞ（一度ダウンロードすればオフラインで使えます）。"]})) ["Running on free shared models. For answers that never depend on them, get", "KC's own model", "(one download, then offline)."].forEach((k,i)=>{ D[l][k]=v[i]; });

/* File download button ("Download sales-report.pdf"). */
for(const [l,v] of Object.entries({ar:"تنزيل {1}",es:"Descargar {1}",hi:"{1} डाउनलोड करें",fr:"Télécharger {1}",pt:"Baixar {1}",de:"{1} herunterladen",id:"Unduh {1}",tr:"İndir: {1}",ru:"Скачать {1}",ur:"{1} ڈاؤن لوڈ کریں",bn:"{1} ডাউনলোড করুন",zh:"下载 {1}",ja:"{1} をダウンロード"})) if(D[l]) D[l]["Download {1}"]=v;

/* Code on a phone (phone-build.js): Hindi, Arabic, Spanish. */
for(const [l,v] of Object.entries({
 hi:{"Share site":"साइट भेजें","Run":"चलाएँ","Finished":"पूरा हुआ","Stopped after 5 seconds.":"5 सेकंड बाद रोका गया।","No computer needed. Try one:":"कंप्यूटर की ज़रूरत नहीं। इनमें से कोई आज़माएँ:","Saved. Send the file to anyone: it opens in any browser.":"सेव हो गया। यह फ़ाइल किसी को भी भेजें: यह किसी भी ब्राउज़र में खुलती है।","Code symbols":"कोड चिह्न",
  "Build a website for my shop with a menu and a WhatsApp order button":"मेरी दुकान के लिए मेन्यू और WhatsApp ऑर्डर बटन वाली वेबसाइट बनाओ","Make a one-page portfolio with my photo, skills and contact":"मेरी फ़ोटो, स्किल्स और संपर्क के साथ एक पेज का पोर्टफ़ोलियो बनाओ","Make a quiz game with 10 questions and a score":"10 सवालों और स्कोर वाला क्विज़ गेम बनाओ","Build a to-do list app that saves on this phone":"इस फ़ोन पर सेव होने वाली टू-डू लिस्ट ऐप बनाओ","Make a birthday invitation page with a countdown":"काउंटडाउन के साथ जन्मदिन निमंत्रण पेज बनाओ"},
 ar:{"Share site":"مشاركة الموقع","Run":"تشغيل","Finished":"اكتمل","Stopped after 5 seconds.":"توقف بعد 5 ثوانٍ.","No computer needed. Try one:":"لا حاجة إلى حاسوب. جرّب واحدًا:","Saved. Send the file to anyone: it opens in any browser.":"تم الحفظ. أرسل الملف إلى أي شخص: يفتح في أي متصفح.","Code symbols":"رموز البرمجة",
  "Build a website for my shop with a menu and a WhatsApp order button":"أنشئ موقعًا لمتجري فيه قائمة وزر طلب عبر واتساب","Make a one-page portfolio with my photo, skills and contact":"أنشئ ملف أعمال من صفحة واحدة بصورتي ومهاراتي وبيانات التواصل","Make a quiz game with 10 questions and a score":"أنشئ لعبة اختبار من 10 أسئلة مع نتيجة","Build a to-do list app that saves on this phone":"أنشئ تطبيق قائمة مهام يحفظ على هذا الهاتف","Make a birthday invitation page with a countdown":"أنشئ صفحة دعوة عيد ميلاد مع عدّ تنازلي"},
 es:{"Share site":"Compartir sitio","Run":"Ejecutar","Finished":"Terminado","Stopped after 5 seconds.":"Detenido tras 5 segundos.","No computer needed. Try one:":"No necesitas computadora. Prueba uno:","Saved. Send the file to anyone: it opens in any browser.":"Guardado. Envía el archivo a quien quieras: se abre en cualquier navegador.","Code symbols":"Símbolos de código",
  "Build a website for my shop with a menu and a WhatsApp order button":"Crea una web para mi tienda con menú y botón de pedido por WhatsApp","Make a one-page portfolio with my photo, skills and contact":"Haz un portafolio de una página con mi foto, habilidades y contacto","Make a quiz game with 10 questions and a score":"Haz un juego de preguntas con 10 preguntas y puntuación","Build a to-do list app that saves on this phone":"Crea una app de tareas que se guarde en este teléfono","Make a birthday invitation page with a countdown":"Haz una invitación de cumpleaños con cuenta regresiva"}
})) if(D[l]) Object.assign(D[l],v);

/* Agents (agents.js): Hindi, Arabic, Spanish. */
{ const K=["Agents", "Make your own AI agent", "+ Create agent", "Your agents", "Start from a template", "Chat", "Share", "New agent", "Create agent", "Save", "Back", "Delete", "Name", "What it does (one line)", "How it should work", "Agent created", "Link copied. Send it to anyone.", "Make your own AI agent: give it a name and a job. It can make files, search the web, remember you and use any model. Everything stays on this phone."], V={"hi": ["एजेंट", "अपना AI एजेंट बनाएँ", "+ एजेंट बनाएँ", "आपके एजेंट", "टेम्पलेट से शुरू करें", "चैट", "शेयर", "नया एजेंट", "एजेंट बनाएँ", "सेव करें", "वापस", "हटाएँ", "नाम", "यह क्या करता है (एक लाइन)", "इसे कैसे काम करना चाहिए", "एजेंट बन गया", "लिंक कॉपी हो गया। किसी को भी भेजें।", "अपना AI एजेंट बनाएँ: उसे नाम और काम दें। यह फ़ाइलें बना सकता है, वेब पर खोज सकता है, आपको याद रखता है और कोई भी मॉडल इस्तेमाल कर सकता है। सब कुछ इसी फ़ोन पर रहता है।"], "ar": ["الوكلاء", "أنشئ وكيل ذكاء اصطناعي خاصًا بك", "+ إنشاء وكيل", "وكلاؤك", "ابدأ من قالب", "دردشة", "مشاركة", "وكيل جديد", "إنشاء وكيل", "حفظ", "رجوع", "حذف", "الاسم", "ماذا يفعل (سطر واحد)", "كيف يجب أن يعمل", "تم إنشاء الوكيل", "تم نسخ الرابط. أرسله لأي شخص.", "أنشئ وكيل ذكاء اصطناعي خاصًا بك: امنحه اسمًا ومهمة. يمكنه إنشاء الملفات والبحث في الويب وتذكّرك واستخدام أي نموذج. كل شيء يبقى على هذا الهاتف."], "es": ["Agentes", "Crea tu propio agente de IA", "+ Crear agente", "Tus agentes", "Empieza con una plantilla", "Chat", "Compartir", "Nuevo agente", "Crear agente", "Guardar", "Atrás", "Eliminar", "Nombre", "Qué hace (una línea)", "Cómo debe trabajar", "Agente creado", "Enlace copiado. Envíalo a quien quieras.", "Crea tu propio agente de IA: dale un nombre y una tarea. Puede crear archivos, buscar en la web, recordarte y usar cualquier modelo. Todo se queda en este teléfono."]};
  for(const l in V) if(D[l]) K.forEach((k,i)=>{ if(!D[l][k]) D[l][k]=V[l][i]; }); }

/* Monthly and yearly Pro (plans.js): Hindi, Arabic, Spanish. */
{ const K=["Monthly or yearly on Revolut. Stop anytime.", "Pro", "Pro yearly", "Monthly", "2 months free", "Everything KC can do, for less than a coffee a month.", "The same Pro, paid once a year.", "Every new feature while you are subscribed", "Everything in Pro", "Two months free compared with monthly", "Why KC costs so little", "/ year", "Pro until {1}.", "Pro ends on {1}.", "Your Pro has ended.", "Pay again to keep it.", "That code has expired. Pay again to get a new one", "KC never resells model usage. You use the free models, or your own API key at the provider's own price, with nothing added on top. So you pay a small fee for the app, not for tokens, and the models stay free or at the provider's own price.", "Monthly Pro lasts 31 days from your code, yearly lasts 366 days. To renew, pay again and you get a new code. Nothing is ever charged automatically, so you stop simply by not paying."], V={"hi": ["Revolut पर मासिक या सालाना। जब चाहें बंद करें।", "Pro", "Pro सालाना", "मासिक", "2 महीने मुफ़्त", "KC की हर सुविधा, महीने में एक कॉफ़ी से भी कम में।", "वही Pro, साल में एक बार भुगतान।", "सब्सक्राइब रहने तक हर नई सुविधा", "Pro की सब कुछ", "मासिक की तुलना में 2 महीने मुफ़्त", "KC इतना सस्ता क्यों है", "/ साल", "Pro {1} तक।", "Pro {1} को खत्म होगा।", "आपका Pro खत्म हो गया है।", "इसे जारी रखने के लिए फिर से भुगतान करें।", "यह कोड खत्म हो चुका है। नया कोड पाने के लिए फिर से भुगतान करें", "KC मॉडल का इस्तेमाल दोबारा नहीं बेचता। आप मुफ़्त मॉडल या अपनी API key प्रदाता की अपनी कीमत पर इस्तेमाल करते हैं, ऊपर से कुछ नहीं जुड़ता। इसलिए आप ऐप के लिए छोटा शुल्क देते हैं, टोकन के लिए नहीं।", "मासिक Pro आपके कोड से 31 दिन चलता है, सालाना 366 दिन। रिन्यू करने के लिए फिर से भुगतान करें और नया कोड पाएँ। कुछ भी अपने-आप नहीं कटता, इसलिए बंद करना है तो बस भुगतान न करें।"], "ar": ["شهريًا أو سنويًا عبر Revolut. أوقفه متى شئت.", "Pro", "Pro سنوي", "شهري", "شهران مجانًا", "كل ما يقدّمه KC، بأقل من ثمن فنجان قهوة شهريًا.", "نفس Pro، بدفعة واحدة في السنة.", "كل ميزة جديدة طوال اشتراكك", "كل ما في Pro", "شهران مجانًا مقارنة بالشهري", "لماذا KC رخيص إلى هذا الحد", "/ سنة", "Pro حتى {1}.", "ينتهي Pro في {1}.", "انتهى اشتراك Pro.", "ادفع مجددًا للاستمرار.", "انتهت صلاحية هذا الرمز. ادفع مجددًا للحصول على رمز جديد", "لا يعيد KC بيع استخدام النماذج. تستخدم النماذج المجانية أو مفتاح API الخاص بك بسعر المزوّد نفسه، دون أي إضافة. لذلك تدفع رسمًا صغيرًا للتطبيق، لا للرموز.", "يستمر Pro الشهري 31 يومًا من رمزك، والسنوي 366 يومًا. للتجديد ادفع مجددًا واحصل على رمز جديد. لا يُخصم أي مبلغ تلقائيًا، فتتوقف ببساطة بعدم الدفع."], "es": ["Mensual o anual con Revolut. Cancela cuando quieras.", "Pro", "Pro anual", "Mensual", "2 meses gratis", "Todo lo que KC puede hacer, por menos que un café al mes.", "El mismo Pro, pagado una vez al año.", "Cada función nueva mientras estés suscrito", "Todo lo de Pro", "Dos meses gratis frente al pago mensual", "Por qué KC cuesta tan poco", "/ año", "Pro hasta el {1}.", "Pro termina el {1}.", "Tu Pro ha terminado.", "Paga de nuevo para mantenerlo.", "Ese código ha caducado. Paga de nuevo para recibir uno nuevo", "KC nunca revende el uso de modelos. Usas los modelos gratuitos o tu propia clave de API al precio del proveedor, sin recargos. Así que pagas una pequeña cuota por la app, no por los tokens.", "Pro mensual dura 31 días desde tu código; el anual, 366 días. Para renovar, paga de nuevo y recibes un código nuevo. Nunca se cobra nada automáticamente: para dejarlo, simplemente no pagues."]};
  for(const l in V) if(D[l]) K.forEach((k,i)=>{ D[l][k]=V[l][i]; }); }

{ const K=["Get KC Pro", "You have KC Pro", "You have Pro", "Build, code and run AI agents on your phone", "Yearly", "Features", "Free", "Chat with free AI models", "Your own API keys, no markup", "Files, PDFs, photos and voice", "Code and run on your phone", "Personal AI agents", "Studio: plan, build and spec", "Pursue goal mode, 3 tasks at once", "Earn desk: offers, leads, invoices", "Unlimited plugins and MCP", "Every new feature first", "Who pays for the AI?", "Free models", "Work with no key and no payment. They have daily limits set by the provider.", "Free keys", "Google, Groq and others give free API keys. Paste one in Settings for faster models.", "Paid models", "Top models like GPT, Claude and Gemini Pro charge for use. You add your own key and pay the provider directly, at their price. KC adds nothing on top.", "Pro pays for the app, not for AI usage. That is why it costs so little.", "Upgrade for {1}", "year", "month", "Renews only when you pay again. Nothing is charged automatically.", "Have a code? KC-…", "Activate", "Sync between devices: coming later.", "Payment is by Revolut on Revolut's own secure page. Your code works on any device.", "Your licence code arrives by email, usually within 24 hours. Paste it below."], V={"hi": ["KC Pro लें", "आपके पास KC Pro है", "आपके पास Pro है", "फ़ोन पर बनाएँ, कोड करें और AI एजेंट चलाएँ", "सालाना", "सुविधाएँ", "फ़्री", "मुफ़्त AI मॉडल से चैट", "अपनी API keys, कोई अतिरिक्त शुल्क नहीं", "फ़ाइलें, PDF, फ़ोटो और आवाज़", "फ़ोन पर कोड लिखें और चलाएँ", "निजी AI एजेंट", "Studio: प्लान, बिल्ड और स्पेक", "Pursue goal मोड, एक साथ 3 काम", "Earn desk: ऑफ़र, लीड, इनवॉइस", "असीमित प्लगइन और MCP", "हर नई सुविधा सबसे पहले", "AI का पैसा कौन देता है?", "मुफ़्त मॉडल", "बिना key और बिना भुगतान के चलते हैं। प्रदाता की दैनिक सीमा होती है।", "मुफ़्त keys", "Google, Groq और दूसरे मुफ़्त API keys देते हैं। तेज़ मॉडल के लिए Settings में डालें।", "पेड मॉडल", "GPT, Claude और Gemini Pro जैसे टॉप मॉडल इस्तेमाल का पैसा लेते हैं। आप अपनी key डालते हैं और सीधे प्रदाता को उसकी कीमत पर भुगतान करते हैं। KC ऊपर से कुछ नहीं जोड़ता।", "Pro ऐप का शुल्क है, AI इस्तेमाल का नहीं। इसीलिए यह इतना सस्ता है।", "{1} में अपग्रेड करें", "साल", "महीना", "फिर से भुगतान करने पर ही रिन्यू होता है। कुछ भी अपने-आप नहीं कटता।", "कोड है? KC-…", "चालू करें", "डिवाइसों के बीच सिंक: जल्द आ रहा है।", "भुगतान Revolut के अपने सुरक्षित पेज पर होता है। आपका कोड हर डिवाइस पर चलता है।", "आपका लाइसेंस कोड ईमेल से आता है, आमतौर पर 24 घंटे में। उसे नीचे पेस्ट करें।"], "ar": ["احصل على KC Pro", "لديك KC Pro", "لديك Pro", "ابنِ وبرمج وشغّل وكلاء الذكاء الاصطناعي على هاتفك", "سنوي", "الميزات", "مجاني", "الدردشة مع نماذج ذكاء اصطناعي مجانية", "مفاتيح API الخاصة بك، بلا رسوم إضافية", "الملفات وPDF والصور والصوت", "البرمجة والتشغيل على هاتفك", "وكلاء ذكاء اصطناعي شخصيون", "Studio: خطط وابنِ واكتب المواصفات", "وضع Pursue goal، 3 مهام معًا", "Earn desk: عروض وعملاء وفواتير", "إضافات وMCP بلا حدود", "كل ميزة جديدة أولًا", "من يدفع ثمن الذكاء الاصطناعي؟", "نماذج مجانية", "تعمل بلا مفتاح وبلا دفع. لها حدود يومية يضعها المزوّد.", "مفاتيح مجانية", "تقدّم Google وGroq وغيرها مفاتيح API مجانية. ألصق واحدًا في الإعدادات لنماذج أسرع.", "نماذج مدفوعة", "النماذج الكبرى مثل GPT وClaude وGemini Pro تتقاضى ثمن الاستخدام. تضيف مفتاحك وتدفع للمزوّد مباشرة بسعره. لا يضيف KC أي شيء.", "Pro هو ثمن التطبيق، لا استخدام الذكاء الاصطناعي. لهذا هو رخيص.", "اشترك مقابل {1}", "سنة", "شهر", "يتجدد فقط عندما تدفع مجددًا. لا يُخصم أي مبلغ تلقائيًا.", "لديك رمز؟ KC-…", "تفعيل", "المزامنة بين الأجهزة: قريبًا.", "الدفع عبر صفحة Revolut الآمنة. رمزك يعمل على أي جهاز.", "يصلك رمز الترخيص بالبريد، عادةً خلال 24 ساعة. ألصقه أدناه."], "es": ["Consigue KC Pro", "Tienes KC Pro", "Tienes Pro", "Crea, programa y usa agentes de IA en tu móvil", "Anual", "Funciones", "Gratis", "Chat con modelos de IA gratuitos", "Tus propias claves de API, sin recargo", "Archivos, PDF, fotos y voz", "Programa y ejecuta en tu móvil", "Agentes de IA personales", "Studio: planifica, construye y especifica", "Modo Pursue goal, 3 tareas a la vez", "Earn desk: ofertas, clientes, facturas", "Plugins y MCP ilimitados", "Cada función nueva primero", "¿Quién paga la IA?", "Modelos gratuitos", "Funcionan sin clave y sin pagar. Tienen límites diarios del proveedor.", "Claves gratuitas", "Google, Groq y otros dan claves de API gratis. Pega una en Ajustes para modelos más rápidos.", "Modelos de pago", "Los mejores modelos como GPT, Claude y Gemini Pro cobran por uso. Añades tu clave y pagas al proveedor directamente, a su precio. KC no añade nada.", "Pro paga la app, no el uso de IA. Por eso cuesta tan poco.", "Mejorar por {1}", "año", "mes", "Solo se renueva si pagas de nuevo. Nunca se cobra nada automáticamente.", "¿Tienes un código? KC-…", "Activar", "Sincronización entre dispositivos: próximamente.", "El pago se hace en la página segura de Revolut. Tu código funciona en cualquier dispositivo.", "Tu código de licencia llega por correo, normalmente en 24 horas. Pégalo abajo."]};
  for(const l in V) if(D[l]) K.forEach((k,i)=>{ D[l][k]=V[l][i]; }); }

{ const K=["Sign in to KC", "Free. Takes a few seconds.", "or", "Your email", "Email me a code", "6-digit code", "Your name (optional)", "Sign in", "Use another email", "Type a valid email.", "We sent a code to {1}.", "KC keeps your email, name, country, language and plan so we can run your account and support you. Your chats stay on your phone and are never uploaded. You can delete your account any time in the menu, under Account.", "Signed in as {1}", "Account", "Sign out", "Delete my account", "Deleting removes your email, name and plan from KC's customer list. Your chats stay on this phone.", "Delete your KC account? This cannot be undone.", "Your account is deleted", "Customers", "Loading…", "customers", "on Pro", "Download PDF", "Making the PDF…"], V={"hi": ["KC में साइन इन करें", "मुफ़्त। कुछ ही सेकंड लगते हैं।", "या", "आपका ईमेल", "मुझे कोड ईमेल करें", "6 अंकों का कोड", "आपका नाम (वैकल्पिक)", "साइन इन करें", "दूसरा ईमेल इस्तेमाल करें", "सही ईमेल लिखें।", "हमने {1} पर कोड भेजा है।", "KC आपका ईमेल, नाम, देश, भाषा और प्लान रखता है ताकि आपका अकाउंट चला सके और मदद कर सके। आपकी चैट आपके फ़ोन पर ही रहती है और कभी अपलोड नहीं होती। आप कभी भी मेनू में Account से अपना अकाउंट मिटा सकते हैं।", "{1} के रूप में साइन इन", "अकाउंट", "साइन आउट", "मेरा अकाउंट मिटाएँ", "मिटाने से आपका ईमेल, नाम और प्लान KC की ग्राहक सूची से हट जाता है। आपकी चैट इस फ़ोन पर रहती है।", "अपना KC अकाउंट मिटाएँ? यह वापस नहीं होगा।", "आपका अकाउंट मिट गया", "ग्राहक", "लोड हो रहा है…", "ग्राहक", "Pro पर", "PDF डाउनलोड करें", "PDF बन रही है…"], "ar": ["سجّل الدخول إلى KC", "مجاني. يستغرق ثوانٍ.", "أو", "بريدك الإلكتروني", "أرسل لي رمزًا", "رمز من 6 أرقام", "اسمك (اختياري)", "تسجيل الدخول", "استخدم بريدًا آخر", "اكتب بريدًا صحيحًا.", "أرسلنا رمزًا إلى {1}.", "يحتفظ KC ببريدك واسمك وبلدك ولغتك وخطتك لتشغيل حسابك ومساعدتك. محادثاتك تبقى على هاتفك ولا تُرفع أبدًا. يمكنك حذف حسابك في أي وقت من القائمة، تحت الحساب.", "تم تسجيل الدخول باسم {1}", "الحساب", "تسجيل الخروج", "احذف حسابي", "الحذف يزيل بريدك واسمك وخطتك من قائمة عملاء KC. محادثاتك تبقى على هذا الهاتف.", "حذف حسابك في KC؟ لا يمكن التراجع.", "تم حذف حسابك", "العملاء", "جارٍ التحميل…", "عملاء", "على Pro", "تنزيل PDF", "جارٍ إنشاء PDF…"], "es": ["Inicia sesión en KC", "Gratis. Tarda unos segundos.", "o", "Tu correo", "Envíame un código", "Código de 6 dígitos", "Tu nombre (opcional)", "Iniciar sesión", "Usar otro correo", "Escribe un correo válido.", "Enviamos un código a {1}.", "KC guarda tu correo, nombre, país, idioma y plan para gestionar tu cuenta y ayudarte. Tus chats se quedan en tu móvil y nunca se suben. Puedes borrar tu cuenta cuando quieras en el menú, en Cuenta.", "Sesión iniciada como {1}", "Cuenta", "Cerrar sesión", "Borrar mi cuenta", "Al borrarla se quitan tu correo, nombre y plan de la lista de clientes de KC. Tus chats se quedan en este móvil.", "¿Borrar tu cuenta de KC? No se puede deshacer.", "Tu cuenta se ha borrado", "Clientes", "Cargando…", "clientes", "con Pro", "Descargar PDF", "Creando el PDF…"]};
  for(const l in V) if(D[l]) K.forEach((k,i)=>{ D[l][k]=V[l][i]; }); }

{ const K=["Resume", "Edit", "Design", "Job match", "Tracker", "Start from your old CV", "Paste your old CV, LinkedIn About and jobs, or just write about yourself in any language. KC fills everything in.", "Paste here", "Fill my resume", "Working…", "About you", "Full name", "Summary", "Experience", "Education", "Skills", "Languages", "Add a job", "Add education", "Remove", "See my resume", "Download PDF", "Download Word", "Classic is free. Modern, Executive, Compact and Bold come with Pro.", "One column, standard fonts and real text: what job sites' screening software reads best. If a site asks for Word, send the Word file.", "Check against a job ad", "Paste the job ad. KC shows which of its key words your resume already has and which are missing.", "Paste the job ad here", "Check", "of the job ad's key words are in your resume", "Already there", "Missing", "Add only the ones that are true for you.", "Tailor my resume to this job", "Track your applications", "Company", "Role", "Add", "Applied", "Interview", "Offer", "Rejected", "Done. Check every detail before you send it."], V={"hi": ["रिज़्यूमे", "बदलें", "डिज़ाइन", "नौकरी से मिलान", "ट्रैकर", "अपने पुराने CV से शुरू करें", "अपना पुराना CV, LinkedIn का About और नौकरियाँ पेस्ट करें, या किसी भी भाषा में अपने बारे में लिखें। KC सब भर देगा।", "यहाँ पेस्ट करें", "मेरा रिज़्यूमे भरें", "काम हो रहा है…", "आपके बारे में", "पूरा नाम", "सारांश", "अनुभव", "शिक्षा", "कौशल", "भाषाएँ", "नौकरी जोड़ें", "शिक्षा जोड़ें", "हटाएँ", "मेरा रिज़्यूमे देखें", "PDF डाउनलोड करें", "Word डाउनलोड करें", "Classic मुफ़्त है। Modern, Executive, Compact और Bold Pro के साथ मिलते हैं।", "एक कॉलम, सामान्य फ़ॉन्ट और असली टेक्स्ट: जॉब साइटों का स्क्रीनिंग सॉफ़्टवेयर यही सबसे अच्छा पढ़ता है। अगर साइट Word माँगे, तो Word फ़ाइल भेजें।", "नौकरी के विज्ञापन से मिलाएँ", "नौकरी का विज्ञापन पेस्ट करें। KC दिखाएगा कि उसके मुख्य शब्दों में से कौन से आपके रिज़्यूमे में हैं और कौन से नहीं।", "नौकरी का विज्ञापन यहाँ पेस्ट करें", "जाँचें", "विज्ञापन के मुख्य शब्द आपके रिज़्यूमे में हैं", "पहले से हैं", "नहीं हैं", "सिर्फ़ वही जोड़ें जो आप पर सच में लागू हों।", "मेरा रिज़्यूमे इस नौकरी के लिए ढालें", "अपने आवेदन ट्रैक करें", "कंपनी", "पद", "जोड़ें", "आवेदन किया", "इंटरव्यू", "ऑफ़र", "अस्वीकृत", "हो गया। भेजने से पहले हर जानकारी जाँच लें।"], "ar": ["السيرة الذاتية", "تعديل", "التصميم", "مطابقة الوظيفة", "المتابعة", "ابدأ من سيرتك القديمة", "الصق سيرتك القديمة أو نبذة LinkedIn ووظائفك، أو اكتب عن نفسك بأي لغة. سيملأ KC كل شيء.", "الصق هنا", "املأ سيرتي الذاتية", "جارٍ العمل…", "عنك", "الاسم الكامل", "الملخص", "الخبرة", "التعليم", "المهارات", "اللغات", "أضف وظيفة", "أضف تعليمًا", "حذف", "اعرض سيرتي الذاتية", "تنزيل PDF", "تنزيل Word", "التصميم الكلاسيكي مجاني. Modern وExecutive وCompact وBold مع Pro.", "عمود واحد وخطوط قياسية ونص حقيقي: هذا ما تقرؤه برامج فرز مواقع التوظيف بأفضل شكل. إذا طلب الموقع Word فأرسل ملف Word.", "طابقها مع إعلان وظيفة", "الصق إعلان الوظيفة. سيُظهر KC الكلمات المهمة الموجودة في سيرتك والناقصة منها.", "الصق إعلان الوظيفة هنا", "تحقق", "من الكلمات المهمة في الإعلان موجودة في سيرتك", "موجودة", "ناقصة", "أضف فقط ما ينطبق عليك فعلًا.", "كيّف سيرتي لهذه الوظيفة", "تابع طلباتك", "الشركة", "المنصب", "إضافة", "تم التقديم", "مقابلة", "عرض", "مرفوض", "تم. راجع كل التفاصيل قبل الإرسال."], "es": ["Currículum", "Editar", "Diseño", "Encaje con la oferta", "Seguimiento", "Empieza desde tu CV antiguo", "Pega tu CV antiguo, tu Acerca de y empleos de LinkedIn, o escribe sobre ti en cualquier idioma. KC lo rellena todo.", "Pega aquí", "Rellenar mi currículum", "Trabajando…", "Sobre ti", "Nombre completo", "Resumen", "Experiencia", "Formación", "Habilidades", "Idiomas", "Añadir empleo", "Añadir formación", "Quitar", "Ver mi currículum", "Descargar PDF", "Descargar Word", "Classic es gratis. Modern, Executive, Compact y Bold vienen con Pro.", "Una columna, fuentes estándar y texto real: lo que mejor leen los programas de selección de los portales de empleo. Si piden Word, envía el archivo Word.", "Compáralo con una oferta", "Pega la oferta. KC muestra qué palabras clave ya tiene tu currículum y cuáles faltan.", "Pega la oferta aquí", "Comprobar", "de las palabras clave de la oferta están en tu currículum", "Ya están", "Faltan", "Añade solo las que sean ciertas para ti.", "Adaptar mi currículum a esta oferta", "Sigue tus candidaturas", "Empresa", "Puesto", "Añadir", "Enviada", "Entrevista", "Oferta", "Rechazada", "Listo. Revisa cada dato antes de enviarlo."]};
  for(const l in V) if(D[l]) K.forEach((k,i)=>{ D[l][k]=V[l][i]; }); }

/* Keys with {1}: compiled once into a regex per language. */
const PAT={};
for(const l of Object.keys(D)){ PAT[l]=Object.keys(D[l]).filter(k=>k.includes("{1}")).map(k=>{
  const [a,b]=k.split("{1}"); const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return {re:new RegExp("^"+esc(a)+"(.+?)"+esc(b)+"$"), to:D[l][k]}; }); }

function pick(){
  /* ?lang=xx from a landing page picks the language and remembers it */
  try{ const q=new URLSearchParams(location.search).get("lang"); if(q&&(q==="en"||D[q])){ localStorage.setItem("kc-lang",q); return q; } }catch(e){}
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
    else m.addedNodes.forEach(walk); }
    chips(false); }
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
  apply(); renderRow(); chips(true);
}

/* A language button on the home and welcome screens, so nobody has to dig through Settings.
   It is the phone's own picker (a <select>) dressed as a button, with each language in its
   own script. The line above it says what matters most: typing works in any language anyway. */
const GLOBE='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>';
function chipHtml(){
  return `<p class="kc-anylang">Type or speak in any language. KC answers in yours.</p>`+
    `<label class="kc-langbtn" data-noi18n>${GLOBE}<span>${LANGS[lang]}</span><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`+
    `<select aria-label="Language">${Object.keys(LANGS).map(k=>`<option value="${k}"${k===lang?" selected":""}>${LANGS[k]}</option>`).join("")}</select></label>`;
}
function chips(redraw){
  for(const [sel,after] of [["#thread .empty",".hello"],["#welcome .wcard","p"]]){
    const host=document.querySelector(sel); if(!host) continue;
    let bar=host.querySelector(":scope > .kc-langbar");
    if(bar&&!redraw) continue;
    if(!bar){ bar=document.createElement("div"); bar.className="kc-langbar";
      const ref=host.querySelector(after); ref?ref.after(bar):host.appendChild(bar); }
    bar.innerHTML=chipHtml();
    bar.querySelector("select").addEventListener("change",e=>set(e.target.value));
  }
}

/* Voice typing listens for one language at a time: the one picked here, or the phone's own. */
function speechLang(){
  const phone=navigator.language||"en-US";
  let chosen=null; try{ chosen=localStorage.getItem("kc-lang"); }catch(e){}
  if(!chosen||phone.slice(0,2).toLowerCase()===lang) return phone;
  return SPEECH[lang]||phone;
}
/* Read aloud picks a voice by the script of the text itself, so a Hindi answer is not read
   by an English voice. Latin-script text uses the screen language. */
function textLang(text){
  const t=String(text||"");
  if(/[\u0600-\u06FF]/.test(t)) return /[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06D2]/.test(t)?"ur-PK":"ar-SA";
  if(/[\u0900-\u097F]/.test(t)) return "hi-IN";
  if(/[\u0980-\u09FF]/.test(t)) return "bn-IN";
  if(/[\u3040-\u30FF]/.test(t)) return "ja-JP";
  if(/[\uAC00-\uD7AF]/.test(t)) return "ko-KR";
  if(/[\u4E00-\u9FFF]/.test(t)) return "zh-CN";
  if(/[\u0400-\u04FF]/.test(t)) return "ru-RU";
  if(/[\u0590-\u05FF]/.test(t)) return "he-IL";
  if(/[\u0E00-\u0E7F]/.test(t)) return "th-TH";
  if(/[\u0370-\u03FF]/.test(t)) return "el-GR";
  if(/[\u0B80-\u0BFF]/.test(t)) return "ta-IN";
  return SPEECH[lang]||navigator.language||"en-US";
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
html[dir=rtl] #thread .msg .b{unicode-bidi:plaintext;text-align:start}
.kc-langbar{display:flex;flex-direction:column;align-items:center;gap:8px;margin:6px auto 14px}
.kc-anylang{margin:0;font-size:13.5px;color:var(--muted,#777);text-align:center;line-height:1.4}
.kc-langbtn{position:relative;display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid var(--line,#ddd);border-radius:999px;font-size:13.5px;cursor:pointer;color:inherit;background:var(--bg,transparent)}
.kc-langbtn select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.kc-langbtn:focus-within{outline:2px solid var(--accent,#2563eb);outline-offset:2px}`;
document.head.appendChild(css);

function start(){
  apply(); renderRow(); chips(false);
  mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();

window.kcI18n={t, set, get lang(){ return lang; }, langs:LANGS, look, speechLang, textLang};
})();
