import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

const AUTO_UPDATE_PREF_KEY = 'stellar_vanguard_auto_update_v1';
const RELOAD_GUARD_KEY = 'stellar_vanguard_lan_reloaded_build';

const CURRENT_BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';
const CURRENT_BUILT_AT = typeof __APP_BUILT_AT__ !== 'undefined' ? __APP_BUILT_AT__ : '';

interface RemoteVersionManifest {
  buildId?: string;
  builtAt?: string;
}

export function getAutoUpdatePreference(): boolean {
  try {
    const raw = localStorage.getItem(AUTO_UPDATE_PREF_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function setAutoUpdatePreference(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_UPDATE_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export interface PWAUpdateState {
  buildId: string;
  builtAt: string;
  isStandaloneFile: boolean;
  autoUpdateEnabled: boolean;
  setAutoUpdateEnabled: (enabled: boolean) => void;
  updateAvailable: boolean;
  updateSource: 'sw' | 'lan' | null;
  remoteBuildId: string | null;
  offlineReady: boolean;
  isChecking: boolean;
  lastCheckedAt: string | null;
  statusNote: string | null;
  checkForUpdates: () => Promise<void>;
  applyUpdate: () => Promise<void>;
}

async function clearRuntimeCachesAndReload(targetBuildId?: string | null) {
  try {
    if (targetBuildId) {
      sessionStorage.setItem(RELOAD_GUARD_KEY, targetBuildId);
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.includes('pages') || k.includes('workbox'))
          .map((k) => caches.delete(k))
      );
    }
  } catch {
    // ignore cache cleanup errors
  }
  window.location.reload();
}

export function usePWAUpdate(): PWAUpdateState {
  const isFileProtocol =
    typeof window !== 'undefined' && window.location?.protocol === 'file:';
  const isStandaloneHtml =
    typeof window !== 'undefined' && Boolean(window.__STELLAR_STANDALONE__);

  const [autoUpdateEnabled, setAutoUpdateState] = useState<boolean>(() => getAutoUpdatePreference());
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateSource, setUpdateSource] = useState<'sw' | 'lan' | null>(null);
  const [remoteBuildId, setRemoteBuildId] = useState<string | null>(null);
  const [offlineReady, setOfflineReady] = useState<boolean>(isFileProtocol || isStandaloneHtml);
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const autoUpdateRef = useRef(autoUpdateEnabled);
  autoUpdateRef.current = autoUpdateEnabled;

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  const checkLanVersion = useCallback(async (allowAutoReload: boolean): Promise<boolean> => {
    if (isFileProtocol) return false;
    try {
      const res = await fetch(`./version.json?ts=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return false;
      const data = (await res.json()) as RemoteVersionManifest;
      if (!data.buildId || data.buildId === 'dev' || CURRENT_BUILD_ID === 'dev') {
        return false;
      }

      if (data.buildId !== CURRENT_BUILD_ID) {
        setRemoteBuildId(data.buildId);
        setUpdateAvailable(true);
        setUpdateSource('lan');

        const alreadyAttempted = sessionStorage.getItem(RELOAD_GUARD_KEY);
        if (allowAutoReload && autoUpdateRef.current && alreadyAttempted !== data.buildId) {
          setStatusNote(`Nouvelle version ZimaOS (${data.buildId}) détectée — rechargement...`);
          await clearRuntimeCachesAndReload(data.buildId);
        } else {
          setStatusNote(`Nouvelle version locale prête (${data.buildId}).`);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [isFileProtocol]);

  const applyUpdate = useCallback(async () => {
    if (updateSource === 'sw' && updateSwFnRef.current) {
      await updateSwFnRef.current(true);
      return;
    }
    await clearRuntimeCachesAndReload(remoteBuildId);
  }, [remoteBuildId, updateSource]);

  const setAutoUpdateEnabled = useCallback(
    (enabled: boolean) => {
      setAutoUpdateState(enabled);
      setAutoUpdatePreference(enabled);
      if (enabled && updateAvailable) {
        void applyUpdate();
      }
    },
    [applyUpdate, updateAvailable]
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let swIntervalId: number | undefined;
    let lanIntervalId: number | undefined;
    let initialLanTimer: number | undefined;

    // Never dynamically import workbox-window when running as a standalone single HTML file
    if (!isFileProtocol && !isStandaloneHtml && 'serviceWorker' in navigator) {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setUpdateAvailable(true);
          setUpdateSource('sw');
          if (autoUpdateRef.current) {
            setStatusNote('Nouvelle version détectée — mise à jour automatique en cours...');
            void updateSW(true);
          } else {
            setStatusNote('Une nouvelle version est prête à être installée.');
          }
        },
        onOfflineReady() {
          setOfflineReady(true);
        },
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;
          registrationRef.current = registration;

          swIntervalId = window.setInterval(() => {
            if (navigator.onLine) {
              void registration.update().catch(() => {});
            }
          }, 10 * 60 * 1000);
        },
      });

      updateSwFnRef.current = updateSW;
    }

    if (!isFileProtocol) {
      // Also poll ./version.json so plain HTTP LAN deployments on ZimaOS auto-update without HTTPS/SW
      initialLanTimer = window.setTimeout(() => {
        void checkLanVersion(true);
      }, 3500);

      lanIntervalId = window.setInterval(() => {
        void checkLanVersion(true);
      }, 5 * 60 * 1000);
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !isFileProtocol) {
        if (navigator.onLine && registrationRef.current) {
          void registrationRef.current.update().catch(() => {});
        }
        void checkLanVersion(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (swIntervalId) window.clearInterval(swIntervalId);
      if (lanIntervalId) window.clearInterval(lanIntervalId);
      if (initialLanTimer) window.clearTimeout(initialLanTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [checkLanVersion, isFileProtocol, isStandaloneHtml]);

  const checkForUpdates = useCallback(async () => {
    if (isFileProtocol) {
      setStatusNote(
        `Exécution en fichier HTML autonome local (build ${CURRENT_BUILD_ID}). Remplacez simplement le fichier .html pour mettre à jour.`
      );
      return;
    }

    setIsChecking(true);
    setStatusNote(null);
    let foundLanUpdate = false;
    try {
      if (!isStandaloneHtml) {
        if (registrationRef.current) {
          await registrationRef.current.update();
        } else if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            registrationRef.current = reg;
            await reg.update();
          }
        }
      }

      foundLanUpdate = await checkLanVersion(false);

      const nowLabel = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      setLastCheckedAt(nowLabel);
      if (!foundLanUpdate) {
        setStatusNote(
          updateAvailable
            ? 'Nouvelle version prête ! Cliquez pour appliquer.'
            : `Application à jour (build ${CURRENT_BUILD_ID}).`
        );
      }
    } catch {
      setStatusNote('Mode hors-ligne actif : lecture depuis le cache local.');
    } finally {
      setIsChecking(false);
    }
  }, [checkLanVersion, isFileProtocol, isStandaloneHtml, updateAvailable]);

  return {
    buildId: CURRENT_BUILD_ID,
    builtAt: CURRENT_BUILT_AT,
    isStandaloneFile: isFileProtocol || isStandaloneHtml,
    autoUpdateEnabled,
    setAutoUpdateEnabled,
    updateAvailable,
    updateSource,
    remoteBuildId,
    offlineReady,
    isChecking,
    lastCheckedAt,
    statusNote,
    checkForUpdates,
    applyUpdate,
  };
}
