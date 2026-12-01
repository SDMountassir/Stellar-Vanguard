import { OFFICER_PERKS, RANKS, RESOURCES, pickRandom, randomId } from './data';
import {
  getCrewEvolutionBonuses,
  getEffectiveRankIndex,
  getGlobalGameplayModifiers,
  getIndependentMonthlyContractIncome,
  grantCrewXpToRoster,
  hydrateVarietyState,
} from './varietySystems';
import {
  ColonyPerkId,
  ColonyState,
  DoubleOrNothingOffer,
  GameState,
  MainTab,
  MissionDifficulty,
  MissionDomain,
  MissionModifier,
  MissionOutcome,
  MonthlyChallenge,
  MonthlyChallengeKind,
  OfficerProfile,
  OperationChainState,
  PlayableMission,
  PromotionCeremonyState,
  PromotionGiftChoice,
  ResourceId,
  SeasonPassState,
  SkillKey,
} from './types';

export const MAX_PERK_LEVEL = 100;

export interface PerkMasteryMilestone {
  level: 25 | 50 | 100;
  title: string;
  boostPct: number;
  credits: number;
  crates: number;
  shards: number;
}

export const PERK_MASTERY_MILESTONES: PerkMasteryMilestone[] = [
  { level: 25, title: 'Palier Spécialiste (Niv. 25)', boostPct: 15, credits: 1500, crates: 1, shards: 0 },
  { level: 50, title: 'Palier Maître (Niv. 50)', boostPct: 35, credits: 4000, crates: 2, shards: 1 },
  { level: 100, title: 'Palier Légende (Niv. 100)', boostPct: 65, credits: 12000, crates: 3, shards: 2 },
];

export function getPerkMasteryMultiplier(level: number): number {
  if (level >= 100) return 1.65;
  if (level >= 50) return 1.35;
  if (level >= 25) return 1.15;
  return 1;
}

export function getPerkMasteryLabel(level: number): string | null {
  if (level >= 100) return 'Légende (+65 %)';
  if (level >= 50) return 'Maître (+35 %)';
  if (level >= 25) return 'Spécialiste (+15 %)';
  return null;
}

export interface ColonyPerkDefinition {
  id: ColonyPerkId;
  name: string;
  unlockColonyLevel: number;
  summary: string;
  perLevelLabel: string;
}

export const COLONY_PERKS: ColonyPerkDefinition[] = [
  {
    id: 'quantum_hydroponics',
    name: 'Hydroponie quantique',
    unlockColonyLevel: 1,
    summary: 'Augmente durablement la production de vivres et la valeur des récoltes de toutes les parcelles.',
    perLevelLabel: '+2,5 % rendement agricole / niv.',
  },
  {
    id: 'deep_core_drilling',
    name: 'Forage profond',
    unlockColonyLevel: 1,
    summary: 'Optimise les extracteurs planétaires et les gisements de duranium et dilithium.',
    perLevelLabel: '+2 % extraction minière / niv.',
  },
  {
    id: 'civic_harmony',
    name: 'Urbanisme harmonieux',
    unlockColonyLevel: 2,
    summary: 'Augmente les taxes locales du village, le moral colonial et la capacité d’accueil.',
    perLevelLabel: '+2 % taxes locales & moral / niv.',
  },
  {
    id: 'orbital_logistics_hub',
    name: 'Logistique orbitale',
    unlockColonyLevel: 3,
    summary: 'Amplifie les revenus de la Base stellaire orbitale et les marges d’export automatique.',
    perLevelLabel: '+2,5 % revenus orbitaux & exports / niv.',
  },
  {
    id: 'planetary_shielding',
    name: 'Bouclier planétaire',
    unlockColonyLevel: 4,
    summary: 'Renforce la sécurité de la colonie et protège contre les tempêtes et raids.',
    perLevelLabel: '+1,5 % sécurité & défense / niv.',
  },
  {
    id: 'colonial_academy',
    name: 'Pôle scientifique colonial',
    unlockColonyLevel: 5,
    summary: 'Accélère la montée en niveau de la colonie et l’XP d’officier générée chaque mois.',
    perLevelLabel: '+3 % XP coloniale & officier / niv.',
  },
];

export const DEFAULT_COLONY_PERK_LEVELS: Record<ColonyPerkId, number> = {
  quantum_hydroponics: 0,
  orbital_logistics_hub: 0,
  deep_core_drilling: 0,
  civic_harmony: 0,
  planetary_shielding: 0,
  colonial_academy: 0,
};

export interface FeatureUnlockMap {
  dashboard: boolean;
  missions: boolean;
  adventures: boolean;
  starmap: boolean;
  shipyard: boolean;
  crew: boolean;
  colony: boolean;
  arcade: boolean;
  log: boolean;
}

export interface NextUnlockMilestone {
  tab: MainTab;
  title: string;
  requirement: string;
  progressPct: number;
}

export function getUnlockedFeatures(state: GameState): FeatureUnlockMap {
  const { officer, ship, colony, crew, addictive } = state;
  const isPioneer = officer.careerMode === 'INDEPENDENT_PIONEER';
  const effRank = getEffectiveRankIndex(officer);

  return {
    dashboard: true,
    missions: true,
    adventures: true,
    starmap: true,
    log: true,
    shipyard: effRank >= 1 || officer.level >= 2 || Boolean(ship) || isPioneer,
    arcade: officer.level >= 3 || effRank >= 1 || (addictive.totalDivesCompleted || 0) > 0,
    crew: Boolean(ship) || effRank >= 2 || officer.level >= 4 || crew.length > 0,
    colony: Boolean(colony) || isPioneer || effRank >= 3 || officer.level >= 5,
  };
}

export function getNextUnlockMilestone(state: GameState): NextUnlockMilestone | null {
  const unlocked = getUnlockedFeatures(state);
  const { officer } = state;

  if (!unlocked.shipyard) {
    return {
      tab: 'shipyard',
      title: 'Chantier spatial & Vaisseau personnel',
      requirement: 'Atteindre le Niveau 2 ou le grade de Second Maître',
      progressPct: Math.min(99, Math.round((officer.xp / Math.max(1, officer.nextLevelXp)) * 100)),
    };
  }
  if (!unlocked.arcade) {
    return {
      tab: 'arcade',
      title: 'Épaves, Cantina & Primes de commandement',
      requirement: 'Atteindre le Niveau 3 (ou Grade Second Maître)',
      progressPct: Math.min(99, Math.round((officer.level / 3) * 100)),
    };
  }
  if (!unlocked.crew) {
    return {
      tab: 'crew',
      title: 'Équipage de passerelle & Expéditions',
      requirement: 'Acquérir un vaisseau personnel ou atteindre le Niveau 4 / Enseigne',
      progressPct: Math.min(99, Math.round((getEffectiveRankIndex(officer) / 2) * 100)),
    };
  }
  if (!unlocked.colony) {
    return {
      tab: 'colony',
      title: 'Colonisation planétaire & Base stellaire',
      requirement: 'Atteindre le Niveau 5, le grade Lieutenant junior, ou devenir Pionnier indépendant',
      progressPct: Math.min(99, Math.round((officer.level / 5) * 100)),
    };
  }
  return null;
}

// ============================================================================
// OFFICER & COLONY PERK LEVELING (1 -> 100) + MASTERY MILESTONES (25/50/100)
// ============================================================================

export function getOfficerPerkLevel(officer: OfficerProfile, perkId: string): number {
  const mapLevel = officer.perkLevels?.[perkId];
  if (typeof mapLevel === 'number' && mapLevel > 0) {
    return Math.min(MAX_PERK_LEVEL, mapLevel);
  }
  return officer.perks.includes(perkId) ? 1 : 0;
}

export function getOfficerPerkUpgradeCost(currentLevel: number): { perkPoints: number; credits: number } {
  const nextLvl = currentLevel + 1;
  if (currentLevel === 0) {
    return { perkPoints: 0, credits: 0 };
  }
  return {
    perkPoints: 1,
    credits: Math.round(140 + nextLvl * 55 + Math.pow(nextLvl, 1.35) * 18),
  };
}

export function getOfficerPerkBonusText(perkId: string, level: number): string {
  const lvl = Math.max(0, Math.min(MAX_PERK_LEVEL, level));
  const m = getPerkMasteryMultiplier(lvl);
  switch (perkId) {
    case 'mission_ace':
      return `+${Math.round(lvl * 2 * m)}% crédits de mission · +${Math.min(45, Math.round(lvl * 0.5 * m))}% réussite`;
    case 'xp_savant':
      return `+${Math.round(lvl * 1.5 * m)}% gains d’XP · +${Math.min(35, Math.floor((lvl / 4) * m))} charge Hyper-Élan`;
    case 'void_prospector':
      return `+${Math.round(lvl * 2.5 * m)}% rendement minier & ressources`;
    case 'silver_tongue':
      return `+${Math.min(60, Math.round(lvl * 0.8 * m))}% marges commerciales & diplomatie`;
    case 'master_shipwright':
      return `-${Math.min(55, Math.round((8 + lvl * 0.4) * m))}% coût chantier & réparations`;
    case 'phaser_overclock':
      return `+${Math.round(lvl * 1.8 * m)}% puissance de combat & récupération`;
    case 'warp_whisperer':
      return `-${Math.min(5, 1 + Math.floor(lvl / 20))} deutérium Warp · -${Math.min(12, Math.floor((lvl / 10) * m))} énergie scan`;
    case 'agrarian_visionary':
      return `+${Math.round(lvl * 2.5 * m)}% rendement récoltes planétaires`;
    case 'starbase_magnate':
      return `+${Math.round(lvl * 2.2 * m)}% revenus de la base stellaire`;
    case 'fleet_tactician':
      return `+${Math.round((220 + lvl * 35) * m).toLocaleString('fr-FR')} CR / escorteur / mois`;
    default:
      return `Niveau ${lvl}/100`;
  }
}

