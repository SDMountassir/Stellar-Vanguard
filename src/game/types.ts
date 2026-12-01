export type SpeciesId = 'human' | 'logicborn' | 'cryonian' | 'symbiont';
export type DivisionId = 'command' | 'tactical' | 'science' | 'engineering';

export type ResourceId =
  | 'duranium'
  | 'dilithium'
  | 'biosamples'
  | 'tritanium'
  | 'deuterium'
  | 'isolinear';

export type CropId =
  | 'terran_wheat'
  | 'starberry'
  | 'lumen_kelp'
  | 'nebula_spice'
  | 'solar_orchid';

export type SkillKey = 'command' | 'tactics' | 'science' | 'engineering' | 'diplomacy';

export type BridgeStation = 'first_officer' | 'tactical' | 'engineering' | 'science' | 'medical';

export type ShipClassId = 'shuttle' | 'corvette' | 'frigate' | 'cruiser' | 'flagship';

export type ShipModuleKey = 'hull' | 'warp' | 'weapons' | 'shields' | 'sensors' | 'cargo';

export type QuadrantId = 'sol_core' | 'azure_nebula' | 'valkyrie_rim' | 'obsidian_expanse' | 'omega_frontier';

export type StarNodeType = 'starbase' | 'planet' | 'mining' | 'hostile' | 'anomaly' | 'boss';

export type PlanetBiome = 'verdant' | 'oceanic' | 'crystal' | 'volcanic' | 'frost';

export type ColonyBuildingId =
  | 'shelter'
  | 'cottage'
  | 'farm_hub'
  | 'extractor'
  | 'cantina'
  | 'research_dome'
  | 'defense_turret';

export type ColonistRole = 'farmer' | 'miner' | 'builder' | 'trader' | 'scientist' | 'medic';

export type ChiefArchetype = 'agrarian' | 'foreman' | 'merchant' | 'warden' | 'maverick';

export type ChiefDirective = 'farming' | 'expansion' | 'treasury' | 'defense' | 'balanced';

export type StarbaseModuleId =
  | 'docking_ring'
  | 'repair_yard'
  | 'customs_exchange'
  | 'orbital_shipyard'
  | 'sensor_spire'
  | 'defense_grid';

export type TaxPolicy = 'free_port' | 'standard' | 'high_tariff';
export type RepairFeePolicy = 'subsidized' | 'market' | 'premium';

export type MainTab =
  | 'dashboard'
  | 'missions'
  | 'adventures'
  | 'starmap'
  | 'colony'
  | 'shipyard'
  | 'crew'
  | 'arcade'
  | 'log';
export type CareerMode = 'STARFLEET_ACTIVE' | 'INDEPENDENT_PIONEER';

export type MiniGameKind = 'signal_decode' | 'reactor_balance' | 'asteroid_dodge' | 'diplomacy_duel';

export type GalacticYearId =
  | 'solar_storm'
  | 'dilithium_rush'
  | 'golden_trade'
  | 'bio_bloom'
  | 'imperial_embargo'
  | 'precursor_convergence';

export type DoctrineId = 'merchant_empire' | 'outlaw_corsair' | 'science_vanguard' | 'war_fleet';

export interface NemesisState {
  id: string;
  name: string;
  title: string;
  shipName: string;
  species: string;
  level: number;
  threat: number; // 0..100
  defeatsCount: number;
  status: 'active' | 'weakened' | 'captured' | 'recruited' | 'defeated';
  lastAction: string;
  bountyCredits: number;
}

export type DungeonCellKind =
  | 'entrance'
  | 'empty'
  | 'loot'
  | 'ore'
  | 'trap'
  | 'oxygen'
  | 'secret'
  | 'boss';

export interface DungeonCell {
  row: number;
  col: number;
  kind: DungeonCellKind;
  revealed: boolean;
  cleared: boolean;
  label: string;
}

export interface DungeonRoomChoice {
  row: number;
  col: number;
  title: string;
  prompt: string;
  options: {
    id: string;
    label: string;
    hint: string;
  }[];
}

