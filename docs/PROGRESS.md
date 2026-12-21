# Progress

Track phase status here. Update after each verified phase or sub-task. See `docs/PLAN.md` for scope.

| Phase                             | Status           | Notes                                                                                                                                                                                                                                                                  |
| --------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 — Repo and infrastructure | Done             | Payload removed; PocketBase Podman/Quadlet setup, root tooling, Astro + Svelte + Tailwind, `packages/media-sync` skeleton, Nginx templates, `scripts/rebuild.sh` verified                                                                                              |
| Phase 1 — CMS schema and seed     | Done             | 10 migrations for 7 collections + API rules; 30 districts, 15 draft foods/sweets with steps/aliases/covers, 9 ingredients, 4 festivals seeded; idempotent seed and tests; Podman smoke tests passed                                                                    |
| Phase 2 — Public site             | Done             | Design system + fonts; home, map, foods, districts, ingredients, festivals, search, 404, sitemap, robots; JSON-LD, OG, Pagefind; 65 pages built and verified from seeded content; Playwright visual/interaction checks passed                                          |
| Phase 3 — Launch on VPS           | Done (repo side) | `pb-media-sync` complete (sync/reconcile/watch, AVIF/WebP variants, manifest, prune), web `<Picture>` manifest srcsets, auto-rebuild + systemd timers, backup script, analytics/verification/ads env hooks, R2 + operations runbooks. VPS provisioning stays owner-run |
| Phase 4 — v2 growth               | Not started      | Contributions with credit + moderation, Odia routes, publish media-sync                                                                                                                                                                                                |

## Phase 1 notes for the owner

- Seed data lives in `apps/cms/seed/`; run `pnpm seed:cms` after setting `PB_ADMIN_EMAIL` and `PB_ADMIN_PASSWORD` in `.env` (create the superuser first, see `apps/cms/README.md`).
- Seeded foods are **drafts** with illustrative covers (generated PNG cards marked `ILLUSTRATIVE COVER`, not photos). Review each in the dashboard, add sources, replace covers with real photos, then publish.
- Regions and district coordinates in the seed are editorial approximations pending owner review.
- PocketBase file fields are unprotected so public pages need no file tokens; draft images are reachable by full URL, so never upload private material.

## Phase 2 notes for the owner

- Env rename: `.env` now needs `CMS_URL=http://127.0.0.1:5050` instead of `PB_URL` (see `.env.example`). `MEDIA_BASE_URL` defaults to `/api/files`; `SITE_URL` defaults to `https://odisha.food`.
- The public site only shows **published** foods plus their aliases and steps. Publishing or editing content in the dashboard requires a rebuild (`pnpm build` locally, or `deploy:web` on the VPS) to appear on the static site.
- `apps/web/src/data/cms-snapshot.json` is a committed development fallback built from the public API while all 15 seeded foods were temporarily published in a disposable test instance. It is **not** production content: it still has illustrative covers and unreviewed seed facts. Run `pnpm cms:snapshot` after publishing real content to refresh it.
- `pnpm build` uses live PocketBase when reachable, otherwise falls back to the snapshot with a warning. `scripts/rebuild.sh` sets `CMS_REQUIRE_LIVE=1` so production builds fail instead of deploying the snapshot.
- `pnpm dev` proxies `/api` to PocketBase (images work); Pagefind search works only after `pnpm build`, and `pnpm preview` also proxies `/api` for local checks.
- Fonts are self-hosted Fontsource subsets (Fraunces + Karla Latin, Baloo Bhaina 2 + Noto Serif Oriya for Odia). Favicon and default OG image are branded; seeded food covers remain illustrative cards.

## Phase 3 notes for the owner

- Repo-side launch tooling is done and verified locally; **nothing was run against your VPS, DNS, or Cloudflare account**. Follow `deploy/OPERATIONS.md` in order.
- Complete steps you own: create R2 bucket + `media.odisha.food` custom domain + API token (`deploy/r2/README.md`), install Nginx templates and run certbot, install systemd timers from `deploy/systemd/` (adjust user/workdir/PATH), create superuser + seed + publish, enable Search Console/Bing + submit sitemap, optionally set analytics token and ad flag.
- `MEDIA_MANIFEST` must be an **absolute** path in production (e.g. `/var/lib/odisha-food/media-manifest.json`) so media-sync (run from repo root) and the Astro build (run from `apps/web`) share the manifest. Without R2, leave `MEDIA_BASE_URL=/api/files`, `MEDIA_MANIFEST` unset, and Nginx proxies media to PocketBase.
- `pnpm --filter pb-media-sync build` must run once after install (`pnpm install` does not build it); `scripts/auto-rebuild.sh` builds it on demand and skips media sync when R2 env vars are absent.
- Verified locally: media-sync unit tests (18) with in-memory storage + real Sharp variants; CLI dry-run against disposable PocketBase (15 published images → 105 planned uploads, no writes); fake manifest build rendering AVIF/WebP `<picture>` srcsets on `foods/chhena-poda`; optional analytics/verification/ads env output; auto-rebuild no-op/rebuild detection with disposable PocketBase; backup script produced a valid PocketBase zip (includes `data.db`, `auxiliary.db`, `storage/`). MinIO integration could not be pulled from registries here, so real S3 uploads should be smoke-tested on the R2 bucket with `pnpm media:sync -- --dry-run` then `pnpm media:sync`.
- Backup zip from PocketBase 0.40.6 already contains uploaded media; `scripts/backup.mjs` therefore downloads one zip (no separate Podman tar). Set `BACKUP_REMOTE` (rclone remote) so daily backups leave the VPS.

## Post-phase additions

- Added `/about/` and `/contact/` pages, footer credit and `Person`/`AboutPage`/`ContactPage`/Organization `founder` JSON-LD for Dushmanta (dush.in, dushbehera05@gmail.com). Both pages are in the sitemap.
- Seed forms (public contributions) are still Phase 4; the contact page currently uses `mailto:` only.
- UI polish: refined chakra icon (`MotifWheel.astro`, `favicon.svg`, `og-default.png`), 8-petal design across header/footer/404/map fallback; header brand is now just “Odisha Food”; mobile hamburger menu (`MobileMenu.svelte`); cards and panels use normal 12px radii and a quiet, consistent hover (border + soft shadow, no lift/zoom); food card images are full-bleed; district map uses real district boundaries from DataMeet Maps Census 2011 (CC BY 2.5 IN) in `src/data/odisha-districts-geo.json`.
- Coming-soon launch hold: `PUBLIC_LAUNCH_HOLD=1` switches Astro `srcDir` to `apps/web/src-hold` so only the holding page, 404, home-only sitemap and robots are built (no atlas routes, no Pagefind). Includes brand Instagram `@odishafood.ig` (no personal handle), dush.in, email, builder card and WebSite/Organization JSON-LD; `scripts/postbuild-web.mjs` + `verify-dist.mjs --hold` validate it. Normal full builds are unchanged when the flag is off.
- Mobile hold page hides the hero background motifs so they don't sit behind the logo/title; subtle chakra motifs remain in the builder section corners on phones and the full hero decoration shows from `lg` up.
- Local preview ports are env-driven: `pnpm dev` uses `DEV_PORT` (default 4300), `pnpm preview` uses `PREVIEW_PORT` via `scripts/preview-web.mjs` (default 4301). Production has no app port: Nginx serves the static `dist` on 80/443; only PocketBase listens internally on `PB_PORT`/5050.
