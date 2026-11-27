// Simple status endpoint for the dashboard and uptime checks.

import { jsonResponse, repoFromEnv, branchFromEnv } from "../../backend/github.js";

export async function onRequest(context) {
  const { env } = context;
  return jsonResponse({
    ok: true,
    service: "wakedtech-cms-api",
    repo: repoFromEnv(env),
    branch: branchFromEnv(env),
    githubOAuthConfigured: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    time: new Date().toISOString()
  });
}