export interface SpaceDungeonState {
  id: string;
  title: string;
  theme: 'derelict' | 'precursor' | 'mine' | 'citadel';
  difficulty: number;
  depth?: number; // 1..3
  rows: number;
  cols: number;
  playerRow: number;
  playerCol: number;
  oxygen: number;
  maxOxygen: number;
  squadHp: number;
  maxSquadHp: number;
  lootCredits: number;
  lootXp: number;
  lootShards: number;
  lootCrates: number;
  lootResources: Partial<Record<ResourceId, number>>;
  bossDefeated: boolean;
  status: 'active' | 'extracted' | 'failed';
  lastLog: string;
  cells: DungeonCell[];
  pendingRoomChoice?: DungeonRoomChoice | null;
}

export interface CampaignProgress {
  campaignId: string;
  currentChapter: number; // 0..3 (4 = completed)
  choicesMade: string[];
  endingTitle?: string;
  permanentBonusLabel?: string;
  completed: boolean;
}

export interface VarietyState {
  galacticYearId: GalacticYearId;
  galacticYearStarted: number;
  doctrineId: DoctrineId | null;
  decreeUsedThisMonth: boolean;
  nemesis: NemesisState;
  nemesisDefeatedTotal: number;
  campaigns: Record<string, CampaignProgress>;
  permanentCampaignBonuses: string[];
  activeDungeon: SpaceDungeonState | null;
  dungeonsCleared: number;
  miniGamesWon: number;
}

export type MissionDomain = 'space' | 'ground';
export type MissionDifficulty = 1 | 2 | 3 | 4 | 5;

export interface MissionModifier {
  id: string;
  label: string;
  summary: string;
  creditsMult?: number;
  xpMult?: number;
  energyDiscount?: number;
  guaranteedCrate?: boolean;
  bonusPerkPoints?: number;
  resourceMult?: number;
}

export interface PlayableMission {
  id: string;
  title: string;
  briefing: string;
  domain: MissionDomain;
  difficulty: MissionDifficulty;
  statKey: SkillKey;
  minLevel: number;
  energyCost: number;
  fuelCost: number;
  rewardCredits: number;
  rewardXp: number;
  rewardStanding: number;
  rewardPerkPoints: number;
  rewardResource?: { id: ResourceId; qty: number };
  crateChancePct: number;
  shardChancePct: number;
  isCombatSpace?: boolean;
  completed?: boolean;
  isFlashAlert?: boolean;
  modifier?: MissionModifier;
}

export interface OperationChainState {
  id: string;
  title: string;
  domain: MissionDomain;
  difficulty: MissionDifficulty;
  step: 1 | 2 | 3;
  stepTitle: string;
  stepBriefing: string;
  statKey: SkillKey;
  energyCost: number;
  fuelCost: number;
  rewardCredits: number;
  rewardXp: number;
  rewardPerkPoints: number;
  finalCrateCount: number;
}

export interface SeasonPassState {
  seasonNumber: number;
  points: number;
  claimedTiers: number[];
}

export type MonthlyChallengeKind = 'missions' | 'perks' | 'actions' | 'harvests' | 'crits';

export interface MonthlyChallenge {
  id: string;
  kind: MonthlyChallengeKind;
  label: string;
  progress: number;
  target: number;
  rewardCredits: number;
  rewardSeasonPts: number;
  rewardPerkPoints: number;
  claimed: boolean;
}

export interface DoubleOrNothingOffer {
  missionTitle: string;
  stakeCredits: number;
  winCredits: number;
  successChancePct: number;
  bonusPerkPoints: number;
  bonusShard: boolean;
}

export interface MissionOutcome {
  missionId: string;
  title: string;
  domain: MissionDomain;
  difficulty: MissionDifficulty;
  succeeded: boolean;
  summary: string;
  creditsEarned: number;
  xpEarned: number;
  standingEarned: number;
  perkPointsEarned: number;
  resourceEarned?: { id: ResourceId; qty: number };
  crateEarned: boolean;
  shardEarned: boolean;
  overdriveBoosted: boolean;
  overdriveTier?: 2 | 3;
  isCritical?: boolean;
  modifierLabel?: string;
  isFlashAlert?: boolean;
  seasonPointsEarned?: number;
  comboMultiplier?: number;
  chainStepCompleted?: number;
  chainCompleted?: boolean;
}

export interface PromotionGiftChoice {
  id: string;
  label: string;
  description: string;
  credits?: number;
  perkPoints?: number;
  xp?: number;
  crates?: number;
  shards?: number;
  resources?: Partial<Record<ResourceId, number>>;
}

