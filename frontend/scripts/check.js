#!/usr/bin/env node
/**
 * Local folder health check for Waked Tech.
 * Layout: backend/ (API + Cloudflare worker) and frontend/ (site + CMS UI).
 * Run from project root: npm run check
 *                       npm run verify   (build + generated output check)
 * Zero dependencies.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const PROJECT = path.resolve(__dirname, "../..");
const checkDist = process.argv.includes("--dist");
const problems = [];

function ok(message) {
  console.log("  OK   " + message);
}
function fail(message) {
  problems.push(message);
  console.error("  FAIL " + message);
}
function abs(rel) {
  return path.join(PROJECT, rel);
}
function exists(rel) {
  return fs.existsSync(abs(rel));
}
function read(rel) {
  return fs.readFileSync(abs(rel), "utf8");
}
function bilingual(value, label) {
  if (!value || typeof value.ar !== "string" || !value.ar.trim() || typeof value.en !== "string" || !value.en.trim()) {
    fail(label + " must have both Arabic and English text");
    return false;
  }
  return true;
}
function checkSyntax(rel, asModule) {
  try {
    execFileSync(
      process.execPath,
      asModule ? ["--input-type=module", "--check"] : ["--check"],
      { input: read(rel), stdio: "pipe" }
    );
    ok("syntax: " + rel);
  } catch (error) {
    fail("syntax error in " + rel + ": " + String(error.stderr || error.message || error).trim());
  }
}

console.log("Checking Waked Tech folder layout...\n");

/* ---------- Required files ---------- */
const required = [
  "package.json",
  "README.md",
  "DEPLOY.md",
  "frontend/content/site.json",
  "frontend/src/index.template.html",
  "frontend/scripts/build.js",
  "frontend/scripts/check.js",
  "frontend/scripts/test.js",
  "frontend/admin/index.html",
  "frontend/admin/config.yml",
  "frontend/dashboard/index.html",
  "frontend/css/styles.css",
  "frontend/css/dashboard.css",
  "frontend/js/main.js",
  "frontend/js/dashboard.js",
  "frontend/assets/logo.png",
  "frontend/assets/favicon.svg",
  "backend/package.json",
  "backend/github.js",
  "backend/worker.js",
  "backend/test.mjs",
  "backend/API.md",
  "backend/api/auth.js",
  "backend/api/callback.js",
  "backend/api/content.js",
  "backend/api/health.js",
  "backend/api/logout.js"
];
for (const rel of required) {
  if (exists(rel)) ok("file: " + rel);
  else fail("missing file: " + rel);
}

if (exists("functions")) {
  fail("old root functions/ folder still exists — all backend code belongs in backend/");
} else {
  ok("no root functions/ folder (backend worker is generated into frontend/dist/)");
}

/* ---------- Content integrity ---------- */
let site = null;
if (exists("frontend/content/site.json")) {
  try {
    site = JSON.parse(read("frontend/content/site.json"));
    ok("frontend/content/site.json is valid JSON");
  } catch (error) {
    fail("frontend/content/site.json is not valid JSON: " + error.message);
  }
}

if (site) {
  const topLevel = [
    "meta", "brand", "contact", "seo", "nav", "hero", "badges", "marquee",
    "servicesIntro", "services", "projectsIntro", "projects", "whyIntro",
    "why", "trust", "stepsIntro", "steps", "contactIntro", "contactLabels", "footer"
  ];
  for (const key of topLevel) {
    if (!(key in site)) fail("site.json missing section: " + key);
  }

  bilingual(site.meta && site.meta.title, "meta.title");
  bilingual(site.meta && site.meta.description, "meta.description");
  bilingual(site.hero && site.hero.title, "hero.title");
  bilingual(site.hero && site.hero.lead, "hero.lead");

  const stringContactKeys = [
    "phone", "phoneIntl", "whatsappNumber", "email", "mapQuery", "facebook", "instagram"
  ];
  for (const key of stringContactKeys) {
    if (!site.contact || typeof site.contact[key] !== "string" || !site.contact[key].trim()) {
      fail("contact." + key + " is empty");
    }
  }
  const bilingualContactKeys = ["address", "addressShort", "hours", "whatsappMessage"];
  for (const key of bilingualContactKeys) {
    bilingual(site.contact && site.contact[key], "contact." + key);
  }

  for (const key of ["name", "nameAr", "logo", "favicon"]) {
    if (!site.brand || typeof site.brand[key] !== "string" || !site.brand[key].trim()) {
      fail("brand." + key + " is empty");
    }
  }

  const arrays = ["nav", "badges", "services", "projects", "why", "steps"];
  for (const key of arrays) {
    if (!Array.isArray(site[key]) || site[key].length === 0) {
      fail(key + " must be a non-empty array");
    }
  }

  ["services", "projects", "why", "steps"].forEach(function (section) {
    (site[section] || []).forEach(function (item, i) {
      bilingual(item && item.title, section + "[" + i + "].title");
      bilingual(item && item.text, section + "[" + i + "].text");
    });
  });

  ok("content fields checked");
}

