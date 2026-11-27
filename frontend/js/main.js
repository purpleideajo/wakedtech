/* Waked Tech — main.js */
(function () {
  "use strict";

  var STORAGE_KEY = "wakedtech-lang";
  var CONTENT = window.WAKED_CONTENT || {};
  var PHONE = CONTENT.whatsappNumber || "96181110210";

  // All runtime text comes from content/site.json via js/content.js (generated at build).
  var META = CONTENT.meta || {
    title: { ar: "Waked Tech", en: "Waked Tech" },
    description: { ar: "Waked Tech", en: "Waked Tech" }
  };
  var WA_TEXT = CONTENT.whatsappMessage || {
    ar: "مرحبا Waked Tech 👋",
    en: "Hi Waked Tech 👋"
  };

  var i18nEls = Array.prototype.slice.call(document.querySelectorAll("[data-en]"));
  i18nEls.forEach(function (el) {
    el.dataset.i18nAr = el.innerHTML;
  });

  var i18nAltEls = Array.prototype.slice.call(document.querySelectorAll("[data-en-alt]"));
  i18nAltEls.forEach(function (el) {
    el.dataset.i18nAlt = el.getAttribute("alt");
  });

  var langBtn = document.getElementById("langBtn");
  var menuBtn = document.getElementById("menuBtn");
  var nav = document.getElementById("siteNav");
  var header = document.querySelector(".site-header");
  var descMeta = document.querySelector('meta[name="description"]');

  function currentLang() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "ar";
    } catch (e) {
      return "ar";
    }
  }

  function applyLang(lang) {
    var isAr = lang !== "en";
    var html = document.documentElement;

    html.setAttribute("lang", isAr ? "ar" : "en");
    html.setAttribute("dir", isAr ? "rtl" : "ltr");

    i18nEls.forEach(function (el) {
      el.innerHTML = isAr ? el.dataset.i18nAr : el.getAttribute("data-en");
    });
    i18nAltEls.forEach(function (el) {
      el.setAttribute("alt", isAr ? el.dataset.i18nAlt : el.getAttribute("data-en-alt"));
    });

    document.title = isAr ? META.title.ar : META.title.en;
    if (descMeta) descMeta.setAttribute("content", isAr ? META.description.ar : META.description.en);

    if (langBtn) {
      langBtn.textContent = isAr ? "EN" : "العربية";
      langBtn.setAttribute("aria-label", isAr ? "Switch to English" : "التبديل إلى العربية");
    }
    updateMenuLabel();

    var msg = encodeURIComponent(isAr ? WA_TEXT.ar : WA_TEXT.en);
    document.querySelectorAll("[data-wa-link]").forEach(function (a) {
      a.href = "https://wa.me/" + PHONE + "?text=" + msg;
    });

    try {
      localStorage.setItem(STORAGE_KEY, isAr ? "ar" : "en");
    } catch (e) { /* storage blocked — ignore */ }
  }

  function updateMenuLabel() {
    if (!menuBtn) return;
    var isOpen = menuBtn.getAttribute("aria-expanded") === "true";
    var isAr = document.documentElement.lang === "ar";
    menuBtn.setAttribute(
      "aria-label",
      isAr ? (isOpen ? "إغلاق القائمة" : "فتح القائمة") : (isOpen ? "Close menu" : "Open menu")
    );
  }

  /* Language toggle */
  if (langBtn) {
    langBtn.addEventListener("click", function () {
      applyLang(document.documentElement.lang === "ar" ? "en" : "ar");
    });
  }

  /* Mobile menu */
  function closeMenu() {
    if (!nav || !menuBtn) return;
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    updateMenuLabel();
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var isOpen = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", isOpen ? "false" : "true");
      nav.classList.toggle("open", !isOpen);
      updateMenuLabel();
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu();
    });

    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("open")) return;
      if (nav.contains(e.target) || menuBtn.contains(e.target)) return;
      closeMenu();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) closeMenu();
    });
  }

  /* Header shadow on scroll */
  function onScroll() {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Reveal on scroll */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 70 + "ms";
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* Year */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* Init language */
  applyLang(currentLang());
})();
