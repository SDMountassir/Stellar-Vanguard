import { Award, Gift, LogOut, Plus, ShieldCheck, X } from 'lucide-react';
import { LEGACY_BONUSES, RANKS, RESOURCES } from '../game/data';
import { calculateLegacyScore, canPromote } from '../game/engine';
import { getPromotionGiftPreview } from '../game/progressionSystems';
import { getOfficerDisplayTitle } from '../game/varietySystems';
import { ColonyPerkId, GameState, LegacyRecord, ResourceId, SkillKey } from '../game/types';
import { PerksUpgradePanel } from './PerksUpgradePanel';

interface CareerModalProps {
  mode: 'skills' | 'promotion' | 'career' | null;
  state: GameState;
  legacyRecords: LegacyRecord[];
  onClose: () => void;
  onSpendSkill: (key: SkillKey) => void;
  onUpgradeOfficerPerk: (perkId: string, steps: number) => void;
  onUpgradeColonyPerk: (perkId: ColonyPerkId, steps: number) => void;
  onPromote: () => void;
  onLeaveStarfleet: () => void;
  onRejoinStarfleet: () => void;
  onRetire: () => void;
  onStartFresh: () => void;
}

const SKILL_META: { key: SkillKey; label: string; desc: string }[] = [
  { key: 'command', label: 'Commandement', desc: 'Évasion du vaisseau, autorité sur la passerelle et gestion de crise.' },
  { key: 'tactics', label: 'Tactique', desc: 'Précision au combat spatial, assauts de cuirassés et sécurité.' },
  { key: 'science', label: 'Science', desc: 'Anomalies spatiales, cryptes des Précurseurs et exo-études.' },
  { key: 'engineering', label: 'Ingénierie', desc: 'Forage minier, réparations d’urgence et percées de coque.' },
  { key: 'diplomacy', label: 'Diplomatie', desc: 'Meilleurs tarifs marchands, premier contact et négociations.' },
];

