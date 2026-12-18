# Odisha Food (Web)

Astro 6 static site with Svelte 5 islands and Tailwind CSS v4.

```sh
pnpm dev        # local dev server on http://localhost:4321
pnpm build      # static output in dist/
pnpm check      # astro check
pnpm preview    # preview the production build
```

Environment variables are read from the repo-root `.env` (`envDir` is set to `../..`). CMS data is added in Phase 2 and must go through `src/lib/cms.ts`; media URLs resolve through `MEDIA_BASE_URL`.
