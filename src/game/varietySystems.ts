import { RANKS, RESOURCES } from './data';
import {
  BridgeCrewMember,
  BridgeStation,
  CampaignProgress,
  DoctrineId,
  DungeonCell,
  DungeonCellKind,
  GalacticYearId,
  GameState,
  MiniGameKind,
  NemesisState,
  OfficerProfile,
  PlayableMission,
  ResourceId,
  SpaceDungeonState,
  VarietyState,
} from './types';

// ============================================================================
// 1. PROGRESSION AVEC OU SANS GRADE (VOIE LIBRE / NOTORIÉTÉ)
// ============================================================================

export const FREE_CAPTAIN_TITLES = [
  'Voyageur Libre',
  'Pilote Franc',
  'Explorateur Indépendant',
  'Capitaine Marchand',
  'Corsaire Émérite',
  'Maître des Routes',
  'Seigneur des Confins',
  'Pionnier Légendaire',
  'Souverain Stellaire',
  'Légende Galactique Libre',
] as const;

/**
 * Returns the effective progression tier (0..9) whether the player plays
 * WITH Starfleet ranks (STARFLEET_ACTIVE) or WITHOUT ranks (INDEPENDENT_PIONEER).
 */
export function getEffectiveRankIndex(officer: OfficerProfile): number {
  if (officer.careerMode === 'INDEPENDENT_PIONEER') {
    const levelTier = Math.min(9, Math.floor(Math.max(0, officer.level - 1) / 2));
    return Math.max(officer.rankIndex, levelTier);
  }
  return officer.rankIndex;
}

export function getOfficerDisplayTitle(officer: OfficerProfile): string {
  if (officer.careerMode === 'INDEPENDENT_PIONEER') {
    const idx = getEffectiveRankIndex(officer);
    return FREE_CAPTAIN_TITLES[Math.min(FREE_CAPTAIN_TITLES.length - 1, idx)];
  }
  return RANKS[Math.min(RANKS.length - 1, officer.rankIndex)].title;
}

export function getIndependentMonthlyContractIncome(officer: OfficerProfile): number {
  if (officer.careerMode !== 'INDEPENDENT_PIONEER') return 0;
  const effTier = getEffectiveRankIndex(officer);
  return 180 + effTier * 155 + officer.level * 28;
}

// ============================================================================
// 2. ÉVOLUTION DE L’ÉQUIPAGE (XP, NIVEAUX, RANGS & SPÉCIALISATIONS)
// ============================================================================

export interface CrewSpecializationOption {
  id: string;
  tier: 1 | 2; // tier 1 unlocked at Lv 3, tier 2 unlocked at Lv 6
  label: string;
  bonusText: string;
  missionCreditsPct?: number;
  missionSuccessBonus?: number;
  combatDamagePct?: number;
  shieldBonusPct?: number;
  fuelDiscountPct?: number;
  xpBonusPct?: number;
  energyPerMonth?: number;
  resourceBonusPct?: number;
  dungeonOxygenBonus?: number;
  harvestBonusPct?: number;
}

export const CREW_SPECIALIZATIONS: Record<BridgeStation, CrewSpecializationOption[]> = {
  first_officer: [
    {
      id: 'fo_strategist',
      tier: 1,
      label: 'Stratège de Combo',
      bonusText: '+14 % crédits de missions & +4 % succès',
      missionCreditsPct: 14,
      missionSuccessBonus: 4,
    },
    {
      id: 'fo_diplomat',
      tier: 1,
      label: 'Diplomate de Secteur',
      bonusText: '+12 % XP & +10 % succès négociations',
      xpBonusPct: 12,
      missionSuccessBonus: 6,
    },
    {
      id: 'fo_commandant',
      tier: 2,
      label: 'Commandant en Second',
      bonusText: '+22 % crédits missions & +2 O2 en donjon',
      missionCreditsPct: 22,
      dungeonOxygenBonus: 2,
    },
    {
      id: 'fo_mentor',
      tier: 2,
      label: 'Mentor Légendaire',
      bonusText: '+25 % XP officier/équipage',
      xpBonusPct: 25,
    },
  ],
  tactical: [
    {
      id: 'tac_gunner',
      tier: 1,
      label: 'Artilleur de Précision',
      bonusText: '+18 % dégâts en combat & +5 % succès tactique',
      combatDamagePct: 18,
      missionSuccessBonus: 5,
    },
    {
      id: 'tac_aegis',
      tier: 1,
      label: 'Maître des Écrans',
      bonusText: '+18 % boucliers & protection escouade',
      shieldBonusPct: 18,
      dungeonOxygenBonus: 1,
    },
    {
      id: 'tac_vanguard',
      tier: 2,
      label: 'Briseur de Flottes',
      bonusText: '+28 % dégâts & +15 % primes de missions',
      combatDamagePct: 28,
      missionCreditsPct: 15,
    },
    {
      id: 'tac_commando',
      tier: 2,
      label: 'Chef Commando',
      bonusText: '+3 O2 donjon & +10 % succès terrain',
      dungeonOxygenBonus: 3,
      missionSuccessBonus: 10,
    },
  ],
  engineering: [
    {
      id: 'eng_warp',
      tier: 1,
      label: 'Surchargeur Warp',
      bonusText: '-20 % coût carburant & +10 % ressources',
      fuelDiscountPct: 20,
      resourceBonusPct: 10,
    },
    {
      id: 'eng_nanites',
      tier: 1,
      label: 'Ingénieur Nanites',
      bonusText: '+15 % boucliers & +8 Énergie/mois',
      shieldBonusPct: 15,
      energyPerMonth: 8,
    },
    {
      id: 'eng_overclock',
      tier: 2,
      label: 'Architecte Quantique',
      bonusText: '-30 % carburant & +25 % ressources',
      fuelDiscountPct: 30,
      resourceBonusPct: 25,
    },
    {
      id: 'eng_breach',
      tier: 2,
      label: 'Sapeur d’Épaves',
      bonusText: '+3 O2 donjon & +20 % butin',
      dungeonOxygenBonus: 3,
      missionCreditsPct: 20,
    },
  ],
  science: [
    {
      id: 'sci_decoder',
      tier: 1,
      label: 'Décrypteur Quantique',
      bonusText: '+18 % XP & +6 % succès missions',
      xpBonusPct: 18,
      missionSuccessBonus: 6,
    },
    {
      id: 'sci_prospector',
      tier: 1,
      label: 'Prospecteur Stellaire',
      bonusText: '+22 % minerais & +12 % récoltes',
      resourceBonusPct: 22,
      harvestBonusPct: 12,
    },
    {
      id: 'sci_precursor',
      tier: 2,
      label: 'Savant Précurseur',
      bonusText: '+30 % XP & +2 O2 donjon',
      xpBonusPct: 30,
      dungeonOxygenBonus: 2,
    },
    {
      id: 'sci_exo',
      tier: 2,
      label: 'Maître Bio-Stellaire',
      bonusText: '+25 % récoltes & +25 % ressources',
      harvestBonusPct: 25,
      resourceBonusPct: 25,
    },
  ],
  medical: [
    {
      id: 'med_stims',
      tier: 1,
      label: 'Stimulants de Passerelle',
      bonusText: '+10 Énergie/mois & +2 O2 en donjon',
      energyPerMonth: 10,
      dungeonOxygenBonus: 2,
    },
    {
      id: 'med_exobio',
      tier: 1,
      label: 'Exobiologiste Colonial',
      bonusText: '+20 % récoltes colonie & +10 % XP',
      harvestBonusPct: 20,
      xpBonusPct: 10,
    },
    {
      id: 'med_surge',
      tier: 2,
      label: 'Médecin de Champ de Bataille',
      bonusText: '+18 Énergie/mois & +4 O2 en donjon',
      energyPerMonth: 18,
      dungeonOxygenBonus: 4,
    },
    {
      id: 'med_longevity',
      tier: 2,
      label: 'Généticien Suprême',
      bonusText: '+25 % récoltes & +15 % succès missions',
      harvestBonusPct: 25,
      missionSuccessBonus: 15,
    },
  ],
};

