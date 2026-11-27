/* Waked Tech CMS dashboard — language toggle + live API status */
(function () {
  "use strict";

  var KEY = "wakedtech-dashboard-lang";
  var langBtn = document.getElementById("dashLang");
  var statusBox = document.getElementById("dashStatus");
  var statusText = document.getElementById("dashStatusText");
  var output = document.getElementById("dashOutput");

  var i18n = Array.prototype.slice.call(document.querySelectorAll("[data-en]"));
  i18n.forEach(function (el) { el.dataset.ar = el.innerHTML; });

  function current() {
    try { return localStorage.getItem(KEY) === "en" ? "en" : "ar"; } catch (e) { return "ar"; }
  }

  function apply(lang) {
    var en = lang === "en";
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";
    i18n.forEach(function (el) { el.innerHTML = en ? el.getAttribute("data-en") : el.dataset.ar; });
    if (langBtn) langBtn.textContent = en ? "العربية" : "EN";
    try { localStorage.setItem(KEY, en ? "en" : "ar"); } catch (e) {}
  }

  if (langBtn) {
    langBtn.addEventListener("click", function () {
      apply(document.documentElement.lang === "ar" ? "en" : "ar");
    });
  }
  apply(current());

  function setStatus(kind, message) {
    if (!statusBox || !statusText) return;
    statusBox.classList.remove("ok", "err");
    if (kind) statusBox.classList.add(kind);
    statusText.textContent = message;
  }

  async function load() {
    var isAr = document.documentElement.lang === "ar";
    try {
      var healthRes = await fetch("/api/health", { cache: "no-store" });
      var health = await healthRes.json();
      if (!healthRes.ok || !health.ok) throw new Error(health.error || "API unavailable");

      setStatus("ok", isAr
        ? "الـ API شغّال — " + health.repo + " على " + health.branch
        : "API online — " + health.repo + " on " + health.branch);

      var contentRes = await fetch("/api/content", { cache: "no-store" });
      if (!contentRes.ok) throw new Error((await contentRes.json()).error || "Not authenticated");
      var payload = await contentRes.json();
      var c = payload.content;
      var summary = {
        brand: c.brand && c.brand.name,
        phone: c.contact && c.contact.phoneIntl,
        services: c.services && c.services.length,
        projects: c.projects && c.projects.length,
        heroTitleAr: c.hero && c.hero.title && c.hero.title.ar,
        seoTitleEn: c.meta && c.meta.title && c.meta.title.en,
        updatedCommitSha: payload.sha
      };
      if (output) output.textContent = JSON.stringify(summary, null, 2);
    } catch (error) {
      setStatus("err", isAr
        ? "الـ API غير متاح حالياً. سجّل دخول من محرّر المحتوى أولاً، أو افتح اللوحة على Cloudflare Pages."
        : "API not available here. Sign in through the content editor first, or open this dashboard on Cloudflare Pages.");
      if (output) output.textContent = String(error && error.message ? error.message : error);
    }
  }

  if (location.protocol === "http:" || location.protocol === "https:") {
    load();
  } else {
    setStatus("", "Preview mode — the API is available after Cloudflare Pages deploy.");
    if (output) output.textContent = "API endpoints are available when this dashboard is served from Cloudflare Pages.";
  }
})();
