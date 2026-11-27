#!/usr/bin/env node
/**
 * Frontend output tests — run with: npm test
 * Checks the generated frontend/dist/ without needing a browser.
 */
const fs = require("fs");
const path = require("path");

const PROJECT = path.resolve(__dirname, "../..");
const DIST = path.join(PROJECT, "frontend/dist");
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    console.log("  OK   " + name);
  } else {
    failures.push(name);
    console.error("  FAIL " + name + (detail ? " — " + detail : ""));
  }
}
function read(rel) {
  return fs.readFileSync(path.join(DIST, rel), "utf8");
}

console.log("Testing frontend output...\n");

const html = read("index.html");

check("index.html generated", html.length > 10000, String(html.length));
check("Arabic is the default language", /<html[^>]*lang="ar"/.test(html));
check("Arabic title rendered", html.includes("واكد تك"));
check("English title rendered", html.includes("Waked Tech"));
check("canonical URL is wakedtech.com", html.includes('rel="canonical" href="https://wakedtech.com/"'));
check("og:image URL has no double slash", html.includes('property="og:image" content="https://wakedtech.com/assets/logo.png"'));
check("JSON-LD logo URL is valid", html.includes('"logo": "https://wakedtech.com/assets/logo.png"'));
check("email is correct", html.includes("info@wakedtech.com"));
check("phone is correct", html.includes("+961 81 110 210"));
check("WhatsApp number is correct", (html.match(/wa\.me\/96181110210/g) || []).length >= 3);
check("Facebook link is correct", html.includes("https://www.facebook.com/waked.tech/"));
check("Instagram link is correct", html.includes("https://www.instagram.com/waked_tech/"));

const cards = (html.match(/<article class="card[^"]*"/g) || []).length;
check("6 service cards rendered", cards === 6, String(cards));
check("services intro copy is correct", html.includes("كل ما تحتاجه من الكهرباء والطاقة") && html.includes("تجدونه عندنا، مع نصيحة صادقة وسعر واضح."));

const steps = (html.match(/class="step-num"/g) || []).length;
check("4 process steps rendered", steps === 4, String(steps));

check("map iframe rendered", html.includes("<iframe"));
check("no placeholder repo text", !html.includes("YOUR_GITHUB_USERNAME"));
check("CSS linked", html.includes("css/styles.css"));
check("JS linked", html.includes("js/main.js"));

const contentJs = read("js/content.js");
let runtime = null;
try {
  runtime = JSON.parse(contentJs.replace(/^window\.WAKED_CONTENT\s*=\s*/, "").replace(/;\s*$/, ""));
} catch (error) {
  check("runtime content is valid JSON", false, error.message);
}
if (runtime) {
  check("runtime content has both languages", Boolean(runtime.meta && runtime.meta.title && runtime.meta.title.ar && runtime.meta.title.en));
  check("runtime WhatsApp number is correct", runtime.whatsappNumber === "96181110210", runtime.whatsappNumber);
  check("runtime WhatsApp message has both languages", Boolean(runtime.whatsappMessage && runtime.whatsappMessage.ar && runtime.whatsappMessage.en));
}

const dash = read("dashboard/index.html");
check("dashboard generated", dash.includes("لوحة تحكم واكد تك") || dash.includes("Waked Tech Dashboard"));
check("dashboard has 6 edit cards", (dash.match(/class="dash-card"/g) || []).length === 6);
check("dashboard links to Decap CMS", dash.includes('href="/admin/"'));
check("dashboard links to health API", dash.includes('href="/api/health"'));

const adminConfig = read("admin/config.yml");
check("CMS config in build output", adminConfig.includes("repo: purpleideajo/wakedtech"));
check("CMS writes to frontend/content/site.json", adminConfig.includes("frontend/content/site.json"));

const workerEntry = read("_worker.js");
check("Cloudflare worker installed in output", workerEntry.includes("./backend/worker.js"));
check("backend worker copied into output", fs.existsSync(path.join(DIST, "backend/worker.js")));

console.log("");
if (failures.length) {
  console.error("FRONTEND TESTS FAILED: " + failures.length);
  process.exit(1);
}
console.log("FRONTEND TESTS PASSED");