export function CareerModal({
  mode,
  state,
  legacyRecords,
  onClose,
  onSpendSkill,
  onUpgradeOfficerPerk,
  onUpgradeColonyPerk,
  onPromote,
  onLeaveStarfleet,
  onRejoinStarfleet,
  onRetire,
  onStartFresh,
}: CareerModalProps) {
  if (!mode) return null;

  const { officer } = state;
  const nextRank = RANKS[officer.rankIndex + 1];
  const promoEligible = officer.careerMode === 'STARFLEET_ACTIVE' && canPromote(officer);
  const currentScore = calculateLegacyScore(state);
  const nextGift = nextRank ? getPromotionGiftPreview(nextRank.index) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#2C3A57] bg-[#121826] p-6 space-y-6 my-auto max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-[#243047] pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
              {mode === 'skills'
                ? 'Compétences & Atouts (Niveau 1 à 100)'
                : mode === 'promotion'
                ? 'Commission des promotions & Cadeaux de grade'
                : 'Dossier de carrière & Statut de service'}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {getOfficerDisplayTitle(officer)} {officer.name} · Niveau {officer.level}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="p-2 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#3A4D6F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'skills' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">Attributs principaux</h3>
                <span className="text-xs font-mono tabular-nums text-[#E5A93B]">
                  Points de compétence disponibles : {officer.skillPoints}
                </span>
              </div>
              <div className="divide-y divide-[#243047] rounded-lg border border-[#243047] bg-[#0F1422]">
                {SKILL_META.map((sk) => (
                  <div key={sk.key} className="p-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">{sk.label}</p>
                      <p className="text-xs text-[#94A3B8]">{sk.desc}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono tabular-nums text-base font-bold text-[#E6ECF5]">
                        {officer.stats[sk.key]}
                      </span>
                      <button
                        type="button"
                        disabled={officer.skillPoints <= 0}
                        onClick={() => onSpendSkill(sk.key)}
                        className="px-2.5 py-1.5 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        +2
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#243047]">
              <PerksUpgradePanel
                state={state}
                onUpgradeOfficerPerk={onUpgradeOfficerPerk}
                onUpgradeColonyPerk={onUpgradeColonyPerk}
              />
            </div>
          </div>
        )}

        {mode === 'promotion' && (
          <div className="space-y-5">
            {officer.careerMode === 'INDEPENDENT_PIONEER' && (
              <div className="rounded-lg border border-[#34D399]/50 bg-[#10211F] p-4 text-xs text-[#CBD5E1]">
                Vous évoluez en <strong>Carrière Libre (Sans Grade)</strong> : vous débloquez tous les vaisseaux, escortes et postes d’équipage grâce à votre <strong>Niveau d’officier</strong>, avec +20 % de crédits en missions et des contrats mensuels indépendants. Vous pouvez aussi réintégrer la Flotte à tout moment dans le Dossier de carrière.
              </div>
            )}

            {nextRank && nextGift ? (
              <div className="rounded-lg border border-[#243047] bg-[#182133] p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#E5A93B]">Prochain grade éligible</p>
                    <h3 className="font-display text-lg font-bold text-[#F8FAFC]">{nextRank.title}</h3>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#34D399]">
                    {nextRank.salary.toLocaleString('fr-FR')} CR / mois
                  </span>
                </div>
                <p className="text-xs text-[#CBD5E1]">{nextRank.summary}</p>

                {/* Promotion Gift Preview */}
                <div className="rounded-lg border border-[#E5A93B]/40 bg-[#151821] p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-[#E5A93B] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5" />
                    Cadeau de promotion inclus : {nextGift.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#E6ECF5]">
                    <span className="text-[#E5A93B]">+{nextGift.credits.toLocaleString('fr-FR')} CR</span>
                    <span className="text-[#38BDF8]">+{nextGift.perkPoints} pts Atout</span>
                    <span className="text-[#34D399]">+{nextGift.skillPoints} pts Comp.</span>
                    <span>+{nextGift.crates} caisse{nextGift.crates > 1 ? 's' : ''}</span>
                    {nextGift.shards > 0 && <span>+{nextGift.shards} éclat{nextGift.shards > 1 ? 's' : ''}</span>}
                    {Object.entries(nextGift.resources).map(([resId, qty]) => (
                      <span key={resId} className="text-[#94A3B8]">
                        +{qty} {RESOURCES[resId as ResourceId].name}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">
                    + Cérémonie officielle avec choix d’un Don Bonus exclusif parmi 3 options.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#243047] text-xs font-mono tabular-nums">
                  <div className={officer.level >= nextRank.minLevel ? 'text-[#34D399]' : 'text-[#94A3B8]'}>
                    Niveau {officer.level}/{nextRank.minLevel}
                  </div>
                  <div className={officer.standing >= nextRank.minStanding ? 'text-[#34D399]' : 'text-[#94A3B8]'}>
                    Prestige {officer.standing}/{nextRank.minStanding}
                  </div>
                  <div className={officer.yearsServed >= nextRank.minYears ? 'text-[#34D399]' : 'text-[#94A3B8]'}>
                    Service {officer.yearsServed.toFixed(1)}/{nextRank.minYears} a
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!promoEligible}
                  onClick={onPromote}
                  className="w-full py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  <Award className="w-4 h-4" />
                  {promoEligible
                    ? `Lancer la cérémonie de promotion : ${nextRank.title}`
                    : 'Remplissez tous les critères'}
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-[#E5A93B]/60 bg-[#182133] p-4">
                <p className="text-sm font-semibold text-[#E5A93B]">Grade suprême atteint : Amiral de la Flotte</p>
                <p className="text-xs text-[#CBD5E1] mt-1">
                  Vous êtes au sommet du commandement. Menez votre vaisseau amiral, quittez le service pour gouverner votre capitale planétaire, ou entrez au Panthéon.
                </p>
              </div>
            )}

            <div className="divide-y divide-[#243047] rounded-lg border border-[#243047] bg-[#0F1422]">
              {RANKS.map((r) => {
                const current = r.index === officer.rankIndex;
                const past = r.index < officer.rankIndex;
                const giftInfo = r.index > 0 ? getPromotionGiftPreview(r.index) : null;
                return (
                  <div key={r.index} className={`p-3 flex items-center justify-between gap-3 text-xs ${current ? 'bg-[#182133]' : ''}`}>
                    <div className="min-w-0">
                      <span className={`font-semibold ${current ? 'text-[#E5A93B]' : past ? 'text-[#34D399]' : 'text-[#CBD5E1]'}`}>
                        {r.index + 1}. {r.title}
                      </span>
                      {giftInfo && (
                        <span className="text-[#94A3B8] ml-2">
                          · Cadeau : +{giftInfo.credits.toLocaleString('fr-FR')} CR, +{giftInfo.perkPoints} pts Atout, +{giftInfo.crates} caisse{giftInfo.crates > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#E6ECF5] shrink-0">
                      {r.salary.toLocaleString('fr-FR')} CR/m
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'career' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Score d’héritage</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#E5A93B] mt-0.5">
                  {currentScore.toLocaleString('fr-FR')}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Batailles gagnées</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#F8FAFC] mt-0.5">
                  {officer.careerStats.battlesWon}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Missions extérieures</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#F8FAFC] mt-0.5">
                  {officer.careerStats.awayMissions}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-[#243047] bg-[#0F1422]">
                <p className="text-xs text-[#94A3B8]">Vaisseaux amarrés</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#38BDF8] mt-0.5">
                  {officer.careerStats.vesselsDockedTotal}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[#243047] bg-[#182133] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Service dans la Flotte &amp; Charte de colonisation privée
                </h3>
                <span
                  className={`text-xs font-semibold ${
                    officer.careerMode === 'STARFLEET_ACTIVE' ? 'text-[#38BDF8]' : 'text-[#34D399]'
                  }`}
                >
                  {officer.careerMode === 'STARFLEET_ACTIVE' ? 'Service actif' : 'Pionnier indépendant'}
                </span>
              </div>
              {officer.careerMode === 'STARFLEET_ACTIVE' ? (
                <>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    En service actif, vous percevez une solde mensuelle et pouvez servir à bord de n’importe quel vaisseau
                    de la flotte — mais vous ne pouvez pas fonder de colonie privée. Quittez le service quand vous serez prêt
                    à revendiquer un monde, cultiver vos terres, nommer un Chef de colonie et bâtir votre Base stellaire
                    orbitale. (Les officiers de rang Lieutenant ou supérieur conservent une pension de retraite de 25 % !)
                  </p>
                  <button
                    type="button"
                    onClick={onLeaveStarfleet}
                    className="px-4 py-2 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-semibold hover:bg-[#4ADE80] inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Quitter la Flotte &amp; débloquer la colonisation
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    Vous évoluez en <strong>Capitaine Libre (Sans Grade)</strong> — vous progressez jusqu’au rang maximal de Légende Galactique uniquement par votre Niveau, débloquez tous les vaisseaux (y compris le Vaisseau Amiral), percevez des contrats libres mensuels, +20 % sur les missions et pouvez fonder votre colonie immédiatement. Vous pouvez réintégrer la Flotte à tout moment.
                  </p>
                  <button
                    type="button"
                    onClick={onRejoinStarfleet}
                    className="px-4 py-2 rounded-lg border border-[#38BDF8] bg-[#0F1422] text-xs font-semibold text-[#38BDF8] hover:bg-[#152438] inline-flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Rejoindre la Flotte (Passer en mode Avec Grade)
                  </button>
                </>
              )}
            </div>

            <div className="rounded-lg border border-[#243047] bg-[#182133] p-4 space-y-2">
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">Prendre sa retraite au Panthéon</h3>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Prendre votre retraite grave définitivement votre carrière, votre vaisseau amiral et votre colonie au
                Panthéon et débloque un Bonus de Charte permanent ({LEGACY_BONUSES.map((b) => b.name).join(', ')}) pour
                votre prochain officier.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onRetire}
                  className="px-4 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52]"
                >
                  Prendre sa retraite &amp; graver l’héritage
                </button>
                <button
                  type="button"
                  onClick={onStartFresh}
                  className="px-4 py-2 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-medium text-[#CBD5E1] hover:border-[#F87171] hover:text-[#F87171]"
                >
                  Retour à l’écran d’engagement
                </button>
              </div>
            </div>

            {legacyRecords.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">Archives du Panthéon</h3>
                <div className="divide-y divide-[#243047] rounded-lg border border-[#243047] bg-[#0F1422]">
                  {legacyRecords.map((rec) => (
                    <div key={rec.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#F8FAFC]">
                          {rec.finalRank} {rec.officerName} (Âge {rec.ageAtEnd})
                        </p>
                        <p className="text-[#94A3B8]">
                          {rec.flagshipName} · Colonie : {rec.colonyName}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-[#E5A93B]">
                        {rec.score.toLocaleString('fr-FR')} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
