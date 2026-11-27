# Backend / API reference

The site has a static **frontend** and a real **backend** running in the same Cloudflare Pages deploy.

```
frontend/     site source, CMS editor, dashboard, build script
frontend/dist/ generated output deployed to Cloudflare Pages
backend/      API routes, GitHub helpers and the Pages worker
backend/api/  one module per endpoint
```

The build copies `backend/` into `frontend/dist/backend/` and writes `frontend/dist/_worker.js`, which re-exports `backend/worker.js`. Cloudflare Pages advanced mode routes `/api/*` to the worker and serves all other paths as static assets.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | public | Status, configured repo/branch, OAuth config flag |
| GET | `/api/content` | GitHub OAuth cookie | Read `frontend/content/site.json` from GitHub |
| PUT | `/api/content` | GitHub OAuth cookie | Update `frontend/content/site.json` and create a commit |
| GET | `/api/auth` | public | Start GitHub OAuth for the CMS |
| GET | `/api/callback` | GitHub | Complete OAuth, set HttpOnly session cookie |
| GET | `/api/logout` | public | Clear session cookies |

The OAuth cookie is `wt_cms_token`, `HttpOnly`, `Secure`, `SameSite=Lax`, scoped to `/api`, valid 7 days. It is set by `/api/callback` after a successful GitHub login. Decap CMS handles its own token in `localStorage`; the cookie exists for this dashboard API.

## Example requests

```bash
curl https://wakedtech.com/api/health

curl -H "Cookie: wt_cms_token=..." https://wakedtech.com/api/content

curl -X PUT https://wakedtech.com/api/content \
  -H "Cookie: wt_cms_token=..." \
  -H "Content-Type: application/json" \
  -d '{"message":"Update phone","content":{...full site.json...}}'
```

`PUT /api/content` expects the **full** `frontend/content/site.json` object under `content`, or as the body itself. It fetches the current `sha` from GitHub automatically, so no manual `sha` is needed.

## Environment variables

Set in Cloudflare Pages → Settings → Environment variables:

| Variable | Required | Default |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | yes for CMS login | — |
| `GITHUB_CLIENT_SECRET` | yes for CMS login | — |
| `GITHUB_REPO` | recommended | `purpleideajo/wakedtech` |
| `GITHUB_BRANCH` | optional | `main` |

If you move the repo to `wakedtech/wakedtech`, set `GITHUB_REPO=wakedtech/wakedtech` and update `frontend/admin/config.yml` too.

## Dashboard

- URL after deploy: `https://wakedtech.com/dashboard/`
- Source: `frontend/dashboard/`
- Shows live API status and a summary read from `/api/content`.
- Links to the Decap editor, media library, live site and logout.

## Notes

- No database is required: the GitHub repo is the data store, with full history and rollback.
- Every CMS publish is a Git commit; Cloudflare Pages rebuilds the static frontend automatically.
- Leads currently go straight to WhatsApp (`+961 81 110 210`). A contact-form API can be added later if you want leads stored in a database or GitHub Issues.
