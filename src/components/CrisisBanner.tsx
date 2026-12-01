import { AlertTriangle, Crosshair, FlaskConical, Radio, Shield, Swords } from 'lucide-react';
import { GameState } from '../game/types';

interface CrisisBannerProps {
  state: GameState;
  onRespondCrisis: (tactic: 'fleet_sortie' | 'colony_shields' | 'allied_call' | 'science_counter') => void;
  onLaunchCrisisBoss: () => void;
}

export function CrisisBanner({ state, onRespondCrisis, onLaunchCrisisBoss }: CrisisBannerProps) {
  const crisis = state.activeCrisis;
  if (!crisis) return null;

  const { officer } = state;
  const alliedCount = state.factions.filter((f) => f.treaty === 'alliance').length;
  const pactCount = state.factions.filter((f) => f.treaty === 'trade_pact').length;

  return (
    <section
      aria-label="Alerte Rouge Crise Galactique"
      className="mb-5 rounded-xl border border-[#F87171]/60 bg-[#231015] p-5 space-y-4"
    >
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#F87171]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>ALERTE ROUGE · CRISE GALACTIQUE · MENACE NIVEAU {crisis.severity}/5</span>
            <span aria-hidden="true" className="text-[#7F1D1D]">·</span>
            <span className="font-mono tabular-nums text-[#FCA5A5]">
              {crisis.monthsRemaining} {crisis.monthsRemaining === 1 ? 'mois restant' : 'mois restants'}
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
            {crisis.title}{' '}
            <span className="text-sm font-normal text-[#FCA5A5]">— Cible : {crisis.targetName}</span>
          </h2>
          <p className="text-xs text-[#E2E8F0] leading-relaxed max-w-3xl">{crisis.description}</p>
        </div>

        <div className="shrink-0 md:text-right font-mono tabular-nums">
          <p className="text-[11px] text-[#FCA5A5]">Confinement défensif</p>
          <p className="text-2xl font-bold text-[#F8FAFC]">{crisis.defenseProgress}%</p>
        </div>
      </div>

      {/* Defense Containment Progress Bar */}
      <div className="space-y-1">
        <div className="h-2 w-full rounded-full bg-[#3B1820] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#F87171] transition-all duration-300"
            style={{ width: `${Math.min(100, crisis.defenseProgress)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#FCA5A5]">
          <span>Atteignez 100% avant la fin du compte à rebours pour remporter Crédits, Réputation &amp; Relique Précurseur</span>
          <span className="font-mono tabular-nums">
            Alliés : {alliedCount} · Pactes : {pactCount}
          </span>
        </div>
      </div>

      {/* Tactical Countermeasures */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5 pt-1">
        <button
          type="button"
          disabled={officer.energy < 20}
          onClick={() => onRespondCrisis('fleet_sortie')}
          className="px-3 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          <Swords className="w-3.5 h-3.5 shrink-0" />
          Sortie de flotte (20 EN)
        </button>

        <button
          type="button"
          disabled={officer.energy < 20}
          onClick={() => onRespondCrisis('colony_shields')}
          className="px-3 py-2.5 rounded-lg border border-[#34D399]/60 bg-[#122624] text-[#34D399] text-xs font-semibold hover:bg-[#19332F] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          <Shield className="w-3.5 h-3.5 shrink-0" />
          Boucliers coloniaux (20 EN)
        </button>

        <button
          type="button"
          disabled={officer.energy < 10 || officer.credits < 450}
          onClick={() => onRespondCrisis('allied_call')}
          className="px-3 py-2.5 rounded-lg border border-[#38BDF8]/60 bg-[#102033] text-[#38BDF8] text-xs font-semibold hover:bg-[#162C46] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          <Radio className="w-3.5 h-3.5 shrink-0" />
          Appeler les alliés (10 EN · 450 CR)
        </button>

        <button
          type="button"
          disabled={officer.energy < 20}
          onClick={() => onRespondCrisis('science_counter')}
          className="px-3 py-2.5 rounded-lg border border-[#A78BFA]/60 bg-[#1B1530] text-[#C4B5FD] text-xs font-semibold hover:bg-[#241C40] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          Contre-mesure scientifique (20 EN)
        </button>

        <button
          type="button"
          disabled={officer.energy < 25}
          onClick={onLaunchCrisisBoss}
          className="px-3 py-2.5 rounded-lg bg-[#F87171] text-[#0B0E17] text-xs font-bold hover:bg-[#FCA5A5] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          Assaut Boss Final (25 EN)
        </button>
      </div>
    </section>
  );
}
