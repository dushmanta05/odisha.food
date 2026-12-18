# Odisha Food

A lightweight, SEO-friendly heritage atlas of Odia cuisine: dishes, sweets, ingredients, local names, districts, festivals, and how they are prepared.

- `docs/PLAN.md` — accepted architecture decisions, content model, and phases
- `docs/PROGRESS.md` — phase status
- `AGENTS.md` — working rules, code standards, and commit standards

Stack: Astro 6 static site with Svelte 5 islands, PocketBase (Go + SQLite) on Podman, host Nginx, Cloudflare R2 media via `packages/media-sync`.