export interface PromotionCeremonyState {
  fromRankIndex: number;
  toRankIndex: number;
  baseGift: {
    title: string;
    badgeName: string;
    credits: number;
    skillPoints: number;
    perkPoints: number;
    crates: number;
    shards: number;
    resources: Partial<Record<ResourceId, number>>;
    unlockedFeature?: string;
  };
  bonusChoices: PromotionGiftChoice[];
  chosenBonusId: string | null;
}

export type ColonyPerkId =
  | 'quantum_hydroponics'
  | 'orbital_logistics_hub'
  | 'deep_core_drilling'
  | 'civic_harmony'
  | 'planetary_shielding'
  | 'colonial_academy';

export interface FleetVessel {
  id: string;
  name: string;
  shipClass: string;
  captainName: string;
  missionRole: string;
  minRankIndex: number;
  bonusText: string;
  currentQuadrant: QuadrantId;
  currentNodeId: string;
  routeNodeIds: string[];
  routeIndex: number;
  crewSize: number;
  lastActivity: string;
}

export interface UniverseFeedItem {
  id: string;
  stardate: string;
  headline: string;
  quadrantName: string;
}

export interface OfficerStats {
  command: number;
  tactics: number;
  science: number;
  engineering: number;
  diplomacy: number;
}

export type FactionId = 'federation' | 'merchant_guild' | 'valkyr_clans' | 'science_conclave';
export type FactionTreaty = 'none' | 'trade_pact' | 'alliance';

export interface FactionStanding {
  id: FactionId;
  name: string;
  ethos: string;
  perkSummary: string;
  reputation: number; // -100..100
  treaty: FactionTreaty;
  lastNote: string;
}

export type RelationshipKind = 'friend' | 'rival' | 'romance' | 'spouse' | 'child';

export interface PersonalBond {
  id: string;
  name: string;
  species: string;
  roleTitle: string;
  source: 'crew' | 'colonist' | 'fleet';
  relation: RelationshipKind;
  affinity: number; // 0..100
  age: number;
}

export type SecondaryColonySpec = 'agri_world' | 'dilithium_mine' | 'bio_research';

export interface SecondaryColony {
  id: string;
  planetNodeId: string;
  planetName: string;
  name: string;
  biome: PlanetBiome;
  fertility: number;
  minerals: number;
  specialization: SecondaryColonySpec;
  level: number; // 1..5
  cargoRouteActive: boolean;
  settlers: number;
}

export interface AutonomousMission {
  id: string;
  title: string;
  missionType: 'rescue' | 'bounty' | 'salvage' | 'survey' | 'convoy';
  summary: string;
  durationMonths: number;
  remainingMonths: number;
  riskLevel: number; // 1..5
  assignedCrewId: string | null;
  assignedCrewName: string;
  useEscort: boolean;
  rewardCredits: number;
  rewardXp: number;
  rewardResource?: { id: ResourceId; qty: number };
  factionId?: FactionId;
}

export interface GalacticCrisis {
  id: string;
  type: 'corsair_raid' | 'solar_superstorm' | 'void_plague' | 'dreadnought_armada';
  title: string;
  description: string;
  severity: number; // 1..5
  monthsRemaining: number;
  defenseProgress: number; // 0..100
  targetName: string;
}

export type TechId =
  | 'hydro_drones'
  | 'terra_catalysts'
  | 'quantum_shields'
  | 'transwarp_coils'
  | 'replicator_grid'
  | 'subspace_telemetry'
  | 'nanite_hulls'
  | 'orbital_logistics';

export type BlackMarketGearId = 'cloaking_device' | 'shielded_holds' | 'overclocked_phasers';

export interface StockCompany {
  id: string;
  ticker: string;
  name: string;
  sector: string;
  price: number;
  previousPrice: number;
  history: number[];
  dividendPerShare: number;
  sharesOwned: number;
  avgBuyPrice: number;
  volatility: number;
}

export type CombatPowerMode = 'balanced' | 'weapons' | 'shields' | 'engines';

export type EnemyIntentKind = 'beam' | 'heavy_plasma' | 'shield_boost' | 'disruptor_jam';

