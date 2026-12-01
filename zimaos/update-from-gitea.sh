#!/usr/bin/env bash
# Mise à jour 100 % hors-ligne (LAN) de Stellar Vanguard sur ZimaOS depuis votre Gitea local.
# Usage :
#   chmod +x zimaos/update-from-gitea.sh
#   ./zimaos/update-from-gitea.sh
#
# Optionnel : ajoutez cette tâche cron sur ZimaOS (ex. toutes les 5 minutes) :
#   */5 * * * * /DATA/AppData/stellar-vanguard/repo/zimaos/update-from-gitea.sh >> /DATA/AppData/stellar-vanguard/update.log 2>&1

set -euo pipefail

REPO_DIR="${STELLAR_REPO_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
BRANCH="${GITEA_BRANCH:-main}"

cd "$REPO_DIR"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Vérification du dépôt Gitea local ($BRANCH)..."

LOCAL_HEAD="$(git rev-parse HEAD)"
git fetch origin "$BRANCH" --quiet
REMOTE_HEAD="$(git rev-parse "origin/$BRANCH")"

if [ "$LOCAL_HEAD" = "$REMOTE_HEAD" ]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Déjà à jour ($LOCAL_HEAD)."
  exit 0
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Nouvelle version détectée ($LOCAL_HEAD -> $REMOTE_HEAD). Mise à jour..."
git pull --ff-only origin "$BRANCH"

# Si un dossier web hot-drop est configuré et qu'un build local Node existe, on met à jour dist/
if [ -n "${ZIMAOS_WEB_DIR:-}" ] && command -v npm >/dev/null 2>&1; then
  npm run build
  mkdir -p "$ZIMAOS_WEB_DIR"
  cp -rf dist/* "$ZIMAOS_WEB_DIR/"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Dossier $ZIMAOS_WEB_DIR mis à jour."
else
  # Reconstruction du conteneur Docker hors-ligne sur ZimaOS
  docker compose up -d --build
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Conteneur Docker reconstruit et redémarré."
fi