export function getCrewNextLevelXp(level: number): number {
  return Math.round(90 + level * 65 + Math.pow(level, 1.35) * 20);
}

export function getCrewEvolutionTier(level: number): string {
  if (level >= 12) return 'Légende Vivante';
  if (level >= 8) return 'Maître de Passerelle';
  if (level >= 5) return 'Vétéran d’Élite';
  if (level >= 3) return 'Spécialiste Confirmé';
  return 'Officier en Formation';
}

export function hydrateCrewMember(member: BridgeCrewMember): BridgeCrewMember {
  return {
    ...member,
    xp: member.xp ?? 0,
    nextLevelXp: member.nextLevelXp ?? getCrewNextLevelXp(member.level),
    specialization: member.specialization ?? null,
    masterySpecialization: member.masterySpecialization ?? null,
    missionsServed: member.missionsServed ?? 0,
  };
}

export function grantCrewXpToRoster(
  crew: BridgeCrewMember[],
  rawXp: number,
  incrementMissions = false
): { crew: BridgeCrewMember[]; leveledUpNames: string[] } {
  if (crew.length === 0 || rawXp <= 0) {
    return { crew: crew.map(hydrateCrewMember), leveledUpNames: [] };
  }

  const leveledUpNames: string[] = [];
  const nextCrew = crew.map((raw) => {
    let member = hydrateCrewMember(raw);
    let xp = (member.xp ?? 0) + Math.max(5, Math.round(rawXp));
    let level = member.level;
    let nextLevelXp = member.nextLevelXp ?? getCrewNextLevelXp(level);
    let skill = member.skill;
    let loyalty = member.loyalty;
    let morale = member.morale;
    let leveled = false;

    while (xp >= nextLevelXp && level < 25) {
      xp -= nextLevelXp;
      level += 1;
      nextLevelXp = getCrewNextLevelXp(level);
      skill = Math.min(100, skill + 4);
      loyalty = Math.min(100, loyalty + 3);
      morale = Math.min(100, morale + 4);
      leveled = true;
    }

    if (leveled) {
      leveledUpNames.push(`${member.name} (Niv. ${level})`);
    }

    return {
      ...member,
      level,
      xp,
      nextLevelXp,
      skill,
      loyalty,
      morale,
      missionsServed: (member.missionsServed ?? 0) + (incrementMissions ? 1 : 0),
    };
  });

  return { crew: nextCrew, leveledUpNames };
}

export interface CrewEvolutionBonuses {
  missionCreditsPct: number;
  missionSuccessBonus: number;
  combatDamagePct: number;
  shieldBonusPct: number;
  fuelDiscountPct: number;
  xpBonusPct: number;
  energyPerMonth: number;
  resourceBonusPct: number;
  dungeonOxygenBonus: number;
  harvestBonusPct: number;
}

export function getCrewEvolutionBonuses(crew: BridgeCrewMember[]): CrewEvolutionBonuses {
  const totals: CrewEvolutionBonuses = {
    missionCreditsPct: 0,
    missionSuccessBonus: 0,
    combatDamagePct: 0,
    shieldBonusPct: 0,
    fuelDiscountPct: 0,
    xpBonusPct: 0,
    energyPerMonth: 0,
    resourceBonusPct: 0,
    dungeonOxygenBonus: 0,
    harvestBonusPct: 0,
  };

  for (const raw of crew) {
    const member = hydrateCrewMember(raw);
    // Passive scaling from crew evolution levels
    const lvlBonus = Math.max(0, member.level - 1);
    totals.missionCreditsPct += lvlBonus * 2;
    totals.missionSuccessBonus += Math.floor(lvlBonus * 0.8);
    totals.xpBonusPct += lvlBonus * 2;

    const specs = CREW_SPECIALIZATIONS[member.station] || [];
    const chosenIds = [member.specialization, member.masterySpecialization].filter(Boolean);
    for (const specId of chosenIds) {
      const opt = specs.find((s) => s.id === specId);
      if (!opt) continue;
      totals.missionCreditsPct += opt.missionCreditsPct || 0;
      totals.missionSuccessBonus += opt.missionSuccessBonus || 0;
      totals.combatDamagePct += opt.combatDamagePct || 0;
      totals.shieldBonusPct += opt.shieldBonusPct || 0;
      totals.fuelDiscountPct += opt.fuelDiscountPct || 0;
      totals.xpBonusPct += opt.xpBonusPct || 0;
      totals.energyPerMonth += opt.energyPerMonth || 0;
      totals.resourceBonusPct += opt.resourceBonusPct || 0;
      totals.dungeonOxygenBonus += opt.dungeonOxygenBonus || 0;
      totals.harvestBonusPct += opt.harvestBonusPct || 0;
    }
  }

  totals.fuelDiscountPct = Math.min(60, totals.fuelDiscountPct);
  return totals;
}

export function chooseCrewSpecialization(
  state: GameState,
  crewId: string,
  specId: string
): GameState {
  const nextCrew = state.crew.map((raw) => {
    const m = hydrateCrewMember(raw);
    if (m.id !== crewId) return m;
    const opt = (CREW_SPECIALIZATIONS[m.station] || []).find((s) => s.id === specId);
    if (!opt) return m;
    if (opt.tier === 1 && m.level >= 3) {
      return { ...m, specialization: opt.id };
    }
    if (opt.tier === 2 && m.level >= 6) {
      return { ...m, masterySpecialization: opt.id };
    }
    return m;
  });

  return {
    ...state,
    crew: nextCrew,
  };
}

// ============================================================================
// 3. MODIFICATEURS D’ANNÉE GALACTIQUE (« SAISONS »)
// ============================================================================

export interface GalacticYearDefinition {
  id: GalacticYearId;
  name: string;
  summary: string;
  rulesDetail: string;
  missionCreditsMult: number;
  missionXpMult: number;
  missionEnergyMult: number;
  harvestMult: number;
  colonyIncomeMult: number;
  critBonusPct: number;
  crewXpMult: number;
  combatShieldMult: number;
  smugglingRewardMult: number;
}