export interface TacticalBattleState {
  id: string;
  nodeId: string;
  nodeName: string;
  enemyName: string;
  enemyClass: string;
  isBoss: boolean;
  isNemesisBattle?: boolean;
  isCrisisBoss?: boolean;
  danger: number;
  round: number;
  playerHull: number;
  playerMaxHull: number;
  playerShields: number;
  playerMaxShields: number;
  enemyHull: number;
  enemyMaxHull: number;
  enemyShields: number;
  enemyMaxShields: number;
  enemyWeaponPower: number;
  enemyIntent?: EnemyIntentKind;
  enemyIntentLabel?: string;
  scannedWeaknessTurns?: number;
  usedCrewAbilities?: BridgeStation[];
  torpedoes: number;
  cloakedTurns: number;
  cloakCooldown: number;
  powerMode: CombatPowerMode;
  combatLog: string[];
  status: 'active' | 'victory' | 'captured' | 'defeat' | 'retreated';
  rewardSummary?: string;
}

export type BountyMetric =
  | 'battles'
  | 'charted'
  | 'dives'
  | 'dabo_spins'
  | 'stocks'
  | 'harvests'
  | 'techs';

export interface BountyTask {
  id: string;
  title: string;
  description: string;
  metric: BountyMetric;
  targetDelta: number;
  baseline: number;
  rewardCredits: number;
  rewardXp: number;
  rewardResource?: { id: ResourceId; qty: number };
}

export type SalvageCellKind = 'credits' | 'ore' | 'multiplier' | 'shard' | 'mine';

export interface SalvageCell {
  index: number;
  kind: SalvageCellKind;
  revealed: boolean;
  flaggedMine?: boolean;
  label: string;
  amount: number;
  resourceId?: ResourceId;
}

export interface SalvageDiveState {
  id: string;
  derelictName: string;
  cells: SalvageCell[];
  accumulatedCredits: number;
  accumulatedResources: Partial<Record<ResourceId, number>>;
  multiplier: number;
  shardsFound: number;
  shieldSavesLeft: number;
  scansLeft: number;
  roomsCleared: number;
  status: 'active' | 'cashed_out' | 'busted';
  lastMessage: string;
}

export interface AddictiveState {
  feverMeter: number; // 0..100
  cantinaStreak: number;
  bountyStreak: number;
  bountiesCompletedTotal: number;
  cratesReady: number;
  precursorShards: number;
  totalDivesCompleted: number;
  totalDaboSpins: number;
  totalJackpots: number;
  activeBounties: BountyTask[];
  activeDive: SalvageDiveState | null;
  overdriveCharge?: number; // 0..100
  overdriveActionsLeft?: number; // 0..3
  overdriveTier?: 2 | 3;
  commandStreak?: number;
  monthlySupplyClaimed?: boolean;
  supplyStreak?: number;
  missionsCompletedTotal?: number;
  activeMonthsStreak?: number;
  activeChain?: OperationChainState | null;
  seasonPass?: SeasonPassState;
  monthlyChallenges?: MonthlyChallenge[];
  pendingDoubleOrNothing?: DoubleOrNothingOffer | null;
}

export interface OfficerProfile {
  name: string;
  lineageName: string;
  generation: number;
  species: SpeciesId;
  division: DivisionId;
  careerMode: CareerMode;
  assignedFleetShipId: string | null;
  age: number;
  month: number; // 1..12
  year: number; // 2401+
  quarter: number; // 1..4
  stardate: number;
  yearsServed: number;
  rankIndex: number; // 0..9
  level: number;
  xp: number;
  nextLevelXp: number;
  skillPoints: number;
  perkPoints?: number;
  stats: OfficerStats;
  perks: string[];
  perkLevels?: Record<string, number>;
  health: number; // 0..100
  morale: number; // 0..100
  energy: number; // 0..100
  standing: number; // 0..1000+
  credits: number;
  actionsTakenThisTurn: number;
  careerStats: {
    battlesWon: number;
    awayMissions: number;
    anomaliesSolved: number;
    sectorsCharted: number;
    cropsHarvested: number;
    vesselsDockedTotal: number;
    peakCredits: number;
  };
}

export interface Starship {
  classId: ShipClassId;
  name: string;
  hull: number;
  maxHull: number;
  shields: number;
  maxShields: number;
  modules: Record<ShipModuleKey, number>; // tier 1..5
  artifacts: string[]; // equipped precursor artifact IDs
}

