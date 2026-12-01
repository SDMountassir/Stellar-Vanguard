import { useState } from 'react';
import { CheckCircle2, Download, Loader2, RefreshCw, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { PWAUpdateState } from '../hooks/usePWAUpdate';

interface PWAInstallButtonProps {
  pwaUpdate?: PWAUpdateState;
}

export function PWAInstallButton({ pwaUpdate }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = () => {
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
          pwaUpdate?.updateAvailable
            ? 'border-[#E5A93B] bg-[#241D10] text-[#E5A93B] hover:bg-[#312614]'
            : 'border-[#38BDF8]/50 bg-[#121826] text-[#38BDF8] hover:border-[#38BDF8] hover:bg-[#162236]'
        }`}
      >
        {pwaUpdate?.updateAvailable ? (
          <RefreshCw className="w-3.5 h-3.5" />
        ) : isInstallable && !isInstalled ? (
          <Download className="w-3.5 h-3.5" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        )}
        <span>
          {pwaUpdate?.updateAvailable
            ? 'Mise à jour prête'
            : isInstalled
            ? 'Mises à jour'
            : isInstallable
            ? 'App & MàJ auto'
            : 'App & MàJ auto'}
        </span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070D]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                  Application &amp; Mises à jour automatiques
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Plus besoin de retélécharger le document à chaque mise à jour.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fermer le panneau de mise à jour"
                className="p-1.5 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Auto-Update Control Panel */}
            {pwaUpdate && (
              <div className="p-3.5 rounded-xl border border-[#243047] bg-[#0F1422] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">Mise à jour automatique PWA</p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Détecte et applique automatiquement les nouvelles versions sans retélécharger de fichier.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={pwaUpdate.autoUpdateEnabled}
                    onClick={() => pwaUpdate.setAutoUpdateEnabled(!pwaUpdate.autoUpdateEnabled)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                      pwaUpdate.autoUpdateEnabled
                        ? 'bg-[#34D399] text-[#0B0E17]'
                        : 'border border-[#243047] bg-[#121826] text-[#94A3B8]'
                    }`}
                  >
                    {pwaUpdate.autoUpdateEnabled ? 'Activée' : 'Manuelle'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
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
                    Vérifier les mises à jour
                  </button>

                  {pwaUpdate.updateAvailable && (
                    <button
                      type="button"
                      onClick={() => void pwaUpdate.applyUpdate()}
                      className="py-2 px-3.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors whitespace-nowrap"
                    >
                      Installer maintenant
                    </button>
                  )}
                </div>

                {(pwaUpdate.statusNote || pwaUpdate.lastCheckedAt) && (
                  <p className="text-[11px] text-[#34D399] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {pwaUpdate.statusNote || 'Application à jour.'}
                      {pwaUpdate.lastCheckedAt ? ` (Vérifié à ${pwaUpdate.lastCheckedAt})` : ''}
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Native PWA Install Action */}
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={async () => {
                  await install();
                  setShowGuide(false);
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold hover:bg-[#7DD3FC] transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Installer l’application sur cet appareil (Mises à jour auto)
              </button>
            )}

            {isIOS ? (
              <div className="p-3 rounded-lg border border-[#243047] bg-[#0F1422] space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed">
                <p className="font-semibold text-[#F8FAFC]">Installer sur iPhone / iPad</p>
                <p>1. Ouvrez ce lien dans <strong>Safari</strong>.</p>
                <p>2. Appuyez sur <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.</p>
                <p>3. Toutes les mises à jour s’appliqueront automatiquement à l’ouverture.</p>
              </div>
            ) : !isInstalled ? (
              <div className="p-3 rounded-lg border border-[#243047] bg-[#0F1422] space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed">
                <p className="font-semibold text-[#34D399]">Installation Android / PC (Mises à jour auto)</p>
                <p>
                  Ouvrez l’application dans <strong>Chrome</strong> ou <strong>Edge</strong> et cliquez sur{' '}
                  <strong>Installer</strong> (ou menu <strong>⋮ → Installer l’application</strong>). Vos sauvegardes restent intactes et le jeu se met à jour tout seul.
                </p>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function UpdateReadyBanner({ pwaUpdate }: { pwaUpdate: PWAUpdateState }) {
  if (!pwaUpdate.updateAvailable || pwaUpdate.autoUpdateEnabled) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-6 left-4 z-40 flex items-center gap-3 rounded-lg border border-[#E5A93B]/70 bg-[#1B1810] px-3.5 py-2 text-xs text-[#F8FAFC] shadow-xl"
    >
      <RefreshCw className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" />
      <span className="font-medium">Nouvelle version disponible</span>
      <button
        type="button"
        onClick={() => void pwaUpdate.applyUpdate()}
        className="px-2.5 py-1 rounded-md bg-[#E5A93B] text-[#0B0E17] font-bold hover:bg-[#F0BA52] whitespace-nowrap"
      >
        Mettre à jour
      </button>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-32 left-4 z-40 flex items-center gap-2 rounded-lg border border-[#E5A93B]/60 bg-[#1B1810] px-3 py-2 text-xs font-semibold text-[#E5A93B] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode hors-ligne · Jeu depuis le cache local</span>
    </div>
  );
}
