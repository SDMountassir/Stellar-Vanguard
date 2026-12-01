import { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  FileUp,
  HardDrive,
  Loader2,
  RefreshCw,
  Server,
  WifiOff,
  X,
} from 'lucide-react';
import { GameState, LegacyRecord } from '../game/types';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { PWAUpdateState } from '../hooks/usePWAUpdate';
import { CloudSavePayload } from '../services/googleDriveExport';

interface ZimaOSOfflineButtonProps {
  currentSave: GameState | null;
  legacyRecords: LegacyRecord[];
  pwaUpdate: PWAUpdateState;
  onRestoreLocalSave: (payload: CloudSavePayload, sourceLabel?: string) => void;
}

type ModalTab = 'offline' | 'zimaos';

const HOTDROP_COMPOSE_SNIPPET = `name: stellar-vanguard-offline

services:
  stellar-vanguard:
    container_name: stellar-vanguard
    image: nginx:1.27-alpine
    restart: unless-stopped
    ports:
      - "8090:80"
    volumes:
      - /DATA/AppData/stellar-vanguard/web:/usr/share/nginx/html:ro
      - /DATA/AppData/stellar-vanguard/nginx.conf:/etc/nginx/conf.d/default.conf:ro`;

const NGINX_CONF_SNIPPET = `server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location = /version.json {
        add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
        try_files $uri =404;
    }

    location ~* ^/(index\\.html|sw\\.js|manifest\\.webmanifest)$ {
        add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}`;

