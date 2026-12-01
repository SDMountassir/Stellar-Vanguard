import {
  AutonomousMission,
  BridgeCrewMember,
  BridgeStation,
  ChiefArchetype,
  ChiefDirective,
  Colonist,
  ColonistRole,
  ColonyBuildingId,
  ColonyChief,
  CropId,
  DivisionId,
  FactionId,
  FactionStanding,
  FleetVessel,
  GalacticCrisis,
  OfficerStats,
  PlanetBiome,
  QuadrantId,
  ResourceId,
  SecondaryColonySpec,
  ShipClassId,
  ShipModuleKey,
  SpeciesId,
  StarNode,
  StarbaseModuleId,
} from './types';

export const MONTH_NAMES = [
  'Janv', 'Fév', 'Mars', 'Avr', 'Mai', 'Juin',
  'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc',
] as const;

export const ASSETS = {
  bridge: '/src/assets/images/bridge_command_hero_1795941533975.jpg',
  drydock: '/src/assets/images/starship_drydock_bay_1795941534011.jpg',
  colony: '/src/assets/images/exo_colony_village_1795941533241.jpg',
  starbase: '/src/assets/images/orbital_starbase_dock_1795941535767.jpg',
  expedition: '/src/assets/images/deep_space_expedition_1795941536916.jpg',
  portrait: '/src/assets/images/officer_portrait_command_1795941537039.jpg',
} as const;

export interface RankDefinition {
  index: number;
  title: string;
  short: string;
  pips: number;
  isAdmiral?: boolean;
  salary: number;
  minLevel: number;
  minStanding: number;
  minYears: number;
  maxCrew: number;
  unlockShipClass: ShipClassId | null;
  summary: string;
}

export const RANKS: RankDefinition[] = [
  {
    index: 0,
    title: 'Matelot',
    short: 'MAT',
    pips: 0,
    salary: 260,
    minLevel: 1,
    minStanding: 0,
    minYears: 0,
    maxCrew: 0,
    unlockShipClass: 'shuttle',
    summary: 'Spécialiste junior servant à bord des vaisseaux itinérants de la Flotte.',
  },
  {
    index: 1,
    title: 'Second Maître',
    short: 'SM',
    pips: 1,
    salary: 420,
    minLevel: 2,
    minStanding: 45,
    minYears: 0.25,
    maxCrew: 1,
    unlockShipClass: 'shuttle',
    summary: 'Technicien de pont chevronné habilité à affréter ou assembler une Navette Runabout personnelle.',
  },
  {
    index: 2,
    title: 'Enseigne',
    short: 'ENS',
    pips: 1,
    salary: 640,
    minLevel: 4,
    minStanding: 110,
    minYears: 0.75,
    maxCrew: 2,
    unlockShipClass: 'corvette',
    summary: 'Officier de passerelle breveté autorisé à commander une Corvette éclaireuse et à être muté sur croiseur.',
  },
  {
    index: 3,
    title: 'Lieutenant junior',
    short: 'LTJ',
    pips: 2,
    salary: 900,
    minLevel: 6,
    minStanding: 200,
    minYears: 1.5,
    maxCrew: 3,
    unlockShipClass: 'corvette',
    summary: 'Officier de quart senior dirigeant les équipes d’exploration planétaire et les patrouilles frontalières.',
  },
  {
    index: 4,
    title: 'Lieutenant',
    short: 'LT',
    pips: 2,
    salary: 1250,
    minLevel: 8,
    minStanding: 310,
    minYears: 2.25,
    maxCrew: 3,
    unlockShipClass: 'frigate',
    summary: 'Chef de département habilité à mettre en service une Frégate d’exploration ou rejoindre un vaisseau amiral.',
  },
  {
    index: 5,
    title: 'Lieutenant-Commandant',
    short: 'LCMD',
    pips: 3,
    salary: 1680,
    minLevel: 11,
    minStanding: 450,
    minYears: 3.25,
    maxCrew: 4,
    unlockShipClass: 'frigate',
    summary: 'Officier en second autorisé à mener des expéditions profondes dans la Bordure Valkyrie.',
  },
  {
    index: 6,
    title: 'Commandant',
    short: 'CMD',
    pips: 3,
    salary: 2250,
    minLevel: 14,
    minStanding: 620,
    minYears: 4.5,
    maxCrew: 5,
    unlockShipClass: 'cruiser',
    summary: 'Commandant vétéran éligible à la construction de Croiseurs lourds et aux patrouilles lointaines.',
  },
  {
    index: 7,
    title: 'Capitaine',
    short: 'CAPT',
    pips: 4,
    salary: 3100,
    minLevel: 18,
    minStanding: 820,
    minYears: 6,
    maxCrew: 5,
    unlockShipClass: 'cruiser',
    summary: 'Maître d’un vaisseau capital investi d’une pleine autorité diplomatique et d’exploration.',
  },
  {
    index: 8,
    title: 'Contre-Amiral',
    short: 'CAM',
    pips: 2,
    isAdmiral: true,
    salary: 4200,
    minLevel: 22,
    minStanding: 1080,
    minYears: 7.5,
    maxCrew: 5,
    unlockShipClass: 'flagship',
    summary: 'Officier général autorisé à construire un Vaisseau amiral Souverain et à commissionner des escorteurs ailiers.',
  },
  {
    index: 9,
    title: 'Amiral de la Flotte',
    short: 'AMF',
    pips: 4,
    isAdmiral: true,
    salary: 5800,
    minLevel: 26,
    minStanding: 1400,
    minYears: 9.5,
    maxCrew: 5,
    unlockShipClass: 'flagship',
    summary: 'Commandant suprême des opérations spatiales profondes et des armadas frontalières.',
  },
];

export const SPECIES_OPTIONS: {
  id: SpeciesId;
  name: string;
  origin: string;
  bonusText: string;
  modifiers: Partial<OfficerStats>;
}[] = [
  {
    id: 'human',
    name: 'Humain',
    origin: 'Terra · Secteur Sol',
    bonusText: '+4 Commandement, +4 Diplomatie',
    modifiers: { command: 4, diplomacy: 4 },
  },
  {
    id: 'logicborn',
    name: 'Loginé Vulcari',
    origin: 'T’Kani Prime',
    bonusText: '+6 Science, +3 Ingénierie',
    modifiers: { science: 6, engineering: 3 },
  },
  {
    id: 'cryonian',
    name: 'Cryonien d’Andor',
    origin: 'Lune Boréale',
    bonusText: '+6 Tactique, +3 Commandement',
    modifiers: { tactics: 6, command: 3 },
  },
  {
    id: 'symbiont',
    name: 'Symbiote Trillia',
    origin: 'Confins de Kessia',
    bonusText: '+4 Diplomatie, +4 Science',
    modifiers: { diplomacy: 4, science: 4 },
  },
];

export const DIVISION_OPTIONS: {
  id: DivisionId;
  name: string;
  role: string;
  bonusText: string;
  modifiers: Partial<OfficerStats>;
  startingCredits: number;
}[] = [
  {
    id: 'command',
    name: 'Filière Commandement',
    role: 'Pilotage & Direction de flotte',
    bonusText: '+5 Commandement, +3 Diplomatie',
    modifiers: { command: 5, diplomacy: 3 },
    startingCredits: 950,
  },
  {
    id: 'tactical',
    name: 'Tactique & Sécurité',
    role: 'Armement & Défense terrain',
    bonusText: '+6 Tactique, +2 Commandement',
    modifiers: { tactics: 6, command: 2 },
    startingCredits: 900,
  },
  {
    id: 'science',
    name: 'Astrophysique & Relevés',
    role: 'Anomalies & Exo-biologie',
    bonusText: '+6 Science, +2 Diplomatie',
    modifiers: { science: 6, diplomacy: 2 },
    startingCredits: 900,
  },
  {
    id: 'engineering',
    name: 'Ingénierie navale',
    role: 'Cœurs Warp & Cale sèche',
    bonusText: '+6 Ingénierie, +2 Tactique',
    modifiers: { engineering: 6, tactics: 2 },
    startingCredits: 1100,
  },
];

