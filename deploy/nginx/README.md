# Nginx templates

Templates for the host Nginx already running on the VPS. They are not applied automatically; copy them next to your existing sites without touching other vhosts.

## Files

- `conf.d/odisha-food-cache.conf` — `proxy_cache_path` for `/api/files/` media responses. Must be included in the `http {}` context (Debian/Ubuntu already includes `/etc/nginx/conf.d/*.conf` there).
- `sites-available/odisha.food.conf` — static site at `/var/www/odisha.food/current`, www redirect, media proxy for `/api/files/`.
- `sites-available/admin.odisha.food.conf` — reverse proxy to PocketBase on `127.0.0.1:5050` with WebSocket upgrade and 50 MB uploads.

## Install

1. Check listeners and pick ports; `5050` in the templates must match `PB_PORT` in `.env` and `PublishPort` in the Quadlet unit (verify with `ss -tlnp`).
2. Deploy the first build so `/var/www/odisha.food/current` exists (`WEB_ROOT=/var/www/odisha.food bash scripts/rebuild.sh`).
3. Copy the templates:

   ```sh
   sudo cp deploy/nginx/conf.d/odisha-food-cache.conf /etc/nginx/conf.d/
   sudo cp deploy/nginx/sites-available/odisha.food.conf /etc/nginx/sites-available/
   sudo cp deploy/nginx/sites-available/admin.odisha.food.conf /etc/nginx/sites-available/
   sudo ln -s /etc/nginx/sites-available/odisha.food.conf /etc/nginx/sites-enabled/
   sudo ln -s /etc/nginx/sites-available/admin.odisha.food.conf /etc/nginx/sites-enabled/
   sudo mkdir -p /var/cache/nginx/odisha_food_media
   ```

4. Point DNS `odisha.food`, `www.odisha.food`, and `admin.odisha.food` at the VPS.
5. Issue certificates with the existing certbot setup:

   ```sh
   sudo certbot --nginx -d odisha.food -d www.odisha.food -d admin.odisha.food
   ```

6. Validate and reload:

   ```sh
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## Notes

- Media moves to Cloudflare R2 at Phase 3 (`media.odisha.food`); the `/api/files/` proxy remains useful for local dev and as a fallback before R2 is enabled (set `MEDIA_BASE_URL=https://media.odisha.food` and point `MEDIA_MANIFEST` at the generated manifest when using R2).
- When PocketBase runs in rootless Podman, only `127.0.0.1` ports are reachable by Nginx on the host; no firewall changes are needed for `5050`.
- Add basic auth to `admin.odisha.food.conf` if you want a second gate besides PocketBase login.
- Nginx serves the `current` symlink written by `scripts/rebuild.sh`; old releases stay under `/var/www/odisha.food/releases/` for quick rollback until pruned.
