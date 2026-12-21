# Odisha Food

A lightweight, SEO-friendly heritage atlas of Odia cuisine: dishes, sweets, ingredients, local names, districts, festivals, and how they are prepared.

- `docs/PLAN.md` — accepted architecture decisions, content model, and phases
- `docs/PROGRESS.md` — phase status
- `AGENTS.md` — working rules, code standards, and commit standards

Stack: Astro 6 static site with Svelte 5 islands, PocketBase (Go + SQLite) on Podman, host Nginx, Cloudflare R2 media via `packages/media-sync`.

## Quick start

Prerequisites: Node 22.12+, pnpm 10, Podman + `podman-compose`.

```sh
cp .env.example .env
pnpm install
pnpm cms:up
pnpm dev
```

- Web dev server: <http://localhost:4300> (port from `DEV_PORT`; default 4300)
- Built-site preview: <http://localhost:4301> (port from `PREVIEW_PORT`; default 4301)
- PocketBase admin: <http://127.0.0.1:5050/_/> (create the first superuser on first run; see `apps/cms/README.md`)
- Stop CMS: `pnpm cms:down`

Seed starter content (30 districts, 15 draft foods with illustrative covers, ingredients, festivals):

```sh
podman exec -it odisha-food-cms-dev /usr/local/bin/pocketbase superuser upsert admin@example.com 'change-me' --dir=/pb/pb_data
# put the same PB_ADMIN_EMAIL / PB_ADMIN_PASSWORD in .env
pnpm seed:cms
```

Seeded foods are drafts; review, add sources, replace illustrative covers with real photos, and publish in the dashboard. See `apps/cms/seed/README.md`.

## Checks

```sh
pnpm check
pnpm lint
pnpm test
pnpm build
```

The web build fetches published content from PocketBase (`CMS_URL`), generates a Pagefind search index, and runs `scripts/verify-dist.mjs` to verify pages, metadata, JSON-LD, internal links, sitemap and search output. If PocketBase is unreachable, local/CI builds fall back to the committed snapshot (`apps/web/src/data/cms-snapshot.json`) with a warning; `scripts/rebuild.sh` sets `CMS_REQUIRE_LIVE=1` so production builds fail instead of deploying stale content.

Preview the built site locally (with PocketBase running for media):

```sh
pnpm --filter web preview
```

After changing published content, optionally refresh the development snapshot:

```sh
pnpm cms:snapshot   # fetches the public API; only published entries are included
```

## Production media, rebuilds and backups

- **R2 media:** `deploy/r2/README.md` (bucket, `media.odisha.food` custom domain, API token) and `packages/media-sync/README.md`.
  ```sh
  pnpm --filter pb-media-sync build
  pnpm media:sync -- --dry-run
  pnpm media:sync
  ```
- **Automatic rebuilds:** `scripts/auto-rebuild.sh` checks a fingerprint of published content (`scripts/cms-version.mjs`), syncs media if R2 is configured, and rebuilds/deploys atomically only when something changed. Systemd units live in `deploy/systemd/`.
- **Backups:** `pnpm backup` (or `scripts/backup.mjs`) downloads a PocketBase backup zip containing the SQLite database and uploaded media, keeps `BACKUP_KEEP_DAYS` days, and copies offsite with `rclone` when `BACKUP_REMOTE` is set.
- **Launch runbook:** `deploy/OPERATIONS.md`; Nginx templates: `deploy/nginx/README.md`.

## Deploy (VPS)

- CMS: `apps/cms/README.md` (rootless Podman + Quadlet)
- Web: `deploy:web` runs `scripts/rebuild.sh`, which builds Astro and atomically switches `/var/www/odisha.food/current`
- Nginx: `deploy/nginx/README.md`
- Full launch and operations runbook: `deploy/OPERATIONS.md`
