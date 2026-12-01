import {
  BIOME_LABELS,
  CHIEF_ARCHETYPES,
  COLONIST_ROLE_LABELS,
  COLONY_BUILDINGS,
  CROPS,
  DIVISION_OPTIONS,
  INITIAL_FACTIONS,
  INITIAL_FLEET_VESSELS,
  INITIAL_STAR_NODES,
  LEGACY_BONUSES,
  MONTH_NAMES,
  NPC_SHIP_NAMES,
  NPC_SHIP_PREFIXES,
  NPC_SHIP_TYPES,
  OFFICER_PERKS,
  PRECURSOR_ARTIFACTS,
  QUADRANTS,
  RANKS,
  REPAIR_POLICIES,
  RESOURCES,
  RESOURCE_LIST,
  SETTLEMENT_TIERS,
  SHIP_BLUEPRINTS,
  SHIP_MODULES,
  SPECIES_OPTIONS,
  STARBASE_MODULES,
  TAX_POLICIES,
  generateChiefCandidates,
  generateColonistCandidates,
  generateCrewCandidates,
  generateMissionContracts,
  pickRandom,
  randomId,
} from './data';
import { createColonyExecutiveEvent, createStardateLifeEvent } from './events';
import {
  createInitialStocks,
  evaluateAchievements,
  getDynastyAchievementBonus,
  hasTech,
  pickMonthlyAuctionArtifact,
  simulateStocksTurn,
} from './advancedSystems';
import { createInitialAddictiveState, hydrateAddictiveState } from './addictiveSystems';
import {
  DEFAULT_COLONY_PERK_LEVELS,
  addSeasonPoints,
  createInitialSeasonPass,
  generateMonthlyChallenges,
  generatePlayableMissions,
  getColonyPerkEffects,
  getOfficerPerkEffects,
  grantColonyXp,
  hydrateColonyProgression,
  hydrateSeasonPass,
} from './progressionSystems';
import {
  createInitialVarietyState,
  createNemesis,
  getEffectiveRankIndex,
  getGalacticYearDef,
  getGlobalGameplayModifiers,
  getIndependentMonthlyContractIncome,
  getOfficerDisplayTitle,
  grantCrewXpToRoster,
  hydrateCrewMember,
  hydrateVarietyState,
  pickNextGalacticYear,
} from './varietySystems';
import {
  adjustFactionReputation,
  createGalacticCrisis,
  createInitialRelationships,
  depositResourcesRespectingCap,
  getFactionTreaty,
  processAutonomousMissionsTurn,
  processSecondaryColoniesTurn,
  refreshMonthlyContracts,
} from './expansions';
import {
  COLONY_CHARTERS,
  COLONY_LANDING_SITES,
  appendTimelineMilestone,
  applyMarketShock,
  createInitialDistricts,
  generateColonyRequest,
  generateStarbaseContracts,
  getCrewDuoSynergies,
  getDistrictSynergySummary,
  getMegaprojectBonuses,
  hydrateLivingPlanet,
  spawnDynamicMapPhenomena,
} from './livingGalaxySystems';
import {
  BridgeCrewMember,
  ChiefDirective,
  Colonist,
  ColonyBuildingId,
  ColonyCharterId,
  ColonyChief,
  ColonyLandingSiteId,
  ColonyState,
  CropId,
  DivisionId,
  DockedVesselReceipt,
  EventChoice,
  EventOutcomeDelta,
  ExportAutoTradeState,
  ExportTradeItemId,
  FleetVessel,
  GameState,
  LegacyRecord,
  LogEntry,
  MarketState,
  MonthlySummarySnapshot,
  NarrativeEvent,
  OfficerProfile,
  PlanetBiome,
  PlanetarySurveyDeposit,
  QuadrantId,
  RepairFeePolicy,
  ResolvedEventOutcome,
  ResourceId,
  ShipClassId,
  ShipModuleKey,
  SkillKey,
  SpeciesId,
  StarNode,
  StarbaseModuleId,
  TaxPolicy,
  UniverseFeedItem,
} from './types';

export const SAVE_STORAGE_KEY = 'starfleet_chronicle_save_v1';
export const LEGACY_STORAGE_KEY = 'starfleet_chronicle_legacy_v1';

export function formatStardate(stardate: number): string {
  return stardate.toFixed(1);
}

export function formatCalendarDate(officer: Pick<OfficerProfile, 'month' | 'year'>): string {
  const m = MONTH_NAMES[(Math.max(1, Math.min(12, officer.month || 1)) - 1)] || 'Janv';
  return `${m} ${officer.year || 2401}`;
}

export function getWaitingDecisionCount(state: GameState): number {
  return (state.activeEvent ? 1 : 0) + (state.lastOutcome ? 1 : 0) + (state.pendingDecisions?.length || 0);
}

export function getCargoUsed(resources: Record<ResourceId, number>): number {
  return Object.values(resources).reduce((acc, v) => acc + v, 0);
}

export function getCargoCapacity(state: GameState): number {
  const shieldedBonus = (state.blackMarketGear || []).includes('shielded_holds') ? 45 : 0;
  if (!state.ship) return 30 + shieldedBonus;
  const bp = SHIP_BLUEPRINTS[state.ship.classId];
  return bp.baseCargo + (state.ship.modules.cargo - 1) * 35 + shieldedBonus;
}

export function getColonyHousingCap(colony: ColonyState): number {
  const perkExtra = getColonyPerkEffects(colony).extraHousing;
  return 2 + colony.buildings.shelter * 3 + colony.buildings.cottage * 4 + perkExtra;
}

export function getMaxFarmPlots(colony: ColonyState): number {
  const tierCap = SETTLEMENT_TIERS[colony.tierIndex]?.maxFarms ?? 3;
  return Math.min(12, Math.max(2, tierCap + colony.buildings.farm_hub));
}

export function getColonySurveyFarmBoostPct(colony: ColonyState | null | undefined): number {
  if (!colony || !colony.surveyedDeposits) return 0;
  return colony.surveyedDeposits.reduce((sum, dep) => sum + dep.farmYieldBoostPct, 0);
}

export function getColonySurveyFarmMult(colony: ColonyState | null | undefined): number {
  return 1 + getColonySurveyFarmBoostPct(colony) / 100;
}

export function getPlanetarySurveyCost(colony: ColonyState): { energy: number; credits: number } {
  return {
    energy: 15,
    credits: colony.buildings.research_dome >= 1 ? 150 : 280,
  };
}

export function generateMarketState(quadrantId: QuadrantId, diplomacy: number, hasSilverTongue: boolean): MarketState {
  const qIndex = QUADRANTS.findIndex((q) => q.id === quadrantId);
  const frontierBonus = 1 + qIndex * 0.08;
  const prices = {} as Record<ResourceId, number>;
  const trends = {} as Record<ResourceId, 'rising' | 'stable' | 'surplus'>;

  const shockRes = pickRandom(RESOURCE_LIST);
  const shockRising = Math.random() > 0.42;

  for (const res of RESOURCE_LIST) {
    let mult = (0.85 + Math.random() * 0.34) * frontierBonus;
    let trend: 'rising' | 'stable' | 'surplus' = 'stable';

    if (res.id === shockRes.id) {
      if (shockRising) {
        mult *= 1.42;
        trend = 'rising';
      } else {
        mult *= 0.68;
        trend = 'surplus';
      }
    } else if (mult > 1.12) {
      trend = 'rising';
    } else if (mult < 0.9) {
      trend = 'surplus';
    }

    // Diplomacy gently improves spreads via slight price calibration
    const dipAdjust = 1 - Math.min(0.08, diplomacy * 0.0008) - (hasSilverTongue ? 0.04 : 0);
    prices[res.id] = Math.max(20, Math.round(res.basePrice * mult * (trend === 'surplus' ? dipAdjust : 1)));
    trends[res.id] = trend;
  }

  const shockBanner = shockRising
    ? `Pénurie sectorielle : ${shockRes.name} très demandé (+40 % demande)`
    : `Surplus marchand : ${shockRes.name} fortement bradé cette date stellaire`;

  return { prices, trends, shockBanner };
}

