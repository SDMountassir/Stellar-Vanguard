import { Award, CheckCircle2, Globe2, Lock, Sparkles, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, TECH_TREE } from '../game/advancedSystems';
import { BIOME_LABELS, PRECURSOR_ARTIFACTS, SPECIES_OPTIONS } from '../game/data';
import { GameState } from '../game/types';

interface GalacticCodexPanelProps {
  state: GameState;
}

export function GalacticCodexPanel({ state }: GalacticCodexPanelProps) {
  const unlockedSet = new Set(state.unlockedAchievements || []);
  const discoveredPlanets = state.nodes.filter((n) => n.planet && n.fogState !== 'uncharted');
  const totalPlanets = state.nodes.filter((n) => n.planet).length;
  const totalUnlocked = unlockedSet.size;
  const completionPct = Math.round(
    ((totalUnlocked + discoveredPlanets.length + state.discoveredArtifacts.length + (state.researchedTechs?.length || 0)) /
      (ACHIEVEMENTS.length + totalPlanets + PRECURSOR_ARTIFACTS.length + TECH_TREE.length)) *
      100
  );

  return (
    <div className="space-y-6">
      {/* Codex Overview Header */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#E5A93B]" />
              Codex galactique &amp; Trophées de dynastie
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Chaque trophée débloqué renforce durablement la Maison {state.officer.lineageName} à travers toutes les générations.
            </p>
          </div>
          <div className="font-mono tabular-nums text-right shrink-0">
            <p className="text-[11px] text-[#94A3B8]">Progression galactique</p>
            <p className="text-xl font-bold text-[#34D399]">{completionPct}%</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
            <p className="text-[#94A3B8]">Trophées dynastiques</p>
            <p className="text-base font-bold text-[#E5A93B] mt-0.5">
              {totalUnlocked}/{ACHIEVEMENTS.length}
            </p>
          </div>
          <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
            <p className="text-[#94A3B8]">Mondes reconnus</p>
            <p className="text-base font-bold text-[#34D399] mt-0.5">
              {discoveredPlanets.length}/{totalPlanets}
            </p>
          </div>
          <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
            <p className="text-[#94A3B8]">Reliques Précurseurs</p>
            <p className="text-base font-bold text-[#A78BFA] mt-0.5">
              {state.discoveredArtifacts.length}/{PRECURSOR_ARTIFACTS.length}
            </p>
          </div>
          <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
            <p className="text-[#94A3B8]">Technologies</p>
            <p className="text-base font-bold text-[#38BDF8] mt-0.5">
              {(state.researchedTechs || []).length}/{TECH_TREE.length}
            </p>
          </div>
        </div>
      </section>

      {/* Dynasty Achievements Grid */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[#E5A93B]" />
          Trophées de carrière &amp; de dynastie
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const done = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-lg border flex items-start gap-3 ${
                  done
                    ? 'border-[#34D399]/50 bg-[#122422]'
                    : 'border-[#243047] bg-[#0F1422] opacity-75'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                ) : (
                  <Lock className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-[#F8FAFC]">{ach.title}</p>
                  <p className="text-[11px] text-[#94A3B8]">{ach.description}</p>
                  <p className="text-[11px] font-semibold text-[#E5A93B]">
                    Bonus dynastique : {ach.dynastyBonusLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Surveyed Worlds & Precursor Relics Encyclopedia */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <Globe2 className="w-4 h-4 text-[#34D399]" />
            Mondes catalogués ({discoveredPlanets.length}/{totalPlanets})
          </h3>
          <div className="divide-y divide-[#243047] max-h-72 overflow-y-auto pr-1">
            {discoveredPlanets.map((node) => (
              <div key={node.id} className="py-2.5 text-xs space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F8FAFC]">{node.name}</span>
                  <span className={node.planet?.claimed ? 'text-[#34D399] font-semibold' : 'text-[#94A3B8]'}>
                    {node.planet?.claimed ? 'Colonisée' : 'Reconnue'}
                  </span>
                </div>
                {node.planet && (
                  <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                    {BIOME_LABELS[node.planet.biome].name} · Sol {node.planet.fertility}% · Minerais{' '}
                    {node.planet.minerals}%
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#A78BFA]" />
            Artéfacts Précurseurs &amp; Espèces connues
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 text-xs">
            {PRECURSOR_ARTIFACTS.map((art) => {
              const found = state.discoveredArtifacts.includes(art.id);
              return (
                <div
                  key={art.id}
                  className={`p-2.5 rounded-lg border ${
                    found ? 'border-[#A78BFA]/50 bg-[#1B162E]' : 'border-[#243047] bg-[#0F1422] opacity-60'
                  }`}
                >
                  <p className="font-semibold text-[#F8FAFC]">{found ? art.name : 'Relique Précurseur inconnue'}</p>
                  <p className="text-[11px] text-[#94A3B8]">
                    {found ? art.effectText : 'À récupérer via les anomalies, cuirassés boss, crises ou enchères du marché noir.'}
                  </p>
                </div>
              );
            })}
            <div className="pt-2 border-t border-[#243047] space-y-1.5">
              <p className="text-[11px] font-semibold text-[#38BDF8]">Espèces spatiales connues</p>
              {SPECIES_OPTIONS.map((sp) => (
                <p key={sp.id} className="text-[11px] text-[#CBD5E1]">
                  <strong className="text-[#F8FAFC]">{sp.name}</strong> ({sp.origin}) — {sp.bonusText}
                </p>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