export interface BridgeCrewMember {
  id: string;
  name: string;
  species: string;
  station: BridgeStation;
  level: number;
  xp?: number;
  nextLevelXp?: number;
  specialization?: string | null;
  masterySpecialization?: string | null;
  missionsServed?: number;
  isFormerNemesis?: boolean;
  skill: number; // 10..100
  morale: number; // 0..100
  loyalty: number; // 0..100
  salary: number;
  trait: string;
  injuredTurns: number;
}

export interface PlanetDiscoveryItem {
  id: string;
  kind: 'fauna' | 'flora' | 'mineral' | 'site';
  name: string;
  customName?: string;
  rarity: 'Commun' | 'Rare' | 'Exotique';
  description: string;
  scanned: boolean;
  rewardCredits: number;
  rewardXp: number;
  resourceId?: ResourceId;
  resourceQty?: number;
}

export interface LivingPlanetProfile {
  temperatureC: number;
  gravityG: number;
  weatherName: string;
  weatherHazard: 'Calme' | 'Modéré' | 'Extrême';
  sentinelLevel: 'Aucun' | 'Patrouilles' | 'Agressif';
  primaryColor: string;
  secondaryColor: string;
  atmosphereColor: string;
  hasRings: boolean;
  moons: number;
  terrainDescription: string;
  customName?: string;
  discoveries: PlanetDiscoveryItem[];
  catalogBonusClaimed: boolean;
}

export interface PlanetDetails {
  biome: PlanetBiome;
  fertility: number; // 40..100
  minerals: number; // 40..100
  atmosphere: string;
  claimed: boolean;
  living?: LivingPlanetProfile;
}

export interface EphemeralNodeEvent {
  kind: 'comet' | 'distress' | 'wormhole' | 'pirate_cache';
  label: string;
  rewardHint: string;
  expiresInMonths: number;
}

export interface StarNode {
  id: string;
  quadrantId: QuadrantId;
  name: string;
  type: StarNodeType;
  x: number; // 8..92 (% SVG)
  y: number; // 12..88 (% SVG)
  fogState: 'uncharted' | 'scanned' | 'explored';
  danger: number; // 1..5
  fuelCost: number;
  description: string;
  planet?: PlanetDetails;
  cooldownTurns: number;
  sectorIndex?: number;
  ephemeralEvent?: EphemeralNodeEvent | null;
}

export interface MarketState {
  prices: Record<ResourceId, number>;
  trends: Record<ResourceId, 'rising' | 'stable' | 'surplus'>;
  shockBanner: string;
}

export interface FarmPlot {
  id: string;
  cropId: CropId | null;
  progress: number; // turns grown
  requiredTurns: number;
  irrigated: boolean;
  greenhouse: boolean;
}

export interface Colonist {
  id: string;
  name: string;
  role: ColonistRole;
  skill: number; // 1..10
  happiness: number; // 0..100
  origin: string;
}

export interface ColonyChief {
  id: string;
  name: string;
  archetype: ChiefArchetype;
  traitLabel: string;
  skill: number; // 1..10
  loyalty: number; // 0..100
  salary: number;
  directive: ChiefDirective;
}

export interface DockedVesselReceipt {
  id: string;
  shipName: string;
  shipType: string;
  dockingFee: number;
  tradeTax: number;
  repairFee: number;
  refuelFee: number;
  totalRevenue: number;
  damageRepaired: number;
}

export interface SubspaceReport {
  id: string;
  stardate: string;
  chiefName: string;
  settlementTierName: string;
  populationDelta: number;
  morale: number;
  foodProduced: number;
  foodConsumed: number;
  oresExtracted: Partial<Record<ResourceId, number>>;
  autonomousActions: string[];
  starbaseSummary: {
    vesselsDocked: number;
    dockingTotal: number;
    taxTotal: number;
    repairTotal: number;
    toTreasury: number;
    toOfficer: number;
  } | null;
  weatherNote: string;
}

export interface ChiefDelegation {
  autoBuildHouses: boolean;
  autoUpgradeBuildings: boolean;
  autoRecruitColonists: boolean;
}

export interface PlanetarySurveyDeposit {
  id: string;
  sectorName: string;
  name: string;
  rarity: 'Uncommon' | 'Rare' | 'Precursor';
  resourceId: ResourceId;
  sampleQty: number;
  farmYieldBoostPct: number;
  description: string;
}

