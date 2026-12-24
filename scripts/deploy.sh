#!/usr/bin/env bash
set -euo pipefail

if [[ -f "$HOME/.profile" ]]; then
	source "$HOME/.profile"
fi
if [[ -f "$HOME/.bashrc" ]]; then
	source "$HOME/.bashrc"
fi

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

export CI=true

echo "Fetching latest code from GitHub..."
git fetch origin main
git reset --hard origin/main
git clean -fd
echo "Code updated"

export NVM_DIR="$HOME/.nvm"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
	# shellcheck disable=SC1091
	source "$NVM_DIR/nvm.sh"
	nvm install
	nvm use
	echo "Using Node $(node -v)"
fi

if [[ -f .env ]]; then
	set -a
	# shellcheck disable=SC1091
	source .env
	set +a
fi

WEB_ROOT="${WEB_ROOT:-/var/www/odisha.food}"

echo "Installing dependencies..."
pnpm install --frozen-lockfile

echo "Building web..."
pnpm --filter web build

echo "Syncing dist to ${WEB_ROOT}..."
mkdir -p "$WEB_ROOT"
rsync -a --delete apps/web/dist/ "$WEB_ROOT/"

echo "Deployed odisha.food to ${WEB_ROOT}"
