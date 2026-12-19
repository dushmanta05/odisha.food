# Odisha Food — Plan and Accepted Decisions

This is the spec for the project. Update it in the same change whenever code and decisions diverge.

## Vision

A lightweight, SEO-friendly website showcasing Odisha's culinary heritage: famous foods and sweets of every district, their significance and history, preparation, local names across regions, and related produce and ingredients. Design should feel rooted in Odia culture, not like a generic recipe blog.

## Launch scope vs later

- **Launch:** public static site generated from content entered by the owner in PocketBase admin. English pages with Odia script names and transliterations. No public accounts or submissions.
- **Phase 4 (v2):** public contributions with contributor credit and mandatory review, optional contributor accounts, full Odia bilingual routes, custom admin if the PocketBase dashboard becomes limiting.
- **Phase 3 (launch ops):** Cloudflare R2 media serving enabled via the sync package. Designed from day one, bucket not required before then.

## Accepted decisions

| Area           | Decision                                                                                                    | Why                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Public site    | Astro 6, static output                                                                                      | Zero-JS HTML, best SEO and Core Web Vitals, cheap to host                                |
| Interactivity  | Svelte 5 islands inside Astro                                                                               | Svelte ergonomics for map, filters, search without shipping an app shell                 |
| Styling        | Tailwind CSS v4 + design tokens                                                                             | Fast iteration with a strict cultural palette and spacing system                         |
| Search         | Pagefind static index                                                                                       | No search service, tiny client, works on static hosting                                  |
| CMS            | PocketBase (Go single binary, SQLite)                                                                       | Tiny footprint, built-in admin/auth/roles/media, REST API, simple backups                |
| Database       | SQLite only (PocketBase limitation)                                                                         | Plenty for this scale; Postgres is not supported by PocketBase                           |
| Runtime        | Rootless Podman + Quadlet/systemd user units                                                                | No Docker daemon; matches owner's existing Podman usage                                  |
| Web server     | Existing host Nginx                                                                                         | Owner already runs Nginx and manages certs on the VPS                                    |
| Media          | R2 at Phase 3 via reusable `packages/media-sync` package                                                    | Free egress, offloads VPS bandwidth; package can be published for others later           |
| Language       | English + Odia names/script at launch                                                                       | Fastest to launch; full bilingual later                                                  |
| Contributions  | Deferred to v2; then anonymous submission, required contributor name, optional link, review, visible credit | Owner is the main contributor for now                                                    |
| Hosting target | 2 GB RAM VPS                                                                                                | Comfortable for PocketBase + static build; GitHub Actions build optional if RAM is tight |

### Alternatives considered

- **Payload 3 / Next.js:** rejected by owner (no Next.js).
- **Directus:** runner-up if Postgres or a richer built-in admin was mandatory; adds an always-on Node service (~300–400 MB RAM). Rejected in favor of PocketBase + SQLite.
- **SvelteKit as the main site:** rejected; more JS and server work than needed for an SEO content site. Svelte is used only as islands, and optionally later for a custom admin.
- **Strapi:** heavier Node/React admin, weaker fit.
- **Git-based CMS:** no database, but anonymous photo submissions with moderation fit poorly.

## Architecture

```
Browser
  │
  ▼
Nginx (host, existing, HTTPS via certbot)
  ├── odisha.food              → static Astro build (/var/www/odisha.food)
  ├── media.odisha.food        → Phase 3: Cloudflare R2 custom domain
  └── admin.odisha.food        → reverse proxy → PocketBase 127.0.0.1:5050
                                        (WebSocket headers, upload body size)
Astro build (host or CI) ──reads──▶ PocketBase REST API
PocketBase upload hook / timer ──▶ media-sync ──▶ R2 (+ manifest.json)
```

- PocketBase binds to `127.0.0.1:5050` by default. All ports are `.env` variables in the 5xxx range; verify with `ss -tlnp` on the VPS.
- Optional Postgres container ports must not be published by default.
- Static build output is swapped into the Nginx root atomically so a half-built site is never served.
- Publishing in admin triggers a rebuild script (hook or systemd timer); a periodic rebuild is the fallback.
- Nightly offsite backups of `pb_data` plus media; R2 object versioning as an extra safety net.

## Repo layout

```
apps/web/               Astro 6 static site
  src/lib/cms.ts        CMS adapter (all PocketBase access)
  src/lib/media.ts      logical media key → URL/variants via manifest
apps/cms/               PocketBase app, migrations, seeds, Containerfile, Quadlet
packages/media-sync/    PocketBase → S3-compatible sync + variants + manifest
deploy/nginx/           host Nginx snippets
scripts/                build, rebuild, seed, backup helpers
docs/                   PLAN.md, PROGRESS.md
```

Phase 0 removes the Payload/Next.js scaffold from `apps/cms`.

## Database and content model (launch)

SQLite handles this content scale easily (even thousands of foods and tens of thousands of aliases fit in tens of MB). WAL mode supports concurrent reads during builds with occasional admin writes. PocketBase cannot use Postgres; a future migration means exporting content as JSON plus files and importing into a Postgres-capable backend. Keeping the adapter and content model CMS-agnostic makes that a contained job.

### Collections

