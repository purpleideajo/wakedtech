// REST API for the CMS dashboard: read and update content/site.json on GitHub.

import { tokenFromRequest, getSiteFile, saveSiteFile, jsonResponse } from "../../backend/github.js";

export async function onRequest(context) {
  const { request, env } = context;
  const token = tokenFromRequest(request);

  if (!token) {
    return jsonResponse({ error: "Not authenticated. Sign in at /admin/ first." }, 401);
  }

  try {
    if (request.method === "GET") {
      const file = await getSiteFile(env, token);
      return jsonResponse({ ok: true, repo: env.GITHUB_REPO || "purpleideajo/wakedtech", branch: env.GITHUB_BRANCH || "main", sha: file.sha, content: file.content });
    }

    if (request.method === "PUT") {
      const body = await request.json();
      const content = body && body.content ? body.content : body;
      if (!content || typeof content !== "object" || !content.meta || !content.contact) {
        return jsonResponse({ error: "Invalid content payload." }, 400);
      }
      const result = await saveSiteFile(env, token, content, body.message || "Update website content from dashboard");
      return jsonResponse({ ok: true, ...result });
    }

    return jsonResponse({ error: "Method not allowed." }, 405);
  } catch (error) {
    const status = error && error.status ? error.status : 500;
    return jsonResponse({ error: error && error.message ? error.message : String(error) }, status);
  }
}
