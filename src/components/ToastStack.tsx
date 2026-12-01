import { CheckCircle2, Flame, ShieldAlert, Sparkles, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone: 'gold' | 'cyan' | 'emerald' | 'coral';
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TONE_STYLES: Record<ToastItem['tone'], { border: string; title: string; icon: typeof Sparkles }> = {
  gold: {
    border: 'border-[#E5A93B]/70 bg-[#171611]',
    title: 'text-[#E5A93B]',
    icon: Sparkles,
  },
  cyan: {
    border: 'border-[#38BDF8]/70 bg-[#0F1A24]',
    title: 'text-[#38BDF8]',
    icon: Flame,
  },
  emerald: {
    border: 'border-[#34D399]/70 bg-[#0F1F1B]',
    title: 'text-[#34D399]',
    icon: CheckCircle2,
  },
  coral: {
    border: 'border-[#F87171]/70 bg-[#221417]',
    title: 'text-[#F87171]',
    icon: ShieldAlert,
  },
};

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 w-[320px] max-w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((item) => {
        const style = TONE_STYLES[item.tone];
        const Icon = style.icon;
        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto rounded-lg border px-3.5 py-2.5 shadow-xl transition-all duration-150 flex items-start gap-2.5 ${style.border}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${style.title}`} />
            <div className="flex-1 min-w-0">
              <p className={`text-xs font-bold leading-snug ${style.title}`}>{item.title}</p>
              {item.detail && (
                <p className="text-[11px] font-mono tabular-nums text-[#E6ECF5] mt-0.5 leading-snug">
                  {item.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Fermer la notification"
              className="p-0.5 text-[#94A3B8] hover:text-[#F8FAFC] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