/* ---------- CMS config ---------- */
if (exists("frontend/admin/config.yml")) {
  const config = read("frontend/admin/config.yml");
  const repoMatch = config.match(/^\s*repo:\s*(\S+)\s*$/m);
  if (!repoMatch) {
    fail("frontend/admin/config.yml has no repo setting");
  } else if (/YOUR_GITHUB_USERNAME|your-user/i.test(repoMatch[1])) {
    fail("frontend/admin/config.yml still has a placeholder repo: " + repoMatch[1]);
  } else {
    ok("CMS repo: " + repoMatch[1]);
  }
  if (!/^\s*auth_endpoint:\s*\/api\/auth\s*$/m.test(config)) {
    fail("frontend/admin/config.yml must use auth_endpoint: /api/auth");
  } else {
    ok("CMS auth endpoint: /api/auth");
  }
  if (!/^\s*path:\s*["']?frontend\/content\/site\.json["']?\s*$/m.test(config)) {
    fail("frontend/admin/config.yml must edit frontend/content/site.json");
  } else {
    ok("CMS edits frontend/content/site.json");
  }
  if (!/^\s*media_folder:\s*["']?frontend\/assets\/uploads["']?\s*$/m.test(config)) {
    fail("frontend/admin/config.yml media_folder must be frontend/assets/uploads");
  } else {
    ok("CMS uploads to frontend/assets/uploads");
  }
}

/* ---------- JavaScript syntax ---------- */
const backendModules = [
  "backend/github.js",
  "backend/worker.js",
  "backend/api/auth.js",
  "backend/api/callback.js",
  "backend/api/content.js",
  "backend/api/health.js",
  "backend/api/logout.js"
];
for (const rel of backendModules) checkSyntax(rel, true);
for (const rel of ["frontend/scripts/build.js", "frontend/js/main.js", "frontend/js/dashboard.js"]) {
  checkSyntax(rel, false);
}

/* ---------- Generated output (verify only) ---------- */
if (checkDist) {
  const distFiles = [
    "frontend/dist/index.html",
    "frontend/dist/robots.txt",
    "frontend/dist/sitemap.xml",
    "frontend/dist/site.webmanifest",
    "frontend/dist/_headers",
    "frontend/dist/_worker.js",
    "frontend/dist/backend/worker.js",
    "frontend/dist/backend/github.js",
    "frontend/dist/css/styles.css",
    "frontend/dist/css/dashboard.css",
    "frontend/dist/js/main.js",
    "frontend/dist/js/content.js",
    "frontend/dist/js/dashboard.js",
    "frontend/dist/admin/index.html",
    "frontend/dist/admin/config.yml",
    "frontend/dist/dashboard/index.html",
    "frontend/dist/dashboard/dashboard.css",
    "frontend/dist/dashboard/dashboard.js",
    "frontend/dist/dashboard/assets/logo.png",
    "frontend/dist/assets/logo.png"
  ];
  for (const rel of distFiles) {
    if (exists(rel)) ok("build output: " + rel);
    else fail("missing build output: " + rel);
  }
  if (exists("frontend/dist/_worker.js")) {
    const workerEntry = read("frontend/dist/_worker.js");
    if (!/backend\/worker\.js/.test(workerEntry)) {
      fail("frontend/dist/_worker.js must re-export ./backend/worker.js");
    } else {
      ok("_worker.js points to backend/worker.js");
    }
  }
}

console.log("");
if (problems.length) {
  console.error("FAILED: " + problems.length + " problem(s). Fix them before deploy.");
  process.exit(1);
}
console.log("ALL LOCAL CHECKS PASSED");
