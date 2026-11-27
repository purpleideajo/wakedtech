# Waked Tech website (GitHub → Cloudflare → CMS)

Bilingual (Arabic / English) landing page for **wakedtech.com**.
Everything visible on the site is editable from a CMS — no coding needed.

## Folder layout

The project has **two main folders only**:

```
wakedtech/
├── frontend/     site, CMS editor, dashboard, build scripts
├── backend/      API routes, GitHub helpers, Cloudflare worker
├── package.json  root commands (build / check / verify / preview)
└── *.md          deploy and marketing docs
```

```
frontend/content/site.json ──► frontend/scripts/build.js ──► frontend/dist/ ──► Cloudflare Pages
          ▲                                                        ▲
          │                                                        │
   frontend/admin/ + frontend/dashboard/                   backend/ (worker + API)
   Decap CMS editor / dashboard                            OAuth · /api/content · /api/health
          │                                                        │
          └────────── publish = GitHub commit ──────────────────────┘
```

- `frontend/content/site.json` is the **single source of truth** for all text, links, phone/WhatsApp, SEO and section content.
- `frontend/src/index.template.html` is the layout (only change this if you want to change the design).
- `frontend/admin/config.yml` defines the CMS fields and writes to `frontend/content/site.json`.
- `backend/` holds all server-side code: OAuth, `/api/content`, `/api/health`, `/api/logout` and the Cloudflare Pages worker.
- `frontend/scripts/build.js` generates `frontend/dist/` and copies the backend into it as `_worker.js`.
- `frontend/scripts/check.js` validates the whole folder before deploy.

## Run locally

```bash
npm run build        # generate frontend/dist/
npm run check        # validate content, CMS config and JS syntax
npm run verify       # build + validate generated output
npm test             # build + frontend output tests + backend API tests
npm run preview      # serves frontend/dist/ on http://localhost:3000
```

Or simply open `frontend/dist/index.html` after `npm run build` (relative paths are used).

## Edit content

**Easy way:** go to `https://wakedtech.com/dashboard/` for the overview, then open `https://wakedtech.com/admin/`, log in with GitHub, change anything, click **Publish changes**. Cloudflare rebuilds automatically.

**Offline way:** edit `frontend/content/site.json`, then:

```bash
npm run build
```

Both languages are stored together: every text field has `ar` and `en` versions. The EN/AR button on the site switches instantly.

## What you can change in the CMS

SEO title & description, canonical URL, social image path, brand name/logo/favicon/tagline, phone, WhatsApp number + pre-filled message, email, address, opening-hours text, map query or exact map URLs, Facebook/Instagram links, local-business schema data and coordinates, menu labels, hero (title, subtitle, buttons, trust chips, optional photo), floating hero badges, scrolling strip, all six service cards, projects, "why us" points, distributor card, 4 process steps, contact labels, footer text and small UI text.

Photos: upload in the CMS (Media page). Uploaded images are saved to `frontend/assets/uploads/` and published to `/assets/uploads/`. To use a photo, paste its public path (for example `assets/uploads/shop-front.jpg`) into the matching field. Leave `hero.image` empty to keep the built-in solar illustration.

## File map

### Frontend

| Path | Purpose |
| --- | --- |
| `frontend/content/site.json` | All website content (CMS writes this file) |
| `frontend/src/index.template.html` | HTML layout with placeholders |
| `frontend/scripts/build.js` | Generator (zero dependencies) |
| `frontend/scripts/check.js` | Local folder and content health check |
| `frontend/scripts/test.js` | Frontend output tests |
| `frontend/admin/` | Decap CMS login page + field config |
| `frontend/dashboard/` | Bilingual CMS dashboard UI |
| `frontend/css/styles.css` | Site design / responsive / RTL |
| `frontend/css/dashboard.css` | Dashboard styling |
| `frontend/js/main.js` | Language switch, mobile menu, WhatsApp links, scroll effects |
| `frontend/js/content.js` | Generated from site.json for the language switch |
| `frontend/assets/` | Logo, favicon, CMS uploads |
| `frontend/dist/` | Generated site — do not edit, do not commit |

### Backend

| Path | Purpose |
| --- | --- |
| `backend/github.js` | GitHub contents API helpers (read/write `site.json`) |
| `backend/worker.js` | Cloudflare Pages advanced-mode router |
| `backend/api/auth.js` | Start GitHub OAuth |
| `backend/api/callback.js` | Finish OAuth, set the CMS session cookie |
| `backend/api/content.js` | `GET` / `PUT /api/content` |
| `backend/api/health.js` | `GET /api/health` |
| `backend/api/logout.js` | Clear session cookies |
| `backend/test.mjs` | Backend API tests with mocked GitHub |
| `backend/API.md` | Endpoint and environment-variable reference |

### Root docs

| Path | Purpose |
| --- | --- |
| `DEPLOY.md` | GitHub + Cloudflare setup, step by step |
| `GOOGLE-BUSINESS.md` | Google Business Profile copy-paste kit |
| `MARKETING.md` | Ready social posts and review request |

## Before go-live checklist

1. Pushed to GitHub: <https://github.com/purpleideajo/wakedtech>.
2. `frontend/admin/config.yml` already points to `purpleideajo/wakedtech`.
3. Cloudflare Pages build command `npm run build`, output directory `frontend/dist`.
4. In Cloudflare Pages add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, then connect the custom domains.
5. Set your real opening hours in the CMS (the site currently says "call to confirm").
6. Replace `ogImage` with a real 1200×630 photo of the shop/products.
7. Paste the exact Google Maps share link into `contact.mapEmbedUrl` / `contact.mapLinkUrl`.
8. See `GOOGLE-BUSINESS.md` for the Google listing (needs your Google login).
