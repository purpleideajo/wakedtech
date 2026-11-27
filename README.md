# Waked Tech website (GitHub → Cloudflare → CMS)

Bilingual (Arabic / English) landing page for **wakedtech.com**.
Everything visible on the site is editable from a CMS — no coding needed.

## How it works

```
                 ┌──────────── frontend ────────────┐
content/site.json ──► scripts/build.js ──► dist/ ──► Cloudflare Pages ──► wakedtech.com
        ▲                                                   ▲
        │                                                   │
   admin/ + dashboard/                              functions/api (backend + API)
   Decap CMS editor / dashboard                     OAuth · /api/content · /api/health
        │                                                   │
        └────────── publish = GitHub commit ─────────────────┘
```

- `content/site.json` is the **single source of truth** for all text, links, phone/WhatsApp, SEO and section content.
- `src/index.template.html` is the layout (only change this if you want to change the design).
- `admin/config.yml` defines the CMS fields.
- `functions/api/` provides GitHub OAuth on Cloudflare Pages so `/admin/` works without Netlify.
- `scripts/build.js` generates `dist/` and copies `css`, `js`, `assets`, `admin`, `dashboard`.
- `scripts/check.js` validates the local folder before deploy.

## Run locally

```bash
npm run build        # generate dist/
npm run check        # validate content, CMS config and JS syntax
npm run verify       # build + validate generated output
npm run preview      # serves dist/ on http://localhost:3000
```

Or simply open `dist/index.html` after `npm run build` (relative paths are used).

## Edit content

**Easy way:** go to `https://wakedtech.com/dashboard/` for the overview, then open `https://wakedtech.com/admin/`, log in with GitHub, change anything, click **Publish changes**. Cloudflare rebuilds automatically.

**Offline way:** edit `content/site.json`, then:

```bash
npm run build
```

Both languages are stored together: every text field has `ar` and `en` versions. The EN/AR button on the site switches instantly.

## What you can change in the CMS

SEO title & description, canonical URL, social image path, brand name/logo/favicon/tagline, phone, WhatsApp number + pre-filled message, email, address, opening-hours text, map query or exact map URLs, Facebook/Instagram links, local-business schema data and coordinates, menu labels, hero (title, subtitle, buttons, trust chips, optional photo), floating hero badges, scrolling strip, all six service cards, projects, "why us" points, distributor card, 4 process steps, contact labels, footer text and small UI text.

Photos: upload in the CMS (Media page). Uploaded images are saved to `assets/uploads/` and published automatically. To use a photo, paste its path (for example `assets/uploads/shop-front.jpg`) into the matching field. Leave `hero.image` empty to keep the built-in solar illustration.

## File map

| Path | Purpose |
| --- | --- |
| `content/site.json` | All website content (CMS writes this file) |
| `src/index.template.html` | HTML layout with placeholders |
| `scripts/build.js` | Generator (zero dependencies) |
| `scripts/check.js` | Local folder and content health check |
| `admin/` | Decap CMS login page + field config |
| `dashboard/` | Bilingual CMS dashboard UI |
| `functions/api/` | Backend routes: OAuth, content API, health, logout |
| `backend/` | Shared server-side GitHub helpers used by the API |
| `API.md` | Endpoint and environment-variable reference |
| `css/styles.css` | Frontend design / responsive / RTL |
| `css/dashboard.css` | Dashboard styling |
| `js/main.js` | Language switch, mobile menu, WhatsApp links, scroll effects |
| `js/content.js` | Generated from site.json for the language switch |
| `assets/` | Logo, favicon, CMS uploads |
| `assets/uploads/` | Photos uploaded from the CMS (tracked folder, generated images ignored until committed by CMS) |
| `dist/` | Generated site — do not edit, do not commit |
| `DEPLOY.md` | GitHub + Cloudflare setup, step by step |
| `GOOGLE-BUSINESS.md` | Google Business Profile copy-paste kit |
| `MARKETING.md` | Ready social posts and review request |

## Before go-live checklist

1. Pushed to GitHub: <https://github.com/purpleideajo/wakedtech>.
2. `admin/config.yml` already points to `purpleideajo/wakedtech`.
3. In Cloudflare Pages add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, then connect the custom domains.
4. Set your real opening hours in the CMS (the site currently says "call to confirm").
5. Replace `ogImage` with a real 1200×630 photo of the shop/products.
6. Paste the exact Google Maps share link into `contact.mapEmbedUrl` / `contact.mapLinkUrl`.
7. See `GOOGLE-BUSINESS.md` for the Google listing (needs your Google login).
