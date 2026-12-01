import { COLONY_BUILDINGS, RESOURCES } from './data';
import {
  BridgeCrewMember,
  ColonyBuildingId,
  ColonyCharterId,
  ColonyDistrictSlot,
  ColonyLandingSiteId,
  ColonyRequest,
  ColonyState,
  EphemeralNodeEvent,
  GameState,
  LivingPlanetProfile,
  MarketEffect,
  MegaprojectId,
  OrbitalStarbaseState,
  PlanetBiome,
  PlanetDiscoveryItem,
  QuadrantId,
  ResourceId,
  StarNode,
  StarbaseContract,
  TimelineEntry,
} from './types';
import { grantCrewXpToRoster } from './varietySystems';

// ============================================================================
// 1. TEMPS RÉEL JOUÉ & FRISE CHRONOLOGIQUE
// ============================================================================

export function formatRealPlayTime(totalSeconds = 0): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(mins)}m ${pad(secs)}s`;
}

export function appendTimelineMilestone(
  state: GameState,
  title: string,
  detail: string,
  stardateStr: string,
  calendarStr: string
): TimelineEntry[] {
  const entry: TimelineEntry = {
    id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    stardate: stardateStr,
    calendarDate: calendarStr,
    playTimeSeconds: state.playTimeSeconds || 0,
    title,
    detail,
  };
  return [entry, ...(state.timeline || [])].slice(0, 60);
}

// ============================================================================
// 2. EFFET PAPILLON : ONDES DE CHOC BOURSIÈRES & MARCHÉS RÉACTIFS
// ============================================================================

export interface MarketShockOptions {
  title: string;
  summary: string;
  /** Instant price move in % (e.g. { solis_mining: 16, nova_starlines: -8 }) */
  instantPct: Partial<Record<string, number>>;
  /** Optional multi-month persistent drift */
  persistentMonths?: number;
  persistentDrift?: Partial<Record<string, number>>;
  resourcePriceMult?: Partial<Record<ResourceId, number>>;
  starbaseTrafficBonus?: number;
}

export function applyMarketShock(state: GameState, opts: MarketShockOptions): GameState {
  const nextStocks = (state.stocks || []).map((st) => {
    const pct = opts.instantPct[st.id];
    if (!pct) return st;
    const nextPrice = Math.max(25, Math.min(2400, Math.round(st.price * (1 + pct / 100))));
    const nextDiv =
      pct >= 12
        ? Math.min(35, st.dividendPerShare + 1)
        : pct <= -14
        ? Math.max(1, st.dividendPerShare - 1)
        : st.dividendPerShare;
    return {
      ...st,
      previousPrice: st.price,
      price: nextPrice,
      dividendPerShare: nextDiv,
      history: [...st.history, nextPrice].slice(-12),
    };
  });

  const nextMarketPrices = { ...state.market.prices };
  if (opts.resourcePriceMult) {
    for (const [resId, mult] of Object.entries(opts.resourcePriceMult)) {
      if (!mult) continue;
      const key = resId as ResourceId;
      nextMarketPrices[key] = Math.max(
        18,
        Math.min(520, Math.round(nextMarketPrices[key] * mult))
      );
    }
  }

  let nextEffects = [...(state.marketEffects || [])];
  if (opts.persistentMonths && opts.persistentMonths > 0 && opts.persistentDrift) {
    const effect: MarketEffect = {
      id: `mfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: opts.title,
      summary: opts.summary,
      remainingMonths: opts.persistentMonths,
      stockDrift: opts.persistentDrift,
      resourcePriceMult: opts.resourcePriceMult,
      starbaseTrafficBonus: opts.starbaseTrafficBonus,
    };
    nextEffects = [effect, ...nextEffects.filter((e) => e.title !== opts.title)].slice(0, 4);
  }

  return {
    ...state,
    stocks: nextStocks,
    market: {
      ...state.market,
      prices: nextMarketPrices,
      shockBanner: `${opts.title} — ${opts.summary}`,
    },
    marketEffects: nextEffects,
    lastMarketHeadline: `${opts.title} : ${opts.summary}`,
  };
}

// ============================================================================
// 3. PLANÈTES VIVANTES FAÇON NO MAN'S SKY (PROCÉDURAL, FAUNE, FLORE, ATLAS)
// ============================================================================

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededPick<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seed + offset * 7919) % arr.length];
}

const BIOME_PALETTES: Record<
  PlanetBiome,
  { primary: string[]; secondary: string[]; atmo: string[]; weather: string[]; terrain: string[] }
> = {
  verdant: {
    primary: ['#15803D', '#0D9488', '#22C55E', '#16A34A'],
    secondary: ['#38BDF8', '#A3E635', '#065F46', '#FACC15'],
    atmo: ['#34D399', '#38BDF8', '#6EE7B7'],
    weather: ['Brise paradisiaque', 'Pluie de pollen doré', 'Aurores bioluminescentes', 'Mousson tiède'],
    terrain: [
      'Vallées émeraude parcourues d’archipels flottants et de forêts géantes.',
      'Plaines vallonnées baignées d’une brume dorée et de rivières cristallines.',
    ],
  },
  oceanic: {
    primary: ['#0284C7', '#0369A1', '#0EA5E9', '#1D4ED8'],
    secondary: ['#2DD4BF', '#67E8F9', '#34D399', '#E0F2FE'],
    atmo: ['#38BDF8', '#7DD3FC', '#2DD4BF'],
    weather: ['Houle pacifique', 'Cyclone d’écume', 'Brume saline lumineuse', 'Marée géante'],
    terrain: [
      'Océan global ponctué d’atolls coralliens bioluminescents et de fosses abyssales.',
      'Archipels volcaniques émergeant d’une mer turquoise riche en plancton stellaire.',
    ],
  },
  crystal: {
    primary: ['#7C3AED', '#6366F1', '#8B5CF6', '#A855F7'],
    secondary: ['#38BDF8', '#F472B6', '#C084FC', '#FDE047'],
    atmo: ['#C084FC', '#818CF8', '#F472B6'],
    weather: ['Orage de quartz', 'Résonance harmonique', 'Aurore prismatique', 'Vent piézoélectrique'],
    terrain: [
      'Cathédrales naturelles de cristaux chantants et canyons de silice violette.',
      'Déserts vitrifiés où des monolithes d’améthyste vibrent à l’unisson.',
    ],
  },
  volcanic: {
    primary: ['#B91C1C', '#C2410C', '#DC2626', '#9A3412'],
    secondary: ['#F59E0B', '#FDE047', '#451A03', '#FB923C'],
    atmo: ['#FB923C', '#F87171', '#FBBF24'],
    weather: ['Pluie de cendres chaudes', 'Éruptions de basalte', 'Vent thermique intense', 'Ciel d’ambre'],
    terrain: [
      'Caldeiras actives parcourues de fleuves de magma et de filons de dilithium pur.',
      'Plateaux d’obsidienne fumants riches en geysers géothermiques exploitables.',
    ],
  },
  frost: {
    primary: ['#0E7490', '#1E3A8A', '#3B82F6', '#0F766E'],
    secondary: ['#E0F2FE', '#BAE6FD', '#67E8F9', '#A5F3FC'],
    atmo: ['#7DD3FC', '#BAE6FD', '#93C5FD'],
    weather: ['Blizzard de diamants', 'Calme glacial', 'Aurore boréale totale', 'Givre subspatial'],
    terrain: [
      'Glaciers azur recouvrant des poches géothermales chaudes et des grottes de glace.',
      'Toundra de cristal balayée par des vents solaires réfléchis sur la banquise.',
    ],
  },
};