export function getOfficerPerkEffects(officer: OfficerProfile) {
  const missionAce = getOfficerPerkLevel(officer, 'mission_ace');
  const xpSavant = getOfficerPerkLevel(officer, 'xp_savant');
  const voidProspector = getOfficerPerkLevel(officer, 'void_prospector');
  const silverTongue = getOfficerPerkLevel(officer, 'silver_tongue');
  const shipwright = getOfficerPerkLevel(officer, 'master_shipwright');
  const phaser = getOfficerPerkLevel(officer, 'phaser_overclock');
  const warp = getOfficerPerkLevel(officer, 'warp_whisperer');
  const agrarian = getOfficerPerkLevel(officer, 'agrarian_visionary');
  const magnate = getOfficerPerkLevel(officer, 'starbase_magnate');
  const tactician = getOfficerPerkLevel(officer, 'fleet_tactician');

  const mMission = getPerkMasteryMultiplier(missionAce);
  const mXp = getPerkMasteryMultiplier(xpSavant);
  const mMining = getPerkMasteryMultiplier(voidProspector);
  const mTrade = getPerkMasteryMultiplier(silverTongue);
  const mShip = getPerkMasteryMultiplier(shipwright);
  const mPhaser = getPerkMasteryMultiplier(phaser);
  const mWarp = getPerkMasteryMultiplier(warp);
  const mAgri = getPerkMasteryMultiplier(agrarian);
  const mStarbase = getPerkMasteryMultiplier(magnate);
  const mTact = getPerkMasteryMultiplier(tactician);

  return {
    missionCreditsMult: 1 + missionAce * 0.02 * mMission,
    missionSuccessBonus: Math.min(45, Math.round(missionAce * 0.5 * mMission)),
    missionCritBonus: Math.min(20, Math.floor((missionAce / 5) * mMission)),
    xpMult: 1 + xpSavant * 0.015 * mXp,
    overdriveBonusCharge: Math.min(35, Math.floor((xpSavant / 4) * mXp)),
    miningYieldMult: 1 + (voidProspector > 0 ? (0.3 + (voidProspector - 1) * 0.025) * mMining : 0),
    tradeBonusPct: silverTongue > 0 ? Math.min(0.6, (0.07 + silverTongue * 0.004) * mTrade) : 0,
    shipyardDiscountMult: shipwright > 0 ? Math.max(0.45, 1 - (0.18 + (shipwright - 1) * 0.003) * mShip) : 1,
    combatPowerMult: 1 + phaser * 0.018 * mPhaser,
    warpFuelReduction: warp > 0 ? Math.min(5, 1 + Math.floor(warp / 20)) : 0,
    scanEnergyReduction: warp > 0 ? Math.min(12, Math.round((4 + Math.floor(warp / 12)) * mWarp)) : 0,
    farmYieldMult: 1 + (agrarian > 0 ? (0.28 + (agrarian - 1) * 0.025) * mAgri : 0),
    starbaseRevenueMult: 1 + (magnate > 0 ? (0.22 + (magnate - 1) * 0.022) * mStarbase : 0),
    escortIncomePerShip: tactician > 0 ? Math.round((420 + (tactician - 1) * 35) * mTact) : 220,
  };
}

export function upgradeOfficerPerk(
  state: GameState,
  perkId: string,
  steps = 1
): { next: GameState; upgradedBy: number; newLevel: number; milestonesReached: PerkMasteryMilestone[] } | null {
  const def = OFFICER_PERKS.find((p) => p.id === perkId);
  if (!def) return null;
  if (state.officer.level < def.unlockLevel) return null;

  const startLvl = getOfficerPerkLevel(state.officer, perkId);
  let currentLvl = startLvl;
  if (currentLvl >= MAX_PERK_LEVEL) return null;

  let credits = state.officer.credits;
  let perkPoints = state.officer.perkPoints ?? 0;
  let upgradedBy = 0;

  for (let i = 0; i < steps; i++) {
    if (currentLvl >= MAX_PERK_LEVEL) break;
    const cost = getOfficerPerkUpgradeCost(currentLvl);
    if (perkPoints < cost.perkPoints || credits < cost.credits) break;
    perkPoints -= cost.perkPoints;
    credits -= cost.credits;
    currentLvl += 1;
    upgradedBy += 1;
  }

  if (upgradedBy === 0) return null;

  const milestonesReached = PERK_MASTERY_MILESTONES.filter((m) => startLvl < m.level && currentLvl >= m.level);
  let bonusCredits = 0;
  let bonusCrates = 0;
  let bonusShards = 0;
  for (const m of milestonesReached) {
    bonusCredits += m.credits;
    bonusCrates += m.crates;
    bonusShards += m.shards;
  }

  const perks = state.officer.perks.includes(perkId)
    ? state.officer.perks
    : [...state.officer.perks, perkId];

  const nextLevels: Record<string, number> = {
    ...(state.officer.perkLevels || {}),
    [perkId]: currentLvl,
  };

  let nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: credits + bonusCredits,
      perkPoints,
      perks,
      perkLevels: nextLevels,
    },
    addictive: {
      ...state.addictive,
      cratesReady: state.addictive.cratesReady + bonusCrates,
      precursorShards: state.addictive.precursorShards + bonusShards,
    },
  };

  nextState = addSeasonPoints(nextState, upgradedBy * 18 + milestonesReached.length * 90);
  nextState = incrementChallengeProgress(nextState, 'perks', upgradedBy);

  return {
    next: nextState,
    upgradedBy,
    newLevel: currentLvl,
    milestonesReached,
  };
}

// ============================================================================
// COLONY LEVEL & PERKS (1 -> 100)
// ============================================================================

export function hydrateColonyProgression(colony: ColonyState): ColonyState {
  return {
    ...colony,
    level: colony.level ?? 1,
    xp: colony.xp ?? 0,
    nextLevelXp: colony.nextLevelXp ?? 120,
    perkPoints: colony.perkPoints ?? 2,
    perkLevels: {
      ...DEFAULT_COLONY_PERK_LEVELS,
      ...(colony.perkLevels || {}),
    },
  };
}

export function getColonyPerkLevel(colony: ColonyState | null | undefined, perkId: ColonyPerkId): number {
  if (!colony) return 0;
  return Math.min(MAX_PERK_LEVEL, colony.perkLevels?.[perkId] ?? 0);
}

export function getColonyPerkUpgradeCost(currentLevel: number): { perkPoints: number; treasury: number } {
  const nextLvl = currentLevel + 1;
  return {
    perkPoints: 1,
    treasury: Math.round(120 + nextLvl * 50 + Math.pow(nextLvl, 1.3) * 14),
  };
}

export function getColonyPerkBonusText(perkId: ColonyPerkId, level: number): string {
  const lvl = Math.max(0, Math.min(MAX_PERK_LEVEL, level));
  const m = getPerkMasteryMultiplier(lvl);
  switch (perkId) {
    case 'quantum_hydroponics':
      return `+${Math.round(lvl * 2.5 * m)}% vivres & valeur des récoltes`;
    case 'deep_core_drilling':
      return `+${Math.round(lvl * 2 * m)}% extraction de minerais`;
    case 'civic_harmony':
      return `+${Math.round(lvl * 2 * m)}% taxes locales · +${Math.floor((lvl / 5) * m)} capacité d’accueil`;
    case 'orbital_logistics_hub':
      return `+${Math.round(lvl * 2.5 * m)}% revenus base stellaire & export auto`;
    case 'planetary_shielding':
      return `+${Math.min(65, Math.round(lvl * 1.2 * m))}% sécurité coloniale`;
    case 'colonial_academy':
      return `+${Math.round(lvl * 3 * m)}% XP coloniale & +${Math.round(lvl * 4 * m)} XP officier/mois`;
  }
}

export function getColonyPerkEffects(colony: ColonyState | null | undefined) {
  const hydro = getColonyPerkLevel(colony, 'quantum_hydroponics');
  const drill = getColonyPerkLevel(colony, 'deep_core_drilling');
  const civic = getColonyPerkLevel(colony, 'civic_harmony');
  const orbital = getColonyPerkLevel(colony, 'orbital_logistics_hub');
  const shield = getColonyPerkLevel(colony, 'planetary_shielding');
  const academy = getColonyPerkLevel(colony, 'colonial_academy');

  return {
    farmYieldMult: 1 + hydro * 0.025 * getPerkMasteryMultiplier(hydro),
    miningYieldMult: 1 + drill * 0.02 * getPerkMasteryMultiplier(drill),
    taxMult: 1 + civic * 0.02 * getPerkMasteryMultiplier(civic),
    extraHousing: Math.floor((civic / 5) * getPerkMasteryMultiplier(civic)),
    orbitalExportMult: 1 + orbital * 0.025 * getPerkMasteryMultiplier(orbital),
    securityBonus: Math.min(65, Math.round(shield * 1.2 * getPerkMasteryMultiplier(shield))),
    colonyXpMult: 1 + academy * 0.03 * getPerkMasteryMultiplier(academy),
    extraOfficerXp: Math.round(academy * 4 * getPerkMasteryMultiplier(academy)),
  };
}

export function grantColonyXp(colony: ColonyState, rawXp: number): { colony: ColonyState; levelsGained: number } {
  const hydrated = hydrateColonyProgression(colony);
  const effects = getColonyPerkEffects(hydrated);
  let xp = (hydrated.xp ?? 0) + Math.round(rawXp * effects.colonyXpMult);
  let level = hydrated.level ?? 1;
  let nextLevelXp = hydrated.nextLevelXp ?? 120;
  let perkPoints = hydrated.perkPoints ?? 0;
  let levelsGained = 0;

  while (xp >= nextLevelXp) {
    xp -= nextLevelXp;
    level += 1;
    perkPoints += 2;
    levelsGained += 1;
    nextLevelXp = Math.round(120 * Math.pow(1.18, level - 1));
  }

  return {
    colony: {
      ...hydrated,
      level,
      xp,
      nextLevelXp,
      perkPoints,
    },
    levelsGained,
  };
}

