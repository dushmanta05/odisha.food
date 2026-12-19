#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_ROOT="${WEB_ROOT:-/var/www/odisha.food}"
DIST="$ROOT/apps/web/dist"

cd "$ROOT"

if [[ -f .env ]]; then
	set -a
	# shellcheck disable=SC1091
	source .env
	set +a
fi

# Production builds must fail rather than silently deploy the committed content snapshot.
export CMS_REQUIRE_LIVE=1

pnpm --filter web build

if [[ ! -f "$DIST/index.html" ]]; then
	echo "build output missing: $DIST/index.html" >&2
	exit 1
fi

mkdir -p "$WEB_ROOT/releases"
RELEASE="$WEB_ROOT/releases/$(date -u +%Y%m%dT%H%M%SZ)-$$"
mkdir -p "$RELEASE"
cp -a "$DIST/." "$RELEASE/"

ln -sfn "$RELEASE" "$WEB_ROOT/current.next"
mv -Tf "$WEB_ROOT/current.next" "$WEB_ROOT/current"

echo "deployed $RELEASE -> $WEB_ROOT/current"