const FAUNA_POOL: Record<PlanetBiome, { name: string; desc: string; rarity: PlanetDiscoveryItem['rarity'] }[]> = {
  verdant: [
    { name: 'Strider Sylvanien', desc: 'Quadrupède élancé à bois bioluminescents broutant la canopée.', rarity: 'Commun' },
    { name: 'Raie des Nuages', desc: 'Créature aérienne planant sur les courants thermiques de la vallée.', rarity: 'Rare' },
    { name: 'Colosse d’Émeraude', desc: 'Herbivore pacifique géant dont la carapace abrite des mousses médicinales.', rarity: 'Exotique' },
  ],
  oceanic: [
    { name: 'Léviathan Nacre', desc: 'Cétacé chantant émettant des ondes sonar captées depuis l’orbite.', rarity: 'Exotique' },
    { name: 'Médusor Solaire', desc: 'Banc de méduses translucides produisant de la bio-électricité.', rarity: 'Commun' },
    { name: 'Crabe-Récif Titan', desc: 'Crustacé cuirassé transportant un mini-écosystème sur son dos.', rarity: 'Rare' },
  ],
  crystal: [
    { name: 'Loup Prismatique', desc: 'Prédateur agile à fourrure réfractant la lumière stellaire.', rarity: 'Rare' },
    { name: 'Scarabée de Quartz', desc: 'Insecte minéral consommant des éclats isolinéaires naturels.', rarity: 'Commun' },
    { name: 'Phénix Harmonique', desc: 'Entité ailée faite de résonance cristalline pure.', rarity: 'Exotique' },
  ],
  volcanic: [
    { name: 'Salamandre d’Obsidienne', desc: 'Reptile thermophile nageant dans les bassins de lave refroidie.', rarity: 'Commun' },
    { name: 'Golem de Basalte', desc: 'Organisme silicé lent mais quasiment indestructible.', rarity: 'Exotique' },
    { name: 'Faucon de Cendre', desc: 'Rapace nichant dans les cheminées volcaniques.', rarity: 'Rare' },
  ],
  frost: [
    { name: 'Wapiti Boréal', desc: 'Grand mammifère polaire à fourrure isolante argentée.', rarity: 'Commun' },
    { name: 'Hiboux Cryo-Spectre', desc: 'Chasseur silencieux détectant la chaleur à plusieurs kilomètres.', rarity: 'Rare' },
    { name: 'Baleine des Glaces', desc: 'Créature géante creusant des tunnels sous la banquise.', rarity: 'Exotique' },
  ],
};

const FLORA_POOL: Record<PlanetBiome, { name: string; desc: string }[]> = {
  verdant: [
    { name: 'Arbre-Lanterne', desc: 'Végétal géant illuminant les nuits planétaires d’une lueur verte.' },
    { name: 'Fougère à Nectar', desc: 'Plante comestible riche en nutriments prisée des colons.' },
  ],
  oceanic: [
    { name: 'Algue-Lumen Géante', desc: 'Forêt sous-marine produisant d’immenses quantités d’oxygène.' },
    { name: 'Corail Étoilé', desc: 'Formation organique filtrant les métaux lourds marins.' },
  ],
  crystal: [
    { name: 'Fleur de Verre', desc: 'Pétales translucides carillonnant sous la brise ionique.' },
    { name: 'Liane Optique', desc: 'Végétal conducteur transmettant la lumière dans les grottes.' },
  ],
  volcanic: [
    { name: 'Lotus de Magma', desc: 'Plante ignifugée absorbant directement la chaleur géothermique.' },
    { name: 'Buisson de Soufre', desc: 'Arbuste résistant riche en composés chimiques industriels.' },
  ],
  frost: [
    { name: 'Pin de Givre', desc: 'Conifère argenté à sève antigel naturelle.' },
    { name: 'Orchidée Cryogénique', desc: 'Fleur rare très recherchée par les laboratoires médicaux.' },
  ],
};

const MINERAL_POOL: { name: string; resourceId: ResourceId; desc: string }[] = [
  { name: 'Veine de Dilithium Pur', resourceId: 'dilithium', desc: 'Cristaux énergétiques à haute stabilité Warp.' },
  { name: 'Amas de Tritanium Brut', resourceId: 'tritanium', desc: 'Alliage naturel ultra-dense parfait pour les coques.' },
  { name: 'Géode Isolinéaire', resourceId: 'isolinear', desc: 'Structure silicée conductrice pour processeurs quantiques.' },
  { name: 'Falaise de Duranium', resourceId: 'duranium', desc: 'Gisement massif idéal pour bâtir une colonie durable.' },
];

const SITE_POOL: { name: string; desc: string; rarity: PlanetDiscoveryItem['rarity'] }[] = [
  { name: 'Monolithe Précurseur', desc: 'Obélisque gravé d’équations stellaires vieilles de 40 000 ans.', rarity: 'Exotique' },
  { name: 'Épave de Sonde Oubliée', desc: 'Balise d’exploration ancienne contenant des cartes de marché.', rarity: 'Rare' },
  { name: 'Caverne Bioluminescente', desc: 'Réseau souterrain abritant une flore intacte et des cristaux.', rarity: 'Rare' },
  { name: 'Sanctuaire Météoritique', desc: 'Cratère riche en isotopes rares tombés de la nébuleuse.', rarity: 'Exotique' },
];

export function hydrateLivingPlanet(node: StarNode): LivingPlanetProfile | null {
  if (!node.planet) return null;
  if (node.planet.living) return node.planet.living;

  const seed = hashSeed(`${node.id}_${node.name}_${node.planet.biome}`);
  const pal = BIOME_PALETTES[node.planet.biome];
  const faunaChoices = FAUNA_POOL[node.planet.biome];
  const floraChoices = FLORA_POOL[node.planet.biome];

  const tempBase: Record<PlanetBiome, number> = {
    verdant: 21,
    oceanic: 17,
    crystal: 9,
    volcanic: 68,
    frost: -28,
  };
  const temperatureC = tempBase[node.planet.biome] + ((seed % 19) - 9);
  const gravityG = Number((0.72 + ((seed % 65) / 100)).toFixed(2));
  const hazardIdx = (seed >> 3) % 3;
  const weatherHazard: LivingPlanetProfile['weatherHazard'] =
    node.planet.biome === 'verdant' && hazardIdx === 2
      ? 'Modéré'
      : (['Calme', 'Modéré', 'Extrême'] as const)[hazardIdx];
  const sentinelLevel: LivingPlanetProfile['sentinelLevel'] = (
    ['Aucun', 'Patrouilles', 'Agressif'] as const
  )[Math.min(2, Math.floor((node.danger - 1) / 2))];

  const min1 = seededPick(MINERAL_POOL, seed, 2);
  const site1 = seededPick(SITE_POOL, seed, 5);

  const discoveries: PlanetDiscoveryItem[] = [
    {
      id: `${node.id}_fauna_1`,
      kind: 'fauna',
      name: faunaChoices[0].name,
      rarity: faunaChoices[0].rarity,
      description: faunaChoices[0].desc,
      scanned: false,
      rewardCredits: 160 + node.danger * 55,
      rewardXp: 45,
      resourceId: 'biosamples',
      resourceQty: 1,
    },
    {
      id: `${node.id}_fauna_2`,
      kind: 'fauna',
      name: faunaChoices[1 + (seed % 2)].name,
      rarity: faunaChoices[1 + (seed % 2)].rarity,
      description: faunaChoices[1 + (seed % 2)].desc,
      scanned: false,
      rewardCredits: 260 + node.danger * 80,
      rewardXp: 70,
      resourceId: 'biosamples',
      resourceQty: 2,
    },
    {
      id: `${node.id}_flora_1`,
      kind: 'flora',
      name: floraChoices[seed % floraChoices.length].name,
      rarity: 'Commun',
      description: floraChoices[seed % floraChoices.length].desc,
      scanned: false,
      rewardCredits: 140 + node.danger * 40,
      rewardXp: 40,
      resourceId: 'biosamples',
      resourceQty: 1,
    },
    {
      id: `${node.id}_mineral_1`,
      kind: 'mineral',
      name: min1.name,
      rarity: 'Rare',
      description: min1.desc,
      scanned: false,
      rewardCredits: 210 + node.danger * 65,
      rewardXp: 55,
      resourceId: min1.resourceId,
      resourceQty: 3 + node.danger,
    },
    {
      id: `${node.id}_site_1`,
      kind: 'site',
      name: site1.name,
      rarity: site1.rarity,
      description: site1.desc,
      scanned: false,
      rewardCredits: 340 + node.danger * 95,
      rewardXp: 95,
      resourceId: 'isolinear',
      resourceQty: 2,
    },
  ];

  return {
    temperatureC,
    gravityG,
    weatherName: seededPick(pal.weather, seed, 1),
    weatherHazard,
    sentinelLevel,
    primaryColor: seededPick(pal.primary, seed, 3),
    secondaryColor: seededPick(pal.secondary, seed, 4),
    atmosphereColor: seededPick(pal.atmo, seed, 6),
    hasRings: seed % 3 === 0,
    moons: seed % 4,
    terrainDescription: seededPick(pal.terrain, seed, 7),
    discoveries,
    catalogBonusClaimed: false,
  };
}

