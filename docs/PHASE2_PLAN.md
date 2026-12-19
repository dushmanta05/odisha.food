# Phase 2 — Public Site Plan

## Files

- `apps/web/src/styles/global.css` — Tailwind v4 theme tokens (paper/ink/terracotta/indigo/ochre palette, display/body/Odia fonts), base typography, focus styles, rich-text styles, reduced-motion handling.
- `apps/web/src/lib/` — `env.ts` (validated public build env), `cms.ts` (PocketBase fetch + snapshot fallback + adapter), `normalize.ts` (pure raw-to-model transforms), `media.ts` (relative media reference to URL), `seo.ts` (meta + JSON-LD helpers), `labels.ts`, `urls.ts`.
- `apps/web/src/data/cms-snapshot.json` — dev fallback snapshot generated from the public API with seeded content; production builds require live CMS (`CMS_REQUIRE_LIVE=1` in `scripts/rebuild.sh`).
- `apps/web/src/layouts/BaseLayout.astro` — head meta/canonical/OG/Twitter, JSON-LD, fonts, header/footer, skip link, Pagefind body marker.
- `apps/web/src/components/` — `Header.astro`, `Footer.astro`, `Breadcrumbs.astro`, `FoodCard.astro`, `SectionHeading.astro`, `MotifWheel.astro`, `IkatDivider.astro`, `EmptyState.astro`, `DistrictMap.svelte`, `Search.svelte`.
- `apps/web/src/pages/` — `index.astro`, `foods/index.astro`, `foods/[slug].astro`, `districts/index.astro`, `districts/[slug].astro`, `ingredients/index.astro`, `ingredients/[slug].astro`, `festivals/index.astro`, `festivals/[slug].astro`, `search.astro`, `404.astro`, `sitemap.xml.ts`, `robots.txt.ts`.
- `apps/web/public/` — branded `favicon.svg`, `og-default.png`; remove the Astro scaffold icon.
- `apps/web/astro.config.mjs` — site URL from `SITE_URL`, **env prefix (`PUBLIC_`, `CMS_`, `MEDIA_`, `SITE_`)**, Svelte + Tailwind, dev proxy `/api` to PocketBase.
- `scripts/cms-snapshot.mjs` — fetch public API into the snapshot file (no secrets, published content only).
- `scripts/verify-dist.mjs` — post-build sanity checks: required pages, canonical/meta, JSON-LD, internal link resolution, sitemap, Pagefind index.
- `apps/web/tests/` — Vitest tests for normalization, media URLs, SEO schemas, labels/URLs.
- `scripts/rebuild.sh` — set `CMS_REQUIRE_LIVE=1` so production never silently deploys the snapshot.
- `.env.example`, `README.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, `apps/web/README.md`, `apps/cms/seed/seed.mjs` + docs (`PB_URL` → `CMS_URL` so it is exposed to build-time config without exposing admin vars).
- `apps/web/package.json` — add Svelte, fonts (`@fontsource-variable/fraunces`, `@fontsource-variable/karla`, `@fontsource/baloo-bhaina-2`, `@fontsource/noto-serif-oriya`), `pagefind`, `zod`, `vitest`; scripts for build + Pagefind + verify, test.

## Design direction

- Warm palm-leaf paper background, deep ink text, Pattachitra terracotta/maroon, Sambalpuri indigo/olive, temple-gold ochre accents. Konark-wheel line-art motif, ikat diamond dividers, subtle geometric pattern.
- Fraunces display + Karla body (Latin), Baloo Bhaina 2 / Noto Serif Oriya for Odia script. Fonts self-hosted via Fontsource.
- Fully responsive, keyboard accessible, semantic headings, alt text, visible focus, `prefers-reduced-motion`.
- Minimal JS: only `Search` and `DistrictMap` (plus Pagefind runtime loaded on search interaction). Everything else static HTML.

## Pages

- Home: hero + search, stat strip, interactive stylised district map + region-grouped district links, featured foods, category browse, festivals, "how this archive works" note.
- Foods index grouped by category with jump chips; food detail: breadcrumb, cover, names, category/district/festival chips, description, significance, ingredients, numbered preparation steps, gallery, aliases ("also known as" with region notes), sources, credit, related foods.
- Districts index by region; district detail: accent header, intro, hero, foods, ingredients, festivals, empty state.
- Ingredients index by type; detail with names, season, districts, related foods, note.
- Festivals index; detail with timing, description, districts, foods.
- Search page with custom Pagefind UI reading `?q=`; 404 page.

## SEO

- Unique title + meta description, canonical URL, Open Graph + Twitter cards, default OG image / cover image, `lang` attributes, Odia `lang="or"` spans.
- JSON-LD: `Organization` + `WebSite`, `BreadcrumbList`, `Recipe` for foods, `Article`/`CollectionPage` for other content.
- Dynamic `sitemap.xml`, `robots.txt`; `@astrojs/sitemap` not needed.
- Pagefind static index; index only `<main data-pagefind-body>`, excluded on search/404.

## Tests and checks

- Vitest unit tests for normalization, media/SEO helpers, URL/labels.
- `verify-dist.mjs` runs after every build and asserts pages, metadata, structured data, sitemap, Pagefind index and internal links.
- `CMS_REQUIRE_LIVE` fails production builds when PocketBase is unreachable; local `pnpm build` falls back to the snapshot with a clear warning.
- Full gate: `pnpm check && pnpm lint && pnpm test && pnpm build`.
- Manual/automated verification against a disposable PocketBase with published seed content: page HTML spot checks, search index contents, sitemap, preview server checks.

## Risks

- Seeded foods are drafts; verification publishes them only in a disposable test instance and the snapshot is a development fallback, not production content.
- Fontsource subset imports must be verified after install (Odia glyph coverage and bundle size).
- Pagefind only works on built output, not in `astro dev`; search UI must degrade gracefully during dev and before index load.
- Remote image dimensions are not stored in PocketBase yet; rely on fixed aspect-ratio containers and lazy loading, and note dimension metadata as a later improvement for media-sync.
- `PB_URL` → `CMS_URL` rename must update `.env.example`, seed script, docs, and local `.env` if present.
