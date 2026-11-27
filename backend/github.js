// Shared backend helpers for Cloudflare Pages Functions.
// The GitHub token is read from the HttpOnly cookie set by /api/callback.

const TOKEN_COOKIE = "wt_cms_token";

export function tokenFromRequest(request) {
  const cookie = String(request.headers.get("cookie") || "");
  const match = cookie.match(new RegExp("(?:^|;\\s*)" + TOKEN_COOKIE + "=([^;]+)"));
  return match ? decodeURIComponent(match[1]) : "";
}

export function repoFromEnv(env) {
  return env.GITHUB_REPO || "purpleideajo/wakedtech";
}

export function branchFromEnv(env) {
  return env.GITHUB_BRANCH || "main";
}

async function githubRequest(env, path, token, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/vnd.github+json");
  headers.set("User-Agent", "wakedtech-cms-api");
  if (token) headers.set("Authorization", "Bearer " + token);

  const res = await fetch("https://api.github.com" + path, {
    method: options.method || "GET",
    headers,
    body: options.body
  });

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = { raw: text }; }

  if (!res.ok) {
    const message = data && (data.message || data.error_description) ? (data.message || data.error_description) : "GitHub request failed";
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

function decodeBase64Utf8(value) {
  const binary = atob(String(value || "").replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, function (c) { return c.charCodeAt(0); });
  return new TextDecoder().decode(bytes);
}

function encodeBase64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export async function getSiteFile(env, token) {
  const data = await githubRequest(
    env,
    "/repos/" + repoFromEnv(env) + "/contents/content/site.json?ref=" + encodeURIComponent(branchFromEnv(env)),
    token
  );
  return { sha: data.sha, content: JSON.parse(decodeBase64Utf8(data.content)) };
}

export async function saveSiteFile(env, token, content, message) {
  const current = await getSiteFile(env, token);
  const serialized = JSON.stringify(content, null, 2) + "\n";
  const data = await githubRequest(
    env,
    "/repos/" + repoFromEnv(env) + "/contents/content/site.json",
    token,
    {
      method: "PUT",
      body: JSON.stringify({
        message: message || "Update website content from dashboard",
        content: encodeBase64Utf8(serialized),
        sha: current.sha,
        branch: branchFromEnv(env)
      })
    }
  );
  return { sha: data.content && data.content.sha, commit: data.commit && data.commit.sha };
}

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}
