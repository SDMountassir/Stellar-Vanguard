import { CheckCircle2, ChevronRight, Clock, ShieldAlert } from 'lucide-react';
import { EventChoice, NarrativeEvent, ResolvedEventOutcome } from '../game/types';
import { ResilientImage } from './ResilientImage';

interface EventModalProps {
  event: NarrativeEvent | null;
  outcome: ResolvedEventOutcome | null;
  pendingCount: number;
  credits: number;
  onSelectChoice: (choice: EventChoice) => void;
  onContinueOutcome: () => void;
  onDeferEvent: () => void;
}

const SKILL_FR: Record<string, string> = {
  command: 'Commandement',
  tactics: 'Tactique',
  science: 'Science',
  engineering: 'Ingénierie',
  diplomacy: 'Diplomatie',
};

export function EventModal({
  event,
  outcome,
  pendingCount,
  credits,
  onSelectChoice,
  onContinueOutcome,
  onDeferEvent,
}: EventModalProps) {
  if (!event && !outcome) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#2C3A57] bg-[#121826] overflow-hidden shadow-2xl my-auto">
        {event && (
          <>
            {event.image && (
              <div className="relative h-40 w-full">
                <ResilientImage
                  src={event.image}
                  alt={event.title}
                  className="w-full h-full object-cover"
                  fallbackTitle={event.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121826] via-[#121826]/40 to-transparent" />
                <button
                  type="button"
                  onClick={onDeferEvent}
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-lg border border-[#2C3A57] bg-[#0B0E17]/90 text-xs font-medium text-[#CBD5E1] hover:border-[#E5A93B] hover:text-[#F8FAFC] flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5 text-[#E5A93B]" />
                  Décider plus tard
                </button>
              </div>
            )}

            <div className="p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#E5A93B]">
                  <span>{event.subtitle}</span>
                  <div className="flex items-center gap-2 font-mono">
                    {event.stepLabel && <span>{event.stepLabel}</span>}
                    {pendingCount > 0 && (
                      <span className="text-[#94A3B8]">+{pendingCount} en attente</span>
                    )}
                    {!event.image && (
                      <button
                        type="button"
                        onClick={onDeferEvent}
                        className="text-[#CBD5E1] hover:text-[#F8FAFC] underline"
                      >
                        Décider plus tard
                      </button>
                    )}
                  </div>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{event.title}</h2>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">{event.description}</p>
              </div>

              <div className="space-y-2.5">
                {event.choices.map((choice) => {
                  const cannotAfford = Boolean(choice.costCredits && credits < choice.costCredits);
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={cannotAfford}
                      onClick={() => onSelectChoice(choice)}
                      className="w-full text-left p-4 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#E5A93B] hover:bg-[#1E2A40] disabled:opacity-45 disabled:cursor-not-allowed transition-colors space-y-1"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-semibold text-[#F8FAFC]">{choice.label}</span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#E5A93B] whitespace-nowrap shrink-0">
                          {choice.successChance === 100 ? 'Garanti' : `${choice.successChance}% Chances`}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">{choice.detail}</p>
                      {(choice.statCheck || choice.synergyTag || choice.perkTag || choice.costCredits) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#CBD5E1]">
                          {choice.statCheck && (
                            <span className="text-[#38BDF8]">
                              Test : {SKILL_FR[choice.statCheck] || choice.statCheck}
                            </span>
                          )}
                          {choice.synergyTag && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#34D399] font-medium">{choice.synergyTag}</span>
                            </>
                          )}
                          {choice.perkTag && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#E5A93B] font-medium">Atout : {choice.perkTag}</span>
                            </>
                          )}
                          {choice.costCredits && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[#F87171]">Coût : {choice.costCredits} CR</span>
                            </>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {!event && outcome && (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3">
              {outcome.succeeded ? (
                <CheckCircle2 className="w-6 h-6 text-[#34D399] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-[#F87171] shrink-0 mt-0.5" />
              )}
              <div className="space-y-1.5">
                <p
                  className={`text-xs font-semibold ${
                    outcome.succeeded ? 'text-[#34D399]' : 'text-[#F87171]'
                  }`}
                >
                  {outcome.succeeded ? 'Opération réussie' : 'Complication rencontrée'}
                </p>
                <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{outcome.title}</h2>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">{outcome.narrative}</p>
              </div>
            </div>

            {outcome.deltas.length > 0 && (
              <div className="rounded-lg border border-[#243047] bg-[#0B0E17] p-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-mono tabular-nums">
                {outcome.deltas.map((d, idx) => (
                  <span
                    key={idx}
                    className={
                      d.startsWith('-')
                        ? 'text-[#F87171]'
                        : d.startsWith('Relique') || d.startsWith('Relic')
                        ? 'text-[#E5A93B] font-semibold'
                        : 'text-[#34D399]'
                    }
                  >
                    {d}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onContinueOutcome}
              className="w-full px-4 py-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] font-semibold text-sm hover:bg-[#F0BA52] transition-colors flex items-center justify-center gap-1.5"
            >
              {outcome.nextStep
                ? 'Passer à l\u2019étape suivante'
                : pendingCount > 0
                ? `Décision suivante (${pendingCount} restante${pendingCount > 1 ? 's' : ''})`
                : 'Continuer'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
