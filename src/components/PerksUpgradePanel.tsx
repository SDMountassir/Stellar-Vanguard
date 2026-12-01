import { useState } from 'react';
import { ArrowUp, Award, Home, Sparkles, UserCheck } from 'lucide-react';
import { OFFICER_PERKS } from '../game/data';
import {
  COLONY_PERKS,
  MAX_PERK_LEVEL,
  PERK_MASTERY_MILESTONES,
  getColonyPerkBonusText,
  getColonyPerkLevel,
  getColonyPerkUpgradeCost,
  getOfficerPerkBonusText,
  getOfficerPerkLevel,
  getOfficerPerkUpgradeCost,
  getPerkMasteryLabel,
} from '../game/progressionSystems';
import { ColonyPerkId, GameState } from '../game/types';

interface PerksUpgradePanelProps {
  state: GameState;
  defaultScope?: 'officer' | 'colony';
  lockScope?: 'officer' | 'colony';
  onUpgradeOfficerPerk: (perkId: string, steps: number) => void;
  onUpgradeColonyPerk: (perkId: ColonyPerkId, steps: number) => void;
}

function getNextMasteryTarget(lvl: number) {
  return PERK_MASTERY_MILESTONES.find((m) => lvl < m.level) || null;
}

export function PerksUpgradePanel({
  state,
  defaultScope = 'officer',
  lockScope,
  onUpgradeOfficerPerk,
  onUpgradeColonyPerk,
}: PerksUpgradePanelProps) {
  const [scope, setScope] = useState<'officer' | 'colony'>(lockScope || defaultScope);
  const { officer, colony } = state;
  const activeScope = lockScope || scope;

  const officerPerkPoints = officer.perkPoints ?? 0;
  const colonyPerkPoints = colony?.perkPoints ?? 0;
  const colonyLevel = colony?.level ?? 1;
  const colonyXp = colony?.xp ?? 0;
  const colonyNextXp = colony?.nextLevelXp ?? 120;
  const colonyXpPct = Math.min(100, Math.round((colonyXp / Math.max(1, colonyNextXp)) * 100));

  // STRICT FILTERING: only show unlocked perks; hide unavailable perks completely
  const unlockedOfficerPerks = OFFICER_PERKS.filter((p) => officer.level >= p.unlockLevel);
  const nextLockedOfficerPerk = OFFICER_PERKS.filter((p) => officer.level < p.unlockLevel).sort(
    (a, b) => a.unlockLevel - b.unlockLevel
  )[0];

  const unlockedColonyPerks = COLONY_PERKS.filter((p) => colonyLevel >= p.unlockColonyLevel);
  const nextLockedColonyPerk = COLONY_PERKS.filter((p) => colonyLevel < p.unlockColonyLevel).sort(
    (a, b) => a.unlockColonyLevel - b.unlockColonyLevel
  )[0];

  return (
    <div className="space-y-4">
      {/* Scope Switcher (Officer 1-100 vs Colony 1-100 — hide colony tab if no colony founded) */}
      {!lockScope && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F1422] border border-[#243047]">
            <button
              type="button"
              onClick={() => setScope('officer')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeScope === 'officer'
                  ? 'bg-[#182133] text-[#E5A93B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Atouts d’officier (1–100) · {officerPerkPoints} pts
            </button>
            {colony && (
              <button
                type="button"
                onClick={() => setScope('colony')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  activeScope === 'colony'
                    ? 'bg-[#182133] text-[#34D399]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                Atouts de colonie (1–100) · {colonyPerkPoints} pts
              </button>
            )}
          </div>
        </div>
      )}

      {/* OFFICER PERKS (ONLY UNLOCKED, LEVEL 1 -> 100 + MILESTONES 25/50/100) */}
      {activeScope === 'officer' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#CBD5E1] flex items-center gap-1.5 font-medium">
              <Sparkles className="w-4 h-4 text-[#E5A93B]" />
              Atouts disponibles · Paliers bonus aux Niv. 25, 50 et 100
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums">
              <span className="text-[#38BDF8]">Points d’Atout : {officerPerkPoints}</span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="text-[#E5A93B]">Crédits : {officer.credits.toLocaleString('fr-FR')} CR</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unlockedOfficerPerks.map((perk) => {
              const lvl = getOfficerPerkLevel(officer, perk.id);
              const maxed = lvl >= MAX_PERK_LEVEL;
              const cost1 = getOfficerPerkUpgradeCost(lvl);
              const can1 =
                !maxed &&
                officerPerkPoints >= cost1.perkPoints &&
                officer.credits >= cost1.credits;
              const pct = Math.round((lvl / MAX_PERK_LEVEL) * 100);
              const masteryLabel = getPerkMasteryLabel(lvl);
              const nextMilestone = getNextMasteryTarget(lvl);

              return (
                <div
                  key={perk.id}
                  className={`p-4 rounded-lg border space-y-2.5 ${
                    lvl > 0
                      ? 'border-[#34D399]/40 bg-[#121C26]'
                      : 'border-[#E5A93B]/60 bg-[#182133]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F8FAFC] truncate">{perk.name}</span>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#E5A93B] shrink-0">
                      Niv. {lvl} / {MAX_PERK_LEVEL}
                    </span>
                  </div>

                  {/* Progress bar with 25 / 50 / 100 mastery ticks */}
                  <div className="relative h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#E5A93B] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-[25%] w-px bg-[#0B0E17]/80"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-[50%] w-px bg-[#0B0E17]/80"
                    />
                  </div>

                  <p className="text-xs text-[#94A3B8] leading-snug">{perk.summary}</p>
                  <p className="text-xs font-mono tabular-nums text-[#34D399]">
                    {lvl > 0 ? getOfficerPerkBonusText(perk.id, lvl) : 'Prêt à activer (Niv. 0)'}
                  </p>

                  {/* Mastery Milestone Readout (Unboxed clean metadata) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#CBD5E1]">
                    {masteryLabel && (
                      <span className="text-[#E5A93B] font-semibold flex items-center gap-1">
                        <Award className="w-3 h-3" />
                        {masteryLabel}
                      </span>
                    )}
                    {masteryLabel && nextMilestone && <span aria-hidden="true" className="text-[#475569]">·</span>}
                    {nextMilestone && (
                      <span className="text-[#94A3B8]">
                        Palier {nextMilestone.level} : +{nextMilestone.boostPct}% &amp; +{nextMilestone.credits.toLocaleString('fr-FR')} CR, +{nextMilestone.crates} caisse{nextMilestone.crates > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {maxed ? (
                    <p className="text-xs font-semibold text-[#E5A93B] pt-1">
                      Maîtrise Légendaire atteinte (Niv. 100)
                    </p>
                  ) : lvl === 0 ? (
                    <button
                      type="button"
                      onClick={() => onUpgradeOfficerPerk(perk.id, 1)}
                      className="w-full py-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors"
                    >
                      Activer l’atout (Gratuit · Niv. 1)
                    </button>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                        Prochain niv. : {cost1.perkPoints} pt · {cost1.credits.toLocaleString('fr-FR')} CR
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!can1}
                          onClick={() => onUpgradeOfficerPerk(perk.id, 1)}
                          className="flex-1 py-1.5 px-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                          +1
                        </button>
                        <button
                          type="button"
                          disabled={!can1 || officerPerkPoints < 2}
                          onClick={() => onUpgradeOfficerPerk(perk.id, 5)}
                          className="px-2.5 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-xs font-semibold text-[#E6ECF5] hover:border-[#E5A93B] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          disabled={!can1 || officerPerkPoints < 5}
                          onClick={() => onUpgradeOfficerPerk(perk.id, 10)}
                          className="px-2.5 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          +10
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {nextLockedOfficerPerk && (
            <p className="text-xs text-[#94A3B8] pt-1 font-mono tabular-nums">
              Prochain atout débloqué au Niveau d’officier {nextLockedOfficerPerk.unlockLevel}.
            </p>
          )}
        </div>
      )}

      {/* COLONY PERKS (ONLY UNLOCKED, LEVEL 1 -> 100 + MILESTONES 25/50/100) */}
      {activeScope === 'colony' && colony && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F8FAFC]">
                {colony.colonyName} · Niveau colonial {colonyLevel}
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-[#34D399]">Points d’Atout colonial : {colonyPerkPoints}</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="text-[#E5A93B]">
                  Trésor : {colony.treasury.toLocaleString('fr-FR')} CR
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
              <span>XP coloniale (gagnée chaque mois, via récoltes et constructions)</span>
              <span>
                {colonyXp} / {colonyNextXp} XP
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#34D399] transition-all duration-200"
                style={{ width: `${colonyXpPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unlockedColonyPerks.map((perk) => {
              const lvl = getColonyPerkLevel(colony, perk.id);
              const maxed = lvl >= MAX_PERK_LEVEL;
              const cost1 = getColonyPerkUpgradeCost(lvl);
              const totalBudget = colony.treasury + officer.credits;
              const can1 =
                !maxed &&
                colonyPerkPoints >= cost1.perkPoints &&
                totalBudget >= cost1.treasury;
              const pct = Math.round((lvl / MAX_PERK_LEVEL) * 100);
              const masteryLabel = getPerkMasteryLabel(lvl);
              const nextMilestone = getNextMasteryTarget(lvl);

              return (
                <div
                  key={perk.id}
                  className="p-4 rounded-lg border border-[#243047] bg-[#121C26] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F8FAFC] truncate">{perk.name}</span>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#34D399] shrink-0">
                      Niv. {lvl} / {MAX_PERK_LEVEL}
                    </span>
                  </div>

                  <div className="relative h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#34D399] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-[25%] w-px bg-[#0B0E17]/80"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-[50%] w-px bg-[#0B0E17]/80"
                    />
                  </div>

                  <p className="text-xs text-[#94A3B8] leading-snug">{perk.summary}</p>
                  <p className="text-xs font-mono tabular-nums text-[#38BDF8]">
                    {lvl > 0 ? getColonyPerkBonusText(perk.id, lvl) : perk.perLevelLabel}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#CBD5E1]">
                    {masteryLabel && (
                      <span className="text-[#34D399] font-semibold flex items-center gap-1">
                        <Award className="w-3 h-3" />
                        {masteryLabel}
                      </span>
                    )}
                    {masteryLabel && nextMilestone && <span aria-hidden="true" className="text-[#475569]">·</span>}
                    {nextMilestone && (
                      <span className="text-[#94A3B8]">
                        Palier {nextMilestone.level} : +{nextMilestone.boostPct}% &amp; +{nextMilestone.credits.toLocaleString('fr-FR')} CR
                      </span>
                    )}
                  </div>

                  {maxed ? (
                    <p className="text-xs font-semibold text-[#34D399] pt-1">
                      Maîtrise Légendaire atteinte (Niv. 100)
                    </p>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                        Coût : {cost1.perkPoints} pt · {cost1.treasury.toLocaleString('fr-FR')} CR (Trésor ou CR)
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!can1}
                          onClick={() => onUpgradeColonyPerk(perk.id, 1)}
                          className="flex-1 py-1.5 px-2 rounded-md bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                          +1
                        </button>
                        <button
                          type="button"
                          disabled={!can1 || colonyPerkPoints < 2}
                          onClick={() => onUpgradeColonyPerk(perk.id, 5)}
                          className="px-2.5 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-xs font-semibold text-[#E6ECF5] hover:border-[#34D399] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          disabled={!can1 || colonyPerkPoints < 5}
                          onClick={() => onUpgradeColonyPerk(perk.id, 10)}
                          className="px-2.5 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          +10
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {nextLockedColonyPerk && (
            <p className="text-xs text-[#94A3B8] pt-1 font-mono tabular-nums">
              Prochain atout colonial débloqué au Niveau colonial {nextLockedColonyPerk.unlockColonyLevel}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