export function scanPlanetDiscovery(
  state: GameState,
  nodeId: string,
  discoveryId: string,
  grantXpFn: (o: GameState['officer'], rawXp: number, hasChronos: boolean) => GameState['officer'],
  depositResFn: (
    s: GameState,
    res: Record<ResourceId, number>,
    add: Partial<Record<ResourceId, number>>
  ) => Record<ResourceId, number>
): {
  next: GameState;
  item: PlanetDiscoveryItem;
  completedPlanet: boolean;
  bonusCredits: number;
} | null {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node || !node.planet) return null;
  if (state.officer.energy < 6) return null;

  const living = hydrateLivingPlanet(node);
  if (!living) return null;

  const target = living.discoveries.find((d) => d.id === discoveryId);
  if (!target || target.scanned) return null;

  const nextDiscoveries = living.discoveries.map((d) =>
    d.id === discoveryId ? { ...d, scanned: true } : d
  );
  const allScanned = nextDiscoveries.every((d) => d.scanned);
  const completedPlanet = allScanned && !living.catalogBonusClaimed;
  const bonusCredits = completedPlanet ? 950 + node.danger * 260 : 0;
  const totalCredits = target.rewardCredits + bonusCredits;
  const totalXp = target.rewardXp + (completedPlanet ? 160 : 0);

  const nextLiving: LivingPlanetProfile = {
    ...living,
    discoveries: nextDiscoveries,
    catalogBonusClaimed: living.catalogBonusClaimed || completedPlanet,
  };

  const nextNodes = state.nodes.map((n) =>
    n.id === nodeId && n.planet
      ? {
          ...n,
          fogState: 'explored' as const,
          planet: { ...n.planet, living: nextLiving },
        }
      : n
  );

  const hasChronos = Boolean(state.ship?.artifacts.includes('chronos_sextant'));
  const sentinelDmg =
    living.sentinelLevel === 'Agressif' && Math.random() < 0.35 ? 6 : 0;

  const officer = grantXpFn(
    {
      ...state.officer,
      energy: Math.max(0, state.officer.energy - 6),
      health: Math.max(20, state.officer.health - sentinelDmg),
      credits: state.officer.credits + totalCredits,
      standing: state.officer.standing + (completedPlanet ? 40 : 8),
      careerStats: {
        ...state.officer.careerStats,
        peakCredits: Math.max(
          state.officer.careerStats.peakCredits,
          state.officer.credits + totalCredits
        ),
      },
    },
    totalXp,
    hasChronos
  );

  const resources =
    target.resourceId && target.resourceQty
      ? depositResFn(state, state.resources, { [target.resourceId]: target.resourceQty })
      : state.resources;

  const crewRes = grantCrewXpToRoster(state.crew, completedPlanet ? 90 : 28, false);

  let next: GameState = {
    ...state,
    officer,
    crew: crewRes.crew,
    resources,
    nodes: nextNodes,
    atlasPlanetsCataloged: (state.atlasPlanetsCataloged || 0) + (completedPlanet ? 1 : 0),
    addictive: {
      ...state.addictive,
      precursorShards:
        state.addictive.precursorShards + (completedPlanet || target.kind === 'site' ? 1 : 0),
    },
  };

  // Butterfly effect: complete planet catalog boosts biotech/mining stocks!
  if (completedPlanet) {
    next = applyMarketShock(next, {
      title: `Atlas 100 % : ${living.customName || node.name}`,
      summary: 'Vos données exo-biologiques dopent Hélios Bio (+14 %) et Solis Mining (+8 %).',
      instantPct: { helios_bio: 14, solis_mining: 8 },
      persistentMonths: 3,
      persistentDrift: { helios_bio: 0.05, solis_mining: 0.03 },
    });
  } else if (target.kind === 'mineral') {
    next = applyMarketShock(next, {
      title: `Gisement découvert sur ${living.customName || node.name}`,
      summary: `${target.name} attise la spéculation sur Solis Mining (+6 %).`,
      instantPct: { solis_mining: 6 },
    });
  }

  return { next, item: target, completedPlanet, bonusCredits };
}

export function renamePlanetOrDiscovery(
  state: GameState,
  nodeId: string,
  newPlanetName?: string,
  discoveryId?: string,
  newDiscoveryName?: string
): GameState {
  return {
    ...state,
    nodes: state.nodes.map((n) => {
      if (n.id !== nodeId || !n.planet) return n;
      const living = hydrateLivingPlanet(n);
      if (!living) return n;
      const cleanPlanet = newPlanetName?.trim();
      const nextDiscoveries =
        discoveryId && newDiscoveryName?.trim()
          ? living.discoveries.map((d) =>
              d.id === discoveryId ? { ...d, customName: newDiscoveryName.trim() } : d
            )
          : living.discoveries;

      return {
        ...n,
        name: cleanPlanet || n.name,
        planet: {
          ...n.planet,
          living: {
            ...living,
            customName: cleanPlanet || living.customName,
            discoveries: nextDiscoveries,
          },
        },
      };
    }),
  };
}

// ============================================================================
// 4. CARTE GALACTIQUE INFINIE (RÉGÉNÉRATION DE SECTEURS + PHÉNOMÈNES DYNAMIQUES)
// ============================================================================