export function upgradeColonyPerk(
  state: GameState,
  perkId: ColonyPerkId,
  steps = 1
): { next: GameState; upgradedBy: number; newLevel: number; milestonesReached: PerkMasteryMilestone[] } | null {
  if (!state.colony) return null;
  const def = COLONY_PERKS.find((p) => p.id === perkId);
  if (!def) return null;

  const col = hydrateColonyProgression(state.colony);
  if ((col.level ?? 1) < def.unlockColonyLevel) return null;

  const startLvl = getColonyPerkLevel(col, perkId);
  let currentLvl = startLvl;
  if (currentLvl >= MAX_PERK_LEVEL) return null;

  let perkPoints = col.perkPoints ?? 0;
  let treasury = col.treasury;
  let officerCredits = state.officer.credits;
  let upgradedBy = 0;

  for (let i = 0; i < steps; i++) {
    if (currentLvl >= MAX_PERK_LEVEL) break;
    const cost = getColonyPerkUpgradeCost(currentLvl);
    if (perkPoints < cost.perkPoints) break;
    if (treasury >= cost.treasury) {
      treasury -= cost.treasury;
    } else if (treasury + officerCredits >= cost.treasury) {
      const rem = cost.treasury - treasury;
      treasury = 0;
      officerCredits -= rem;
    } else {
      break;
    }
    perkPoints -= cost.perkPoints;
    currentLvl += 1;
    upgradedBy += 1;
  }

  if (upgradedBy === 0) return null;

  const milestonesReached = PERK_MASTERY_MILESTONES.filter((m) => startLvl < m.level && currentLvl >= m.level);
  let bonusTreasury = 0;
  let bonusCrates = 0;
  let bonusShards = 0;
  for (const m of milestonesReached) {
    bonusTreasury += m.credits;
    bonusCrates += m.crates;
    bonusShards += m.shards;
  }

  let nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: officerCredits,
    },
    colony: {
      ...col,
      treasury: treasury + bonusTreasury,
      perkPoints,
      perkLevels: {
        ...(col.perkLevels || DEFAULT_COLONY_PERK_LEVELS),
        [perkId]: currentLvl,
      },
    },
    addictive: {
      ...state.addictive,
      cratesReady: state.addictive.cratesReady + bonusCrates,
      precursorShards: state.addictive.precursorShards + bonusShards,
    },
  };

  nextState = addSeasonPoints(nextState, upgradedBy * 18 + milestonesReached.length * 90);
  nextState = incrementChallengeProgress(nextState, 'perks', upgradedBy);

  return {
    next: nextState,
    upgradedBy,
    newLevel: currentLvl,
    milestonesReached,
  };
}

// ============================================================================
// PROMOTION GIFTS & CEREMONY SEQUENCE
// ============================================================================

interface RankGiftTemplate {
  title: string;
  badgeName: string;
  credits: number;
  skillPoints: number;
  perkPoints: number;
  crates: number;
  shards: number;
  resources: Partial<Record<ResourceId, number>>;
  unlockedFeature?: string;
}

const RANK_PROMOTION_GIFTS: Record<number, RankGiftTemplate> = {
  1: {
    title: 'Coffret de Brevet — Second Maître',
    badgeName: 'Barrette de Pont Argentée',
    credits: 950,
    skillPoints: 3,
    perkPoints: 3,
    crates: 1,
    shards: 0,
    resources: { duranium: 4, deuterium: 6 },
    unlockedFeature: 'Débloque le Chantier spatial, la Navette Runabout et Épaves & Cantina !',
  },
  2: {
    title: 'Coffret d’Officier — Enseigne',
    badgeName: 'Étoile d’Enseigne de la Flotte',
    credits: 1650,
    skillPoints: 3,
    perkPoints: 4,
    crates: 1,
    shards: 1,
    resources: { tritanium: 5, deuterium: 8, duranium: 4 },
    unlockedFeature: 'Débloque la Corvette éclaireuse et l’Équipage de passerelle !',
  },
  3: {
    title: 'Coffret d’Opérations — Lieutenant junior',
    badgeName: 'Médaille d’Exploration Frontalière',
    credits: 2600,
    skillPoints: 4,
    perkPoints: 5,
    crates: 2,
    shards: 1,
    resources: { dilithium: 3, tritanium: 6, isolinear: 3 },
    unlockedFeature: 'Débloque la section Colonisation & les Missions de palier supérieur !',
  },
  4: {
    title: 'Coffret de Commandement — Lieutenant',
    badgeName: 'Croix de Quart Supérieur',
    credits: 4200,
    skillPoints: 4,
    perkPoints: 6,
    crates: 2,
    shards: 1,
    resources: { dilithium: 5, isolinear: 5, deuterium: 10 },
    unlockedFeature: 'Débloque la Frégate d’exploration & la pension de retraite de 25 % !',
  },
  5: {
    title: 'Coffret d’État-Major — Lieutenant-Commandant',
    badgeName: 'Insigne d’Officier en Second',
    credits: 6500,
    skillPoints: 5,
    perkPoints: 8,
    crates: 2,
    shards: 2,
    resources: { dilithium: 6, isolinear: 6, tritanium: 8 },
    unlockedFeature: 'Accès aux expéditions profondes de la Bordure Valkyrie !',
  },
  6: {
    title: 'Coffret de Vaisseau Capital — Commandant',
    badgeName: 'Aigle de Commandement Orbital',
    credits: 9800,
    skillPoints: 5,
    perkPoints: 10,
    crates: 3,
    shards: 2,
    resources: { dilithium: 8, isolinear: 8, biosamples: 6 },
    unlockedFeature: 'Débloque le Croiseur lourd et les Missions Légendaires !',
  },
  7: {
    title: 'Coffret de Capitaine — Capitaine',
    badgeName: 'Sceau Souverain de Passerelle',
    credits: 14500,
    skillPoints: 6,
    perkPoints: 12,
    crates: 3,
    shards: 3,
    resources: { dilithium: 10, isolinear: 10, tritanium: 12 },
    unlockedFeature: 'Pleine autorité diplomatique et commandement de vaisseau capital !',
  },
  8: {
    title: 'Coffret d’Amirauté — Contre-Amiral',
    badgeName: 'Étoiles de Contre-Amiral',
    credits: 22000,
    skillPoints: 7,
    perkPoints: 15,
    crates: 4,
    shards: 3,
    resources: { dilithium: 14, isolinear: 14, duranium: 16 },
    unlockedFeature: 'Débloque le Vaisseau Amiral Souverain et les Escorteurs ailiers !',
  },
  9: {
    title: 'Coffret Suprême — Amiral de la Flotte',
    badgeName: 'Couronne Stellaire Suprême',
    credits: 35000,
    skillPoints: 10,
    perkPoints: 20,
    crates: 5,
    shards: 4,
    resources: { dilithium: 20, isolinear: 20, tritanium: 20, deuterium: 25 },
    unlockedFeature: 'Sommet absolu du Haut Commandement galactique !',
  },
};

export function createPromotionCeremony(fromRankIndex: number, toRankIndex: number): PromotionCeremonyState {
  const baseGift = RANK_PROMOTION_GIFTS[toRankIndex] || RANK_PROMOTION_GIFTS[1];
  const mult = Math.max(1, toRankIndex);

  const bonusChoices: PromotionGiftChoice[] = [
    {
      id: 'bonus_treasury',
      label: 'Dotation financière du Commandement',
      description: `Recevez immédiatement +${(mult * 900).toLocaleString('fr-FR')} CR supplémentaires sur votre compte.`,
      credits: mult * 900,
    },
    {
      id: 'bonus_mastery',
      label: 'Archives tactiques & Maîtrise d’atouts',
      description: `Recevez +${3 + Math.floor(mult * 0.8)} Points d’Atout (Niv. 1–100) et +${mult * 140} XP bonus.`,
      perkPoints: 3 + Math.floor(mult * 0.8),
      xp: mult * 140,
    },
    {
      id: 'bonus_precursor',
      label: 'Colis logistique & Reliques',
      description: `Recevez +${1 + Math.floor(mult / 4)} Caisse(s) de ravitaillement, +1 Éclat Précurseur et +${2 + mult} Cristaux de dilithium.`,
      crates: 1 + Math.floor(mult / 4),
      shards: 1,
      resources: { dilithium: 2 + mult, isolinear: 1 + Math.floor(mult / 2) },
    },
  ];

  return {
    fromRankIndex,
    toRankIndex,
    baseGift: {
      ...baseGift,
      resources: { ...baseGift.resources },
    },
    bonusChoices,
    chosenBonusId: null,
  };
}

export function getPromotionGiftPreview(toRankIndex: number): RankGiftTemplate {
  return RANK_PROMOTION_GIFTS[toRankIndex] || RANK_PROMOTION_GIFTS[1];
}

// ============================================================================
// PROCEDURAL RANDOM MISSIONS + MODIFIERS + FLASH ALERT + 3-STEP CHAINS
// ============================================================================

export const MISSION_DIFFICULTY_META: Record<
  MissionDifficulty,
  { name: string; badge: string; minLevel: number; color: string; rewardMult: number }
> = {
  1: { name: 'Niv. I — Facile', badge: 'Recrue', minLevel: 1, color: '#34D399', rewardMult: 1 },
  2: { name: 'Niv. II — Standard', badge: 'Opérationnel', minLevel: 3, color: '#38BDF8', rewardMult: 1.75 },
  3: { name: 'Niv. III — Difficile', badge: 'Vétéran', minLevel: 6, color: '#E5A93B', rewardMult: 2.9 },
  4: { name: 'Niv. IV — Élite', badge: 'Commando', minLevel: 10, color: '#FB923C', rewardMult: 4.6 },
  5: { name: 'Niv. V — Légendaire', badge: 'Oméga', minLevel: 15, color: '#F87171', rewardMult: 7.2 },
};

