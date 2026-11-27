# Deploy plan — GitHub first, then Cloudflare, then CMS login

This site is ready to deploy. The code is local in `E:\00-2026\opencode\wakedtech`.
Nothing has been pushed yet because there is **no authenticated GitHub account** in this environment (`gh` is not installed, no GitHub token is set). I did not want to guess your GitHub username.

## 1. What I need from you for GitHub

Choose **one**:

**A. Recommended / safest:** create an empty GitHub repo yourself, then send me the URL.
- Go to <https://github.com/new>
- Repository name: `wakedtech`
- Public or private: your choice (private is fine)
- **Do not** tick “Add a README”, `.gitignore` or license — I already have those files.
- Send me the link, e.g. `https://github.com/YOUR_USER/wakedtech`

**B.** Give me a GitHub Personal Access Token that can create repos and push code (fine-grained token: **Contents: read/write**, **Metadata: read**, plus repository creation permission), and tell me the username. I will create the repo and push it.

> Please do not send me your GitHub password. A token or an empty repo URL is enough.

Once I have one of those, I will run:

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
2. Pick GitHub → the `wakedtech` repo → **Begin setup**.
3. Build settings:
   - Framework preset: **None**
   - Root directory: `/` (leave empty)
   - Build command: `npm run build`
   - Build output directory: `dist`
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

The CMS is already built into `/admin/` and uses a Cloudflare Function for GitHub OAuth (`functions/api/auth.js` and `functions/api/callback.js`).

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

### 3c. Point the CMS at the real repo

In `admin/config.yml`, replace:

```yaml
repo: YOUR_GITHUB_USERNAME/wakedtech
```

with your real owner/repo, commit and push. I will do this as soon as you give me the repo URL.

Then open `https://wakedtech.com/admin/`, click **Login with GitHub**, and edit anything. Publishing a change creates a GitHub commit, and Cloudflare rebuilds automatically in about a minute.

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
- Photos uploaded through **Media** go to `assets/uploads/` and are published automatically

## 5. What still needs your login / your data

| Item | Why I need you |
| --- | --- |
| GitHub repo URL or token | I cannot push without authentication |
| Cloudflare account | To connect GitHub, add custom domain and OAuth env vars. If you want me to do it via API, send a Cloudflare API token with `Pages:Edit` and `Zone:DNS:Edit` plus account/zone IDs |
| Google Business Profile | Needs your Google login. See `GOOGLE-BUSINESS.md` for copy-paste text |
| Exact opening hours | Currently the site says “call to confirm today’s hours” |
| Exact Google Maps pin | Current map uses a text search for Kamid El Loz; paste the exact share link and I will wire it in |
| Real photos + 1200×630 cover | Instagram blocked most images; current OG image is the logo |
