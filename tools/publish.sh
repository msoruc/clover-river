#!/bin/sh
# Run from a clean, reviewed release commit. The workflow builds and tags this version on GitHub.
set -eu
cd "$(dirname "$0")/.."
test "$(git branch --show-current)" = main
test "$(git remote get-url origin)" = 'https://github.com/msoruc/clover-river.git'
if [ -n "$(git status --porcelain)" ]; then
  echo "Commit the reviewed release on main first." >&2
  exit 1
fi
python3 build.py
node tests/campaign.js
git push --set-upstream origin main
