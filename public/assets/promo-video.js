// Home-page video promo ("Descubre la magia de OcoaBay con @AndariegoDO").
// Native rebuild of WordPress/Elementor popup #452: Elementor Pro's popup handler is one of the
// webpack chunks missing from the clone, so the original could never open. Same content, same
// slide-in-from-the-right entrance after 0.5 s, now bilingual and dismissible (×, Esc). Shown once
// per browser session so it doesn't reappear on every navigation back to the home page.
(function () {
  "use strict";
  var KEY = "ocoa_promo_video_seen";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}

  var es = (document.documentElement.lang || "").toLowerCase().indexOf("es") === 0 || /^\/inicio\//.test(location.pathname);
  var t = es
    ? { title: "Descubre la magia de OcoaBay con @AndariegoDO", body: "Acompáñalo en un recorrido lleno de vino, paisajes y experiencias únicas en Ocoa Bay.", cta: "Ver video", close: "Cerrar" }
    : { title: "Discover the magic of OcoaBay with @AndariegoDO", body: "Join him on a journey full of wine, landscapes and unique experiences at Ocoa Bay.", cta: "Watch video", close: "Close" };
  var VIDEO = "https://www.youtube.com/watch?v=x96zHlAuMC4";
  var IMG = "/wp-content/uploads/2025/07/video-andariego-300x168.jpg";

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function show() {
    var card = document.createElement("aside");
    card.className = "ocoa-promo";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", t.title);
    card.innerHTML =
      '<button type="button" class="ocoa-promo__close" aria-label="' + esc(t.close) + '">&times;</button>' +
      '<a class="ocoa-promo__media" href="' + VIDEO + '" target="_blank" rel="noopener">' +
        '<img src="' + IMG + '" width="300" height="168" alt="" loading="eager">' +
        '<span class="ocoa-promo__play" aria-hidden="true"></span></a>' +
      '<h3 class="ocoa-promo__title">' + esc(t.title) + '</h3>' +
      '<p class="ocoa-promo__body">' + esc(t.body) + '</p>' +
      '<a class="ocoa-promo__cta" href="' + VIDEO + '" target="_blank" rel="noopener">' + esc(t.cta) + '</a>';
    document.body.appendChild(card);
    requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.add("is-open"); }); });

    function close() {
      try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
      card.classList.remove("is-open");
      document.removeEventListener("keydown", onKey);
      setTimeout(function () { card.remove(); }, 450);
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    card.querySelector(".ocoa-promo__close").addEventListener("click", close);
    // Watching the video counts as seen too.
    Array.prototype.forEach.call(card.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () { try { sessionStorage.setItem(KEY, "1"); } catch (e) {} });
    });
    document.addEventListener("keydown", onKey);
  }

  function start() { setTimeout(show, 500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
