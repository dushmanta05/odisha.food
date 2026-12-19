# Phase 3 — Launch on VPS Plan

Local implementation of everything needed to launch on the VPS; actual DNS/certbot/R2 bucket creation remain owner runbook steps.

## Files

- `packages/media-sync/` — complete package:
  - `src/pocketbase.ts` — admin-authenticated PocketBase source (collections schema → file fields → records → file downloads), paginated.
  - `src/storage.ts` — S3-compatible storage (`@aws-sdk/client-s3`) for R2/MinIO/S3: put, head, list, delete with path-style option.
  - `src/variants.ts` — Sharp metadata + WebP/AVIF variants for configured widths.
  - `src/sync.ts` — `syncMedia()` incremental by SHA-256 hash, reconcile missing remote objects, prune optional, manifest output, dry-run.
  - `src/config.ts` + `src/cli.ts` — env/CLI parsing for `sync`, `reconcile`, `watch`; executable `pb-media-sync`.
  - `tests/` — unit tests with in-memory fake source/storage + real Sharp variants, manifest and prune behavior; MinIO integration smoke via Podman if available.
  - `package.json` — build via tsup, dependencies `@aws-sdk/client-s3`, `sharp`, `zod`; bin entry; README.
- `apps/web/` — R2-ready media:
  - `src/lib/media.ts` — read manifest (`MEDIA_MANIFEST`, default `src/data/media-manifest.json`), `mediaImage()` returning original URL + AVIF/WebP srcsets + dimensions; fallback when no manifest.
  - `src/components/Picture.astro` — `<picture>` wrapper used by food cards, food page, district hero, steps and gallery.
  - `src/data/media-manifest.json` — committed empty manifest fallback.
  - `src/lib/env.ts` — `MEDIA_MANIFEST` env.
  - `BaseLayout.astro` / `AdSlot.astro` — optional Cloudflare Web Analytics beacon, Google/Bing verification meta via `PUBLIC_*` envs, and fixed-height ad placeholder when `PUBLIC_ADS_ENABLED=1`.
  - `tests/media.test.ts` — manifest resolution, srcset ordering, fallback.
- `scripts/auto-rebuild.sh` + `scripts/cms-version.mjs` — public content fingerprint; runs media sync (if R2 env present) and `scripts/rebuild.sh` only when content changed; lock + state file.
- `scripts/backup.mjs` — PocketBase backup API download + container storage tar + retention + optional rclone offsite copy.
- `deploy/systemd/` — user/system unit templates for auto-rebuild timer, media reconcile timer, daily backup timer, plus `deploy/OPERATIONS.md` launch runbook.
- `deploy/r2/README.md` — R2 bucket, custom domain, API token and CORS notes.
- `deploy/nginx/README.md` — add production `.env` guidance (R2 media, cache).
- `.env.example` — R2, media manifest, backup, analytics, verification, ads variables.
- `docs/PLAN.md`, `docs/PROGRESS.md`, `README.md`.

## Tests and checks

- Unit tests for media-sync: key/variant/manifest (existing), incremental skip by hash, variant generation and manifest writing, reconcile detecting missing objects, prune, dry-run.
- Integration verification of CLI with a disposable PocketBase and MinIO container in Podman (if image pull works; otherwise documented manual step).
- Web tests for media manifest -> picture srcset.
- Build with fake manifest (temporary) to verify `<picture>` output, then restore empty manifest.
- Test auto-rebuild script against a disposable PocketBase: first run syncs/builds, second run is a no-op, content change triggers rebuild.
- Test backup script against disposable PocketBase.
- Full gate: `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`; rebuild script with live CMS.
- No real R2 credentials or VPS access used.

## Risks

- Can't provision R2 bucket/domain or run certbot/DNS from here; provide exact runbook.
- R2 path-style compatibility and AWS SDK endpoint config must be documented; MinIO verifies S3 calls locally.
- `scripts/rebuild.sh` and auto-rebuild paths assume `/var/www/odisha.food`, `/var/lib/odisha-food`, `/var/backups/odisha-food`; configurable via env.
- Real photo dimensions come from media-sync manifest; without R2 sync the site keeps fixed aspect frames (as Phase 2).
- PocketBase backups API shape needs verification against 0.40.6 before relying on it.