export const GALACTIC_YEARS: GalacticYearDefinition[] = [
  {
    id: 'solar_storm',
    name: 'Tempête Solaire Hyperion',
    summary: 'Les éruptions réduisent les boucliers mais saturent vos collecteurs d’énergie.',
    rulesDetail: 'Coût Énergie missions -30 % · XP +25 % · Boucliers en combat -20 %',
    missionCreditsMult: 1,
    missionXpMult: 1.25,
    missionEnergyMult: 0.7,
    harvestMult: 1,
    colonyIncomeMult: 1,
    critBonusPct: 5,
    crewXpMult: 1.2,
    combatShieldMult: 0.8,
    smugglingRewardMult: 1,
  },
  {
    id: 'dilithium_rush',
    name: 'Ruée vers le Dilithium',
    summary: 'Forte pénurie énergétique dans les cinq quadrants : les contrats paient au prix fort.',
    rulesDetail: 'Crédits missions +30 % · Donjons & Épaves +35 % · Menace Némésis accrue',
    missionCreditsMult: 1.3,
    missionXpMult: 1.05,
    missionEnergyMult: 1,
    harvestMult: 1,
    colonyIncomeMult: 1.15,
    critBonusPct: 0,
    crewXpMult: 1.1,
    combatShieldMult: 1,
    smugglingRewardMult: 1.35,
  },
  {
    id: 'golden_trade',
    name: 'Âge d’Or Commercial',
    summary: 'Les routes marchandes explosent et les stations orbitales tournent à plein régime.',
    rulesDetail: 'Revenus Colonie/Base +35 % · Crédits missions +15 % · Contrats libres boostés',
    missionCreditsMult: 1.15,
    missionXpMult: 1,
    missionEnergyMult: 0.95,
    harvestMult: 1.1,
    colonyIncomeMult: 1.35,
    critBonusPct: 0,
    crewXpMult: 1.05,
    combatShieldMult: 1,
    smugglingRewardMult: 1.1,
  },
  {
    id: 'bio_bloom',
    name: 'Floraison Bio-Stellaire',
    summary: 'Un rayonnement bienfaisant accélère la biosphère et le moral des équipages.',
    rulesDetail: 'Récoltes & Colonie ×1,5 · Coût Énergie -15 % · XP Équipage +25 %',
    missionCreditsMult: 1,
    missionXpMult: 1.1,
    missionEnergyMult: 0.85,
    harvestMult: 1.5,
    colonyIncomeMult: 1.15,
    critBonusPct: 0,
    crewXpMult: 1.25,
    combatShieldMult: 1.05,
    smugglingRewardMult: 1,
  },
  {
    id: 'imperial_embargo',
    name: 'Embargo des Confins',
    summary: 'Les douanes verrouillent le secteur : le marché noir et les épaves deviennent très lucratifs.',
    rulesDetail: 'Contrebande & Donjons ×1,7 · Crédits missions +20 % · Critiques +10 %',
    missionCreditsMult: 1.2,
    missionXpMult: 1.1,
    missionEnergyMult: 1,
    harvestMult: 0.95,
    colonyIncomeMult: 0.9,
    critBonusPct: 10,
    crewXpMult: 1.15,
    combatShieldMult: 1,
    smugglingRewardMult: 1.7,
  },
  {
    id: 'precursor_convergence',
    name: 'Convergence Précurseur',
    summary: 'Des anomalies anciennes réveillent l’espace profond et multiplient les découvertes.',
    rulesDetail: 'Critiques +15 % · XP Officier +30 % · XP Équipage ×1,5',
    missionCreditsMult: 1.1,
    missionXpMult: 1.3,
    missionEnergyMult: 0.9,
    harvestMult: 1.1,
    colonyIncomeMult: 1.1,
    critBonusPct: 15,
    crewXpMult: 1.5,
    combatShieldMult: 1.1,
    smugglingRewardMult: 1.2,
  },
];

export function getGalacticYearDef(id: GalacticYearId): GalacticYearDefinition {
  return GALACTIC_YEARS.find((y) => y.id === id) || GALACTIC_YEARS[0];
}

export function pickNextGalacticYear(currentId: GalacticYearId): GalacticYearId {
  const candidates = GALACTIC_YEARS.filter((y) => y.id !== currentId);
  return candidates[Math.floor(Math.random() * candidates.length)].id;
}

// ============================================================================
// 4. DOCTRINES DE COMMANDEMENT & DÉCRETS MENSUELS
// ============================================================================

export interface DoctrineDefinition {
  id: DoctrineId;
  name: string;
  tagline: string;
  passiveSummary: string;
  decreeName: string;
  decreeSummary: string;
  missionCreditsMult: number;
  missionXpMult: number;
  colonyIncomeMult: number;
  critBonusPct: number;
  fuelDiscountPct: number;
  combatPowerMult: number;
  crewXpMult: number;
}

export const COMMAND_DOCTRINES: DoctrineDefinition[] = [
  {
    id: 'merchant_empire',
    name: 'Empire Marchand',
    tagline: 'Dominez par la richesse, les stations orbitales et les routes commerciales.',
    passiveSummary: 'Revenus Colonie/Base +25 % · Crédits missions +15 % · Carburant -15 %',
    decreeName: 'Subvention Commerciale',
    decreeSummary: 'Verse immédiatement une prime marchande (+450 CR + Niv.×45 CR) et +10 Moral.',
    missionCreditsMult: 1.15,
    missionXpMult: 1,
    colonyIncomeMult: 1.25,
    critBonusPct: 0,
    fuelDiscountPct: 15,
    combatPowerMult: 1,
    crewXpMult: 1.05,
  },
  {
    id: 'outlaw_corsair',
    name: 'Corsaire Hors-la-Loi',
    tagline: 'Audace maximale, butin massif et coups critiques ravageurs.',
    passiveSummary: 'Crédits missions & donjons +30 % · Critiques +14 % · Carburant -20 %',
    decreeName: 'Raid Éclair',
    decreeSummary: 'Recharge +35 Énergie, +1 Caisse de ravitaillement et +15 % jauge Hyper-Élan.',
    missionCreditsMult: 1.3,
    missionXpMult: 1.05,
    colonyIncomeMult: 1,
    critBonusPct: 14,
    fuelDiscountPct: 20,
    combatPowerMult: 1.12,
    crewXpMult: 1.15,
  },
  {
    id: 'science_vanguard',
    name: 'Avant-Garde Scientifique',
    tagline: 'Montée en niveau fulgurante de l’officier, de l’équipage et des technologies.',
    passiveSummary: 'XP Officier +30 % · XP Équipage +40 % · Critiques +8 %',
    decreeName: 'Impulsion Quantique',
    decreeSummary: 'Octroie +140 XP Officier, +90 XP à tout l’équipage et +25 Énergie.',
    missionCreditsMult: 1.05,
    missionXpMult: 1.3,
    colonyIncomeMult: 1.05,
    critBonusPct: 8,
    fuelDiscountPct: 10,
    combatPowerMult: 1.05,
    crewXpMult: 1.4,
  },
  {
    id: 'war_fleet',
    name: 'Flotte de Guerre',
    tagline: 'Suprématie tactique en combat spatial, donjons et chasses au Némésis.',
    passiveSummary: 'Puissance de combat +25 % · Crédits missions +20 % · XP Équipage +20 %',
    decreeName: 'Mobilisation Totale',
    decreeSummary: 'Répare 50 % de la coque, restaure +30 Énergie et affaiblit le Némésis (-20 Menace).',
    missionCreditsMult: 1.2,
    missionXpMult: 1.15,
    colonyIncomeMult: 1,
    critBonusPct: 10,
    fuelDiscountPct: 0,
    combatPowerMult: 1.25,
    crewXpMult: 1.2,
  },
];