const SECTOR_PREFIXES = [
  'Nébuleuse',
  'Bras',
  'Frontière',
  'Faille',
  'Amas',
  'Couronne',
  'Voile',
  'Abysse',
];
const SECTOR_ROOTS = [
  'd’Orionis',
  'de Cygnus',
  'de Véga',
  'd’Andromède',
  'd’Aurelia',
  'de Kestrel',
  'de Lyra',
  'de Draconis',
  'd’Hypérion',
  'de Céleste',
];
const STAR_PREFIXES = [
  'Kepler',
  'Aether',
  'Vespera',
  'Thalassa',
  'Solara',
  'Nyx',
  'Zéphyr',
  'Kaelen',
  'Ophion',
  'Valkyra',
  'Calypso',
  'Helios',
  'Tarsis',
  'Mirage',
];
const STAR_NUMS = ['Prime', 'IV', 'VII', 'IX', 'Alpha', 'Nova', 'Major', 'Borealis', 'Minor', 'Ultra'];

export function generateProceduralSector(
  state: GameState,
  quadrantId: QuadrantId
): { nextState: GameState; sectorName: string; generatedCount: number } {
  const nextIndex = (state.galaxySectorIndex || 1) + 1;
  const seed = hashSeed(`sector_${nextIndex}_${quadrantId}_${Date.now()}`);
  const sectorName = `${seededPick(SECTOR_PREFIXES, seed, 1)} ${seededPick(SECTOR_ROOTS, seed, 2)} #${nextIndex}`;

  // Keep colonized planets in this quadrant so the player never loses their colonies!
  const preservedInQuadrant = state.nodes.filter(
    (n) => n.quadrantId === quadrantId && n.planet?.claimed
  );
  const otherQuadrants = state.nodes.filter((n) => n.quadrantId !== quadrantId);

  const biomes: PlanetBiome[] = ['verdant', 'oceanic', 'crystal', 'volcanic', 'frost'];
  const dangerBase = Math.min(5, Math.max(1, Math.ceil((state.officer.level + nextIndex) / 4)));

  const positions: { x: number; y: number }[] = [
    { x: 14, y: 26 },
    { x: 30, y: 66 },
    { x: 46, y: 24 },
    { x: 58, y: 72 },
    { x: 74, y: 34 },
    { x: 86, y: 64 },
    { x: 24, y: 44 },
    { x: 66, y: 50 },
  ];

  const types: StarNode['type'][] = [
    'starbase',
    'planet',
    'planet',
    'planet',
    'mining',
    'anomaly',
    'hostile',
    'boss',
  ];

  const freshNodes: StarNode[] = types.map((type, idx) => {
    const pos = positions[idx];
    const jitterX = ((seed + idx * 31) % 9) - 4;
    const jitterY = ((seed + idx * 47) % 11) - 5;
    const x = Math.max(9, Math.min(91, pos.x + jitterX));
    const y = Math.max(14, Math.min(86, pos.y + jitterY));
    const name = `${seededPick(STAR_PREFIXES, seed, idx + 3)} ${seededPick(STAR_NUMS, seed, idx + 9)}`;
    const nodeId = `proc_s${nextIndex}_${quadrantId}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
    const danger =
      type === 'boss'
        ? Math.min(5, dangerBase + 1)
        : type === 'starbase'
        ? 1
        : Math.min(5, Math.max(1, dangerBase + ((idx % 3) - 1)));

    const node: StarNode = {
      id: nodeId,
      quadrantId,
      name:
        type === 'starbase'
          ? `Avant-Poste ${name}`
          : type === 'mining'
          ? `Ceinture ${name}`
          : type === 'boss'
          ? `Bastion ${name}`
          : name,
      type,
      x,
      y,
      fogState: idx === 0 ? 'explored' : idx <= 2 ? 'scanned' : 'uncharted',
      danger,
      fuelCost: Math.max(1, Math.min(4, Math.ceil(danger * 0.7))),
      description:
        type === 'planet'
          ? `Monde vivant inexploré du secteur ${sectorName}. Débarquez pour scanner sa faune, sa flore et ses gisements.`
          : type === 'starbase'
          ? `Station marchande frontalière récemment cartographiée dans ${sectorName}.`
          : type === 'mining'
          ? `Champ d’astéroïdes vierge saturé de minerais lourds.`
          : type === 'anomaly'
          ? `Distorsion spatiale instable émettant des signaux précurseurs.`
          : type === 'boss'
          ? `Cuirassé amiral contrôlant la route hyper-spatiale de ${sectorName}.`
          : `Patrouille corsaire rôdant autour des balises de saut.`,
      cooldownTurns: 0,
      sectorIndex: nextIndex,
    };

    if (type === 'planet') {
      const biome = biomes[(seed + idx * 5) % biomes.length];
      node.planet = {
        biome,
        fertility: 55 + ((seed + idx * 17) % 45),
        minerals: 52 + ((seed + idx * 23) % 48),
        atmosphere:
          biome === 'verdant' || biome === 'oceanic'
            ? 'Oxygène-Azote respirable'
            : biome === 'crystal'
            ? 'Ionisée cristalline'
            : biome === 'volcanic'
            ? 'Thermale soufrée'
            : 'Cryogénique claire',
        claimed: false,
      };
      node.planet.living = hydrateLivingPlanet(node) || undefined;
    }

    return node;
  });

  const combined = [...otherQuadrants, ...preservedInQuadrant, ...freshNodes];
  const entryNode = freshNodes[0];

  return {
    nextState: {
      ...state,
      nodes: combined,
      currentNodeId: entryNode.id,
      galaxySectorIndex: nextIndex,
      galaxySectorName: sectorName,
    },
    sectorName,
    generatedCount: freshNodes.length,
  };
}

export function spawnDynamicMapPhenomena(nodes: StarNode[]): {
  nodes: StarNode[];
  headline: string | null;
} {
  let headline: string | null = null;
  const decremented = nodes.map((n) => {
    if (!n.ephemeralEvent) return n;
    const rem = n.ephemeralEvent.expiresInMonths - 1;
    return rem <= 0
      ? { ...n, ephemeralEvent: null }
      : { ...n, ephemeralEvent: { ...n.ephemeralEvent, expiresInMonths: rem } };
  });

  const activeCount = decremented.filter((n) => Boolean(n.ephemeralEvent)).length;
  if (activeCount >= 2 || Math.random() > 0.65) {
    return { nodes: decremented, headline };
  }

  const eligible = decremented.filter((n) => !n.ephemeralEvent && n.type !== 'starbase');
  if (eligible.length === 0) return { nodes: decremented, headline };
  const target = eligible[Math.floor(Math.random() * eligible.length)];

  const events: Omit<EphemeralNodeEvent, 'expiresInMonths'>[] = [
    {
      kind: 'comet',
      label: 'Comète de Dilithium',
      rewardHint: 'Double récolte de minerais & +350 CR',
    },
    {
      kind: 'distress',
      label: 'Convoi en Détresse',
      rewardHint: 'Sauvetage rapide : +500 CR & +15 Réputation',
    },
    {
      kind: 'wormhole',
      label: 'Trou de Ver Éphémère',
      rewardHint: '+1 Éclat Précurseur & +120 XP',
    },
    {
      kind: 'pirate_cache',
      label: 'Cache Corsaire Dérivante',
      rewardHint: '+1 Caisse de ravitaillement & +450 CR',
    },
  ];
  const ev = events[Math.floor(Math.random() * events.length)];
  headline = `${ev.label} apparue près de ${target.name} !`;

  const updated = decremented.map((n) =>
    n.id === target.id
      ? { ...n, ephemeralEvent: { ...ev, expiresInMonths: 3 } }
      : n
  );
  return { nodes: updated, headline };
}

// ============================================================================
// 5. CRÉATION DE COLONIE PROFONDE, DISTRICTS, TERRAFORMATION & REQUÊTES
// ============================================================================

export const COLONY_LANDING_SITES: {
  id: ColonyLandingSiteId;
  name: string;
  bonusText: string;
  fertilityBonus: number;
  mineralsBonus: number;
  startingTreasuryBonus: number;
}[] = [
  {
    id: 'fertile_valley',
    name: 'Vallée Fertile',
    bonusText: '+18 Fertilité · +40 Vivres initiaux · Parcelles boostées',
    fertilityBonus: 18,
    mineralsBonus: 0,
    startingTreasuryBonus: 150,
  },
  {
    id: 'mineral_crater',
    name: 'Cratère Minier',
    bonusText: '+20 Minerais · +400 CR Trésorerie · Extraction dopée',
    fertilityBonus: 0,
    mineralsBonus: 20,
    startingTreasuryBonus: 400,
  },
  {
    id: 'ocean_coast',
    name: 'Côte Océanique',
    bonusText: '+10 Fertilité · +10 Moral initial · Commerce maritime',
    fertilityBonus: 10,
    mineralsBonus: 6,
    startingTreasuryBonus: 300,
  },
  {
    id: 'precursor_ruins',
    name: 'Ruines Précurseur',
    bonusText: '+12 Minerais · +25 % XP coloniale · Découvertes accrues',
    fertilityBonus: 6,
    mineralsBonus: 12,
    startingTreasuryBonus: 250,
  },
];

export const COLONY_CHARTERS: {
  id: ColonyCharterId;
  name: string;
  tagline: string;
  bonusText: string;
  marketPreview: string;
  stockShock: Partial<Record<string, number>>;
}[] = [
  {
    id: 'trade_city',
    name: 'Cité Marchande',
    tagline: 'Un carrefour libre-échangiste attirant convois et investisseurs.',
    bonusText: '+25 % taxes locales & revenus de base stellaire',
    marketPreview: 'Impact Bourse : AURX +10 %, NOVA +8 %',
    stockShock: { auric_syndicate: 10, nova_starlines: 8 },
  },
  {
    id: 'eco_sanctuary',
    name: 'Sanctuaire Écologique',
    tagline: 'Symbiose totale avec la biosphère et terraformation accélérée.',
    bonusText: '+30 % récoltes, +15 % terraformation & bonheur accru',
    marketPreview: 'Impact Bourse : HLIO +12 %',
    stockShock: { helios_bio: 12 },
  },
  {
    id: 'mining_fortress',
    name: 'Forteresse Minière',
    tagline: 'Complexe industriel blindé optimisé pour les minerais lourds.',
    bonusText: '+35 % minerais extraits & +20 Sécurité planétaire',
    marketPreview: 'Impact Bourse : SOLM +12 %, AEGS +6 %',
    stockShock: { solis_mining: 12, aegis_defense: 6 },
  },
  {
    id: 'science_citadel',
    name: 'Cité Scientifique',
    tagline: 'Campus d’exo-recherche générant bio-échantillons et XP.',
    bonusText: '+35 % XP coloniale & officier, +2 Bio/mois',
    marketPreview: 'Impact Bourse : HLIO +8 %, AURX +5 %',
    stockShock: { helios_bio: 8, auric_syndicate: 5 },
  },
];

export function createInitialDistricts(
  biome: PlanetBiome,
  landingSite: ColonyLandingSiteId = 'fertile_valley'
): ColonyDistrictSlot[] {
  const terrains: ColonyDistrictSlot['terrain'][] =
    landingSite === 'mineral_crater'
      ? ['cristal', 'colline', 'plaine', 'cristal', 'ruines', 'colline']
      : landingSite === 'ocean_coast'
      ? ['côte', 'plaine', 'côte', 'colline', 'plaine', 'ruines']
      : landingSite === 'precursor_ruins'
      ? ['ruines', 'cristal', 'plaine', 'ruines', 'colline', 'côte']
      : biome === 'crystal'
      ? ['cristal', 'plaine', 'ruines', 'colline', 'cristal', 'plaine']
      : ['plaine', 'colline', 'côte', 'plaine', 'cristal', 'ruines'];

  const labels = [
    'Secteur Nord',
    'Terrasse Est',
    'Baie Sud',
    'Plateau Ouest',
    'Crête Haute',
    'Zone Ancienne',
  ];

  return labels.map((label, idx) => ({
    id: `dist_${idx}`,
    index: idx,
    label,
    terrain: terrains[idx],
    buildingId: idx === 0 ? 'shelter' : idx === 1 ? 'farm_hub' : null,
    level: idx <= 1 ? 1 : 0,
  }));
}

export function getDistrictSynergySummary(districts: ColonyDistrictSlot[] = []): {
  farmBonusPct: number;
  mineBonusPct: number;
  taxBonusPct: number;
  securityBonus: number;
  activeSynergies: string[];
} {
  let farmBonusPct = 0;
  let mineBonusPct = 0;
  let taxBonusPct = 0;
  let securityBonus = 0;
  const activeSynergies: string[] = [];

  for (const d of districts) {
    if (!d.buildingId) continue;
    if (d.terrain === 'plaine' && d.buildingId === 'farm_hub') {
      farmBonusPct += 15 * d.level;
      activeSynergies.push(`${d.label} : Ferme sur Plaine (+${15 * d.level} % récoltes)`);
    }
    if (d.terrain === 'cristal' && d.buildingId === 'extractor') {
      mineBonusPct += 20 * d.level;
      activeSynergies.push(`${d.label} : Extracteur sur Cristal (+${20 * d.level} % minerais)`);
    }
    if (d.terrain === 'côte' && (d.buildingId === 'cantina' || d.buildingId === 'cottage')) {
      taxBonusPct += 15 * d.level;
      activeSynergies.push(`${d.label} : Quartier côtier (+${15 * d.level} % taxes)`);
    }
    if (d.terrain === 'ruines' && d.buildingId === 'research_dome') {
      taxBonusPct += 10 * d.level;
      farmBonusPct += 10 * d.level;
      activeSynergies.push(`${d.label} : Dôme sur Ruines (+${10 * d.level} % rendement global)`);
    }
    if (d.terrain === 'colline' && d.buildingId === 'defense_turret') {
      securityBonus += 12 * d.level;
      activeSynergies.push(`${d.label} : Tourelle en hauteur (+${12 * d.level} Sécurité)`);
    }
  }

  // Cross-district combo: Farm + Research Dome
  const hasFarm = districts.some((d) => d.buildingId === 'farm_hub');
  const hasLab = districts.some((d) => d.buildingId === 'research_dome');
  if (hasFarm && hasLab) {
    farmBonusPct += 15;
    activeSynergies.push('Synergie Bio-Agricole : Ferme + Dôme Scientifique (+15 % vivres)');
  }

  return { farmBonusPct, mineBonusPct, taxBonusPct, securityBonus, activeSynergies };
}

export function buildInDistrict(
  state: GameState,
  slotId: string,
  buildingId: ColonyBuildingId
): { next: GameState; label: string } | null {
  if (!state.colony) return null;
  const districts =
    state.colony.districts && state.colony.districts.length > 0
      ? state.colony.districts
      : createInitialDistricts(state.colony.biome, state.colony.landingSite);

  const slot = districts.find((d) => d.id === slotId);
  if (!slot) return null;
  if (slot.buildingId && slot.buildingId !== buildingId) return null;
  if (slot.level >= 4) return null;

  const def = COLONY_BUILDINGS[buildingId];
  const nextLvl = slot.level + 1;
  const creditCost = Math.round(def.baseCredits * (0.75 + nextLvl * 0.45));
  const durCost = Math.max(1, Math.round(def.baseDuranium * (0.6 + nextLvl * 0.35)));

  const totalFunds = state.colony.treasury + state.officer.credits;
  if (totalFunds < creditCost || state.resources.duranium < durCost) return null;

  let treasury = state.colony.treasury;
  let officerCredits = state.officer.credits;
  if (treasury >= creditCost) {
    treasury -= creditCost;
  } else {
    const rem = creditCost - treasury;
    treasury = 0;
    officerCredits -= rem;
  }

  const nextDistricts = districts.map((d) =>
    d.id === slotId ? { ...d, buildingId, level: nextLvl } : d
  );

  const nextBuildings = {
    ...state.colony.buildings,
    [buildingId]: (state.colony.buildings[buildingId] || 0) + 1,
  };

  return {
    next: {
      ...state,
      officer: { ...state.officer, credits: officerCredits },
      resources: { ...state.resources, duranium: state.resources.duranium - durCost },
      colony: {
        ...state.colony,
        treasury,
        buildings: nextBuildings,
        districts: nextDistricts,
      },
    },
    label: `${def.name} Niv.${nextLvl} construit dans ${slot.label}`,
  };
}

export function advanceTerraforming(state: GameState): { next: GameState; newPct: number } | null {
  if (!state.colony) return null;
  const current = state.colony.terraformingProgress || 0;
  if (current >= 100) return null;

  const creditCost = 850 + Math.floor(current / 10) * 180;
  const bioCost = 3;
  if (state.officer.credits < creditCost || state.resources.biosamples < bioCost) return null;

  const gain = state.colony.charter === 'eco_sanctuary' ? 18 : 12;
  const newPct = Math.min(100, current + gain);
  const fertilityGain = 4;
  const weather: ColonyState['weather'] =
    newPct >= 75 ? 'Solar Bloom' : newPct >= 40 ? 'Clear Skies' : state.colony.weather;

  let next: GameState = {
    ...state,
    officer: { ...state.officer, credits: state.officer.credits - creditCost },
    resources: { ...state.resources, biosamples: state.resources.biosamples - bioCost },
    colony: {
      ...state.colony,
      terraformingProgress: newPct,
      fertility: Math.min(100, state.colony.fertility + fertilityGain),
      morale: Math.min(100, state.colony.morale + 5),
      weather,
    },
  };

  next = applyMarketShock(next, {
    title: `Terraformation de ${state.colony.colonyName} (${newPct} %)`,
    summary: 'Vos avancées écologiques propulsent Hélios Bio (+9 %) et attirent de nouveaux colons.',
    instantPct: { helios_bio: 9, nova_starlines: 4 },
    persistentMonths: 2,
    persistentDrift: { helios_bio: 0.04 },
  });

  return { next, newPct };
}

const COLONY_REQUEST_TEMPLATES: Omit<ColonyRequest, 'id'>[] = [
  {
    title: 'Débat sur l’ouverture du marché orbital',
    speaker: 'Conseil des Marchands',
    description:
      'Les négociants locaux demandent une exonération temporaire pour attirer un consortium de transporteurs.',
    choices: [
      {
        id: 'req_open_trade',
        label: 'Accorder l’exonération (Boost Bourse & Trafic)',
        hint: '-200 CR Trésorerie · +8 Moral · AURX +10 % & NOVA +7 %',
        treasuryDelta: -200,
        moraleDelta: 8,
        stockImpact: {
          companyId: 'auric_syndicate',
          pct: 10,
          headline: 'Zone franche coloniale : le Syndicat Auric bondit de +10 % !',
        },
      },
      {
        id: 'req_keep_tax',
        label: 'Maintenir la taxe municipale',
        hint: '+420 CR Trésorerie · -4 Moral',
        treasuryDelta: 420,
        moraleDelta: -4,
      },
    ],
  },
  {
    title: 'Forage profond près d’une zone protégée',
    speaker: 'Ingénieure en Chef',
    description:
      'Les capteurs ont repéré un filon de dilithium sous une vallée sauvage. Exploiter vite ou préserver ?',
    choices: [
      {
        id: 'req_drill_fast',
        label: 'Lancer l’extraction intensive',
        hint: '+650 CR · -6 Moral · SOLM +12 %',
        creditsDelta: 650,
        moraleDelta: -6,
        stockImpact: {
          companyId: 'solis_mining',
          pct: 12,
          headline: 'Exploitation minière coloniale : Solis Mining grimpe de +12 % !',
        },
      },
      {
        id: 'req_preserve_eco',
        label: 'Classer la vallée en réserve bio-stellaire',
        hint: '+10 % Terraformation · +10 Moral · HLIO +9 %',
        terraformingDelta: 10,
        moraleDelta: 10,
        stockImpact: {
          companyId: 'helios_bio',
          pct: 9,
          headline: 'Réserve bio-stellaire créée : Hélios Bio progresse de +9 % !',
        },
      },
    ],
  },
  {
    title: 'Demande d’asile d’un convoi de réfugiés',
    speaker: 'Capitaine Civil en orbite',
    description:
      'Un cargo endommagé transporte des techniciens fuyant des pirates. Ils demandent un abri sur votre monde.',
    choices: [
      {
        id: 'req_welcome',
        label: 'Accueillir les réfugiés et offrir des vivres',
        hint: '-30 Vivres · +12 Moral · +8 Sécurité · NOVA +7 %',
        foodDelta: -30,
        moraleDelta: 12,
        securityDelta: 8,
        stockImpact: {
          companyId: 'nova_starlines',
          pct: 7,
          headline: 'Corridor humanitaire salué : Lignes Nova +7 % !',
        },
      },
      {
        id: 'req_charge_dock',
        label: 'Facturer des droits d’amarrage d’urgence',
        hint: '+500 CR · -5 Moral · AEGS +6 %',
        creditsDelta: 500,
        moraleDelta: -5,
        stockImpact: {
          companyId: 'aegis_defense',
          pct: 6,
          headline: 'Tensions frontalières : Armements Aegis +6 %.',
        },
      },
    ],
  },
];

export function generateColonyRequest(): ColonyRequest {
  const tpl = COLONY_REQUEST_TEMPLATES[Math.floor(Math.random() * COLONY_REQUEST_TEMPLATES.length)];
  return {
    ...tpl,
    id: `creq_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
  };
}

export function resolveColonyRequestChoice(
  state: GameState,
  choiceId: string
): { next: GameState; summary: string } | null {
  if (!state.colony || !state.colony.activeRequest) return null;
  const req = state.colony.activeRequest;
  const ch = req.choices.find((c) => c.id === choiceId);
  if (!ch) return null;

  let next: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: Math.max(0, state.officer.credits + (ch.creditsDelta || 0)),
    },
    colony: {
      ...state.colony,
      treasury: Math.max(0, state.colony.treasury + (ch.treasuryDelta || 0)),
      morale: Math.max(10, Math.min(100, state.colony.morale + (ch.moraleDelta || 0))),
      security: Math.max(10, Math.min(100, state.colony.security + (ch.securityDelta || 0))),
      foodStock: Math.max(0, state.colony.foodStock + (ch.foodDelta || 0)),
      terraformingProgress: Math.min(
        100,
        (state.colony.terraformingProgress || 0) + (ch.terraformingDelta || 0)
      ),
      activeRequest: null,
    },
  };

  if (ch.stockImpact) {
    next = applyMarketShock(next, {
      title: req.title,
      summary: ch.stockImpact.headline,
      instantPct: { [ch.stockImpact.companyId]: ch.stockImpact.pct },
      persistentMonths: 2,
      persistentDrift: { [ch.stockImpact.companyId]: ch.stockImpact.pct > 0 ? 0.04 : -0.04 },
    });
  }

  return { next, summary: `${req.title} : « ${ch.label} » (${ch.hint}).` };
}

