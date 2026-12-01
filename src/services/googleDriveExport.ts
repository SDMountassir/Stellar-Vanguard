import { GameState, LegacyRecord } from '../game/types';

export const DRIVE_FOLDER_NAME = 'Stellar Vanguard WebApp';
export const DRIVE_SAVE_FILENAME = 'stellar-vanguard-save.json';

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface DriveFolderStatus {
  folderId: string | null;
  folderUrl: string | null;
  existingFiles: DriveFileSummary[];
  hasCloudSave: boolean;
  cloudSaveFile: DriveFileSummary | null;
}

export interface DriveTransferProgress {
  stepIndex: number;
  totalSteps: number;
  currentFile: string;
}

export interface DriveTransferResult {
  folderId: string;
  folderUrl: string;
  uploadedCount: number;
  fileNames: string[];
}

export interface CloudSavePayload {
  version: number;
  exportedAt: string;
  activeCareer: GameState | null;
  legacyHall: LegacyRecord[];
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

async function driveFetchJson<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Erreur Google Drive (${res.status}) : ${errText}`);
  }
  return (await res.json()) as T;
}

export async function inspectExistingDriveFolder(accessToken: string): Promise<DriveFolderStatus> {
  const query = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const folderList = await driveFetchJson<{ files?: DriveFileSummary[] }>(
    `${DRIVE_API}?q=${query}&fields=files(id,name,mimeType,webViewLink,modifiedTime)&orderBy=modifiedTime desc`,
    accessToken
  );

  const folder = folderList.files?.[0];
  if (!folder) {
    return {
      folderId: null,
      folderUrl: null,
      existingFiles: [],
      hasCloudSave: false,
      cloudSaveFile: null,
    };
  }

  const childrenQuery = encodeURIComponent(`'${folder.id}' in parents and trashed=false`);
  const childrenRes = await driveFetchJson<{ files?: DriveFileSummary[] }>(
    `${DRIVE_API}?q=${childrenQuery}&fields=files(id,name,mimeType,webViewLink,modifiedTime)&pageSize=50`,
    accessToken
  );

  const existingFiles = childrenRes.files ?? [];
  const cloudSaveFile = existingFiles.find((f) => f.name === DRIVE_SAVE_FILENAME) ?? null;

  return {
    folderId: folder.id,
    folderUrl: folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`,
    existingFiles,
    hasCloudSave: Boolean(cloudSaveFile),
    cloudSaveFile,
  };
}

async function ensureDriveFolder(accessToken: string, existingFolderId: string | null): Promise<{ id: string; webViewLink: string }> {
  if (existingFolderId) {
    return {
      id: existingFolderId,
      webViewLink: `https://drive.google.com/drive/folders/${existingFolderId}`,
    };
  }

  const created = await driveFetchJson<DriveFileSummary>(
    `${DRIVE_API}?fields=id,name,webViewLink`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );

  return {
    id: created.id,
    webViewLink: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

async function upsertDriveFile(params: {
  accessToken: string;
  folderId: string;
  existingFileId?: string;
  name: string;
  mimeType: string;
  content: Blob;
}): Promise<DriveFileSummary> {
  const { accessToken, folderId, existingFileId, name, mimeType, content } = params;
  const randPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}`;
  const boundary = `vanguard_drive_${randPart}`;
  const metadata = existingFileId
    ? { name, mimeType }
    : { name, mimeType, parents: [folderId] };

  const multipartBody = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
    JSON.stringify(metadata),
    `\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    content,
    `\r\n--${boundary}--`,
  ]);

  const url = existingFileId
    ? `${DRIVE_UPLOAD_API}/${existingFileId}?uploadType=multipart&fields=id,name,mimeType,webViewLink,modifiedTime`
    : `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id,name,mimeType,webViewLink,modifiedTime`;

  return driveFetchJson<DriveFileSummary>(url, accessToken, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });
}

export const DRIVE_AUTOSYNC_PREF_KEY = 'stellar_vanguard_drive_autosync_v1';