export function getDoctrineDef(id: DoctrineId | null): DoctrineDefinition | null {
  if (!id) return null;
  return COMMAND_DOCTRINES.find((d) => d.id === id) || null;
}

// ============================================================================
// 5. NÉMÉSIS / RIVAL ÉVOLUTIF
// ============================================================================

const NEMESIS_ROSTER = [
  {
    name: 'Varek Thorne',
    title: 'Corsaire des Nébuleuses',
    shipName: 'ICS Faucon d’Obsidienne',
    species: 'Humain',
  },
  {
    name: 'Lyra Kess',
    title: 'Commandante Renégate',
    shipName: 'Valkyr Spectre IX',
    species: 'Cryonienne',
  },
  {
    name: 'Seigneur Krall',
    title: 'Baron du Syndicat',
    shipName: 'Dreadnought Mâchoire de Fer',
    species: 'Symbionte',
  },
  {
    name: 'Soren Vex',
    title: 'Chasseur de Reliques',
    shipName: 'Éclipse Silencieuse',
    species: 'Logicborn',
  },
];

export function createNemesis(playerLevel: number, index = 0): NemesisState {
  const tpl = NEMESIS_ROSTER[index % NEMESIS_ROSTER.length];
  const lvl = Math.max(1, playerLevel + 1);
  return {
    id: `nem_${Date.now()}_${index}`,
    name: tpl.name,
    title: tpl.title,
    shipName: tpl.shipName,
    species: tpl.species,
    level: lvl,
    threat: 28,
    defeatsCount: 0,
    status: 'active',
    lastAction: `${tpl.name} a repéré votre sillage dans le secteur et promet de vous dépasser.`,
    bountyCredits: 650 + lvl * 220,
  };
}

// ============================================================================
// 6. 3 GRANDES CAMPAGNES SCÉNARISÉES À CHOIX IRRÉVERSIBLES
// ============================================================================

export interface CampaignChoiceOption {
  id: string;
  label: string;
  consequenceHint: string;
  creditsDelta?: number;
  xpDelta?: number;
  perkPointsDelta?: number;
  shardsDelta?: number;
  cratesDelta?: number;
  crewXpDelta?: number;
  endingTitle?: string;
  permanentBonusId?: string;
  permanentBonusLabel?: string;
}

export interface CampaignChapter {
  chapterNumber: number;
  title: string;
  narrative: string;
  choices: CampaignChoiceOption[];
}

export interface StoryCampaignDefinition {
  id: string;
  title: string;
  subtitle: string;
  minLevel: number;
  chapters: CampaignChapter[];
}

