/* OcoaBay web chat widget — talks to /api/agent. Bilingual, persists the conversation id in
   sessionStorage. Injected site-wide by the Pages middleware. Requires a quick name/email/phone
   registration before the first message, so every conversation is tied to a real contact. */
(function () {
  "use strict";
  if (window.__ocoaChat) return; window.__ocoaChat = true;
  if (document.getElementById("ocoa-chat-btn")) return;

  // The site has no reliable per-page language marker (no <html lang>, no body class, no
  // hreflang — checked directly, none exist), so language is inferred from the URL's first path
  // segment against these known Spanish/English slug lists. Whichever list matches WINS over any
  // language remembered earlier in the session — otherwise a visitor who starts on the English
  // homepage (which saves "en") gets stuck in English forever after clicking through to Spanish
  // pages, since sessionStorage was being checked before the current page's own slug. Saved
  // language is now only a fallback for language-neutral utility pages (cart, checkout, book…).
  var ES_SLUGS = { inicio:1,"regalos-corporativos":1,"eventos-corporativos":1,mision:1,fundadores:1,sostenibilidad:1,comunidad:1,"media-spa":1,vino:1,experiencias:1,
    "experiencia-completa":1,"tour-de-vinos-cata":1,"playa-y-piscina":1,gastronomia:1,jardin:1,evento:1,residencias:1,
    bienestar:1,reservacion:1,contacto:1,blog:1,"sesiones-de-fotos":1,documental:1 };
  var EN_SLUGS = { founders:1,community:1,"contact-us":1,events:1,experiences:1,"full-ocoabay-experience":1,
    garden:1,gastronomy:1,"our-legacy":1,reservation:1,residences:1,sustainability:1,wellness:1,beachandpool:1,en:1,
    wine:1,"wine-tour-tasting":1,media:1,documentary:1,"privacy-policy":1,"terms-of-use":1 };
  var seg = (location.pathname.split("/").filter(Boolean)[0] || "").toLowerCase();
  var qLang = new URLSearchParams(location.search).get("lang");
  var savedLang = sessionStorage.getItem("ocoa_lang");
  var lang;
  // The server now stamps every page with the visitor's language (data-ocoa-lang): it wins when present.
  var pageLang = document.documentElement.getAttribute("data-ocoa-lang");
  if (qLang === "es" || qLang === "en") lang = qLang;
  else if (pageLang === "es" || pageLang === "en") lang = pageLang;
  else if (ES_SLUGS[seg]) lang = "es";
  else if (seg === "" || EN_SLUGS[seg]) lang = "en";
  // Pages rendered by the worker (blog, landings) set a real <html lang>; the old static pages all say
  // en-US, so only a Spanish value is trusted here.
  else if (/^es/i.test(document.documentElement.lang || "")) lang = "es";
  else if (savedLang === "es" || savedLang === "en") lang = savedLang;
  else lang = "en";
  sessionStorage.setItem("ocoa_lang", lang);

  var T = lang === "es"
    ? { title: "Asistente OcoaBay", greet: "¡Hola! ¿Cómo podemos ayudarte hoy? Puedo ayudarte a comprar nuestros vinos en línea, reservar una visita a la bodega, o reservar nuestro tour de cata de vinos.", ph: "Escribe un mensaje…", send: "Enviar", err: "Error de red. Intenta de nuevo.",
        regIntro: "Antes de comenzar, cuéntanos quién eres:", name: "Nombre completo", email: "Correo electrónico", phone: "Teléfono", start: "Comenzar chat", regErr: "Completa nombre, correo y teléfono." }
    : { title: "OcoaBay Assistant", greet: "Hi! How can we help you today? I can help you shop our wines online, book a visit to the winery, or reserve our wine tasting tour.", ph: "Type a message…", send: "Send", err: "Network error. Please try again.",
        regIntro: "Before we start, tell us who you are:", name: "Full name", email: "Email", phone: "Phone", start: "Start chat", regErr: "Please fill in name, email, and phone." };

  var convId = sessionStorage.getItem("ocoa_conv") || null;
  var reg = { name: sessionStorage.getItem("ocoa_chat_name") || "", email: sessionStorage.getItem("ocoa_chat_email") || "", phone: sessionStorage.getItem("ocoa_chat_phone") || "" };
  var registered = !!(reg.email);

  // Deep link from a confirmation email's "Continue in chat" button (?chat=1&kind=&ref=&name=&email=).
  // Pre-registers the customer and tags the conversation with the order/reservation reference so
  // it shows up correctly in the admin panel, instead of making them re-explain who they are.
  var qp = new URLSearchParams(location.search);
  var deepLinkOpen = qp.get("chat") === "1";
  var deepRef = (qp.get("ref") || "").trim();
  var deepKind = (qp.get("kind") || "").trim();
  if (deepLinkOpen) {
    var dEmail = (qp.get("email") || "").trim();
    if (dEmail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dEmail)) {
      reg = { name: (qp.get("name") || "").trim() || reg.name, email: dEmail, phone: reg.phone };
      sessionStorage.setItem("ocoa_chat_name", reg.name);
      sessionStorage.setItem("ocoa_chat_email", reg.email);
      sessionStorage.setItem("ocoa_chat_phone", reg.phone);
      registered = true;
    }
    if (deepRef) { sessionStorage.setItem("ocoa_chat_ref", deepRef); sessionStorage.setItem("ocoa_chat_ref_kind", deepKind); }
  }
  var pendingRef = sessionStorage.getItem("ocoa_chat_ref") || "";
  var pendingRefKind = sessionStorage.getItem("ocoa_chat_ref_kind") || "";
  function refSentence(kind, ref) {
    if (!ref) return "";
    var es = lang === "es";
    if (kind === "order") return es ? "Hola, tengo una pregunta sobre mi pedido #" + ref : "Hi, I have a question about my order #" + ref;
    if (kind === "reservation") return es ? "Hola, tengo una pregunta sobre mi reserva #" + ref : "Hi, I have a question about my reservation #" + ref;
    return "";
  }

  var btn = document.createElement("button");
  btn.id = "ocoa-chat-btn"; btn.setAttribute("aria-label", T.title);
  btn.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM9 11H7V9h2v2zm4 0h-2V9h2v2zm4 0h-2V9h2v2z"/></svg>';
  document.body.appendChild(btn);

  // WhatsApp (messages only) shortcut above the chat button; the 849 number is for calls.
  var wa = document.createElement("a");
  wa.id = "ocoa-wa-btn"; wa.target = "_blank"; wa.rel = "noopener";
  wa.href = "https://wa.me/18098661007?text=" + encodeURIComponent(lang === "es" ? "Hola OcoaBay, quisiera información." : "Hi OcoaBay, I'd like some information.");
  wa.setAttribute("aria-label", lang === "es" ? "Escríbenos por WhatsApp" : "Message us on WhatsApp");
  wa.title = lang === "es" ? "WhatsApp (solo mensajes)" : "WhatsApp (messages only)";
  wa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2C2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.3-18.1C18.1 1.5 15.1.3 12 .3 5.5.3.3 5.5.3 12c0 2.1.5 4.1 1.6 5.9L.2 23.8l6.1-1.6c1.7.9 3.7 1.4 5.7 1.4 6.5 0 11.7-5.2 11.7-11.7 0-3.1-1.2-6.1-3.4-8.3z"/></svg>';
  document.body.appendChild(wa);

  var box = document.createElement("div");
  box.id = "ocoa-chat";
  box.innerHTML =
    '<div class="ocoa-chat-h"><strong>' + T.title + '</strong><button id="ocoa-chat-x" aria-label="close">&times;</button></div>' +
    '<div class="ocoa-chat-reg" id="ocoa-chat-reg" style="display:none">' +
      '<p>' + T.regIntro + '</p>' +
      '<input id="ocoa-reg-name" placeholder="' + T.name + '" autocomplete="name">' +
      '<input id="ocoa-reg-email" type="email" placeholder="' + T.email + '" autocomplete="email">' +
      '<input id="ocoa-reg-phone" placeholder="' + T.phone + '" autocomplete="tel">' +
      '<div class="err" id="ocoa-reg-err"></div>' +
      '<button id="ocoa-reg-go">' + T.start + '</button>' +
    '</div>' +
    '<div class="ocoa-chat-body" id="ocoa-chat-body" style="display:none"></div>' +
    '<div class="ocoa-chat-typing" id="ocoa-chat-typing" style="display:none">…</div>' +
    '<form class="ocoa-chat-f" id="ocoa-chat-f" style="display:none"><input id="ocoa-chat-in" placeholder="' + T.ph + '" autocomplete="off"><button type="submit">' + T.send + "</button></form>";
  document.body.appendChild(box);

  var regBox = box.querySelector("#ocoa-chat-reg");
  var body = box.querySelector("#ocoa-chat-body");
  var form = box.querySelector("#ocoa-chat-f");
  var input = box.querySelector("#ocoa-chat-in");
  var typing = box.querySelector("#ocoa-chat-typing");
  var greeted = false;

  function esc(s) { return (s || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function linkify(s) {
    return esc(s).replace(/(https?:\/\/[^\s]+)/g, function (url) {
      var trail = "";
      while (url && /[).,!?;:\]]$/.test(url)) { trail = url.slice(-1) + trail; url = url.slice(0, -1); }
      return '<a href="' + url + '">' + url + "</a>" + trail;
    });
  }
  function boldify(s) { return s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
  function add(role, text) {
    var m = document.createElement("div"); m.className = "ocoa-m " + (role === "user" ? "u" : "a");
    m.innerHTML = '<div class="b">' + boldify(linkify(text)) + "</div>"; body.appendChild(m); body.scrollTop = body.scrollHeight;
  }
  function money(cents, currency) {
    return new Intl.NumberFormat(lang === "es" ? "es-DO" : "en-US", { style: "currency", currency: currency || "USD" }).format((cents || 0) / 100);
  }

  // Real, DB-backed single-select choices (see list_options in functions/_lib/agent.js) — never
  // hardcoded text buttons. Selecting one either continues the booking flow (service) or adds the
  // exact product to the real server-side cart (product), both re-validated by their own backend.
  function addOptions(kind, items) {
    if (!items || !items.length) return;
    var wrap = document.createElement("div"); wrap.className = "ocoa-m a";
    var html = '<div class="b"><div class="ocoa-opts" role="group">';
    items.forEach(function (it, i) {
      var priceStr = it.price_cents != null ? money(it.price_cents, it.currency) : (it.note || (lang === "es" ? "Consultar precio" : "Ask for pricing"));
      html += '<button type="button" class="ocoa-opt" data-idx="' + i + '"><span class="ocoa-opt-label">' + esc(it.label) + '</span><span class="ocoa-opt-price">' + esc(priceStr) + "</span></button>";
    });
    html += '</div><div class="ocoa-opt-status" style="display:none"></div></div>';
    wrap.innerHTML = html; body.appendChild(wrap); body.scrollTop = body.scrollHeight;

    var statusEl = wrap.querySelector(".ocoa-opt-status");
    var buttons = wrap.querySelectorAll(".ocoa-opt");
    function lock(selectedIdx) {
      buttons.forEach(function (b, i) { b.disabled = true; b.classList.add(i === selectedIdx ? "sel" : "dim"); });
    }
    buttons.forEach(function (btn) {
      btn.onclick = function () {
        var it = items[parseInt(btn.getAttribute("data-idx"), 10)];
        lock(parseInt(btn.getAttribute("data-idx"), 10));
        statusEl.style.display = "block";
        if (kind === "product") selectProduct(it, statusEl); else selectService(it, statusEl);
      };
    });
  }

  function selectService(it, statusEl) {
    statusEl.textContent = (lang === "es" ? "Seleccionado: " : "Selected: ") + it.label;
    sendMessage(lang === "es" ? "Me gustaría reservar: " + it.label : "I'd like to book: " + it.label);
  }

  function selectProduct(it, statusEl) {
    statusEl.textContent = lang === "es" ? "Agregando…" : "Adding…";
    fetch("/api/cart", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add", product_id: it.id, qty: 1 }) })
      .then(function (r) { return r.json(); })
      .then(function (c) {
        if (c.error) { statusEl.textContent = lang === "es" ? "No se pudo agregar al carrito." : "Could not add to cart."; return; }
        // Server is authoritative on price — read it back from the real cart line, don't trust the chat's own cached price.
        var line = (c.lines || []).filter(function (l) { return l.product_id === it.id; }).pop();
        var priceStr = money(line ? line.price_cents : it.price_cents, c.currency);
        statusEl.innerHTML = (lang === "es" ? "Agregado al carrito: " : "Added to cart: ") + esc(it.label) + " — " + esc(priceStr) +
          '<br><a href="/cart/">' + (lang === "es" ? "Ver carrito" : "View cart") + '</a> &middot; <a href="/checkout/">' + (lang === "es" ? "Finalizar compra" : "Checkout") + "</a>";
        sendMessage(lang === "es" ? "Agregué al carrito: " + it.label : "I added to my cart: " + it.label);
      })
      .catch(function () { statusEl.textContent = lang === "es" ? "Error de red." : "Network error."; });
  }

  function showChat() {
    regBox.style.display = "none"; body.style.display = "block"; form.style.display = "flex";
    if (!greeted) { add("assistant", T.greet); greeted = true; }
    input.focus();
  }

  box.querySelector("#ocoa-reg-go").onclick = function () {
    var name = box.querySelector("#ocoa-reg-name").value.trim();
    var email = box.querySelector("#ocoa-reg-email").value.trim();
    var phone = box.querySelector("#ocoa-reg-phone").value.trim();
    var err = box.querySelector("#ocoa-reg-err");
    if (!name || !email || !phone || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = T.regErr; return; }
    err.textContent = "";
    reg = { name: name, email: email, phone: phone };
    sessionStorage.setItem("ocoa_chat_name", name); sessionStorage.setItem("ocoa_chat_email", email); sessionStorage.setItem("ocoa_chat_phone", phone);
    registered = true;
    showChat();
  };

  function open() {
    box.classList.add("open"); btn.style.display = "none";
    if (registered) showChat(); else { regBox.style.display = "block"; box.querySelector("#ocoa-reg-name").focus(); }
  }
  function close() { box.classList.remove("open"); btn.style.display = "block"; }
  btn.onclick = open;
  box.querySelector("#ocoa-chat-x").onclick = close;

  if (deepLinkOpen) {
    open();
    if (!convId) {
      var prefill = refSentence(pendingRefKind, pendingRef);
      if (prefill) input.value = prefill;
    }
  }

  function sendMessage(text) {
    add("user", text); input.value = ""; input.disabled = true; typing.style.display = "block";
    fetch("/api/agent", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, conversation_id: convId, lang: lang, name: reg.name, email: reg.email, phone: reg.phone, ref: pendingRef, ref_kind: pendingRefKind }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        typing.style.display = "none"; input.disabled = false; input.focus();
        if (d.conversation_id) { convId = d.conversation_id; sessionStorage.setItem("ocoa_conv", convId); }
        add("assistant", d.reply || T.err);
        if (d.options && d.options.items && d.options.items.length) addOptions(d.options.kind, d.options.items);
      })
      .catch(function () { typing.style.display = "none"; input.disabled = false; add("assistant", T.err); });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim(); if (!text) return;
    sendMessage(text);
  });
})();
