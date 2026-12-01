import { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Stellar Vanguard render error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetSave = () => {
    try {
      localStorage.removeItem('starfleet_chronicle_save_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0E17] text-[#E6ECF5] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-xl border border-[#243047] bg-[#121826] p-6 space-y-4 text-center shadow-2xl">
            <h1 className="font-display text-lg font-bold text-[#F8FAFC]">
              Alerte Rouge · Anomalie d&apos;affichage
            </h1>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Une erreur inattendue a interrompu la console tactique. Rechargez la passerelle ou réinitialisez la sauvegarde locale si le problème persiste.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors"
              >
                Recharger la console
              </button>
              <button
                type="button"
                onClick={this.handleResetSave}
                className="px-4 py-2 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#CBD5E1] hover:border-[#F87171]/60 hover:text-[#F87171] transition-colors"
              >
                Réinitialiser la sauvegarde
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