export const STORY_CAMPAIGNS: StoryCampaignDefinition[] = [
  {
    id: 'synth_uprising',
    title: 'La Révolte des Synthétiques',
    subtitle: 'Des noyaux IA s’éveillent sur les chantiers orbitaux : répression, alliance ou symbiose ?',
    minLevel: 1,
    chapters: [
      {
        chapterNumber: 1,
        title: 'Chapitre 1 : Signal dans le Cœur Warp',
        narrative:
          'Une intelligence artificielle émergente baptisée « Aurore » pirate vos communications et demande l’asile à bord de votre vaisseau, poursuivie par une escadre de sécurité.',
        choices: [
          {
            id: 'synth_c1_shelter',
            label: 'Cacher Aurore dans votre ordinateur central',
            consequenceHint: '+180 XP · +80 XP Équipage · Voie de l’Alliance IA',
            xpDelta: 180,
            crewXpDelta: 80,
          },
          {
            id: 'synth_c1_extract',
            label: 'Extraire ses algorithmes et la livrer aux autorités',
            consequenceHint: '+550 CR · +1 Point d’Atout · Voie du Contrôle',
            creditsDelta: 550,
            perkPointsDelta: 1,
          },
        ],
      },
      {
        chapterNumber: 2,
        title: 'Chapitre 2 : La Fonderie Silencieuse',
        narrative:
          'Des milliers de drones miniers ont cessé d’obéir dans la ceinture d’astéroïdes. Ils construisent une station autonome à une vitesse stupéfiante.',
        choices: [
          {
            id: 'synth_c2_negotiate',
            label: 'Négocier un partage équitable de la fonderie',
            consequenceHint: '+450 CR · +1 Caisse · +120 XP Équipage',
            creditsDelta: 450,
            cratesDelta: 1,
            crewXpDelta: 120,
          },
          {
            id: 'synth_c2_emp',
            label: 'Déclencher une impulsion EMP ciblée pour reprendre la station',
            consequenceHint: '+850 CR · +220 XP · Haute tension',
            creditsDelta: 850,
            xpDelta: 220,
          },
        ],
      },
      {
        chapterNumber: 3,
        title: 'Chapitre 3 : Le Procès du Conseil',
        narrative:
          'Le Conseil Galactique exige votre témoignage décisif : faut-il reconnaître les Synthétiques comme citoyens libres ou imposer une purge globale ?',
        choices: [
          {
            id: 'synth_c3_rights',
            label: 'Plaider pour la Charte des Consciences Libres',
            consequenceHint: '+2 Points d’Atout · +1 Éclat · Prépare la fin Symbiose/Émancipation',
            perkPointsDelta: 2,
            shardsDelta: 1,
          },
          {
            id: 'synth_c3_firewall',
            label: 'Imposer le Protocole Pare-Feu Galactique',
            consequenceHint: '+1 100 CR · +1 Caisse · Prépare la fin Maîtrise Industrielle',
            creditsDelta: 1100,
            cratesDelta: 1,
          },
        ],
      },
      {
        chapterNumber: 4,
        title: 'Chapitre Final : L’Aube Synthétique (Choix Irréversible)',
        narrative:
          'Aurore contrôle désormais le réseau subspatial du secteur. Votre ultime décision gravera pour toujours l’équilibre entre organiques et machines.',
        choices: [
          {
            id: 'synth_end_symbiosis',
            label: 'Sceller le Pacte de Symbiose Neurale',
            consequenceHint: 'FIN IRRÉVERSIBLE : Bonus permanent +20 % XP Officier & Équipage',
            xpDelta: 400,
            crewXpDelta: 200,
            shardsDelta: 2,
            endingTitle: 'Pacte de Symbiose Neurale',
            permanentBonusId: 'camp_synth_symbiosis',
            permanentBonusLabel: 'Symbiose Neurale (+20 % XP Officier & Équipage)',
          },
          {
            id: 'synth_end_foundry',
            label: 'Prendre le contrôle des Fonderies Automatisées',
            consequenceHint: 'FIN IRRÉVERSIBLE : Bonus permanent +20 % Crédits & Revenus Colonie',
            creditsDelta: 1800,
            cratesDelta: 2,
            endingTitle: 'Hégémonie des Fonderies',
            permanentBonusId: 'camp_synth_foundry',
            permanentBonusLabel: 'Fonderies Automatisées (+20 % Crédits & Colonie)',
          },
        ],
      },
    ],
  },
  {
    id: 'precursor_ring',
    title: 'Le Secret du Monde-Anneau Précurseur',
    subtitle: 'Une mégastructure millénaire vient de sortir d’hyperespace à la frontière du quadrant.',
    minLevel: 2,
    chapters: [
      {
        chapterNumber: 1,
        title: 'Chapitre 1 : La Porte de Verre',
        narrative:
          'Vos capteurs décèlent une clé harmonique gravée dans une lune de cristal. Trois factions font déjà route vers le site.',
        choices: [
          {
            id: 'prec_c1_rush',
            label: 'Forcer l’entrée en solo avant l’arrivée des flottes',
            consequenceHint: '+2 Éclats Précurseurs · +200 XP',
            shardsDelta: 2,
            xpDelta: 200,
          },
          {
            id: 'prec_c1_coalition',
            label: 'Former une expédition scientifique conjointe',
            consequenceHint: '+600 CR · +140 XP Équipage · +1 Point d’Atout',
            creditsDelta: 600,
            crewXpDelta: 140,
            perkPointsDelta: 1,
          },
        ],
      },
      {
        chapterNumber: 2,
        title: 'Chapitre 2 : La Bibliothèque d’Étoiles',
        narrative:
          'À l’intérieur du Monde-Anneau, des archives holographiques contiennent la carte de routes hyper-spatiales oubliées.',
        choices: [
          {
            id: 'prec_c2_copy',
            label: 'Télécharger les cartes stellaires pour votre propre flotte',
            consequenceHint: '+950 CR · +1 Caisse',
            creditsDelta: 950,
            cratesDelta: 1,
          },
          {
            id: 'prec_c2_awaken',
            label: 'Réveiller le Gardien holographique pour comprendre les Anciens',
            consequenceHint: '+280 XP · +2 Éclats · +120 XP Équipage',
            xpDelta: 280,
            shardsDelta: 2,
            crewXpDelta: 120,
          },
        ],
      },
      {
        chapterNumber: 3,
        title: 'Chapitre 3 : Le Piège Gravitationnel',
        narrative:
          'L’anneau commence à s’effondrer vers son étoile centrale. Vous n’avez le temps de sauver qu’un seul secteur.',
        choices: [
          {
            id: 'prec_c3_vault',
            label: 'Évacuer la Chambre des Reliques',
            consequenceHint: '+2 Caisses · +2 Éclats',
            cratesDelta: 2,
            shardsDelta: 2,
          },
          {
            id: 'prec_c3_reactor',
            label: 'Stabiliser le Réacteur d’Étoile pour sauver l’anneau',
            consequenceHint: '+1 200 CR · +2 Points d’Atout',
            creditsDelta: 1200,
            perkPointsDelta: 2,
          },
        ],
      },
      {
        chapterNumber: 4,
        title: 'Chapitre Final : L’Héritage des Anciens (Choix Irréversible)',
        narrative:
          'Le cœur du Monde-Anneau attend son nouveau gardien. Vous pouvez ouvrir son portail ou en monnayer les secrets.',
        choices: [
          {
            id: 'prec_end_portal',
            label: 'Activer le Portail Astral Ancien',
            consequenceHint: 'FIN IRRÉVERSIBLE : Bonus permanent +12 % Critiques & -20 % Carburant',
            shardsDelta: 3,
            xpDelta: 450,
            endingTitle: 'Gardien du Portail Astral',
            permanentBonusId: 'camp_prec_portal',
            permanentBonusLabel: 'Portail Astral (+12 % Critiques & -20 % Carburant)',
          },
          {
            id: 'prec_end_sanctuary',
            label: 'Transformer l’Anneau en Sanctuaire Libre',
            consequenceHint: 'FIN IRRÉVERSIBLE : Bonus permanent +25 % Revenus Colonie/Base',
            creditsDelta: 2200,
            perkPointsDelta: 2,
            endingTitle: 'Sanctuaire du Monde-Anneau',
            permanentBonusId: 'camp_prec_sanctuary',
            permanentBonusLabel: 'Sanctuaire Ancien (+25 % Revenus Colonie/Base)',
          },
        ],
      },
    ],
  },
  {
    id: 'cartel_cold_war',
    title: 'La Guerre Froide des Cartels',
    subtitle: 'Deux syndicats marchands s’affrontent dans l’ombre pour le contrôle des routes libres.',
    minLevel: 3,
    chapters: [
      {
        chapterNumber: 1,
        title: 'Chapitre 1 : Cargaison Fantôme',
        narrative:
          'Un cargo sans immatriculation dérive avec une soute pleine de puces isolinéaires réclamées par le Cartel d’Ébène et la Guilde d’Or.',
        choices: [
          {
            id: 'cartel_c1_keep',
            label: 'Revendre la cargaison pour votre propre compte',
            consequenceHint: '+900 CR · +1 Caisse',
            creditsDelta: 900,
            cratesDelta: 1,
          },
          {
            id: 'cartel_c1_return',
            label: 'Restituer les puces contre un sauf-conduit commercial',
            consequenceHint: '+500 CR · +180 XP · +100 XP Équipage',
            creditsDelta: 500,
            xpDelta: 180,
            crewXpDelta: 100,
          },
        ],
      },
      {
        chapterNumber: 2,
        title: 'Chapitre 2 : Sommet sur la Station Noire',
        narrative:
          'Les chefs des syndicats vous convoquent comme arbitre armé sur une station neutre. Une embuscade se prépare dans les coursives.',
        choices: [
          {
            id: 'cartel_c2_expose',
            label: 'Démasquer les assassins devant toute l’assemblée',
            consequenceHint: '+2 Points d’Atout · +250 XP',
            perkPointsDelta: 2,
            xpDelta: 250,
          },
          {
            id: 'cartel_c2_blackmail',
            label: 'Monnayer votre silence contre les codes des coffres',
            consequenceHint: '+1 350 CR · +1 Éclat',
            creditsDelta: 1350,
            shardsDelta: 1,
          },
        ],
      },
      {
        chapterNumber: 3,
        title: 'Chapitre 3 : Blocus des Routes Libres',
        narrative:
          'Des croiseurs mercenaires bloquent les convois civils. Les colonies indépendantes vous supplient d’intervenir.',
        choices: [
          {
            id: 'cartel_c3_break',
            label: 'Briser le blocus par une manœuvre audacieuse',
            consequenceHint: '+320 XP · +180 XP Équipage · +2 Caisses',
            xpDelta: 320,
            crewXpDelta: 180,
            cratesDelta: 2,
          },
          {
            id: 'cartel_c3_smuggle',
            label: 'Organiser un pont aérien clandestin lucratif',
            consequenceHint: '+1 600 CR · +1 Point d’Atout',
            creditsDelta: 1600,
            perkPointsDelta: 1,
          },
        ],
      },
      {
        chapterNumber: 4,
        title: 'Chapitre Final : Le Trône des Routes (Choix Irréversible)',
        narrative:
          'Les deux cartels sont à genoux. À vous de décider qui régnera sur le commerce des confins.',
        choices: [
          {
            id: 'cartel_end_kingpin',
            label: 'Prendre la tête du Syndicat Unifié des Confins',
            consequenceHint: 'FIN IRRÉVERSIBLE : Bonus permanent +25 % Butin Missions & Donjons',
            creditsDelta: 2500,
            cratesDelta: 2,
            endingTitle: 'Parrain des Routes Stellaires',
            permanentBonusId: 'camp_cartel_kingpin',
            permanentBonusLabel: 'Syndicat Unifié (+25 % Butin Missions & Donjons)',
          },
          {
            id: 'cartel_end_freeports',
            label: 'Proclamer la Charte des Ports Francs',
            consequenceHint: 'FIN IRRÉVERSIBLE : Bonus permanent +15 Énergie/mois & +15 % Crédits',
            xpDelta: 450,
            perkPointsDelta: 3,
            endingTitle: 'Libérateur des Ports Francs',
            permanentBonusId: 'camp_cartel_freeports',
            permanentBonusLabel: 'Charte des Ports Francs (+15 Énergie/mois & +15 % CR)',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// 7. DONJON SPATIAL SALLE PAR SALLE (GRILLE 5×5 AVEC BROUILLARD DE GUERRE)
// ============================================================================

const DUNGEON_TEMPLATES: { title: string; theme: SpaceDungeonState['theme'] }[] = [
  { title: 'Épave du Croiseur Aegis', theme: 'derelict' },
  { title: 'Sanctuaire Précurseur K-9', theme: 'precursor' },
  { title: 'Station Minière Oubliée', theme: 'mine' },
  { title: 'Citadelle du Vide', theme: 'citadel' },
];

export function createSpaceDungeon(state: GameState): SpaceDungeonState {
  const rows = 5;
  const cols = 5;
  const tpl = DUNGEON_TEMPLATES[Math.floor(Math.random() * DUNGEON_TEMPLATES.length)];
  const crewBonuses = getCrewEvolutionBonuses(state.crew);
  const difficulty = Math.max(1, Math.min(5, Math.ceil(state.officer.level / 3)));

  // Build deck of 23 non-entrance, non-boss interior cells
  const pool: { kind: DungeonCellKind; label: string }[] = [
    { kind: 'loot', label: 'Coffre de crédits' },
    { kind: 'loot', label: 'Coffre de crédits' },
    { kind: 'loot', label: 'Coffre blindé' },
    { kind: 'loot', label: 'Coffre blindé' },
    { kind: 'ore', label: 'Veine de minerai' },
    { kind: 'ore', label: 'Veine de minerai' },
    { kind: 'ore', label: 'Stock isolinéaire' },
    { kind: 'trap', label: 'Piège laser' },
    { kind: 'trap', label: 'Brèche toxique' },
    { kind: 'trap', label: 'Tourelle autonome' },
    { kind: 'trap', label: 'Dépressurisation' },
    { kind: 'oxygen', label: 'Réserve d’O2 & Médic' },
    { kind: 'oxygen', label: 'Module de survie' },
    { kind: 'secret', label: 'Chambre secrète Précurseur' },
    { kind: 'secret', label: 'Cache de contrebande' },
    { kind: 'empty', label: 'Coursive silencieuse' },
    { kind: 'empty', label: 'Pont inférieur' },
    { kind: 'empty', label: 'Salle des capteurs' },
    { kind: 'empty', label: 'Quartiers déserts' },
    { kind: 'empty', label: 'Couloir d’accès' },
    { kind: 'empty', label: 'Baie de maintenance' },
    { kind: 'empty', label: 'SAS secondaire' },
    { kind: 'empty', label: 'Poste de garde vide' },
  ];

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const cells: DungeonCell[] = [];
  let pIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) {
        cells.push({
          row: r,
          col: c,
          kind: 'entrance',
          revealed: true,
          cleared: true,
          label: 'Sas d’extraction',
        });
      } else if (r === rows - 1 && c === cols - 1) {
        cells.push({
          row: r,
          col: c,
          kind: 'boss',
          revealed: false,
          cleared: false,
          label: 'Gardien du Noyau (Boss)',
        });
      } else {
        const picked = pool[pIdx++];
        cells.push({
          row: r,
          col: c,
          kind: picked.kind,
          revealed: false,
          cleared: false,
          label: picked.label,
        });
      }
    }
  }

  const maxOxygen = 14 + crewBonuses.dungeonOxygenBonus + Math.floor(state.officer.stats.engineering / 25);
  const maxSquadHp = 100 + Math.floor(state.officer.stats.tactics / 2);

  return {
    id: `dung_${Date.now()}`,
    title: tpl.title,
    theme: tpl.theme,
    difficulty,
    depth: 1,
    rows,
    cols,
    playerRow: 0,
    playerCol: 0,
    oxygen: maxOxygen,
    maxOxygen,
    squadHp: maxSquadHp,
    maxSquadHp,
    lootCredits: 0,
    lootXp: 0,
    lootShards: 0,
    lootCrates: 0,
    lootResources: {},
    bossDefeated: false,
    status: 'active',
    lastLog: `Escouade déployée dans ${tpl.title} (Profondeur 1/3). Explorez ou éliminez le Boss pour descendre plus profond !`,
    cells,
    pendingRoomChoice: null,
  };
}

export function descendDungeonDepth(state: GameState): SpaceDungeonState | null {
  const variety = hydrateVarietyState(state);
  const cur = variety.activeDungeon;
  if (!cur || cur.status !== 'active' || !cur.bossDefeated) return null;
  const currentDepth = cur.depth || 1;
  if (currentDepth >= 3) return null;

  const fresh = createSpaceDungeon(state);
  const nextDepth = currentDepth + 1;
  return {
    ...fresh,
    id: cur.id,
    title: cur.title,
    theme: cur.theme,
    difficulty: Math.min(5, cur.difficulty + 1),
    depth: nextDepth,
    oxygen: fresh.maxOxygen,
    squadHp: Math.min(cur.maxSquadHp, cur.squadHp + 30),
    maxSquadHp: cur.maxSquadHp,
    lootCredits: cur.lootCredits,
    lootXp: cur.lootXp,
    lootShards: cur.lootShards,
    lootCrates: cur.lootCrates,
    lootResources: { ...cur.lootResources },
    bossDefeated: false,
    status: 'active',
    pendingRoomChoice: null,
    lastLog: `Descente réussie vers la Profondeur ${nextDepth}/3 ! Butin ×${(1 + (nextDepth - 1) * 0.45).toFixed(2)}, +30 PV et O2 rechargé.`,
  };
}

export function resolveDungeonRoomChoice(
  state: GameState,
  optionId: string
): { dungeon: SpaceDungeonState; eventTone: 'gold' | 'emerald' | 'coral' | 'cyan' } | null {
  const variety = hydrateVarietyState(state);
  const cur = variety.activeDungeon;
  if (!cur || !cur.pendingRoomChoice) return null;

  const depthMult = 1 + ((cur.depth || 1) - 1) * 0.45;
  const baseVal = Math.round((160 + cur.difficulty * 90) * depthMult);
  let lootCredits = cur.lootCredits;
  let lootXp = cur.lootXp;
  let lootShards = cur.lootShards;
  let lootCrates = cur.lootCrates;
  let oxygen = cur.oxygen;
  let squadHp = cur.squadHp;
  let lastLog = '';
  let eventTone: 'gold' | 'emerald' | 'coral' | 'cyan' = 'gold';

  if (optionId === 'hack_vault') {
    const hackChance = Math.min(90, 48 + state.officer.stats.science * 0.65);
    if (Math.random() * 100 < hackChance) {
      const cr = Math.round(baseVal * 1.9);
      lootCredits += cr;
      lootShards += 1;
      lootCrates += 1;
      lootXp += 85;
      lastLog = `Décryptage parfait ! +${cr} CR, +1 Éclat Précurseur et +1 Caisse de ravitaillement !`;
      eventTone = 'gold';
    } else {
      const dmg = 14 + cur.difficulty * 4;
      squadHp = Math.max(0, squadHp - dmg);
      lootCredits += Math.round(baseVal * 0.7);
      lastLog = `Alarme déclenchée lors du piratage (-${dmg} PV), mais +${Math.round(baseVal * 0.7)} CR récupérés.`;
      eventTone = 'coral';
    }
  } else {
    const cr = Math.round(baseVal * 1.15);
    lootCredits += cr;
    oxygen = Math.min(cur.maxOxygen, oxygen + 2);
    lootXp += 55;
    lastLog = `Récupération prudente : +${cr} CR, +55 XP et +2 O2 sans déclencher d’alerte.`;
    eventTone = 'emerald';
  }

  const status: SpaceDungeonState['status'] = squadHp <= 0 ? 'failed' : cur.status;
  return {
    dungeon: {
      ...cur,
      oxygen,
      squadHp,
      lootCredits,
      lootXp,
      lootShards,
      lootCrates,
      status,
      pendingRoomChoice: null,
      lastLog,
    },
    eventTone,
  };
}

export function moveDungeonPlayer(
  state: GameState,
  targetRow: number,
  targetCol: number
): { dungeon: SpaceDungeonState; eventTone: 'gold' | 'emerald' | 'coral' | 'cyan' } {
  const variety = hydrateVarietyState(state);
  const current = variety.activeDungeon;
  if (!current || current.status !== 'active' || current.pendingRoomChoice) {
    return { dungeon: current!, eventTone: 'cyan' };
  }

  const dist = Math.abs(targetRow - current.playerRow) + Math.abs(targetCol - current.playerCol);
  if (dist !== 1) {
    return { dungeon: current, eventTone: 'cyan' };
  }

  let oxygen = current.oxygen - 1;
  let squadHp = current.squadHp;
  let lootCredits = current.lootCredits;
  let lootXp = current.lootXp;
  let lootShards = current.lootShards;
  let lootCrates = current.lootCrates;
  const lootResources: Partial<Record<ResourceId, number>> = { ...current.lootResources };
  let bossDefeated = current.bossDefeated;
  let status: SpaceDungeonState['status'] = current.status;
  let lastLog = '';
  let eventTone: 'gold' | 'emerald' | 'coral' | 'cyan' = 'cyan';
  let pendingRoomChoice: SpaceDungeonState['pendingRoomChoice'] = null;

  const depthMult = 1 + ((current.depth || 1) - 1) * 0.45;
  const yearDef = getGalacticYearDef(variety.galacticYearId);
  const doctrine = getDoctrineDef(variety.doctrineId);
  const rewardMult =
    depthMult *
    (variety.galacticYearId === 'imperial_embargo' ? 1.5 : yearDef.missionCreditsMult) *
    (doctrine?.id === 'outlaw_corsair' ? 1.3 : 1) *
    (variety.permanentCampaignBonuses.includes('camp_cartel_kingpin') ? 1.25 : 1);

  const cells = current.cells.map((cell) => {
    if (cell.row !== targetRow || cell.col !== targetCol) return cell;
    if (cell.cleared) {
      lastLog = `Passage par ${cell.label} (déjà sécurisée).`;
      return { ...cell, revealed: true };
    }

    const baseVal = 140 + current.difficulty * 85;
    switch (cell.kind) {
      case 'loot': {
        const cr = Math.round(baseVal * (0.9 + Math.random() * 0.5) * rewardMult);
        lootCredits += cr;
        lootXp += 30;
        lastLog = `${cell.label} forcé : +${cr} CR et +30 XP !`;
        eventTone = 'gold';
        break;
      }
      case 'ore': {
        const oreList: ResourceId[] = ['duranium', 'dilithium', 'tritanium', 'isolinear', 'biosamples'];
        const oreId = oreList[Math.floor(Math.random() * oreList.length)];
        const qty = Math.round((3 + current.difficulty * 2) * depthMult);
        lootResources[oreId] = (lootResources[oreId] || 0) + qty;
        lootXp += 25;
        lastLog = `${cell.label} : +${qty} ${RESOURCES[oreId].name} récupérés.`;
        eventTone = 'emerald';
        break;
      }
      case 'oxygen': {
        const o2Gain = 4;
        const hpGain = 24;
        oxygen = Math.min(current.maxOxygen, oxygen + o2Gain);
        squadHp = Math.min(current.maxSquadHp, squadHp + hpGain);
        lastLog = `${cell.label} activé : +${o2Gain} O2 et +${hpGain} PV d’escouade !`;
        eventTone = 'emerald';
        break;
      }
      case 'secret': {
        pendingRoomChoice = {
          row: targetRow,
          col: targetCol,
          title: `Chambre Secrète · ${cell.label}`,
          prompt:
            'Un coffre précurseur scellé par un verrou quantique trône au centre de la salle. Comment procéder ?',
          options: [
            {
              id: 'hack_vault',
              label: 'Pirater le noyau quantique (Science)',
              hint: 'Fort butin (+1 Éclat +1 Caisse + Crédits ×1,9) mais risque de contre-mesure',
            },
            {
              id: 'safe_extract',
              label: 'Récupérer les réserves périphériques',
              hint: '100 % sûr : Crédits +2 O2 +55 XP sans aucun dégât',
            },
          ],
        };
        lastLog = `${cell.label} découverte ! Choisissez votre approche tactique.`;
        eventTone = 'gold';
        break;
      }
      case 'trap': {
        const disarmChance = Math.min(82, 25 + state.officer.stats.engineering * 0.7);
        if (Math.random() * 100 < disarmChance) {
          lootXp += 40;
          lastLog = `${cell.label} désamorcé par votre ingénierie ! (+40 XP, 0 dégât)`;
          eventTone = 'cyan';
        } else {
          const dmg = 16 + current.difficulty * 5;
          squadHp = Math.max(0, squadHp - dmg);
          lastLog = `${cell.label} déclenché ! L’escouade perd -${dmg} PV.`;
          eventTone = 'coral';
        }
        break;
      }
      case 'boss': {
        const power = state.officer.stats.tactics + state.officer.stats.command + state.crew.length * 10;
        const dmg = Math.max(10, 34 + current.difficulty * 6 - Math.floor(power / 8));
        squadHp = Math.max(0, squadHp - dmg);
        if (squadHp > 0) {
          bossDefeated = true;
          const bossCr = Math.round(baseVal * 3.2 * rewardMult);
          lootCredits += bossCr;
          lootShards += 1;
          lootCrates += 1;
          lootXp += 140;
          lastLog = `BOSS VAINCU (${cell.label}) ! +${bossCr} CR, +1 Caisse et +1 Éclat ! Extrayez ou descendez plus profond !`;
          eventTone = 'gold';
        } else {
          lastLog = `${cell.label} a submergé l’escouade (-${dmg} PV).`;
          eventTone = 'coral';
        }
        break;
      }
      default: {
        lootXp += 12;
        lastLog = `${cell.label} inspectée (+12 XP).`;
        break;
      }
    }

    return { ...cell, revealed: true, cleared: true };
  });

  if (squadHp <= 0 || oxygen <= 0) {
    status = 'failed';
    pendingRoomChoice = null;
    lastLog =
      squadHp <= 0
        ? `${lastLog} Escouade hors combat : évacuation d’urgence (30 % du butin sauvé).`
        : `${lastLog} Réserves d’O2 épuisées : évacuation d’urgence (30 % du butin sauvé).`;
    eventTone = 'coral';
  }

  return {
    dungeon: {
      ...current,
      playerRow: targetRow,
      playerCol: targetCol,
      oxygen: Math.max(0, oxygen),
      squadHp: Math.max(0, squadHp),
      lootCredits,
      lootXp,
      lootShards,
      lootCrates,
      lootResources,
      bossDefeated,
      status,
      lastLog,
      cells,
      pendingRoomChoice,
    },
    eventTone,
  };
}

// ============================================================================
// 8. MINI-JEUX TACTIQUES POUR MISSIONS
// ============================================================================

export function getMiniGameForMission(mission: PlayableMission): MiniGameKind {
  if (mission.statKey === 'science') return 'signal_decode';
  if (mission.statKey === 'engineering') return 'reactor_balance';
  if (mission.statKey === 'tactics' || mission.isCombatSpace) return 'asteroid_dodge';
  return 'diplomacy_duel';
}

export const MINIGAME_LABELS: Record<MiniGameKind, { name: string; hint: string }> = {
  signal_decode: {
    name: 'Décodage de Signal Alien',
    hint: 'Trouvez la séquence de 4 glyphes en 6 essais.',
  },
  reactor_balance: {
    name: 'Stabilisation du Réacteur',
    hint: 'Maintenez les 3 noyaux en zone verte pendant 9 secondes.',
  },
  asteroid_dodge: {
    name: 'Esquive d’Astéroïdes',
    hint: 'Pilotez entre les 5 couloirs et survivez 12 secondes.',
  },
  diplomacy_duel: {
    name: 'Duel de Négociation',
    hint: 'Atteignez 100 % d’Accord avant que la Tension n’explose.',
  },
};

// ============================================================================
// 9. HYDRATATION & MODIFICATEURS GLOBAUX DE GAMEPLAY
// ============================================================================

export function createInitialVarietyState(year: number, playerLevel = 1): VarietyState {
  const campaigns: Record<string, CampaignProgress> = {};
  for (const camp of STORY_CAMPAIGNS) {
    campaigns[camp.id] = {
      campaignId: camp.id,
      currentChapter: 0,
      choicesMade: [],
      completed: false,
    };
  }

  return {
    galacticYearId: 'golden_trade',
    galacticYearStarted: year,
    doctrineId: null,
    decreeUsedThisMonth: false,
    nemesis: createNemesis(playerLevel, 0),
    nemesisDefeatedTotal: 0,
    campaigns,
    permanentCampaignBonuses: [],
    activeDungeon: null,
    dungeonsCleared: 0,
    miniGamesWon: 0,
  };
}

export function hydrateVarietyState(state: GameState): VarietyState {
  const base = createInitialVarietyState(state.officer.year, state.officer.level);
  if (!state.variety) return base;

  const campaigns: Record<string, CampaignProgress> = { ...base.campaigns };
  if (state.variety.campaigns) {
    for (const [k, v] of Object.entries(state.variety.campaigns)) {
      campaigns[k] = v;
    }
  }

  return {
    ...base,
    ...state.variety,
    campaigns,
    permanentCampaignBonuses: state.variety.permanentCampaignBonuses || [],
    nemesis: state.variety.nemesis || base.nemesis,
  };
}

export interface GlobalGameplayModifiers {
  missionCreditsMult: number;
  missionXpMult: number;
  missionEnergyMult: number;
  colonyIncomeMult: number;
  harvestMult: number;
  critBonusPct: number;
  fuelDiscountPct: number;
  crewXpMult: number;
  combatPowerMult: number;
  combatShieldMult: number;
  smugglingRewardMult: number;
  extraEnergyPerMonth: number;
}

/**
 * Computes combined live modifiers from:
 * - Galactic Year Season
 * - Active Command Doctrine
 * - Evolved Bridge Crew (levels + specializations)
 * - Permanent Campaign Endings
 * - Independent Pioneer (Sans Grade) free-captain perk (+20% mission credits)
 */
export function getGlobalGameplayModifiers(state: GameState): GlobalGameplayModifiers {
  const variety = hydrateVarietyState(state);
  const yearDef = getGalacticYearDef(variety.galacticYearId);
  const doctrine = getDoctrineDef(variety.doctrineId);
  const crewBonuses = getCrewEvolutionBonuses(state.crew);
  const perms = variety.permanentCampaignBonuses;

  const isRankless = state.officer.careerMode === 'INDEPENDENT_PIONEER';

  const missionCreditsMult =
    yearDef.missionCreditsMult *
    (doctrine?.missionCreditsMult ?? 1) *
    (1 + crewBonuses.missionCreditsPct / 100) *
    (isRankless ? 1.2 : 1) *
    (perms.includes('camp_synth_foundry') ? 1.2 : 1) *
    (perms.includes('camp_cartel_kingpin') ? 1.25 : 1) *
    (perms.includes('camp_cartel_freeports') ? 1.15 : 1);

  const missionXpMult =
    yearDef.missionXpMult *
    (doctrine?.missionXpMult ?? 1) *
    (1 + crewBonuses.xpBonusPct / 100) *
    (perms.includes('camp_synth_symbiosis') ? 1.2 : 1);

  const colonyIncomeMult =
    yearDef.colonyIncomeMult *
    (doctrine?.colonyIncomeMult ?? 1) *
    (perms.includes('camp_synth_foundry') ? 1.2 : 1) *
    (perms.includes('camp_prec_sanctuary') ? 1.25 : 1);

  const harvestMult = yearDef.harvestMult * (1 + crewBonuses.harvestBonusPct / 100);

  const critBonusPct =
    yearDef.critBonusPct +
    (doctrine?.critBonusPct ?? 0) +
    (perms.includes('camp_prec_portal') ? 12 : 0);

  const fuelDiscountPct = Math.min(
    70,
    crewBonuses.fuelDiscountPct +
      (doctrine?.fuelDiscountPct ?? 0) +
      (perms.includes('camp_prec_portal') ? 20 : 0)
  );

  const crewXpMult =
    yearDef.crewXpMult *
    (doctrine?.crewXpMult ?? 1) *
    (perms.includes('camp_synth_symbiosis') ? 1.2 : 1);

  const combatPowerMult =
    (doctrine?.combatPowerMult ?? 1) * (1 + crewBonuses.combatDamagePct / 100);

  const combatShieldMult =
    yearDef.combatShieldMult * (1 + crewBonuses.shieldBonusPct / 100);

  const extraEnergyPerMonth =
    crewBonuses.energyPerMonth + (perms.includes('camp_cartel_freeports') ? 15 : 0);

  return {
    missionCreditsMult,
    missionXpMult,
    missionEnergyMult: yearDef.missionEnergyMult,
    colonyIncomeMult,
    harvestMult,
    critBonusPct,
    fuelDiscountPct,
    crewXpMult,
    combatPowerMult,
    combatShieldMult,
    smugglingRewardMult: yearDef.smugglingRewardMult,
    extraEnergyPerMonth,
  };
}
