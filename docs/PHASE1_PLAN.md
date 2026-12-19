# Phase 1 — CMS Schema and Seed Plan

## Files

- `apps/cms/pb_migrations/*.js` — collections, fields, indexes, API rules and roles for districts, foods, aliases, ingredients, festivals, preparation_steps, admin_users.
- `apps/cms/seed/` — seed data modules (30 districts, first batch of foods/sweets, ingredients, festivals, aliases, preparation steps), idempotent `seed.mjs`, illustrative cover generator/assets, and data-integrity tests.
- `apps/cms/package.json` — workspace scripts (`test` via Node test runner).
- Root `package.json` — `seed:cms` script; docs updates.

## Schema

- `districts`: name, slug (unique), region select (`coastal`, `northern`, `southern`, `kbk`, `western`), intro, hero image, lat/lng.
- `foods`: name, name_odia, slug (unique), category select, short description, description, significance, cover, gallery, districts/festivals/ingredients relations, sources, status (`draft`/`published`), featured, credit.
- `preparation_steps`: food relation, step number, instruction, image.
- `aliases`: food relation, local name, Odia script, districts, region, note.
- `ingredients`: name, Odia/English names, slug (unique), type, season, districts, related foods, note.
- `festivals`: name, slug (unique), timing, description, districts, foods.
- `admin_users`: auth collection with role (`admin`/`editor`).

## API rules

- Public read only for published content: `foods` filtered by `status = "published"`; `aliases` and `preparation_steps` readable when their food is published if nested relation filters work, otherwise derived safely.
- Reference collections (`districts`, `ingredients`, `festivals`) public read.
- All creates/updates/deletes are superuser-only (`null` rules). `admin_users` is superuser-only API.
- Seed foods start as `draft` with illustrative cover images; owner adds real photos/sources and publishes in admin.

## Tests and checks

- Node test runner validates seed data integrity: 30 unique districts, unique slugs, valid enums, every food has district/ingredient/steps/cover, aliases and steps reference known foods, Odia names present.
- Podman verification against a disposable PocketBase: migrations apply cleanly, seed is idempotent, media upload works, public API returns published entries only, admin API rules hold.
- `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build` green.

## Risks

- PocketBase 0.40.6 migration/JSVM API details and nested relation filters must be verified against the real binary, not assumed.
- Bind-mounted `pb_data`/`pb_migrations` may hit rootless Podman UID mapping; fix compose if writes fail.
- Seed content is a starting editorial batch; claims are kept conservative and foods stay draft until owner review, real photos and sources are added.
- Illustrative covers are generated artwork, clearly not food photographs, and are expected to be replaced.
