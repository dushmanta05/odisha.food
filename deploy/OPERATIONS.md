# Launch and operations runbook (VPS)

This is the owner runbook for deploying odisha.food to the VPS. Paths use `/opt/odisha.food` (repo) and user `odisha`; adjust to your server. Commands here are not run by the repo tooling automatically.

## 0. Prerequisites

- Node 22.12+, pnpm 10, Podman (rootless), Nginx + certbot already on the host
- Git clone at `/opt/odisha.food` owned by the deploy user
- Cloudflare DNS for `odisha.food`, `www.odisha.food`, `admin.odisha.food`, `media.odisha.food`

```sh
sudo useradd --create-home --shell /bin/bash odisha   # if not present
sudo mkdir -p /opt/odisha.food /var/www/odisha.food /var/lib/odisha-food /var/backups/odisha-food
sudo chown -R odisha:odisha /opt/odisha.food /var/www/odisha.food /var/lib/odisha-food /var/backups/odisha-food
sudo chmod 700 /var/lib/odisha-food /var/backups/odisha-food
```

## 1. Configure `.env`

Copy `.env.example` to `.env` (`chmod 600 .env`) and set:

```sh
PB_PORT=5050
CMS_URL=http://127.0.0.1:5050
SITE_URL=https://odisha.food
CMS_REQUIRE_LIVE=1

PB_ADMIN_EMAIL=you@example.com
PB_ADMIN_PASSWORD=<strong-password>

WEB_ROOT=/var/www/odisha.food

# Start with local media; switch to R2 after section 4
MEDIA_BASE_URL=/api/files
# MEDIA_BASE_URL=https://media.odisha.food
MEDIA_MANIFEST=/var/lib/odisha-food/media-manifest.json

STATE_DIR=/var/lib/odisha-food
BACKUP_DIR=/var/backups/odisha-food
BACKUP_KEEP_DAYS=14

# R2 values from deploy/r2/README.md
R2_ENDPOINT=
R2_BUCKET=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=

# Optional production integrations
# PUBLIC_CF_BEACON_TOKEN=
# PUBLIC_GOOGLE_SITE_VERIFICATION=
# PUBLIC_BING_SITE_VERIFICATION=
# PUBLIC_ADS_ENABLED=0
```

Check that port `5050` is free before starting (`ss -tlnp`); if not, change `PB_PORT`, the Quadlet `PublishPort`, the Nginx `proxy_pass`, and `CMS_URL`.

## 2. Install code and PocketBase

```sh
cd /opt/odisha.food
pnpm install --frozen-lockfile
pnpm --filter pb-media-sync build

# PocketBase image + rootless Quadlet (see apps/cms/README.md)
podman build -t localhost/odisha-food-cms:latest apps/cms
mkdir -p ~/.config/containers/systemd
cp apps/cms/quadlet/odisha-food-cms.container ~/.config/containers/systemd/
systemctl --user daemon-reload
systemctl --user enable --now odisha-food-cms.service
loginctl enable-linger "$USER"
```

Create the superuser and seed starter content, then publish reviewed entries in the dashboard (`http://127.0.0.1:5050/_/` via SSH tunnel, or through Nginx after section 3):

```sh
podman exec odisha-food-cms /usr/local/bin/pocketbase superuser upsert you@example.com '<strong-password>' --dir=/pb/pb_data
pnpm seed:cms
```

If a local `.env` exists, update `PB_URL` → `CMS_URL`. Seeded foods are drafts with illustrative covers.

## 3. Nginx and HTTPS

Follow `deploy/nginx/README.md`: create `/var/cache/nginx/odisha_food_media`, copy the snippets/sites, symlink into `sites-enabled`, run certbot for `odisha.food`, `www.odisha.food`, `admin.odisha.food`, then `nginx -t && systemctl reload nginx`.

Build and deploy the first release (with PocketBase running):

```sh
bash scripts/rebuild.sh     # builds Astro + Pagefind, swaps /var/www/odisha.food/current
```

## 4. R2 media (optional at first)

Follow `deploy/r2/README.md` to create the bucket, custom domain and API token. Then:

1. Set `R2_*` variables, `MEDIA_BASE_URL=https://media.odisha.food`, `MEDIA_MANIFEST=/var/lib/odisha-food/media-manifest.json` in `.env`.
2. `node packages/media-sync/dist/cli.js sync --dry-run`, then `sync`.
3. `bash scripts/rebuild.sh` and confirm `<picture>` sources point at `media.odisha.food`.