export interface PerkDefinition {
  id: string;
  name: string;
  unlockLevel: number;
  summary: string;
}

export const OFFICER_PERKS: PerkDefinition[] = [
  {
    id: 'mission_ace',
    name: 'As des Missions',
    unlockLevel: 1,
    summary: 'Augmente les primes en crédits et les chances de réussite des missions spatiales et terrain (+2 % / niv.).',
  },
  {
    id: 'xp_savant',
    name: 'Prodige de l’Académie',
    unlockLevel: 1,
    summary: 'Accélère tous les gains d’XP d’officier et la charge d’Hyper-Élan (+1,5 % XP / niv.).',
  },
  {
    id: 'void_prospector',
    name: 'Prospecteur du Vide',
    unlockLevel: 2,
    summary: 'Booste le rendement de ressources au sol et dans l’espace en minage et missions (+2 % / niv.).',
  },
  {
    id: 'silver_tongue',
    name: 'Diplomate d’argent',
    unlockLevel: 3,
    summary: 'Améliore les tarifs marchands et les chances de succès diplomatiques (+1 % / niv.).',
  },
  {
    id: 'master_shipwright',
    name: 'Maître charpentier spatial',
    unlockLevel: 5,
    summary: 'Réduit le coût en crédits des vaisseaux, modules et réparations au chantier (+0,5 % / niv.).',
  },
  {
    id: 'phaser_overclock',
    name: 'Surcharge des phaseurs',
    unlockLevel: 7,
    summary: 'Renforce l’efficacité au combat spatial et les primes de récupération (+1,5 % / niv.).',
  },
  {
    id: 'warp_whisperer',
    name: 'Dompteur de distorsion',
    unlockLevel: 9,
    summary: 'Réduit la consommation de deutérium Warp et le coût énergétique des scans et opérations.',
  },
  {
    id: 'agrarian_visionary',
    name: 'Visionnaire agraire',
    unlockLevel: 11,
    summary: 'Augmente le rendement des récoltes planétaires et accélère la croissance coloniale (+2 % / niv.).',
  },
  {
    id: 'starbase_magnate',
    name: 'Magnat orbital',
    unlockLevel: 14,
    summary: 'Augmente les revenus d’amarrage, taxes commerciales et réparations de la base orbitale (+2 % / niv.).',
  },
  {
    id: 'fleet_tactician',
    name: 'Tacticien de flotte',
    unlockLevel: 18,
    summary: 'Amplifie l’appui tactique des escorteurs ailiers et leurs primes mensuelles de patrouille.',
  },
];

export interface ArtifactDefinition {
  id: string;
  name: string;
  origin: string;
  effectText: string;
}

export const PRECURSOR_ARTIFACTS: ArtifactDefinition[] = [
  {
    id: 'aegis_capacitor',
    name: 'Condensateur Égide',
    origin: 'Chambre de la Nébuleuse Azur',
    effectText: 'Restaure automatiquement +20 % de boucliers après chaque combat spatial.',
  },
  {
    id: 'chronos_sextant',
    name: 'Sextant de Chronos',
    origin: 'Anneau de Valkyrie',
    effectText: '+18 % d’XP gagnée lors de l’exploration spatiale et des anomalies.',
  },
  {
    id: 'quantum_harvester',
    name: 'Moissonneur quantique',
    origin: 'Flèche d’Obsidienne',
    effectText: '+2 ressources rares bonus à chaque opération minière ou mission terrain.',
  },
  {
    id: 'solaris_seed_core',
    name: 'Noyau germinal Solaris',
    origin: 'Arboretum antique',
    effectText: '+40 % de valeur de croissance des cultures planétaires et +8 Moral de colonie.',
  },
  {
    id: 'omega_transponder',
    name: 'Transpondeur Oméga',
    origin: 'Frontière Oméga',
    effectText: '+2 vaisseaux supplémentaires s’amarrent à votre base orbitale à chaque date stellaire.',
  },
  {
    id: 'singularity_lens',
    name: 'Lentille de singularité',
    origin: 'Cœur galactique',
    effectText: '+15 % de puissance de combat et +12 % de chances de victoire contre les boss dans tous les quadrants.',
  },
];

export interface ResourceDefinition {
  id: ResourceId;
  name: string;
  source: 'Ground' | 'Space';
  basePrice: number;
  unit: string;
  description: string;
}

export const RESOURCES: Record<ResourceId, ResourceDefinition> = {
  duranium: {
    id: 'duranium',
    name: 'Minerai de duranium',
    source: 'Ground',
    basePrice: 85,
    unit: 't',
    description: 'Alliage planétaire dense utilisé pour les coques, abris et structures coloniales.',
  },
  dilithium: {
    id: 'dilithium',
    name: 'Cristaux de dilithium',
    source: 'Ground',
    basePrice: 240,
    unit: 'ct',
    description: 'Régulateur cristallin indispensable aux cœurs Warp et aux réacteurs orbitaux avancés.',
  },
  biosamples: {
    id: 'biosamples',
    name: 'Bio-échantillons xéno',
    source: 'Ground',
    basePrice: 145,
    unit: 'u',
    description: 'Flore planétaire exotique et extraits agricoles prisés par les laboratoires et négociants.',
  },
  tritanium: {
    id: 'tritanium',
    name: 'Débris de tritanium',
    source: 'Space',
    basePrice: 110,
    unit: 't',
    description: 'Blindage spatial récupéré dans les ceintures d’astéroïdes et les épaves de combat.',
  },
  deuterium: {
    id: 'deuterium',
    name: 'Carburant deutérium',
    source: 'Space',
    basePrice: 55,
    unit: 'kL',
    description: 'Combustible de fusion collecté dans les nébuleuses. Alimente les sauts Warp et les bases.',
  },
  isolinear: {
    id: 'isolinear',
    name: 'Alliages isolinéaires',
    source: 'Space',
    basePrice: 195,
    unit: 'u',
    description: 'Matériau optique de précision pour les armes, capteurs et anneaux orbitaux.',
  },
};

export const RESOURCE_LIST: ResourceDefinition[] = Object.values(RESOURCES);

export interface CropDefinition {
  id: CropId;
  name: string;
  seedCost: number;
  growTurns: number;
  foodYield: number;
  creditValue: number;
  bioYield: number;
  description: string;
}

export const CROPS: Record<CropId, CropDefinition> = {
  terran_wheat: {
    id: 'terran_wheat',
    name: 'Blé terrien',
    seedCost: 70,
    growTurns: 1,
    foodYield: 26,
    creditValue: 180,
    bioYield: 0,
    description: 'Céréale de base à pousse rapide qui nourrit les colons à chaque date stellaire.',
  },
  starberry: {
    id: 'starberry',
    name: 'Vignes d’astro-baies',
    seedCost: 130,
    growTurns: 2,
    foodYield: 22,
    creditValue: 420,
    bioYield: 1,
    description: 'Baies lumineuses sucrées qui rehaussent le moral du village et sa valeur marchande.',
  },
  lumen_kelp: {
    id: 'lumen_kelp',
    name: 'Varech lumineux',
    seedCost: 180,
    growTurns: 2,
    foodYield: 16,
    creditValue: 360,
    bioYield: 3,
    description: 'Flore médicinale hydroponique produisant de précieux bio-échantillons xéno.',
  },
  nebula_spice: {
    id: 'nebula_spice',
    name: 'Épice nébulaire',
    seedCost: 290,
    growTurns: 3,
    foodYield: 10,
    creditValue: 960,
    bioYield: 2,
    description: 'Culture aromatique à forte marge recherchée par les convois marchands interstellaires.',
  },
  solar_orchid: {
    id: 'solar_orchid',
    name: 'Orchidées solaires',
    seedCost: 420,
    growTurns: 3,
    foodYield: 14,
    creditValue: 1420,
    bioYield: 4,
    description: 'Plantes de luxe rares qui élèvent le prestige colonial et les recettes d’exportation.',
  },
};