export function createInitialGameState(params: {
  name: string;
  species: SpeciesId;
  division: DivisionId;
  legacyBonusId: string | null;
  careerMode?: 'STARFLEET_ACTIVE' | 'INDEPENDENT_PIONEER';
}): GameState {
  const speciesDef = SPECIES_OPTIONS.find((s) => s.id === params.species) || SPECIES_OPTIONS[0];
  const divDef = DIVISION_OPTIONS.find((d) => d.id === params.division) || DIVISION_OPTIONS[0];
  const startMode = params.careerMode ?? 'STARFLEET_ACTIVE';

  const legacyXp = params.legacyBonusId === 'legacy_xp' ? 4 : 0;
  const legacyCreds = params.legacyBonusId === 'legacy_credits' ? 1800 : 0;

  const stats = {
    command: 14 + (speciesDef.modifiers.command || 0) + (divDef.modifiers.command || 0) + legacyXp,
    tactics: 14 + (speciesDef.modifiers.tactics || 0) + (divDef.modifiers.tactics || 0) + legacyXp,
    science: 14 + (speciesDef.modifiers.science || 0) + (divDef.modifiers.science || 0) + legacyXp,
    engineering: 14 + (speciesDef.modifiers.engineering || 0) + (divDef.modifiers.engineering || 0) + legacyXp,
    diplomacy: 14 + (speciesDef.modifiers.diplomacy || 0) + (divDef.modifiers.diplomacy || 0) + legacyXp,
  };

  const startingCredits = divDef.startingCredits + legacyCreds + (startMode === 'INDEPENDENT_PIONEER' ? 450 : 0);
  const nodes: StarNode[] = INITIAL_STAR_NODES.map((n) => {
    const copy: StarNode = {
      ...n,
      planet: n.planet ? { ...n.planet } : undefined,
    };
    if (copy.planet) {
      copy.planet.living = hydrateLivingPlanet(copy) || undefined;
    }
    return copy;
  });

  const resources: Record<ResourceId, number> = {
    duranium: params.legacyBonusId === 'legacy_credits' ? 6 : 2,
    dilithium: 0,
    biosamples: 0,
    tritanium: 2,
    deuterium: 8,
    isolinear: 0,
  };

  const fleetVessels: FleetVessel[] = INITIAL_FLEET_VESSELS.map((v) => ({
    ...v,
    routeNodeIds: [...v.routeNodeIds],
  }));

  const universeFeed: UniverseFeedItem[] = [
    {
      id: randomId('uni'),
      stardate: '2401.1',
      quadrantName: 'Cœur de Sol & Frontière',
      headline: 'Vanguard Éclaireur a quitté la Base stellaire Alpha-01 pour un relevé approfondi près de Nouvel Éden IV.',
    },
    {
      id: randomId('uni'),
      stardate: '2401.1',
      quadrantName: 'Nébuleuse Azur',
      headline: 'Vanguard Endeavour a capté de faibles harmoniques Précurseurs au cœur du Nuage ionique de Cobalt.',
    },
    {
      id: randomId('uni'),
      stardate: '2401.1',
      quadrantName: 'Bordure Valkyrie',
      headline: 'Vanguard Méridien a ouvert les fréquences de premier contact au-dessus d’Aurelia Prime.',
    },
  ];

  const firstLog: LogEntry = {
    id: randomId('log'),
    stardate: '2401.1',
    age: 20,
    category: 'career',
    title:
      startMode === 'INDEPENDENT_PIONEER'
        ? 'Départ en Capitaine Libre (Sans Grade)'
        : 'Affectation à bord du Vanguard Éclaireur',
    summary:
      startMode === 'INDEPENDENT_PIONEER'
        ? `${params.name} (${speciesDef.name}, ${divDef.name}) démarre sa carrière sans grade militaire (+20 % crédits missions, contrats libres, accès direct au chantier et aux colonies). Progressez librement par Niveau & Notoriété ou rejoignez la Flotte à tout moment.`
        : `${params.name} (${speciesDef.name}, ${divDef.name}) a rejoint l’équipage actif du Vanguard Éclaireur sous le Capt. Oren Reyes au grade de Matelot. Grimpez jusqu’à Amiral — ou passez en Carrière Libre sans grade quand vous le souhaitez.`,
  };

  const cleanName = params.name.trim() || 'Alex Vance';
  const nameParts = cleanName.split(/\s+/);
  const lineageName = nameParts[nameParts.length - 1] || 'Vance';

  return {
    phase: 'PLAYING',
    officer: {
      name: cleanName,
      lineageName,
      generation: 1,
      species: params.species,
      division: params.division,
      careerMode: startMode,
      assignedFleetShipId: startMode === 'STARFLEET_ACTIVE' ? 'uss_pathfinder' : null,
      age: 20,
      month: 1,
      year: 2401,
      quarter: 1,
      stardate: 2401.1,
      yearsServed: 0,
      rankIndex: 0,
      level: 1,
      xp: 0,
      nextLevelXp: 160,
      skillPoints: 2,
      perkPoints: 3,
      stats,
      perks: [],
      perkLevels: {},
      health: 100,
      morale: 85,
      energy: 100,
      standing: 15,
      credits: startingCredits,
      actionsTakenThisTurn: 0,
      careerStats: {
        battlesWon: 0,
        awayMissions: 0,
        anomaliesSolved: 0,
        sectorsCharted: 2,
        cropsHarvested: 0,
        vesselsDockedTotal: 0,
        peakCredits: startingCredits,
      },
    },
    ship: null,
    escortWingmen: 0,
    resources,
    discoveredArtifacts: [],
    crew: [],
    crewCandidates: generateCrewCandidates(0, 4),
    colonistCandidates: generateColonistCandidates(4),
    chiefCandidates: generateChiefCandidates(3),
    currentQuadrant: 'sol_core',
    currentNodeId: 'sol_verdant',
    nodes,
    fleetVessels,
    universeFeed,
    market: generateMarketState('sol_core', stats.diplomacy, false),
    colony: null,
    secondaryColonies: [],
    factions: INITIAL_FACTIONS.map((f) => ({ ...f })),
    relationships: createInitialRelationships(20),
    activeMissions: [],
    availableContracts: generateMissionContracts(0, 4),
    activeCrisis: null,
    researchedTechs: [],
    stocks: createInitialStocks(),
    blackMarketGear: [],
    monthlyAuctionArtifactId: pickMonthlyAuctionArtifact([]),
    unlockedAchievements: [],
    activeBattle: null,
    addictive: {
      ...createInitialAddictiveState(),
      overdriveCharge: 0,
      overdriveActionsLeft: 0,
      overdriveTier: 2,
      commandStreak: 0,
      monthlySupplyClaimed: false,
      supplyStreak: 0,
      missionsCompletedTotal: 0,
      activeMonthsStreak: 0,
      activeChain: null,
      seasonPass: createInitialSeasonPass(1),
      monthlyChallenges: generateMonthlyChallenges(1, false),
      pendingDoubleOrNothing: null,
    },
    availableMissions: generatePlayableMissions(1),
    variety: createInitialVarietyState(2401, 1),
    lastMissionOutcome: null,
    promotionCeremony: null,
    log: [firstLog],
    pendingDecisions: [],
    activeEvent: null,
    lastOutcome: null,
    soundEnabled: true,
    legacyBonusId: params.legacyBonusId,
    playTimeSeconds: 0,
    timeline: [
      {
        id: randomId('tl'),
        stardate: '2401.1',
        calendarDate: 'Janv 2401',
        playTimeSeconds: 0,
        title: startMode === 'INDEPENDENT_PIONEER' ? 'Départ en Capitaine Libre' : 'Entrée dans Starfleet',
        detail: firstLog.summary,
      },
    ],
    marketEffects: [],
    lastMarketHeadline: 'Marchés galactiques stables à l’ouverture de l’année 2401.',
    galaxySectorIndex: 1,
    galaxySectorName: 'Secteur Origine #1',
    atlasPlanetsCataloged: 0,
    monthlySummary: null,
  };
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.officer) return null;
    // Hydrate newly added fields cleanly for existing saves
    const nameParts = (parsed.officer.name || 'Alex Vance').trim().split(/\s+/);
    const hydratedPerkLevels: Record<string, number> = { ...(parsed.officer.perkLevels || {}) };
    for (const pId of parsed.officer.perks || []) {
      if (!hydratedPerkLevels[pId]) hydratedPerkLevels[pId] = 1;
    }
    const officer = {
      ...parsed.officer,
      lineageName: parsed.officer.lineageName || nameParts[nameParts.length - 1] || 'Vance',
      generation: parsed.officer.generation ?? 1,
      month: parsed.officer.month ?? Math.min(12, Math.max(1, ((parsed.officer.quarter || 1) - 1) * 3 + 1)),
      year: parsed.officer.year ?? Math.floor(parsed.officer.stardate || 2401),
      careerMode: parsed.officer.careerMode ?? (parsed.colony ? 'INDEPENDENT_PIONEER' : 'STARFLEET_ACTIVE'),
      perkPoints: parsed.officer.perkPoints ?? Math.max(2, (parsed.officer.level || 1) * 2),
      perkLevels: hydratedPerkLevels,
      assignedFleetShipId:
        parsed.officer.assignedFleetShipId !== undefined
          ? parsed.officer.assignedFleetShipId
          : parsed.ship || parsed.colony
          ? null
          : 'uss_pathfinder',
    };
    const colony = parsed.colony
      ? (() => {
          const base = hydrateColonyProgression({
            ...parsed.colony,
            delegation: parsed.colony.delegation ?? {
              autoBuildHouses: true,
              autoUpgradeBuildings: true,
              autoRecruitColonists: false,
            },
            surveyedDeposits: parsed.colony.surveyedDeposits ?? [],
            surveyScansRemaining:
              parsed.colony.surveyScansRemaining !== undefined
                ? parsed.colony.surveyScansRemaining
                : Math.max(0, 3 - (parsed.colony.surveyedDeposits?.length || 0)),
            exportAutoTrade: hydrateExportAutoTrade(parsed.colony.exportAutoTrade),
            landingSite: parsed.colony.landingSite || 'fertile_valley',
            charter: parsed.colony.charter || 'trade_city',
            districts:
              parsed.colony.districts && parsed.colony.districts.length > 0
                ? parsed.colony.districts
                : createInitialDistricts(parsed.colony.biome, parsed.colony.landingSite || 'fertile_valley'),
            terraformingProgress: parsed.colony.terraformingProgress ?? 0,
            activeRequest: parsed.colony.activeRequest ?? null,
          });
          if (base.starbase) {
            base.starbase = {
              ...base.starbase,
              activeContracts:
                base.starbase.activeContracts && base.starbase.activeContracts.length > 0
                  ? base.starbase.activeContracts
                  : generateStarbaseContracts(base.starbase),
              megaprojects: base.starbase.megaprojects || {},
              refineryUsedThisMonth: base.starbase.refineryUsedThisMonth ?? 0,
            };
          }
          return base;
        })()
      : null;
    const hydratedNodes = (parsed.nodes || INITIAL_STAR_NODES).map((n) => {
      if (!n.planet) return n;
      return {
        ...n,
        planet: {
          ...n.planet,
          living: hydrateLivingPlanet(n) || undefined,
        },
      };
    });
    return {
      ...parsed,
      nodes: hydratedNodes,
      officer,
      crew: (parsed.crew || []).map(hydrateCrewMember),
      colony,
      secondaryColonies: parsed.secondaryColonies || [],
      factions:
        parsed.factions && parsed.factions.length > 0
          ? parsed.factions
          : INITIAL_FACTIONS.map((f) => ({ ...f })),
      relationships:
        parsed.relationships && parsed.relationships.length > 0
          ? parsed.relationships
          : createInitialRelationships(officer.age),
      activeMissions: parsed.activeMissions || [],
      availableContracts:
        parsed.availableContracts && parsed.availableContracts.length > 0
          ? parsed.availableContracts
          : generateMissionContracts(getEffectiveRankIndex(officer), 4),
      activeCrisis: parsed.activeCrisis ?? null,
      researchedTechs: parsed.researchedTechs || [],
      stocks: parsed.stocks && parsed.stocks.length > 0 ? parsed.stocks : createInitialStocks(),
      blackMarketGear: parsed.blackMarketGear || [],
      monthlyAuctionArtifactId:
        parsed.monthlyAuctionArtifactId !== undefined
          ? parsed.monthlyAuctionArtifactId
          : pickMonthlyAuctionArtifact(parsed.discoveredArtifacts || []),
      unlockedAchievements: parsed.unlockedAchievements || [],
      activeBattle: parsed.activeBattle ?? null,
      addictive: {
        ...hydrateAddictiveState(parsed.addictive, parsed),
        overdriveCharge: parsed.addictive?.overdriveCharge ?? 0,
        overdriveActionsLeft: parsed.addictive?.overdriveActionsLeft ?? 0,
        overdriveTier: parsed.addictive?.overdriveTier === 3 ? 3 : 2,
        commandStreak: parsed.addictive?.commandStreak ?? 0,
        monthlySupplyClaimed: parsed.addictive?.monthlySupplyClaimed ?? false,
        supplyStreak: parsed.addictive?.supplyStreak ?? 0,
        missionsCompletedTotal: parsed.addictive?.missionsCompletedTotal ?? 0,
        activeMonthsStreak: parsed.addictive?.activeMonthsStreak ?? 0,
        activeChain: parsed.addictive?.activeChain ?? null,
        seasonPass: hydrateSeasonPass(parsed.addictive?.seasonPass),
        monthlyChallenges:
          parsed.addictive?.monthlyChallenges && parsed.addictive.monthlyChallenges.length > 0
            ? parsed.addictive.monthlyChallenges
            : generateMonthlyChallenges(officer.level, Boolean(colony)),
        pendingDoubleOrNothing: parsed.addictive?.pendingDoubleOrNothing ?? null,
      },
      variety: hydrateVarietyState({ ...parsed, officer }),
      availableMissions: (() => {
        const usable = (parsed.availableMissions || []).filter(
          (m) => !m.completed && officer.level >= m.minLevel
        );
        return usable.length >= 4 ? usable : generatePlayableMissions(officer.level);
      })(),
      lastMissionOutcome: parsed.lastMissionOutcome ?? null,
      promotionCeremony: parsed.promotionCeremony ?? null,
      fleetVessels:
        parsed.fleetVessels && parsed.fleetVessels.length > 0
          ? parsed.fleetVessels
          : INITIAL_FLEET_VESSELS.map((v) => ({ ...v, routeNodeIds: [...v.routeNodeIds] })),
      universeFeed: parsed.universeFeed || [],
      pendingDecisions: parsed.pendingDecisions || [],
      playTimeSeconds: parsed.playTimeSeconds ?? 0,
      timeline: parsed.timeline || [],
      marketEffects: parsed.marketEffects || [],
      lastMarketHeadline: parsed.lastMarketHeadline || 'Marchés galactiques en observation.',
      galaxySectorIndex: parsed.galaxySectorIndex ?? 1,
      galaxySectorName: parsed.galaxySectorName || 'Secteur Origine #1',
      atlasPlanetsCataloged: parsed.atlasPlanetsCataloged ?? 0,
      monthlySummary: parsed.monthlySummary ?? null,
    };
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota issues
  }
}

export function loadLegacyHall(): LegacyRecord[] {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LegacyRecord[];
  } catch {
    return [];
  }
}

