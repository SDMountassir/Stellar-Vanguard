import { useState } from 'react';
import {
  Award,
  Baby,
  Briefcase,
  Clock,
  Crown,
  Gift,
  GraduationCap,
  Heart,
  HeartHandshake,
  Rocket,
  Send,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { RANKS, RESOURCES, SHIP_BLUEPRINTS, STATION_LABELS } from '../game/data';
import { getActiveSynergies } from '../game/events';
import { getCrewDuoSynergies } from '../game/livingGalaxySystems';
import {
  CREW_SPECIALIZATIONS,
  getCrewEvolutionBonuses,
  getCrewEvolutionTier,
  getEffectiveRankIndex,
  hydrateCrewMember,
} from '../game/varietySystems';
import { BridgeCrewMember, GameState, MainTab, RelationshipKind } from '../game/types';

interface CrewViewProps {
  state: GameState;
  onRecruitCrew: (candidate: BridgeCrewMember) => void;
  onCrewInteraction: (crewId: string, action: 'train' | 'praise' | 'leave' | 'dismiss') => void;
  onChooseCrewSpec: (crewId: string, specId: string) => void;
  onInteractBond: (
    bondId: string,
    action: 'socialize' | 'gift' | 'flirt' | 'propose' | 'have_child' | 'mentor'
  ) => void;
  onBefriendPerson: (person: {
    name: string;
    species: string;
    roleTitle: string;
    source: 'crew' | 'colonist' | 'fleet';
  }) => void;
  onContinueAsHeir: (childId: string) => void;
  onDispatchMission: (contractId: string, crewId: string | null, useEscort: boolean) => void;
  onNavigate: (tab: MainTab) => void;
}

const RELATION_LABEL: Record<RelationshipKind, { text: string; color: string }> = {
  friend: { text: 'Ami(e)', color: 'text-[#38BDF8]' },
  rival: { text: 'Rival(e)', color: 'text-[#F87171]' },
  romance: { text: 'Romance', color: 'text-[#F472B6]' },
  spouse: { text: 'Conjoint(e)', color: 'text-[#E5A93B]' },
  child: { text: 'Héritier dynastique', color: 'text-[#34D399]' },
};

export function CrewView({
  state,
  onRecruitCrew,
  onCrewInteraction,
  onChooseCrewSpec,
  onInteractBond,
  onBefriendPerson,
  onContinueAsHeir,
  onDispatchMission,
  onNavigate,
}: CrewViewProps) {
  const [subTab, setSubTab] = useState<'bridge' | 'dynasty' | 'expeditions'>('bridge');
  const [selectedAssignments, setSelectedAssignments] = useState<Record<string, string>>({});

  const { officer, ship, crew, crewCandidates, relationships, activeMissions, availableContracts } =
    state;
  const effRankIdx = getEffectiveRankIndex(officer);
  const rankCap = RANKS[effRankIdx].maxCrew;
  const shipCap = ship ? SHIP_BLUEPRINTS[ship.classId].crewSlots : 0;
  const effectiveCap = ship ? Math.min(5, Math.max(shipCap, Math.min(shipCap, rankCap))) : 0;
  const synergies = getActiveSynergies(crew);
  const duoSynergies = getCrewDuoSynergies(crew);
  const crewBonuses = getCrewEvolutionBonuses(crew);

  const hasSpouse = relationships.some((r) => r.relation === 'spouse');
  const deployedCrewIds = new Set(
    activeMissions.map((m) => m.assignedCrewId).filter((id): id is string => Boolean(id))
  );
  const activeEscortsUsed = activeMissions.filter((m) => m.useEscort).length;
  const availableEscorts = Math.max(0, state.escortWingmen - activeEscortsUsed);
  const idleCrew = crew.filter((c) => !deployedCrewIds.has(c.id));

  return (
    <div className="space-y-6">
      {/* En-tête & sélecteur 3 modes */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-[#F8FAFC]">
              Équipage, Dynastie personnelle &amp; Expéditions autonomes
            </h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Dirigez votre équipage de passerelle, tissez des liens et formez vos héritiers générationnels, ou déployez votre personnel sur des contrats galactiques.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setSubTab('bridge')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                subTab === 'bridge' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Passerelle ({crew.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('dynasty')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                subTab === 'dynasty' ? 'bg-[#182133] text-[#F472B6]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Relations &amp; Dynastie ({relationships.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('expeditions')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                subTab === 'expeditions' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Expéditions ({activeMissions.length} en cours)
            </button>
          </div>
        </div>
      </section>

      {/* SOUS-ONGLET 1 : ÉQUIPAGE DE PASSERELLE & RECRUTEMENT */}
      {subTab === 'bridge' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#E5A93B]" />
                Équipage actif sur la passerelle
              </h2>
              <span className="font-mono tabular-nums text-xs font-semibold text-[#E5A93B]">
                {crew.length} / {effectiveCap} postes
              </span>
            </div>

            {!ship && (
              <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#CBD5E1]">
                  Vous devez posséder votre propre vaisseau avant de recruter un équipage de passerelle dédié. Construisez ou achetez une navette Runabout au Chantier spatial !
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('shipyard')}
                  className="px-3.5 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] whitespace-nowrap shrink-0"
                >
                  Ouvrir le Chantier
                </button>
              </div>
            )}

            {/* Synergies actives */}
            <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
                Synergies de passerelle &amp; Duos de Vétérans (Niv. 3+)
              </p>
              {synergies.length === 0 && duoSynergies.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Associez Tactique + Ingénierie (Niv. 3+) pour <strong>Protocole Phaseur-Réacteur (+14 % combat)</strong>, Science + Médical pour{' '}
                  <strong>Cellule Exo-Biologique (+16 % XP)</strong>, ou Second + Tactique pour{' '}
                  <strong>Commandement Synchronisé (+15 % CR)</strong>.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {duoSynergies.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {duoSynergies.map((duo) => (
                        <div
                          key={duo.id}
                          className="rounded-md border border-[#38BDF8]/35 bg-[#101C2D] px-3 py-2 text-xs"
                        >
                          <p className="font-bold text-[#38BDF8]">
                            {duo.name} <span className="font-normal text-[#94A3B8]">· {duo.stationsLabel}</span>
                          </p>
                          <p className="text-[11px] text-[#34D399] font-medium mt-0.5">{duo.bonusText}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {synergies.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#34D399]">
                      {synergies.map((syn) => (
                        <span key={syn}>● {syn}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bonus cumulés d’évolution de l’équipage */}
            {crew.length > 0 && (
              <div className="rounded-lg border border-[#38BDF8]/40 bg-[#0E1A28] p-3.5 space-y-1.5">
                <p className="text-xs font-semibold text-[#38BDF8]">
                  Bonus cumulés de votre équipage évolué (XP via missions, donjons, combats &amp; mois)
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#E6ECF5]">
                  <span className="text-[#E5A93B]">+{crewBonuses.missionCreditsPct}% CR missions</span>
                  <span className="text-[#34D399]">+{crewBonuses.missionSuccessBonus}% succès</span>
                  <span className="text-[#38BDF8]">+{crewBonuses.xpBonusPct}% XP</span>
                  {crewBonuses.combatDamagePct > 0 && (
                    <span className="text-[#F87171]">+{crewBonuses.combatDamagePct}% dégâts</span>
                  )}
                  {crewBonuses.shieldBonusPct > 0 && (
                    <span className="text-[#38BDF8]">+{crewBonuses.shieldBonusPct}% boucliers</span>
                  )}
                  {crewBonuses.fuelDiscountPct > 0 && (
                    <span className="text-[#34D399]">-{crewBonuses.fuelDiscountPct}% carburant</span>
                  )}
                  {crewBonuses.dungeonOxygenBonus > 0 && (
                    <span className="text-[#38BDF8]">+{crewBonuses.dungeonOxygenBonus} O2 donjon</span>
                  )}
                  {crewBonuses.energyPerMonth > 0 && (
                    <span className="text-[#E5A93B]">+{crewBonuses.energyPerMonth} ÉN/mois</span>
                  )}
                </div>
              </div>
            )}

            {crew.length === 0 ? (
              <p className="text-sm text-[#94A3B8] py-4">
                Aucun officier de passerelle assigné pour le moment. Recrutez des candidats sur le tableau de la base spatiale ci-dessous dès que vous commandez un navire.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {crew.map((rawMember) => {
                  const member = hydrateCrewMember(rawMember);
                  const isDeployed = deployedCrewIds.has(member.id);
                  const alreadyBonded = relationships.some((r) => r.name === member.name);
                  const xpCur = member.xp ?? 0;
                  const xpMax = member.nextLevelXp ?? 150;
                  const xpPct = Math.min(100, Math.round((xpCur / Math.max(1, xpMax)) * 100));
                  const tierTitle = getCrewEvolutionTier(member.level);
                  const stationSpecs = CREW_SPECIALIZATIONS[member.station] || [];
                  const tier1Specs = stationSpecs.filter((s) => s.tier === 1);
                  const tier2Specs = stationSpecs.filter((s) => s.tier === 2);
                  const chosenTier1 = tier1Specs.find((s) => s.id === member.specialization);
                  const chosenTier2 = tier2Specs.find((s) => s.id === member.masterySpecialization);

                  return (
                    <div
                      key={member.id}
                      className="p-4 rounded-xl border border-[#243047] bg-[#182133] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-[#E5A93B]">
                            {STATION_LABELS[member.station]} · Niv. {member.level} · {tierTitle}
                            {isDeployed ? ' · En expédition' : ''}
                          </p>
                          <h3 className="text-base font-bold text-[#F8FAFC]">
                            {member.name}
                            {member.isFormerNemesis && (
                              <span className="ml-2 text-[11px] font-mono text-[#F87171]">Ex-Némésis</span>
                            )}
                          </h3>
                          <p className="text-xs text-[#94A3B8]">
                            {member.species} · Trait : {member.trait} · {member.missionsServed ?? 0} mission(s)
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-xs text-[#94A3B8]">
                          {member.salary} CR/mois
                        </span>
                      </div>

                      {/* Barre d’XP d’équipage */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span className="text-[#94A3B8]">Progression XP</span>
                          <span className="text-[#38BDF8]">
                            {xpCur} / {xpMax} XP
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#0B0E17] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#38BDF8] transition-all"
                            style={{ width: `${xpPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-1 border-t border-[#243047]">
                        <div>
                          <span className="text-[#94A3B8]">Compét. </span>
                          <strong className="text-[#F8FAFC]">{member.skill}</strong>
                        </div>
                        <div>
                          <span className="text-[#94A3B8]">Moral </span>
                          <strong className="text-[#38BDF8]">{member.morale}%</strong>
                        </div>
                        <div>
                          <span className="text-[#94A3B8]">Loyauté </span>
                          <strong className="text-[#34D399]">{member.loyalty}%</strong>
                        </div>
                      </div>

                      {/* Spécialisations Niv. 3 & Maîtrise Niv. 6 */}
                      <div className="pt-2 border-t border-[#243047] space-y-2">
                        {chosenTier1 ? (
                          <p className="text-[11px] text-[#34D399]">
                            <strong>Spéc. Niv. 3 :</strong> {chosenTier1.label} ({chosenTier1.bonusText})
                          </p>
                        ) : member.level >= 3 ? (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-[#E5A93B]">
                              Choisir une Spécialisation permanente (Niv. 3 débloqué) :
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {tier1Specs.map((spec) => (
                                <button
                                  key={spec.id}
                                  type="button"
                                  onClick={() => onChooseCrewSpec(member.id, spec.id)}
                                  className="text-left p-2 rounded-md border border-[#E5A93B]/60 bg-[#1B1810] hover:bg-[#262114] transition-colors"
                                >
                                  <p className="text-[11px] font-bold text-[#E5A93B]">{spec.label}</p>
                                  <p className="text-[10px] text-[#CBD5E1]">{spec.bonusText}</p>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#64748B]">
                            Spécialisation débloquée au Niveau 3 (encore {3 - member.level} niv.)
                          </p>
                        )}

                        {chosenTier2 ? (
                          <p className="text-[11px] text-[#38BDF8]">
                            <strong>Maîtrise Niv. 6 :</strong> {chosenTier2.label} ({chosenTier2.bonusText})
                          </p>
                        ) : member.level >= 6 ? (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-[#38BDF8]">
                              Choisir une Maîtrise Suprême (Niv. 6 débloqué) :
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {tier2Specs.map((spec) => (
                                <button
                                  key={spec.id}
                                  type="button"
                                  onClick={() => onChooseCrewSpec(member.id, spec.id)}
                                  className="text-left p-2 rounded-md border border-[#38BDF8]/60 bg-[#101C2B] hover:bg-[#172A40] transition-colors"
                                >
                                  <p className="text-[11px] font-bold text-[#38BDF8]">{spec.label}</p>
                                  <p className="text-[10px] text-[#CBD5E1]">{spec.bonusText}</p>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : member.level >= 3 ? (
                          <p className="text-[11px] text-[#64748B]">
                            Maîtrise Suprême débloquée au Niveau 6 (encore {6 - member.level} niv.)
                          </p>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={officer.credits < 260}
                          onClick={() => onCrewInteraction(member.id, 'train')}
                          className="py-1.5 px-2 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#E5A93B] hover:border-[#E5A93B] disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <GraduationCap className="w-3 h-3" />
                          Former
                        </button>
                        <button
                          type="button"
                          disabled={officer.energy < 10}
                          onClick={() => onCrewInteraction(member.id, 'praise')}
                          className="py-1.5 px-2 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#34D399] hover:border-[#34D399] disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <Award className="w-3 h-3" />
                          Féliciter
                        </button>
                        <button
                          type="button"
                          disabled={officer.credits < 180}
                          onClick={() => onCrewInteraction(member.id, 'leave')}
                          className="py-1.5 px-2 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#38BDF8] hover:border-[#38BDF8] disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <HeartHandshake className="w-3 h-3" />
                          Perm.
                        </button>
                        <button
                          type="button"
                          disabled={alreadyBonded}
                          onClick={() =>
                            onBefriendPerson({
                              name: member.name,
                              species: member.species,
                              roleTitle: STATION_LABELS[member.station],
                              source: 'crew',
                            })
                          }
                          className="py-1.5 px-2 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#F472B6] hover:border-[#F472B6] disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <Heart className="w-3 h-3" />
                          {alreadyBonded ? 'Lié(e)' : 'Lier amitié'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeployed}
                          onClick={() => onCrewInteraction(member.id, 'dismiss')}
                          className="py-1.5 px-2 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#F87171] hover:border-[#F87171] disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <UserMinus className="w-3 h-3" />
                          Renvoyer
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Tableau de recrutement */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#38BDF8]" />
                Tableau de recrutement des officiers
              </h2>
              <span className="text-xs text-[#94A3B8]">Renouvelé chaque mois</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {crewCandidates.map((cand) => {
                const signFee = cand.salary * 2;
                const stationTaken = crew.some((c) => c.station === cand.station);
                const atCap = crew.length >= effectiveCap;
                const disabled = !ship || stationTaken || atCap || officer.credits < signFee;

                return (
                  <div
                    key={cand.id}
                    className="p-4 rounded-lg border border-[#243047] bg-[#182133] flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-[#38BDF8]">
                        {STATION_LABELS[cand.station]} · Niveau {cand.level}
                      </p>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">{cand.name}</h3>
                      <p className="text-xs text-[#94A3B8]">
                        {cand.species} · Compét. <strong className="font-mono text-[#E6ECF5]">{cand.skill}</strong> ·{' '}
                        {cand.trait} · {cand.salary} CR/mois
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onRecruitCrew(cand)}
                      className="px-3.5 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                    >
                      {!ship
                        ? 'Vaisseau requis'
                        : stationTaken
                        ? 'Poste occupé'
                        : atCap
                        ? 'Équipage complet'
                        : `Recruter (${signFee} CR)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SOUS-ONGLET 2 : RELATIONS, MARIAGE & DYNASTIE GÉNÉRATIONNELLE */}
      {subTab === 'dynasty' && (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#243047] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#E5A93B] flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                Maison {officer.lineageName} · Génération {officer.generation}
              </p>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC] mt-0.5">
                Liens personnels, Romance &amp; Héritiers
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Liez-vous d’amitié avec votre équipage ou vos colons, tombez amoureux, mariez-vous, élevez vos héritiers et transmettez le commandement à la Génération {officer.generation + 1} en conservant votre vaisseau, vos colonies, vos factions et 75 % de votre fortune.
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#CBD5E1] shrink-0">
              {relationships.filter((r) => r.relation === 'child').length} héritier(s) prêt(s)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {relationships.map((bond) => {
              const relMeta = RELATION_LABEL[bond.relation];
              return (
                <div
                  key={bond.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3.5 ${
                    bond.relation === 'child'
                      ? 'border-[#34D399]/50 bg-[#112221]'
                      : bond.relation === 'spouse'
                      ? 'border-[#E5A93B]/60 bg-[#1D1A12]'
                      : 'border-[#243047] bg-[#182133]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-xs font-semibold ${relMeta.color}`}>
                          {relMeta.text} · {bond.age} ans
                        </p>
                        <h3 className="font-display text-base font-bold text-[#F8FAFC]">{bond.name}</h3>
                        <p className="text-xs text-[#94A3B8]">
                          {bond.species} · {bond.roleTitle}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#F8FAFC]">
                        {bond.affinity} % d’affinité
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-[#0B0E17] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${bond.affinity}%`,
                          backgroundColor:
                            bond.relation === 'child'
                              ? '#34D399'
                              : bond.relation === 'spouse'
                              ? '#E5A93B'
                              : bond.relation === 'romance'
                              ? '#F472B6'
                              : '#38BDF8',
                        }}
                      />
                    </div>
                  </div>

                  {/* Actions relationnelles contextuelles */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={officer.energy < 10}
                      onClick={() => onInteractBond(bond.id, 'socialize')}
                      className="flex-1 min-w-[110px] py-1.5 px-2.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8] disabled:opacity-40"
                    >
                      Passer du temps (10 EN)
                    </button>
                    <button
                      type="button"
                      disabled={officer.credits < 220}
                      onClick={() => onInteractBond(bond.id, 'gift')}
                      className="flex-1 min-w-[110px] py-1.5 px-2.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#E5A93B] hover:border-[#E5A93B] disabled:opacity-40 flex items-center justify-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Offrir un cadeau (220 CR)
                    </button>

                    {(bond.relation === 'friend' || bond.relation === 'rival') && (
                      <button
                        type="button"
                        disabled={officer.energy < 12}
                        onClick={() => onInteractBond(bond.id, 'flirt')}
                        className="w-full py-1.5 px-2.5 rounded-lg border border-[#F472B6]/50 bg-[#241422] text-xs font-semibold text-[#F472B6] hover:bg-[#2E192B] disabled:opacity-40 flex items-center justify-center gap-1.5"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        Flirter / Entamer une romance (12 EN)
                      </button>
                    )}

                    {bond.relation === 'romance' && !hasSpouse && (
                      <button
                        type="button"
                        disabled={bond.affinity < 75 || officer.credits < 650}
                        onClick={() => onInteractBond(bond.id, 'propose')}
                        className="w-full py-2 px-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40"
                      >
                        {bond.affinity < 75
                          ? 'Demander en mariage (Requiert 75 % d’affinité · 650 CR)'
                          : 'Demander en mariage (650 CR)'}
                      </button>
                    )}

                    {bond.relation === 'spouse' && (
                      <button
                        type="button"
                        disabled={officer.credits < 400}
                        onClick={() => onInteractBond(bond.id, 'have_child')}
                        className="w-full py-2 px-3 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-semibold hover:bg-[#4ADE80] disabled:opacity-40 flex items-center justify-center gap-1.5"
                      >
                        <Baby className="w-4 h-4" />
                        Accueillir un héritier dynastique (400 CR)
                      </button>
                    )}

                    {bond.relation === 'child' && (
                      <>
                        <button
                          type="button"
                          disabled={officer.energy < 15}
                          onClick={() => onInteractBond(bond.id, 'mentor')}
                          className="flex-1 py-2 px-3 rounded-lg border border-[#34D399]/60 bg-[#0F1422] text-xs font-semibold text-[#34D399] hover:bg-[#132624] disabled:opacity-40"
                        >
                          Encadrer l’héritier (15 EN)
                        </button>
                        <button
                          type="button"
                          onClick={() => onContinueAsHeir(bond.id)}
                          className="w-full py-2 px-3 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] flex items-center justify-center gap-1.5"
                        >
                          <Crown className="w-4 h-4" />
                          Passer le commandement &amp; jouer l’héritier Gén. {officer.generation + 1}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SOUS-ONGLET 3 : EXPÉDITIONS AUTONOMES & CONTRATS GALACTIQUES */}
      {subTab === 'expeditions' && (
        <div className="space-y-6">
          {/* Expéditions en vol */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Rocket className="w-4 h-4 text-[#38BDF8]" />
                Expéditions en cours ({activeMissions.length})
              </h2>
              <span className="text-xs text-[#94A3B8]">
                Équipage libre : <strong className="font-mono text-[#F8FAFC]">{idleCrew.length}</strong> · Escortes libres :{' '}
                <strong className="font-mono text-[#E5A93B]">{availableEscorts}</strong>
              </span>
            </div>

            {activeMissions.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-2">
                Aucune expédition déployée actuellement. Envoyez un officier de passerelle, une escorte d’amiral ou un détachement contractuel sur l’un des contrats ci-dessous.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeMissions.map((m) => {
                  const pct = Math.max(
                    15,
                    Math.round(((m.durationMonths - m.remainingMonths) / m.durationMonths) * 100)
                  );
                  return (
                    <div
                      key={m.id}
                      className="p-4 rounded-xl border border-[#38BDF8]/40 bg-[#131F30] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#38BDF8]">
                            Assigné : {m.assignedCrewName}
                          </p>
                          <h3 className="text-sm font-bold text-[#F8FAFC]">{m.title}</h3>
                        </div>
                        <span className="font-mono tabular-nums text-xs text-[#E5A93B] flex items-center gap-1 shrink-0">
                          <Clock className="w-3.5 h-3.5" />
                          {m.remainingMonths} mois rest.
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#0B0E17] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#38BDF8]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-[#34D399]">
                        Prime est. : +{m.rewardCredits.toLocaleString('fr-FR')} CR · +{m.rewardXp} XP
                        {m.rewardResource
                          ? ` · +${m.rewardResource.qty} ${RESOURCES[m.rewardResource.id].name}`
                          : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Contrats galactiques disponibles */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-[#E5A93B]" />
                Contrats galactiques disponibles ({availableContracts.length})
              </h2>
              <span className="text-xs text-[#94A3B8]">Tableau actualisé chaque mois</span>
            </div>

            {availableContracts.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-3">
                Tous les contrats de ce mois-ci ont été attribués ! Avancez d’un mois pour recevoir de nouvelles missions de secteur.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableContracts.map((contract) => {
                  const defaultVal =
                    idleCrew[0]?.id
                      ? `crew:${idleCrew[0].id}`
                      : availableEscorts > 0
                      ? 'escort'
                      : 'detachment';
                  const currentChoice = selectedAssignments[contract.id] || defaultVal;

                  const isCrewStillIdle =
                    currentChoice.startsWith('crew:') &&
                    idleCrew.some((c) => c.id === currentChoice.replace('crew:', ''));
                  const resolvedChoice =
                    isCrewStillIdle
                      ? currentChoice
                      : currentChoice === 'escort' && availableEscorts > 0
                      ? 'escort'
                      : currentChoice === 'detachment'
                      ? 'detachment'
                      : defaultVal;

                  const needsDetachmentFee = resolvedChoice === 'detachment';
                  const canDispatch = !needsDetachmentFee || officer.credits >= 180;

                  return (
                    <div
                      key={contract.id}
                      className="p-4 rounded-xl border border-[#243047] bg-[#182133] flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-[#E5A93B]">
                              {contract.durationMonths} mois · Risque {contract.riskLevel}/5
                            </p>
                            <h3 className="text-sm font-bold text-[#F8FAFC]">{contract.title}</h3>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-bold text-[#34D399] shrink-0">
                            +{contract.rewardCredits.toLocaleString('fr-FR')} CR
                          </span>
                        </div>
                        <p className="text-xs text-[#CBD5E1] leading-relaxed">{contract.summary}</p>
                        <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                          Récompenses : +{contract.rewardXp} XP
                          {contract.rewardResource
                            ? ` · +${contract.rewardResource.qty} ${RESOURCES[contract.rewardResource.id].name}`
                            : ''}
                          {contract.factionId ? ' · +8 Rép. Faction' : ''}
                        </p>
                      </div>

                      <div className="space-y-2 pt-1 border-t border-[#243047]">
                        <select
                          aria-label={`Assigner une équipe pour ${contract.title}`}
                          value={resolvedChoice}
                          onChange={(e) =>
                            setSelectedAssignments((prev) => ({
                              ...prev,
                              [contract.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-[#243047] bg-[#0B0E17] px-2.5 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#E5A93B]"
                        >
                          {idleCrew.map((c) => (
                            <option key={c.id} value={`crew:${c.id}`}>
                              {c.name} ({STATION_LABELS[c.station]} · Compét. {c.skill} · Gratuit)
                            </option>
                          ))}
                          {availableEscorts > 0 && (
                            <option value="escort">
                              Escorte d’amiral (+18 % chances de succès · Gratuit)
                            </option>
                          )}
                          <option value="detachment">
                            Détachement contractuel (180 CR de frais d’envoi)
                          </option>
                        </select>

                        <button
                          type="button"
                          disabled={!canDispatch}
                          onClick={() => {
                            if (resolvedChoice.startsWith('crew:')) {
                              onDispatchMission(contract.id, resolvedChoice.replace('crew:', ''), false);
                            } else if (resolvedChoice === 'escort') {
                              onDispatchMission(contract.id, null, true);
                            } else {
                              onDispatchMission(contract.id, null, false);
                            }
                          }}
                          className="w-full py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {needsDetachmentFee
                            ? 'Envoyer le détachement (180 CR)'
                            : 'Lancer l’expédition autonome'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