export function getUnlockedMissionTiers(officerLevel: number): MissionDifficulty[] {
  const tiers: MissionDifficulty[] = [1, 2, 3, 4, 5];
  return tiers.filter((t) => officerLevel >= MISSION_DIFFICULTY_META[t].minLevel);
}

export function getNextMissionTierUnlock(officerLevel: number): { tier: MissionDifficulty; minLevel: number; name: string } | null {
  const tiers: MissionDifficulty[] = [1, 2, 3, 4, 5];
  const next = tiers.find((t) => officerLevel < MISSION_DIFFICULTY_META[t].minLevel);
  if (!next) return null;
  return {
    tier: next,
    minLevel: MISSION_DIFFICULTY_META[next].minLevel,
    name: MISSION_DIFFICULTY_META[next].name,
  };
}

const MISSION_MODIFIERS: MissionModifier[] = [
  {
    id: 'ion_storm',
    label: 'Tempête ionique',
    summary: '+45 % XP',
    xpMult: 1.45,
  },
  {
    id: 'express_bounty',
    label: 'Prime express',
    summary: '+60 % CR',
    creditsMult: 1.6,
  },
  {
    id: 'guaranteed_crate',
    label: 'Convoi blindé',
    summary: 'Caisse garantie',
    guaranteedCrate: true,
  },
  {
    id: 'mastery_surge',
    label: 'Données tactiques',
    summary: '+1 Pt Atout bonus',
    bonusPerkPoints: 1,
  },
  {
    id: 'low_energy',
    label: 'Fenêtre orbitale',
    summary: '-35 % Énergie',
    energyDiscount: 0.35,
  },
  {
    id: 'rich_vein',
    label: 'Filon pur',
    summary: '×2 ressources',
    resourceMult: 2,
  },
];

interface ProceduralOp {
  verb: string;
  briefing: (loc: string) => string;
  statKey: SkillKey;
  resourceId: ResourceId;
  isCombatSpace?: boolean;
}

const SPACE_OPS: ProceduralOp[] = [
  {
    verb: 'Patrouille orbitale',
    briefing: (loc) => `Balayage actif des couloirs commerciaux et assistance aux cargos près de ${loc}.`,
    statKey: 'command',
    resourceId: 'deuterium',
  },
  {
    verb: 'Récupération de balise',
    briefing: (loc) => `Manœuvre de précision pour extraire blindage et noyaux intacts autour de ${loc}.`,
    statKey: 'engineering',
    resourceId: 'tritanium',
  },
  {
    verb: 'Escorte de convoi',
    briefing: (loc) => `Protégez une flottille marchande contre des éclaireurs pirates dans ${loc}.`,
    statKey: 'tactics',
    resourceId: 'tritanium',
    isCombatSpace: true,
  },
  {
    verb: 'Sondage subspatial',
    briefing: (loc) => `Calibrez vos capteurs longue portée face aux distorsions de ${loc}.`,
    statKey: 'science',
    resourceId: 'isolinear',
  },
  {
    verb: 'Interception de corsaire',
    briefing: (loc) => `Traquez et neutralisez un raider hostile qui rançonne les routes de ${loc}.`,
    statKey: 'tactics',
    resourceId: 'isolinear',
    isCombatSpace: true,
  },
  {
    verb: 'Stabilisation de réacteur',
    briefing: (loc) => `Remorquez une épave en surcharge Warp avant effondrement dans ${loc}.`,
    statKey: 'engineering',
    resourceId: 'deuterium',
  },
  {
    verb: 'Médiation de blocus',
    briefing: (loc) => `Imposez un couloir neutre sous tension diplomatique autour de ${loc}.`,
    statKey: 'diplomacy',
    resourceId: 'dilithium',
  },
  {
    verb: 'Assaut sur flottille renégate',
    briefing: (loc) => `Brisez la formation hostile défendant un relais stratégique dans ${loc}.`,
    statKey: 'command',
    resourceId: 'dilithium',
    isCombatSpace: true,
  },
];

const SPACE_LOCATIONS = [
  'la Ceinture de Sol',
  'la Nébuleuse Azur',
  'le Relais Valkyrie',
  'l’Anneau de Cobalt',
  'la Faille d’Obsidienne',
  'le Nuage d’Orion',
  'l’Orbite d’Aurelia',
  'le Gouffre d’Oméga',
  'la Dérive de Cryos',
  'le Secteur Cassiopée',
];

const GROUND_OPS: ProceduralOp[] = [
  {
    verb: 'Relevé géologique',
    briefing: (loc) => `Déploiement d’une équipe au sol pour cartographier des veines riches sur ${loc}.`,
    statKey: 'science',
    resourceId: 'duranium',
  },
  {
    verb: 'Médiation frontalière',
    briefing: (loc) => `Rencontre directe avec des représentants locaux pour sécuriser un accord sur ${loc}.`,
    statKey: 'diplomacy',
    resourceId: 'biosamples',
  },
  {
    verb: 'Sauvetage exo-biologique',
    briefing: (loc) => `Atterrissage sous tempête pour évacuer une équipe scientifique isolée sur ${loc}.`,
    statKey: 'command',
    resourceId: 'biosamples',
  },
  {
    verb: 'Relance de générateur minier',
    briefing: (loc) => `Neutralisez des drones déréglés et réactivez la foreuse principale sur ${loc}.`,
    statKey: 'engineering',
    resourceId: 'dilithium',
  },
  {
    verb: 'Infiltration de bunker pirate',
    briefing: (loc) => `Opération commando rapide pour récupérer des codes cryptés sur ${loc}.`,
    statKey: 'tactics',
    resourceId: 'duranium',
  },
  {
    verb: 'Fouille de ruines cristallines',
    briefing: (loc) => `Explorez des galeries souterraines actives et déchiffrez les monolithes de ${loc}.`,
    statKey: 'science',
    resourceId: 'dilithium',
  },
  {
    verb: 'Extraction en cratère actif',
    briefing: (loc) => `Descente en scaphandre renforcé pour récolter du minerai pur sur ${loc}.`,
    statKey: 'engineering',
    resourceId: 'tritanium',
  },
  {
    verb: 'Défense d’avant-poste',
    briefing: (loc) => `Prenez le commandement tactique au sol pour repousser un raid sur ${loc}.`,
    statKey: 'tactics',
    resourceId: 'duranium',
  },
];

const GROUND_LOCATIONS = [
  'Nouvel Éden IV',
  'Vesperia Prime',
  'la Lune de Kael',
  'Cérès-9',
  'le Canyon de Silice',
  'Aurelia Surface',
  'la Caldeira de Vulcain',
  'le Plateau Glaciaire',
  'la Citadelle Valkyr',
  'le Sanctuaire d’Émeraude',
];

export function generateSingleRandomMission(
  officerLevel: number,
  domain: MissionDomain,
  forcedTier?: MissionDifficulty,
  options?: { isFlashAlert?: boolean; forceModifier?: boolean }
): PlayableMission {
  const unlockedTiers = getUnlockedMissionTiers(officerLevel);
  const highestUnlocked = unlockedTiers[unlockedTiers.length - 1] || 1;
  const tier: MissionDifficulty = forcedTier && unlockedTiers.includes(forcedTier)
    ? forcedTier
    : options?.isFlashAlert
    ? highestUnlocked
    : pickRandom(unlockedTiers);

  const meta = MISSION_DIFFICULTY_META[tier];
  const op = domain === 'space' ? pickRandom(SPACE_OPS) : pickRandom(GROUND_OPS);
  const loc = domain === 'space' ? pickRandom(SPACE_LOCATIONS) : pickRandom(GROUND_LOCATIONS);

  const isFlashAlert = Boolean(options?.isFlashAlert);
  const hasMod = isFlashAlert || options?.forceModifier || Math.random() < 0.62;
  const modifier = hasMod ? pickRandom(MISSION_MODIFIERS) : undefined;

  const levelScale = 1 + Math.max(0, officerLevel - 1) * 0.045;
  const flashMult = isFlashAlert ? 1.85 : 1;
  const crMult = (modifier?.creditsMult ?? 1) * flashMult;
  const xpMult = (modifier?.xpMult ?? 1) * (isFlashAlert ? 1.65 : 1);
  const resMult = (modifier?.resourceMult ?? 1) * (isFlashAlert ? 2 : 1);

  const baseEnergy = 14 + tier * 4;
  const energyCost = modifier?.energyDiscount
    ? Math.max(8, Math.round(baseEnergy * (1 - modifier.energyDiscount)))
    : baseEnergy;
  const fuelCost = domain === 'space' ? Math.max(1, tier) : 0;

  const rewardCredits = Math.round((340 + tier * 250) * meta.rewardMult * levelScale * crMult);
  const rewardXp = Math.round((90 + tier * 58) * meta.rewardMult * xpMult);
  const rewardStanding = Math.round((18 + tier * 16) * (isFlashAlert ? 1.5 : 1));
  const rewardPerkPoints = (tier >= 4 ? 2 : 1) + (modifier?.bonusPerkPoints ?? 0) + (isFlashAlert ? 1 : 0);
  const crateChancePct = modifier?.guaranteedCrate || isFlashAlert ? 100 : Math.min(100, 15 + tier * 17);
  const shardChancePct = isFlashAlert ? Math.min(100, 35 + tier * 12) : tier >= 3 ? (tier - 2) * 20 : 8;

  return {
    id: randomId(isFlashAlert ? 'flash' : 'mis'),
    title: isFlashAlert ? `Alerte Flash · ${op.verb}` : `${op.verb} — ${loc}`,
    briefing: op.briefing(loc),
    domain,
    difficulty: tier,
    statKey: op.statKey,
    minLevel: meta.minLevel,
    energyCost,
    fuelCost,
    rewardCredits,
    rewardXp,
    rewardStanding,
    rewardPerkPoints,
    rewardResource: { id: op.resourceId, qty: Math.max(1, Math.round(1.5 * tier * resMult)) },
    crateChancePct,
    shardChancePct,
    isCombatSpace: op.isCombatSpace && tier >= 2,
    completed: false,
    isFlashAlert,
    modifier,
  };
}

