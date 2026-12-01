import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  Dumbbell,
  FastForward,
  Flame,
  Gift,
  Heart,
  Home,
  Layers,
  Lock,
  PackageOpen,
  Radio,
  Rocket,
  Sparkles,
  Swords,
  Trophy,
  Wrench,
  Zap,
} from 'lucide-react';
import { getBountyProgress } from '../game/addictiveSystems';
import { RANKS } from '../game/data';
import { canPromote, formatCalendarDate, getWaitingDecisionCount } from '../game/engine';
import { formatRealPlayTime } from '../game/livingGalaxySystems';
import {
  SEASON_PASS_TIERS,
  estimateNextMonthPreview,
  getComboMultiplier,
  getNextUnlockMilestone,
  getReadySeasonTiers,
  getUnlockedFeatures,
  hydrateSeasonPass,
} from '../game/progressionSystems';
import {
  getDoctrineDef,
  getGalacticYearDef,
  getOfficerDisplayTitle,
  hydrateVarietyState,
} from '../game/varietySystems';
import { GameState, MainTab } from '../game/types';

interface DashboardViewProps {
  state: GameState;
  clockSpeed: 'manual' | 'x1' | 'x2';
  clockAutoPaused: boolean;
  onSetClockSpeed: (speed: 'manual' | 'x1' | 'x2') => void;
  onAdvanceMonth: () => void;
  onClaimAllRewards: () => void;
  onOpenAllCrates: () => void;
  onClaimSeasonTier: (tierNumber: number) => void;
  onClaimMonthlyChallenge: (challengeId: string) => void;
  onQuickAction: (action: 'duty_shift' | 'academy_study' | 'shore_leave' | 'sim_drill') => void;
  onNavigate: (tab: MainTab) => void;
  onOpenWaitingDecision: () => void;
  onOpenSkills: () => void;
  onOpenPromotion: () => void;
  onStartPromotionCeremony: () => void;
  onClaimMonthlySupply: () => void;
  onActivateOverdrive: () => void;
  onActivateDecree: () => void;
  onHarvestAllRipe: () => void;
  onRepairShip: () => void;
  onOpenCrate: () => void;
}

interface ActionRowItem {
  id: string;
  category: string;
  title: string;
  detail: string;
  ctaLabel: string;
  accent: 'gold' | 'cyan' | 'emerald' | 'coral';
  onAction: () => void;
}

