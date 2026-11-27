# Backend / API reference

The site is a static frontend, but it has a real backend running as **Cloudflare Pages Functions**.

```
frontend/   static HTML/CSS/JS built into dist/
backend/    shared GitHub helpers (ES modules) imported by the functions
functions/  Cloudflare Pages Functions = backend routes + API
admin/      Decap CMS editor
dashboard/  bilingual CMS dashboard
content/    site.json — the single source of truth
```

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | public | Status, configured repo/branch, OAuth config flag |
| GET | `/api/content` | GitHub OAuth cookie | Read `content/site.json` from GitHub |
| PUT | `/api/content` | GitHub OAuth cookie | Update `content/site.json` and create a commit |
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

`PUT /api/content` expects the **full** `content/site.json` object under `content`, or as the body itself. It fetches the current `sha` from GitHub automatically, so no manual `sha` is needed.

## Environment variables

Set in Cloudflare Pages → Settings → Environment variables:

| Variable | Required | Default |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | yes for CMS login | — |
| `GITHUB_CLIENT_SECRET` | yes for CMS login | — |
| `GITHUB_REPO` | recommended | `purpleideajo/wakedtech` |
| `GITHUB_BRANCH` | optional | `main` |

If you move the repo to `wakedtech/wakedtech`, set `GITHUB_REPO=wakedtech/wakedtech` and update `admin/config.yml` too.

## Dashboard

- URL after deploy: `https://wakedtech.com/dashboard/`
- Shows live API status and a summary read from `/api/content`.
- Links to the Decap editor, media library, live site and logout.

## Notes

- No database is required: the GitHub repo is the data store, with full history and rollback.
- Every CMS publish is a Git commit; Cloudflare Pages rebuilds the static frontend automatically.
- Leads currently go straight to WhatsApp (`+961 81 110 210`). A contact-form API can be added later if you want leads stored in a database or GitHub Issues.
