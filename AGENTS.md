# AGENTS.md

## Project summary

Odisha Food is a personal, SEO-first heritage atlas of Odia cuisine: dishes, sweets, ingredients, local names, districts, festivals, and how they are prepared. Read `docs/PLAN.md` first and treat it as the spec. If code and the plan disagree, ask the owner or update both in the same change. `docs/PROGRESS.md` records what is done.

The repo is a pnpm monorepo:

- `apps/web` — Astro 6 static public website with Svelte 5 islands for interactive parts.
- `apps/cms` — PocketBase (Go binary, SQLite) admin and API. The Payload/Next.js scaffold currently here is replaced in Phase 0.
- `packages/media-sync` — reusable PocketBase to S3-compatible (R2/S3/B2/MinIO) media sync + responsive variants + manifest package. Designed now, enabled at launch (Phase 3).
- `deploy/nginx` — host Nginx config snippets, kept separate from other sites on the VPS.
- `scripts` — build, rebuild, seed, and backup helpers.

## How to work

1. Work one phase at a time. Do not start the next phase until the current phase is green and the owner confirms.
2. Before each phase, write a short plan covering files, schema changes, tests, and risks.
3. Write the failing test first for pure logic, validation, adapter transforms, and media sync behavior. Then implement until it passes, then refactor.
4. Commit after every distinct, verified sub-task. Do not accumulate large unverified batches.
5. At the end of a phase, report what changed, how to run and test it, and any manual setup the owner must do.

## Tech rules

- TypeScript strict mode everywhere. Astro 6 static output (`output: 'static'`); no SSR adapter without owner approval.
- Svelte 5 (runes) only for interactive islands: district map, filters, search UI, and later the contribution form. No React, no Next.js, no SPA shell.
- Tailwind CSS v4 with design tokens for the cultural palette. Self-hosted font subsets (Latin + Odia) only.
- Static search uses Pagefind. No external search service.
- All CMS access goes through the adapter in `apps/web/src/lib/cms.ts`. Page templates and components must not call PocketBase directly or hard-code CMS URLs.
- PocketBase is SQLite-only. Do not try to attach Postgres to PocketBase. Keep the content model CMS-agnostic (plain fields and relations, no PocketBase-specific tricks) so a future move to a Postgres-capable backend only touches the adapter plus an export/import script.
- PocketBase schema lives in migrations under `apps/cms/pb_migrations`; seed data in scripts. Never hand-edit the live database outside migrations.
- Media is referenced by a logical relative key (`{collection}/{recordId}/{filename}`), never by a hard-coded hostname. Public media base URL comes from `MEDIA_BASE_URL` config. Development resolves through local Nginx; production resolves through R2 at Phase 3.
- The media sync package uses the S3 API via `@aws-sdk/client-s3`, generates WebP/AVIF variants with Sharp, writes `manifest.json`, and syncs incrementally by content hash. Credentials live in root-only env/secrets; the bucket is never publicly writable. Tests use MinIO in Podman, never live R2.
- PocketBase binds to `127.0.0.1` on a port in the 5xxx range (default `5050`), configurable via `.env`. Nginx is the only public entry point. Check port availability with `ss -tlnp` before deploying.
- Use Podman, `Containerfile`, and Quadlet systemd user units (with lingering), or `podman-compose` locally. Do not require the Docker daemon.
- Nginx stays a host service. Add dedicated snippets/vhosts for odisha.food; never modify or break existing sites and certs. TLS uses the existing certbot setup.
- Validate external input and CMS responses at the adapter boundary (Zod). Reject and surface failures; never patch them silently.
- Config comes from validated env vars. No secrets in code, logs, or git. Keep `.env.example` current.
- Keep client JavaScript minimal; prefer static HTML and small Svelte islands.

## Content and SEO rules