export function DashboardView({
  state,
  clockSpeed,
  clockAutoPaused,
  onSetClockSpeed,
  onAdvanceMonth,
  onClaimAllRewards,
  onOpenAllCrates,
  onClaimSeasonTier,
  onClaimMonthlyChallenge,
  onQuickAction,
  onNavigate,
  onOpenWaitingDecision,
  onOpenSkills,
  onOpenPromotion,
  onStartPromotionCeremony,
  onClaimMonthlySupply,
  onActivateOverdrive,
  onActivateDecree,
  onHarvestAllRipe,
  onRepairShip,
  onOpenCrate,
}: DashboardViewProps) {
  const { officer, ship, colony, addictive } = state;
  const displayTitle = getOfficerDisplayTitle(officer);
  const nextRank = RANKS[officer.rankIndex + 1];
  const promoReady = officer.careerMode === 'STARFLEET_ACTIVE' && canPromote(officer);
  const waitingCount = getWaitingDecisionCount(state);
  const unlocked = getUnlockedFeatures(state);
  const nextUnlock = getNextUnlockMilestone(state);
  const monthPreview = estimateNextMonthPreview(state);
  const variety = hydrateVarietyState(state);
  const yearDef = getGalacticYearDef(variety.galacticYearId);
  const activeDoctrine = getDoctrineDef(variety.doctrineId);

  const readyMissions = (state.availableMissions || []).filter(
    (m) => !m.completed && officer.level >= m.minLevel
  );
  const flashMission = readyMissions.find((m) => m.isFlashAlert);
  const readyBounties = addictive.activeBounties.filter((b) => getBountyProgress(state, b).complete).length;
  const ripePlots = colony
    ? colony.farms.filter((f) => f.cropId && f.progress >= f.requiredTurns)
    : [];
  const overdriveCharge = addictive.overdriveCharge || 0;
  const overdriveLeft = addictive.overdriveActionsLeft || 0;
  const overdriveTier = addictive.overdriveTier === 3 ? 3 : 2;
  const streak = addictive.commandStreak || 0;
  const comboMult = getComboMultiplier(streak);
  const supplyReady = !addictive.monthlySupplyClaimed;
  const officerPerkPts = officer.perkPoints ?? 0;
  const colonyPerkPts = colony?.perkPoints ?? 0;
  const needsRepair = Boolean(ship && ship.hull < ship.maxHull);

  // Season Pass & Monthly Flash Challenges
  const seasonPass = hydrateSeasonPass(addictive.seasonPass);
  const readySeasonTiers = getReadySeasonTiers(state);
  const nextSeasonTier =
    SEASON_PASS_TIERS.find((t) => !seasonPass.claimedTiers.includes(t.tier)) ||
    SEASON_PASS_TIERS[SEASON_PASS_TIERS.length - 1];
  const seasonPct = Math.min(
    100,
    Math.round((seasonPass.points / Math.max(1, nextSeasonTier.pointsRequired)) * 100)
  );
  const challenges = addictive.monthlyChallenges || [];
  const readyChallenges = challenges.filter((c) => !c.claimed && c.progress >= c.target);

  // Total 1-click claimable bundles for "Tout réclamer"
  const claimableBundleCount =
    (supplyReady ? 1 : 0) +
    (ripePlots.length > 0 ? 1 : 0) +
    readyBounties +
    readyChallenges.length +
    readySeasonTiers.length;

  // Build the dynamic "Tout ce que vous pouvez faire maintenant" live action list
  const actionableItems: ActionRowItem[] = [];

  if (promoReady && nextRank) {
    actionableItems.push({
      id: 'promo',
      category: 'Promotion',
      title: `Promotion prête : ${nextRank.title} + Coffret Cadeau`,
      detail: `Votre solde passe à ${nextRank.salary.toLocaleString('fr-FR')} CR/mois avec cérémonie et don exclusif.`,
      ctaLabel: 'Lancer la cérémonie',
      accent: 'gold',
      onAction: onStartPromotionCeremony,
    });
  }

  if (waitingCount > 0) {
    actionableItems.push({
      id: 'waiting',
      category: 'Prioritaire',
      title: `${waitingCount} décision${waitingCount > 1 ? 's' : ''} en attente de votre ordre`,
      detail: 'Répondez aux dépêches pour pouvoir passer au mois suivant.',
      ctaLabel: 'Répondre maintenant',
      accent: 'gold',
      onAction: onOpenWaitingDecision,
    });
  }

  if (supplyReady) {
    actionableItems.push({
      id: 'supply',
      category: 'Bonus mensuel',
      title: `Colis de ravitaillement gratuit disponible (Série ×${addictive.supplyStreak || 0})`,
      detail: 'Crédits gratuits, +20 Énergie, Points d’Atout et 1 Caisse tous les 3 mois.',
      ctaLabel: 'Réclamer le colis',
      accent: 'emerald',
      onAction: onClaimMonthlySupply,
    });
  }

  if (overdriveCharge >= 100 && overdriveLeft === 0) {
    const isNova = streak >= 5;
    actionableItems.push({
      id: 'overdrive',
      category: isNova ? 'Mode Nova ×3' : 'Hyper-Élan ×2',
      title: isNova ? 'MODE NOVA ×3 PRÊT (Série ≥ 5 !)' : 'Jauge d’Hyper-Élan chargée à 100 %',
      detail: isNova
        ? 'Activez ×3 CR/XP, +20 % réussite, +50 Énergie et 1 Caisse garantie sur la 3e action !'
        : 'Activez ×2 CR/XP, +15 % réussite pendant 3 actions et +35 Énergie instantanée.',
      ctaLabel: isNova ? 'Activer Nova ×3' : 'Activer Hyper-Élan',
      accent: 'gold',
      onAction: onActivateOverdrive,
    });
  }

  if (addictive.activeChain) {
    actionableItems.push({
      id: 'chain',
      category: 'Chaîne d’Opération',
      title: `${addictive.activeChain.title} · Étape ${addictive.activeChain.step}/3`,
      detail: `Coffre Légendaire garanti à l’étape 3 (+${addictive.activeChain.finalCrateCount} caisse${addictive.activeChain.finalCrateCount > 1 ? 's' : ''}, +1 Éclat).`,
      ctaLabel: 'Continuer la chaîne',
      accent: 'cyan',
      onAction: () => onNavigate('missions'),
    });
  }

  if (flashMission) {
    actionableItems.push({
      id: 'flash',
      category: 'Alerte Flash du mois',
      title: `${flashMission.title} (+${flashMission.rewardCredits.toLocaleString('fr-FR')} CR)`,
      detail: 'Contrat doré limité au mois en cours avec caisse garantie et récompenses majorées.',
      ctaLabel: 'Ouvrir Missions',
      accent: 'gold',
      onAction: () => onNavigate('missions'),
    });
  } else if (readyMissions.length > 0) {
    actionableItems.push({
      id: 'missions',
      category: 'Missions',
      title: `${readyMissions.length} mission${readyMissions.length > 1 ? 's' : ''} aléatoire${readyMissions.length > 1 ? 's' : ''} prête${readyMissions.length > 1 ? 's' : ''}`,
      detail: 'Enchaînez vos contrats pour monter le multiplicateur de combo et les coups critiques.',
      ctaLabel: 'Ouvrir Missions',
      accent: 'cyan',
      onAction: () => onNavigate('missions'),
    });
  }

  if (officer.skillPoints > 0 || officerPerkPts > 0 || colonyPerkPts > 0) {
    actionableItems.push({
      id: 'perks',
      category: 'Progression',
      title: `Améliorations disponibles : ${officer.skillPoints} comp. · ${officerPerkPts} pts Atout${colonyPerkPts > 0 ? ` · ${colonyPerkPts} pts Colonie` : ''}`,
      detail: 'Montez vos atouts vers les paliers spéciaux 25, 50 et 100.',
      ctaLabel: 'Améliorer (1–100)',
      accent: 'gold',
      onAction: onOpenSkills,
    });
  }

  if (addictive.cratesReady > 0) {
    actionableItems.push({
      id: 'crates',
      category: 'Butin',
      title: `${addictive.cratesReady} caisse${addictive.cratesReady > 1 ? 's' : ''} de ravitaillement à ouvrir`,
      detail: 'Contient crédits, minerais rares, points d’XP ou éclats Précurseurs.',
      ctaLabel: addictive.cratesReady > 1 ? `Tout ouvrir (${addictive.cratesReady})` : 'Ouvrir 1 caisse',
      accent: 'cyan',
      onAction: addictive.cratesReady > 1 ? onOpenAllCrates : onOpenCrate,
    });
  }

  if (ripePlots.length > 0) {
    actionableItems.push({
      id: 'harvest',
      category: 'Colonie',
      title: `${ripePlots.length} parcelle${ripePlots.length > 1 ? 's' : ''} agricole${ripePlots.length > 1 ? 's' : ''} prête${ripePlots.length > 1 ? 's' : ''} à récolter`,
      detail: 'Récoltez en un clic directement depuis l’écran d’accueil.',
      ctaLabel: 'Tout récolter',
      accent: 'emerald',
      onAction: onHarvestAllRipe,
    });
  }

  if (colony && colony.surveyScansRemaining > 0 && officer.energy >= 15) {
    actionableItems.push({
      id: 'survey',
      category: 'Colonie',
      title: `Prospection planétaire prête (${colony.surveyScansRemaining} scan${colony.surveyScansRemaining > 1 ? 's' : ''} restant${colony.surveyScansRemaining > 1 ? 's' : ''})`,
      detail: 'Découvrez des gisements rares pour booster durablement vos cultures.',
      ctaLabel: 'Aller à la Colonie',
      accent: 'emerald',
      onAction: () => onNavigate('colony'),
    });
  }

  if (needsRepair && ship) {
    actionableItems.push({
      id: 'repair',
      category: 'Vaisseau',
      title: `${ship.name} endommagé (${ship.hull}/${ship.maxHull} coque)`,
      detail: colony?.starbase
        ? 'Réparation gratuite disponible via votre Base stellaire orbitale.'
        : 'Réparez la coque avant votre prochaine opération spatiale.',
      ctaLabel: 'Réparer le vaisseau',
      accent: 'coral',
      onAction: onRepairShip,
    });
  }

  if (unlocked.arcade && readyBounties > 0) {
    actionableItems.push({
      id: 'bounties',
      category: 'Primes',
      title: `${readyBounties} prime${readyBounties > 1 ? 's' : ''} de commandement accomplie${readyBounties > 1 ? 's' : ''}`,
      detail: 'Encaissez vos récompenses ou cliquez sur « Tout réclamer » en haut.',
      ctaLabel: 'Ouvrir Épaves & Cantina',
      accent: 'cyan',
      onAction: () => onNavigate('arcade'),
    });
  }

  const accentBtnStyles: Record<ActionRowItem['accent'], string> = {
    gold: 'bg-[#E5A93B] text-[#0B0E17] hover:bg-[#F0BA52]',
    cyan: 'bg-[#38BDF8] text-[#0B0E17] hover:bg-[#7DD3FC]',
    emerald: 'bg-[#34D399] text-[#0B0E17] hover:bg-[#4ADE80]',
    coral: 'bg-[#F87171] text-[#0B0E17] hover:bg-[#FCA5A5]',
  };

  return (
    <div className="space-y-5">
      {/* HOME SCREEN COMMAND DECK + DIRECT "+1 MOIS" & NEXT-MONTH PREVIEW */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono tabular-nums text-[#94A3B8]">
              {formatCalendarDate(officer)} · {displayTitle} {officer.name} · Niv. {officer.level}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
              Tableau de bord des opérations
            </h1>
            <p className="text-xs font-mono tabular-nums text-[#CBD5E1]">
              Aperçu mois prochain :{' '}
              <span className={monthPreview.estimatedNetCredits >= 0 ? 'text-[#34D399] font-semibold' : 'text-[#F87171] font-semibold'}>
                {monthPreview.estimatedNetCredits >= 0 ? '+' : ''}
                {monthPreview.estimatedNetCredits.toLocaleString('fr-FR')} CR net estimé
              </span>
              {monthPreview.cropsRipeningSoon > 0 && (
                <>
                  {' '}· <span className="text-[#34D399]">{monthPreview.cropsRipeningSoon} récolte{monthPreview.cropsRipeningSoon > 1 ? 's' : ''} mûre{monthPreview.cropsRipeningSoon > 1 ? 's' : ''}</span>
                </>
              )}
              {' '}· Énergie rechargée à 100 · Coffre série dans {monthPreview.nextStreakBonusIn} mois
            </p>
          </div>

          {/* Primary Home Controls: Direct +1 Month + Claim All + Open All Crates */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {claimableBundleCount > 0 && (
              <button
                type="button"
                onClick={onClaimAllRewards}
                className="px-4 py-2.5 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Gift className="w-4 h-4" />
                Tout réclamer ({claimableBundleCount})
              </button>
            )}

            {addictive.cratesReady > 1 && (
              <button
                type="button"
                onClick={onOpenAllCrates}
                className="px-3.5 py-2.5 rounded-lg border border-[#38BDF8]/60 bg-[#0F1B29] text-[#38BDF8] text-xs font-bold hover:bg-[#15263A] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <PackageOpen className="w-4 h-4" />
                Ouvrir {addictive.cratesReady} caisses
              </button>
            )}

            {waitingCount > 0 ? (
              <button
                type="button"
                onClick={onOpenWaitingDecision}
                className="px-4 py-2.5 rounded-lg border border-[#E5A93B] bg-[#241D10] text-[#E5A93B] text-xs font-bold hover:bg-[#312614] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <AlertCircle className="w-4 h-4" />
                Répondre aux décisions ({waitingCount})
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvanceMonth}
                className="px-5 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-bold hover:bg-[#F0BA52] transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-sm"
              >
                <FastForward className="w-4 h-4" />
                Avancer d’un mois (+1 mois)
              </button>
            )}
          </div>
        </div>

        {/* 4 Key Fast-Play KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#243047]">
          <div className="p-3 rounded-lg bg-[#0F1422] border border-[#243047]">
            <p className="text-xs text-[#94A3B8]">Énergie disponible</p>
            <p className="font-mono tabular-nums text-lg font-bold text-[#E5A93B] mt-0.5">
              {officer.energy} / 100
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#0F1422] border border-[#243047]">
            <p className="text-xs text-[#94A3B8]">
              {overdriveLeft > 0
                ? overdriveTier === 3
                  ? 'Mode Nova ×3 actif'
                  : 'Hyper-Élan ×2 actif'
                : 'Combo & Hyper-Élan'}
            </p>
            <p className="font-mono tabular-nums text-lg font-bold text-[#38BDF8] mt-0.5">
              ×{comboMult.toFixed(2).replace('.', ',')} · {overdriveLeft > 0 ? `${overdriveLeft} act.` : `${overdriveCharge}%`}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#0F1422] border border-[#243047]">
            <p className="text-xs text-[#94A3B8]">Points d’Atout (1–100)</p>
            <p className="font-mono tabular-nums text-lg font-bold text-[#34D399] mt-0.5">
              {officerPerkPts} Off.{colony ? ` · ${colonyPerkPts} Col.` : ''}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#0F1422] border border-[#243047]">
            <p className="text-xs text-[#94A3B8]">Missions &amp; Saison</p>
            <p className="font-mono tabular-nums text-lg font-bold text-[#F8FAFC] mt-0.5">
              {readyMissions.length} · S{seasonPass.seasonNumber} ({seasonPass.claimedTiers.length}/10)
            </p>
          </div>
        </div>
      </section>

      {/* HORLOGE GALACTIQUE, TEMPS PASSÉ & BILAN DU MOIS ÉCOULÉ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl border border-[#243047] bg-[#121826] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#38BDF8]" />
              <div>
                <p className="text-xs font-bold text-[#F8FAFC]">Horloge Galactique &amp; Temps vécu</p>
                <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                  Temps réel joué : <strong className="text-[#E5A93B]">{formatRealPlayTime(state.playTimeSeconds)}</strong> · {officer.yearsServed.toFixed(1)} ans de carrière
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047]">
              {(
                [
                  { id: 'manual', label: 'Manuel' },
                  { id: 'x1', label: 'Auto ×1' },
                  { id: 'x2', label: 'Auto ×2' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetClockSpeed(opt.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    clockSpeed === opt.id
                      ? 'bg-[#182133] text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-[#94A3B8]">
              {clockSpeed === 'manual'
                ? 'Avance manuelle'
                : clockAutoPaused
                ? 'En pause (action en cours)'
                : clockSpeed === 'x1'
                ? '1 mois / 12s'
                : '1 mois / 6s'}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#243047] bg-[#121826] p-4 flex flex-col justify-between gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
              {state.monthlySummary
                ? `Bilan du mois (${state.monthlySummary.calendarDate})`
                : 'Flash Marchés & Effet Papillon'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('starmap')}
              className="text-xs font-semibold text-[#38BDF8] hover:underline cursor-pointer"
            >
              Ouvrir Carte &amp; Bourse
            </button>
          </div>

          {state.monthlySummary ? (
            <div className="space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
                <span className={state.monthlySummary.netCreditsDelta >= 0 ? 'text-[#34D399] font-bold' : 'text-[#F87171] font-bold'}>
                  Net {state.monthlySummary.netCreditsDelta >= 0 ? '+' : ''}
                  {state.monthlySummary.netCreditsDelta.toLocaleString('fr-FR')} CR
                </span>
                {state.monthlySummary.dividendsEarned > 0 && (
                  <span className="text-[#E5A93B]">
                    Dividendes +{state.monthlySummary.dividendsEarned.toLocaleString('fr-FR')} CR
                  </span>
                )}
                {state.monthlySummary.colonySummary && (
                  <span className="text-[#CBD5E1] font-sans">{state.monthlySummary.colonySummary}</span>
                )}
              </div>
              <p className="text-[11px] text-[#38BDF8] truncate">
                Bourse : {state.monthlySummary.marketHeadline}
              </p>
              {state.monthlySummary.highlights.length > 0 && (
                <p className="text-[11px] text-[#E5A93B] truncate">
                  {state.monthlySummary.highlights.join(' · ')}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#CBD5E1]">
              {state.lastMarketHeadline || 'Avancez d’un mois pour voir votre premier bilan financier et les tendances boursières.'}
            </p>
          )}
        </div>
      </section>

      {/* GALACTIC YEAR SEASON, COMMAND DOCTRINE & NEMESIS / CAMPAIGNS STRIP */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-mono text-[#38BDF8]">
            Année Galactique {officer.year} · {yearDef.name}
            {variety.nemesis ? ` · Némésis ${variety.nemesis.name} (${variety.nemesis.threat}%)` : ''}
          </p>
          <p className="text-xs text-[#CBD5E1]">{yearDef.rulesDetail}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeDoctrine ? (
            <button
              type="button"
              disabled={variety.decreeUsedThisMonth}
              onClick={onActivateDecree}
              className="px-3.5 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              {variety.decreeUsedThisMonth
                ? `Décret utilisé (${activeDoctrine.name})`
                : `Décret : ${activeDoctrine.decreeName}`}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('adventures')}
              className="px-3.5 py-2 rounded-lg border border-[#E5A93B] bg-[#1F1A10] text-[#E5A93B] text-xs font-bold hover:bg-[#2B2415] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Choisir une Doctrine (Gratuit)
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('adventures')}
            className="px-3.5 py-2 rounded-lg border border-[#38BDF8]/60 bg-[#0F1B29] text-[#38BDF8] text-xs font-semibold hover:bg-[#16273B] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Swords className="w-3.5 h-3.5" />
            Campagnes, Donjon &amp; Némésis
          </button>
        </div>
      </section>

      {/* SEASON PASS (10 TIERS) + 3 MONTHLY FLASH CHALLENGES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Command Season Pass */}
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#E5A93B]" />
                Passe de Saison {seasonPass.seasonNumber} · Palier {seasonPass.claimedTiers.length}/10
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Prochain : {nextSeasonTier.title} (+{nextSeasonTier.credits.toLocaleString('fr-FR')} CR, +{nextSeasonTier.perkPoints} pt Atout{nextSeasonTier.crates > 0 ? `, +${nextSeasonTier.crates} caisse${nextSeasonTier.crates > 1 ? 's' : ''}` : ''})
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#38BDF8] shrink-0">
              {seasonPass.points} / {nextSeasonTier.pointsRequired} pts
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-[#1E293B] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E5A93B] transition-all duration-200"
              style={{ width: `${seasonPct}%` }}
            />
          </div>

          {readySeasonTiers.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-[#34D399] font-semibold">
                {readySeasonTiers.length} palier{readySeasonTiers.length > 1 ? 's' : ''} prêt{readySeasonTiers.length > 1 ? 's' : ''} à encaisser !
              </span>
              <button
                type="button"
                onClick={() => onClaimSeasonTier(readySeasonTiers[0].tier)}
                className="px-3.5 py-1.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors whitespace-nowrap"
              >
                Réclamer Palier {readySeasonTiers[0].tier}
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#94A3B8]">
              Gagnez des points de saison via les missions, améliorations d’atouts, défis mensuels et passages de mois.
            </p>
          )}
        </section>

        {/* 3 Monthly Flash Challenges */}
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#38BDF8]" />
              Défis Éclair du mois ({challenges.filter((c) => c.claimed).length}/{challenges.length})
            </h2>
            <span className="text-[11px] font-mono text-[#94A3B8]">Renouvelés chaque mois</span>
          </div>

          <div className="divide-y divide-[#243047]">
            {challenges.map((chl) => {
              const done = chl.progress >= chl.target;
              return (
                <div key={chl.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-xs font-medium truncate ${chl.claimed ? 'text-[#64748B] line-through' : 'text-[#F8FAFC]'}`}>
                      {chl.label}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                      {chl.progress}/{chl.target} · +{chl.rewardCredits.toLocaleString('fr-FR')} CR · +{chl.rewardPerkPoints} pt Atout · +{chl.rewardSeasonPts} pts Saison
                    </p>
                  </div>
                  {chl.claimed ? (
                    <span className="text-[11px] font-semibold text-[#34D399] shrink-0">Validé</span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => onClaimMonthlyChallenge(chl.id)}
                      className="px-2.5 py-1 rounded-md bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] shrink-0 whitespace-nowrap"
                    >
                      Réclamer
                    </button>
                  ) : (
                    <span className="text-xs font-mono tabular-nums text-[#38BDF8] shrink-0">
                      {Math.round((chl.progress / Math.max(1, chl.target)) * 100)}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* EVERYTHING YOU CAN DO RIGHT NOW (Action Checklist) */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Tout ce que vous pouvez faire maintenant ({actionableItems.length})
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Toutes les actions, récompenses et améliorations prêtes en un seul clic.
            </p>
          </div>
        </div>

        {actionableItems.length === 0 ? (
          <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#F8FAFC]">Toutes les tâches prioritaires sont accomplies</p>
                <p className="text-xs text-[#94A3B8]">
                  Effectuez une activité rapide ci-dessous ou passez directement au mois suivant.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onAdvanceMonth}
              className="px-4 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <FastForward className="w-3.5 h-3.5" />
              Avancer d’un mois
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#243047] rounded-lg border border-[#243047] bg-[#0F1422]">
            {actionableItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#94A3B8]">{item.category}</p>
                  <p className="text-sm font-semibold text-[#F8FAFC]">{item.title}</p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">{item.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={item.onAction}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 ${accentBtnStyles[item.accent]}`}
                >
                  {item.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Fast 1-Click Officer Activities */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Actions rapides du mois</h2>
          <span className="text-xs font-mono tabular-nums text-[#E5A93B]">Énergie : {officer.energy}/100</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <button
            type="button"
            disabled={officer.energy < 25}
            onClick={() => onQuickAction('duty_shift')}
            className="text-left p-3.5 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#E5A93B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#E5A93B]">
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                Quart bonus
              </span>
              <span className="font-mono">-25 ÉN</span>
            </div>
            <p className="text-xs text-[#CBD5E1]">Crédits rapides, XP, Prestige &amp; +18% Hyper-Élan.</p>
          </button>

          <button
            type="button"
            disabled={officer.energy < 25}
            onClick={() => onQuickAction('academy_study')}
            className="text-left p-3.5 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#38BDF8]">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Académie
              </span>
              <span className="font-mono">-25 ÉN</span>
            </div>
            <p className="text-xs text-[#CBD5E1]">Fort gain d’XP et +1 Science ou Ingénierie.</p>
          </button>

          <button
            type="button"
            disabled={officer.energy < 25}
            onClick={() => onQuickAction('sim_drill')}
            className="text-left p-3.5 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#E5A93B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#E5A93B]">
              <span className="flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5" />
                Exercice holo
              </span>
              <span className="font-mono">-25 ÉN</span>
            </div>
            <p className="text-xs text-[#CBD5E1]">+1 Tactique/Commandement, XP et Prestige.</p>
          </button>

          <button
            type="button"
            disabled={officer.credits < 180}
            onClick={() => onQuickAction('shore_leave')}
            className="text-left p-3.5 rounded-lg border border-[#243047] bg-[#182133] hover:border-[#34D399] disabled:opacity-40 disabled:cursor-not-allowed transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#34D399]">
              <span className="flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" />
                Repos Promenade
              </span>
              <span className="font-mono">180 CR</span>
            </div>
            <p className="text-xs text-[#CBD5E1]">+20 Santé, +18 Moral et +25 Énergie.</p>
          </button>
        </div>
      </section>

      {/* Progressive Unlocks & Next Rank Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#E5A93B]" />
              {nextRank ? `Prochain grade : ${nextRank.title}` : 'Grade suprême atteint'}
            </h3>
            <button
              type="button"
              onClick={onOpenPromotion}
              className="text-xs font-medium text-[#E5A93B] hover:underline whitespace-nowrap"
            >
              Voir les cadeaux
            </button>
          </div>
          {nextRank ? (
            <div className="space-y-2 text-xs font-mono tabular-nums">
              <div className="flex items-center justify-between text-[#CBD5E1]">
                <span>Niveau {officer.level}/{nextRank.minLevel}</span>
                <span>Prestige {officer.standing}/{nextRank.minStanding}</span>
                <span>Service {officer.yearsServed.toFixed(1)}/{nextRank.minYears} a</span>
              </div>
              <p className="text-xs font-sans text-[#94A3B8]">
                Cadeau à la clé : Coffret de promotion + choix d’un Don Bonus exclusif.
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#94A3B8]">
              Vous siégez au sommet du Haut Commandement en tant qu’Amiral de la Flotte.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-3">
          {nextUnlock ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#38BDF8]" />
                  Prochain système à débloquer
                </h3>
                <span className="font-mono tabular-nums text-xs text-[#38BDF8]">{nextUnlock.progressPct}%</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#E6ECF5]">{nextUnlock.title}</p>
                <p className="text-xs text-[#94A3B8] mt-0.5">{nextUnlock.requirement}</p>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#1E293B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#38BDF8] transition-all duration-200"
                  style={{ width: `${nextUnlock.progressPct}%` }}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <h3 className="font-display text-sm font-semibold text-[#34D399] flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                Tous les systèmes du vaisseau sont débloqués
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Série de mois actifs : {monthPreview.activeMonthsStreak} mois (coffre bonus tous les 3 et 5 mois).
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Quick Jump Grid for Unlocked Modules Only */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('missions')}
          className="p-3 rounded-lg border border-[#243047] bg-[#121826] hover:border-[#E5A93B] text-left transition-colors"
        >
          <Compass className="w-4 h-4 text-[#E5A93B] mb-1.5" />
          <p className="text-xs font-semibold text-[#F8FAFC]">Missions</p>
          <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">{readyMissions.length} actives</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('starmap')}
          className="p-3 rounded-lg border border-[#243047] bg-[#121826] hover:border-[#38BDF8] text-left transition-colors"
        >
          <Rocket className="w-4 h-4 text-[#38BDF8] mb-1.5" />
          <p className="text-xs font-semibold text-[#F8FAFC]">Carte stellaire</p>
          <p className="text-[11px] text-[#94A3B8]">Explorer &amp; Commerce</p>
        </button>

        {unlocked.shipyard && (
          <button
            type="button"
            onClick={() => onNavigate('shipyard')}
            className="p-3 rounded-lg border border-[#243047] bg-[#121826] hover:border-[#E5A93B] text-left transition-colors"
          >
            <Wrench className="w-4 h-4 text-[#E5A93B] mb-1.5" />
            <p className="text-xs font-semibold text-[#F8FAFC]">Chantier</p>
            <p className="text-[11px] text-[#94A3B8]">{ship ? ship.name : 'Bâtir vaisseau'}</p>
          </button>
        )}

        {unlocked.colony && (
          <button
            type="button"
            onClick={() => onNavigate('colony')}
            className="p-3 rounded-lg border border-[#243047] bg-[#121826] hover:border-[#34D399] text-left transition-colors"
          >
            <Home className="w-4 h-4 text-[#34D399] mb-1.5" />
            <p className="text-xs font-semibold text-[#F8FAFC]">Colonie</p>
            <p className="text-[11px] text-[#94A3B8]">
              {colony ? `Niv. ${colony.level ?? 1}` : 'Fonder colonie'}
            </p>
          </button>
        )}

        {unlocked.arcade && (
          <button
            type="button"
            onClick={() => onNavigate('arcade')}
            className="p-3 rounded-lg border border-[#243047] bg-[#121826] hover:border-[#38BDF8] text-left transition-colors"
          >
            <Flame className="w-4 h-4 text-[#38BDF8] mb-1.5" />
            <p className="text-xs font-semibold text-[#F8FAFC]">Cantina &amp; Épaves</p>
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              {addictive.cratesReady} caisse{addictive.cratesReady > 1 ? 's' : ''}
            </p>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSkills}
          className="p-3 rounded-lg border border-[#243047] bg-[#121826] hover:border-[#E5A93B] text-left transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#E5A93B] mb-1.5" />
          <p className="text-xs font-semibold text-[#F8FAFC]">Atouts (1–100)</p>
          <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">{officerPerkPts} pts dispo</p>
        </button>
      </section>
    </div>
  );
}