export const CROP_LIST: CropDefinition[] = Object.values(CROPS);

export interface ShipBlueprint {
  id: ShipClassId;
  name: string;
  role: string;
  minRankIndex: number;
  baseHull: number;
  baseShields: number;
  baseCargo: number;
  crewSlots: number;
  relicSlots: number;
  upkeep: number;
  buyCredits: number;
  buildFeeCredits: number;
  buildResources: Partial<Record<ResourceId, number>>;
  description: string;
}

export const SHIP_BLUEPRINTS: Record<ShipClassId, ShipBlueprint> = {
  shuttle: {
    id: 'shuttle',
    name: 'Navette Runabout',
    role: 'Utilitaire léger',
    minRankIndex: 0,
    baseHull: 100,
    baseShields: 60,
    baseCargo: 45,
    crewSlots: 1,
    relicSlots: 1,
    upkeep: 110,
    buyCredits: 2800,
    buildFeeCredits: 950,
    buildResources: { duranium: 8, tritanium: 6, deuterium: 6 },
    description: 'Votre premier appareil indépendant à distorsion — agile, abordable et prêt pour la frontière.',
  },
  corvette: {
    id: 'corvette',
    name: 'Corvette éclaireuse',
    role: 'Reconnaissance rapide',
    minRankIndex: 2,
    baseHull: 185,
    baseShields: 130,
    baseCargo: 85,
    crewSlots: 3,
    relicSlots: 2,
    upkeep: 280,
    buyCredits: 8200,
    buildFeeCredits: 3200,
    buildResources: { duranium: 18, tritanium: 16, dilithium: 6, isolinear: 6 },
    description: 'Patrouilleur à doubles nacelles conçu pour l’exploitation d’astéroïdes, les escarmouches et la Nébuleuse Azur.',
  },
  frigate: {
    id: 'frigate',
    name: 'Frégate d’exploration',
    role: 'Relevé spatial profond',
    minRankIndex: 4,
    baseHull: 310,
    baseShields: 230,
    baseCargo: 140,
    crewSlots: 4,
    relicSlots: 2,
    upkeep: 520,
    buyCredits: 19500,
    buildFeeCredits: 7800,
    buildResources: { duranium: 32, tritanium: 28, dilithium: 14, isolinear: 14, biosamples: 8 },
    description: 'Vaisseau scientifique et tactique longue portée équilibré pour les expéditions dans la Bordure Valkyrie.',
  },
  cruiser: {
    id: 'cruiser',
    name: 'Croiseur lourd',
    role: 'Vaisseau capital de ligne',
    minRankIndex: 6,
    baseHull: 500,
    baseShields: 390,
    baseCargo: 220,
    crewSlots: 5,
    relicSlots: 3,
    upkeep: 960,
    buyCredits: 46000,
    buildFeeCredits: 18500,
    buildResources: { duranium: 55, tritanium: 50, dilithium: 26, isolinear: 28, biosamples: 14 },
    description: 'Croiseur imposant capable d’encaisser les embuscades de l’Étendue d’Obsidienne et les sommets diplomatiques.',
  },
  flagship: {
    id: 'flagship',
    name: 'Vaisseau amiral Souverain',
    role: 'Cuirassé de flotte',
    minRankIndex: 8,
    baseHull: 820,
    baseShields: 660,
    baseCargo: 340,
    crewSlots: 5,
    relicSlots: 4,
    upkeep: 1650,
    buyCredits: 115000,
    buildFeeCredits: 44000,
    buildResources: { duranium: 95, tritanium: 90, dilithium: 48, isolinear: 50, biosamples: 24 },
    description: 'Vaisseau de commandement ultime conçu pour les amiraux défiant la Frontière Oméga et les Léviathans.',
  },
};

export const SHIP_BLUEPRINT_LIST: ShipBlueprint[] = Object.values(SHIP_BLUEPRINTS);

export interface ShipModuleDef {
  key: ShipModuleKey;
  name: string;
  summary: string;
  primaryResource: ResourceId;
  secondaryResource: ResourceId;
  baseBuyCredits: number;
  baseCraftCredits: number;
}

export const SHIP_MODULES: ShipModuleDef[] = [
  {
    key: 'hull',
    name: 'Blindage ablatif de coque',
    summary: '+25 % d’intégrité de coque maximale par niveau.',
    primaryResource: 'duranium',
    secondaryResource: 'tritanium',
    baseBuyCredits: 1100,
    baseCraftCredits: 420,
  },
  {
    key: 'warp',
    name: 'Cœur Warp au dilithium',
    summary: 'Débloque les quadrants galactiques profonds et améliore l’esquive.',
    primaryResource: 'dilithium',
    secondaryResource: 'deuterium',
    baseBuyCredits: 1650,
    baseCraftCredits: 620,
  },
  {
    key: 'weapons',
    name: 'Batterie phaseurs & torpilles',
    summary: 'Augmente directement les chances de victoire en combat spatial et les dégâts contre les boss.',
    primaryResource: 'tritanium',
    secondaryResource: 'isolinear',
    baseBuyCredits: 1450,
    baseCraftCredits: 550,
  },
  {
    key: 'shields',
    name: 'Grille de boucliers déflecteurs',
    summary: '+28 % de boucliers maximum par niveau et réduit les dégâts sur la coque.',
    primaryResource: 'isolinear',
    secondaryResource: 'dilithium',
    baseBuyCredits: 1400,
    baseCraftCredits: 520,
  },
  {
    key: 'sensors',
    name: 'Suite de capteurs longue portée',
    summary: 'Améliore la découverte d’anomalies, les récupérations et le renseignement terrain.',
    primaryResource: 'isolinear',
    secondaryResource: 'biosamples',
    baseBuyCredits: 1150,
    baseCraftCredits: 440,
  },
  {
    key: 'cargo',
    name: 'Soute cargo agrandie',
    summary: '+35 de capacité cargo par niveau pour de plus grosses cargaisons minières et commerciales.',
    primaryResource: 'duranium',
    secondaryResource: 'tritanium',
    baseBuyCredits: 950,
    baseCraftCredits: 360,
  },
];

export const SETTLEMENT_TIERS = [
  { index: 0, name: 'Camp d’atterrissage', minPop: 0, minBuildings: 1, maxFarms: 3 },
  { index: 1, name: 'Avant-poste frontalier', minPop: 5, minBuildings: 4, maxFarms: 5 },
  { index: 2, name: 'Village agricole', minPop: 10, minBuildings: 8, maxFarms: 7 },
  { index: 3, name: 'Colonie prospère', minPop: 18, minBuildings: 13, maxFarms: 9 },
  { index: 4, name: 'Capitale planétaire', minPop: 28, minBuildings: 19, maxFarms: 12 },
];

export interface ColonyBuildingDef {
  id: ColonyBuildingId;
  name: string;
  maxLevel: number;
  baseCredits: number;
  baseDuranium: number;
  baseTritanium: number;
  summary: string;
}