- Every published entry has `status: published`, unique slug, English and Odia names where applicable, category, description, at least one district, at least one image, and sources.
- Record local names and transliterations as aliases with district/region notes. Do not fabricate historical claims; cite sources for significance and history.
- Every content page has a unique title and meta description, canonical URL, Open Graph image, and relevant JSON-LD (`Recipe`, `Article`, `BreadcrumbList`, `ItemList`, `Organization`).
- Sitemap, `robots.txt`, responsive images with width/height, and `alt` text are required, not optional.
- Never fill content with placeholder text in published entries.

## Contribution and admin rules

- Launch has no public submissions. Contributions are Phase 4 (v2); do not build them early.
- Admin access is PocketBase auth with `admin` and `editor` roles. No public signups. The admin site is served only through Nginx at `admin.odisha.food`; consider IP allowlist or basic auth at the Nginx layer.
- When Phase 4 lands: submissions are a separate collection with public create only and admin-only read/update/delete. Required contributor name and optional link, photo ownership consent, Turnstile, rate limiting, `pending` review status, and visible credit on the published page. Contributor emails stay private.

## UI rules

- The site should feel like a curated Odisha heritage atlas: Pattachitra and Sambalpuri-influenced palette, fine line-art motifs (Konark wheel, temple silhouettes, ikat borders) used sparingly, warm paper-toned backgrounds.
- Accessibility: semantic HTML, keyboard-friendly controls, visible focus states, sufficient contrast, alt text on all images, respect `prefers-reduced-motion`.
- Reserve ad slot containers of fixed height in the layout if and when ads are added.

## Quality bar

- Run type-check, lint, and tests before saying a phase is done.
- Handle errors visibly in the UI and in build scripts. No silent failures.
- Tests required for: slug and alias handling, CMS adapter transforms, media sync and manifest generation, and build output sanity checks.
- Keep forms keyboard-friendly and accessible.

## Testing and checks

- Type and template checks: `pnpm check` (Astro check / type checking).
- Lint and format: `pnpm lint` (Prettier + ESLint), `pnpm format`.
- Unit tests: `pnpm test` (Vitest) for pure logic, adapter transforms, and `packages/media-sync`.
- End-to-end: Playwright for key public pages before launch.
- Full gate: `pnpm check && pnpm lint && pnpm test && pnpm build`.
- Test first for rule logic and data transformations. Media sync integration tests run against disposable MinIO in Podman.
- Scripts are wired in Phase 0; keep the names above once added.

## Git and commits

- Commit as often as possible with meaningful changes. Never accumulate large, monolithic batches. Commit immediately after every distinct, verified sub-task, component, bug fix, or UI tweak passes checks.
- One distinct change per commit. Keep each commit focused on a single logical change or feature component.
- Use Conventional Commits: `type(scope): subject` or `type: subject`, using `feat`, `fix`, `perf`, `refactor`, `docs`, `style`, `test`, or `chore`.
- Keep the subject concise, in all lowercase, and without a trailing period.
- The subject line is the complete commit message. Never add a commit body, `Co-Authored-By`, or any AI/assistant trailer.
- Preferred scopes: `web`, `cms`, `media-sync`, `infra`, `docs`.
- Run the relevant build, lint, and type checks before committing so every commit in history builds cleanly.

## Zero comments in code (Rule 34)

- Do not add comments when generating code unless one is absolutely necessary. A comment earns its place only by carrying something the code cannot, such as a schema trap, a shared DB constraint, or a non-obvious decision.
- Never add comments that restate the next line, name a function above its declaration, act as section banners inside a function, narrate a change, or explain a language/library feature.
- Preserve existing comments in pre-existing code, but prefer a clearer name or smaller function over a comment.

## Do not

- Do not add Next.js, React, Payload, Express/Nest/FastAPI, or a separate API server.
- Do not expose PocketBase, its admin dashboard, the SQLite data directory, or backups publicly.
- Do not commit `pb_data`, uploaded media, `.env`, secrets, or built output (`dist`, `node_modules`).
- Do not run Postgres for PocketBase, and do not add Redis, queues, or extra databases without owner approval.
- Do not add features outside `docs/PLAN.md` without asking. Contributions and R2 activation are later phases, not launch scope.
