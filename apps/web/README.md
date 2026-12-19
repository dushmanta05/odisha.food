# Odisha Food (Web)

Static Astro 6 site with Svelte 5 islands, Tailwind CSS v4 and self-hosted Fraunces/Karla/Odia fonts. Generates the home page, foods, districts, ingredients, festivals, search, 404, sitemap and robots.

## Commands

```sh
pnpm dev          # dev server on http://localhost:4321 (proxies /api to PocketBase)
pnpm check        # astro check
pnpm test         # vitest unit tests
pnpm build        # astro build + Pagefind index + dist verification
pnpm preview      # serve dist/ with the same /api proxy
```

Root shortcuts: `pnpm dev`, `pnpm build`, `pnpm check`, `pnpm test`.

## Content pipeline

- `src/lib/cms.ts` is the only module that fetches content. It reads all collections from PocketBase's public API (`CMS_URL`, paginated), validates them with Zod in `normalize.ts`, resolves relations to slugs, excludes non-published foods, and builds deterministic normalized models.
- `src/data/cms-snapshot.json` is a committed fallback snapshot generated from the public API (`pnpm cms:snapshot`). Local and CI builds use it with a warning if PocketBase is unreachable. Production builds set `CMS_REQUIRE_LIVE=1` (done by `scripts/rebuild.sh`) and fail instead.
- `src/lib/env.ts` validates public build-time env vars: `CMS_URL` (default `http://127.0.0.1:5050`), `MEDIA_BASE_URL` (default `/api/files`), `CMS_REQUIRE_LIVE`.
- Media is stored as relative references (`collectionId/recordId/filename`) and resolved through `src/lib/media.ts` (`MEDIA_BASE_URL`). Dev/preview proxy and production Nginx proxy `/api/files` to PocketBase; Phase 3 switches the base to Cloudflare R2 through a manifest. Templates never hard-code CMS URLs.
- Root `.env` is loaded by Astro (`envDir`), Vite and `scripts/cms-snapshot.mjs`.

## Structure

- `src/layouts/BaseLayout.astro` — head meta, canonical, OG/Twitter, JSON-LD, skip link, header/footer, Pagefind body marker.
- `src/components/` — Header, Footer, Breadcrumbs, SectionHeading, FoodCard, EmptyState, MotifWheel, IkatDivider, plus islands `Search.svelte` (Pagefind) and `DistrictMap.svelte` (interactive stylised map).
- `src/pages/` — `index.astro`, `foods/index.astro`, `foods/[slug].astro`, `districts/...`, `ingredients/...`, `festivals/...`, `search.astro`, `404.astro`, `sitemap.xml.ts`, `robots.txt.ts`.
- `src/lib/` — `cms.ts`, `normalize.ts`, `content.ts`, `media.ts`, `seo.ts`, `labels.ts`, `urls.ts`, `env.ts`.
- `src/styles/global.css` — design tokens, fonts, base styles, rich-text styles.
- `public/` — branded `favicon.svg`, default OG image `og-default.png`.
- `tests/` — Vitest tests for normalization, media/seo helpers and related-food ranking.

## Search

Pagefind indexes `<main data-pagefind-body>` at build time (search and 404 are excluded). The `Search` island loads `/pagefind/pagefind.js` lazily in the browser. Search is unavailable in `astro dev` and before the index script runs; the component degrades with a short explanation. Pagefind excerpts are rendered as safe plain text with `<mark>` spans rather than raw HTML.

## SEO

- Per-page title, meta description, canonical URL, Open Graph/Twitter tags and `lang="or"` on Odia text.
- JSON-LD: `Organization` everywhere, `WebSite` on home, `BreadcrumbList` on inner pages, `Recipe` on food pages, `Article` on district/ingredient/festival pages, `ItemList` on index pages.
- Dynamic `sitemap.xml` and `robots.txt`; `verify-dist.mjs` checks canonical URLs, JSON-LD validity, required schema types, internal links, sitemap targets and Pagefind output.

## Notes

- Remote image dimensions are not stored in PocketBase yet; cards use fixed `aspect-[3/2]` frames and lazy loading to limit layout shift. Phase 3 media variants add real dimensions.
- Seeded cover images are illustrative cards, not photographs.
- `svelte.config.js` needs `vitePreprocess({ script: true })` so TypeScript is stripped from `<script lang="ts">` before Vite's import analysis.
