// Cloudflare Pages Function: completes the GitHub OAuth flow for Decap CMS.

const STATE_COOKIE = "decap_oauth_state";

function htmlResponse(status, content) {
  const payload = JSON.stringify("authorization:github:" + status + ":" + JSON.stringify(content))
    .replace(/</g, "\\u003c");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Content Manager — Signing in…</title></head>
<body>
<script>
  var receiveMessage = function (message) {
    window.opener.postMessage(${payload}, message.origin);
    window.removeEventListener("message", receiveMessage, false);
  };
  window.addEventListener("message", receiveMessage, false);
  window.opener.postMessage("authorizing:github", "*");
</script>
<p>${status === "success" ? "Signed in. You can close this window." : "Sign-in failed. Close this window and try again."}</p>
</body>
</html>`;

  return new Response(html, {
    status: status === "success" ? 200 : 401,
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}

function cookieValue(cookieHeader, name) {
  const match = String(cookieHeader || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[1]) : "";
}

export async function onRequest(context) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const state = url.searchParams.get("state") || "";
    const expected = cookieValue(request.headers.get("cookie"), STATE_COOKIE);

    if (!state || !expected || state !== expected) {
      const res = htmlResponse("error", { message: "Invalid OAuth state. Please try again." });
      res.headers.set("Set-Cookie", `${STATE_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      return res;
    }

    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
      const res = htmlResponse("error", { message: "Missing GitHub OAuth environment variables." });
      res.headers.set("Set-Cookie", `${STATE_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      return res;
    }

    const code = url.searchParams.get("code") || "";
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "wakedtech-decap-cms"
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code
      })
    });

    const result = await tokenResponse.json();
    const res = result.error || !result.access_token
      ? htmlResponse("error", { message: result.error_description || result.error || "Could not get an access token." })
      : htmlResponse("success", { token: result.access_token, provider: "github" });

    res.headers.delete("Set-Cookie");
    res.headers.append("Set-Cookie", `${STATE_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    if (result && result.access_token) {
      res.headers.append(
        "Set-Cookie",
        `wt_cms_token=${encodeURIComponent(result.access_token)}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`
      );
    }
    return res;
  } catch (error) {
    const res = htmlResponse("error", { message: error && error.message ? error.message : String(error) });
    res.headers.set("Set-Cookie", `${STATE_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    return res;
  }
}