// ============================================================================
// 6. BASE STELLAIRE VIVANTE : CONTRATS, RAFFINERIE ORBITALE & 5 MÉGAPROJETS
// ============================================================================

export interface MegaprojectDef {
  id: MegaprojectId;
  name: string;
  summary: string;
  effectText: string;
  stepCredits: number; // 4 steps of 25% = 100%
  stepResource: { id: ResourceId; qty: number };
  stockShock: Partial<Record<string, number>>;
}

export const STARBASE_MEGAPROJECTS: MegaprojectDef[] = [
  {
    id: 'transwarp_gate',
    name: 'Portail de Trans-Distorsion',
    summary: 'Relie votre base stellaire à tous les secteurs inexplorés sans surcoût énergétique.',
    effectText: 'Régénération de secteurs gratuite · +30 % revenus orbitaux',
    stepCredits: 4500,
    stepResource: { id: 'dilithium', qty: 6 },
    stockShock: { nova_starlines: 18, auric_syndicate: 12 },
  },
  {
    id: 'orbital_citadel',
    name: 'Citadelle Orbitale Égide',
    summary: 'Forteresse défensive équipée d’escadrilles autonomes protégeant tout le quadrant.',
    effectText: '+35 % puissance de combat · +15 % défense crises/mois · -10 menace Némésis/mois',
    stepCredits: 5200,
    stepResource: { id: 'tritanium', qty: 8 },
    stockShock: { aegis_defense: 20 },
  },
  {
    id: 'dreadnought_slipway',
    name: 'Cale Sèche de Dreadnought',
    summary: 'Chantier spatial géant construisant automatiquement des pièces de flotte.',
    effectText: '+1 800 CR/mois d’export naval · +1 Caisse de ravitaillement chaque trimestre',
    stepCredits: 6000,
    stepResource: { id: 'duranium', qty: 12 },
    stockShock: { aegis_defense: 14, solis_mining: 12 },
  },
  {
    id: 'genesis_engine',
    name: 'Projet Genèse Planétaire',
    summary: 'Matrice atmosphérique transformant votre planète coloniale en monde-paradis.',
    effectText: 'Terraformation 100 % · Récoltes & Bio ×1,5 · +80 XP Officier & Équipage/mois',
    stepCredits: 4800,
    stepResource: { id: 'biosamples', qty: 8 },
    stockShock: { helios_bio: 22 },
  },
  {
    id: 'galactic_exchange',
    name: 'Bourse Orbitale Souveraine',
    summary: 'Votre station devient la place financière majeure du secteur.',
    effectText: 'Dividendes boursiers ×1,6 · +2 200 CR/mois de commissions boursières',
    stepCredits: 7500,
    stepResource: { id: 'isolinear', qty: 8 },
    stockShock: { auric_syndicate: 22, nova_starlines: 12 },
  },
];