export type ExportTradeItemId = 'food' | ResourceId;

export interface ExportAutoTradeRule {
  enabled: boolean;
  reserveThreshold: number;
}

export interface ExportAutoTradeState {
  items: Record<ExportTradeItemId, ExportAutoTradeRule>;
  cropAutoExport: Record<CropId, boolean>;
  lastMonthCredits: number;
  lastMonthUnitsSold: number;
  lifetimeCredits: number;
}

export type ColonyLandingSiteId =
  | 'fertile_valley'
  | 'mineral_crater'
  | 'ocean_coast'
  | 'precursor_ruins';

export type ColonyCharterId =
  | 'trade_city'
  | 'eco_sanctuary'
  | 'mining_fortress'
  | 'science_citadel';

export interface ColonyDistrictSlot {
  id: string;
  index: number;
  label: string;
  terrain: 'plaine' | 'cristal' | 'côte' | 'ruines' | 'colline';
  buildingId: ColonyBuildingId | null;
  level: number;
}

export interface ColonyRequestChoice {
  id: string;
  label: string;
  hint: string;
  creditsDelta?: number;
  treasuryDelta?: number;
  moraleDelta?: number;
  securityDelta?: number;
  foodDelta?: number;
  terraformingDelta?: number;
  stockImpact?: {
    companyId: string;
    pct: number;
    headline: string;
  };
}

export interface ColonyRequest {
  id: string;
  title: string;
  speaker: string;
  description: string;
  choices: ColonyRequestChoice[];
}

export type MegaprojectId =
  | 'transwarp_gate'
  | 'orbital_citadel'
  | 'dreadnought_slipway'
  | 'genesis_engine'
  | 'galactic_exchange';

export interface StarbaseContract {
  id: string;
  shipName: string;
  factionLabel: string;
  kind: 'repair' | 'refuel' | 'escort_supply' | 'research_dock';
  summary: string;
  costResource?: { id: ResourceId; qty: number };
  rewardCredits: number;
  rewardRep: number;
  rewardXp: number;
  completed?: boolean;
}

export interface MarketEffect {
  id: string;
  title: string;
  summary: string;
  remainingMonths: number;
  stockDrift: Partial<Record<string, number>>; // monthly drift e.g. +0.08
  resourcePriceMult?: Partial<Record<ResourceId, number>>;
  starbaseTrafficBonus?: number;
}

export interface TimelineEntry {
  id: string;
  stardate: string;
  calendarDate: string;
  playTimeSeconds: number;
  title: string;
  detail: string;
}

export interface MonthlySummarySnapshot {
  calendarDate: string;
  netCreditsDelta: number;
  dividendsEarned: number;
  colonySummary?: string;
  crewLevelUps: string[];
  marketHeadline?: string;
  highlights: string[];
}

export interface ColonyState {
  planetNodeId: string;
  planetName: string;
  colonyName: string;
  biome: PlanetBiome;
  fertility: number;
  minerals: number;
  weather: 'Solar Bloom' | 'Clear Skies' | 'Monsoon' | 'Dust Storm';
  tierIndex: number; // 0..4 (Camp -> Outpost -> Village -> Colony -> Capital)
  treasury: number;
  foodStock: number;
  morale: number; // 0..100
  security: number; // 0..100
  treasurySplitPct: number; // % of Starbase revenue kept in Community Treasury (20..90)
  buildings: Record<ColonyBuildingId, number>;
  farms: FarmPlot[];
  colonists: Colonist[];
  chief: ColonyChief | null;
  delegation: ChiefDelegation;
  reports: SubspaceReport[];
  unreadReports: number;
  pendingDecision: NarrativeEvent | null;
  starbase: OrbitalStarbaseState | null;
  surveyedDeposits: PlanetarySurveyDeposit[];
  surveyScansRemaining: number;
  exportAutoTrade: ExportAutoTradeState;
  landingSite?: ColonyLandingSiteId;
  charter?: ColonyCharterId;
  terraformingProgress?: number; // 0..100
  districts?: ColonyDistrictSlot[];
  activeRequest?: ColonyRequest | null;
  level?: number;
  xp?: number;
  nextLevelXp?: number;
  perkPoints?: number;
  perkLevels?: Record<ColonyPerkId, number>;
}