/**
 * Strictly generates ONLY missions unlocked for the current officer level:
 * 1 golden Flash Alert + 6 balanced random Space & Ground contracts.
 */
export function generatePlayableMissions(officerLevel: number): PlayableMission[] {
  const unlockedTiers = getUnlockedMissionTiers(officerLevel);
  const result: PlayableMission[] = [];

  // 1 Monthly Golden Flash Alert
  const flashDomain: MissionDomain = Math.random() > 0.5 ? 'space' : 'ground';
  result.push(generateSingleRandomMission(officerLevel, flashDomain, undefined, { isFlashAlert: true }));

  // 6 balanced Space & Ground contracts distributed across unlocked tiers
  const domains: MissionDomain[] = ['space', 'ground', 'space', 'ground', 'space', 'ground'];
  for (let i = 0; i < domains.length; i++) {
    const tier = unlockedTiers[i % unlockedTiers.length] || 1;
    result.push(generateSingleRandomMission(officerLevel, domains[i], tier));
  }

  return result;
}

// ============================================================================
// 3-STEP OPERATION CHAINS (ESCALATING BOSS / EXTRACTION CAMPAIGNS)
// ============================================================================

const CHAIN_TEMPLATES: {
  title: string;
  domain: MissionDomain;
  steps: { title: string; briefing: string; statKey: SkillKey }[];
}[] = [
  {
    title: 'Traque du Syndicat Fantôme',
    domain: 'space',
    steps: [
      {
        title: 'Étape 1/3 · Décryptage de balise',
        briefing: 'Interceptez les transmissions d’un relais pirate caché pour localiser leur flotte.',
        statKey: 'science',
      },
      {
        title: 'Étape 2/3 · Embuscade en champ d’astéroïdes',
        briefing: 'Neutralisez les corvettes d’escorte avant qu’elles n’alertent le vaisseau-mère.',
        statKey: 'tactics',
      },
      {
        title: 'Étape 3/3 · Capture du Vaisseau-Mère',
        briefing: 'Assaut final coordonné pour saisir le coffre-fort du Syndicat !',
        statKey: 'command',
      },
    ],
  },
  {
    title: 'Expédition du Monolithe Précurseur',
    domain: 'ground',
    steps: [
      {
        title: 'Étape 1/3 · Débarquement en cratère',
        briefing: 'Établissez un périmètre sécurisé autour de l’entrée souterraine.',
        statKey: 'engineering',
      },
      {
        title: 'Étape 2/3 · Chambres de résonance',
        briefing: 'Désarmez les sentinelles antiques et décodez les glyphes énergétiques.',
        statKey: 'science',
      },
      {
        title: 'Étape 3/3 · Extraction du Sanctuaire',
        briefing: 'Récupérez la relique centrale avant l’effondrement de la voûte !',
        statKey: 'command',
      },
    ],
  },
  {
    title: 'Opération Corridor d’Or',
    domain: 'space',
    steps: [
      {
        title: 'Étape 1/3 · Accord de transit',
        briefing: 'Négociez les codes prioritaires auprès des capitaines marchands de la frontière.',
        statKey: 'diplomacy',
      },
      {
        title: 'Étape 2/3 · Forçage du blocus',
        briefing: 'Escortez le super-cargo à travers la ceinture de mines ioniques.',
        statKey: 'engineering',
      },
      {
        title: 'Étape 3/3 · Livraison Royale & Prime',
        briefing: 'Repoussez le raid final et encaissez la prime légendaire du consortium !',
        statKey: 'tactics',
      },
    ],
  },
];

function buildChainStep(
  id: string,
  tplIndex: number,
  officerLevel: number,
  difficulty: MissionDifficulty,
  step: 1 | 2 | 3
): OperationChainState {
  const tpl = CHAIN_TEMPLATES[tplIndex % CHAIN_TEMPLATES.length];
  const s = tpl.steps[step - 1];
  const meta = MISSION_DIFFICULTY_META[difficulty];
  const stepMult = step === 1 ? 1.15 : step === 2 ? 1.85 : 3.2;
  const levelScale = 1 + Math.max(0, officerLevel - 1) * 0.05;

  return {
    id,
    title: tpl.title,
    domain: tpl.domain,
    difficulty,
    step,
    stepTitle: s.title,
    stepBriefing: s.briefing,
    statKey: s.statKey,
    energyCost: Math.max(12, 12 + difficulty * 3 + step * 3),
    fuelCost: tpl.domain === 'space' ? Math.max(1, difficulty) : 0,
    rewardCredits: Math.round((420 + difficulty * 260) * meta.rewardMult * stepMult * levelScale),
    rewardXp: Math.round((110 + difficulty * 60) * meta.rewardMult * stepMult),
    rewardPerkPoints: step === 3 ? 2 + Math.floor(difficulty / 2) : 1,
    finalCrateCount: difficulty >= 3 ? 2 : 1,
  };
}

export function generateOperationChain(officerLevel: number): OperationChainState {
  const unlocked = getUnlockedMissionTiers(officerLevel);
  const difficulty = unlocked[unlocked.length - 1] || 1;
  const tplIndex = Math.floor(Math.random() * CHAIN_TEMPLATES.length);
  return buildChainStep(`${randomId('chain')}_${tplIndex}`, tplIndex, officerLevel, difficulty, 1);
}

// ============================================================================
// COMBO, CRITICAL HIT, MODE NOVA x3 & MISSION EXECUTION
// ============================================================================

export function getComboMultiplier(streak: number): number {
  if (streak >= 10) return 2.5;
  if (streak >= 7) return 2.0;
  if (streak >= 5) return 1.7;
  if (streak >= 3) return 1.4;
  if (streak >= 1) return 1.15;
  return 1.0;
}

export function getCriticalHitChance(state: GameState): number {
  const streak = state.addictive.commandStreak || 0;
  const perkFx = getOfficerPerkEffects(state.officer);
  const globalMods = getGlobalGameplayModifiers(state);
  return Math.min(75, Math.round(14 + streak * 2.5 + perkFx.missionCritBonus + globalMods.critBonusPct));
}

export function getMissionSuccessChance(state: GameState, mission: Pick<PlayableMission, 'statKey' | 'domain' | 'difficulty'>): number {
  const statVal = state.officer.stats[mission.statKey];
  const perkEffects = getOfficerPerkEffects(state.officer);
  const crewFx = getCrewEvolutionBonuses(state.crew);
  const shipBonus =
    mission.domain === 'space' && state.ship
      ? 6 + state.ship.modules.weapons * 2 + state.ship.modules.shields * 2
      : 0;
  const crewBonus = Math.min(20, state.crew.length * 3 + crewFx.missionSuccessBonus);
  const overdriveLeft = state.addictive.overdriveActionsLeft || 0;
  const overdriveTier = state.addictive.overdriveTier || 2;
  const overdriveBonus = overdriveLeft > 0 ? (overdriveTier === 3 ? 20 : 15) : 0;
  const difficultyTarget = 12 + mission.difficulty * 14;

  const base =
    64 +
    (statVal - difficultyTarget) * 1.35 +
    shipBonus +
    crewBonus +
    perkEffects.missionSuccessBonus +
    overdriveBonus;

  return Math.max(28, Math.min(98, Math.round(base)));
}

export function getEffectiveMissionEnergyCost(state: GameState, mission: Pick<PlayableMission, 'energyCost'>): number {
  const perkEffects = getOfficerPerkEffects(state.officer);
  const globalMods = getGlobalGameplayModifiers(state);
  const baseCost = Math.max(8, mission.energyCost - Math.floor(perkEffects.scanEnergyReduction / 2));
  return Math.max(6, Math.round(baseCost * globalMods.missionEnergyMult));
}

export function getEffectiveMissionFuelCost(state: GameState, mission: Pick<PlayableMission, 'domain' | 'fuelCost'>): number {
  if (mission.domain !== 'space' || !state.ship) return 0;
  const perkEffects = getOfficerPerkEffects(state.officer);
  const globalMods = getGlobalGameplayModifiers(state);
  const discounted = Math.max(1, mission.fuelCost - perkEffects.warpFuelReduction);
  return Math.max(1, Math.round(discounted * (1 - globalMods.fuelDiscountPct / 100)));
}

