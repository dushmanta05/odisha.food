# Progress

Track phase status here. Update after each verified phase or sub-task. See `docs/PLAN.md` for scope.

| Phase                             | Status      | Notes                                                                                                                                                                                               |
| --------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 — Repo and infrastructure | Done        | Payload removed; PocketBase Podman/Quadlet setup, root tooling, Astro + Svelte + Tailwind, `packages/media-sync` skeleton, Nginx templates, `scripts/rebuild.sh` verified                           |
| Phase 1 — CMS schema and seed     | Done        | 10 migrations for 7 collections + API rules; 30 districts, 15 draft foods/sweets with steps/aliases/covers, 9 ingredients, 4 festivals seeded; idempotent seed and tests; Podman smoke tests passed |
| Phase 2 — Public site             | Not started | Design system, pages, map/search, SEO                                                                                                                                                               |
| Phase 3 — Launch on VPS           | Not started | Nginx live, HTTPS, rebuild trigger, R2, backups                                                                                                                                                     |
| Phase 4 — v2 growth               | Not started | Contributions with credit + moderation, Odia routes                                                                                                                                                 |

## Phase 1 notes for the owner

- Seed data lives in `apps/cms/seed/`; run `pnpm seed:cms` after setting `PB_ADMIN_EMAIL` and `PB_ADMIN_PASSWORD` in `.env` (create the superuser first, see `apps/cms/README.md`).
- Seeded foods are **drafts** with illustrative covers (generated PNG cards marked `ILLUSTRATIVE COVER`, not photos). Review each in the dashboard, add sources, replace covers with real photos, then publish.
- Regions and district coordinates in the seed are editorial approximations pending owner review.
- PocketBase file fields are unprotected so public pages need no file tokens; draft images are reachable by full URL, so never upload private material.
