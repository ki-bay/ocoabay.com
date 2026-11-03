// Fallback for the Elementor front-end on the cloned WordPress pages.
//
// Elementor loads its widget handlers as lazy webpack chunks (<name>.<hash>.bundle.min.js). Those
// 69 chunk files were never captured when the WordPress site was cloned, so every handler fails
// with ChunkLoadError. Visible consequences: (1) elements with entrance animations keep the
// `elementor-invisible` class forever (whole sections stay blank), and (2) background slideshows
// (the home-page hero) are never built. The original WordPress host is gone, so the chunks can't
// be re-downloaded — this script reproduces the two missing behaviours with the markup and CSS
// Elementor already ships on the page. If Elementor ever does build a slideshow, we leave it alone.
(function () {
  "use strict";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function reveal() {
    var els = document.querySelectorAll(".elementor-invisible");
    for (var i = 0; i < els.length; i++) els[i].classList.remove("elementor-invisible");
  }

  function settingsOf(el) {
    try { return JSON.parse(el.getAttribute("data-settings") || "{}"); } catch (e) { return {}; }
  }

  function buildSlideshow(el, s) {
    var gallery = (s.background_slideshow_gallery || []).filter(function (g) { return g && g.url; });
    if (!gallery.length) return;
    // Columns render their background inside .elementor-widget-wrap; containers/sections on themselves.
    var host = el.querySelector(":scope > .elementor-widget-wrap") || el;
    if (host.querySelector(":scope > .elementor-background-slideshow")) return; // Elementor already did it

    var duration = Number(s.background_slideshow_slide_duration) || 5000;
    var fade = Number(s.background_slideshow_transition_duration) || 500;
    var kenBurns = s.background_slideshow_ken_burns === "yes" && !reduceMotion;
    var zoomOut = s.background_slideshow_ken_burns_zoom_direction === "out";

    var wrap = document.createElement("div");
    wrap.className = "elementor-background-slideshow ocoa-slideshow";
    wrap.setAttribute("aria-hidden", "true");
    var slides = gallery.map(function (g, i) {
      var slide = document.createElement("div");
      slide.className = "elementor-background-slideshow__slide ocoa-slide";
      slide.style.transition = "opacity " + fade + "ms ease";
      slide.style.opacity = i === 0 ? "1" : "0";
      var img = document.createElement("div");
      img.className = "elementor-background-slideshow__slide__image";
      img.style.backgroundImage = 'url("' + g.url.replace(/"/g, "%22") + '")';
      if (kenBurns) {
        img.style.transition = "transform " + (duration + fade) + "ms linear";
        img.style.transform = "scale(" + (zoomOut ? 1.3 : 1) + ")";
      }
      slide.appendChild(img);
      wrap.appendChild(slide);
      return slide;
    });

    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.insertBefore(wrap, host.firstChild);

    var current = 0;
    function zoom(i) {
      if (!kenBurns) return;
      var img = slides[i].firstChild;
      img.style.transition = "none";
      img.style.transform = "scale(" + (zoomOut ? 1.3 : 1) + ")";
      void img.offsetWidth; // restart the transition
      img.style.transition = "transform " + (duration + fade) + "ms linear";
      img.style.transform = "scale(" + (zoomOut ? 1 : 1.3) + ")";
    }
    zoom(0);
    if (slides.length < 2 || reduceMotion) return;
    setInterval(function () {
      var next = (current + 1) % slides.length;
      if (next === 0 && s.background_slideshow_loop === "") return;
      slides[current].style.opacity = "0";
      slides[next].style.opacity = "1";
      zoom(next);
      current = next;
    }, duration);
  }

  function slideshows() {
    var els = document.querySelectorAll("[data-settings*='background_slideshow_gallery']");
    for (var i = 0; i < els.length; i++) {
      var s = settingsOf(els[i]);
      if (s.background_background === "slideshow") buildSlideshow(els[i], s);
    }
  }

  function run() { reveal(); slideshows(); }
  // Give Elementor a moment to do it properly first; fall back only for what it left undone.
  function later() { setTimeout(run, 400); }
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later);
  // Safety net: never leave content hidden longer than 2.5 s, even if `load` is slow (big images).
  setTimeout(reveal, 2500);
})();
