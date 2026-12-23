# Airo Studio

The official **Airo Studio** interior design and architecture portfolio, enquiry, and content-management website. The public experience is built with React 19, React Router 7, and Vite 8, while a Hono API running on **Cloudflare Workers** handles server-side metadata injection, authentication, media streaming, and persistence via **Cloudflare D1**.

## Live Deployment

| Environment | URL |
| --- | --- |
| **Production Website** | [https://airo-studio.portex-in.workers.dev](https://airo-studio.portex-in.workers.dev) |
| **Admin Panel** | [https://airo-studio.portex-in.workers.dev/admin](https://airo-studio.portex-in.workers.dev/admin) |

The live deployment runs on Cloudflare Workers backed by a remote Cloudflare D1 database (`airo-studio-db`) with `observability` enabled.

> **Note:** Admin routes return `X-Robots-Tag: noindex` and are protected by salted PBKDF2 password hashing, server-side sessions, and `HttpOnly` cookies.

---

## Table of Contents

- [Live Deployment](#live-deployment)
- [Features](#features)
  - [Public Website](#public-website)
  - [Admin Content Management System](#admin-content-management-system)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Public Routes](#public-routes)
- [Admin Panel Modules](#admin-panel-modules)
- [API Overview](#api-overview)
- [Database Schema](#database-schema)
- [Security Architecture](#security-architecture)
- [Requirements](#requirements)
- [Local Development](#local-development)
- [Available Scripts](#available-scripts)
- [Cloudflare Deployment](#cloudflare-deployment)
- [Publishing, Themes & SEO](#publishing-themes--seo)
- [Media Limits & Storage](#media-limits--storage)
- [Password Recovery & Admin Management](#password-recovery--admin-management)
- [Custom Domain Setup](#custom-domain-setup)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features

### Public Website

- **Editorial Portfolio Layout:** Dedicated Home, About, Services, Projects, Gallery, and Contact pages with responsive design across desktop, tablet, and mobile viewports.
- **Modular Home Page:** Reorderable and toggleable sections including Hero (with theme-specific imagery and looping video), Info Strip, Approach, Expertise, Featured Projects (with category filters), Process, Why Choose Us, Behind the Build, Before & After interactive comparison slider, Client Reviews carousel, and Contact CTA.
- **Dynamic Project Detail Pages:** Generated at `/projects/:slug` from editable CMS records, with render/completed/in-progress tags, cover photography, multi-image galleries, optional tour videos, and credits.
- **Photo & Video Gallery:** Supports JPG, PNG, WebP images and MP4 videos served with responsive widths and HTTP range-request streaming.
- **Light & Dark Theme Support:** Cookie-persisted theme toggle (`theme=light|dark`), with preset palettes (**Olive and cream**, **Airo Walnut**) or custom theme colours and automatic contrast warnings in the admin.
- **Lead Capture & WhatsApp Integration:** Validated enquiry drawer and inline Contact form with honeypot spam protection, IP rate limiting, and pre-filled WhatsApp hand-off links.
- **Fast First Paint:** Cloudflare Worker injects server-rendered SEO tags, Open Graph metadata, canonical URLs, JSON-LD `InteriorDesigner` structured data, theme variables, hero image preload hints, and initial JSON payload directly into `index.html`.

### Admin Content Management System

- **Draft & Publish Workflow:** Edit any section as a draft, preview changes live at `?preview=1` while authenticated, and publish independently with optimistic concurrency checks (`rev`).
- **Schema-Driven Forms:** Single source of truth in `shared/schema.ts` powers admin forms, server-side sanitisation, and public site rendering across 11 document types.
- **Version History:** Automatically snapshots the last 10 published versions per document, with one-click restore back into the editor.
- **Media Library:** Browser-side image resizing, chunked uploads (768 KB parts), MIME magic-byte sniffing, replacement with version bumps, publishing toggles, and gallery visibility controls.
- **Enquiry Inbox:** Searchable, status-filterable enquiry manager (`new`, `contacted`, `closed`) with private notes, quick Call/WhatsApp actions, and UTF-8 CSV export (with formula-injection escaping).
- **30-Day Trash:** Soft-deleted content items and media files remain recoverable for 30 days before automatic cleanup.
- **Account Management:** Change password, add/remove admin users, and revoke all active sessions ("Log out of all devices").
- **Contrast Checker:** Real-time WCAG contrast validation on custom light/dark theme colour palettes.

---

## Technology Stack

| Area | Technology |
| --- | --- |
| Front end | React 19, React Router 7, TypeScript 7, Vite 8 |
| Server / API | Hono 5 on Cloudflare Workers |
| Database | Cloudflare D1 (SQLite at the edge) |
| Media storage | Chunked Base64 storage in D1 (`files` & `chunks` tables) with HTTP range streaming |
| Validation | Zod 4 + schema-driven sanitiser (`shared/schema.ts`) |
| Authentication | Client-side PBKDF2 (600,000 rounds) + server-side salted PBKDF2 (5,000 rounds), SHA-256 hashed session tokens, `HttpOnly` / `SameSite=Lax` / `Secure` cookies |
| Typography & Icons | `@fontsource-variable/bodoni-moda`, `@fontsource-variable/dm-sans`, `lucide-react` |
| Tooling & Deployment | Wrangler 4, Node.js 20+ |

---

## Project Structure

```text
airo-studio-website/
├── index.html                  # HTML shell with Worker injection markers (<!--head-->, <!--data-->)
├── package.json                # Dependencies and npm scripts
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite build configuration
├── wrangler.jsonc              # Cloudflare Workers & D1 configuration
├── .env.example                # Template for CLOUDFLARE_API_TOKEN and optional ACCOUNT_ID
├── migrations/
│   ├── 0001_tables.sql         # D1 schema (docs, versions, media, files, chunks, trash, enquiries, admins, sessions, attempts)
│   └── 0002_seed.sql           # Initial site documents and seed media metadata
├── public/
│   ├── _headers                # Static asset cache headers
│   ├── favicon.svg             # Default favicon
│   └── seed/                   # Pre-optimised WebP photos and MP4 tour videos
├── scripts/
│   ├── admin-create.mjs        # CLI tool to create/reset local or remote admin accounts
│   └── deploy.mjs              # Automated D1 setup, build, migration, and Worker deploy
├── shared/
│   └── schema.ts               # Editable content schema, presets, contrast helpers, sanitiser
├── src/
│   ├── main.tsx                # Application entry point
│   ├── base.css                # Shared base styles and typography
│   ├── lib.tsx                 # Context, responsive media helpers, dialog hook, reveal utils
│   ├── site/
│   │   ├── App.tsx             # Header, Footer, WhatsApp button, EnquiryForm, Drawer, router
│   │   ├── pages.tsx           # Home, About, Services, Projects, Project, Gallery, Contact, 404
│   │   └── site.css            # Public website styles
│   └── admin/
│       ├── Admin.tsx           # Login, shell, dashboard, doc editor, history, enquiries, trash, account
│       ├── Fields.tsx          # Schema-driven form field renderers
│       ├── Media.tsx           # Media library, uploader, metadata editor
│       ├── api.ts              # API client and client-side PBKDF2 stretching
│       └── admin.css           # Admin panel styles
├── tools/
│   ├── build-seed.mjs          # Helper script to generate seed assets/SQL
│   └── media-manifest.json     # Seed media catalog metadata
└── worker/
    └── index.ts                # Hono server, auth, security headers, API routes, media streaming, SEO shell
```

---

## Public Routes

| Route | Description |
| --- | --- |
| `/` | Home page with modular sections (hero, approach, expertise, projects, process, why, build, before/after, reviews, contact) |
| `/about` | Studio story, founder bio, stats, team members, and service areas |
| `/services` | Service listings with anchored sections, deliverables, and enquiry links |
| `/projects` | Filterable portfolio of featured and published projects |
| `/projects/:slug` | Individual project showcase with gallery photos, video tour, and metadata |
| `/gallery` | Curated media gallery across categories (`living`, `bedroom`, `kids`, `office`, `exterior`, `studio`) |
| `/contact` | Studio address, hours, Google Maps link/embed, and enquiry form |
| `/robots.txt` | Dynamic crawler rules toggled from **Admin > Google & sharing** |
| `/sitemap.xml` | Dynamic XML sitemap including all public pages and published project slugs |
| `/media/:id/:ver/:name` | Streams uploaded media files from D1 with HTTP `206 Partial Content` range support |

---

## Admin Panel Modules

Available at `/admin` after signing in:

| Route | Module | Capabilities |
| --- | --- | --- |
| `/admin` | Dashboard | Quick counts for new enquiries, published projects, media items, unpublished drafts, and setup checklist |
| `/admin/enquiries` | Enquiries | Search, filter by status, call/WhatsApp links, private notes, delete, and CSV download |
| `/admin/page/home` | Home page | Reorder/toggle sections, edit hero, strip, approach, process, why, build, reviews, and contact blocks |
| `/admin/page/projects` | Projects | Create, edit, publish, feature on home page, and organise project media |
| `/admin/page/services` | Services | Edit service cards, icons, photos, descriptions, bullet points, and linked project categories |
| `/admin/media` | Gallery & media | Upload/replace photos & MP4 videos, edit alt text/credits/categories, toggle gallery/published visibility |
| `/admin/page/beforeafter` | Before & after | Configure interactive before/after comparison pairs |
| `/admin/page/reviews` | Reviews | Update Google rating, review count, and client testimonials |
| `/admin/page/about` | About & team | Edit studio story, founder details, metrics, team members, and service areas |
| `/admin/page/contact` | Contact & social | Manage phone, WhatsApp, email, address, hours, Google Maps embed, social links, and enquiry form copy |
| `/admin/page/menu` | Menu & footer | Configure navigation links, footer copy, copyright line, and CTA band |
| `/admin/page/pages` | Other pages | Customise Gallery, Contact, and 404 page headings and intro text |
| `/admin/page/look` | Look | Upload light/dark logos & favicon, choose default theme, preset palette, or custom colours with contrast check |
| `/admin/page/seo` | Google & sharing | Toggle Google indexing and edit per-page titles, descriptions, and share images |
| `/admin/trash` | Trash | Restore or permanently delete items and media removed in the last 30 days |
| `/admin/account` | Account | Change password, manage admins, and log out of all devices |

---

## API Overview

### Public Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/content` | Returns published site documents and media (`?preview=1` returns drafts when authenticated) |
| `POST` | `/api/enquiry` | Validates and stores a contact enquiry (honeypot + rate limit: 6 requests/hour per IP) |
| `POST` | `/api/login` | Authenticates admin credentials and sets session cookie (rate limit: 5 attempts / 15 min per IP & email) |
| `POST` | `/api/logout` | Deletes current session and clears cookie |

### Protected Admin Endpoints (`/api/admin/*`)

All endpoints below require a valid `airo_session` cookie:

| Area | Endpoints |
| --- | --- |
| Session & data | `GET /me`, `GET /all` |
| Documents | `PUT /doc/:key`, `GET /versions/:key`, `GET /version/:id` |
| Trash | `GET /trash`, `POST /trash`, `DELETE /trash/:id` |
| Media | `POST /media`, `PUT /media/:id/:ver/:name/:n`, `POST /media/:id/:ver/done`, `PATCH /media/:id`, `DELETE /media/:id`, `POST /media/:id/restore` |
| Enquiries | `GET /enquiries`, `PATCH /enquiries/:id`, `DELETE /enquiries/:id`, `GET /enquiries.csv` |
| Accounts | `GET /admins`, `POST /admins`, `DELETE /admins/:id`, `POST /password`, `POST /logout-all` |

---

## Database Schema

Defined in `migrations/0001_tables.sql`:

| Table | Purpose |
| --- | --- |
| `docs` | Editable CMS documents (`key`, `draft`, `published`, `rev`, timestamps) |
| `versions` | Last 10 published snapshots per document key |
| `media` | Media item metadata, dimensions, sizes, version, flags, and soft-delete timestamp |
| `files` | Uploaded file manifests (MIME type, total byte size, chunk count) |
| `chunks` | Base64-encoded 768 KB file chunks |
| `trash` | Soft-deleted document list items retained for 30 days |
| `enquiries` | Submitted client enquiries with status and private admin notes |
| `admins` | Admin user accounts with per-user salt and PBKDF2 password hash |
| `sessions` | Active SHA-256 hashed session tokens with expiry |
| `attempts` | Rate-limiting ledger for logins, enquiries, and password verification |

---

## Security Architecture

- **Same-origin enforcement:** All mutating `/api/*` requests reject cross-origin `Origin` headers with `403`.
- **Strong password hashing:** Passwords undergo 600,000 rounds of PBKDF2-SHA256 in the browser followed by 5,000 salted rounds on the Worker, compared in constant time.
- **Session hardening:** Random 256-bit session tokens are stored SHA-256 hashed in D1; cookies use `HttpOnly`, `SameSite=Lax`, and `Secure` (over HTTPS).
- **Rate limiting:** Login attempts, password checks, and enquiry submissions are throttled in D1.
- **Security headers:** Strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store` on API and admin routes.
- **File verification:** Uploads verify file magic bytes (`JPEG`, `PNG`, `WebP`, `MP4`) regardless of filename extension.
- **Safe exports & links:** URL fields are restricted to `https:`, `tel:`, `mailto:`, relative paths, or `#`; Google Maps embeds require `https://www.google.com/maps`; CSV exports escape formula characters.

---

## Requirements

- [Node.js](https://nodejs.org) **20** or newer
- **npm**
- A **Cloudflare** account (for online deployment)
- A **Cloudflare API token** with **Edit Cloudflare Workers** + **Account > D1 > Edit** permissions

---

## Local Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the full local Cloudflare Workers app:**

   ```bash
   npm run dev
   ```

   This applies local D1 migrations, builds the front end, and starts the Worker locally:
   - Website: `http://localhost:8787`
   - Admin panel: `http://localhost:8787/admin`

3. **Create a local admin account (in a second terminal):**

   ```bash
   npm run admin:create
   ```

   Enter your email and a password of **at least 12 characters**.

4. **Optional fast front-end iteration:**

   Keep `npm run dev` running and start Vite's hot-reload dev server in another terminal:

   ```bash
   npm run dev:ui
   ```

---

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Apply local D1 migrations, build the app, and start `wrangler dev` |
| `npm run dev:ui` | Start the Vite development server for fast UI iteration |
| `npm run build` | Build the production front-end bundle into `dist/` |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run db:local` | Apply migrations to the local D1 database |
| `npm run admin:create` | Create or reset a local admin account |
| `npm run admin:create:live` | Create or reset a production admin account |
| `npm run deploy` | Verify login, create/update `airo-studio-db`, build, migrate, and deploy |

---

## Cloudflare Deployment

1. **Create a Cloudflare API token:**
   - Open **My Profile > API Tokens > Create Token**.
   - Start from the **Edit Cloudflare Workers** template.
   - Add **Account > D1 > Edit** permission if not already included.
   - Select your account, create the token, and copy it.

2. **Configure `.env` locally:**

   ```bash
   cp .env.example .env
   ```

   Paste your token after `CLOUDFLARE_API_TOKEN=`. (If the token can access multiple accounts, also set `CLOUDFLARE_ACCOUNT_ID=`.) `.env` is ignored by Git—never commit secrets or tokens.

3. **Deploy to Cloudflare Workers:**

   ```bash
   npm run deploy
   ```

   `scripts/deploy.mjs` automatically:
   1. Verifies Cloudflare authentication.
   2. Creates the `airo-studio-db` D1 database if it does not already exist.
   3. Writes the database ID into `wrangler.jsonc` (safe to commit).
   4. Builds the front end with Vite.
   5. Applies remote D1 migrations without overwriting existing live content.
   6. Deploys the Worker and static assets.

4. **Create the production admin account:**

   ```bash
   npm run admin:create:live
   ```

   Local and production admin accounts live in separate D1 databases.

---

## Publishing, Themes & SEO

- All page edits start as drafts. Click **Preview** to inspect them at `?preview=1`, then click **Publish** to push live.
- Google indexing is **disabled by default** so staging/draft sites stay hidden. Once approved, open **Admin > Google & sharing**, enable **Let Google show this website**, and publish.
- The Worker automatically serves:
  - `/robots.txt`
  - `/sitemap.xml`
  - Canonical `<link>` tags
  - Open Graph & Twitter Card metadata
  - JSON-LD `InteriorDesigner` structured data
  - `X-Robots-Tag: noindex` on `/admin`, previews, 404s, and while indexing is disabled

---

## Media Limits & Storage

- **Photos:** Up to **15 MB** (`JPG`, `PNG`, `WebP`); resized in the browser before upload.
- **Videos:** Up to **40 MB** (`MP4` only), streamed via HTTP range requests.
- **Upload chunk size:** **768 KB** per request.
- **Storage quota:** Uploads are stored in D1. The Cloudflare D1 free tier allows **500 MB** per database—plenty for optimised photography, though large videos consume space more quickly.

---

## Password Recovery & Admin Management

To reset a forgotten password, run the admin script again with the same email and a new password (12+ characters). Existing sessions for that user are automatically invalidated.

```bash
# Local environment
npm run admin:create

# Live production environment
npm run admin:create:live
```

Additional admins can be added or removed directly inside **Admin > Account**.

---

## Custom Domain Setup

1. Open the **Cloudflare dashboard**.
2. Go to **Workers & Pages > airo-studio > Settings > Domains & Routes**.
3. Add a custom domain already managed by your Cloudflare account.

---

## Troubleshooting

- **"no `workers.dev` subdomain yet" during deploy:** Open **Workers & Pages** in the Cloudflare dashboard once, pick a `workers.dev` subdomain, and re-run `npm run deploy`.
- **Cloudflare login rejected:** Confirm `CLOUDFLARE_API_TOKEN` in `.env` has both Workers Edit and D1 Edit permissions (or authenticate via `npx wrangler login`).
- **Admin login locked out:** After 5 failed attempts within 15 minutes, the IP/email is temporarily rate-limited—wait 15 minutes and try again.
- **Admin script says database not ready:** Run `npm run dev` once (for local) or `npm run deploy` (for live) before creating an admin user.

---

## License

Copyright 2026 Airo Studio. All rights reserved.
