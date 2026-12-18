# Phase 0 — Repo and Infrastructure Plan

## Files

- `apps/cms/` — remove Payload/Next.js scaffold; add PocketBase `Containerfile`, `quadlet/odisha-food-cms.container`, empty `pb_migrations/` and `pb_hooks/` folders.
- `compose.yaml` — local Podman compose for PocketBase.
- Root `package.json`, `pnpm-workspace.yaml`, `.env.example`, `.gitignore`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`.
- `apps/web/` — add static Astro config, Svelte integration, Tailwind v4, `astro check`, base stylesheet.
- `packages/media-sync/` — TypeScript package skeleton: logical media keys, manifest schema, unit tests.
- `deploy/nginx/` — odisha.food static vhost and admin.odisha.food reverse proxy templates plus install notes.
- `scripts/rebuild.sh` — build web and atomically swap release symlink.
- `docs/PROGRESS.md` — update Phase 0 status after checks pass.

## Schema changes

- No PocketBase collections or migrations yet; those start in Phase 1. Only the folder skeleton lands.
- Media manifest schema v1 is defined and validated with Zod in `packages/media-sync`.

## Tests and checks

- Vitest tests for media logical keys, variant keys, and manifest validation in `packages/media-sync`.
- `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build` green.
- Podman image build succeeds; PocketBase container serves `/api/health` locally.
- `scripts/rebuild.sh` verified against a temporary deploy directory.

## Risks

- PocketBase version pinned to `0.40.6`; CLI usage may drift on upgrades, so upgrades are deliberate.
- Tailwind v4 Vite plugin and Astro 6 compatibility checked during install.
- Rootless Podman port publishing requires host port from `.env` (default `5050`); must not collide with existing services.
- Nginx templates are not applied automatically on the VPS; owner installs and runs certbot manually.