export const COLONY_BUILDINGS: Record<ColonyBuildingId, ColonyBuildingDef> = {
  shelter: {
    id: 'shelter',
    name: 'Abri de commandement & réacteur',
    maxLevel: 5,
    baseCredits: 600,
    baseDuranium: 5,
    baseTritanium: 2,
    summary: 'Habitat central et réseau solaire. Augmente le logement de base (+3/niv) et la résilience météo.',
  },
  cottage: {
    id: 'cottage',
    name: 'Pavillons d’habitat',
    maxLevel: 8,
    baseCredits: 750,
    baseDuranium: 6,
    baseTritanium: 2,
    summary: 'Maisons géodésiques confortables ajoutant +4 logements de colons par niveau.',
  },
  farm_hub: {
    id: 'farm_hub',
    name: 'Grenier hydroponique',
    maxLevel: 5,
    baseCredits: 900,
    baseDuranium: 6,
    baseTritanium: 4,
    summary: 'Étend les parcelles agricoles actives (+1 parcelle/niv) et augmente la production de +15 %/niv.',
  },
  extractor: {
    id: 'extractor',
    name: 'Extracteur de minerai de surface',
    maxLevel: 5,
    baseCredits: 1150,
    baseDuranium: 8,
    baseTritanium: 6,
    summary: 'Extrait automatiquement du duranium et des cristaux de dilithium à chaque date stellaire.',
  },
  cantina: {
    id: 'cantina',
    name: 'Cantina & Marché du village',
    maxLevel: 5,
    baseCredits: 1050,
    baseDuranium: 7,
    baseTritanium: 4,
    summary: 'Augmente le moral colonial (+6/niv) et génère des taxes locales passives.',
  },
  research_dome: {
    id: 'research_dome',
    name: 'Dôme de recherche exo-botanique',
    maxLevel: 5,
    baseCredits: 1450,
    baseDuranium: 8,
    baseTritanium: 7,
    summary: 'Produit des bio-échantillons xéno et octroie de l’XP d’officier bonus à chaque tour.',
  },
  defense_turret: {
    id: 'defense_turret',
    name: 'Tourelles boucliers planétaires',
    maxLevel: 5,
    baseCredits: 1300,
    baseDuranium: 9,
    baseTritanium: 8,
    summary: 'Renforce la sécurité coloniale (+16/niv), protégeant les colons des pillards.',
  },
};

export const COLONY_BUILDING_LIST: ColonyBuildingDef[] = Object.values(COLONY_BUILDINGS);

export interface StarbaseModuleDef {
  id: StarbaseModuleId;
  name: string;
  maxLevel: number;
  baseCredits: number;
  baseDuranium: number;
  baseTritanium: number;
  baseIsolinear: number;
  summary: string;
}

export const STARBASE_MODULES: Record<StarbaseModuleId, StarbaseModuleDef> = {
  docking_ring: {
    id: 'docking_ring',
    name: 'Anneau d’amarrage',
    maxLevel: 5,
    baseCredits: 2200,
    baseDuranium: 12,
    baseTritanium: 14,
    baseIsolinear: 4,
    summary: 'Augmente le nombre maximal de vaisseaux amarrés par tour (+2 vaisseaux/niv) et les frais de quai.',
  },
  repair_yard: {
    id: 'repair_yard',
    name: 'Chantier de réparation & ravitaillement',
    maxLevel: 5,
    baseCredits: 2600,
    baseDuranium: 14,
    baseTritanium: 16,
    baseIsolinear: 6,
    summary: 'Attire des vaisseaux endommagés aux réparations lucratives et rend vos propres réparations gratuites.',
  },
  customs_exchange: {
    id: 'customs_exchange',
    name: 'Douanes & Bourse commerciale',
    maxLevel: 5,
    baseCredits: 2400,
    baseDuranium: 10,
    baseTritanium: 12,
    baseIsolinear: 8,
    summary: 'Multiplie les taxes douanières perçues sur les cargos de passage (+35 %/niv).',
  },
  orbital_shipyard: {
    id: 'orbital_shipyard',
    name: 'Chantier naval orbital privé',
    maxLevel: 5,
    baseCredits: 3200,
    baseDuranium: 16,
    baseTritanium: 18,
    baseIsolinear: 10,
    summary: 'Réduit les coûts de construction de vaisseaux et modules (-6 %/niv) et rehausse le prestige.',
  },
  sensor_spire: {
    id: 'sensor_spire',
    name: 'Flèche de capteurs longue portée',
    maxLevel: 5,
    baseCredits: 2100,
    baseDuranium: 8,
    baseTritanium: 12,
    baseIsolinear: 10,
    summary: 'Révèle automatiquement 1 système inexploré par tour et attire les vaisseaux d’exploration.',
  },
  defense_grid: {
    id: 'defense_grid',
    name: 'Grille de défense orbitale',
    maxLevel: 5,
    baseCredits: 2500,
    baseDuranium: 14,
    baseTritanium: 16,
    baseIsolinear: 8,
    summary: 'Protège les voies d’amarrage (+15 Sécurité/niv) et améliore la réputation de la station.',
  },
};

export const STARBASE_MODULE_LIST: StarbaseModuleDef[] = Object.values(STARBASE_MODULES);

export interface QuadrantDef {
  id: QuadrantId;
  name: string;
  minWarpTier: number;
  minRankIndex: number;
  dangerLabel: string;
  rewardMultiplier: number;
  description: string;
}

export const QUADRANTS: QuadrantDef[] = [
  {
    id: 'sol_core',
    name: 'Cœur de Sol & Frontière',
    minWarpTier: 1,
    minRankIndex: 0,
    dangerLabel: 'Risque faible',
    rewardMultiplier: 1.0,
    description: 'Espace fédéral sécurisé doté de pôles marchands, mondes habitables et ceintures minières.',
  },
  {
    id: 'azure_nebula',
    name: 'Nébuleuse Azur',
    minWarpTier: 1,
    minRankIndex: 1,
    dangerLabel: 'Modéré',
    rewardMultiplier: 1.45,
    description: 'Nuages de gaz lumineux riches en deutérium, signaux d’épaves et corsaires opportunistes.',
  },
  {
    id: 'valkyrie_rim',
    name: 'Bordure Valkyrie',
    minWarpTier: 2,
    minRankIndex: 3,
    dangerLabel: 'Élevé',
    rewardMultiplier: 2.0,
    description: 'Mondes extraterrestres inexplorés, colonies fertiles de classe M et anneaux orbitaux antiques.',
  },
  {
    id: 'obsidian_expanse',
    name: 'Étendue d’Obsidienne',
    minWarpTier: 3,
    minRankIndex: 5,
    dangerLabel: 'Haut risque',
    rewardMultiplier: 2.85,
    description: 'Bastions de pillards hostiles, filons riches en dilithium et artefacts Précurseurs.',
  },
  {
    id: 'omega_frontier',
    name: 'Frontière Oméga',
    minWarpTier: 4,
    minRankIndex: 7,
    dangerLabel: 'Extrême',
    rewardMultiplier: 4.1,
    description: 'Les confins ultimes de l’espace cartographié — domaine des cuirassés Léviathans et merveilles galactiques.',
  },
];

