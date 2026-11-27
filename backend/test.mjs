// Backend API tests — run with: npm test
// Mocks GitHub + Cloudflare ASSETS, then calls the real worker and API modules.

import fs from "node:fs";
import worker from "./worker.js";

const sitePath = new URL("../frontend/content/site.json", import.meta.url);
const sample = JSON.parse(fs.readFileSync(sitePath, "utf8"));

const failures = [];
function check(name, condition, detail) {
  if (condition) {
    console.log("  OK   " + name);
  } else {
    failures.push(name);
    console.error("  FAIL " + name + (detail ? " — " + detail : ""));
  }
}

const env = {
  GITHUB_CLIENT_ID: "test_client",
  GITHUB_CLIENT_SECRET: "test_secret",
  GITHUB_REPO: "purpleideajo/wakedtech",
  GITHUB_BRANCH: "main",
  ASSETS: {
    async fetch(request) {
      return new Response("STATIC:" + new URL(request.url).pathname, {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=UTF-8" }
      });
    }
  }
};

let putBody = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async function mockFetch(input, options = {}) {
  const url = String(input);

  if (url === "https://github.com/login/oauth/access_token" && options.method === "POST") {
    return new Response(JSON.stringify({ access_token: "test_token" }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  }

  if (url.startsWith("https://api.github.com/repos/")) {
    if (options.method === "PUT") {
      putBody = JSON.parse(options.body);
      return new Response(JSON.stringify({
        content: { sha: "sha456" },
        commit: { sha: "commit789" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({
      sha: "sha123",
      content: Buffer.from(JSON.stringify(sample), "utf8").toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  return realFetch(input, options);
};

function request(path, init = {}) {
  return new Request("https://wakedtech.com" + path, init);
}

console.log("Testing backend API...\n");

/* ---------- /api/health ---------- */
const healthRes = await worker.fetch(request("/api/health"), env, {});
const health = await healthRes.json();
check("GET /api/health returns 200", healthRes.status === 200, String(healthRes.status));
check("GET /api/health reports repo", health.repo === "purpleideajo/wakedtech", health.repo);
check("GET /api/health reports branch", health.branch === "main", health.branch);
check("GET /api/health detects OAuth config", health.githubOAuthConfigured === true);

const healthSlashRes = await worker.fetch(request("/api/health/"), env, {});
check("trailing slash routes to health", healthSlashRes.status === 200, String(healthSlashRes.status));

/* ---------- /api/auth ---------- */
const authRes = await worker.fetch(request("/api/auth"), env, {});
const authCookies = authRes.headers.getSetCookie();
const stateCookie = authCookies.find(function (c) { return c.startsWith("decap_oauth_state="); });
const state = stateCookie ? stateCookie.split(";")[0].split("=")[1] : "";
const location = authRes.headers.get("Location") || "";
check("GET /api/auth redirects", authRes.status === 302 && /^https:\/\/github\.com\/login\/oauth\/authorize/.test(location), location);
const authUrl = location ? new URL(location) : null;
check("GET /api/auth sends client id", Boolean(authUrl && authUrl.searchParams.get("client_id") === "test_client"));
check("GET /api/auth sends callback URL", Boolean(authUrl && authUrl.searchParams.get("redirect_uri") === "https://wakedtech.com/api/callback"));
check("GET /api/auth requests repo scope", Boolean(authUrl && authUrl.searchParams.get("scope") === "repo user"));
check("GET /api/auth sets OAuth state cookie", Boolean(stateCookie));

/* ---------- /api/callback ---------- */
const callbackRes = await worker.fetch(
  request("/api/callback?code=abc123&state=" + encodeURIComponent(state), {
    headers: { Cookie: "decap_oauth_state=" + state }
  }),
  env,
  {}
);
const callbackHtml = await callbackRes.text();
const callbackCookies = callbackRes.headers.getSetCookie();
check("GET /api/callback returns 200", callbackRes.status === 200, String(callbackRes.status));
check("GET /api/callback posts success message", callbackHtml.includes("authorization:github:success"));
check("GET /api/callback returns access token", callbackHtml.includes("test_token"));
check("GET /api/callback sets session cookie", callbackCookies.some(function (c) { return c.startsWith("wt_cms_token=test_token"); }));
check("GET /api/callback clears state cookie", callbackCookies.some(function (c) { return c.startsWith("decap_oauth_state=;") && c.includes("Max-Age=0"); }));

/* ---------- /api/content GET ---------- */
const contentRes = await worker.fetch(
  request("/api/content", { headers: { Cookie: "wt_cms_token=test_token" } }),
  env,
  {}
);
const contentPayload = await contentRes.json();
check("GET /api/content returns 200", contentRes.status === 200, String(contentRes.status));
check("GET /api/content returns site content", Boolean(contentPayload.content && contentPayload.content.meta && contentPayload.content.contact));
check("GET /api/content returns GitHub sha", contentPayload.sha === "sha123", contentPayload.sha);

const unauthRes = await worker.fetch(request("/api/content"), env, {});
check("GET /api/content rejects missing cookie", unauthRes.status === 401, String(unauthRes.status));

/* ---------- /api/content PUT ---------- */
const updated = JSON.parse(JSON.stringify(sample));
updated.contact.phone = "81 110 211";
const putRes = await worker.fetch(
  request("/api/content", {
    method: "PUT",
    headers: {
      Cookie: "wt_cms_token=test_token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ message: "Test update", content: updated })
  }),
  env,
  {}
);
const putPayload = await putRes.json();
check("PUT /api/content returns 200", putRes.status === 200, String(putRes.status));
check("PUT /api/content returns commit sha", putPayload.commit === "commit789", putPayload.commit);
check("PUT /api/content sends GitHub sha", Boolean(putBody && putBody.sha === "sha123"));
check("PUT /api/content sends branch", Boolean(putBody && putBody.branch === "main"));

let decodedPut = null;
try {
  decodedPut = JSON.parse(Buffer.from(putBody.content, "base64").toString("utf8"));
} catch (_) {}
check("PUT /api/content writes valid JSON", Boolean(decodedPut && decodedPut.meta && decodedPut.contact));
check("PUT /api/content saves the change", Boolean(decodedPut && decodedPut.contact.phone === "81 110 211"), decodedPut && decodedPut.contact.phone);

/* ---------- /api/logout ---------- */
const logoutRes = await worker.fetch(
  request("/api/logout", { headers: { Cookie: "wt_cms_token=test_token" } }),
  env,
  {}
);
const logoutCookies = logoutRes.headers.getSetCookie();
check("GET /api/logout redirects to admin", logoutRes.status === 302 && logoutRes.headers.get("Location") === "/admin/");
check("GET /api/logout clears session cookie", logoutCookies.some(function (c) { return c.startsWith("wt_cms_token=;") && c.includes("Max-Age=0"); }));
check("GET /api/logout clears state cookie", logoutCookies.some(function (c) { return c.startsWith("decap_oauth_state=;") && c.includes("Max-Age=0"); }));

/* ---------- static asset fallback ---------- */
const staticRes = await worker.fetch(request("/dashboard/"), env, {});
const staticBody = await staticRes.text();
check("unknown routes go to static assets", staticBody === "STATIC:/dashboard/", staticBody);

globalThis.fetch = realFetch;

console.log("");
if (failures.length) {
  console.error("BACKEND TESTS FAILED: " + failures.length);
  process.exit(1);
}
console.log("BACKEND TESTS PASSED");