const GITEA_SCRIPT_SNIPPET = `#!/usr/bin/env bash
set -euo pipefail
cd /DATA/AppData/stellar-vanguard/repo
LOCAL=$(git rev-parse HEAD)
git fetch origin main --quiet
REMOTE=$(git rev-parse origin/main)
[ "$LOCAL" = "$REMOTE" ] && exit 0
git pull --ff-only origin main
docker compose up -d --build`;

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ZimaOSOfflineButton({
  currentSave,
  legacyRecords,
  pwaUpdate,
  onRestoreLocalSave,
}: ZimaOSOfflineButtonProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ModalTab>('offline');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadingPack, setDownloadingPack] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isOnline = useOnlineStatus();

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      setErrorMsg('Impossible de copier automatiquement dans le presse-papiers.');
    }
  };

  const handleExportLocalSave = () => {
    setErrorMsg(null);
    const payload: CloudSavePayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activeCareer: currentSave,
      legacyHall: legacyRecords,
    };
    const dateStamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    triggerBlobDownload(blob, `stellar-vanguard-save-${dateStamp}.json`);
    setStatusMsg(`Sauvegarde exportée localement (stellar-vanguard-save-${dateStamp}.json).`);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<CloudSavePayload>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Fichier JSON invalide.');
      }

      const hasCareer = Boolean(
        parsed.activeCareer &&
          typeof parsed.activeCareer === 'object' &&
          'officer' in parsed.activeCareer
      );
      const hasLegacy = Array.isArray(parsed.legacyHall) && parsed.legacyHall.length > 0;

      if (!hasCareer && !hasLegacy) {
        throw new Error('Aucune carrière Stellar Vanguard reconnue dans ce fichier.');
      }

      onRestoreLocalSave(
        {
          version: typeof parsed.version === 'number' ? parsed.version : 1,
          exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
          activeCareer: hasCareer ? (parsed.activeCareer as GameState) : null,
          legacyHall: Array.isArray(parsed.legacyHall) ? parsed.legacyHall : [],
        },
        'le fichier local'
      );
      setStatusMsg(`Sauvegarde « ${file.name} » restaurée hors-ligne !`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Impossible de lire ce fichier de sauvegarde.'
      );
    }
  };

  const isFileProtocol =
    typeof window !== 'undefined' && window.location?.protocol === 'file:';

  const fetchFullStandaloneHtml = async (): Promise<string> => {
    const htmlRes = await fetch('/__offline_export/stellar-vanguard-standalone.html', {
      cache: 'no-store',
    });
    if (!htmlRes.ok) {
      throw new Error(
        'Le fichier HTML autonome n’est pas encore compilé. Relancez la compilation ou utilisez Docker/Gitea.'
      );
    }
    const htmlContent = await htmlRes.text();
    if (!htmlContent.includes('<!doctype html') && !htmlContent.includes('<html')) {
      throw new Error('Fichier HTML autonome introuvable dans cet environnement.');
    }
    return htmlContent;
  };

  const handleDownloadStandaloneHtml = async () => {
    setDownloadingPack(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const htmlContent = await fetchFullStandaloneHtml();
      triggerBlobDownload(
        new Blob([htmlContent], { type: 'text/html;charset=utf-8' }),
        'stellar-vanguard-autonome.html'
      );
      setStatusMsg(
        'Fichier unique « stellar-vanguard-autonome.html » téléchargé (illustrations, icônes, code et style intégrés — ouvrable par double-clic sans Internet).'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Échec du téléchargement du fichier HTML autonome.'
      );
    } finally {
      setDownloadingPack(false);
    }
  };

  const handleDownloadZimaPack = async () => {
    setDownloadingPack(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const htmlContent = await fetchFullStandaloneHtml();

      const verRes = await fetch('/__offline_export/version.json', { cache: 'no-store' }).catch(
        () => null
      );
      const versionText =
        verRes && verRes.ok
          ? await verRes.text()
          : JSON.stringify(
              {
                appName: 'Stellar Vanguard',
                buildId: pwaUpdate.buildId === 'dev' ? `sv-${Date.now()}` : pwaUpdate.buildId,
                builtAt: new Date().toISOString(),
              },
              null,
              2
            );

      triggerBlobDownload(new Blob([htmlContent], { type: 'text/html;charset=utf-8' }), 'index.html');
      window.setTimeout(() => {
        triggerBlobDownload(
          new Blob([versionText], { type: 'application/json;charset=utf-8' }),
          'version.json'
        );
      }, 250);

      setStatusMsg(
        'Pack ZimaOS complet téléchargé (index.html avec illustrations intégrées + version.json) ! Déposez-les dans /DATA/AppData/stellar-vanguard/web.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Échec du téléchargement du pack hors-ligne.'
      );
    } finally {
      setDownloadingPack(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setStatusMsg(null);
          setErrorMsg(null);
        }}
        className="px-3 py-1.5 rounded-lg border border-[#E5A93B]/50 bg-[#121826] text-xs font-semibold text-[#E5A93B] hover:border-[#E5A93B] hover:bg-[#1E1A11] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
      >
        <Server className="w-3.5 h-3.5" />
        <span>HTML &amp; ZimaOS</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070D]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#E5A93B]" />
                  <span>HTML Autonome &amp; ZimaOS Hors-Ligne</span>
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Téléchargez le jeu en un seul fichier HTML (100 % hors-ligne) ou déployez-le sur ZimaOS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer la fenêtre ZimaOS"
                className="p-1.5 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg border border-[#243047] bg-[#0B0E17]">
              <button
                type="button"
                onClick={() => setTab('offline')}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'offline'
                    ? 'bg-[#182133] text-[#F8FAFC] border border-[#243047]'
                    : 'text-[#94A3B8] hover:text-[#E6ECF5]'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5 text-[#34D399]" />
                <span>HTML Autonome &amp; Sauvegarde</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('zimaos')}
                className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'zimaos'
                    ? 'bg-[#182133] text-[#F8FAFC] border border-[#243047]'
                    : 'text-[#94A3B8] hover:text-[#E6ECF5]'
                }`}
              >
                <Server className="w-3.5 h-3.5 text-[#E5A93B]" />
                <span>Docker &amp; Gitea Local</span>
              </button>
            </div>

            {tab === 'offline' ? (
              <div className="space-y-4">
                {/* 100% Standalone Single HTML Export */}
                <div className="p-3.5 rounded-xl border border-[#E5A93B]/50 bg-[#18150E] space-y-3">
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">
                      Jeu complet en 1 seul fichier HTML autonome
                    </p>
                    <p className="text-[11px] text-[#CBD5E1] mt-0.5 leading-relaxed">
                      Embarque tout le jeu, les 6 illustrations, l’icône et l’audio sans aucun lien externe. Sur PC/Mac : double-cliquez sur le fichier. Sur téléphone : déposez le pack sur votre <strong>ZimaOS</strong> (<code className="text-[#E5A93B]">http://IP-ZIMAOS:8090</code>) car l’app Fichiers du téléphone affiche souvent le code brut des fichiers <code>.html</code>.
                    </p>
                  </div>

                  {isFileProtocol ? (
                    <p className="text-[11px] text-[#34D399] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Vous jouez déjà depuis le fichier HTML autonome local (build {pwaUpdate.buildId}).</span>
                    </p>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadStandaloneHtml}
                        disabled={downloadingPack}
                        className="flex-1 py-2.5 px-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        {downloadingPack ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                        <span>Télécharger .html autonome</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadZimaPack}
                        disabled={downloadingPack}
                        className="flex-1 py-2.5 px-3 rounded-lg border border-[#38BDF8]/60 bg-[#122033] text-xs font-bold text-[#38BDF8] hover:border-[#38BDF8] hover:bg-[#172B45] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        {downloadingPack ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Server className="w-4 h-4" />
                        )}
                        <span>Pack ZimaOS (index.html + version)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* LAN Status & Update Check */}
                <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#CBD5E1]">
                      {!isOnline && <WifiOff className="w-3.5 h-3.5 text-[#E5A93B]" />}
                      <span className="font-semibold text-[#F8FAFC]">
                        Build : <span className="font-mono tabular-nums text-[#38BDF8]">{pwaUpdate.buildId}</span>
                      </span>
                      <span aria-hidden="true" className="text-[#475569]">·</span>
                      <span className={isOnline ? 'text-[#34D399]' : 'text-[#E5A93B]'}>
                        {isFileProtocol
                          ? 'Fichier local (file://)'
                          : isOnline
                          ? 'Réseau local prêt'
                          : 'Hors-ligne (cache actif)'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    Sur ZimaOS, l’application détecte automatiquement les nouvelles versions via <code className="text-[#E2E8F0]">/version.json</code>, même en <code className="text-[#E2E8F0]">http://192.168.x.x:8090</code> sans HTTPS ni Internet.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={pwaUpdate.isChecking}
                      onClick={() => void pwaUpdate.checkForUpdates()}
                      className="flex-1 py-2 px-3 rounded-lg border border-[#243047] bg-[#182133] text-xs font-semibold text-[#E6ECF5] hover:border-[#38BDF8] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      {pwaUpdate.isChecking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" />
                      )}
                      <span>Vérifier MàJ ZimaOS (LAN)</span>
                    </button>
                    {pwaUpdate.updateAvailable && (
                      <button
                        type="button"
                        onClick={() => void pwaUpdate.applyUpdate()}
                        className="py-2 px-3.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors"
                      >
                        Appliquer la MàJ
                      </button>
                    )}
                  </div>
                  {pwaUpdate.statusNote && (
                    <p className="text-[11px] text-[#34D399] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{pwaUpdate.statusNote}</span>
                    </p>
                  )}
                </div>

                {/* Local Offline JSON Save Export / Import */}
                <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-3">
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">
                      Sauvegarde locale (.json · Zéro Internet)
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Transférez votre carrière et votre Panthéon entre votre fichier HTML local, votre PC et ZimaOS.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportLocalSave}
                      disabled={!currentSave && legacyRecords.length === 0}
                      className="flex-1 py-2 px-3 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Exporter la sauvegarde</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 py-2 px-3 rounded-lg border border-[#243047] bg-[#121826] text-xs font-semibold text-[#E2E8F0] hover:border-[#E5A93B] transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <FileUp className="w-3.5 h-3.5 text-[#E5A93B]" />
                      <span>Importer une sauvegarde</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFileChange}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Option 1: ZimaOS Custom Install Compose */}
                <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#F8FAFC]">
                      1. ZimaOS App Store → Custom Install (Hot-Drop)
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopy('compose', HOTDROP_COMPOSE_SNIPPET)}
                        className="px-2 py-1 rounded border border-[#243047] bg-[#121826] text-[11px] font-semibold text-[#CBD5E1] hover:border-[#38BDF8] inline-flex items-center gap-1"
                      >
                        {copiedKey === 'compose' ? (
                          <Check className="w-3 h-3 text-[#34D399]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === 'compose' ? 'Copié' : 'Copier'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerBlobDownload(
                            new Blob([HOTDROP_COMPOSE_SNIPPET], { type: 'text/yaml;charset=utf-8' }),
                            'docker-compose.hotdrop.yml'
                          );
                          window.setTimeout(() => {
                            triggerBlobDownload(
                              new Blob([NGINX_CONF_SNIPPET], { type: 'text/plain;charset=utf-8' }),
                              'nginx.conf'
                            );
                          }, 200);
                          setStatusMsg('docker-compose.hotdrop.yml et nginx.conf téléchargés.');
                        }}
                        className="px-2 py-1 rounded border border-[#243047] bg-[#121826] text-[11px] font-semibold text-[#34D399] hover:border-[#34D399] inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Fichiers</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">
                    Copiez <code className="text-[#E2E8F0]">nginx.conf</code> dans <code className="text-[#E2E8F0]">/DATA/AppData/stellar-vanguard/</code>, importez ce Compose dans ZimaOS, puis ouvrez <code className="text-[#E5A93B]">http://IP-ZIMAOS:8090</code>.
                  </p>
                  <pre className="p-2.5 rounded-lg bg-[#0B0E17] border border-[#243047] text-[11px] font-mono text-[#CBD5E1] overflow-x-auto leading-relaxed">
                    {HOTDROP_COMPOSE_SNIPPET}
                  </pre>
                </div>

                {/* Option 2: Local Gitea Auto-Update Script */}
                <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#F8FAFC]">
                      2. Mise à jour auto depuis votre Gitea local (LAN)
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopy('gitea', GITEA_SCRIPT_SNIPPET)}
                      className="px-2 py-1 rounded border border-[#243047] bg-[#121826] text-[11px] font-semibold text-[#CBD5E1] hover:border-[#E5A93B] inline-flex items-center gap-1"
                    >
                      {copiedKey === 'gitea' ? (
                        <Check className="w-3 h-3 text-[#34D399]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedKey === 'gitea' ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    Clonez le projet depuis votre Gitea sur ZimaOS (<code className="text-[#E2E8F0]">Dockerfile</code> et <code className="text-[#E2E8F0]">docker-compose.yml</code> inclus dans le projet) puis lancez ce script (ou en tâche cron toutes les 5 min) :
                  </p>
                  <pre className="p-2.5 rounded-lg bg-[#0B0E17] border border-[#243047] text-[11px] font-mono text-[#CBD5E1] overflow-x-auto leading-relaxed">
                    {GITEA_SCRIPT_SNIPPET}
                  </pre>
                </div>
              </div>
            )}

            {statusMsg && (
              <div className="p-3 rounded-lg border border-[#34D399]/50 bg-[#0D241E] text-xs text-[#6EE7B7] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg border border-[#F87171]/50 bg-[#2A1215] text-xs text-[#FCA5A5]">
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