export function executePlayableMission(
  state: GameState,
  missionId: string,
  grantXpFn: (officer: OfficerProfile, rawXp: number, hasChronos: boolean) => OfficerProfile,
  cargoCap: number,
  options?: { miniGameWon?: boolean; miniGamePlayed?: boolean }
): { next: GameState; outcome: MissionOutcome } | null {
  const missions = state.availableMissions || [];
  const mission = missions.find((m) => m.id === missionId);
  if (!mission || mission.completed) return null;
  if (state.officer.level < mission.minLevel) return null;

  const energyCost = getEffectiveMissionEnergyCost(state, mission);
  const fuelCost = getEffectiveMissionFuelCost(state, mission);
  if (state.officer.energy < energyCost) return null;
  if (fuelCost > 0 && state.resources.deuterium < fuelCost) return null;

  const chance = getMissionSuccessChance(state, mission);
  const succeeded = options?.miniGamePlayed
    ? Boolean(options.miniGameWon)
    : Math.random() * 100 <= chance;
  const critChance = getCriticalHitChance(state);
  const isCritical = succeeded && Math.random() * 100 <= critChance;

  const perkEffects = getOfficerPerkEffects(state.officer);
  const globalMods = getGlobalGameplayModifiers(state);
  const miniGameMult = options?.miniGameWon ? 1.5 : 1;
  const overdriveLeft = state.addictive.overdriveActionsLeft || 0;
  const overdriveActive = overdriveLeft > 0;
  const overdriveTier: 2 | 3 = state.addictive.overdriveTier === 3 ? 3 : 2;
  const overdriveMult = overdriveActive ? overdriveTier : 1;

  const streak = state.addictive.commandStreak || 0;
  const nextStreak = succeeded ? streak + 1 : 0;
  const comboMult = getComboMultiplier(streak);
  const critMult = isCritical ? 2 : 1;

  const creditsEarned = succeeded
    ? Math.round(
        mission.rewardCredits *
          perkEffects.missionCreditsMult *
          globalMods.missionCreditsMult *
          comboMult *
          overdriveMult *
          critMult *
          miniGameMult
      )
    : Math.round(mission.rewardCredits * 0.25);
  const xpEarned = succeeded
    ? Math.round(
        mission.rewardXp *
          perkEffects.xpMult *
          globalMods.missionXpMult *
          overdriveMult *
          (isCritical ? 1.5 : 1) *
          miniGameMult
      )
    : Math.round(mission.rewardXp * 0.4);
  const standingEarned = succeeded ? Math.round(mission.rewardStanding * (isCritical ? 1.5 : 1)) : 4;
  const perkPointsEarned = succeeded ? mission.rewardPerkPoints + (isCritical ? 1 : 0) : 0;
  const seasonPointsEarned = succeeded
    ? Math.round(
        (35 + mission.difficulty * 22) *
          (isCritical ? 1.5 : 1) *
          (mission.isFlashAlert ? 1.6 : 1) *
          (options?.miniGameWon ? 1.3 : 1)
      )
    : 12;

  const resources = { ...state.resources };
  if (fuelCost > 0) {
    resources.deuterium = Math.max(0, resources.deuterium - fuelCost);
  }

  let resourceEarned: { id: ResourceId; qty: number } | undefined;
  if (succeeded && mission.rewardResource) {
    const used = Object.values(resources).reduce((s, v) => s + v, 0);
    const boostedQty = Math.max(1, Math.round(mission.rewardResource.qty * perkEffects.miningYieldMult * (isCritical ? 1.5 : 1)));
    const addable = Math.min(boostedQty, Math.max(0, cargoCap - used));
    if (addable > 0) {
      resources[mission.rewardResource.id] += addable;
      resourceEarned = { id: mission.rewardResource.id, qty: addable };
    }
  }

  // Mode Nova 3rd action guarantees a crate!
  const novaFinalCrate = overdriveActive && overdriveTier === 3 && overdriveLeft === 1 && succeeded;
  const crateEarned =
    succeeded && (novaFinalCrate || isCritical || Math.random() * 100 <= mission.crateChancePct);
  const shardEarned = succeeded && Math.random() * 100 <= mission.shardChancePct + (isCritical ? 18 : 0);

  const hasChronos = Boolean(state.ship?.artifacts.includes('chronos_sextant'));
  let officer: OfficerProfile = {
    ...state.officer,
    energy: Math.max(0, state.officer.energy - energyCost),
    credits: state.officer.credits + creditsEarned,
    standing: state.officer.standing + standingEarned,
    perkPoints: (state.officer.perkPoints ?? 0) + perkPointsEarned,
    health: succeeded ? state.officer.health : Math.max(20, state.officer.health - (4 + mission.difficulty * 2)),
    careerStats: {
      ...state.officer.careerStats,
      awayMissions: state.officer.careerStats.awayMissions + (mission.domain === 'ground' ? 1 : 0),
      battlesWon: state.officer.careerStats.battlesWon + (mission.domain === 'space' && succeeded ? 1 : 0),
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + creditsEarned),
    },
  };
  officer = grantXpFn(officer, xpEarned, hasChronos);

  // Bridge crew evolves automatically on every mission!
  const crewXpGain = Math.round(
    (succeeded ? 24 + mission.difficulty * 14 : 10) *
      globalMods.crewXpMult *
      (options?.miniGameWon ? 1.4 : 1)
  );
  const crewProgression = grantCrewXpToRoster(state.crew, crewXpGain, succeeded);
  const crewLevelNote =
    crewProgression.leveledUpNames.length > 0
      ? ` Évolution équipage : ${crewProgression.leveledUpNames.join(', ')} !`
      : '';

  const chargeGain = (succeeded ? (isCritical ? 36 : 24) : 12) + perkEffects.overdriveBonusCharge;
  const nextOverdriveActions = overdriveActive ? Math.max(0, overdriveLeft - 1) : 0;
  const nextOverdriveCharge = overdriveActive
    ? state.addictive.overdriveCharge || 0
    : Math.min(100, (state.addictive.overdriveCharge || 0) + chargeGain);

  const modeTag = overdriveActive ? (overdriveTier === 3 ? ' · Mode Nova ×3' : ' · Hyper-Élan ×2') : '';
  const miniTag = options?.miniGameWon ? ' · Défi Tactique ×1,5' : '';
  const critTag = isCritical ? ' COUP CRITIQUE ×2 !' : '';
  const summary = succeeded
    ? mission.domain === 'space'
      ? `Opération spatiale réussie${options?.miniGameWon ? ' via défi interactif' : ` (${chance} % de chances)`}.${critTag} Butin complet encaissé${modeTag}${miniTag}.${crewLevelNote}`
      : `Mission sur terrain accomplie${options?.miniGameWon ? ' via défi interactif' : ` (${chance} % de chances)`}.${critTag} Objectifs validés${modeTag}${miniTag}.${crewLevelNote}`
    : `Objectif partiellement compromis malgré une extraction ordonnée. Prime de risque réduite versée.`;

  const outcome: MissionOutcome = {
    missionId: mission.id,
    title: mission.title,
    domain: mission.domain,
    difficulty: mission.difficulty,
    succeeded,
    summary,
    creditsEarned,
    xpEarned,
    standingEarned,
    perkPointsEarned,
    resourceEarned,
    crateEarned,
    shardEarned,
    overdriveBoosted: overdriveActive,
    overdriveTier: overdriveActive ? overdriveTier : undefined,
    isCritical,
    modifierLabel: mission.modifier ? `${mission.modifier.label} (${mission.modifier.summary})` : undefined,
    isFlashAlert: mission.isFlashAlert,
    seasonPointsEarned,
    comboMultiplier: comboMult,
  };

  // Hide completed mission immediately and spawn a fresh random replacement (unless Flash Alert)
  const remainingMissions = missions.filter((m) => m.id !== mission.id && !m.completed && m.minLevel <= officer.level);
  if (!mission.isFlashAlert) {
    remainingMissions.push(generateSingleRandomMission(officer.level, mission.domain));
  }

  // Trigger a 3-step Operation Chain if none is active (high chance on success!)
  let activeChain = state.addictive.activeChain ?? null;
  if (!activeChain && succeeded && Math.random() < 0.42) {
    activeChain = generateOperationChain(officer.level);
  }

  // Offer optional Double-or-Nothing gamble on successful missions!
  let pendingDoubleOrNothing: DoubleOrNothingOffer | null = null;
  if (succeeded && creditsEarned >= 250 && (isCritical || mission.difficulty >= 2 || Math.random() < 0.55)) {
    const stakeCredits = Math.round(creditsEarned * 0.5);
    pendingDoubleOrNothing = {
      missionTitle: mission.title,
      stakeCredits,
      winCredits: stakeCredits * 2,
      successChancePct: Math.min(82, 65 + Math.floor(perkEffects.missionSuccessBonus / 3)),
      bonusPerkPoints: 1,
      bonusShard: isCritical || mission.difficulty >= 3,
    };
  }

  const currentVariety = hydrateVarietyState(state);
  let nextState: GameState = {
    ...state,
    officer,
    crew: crewProgression.crew,
    resources,
    variety: {
      ...currentVariety,
      miniGamesWon: currentVariety.miniGamesWon + (options?.miniGameWon ? 1 : 0),
    },
    availableMissions: remainingMissions,
    lastMissionOutcome: outcome,
    addictive: {
      ...state.addictive,
      cratesReady: state.addictive.cratesReady + (crateEarned ? 1 : 0),
      precursorShards: state.addictive.precursorShards + (shardEarned ? 1 : 0),
      overdriveCharge: nextOverdriveCharge,
      overdriveActionsLeft: nextOverdriveActions,
      overdriveTier: nextOverdriveActions > 0 ? overdriveTier : 2,
      commandStreak: nextStreak,
      missionsCompletedTotal: (state.addictive.missionsCompletedTotal || 0) + (succeeded ? 1 : 0),
      feverMeter: Math.min(100, state.addictive.feverMeter + (succeeded ? 15 : 5)),
      activeChain,
      pendingDoubleOrNothing,
    },
  };

  nextState = addSeasonPoints(nextState, seasonPointsEarned);
  if (succeeded) {
    nextState = incrementChallengeProgress(nextState, 'missions', 1);
    if (isCritical) {
      nextState = incrementChallengeProgress(nextState, 'crits', 1);
    }
  }

  return { next: nextState, outcome };
}

