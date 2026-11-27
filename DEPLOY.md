# Deploy plan — GitHub first, then Cloudflare, then CMS login

This site is ready to deploy. The code is local in `E:\00-2026\opencode\wakedtech`.

**GitHub is done:** the repo is live at <https://github.com/purpleideajo/wakedtech> and the first commit has been pushed. The CMS config already points to `purpleideajo/wakedtech`.

The notes below are kept for reference / future repos. You do not need to create anything.

## 1. What was needed for GitHub (already done)

One of:

**A. Recommended / safest:** create an empty GitHub repo yourself, then send me the URL.
- Go to <https://github.com/new>
- Repository name: `wakedtech`
- Public or private: your choice (private is fine)
- **Do not** tick “Add a README”, `.gitignore` or license — I already have those files.
- Send me the link, e.g. `https://github.com/YOUR_USER/wakedtech`

**B.** Give me a GitHub Personal Access Token that can create repos and push code (fine-grained token: **Contents: read/write**, **Metadata: read**, plus repository creation permission), and tell me the username. I will create the repo and push it.

> Please do not send me your GitHub password. A token or an empty repo URL is enough.

For this project I ran (with the already-stored GitHub credential for `purpleideajo`):

```bash
git init -b main
git config user.name "Waked Tech"
git config user.email "info@wakedtech.com"
git remote add origin https://github.com/<YOUR_USER>/wakedtech.git
git add -A
git commit -m "Build bilingual Waked Tech site with Git-backed CMS"
git push -u origin main
```

I set the commit author to the business email (`info@wakedtech.com`) instead of the machine’s default `goldenplantjo` identity. Tell me if you want a different name/email on commits.

## 2. Cloudflare Pages (after GitHub push)

1. Cloudflare dashboard → **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
2. Pick GitHub → the `purpleideajo/wakedtech` repo → **Begin setup**.
3. Build settings:
   - Framework preset: **None**
   - Root directory: `/` (leave empty)
   - Build command: `npm run build`
   - Build output directory: `frontend/dist`
   - Node version: `20` (18+ works)
4. Click **Save and Deploy**. The first deploy will be `https://wakedtech.pages.dev`.
5. Go to the Pages project → **Custom domains** → add:
   - `wakedtech.com`
   - `www.wakedtech.com`
6. DNS:
   - If Cloudflare manages `wakedtech.com`, Cloudflare will create the required records for you. Accept them.
   - If the domain is at another registrar, add a `CNAME` for `www` pointing to your `*.pages.dev` URL, and a root `CNAME`/`ANAME`/`ALIAS` for `wakedtech.com` pointing to the same host, then add both names in Pages.
   - **Important:** do not delete existing `MX`, `SPF`, `DKIM` or verification `TXT` records. `info@wakedtech.com` email depends on them.

## 3. CMS login (Decap CMS + GitHub OAuth on Cloudflare)

The CMS is already built into `/admin/`. All backend code lives in `backend/`; the build puts a Cloudflare Pages worker at `frontend/dist/_worker.js` that serves `/api/auth`, `/api/callback`, `/api/content`, `/api/health` and `/api/logout`, then forwards everything else to the static site.

### 3a. Create the GitHub OAuth App

1. GitHub → **Settings** → **Developer settings** → **OAuth Apps** → **New OAuth App**.
2. Application name: `Waked Tech CMS`
3. Homepage URL: `https://wakedtech.com`
4. Authorization callback URL: `https://wakedtech.com`
   - If GitHub rejects that, use `https://wakedtech.com/api/callback`. The Cloudflare function redirects to `/api/callback`, which is a sub-path of the homepage URL.
5. Generate a **Client secret**. Copy the **Client ID** and secret.

### 3b. Add secrets in Cloudflare

Cloudflare Pages project → **Settings** → **Environment variables** → add to **Production** (and Preview if you want staging logins):

| Variable | Value |
| --- | --- |
| `GITHUB_CLIENT_ID` | from the OAuth App |
| `GITHUB_CLIENT_SECRET` | from the OAuth App |
| `GITHUB_REPO` | `purpleideajo/wakedtech` — change to `wakedtech/wakedtech` if the repo moves |
| `GITHUB_BRANCH` | `main` (optional; defaults to `main`) |

### 3c. CMS repo setting — already done

`frontend/admin/config.yml` already contains:

```yaml
repo: purpleideajo/wakedtech
```

Open `https://wakedtech.com/admin/`, click **Login with GitHub**, and edit anything. Publishing a change creates a GitHub commit, and Cloudflare rebuilds automatically in about a minute.

Only GitHub users with **write access** to the repo can log in to the CMS.

## 4. Everything editable in the CMS

- SEO title/description/canonical/social image
- Brand name, logo path, favicon path, tagline
- Phone, WhatsApp number + pre-filled message, email
- Address, opening-hours text, map query **or exact embed/link URL**
- Facebook/Instagram links, local SEO schema fields and map coordinates
- Menu labels, hero text/buttons/trust chips, hero photo (optional)
- Floating hero badges, scrolling marquee
- All 6 service cards, projects, “why us” points, distributor card
- 4 process steps, contact labels, footer text, small UI labels
- Photos uploaded through **Media** go to `frontend/assets/uploads/` and are published to `/assets/uploads/` automatically

The dashboard lives at `https://wakedtech.com/dashboard/`. It uses the backend API (`/api/health`, `/api/content`) documented in `backend/API.md`.

## 5. What still needs your login / your data

| Item | Why I need you |
| --- | --- |
| GitHub OAuth App | Create it and add its client ID/secret to Cloudflare (steps above). Your GitHub login is needed for this one-time setup |
| Cloudflare account | To connect GitHub, add custom domain and OAuth env vars. If you want me to do it via API, send a Cloudflare API token with `Pages:Edit` and `Zone:DNS:Edit` plus account/zone IDs |
| Google Business Profile | Needs your Google login. See `GOOGLE-BUSINESS.md` for copy-paste text |
| Exact opening hours | Currently the site says “call to confirm today’s hours” |
| Exact Google Maps pin | Current map uses a text search for Kamid El Loz; paste the exact share link and I will wire it in |
| Real photos + 1200×630 cover | Instagram blocked most images; current OG image is the logo |