If R2 is not ready, publish with local media (`MEDIA_BASE_URL=/api/files`, Nginx proxy). Switching later needs only the env change, one sync and one rebuild.

## 5. Automatic rebuilds

Install the systemd templates from `deploy/systemd/` (adjust `User`, `Group`, `WorkingDirectory`, and `PATH` if Node is not under `/usr/local/bin`):

```sh
sudo cp deploy/systemd/odisha-food-*.service deploy/systemd/odisha-food-*.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now odisha-food-rebuild.timer odisha-food-backup.timer odisha-food-reconcile.timer
```

- `odisha-food-rebuild.timer` checks published CMS content every 2 minutes via `scripts/auto-rebuild.sh`; when the fingerprint changes it runs `media-sync sync --prune` (if R2 is configured) and `scripts/rebuild.sh`. Unchanged runs are a no-op. A `flock` prevents overlapping runs.
- `odisha-food-reconcile.timer` runs `media-sync reconcile --prune` weekly.
- `odisha-food-backup.timer` runs `scripts/backup.mjs` daily. The PocketBase backup zip includes `data.db`, `auxiliary.db` and the uploaded `storage/` files. Keep `BACKUP_REMOTE` set (for example an rclone remote to R2/B2/S3) so backups leave the VPS.

## 6. Search Console, analytics, ads

- **Holding page deploy (same pattern as portfolio/odisha.wiki):** the VPS clone lives at `/home/github-deploy/projects/odisha.food`, `/var/www/odisha.food` is owned by `github-deploy`, and Nginx serves `apps/web/dist` from there. `scripts/deploy.sh` mirrors `origin/main`, builds `web` (respecting `.env`), and `rsync`s `apps/web/dist/` to `/var/www/odisha.food`; `.github/workflows/deploy.yml` runs it on push to `main` using the same `VPS_*` repository secrets as the portfolio repo (`VPS_PROJECT_PATH=/home/github-deploy/projects/odisha.food`). `.env` on the VPS must contain `PUBLIC_LAUNCH_HOLD=1`, `SITE_URL`, `WEB_ROOT=/var/www/odisha.food`.
- **Coming-soon hold before launch:** set `PUBLIC_LAUNCH_HOLD=1` in `.env` and run `bash scripts/deploy.sh` (or push to `main` with the workflow secrets configured; or `bash scripts/rebuild.sh` for the release-symlink layout). The hold build uses `apps/web/src-hold` and deploys only the coming-soon page, 404, sitemap (home only) and robots — no atlas routes or Pagefind index are generated. When the atlas is ready to launch, remove the variable / set `PUBLIC_LAUNCH_HOLD=0`, run the deploy/build again, refresh `pnpm cms:snapshot`, and submit the sitemap.
- Add the site in Google Search Console and Bing Webmaster Tools, verify with the `PUBLIC_GOOGLE_SITE_VERIFICATION` / `PUBLIC_BING_SITE_VERIFICATION` env vars (rebuild required), and submit `https://odisha.food/sitemap.xml`.
- Add a Cloudflare Web Analytics token to `PUBLIC_CF_BEACON_TOKEN` and rebuild. The beacon is cookieless and loads only when the env var is set.
- Ad space is reserved: set `PUBLIC_ADS_ENABLED=1` and rebuild to show fixed-height placeholder slots (`AdSlot.astro`, `min-h-[100px]`/`120px`) that do not cause layout shift. Replace the placeholder content with the ad network tag before launch; keep the reserved heights.

## 7. Rollback and restore

- Releases live under `/var/www/odisha.food/releases/`; roll back by repointing the symlink atomically:

```sh
ln -sfn /var/www/odisha.food/releases/<release> /var/www/odisha.food/current.next
mv -Tf /var/www/odisha.food/current.next /var/www/odisha.food/current
```

- Restore a PocketBase backup: stop the service, replace the volume contents with the zip (`data.db`, `auxiliary.db`, `storage/`), start the service, then run `media-sync reconcile` and `rebuild.sh`. Always verify a restore on a disposable volume before relying on it.

## 8. Health checks

```sh
curl -fsS http://127.0.0.1:5050/api/health
curl -fsSI https://odisha.food/
curl -fsS https://odisha.food/sitemap.xml | head
systemctl list-timers 'odisha-food-*'
```