export function saveLegacyRecord(record: LegacyRecord): LegacyRecord[] {
  const existing = loadLegacyHall();
  const next = [record, ...existing].slice(0, 12);
  try {
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function addLog(
  state: GameState,
  category: LogEntry['category'],
  title: string,
  summary: string
): LogEntry[] {
  const entry: LogEntry = {
    id: randomId('log'),
    stardate: formatStardate(state.officer.stardate),
    age: state.officer.age,
    category,
    title,
    summary,
  };
  return [entry, ...state.log].slice(0, 120);
}

export function grantOfficerXp(officer: GameState['officer'], rawXp: number, hasChronosRelic: boolean): GameState['officer'] {
  const perkXpMult = getOfficerPerkEffects(officer).xpMult;
  const amount = Math.round(rawXp * (hasChronosRelic ? 1.18 : 1) * perkXpMult);
  let xp = officer.xp + amount;
  let level = officer.level;
  let nextLevelXp = officer.nextLevelXp;
  let skillPoints = officer.skillPoints;
  let perkPoints = officer.perkPoints ?? 0;

  while (xp >= nextLevelXp) {
    xp -= nextLevelXp;
    level += 1;
    skillPoints += 3;
    perkPoints += 2;
    nextLevelXp = Math.round(160 * Math.pow(1.24, level - 1));
  }

  return {
    ...officer,
    xp,
    level,
    nextLevelXp,
    skillPoints,
    perkPoints,
  };
}

export function canPromote(officer: GameState['officer']): boolean {
  const nextRank = RANKS[officer.rankIndex + 1];
  if (!nextRank) return false;
  return (
    officer.level >= nextRank.minLevel &&
    officer.standing >= nextRank.minStanding &&
    officer.yearsServed >= nextRank.minYears
  );
}

export function applyOutcomeDelta(
  state: GameState,
  delta: EventOutcomeDelta
): { nextState: GameState; deltaLabels: string[] } {
  const labels: string[] = [];
  let officer = { ...state.officer, careerStats: { ...state.officer.careerStats } };
  let ship = state.ship ? { ...state.ship } : null;
  const resources = { ...state.resources };
  let colony = state.colony ? { ...state.colony, colonists: [...state.colony.colonists] } : null;
  let discoveredArtifacts = [...state.discoveredArtifacts];
  const hasChronos = Boolean(ship?.artifacts.includes('chronos_sextant'));

  if (delta.xp) {
    officer = grantOfficerXp(officer, delta.xp, hasChronos);
    labels.push(`+${Math.round(delta.xp * (hasChronos ? 1.18 : 1))} XP`);
  }
  if (delta.credits) {
    officer.credits = Math.max(0, officer.credits + delta.credits);
    officer.careerStats.peakCredits = Math.max(officer.careerStats.peakCredits, officer.credits);
    labels.push(`${delta.credits >= 0 ? '+' : ''}${delta.credits.toLocaleString('fr-FR')} CR`);
  }
  if (delta.standing) {
    officer.standing = Math.max(0, officer.standing + delta.standing);
    labels.push(`${delta.standing >= 0 ? '+' : ''}${delta.standing} Prestige`);
  }
  if (delta.health) {
    officer.health = Math.max(10, Math.min(100, officer.health + delta.health));
    labels.push(`${delta.health >= 0 ? '+' : ''}${delta.health} Santé`);
  }
  if (delta.morale) {
    officer.morale = Math.max(5, Math.min(100, officer.morale + delta.morale));
    labels.push(`${delta.morale >= 0 ? '+' : ''}${delta.morale} Moral`);
  }
  if (delta.energy) {
    officer.energy = Math.max(0, Math.min(100, officer.energy + delta.energy));
    labels.push(`${delta.energy >= 0 ? '+' : ''}${delta.energy} Énergie`);
  }
  if (delta.hull && ship) {
    const shieldMitigation = delta.hull < 0 ? Math.max(0.45, 1 - ship.modules.shields * 0.08) : 1;
    const adjustedHull = delta.hull < 0 ? Math.round(delta.hull * shieldMitigation) : delta.hull;
    ship.hull = Math.max(10, Math.min(ship.maxHull, ship.hull + adjustedHull));
    labels.push(`${adjustedHull >= 0 ? '+' : ''}${adjustedHull} Coque`);
  }
  if (delta.fuel) {
    resources.deuterium = Math.max(0, resources.deuterium + delta.fuel);
    labels.push(`${delta.fuel >= 0 ? '+' : ''}${delta.fuel} Deutérium`);
  }
  if (delta.resources) {
    const cap = getCargoCapacity(state);
    for (const [k, v] of Object.entries(delta.resources)) {
      if (!v) continue;
      const key = k as ResourceId;
      const used = getCargoUsed(resources);
      const addable = v > 0 ? Math.min(v, Math.max(0, cap - used)) : v;
      if (addable !== 0) {
        resources[key] = Math.max(0, resources[key] + addable);
        labels.push(`${addable > 0 ? '+' : ''}${addable} ${RESOURCES[key].name}`);
      }
    }
  }
  if (delta.treasury && colony) {
    colony.treasury = Math.max(0, colony.treasury + delta.treasury);
    labels.push(`${delta.treasury >= 0 ? '+' : ''}${delta.treasury.toLocaleString('fr-FR')} CR Trésorerie`);
  }
  if (delta.colonyMorale && colony) {
    colony.morale = Math.max(10, Math.min(100, colony.morale + delta.colonyMorale));
    labels.push(`${delta.colonyMorale >= 0 ? '+' : ''}${delta.colonyMorale} Moral colonie`);
  }
  if (delta.food && colony) {
    colony.foodStock = Math.max(0, colony.foodStock + delta.food);
    labels.push(`+${delta.food} Vivres`);
  }
  if (delta.addColonist && colony) {
    const housing = getColonyHousingCap(colony);
    if (colony.colonists.length < housing + 2) {
      colony.colonists.push(delta.addColonist);
      labels.push(`+1 Colon (${delta.addColonist.name})`);
    }
  }
  if (delta.unlockArtifactId && !discoveredArtifacts.includes(delta.unlockArtifactId)) {
    discoveredArtifacts.push(delta.unlockArtifactId);
    const art = PRECURSOR_ARTIFACTS.find((a) => a.id === delta.unlockArtifactId);
    if (art) {
      labels.push(`Relique trouvée : ${art.name}`);
    }
  }

  // Aegis Capacitor relic: auto shield restore after combat
  if (ship && ship.artifacts.includes('aegis_capacitor')) {
    ship.shields = Math.min(ship.maxShields, ship.shields + Math.round(ship.maxShields * 0.2));
  }

  return {
    nextState: {
      ...state,
      officer,
      ship,
      resources,
      colony,
      discoveredArtifacts,
    },
    deltaLabels: labels,
  };
}

export function resolveEventChoice(state: GameState, choice: EventChoice): GameState {
  if (!state.activeEvent) return state;
  let working = { ...state };
  if (choice.costCredits && working.officer.credits < choice.costCredits) {
    return state;
  }
  if (choice.costCredits) {
    working = {
      ...working,
      officer: { ...working.officer, credits: working.officer.credits - choice.costCredits },
    };
  }

  const roll = Math.random() * 100;
  const succeeded = roll <= choice.successChance;
  const delta = succeeded ? choice.successDelta : choice.failureDelta || {};
  const narrative = succeeded ? choice.onSuccessText : choice.onFailureText || choice.onSuccessText;

  const { nextState, deltaLabels } = applyOutcomeDelta(working, delta);

  const careerStats = { ...nextState.officer.careerStats };
  if (state.activeEvent.category === 'combat' && succeeded) careerStats.battlesWon += 1;
  if (state.activeEvent.category === 'away') careerStats.awayMissions += 1;
  if (state.activeEvent.category === 'expedition' && succeeded) careerStats.anomaliesSolved += 1;

  const logCat =
    state.activeEvent.category === 'combat'
      ? 'combat'
      : state.activeEvent.category === 'away' || state.activeEvent.category === 'expedition'
      ? 'away'
      : state.activeEvent.category === 'colony'
      ? 'colony'
      : 'career';

  const nextLog = addLog(
    nextState,
    logCat,
    state.activeEvent.title,
    `${narrative}${deltaLabels.length ? ` (${deltaLabels.join(', ')})` : ''}`
  );

  const outcome: ResolvedEventOutcome = {
    title: state.activeEvent.title,
    succeeded,
    narrative,
    deltas: deltaLabels,
    nextStep: succeeded ? choice.nextStep : undefined,
  };

  return {
    ...nextState,
    officer: { ...nextState.officer, careerStats },
    log: nextLog,
    activeEvent: null,
    lastOutcome: outcome,
  };
}

function simulateColonyAndStarbaseTurn(state: GameState): {
  colony: ColonyState | null;
  officerCreditShare: number;
  officerXpBonus: number;
  extractedToPlayer: Partial<Record<ResourceId, number>>;
  dockedCount: number;
  autoScannedNodeName: string | null;
  updatedNodes: StarNode[];
} {
  if (!state.colony) {
    return {
      colony: null,
      officerCreditShare: 0,
      officerXpBonus: 0,
      extractedToPlayer: {},
      dockedCount: 0,
      autoScannedNodeName: null,
      updatedNodes: state.nodes,
    };
  }

  const colony: ColonyState = {
    ...state.colony,
    buildings: { ...state.colony.buildings },
    farms: state.colony.farms.map((f) => ({ ...f })),
    colonists: state.colony.colonists.map((c) => ({ ...c })),
    reports: [...state.colony.reports],
    exportAutoTrade: hydrateExportAutoTrade(state.colony.exportAutoTrade),
    starbase: state.colony.starbase
      ? {
          ...state.colony.starbase,
          modules: { ...state.colony.starbase.modules },
          lastDockedVessels: [],
        }
      : null,
  };

  const chief = colony.chief;
  const autonomousActions: string[] = [];
  let cropAutoExportOfficerCredits = 0;
  let cropAutoExportUnits = 0;

  // 1. Planetary weather roll
  const weathers: ColonyState['weather'][] = ['Solar Bloom', 'Clear Skies', 'Clear Skies', 'Monsoon', 'Dust Storm'];
  colony.weather = pickRandom(weathers);
  const weatherFarmMult =
    colony.weather === 'Solar Bloom'
      ? 1.35
      : colony.weather === 'Monsoon'
      ? 1.15
      : colony.weather === 'Dust Storm'
      ? 0.78
      : 1.0;

  // 2. Exo-Farm growth & Chief auto-harvest / auto-plant
  const officerPerkFx = getOfficerPerkEffects(state.officer);
  const colonyPerkFx = getColonyPerkEffects(colony);
  const farmers = colony.colonists.filter((c) => c.role === 'farmer');
  const farmerSkill = farmers.reduce((s, c) => s + c.skill, 0);
  const agrarianBonus =
    (chief?.archetype === 'agrarian' ? 1.25 : 1) *
    officerPerkFx.farmYieldMult *
    colonyPerkFx.farmYieldMult *
    (state.ship?.artifacts.includes('solaris_seed_core') ? 1.4 : 1);
  const granaryMult = 1 + colony.buildings.farm_hub * 0.15;
  const fertilityMult = colony.fertility / 80;
  const surveyFarmMult = getColonySurveyFarmMult(colony);

  let foodProduced = Math.round((6 + farmers.length * 4 + farmerSkill * 0.8) * colonyPerkFx.farmYieldMult);
  let cropExportCredits = 0;
  let bioHarvested = 0;

  const foodNeedEstimate = Math.max(4, colony.colonists.length * 3);
  const exportMult = getExportAutoTradeMultiplier(state, colony);

  for (const plot of colony.farms) {
    if (plot.cropId) {
      const growthStep = 1 + (plot.greenhouse ? 0.5 : 0);
      plot.progress += growthStep;
      const crop = CROPS[plot.cropId];
      const cropExportEnabled = Boolean(colony.exportAutoTrade.cropAutoExport[plot.cropId]);
      const hasSafeFoodBuffer = colony.foodStock + foodProduced >= foodNeedEstimate * 2;
      // Auto-harvest if Chief is appointed OR if Crop Export Auto-Trade is toggled ON for this ripe crop
      if (plot.progress >= plot.requiredTurns && (chief || cropExportEnabled)) {
        const plotMult =
          weatherFarmMult *
          agrarianBonus *
          granaryMult *
          fertilityMult *
          surveyFarmMult *
          (plot.irrigated ? 1.25 : 1);
        const plotFood = Math.round(crop.foodYield * plotMult);
        const plotBio = Math.round(crop.bioYield * (plot.greenhouse ? 1.5 : 1));
        bioHarvested += plotBio;

        if (cropExportEnabled && hasSafeFoodBuffer) {
          // Surplus crop exported directly for +25% orbital export margin straight into officer credits
          const exportedCredits = Math.round(crop.creditValue * plotMult * 1.25 * exportMult);
          cropAutoExportOfficerCredits += exportedCredits;
          cropAutoExportUnits += Math.max(1, plotFood);
          autonomousActions.push(
            `Export auto : récolte excédentaire de ${crop.name} vendue (+${exportedCredits.toLocaleString('fr-FR')} CR directs).`
          );
        } else {
          foodProduced += plotFood;
          const treasuryShare = Math.round(crop.creditValue * plotMult * 0.6);
          cropExportCredits += treasuryShare;
          autonomousActions.push(`Récolte de ${crop.name} (+${plotFood} vivres, +${treasuryShare} CR)`);
        }

        // Replant automatically using treasury if enough credits
        if (colony.treasury >= crop.seedCost) {
          colony.treasury -= crop.seedCost;
          plot.progress = 0;
        } else {
          plot.cropId = null;
          plot.progress = 0;
        }
      }
    } else if (chief && (chief.directive === 'farming' || chief.directive === 'balanced') && colony.treasury >= CROPS.terran_wheat.seedCost) {
      const seedChoice: CropId = colony.foodStock < 35 ? 'terran_wheat' : colony.treasury > 900 ? 'starberry' : 'terran_wheat';
      colony.treasury -= CROPS[seedChoice].seedCost;
      plot.cropId = seedChoice;
      plot.progress = 0;
      plot.requiredTurns = CROPS[seedChoice].growTurns;
      autonomousActions.push(`Le Chef ${chief.name} a semé ${CROPS[seedChoice].name} sur une parcelle libre.`);
    }
  }

  colony.treasury += cropExportCredits;
  colony.exportAutoTrade = {
    ...colony.exportAutoTrade,
    lastMonthCredits: cropAutoExportOfficerCredits,
    lastMonthUnitsSold: cropAutoExportUnits,
    lifetimeCredits: colony.exportAutoTrade.lifetimeCredits + cropAutoExportOfficerCredits,
  };

  // 3. Surface Ore Extraction & Research Dome (boosted by Tech Lab, Districts, Charter, Megaprojects & Dynasty Achievements)
  const districtSynergy = getDistrictSynergySummary(colony.districts);
  const megaBonuses = getMegaprojectBonuses(colony.starbase);
  const techTerraMult = hasTech(state, 'terra_catalysts') ? 1.2 : 1;
  const techDroneMult = hasTech(state, 'hydro_drones') ? 1.25 : 1;
  const techRepMult = hasTech(state, 'replicator_grid') ? 1.25 : 1;
  const achBonus = getDynastyAchievementBonus(state);
  const charterFarmMult = colony.charter === 'eco_sanctuary' ? 1.3 : 1;
  const charterMineMult = colony.charter === 'mining_fortress' ? 1.35 : 1;
  const charterTaxMult = colony.charter === 'trade_city' ? 1.25 : 1;
  const genesisMult = megaBonuses.hasGenesisEngine ? 1.5 : 1;
  const districtFarmMult = 1 + districtSynergy.farmBonusPct / 100;
  const districtMineMult = 1 + districtSynergy.mineBonusPct / 100;
  const districtTaxMult = 1 + districtSynergy.taxBonusPct / 100;

  foodProduced = Math.round(
    foodProduced * techDroneMult * achBonus.colonyYieldMult * charterFarmMult * districtFarmMult * genesisMult
  );

  const miners = colony.colonists.filter((c) => c.role === 'miner').length;
  const scientists = colony.colonists.filter((c) => c.role === 'scientist').length;
  const extractedToPlayer: Partial<Record<ResourceId, number>> = {};
  if (colony.buildings.extractor > 0) {
    const dur = Math.max(
      1,
      Math.round(
        (colony.buildings.extractor * 1.6 + miners * 0.8) *
          (colony.minerals / 75) *
          techTerraMult *
          colonyPerkFx.miningYieldMult *
          charterMineMult *
          districtMineMult
      )
    );
    extractedToPlayer.duranium = dur;
    if (colony.buildings.extractor >= 2 || colony.minerals >= 85) {
      extractedToPlayer.dilithium = Math.max(
        1,
        Math.floor(
          ((colony.buildings.extractor + miners) / 2) *
            techTerraMult *
            colonyPerkFx.miningYieldMult *
            charterMineMult *
            districtMineMult
        )
      );
    }
  }
  const charterBioBonus = colony.charter === 'science_citadel' ? 2 : 0;
  if (colony.buildings.research_dome > 0 || bioHarvested > 0 || charterBioBonus > 0) {
    extractedToPlayer.biosamples = Math.max(
      0,
      Math.round((bioHarvested + colony.buildings.research_dome + Math.floor(scientists * 0.6) + charterBioBonus) * genesisMult)
    );
  }
  const charterXpMult = colony.charter === 'science_citadel' ? 1.35 : 1;
  const officerXpBonus = Math.round(
    (colony.buildings.research_dome * 22 + scientists * 10 + colonyPerkFx.extraOfficerXp) * charterXpMult +
      (megaBonuses.hasGenesisEngine ? 80 : 0)
  );

  // 4. Local Village Taxes, Food Balance, Morale & Organic Immigration
  const traders = colony.colonists.filter((c) => c.role === 'trader').length;
  const villageTaxes = Math.round(
    (colony.buildings.cantina * 165 + traders * 110 + colony.colonists.length * 28) *
      techRepMult *
      colonyPerkFx.taxMult *
      charterTaxMult *
      districtTaxMult
  );
  colony.treasury += villageTaxes;

  const foodConsumed = Math.max(4, colony.colonists.length * 3);
  colony.foodStock = Math.max(0, colony.foodStock + foodProduced - foodConsumed);

  const medics = colony.colonists.filter((c) => c.role === 'medic').length;
  const relicMorale = state.ship?.artifacts.includes('solaris_seed_core') ? 8 : 0;
  let moraleDelta = colony.foodStock >= foodConsumed ? 3 : -9;
  moraleDelta += colony.buildings.cantina * 2 + medics * 2 - (colony.weather === 'Dust Storm' ? 4 : 0);
  if (colony.charter === 'eco_sanctuary') moraleDelta += 2;
  if (relicMorale > 0 && colony.morale < 92) moraleDelta += 2;
  colony.morale = Math.max(15, Math.min(100, colony.morale + moraleDelta));

  const wardenMult = chief?.archetype === 'warden' ? 1.35 : 1;
  const orbitalDef = colony.starbase ? colony.starbase.modules.defense_grid * 14 : 0;
  const charterSecBonus = colony.charter === 'mining_fortress' ? 20 : 0;
  colony.security = Math.min(
    100,
    Math.round(
      (20 +
        colony.buildings.defense_turret * 16 +
        orbitalDef +
        colonyPerkFx.securityBonus +
        districtSynergy.securityBonus +
        charterSecBonus) *
        wardenMult
    )
  );

  let populationDelta = 0;
  const housingCap = getColonyHousingCap(colony);
  const immigrationChance =
    colony.morale >= 65 && colony.foodStock >= 15 && colony.colonists.length < housingCap
      ? 0.45 + (state.officer.perks.includes('agrarian_visionary') ? 0.2 : 0)
      : 0;
  if (Math.random() < immigrationChance) {
    const newcomer = generateColonistCandidates(1)[0];
    colony.colonists.push(newcomer);
    populationDelta += 1;
    autonomousActions.push(`${newcomer.name} (${COLONIST_ROLE_LABELS[newcomer.role]}) a immigré à ${colony.colonyName}.`);
  }

  // 5. Orbital Starbase Vessel Docking Traffic, Taxes & Repair/Refuel Fees!
  let starbaseSummary: {
    vesselsDocked: number;
    dockingTotal: number;
    taxTotal: number;
    repairTotal: number;
    toTreasury: number;
    toOfficer: number;
  } | null = null;
  let officerCreditShare = 0;
  let dockedCount = 0;
  let autoScannedNodeName: string | null = null;
  const updatedNodes = state.nodes.map((n) => ({ ...n }));

  if (colony.starbase) {
    const sb = colony.starbase;
    const taxDef = TAX_POLICIES.find((t) => t.id === sb.taxPolicy) || TAX_POLICIES[1];
    const repairDef = REPAIR_POLICIES.find((r) => r.id === sb.repairPolicy) || REPAIR_POLICIES[1];

    const chiefTradeMult = chief?.archetype === 'merchant' ? 1.25 : chief?.archetype === 'maverick' ? 1.18 : 1;
    const guildTreaty = getFactionTreaty(state.factions || [], 'merchant_guild');
    const guildTrafficMult = guildTreaty === 'alliance' ? 1.32 : guildTreaty === 'trade_pact' ? 1.18 : 1;
    const perkMagnateMult = officerPerkFx.starbaseRevenueMult * colonyPerkFx.orbitalExportMult;
    const relicTraffic = state.ship?.artifacts.includes('omega_transponder') ? 2 : 0;

    const maxDockable = 1 + sb.modules.docking_ring * 2 + relicTraffic + (guildTreaty === 'alliance' ? 1 : 0);
    const rawTraffic = Math.round(
      (1.5 + sb.modules.docking_ring * 1.15 + sb.reputation / 42 + sb.modules.sensor_spire * 0.35) *
        taxDef.trafficMult *
        chiefTradeMult *
        guildTrafficMult
    );
    const numShips = Math.max(1, Math.min(maxDockable, rawTraffic));
    dockedCount = numShips;

    let dockingTotal = 0;
    let taxTotal = 0;
    let repairTotal = 0;
    const receipts: DockedVesselReceipt[] = [];

    for (let i = 0; i < numShips; i++) {
      const shipName = `${pickRandom(NPC_SHIP_PREFIXES)} ${pickRandom(NPC_SHIP_NAMES)}`;
      const shipType = pickRandom(NPC_SHIP_TYPES);
      const dockingFee = Math.round((110 + sb.modules.docking_ring * 55 + Math.random() * 65) * perkMagnateMult);
      const cargoVal = 950 + sb.modules.customs_exchange * 580 + Math.random() * 750;
      const tradeTax = Math.round(
        cargoVal * (taxDef.ratePct / 100) * (1 + (sb.modules.customs_exchange - 1) * 0.3) * chiefTradeMult * perkMagnateMult
      );

      const needsRepair = Math.random() < Math.min(0.92, (0.45 + sb.modules.repair_yard * 0.1) * repairDef.demandMult);
      const damageRepaired = needsRepair ? 12 + Math.floor(Math.random() * 48) : 0;
      const repairFee = needsRepair
        ? Math.round(damageRepaired * (6.5 + sb.modules.repair_yard * 2.4) * repairDef.feeMult * perkMagnateMult)
        : 0;
      const refuelFee = Math.round((45 + Math.random() * 60 + sb.modules.repair_yard * 24) * repairDef.feeMult * perkMagnateMult);

      const totalRevenue = dockingFee + tradeTax + repairFee + refuelFee;
      dockingTotal += dockingFee;
      taxTotal += tradeTax;
      repairTotal += repairFee + refuelFee;

      receipts.push({
        id: randomId('dock'),
        shipName,
        shipType,
        dockingFee,
        tradeTax,
        repairFee,
        refuelFee,
        totalRevenue,
        damageRepaired,
      });
    }

    sb.lastDockedVessels = receipts;
    const marketTrafficBonus = (state.marketEffects || []).reduce(
      (sum, fx) => sum + (fx.starbaseTrafficBonus || 0),
      0
    );
    const orbitalLogMult =
      (hasTech(state, 'orbital_logistics') ? 1.3 : 1) *
      achBonus.starbaseMult *
      (colony.charter === 'trade_city' ? 1.25 : 1) *
      (megaBonuses.hasTranswarpGate ? 1.3 : 1) *
      (1 + marketTrafficBonus * 0.08);
    const megaFlatCredits =
      (megaBonuses.hasDreadnoughtSlipway ? 1800 : 0) +
      (megaBonuses.hasGalacticExchange ? 2200 : 0);
    const grossStarbase = Math.round((dockingTotal + taxTotal + repairTotal) * orbitalLogMult) + megaFlatCredits;
    sb.lifetimeRevenue += grossStarbase;
    const repGain = taxDef.repDelta + repairDef.repDelta + (sb.modules.defense_grid >= 2 ? 1 : 0);
    sb.reputation = Math.max(15, Math.min(100, sb.reputation + repGain));
    sb.activeContracts = generateStarbaseContracts(sb);
    sb.refineryUsedThisMonth = 0;

    const toTreasury = Math.round(grossStarbase * (colony.treasurySplitPct / 100));
    const toOfficer = grossStarbase - toTreasury;
    colony.treasury += toTreasury;
    officerCreditShare = toOfficer;

    starbaseSummary = {
      vesselsDocked: numShips,
      dockingTotal,
      taxTotal,
      repairTotal,
      toTreasury,
      toOfficer,
    };

    // Deep-Space Sensor Spire auto-scans 1 uncharted node in current or earlier quadrant!
    if (sb.modules.sensor_spire >= 1) {
      const hidden = updatedNodes.find((n) => n.fogState === 'uncharted');
      if (hidden) {
        hidden.fogState = 'scanned';
        autoScannedNodeName = hidden.name;
        autonomousActions.push(`La Flèche de capteurs orbitale a révélé le système inexploré ${hidden.name}.`);
      }
    }
  }

  // 6. Colony Chief Autonomous Construction, Housing, Recruitment & Village Evolution!
  if (chief) {
    const delegation = colony.delegation ?? {
      autoBuildHouses: true,
      autoUpgradeBuildings: true,
      autoRecruitColonists: false,
    };
    const foremanDiscount = chief.archetype === 'foreman' ? 0.8 : 1.0;
    // Pay chief salary from treasury if available
    if (colony.treasury >= chief.salary) {
      colony.treasury -= chief.salary;
    }

    // Decide what building to autonomously upgrade based on directive & delegation settings
    const priorities: Record<ChiefDirective, ColonyBuildingId[]> = {
      balanced: ['cottage', 'farm_hub', 'extractor', 'cantina', 'defense_turret', 'research_dome'],
      farming: ['farm_hub', 'cottage', 'cantina', 'research_dome'],
      expansion: ['cottage', 'shelter', 'cantina', 'farm_hub', 'extractor'],
      treasury: ['cantina', 'extractor', 'cottage'],
      defense: ['defense_turret', 'shelter', 'cottage', 'extractor'],
    };

    const canBuildAnything = delegation.autoBuildHouses || delegation.autoUpgradeBuildings;
    if (canBuildAnything && (chief.directive !== 'treasury' || colony.treasury > 2600)) {
      const needsHousing = colony.colonists.length >= getColonyHousingCap(colony) - 1;
      const baseList = priorities[chief.directive];
      const orderedList: ColonyBuildingId[] =
        needsHousing && delegation.autoBuildHouses
          ? ['cottage', 'shelter', ...baseList.filter((id) => id !== 'cottage' && id !== 'shelter')]
          : baseList;

      for (const bId of orderedList) {
        const isHouse = bId === 'cottage' || bId === 'shelter';
        if (isHouse && !delegation.autoBuildHouses) continue;
        if (!isHouse && !delegation.autoUpgradeBuildings) continue;

        const def = COLONY_BUILDINGS[bId];
        const currLvl = colony.buildings[bId];
        if (currLvl >= def.maxLevel) continue;

        const autoCost = Math.round(def.baseCredits * (currLvl + 1) * 1.15 * foremanDiscount);
        if (colony.treasury >= autoCost + 350) {
          colony.treasury -= autoCost;
          colony.buildings[bId] += 1;
          autonomousActions.push(
            `Le Chef ${chief.name} a ${isHouse ? 'agrandi les logements avec' : 'amélioré'} ${def.name} Niv.${currLvl + 1} (${autoCost.toLocaleString('fr-FR')} CR de la trésorerie).`
          );
          // Add extra farm plot if farm_hub increased
          if (bId === 'farm_hub' && colony.farms.length < getMaxFarmPlots(colony)) {
            colony.farms.push({
              id: randomId('plot'),
              cropId: null,
              progress: 0,
              requiredTurns: 1,
              irrigated: false,
              greenhouse: false,
            });
          }
          break;
        }
      }
    }

    // Delegated Settler Recruitment by Colony Chief
    const updatedHousingCap = getColonyHousingCap(colony);
    if (
      delegation.autoRecruitColonists &&
      colony.colonists.length < updatedHousingCap &&
      colony.treasury >= 520
    ) {
      const recruit = generateColonistCandidates(1)[0];
      const recruitCost = 220 + recruit.skill * 40;
      if (colony.treasury >= recruitCost + 180) {
        colony.treasury -= recruitCost;
        colony.colonists.push(recruit);
        populationDelta += 1;
        autonomousActions.push(
          `Le Chef ${chief.name} a recruté ${recruit.name} (${COLONIST_ROLE_LABELS[recruit.role]}, Comp. ${recruit.skill}) pour ${recruitCost} CR de la trésorerie.`
        );
      }
    }
  }

  // 7. Settlement Evolution Tier Check
  const totalBuildingLvls = Object.values(colony.buildings).reduce((s, v) => s + v, 0);
  let nextTier = colony.tierIndex;
  for (const t of SETTLEMENT_TIERS) {
    if (colony.colonists.length >= t.minPop && totalBuildingLvls >= t.minBuildings) {
      nextTier = Math.max(nextTier, t.index);
    }
  }
  if (nextTier > colony.tierIndex) {
    colony.tierIndex = nextTier;
    const tierName = SETTLEMENT_TIERS[nextTier].name;
    autonomousActions.push(`Palier atteint ! ${colony.colonyName} a évolué en ${tierName} !`);
    while (colony.farms.length < Math.min(getMaxFarmPlots(colony), SETTLEMENT_TIERS[nextTier].maxFarms)) {
      colony.farms.push({
        id: randomId('plot'),
        cropId: null,
        progress: 0,
        requiredTurns: 1,
        irrigated: false,
        greenhouse: false,
      });
    }
  }

  if (autonomousActions.length === 0) {
    autonomousActions.push(
      chief
        ? `Le Chef ${chief.name} a entretenu les infrastructures et encaissé ${villageTaxes.toLocaleString('fr-FR')} CR de taxes locales.`
        : `Les colons ont entretenu les abris et encaissé ${villageTaxes.toLocaleString('fr-FR')} CR. Nommez un Chef de colonie pour les améliorations autonomes.`
    );
  }

  // 8. Colony Level XP Progression (+2 Colony Perk Points per Colony Level!) & Governor Requests
  const landingXpMult = colony.landingSite === 'precursor_ruins' ? 1.25 : 1;
  const monthlyColonyXp = Math.round(
    (35 +
      colony.colonists.length * 8 +
      totalBuildingLvls * 7 +
      dockedCount * 12 +
      colony.buildings.research_dome * 20) *
      landingXpMult *
      charterXpMult
  );
  const colXpRes = grantColonyXp(colony, monthlyColonyXp);
  const finalColony = colXpRes.colony;
  if (!finalColony.activeRequest && Math.random() < 0.5) {
    finalColony.activeRequest = generateColonyRequest();
  }
  if (colXpRes.levelsGained > 0) {
    autonomousActions.unshift(
      `Niveau de colonie augmenté ! ${finalColony.colonyName} atteint le Niveau ${finalColony.level} (+${colXpRes.levelsGained * 2} Pts d’Atout colonial).`
    );
  }

  const report = {
    id: randomId('rep'),
    stardate: formatStardate(state.officer.stardate + 0.1),
    chiefName: chief ? chief.name : 'Conseil du village (Sans chef)',
    settlementTierName: SETTLEMENT_TIERS[finalColony.tierIndex].name,
    populationDelta,
    morale: finalColony.morale,
    foodProduced,
    foodConsumed,
    oresExtracted: extractedToPlayer,
    autonomousActions,
    starbaseSummary,
    weatherNote: finalColony.weather,
  };

  finalColony.reports = [report, ...finalColony.reports].slice(0, 24);
  finalColony.unreadReports = Math.min(9, finalColony.unreadReports + 1);

  return {
    colony: finalColony,
    officerCreditShare: officerCreditShare + cropAutoExportOfficerCredits,
    officerXpBonus,
    extractedToPlayer,
    dockedCount,
    autoScannedNodeName,
    updatedNodes,
  };
}

export function advanceStardate(state: GameState): GameState {
  // Never advance time until ALL waiting decisions are answered!
  if (getWaitingDecisionCount(state) > 0) {
    return state;
  }

  const rank = RANKS[state.officer.rankIndex];
  const nextMonth = state.officer.month >= 12 ? 1 : state.officer.month + 1;
  const nextYear = state.officer.month >= 12 ? state.officer.year + 1 : state.officer.year;
  const nextAge = state.officer.month >= 12 ? state.officer.age + 1 : state.officer.age;
  const nextQuarter = Math.ceil(nextMonth / 3);
  const nextStardate = Number((nextYear + nextMonth / 10).toFixed(1));
  const nextYears = Number((state.officer.yearsServed + 1 / 12).toFixed(2));
  const dateLabel = formatCalendarDate({ month: nextMonth, year: nextYear });

  // Colony & Starbase autonomous tick
  const colTick = simulateColonyAndStarbaseTurn(state);

  // Move all roaming Starfleet vessels & spawn monthly dynamic galaxy phenomena!
  const cooledNodes = colTick.updatedNodes.map((n) => ({
    ...n,
    cooldownTurns: Math.max(0, n.cooldownTurns - 1),
  }));
  const phenomenaTick = spawnDynamicMapPhenomena(cooledNodes);
  const nodes = phenomenaTick.nodes;

  const newFeedItems: UniverseFeedItem[] = [];
  const fleetVessels = state.fleetVessels.map((vessel) => {
    const nextIdx = (vessel.routeIndex + 1) % vessel.routeNodeIds.length;
    const destId = vessel.routeNodeIds[nextIdx];
    const destNode = nodes.find((n) => n.id === destId);
    const destQuadrant = destNode ? destNode.quadrantId : vessel.currentQuadrant;
    const qName = QUADRANTS.find((q) => q.id === destQuadrant)?.name || 'Espace profond';

    const verb =
      destNode?.type === 'planet'
        ? `est entré en orbite de ${destNode.name} pour un relevé de surface`
        : destNode?.type === 'hostile' || destNode?.type === 'boss'
        ? `a patrouillé les vecteurs hostiles près de ${destNode.name}`
        : destNode?.type === 'anomaly'
        ? `est sorti de distorsion pour sonder ${destNode.name}`
        : destNode?.type === 'mining'
        ? `a escorté les collecteurs de ressources dans ${destNode.name}`
        : `s’est amarré à ${destNode?.name || 'la base stellaire'} pour ravitaillement`;

    newFeedItems.push({
      id: randomId('uni'),
      stardate: formatStardate(nextStardate),
      quadrantName: qName,
      headline: `${vessel.name} (${vessel.captainName}) ${verb}.`,
    });

    return {
      ...vessel,
      routeIndex: nextIdx,
      currentNodeId: destId,
      currentQuadrant: destQuadrant,
      lastActivity: `${verb.charAt(0).toUpperCase() + verb.slice(1)}.`,
    };
  });

  // Add one extra ambient galaxy headline so the universe feels bustling
  const ambientEvents = [
    'Un convoi marchand indépendant signale une flambée des offres de dilithium sur les voies d’Azur.',
    'Une balise spatiale profonde a enregistré un écho subspatial non identifié près de la Bordure Valkyrie.',
    'Une navette de pionniers civils a quitté la Base Alpha-01 en quête de mondes frontaliers fertiles.',
    'Le conseil scientifique fédéral offre de nouvelles primes pour des bio-échantillons xéno inédits.',
  ];
  newFeedItems.unshift({
    id: randomId('uni'),
    stardate: formatStardate(nextStardate),
    quadrantName: 'Fil galactique',
    headline: phenomenaTick.headline || pickRandom(ambientEvents),
  });

  // If the player is actively serving aboard a roaming Starfleet ship (and not flying their own hull separately),
  // travel WITH the host ship across the universe and auto-chart the destination!
  let currentQuadrant = state.currentQuadrant;
  let currentNodeId = state.currentNodeId;
  let voyageNote = '';
  let chartedBonus = 0;

  const assignedShip =
    state.officer.careerMode === 'STARFLEET_ACTIVE' && state.officer.assignedFleetShipId
      ? fleetVessels.find((v) => v.id === state.officer.assignedFleetShipId)
      : null;

  if (assignedShip) {
    currentQuadrant = assignedShip.currentQuadrant;
    currentNodeId = assignedShip.currentNodeId;
    const destIdx = nodes.findIndex((n) => n.id === currentNodeId);
    if (destIdx >= 0) {
      if (nodes[destIdx].fogState === 'uncharted') {
        nodes[destIdx] = { ...nodes[destIdx], fogState: 'scanned' };
        chartedBonus = 1;
      }
      voyageNote = ` ${assignedShip.name} a sauté vers ${nodes[destIdx].name}.`;
    }
  }

  // Financials: Active Starfleet salary (boosted by Federation Treaty) + Escort + Starbase + Outposts + Missions
  const fedTreaty = getFactionTreaty(state.factions || [], 'federation');
  const fedPayMult = fedTreaty === 'alliance' ? 1.2 : fedTreaty === 'trade_pact' ? 1.1 : 1;
  const fedXpMult = fedTreaty === 'alliance' ? 1.15 : 1;
  const conclaveTreaty = getFactionTreaty(state.factions || [], 'science_conclave');
  const conclaveBioBonus = conclaveTreaty === 'alliance' ? 2 : conclaveTreaty === 'trade_pact' ? 1 : 0;

  const isStarfleet = state.officer.careerMode === 'STARFLEET_ACTIVE';
  const globalMods = getGlobalGameplayModifiers(state);
  const basePay = isStarfleet
    ? Math.round(rank.salary * fedPayMult)
    : Math.round(getIndependentMonthlyContractIncome(state.officer) * globalMods.colonyIncomeMult);
  const escortBonusPerShip = getOfficerPerkEffects(state.officer).escortIncomePerShip;
  const escortIncome = state.escortWingmen * escortBonusPerShip;
  const crewPayroll = Math.round(state.crew.reduce((sum, c) => sum + c.salary, 0) * 0.5);
  const shipUpkeep = state.ship ? Math.round(SHIP_BLUEPRINTS[state.ship.classId].upkeep * 0.5) : 0;

  // Multi-Colony Automated Cargo Shuttles, Autonomous Crew Missions, Stocks & Dynasty Bonuses
  const secTick = processSecondaryColoniesTurn(state);
  const missionTick = processAutonomousMissionsTurn(state);
  const stockTick = simulateStocksTurn(state);
  const achBonus = getDynastyAchievementBonus(state);
  const outpostLogisticsMult = hasTech(state, 'orbital_logistics') ? 1.3 : 1;
  const outpostCredits = Math.round(secTick.starbaseBonusCredits * outpostLogisticsMult * globalMods.colonyIncomeMult);
  const colonyShareCredits = Math.round(colTick.officerCreditShare * globalMods.colonyIncomeMult);
  const dividendsEarned = Math.round(stockTick.totalDividends * achBonus.dividendMult);
  const telemetryXpMult = (hasTech(state, 'subspace_telemetry') ? 1.2 : 1) * achBonus.xpMult * globalMods.missionXpMult;
  const telemetryBio = hasTech(state, 'subspace_telemetry') ? 1 : 0;

  const netCreditsDelta =
    basePay +
    escortIncome +
    colonyShareCredits +
    outpostCredits +
    missionTick.creditsEarned +
    dividendsEarned +
    achBonus.stipendCredits -
    crewPayroll -
    shipUpkeep;

  let officer = {
    ...state.officer,
    age: nextAge,
    month: nextMonth,
    year: nextYear,
    quarter: nextQuarter,
    stardate: nextStardate,
    yearsServed: nextYears,
    energy: Math.min(125, 100 + globalMods.extraEnergyPerMonth),
    actionsTakenThisTurn: 0,
    credits: Math.max(0, state.officer.credits + netCreditsDelta),
    health: Math.min(100, state.officer.health + 4),
    careerStats: {
      ...state.officer.careerStats,
      sectorsCharted: state.officer.careerStats.sectorsCharted + chartedBonus,
      vesselsDockedTotal: state.officer.careerStats.vesselsDockedTotal + colTick.dockedCount,
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + netCreditsDelta),
    },
  };

  // Passive XP from duty + Colony Research Dome + Secondary Outposts + Completed Missions
  const hasChronos = Boolean(state.ship?.artifacts.includes('chronos_sextant'));
  officer = grantOfficerXp(
    officer,
    Math.round(
      (22 + getEffectiveRankIndex(state.officer) * 8 + colTick.officerXpBonus + secTick.xpDelivered + missionTick.xpEarned) *
        fedXpMult *
        telemetryXpMult
    ),
    hasChronos
  );

  // Deposit colony extracted ores + secondary colony shuttles + mission rewards + Science Conclave + Tech Telemetry
  let resources = depositResourcesRespectingCap(state, state.resources, colTick.extractedToPlayer);
  resources = depositResourcesRespectingCap(state, resources, secTick.resourcesDelivered);
  resources = depositResourcesRespectingCap(state, resources, missionTick.resourcesEarned);
  if (conclaveBioBonus + telemetryBio > 0) {
    resources = depositResourcesRespectingCap(state, resources, { biosamples: conclaveBioBonus + telemetryBio });
  }

  // Deliver secondary agri-world food into main Capital Colony
  let nextColony = colTick.colony
    ? {
        ...colTick.colony,
        foodStock: colTick.colony.foodStock + secTick.foodDelivered,
      }
    : null;

  // Execute Colony Export Auto-Trade for surplus food & resources above player-set reserve thresholds
  let storageAutoTradeCredits = 0;
  if (nextColony) {
    const autoTradeRes = executeStorageExportAutoTrade(state, nextColony, resources);
    nextColony = autoTradeRes.colony;
    resources = autoTradeRes.resources;
    storageAutoTradeCredits = autoTradeRes.creditsEarned;
    if (storageAutoTradeCredits > 0) {
      officer = {
        ...officer,
        credits: officer.credits + storageAutoTradeCredits,
        careerStats: {
          ...officer.careerStats,
          peakCredits: Math.max(officer.careerStats.peakCredits, officer.credits + storageAutoTradeCredits),
        },
      };
    }
  }

  // Apply faction reputation deltas from completed missions
  let factions = [...(state.factions || [])];
  for (const fd of missionTick.factionDeltas) {
    factions = adjustFactionReputation(factions, fd.id, fd.delta, 'A salué la réussite du contrat autonome.');
  }

  // Age personal bonds once per year (when month wraps to January)
  const relationships = (state.relationships || []).map((b) => ({
    ...b,
    age: nextMonth === 1 ? b.age + 1 : b.age,
  }));

  // Heal crew injuries, apply mission XP awards to dispatched officers, and drift morale
  const missionCrewXpMap = new Map<string, number>();
  for (const award of missionTick.crewXpAwards || []) {
    missionCrewXpMap.set(award.crewId, (missionCrewXpMap.get(award.crewId) || 0) + award.xp);
  }
  const duoSynergies = getCrewDuoSynergies(state.crew);
  const duoXpMult = 1 + duoSynergies.reduce((s, d) => s + (d.xpPct || 0), 0) / 100;
  const megaBonuses = getMegaprojectBonuses(nextColony?.starbase);

  const crew = state.crew.map((c) => {
    const bonusXp = missionCrewXpMap.get(c.id) || 0;
    let nextXp = (c.xp || 0) + Math.round(bonusXp * duoXpMult);
    let nextLvl = c.level;
    let nextReq = c.nextLevelXp || Math.round(120 * Math.pow(1.38, Math.max(0, nextLvl - 1)));
    let nextSkill = c.skill;
    while (nextXp >= nextReq) {
      nextXp -= nextReq;
      nextLvl += 1;
      nextSkill = Math.min(99, nextSkill + 2);
      nextReq = Math.round(120 * Math.pow(1.38, Math.max(0, nextLvl - 1)));
    }
    return {
      ...c,
      level: nextLvl,
      xp: nextXp,
      nextLevelXp: nextReq,
      skill: nextSkill,
      missionsServed: (c.missionsServed || 0) + (bonusXp > 0 ? 1 : 0),
      injuredTurns: Math.max(0, c.injuredTurns - 1),
      morale: Math.max(30, Math.min(100, c.morale + (netCreditsDelta >= 0 ? 1 : -2))),
    };
  });

  // Recharge shields & Nanite Hull auto-repair on turn advance
  const naniteHeal = hasTech(state, 'nanite_hulls') ? 18 : 0;
  let ship = state.ship
    ? {
        ...state.ship,
        hull: Math.min(state.ship.maxHull, state.ship.hull + naniteHeal),
        shields: state.ship.maxShields,
      }
    : null;

  // Galactic Crisis progression / passive colony & fleet defense / rare new crisis trigger
  let activeCrisis = state.activeCrisis ? { ...state.activeCrisis } : null;
  let crisisLog: { title: string; summary: string } | null = null;
  if (activeCrisis) {
    const passiveDefense =
      (nextColony ? Math.round(nextColony.security / 9) : 4) +
      state.escortWingmen * 4 +
      (getFactionTreaty(factions, 'valkyr_clans') === 'alliance' ? 8 : 0) +
      (megaBonuses.hasOrbitalCitadel ? 15 : 0);
    activeCrisis.defenseProgress = Math.min(100, activeCrisis.defenseProgress + passiveDefense);
    activeCrisis.monthsRemaining -= 1;

    if (activeCrisis.defenseProgress >= 100) {
      const reward = 1400 + activeCrisis.severity * 500;
      officer.credits += reward;
      officer.standing += 65;
      crisisLog = {
        title: `Crise repoussée : ${activeCrisis.title}`,
        summary: `Les boucliers planétaires et patrouilles du secteur ont tenu bon ! Gagné +${reward.toLocaleString('fr-FR')} CR et +65 Prestige.`,
      };
      activeCrisis = null;
    } else if (activeCrisis.monthsRemaining <= 0) {
      if (nextColony) {
        nextColony = {
          ...nextColony,
          morale: Math.max(20, nextColony.morale - 14),
          treasury: Math.max(0, nextColony.treasury - 450),
        };
      }
      if (ship) {
        ship = { ...ship, hull: Math.max(20, ship.hull - 24) };
      }
      officer.morale = Math.max(15, officer.morale - 10);
      crisisLog = {
        title: `Impact de crise : ${activeCrisis.title}`,
        summary: `La crise sectorielle a percé les périmètres externes avant de refluer (-10 Moral${
          nextColony ? ', -450 CR Trésorerie coloniale' : ''
        }). Renforcez vos boucliers et alliances !`,
      };
      activeCrisis = null;
    }
  } else if (nextYears >= 0.3 && Math.random() < 0.14) {
    activeCrisis = createGalacticCrisis({ ...state, colony: nextColony, ship });
    newFeedItems.unshift({
      id: randomId('uni'),
      stardate: formatStardate(nextStardate),
      quadrantName: 'ALERTE ROUGE',
      headline: `${activeCrisis.title} signalée près de ${activeCrisis.targetName} !`,
    });
    crisisLog = {
      title: activeCrisis.title,
      summary: `${activeCrisis.description} Répondez via la bannière d’Alerte rouge avant l’expiration des ${activeCrisis.monthsRemaining} mois !`,
    };
  }

  // Decrement persistent Butterfly Effect market modifiers & apply active resource price shifts
  const nextMarketEffects = (state.marketEffects || [])
    .map((fx) => ({ ...fx, remainingMonths: fx.remainingMonths - 1 }))
    .filter((fx) => fx.remainingMonths > 0);

  // Refresh market & candidate pools (Auric Merchant Guild Alliance lowers buy prices -8%)
  const market = generateMarketState(
    currentQuadrant,
    officer.stats.diplomacy + (getFactionTreaty(factions, 'merchant_guild') === 'alliance' ? 100 : 0),
    officer.perks.includes('silver_tongue') || getFactionTreaty(factions, 'merchant_guild') === 'alliance'
  );
  for (const fx of nextMarketEffects) {
    if (!fx.resourcePriceMult) continue;
    for (const [resId, mult] of Object.entries(fx.resourcePriceMult)) {
      if (!mult) continue;
      const key = resId as ResourceId;
      market.prices[key] = Math.max(18, Math.min(520, Math.round(market.prices[key] * mult)));
    }
  }

  const summaryParts = [
    isStarfleet
      ? `Solde de flotte +${basePay.toLocaleString('fr-FR')} CR`
      : `Contrats libres +${basePay.toLocaleString('fr-FR')} CR`,
    colonyShareCredits > 0 ? `Base & Export cultures +${colonyShareCredits.toLocaleString('fr-FR')} CR` : null,
    storageAutoTradeCredits > 0 ? `Export auto surplus +${storageAutoTradeCredits.toLocaleString('fr-FR')} CR` : null,
    outpostCredits > 0 ? `Navettes avant-postes +${outpostCredits.toLocaleString('fr-FR')} CR` : null,
    dividendsEarned > 0 ? `Dividendes boursiers +${dividendsEarned.toLocaleString('fr-FR')} CR` : null,
    missionTick.creditsEarned > 0 ? `Expéditions +${missionTick.creditsEarned.toLocaleString('fr-FR')} CR` : null,
    escortIncome > 0 ? `Escorteurs +${escortIncome.toLocaleString('fr-FR')} CR` : null,
    crewPayroll + shipUpkeep > 0 ? `Entretien -${(crewPayroll + shipUpkeep).toLocaleString('fr-FR')} CR` : null,
  ].filter(Boolean);

  // Monthly Bridge Crew XP Evolution (boosted by Duo Synergies & Genesis Engine)
  const crewBaseMonthlyXp = Math.round(
    (18 + (megaBonuses.hasGenesisEngine ? 80 : 0)) * globalMods.crewXpMult * duoXpMult
  );
  const crewTurnEvolution = grantCrewXpToRoster(crew, crewBaseMonthlyXp, false);
  const evolvedCrew = crewTurnEvolution.crew;

  // Variety Systems Turn Update: Rotate Galactic Year every January, reset Monthly Decree, evolve Nemesis
  let nextVariety = hydrateVarietyState(state);
  let newYearLog: { title: string; summary: string } | null = null;
  let nemesisLog: { title: string; summary: string } | null = null;

  if (nextMonth === 1 && nextYear > state.officer.year) {
    const nextGalacticYearId = pickNextGalacticYear(nextVariety.galacticYearId);
    const nextYearDef = getGalacticYearDef(nextGalacticYearId);
    nextVariety = {
      ...nextVariety,
      galacticYearId: nextGalacticYearId,
      galacticYearStarted: nextYear,
    };
    newYearLog = {
      title: `Nouvelle Année Galactique (${nextYear}) : ${nextYearDef.name}`,
      summary: `${nextYearDef.summary} Règles actives : ${nextYearDef.rulesDetail}.`,
    };
  }

  // Evolve Nemesis & reset monthly decree
  let nextNemesis = { ...nextVariety.nemesis };
  if (nextNemesis.status === 'defeated' || nextNemesis.status === 'recruited' || nextNemesis.status === 'captured') {
    if (Math.random() < 0.35) {
      nextNemesis = createNemesis(officer.level, nextVariety.nemesisDefeatedTotal + 1);
      nemesisLog = {
        title: `Nouveau Rival : ${nextNemesis.name}`,
        summary: `${nextNemesis.name} (${nextNemesis.title}) à bord du ${nextNemesis.shipName} vous défie dans le secteur !`,
      };
    }
  } else {
    const rawGain = nextVariety.galacticYearId === 'dilithium_rush' ? 12 : 7;
    const threatGain = megaBonuses.hasOrbitalCitadel ? Math.max(-10, rawGain - 10) : rawGain;
    nextNemesis.level = Math.max(nextNemesis.level, officer.level + 1);
    nextNemesis.bountyCredits = 650 + nextNemesis.level * 220;
    nextNemesis.threat = Math.max(0, Math.min(100, nextNemesis.threat + threatGain));
    if (nextNemesis.threat >= 90 && nextNemesis.status === 'active') {
      const stolen = Math.min(Math.round(officer.credits * 0.06), 320 + nextNemesis.level * 40);
      if (stolen > 0) {
        officer = { ...officer, credits: Math.max(0, officer.credits - stolen) };
      }
      nextNemesis.threat = 45;
      nextNemesis.lastAction = `${nextNemesis.name} a détourné un convoi secondaire (-${stolen} CR). Confrontez-le dans Galaxie & Défis !`;
      nemesisLog = {
        title: `Raid du Némésis : ${nextNemesis.name}`,
        summary: nextNemesis.lastAction,
      };
    }
  }

  nextVariety = {
    ...nextVariety,
    decreeUsedThisMonth: false,
    nemesis: nextNemesis,
  };

  const nextActiveMonthsStreak = (state.addictive.activeMonthsStreak || 0) + 1;
  const slipwayCrateBonus = megaBonuses.hasDreadnoughtSlipway && nextMonth % 3 === 0 ? 1 : 0;
  const streakCrateBonus =
    (nextActiveMonthsStreak % 5 === 0 ? 2 : nextActiveMonthsStreak % 3 === 0 ? 1 : 0) + slipwayCrateBonus;
  const streakPerkBonus = nextActiveMonthsStreak % 5 === 0 ? 2 : 0;
  if (streakPerkBonus > 0) {
    officer = { ...officer, perkPoints: (officer.perkPoints ?? 0) + streakPerkBonus };
  }

  const monthlySummary: MonthlySummarySnapshot = {
    calendarDate: dateLabel,
    netCreditsDelta: netCreditsDelta + storageAutoTradeCredits,
    dividendsEarned,
    colonySummary: nextColony?.reports[0]
      ? `${nextColony.colonyName} · Moral ${nextColony.morale}%${
          nextColony.reports[0].starbaseSummary
            ? ` · ${nextColony.reports[0].starbaseSummary.vesselsDocked} vaisseaux amarrés`
            : ''
        }`
      : undefined,
    crewLevelUps: crewTurnEvolution.leveledUpNames,
    marketHeadline: nextMarketEffects[0]
      ? `${nextMarketEffects[0].title} (${nextMarketEffects[0].remainingMonths} mois)`
      : state.lastMarketHeadline || market.shockBanner || 'Marchés stables ce mois-ci.',
    highlights: [
      phenomenaTick.headline,
      newYearLog?.title,
      crisisLog?.title,
      slipwayCrateBonus > 0 ? 'Cale Sèche Dreadnought : +1 Caisse trimestrielle !' : null,
    ].filter((x): x is string => Boolean(x)),
  };

  let nextState: GameState = {
    ...state,
    officer,
    ship,
    crew: evolvedCrew,
    resources,
    currentQuadrant,
    currentNodeId,
    nodes,
    fleetVessels,
    universeFeed: [...newFeedItems, ...state.universeFeed].slice(0, 24),
    market,
    colony: nextColony,
    factions,
    relationships,
    activeMissions: missionTick.activeMissions,
    availableContracts: refreshMonthlyContracts({ ...state, officer }),
    activeCrisis,
    stocks: stockTick.stocks,
    monthlyAuctionArtifactId: pickMonthlyAuctionArtifact(state.discoveredArtifacts),
    crewCandidates: generateCrewCandidates(getEffectiveRankIndex(officer), 4),
    colonistCandidates: generateColonistCandidates(4),
    chiefCandidates: generateChiefCandidates(3),
    availableMissions: generatePlayableMissions(officer.level),
    variety: nextVariety,
    marketEffects: nextMarketEffects,
    monthlySummary,
    addictive: {
      ...state.addictive,
      cratesReady: state.addictive.cratesReady + streakCrateBonus,
      monthlySupplyClaimed: false,
      activeMonthsStreak: nextActiveMonthsStreak,
      monthlyChallenges: generateMonthlyChallenges(officer.level, Boolean(nextColony)),
      pendingDoubleOrNothing: null,
    },
    lastOutcome: null,
  };

  nextState = addSeasonPoints(nextState, 45);
  nextState = evaluateAchievements(nextState);

  nextState = {
    ...nextState,
    log: addLog(
      nextState,
      'career',
      `${dateLabel} · DS ${formatStardate(nextStardate)} · Âge ${nextAge}`,
      `${summaryParts.join(' · ')}. Net ${netCreditsDelta >= 0 ? '+' : ''}${netCreditsDelta.toLocaleString('fr-FR')} CR.${voyageNote}`
    ),
  };

  if (crewTurnEvolution.leveledUpNames.length > 0) {
    nextState = {
      ...nextState,
      log: addLog(
        nextState,
        'crew',
        'Évolution de l’équipage de passerelle',
        `Montée de niveau : ${crewTurnEvolution.leveledUpNames.join(', ')}. Consultez l’onglet Équipage pour choisir leurs spécialisations !`
      ),
    };
  }
  if (newYearLog) {
    nextState = {
      ...nextState,
      log: addLog(nextState, 'economy', newYearLog.title, newYearLog.summary),
    };
  }
  if (nemesisLog) {
    nextState = {
      ...nextState,
      log: addLog(nextState, 'combat', nemesisLog.title, nemesisLog.summary),
    };
  }

  if (secTick.summaryLines.length > 0) {
    nextState = {
      ...nextState,
      log: addLog(
        nextState,
        'colony',
        'Navettes cargo multi-colonies arrivées',
        secTick.summaryLines.join(' · ')
      ),
    };
  }

  for (const mLog of missionTick.completedLogs) {
    nextState = {
      ...nextState,
      log: addLog(nextState, 'away', mLog.title, mLog.summary),
    };
  }

  if (crisisLog) {
    nextState = {
      ...nextState,
      log: addLog(nextState, 'combat', crisisLog.title, crisisLog.summary),
    };
  }

  if (nextColony && nextColony.reports[0]) {
    const latest = nextColony.reports[0];
    const sbNote = latest.starbaseSummary
      ? ` ${latest.starbaseSummary.vesselsDocked} vaisseaux amarrés (+${(latest.starbaseSummary.toTreasury + latest.starbaseSummary.toOfficer).toLocaleString('fr-FR')} CR).`
      : '';
    nextState = {
      ...nextState,
      log: addLog(
        nextState,
        latest.starbaseSummary ? 'starbase' : 'colony',
        `Rapport subspatial mensuel · ${nextColony.colonyName}`,
        `${latest.autonomousActions[0]}${sbNote}`
      ),
    };
  }

  // Queue waiting decisions (monthly voyage/career event + optional Colony Chief Executive Decision!)
  const queued: NarrativeEvent[] = [createStardateLifeEvent(nextState)];
  if (nextState.colony && nextState.colony.chief && Math.random() < 0.38) {
    queued.push(createColonyExecutiveEvent(nextState));
  }

  const [firstDecision, ...restDecisions] = queued;

  return {
    ...nextState,
    activeEvent: firstDecision,
    pendingDecisions: restDecisions,
  };
}

export function transferToFleetShip(state: GameState, vesselId: string): GameState | null {
  if (state.officer.careerMode !== 'STARFLEET_ACTIVE') return null;
  const vessel = state.fleetVessels.find((v) => v.id === vesselId);
  if (!vessel || state.officer.rankIndex < vessel.minRankIndex) return null;

  const nodes = state.nodes.map((n) =>
    n.id === vessel.currentNodeId && n.fogState === 'uncharted' ? { ...n, fogState: 'scanned' as const } : n
  );
  const destNode = nodes.find((n) => n.id === vessel.currentNodeId);

  const nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      assignedFleetShipId: vessel.id,
    },
    currentQuadrant: vessel.currentQuadrant,
    currentNodeId: vessel.currentNodeId,
    nodes,
  };

  return {
    ...nextState,
    log: addLog(
      nextState,
      'career',
      `Mutation à bord de ${vessel.name}`,
      `Vous avez rejoint l’équipage de ${vessel.captainName} sur ${vessel.name} (${vessel.shipClass}), actuellement à ${destNode?.name || 'Espace profond'}.`
    ),
  };
}