export const INITIAL_STAR_NODES: StarNode[] = [
  // SOL CORE
  {
    id: 'sol_sb1',
    quadrantId: 'sol_core',
    name: 'Base stellaire Alpha-01',
    type: 'starbase',
    x: 18,
    y: 52,
    fogState: 'explored',
    danger: 1,
    fuelCost: 1,
    description: 'Quai commercial fédéral principal, registre de cale sèche et hall de recrutement de la flotte.',
    cooldownTurns: 0,
  },
  {
    id: 'sol_verdant',
    quadrantId: 'sol_core',
    name: 'Nouvel Éden IV',
    type: 'planet',
    x: 42,
    y: 28,
    fogState: 'scanned',
    danger: 1,
    fuelCost: 1,
    description: 'Monde tempéré de classe M aux vallées fertiles idéal pour fonder un premier village agricole.',
    planet: { biome: 'verdant', fertility: 92, minerals: 68, atmosphere: 'Oxygène respirable', claimed: false },
    cooldownTurns: 0,
  },
  {
    id: 'sol_belt',
    quadrantId: 'sol_core',
    name: 'Dérive d’astéroïdes Kepler',
    type: 'mining',
    x: 54,
    y: 70,
    fogState: 'scanned',
    danger: 1,
    fuelCost: 1,
    description: 'Champ de débris métalliques denses regorgeant de coques en tritanium et de glace de deutérium.',
    cooldownTurns: 0,
  },
  {
    id: 'sol_raider',
    quadrantId: 'sol_core',
    name: 'Balise Cendre',
    type: 'hostile',
    x: 75,
    y: 36,
    fogState: 'uncharted',
    danger: 1,
    fuelCost: 2,
    description: 'Esquifs contrebandiers pillant les courriers de ravitaillement le long de la voie commerciale de Sol.',
    cooldownTurns: 0,
  },
  {
    id: 'sol_anom',
    quadrantId: 'sol_core',
    name: 'Sonde silencieuse 77',
    type: 'anomaly',
    x: 84,
    y: 72,
    fogState: 'uncharted',
    danger: 1,
    fuelCost: 2,
    description: 'Ancienne sonde spatiale centenaire diffusant en boucle une télémétrie chiffrée.',
    cooldownTurns: 0,
  },

  // AZURE NEBULA
  {
    id: 'az_sb',
    quadrantId: 'azure_nebula',
    name: 'Avant-poste Flèche-des-Nuages',
    type: 'starbase',
    x: 16,
    y: 34,
    fogState: 'scanned',
    danger: 2,
    fuelCost: 2,
    description: 'Station frontalière de récolte de gaz prisée des marchands indépendants et courtiers miniers.',
    cooldownTurns: 0,
  },
  {
    id: 'az_mining',
    quadrantId: 'azure_nebula',
    name: 'Nuage ionique de Cobalt',
    type: 'mining',
    x: 38,
    y: 66,
    fogState: 'uncharted',
    danger: 2,
    fuelCost: 2,
    description: 'Poche nébulaire turbulente saturée de deutérium pur et de poussière isolinéaire rare.',
    cooldownTurns: 0,
  },
  {
    id: 'az_planet',
    quadrantId: 'azure_nebula',
    name: 'Atoll de Pélagia',
    type: 'planet',
    x: 52,
    y: 26,
    fogState: 'uncharted',
    danger: 2,
    fuelCost: 2,
    description: 'Monde d’archipels regorgeant de forêts de varech lumineux et de lagons côtiers chauds.',
    planet: { biome: 'oceanic', fertility: 88, minerals: 74, atmosphere: 'Marine humide', claimed: false },
    cooldownTurns: 0,
  },
  {
    id: 'az_hostile',
    quadrantId: 'azure_nebula',
    name: 'Couloir d’embuscade corsaire',
    type: 'hostile',
    x: 72,
    y: 56,
    fogState: 'uncharted',
    danger: 2,
    fuelCost: 2,
    description: 'Escadrille de corsaires nébulaires dissimulant des cargaisons volées sous un voile de brouillage.',
    cooldownTurns: 0,
  },
  {
    id: 'az_anom',
    quadrantId: 'azure_nebula',
    name: 'Frégate fantôme à la dérive',
    type: 'anomaly',
    x: 86,
    y: 28,
    fogState: 'uncharted',
    danger: 2,
    fuelCost: 3,
    description: 'Vaisseau privé d’énergie émettant un signal de détresse au cœur d’un halo ionisé.',
    cooldownTurns: 0,
  },

  // VALKYRIE RIM
  {
    id: 'val_sb',
    quadrantId: 'valkyrie_rim',
    name: 'Port franc de Valkyrie',
    type: 'starbase',
    x: 15,
    y: 62,
    fogState: 'scanned',
    danger: 3,
    fuelCost: 3,
    description: 'Carrefour orbital indépendant où troquent exo-botanistes et ferrailleurs.',
    cooldownTurns: 0,
  },
  {
    id: 'val_planet',
    quadrantId: 'valkyrie_rim',
    name: 'Aurelia Prime',
    type: 'planet',
    x: 38,
    y: 30,
    fogState: 'uncharted',
    danger: 3,
    fuelCost: 3,
    description: 'Monde aux canyons de cristal doré doté de riches veines de dilithium et de vallées fertiles.',
    planet: { biome: 'crystal', fertility: 82, minerals: 94, atmosphere: 'Azote-oxygène vif', claimed: false },
    cooldownTurns: 0,
  },
  {
    id: 'val_mining',
    quadrantId: 'valkyrie_rim',
    name: 'Ceinture de la Lune brisée',
    type: 'mining',
    x: 56,
    y: 76,
    fogState: 'uncharted',
    danger: 3,
    fuelCost: 3,
    description: 'Croûte planétaire fracturée exposant de denses filons de duranium et de cristaux isolinéaires.',
    cooldownTurns: 0,
  },
  {
    id: 'val_hostile',
    quadrantId: 'valkyrie_rim',
    name: 'Frontière de la horde Krell',
    type: 'hostile',
    x: 70,
    y: 44,
    fogState: 'uncharted',
    danger: 3,
    fuelCost: 3,
    description: 'Escadron de croiseurs territoriaux exigeant un péage aux vaisseaux scientifiques de passage.',
    cooldownTurns: 0,
  },
  {
    id: 'val_anom',
    quadrantId: 'valkyrie_rim',
    name: 'Anneau relais Précurseur',
    type: 'anomaly',
    x: 86,
    y: 26,
    fogState: 'uncharted',
    danger: 3,
    fuelCost: 4,
    description: 'Anneau orbital colossal vibrant d’une télémétrie hyperspatiale en veille.',
    cooldownTurns: 0,
  },

  // OBSIDIAN EXPANSE
  {
    id: 'obs_planet',
    quadrantId: 'obsidian_expanse',
    name: 'Caldeira de Pyros',
    type: 'planet',
    x: 24,
    y: 48,
    fogState: 'uncharted',
    danger: 4,
    fuelCost: 4,
    description: 'Monde de crêtes géothermiques saturé de dilithium pur et de vallées-serres.',
    planet: { biome: 'volcanic', fertility: 66, minerals: 100, atmosphere: 'Thermique dense', claimed: false },
    cooldownTurns: 0,
  },
  {
    id: 'obs_mining',
    quadrantId: 'obsidian_expanse',
    name: 'Cimetière des Croiseurs',
    type: 'mining',
    x: 46,
    y: 24,
    fogState: 'uncharted',
    danger: 4,
    fuelCost: 4,
    description: 'Ancien champ de bataille jonché de cloisons en tritanium intactes et de bobines Warp.',
    cooldownTurns: 0,
  },
  {
    id: 'obs_hostile',
    quadrantId: 'obsidian_expanse',
    name: 'Patrouille de l’Armada d’Obsidienne',
    type: 'hostile',
    x: 60,
    y: 68,
    fogState: 'uncharted',
    danger: 4,
    fuelCost: 4,
    description: 'Navires de guerre lourds du Syndicat gardant des caches de contrebande.',
    cooldownTurns: 0,
  },
  {
    id: 'obs_anom',
    quadrantId: 'obsidian_expanse',
    name: 'Monolithe quantique',
    type: 'anomaly',
    x: 82,
    y: 34,
    fogState: 'uncharted',
    danger: 4,
    fuelCost: 5,
    description: 'Chambre cristalline à décalage de phase reliée à des archives Précurseurs oubliées.',
    cooldownTurns: 0,
  },
  {
    id: 'obs_boss',
    quadrantId: 'obsidian_expanse',
    name: 'Bastion du Corsaire-Effroi',
    type: 'boss',
    x: 86,
    y: 74,
    fogState: 'uncharted',
    danger: 5,
    fuelCost: 5,
    description: 'Croiseur de bataille fortifié du Syndicat dominant les routes commerciales de l’Étendue.',
    cooldownTurns: 0,
  },

  // OMEGA FRONTIER
  {
    id: 'omg_planet',
    quadrantId: 'omega_frontier',
    name: 'Bastion de Givre Hypérion',
    type: 'planet',
    x: 20,
    y: 36,
    fogState: 'uncharted',
    danger: 5,
    fuelCost: 5,
    description: 'Monde sanctuaire glaciaire abritant des jardins géothermiques souterrains et des flèches de cristal.',
    planet: { biome: 'frost', fertility: 76, minerals: 98, atmosphere: 'Sub-zéro ténue', claimed: false },
    cooldownTurns: 0,
  },
  {
    id: 'omg_mining',
    quadrantId: 'omega_frontier',
    name: 'Halo d’accrétion de singularité',
    type: 'mining',
    x: 44,
    y: 70,
    fogState: 'uncharted',
    danger: 5,
    fuelCost: 5,
    description: 'Anneau minéral à rendement extrême en orbite autour d’une étoile à neutrons calme.',
    cooldownTurns: 0,
  },
  {
    id: 'omg_anom',
    quadrantId: 'omega_frontier',
    name: 'L’Archive Précurseur',
    type: 'anomaly',
    x: 66,
    y: 28,
    fogState: 'uncharted',
    danger: 5,
    fuelCost: 6,
    description: 'Bibliothèque vivante d’une civilisation galactique disparue attendant un Amiral digne.',
    cooldownTurns: 0,
  },
  {
    id: 'omg_boss',
    quadrantId: 'omega_frontier',
    name: 'Léviathan Oméga',
    type: 'boss',
    x: 85,
    y: 56,
    fogState: 'uncharted',
    danger: 5,
    fuelCost: 6,
    description: 'Cuirassé autonome suprême gardant le cœur de l’espace inexploré.',
    cooldownTurns: 0,
  },
];

