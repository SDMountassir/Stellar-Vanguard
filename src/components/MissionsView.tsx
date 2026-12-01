import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Crosshair,
  Dices,
  Flame,
  Fuel,
  Gamepad2,
  Layers,
  Mountain,
  RefreshCw,
  Rocket,
  ShieldAlert,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { RESOURCES } from '../game/data';
import {
  MISSION_DIFFICULTY_META,
  getComboMultiplier,
  getCriticalHitChance,
  getEffectiveMissionEnergyCost,
  getEffectiveMissionFuelCost,
  getMissionSuccessChance,
  getNextMissionTierUnlock,
  getUnlockedFeatures,
  getUnlockedMissionTiers,
} from '../game/progressionSystems';
import { MINIGAME_LABELS, getMiniGameForMission } from '../game/varietySystems';
import { GameState, MissionDifficulty, MissionDomain, PlayableMission, SkillKey } from '../game/types';

interface MissionsViewProps {
  state: GameState;
  onExecuteMission: (missionId: string) => void;
  onPlayMissionMiniGame: (mission: PlayableMission) => void;
  onLaunchSpaceCombatMission: (mission: PlayableMission) => void;
  onExecuteOperationChainStep: () => void;
  onResolveDoubleOrNothing: () => void;
  onDismissDoubleOrNothing: () => void;
  onRefreshMissions: () => void;
  onActivateOverdrive: () => void;
  onDispatchCrewMission: (contractId: string, crewId: string | null, useEscort: boolean) => void;
}

const SKILL_LABELS: Record<SkillKey, string> = {
  command: 'Commandement',
  tactics: 'Tactique',
  science: 'Science',
  engineering: 'Ingénierie',
  diplomacy: 'Diplomatie',
};