- `districts` — slug, name, region (`coastal`/`northern`/`southern`/`kbk`/`western`), intro, hero image, coordinates (lat/lng), map accent. All 30 seeded.
- `foods` — slug, name (English), name_odia, category (sweet/snack/main/rice/dal/drink/pickle/festive/tribal), short_description, description, significance, preparation steps (ordered steps with text and optional image), relations to ingredients, districts, festivals, gallery (files), sources, `status` (draft/published), `featured`, optional `credit`.
- `aliases` — food relation, local name, Odia script, district/region, note. Powers regional name chips and search synonyms.
- `ingredients` — slug, local name, English name, Odia name, type (grain/vegetable/fruit/spice/dairy/seafood/other), season, districts, related foods, note.
- `festivals` — slug, name, timing, foods, districts, description.
- `admin_users` — PocketBase auth collection with `role` (`admin`, `editor`); no public signup.

### v2 additions (schema-compatible from now)

- `submissions` — dish name, district, story, photos, contributor name (required), contributor link (optional), email (optional, private), photo ownership consent, `status` (pending/approved/rejected), reviewer notes. Public create only; admin-only read/update/delete.
- `contributors` — display name, optional link; linked to published entries so credit appears on the page and in a contributors list.

## Content pipeline and media

- Build-time fetch: Astro adapter pulls published entries from PocketBase at build time and normalizes them into typed view models.
- `src/data/cms-snapshot.json` is a committed fallback snapshot from the public API for local/CI builds when PocketBase is unreachable. Production builds use `CMS_REQUIRE_LIVE=1` (set by `scripts/rebuild.sh`) and fail instead of deploying stale content. Refresh the snapshot with `pnpm cms:snapshot` (published entries only).
- Media keys are logical (`{collection}/{recordId}/{filename}`). `MEDIA_BASE_URL` chooses local Nginx (`/api/files`) in dev or `https://media.odisha.food` in production.
- Responsive variants (WebP + AVIF at configurable widths) are generated by `media-sync`; a `manifest.json` maps keys to URLs and `srcset` data. Templates never call PocketBase thumbnail URLs.

## `packages/media-sync` design

- Standalone Node/TypeScript package, published later under MIT as its own npm package name.
- Sources files from a PocketBase deployment via mounted `pb_data/storage` filesystem or admin REST API.
- Targets any S3-compatible bucket (R2, S3, B2, MinIO) via `@aws-sdk/client-s3`.
- Modes: `sync`, `watch`, `reconcile`, `--dry-run`.
- Incremental by content hash; generates variants with Sharp; writes `manifest.json`.
- Bucket is private-write; public read comes from an R2 custom domain or CDN.
- Tests run against MinIO in Podman; no live R2 credentials in CI.
- The Astro media helper consumes the manifest; the package itself stays framework-agnostic.

## Public site pages

- **Home:** hero with cultural line-art, search, clickable SVG map of Odisha's 30 districts, browse by category and festival, featured foods, food of the day.
- **District page:** map, heritage intro, foods, sweets, produce, festivals.
- **Food page:** hero photo, English and Odia names, alias chips by region, story and significance, ingredients with local names, numbered illustrated method, gallery, season/festival info, related foods, sources, credit when present.
- **Ingredient page:** names, season, districts, related dishes.
- **Festival page:** timing, foods, districts.
- **Contribute page:** Phase 4 only.
- **Design direction:** Pattachitra/Sambalpuri palette (ochre, terracotta, indigo, palm-leaf cream), Konark wheel and ikat motifs in fine line-art SVG, self-hosted display font with Odia support + Noto Serif Oriya for Odia text, generous whitespace, print-friendly recipe view later.

## SEO

- URLs: `/foods/{slug}`, `/districts/{slug}`, `/ingredients/{slug}`, `/festivals/{slug}`.
- Unique title/meta/canonical per page; JSON-LD `Recipe`, `Article`, `BreadcrumbList`, `ItemList`, `Organization`.
- Sitemap, `robots.txt`, generated Open Graph images, RSS optional later.
- Alias spellings included in search keywords and Pagefind synonyms.
- Responsive AVIF/WebP images with dimensions and alt text; self-hosted fonts; near-zero JS.
- Light analytics (Umami/GoatCounter/Cloudflare); fixed-height ad placeholders reserved before any ads are added.

## Phases

### Phase 0 — Repo and infrastructure

Remove Payload/Next.js from `apps/cms`; add PocketBase Podman/Quadlet setup, `.env.example` with 5xxx ports, local dev workflow, Nginx snippets, deploy/rebuild script skeleton, root scripts and tooling, `packages/media-sync` skeleton with manifest schema.

### Phase 1 — CMS schema and seed

PocketBase migrations, roles/API rules, seed 30 districts and a first batch of iconic foods/sweets and ingredients, verify admin workflow and media uploads.

### Phase 2 — Public site

Design system and layout, home/map/search, district/food/ingredient/festival pages, SEO metadata/structured data/sitemap/OG, Pagefind, build-output checks. Done; details in `docs/PROGRESS.md`.

### Phase 3 — Launch on VPS

Nginx vhosts live, HTTPS for admin subdomain, rebuild trigger, R2 bucket + `media.odisha.food` with `media-sync`, backups, Search Console, analytics, ad placeholders. Media may launch locally if R2 is not ready; switching later only changes `MEDIA_BASE_URL` and the manifest source.

Done in repo: `packages/media-sync` CLI/library (sync/reconcile/watch, variants, manifest, prune), web `<Picture>` manifest srcsets, optional analytics/verification/ad placeholders, `scripts/auto-rebuild.sh` + systemd timers, `scripts/backup.mjs`, R2 and operations runbooks. Owner still runs the VPS-side steps in `deploy/OPERATIONS.md` (DNS/certbot, R2 bucket creation, systemd install, Search Console).

### Phase 4 — v2 growth

Public submissions with credit and moderation, optional contributor accounts, full Odia bilingual routes, custom admin in SvelteKit/Go if needed, publish `media-sync` package.
