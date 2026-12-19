# Progress

Track phase status here. Update after each verified phase or sub-task. See `docs/PLAN.md` for scope.

| Phase                             | Status      | Notes                                                                                                                                                                                                                         |
| --------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 — Repo and infrastructure | Done        | Payload removed; PocketBase Podman/Quadlet setup, root tooling, Astro + Svelte + Tailwind, `packages/media-sync` skeleton, Nginx templates, `scripts/rebuild.sh` verified                                                     |
| Phase 1 — CMS schema and seed     | Done        | 10 migrations for 7 collections + API rules; 30 districts, 15 draft foods/sweets with steps/aliases/covers, 9 ingredients, 4 festivals seeded; idempotent seed and tests; Podman smoke tests passed                           |
| Phase 2 — Public site             | Done        | Design system + fonts; home, map, foods, districts, ingredients, festivals, search, 404, sitemap, robots; JSON-LD, OG, Pagefind; 65 pages built and verified from seeded content; Playwright visual/interaction checks passed |
| Phase 3 — Launch on VPS           | Not started | Nginx live, HTTPS, rebuild trigger, R2, backups                                                                                                                                                                               |
| Phase 4 — v2 growth               | Not started | Contributions with credit + moderation, Odia routes                                                                                                                                                                           |

## Phase 1 notes for the owner

- Seed data lives in `apps/cms/seed/`; run `pnpm seed:cms` after setting `PB_ADMIN_EMAIL` and `PB_ADMIN_PASSWORD` in `.env` (create the superuser first, see `apps/cms/README.md`).
- Seeded foods are **drafts** with illustrative covers (generated PNG cards marked `ILLUSTRATIVE COVER`, not photos). Review each in the dashboard, add sources, replace covers with real photos, then publish.
- Regions and district coordinates in the seed are editorial approximations pending owner review.
- PocketBase file fields are unprotected so public pages need no file tokens; draft images are reachable by full URL, so never upload private material.

## Phase 2 notes for the owner

- Env rename: `.env` now needs `CMS_URL=http://127.0.0.1:5050` instead of `PB_URL` (update any existing local `.env`; see `.env.example`). `MEDIA_BASE_URL` defaults to `/api/files`; `SITE_URL` defaults to `https://odisha.food`.
- The public site only shows **published** foods plus their aliases and steps. Publishing or editing content in the dashboard requires a rebuild (`pnpm build` locally, or `deploy:web` on the VPS) to appear on the static site.
- `apps/web/src/data/cms-snapshot.json` is a committed development fallback built from the public API while all 15 seeded foods were temporarily published in a disposable test instance. It is **not** production content: it still has illustrative covers and unreviewed seed facts. Run `pnpm cms:snapshot` after publishing real content to refresh it.
- `pnpm build` uses live PocketBase when reachable, otherwise falls back to the snapshot with a warning. `scripts/rebuild.sh` sets `CMS_REQUIRE_LIVE=1` so production builds fail instead of deploying the snapshot.
- `pnpm dev` proxies `/api` to PocketBase (images work); Pagefind search works only after `pnpm build`, and `pnpm preview` also proxies `/api` for local checks.
- `astro check`/lint/tests/build all green; build output verifier checks canonical URLs, meta/OG tags, JSON-LD validity, internal links, sitemap and Pagefind output.
- Visual/interaction checks done with Playwright against `astro preview`: home hero/search dropdown/map hydration + click-to-district, food page, mobile overflow (0 px), `/search/?q=rasagola` results, image loading, no console errors.
- Fonts are self-hosted Fontsource subsets (Fraunces + Karla Latin, Baloo Bhaina 2 + Noto Serif Oriya for Odia). Favicon and default OG image are branded; seeded food covers remain illustrative cards.