export interface OrbitalStarbaseState {
  name: string;
  reputation: number; // 10..100
  taxPolicy: TaxPolicy;
  repairPolicy: RepairFeePolicy;
  modules: Record<StarbaseModuleId, number>; // 1..5
  lastDockedVessels: DockedVesselReceipt[];
  lifetimeRevenue: number;
  activeContracts?: StarbaseContract[];
  megaprojects?: Partial<Record<MegaprojectId, number>>; // 0..100
  refineryUsedThisMonth?: number;
}

export interface EventOutcomeDelta {
  xp?: number;
  credits?: number;
  standing?: number;
  health?: number;
  morale?: number;
  energy?: number;
  hull?: number;
  fuel?: number;
  treasury?: number;
  colonyMorale?: number;
  food?: number;
  resources?: Partial<Record<ResourceId, number>>;
  unlockArtifactId?: string;
  addColonist?: Colonist;
  addCrewCandidate?: BridgeCrewMember;
}

export interface EventChoice {
  id: string;
  label: string;
  detail: string;
  statCheck?: SkillKey;
  successChance: number; // 15..100
  synergyTag?: string;
  perkTag?: string;
  costCredits?: number;
  onSuccessText: string;
  onFailureText?: string;
  successDelta: EventOutcomeDelta;
  failureDelta?: EventOutcomeDelta;
  nextStep?: NarrativeEvent;
}

export interface NarrativeEvent {
  id: string;
  category: 'career' | 'combat' | 'away' | 'expedition' | 'colony' | 'crew';
  title: string;
  subtitle: string;
  description: string;
  stepLabel?: string;
  image?: string;
  choices: EventChoice[];
}

export interface ResolvedEventOutcome {
  title: string;
  succeeded: boolean;
  narrative: string;
  deltas: string[];
  nextStep?: NarrativeEvent;
}

export interface LogEntry {
  id: string;
  stardate: string;
  age: number;
  category: 'career' | 'combat' | 'away' | 'shipyard' | 'colony' | 'starbase' | 'economy' | 'crew';
  title: string;
  summary: string;
}

export interface LegacyRecord {
  id: string;
  officerName: string;
  species: SpeciesId;
  finalRank: string;
  ageAtEnd: number;
  flagshipName: string;
  colonyName: string;
  score: number;
  unlockedBonus: string;
  dateSaved: string;
}

export interface GameState {
  phase: 'COMMISSION' | 'PLAYING' | 'RETIRED';
  officer: OfficerProfile;
  ship: Starship | null;
  escortWingmen: number;
  resources: Record<ResourceId, number>;
  discoveredArtifacts: string[];
  crew: BridgeCrewMember[];
  crewCandidates: BridgeCrewMember[];
  colonistCandidates: Colonist[];
  chiefCandidates: ColonyChief[];
  currentQuadrant: QuadrantId;
  currentNodeId: string;
  nodes: StarNode[];
  fleetVessels: FleetVessel[];
  universeFeed: UniverseFeedItem[];
  market: MarketState;
  colony: ColonyState | null;
  secondaryColonies: SecondaryColony[];
  factions: FactionStanding[];
  relationships: PersonalBond[];
  activeMissions: AutonomousMission[];
  availableContracts: AutonomousMission[];
  activeCrisis: GalacticCrisis | null;
  researchedTechs: TechId[];
  stocks: StockCompany[];
  blackMarketGear: BlackMarketGearId[];
  monthlyAuctionArtifactId: string | null;
  unlockedAchievements: string[];
  activeBattle: TacticalBattleState | null;
  addictive: AddictiveState;
  variety?: VarietyState;
  availableMissions?: PlayableMission[];
  lastMissionOutcome?: MissionOutcome | null;
  promotionCeremony?: PromotionCeremonyState | null;
  playTimeSeconds?: number;
  timeline?: TimelineEntry[];
  marketEffects?: MarketEffect[];
  lastMarketHeadline?: string;
  monthlySummary?: MonthlySummarySnapshot | null;
  galaxySectorIndex?: number;
  galaxySectorName?: string;
  atlasPlanetsCataloged?: number;
  log: LogEntry[];
  pendingDecisions: NarrativeEvent[];
  activeEvent: NarrativeEvent | null;
  lastOutcome: ResolvedEventOutcome | null;
  soundEnabled: boolean;
  legacyBonusId: string | null;
}