export const STATION_LABELS: Record<BridgeStation, string> = {
  first_officer: 'Officier en second',
  tactical: 'Officier tactique',
  engineering: 'Ingénieur en chef',
  science: 'Officier scientifique',
  medical: 'Médecin-chef',
};

export const COLONIST_ROLE_LABELS: Record<ColonistRole, string> = {
  farmer: 'Exo-fermier',
  miner: 'Mineur de minerai',
  builder: 'Bâtisseur d’habitat',
  trader: 'Négociant de port',
  scientist: 'Exo-botaniste',
  medic: 'Médecin colonial',
};

export const CHIEF_ARCHETYPES: Record<
  ChiefArchetype,
  { title: string; traitLabel: string; summary: string }
> = {
  agrarian: {
    title: 'Intendant agraire',
    traitLabel: '+25 % rendement fermes & vivres',
    summary: 'Privilégie les récoltes abondantes, une irrigation saine et une croissance démographique régulière.',
  },
  foreman: {
    title: 'Maître contremaître',
    traitLabel: '-20 % coûts de construction autonome',
    summary: 'Optimise la trésorerie communautaire lors de l’amélioration autonome des pavillons et extracteurs.',
  },
  merchant: {
    title: 'Gouverneur marchand',
    traitLabel: '+25 % trafic & taxes de base orbitale',
    summary: 'Négocie des routes commerciales pour attirer plus de vaisseaux amarrés et augmenter les douanes.',
  },
  warden: {
    title: 'Gardien de fer',
    traitLabel: '+35 % défense coloniale & orbitale',
    summary: 'Tient les pirates à distance, supprime la contrebande et sécurise les navires à quai.',
  },
  maverick: {
    title: 'Franc-tireur ambitieux',
    traitLabel: '+18 % tous rendements · Propositions audacieuses',
    summary: 'Accélère l’expansion et les accords lucratifs — nécessitant parfois votre supervision exécutive.',
  },
};

export const CHIEF_DIRECTIVES: { id: ChiefDirective; label: string; summary: string }[] = [
  { id: 'balanced', label: 'Croissance équilibrée', summary: 'Équilibre logements, agriculture, extraction et défenses.' },
  { id: 'farming', label: 'Agriculture & vivres', summary: 'Sème automatiquement les parcelles libres et priorise greniers et vivres.' },
  { id: 'expansion', label: 'Auto-expansion du village', summary: 'Investit activement la trésorerie dans les pavillons et infrastructures.' },
  { id: 'treasury', label: 'Maximiser la trésorerie', summary: 'Préserve les crédits communs et stimule les revenus marchands et de la cantina.' },
  { id: 'defense', label: 'Fortifier & sécuriser', summary: 'Investit la trésorerie dans les tourelles boucliers et la sûreté orbitale.' },
];

export const TAX_POLICIES: {
  id: 'free_port' | 'standard' | 'high_tariff';
  label: string;
  ratePct: number;
  trafficMult: number;
  repDelta: number;
  summary: string;
}[] = [
  {
    id: 'free_port',
    label: 'Port franc (6 %)',
    ratePct: 6,
    trafficMult: 1.35,
    repDelta: 2,
    summary: 'Attire un fort trafic maritime et élève la réputation de la base à chaque date stellaire.',
  },
  {
    id: 'standard',
    label: 'Standard (14 %)',
    ratePct: 14,
    trafficMult: 1.0,
    repDelta: 1,
    summary: 'Droits de douane fédéraux équitables équilibrant visites régulières et solides recettes.',
  },
  {
    id: 'high_tariff',
    label: 'Tarif élevé (24 %)',
    ratePct: 24,
    trafficMult: 0.72,
    repDelta: -2,
    summary: 'Maximise la taxe par vaisseau amarré, mais réduit la fréquentation et refroidit la réputation.',
  },
];

export const REPAIR_POLICIES: {
  id: 'subsidized' | 'market' | 'premium';
  label: string;
  feeMult: number;
  demandMult: number;
  repDelta: number;
  summary: string;
}[] = [
  {
    id: 'subsidized',
    label: 'Subventionné',
    feeMult: 0.75,
    demandMult: 1.3,
    repDelta: 2,
    summary: 'Attire davantage de croiseurs avariés pour gagner en bienveillance et en réputation.',
  },
  {
    id: 'market',
    label: 'Tarif du marché',
    feeMult: 1.0,
    demandMult: 1.0,
    repDelta: 0,
    summary: 'Facturation commerciale fiable pour les réparations et le ravitaillement en deutérium.',
  },
  {
    id: 'premium',
    label: 'Majoration d’urgence',
    feeMult: 1.45,
    demandMult: 0.8,
    repDelta: -1,
    summary: 'Soudure de coque d’urgence à forte marge pour les capitaines en détresse.',
  },
];

const FIRST_NAMES = [
  'T’Val', 'Rylan', 'Sora', 'Kaelen', 'Mira', 'Daxen', 'Oren', 'Vex', 'Elena', 'Marcus',
  'Nadia', 'Thane', 'Liora', 'Cyrus', 'Zara', 'Joran', 'Tessa', 'Kieran', 'Sable', 'Hector',
  'Amina', 'Soren', 'Kira', 'Bram', 'Yuki', 'Devin', 'Celine', 'Garrick',
];

const LAST_NAMES = [
  'Voss', 'Chen', 'T’Var', 'Korr', 'Mercer', 'Reyes', 'Sato', 'Kovacs', 'Alvarez', 'Thorne',
  'Vance', 'Nouri', 'Solis', 'Keller', 'Sterling', 'Okafor', 'Drax', 'Morrow', 'Belen', 'Serrano',
];

const SPECIES_POOL = ['Humain', 'Vulcari', 'Cryonien', 'Trillia', 'Bajori', 'Dénobulien'];
const CREW_TRAITS = ['Sang-froid sous le feu', 'Prodige du Warp', 'Tact diplomatique', 'Médecin de terrain', 'Débrouillard', 'Œil de lynx'];
const COLONIST_ORIGINS = ['Base Alpha-01', 'Passager de cargo', 'Pionnier frontalier', 'Colon secouru', 'Agronome d’académie'];

let fallbackIdSeq = 0;