export function leaveStarfleetService(state: GameState): GameState {
  if (state.officer.careerMode === 'INDEPENDENT_PIONEER') return state;
  const rankTitle = RANKS[state.officer.rankIndex].title;
  const nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      careerMode: 'INDEPENDENT_PIONEER',
      assignedFleetShipId: null,
    },
  };
  return {
    ...nextState,
    log: addLog(
      nextState,
      'career',
      'Service quitté · Pionnier indépendant',
      `Vous avez quitté le service actif de la Flotte avec le titre d’ancien ${rankTitle}. Vous êtes désormais libre de revendiquer des mondes explorés, bâtir votre village agricole et colonie, et lancer une base orbitale !`
    ),
  };
}

export function rejoinStarfleetService(state: GameState): GameState {
  if (state.officer.careerMode === 'STARFLEET_ACTIVE') return state;
  const firstEligible =
    state.fleetVessels.find((v) => state.officer.rankIndex >= v.minRankIndex) || state.fleetVessels[0];
  const nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      careerMode: 'STARFLEET_ACTIVE',
      assignedFleetShipId: state.ship ? null : firstEligible.id,
    },
  };
  return {
    ...nextState,
    log: addLog(
      nextState,
      'career',
      'Réengagement dans la Flotte',
      `Retour en service actif au grade de ${RANKS[state.officer.rankIndex].title}. Solde mensuelle et mutations de flotte rétablies.`
    ),
  };
}