export function executeOperationChainStep(
  state: GameState,
  grantXpFn: (officer: OfficerProfile, rawXp: number, hasChronos: boolean) => OfficerProfile
): { next: GameState; outcome: MissionOutcome } | null {
  const chain = state.addictive.activeChain;
  if (!chain) return null;

  const energyCost = getEffectiveMissionEnergyCost(state, chain);
  const fuelCost = getEffectiveMissionFuelCost(state, chain);
  if (state.officer.energy < energyCost) return null;
  if (fuelCost > 0 && state.resources.deuterium < fuelCost) return null;

  const chance = getMissionSuccessChance(state, chain);
  const succeeded = Math.random() * 100 <= Math.min(98, chance + 6);
  const isCritical = succeeded && Math.random() * 100 <= getCriticalHitChance(state);

  const perkEffects = getOfficerPerkEffects(state.officer);
  const overdriveLeft = state.addictive.overdriveActionsLeft || 0;
  const overdriveActive = overdriveLeft > 0;
  const overdriveTier: 2 | 3 = state.addictive.overdriveTier === 3 ? 3 : 2;
  const overdriveMult = overdriveActive ? overdriveTier : 1;
  const comboMult = getComboMultiplier(state.addictive.commandStreak || 0);
  const critMult = isCritical ? 2 : 1;

  const creditsEarned = succeeded
    ? Math.round(chain.rewardCredits * perkEffects.missionCreditsMult * comboMult * overdriveMult * critMult)
    : Math.round(chain.rewardCredits * 0.35);
  const xpEarned = succeeded
    ? Math.round(chain.rewardXp * perkEffects.xpMult * overdriveMult * (isCritical ? 1.5 : 1))
    : Math.round(chain.rewardXp * 0.45);
  const standingEarned = succeeded ? 28 * chain.step : 8;
  const perkPointsEarned = succeeded ? chain.rewardPerkPoints + (isCritical ? 1 : 0) : 0;
  const chainCompleted = succeeded && chain.step === 3;
  const cratesWon = chainCompleted ? chain.finalCrateCount + (isCritical ? 1 : 0) : isCritical ? 1 : 0;
  const shardsWon = chainCompleted ? 1 : 0;
  const seasonPointsEarned = succeeded ? 55 * chain.step : 15;

  const resources = { ...state.resources };
  if (fuelCost > 0) {
    resources.deuterium = Math.max(0, resources.deuterium - fuelCost);
  }

  const hasChronos = Boolean(state.ship?.artifacts.includes('chronos_sextant'));
  let officer: OfficerProfile = {
    ...state.officer,
    energy: Math.max(0, state.officer.energy - energyCost),
    credits: state.officer.credits + creditsEarned,
    standing: state.officer.standing + standingEarned,
    perkPoints: (state.officer.perkPoints ?? 0) + perkPointsEarned,
    careerStats: {
      ...state.officer.careerStats,
      awayMissions: state.officer.careerStats.awayMissions + (chain.domain === 'ground' ? 1 : 0),
      battlesWon: state.officer.careerStats.battlesWon + (chain.domain === 'space' && succeeded ? 1 : 0),
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + creditsEarned),
    },
  };
  officer = grantXpFn(officer, xpEarned, hasChronos);

  // Advance chain step if succeeded and not step 3, else complete (or keep current step to retry if failed)
  let nextChain: OperationChainState | null = chain;
  if (chainCompleted) {
    nextChain = null;
  } else if (succeeded) {
    const parts = chain.id.split('_');
    const tplIndex = Number(parts[parts.length - 1]) || 0;
    const nextStep = (chain.step + 1) as 2 | 3;
    nextChain = buildChainStep(chain.id, tplIndex, officer.level, chain.difficulty, nextStep);
  }

  const nextOverdriveActions = overdriveActive ? Math.max(0, overdriveLeft - 1) : 0;
  const nextOverdriveCharge = overdriveActive
    ? state.addictive.overdriveCharge || 0
    : Math.min(100, (state.addictive.overdriveCharge || 0) + (succeeded ? 30 : 12) + perkEffects.overdriveBonusCharge);

  const outcome: MissionOutcome = {
    missionId: chain.id,
    title: `${chain.title} · ${chain.stepTitle}`,
    domain: chain.domain,
    difficulty: chain.difficulty,
    succeeded,
    summary: chainCompleted
      ? `CHAÎNE D’OPÉRATION TERMINÉE ! Coffre Légendaire obtenu (+${cratesWon} caisse${cratesWon > 1 ? 's' : ''}, +1 Éclat Précurseur) !`
      : succeeded
      ? `Étape ${chain.step}/3 réussie ! L’étape ${chain.step + 1}/3 est prête avec des récompenses majorées.`
      : `Résistance imprévue sur l’étape ${chain.step}/3 — votre progression dans la chaîne reste intacte pour réessayer.`,
    creditsEarned,
    xpEarned,
    standingEarned,
    perkPointsEarned,
    crateEarned: cratesWon > 0,
    shardEarned: shardsWon > 0,
    overdriveBoosted: overdriveActive,
    overdriveTier: overdriveActive ? overdriveTier : undefined,
    isCritical,
    seasonPointsEarned,
    comboMultiplier: comboMult,
    chainStepCompleted: succeeded ? chain.step : undefined,
    chainCompleted,
  };

  let nextState: GameState = {
    ...state,
    officer,
    resources,
    lastMissionOutcome: outcome,
    addictive: {
      ...state.addictive,
      cratesReady: state.addictive.cratesReady + cratesWon,
      precursorShards: state.addictive.precursorShards + shardsWon,
      overdriveCharge: nextOverdriveCharge,
      overdriveActionsLeft: nextOverdriveActions,
      overdriveTier: nextOverdriveActions > 0 ? overdriveTier : 2,
      commandStreak: succeeded ? (state.addictive.commandStreak || 0) + 1 : 0,
      missionsCompletedTotal: (state.addictive.missionsCompletedTotal || 0) + (succeeded ? 1 : 0),
      activeChain: nextChain,
      pendingDoubleOrNothing: null,
    },
  };

  nextState = addSeasonPoints(nextState, seasonPointsEarned);
  if (succeeded) {
    nextState = incrementChallengeProgress(nextState, 'missions', 1);
    if (isCritical) {
      nextState = incrementChallengeProgress(nextState, 'crits', 1);
    }
  }

  return { next: nextState, outcome };
}

// ============================================================================
// DOUBLE OR NOTHING GAMBLE (POST-MISSION)
// ============================================================================

export function resolveDoubleOrNothing(
  state: GameState
): { next: GameState; won: boolean; netCredits: number; bonusPerkPoints: number; bonusShard: boolean } | null {
  const offer = state.addictive.pendingDoubleOrNothing;
  if (!offer) return null;

  const won = Math.random() * 100 <= offer.successChancePct;
  const netCredits = won ? offer.stakeCredits : -Math.min(state.officer.credits, offer.stakeCredits);
  const bonusPerkPoints = won ? offer.bonusPerkPoints : 0;
  const bonusShard = won && offer.bonusShard;

  let nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: Math.max(0, state.officer.credits + netCredits),
      perkPoints: (state.officer.perkPoints ?? 0) + bonusPerkPoints,
    },
    addictive: {
      ...state.addictive,
      precursorShards: state.addictive.precursorShards + (bonusShard ? 1 : 0),
      pendingDoubleOrNothing: null,
    },
  };

  if (won) {
    nextState = addSeasonPoints(nextState, 40);
  }

  return { next: nextState, won, netCredits, bonusPerkPoints, bonusShard };
}

// ============================================================================
// COMMAND SEASON PASS (10 TIERS) & MONTHLY FLASH CHALLENGES
// ============================================================================

export interface SeasonTierReward {
  tier: number;
  pointsRequired: number;
  title: string;
  credits: number;
  perkPoints: number;
  crates: number;
  shards: number;
  energyBoost?: number;
}

export const SEASON_PASS_TIERS: SeasonTierReward[] = [
  { tier: 1, pointsRequired: 100, title: 'Palier 1 · Ravitaillement', credits: 600, perkPoints: 1, crates: 0, shards: 0, energyBoost: 25 },
  { tier: 2, pointsRequired: 220, title: 'Palier 2 · Caisse Tactique', credits: 950, perkPoints: 1, crates: 1, shards: 0 },
  { tier: 3, pointsRequired: 360, title: 'Palier 3 · Prime d’Escadre', credits: 1400, perkPoints: 2, crates: 0, shards: 0, energyBoost: 30 },
  { tier: 4, pointsRequired: 520, title: 'Palier 4 · Archive Précurseur', credits: 1850, perkPoints: 2, crates: 1, shards: 1 },
  { tier: 5, pointsRequired: 700, title: 'Palier 5 · Coffre de Mi-Saison', credits: 2600, perkPoints: 3, crates: 2, shards: 0, energyBoost: 40 },
  { tier: 6, pointsRequired: 900, title: 'Palier 6 · Subvention Flotte', credits: 3400, perkPoints: 3, crates: 1, shards: 1 },
  { tier: 7, pointsRequired: 1120, title: 'Palier 7 · Maîtrise Élite', credits: 4500, perkPoints: 4, crates: 2, shards: 1 },
  { tier: 8, pointsRequired: 1360, title: 'Palier 8 · Trésor Orbital', credits: 5800, perkPoints: 4, crates: 2, shards: 1, energyBoost: 50 },
  { tier: 9, pointsRequired: 1620, title: 'Palier 9 · Dotation Amiral', credits: 7500, perkPoints: 5, crates: 3, shards: 2 },
  { tier: 10, pointsRequired: 1900, title: 'Palier 10 · Coffre Souverain', credits: 12000, perkPoints: 8, crates: 4, shards: 3, energyBoost: 100 },
];

export function createInitialSeasonPass(seasonNumber = 1): SeasonPassState {
  return {
    seasonNumber,
    points: 0,
    claimedTiers: [],
  };
}

export function hydrateSeasonPass(sp?: SeasonPassState): SeasonPassState {
  if (!sp) return createInitialSeasonPass(1);
  return {
    seasonNumber: sp.seasonNumber || 1,
    points: sp.points || 0,
    claimedTiers: Array.isArray(sp.claimedTiers) ? sp.claimedTiers : [],
  };
}

export function addSeasonPoints(state: GameState, pts: number): GameState {
  if (pts <= 0) return state;
  const sp = hydrateSeasonPass(state.addictive.seasonPass);
  return {
    ...state,
    addictive: {
      ...state.addictive,
      seasonPass: {
        ...sp,
        points: sp.points + pts,
      },
    },
  };
}

