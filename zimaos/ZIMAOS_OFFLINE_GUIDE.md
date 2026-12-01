# Guide ZimaOS 100 % Hors-Ligne — Stellar Vanguard

Vous pouvez héberger, jouer et mettre à jour **Stellar Vanguard** entièrement sur votre réseau local ZimaOS, **sans Internet ni Google Drive**.

---

## Méthode 1 — Ultra-simple : Dossier ZimaOS « Hot-Drop » (sans compilation)

Idéal pour mettre à jour en 10 secondes depuis l’explorateur de fichiers ZimaOS :

1. Dans **ZimaOS → Fichiers**, créez le dossier `/DATA/AppData/stellar-vanguard/web`.
2. Copiez le fichier `nginx.conf` dans `/DATA/AppData/stellar-vanguard/nginx.conf`.
3. Dans **ZimaOS → App Store → Custom Install → Import**, importez `zimaos/docker-compose.hotdrop.yml` (port `8090`).
4. Depuis Stellar Vanguard, ouvrez le bouton **ZimaOS** et cliquez sur **Télécharger le pack hors-ligne** (`index.html` + `version.json`), puis déposez ces 2 fichiers dans `/DATA/AppData/stellar-vanguard/web/`.
5. Ouvrez `http://<IP-DE-VOTRE-ZIMAOS>:8090` sur PC, tablette ou téléphone : le jeu fonctionne hors-ligne et détecte automatiquement chaque mise à jour via `/version.json`, même en HTTP local !

---

## Méthode 2 — Synchronisation automatique avec votre Gitea local sur ZimaOS

Idéal si vous hébergez le code source sur votre instance **Gitea** dans ZimaOS :

1. Poussez ce projet sur votre dépôt Gitea local (ex. `http://192.168.1.50:3000/vous/stellar-vanguard.git`).
2. Sur ZimaOS (terminal SSH ou console ZimaOS), clonez le dépôt :
   ```bash
   mkdir -p /DATA/AppData/stellar-vanguard
   git clone http://<IP-ZIMAOS>:3000/<utilisateur>/stellar-vanguard.git /DATA/AppData/stellar-vanguard/repo
   cd /DATA/AppData/stellar-vanguard/repo
   docker compose up -d --build
   ```
3. Pour mettre à jour hors-ligne après chaque `git push` vers votre Gitea local :
   ```bash
   chmod +x /DATA/AppData/stellar-vanguard/repo/zimaos/update-from-gitea.sh
   /DATA/AppData/stellar-vanguard/repo/zimaos/update-from-gitea.sh
   ```
4. *(Optionnel)* Automatisez la vérification toutes les 5 minutes via `crontab -e` :
   ```cron
   */5 * * * * /DATA/AppData/stellar-vanguard/repo/zimaos/update-from-gitea.sh >> /DATA/AppData/stellar-vanguard/update.log 2>&1
   ```
5. Dès qu’une nouvelle version est déployée sur ZimaOS, l’application ouverte sur vos appareils détecte le changement de `/version.json` et se met à jour automatiquement.

---

## Sauvegardes hors-ligne entre appareils

Utilisez le bouton **ZimaOS** dans la barre supérieure pour **exporter** ou **importer** votre carrière (`.json`) localement sans aucun service cloud.
