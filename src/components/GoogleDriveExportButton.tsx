import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FolderUp,
  Loader2,
  LogOut,
  ShieldAlert,
  X,
} from 'lucide-react';
import { GameState, LegacyRecord } from '../game/types';
import {
  getAccessToken,
  getCurrentUser,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../services/googleAuth';
import {
  backupSaveToGoogleDrive,
  CloudSavePayload,
  DRIVE_FOLDER_NAME,
  DRIVE_SAVE_FILENAME,
  DriveFolderStatus,
  DriveTransferProgress,
  DriveTransferResult,
  getDriveAutoSyncEnabled,
  getPlannedTransferFileNames,
  inspectExistingDriveFolder,
  restoreSaveFromGoogleDrive,
  setDriveAutoSyncEnabled,
  transferWebAppToGoogleDrive,
} from '../services/googleDriveExport';

interface GoogleDriveExportButtonProps {
  currentSave: GameState | null;
  legacyRecords: LegacyRecord[];
  onRestoreCloudSave: (payload: CloudSavePayload) => void;
}

type PendingConfirmation =
  | { type: 'transfer'; fileNames: string[]; isUpdate: boolean }
  | { type: 'backup'; isOverwrite: boolean }
  | { type: 'restore'; modifiedTime?: string }
  | { type: 'enable_autosync' }
  | null;

export function GoogleDriveExportButton({
  currentSave,
  legacyRecords,
  onRestoreCloudSave,
}: GoogleDriveExportButtonProps) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User | null>(() => getCurrentUser());
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isCheckingFolder, setIsCheckingFolder] = useState(false);
  const [folderStatus, setFolderStatus] = useState<DriveFolderStatus | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation>(null);
  const [transferProgress, setTransferProgress] = useState<DriveTransferProgress | null>(null);
  const [transferResult, setTransferResult] = useState<DriveTransferResult | null>(null);
  const [busyAction, setBusyAction] = useState<'transfer' | 'backup' | 'restore' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [autoSyncMonthly, setAutoSyncMonthly] = useState<boolean>(() => getDriveAutoSyncEnabled());

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setFolderStatus(null);
      }
    );
    return unsubscribe;
  }, []);

  const refreshFolderStatus = async (tokenOverride?: string) => {
    const token = tokenOverride ?? getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsCheckingFolder(true);
    setErrorMessage(null);
    try {
      const status = await inspectExistingDriveFolder(token);
      setFolderStatus(status);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Impossible de consulter Google Drive.');
    } finally {
      setIsCheckingFolder(false);
    }
  };

  useEffect(() => {
    if (open && !needsAuth && getAccessToken()) {
      void refreshFolderStatus();
    }
  }, [open, needsAuth]);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
      await refreshFolderStatus(result.accessToken);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Connexion Google interrompue ou refusée.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutGoogle();
    setUser(null);
    setNeedsAuth(true);
    setFolderStatus(null);
    setTransferResult(null);
    setPendingConfirm(null);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const requestTransferConfirmation = () => {
    const hasSave = Boolean(currentSave || legacyRecords.length > 0);
    const fileNames = getPlannedTransferFileNames(hasSave);
    setPendingConfirm({
      type: 'transfer',
      fileNames,
      isUpdate: Boolean(folderStatus?.folderId),
    });
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const requestBackupConfirmation = () => {
    setPendingConfirm({
      type: 'backup',
      isOverwrite: Boolean(folderStatus?.hasCloudSave),
    });
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const requestRestoreConfirmation = () => {
    if (!folderStatus?.cloudSaveFile) return;
    setPendingConfirm({
      type: 'restore',
      modifiedTime: folderStatus.cloudSaveFile.modifiedTime,
    });
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setPendingConfirm(null);
      return;
    }

    const action = pendingConfirm;
    setPendingConfirm(null);
    setErrorMessage(null);
    setStatusMessage(null);

    if (action.type === 'enable_autosync') {
      setAutoSyncMonthly(true);
      setDriveAutoSyncEnabled(true);
      setStatusMessage(
        `Sauvegarde cloud mensuelle activée : ${DRIVE_SAVE_FILENAME} sera synchronisé automatiquement chaque mois tant que vous êtes connecté.`
      );
      return;
    }

    if (action.type === 'transfer') {
      setBusyAction('transfer');
      setTransferResult(null);
      setTransferProgress({ stepIndex: 0, totalSteps: action.fileNames.length, currentFile: 'Préparation...' });
      try {
        const savePayload: CloudSavePayload | null =
          currentSave || legacyRecords.length > 0
            ? {
                version: 1,
                exportedAt: new Date().toISOString(),
                activeCareer: currentSave,
                legacyHall: legacyRecords,
              }
            : null;

        const result = await transferWebAppToGoogleDrive({
          accessToken: token,
          existingFolderId: folderStatus?.folderId ?? null,
          existingFiles: folderStatus?.existingFiles ?? [],
          savePayload,
          onProgress: setTransferProgress,
        });
        setTransferResult(result);
        setStatusMessage(
          `${result.uploadedCount} fichiers transférés avec succès dans « ${DRIVE_FOLDER_NAME} ».`
        );
        await refreshFolderStatus(token);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Échec du transfert vers Google Drive.'
        );
      } finally {
        setBusyAction(null);
        setTransferProgress(null);
      }
      return;
    }

    if (action.type === 'backup') {
      setBusyAction('backup');
      try {
        const payload: CloudSavePayload = {
          version: 1,
          exportedAt: new Date().toISOString(),
          activeCareer: currentSave,
          legacyHall: legacyRecords,
        };
        await backupSaveToGoogleDrive({
          accessToken: token,
          existingFolderId: folderStatus?.folderId ?? null,
          existingSaveFileId: folderStatus?.cloudSaveFile?.id,
          payload,
        });
        setStatusMessage(`Sauvegarde enregistrée dans ${DRIVE_FOLDER_NAME}/${DRIVE_SAVE_FILENAME}.`);
        await refreshFolderStatus(token);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Échec de la sauvegarde sur Google Drive.'
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    if (action.type === 'restore' && folderStatus?.cloudSaveFile) {
      setBusyAction('restore');
      try {
        const payload = await restoreSaveFromGoogleDrive(token, folderStatus.cloudSaveFile.id);
        onRestoreCloudSave(payload);
        setStatusMessage('Sauvegarde restaurée depuis Google Drive !');
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Échec de la restauration depuis Google Drive.'
        );
      } finally {
        setBusyAction(null);
      }
    }
  };

  const activeFolderUrl = transferResult?.folderUrl ?? folderStatus?.folderUrl ?? null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-lg border border-[#34D399]/50 bg-[#121826] text-xs font-semibold text-[#34D399] hover:border-[#34D399] hover:bg-[#102724] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
      >
        <Cloud className="w-3.5 h-3.5" />
        <span>Google Drive</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070D]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <FolderUp className="w-4 h-4 text-[#34D399]" />
                  <span>Web App sur Google Drive</span>
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Transférez l&apos;application web autonome (HTML + Apps Script + icônes) et vos sauvegardes dans votre Google Drive.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setPendingConfirm(null);
                }}
                aria-label="Fermer la fenêtre Google Drive"
                className="p-1.5 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {needsAuth ? (
              <div className="p-4 rounded-xl border border-[#243047] bg-[#0F1422] space-y-4 text-center">
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Connectez-vous avec votre compte Google pour créer le dossier{' '}
                  <strong className="text-[#F8FAFC]">{DRIVE_FOLDER_NAME}</strong> et y transférer les fichiers complets de votre Web App.
                </p>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isLoggingIn}
                    className="inline-flex items-center gap-3 px-4 py-2.5 rounded-md bg-white text-[#1F1F1F] border border-[#747775] hover:bg-[#F8FAFC] active:bg-[#E2E8F0] transition-colors text-sm font-medium shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="w-5 h-5 block shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                    <span>{isLoggingIn ? 'Connexion...' : 'Se connecter avec Google'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Connected Account Row */}
                <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {user?.displayName || 'Compte Google connecté'}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] truncate">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={Boolean(busyAction)}
                    className="px-2.5 py-1 rounded-md border border-[#243047] text-[11px] text-[#CBD5E1] hover:border-[#F87171]/60 hover:text-[#F87171] transition-colors flex items-center gap-1 shrink-0"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Déconnecter</span>
                  </button>
                </div>

                {/* Explicit Confirmation Dialog before any mutating Drive operation */}
                {pendingConfirm && (
                  <div className="p-4 rounded-xl border border-[#E5A93B]/60 bg-[#1B1810] space-y-3">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
                      <div className="space-y-1.5 text-xs text-[#E2E8F0]">
                        {pendingConfirm.type === 'transfer' && (
                          <>
                            <p className="font-semibold text-[#F8FAFC]">
                              {pendingConfirm.isUpdate
                                ? `Mettre à jour « ${DRIVE_FOLDER_NAME} » sur Google Drive ?`
                                : `Créer « ${DRIVE_FOLDER_NAME} » sur Google Drive ?`}
                            </p>
                            <p className="text-[#CBD5E1] leading-relaxed">
                              Cette action va {pendingConfirm.isUpdate ? 'remplacer ou ajouter' : 'créer'}{' '}
                              <strong>{pendingConfirm.fileNames.length} fichiers</strong> dans votre Google Drive :{' '}
                              <span className="font-mono text-[11px] text-[#E5A93B]">
                                {pendingConfirm.fileNames.join(', ')}
                              </span>
                              .
                            </p>
                          </>
                        )}
                        {pendingConfirm.type === 'backup' && (
                          <>
                            <p className="font-semibold text-[#F8FAFC]">
                              {pendingConfirm.isOverwrite
                                ? `Écraser la sauvegarde cloud existante (${DRIVE_SAVE_FILENAME}) ?`
                                : `Créer une sauvegarde cloud (${DRIVE_SAVE_FILENAME}) sur Drive ?`}
                            </p>
                            <p className="text-[#CBD5E1]">
                              Votre carrière actuelle et votre Panthéon seront enregistrés dans le dossier{' '}
                              <strong>{DRIVE_FOLDER_NAME}</strong>.
                            </p>
                          </>
                        )}
                        {pendingConfirm.type === 'restore' && (
                          <>
                            <p className="font-semibold text-[#F8FAFC]">
                              Restaurer la sauvegarde depuis Google Drive ?
                            </p>
                            <p className="text-[#CBD5E1]">
                              Cela remplacera votre sauvegarde locale actuelle par celle enregistrée sur Google Drive
                              {pendingConfirm.modifiedTime
                                ? ` (${new Date(pendingConfirm.modifiedTime).toLocaleString('fr-FR')})`
                                : ''}
                              .
                            </p>
                          </>
                        )}
                        {pendingConfirm.type === 'enable_autosync' && (
                          <>
                            <p className="font-semibold text-[#F8FAFC]">
                              Activer la sauvegarde automatique chaque mois sur Google Drive ?
                            </p>
                            <p className="text-[#CBD5E1] leading-relaxed">
                              À chaque passage au mois suivant (tant que votre session Google est ouverte), le fichier{' '}
                              <code className="text-[#E5A93B]">{DRIVE_SAVE_FILENAME}</code> dans{' '}
                              <strong>{DRIVE_FOLDER_NAME}</strong> sera automatiquement mis à jour. Vous pourrez désactiver cette option à tout moment.
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingConfirm(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#CBD5E1] hover:text-[#F8FAFC]"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={executeConfirmedAction}
                        className="px-3.5 py-1.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors"
                      >
                        Confirmer
                      </button>
                    </div>
                  </div>
                )}

                {/* Primary Transfer Card */}
                <div className="p-4 rounded-xl border border-[#243047] bg-[#0F1422] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#F8FAFC]">
                        1. Transférer la Web App complète
                      </p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">
                        Inclut <code className="text-[#E2E8F0]">index.html</code> autonome,{' '}
                        <code className="text-[#E2E8F0]">Code.gs</code> (Google Apps Script), icônes PWA et guide d&apos;hébergement.
                      </p>
                    </div>
                  </div>

                  {transferProgress && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#38BDF8] font-mono">
                        <span>Transfert : {transferProgress.currentFile}</span>
                        <span>
                          {transferProgress.stepIndex} / {transferProgress.totalSteps}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
                        <div
                          className="h-full bg-[#34D399] transition-all duration-200"
                          style={{
                            width: `${Math.round(
                              (transferProgress.stepIndex / Math.max(1, transferProgress.totalSteps)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={requestTransferConfirmation}
                      disabled={Boolean(busyAction) || isCheckingFolder}
                      className="flex-1 min-w-[200px] py-2 px-3 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
                    >
                      {busyAction === 'transfer' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FolderUp className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {folderStatus?.folderId
                          ? 'Mettre à jour la Web App sur Drive'
                          : 'Transférer la Web App sur Drive'}
                      </span>
                    </button>

                    {activeFolderUrl && (
                      <a
                        href={activeFolderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-3 rounded-lg border border-[#38BDF8]/50 bg-[#121826] text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8] transition-colors inline-flex items-center gap-1.5"
                      >
                        <span>Ouvrir sur Drive</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Hosting Instructions directly from Google Drive */}
                <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
                  <p className="font-semibold text-[#E5A93B]">
                    2. Lanceur auto-actualisé (sans retélécharger le document)
                  </p>
                  <p>
                    <strong>Configuration unique · Apps Script dynamique :</strong> ouvrez{' '}
                    <strong className="text-[#F8FAFC]">{DRIVE_FOLDER_NAME}</strong> dans Drive →{' '}
                    <strong>+ Nouveau → Plus → Google Apps Script</strong> → collez uniquement{' '}
                    <code>Code.gs</code> → <strong>Déployer → Application Web</strong>.
                  </p>
                  <p className="text-[#94A3B8]">
                    <code>Code.gs</code> lit désormais <code>index.html</code> directement depuis votre Drive à chaque ouverture : pour mettre à jour votre Web App plus tard, cliquez simplement sur{' '}
                    <strong className="text-[#34D399]">Mettre à jour la Web App sur Drive</strong> ci-dessus — plus aucun téléchargement ni copier-coller !
                  </p>
                </div>

                {/* Cloud Save Sync */}
                <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#F8FAFC]">
                        3. Sauvegarde Cloud &amp; Auto-Sync mensuelle
                      </p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">
                        Synchronise automatiquement votre carrière sur Drive à chaque changement de mois.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoSyncMonthly}
                      onClick={() => {
                        if (autoSyncMonthly) {
                          setAutoSyncMonthly(false);
                          setDriveAutoSyncEnabled(false);
                          setStatusMessage('Sauvegarde automatique mensuelle sur Drive désactivée.');
                        } else {
                          setPendingConfirm({ type: 'enable_autosync' });
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                        autoSyncMonthly
                          ? 'bg-[#34D399] text-[#0B0E17]'
                          : 'border border-[#243047] bg-[#121826] text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {autoSyncMonthly ? 'Auto : Activée' : 'Auto : Off'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={requestBackupConfirmation}
                      disabled={Boolean(busyAction) || (!currentSave && legacyRecords.length === 0)}
                      className="flex-1 py-2 px-3 rounded-lg border border-[#243047] bg-[#121826] text-xs font-semibold text-[#E2E8F0] hover:border-[#38BDF8] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      {busyAction === 'backup' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5 text-[#38BDF8]" />
                      )}
                      <span>Sauvegarder sur Drive</span>
                    </button>

                    <button
                      type="button"
                      onClick={requestRestoreConfirmation}
                      disabled={Boolean(busyAction) || !folderStatus?.hasCloudSave}
                      className="flex-1 py-2 px-3 rounded-lg border border-[#243047] bg-[#121826] text-xs font-semibold text-[#E2E8F0] hover:border-[#E5A93B] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      {busyAction === 'restore' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudDownload className="w-3.5 h-3.5 text-[#E5A93B]" />
                      )}
                      <span>Restaurer depuis Drive</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 rounded-lg border border-[#34D399]/50 bg-[#0D241E] text-xs text-[#6EE7B7] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{statusMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-lg border border-[#F87171]/50 bg-[#2A1215] text-xs text-[#FCA5A5]">
                {errorMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
