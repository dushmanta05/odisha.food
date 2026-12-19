# Cloudflare R2 setup

R2 stores the public media copies (originals + AVIF/WebP variants) and serves them at `https://media.odisha.food`. PocketBase keeps the canonical uploads in `pb_data`.

## 1. Bucket and custom domain

Using Wrangler (or the Cloudflare dashboard):

```sh
npx wrangler login
npx wrangler r2 bucket create odisha-food-media
```

- In the R2 bucket → **Settings → Custom Domains → Connect Domain**, add `media.odisha.food`.
- The domain must be on Cloudflare DNS. Connecting a custom domain makes the bucket publicly readable over that hostname only (no bucket listing); never upload private material.
- Optional: enable object versioning on the bucket for extra protection. Backups still come from `scripts/backup.mjs`.

## 2. API token and endpoint

Create an **R2 API token** limited to this bucket with **Object Read & Write**:

- Access Key ID → `R2_ACCESS_KEY_ID`
- Secret Access Key → `R2_SECRET_ACCESS_KEY`
- Endpoint: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` → `R2_ENDPOINT`
- Bucket name → `R2_BUCKET`
- `R2_REGION=auto`, `R2_FORCE_PATH_STYLE=true` (defaults)

Put these in the repo-root `.env` with mode `600`, along with:

```sh
MEDIA_BASE_URL=https://media.odisha.food
MEDIA_MANIFEST=/var/lib/odisha-food/media-manifest.json
```

`MEDIA_MANIFEST` should be an **absolute** path so the CLI (run from the repo root) and the Astro build (run from `apps/web`) use the same file. The CLI defaults to `apps/web/src/data/media-manifest.json` if unset.

No CORS configuration is needed for plain `<img>`/`<picture>` tags. Add CORS only if you later fetch images from client-side JavaScript or draw them to a canvas.

## 3. Sync and verify

```sh
# See what would be uploaded without touching R2 or the manifest
node packages/media-sync/dist/cli.js sync --dry-run

# Upload originals + variants and write the manifest
node packages/media-sync/dist/cli.js sync

# Later: verify every manifest object exists in R2, repairing gaps
node packages/media-sync/dist/cli.js reconcile
```

`sync` only processes images attached to **published** foods (plus districts, ingredients and festivals) and skips files whose SHA-256 hash has not changed. `--prune` deletes bucket objects not present in the new manifest — only use it on the dedicated media bucket. `scripts/auto-rebuild.sh` runs `sync --prune` automatically before rebuilding when R2 is configured.

The public URL for a file is `MEDIA_BASE_URL/<key>`, where `<key>` is `collectionId/recordId/filename`; variants live under `variants/<key>/<width>.<format>`. The web app reads the manifest for `<picture>` srcsets and dimensions.

## 4. Check the production build

```sh
# .env has MEDIA_BASE_URL=https://media.odisha.food and MEDIA_MANIFEST=...
bash scripts/rebuild.sh
curl -I https://media.odisha.food/$(node -e "const m=require('/var/lib/odisha-food/media-manifest.json');console.log(Object.values(m.entries)[0].variants[0].key)")
```

If R2 is not ready yet, keep `MEDIA_BASE_URL=/api/files` and the Nginx proxy to PocketBase; switching later is just the env change + rebuild.