export function getMegaprojectBonuses(starbase: OrbitalStarbaseState | null | undefined) {
  const mp = starbase?.megaprojects || {};
  return {
    hasTranswarpGate: (mp.transwarp_gate || 0) >= 100,
    hasOrbitalCitadel: (mp.orbital_citadel || 0) >= 100,
    hasDreadnoughtSlipway: (mp.dreadnought_slipway || 0) >= 100,
    hasGenesisEngine: (mp.genesis_engine || 0) >= 100,
    hasGalacticExchange: (mp.galactic_exchange || 0) >= 100,
  };
}

export const ORBITAL_REFINERY_RECIPES: {
  id: string;
  name: string;
  inputLabel: string;
  outputLabel: string;
  inputRes: Partial<Record<ResourceId, number>>;
  inputCredits?: number;
  outputCredits?: number;
  outputRes?: Partial<Record<ResourceId, number>>;
  outputCrates?: number;
  outputShards?: number;
}[] = [
  {
    id: 'refine_alloy',
    name: 'Alliage de Tritanium Purifié',
    inputLabel: '6 Duranium',
    outputLabel: '+3 Tritanium & +380 CR',
    inputRes: { duranium: 6 },
    outputRes: { tritanium: 3 },
    outputCredits: 380,
  },
  {
    id: 'refine_iso_crate',
    name: 'Assemblage de Caisse Tactique',
    inputLabel: '4 Isolinéaire + 400 CR',
    outputLabel: '+1 Caisse de ravitaillement',
    inputRes: { isolinear: 4 },
    inputCredits: 400,
    outputCrates: 1,
  },
  {
    id: 'refine_shard',
    name: 'Synthèse d’Éclat Précurseur',
    inputLabel: '5 Dilithium + 5 Bio-échantillons',
    outputLabel: '+1 Éclat Précurseur & +90 XP',
    inputRes: { dilithium: 5, biosamples: 5 },
    outputShards: 1,
  },
];

