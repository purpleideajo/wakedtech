#!/usr/bin/env node
/**
 * Waked Tech static builder.
 * Reads frontend/content/site.json, renders frontend/src/index.template.html
 * into frontend/dist/, copies the frontend assets, and installs the backend
 * worker from backend/ so Cloudflare has both frontend and API in one deploy.
 * No npm dependencies required.
 */
const fs = require("fs");
const path = require("path");

const PROJECT = path.resolve(__dirname, "../..");
const ROOT = path.join(PROJECT, "frontend");
const BACKEND = path.join(PROJECT, "backend");
const OUT = path.join(ROOT, "dist");

/* ---------- Icons (raw SVG) ---------- */
const ICONS = {
  whatsapp: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.69 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg>`,
  phone: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1C10.61 21 3 13.39 3 4c0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2Z"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-7-10a7 7 0 1 1 14 0c0 5.4-7 10-7 10Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="10.8" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7v5l3.2 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  arrow: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="arrow-dir"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1Z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/></g></svg>`,
  bulb: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6a3 3 0 0 0 1.6-5.5A5.5 5.5 0 0 0 6.3 9.9 4.5 4.5 0 0 0 7 18h2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 21h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  solar: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 16v4M17 16v4M7 20h10M7 8h4M7 11h4M14 8h3M14 11h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="18.2" cy="5.8" r="1.6" fill="currentColor" opacity=".7"/></svg>`,
  water: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 8h6M9 12h6M12 6v10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M9.5 19h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  fan: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3c2.5 3 2.5 6 0 9s-2.5 6 0 9M3 12h18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
  egg: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-7-10a4.2 4.2 0 0 1 7-3 4.2 4.2 0 0 1 7 3c0 5.4-7 10-7 10Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="10.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`
};

