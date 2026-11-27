#!/usr/bin/env node
/**
 * Local folder health check for Waked Tech.
 * Run: npm run check       (source only)
 *      npm run verify      (build + generated dist check)
 * Zero dependencies.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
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
  return path.join(ROOT, rel);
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

console.log("Checking local Waked Tech folder...\n");

/* ---------- Required files ---------- */
const required = [
  "package.json",
  "content/site.json",
  "src/index.template.html",
  "scripts/build.js",
  "admin/index.html",
  "admin/config.yml",
  "dashboard/index.html",
  "css/styles.css",
  "css/dashboard.css",
  "js/main.js",
  "js/dashboard.js",
  "backend/github.js",
  "functions/api/auth.js",
  "functions/api/callback.js",
  "functions/api/content.js",
  "functions/api/health.js",
  "functions/api/logout.js",
  "assets/logo.png",
  "assets/favicon.svg",
  "API.md",
  "DEPLOY.md",
  "README.md"
];
for (const rel of required) {
  if (exists(rel)) ok("file: " + rel);
  else fail("missing file: " + rel);
}

/* ---------- Content integrity ---------- */
let site = null;
if (exists("content/site.json")) {
  try {
    site = JSON.parse(read("content/site.json"));
    ok("content/site.json is valid JSON");
  } catch (error) {
    fail("content/site.json is not valid JSON: " + error.message);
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
if (exists("admin/config.yml")) {
  const config = read("admin/config.yml");
  const repoMatch = config.match(/^\s*repo:\s*(\S+)\s*$/m);
  if (!repoMatch) {
    fail("admin/config.yml has no repo setting");
  } else if (/YOUR_GITHUB_USERNAME|your-user/i.test(repoMatch[1])) {
    fail("admin/config.yml still has a placeholder repo: " + repoMatch[1]);
  } else {
    ok("CMS repo: " + repoMatch[1]);
  }
  if (!/^\s*auth_endpoint:\s*\/api\/auth\s*$/m.test(config)) {
    fail("admin/config.yml must use auth_endpoint: /api/auth");
  } else {
    ok("CMS auth endpoint: /api/auth");
  }
  if (!/^\s*path:\s*["']?content\/site\.json["']?\s*$/m.test(config)) {
    fail("admin/config.yml must edit content/site.json");
  } else {
    ok("CMS edits content/site.json");
  }
}

/* ---------- JavaScript syntax ---------- */
const esmFiles = fs.readdirSync(abs("functions/api"))
  .filter(function (file) { return file.endsWith(".js"); })
  .map(function (file) { return "functions/api/" + file; });
esmFiles.push("backend/github.js");

for (const rel of esmFiles) checkSyntax(rel, true);
for (const rel of ["scripts/build.js", "js/main.js", "js/dashboard.js"]) checkSyntax(rel, false);

/* ---------- Generated output (verify only) ---------- */
if (checkDist) {
  const distFiles = [
    "dist/index.html",
    "dist/robots.txt",
    "dist/sitemap.xml",
    "dist/site.webmanifest",
    "dist/_headers",
    "dist/css/styles.css",
    "dist/css/dashboard.css",
    "dist/js/main.js",
    "dist/js/content.js",
    "dist/js/dashboard.js",
    "dist/admin/index.html",
    "dist/admin/config.yml",
    "dist/dashboard/index.html",
    "dist/dashboard/dashboard.css",
    "dist/dashboard/dashboard.js",
    "dist/dashboard/assets/logo.png",
    "dist/assets/logo.png"
  ];
  for (const rel of distFiles) {
    if (exists(rel)) ok("build output: " + rel);
    else fail("missing build output: " + rel);
  }
}

console.log("");
if (problems.length) {
  console.error("FAILED: " + problems.length + " problem(s). Fix them before deploy.");
  process.exit(1);
}
console.log("ALL LOCAL CHECKS PASSED");