export function getShipCraftDiscount(state: GameState): number {
  let mult = 1;
  if (state.officer.perks.includes('master_shipwright')) mult -= 0.2;
  if (hasTech(state, 'replicator_grid')) mult -= 0.15;
  if (state.colony?.starbase) {
    mult -= state.colony.starbase.modules.orbital_shipyard * 0.06;
  }
  return Math.max(0.45, mult);
}

export function canAffordResources(
  owned: Record<ResourceId, number>,
  cost: Partial<Record<ResourceId, number>>
): boolean {
  return Object.entries(cost).every(([k, v]) => (owned[k as ResourceId] || 0) >= (v || 0));
}

export function buildOrBuyShip(
  state: GameState,
  classId: ShipClassId,
  mode: 'build' | 'buy',
  customName: string
): GameState | null {
  const bp = SHIP_BLUEPRINTS[classId];
  if (getEffectiveRankIndex(state.officer) < bp.minRankIndex) return null;

  const discount = getShipCraftDiscount(state);
  const creditsCost = mode === 'build' ? Math.round(bp.buildFeeCredits * discount) : Math.round(bp.buyCredits * (mode === 'buy' && state.officer.perks.includes('silver_tongue') ? 0.92 : 1));

  if (state.officer.credits < creditsCost) return null;
  if (mode === 'build' && !canAffordResources(state.resources, bp.buildResources)) return null;

  const resources = { ...state.resources };
  if (mode === 'build') {
    for (const [k, v] of Object.entries(bp.buildResources)) {
      if (v) resources[k as ResourceId] -= v;
    }
  }

  const shipName = customName.trim() || `VNG ${pickRandom(NPC_SHIP_NAMES)}`;
  const prevArtifacts = state.ship ? state.ship.artifacts.slice(0, bp.relicSlots) : [];
  const nextShip = {
    classId,
    name: shipName,
    hull: bp.baseHull,
    maxHull: bp.baseHull,
    shields: bp.baseShields,
    maxShields: bp.baseShields,
    modules: { hull: 1, warp: 1, weapons: 1, shields: 1, sensors: 1, cargo: 1 },
    artifacts: prevArtifacts,
  };

  let officer: OfficerProfile = {
    ...state.officer,
    assignedFleetShipId: null,
    credits: state.officer.credits - creditsCost,
    standing: state.officer.standing + (mode === 'build' ? 40 : 25),
  };
  officer = grantOfficerXp(officer, mode === 'build' ? 140 : 90, false);

  const nextState: GameState = {
    ...state,
    officer,
    ship: nextShip,
    resources,
  };

  return {
    ...nextState,
    log: addLog(
      nextState,
      'shipyard',
      `${mode === 'build' ? 'Assemblé' : 'Acheté'} : ${shipName}`,
      `Mise en service d’un nouveau ${bp.name} (${mode === 'build' ? 'assemblé en cale sèche' : 'acheté clé en main'}) pour ${creditsCost.toLocaleString('fr-FR')} CR.`
    ),
  };
}