export function randomId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  fallbackIdSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${fallbackIdSeq.toString(36)}`;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generatePersonName(): string {
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
}

export function generateCrewCandidates(rankIndex: number, count = 4): BridgeCrewMember[] {
  const stations: BridgeStation[] = ['first_officer', 'tactical', 'engineering', 'science', 'medical'];
  return Array.from({ length: count }).map((_, idx) => {
    const station = stations[(idx + Math.floor(Math.random() * stations.length)) % stations.length];
    const level = Math.max(1, Math.min(10, 1 + Math.floor(rankIndex * 0.65) + Math.floor(Math.random() * 2)));
    const skill = Math.min(95, 28 + level * 7 + Math.floor(Math.random() * 14));
    return {
      id: randomId('crew'),
      name: generatePersonName(),
      species: pickRandom(SPECIES_POOL),
      station,
      level,
      skill,
      morale: 72 + Math.floor(Math.random() * 20),
      loyalty: 62 + Math.floor(Math.random() * 22),
      salary: 140 + level * 65,
      trait: pickRandom(CREW_TRAITS),
      injuredTurns: 0,
    };
  });
}

export function generateColonistCandidates(count = 4): Colonist[] {
  const roles: ColonistRole[] = ['farmer', 'miner', 'builder', 'trader', 'scientist', 'medic'];
  return Array.from({ length: count }).map((_, idx) => ({
    id: randomId('col'),
    name: generatePersonName(),
    role: roles[(idx + Math.floor(Math.random() * roles.length)) % roles.length],
    skill: 2 + Math.floor(Math.random() * 5),
    happiness: 70 + Math.floor(Math.random() * 20),
    origin: pickRandom(COLONIST_ORIGINS),
  }));
}

export function generateChiefCandidates(count = 3): ColonyChief[] {
  const archetypes: ChiefArchetype[] = ['agrarian', 'foreman', 'merchant', 'warden', 'maverick'];
  const shuffled = shuffleArray(archetypes).slice(0, count);
  return shuffled.map((archetype) => {
    const def = CHIEF_ARCHETYPES[archetype];
    const skill = 4 + Math.floor(Math.random() * 5);
    return {
      id: randomId('chief'),
      name: generatePersonName(),
      archetype,
      traitLabel: def.traitLabel,
      skill,
      loyalty: 75 + Math.floor(Math.random() * 18),
      salary: 180 + skill * 35,
      directive: archetype === 'agrarian' ? 'farming' : archetype === 'merchant' ? 'treasury' : archetype === 'warden' ? 'defense' : 'balanced',
    };
  });
}

export const NPC_SHIP_PREFIXES = ['SS', 'MSV', 'VNG', 'CSV', 'FTV', 'ISV'];
export const NPC_SHIP_NAMES = [
  'Aurore', 'Venture', 'Méridien', 'Halcyon', 'Faucon', 'Vanguard', 'Solstice', 'Nomade',
  'Cygnus', 'Boréalis', 'Zéphyr', 'Corsaire', 'Horizon', 'Odyssée', 'Valkyrie', 'Errant',
];
export const NPC_SHIP_TYPES = [
  'Cargo vraquier', 'Courrier fédéral', 'Barge minière', 'Yacht frontalier', 'Canonnière mercenaire', 'Cotre scientifique',
];

export const LEGACY_BONUSES = [
  { id: 'legacy_credits', name: 'Dotation d’Amiral', summary: 'Démarrez vos nouvelles carrières avec +1 800 crédits et +4 duranium.' },
  { id: 'legacy_xp', name: 'Honneurs de l’Académie', summary: 'Démarrez vos nouvelles carrières avec +4 dans toutes les compétences d’officier.' },
  { id: 'legacy_pioneer', name: 'Charte de pionnier', summary: 'Fonder une colonie coûte 0 crédit et démarre avec des graines supplémentaires.' },
] as const;

export const BIOME_LABELS: Record<PlanetBiome, { name: string; highlight: string }> = {
  verdant: { name: 'Verdoyant classe M', highlight: 'Fertilité agricole maximale et pluies douces' },
  oceanic: { name: 'Atoll océanique', highlight: 'Varech hydroponique riche et minéraux équilibrés' },
  crystal: { name: 'Canyon cristallin', highlight: 'Veines abondantes de dilithium et ciel dégagé' },
  volcanic: { name: 'Crête volcanique', highlight: 'Densité minérale maximale et énergie géothermique' },
  frost: { name: 'Vallée glaciaire', highlight: 'Pureté minérale souterraine et position spatiale stratégique' },
};

export const INITIAL_FLEET_VESSELS: FleetVessel[] = [
  {
    id: 'uss_pathfinder',
    name: 'Vanguard Éclaireur',
    shipClass: 'Frégate de relevé',
    captainName: 'Capt. Oren Reyes',
    missionRole: 'Frontière de Sol & Relevé exo-planétaire',
    minRankIndex: 0,
    bonusText: '+20 % XP terrain · Patrouille Sol et bordure Azur',
    currentQuadrant: 'sol_core',
    currentNodeId: 'sol_verdant',
    routeNodeIds: ['sol_verdant', 'sol_belt', 'sol_raider', 'sol_anom', 'sol_sb1', 'az_sb', 'az_planet'],
    routeIndex: 0,
    crewSize: 84,
    lastActivity: 'En orbite autour de Nouvel Éden IV pour des relevés atmosphériques.',
  },
  {
    id: 'uss_endeavour',
    name: 'Vanguard Endeavour',
    shipClass: 'Vaisseau scientifique nébulaire',
    captainName: 'Capt. T’Rina Vael',
    missionRole: 'Anomalies nébulaires & Bio-relevés',
    minRankIndex: 0,
    bonusText: '+25 % XP Science & Anomalies · Explore la Nébuleuse Azur',
    currentQuadrant: 'azure_nebula',
    currentNodeId: 'az_mining',
    routeNodeIds: ['az_mining', 'az_planet', 'az_anom', 'az_sb', 'val_sb', 'val_planet'],
    routeIndex: 0,
    crewSize: 112,
    lastActivity: 'Analyse le Nuage ionique de Cobalt à la recherche de particules quantiques.',
  },
  {
    id: 'uss_valiant',
    name: 'Vanguard Vaillant',
    shipClass: 'Escorteur tactique',
    captainName: 'Capt. Marcus Korr',
    missionRole: 'Interdiction de pillards & Patrouille',
    minRankIndex: 1,
    bonusText: '+25 % Récupération de combat & Tactique · Traque les corsaires',
    currentQuadrant: 'azure_nebula',
    currentNodeId: 'az_hostile',
    routeNodeIds: ['az_hostile', 'sol_raider', 'val_hostile', 'obs_hostile', 'az_sb'],
    routeIndex: 0,
    crewSize: 96,
    lastActivity: 'Ratisse le Couloir d’embuscade corsaire en alerte tactique.',
  },
  {
    id: 'uss_meridian',
    name: 'Vanguard Méridien',
    shipClass: 'Croiseur d’exploration',
    captainName: 'Capt. Liora Solis',
    missionRole: 'Premier contact en Bordure Valkyrie',
    minRankIndex: 2,
    bonusText: '+30 % Prestige & Diplomatie · Cartographie la Bordure Valkyrie',
    currentQuadrant: 'valkyrie_rim',
    currentNodeId: 'val_planet',
    routeNodeIds: ['val_planet', 'val_anom', 'val_mining', 'val_sb', 'obs_planet'],
    routeIndex: 0,
    crewSize: 240,
    lastActivity: 'Cartographie les canyons cristallins au-dessus d’Aurelia Prime.',
  },
  {
    id: 'uss_sovereign_dawn',
    name: 'Vanguard Aube Souveraine',
    shipClass: 'Vaisseau amiral d’espace profond',
    captainName: 'Adm. Zara Thorne',
    missionRole: 'Expédition Obsidienne & Frontière Oméga',
    minRankIndex: 4,
    bonusText: '+40 % Solde profonde & Minerais rares · Armada frontalière',
    currentQuadrant: 'obsidian_expanse',
    currentNodeId: 'obs_anom',
    routeNodeIds: ['obs_anom', 'obs_mining', 'obs_boss', 'omg_planet', 'omg_anom', 'omg_boss'],
    routeIndex: 0,
    crewSize: 650,
    lastActivity: 'Analyse les relevés du Monolithe quantique dans l’Étendue d’Obsidienne.',
  },
];

export const INITIAL_FACTIONS: FactionStanding[] = [
  {
    id: 'federation',
    name: 'Conseil de la Fédération unie',
    ethos: 'Diplomatie, exploration spatiale profonde et sécurité collective',
    perkSummary: 'Pacte : +10 % solde de flotte · Alliance : +20 % solde & +15 % XP de mission',
    reputation: 35,
    treaty: 'none',
    lastNote: 'L’Amirauté fédérale a salué votre réussite à l’académie.',
  },
  {
    id: 'merchant_guild',
    name: 'Guilde marchande Aurique',
    ethos: 'Ports francs, convois de fret et arbitrage de ressources',
    perkSummary: 'Pacte : +18 % trafic orbital · Alliance : +32 % trafic orbital & -8 % achats marché',
    reputation: 15,
    treaty: 'none',
    lastNote: 'Les courtiers de la Guilde surveillent les ports frontaliers pour de nouveaux partenaires.',
  },
  {
    id: 'valkyr_clans',
    name: 'Clans guerriers Valkyr',
    ethos: 'Honneur martial, épreuves de flotte et défense des secteurs',
    perkSummary: 'Pacte : +10 % puissance combat · Alliance : +20 % puissance combat & renforts de crise',
    reputation: -5,
    treaty: 'none',
    lastNote: 'Les seigneurs de guerre du Clan respectent les victoires décisives au combat spatial.',
  },
  {
    id: 'science_conclave',
    name: 'Conclave scientifique céleste',
    ethos: 'Archéologie Précurseur, exo-botanique et étude des anomalies',
    perkSummary: 'Pacte : +1 bio-échantillon/mois · Alliance : +2 bio-échantillons/mois & +12 % chances anomalies',
    reputation: 12,
    treaty: 'none',
    lastNote: 'Les érudits du Conclave recherchent des données de terrain sur les anomalies inexplorées.',
  },
];

export const SECONDARY_COLONY_SPECS: Record<
  SecondaryColonySpec,
  {
    id: SecondaryColonySpec;
    label: string;
    summary: string;
    baseOutputText: string;
  }
> = {
  agri_world: {
    id: 'agri_world',
    label: 'Monde grenier agricole',
    summary: 'Expédie directement vivres excédentaires et bio-cultures exotiques vers votre colonie capitale.',
    baseOutputText: '+28 Vivres/niv et +1 Bio-échantillon/mois',
  },
  dilithium_mine: {
    id: 'dilithium_mine',
    label: 'Mine de dilithium & alliages',
    summary: 'Foreuses profondes automatisées livrant duranium et cristaux de dilithium chaque mois.',
    baseOutputText: '+3 Duranium/niv et +2 Dilithium/niv',
  },
  bio_research: {
    id: 'bio_research',
    label: 'Avant-poste d’exo-recherche',
    summary: 'Laboratoires frontaliers transmettant bio-échantillons xéno et XP de recherche d’officier.',
    baseOutputText: '+2 Bio-échantillons/niv et +35 XP/niv',
  },
};

export function generateMissionContracts(rankIndex: number, count = 4): AutonomousMission[] {
  const templates: {
    title: string;
    missionType: AutonomousMission['missionType'];
    summary: string;
    durationMonths: number;
    riskLevel: number;
    baseCredits: number;
    baseXp: number;
    resId: ResourceId;
    resQty: number;
    factionId: FactionId;
  }[] = [
    {
      title: 'Sauvetage sur balise de détresse en dérive ionique',
      missionType: 'rescue',
      summary: 'Exfiltrer des techniciens de relevé isolés avant la défaillance de leur atmosphère.',
      durationMonths: 1,
      riskLevel: 1,
      baseCredits: 720,
      baseXp: 95,
      resId: 'deuterium',
      resQty: 4,
      factionId: 'federation',
    },
    {
      title: 'Chasse à la prime contre un pillard corsaire',
      missionType: 'bounty',
      summary: 'Traquer et neutraliser une frégate hors-la-loi qui attaque les convois marchands.',
      durationMonths: 2,
      riskLevel: 3,
      baseCredits: 1650,
      baseXp: 180,
      resId: 'tritanium',
      resQty: 6,
      factionId: 'valkyr_clans',
    },
    {
      title: 'Expédition de récupération sur croiseur abandonné',
      missionType: 'salvage',
      summary: 'Démonter les processeurs isolinéaires et alliages de coque intacts d’une épave.',
      durationMonths: 2,
      riskLevel: 2,
      baseCredits: 1240,
      baseXp: 140,
      resId: 'isolinear',
      resQty: 4,
      factionId: 'merchant_guild',
    },
    {
      title: 'Relevé télémétrique de ruines Précurseurs',
      missionType: 'survey',
      summary: 'Déployer des sondes harmoniques sur une anomalie frontalière pour le Conclave scientifique.',
      durationMonths: 3,
      riskLevel: 4,
      baseCredits: 2300,
      baseXp: 260,
      resId: 'dilithium',
      resQty: 4,
      factionId: 'science_conclave',
    },
    {
      title: 'Contrat d’escorte de cargo de la Guilde',
      missionType: 'convoy',
      summary: 'Protéger un convoi de la Guilde marchande Aurique à travers des voies Warp disputées.',
      durationMonths: 1,
      riskLevel: 2,
      baseCredits: 980,
      baseXp: 115,
      resId: 'duranium',
      resQty: 5,
      factionId: 'merchant_guild',
    },
    {
      title: 'Extraction de bio-chambre aux confins',
      missionType: 'survey',
      summary: 'Récupérer des spores exo-botaniques rares sur une lune cristalline instable.',
      durationMonths: 2,
      riskLevel: 3,
      baseCredits: 1480,
      baseXp: 170,
      resId: 'biosamples',
      resQty: 5,
      factionId: 'science_conclave',
    },
  ];

  const scale = 1 + rankIndex * 0.28;
  const chosen: AutonomousMission[] = [];
  const shuffled = shuffleArray(templates);

  for (let i = 0; i < Math.min(count, shuffled.length); i += 1) {
    const t = shuffled[i];
    chosen.push({
      id: randomId('mis'),
      title: t.title,
      missionType: t.missionType,
      summary: t.summary,
      durationMonths: t.durationMonths,
      remainingMonths: t.durationMonths,
      riskLevel: Math.min(5, t.riskLevel + Math.floor(rankIndex / 4)),
      assignedCrewId: null,
      assignedCrewName: '',
      useEscort: false,
      rewardCredits: Math.round(t.baseCredits * scale),
      rewardXp: Math.round(t.baseXp * (1 + rankIndex * 0.14)),
      rewardResource: {
        id: t.resId,
        qty: Math.max(2, Math.round(t.resQty * (1 + rankIndex * 0.15))),
      },
      factionId: t.factionId,
    });
  }

  return chosen;
}

export const CRISIS_TEMPLATES: Omit<GalacticCrisis, 'id' | 'defenseProgress' | 'targetName'>[] = [
  {
    type: 'corsair_raid',
    title: 'Alerte rouge : Flotte de siège corsaire',
    description:
      'Une flotte coordonnée de corsaires du Syndicat vient de sortir de distorsion pour piller les routes commerciales et rançonner les stations orbitales. Coordonnez contre-attaques et boucliers avant la percée !',
    severity: 3,
    monthsRemaining: 3,
  },
  {
    type: 'solar_superstorm',
    title: 'Alerte rouge : Supertempête solaire classe X',
    description:
      'Une violente éjection coronale balaie le secteur, menaçant les réseaux énergétiques planétaires, les exo-fermes et les anneaux d’amarrage. Renforcez les déflecteurs et déployez les amortisseurs harmoniques !',
    severity: 3,
    monthsRemaining: 2,
  },
  {
    type: 'void_plague',
    title: 'Alerte rouge : Épidémie de pathogène subspatial',
    description:
      'Un agent pathogène exo-sporal inconnu est arrivé à bord d’un cargo long-courrier, menaçant le trafic orbital et le moral des colons. Mobilisez immédiatement les équipes médicales et les relais de quarantaine !',
    severity: 4,
    monthsRemaining: 3,
  },
  {
    type: 'dreadnought_armada',
    title: 'Alerte rouge : Armada de cuirassés renégats',
    description:
      'Une ancienne avant-garde de cuirassés autonomes a pénétré l’espace civilisé, verrouillant ses armes sur les systèmes voisins. Unissez votre flotte, vos tourelles planétaires et vos factions alliées pour repousser l’incursion !',
    severity: 5,
    monthsRemaining: 3,
  },
];


