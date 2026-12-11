/* OcoaBay storefront — cart, side-drawer, coupon, totals, checkout, order, account links.
   Backend: /api/cart, /api/checkout, /api/order, /api/auth. Money in cents. */
(function () {
  "use strict";
  // Language comes from the page (the middleware sets data-ocoa-lang from the visitor's saved choice).
  var de = document.documentElement;
  var LANG = (de.getAttribute("data-ocoa-lang") || de.lang || "en").slice(0, 2) === "es" ? "es" : "en";
  var T = {
    en: { yourCart: "Your Cart", close: "Close", loading: "Loading…", empty: "Your cart is empty.", emptyPage: "Your cart is currently empty.",
      returnShop: "Return to shop", subtotal: "Subtotal", viewCart: "View cart", checkout: "Checkout", addFail: "Could not add to cart",
      discount: "Discount", shipping: "Shipping (Distrito Nacional)", free: "Free", tax: "Tax (ITBIS)", total: "Total", outStock: "Out of stock", onlyLeft: "Only {n} left",
      product: "Product", price: "Price", qty: "Qty", coupon: "Coupon code", apply: "Apply", proceed: "Proceed to checkout", couponOk: "Coupon applied",
      payFail: "Card payment couldn't start. Please try again in a moment, or contact us: WhatsApp ", placeOrder: "Place order", payNow: "Pay now",
      payHint: "Enter your details, then pay securely by card (Stripe).", processing: "Processing…", paymentFailed: "Payment failed.",
      needName: "Please enter your name.", needEmail: "Please enter a valid email.", needPhone: "Please enter your phone / WhatsApp number so we can coordinate delivery.", needAddress: "Please enter a delivery address, or choose pickup.", pickup: "Pickup", placing: "Placing order…", orderFail: "Could not place order.",
      network: "Network error.", noOrder: "No order specified.", notFound: "Order not found.", thanks: "Thank you, {name}!",
      received: "Order {id} received. A confirmation was sent to {email}.", continueShop: "Continue shopping", remove: "Remove", buying: "Going to checkout…" },
    es: { yourCart: "Tu carrito", close: "Cerrar", loading: "Cargando…", empty: "Tu carrito está vacío.", emptyPage: "Tu carrito está vacío.",
      returnShop: "Volver a la tienda", subtotal: "Subtotal", viewCart: "Ver carrito", checkout: "Finalizar compra", addFail: "No se pudo añadir al carrito",
      discount: "Descuento", shipping: "Envío (Distrito Nacional)", free: "Gratis", tax: "Impuesto (ITBIS)", total: "Total", outStock: "Agotado", onlyLeft: "Solo quedan {n}",
      product: "Producto", price: "Precio", qty: "Cant.", coupon: "Código de cupón", apply: "Aplicar", proceed: "Continuar al pago", couponOk: "Cupón aplicado",
      payFail: "No se pudo iniciar el pago con tarjeta. Inténtalo de nuevo en un momento o contáctanos: WhatsApp ", placeOrder: "Realizar pedido", payNow: "Pagar ahora",
      payHint: "Ingresa tus datos y luego paga de forma segura con tarjeta (Stripe).", processing: "Procesando…", paymentFailed: "El pago no se completó.",
      needName: "Por favor escribe tu nombre.", needEmail: "Por favor escribe un correo válido.", needPhone: "Por favor escribe tu teléfono / WhatsApp para coordinar la entrega.", needAddress: "Escribe la dirección de entrega o elige recoger el pedido.", pickup: "Recogida", placing: "Realizando pedido…", orderFail: "No se pudo realizar el pedido.",
      network: "Error de conexión.", noOrder: "No se indicó ningún pedido.", notFound: "Pedido no encontrado.", thanks: "¡Gracias, {name}!",
      received: "Recibimos tu pedido {id}. Enviamos la confirmación a {email}.", continueShop: "Seguir comprando", remove: "Quitar", buying: "Yendo al pago…" },
  }[LANG];
  var tt = function (k, v) { return String(T[k]).replace(/\{(\w+)\}/g, function (_, n) { return v && v[n] != null ? v[n] : ""; }); };
  var money = function (c, cur) { return new Intl.NumberFormat(LANG === "es" ? "es-DO" : "en-US", { style: "currency", currency: cur || "USD" }).format((c || 0) / 100); };
  function api(url, body) {
    return fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body) }
      : { credentials: "same-origin" }).then(function (r) { return r.json(); });
  }
  function setBadge(n) {
    document.querySelectorAll(".xoo-wsc-items-count,[data-ocoa-count]").forEach(function (el) { el.textContent = n; });
  }
  function toast(msg) {
    var t = document.createElement("div"); t.className = "ocoa-toast"; t.textContent = msg;
    document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, 2000);
  }

  // ---------- side drawer ----------
  var drawer;
  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement("div");
    drawer.id = "ocoa-drawer";
    drawer.innerHTML = '<div class="ocoa-drawer-bg"></div><aside class="ocoa-drawer-panel">' +
      '<header><span>' + T.yourCart + '</span><button class="ocoa-drawer-x" aria-label="' + T.close + '">×</button></header>' +
      '<div class="ocoa-drawer-body"></div></aside>';
    document.body.appendChild(drawer);
    drawer.querySelector(".ocoa-drawer-bg").addEventListener("click", closeDrawer);
    drawer.querySelector(".ocoa-drawer-x").addEventListener("click", closeDrawer);
    return drawer;
  }
  function openDrawer() { ensureDrawer(); drawer.classList.add("open"); renderDrawer(); }
  function closeDrawer() { if (drawer) drawer.classList.remove("open"); }
  function renderDrawer() {
    var body = drawer.querySelector(".ocoa-drawer-body");
    body.innerHTML = '<p class="ocoa-cart-loading">' + T.loading + '</p>';
    api("/api/cart").then(function (c) {
      if (!c.lines || !c.lines.length) { body.innerHTML = '<p style="padding:24px;text-align:center">' + T.empty + '</p>'; return; }
      body.innerHTML = c.lines.map(function (l) {
        return '<div class="ocoa-dl" data-pid="' + l.product_id + '">' + (l.image ? '<img src="' + l.image + '">' : "") +
          '<div class="ocoa-dl-info"><strong>' + l.name + "</strong><span>" + l.qty + " × " + money(l.price_cents, c.currency) + "</span></div>" +
          '<button class="ocoa-rm" data-act="rm" aria-label="' + T.remove + '">×</button></div>';
      }).join("") +
        '<div class="ocoa-dl-foot"><div class="ocoa-totals"><span>' + T.subtotal + '</span><strong>' + money(c.subtotal_cents, c.currency) + "</strong></div>" +
        '<a class="ocoa-btn" href="/cart/">' + T.viewCart + '</a><a class="ocoa-btn ocoa-btn-primary" href="/checkout/">' + T.checkout + '</a></div>';
      body.querySelectorAll("button[data-act=rm]").forEach(function (b) {
        b.addEventListener("click", function () {
          api("/api/cart", { action: "remove", product_id: parseInt(b.closest(".ocoa-dl").dataset.pid, 10) })
            .then(function (c) { setBadge(c.count); renderDrawer(); });
        });
      });
    });
  }

  // ---------- add to cart ----------
  function productIdFrom(el) {
    if (el.dataset && el.dataset.product_id) return parseInt(el.dataset.product_id, 10);
    var m = (el.getAttribute("href") || "").match(/[?&]add-to-cart=(\d+)/);
    return m ? parseInt(m[1], 10) : null;
  }
  document.addEventListener("click", function (e) {
    var add = e.target.closest("a.add_to_cart_button, a.ajax_add_to_cart, a[href*='add-to-cart='], [data-ocoa-add]");
    if (add) {
      var pid = productIdFrom(add); if (!pid) return;
      e.preventDefault();
      var qty = parseInt(add.getAttribute("data-quantity"), 10) || 1;
      add.classList.add("loading");
      api("/api/cart", { action: "add", product_id: pid, qty: qty }).then(function (c) {
        if (c.error) { add.classList.remove("loading"); toast(c.error); return; }
        add.classList.remove("loading"); add.classList.add("added"); setBadge(c.count); openDrawer();
        if (window.fbq) fbq("track", "AddToCart", { content_ids: [String(pid)], content_type: "product", currency: c.currency || "USD", value: (c.total_cents || 0) / 100 });
      }).catch(function () { add.classList.remove("loading"); toast(T.addFail); });
      return;
    }
    var buy = e.target.closest("[data-ocoa-buynow]");
    if (buy) { e.preventDefault(); var pf = document.querySelector("form.cart"); if (pf) addFromForm(pf, buy); return; }
    var basket = e.target.closest(".xoo-wsc-basket, [data-ocoa-cart-link]");
    if (basket) { e.preventDefault(); openDrawer(); }
  });

  // Product pages still carry WooCommerce's <form class="cart"> (quantity + "Add to cart" submit button):
  // handle it here — submitting it used to post to the old WordPress and nothing was added.
  function addFromForm(form, buyBtn) {
    var b = form.querySelector('[name="add-to-cart"]'), pid = b ? parseInt(b.value, 10) : NaN;
    if (!pid) return;
    var q = parseInt((form.querySelector('input[name="quantity"]') || {}).value, 10) || 1;
    var btn = buyBtn || b; btn.classList.add("loading"); btn.disabled = true;
    if (buyBtn) buyBtn.textContent = T.buying;
    api("/api/cart", { action: "add", product_id: pid, qty: q }).then(function (c) {
      if (c.error) { btn.classList.remove("loading"); btn.disabled = false; if (buyBtn) buyBtn.textContent = LANG === "es" ? "Agotado" : "Sold out"; toast(c.error); return; }
      setBadge(c.count);
      if (window.fbq) fbq("track", "AddToCart", { content_ids: [String(pid)], content_type: "product", currency: c.currency || "USD", value: (c.total_cents || 0) / 100 });
      if (buyBtn) { location.href = "/checkout/"; return; }
      btn.classList.remove("loading"); btn.disabled = false; openDrawer();
    }).catch(function () { btn.classList.remove("loading"); btn.disabled = false; toast(T.addFail); });
  }
  // Capture phase on window, and stop the event there: the old WooCommerce/Elementor scripts still on these
  // pages react to this button too and reload the page, which killed our add-to-cart request mid-flight.
  window.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("form.cart .single_add_to_cart_button, form.cart [name='add-to-cart']") : null;
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); addFromForm(b.closest("form.cart"), null);
  }, true);
  window.addEventListener("submit", function (e) {
    var form = e.target && e.target.closest ? e.target.closest("form.cart") : null;
    if (!form) return;
    e.preventDefault(); e.stopImmediatePropagation(); addFromForm(form, null);
  }, true);

  // ---------- totals block ----------
  function totalsHTML(c) {
    var rows = '<div class="row"><span>' + T.subtotal + '</span><span>' + money(c.subtotal_cents, c.currency) + "</span></div>";
    if (c.discount_cents) rows += '<div class="row"><span>' + T.discount + (c.coupon ? " (" + c.coupon.code + ")" : "") + "</span><span>−" + money(c.discount_cents, c.currency) + "</span></div>";
    rows += '<div class="row"><span>' + (c.fulfillment && c.fulfillment !== "delivery" ? T.pickup : T.shipping) + '</span><span>' + (c.shipping_cents ? money(c.shipping_cents, c.currency) : T.free) + "</span></div>";
    rows += '<div class="row"><span>' + T.tax + '</span><span>' + money(c.tax_cents, c.currency) + "</span></div>";
    rows += '<div class="row" style="font-size:18px;border:0"><span>' + T.total + '</span><strong>' + money(c.total_cents, c.currency) + "</strong></div>";
    return rows;
  }

  // ---------- /cart/ ----------
  function renderCart() {
    var root = document.getElementById("ocoa-cart-root"); if (!root) return;
    var summaryOnly = root.dataset.summary === "1";
    root.innerHTML = '<p class="ocoa-cart-loading">' + T.loading + '</p>';
    api("/api/cart").then(function (c) {
      if (!c.lines || !c.lines.length) {
        root.innerHTML = '<div class="ocoa-cart-empty"><p>' + T.emptyPage + '</p><a class="ocoa-btn" href="/products/">' + T.returnShop + '</a></div>';
        return;
      }
      if (summaryOnly) { root.innerHTML = '<div class="ocoa-totals-block">' + totalsHTML(c) + "</div>"; return; }
      var rows = c.lines.map(function (l) {
        var stock = l.stock_status === "outofstock" ? '<em style="color:#b00">' + T.outStock + '</em>' : (l.low_stock ? '<em style="color:#c87">' + tt("onlyLeft", { n: l.low_stock }) + "</em>" : "");
        return '<tr data-pid="' + l.product_id + '"><td class="ocoa-ci">' + (l.image ? '<img src="' + l.image + '">' : "") +
          "<span>" + l.name + " " + stock + "</span></td><td>" + money(l.price_cents, c.currency) +
          '</td><td><div class="ocoa-qty"><button data-act="dec">−</button><span>' + l.qty + '</span><button data-act="inc">+</button></div></td><td>' +
          money(l.line_total_cents, c.currency) + '</td><td><button class="ocoa-rm" data-act="rm" aria-label="' + T.remove + '">×</button></td></tr>';
      }).join("");
      root.innerHTML =
        '<table class="ocoa-cart-table"><thead><tr><th>' + T.product + '</th><th>' + T.price + '</th><th>' + T.qty + '</th><th>' + T.subtotal + '</th><th></th></tr></thead><tbody>' + rows + "</tbody></table>" +
        '<div class="ocoa-cart-grid"><div class="ocoa-coupon"><input id="ocoa-coupon" placeholder="' + T.coupon + '" value="' + (c.coupon ? c.coupon.code : "") + '"><button class="ocoa-btn" id="ocoa-coupon-btn">' + T.apply + '</button>' +
        '<div class="ocoa-coupon-msg">' + (c.coupon_error || "") + "</div></div>" +
        '<div class="ocoa-totals-block">' + totalsHTML(c) + '<a class="ocoa-btn ocoa-btn-primary" href="/checkout/" style="margin-top:14px;display:block;text-align:center">' + T.proceed + '</a></div></div>';
      root.querySelectorAll("button[data-act]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var tr = btn.closest("tr"), pid = parseInt(tr.dataset.pid, 10), act = btn.dataset.act, cur = parseInt(tr.querySelector(".ocoa-qty span").textContent, 10);
          var body = act === "rm" ? { action: "remove", product_id: pid } : { action: "update", product_id: pid, qty: act === "inc" ? cur + 1 : cur - 1 };
          api("/api/cart", body).then(function (c) { setBadge(c.count); renderCart(); });
        });
      });
      var cbtn = root.querySelector("#ocoa-coupon-btn");
      if (cbtn) cbtn.addEventListener("click", function () {
        api("/api/cart", { action: "coupon", code: root.querySelector("#ocoa-coupon").value.trim() }).then(function (c) { setBadge(c.count); renderCart(); if (!c.coupon_error && c.coupon) toast(T.couponOk); });
      });
    });
  }

  // ---------- /checkout/ ----------
  var _stripe = null; // { stripe, elements, orderId } once card payment is armed

  function loadStripeJs() {
    return new Promise(function (res, rej) {
      if (window.Stripe) return res();
      var s = document.createElement("script"); s.src = "https://js.stripe.com/v3/";
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }

  // Checkout is card-only (Stripe): if the card form can't start, say so and keep the customer on the page.
  function payUnavailable(msg, btn) {
    if (msg) msg.innerHTML = T.payFail +
      '<a href="https://wa.me/18098661007">+1 (809) 866-1007</a> · <a href="mailto:info@ocoabay.com">info@ocoabay.com</a>';
    if (btn) { btn.disabled = false; btn.textContent = T.placeOrder; }
  }

  function armCardPayment(p, orderId, msg, btn) {
    loadStripeJs().then(function () {
      var stripe = window.Stripe(p.publishable_key);
      var elements = stripe.elements({ clientSecret: p.client_secret, locale: LANG });
      elements.create("payment").mount("#ocoa-pay-element");
      var note = document.getElementById("ocoa-pay-note"); if (note) note.style.display = "none";
      var el = document.getElementById("ocoa-pay-element"); if (el) el.style.display = "block";
      _stripe = { stripe: stripe, elements: elements, orderId: orderId };
      if (btn) { btn.disabled = false; btn.textContent = T.payNow; }
      if (msg) msg.textContent = "";
    }).catch(function () {
      // Card payment only: never finish an order without paying. Let the customer retry.
      payUnavailable(msg, btn);
    });
  }

  function bindCheckout() {
    var form = document.getElementById("ocoa-checkout-form"); if (!form) return;
    var msgL = document.getElementById("ocoa-pay-msg");

    // Delivery or pickup: pickup hides the address fields, shows where to collect, and drops shipping.
    function syncFulfil(save) {
      var r = form.querySelector("input[name=fulfillment]:checked"), v = r ? r.value : "delivery";
      var sf = document.getElementById("ocoa-ship-fields"); if (sf) sf.style.display = v === "delivery" ? "" : "none";
      form.querySelectorAll(".ocoa-pickup-info").forEach(function (d) { d.hidden = d.getAttribute("data-pickup") !== v; });
      if (save) api("/api/cart", { action: "fulfillment", fulfillment: v }).then(function () { renderCart(); }).catch(function () {});
    }
    form.querySelectorAll("input[name=fulfillment]").forEach(function (r) { r.addEventListener("change", function () { if (!_stripe) syncFulfil(true); }); });
    api("/api/cart").then(function (c) {
      var cur = c && c.fulfillment ? form.querySelector('input[name=fulfillment][value="' + c.fulfillment + '"]') : null;
      if (cur) cur.checked = true; syncFulfil(false);
    }).catch(function () { syncFulfil(false); });

    // If card payment is configured, hint it up front.
    api("/api/payment").then(function (p) {
      if (p && p.enabled) { var note = document.getElementById("ocoa-pay-note"); if (note) note.textContent = T.payHint; }
    }).catch(function () {});

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = document.getElementById("ocoa-pay-msg"), btn = document.getElementById("ocoa-pay-btn");
      if (msg) msg.textContent = "";

      // Step 2: card form is armed -> confirm the payment.
      if (_stripe) {
        if (btn) { btn.disabled = true; btn.textContent = T.processing; }
        _stripe.stripe.confirmPayment({
          elements: _stripe.elements,
          confirmParams: { return_url: location.origin + "/order-confirmation/?order=" + encodeURIComponent(_stripe.orderId) },
        }).then(function (res) {
          if (res && res.error) { if (msg) msg.textContent = res.error.message || T.paymentFailed; if (btn) { btn.disabled = false; btn.textContent = T.payNow; } }
          // On success Stripe redirects to return_url.
        });
        return;
      }

      // Step 1: validate, create the order, then arm payment (or finish).
      var data = { lang: LANG }; form.querySelectorAll("input, textarea").forEach(function (i) { if (i.name && !(i.type === "radio" && !i.checked)) data[i.name] = i.value; });
      var email = data.email || "";
      if (!data.name) { if (msg) msg.textContent = T.needName; return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { if (msg) msg.textContent = T.needEmail; return; }
      if ((data.fulfillment || "delivery") === "delivery" && !String(data.address || "").trim()) { if (msg) msg.textContent = T.needAddress; var ad = form.querySelector("[name=address]"); if (ad) ad.focus(); return; }
      if ((String(data.phone || "").match(/\d/g) || []).length < 7) { if (msg) msg.textContent = T.needPhone; var ph = form.querySelector("[name=phone]"); if (ph) ph.focus(); return; }
      if (btn) { btn.disabled = true; btn.textContent = T.placing; }
      if (window.fbq) fbq("track", "InitiateCheckout");
      api("/api/checkout", data).then(function (r) {
        if (!(r.ok && r.order_id)) { if (msg) msg.textContent = r.error || T.orderFail; if (btn) { btn.disabled = false; btn.textContent = T.placeOrder; } return; }
        var oid = r.order_id;
        fetch("/api/payment?order_id=" + encodeURIComponent(oid)).then(function (x) { return x.json(); }).then(function (p) {
          if (p && p.enabled && p.client_secret) armCardPayment(p, oid, msg, btn);
          else payUnavailable(msg, btn);
        }).catch(function () { payUnavailable(msg, btn); });
      }).catch(function () { if (msg) msg.textContent = T.network; if (btn) { btn.disabled = false; btn.textContent = T.placeOrder; } });
    });
  }

  // ---------- /order-confirmation/ ----------
  function renderOrder() {
    var root = document.getElementById("ocoa-order-root"); if (!root) return;
    var id = new URLSearchParams(location.search).get("order");
    if (!id) { root.innerHTML = "<p>" + T.noOrder + "</p>"; return; }
    api("/api/order?id=" + encodeURIComponent(id)).then(function (o) {
      if (o.error) { root.innerHTML = "<p>" + T.notFound + "</p>"; return; }
      var rows = (o.items || []).map(function (l) { return '<div class="row"><span>' + l.name + " × " + l.qty + "</span><strong>" + money(l.line_total_cents, o.currency) + "</strong></div>"; }).join("");
      var esc = function (s) { return String(s || "").replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); };
      root.innerHTML = '<div class="ocoa-order-ok"><h2>' + tt("thanks", { name: esc(o.name) }) + "</h2><p>" +
        tt("received", { id: "<code>" + String(o.id).slice(0, 8) + "</code>", email: "<strong>" + esc(o.email) + "</strong>" }) + "</p></div>" +
        '<div class="ocoa-summary" style="max-width:520px;margin:24px auto">' + rows +
        '<div class="row" style="border:0;font-size:18px"><span>' + T.total + '</span><strong>' + money(o.total_cents, o.currency) + "</strong></div>" +
        '<a class="ocoa-btn" href="/products/" style="margin-top:16px">' + T.continueShop + '</a></div>';
      setBadge(0);
      // sessionStorage guard: a page refresh on /order-confirmation/ must not re-fire Purchase.
      var firedKey = "ocoa_fbq_purchase_" + o.id;
      if (window.fbq && !sessionStorage.getItem(firedKey)) {
        fbq("track", "Purchase", { value: (o.total_cents || 0) / 100, currency: o.currency || "USD", content_ids: (o.items || []).map(function (l) { return String(l.product_id); }), content_type: "product" });
        sessionStorage.setItem(firedKey, "1");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    api("/api/cart").then(function (c) { setBadge(c.count || 0); }).catch(function () {});
    renderCart(); bindCheckout(); renderOrder();
  });
  window.OcoaCart = { open: openDrawer };
})();
