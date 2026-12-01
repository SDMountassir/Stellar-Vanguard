import { useState } from 'react';
import { Clock, Globe2, ScrollText, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/advancedSystems';
import { formatCalendarDate } from '../game/engine';
import { formatRealPlayTime } from '../game/livingGalaxySystems';
import { getOfficerDisplayTitle } from '../game/varietySystems';
import { GameState, LogEntry, MainTab } from '../game/types';
import { GalacticCodexPanel } from './GalacticCodexPanel';

interface CareerLogViewProps {
  state: GameState;
  onNavigate: (tab: MainTab) => void;
}

const LOG_FILTERS: { id: 'all' | LogEntry['category']; label: string }[] = [
  { id: 'all', label: 'Tout' },
  { id: 'career', label: 'Carrière' },
  { id: 'combat', label: 'Combat' },
  { id: 'away', label: 'Missions & Espace' },
  { id: 'colony', label: 'Colonie' },
  { id: 'starbase', label: 'Base stellaire' },
  { id: 'shipyard', label: 'Chantier' },
];

const CATEGORY_FR: Record<LogEntry['category'], string> = {
  career: 'Carrière',
  combat: 'Combat',
  away: 'Mission extérieure',
  colony: 'Colonie',
  starbase: 'Base stellaire',
  shipyard: 'Chantier spatial',
  crew: 'Équipage',
  economy: 'Économie',
};

export function CareerLogView({ state, onNavigate }: CareerLogViewProps) {
  const [viewMode, setViewMode] = useState<'log' | 'timeline' | 'codex'>('log');
  const [filter, setFilter] = useState<'all' | LogEntry['category']>('all');
  const { officer } = state;
  const displayTitle = getOfficerDisplayTitle(officer);
  const timeline = state.timeline || [];

  const filteredLogs = filter === 'all' ? state.log : state.log.filter((l) => l.category === filter);

  return (
    <div className="space-y-5">
      {/* Clean Header & Mode Switch */}
      <div className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#94A3B8]">
            {formatCalendarDate(officer)} · {displayTitle} {officer.name} · Temps joué :{' '}
            <strong className="text-[#E5A93B]">{formatRealPlayTime(state.playTimeSeconds)}</strong>
          </p>
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mt-0.5">Journal, Frise &amp; Codex galactique</h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0F1422] border border-[#243047] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('log')}
            className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'log' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            Journal
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'timeline' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Frise ({timeline.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('codex')}
            className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'codex' ? 'bg-[#182133] text-[#34D399]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Codex ({(state.unlockedAchievements || []).length}/{ACHIEVEMENTS.length})
          </button>
        </div>
      </div>

      {viewMode === 'codex' ? (
        <GalacticCodexPanel state={state} />
      ) : viewMode === 'timeline' ? (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              Frise Chronologique de votre Odyssée
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Chaque jalon majeur de votre carrière horodaté en temps galactique et temps réel joué ({formatRealPlayTime(state.playTimeSeconds)} cumulés).
            </p>
          </div>
          {timeline.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">
              Vos jalons majeurs (colonies, base stellaire, mégaprojets, victoires, secteurs) apparaîtront ici.
            </p>
          ) : (
            <div className="space-y-3">
              {timeline.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-mono tabular-nums text-[#38BDF8]">
                      {item.calendarDate} · DS {item.stardate}
                    </p>
                    <h3 className="text-sm font-bold text-[#F8FAFC] mt-0.5">{item.title}</h3>
                    <p className="text-xs text-[#CBD5E1] mt-0.5">{item.detail}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#E5A93B] shrink-0">
                    +{formatRealPlayTime(item.playTimeSeconds)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Live Galactic Wire */}
          {state.universeFeed.length > 0 && (
            <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <Globe2 className="w-4 h-4 text-[#38BDF8]" />
                  Fil galactique en direct
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('starmap')}
                  className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
                >
                  Ouvrir la Carte
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {state.universeFeed.slice(0, 4).map((item) => (
                  <div key={item.id} className="p-2.5 rounded-lg border border-[#243047] bg-[#0F1422] space-y-0.5">
                    <p className="text-[11px] font-mono text-[#38BDF8]">
                      DS {item.stardate} · {item.quadrantName}
                    </p>
                    <p className="text-[#CBD5E1] leading-snug">{item.headline}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chronological Career Log */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Fil chronologique de carrière</h2>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047]">
                {LOG_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      filter === f.id
                        ? 'bg-[#182133] text-[#E5A93B]'
                        : 'text-[#94A3B8] hover:text-[#E6ECF5]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#243047] max-h-[520px] overflow-y-auto pr-1">
              {filteredLogs.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#94A3B8]">
                  Aucune entrée dans cette catégorie pour le moment.
                </p>
              ) : (
                filteredLogs.map((entry) => (
                  <article key={entry.id} className="py-3.5 first:pt-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span className="font-mono tabular-nums text-[#E5A93B]">DS {entry.stardate}</span>
                      <span aria-hidden="true">·</span>
                      <span>Âge {entry.age}</span>
                      <span aria-hidden="true">·</span>
                      <span>{CATEGORY_FR[entry.category] ?? entry.category}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">{entry.title}</h3>
                    <p className="text-sm text-[#CBD5E1] leading-relaxed">{entry.summary}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