export function getReadySeasonTiers(state: GameState): SeasonTierReward[] {
  const sp = hydrateSeasonPass(state.addictive.seasonPass);
  return SEASON_PASS_TIERS.filter(
    (t) => sp.points >= t.pointsRequired && !sp.claimedTiers.includes(t.tier)
  );
}

export function claimSeasonTier(
  state: GameState,
  tierNumber: number
): { next: GameState; reward: SeasonTierReward; rolledOver: boolean } | null {
  const sp = hydrateSeasonPass(state.addictive.seasonPass);
  const reward = SEASON_PASS_TIERS.find((t) => t.tier === tierNumber);
  if (!reward || sp.points < reward.pointsRequired || sp.claimedTiers.includes(tierNumber)) {
    return null;
  }

  const nextClaimed = [...sp.claimedTiers, tierNumber];
  const allClaimed = nextClaimed.length >= SEASON_PASS_TIERS.length;
  const nextSeasonPass: SeasonPassState = allClaimed
    ? {
        seasonNumber: sp.seasonNumber + 1,
        points: Math.max(0, sp.points - SEASON_PASS_TIERS[SEASON_PASS_TIERS.length - 1].pointsRequired),
        claimedTiers: [],
      }
    : { ...sp, claimedTiers: nextClaimed };

  return {
    next: {
      ...state,
      officer: {
        ...state.officer,
        credits: state.officer.credits + reward.credits,
        perkPoints: (state.officer.perkPoints ?? 0) + reward.perkPoints,
        energy: reward.energyBoost
          ? Math.min(100, state.officer.energy + reward.energyBoost)
          : state.officer.energy,
      },
      addictive: {
        ...state.addictive,
        cratesReady: state.addictive.cratesReady + reward.crates,
        precursorShards: state.addictive.precursorShards + reward.shards,
        seasonPass: nextSeasonPass,
      },
    },
    reward,
    rolledOver: allClaimed,
  };
}

export function generateMonthlyChallenges(officerLevel: number, hasColony: boolean): MonthlyChallenge[] {
  const scale = 1 + Math.max(0, officerLevel - 1) * 0.12;
  const pool: Omit<MonthlyChallenge, 'id' | 'progress' | 'claimed'>[] = [
    {
      kind: 'missions',
      label: 'Réussir 2 missions (spatiales ou terrain)',
      target: 2,
      rewardCredits: Math.round(480 * scale),
      rewardSeasonPts: 95,
      rewardPerkPoints: 1,
    },
    {
      kind: 'perks',
      label: 'Améliorer un atout (Officier ou Colonie)',
      target: 1,
      rewardCredits: Math.round(350 * scale),
      rewardSeasonPts: 80,
      rewardPerkPoints: 1,
    },
    {
      kind: 'actions',
      label: 'Accomplir 2 actions rapides du mois',
      target: 2,
      rewardCredits: Math.round(360 * scale),
      rewardSeasonPts: 75,
      rewardPerkPoints: 1,
    },
    {
      kind: 'crits',
      label: 'Obtenir 1 Réussite Critique en mission',
      target: 1,
      rewardCredits: Math.round(620 * scale),
      rewardSeasonPts: 110,
      rewardPerkPoints: 2,
    },
  ];

  if (hasColony) {
    pool.push({
      kind: 'harvests',
      label: 'Récolter 1 parcelle agricole coloniale',
      target: 1,
      rewardCredits: Math.round(420 * scale),
      rewardSeasonPts: 85,
      rewardPerkPoints: 1,
    });
  }

  // Always pick mission challenge + 2 varied others
  const picked = [pool[0]];
  const others = pool.slice(1).sort(() => Math.random() - 0.5).slice(0, 2);
  for (const item of [...picked, ...others]) {
    picked.includes(item) || picked.push(item);
  }

  return picked.slice(0, 3).map((c) => ({
    ...c,
    id: randomId('chl'),
    progress: 0,
    claimed: false,
  }));
}

export function incrementChallengeProgress(
  state: GameState,
  kind: MonthlyChallengeKind,
  delta = 1
): GameState {
  const list = state.addictive.monthlyChallenges;
  if (!list || list.length === 0) return state;
  let changed = false;
  const nextList = list.map((c) => {
    if (c.kind === kind && !c.claimed && c.progress < c.target) {
      changed = true;
      return { ...c, progress: Math.min(c.target, c.progress + delta) };
    }
    return c;
  });
  if (!changed) return state;
  return {
    ...state,
    addictive: {
      ...state.addictive,
      monthlyChallenges: nextList,
    },
  };
}

export function claimMonthlyChallenge(
  state: GameState,
  challengeId: string
): { next: GameState; challenge: MonthlyChallenge } | null {
  const list = state.addictive.monthlyChallenges || [];
  const target = list.find((c) => c.id === challengeId);
  if (!target || target.claimed || target.progress < target.target) return null;

  let nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: state.officer.credits + target.rewardCredits,
      perkPoints: (state.officer.perkPoints ?? 0) + target.rewardPerkPoints,
    },
    addictive: {
      ...state.addictive,
      monthlyChallenges: list.map((c) => (c.id === challengeId ? { ...c, claimed: true } : c)),
    },
  };

  nextState = addSeasonPoints(nextState, target.rewardSeasonPts);
  return { next: nextState, challenge: target };
}

// ============================================================================
// OVERDRIVE / MODE NOVA x3, MONTHLY SUPPLY DROP & NEXT-MONTH PREVIEW
// ============================================================================

export function activateOverdrive(state: GameState): { next: GameState; tier: 2 | 3 } | null {
  if ((state.addictive.overdriveCharge || 0) < 100) return null;
  const streak = state.addictive.commandStreak || 0;
  const tier: 2 | 3 = streak >= 5 ? 3 : 2;

  return {
    next: {
      ...state,
      officer: {
        ...state.officer,
        energy: Math.min(100, state.officer.energy + (tier === 3 ? 50 : 35)),
        morale: Math.min(100, state.officer.morale + 15),
      },
      addictive: {
        ...state.addictive,
        overdriveCharge: 0,
        overdriveActionsLeft: 3,
        overdriveTier: tier,
      },
    },
    tier,
  };
}

export function claimMonthlySupplyDrop(
  state: GameState
): { next: GameState; credits: number; perkPoints: number; crateGranted: boolean; streak: number } | null {
  if (state.addictive.monthlySupplyClaimed) return null;
  const nextStreak = (state.addictive.supplyStreak || 0) + 1;
  const credits = 220 + getEffectiveRankIndex(state.officer) * 160 + Math.min(10, nextStreak) * 65;
  const perkPoints = nextStreak % 2 === 0 ? 2 : 1;
  const crateGranted = nextStreak % 3 === 0;

  let nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: state.officer.credits + credits,
      energy: Math.min(100, state.officer.energy + 20),
      perkPoints: (state.officer.perkPoints ?? 0) + perkPoints,
      careerStats: {
        ...state.officer.careerStats,
        peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + credits),
      },
    },
    addictive: {
      ...state.addictive,
      monthlySupplyClaimed: true,
      supplyStreak: nextStreak,
      cratesReady: state.addictive.cratesReady + (crateGranted ? 1 : 0),
      overdriveCharge: Math.min(100, (state.addictive.overdriveCharge || 0) + 20),
    },
  };

  nextState = addSeasonPoints(nextState, 40);

  return {
    next: nextState,
    credits,
    perkPoints,
    crateGranted,
    streak: nextStreak,
  };
}

export interface NextMonthPreview {
  estimatedNetCredits: number;
  salaryOrPension: number;
  escortIncome: number;
  upkeep: number;
  cropsRipeningSoon: number;
  activeMonthsStreak: number;
  nextStreakBonusIn: number;
}

export function estimateNextMonthPreview(state: GameState): NextMonthPreview {
  const rank = RANKS[state.officer.rankIndex];
  const isStarfleet = state.officer.careerMode === 'STARFLEET_ACTIVE';
  const globalMods = getGlobalGameplayModifiers(state);
  const salaryOrPension = isStarfleet
    ? rank.salary
    : Math.round(getIndependentMonthlyContractIncome(state.officer) * globalMods.colonyIncomeMult);

  const perkFx = getOfficerPerkEffects(state.officer);
  const escortIncome = state.escortWingmen * perkFx.escortIncomePerShip;
  const crewPayroll = Math.round(state.crew.reduce((sum, c) => sum + c.salary, 0) * 0.5);
  const shipUpkeep = state.ship ? Math.round(65 + state.ship.maxHull * 0.45) : 0;
  const upkeep = crewPayroll + shipUpkeep;

  const dividends = state.stocks.reduce((sum, s) => sum + s.sharesOwned * s.dividendPerShare, 0);
  const lastStarbaseShare = Math.round(
    (state.colony?.reports?.[0]?.starbaseSummary?.toOfficer ?? 0) * globalMods.colonyIncomeMult
  );
  const lastExportShare = Math.round(
    (state.colony?.exportAutoTrade?.lastMonthCredits ?? 0) * globalMods.colonyIncomeMult
  );

  const cropsRipeningSoon = state.colony
    ? state.colony.farms.filter((f) => {
        if (!f.cropId) return false;
        const step = 1 + (f.greenhouse ? 0.5 : 0);
        return f.progress + step >= f.requiredTurns;
      }).length
    : 0;

  const activeMonthsStreak = state.addictive.activeMonthsStreak || 0;
  const nextStreakBonusIn = 3 - (activeMonthsStreak % 3);

  return {
    estimatedNetCredits: Math.round(salaryOrPension + escortIncome + dividends + lastStarbaseShare + lastExportShare - upkeep),
    salaryOrPension,
    escortIncome,
    upkeep,
    cropsRipeningSoon,
    activeMonthsStreak,
    nextStreakBonusIn,
  };
}