export function upgradeShipModule(
  state: GameState,
  moduleKey: ShipModuleKey,
  mode: 'craft' | 'buy'
): GameState | null {
  if (!state.ship) return null;
  const currentTier = state.ship.modules[moduleKey];
  if (currentTier >= 5) return null;

  const def = SHIP_MODULES.find((m) => m.key === moduleKey)!;
  const discount = getShipCraftDiscount(state);
  const creditsCost = Math.round(
    (mode === 'craft' ? def.baseCraftCredits : def.baseBuyCredits) * currentTier * (mode === 'craft' ? discount : 1)
  );
  const resCost: Partial<Record<ResourceId, number>> =
    mode === 'craft'
      ? {
          [def.primaryResource]: currentTier * 3,
          [def.secondaryResource]: currentTier * 2,
        }
      : {};

  if (state.officer.credits < creditsCost) return null;
  if (mode === 'craft' && !canAffordResources(state.resources, resCost)) return null;

  const resources = { ...state.resources };
  for (const [k, v] of Object.entries(resCost)) {
    if (v) resources[k as ResourceId] -= v;
  }

  const nextModules = { ...state.ship.modules, [moduleKey]: currentTier + 1 };
  const bp = SHIP_BLUEPRINTS[state.ship.classId];
  const nextMaxHull = Math.round(bp.baseHull * (1 + (nextModules.hull - 1) * 0.25));
  const nextMaxShields = Math.round(bp.baseShields * (1 + (nextModules.shields - 1) * 0.28));

  const nextShip = {
    ...state.ship,
    modules: nextModules,
    maxHull: nextMaxHull,
    hull: moduleKey === 'hull' ? nextMaxHull : state.ship.hull,
    maxShields: nextMaxShields,
    shields: nextMaxShields,
  };

  let officer = { ...state.officer, credits: state.officer.credits - creditsCost };
  officer = grantOfficerXp(officer, 55 * currentTier, false);

  const nextState: GameState = {
    ...state,
    officer,
    ship: nextShip,
    resources,
  };

  return {
    ...nextState,
    log: addLog(
      nextState,
      'shipyard',
      `${def.name} amélioré en Mk ${currentTier + 1}`,
      `Amélioration ${mode === 'craft' ? 'fabriquée' : 'achetée'} pour ${state.ship.name} (${creditsCost.toLocaleString('fr-FR')} CR).`
    ),
  };
}