export function MissionsView({
  state,
  onExecuteMission,
  onPlayMissionMiniGame,
  onLaunchSpaceCombatMission,
  onExecuteOperationChainStep,
  onResolveDoubleOrNothing,
  onDismissDoubleOrNothing,
  onRefreshMissions,
  onActivateOverdrive,
  onDispatchCrewMission,
}: MissionsViewProps) {
  const [domainFilter, setDomainFilter] = useState<'all' | MissionDomain | 'crew_ops'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | MissionDifficulty>('all');

  const unlocked = getUnlockedFeatures(state);
  const unlockedTiers = getUnlockedMissionTiers(state.officer.level);
  const nextTierUnlock = getNextMissionTierUnlock(state.officer.level);

  // STRICT FILTERING: Hide ALL locked missions AND ALL completed/past missions!
  const playableMissions = (state.availableMissions || []).filter(
    (m) => !m.completed && state.officer.level >= m.minLevel
  );

  // Sort Flash Alert first, then by highest unlocked difficulty
  const sortedMissions = [...playableMissions].sort((a, b) => {
    if (a.isFlashAlert && !b.isFlashAlert) return -1;
    if (!a.isFlashAlert && b.isFlashAlert) return 1;
    return b.difficulty - a.difficulty;
  });

  const filteredMissions = sortedMissions.filter((m) => {
    if (domainFilter === 'space' && m.domain !== 'space') return false;
    if (domainFilter === 'ground' && m.domain !== 'ground') return false;
    if (difficultyFilter !== 'all' && m.difficulty !== difficultyFilter) return false;
    return true;
  });

  const outcome = state.lastMissionOutcome || null;
  const overdriveCharge = state.addictive.overdriveCharge || 0;
  const overdriveLeft = state.addictive.overdriveActionsLeft || 0;
  const overdriveTier = state.addictive.overdriveTier === 3 ? 3 : 2;
  const streak = state.addictive.commandStreak || 0;
  const comboMult = getComboMultiplier(streak);
  const critChance = getCriticalHitChance(state);
  const activeChain = state.addictive.activeChain || null;
  const doubleOffer = state.addictive.pendingDoubleOrNothing || null;
  const novaReady = overdriveCharge >= 100 && streak >= 5;
  const refreshCost = 120;

  return (
    <div className="space-y-5">
      {/* Header & Combo / Mode Nova x3 Strip */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Centre des Missions</h1>
            <p className="text-xs text-[#94A3B8] mt-0.5 font-mono tabular-nums">
              {playableMissions.length} contrats aléatoires actifs · Combo ×{comboMult.toFixed(2).replace('.', ',')} (Série {streak}) · Critique {critChance}%
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {overdriveLeft > 0 ? (
              <div className="px-3.5 py-2 rounded-lg border border-[#E5A93B] bg-[#241D10] text-xs font-bold text-[#E5A93B] flex items-center gap-1.5 whitespace-nowrap">
                <Zap className="w-4 h-4" />
                {overdriveTier === 3 ? `MODE NOVA ×3 (${overdriveLeft} rest.)` : `Hyper-Élan ×2 (${overdriveLeft} rest.)`}
              </div>
            ) : overdriveCharge >= 100 ? (
              <button
                type="button"
                onClick={onActivateOverdrive}
                className="px-4 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                {novaReady ? 'Activer MODE NOVA ×3 (+50 ÉN)' : 'Activer Hyper-Élan ×2 (+35 ÉN)'}
              </button>
            ) : (
              <div className="text-xs font-mono tabular-nums text-[#CBD5E1] flex items-center gap-2">
                <Flame className="w-3.5 h-3.5 text-[#E5A93B]" />
                <span>{streak >= 5 ? 'Nova ×3' : 'Hyper-Élan'} {overdriveCharge}%</span>
              </div>
            )}

            <button
              type="button"
              disabled={state.officer.credits < refreshCost}
              onClick={onRefreshMissions}
              className="px-3.5 py-2 rounded-lg border border-[#243047] bg-[#182133] text-xs font-semibold text-[#E6ECF5] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" />
              Régénérer ({refreshCost} CR)
            </button>
          </div>
        </div>

        {/* Domain Filter + ONLY Unlocked Difficulty Tiers */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#243047]">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0F1422] border border-[#243047]">
            <button
              type="button"
              onClick={() => setDomainFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                domainFilter === 'all' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Toutes
            </button>
            <button
              type="button"
              onClick={() => setDomainFilter('space')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                domainFilter === 'space' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              Missions Spatiales
            </button>
            <button
              type="button"
              onClick={() => setDomainFilter('ground')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                domainFilter === 'ground' ? 'bg-[#182133] text-[#34D399]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Mountain className="w-3.5 h-3.5" />
              Missions sur Terrain
            </button>
            {unlocked.crew && (
              <button
                type="button"
                onClick={() => setDomainFilter('crew_ops')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  domainFilter === 'crew_ops' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Équipage ({state.activeMissions.length})
              </button>
            )}
          </div>

          {domainFilter !== 'crew_ops' && unlockedTiers.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0F1422] border border-[#243047]">
              <button
                type="button"
                onClick={() => setDifficultyFilter('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  difficultyFilter === 'all' ? 'bg-[#182133] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                Tous paliers
              </button>
              {unlockedTiers.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDifficultyFilter(tier)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium whitespace-nowrap ${
                    difficultyFilter === tier
                      ? 'bg-[#182133] text-[#E5A93B]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Niv. {tier}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Last Mission Debrief + Optional Quitte ou Double Gamble */}
      {outcome && domainFilter !== 'crew_ops' && (
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            outcome.succeeded
              ? outcome.isCritical
                ? 'border-[#E5A93B]/70 bg-[#1B1810]'
                : 'border-[#34D399]/50 bg-[#10211F]'
              : 'border-[#F87171]/50 bg-[#221518]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className={`text-sm font-bold flex items-center gap-2 ${
                outcome.succeeded
                  ? outcome.isCritical
                    ? 'text-[#E5A93B]'
                    : 'text-[#34D399]'
                  : 'text-[#F87171]'
              }`}
            >
              {outcome.succeeded ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
              {outcome.isCritical
                ? 'COUP CRITIQUE ×2'
                : outcome.succeeded
                ? 'Mission réussie'
                : 'Repli tactique'}{' '}
              — {outcome.title}
            </p>
            <span className="text-xs font-mono tabular-nums text-[#CBD5E1]">
              {outcome.domain === 'space' ? 'Spatial' : 'Terrain'} · {MISSION_DIFFICULTY_META[outcome.difficulty].name}
            </span>
          </div>
          <p className="text-xs text-[#E6ECF5]">{outcome.summary}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
            <span className="text-[#E5A93B] font-semibold">+{outcome.creditsEarned.toLocaleString('fr-FR')} CR</span>
            <span className="text-[#38BDF8]">+{outcome.xpEarned} XP</span>
            <span className="text-[#CBD5E1]">+{outcome.standingEarned} Prestige</span>
            {outcome.perkPointsEarned > 0 && (
              <span className="text-[#34D399]">+{outcome.perkPointsEarned} Pt(s) d’Atout</span>
            )}
            {outcome.seasonPointsEarned && outcome.seasonPointsEarned > 0 && (
              <span className="text-[#38BDF8]">+{outcome.seasonPointsEarned} Pts Saison</span>
            )}
            {outcome.resourceEarned && (
              <span className="text-[#E6ECF5]">
                +{outcome.resourceEarned.qty} {RESOURCES[outcome.resourceEarned.id].name}
              </span>
            )}
            {outcome.crateEarned && <span className="text-[#E5A93B] font-bold">+1 Caisse !</span>}
            {outcome.shardEarned && <span className="text-[#38BDF8] font-bold">+1 Éclat Précurseur !</span>}
          </div>

          {/* Optional Double-or-Nothing Tactical Gamble */}
          {doubleOffer && (
            <div className="pt-3 border-t border-[#243047] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-[#E5A93B] flex items-center gap-1.5">
                  <Dices className="w-4 h-4" />
                  Pousser l’exploration — Quitte ou Double ({doubleOffer.successChancePct} % réussite)
                </p>
                <p className="text-[#CBD5E1]">
                  Risquez {doubleOffer.stakeCredits.toLocaleString('fr-FR')} CR de prime pour gagner{' '}
                  <strong className="text-[#34D399]">+{doubleOffer.stakeCredits.toLocaleString('fr-FR')} CR supplémentaires</strong>,{' '}
                  <strong className="text-[#E5A93B]">+{doubleOffer.bonusPerkPoints} Pt Atout</strong>
                  {doubleOffer.bonusShard ? ' et +1 Éclat Précurseur' : ''}. Votre XP reste acquise.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onDismissDoubleOrNothing}
                  className="px-3 py-1.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#CBD5E1] hover:text-[#F8FAFC] whitespace-nowrap"
                >
                  Sécuriser
                </button>
                <button
                  type="button"
                  onClick={onResolveDoubleOrNothing}
                  className="px-3.5 py-1.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors whitespace-nowrap"
                >
                  Tenter ×2
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3-STEP OPERATION CHAIN CAMPAIGN BANNER */}
      {activeChain && domainFilter !== 'crew_ops' && (
        <section className="rounded-xl border border-[#38BDF8]/60 bg-[#0F1A26] p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-mono tabular-nums text-[#38BDF8] flex items-center gap-2">
                <Layers className="w-3.5 h-3.5" />
                <span>Chaîne d’Opération liée · Étape {activeChain.step} / 3</span>
                <span aria-hidden="true">·</span>
                <span>Coffre final : +{activeChain.finalCrateCount} caisse{activeChain.finalCrateCount > 1 ? 's' : ''} &amp; +1 Éclat</span>
              </p>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                {activeChain.title} — {activeChain.stepTitle}
              </h2>
              <p className="text-xs text-[#CBD5E1]">{activeChain.stepBriefing}</p>
            </div>

            {(() => {
              const eCost = getEffectiveMissionEnergyCost(state, activeChain);
              const fCost = getEffectiveMissionFuelCost(state, activeChain);
              const ch = Math.min(98, getMissionSuccessChance(state, activeChain) + 6);
              const canStep =
                state.officer.energy >= eCost && (fCost === 0 || state.resources.deuterium >= fCost);
              return (
                <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                  <div className="text-xs font-mono tabular-nums text-[#E6ECF5] flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-[#E5A93B] font-bold">+{activeChain.rewardCredits.toLocaleString('fr-FR')} CR</span>
                    <span className="text-[#38BDF8]">+{activeChain.rewardXp} XP</span>
                    <span className="text-[#34D399]">+{activeChain.rewardPerkPoints} pt Atout</span>
                    <span>· {ch}%</span>
                  </div>
                  <button
                    type="button"
                    disabled={!canStep}
                    onClick={onExecuteOperationChainStep}
                    className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold hover:bg-[#7DD3FC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    Lancer Étape {activeChain.step}/3 (-{eCost} ÉN{fCost > 0 ? `, -${fCost} kL` : ''})
                  </button>
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* CREW AUTONOMOUS EXPEDITIONS SUB-VIEW */}
      {domainFilter === 'crew_ops' ? (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Contrats autonomes d’équipage &amp; d’escorte
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Assignez un officier de passerelle ou une corvette d’escorte sur des missions de plusieurs mois.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
              En cours : {state.activeMissions.length}
            </span>
          </div>

          {state.activeMissions.length > 0 && (
            <div className="space-y-2">
              {state.activeMissions.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-lg border border-[#38BDF8]/40 bg-[#0F1422] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#F8FAFC]">{m.title}</p>
                    <p className="text-[#94A3B8]">
                      Assigné : {m.assignedCrewName} · Risque {m.riskLevel}/5 · Prime +{m.rewardCredits.toLocaleString('fr-FR')} CR
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-[#E5A93B]">
                    {m.remainingMonths} mois restant{m.remainingMonths > 1 ? 's' : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {state.crew.length === 0 && state.escortWingmen === 0 ? (
            <p className="text-xs text-[#94A3B8] py-4">
              Recrutez au moins un membre d’équipage de passerelle (ou une corvette d’escorte) pour dépêcher des contrats autonomes.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.availableContracts.map((contract) => {
                const freeCrew = state.crew.find(
                  (c) => !state.activeMissions.some((am) => am.assignedCrewId === c.id)
                );
                const canDispatchCrew = Boolean(freeCrew);
                const canDispatchEscort = state.escortWingmen > 0;
                return (
                  <div
                    key={contract.id}
                    className="p-4 rounded-lg border border-[#243047] bg-[#0F1422] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#F8FAFC]">{contract.title}</p>
                      <span className="text-xs font-mono tabular-nums text-[#E5A93B]">
                        {contract.durationMonths} mois
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8]">{contract.summary}</p>
                    <p className="text-xs font-mono tabular-nums text-[#34D399]">
                      +{contract.rewardCredits.toLocaleString('fr-FR')} CR · +{contract.rewardXp} XP · Risque {contract.riskLevel}/5
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!canDispatchCrew}
                        onClick={() => freeCrew && onDispatchCrewMission(contract.id, freeCrew.id, false)}
                        className="px-3 py-1.5 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {freeCrew ? `Envoyer ${freeCrew.name}` : 'Équipage occupé'}
                      </button>
                      {canDispatchEscort && (
                        <button
                          type="button"
                          onClick={() => onDispatchCrewMission(contract.id, null, true)}
                          className="px-3 py-1.5 rounded-md border border-[#38BDF8] bg-[#101C2B] text-xs font-semibold text-[#38BDF8] hover:bg-[#152840] whitespace-nowrap"
                        >
                          Envoyer une escorte
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* PLAYABLE SPACE & GROUND MISSIONS GRID (ONLY ACTIVE UNLOCKED MISSIONS) */
        <div className="space-y-4">
          {filteredMissions.length === 0 ? (
            <div className="rounded-xl border border-[#243047] bg-[#121826] p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#F8FAFC]">Aucun contrat dans ce filtre pour le moment</p>
              <button
                type="button"
                onClick={() => {
                  setDomainFilter('all');
                  setDifficultyFilter('all');
                }}
                className="px-4 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52]"
              >
                Afficher toutes les missions actives
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMissions.map((mission) => {
                const diffMeta = MISSION_DIFFICULTY_META[mission.difficulty];
                const energyCost = getEffectiveMissionEnergyCost(state, mission);
                const fuelCost = getEffectiveMissionFuelCost(state, mission);
                const chance = getMissionSuccessChance(state, mission);
                const hasEnergy = state.officer.energy >= energyCost;
                const hasFuel = fuelCost === 0 || state.resources.deuterium >= fuelCost;
                const canRun = hasEnergy && hasFuel;

                return (
                  <article
                    key={mission.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                      mission.isFlashAlert
                        ? 'border-[#E5A93B]/80 bg-[#1B170F] hover:border-[#E5A93B]'
                        : 'border-[#243047] bg-[#121826] hover:border-[#3A4D6F]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Clean Unboxed Metadata Line */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className="font-semibold flex items-center gap-1.5"
                          style={{
                            color: mission.isFlashAlert
                              ? '#E5A93B'
                              : mission.domain === 'space'
                              ? '#38BDF8'
                              : '#34D399',
                          }}
                        >
                          {mission.isFlashAlert ? (
                            <Zap className="w-3.5 h-3.5" />
                          ) : mission.domain === 'space' ? (
                            <Rocket className="w-3.5 h-3.5" />
                          ) : (
                            <Mountain className="w-3.5 h-3.5" />
                          )}
                          {mission.isFlashAlert
                            ? `Alerte Flash du mois · ${mission.domain === 'space' ? 'Spatial' : 'Terrain'}`
                            : mission.domain === 'space'
                            ? 'Mission Spatiale'
                            : 'Mission sur Terrain'}
                        </span>
                        <span className="font-mono tabular-nums font-semibold" style={{ color: diffMeta.color }}>
                          {diffMeta.name}
                        </span>
                      </div>

                      <div>
                        <h2 className="font-display text-base font-bold text-[#F8FAFC]">{mission.title}</h2>
                        <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">{mission.briefing}</p>
                        {mission.modifier && (
                          <p className="text-xs font-mono text-[#E5A93B] mt-1.5">
                            Modificateur : {mission.modifier.label} ({mission.modifier.summary})
                          </p>
                        )}
                      </div>

                      {/* Stats & Deployment Cost */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#243047] text-xs font-mono tabular-nums">
                        <div>
                          <span className="text-[#94A3B8] block text-[11px]">Statut &amp; Réussite</span>
                          <span className="text-[#F8FAFC] font-semibold">
                            {SKILL_LABELS[mission.statKey]} ·{' '}
                            <span
                              className={
                                chance >= 75
                                  ? 'text-[#34D399]'
                                  : chance >= 55
                                  ? 'text-[#E5A93B]'
                                  : 'text-[#F87171]'
                              }
                            >
                              {chance}%
                            </span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[#94A3B8] block text-[11px]">Déploiement</span>
                          <span className="text-[#E6ECF5] flex items-center gap-2">
                            <span>-{energyCost} ÉN</span>
                            {fuelCost > 0 && (
                              <span className="text-[#38BDF8] flex items-center gap-0.5">
                                <Fuel className="w-3 h-3" /> -{fuelCost} kL
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#CBD5E1] pt-1">
                        <span className="text-[#E5A93B] font-semibold">
                          +{mission.rewardCredits.toLocaleString('fr-FR')} CR
                        </span>
                        <span className="text-[#38BDF8]">+{mission.rewardXp} XP</span>
                        <span className="text-[#34D399] flex items-center gap-0.5">
                          <Sparkles className="w-3 h-3" /> +{mission.rewardPerkPoints} pt Atout
                        </span>
                        {mission.rewardResource && (
                          <span>
                            +{mission.rewardResource.qty} {RESOURCES[mission.rewardResource.id].name}
                          </span>
                        )}
                        <span className="text-[#94A3B8]">
                          · Caisse {mission.crateChancePct}%
                        </span>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="pt-2 border-t border-[#243047] flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!canRun}
                        onClick={() => onExecuteMission(mission.id)}
                        className="flex-1 py-2 px-3.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        {!hasEnergy
                          ? 'Énergie insuffisante'
                          : !hasFuel
                          ? 'Carburant insuffisant'
                          : mission.isFlashAlert
                          ? 'Lancer l’Alerte Flash'
                          : 'Résolution rapide'}
                      </button>
                      <button
                        type="button"
                        disabled={!canRun}
                        onClick={() => onPlayMissionMiniGame(mission)}
                        title={MINIGAME_LABELS[getMiniGameForMission(mission)].name}
                        className="py-2 px-3 rounded-lg border border-[#38BDF8]/60 bg-[#0F1B29] text-xs font-semibold text-[#38BDF8] hover:bg-[#152840] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                        Défi (×1,5)
                      </button>
                      {mission.isCombatSpace && state.ship && (
                        <button
                          type="button"
                          disabled={!canRun}
                          onClick={() => onLaunchSpaceCombatMission(mission)}
                          className="py-2 px-3 rounded-lg border border-[#F87171]/60 bg-[#231418] text-xs font-semibold text-[#F87171] hover:bg-[#2F1A20] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          Combat tactique
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {nextTierUnlock && (
            <p className="text-xs text-[#94A3B8] font-mono tabular-nums pt-1">
              Prochain palier de difficulté : {nextTierUnlock.name} (débloqué au Niveau d’officier {nextTierUnlock.minLevel}).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
