// Cloudflare Pages advanced-mode worker.
// The build copies this folder into frontend/dist/backend/ and writes
// frontend/dist/_worker.js that re-exports this default handler.
// All real backend code lives here in backend/ — no root functions folder.

import { onRequest as auth } from "./api/auth.js";
import { onRequest as callback } from "./api/callback.js";
import { onRequest as content } from "./api/content.js";
import { onRequest as health } from "./api/health.js";
import { onRequest as logout } from "./api/logout.js";

function normalize(pathname) {
  const clean = String(pathname || "").replace(/\/+$/, "");
  return clean || "/";
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = normalize(url.pathname);
    const context = { request, env, ctx, params: {} };

    switch (path) {
      case "/api/auth":
        return auth(context);
      case "/api/callback":
        return callback(context);
      case "/api/content":
        return content(context);
      case "/api/health":
        return health(context);
      case "/api/logout":
        return logout(context);
      default:
        // Pages advanced mode: the worker owns every request, so forward
        // anything that is not an API route to the static site assets.
        return env.ASSETS.fetch(request);
    }
  }
};
