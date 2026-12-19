#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -f .env ]]; then
	set -a
	# shellcheck disable=SC1091
	source .env
	set +a
fi

STATE_DIR="${STATE_DIR:-/var/lib/odisha-food}"
WEB_ROOT="${WEB_ROOT:-/var/www/odisha.food}"
MEDIA_MANIFEST_FILE="${MEDIA_MANIFEST:-$ROOT/apps/web/src/data/media-manifest.json}"
LOCK_FILE="$STATE_DIR/auto-rebuild.lock"
VERSION_FILE="$STATE_DIR/content-version"

mkdir -p "$STATE_DIR"

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
	echo "[auto-rebuild] another run is in progress; skipping"
	exit 0
fi

if ! VERSION="$(node scripts/cms-version.mjs)"; then
	echo "[auto-rebuild] could not read CMS version; skipping" >&2
	exit 1
fi

LAST="$(cat "$VERSION_FILE" 2>/dev/null || true)"

if [[ "$VERSION" == "$LAST" && -f "$MEDIA_MANIFEST_FILE" && -L "$WEB_ROOT/current" ]]; then
	exit 0
fi

echo "[auto-rebuild] content changed or deploy missing; running pipeline"
if [[ -n "${R2_BUCKET:-}" && -n "${R2_ENDPOINT:-}" && -n "${R2_ACCESS_KEY_ID:-}" && -n "${R2_SECRET_ACCESS_KEY:-}" ]]; then
	if [[ ! -f packages/media-sync/dist/cli.js ]]; then
		pnpm --filter pb-media-sync build
	fi
	node packages/media-sync/dist/cli.js sync --prune
else
	echo "[auto-rebuild] R2 is not configured; skipping media sync"
fi

bash scripts/rebuild.sh

printf '%s\n' "$VERSION" > "$VERSION_FILE.tmp"
mv "$VERSION_FILE.tmp" "$VERSION_FILE"
echo "[auto-rebuild] complete"