export function getDriveAutoSyncEnabled(): boolean {
  try {
    return localStorage.getItem(DRIVE_AUTOSYNC_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setDriveAutoSyncEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(DRIVE_AUTOSYNC_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function buildAppsScriptCodeGs(liveAppUrl?: string): string {
  const safeUrl = (liveAppUrl || '').replace(/'/g, '');
  return `/**
 * Stellar Vanguard — Lanceur Web App AUTO-ACTUALISÉ sur Google Drive (Google Apps Script)
 *
 * CONFIGURATION UNIQUE (à faire une seule fois — plus jamais besoin de retélécharger index.html !) :
 * 1. Dans Google Drive, ouvrez le dossier "Stellar Vanguard WebApp" puis cliquez sur
 *    "+ Nouveau" -> "Plus" -> "Google Apps Script".
 * 2. Remplacez tout le contenu de Code.gs par ce script et enregistrez.
 * 3. Cliquez sur "Déployer" -> "Nouveau déploiement" -> Type "Application Web" ->
 *    Exécuter en tant que "Moi" -> Accès "Tout le monde" (ou "Moi uniquement") -> "Déployer".
 *
 * COMMENT FONCTIONNE LA MISE À JOUR AUTOMATIQUE :
 * - Par défaut (MODE = 'DRIVE_LIVE'), ce script lit AUTOMATIQUEMENT le dernier fichier
 *   "index.html" présent dans votre dossier Google Drive "Stellar Vanguard WebApp" à chaque ouverture !
 *   Quand le jeu évolue, cliquez simplement sur "Mettre à jour sur Drive" dans le jeu :
 *   aucun téléchargement ni copier-coller requis !
 * - Optionnel : passez MODE à 'URL_DIRECT' avec votre URL publiée pour charger la version en ligne en direct.
 */
var MODE = 'DRIVE_LIVE'; // 'DRIVE_LIVE' (lit Drive/index.html en direct) ou 'URL_DIRECT'
var FOLDER_NAME = 'Stellar Vanguard WebApp';
var LIVE_APP_URL = '${safeUrl}';

function doGet() {
  if (MODE === 'URL_DIRECT' && LIVE_APP_URL) {
    var frameHtml =
      '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:0;background:#0B0E17;overflow:hidden;}</style>' +
      '</head><body><iframe src="' + LIVE_APP_URL + '" allow="fullscreen"></iframe></body></html>';
    return HtmlService.createHtmlOutput(frameHtml)
      .setTitle('Stellar Vanguard')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  var folders = DriveApp.getFoldersByName(FOLDER_NAME);
  if (folders.hasNext()) {
    var folder = folders.next();
    var files = folder.getFilesByName('index.html');
    if (files.hasNext()) {
      var htmlContent = files.next().getBlob().getDataAsString('UTF-8');
      return HtmlService.createHtmlOutput(htmlContent)
        .setTitle('Stellar Vanguard — Simulateur spatial & colonie')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
  }

  return HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;background:#0B0E17;color:#F8FAFC;padding:24px;">' +
    '<h2>Stellar Vanguard</h2><p>Fichier index.html introuvable dans le dossier Drive "' +
    FOLDER_NAME + '". Cliquez sur "Mettre à jour sur Drive" depuis le jeu.</p></div>'
  );
}
`;
}

function buildHostingGuideText(): string {
  return `STELLAR VANGUARD — GUIDE DE MISE À JOUR AUTOMATIQUE SUR GOOGLE DRIVE
====================================================================

Ce dossier contient votre application web autonome ainsi que le nouveau lanceur
Google Apps Script AUTO-ACTUALISÉ (Code.gs).

--------------------------------------------------------------------
MÉTHODE 1 (Recommandée · Configuration UNIQUE + Mises à jour auto)
--------------------------------------------------------------------
1. Ouvrez ce dossier "Stellar Vanguard WebApp" sur Google Drive.
2. Cliquez sur "+ Nouveau" -> "Plus" -> "Google Apps Script".
3. Collez le contenu de "Code.gs" (pas besoin de créer de fichier index.html dans Apps Script !).
4. Cliquez sur "Déployer" -> "Nouveau déploiement" -> Type : "Application Web".
   - Exécuter en tant que : "Moi"
   - Qui a accès : "Tout le monde" (ou "Moi uniquement")
5. Autorisez l'accès Drive à votre propre script : votre lien Web App permanent est prêt !

À chaque future mise à jour :
- Ne retéléchargez PLUS jamais index.html et ne touchez PLUS à Apps Script !
- Cliquez simplement sur "Mettre à jour la Web App sur Drive" dans le jeu :
  Code.gs lit directement le fichier index.html actualisé dans votre Drive.

--------------------------------------------------------------------
MÉTHODE 2 (Application installée PWA · 100 % automatique)
--------------------------------------------------------------------
Ouvrez l'URL publiée du jeu sur Chrome / Android et cliquez sur "Installer" :
les mises à jour s'installent automatiquement en arrière-plan à chaque ouverture.
`;
}

export function getPlannedTransferFileNames(includeSave: boolean): string[] {
  const files = [
    'index.html',
    'Code.gs',
    'GUIDE_HEBERGEMENT_DRIVE.txt',
    'manifest.webmanifest',
    'icon.svg',
    'pwa-192x192.png',
    'pwa-512x512.png',
    'pwa-maskable-512x512.png',
  ];
  if (includeSave) {
    files.push(DRIVE_SAVE_FILENAME);
  }
  return files;
}

async function fetchLocalAssetBlob(url: string, fallbackMime: string): Promise<Blob> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Impossible de lire l'actif local ${url} (${res.status}).`);
  }
  const blob = await res.blob();
  return blob.type ? blob : new Blob([blob], { type: fallbackMime });
}

export async function transferWebAppToGoogleDrive(params: {
  accessToken: string;
  existingFolderId: string | null;
  existingFiles: DriveFileSummary[];
  savePayload: CloudSavePayload | null;
  onProgress?: (progress: DriveTransferProgress) => void;
}): Promise<DriveTransferResult> {
  const { accessToken, existingFolderId, existingFiles, savePayload, onProgress } = params;

  const folder = await ensureDriveFolder(accessToken, existingFolderId);
  const existingMap = new Map(existingFiles.map((f) => [f.name, f.id]));

  const standaloneBlob = await fetchLocalAssetBlob('/__drive_export/standalone.html', 'text/html');

  const manifestBlob = await fetchLocalAssetBlob('/manifest.webmanifest', 'application/manifest+json').catch(
    () =>
      new Blob(
        [
          JSON.stringify(
            {
              id: '/',
              name: 'Stellar Vanguard',
              short_name: 'Vanguard',
              display: 'standalone',
              theme_color: '#0B0E17',
              background_color: '#0B0E17',
              start_url: './index.html',
            },
            null,
            2
          ),
        ],
        { type: 'application/manifest+json' }
      )
  );

  const iconSvgBlob = await fetchLocalAssetBlob('/icon.svg', 'image/svg+xml');
  const icon192Blob = await fetchLocalAssetBlob('/pwa-192x192.png', 'image/png');
  const icon512Blob = await fetchLocalAssetBlob('/pwa-512x512.png', 'image/png');
  const iconMaskableBlob = await fetchLocalAssetBlob('/pwa-maskable-512x512.png', 'image/png');

  const queue: { name: string; mimeType: string; content: Blob }[] = [
    { name: 'index.html', mimeType: 'text/html', content: standaloneBlob },
    {
      name: 'Code.gs',
      mimeType: 'text/plain',
      content: new Blob(
        [buildAppsScriptCodeGs(typeof window !== 'undefined' ? window.location.origin : '')],
        { type: 'text/plain;charset=utf-8' }
      ),
    },
    {
      name: 'GUIDE_HEBERGEMENT_DRIVE.txt',
      mimeType: 'text/plain',
      content: new Blob([buildHostingGuideText()], { type: 'text/plain;charset=utf-8' }),
    },
    { name: 'manifest.webmanifest', mimeType: 'application/json', content: manifestBlob },
    { name: 'icon.svg', mimeType: 'image/svg+xml', content: iconSvgBlob },
    { name: 'pwa-192x192.png', mimeType: 'image/png', content: icon192Blob },
    { name: 'pwa-512x512.png', mimeType: 'image/png', content: icon512Blob },
    { name: 'pwa-maskable-512x512.png', mimeType: 'image/png', content: iconMaskableBlob },
  ];

  if (savePayload) {
    queue.push({
      name: DRIVE_SAVE_FILENAME,
      mimeType: 'application/json',
      content: new Blob([JSON.stringify(savePayload, null, 2)], { type: 'application/json' }),
    });
  }

  const uploadedNames: string[] = [];
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    onProgress?.({
      stepIndex: i + 1,
      totalSteps: queue.length,
      currentFile: item.name,
    });
    await upsertDriveFile({
      accessToken,
      folderId: folder.id,
      existingFileId: existingMap.get(item.name),
      name: item.name,
      mimeType: item.mimeType,
      content: item.content,
    });
    uploadedNames.push(item.name);
  }

  return {
    folderId: folder.id,
    folderUrl: folder.webViewLink,
    uploadedCount: uploadedNames.length,
    fileNames: uploadedNames,
  };
}

export async function backupSaveToGoogleDrive(params: {
  accessToken: string;
  existingFolderId: string | null;
  existingSaveFileId?: string;
  payload: CloudSavePayload;
}): Promise<{ folderId: string; folderUrl: string; file: DriveFileSummary }> {
  const folder = await ensureDriveFolder(params.accessToken, params.existingFolderId);
  const file = await upsertDriveFile({
    accessToken: params.accessToken,
    folderId: folder.id,
    existingFileId: params.existingSaveFileId,
    name: DRIVE_SAVE_FILENAME,
    mimeType: 'application/json',
    content: new Blob([JSON.stringify(params.payload, null, 2)], { type: 'application/json' }),
  });

  return {
    folderId: folder.id,
    folderUrl: folder.webViewLink,
    file,
  };
}

/**
 * Only executed when the user has explicitly confirmed and enabled monthly Auto-Sync
 * and has an active Google OAuth access token in memory.
 */
export async function autoSyncSaveToGoogleDrive(
  accessToken: string,
  payload: CloudSavePayload
): Promise<boolean> {
  const status = await inspectExistingDriveFolder(accessToken);
  await backupSaveToGoogleDrive({
    accessToken,
    existingFolderId: status.folderId,
    existingSaveFileId: status.cloudSaveFile?.id,
    payload,
  });
  return true;
}

export async function restoreSaveFromGoogleDrive(
  accessToken: string,
  saveFileId: string
): Promise<CloudSavePayload> {
  const res = await fetch(`${DRIVE_API}/${saveFileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Impossible de télécharger la sauvegarde Drive (${res.status}).`);
  }
  const data = (await res.json()) as CloudSavePayload;
  if (!data || typeof data !== 'object') {
    throw new Error('Fichier de sauvegarde Drive invalide.');
  }
  return data;
}
