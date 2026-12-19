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

- Web dev server: <http://localhost:4321>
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

## Deploy (VPS)

- CMS: `apps/cms/README.md` (rootless Podman + Quadlet)
- Web: `deploy:web` runs `scripts/rebuild.sh`, which builds Astro and atomically switches `/var/www/odisha.food/current`
- Nginx: `deploy/nginx/README.md`