export function generateStarbaseContracts(starbase: OrbitalStarbaseState): StarbaseContract[] {
  const tier = Math.max(1, starbase.modules.docking_ring + starbase.modules.repair_yard);
  return [
    {
      id: `sbc_rep_${Date.now()}_1`,
      shipName: 'Cargo Stellaire « Albatros »',
      factionLabel: 'Guilde Marchande',
      kind: 'repair',
      summary: 'Coque fissurée après une tempête d’astéroïdes : demande 3 Duranium pour réparation express.',
      costResource: { id: 'duranium', qty: 3 },
      rewardCredits: 520 + tier * 90,
      rewardRep: 6,
      rewardXp: 55,
    },
    {
      id: `sbc_fuel_${Date.now()}_2`,
      shipName: 'Frégate d’Exploration « Horizon »',
      factionLabel: 'Conclave Scientifique',
      kind: 'refuel',
      summary: 'Ravitaillement en carburant Warp (3 Deutérium) avant un saut en espace profond.',
      costResource: { id: 'deuterium', qty: 3 },
      rewardCredits: 460 + tier * 80,
      rewardRep: 5,
      rewardXp: 65,
    },
    {
      id: `sbc_res_${Date.now()}_3`,
      shipName: 'Croiseur Diplomatique « Concorde »',
      factionLabel: 'Fédération',
      kind: 'research_dock',
      summary: 'Location d’une baie de capteurs sécurisée (coût : 0 ressource, nécessite une station active).',
      rewardCredits: 380 + tier * 75,
      rewardRep: 4,
      rewardXp: 50,
    },
  ];
}