export function claimPlanetColony(
  state: GameState,
  node: StarNode,
  customColonyName: string,
  options?: { landingSite?: ColonyLandingSiteId; charter?: ColonyCharterId }
): GameState | null {
  const canColonize =
    state.officer.careerMode === 'INDEPENDENT_PIONEER' ||
    getEffectiveRankIndex(state.officer) >= 6;
  if (!canColonize) return null;
  if (!node.planet || node.planet.claimed || state.colony) return null;
  const isPioneer = state.legacyBonusId === 'legacy_pioneer';
  const claimCost = isPioneer ? 0 : 1200;
  const durCost = isPioneer ? 0 : 4;

  if (state.officer.credits < claimCost || state.resources.duranium < durCost) return null;

  const landingSiteId: ColonyLandingSiteId = options?.landingSite || 'fertile_valley';
  const charterId: ColonyCharterId = options?.charter || 'trade_city';
  const siteDef = COLONY_LANDING_SITES.find((s) => s.id === landingSiteId) || COLONY_LANDING_SITES[0];
  const charterDef = COLONY_CHARTERS.find((c) => c.id === charterId) || COLONY_CHARTERS[0];

  const colonyName = customColonyName.trim() || `Havre ${node.name}`;
  const starterColonists = generateColonistCandidates(3);
  starterColonists[0].role = 'farmer';
  starterColonists[1].role = 'builder';
  starterColonists[2].role = 'miner';

  const newColony: ColonyState = {
    planetNodeId: node.id,
    planetName: node.planet.living?.customName || node.name,
    colonyName,
    biome: node.planet.biome,
    fertility: Math.min(100, node.planet.fertility + siteDef.fertilityBonus),
    minerals: Math.min(100, node.planet.minerals + siteDef.mineralsBonus),
    weather: 'Clear Skies',
    tierIndex: 0,
    treasury: 600 + siteDef.startingTreasuryBonus,
    foodStock: 40 + (landingSiteId === 'fertile_valley' ? 40 : 0),
    morale: 82 + (landingSiteId === 'ocean_coast' ? 10 : 0),
    security: 36 + (charterId === 'mining_fortress' ? 20 : 0),
    treasurySplitPct: 60,
    buildings: {
      shelter: 1,
      cottage: 1,
      farm_hub: 1,
      extractor: 0,
      cantina: 0,
      research_dome: 0,
      defense_turret: 0,
    },
    farms: [
      { id: randomId('plot'), cropId: 'terran_wheat', progress: 0, requiredTurns: 1, irrigated: false, greenhouse: false },
      { id: randomId('plot'), cropId: null, progress: 0, requiredTurns: 1, irrigated: false, greenhouse: false },
      { id: randomId('plot'), cropId: null, progress: 0, requiredTurns: 1, irrigated: false, greenhouse: false },
    ],
    colonists: starterColonists,
    chief: null,
    delegation: {
      autoBuildHouses: true,
      autoUpgradeBuildings: true,
      autoRecruitColonists: false,
    },
    reports: [],
    unreadReports: 0,
    pendingDecision: null,
    starbase: null,
    surveyedDeposits: [],
    surveyScansRemaining: 3,
    exportAutoTrade: createDefaultExportAutoTrade(),
    level: 1,
    xp: 0,
    nextLevelXp: 120,
    perkPoints: 2,
    perkLevels: { ...DEFAULT_COLONY_PERK_LEVELS },
    landingSite: landingSiteId,
    charter: charterId,
    districts: createInitialDistricts(node.planet.biome, landingSiteId),
    terraformingProgress: 0,
    activeRequest: null,
  };

  const nodes = state.nodes.map((n) =>
    n.id === node.id && n.planet ? { ...n, fogState: 'explored' as const, planet: { ...n.planet, claimed: true } } : n
  );

  const resources = { ...state.resources, duranium: state.resources.duranium - durCost };
  let officer = {
    ...state.officer,
    credits: state.officer.credits - claimCost,
    standing: state.officer.standing + 60,
  };
  officer = grantOfficerXp(officer, 180, false);

  let nextState: GameState = {
    ...state,
    officer,
    resources,
    nodes,
    colony: newColony,
    timeline: appendTimelineMilestone(
      state,
      `Colonie fondée : ${colonyName}`,
      `${node.name} · ${siteDef.name} · Charte « ${charterDef.name} »`,
      formatStardate(officer.stardate),
      formatCalendarDate(officer)
    ),
  };

  nextState = applyMarketShock(nextState, {
    title: `Fondation de ${colonyName} (${charterDef.name})`,
    summary: charterDef.marketPreview,
    instantPct: charterDef.stockShock,
    persistentMonths: 3,
    persistentDrift: Object.fromEntries(
      Object.entries(charterDef.stockShock).map(([k, v]) => [k, (v || 0) / 250])
    ),
  });

  return {
    ...nextState,
    log: addLog(
      nextState,
      'colony',
      `Colonie fondée : ${colonyName}`,
      `Balise coloniale plantée sur ${node.name} (${BIOME_LABELS[node.planet.biome].name}) · Site : ${siteDef.name} · Charte : ${charterDef.name}. ${charterDef.marketPreview}.`
    ),
  };
}

export function buildOrbitalStarbase(state: GameState, customStationName: string): GameState | null {
  if (!state.colony || state.colony.starbase) return null;
  const costCredits = 4200;
  const costDuranium = 14;
  const costTritanium = 14;
  const costIsolinear = 6;

  if (
    state.officer.credits < costCredits ||
    state.resources.duranium < costDuranium ||
    state.resources.tritanium < costTritanium ||
    state.resources.isolinear < costIsolinear
  ) {
    return null;
  }

  const stationName = customStationName.trim() || `Orbitale ${state.colony.colonyName}`;
  const resources = {
    ...state.resources,
    duranium: state.resources.duranium - costDuranium,
    tritanium: state.resources.tritanium - costTritanium,
    isolinear: state.resources.isolinear - costIsolinear,
  };

  let officer = {
    ...state.officer,
    credits: state.officer.credits - costCredits,
    standing: state.officer.standing + 95,
  };
  officer = grantOfficerXp(officer, 260, false);

  const initialStarbase = {
    name: stationName,
    reputation: 58,
    taxPolicy: 'standard' as const,
    repairPolicy: 'market' as const,
    modules: {
      docking_ring: 1,
      repair_yard: 1,
      customs_exchange: 1,
      orbital_shipyard: 0,
      sensor_spire: 0,
      defense_grid: 1,
    },
    lastDockedVessels: [],
    lifetimeRevenue: 0,
    megaprojects: {},
    refineryUsedThisMonth: 0,
  };

  const colony: ColonyState = {
    ...state.colony,
    starbase: {
      ...initialStarbase,
      activeContracts: generateStarbaseContracts(initialStarbase),
    },
  };

  let nextState: GameState = {
    ...state,
    officer,
    resources,
    colony,
    timeline: appendTimelineMilestone(
      state,
      `Base stellaire inaugurée : ${stationName}`,
      `Orbite de ${state.colony.planetName} · Contrats, raffinerie et mégaprojets ouverts.`,
      formatStardate(officer.stardate),
      formatCalendarDate(officer)
    ),
  };

  nextState = applyMarketShock(nextState, {
    title: `Inauguration de ${stationName}`,
    summary: 'Nouveau hub spatial opérationnel : Syndicat Auric (+10 %) & Lignes Nova (+8 %).',
    instantPct: { auric_syndicate: 10, nova_starlines: 8 },
    persistentMonths: 3,
    persistentDrift: { auric_syndicate: 0.03, nova_starlines: 0.03 },
    starbaseTrafficBonus: 1,
  });

  return {
    ...nextState,
    log: addLog(
      nextState,
      'starbase',
      `Base stellaire orbitale inaugurée : ${stationName}`,
      `Anneau d’amarrage, chantier de réparation, raffinerie orbitale et mégaprojets actifs au-dessus de ${state.colony.planetName} !`
    ),
  };
}

export function calculateLegacyScore(state: GameState): number {
  const rankScore = (getEffectiveRankIndex(state.officer) + 1) * 1200;
  const levelScore = state.officer.level * 220;
  const statScore =
    state.officer.careerStats.battlesWon * 180 +
    state.officer.careerStats.awayMissions * 140 +
    state.officer.careerStats.anomaliesSolved * 260 +
    state.officer.careerStats.sectorsCharted * 160 +
    state.officer.careerStats.vesselsDockedTotal * 45;
  const wealthScore = Math.round(state.officer.careerStats.peakCredits * 0.08);
  const colonyScore = state.colony
    ? (state.colony.tierIndex + 1) * 900 +
      state.colony.colonists.length * 140 +
      (state.colony.starbase ? 2400 + Math.round(state.colony.starbase.lifetimeRevenue * 0.05) : 0)
    : 0;
  const artifactScore = state.discoveredArtifacts.length * 600;
  return rankScore + levelScore + statScore + wealthScore + colonyScore + artifactScore;
}

export function buildLegacyRecord(state: GameState): LegacyRecord {
  const score = calculateLegacyScore(state);
  const bonus =
    score >= 16000
      ? LEGACY_BONUSES[2]
      : score >= 8000
      ? LEGACY_BONUSES[1]
      : LEGACY_BONUSES[0];

  return {
    id: randomId('leg'),
    officerName: state.officer.name,
    species: state.officer.species,
    finalRank: getOfficerDisplayTitle(state.officer),
    ageAtEnd: state.officer.age,
    flagshipName: state.ship ? state.ship.name : 'Affectation de flotte',
    colonyName: state.colony ? state.colony.colonyName : 'Aucune fondée',
    score,
    unlockedBonus: bonus.id,
    dateSaved: new Date().toLocaleDateString('fr-FR'),
  };
}

export function getModuleUpgradeCosts(moduleKey: ShipModuleKey, currentTier: number, discount: number) {
  const def = SHIP_MODULES.find((m) => m.key === moduleKey)!;
  return {
    craftCredits: Math.round(def.baseCraftCredits * currentTier * discount),
    buyCredits: Math.round(def.baseBuyCredits * currentTier),
    resources: {
      [def.primaryResource]: currentTier * 3,
      [def.secondaryResource]: currentTier * 2,
    } as Partial<Record<ResourceId, number>>,
  };
}

export function getColonyBuildingCost(id: ColonyBuildingId, currentLevel: number) {
  const def = COLONY_BUILDINGS[id];
  const next = currentLevel + 1;
  return {
    credits: def.baseCredits * next,
    duranium: def.baseDuranium * next,
    tritanium: def.baseTritanium * next,
  };
}

export function getStarbaseModuleCost(id: StarbaseModuleId, currentLevel: number) {
  const def = STARBASE_MODULES[id];
  const next = currentLevel + 1;
  return {
    credits: def.baseCredits * next,
    duranium: def.baseDuranium * next,
    tritanium: def.baseTritanium * next,
    isolinear: def.baseIsolinear * next,
  };
}

export function getChiefSummary(chief: ColonyChief): string {
  return CHIEF_ARCHETYPES[chief.archetype].summary;
}

const SURVEY_SECTOR_NAMES = [
  'Secteur Alpha · Croûte souterraine',
  'Secteur Bêta · Bassin hydrothermal',
  'Secteur Gamma · Anomalie du manteau profond',
];

const SURVEY_RARITY_FR: Record<PlanetarySurveyDeposit['rarity'], string> = {
  Uncommon: 'Peu commun',
  Rare: 'Rare',
  Precursor: 'Précurseur',
};

const BIOME_SURVEY_DEPOSITS: Record<
  PlanetBiome,
  {
    name: string;
    rarity: PlanetarySurveyDeposit['rarity'];
    resourceId: ResourceId;
    sampleQty: number;
    farmYieldBoostPct: number;
    description: string;
  }[]
