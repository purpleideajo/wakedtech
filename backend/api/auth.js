// Cloudflare Pages Function: starts the GitHub OAuth flow for Decap CMS.
// Required env vars in Cloudflare Pages: GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.

const STATE_COOKIE = "decap_oauth_state";

function makeState() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16))).join("");
}

export async function onRequest(context) {
  const { request, env } = context;

  try {
    if (!env.GITHUB_CLIENT_ID) {
      return new Response("Missing GITHUB_CLIENT_ID. Add it in Cloudflare Pages → Settings → Environment variables.", {
        status: 500,
        headers: { "Content-Type": "text/plain; charset=UTF-8" }
      });
    }

    const url = new URL(request.url);
    const state = makeState();
    const authorize = new URL("https://github.com/login/oauth/authorize");
    authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
    authorize.searchParams.set("redirect_uri", url.origin + "/api/callback");
    authorize.searchParams.set("scope", "repo user");
    authorize.searchParams.set("state", state);

    return new Response(null, {
      status: 302,
      headers: {
        Location: authorize.href,
        "Set-Cookie": `${STATE_COOKIE}=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return new Response(error && error.message ? error.message : String(error), {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=UTF-8" }
    });
  }
}