/* ---------- Tiny template engine ---------- */
function get(ctx, key) {
  const parts = String(key).trim().split(".");
  let cur = ctx;
  for (const part of parts) {
    if (cur == null) return "";
    if (part === "this") { cur = cur.this; continue; }
    if (part === "@index") { cur = cur.index; continue; }
    cur = cur[part];
  }
  return cur == null ? "" : cur;
}

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function render(tpl, ctx) {
  let out = tpl;
  let match;
  const eachRe = /{{#each\s+([\w.]+)\s*}}([\s\S]*?){{\/each}}/;
  while ((match = out.match(eachRe))) {
    const list = get(ctx, match[1]);
    const body = Array.isArray(list)
      ? list.map((item, i) => render(match[2], { ...ctx, this: item, index: i + 1 })).join("\n")
      : "";
    out = out.slice(0, match.index) + body + out.slice(match.index + match[0].length);
  }
  const ifRe = /{{#if\s+([\w.]+)\s*}}([\s\S]*?){{\/if}}/;
  while ((match = out.match(ifRe))) {
    const val = get(ctx, match[1]);
    const body = val ? render(match[2], ctx) : "";
    out = out.slice(0, match.index) + body + out.slice(match.index + match[0].length);
  }
  const unlessRe = /{{#unless\s+([\w.]+)\s*}}([\s\S]*?){{\/unless}}/;
  while ((match = out.match(unlessRe))) {
    const val = get(ctx, match[1]);
    const body = val ? "" : render(match[2], ctx);
    out = out.slice(0, match.index) + body + out.slice(match.index + match[0].length);
  }
  out = out.replace(/{{{([^}]+)}}}/g, (_, k) => String(get(ctx, k)));
  out = out.replace(/{{([^}]+)}}/g, (_, k) => esc(get(ctx, k)));
  return out;
}

/* ---------- Build ---------- */
function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "site.json"), "utf8"));
  const tpl = fs.readFileSync(path.join(ROOT, "src", "index.template.html"), "utf8");

  const withIcons = (item) => ({ ...item, iconSvg: ICONS[item.icon] || "" });
  const badgeColors = { sun: "amber", bulb: "amber", check: "green" };
  const cardColors = { solar: "green", bulb: "amber", water: "blue", fan: "orange", bolt: "purple", egg: "pink" };
  const badges = data.badges.map((b, i) => ({
    ...withIcons(b),
    iconClass: badgeColors[b.icon] || "green",
    badgeClass: ["a", "b", "c"][i] || "a"
  }));
  const services = data.services.map(s => ({
    ...withIcons(s),
    colorClass: cardColors[s.icon] || "green",
    tags: s.tags.map(t => ({ ...t, iconSvg: ICONS[t.icon] || "" }))
  }));

  const canonical = data.meta.canonical.replace(/\/$/, "");
  function assetUrl(value) {
    return canonical + "/" + String(value || "").replace(/^\/+/, "");
  }
  const q = encodeURIComponent(data.contact.mapQuery);
  const waText = encodeURIComponent(data.contact.whatsappMessage.en);

  const schema = {
    "@context": "https://schema.org",
    "@type": data.seo.schemaType,
    "@id": canonical + "/#business",
    name: data.brand.name,
    alternateName: data.brand.nameAr,
    description: data.meta.description.en,
    url: canonical + "/",
    telephone: data.contact.phoneIntl,
    email: data.contact.email,
    image: assetUrl(data.meta.ogImage),
    logo: assetUrl(data.brand.logo || data.meta.ogImage),
    priceRange: data.seo.priceRange,
    currenciesAccepted: data.seo.currencies,
    address: {
      "@type": "PostalAddress",
      streetAddress: data.seo.streetAddress,
      addressLocality: data.seo.city,
      addressRegion: data.seo.region,
      addressCountry: data.seo.country
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: data.seo.latitude,
      longitude: data.seo.longitude
    },
    areaServed: [data.seo.city, data.seo.region, "Lebanon"],
    sameAs: [data.contact.facebook, data.contact.instagram],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Products & services",
      itemListElement: data.services.map(s => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.title.en }
      }))
    }
  };

  const ctx = {
    ...data,
    badges,
    services,
    icons: ICONS,
    year: new Date().getFullYear(),
    jsonLd: JSON.stringify(schema, null, 2).replace(/</g, "\\u003c"),
    waUrl: `https://wa.me/${data.contact.whatsappNumber}?text=${waText}`,
    telHref: "+" + data.contact.phoneIntl.replace(/[^0-9]/g, ""),
    ogImageUrl: assetUrl(data.meta.ogImage),
    faviconUrl: assetUrl(data.brand.favicon || "assets/favicon.svg"),
    siteDomain: canonical.replace(/^https?:\/\//, ""),
    mapEmbedUrl: data.contact.mapEmbedUrl || `https://www.google.com/maps?q=${q}&z=14&output=embed`,
    mapSearchUrl: data.contact.mapLinkUrl || `https://www.google.com/maps/search/?api=1&query=${q}`
  };

  const html = render(tpl, ctx);

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "index.html"), html, "utf8");

  fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${canonical}/</loc>
    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`, "utf8");

  fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *
Allow: /

Sitemap: ${canonical}/sitemap.xml
`, "utf8");

  fs.writeFileSync(path.join(OUT, "site.webmanifest"), JSON.stringify({
    name: `${data.brand.name} — ${data.brand.tagline.en.replace(/ · /g, ", ")}`,
    short_name: data.brand.name,
    description: data.meta.description.en,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbfbf8",
    theme_color: "#0b1712",
    icons: [
      { src: "/" + (data.brand.logo || "assets/logo.png"), sizes: "150x70", type: "image/png", purpose: "any" },
      { src: "/" + (data.brand.favicon || "assets/favicon.svg"), sizes: "any", type: "image/svg+xml", purpose: "any" }
    ]
  }, null, 2), "utf8");

  fs.writeFileSync(path.join(OUT, "_headers"), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: geolocation=(), microphone=(), camera=()

/admin/*
  Cache-Control: no-store

/dashboard/*
  Cache-Control: no-store
`, "utf8");

  for (const dir of ["css", "js", "assets", "admin", "dashboard"]) {
    fs.cpSync(path.join(ROOT, dir), path.join(OUT, dir), { recursive: true });
  }

  // Backend lives in backend/. Pages advanced mode reads _worker.js from the
  // output directory; it re-exports the router from backend/worker.js.
  fs.cpSync(BACKEND, path.join(OUT, "backend"), { recursive: true });
  fs.writeFileSync(
    path.join(OUT, "_worker.js"),
    'export { default } from "./backend/worker.js";\n',
    "utf8"
  );

  // Dashboard uses self-contained paths so it also previews from the built file.
  const dashOut = path.join(OUT, "dashboard");
  fs.cpSync(path.join(ROOT, "assets"), path.join(dashOut, "assets"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "css", "dashboard.css"), path.join(dashOut, "dashboard.css"));
  fs.copyFileSync(path.join(ROOT, "js", "dashboard.js"), path.join(dashOut, "dashboard.js"));

  // Runtime content used by main.js (language toggle, SEO meta, WhatsApp text)
  fs.writeFileSync(path.join(OUT, "js", "content.js"),
    "window.WAKED_CONTENT=" + JSON.stringify({
      meta: data.meta,
      whatsappMessage: data.contact.whatsappMessage,
      whatsappNumber: data.contact.whatsappNumber
    }) + ";\n", "utf8");

  console.log(`Built frontend/dist/index.html from frontend/content/site.json (${html.length} bytes)`);
  console.log("Installed backend worker at frontend/dist/_worker.js");
}

main();