> = {
  verdant: [
    {
      name: 'Aquifère thermique riche en azote',
      rarity: 'Uncommon',
      resourceId: 'biosamples',
      sampleQty: 3,
      farmYieldBoostPct: 14,
      description: 'Des sources minérales géothermiques suralimentent naturellement l’hydratation de toutes les parcelles agricoles.',
    },
    {
      name: 'Lit de spores de mycélium symbiotique',
      rarity: 'Rare',
      resourceId: 'biosamples',
      sampleQty: 4,
      farmYieldBoostPct: 20,
      description: 'Des réseaux fongiques souterrains fixent les oligo-éléments directement dans les racines des exo-cultures.',
    },
    {
      name: 'Chambre de graines biogéniques Précurseur',
      rarity: 'Precursor',
      resourceId: 'isolinear',
      sampleQty: 4,
      farmYieldBoostPct: 26,
      description: 'D’anciens micro-catalyseurs irradient des champs de croissance harmoniques sur toute la vallée coloniale.',
    },
  ],
  oceanic: [
    {
      name: 'Panache nutritif de varech abyssal',
      rarity: 'Uncommon',
      resourceId: 'biosamples',
      sampleQty: 3,
      farmYieldBoostPct: 14,
      description: 'Des remontées océaniques riches en minéraux fournissent un engrais organique concentré aux cultures côtières.',
    },
    {
      name: 'Poche de saumure enrichie en deutérium',
      rarity: 'Rare',
      resourceId: 'deuterium',
      sampleQty: 5,
      farmYieldBoostPct: 18,
      description: 'Des isotopes dessalés dynamisent les conduites d’irrigation et les lampes des serres.',
    },
    {
      name: 'Bio-matrice de corail cristallin',
      rarity: 'Precursor',
      resourceId: 'dilithium',
      sampleQty: 4,
      farmYieldBoostPct: 25,
      description: 'Des récifs minéraux bioluminescents amplifient la photosynthèse des cultures jour et nuit.',
    },
  ],
  crystal: [
    {
      name: 'Filon d’oligo-minéraux piézo-quartz',
      rarity: 'Uncommon',
      resourceId: 'tritanium',
      sampleQty: 4,
      farmYieldBoostPct: 12,
      description: 'Une poussière de silicate résonante enrichit la conductivité du sol et accélère la germination.',
    },
    {
      name: 'Capillaire souterrain de dilithium',
      rarity: 'Rare',
      resourceId: 'dilithium',
      sampleQty: 4,
      farmYieldBoostPct: 18,
      description: 'Un faible rayonnement cristallin stimule une division cellulaire rapide chez les exo-cultures robustes.',
    },
    {
      name: 'Veine résonatrice prismatique Précurseur',
      rarity: 'Precursor',
      resourceId: 'isolinear',
      sampleQty: 4,
      farmYieldBoostPct: 26,
      description: 'Des filaments spectraux réfractés baignent les terrasses agricoles de longueurs d’onde botaniques optimales.',
    },
  ],
  volcanic: [
    {
      name: 'Strate de potasse de cendre basaltique',
      rarity: 'Uncommon',
      resourceId: 'duranium',
      sampleQty: 5,
      farmYieldBoostPct: 15,
      description: 'Les cendres volcaniques riches en potassium transforment les terrasses rocheuses en terreau ultra-fertile.',
    },
    {
      name: 'Géode de dilithium hydro-magmatique',
      rarity: 'Rare',
      resourceId: 'dilithium',
      sampleQty: 4,
      farmYieldBoostPct: 20,
      description: 'La chaleur géothermique élimine les cycles de gel et allonge les saisons de récolte.',
    },
    {
      name: 'Noyau catalyseur d’obsidienne antique',
      rarity: 'Precursor',
      resourceId: 'tritanium',
      sampleQty: 5,
      farmYieldBoostPct: 25,
      description: 'Des minéraux surchauffés canalisés vers les fermes multiplient la biomasse récoltée.',
    },
  ],
  frost: [
    {
      name: 'Évent géothermique sous-glaciaire',
      rarity: 'Uncommon',
      resourceId: 'deuterium',
      sampleQty: 5,
      farmYieldBoostPct: 14,
      description: 'Des conduits de vapeur souterrains chauffent les dômes-serres et dégèlent un pergélisol fertile.',
    },
    {
      name: 'Spores de flore cryo-préservées',
      rarity: 'Rare',
      resourceId: 'biosamples',
      sampleQty: 4,
      farmYieldBoostPct: 20,
      description: 'Des microbes anciens adaptés au froid renforcent chaque parcelle face aux intempéries.',
    },
    {
      name: 'Gisement de treillis thermique Précurseur',
      rarity: 'Precursor',
      resourceId: 'isolinear',
      sampleQty: 4,
      farmYieldBoostPct: 26,
      description: 'Des bobines Précurseurs enfouies diffusent chaleur constante et ions nutritifs dans le sol colonial.',
    },
  ],
};

export function runPlanetarySurveyScan(
  state: GameState
): { next: GameState; deposit: PlanetarySurveyDeposit } | null {
  const col = state.colony;
  if (!col) return null;
  const scansLeft = col.surveyScansRemaining ?? Math.max(0, 3 - (col.surveyedDeposits?.length || 0));
  if (scansLeft <= 0) return null;

  const cost = getPlanetarySurveyCost(col);
  if (state.officer.energy < cost.energy || state.officer.credits < cost.credits) return null;

  const existingNames = new Set((col.surveyedDeposits || []).map((d) => d.name));
  const biomePool = BIOME_SURVEY_DEPOSITS[col.biome] || BIOME_SURVEY_DEPOSITS.verdant;
  const remaining = biomePool.filter((d) => !existingNames.has(d.name));
  if (remaining.length === 0) return null;

  // Higher Science stat + Research Dome improves odds of hitting Rare / Precursor deposits earlier
  const scanIndex = (col.surveyedDeposits || []).length;
  const sciScore = state.officer.stats.science + col.buildings.research_dome * 8;
  let picked = remaining[0];
  if (remaining.length > 1) {
    const roll = Math.random() * 100 + Math.min(25, sciScore * 0.5);
    if (roll >= 82) {
      picked = remaining[remaining.length - 1];
    } else if (roll >= 52 && remaining.length >= 2) {
      picked = remaining[Math.min(1, remaining.length - 1)];
    } else {
      picked = remaining[0];
    }
  }

  const deposit: PlanetarySurveyDeposit = {
    id: randomId('dep'),
    sectorName: SURVEY_SECTOR_NAMES[scanIndex] || `Secteur ${scanIndex + 1}`,
    name: picked.name,
    rarity: picked.rarity,
    resourceId: picked.resourceId,
    sampleQty: picked.sampleQty,
    farmYieldBoostPct: picked.farmYieldBoostPct,
    description: picked.description,
  };

  const resources = depositResourcesRespectingCap(state, state.resources, {
    [deposit.resourceId]: deposit.sampleQty,
  });

  let officer = {
    ...state.officer,
    energy: state.officer.energy - cost.energy,
    credits: state.officer.credits - cost.credits,
    standing: state.officer.standing + 18,
  };
  officer = grantOfficerXp(officer, 70, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  const nextColony: ColonyState = {
    ...col,
    surveyedDeposits: [...(col.surveyedDeposits || []), deposit],
    surveyScansRemaining: Math.max(0, scansLeft - 1),
  };

  const nextState: GameState = {
    ...state,
    officer,
    resources,
    colony: nextColony,
  };

  return {
    next: {
      ...nextState,
      log: addLog(
        nextState,
        'colony',
        `Relevé planétaire : ${deposit.name}`,
        `Scan de ${col.planetName} (${deposit.sectorName}) : gisement ${SURVEY_RARITY_FR[deposit.rarity]} exploité (+${deposit.sampleQty} ${RESOURCES[deposit.resourceId].name}). Toutes les parcelles agricoles de ${col.planetName} gagnent durablement +${deposit.farmYieldBoostPct} % de rendement !`
      ),
    },
    deposit,
  };
}

// ---------- COLONY EXPORT AUTO-TRADE ENGINE ----------

const DEFAULT_EXPORT_THRESHOLDS: Record<ExportTradeItemId, number> = {
  food: 60,
  duranium: 15,
  dilithium: 8,
  biosamples: 10,
  tritanium: 15,
  deuterium: 15,
  isolinear: 10,
};

export const EXPORT_TRADE_ITEM_IDS: ExportTradeItemId[] = [
  'food',
  'duranium',
  'dilithium',
  'biosamples',
  'tritanium',
  'deuterium',
  'isolinear',
];

export function createDefaultExportAutoTrade(): ExportAutoTradeState {
  return {
    items: {
      food: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.food },
      duranium: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.duranium },
      dilithium: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.dilithium },
      biosamples: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.biosamples },
      tritanium: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.tritanium },
      deuterium: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.deuterium },
      isolinear: { enabled: false, reserveThreshold: DEFAULT_EXPORT_THRESHOLDS.isolinear },
    },
    cropAutoExport: {
      terran_wheat: false,
      starberry: false,
      lumen_kelp: false,
      nebula_spice: false,
      solar_orchid: false,
    },
    lastMonthCredits: 0,
    lastMonthUnitsSold: 0,
    lifetimeCredits: 0,
  };
}

export function hydrateExportAutoTrade(existing?: Partial<ExportAutoTradeState>): ExportAutoTradeState {
  const base = createDefaultExportAutoTrade();
  if (!existing) return base;
  const items = { ...base.items };
  if (existing.items) {
    for (const id of EXPORT_TRADE_ITEM_IDS) {
      const rule = existing.items[id];
      if (rule) {
        items[id] = {
          enabled: Boolean(rule.enabled),
          reserveThreshold: Math.max(0, Math.round(Number(rule.reserveThreshold) || 0)),
        };
      }
    }
  }
  const cropAutoExport = {
    ...base.cropAutoExport,
    ...(existing.cropAutoExport || {}),
  };
  return {
    items,
    cropAutoExport,
    lastMonthCredits: Math.max(0, existing.lastMonthCredits || 0),
    lastMonthUnitsSold: Math.max(0, existing.lastMonthUnitsSold || 0),
    lifetimeCredits: Math.max(0, existing.lifetimeCredits || 0),
  };
}

export function getExportAutoTradeMultiplier(state: GameState, colony: ColonyState): number {
  let mult = 1.0;
  if (colony.starbase) mult += 0.1;
  if (hasTech(state, 'orbital_logistics')) mult += 0.15;
  if (colony.chief?.archetype === 'merchant') mult += 0.1;
  return Number(mult.toFixed(2));
}

export function getExportItemUnitPrice(state: GameState, colony: ColonyState, itemId: ExportTradeItemId): number {
  const mult = getExportAutoTradeMultiplier(state, colony);
  if (itemId === 'food') {
    const baseFoodPrice = 12 + colony.tierIndex * 2;
    return Math.round(baseFoodPrice * mult);
  }
  const marketUnit = state.market.prices[itemId] ?? RESOURCES[itemId].basePrice;
  return Math.round(marketUnit * mult);
}

export function getProjectedExportAutoTrade(state: GameState, colony: ColonyState): {
  totalProjectedCredits: number;
  totalExcessUnits: number;
  activeStorageRoutes: number;
  activeCropRoutes: number;
  rows: {
    id: ExportTradeItemId;
    name: string;
    unit: string;
    currentQty: number;
    reserveThreshold: number;
    excessQty: number;
    unitPrice: number;
    projectedCredits: number;
    enabled: boolean;
  }[];
} {
  const cfg = hydrateExportAutoTrade(colony.exportAutoTrade);
  let totalProjectedCredits = 0;
  let totalExcessUnits = 0;
  let activeStorageRoutes = 0;

  const rows = EXPORT_TRADE_ITEM_IDS.map((id) => {
    const rule = cfg.items[id];
    const currentQty = id === 'food' ? colony.foodStock : state.resources[id] || 0;
    const excessQty = Math.max(0, currentQty - rule.reserveThreshold);
    const unitPrice = getExportItemUnitPrice(state, colony, id);
    const projectedCredits = rule.enabled ? excessQty * unitPrice : 0;
    if (rule.enabled) {
      activeStorageRoutes += 1;
      totalProjectedCredits += projectedCredits;
      totalExcessUnits += excessQty;
    }
    return {
      id,
      name: id === 'food' ? 'Surplus alimentaire colonial' : RESOURCES[id].name,
      unit: id === 'food' ? 'vivres' : RESOURCES[id].unit,
      currentQty,
      reserveThreshold: rule.reserveThreshold,
      excessQty,
      unitPrice,
      projectedCredits,
      enabled: rule.enabled,
    };
  });

  const activeCropRoutes = Object.values(cfg.cropAutoExport).filter(Boolean).length;

  return {
    totalProjectedCredits,
    totalExcessUnits,
    activeStorageRoutes,
    activeCropRoutes,
    rows,
  };
}

function executeStorageExportAutoTrade(
  state: GameState,
  colony: ColonyState,
  resources: Record<ResourceId, number>
): {
  colony: ColonyState;
  resources: Record<ResourceId, number>;
  creditsEarned: number;
  unitsSold: number;
} {
  const cfg = hydrateExportAutoTrade(colony.exportAutoTrade);
  const nextResources = { ...resources };
  let nextFoodStock = colony.foodStock;
  let creditsEarned = 0;
  let unitsSold = 0;
  const soldSummaries: string[] = [];

  for (const id of EXPORT_TRADE_ITEM_IDS) {
    const rule = cfg.items[id];
    if (!rule.enabled) continue;
    const currentQty = id === 'food' ? nextFoodStock : nextResources[id] || 0;
    const excess = Math.max(0, currentQty - rule.reserveThreshold);
    if (excess <= 0) continue;

    const unitPrice = getExportItemUnitPrice(state, colony, id);
    const payout = excess * unitPrice;
    creditsEarned += payout;
    unitsSold += excess;

    if (id === 'food') {
      nextFoodStock -= excess;
      soldSummaries.push(`${excess} vivres`);
    } else {
      nextResources[id] = Math.max(0, nextResources[id] - excess);
      soldSummaries.push(`${excess}${RESOURCES[id].unit} ${RESOURCES[id].name}`);
    }
  }

  const updatedExportState: ExportAutoTradeState = {
    ...cfg,
    lastMonthCredits: cfg.lastMonthCredits + creditsEarned,
    lastMonthUnitsSold: cfg.lastMonthUnitsSold + unitsSold,
    lifetimeCredits: cfg.lifetimeCredits + creditsEarned,
  };

  let reports = colony.reports;
  if (creditsEarned > 0 && reports.length > 0) {
    const latest = reports[0];
    reports = [
      {
        ...latest,
        autonomousActions: [
          ...latest.autonomousActions,
          `Export automatique : surplus vendu (${soldSummaries.join(', ')}) pour +${creditsEarned.toLocaleString('fr-FR')} CR.`,
        ],
      },
      ...reports.slice(1),
    ];
  }

  return {
    colony: {
      ...colony,
      foodStock: nextFoodStock,
      exportAutoTrade: updatedExportState,
      reports,
    },
    resources: nextResources,
    creditsEarned,
    unitsSold,
  };
}