export function completeStarbaseContract(
  state: GameState,
  contractId: string,
  grantXpFn: (o: GameState['officer'], rawXp: number, hasChronos: boolean) => GameState['officer']
): { next: GameState; contract: StarbaseContract } | null {
  const sb = state.colony?.starbase;
  if (!sb) return null;
  const contracts = sb.activeContracts || [];
  const target = contracts.find((c) => c.id === contractId && !c.completed);
  if (!target) return null;

  const resources = { ...state.resources };
  if (target.costResource) {
    if (resources[target.costResource.id] < target.costResource.qty) return null;
    resources[target.costResource.id] -= target.costResource.qty;
  }

  const hasChronos = Boolean(state.ship?.artifacts.includes('chronos_sextant'));
  const officer = grantXpFn(
    {
      ...state.officer,
      credits: state.officer.credits + target.rewardCredits,
      standing: state.officer.standing + 12,
    },
    target.rewardXp,
    hasChronos
  );

  const nextContracts = contracts.map((c) =>
    c.id === contractId ? { ...c, completed: true } : c
  );

  return {
    next: {
      ...state,
      officer,
      resources,
      colony: {
        ...state.colony!,
        starbase: {
          ...sb,
          reputation: Math.min(100, sb.reputation + target.rewardRep),
          lifetimeRevenue: sb.lifetimeRevenue + target.rewardCredits,
          activeContracts: nextContracts,
        },
      },
    },
    contract: target,
  };
}

export function runOrbitalRefinery(
  state: GameState,
  recipeId: string,
  grantXpFn: (o: GameState['officer'], rawXp: number, hasChronos: boolean) => GameState['officer'],
  depositResFn: (
    s: GameState,
    res: Record<ResourceId, number>,
    add: Partial<Record<ResourceId, number>>
  ) => Record<ResourceId, number>
): { next: GameState; recipeName: string; outputLabel: string } | null {
  const sb = state.colony?.starbase;
  if (!sb) return null;
  if ((sb.refineryUsedThisMonth || 0) >= 3) return null;
  const recipe = ORBITAL_REFINERY_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return null;

  if ((recipe.inputCredits || 0) > state.officer.credits) return null;
  for (const [resId, qty] of Object.entries(recipe.inputRes)) {
    if (!qty) continue;
    if (state.resources[resId as ResourceId] < qty) return null;
  }

  let resources = { ...state.resources };
  for (const [resId, qty] of Object.entries(recipe.inputRes)) {
    if (!qty) continue;
    resources[resId as ResourceId] -= qty;
  }
  if (recipe.outputRes) {
    resources = depositResFn(state, resources, recipe.outputRes);
  }

  const hasChronos = Boolean(state.ship?.artifacts.includes('chronos_sextant'));
  let officer = {
    ...state.officer,
    credits: state.officer.credits - (recipe.inputCredits || 0) + (recipe.outputCredits || 0),
  };
  if (recipe.outputShards) {
    officer = grantXpFn(officer, 90, hasChronos);
  }

  return {
    next: {
      ...state,
      officer,
      resources,
      addictive: {
        ...state.addictive,
        cratesReady: state.addictive.cratesReady + (recipe.outputCrates || 0),
        precursorShards: state.addictive.precursorShards + (recipe.outputShards || 0),
      },
      colony: {
        ...state.colony!,
        starbase: {
          ...sb,
          refineryUsedThisMonth: (sb.refineryUsedThisMonth || 0) + 1,
        },
      },
    },
    recipeName: recipe.name,
    outputLabel: recipe.outputLabel,
  };
}

export function investInMegaproject(
  state: GameState,
  projectId: MegaprojectId
): { next: GameState; def: MegaprojectDef; newProgress: number; completed: boolean } | null {
  const sb = state.colony?.starbase;
  if (!sb || !state.colony) return null;
  const def = STARBASE_MEGAPROJECTS.find((m) => m.id === projectId);
  if (!def) return null;

  const current = sb.megaprojects?.[projectId] || 0;
  if (current >= 100) return null;

  const totalFunds = state.officer.credits + state.colony.treasury;
  if (totalFunds < def.stepCredits || state.resources[def.stepResource.id] < def.stepResource.qty) {
    return null;
  }

  let officerCredits = state.officer.credits;
  let treasury = state.colony.treasury;
  if (officerCredits >= def.stepCredits) {
    officerCredits -= def.stepCredits;
  } else {
    const rem = def.stepCredits - officerCredits;
    officerCredits = 0;
    treasury -= rem;
  }

  const newProgress = Math.min(100, current + 25);
  const completed = newProgress >= 100;

  let next: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: officerCredits,
      standing: state.officer.standing + (completed ? 120 : 30),
    },
    resources: {
      ...state.resources,
      [def.stepResource.id]: state.resources[def.stepResource.id] - def.stepResource.qty,
    },
    colony: {
      ...state.colony,
      treasury,
      terraformingProgress:
        completed && projectId === 'genesis_engine'
          ? 100
          : state.colony.terraformingProgress,
      starbase: {
        ...sb,
        reputation: Math.min(100, sb.reputation + (completed ? 15 : 4)),
        megaprojects: {
          ...(sb.megaprojects || {}),
          [projectId]: newProgress,
        },
      },
    },
  };

  if (completed) {
    next = applyMarketShock(next, {
      title: `Mégaprojet inauguré : ${def.name}`,
      summary: `La galaxie célèbre l’achèvement de ${def.name} ! Les marchés s’enflamment.`,
      instantPct: def.stockShock,
      persistentMonths: 4,
      persistentDrift: Object.fromEntries(
        Object.entries(def.stockShock).map(([k, v]) => [k, (v || 0) / 300])
      ),
    });
  }

  return { next, def, newProgress, completed };
}

// ============================================================================
// 7. SYNERGIES DE DUO D'ÉQUIPAGE DE PASSERELLE
// ============================================================================

export interface CrewDuoSynergy {
  id: string;
  name: string;
  stationsLabel: string;
  bonusText: string;
  combatPct?: number;
  missionCreditsPct?: number;
  xpPct?: number;
}

export function getCrewDuoSynergies(crew: BridgeCrewMember[]): CrewDuoSynergy[] {
  const byStation = new Map(crew.map((c) => [c.station, c]));
  const active: CrewDuoSynergy[] = [];

  const tac = byStation.get('tactical');
  const eng = byStation.get('engineering');
  const sci = byStation.get('science');
  const med = byStation.get('medical');
  const fo = byStation.get('first_officer');

  if (tac && eng && tac.level >= 3 && eng.level >= 3) {
    active.push({
      id: 'duo_overdrive_weapons',
      name: 'Protocole Phaseur-Réacteur',
      stationsLabel: 'Tactique + Ingénierie (Niv. 3+)',
      bonusText: '+14 % puissance de combat spatial',
      combatPct: 14,
    });
  }
  if (sci && med && sci.level >= 3 && med.level >= 3) {
    active.push({
      id: 'duo_exo_research',
      name: 'Cellule Exo-Biologique',
      stationsLabel: 'Science + Médical (Niv. 3+)',
      bonusText: '+16 % XP Officier & Équipage',
      xpPct: 16,
    });
  }
  if (fo && tac && fo.level >= 3 && tac.level >= 3) {
    active.push({
      id: 'duo_command_tempo',
      name: 'Commandement Synchronisé',
      stationsLabel: 'Second + Tactique (Niv. 3+)',
      bonusText: '+15 % crédits de mission & +8 % combat',
      missionCreditsPct: 15,
      combatPct: 8,
    });
  }
  if (fo && sci && fo.level >= 4 && sci.level >= 4) {
    active.push({
      id: 'duo_grand_strategy',
      name: 'État-Major Visionnaire',
      stationsLabel: 'Second + Science (Niv. 4+)',
      bonusText: '+12 % crédits & +12 % XP',
      missionCreditsPct: 12,
      xpPct: 12,
    });
  }

  return active;
}

export function getResourceLabel(id: ResourceId): string {
  return RESOURCES[id]?.name || id;
}
