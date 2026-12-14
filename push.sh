#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
REPO="${1:-intraday-pro}"
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then git init; fi
git add .
if ! git diff --cached --quiet; then git commit -m "Build Intraday Pro quant analysis dashboard"; fi
git branch -M main
if git remote get-url origin >/dev/null 2>&1; then git remote set-url origin "https://github.com/akingstar/${REPO}.git"; else git remote add origin "https://github.com/akingstar/${REPO}.git"; fi
git push -u origin main
