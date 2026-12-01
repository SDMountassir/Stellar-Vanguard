import { PRECURSOR_ARTIFACTS, QUADRANTS, pickRandom, randomId } from './data';
import { addLog, getCargoCapacity, getCargoUsed, grantOfficerXp } from './engine';
import { getShipPowerScore } from './events';
import {
  getEffectiveRankIndex,
  getGlobalGameplayModifiers,
  grantCrewXpToRoster,
  hydrateVarietyState,
} from './varietySystems';
import {
  applyMarketShock,
  getCrewDuoSynergies,
  getMegaprojectBonuses,
} from './livingGalaxySystems';
import {
  BlackMarketGearId,
  BridgeStation,
  CombatPowerMode,
  EnemyIntentKind,
  GameState,
  StarNode,
  StockCompany,
  TacticalBattleState,
  TechId,
} from './types';

// ---------- 1. LABORATOIRE DE RECHERCHE & ARBRE TECHNOLOGIQUE ----------

export interface TechDef {
  id: TechId;
  name: string;
  branch: 'colony' | 'starship' | 'economy';
  summary: string;
  effectLabel: string;
  creditsCost: number;
  bioCost: number;
  isoCost: number;
}

export const TECH_TREE: TechDef[] = [
  {
    id: 'hydro_drones',
    name: 'Drones agricoles autonomes',
    branch: 'colony',
    summary: 'Des essaims de micro-drones optimisent l’irrigation, la pollinisation et les récoltes planétaires.',
    effectLabel: '+25 % vivres & rendement des cultures',
    creditsCost: 1100,
    bioCost: 4,
    isoCost: 2,
  },
  {
    id: 'terra_catalysts',
    name: 'Catalyseurs de terraformation rapide',
    branch: 'colony',
    summary: 'Des stabilisateurs minéraux atmosphériques accélèrent l’extraction de surface et enrichissent les sols.',
    effectLabel: '+20 % extraction de minerais & bonus de fertilité',
    creditsCost: 1800,
    bioCost: 6,
    isoCost: 4,
  },
  {
    id: 'quantum_shields',
    name: 'Boucliers harmoniques quantiques',
    branch: 'starship',
    summary: 'Des matrices déflectrices adaptatives dispersent efficacement les salves de phaseurs et de plasma ennemis.',
    effectLabel: '+25 % boucliers tactiques & +12 % puissance navale',
    creditsCost: 1600,
    bioCost: 3,
    isoCost: 5,
  },
  {
    id: 'transwarp_coils',
    name: 'Bobines de trans-distorsion',
    branch: 'starship',
    summary: 'Des bobines subspatiales expérimentales réduisent la consommation de deutérium et dopent la manœuvrabilité.',
    effectLabel: '-1 carburant par saut & +18 % puissance navale',
    creditsCost: 2400,
    bioCost: 4,
    isoCost: 7,
  },
  {
    id: 'nanite_hulls',
    name: 'Coques auto-réparatrices à nanites',
    branch: 'starship',
    summary: 'Des nanites structurelles microscopiques colmatent automatiquement les micro-fractures chaque mois.',
    effectLabel: '+18 auto-réparation coque/mois & +15 % coque en combat',
    creditsCost: 2600,
    bioCost: 5,
    isoCost: 6,
  },
  {
    id: 'subspace_telemetry',
    name: 'Télémétrie subspatiale longue portée',
    branch: 'economy',
    summary: 'Un réseau autonome transmet en continu des relevés exo-scientifiques vers vos journaux de bord.',
    effectLabel: '+20 % XP officier & +1 bio-échantillon/mois',
    creditsCost: 1500,
    bioCost: 5,
    isoCost: 4,
  },
  {
    id: 'replicator_grid',
    name: 'Réseau de réplicateurs industriels',
    branch: 'economy',
    summary: 'Des baies d’assemblage moléculaire réduisent les coûts en cale sèche et dynamisent le commerce colonial.',
    effectLabel: '-15 % coût fabrication vaisseaux & +25 % taxes coloniales',
    creditsCost: 2100,
    bioCost: 4,
    isoCost: 6,
  },
  {
    id: 'orbital_logistics',
    name: 'Balises hyper-voies de base spatiale',
    branch: 'economy',
    summary: 'Des balises d’amarrage subspatiales attirent les convois marchands des quadrants voisins.',
    effectLabel: '+30 % revenus de base spatiale & navettes d’avant-postes',
    creditsCost: 2200,
    bioCost: 4,
    isoCost: 6,
  },
];

export function hasTech(state: GameState, id: TechId): boolean {
  return (state.researchedTechs || []).includes(id);
}

export function researchTechnology(state: GameState, techId: TechId): GameState | null {
  const tech = TECH_TREE.find((t) => t.id === techId);
  if (!tech) return null;
  if (hasTech(state, techId)) return null;
  if (
    state.officer.credits < tech.creditsCost ||
    state.resources.biosamples < tech.bioCost ||
    state.resources.isolinear < tech.isoCost
  ) {
    return null;
  }

  let officer = {
    ...state.officer,
    credits: state.officer.credits - tech.creditsCost,
    standing: state.officer.standing + 30,
  };
  officer = grantOfficerXp(officer, 130, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  const resources = {
    ...state.resources,
    biosamples: state.resources.biosamples - tech.bioCost,
    isolinear: state.resources.isolinear - tech.isoCost,
  };

  const next: GameState = {
    ...state,
    officer,
    resources,
    researchedTechs: [...(state.researchedTechs || []), techId],
  };

  const evaluated = evaluateAchievements(next);
  return {
    ...evaluated,
    log: addLog(
      evaluated,
      'career',
      `Percée technologique : ${tech.name}`,
      `Recherche dynastique achevée sur ${tech.name}. Bonus permanent actif : ${tech.effectLabel}.`
    ),
  };
}

// ---------- 2. BOURSE GALACTIQUE ----------

export function createInitialStocks(): StockCompany[] {
  return [
    {
      id: 'solis_mining',
      ticker: 'SOLM',
      name: 'Extraction Astéroïdale Solis',
      sector: 'Minerais lourds & Raffinage',
      price: 140,
      previousPrice: 136,
      history: [122, 128, 131, 135, 136, 140],
      dividendPerShare: 4,
      sharesOwned: 0,
      avgBuyPrice: 0,
      volatility: 0.12,
    },
    {
      id: 'auric_syndicate',
      ticker: 'AURX',
      name: 'Syndicat Marchand Auric',
      sector: 'Logistique interstellaire',
      price: 225,
      previousPrice: 220,
      history: [204, 210, 208, 216, 220, 225],
      dividendPerShare: 7,
      sharesOwned: 0,
      avgBuyPrice: 0,
      volatility: 0.1,
    },
    {
      id: 'aegis_defense',
      ticker: 'AEGS',
      name: 'Armements Aegis',
      sector: 'Armement tactique spatial',
      price: 310,
      previousPrice: 305,
      history: [285, 290, 298, 294, 305, 310],
      dividendPerShare: 9,
      sharesOwned: 0,
      avgBuyPrice: 0,
      volatility: 0.16,
    },
    {
      id: 'helios_bio',
      ticker: 'HLIO',
      name: 'Exo-Biogénétique Hélios',
      sector: 'Terraformation & Médecine',
      price: 185,
      previousPrice: 190,
      history: [176, 182, 194, 192, 190, 185],
      dividendPerShare: 6,
      sharesOwned: 0,
      avgBuyPrice: 0,
      volatility: 0.14,
    },
    {
      id: 'nova_starlines',
      ticker: 'NOVA',
      name: 'Lignes Stellaires Nova',
      sector: 'Transport de passagers',
      price: 95,
      previousPrice: 92,
      history: [86, 88, 91, 90, 92, 95],
      dividendPerShare: 3,
      sharesOwned: 0,
      avgBuyPrice: 0,
      volatility: 0.11,
    },
  ];
}

export function tradeStock(
  state: GameState,
  companyId: string,
  action: 'buy' | 'sell',
  qty: number
): GameState | null {
  if (qty <= 0) return null;
  const target = (state.stocks || []).find((s) => s.id === companyId);
  if (!target) return null;

  let credits = state.officer.credits;
  let nextShares = target.sharesOwned;
  let nextAvg = target.avgBuyPrice;
  let actualQty = 0;

  if (action === 'buy') {
    actualQty = Math.min(qty, Math.floor(credits / target.price));
    if (actualQty <= 0) return null;
    const cost = actualQty * target.price;
    credits -= cost;
    const totalPrevCost = target.sharesOwned * target.avgBuyPrice;
    nextShares = target.sharesOwned + actualQty;
    nextAvg = Math.round((totalPrevCost + cost) / nextShares);
  } else {
    actualQty = Math.min(qty, target.sharesOwned);
    if (actualQty <= 0) return null;
    credits += actualQty * target.price;
    nextShares = target.sharesOwned - actualQty;
    nextAvg = nextShares === 0 ? 0 : target.avgBuyPrice;
  }

  const stocks = state.stocks.map((s) =>
    s.id === companyId ? { ...s, sharesOwned: nextShares, avgBuyPrice: nextAvg } : s
  );

  const next: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits,
      careerStats: {
        ...state.officer.careerStats,
        peakCredits: Math.max(state.officer.careerStats.peakCredits, credits),
      },
    },
    stocks,
  };

  return evaluateAchievements(next);
}

export function simulateStocksTurn(state: GameState): {
  stocks: StockCompany[];
  totalDividends: number;
} {
  const hasCrisis = Boolean(state.activeCrisis);
  const merchantAllied =
    state.factions?.some((f) => f.id === 'merchant_guild' && f.treaty !== 'none') || false;
  const scienceAllied =
    state.factions?.some((f) => f.id === 'science_conclave' && f.treaty !== 'none') || false;
  const variety = hydrateVarietyState(state);
  const yearId = variety.galacticYearId;
  const effects = state.marketEffects || [];
  const mpBonuses = getMegaprojectBonuses(state.colony?.starbase);
  const freePort = state.colony?.starbase?.taxPolicy === 'free_port';
  const highTariff = state.colony?.starbase?.taxPolicy === 'high_tariff';

  let totalDividends = 0;
  const stocks = (state.stocks && state.stocks.length > 0 ? state.stocks : createInitialStocks()).map(
    (s) => {
      let drift = (Math.random() * 2 - 0.94) * s.volatility;
      if (hasCrisis && s.id === 'aegis_defense') drift += 0.14;
      if (hasCrisis && s.id === 'nova_starlines') drift -= 0.08;
      if (merchantAllied && s.id === 'auric_syndicate') drift += 0.05;
      if (scienceAllied && s.id === 'helios_bio') drift += 0.05;

      // Galactic Year season economic impact
      if (yearId === 'dilithium_rush' && s.id === 'solis_mining') drift += 0.11;
      if (yearId === 'golden_trade' && (s.id === 'auric_syndicate' || s.id === 'nova_starlines')) {
        drift += 0.08;
      }
      if (yearId === 'bio_bloom' && s.id === 'helios_bio') drift += 0.11;
      if (yearId === 'imperial_embargo' && s.id === 'aegis_defense') drift += 0.09;
      if (yearId === 'imperial_embargo' && s.id === 'nova_starlines') drift -= 0.07;
      if (yearId === 'precursor_convergence' && s.id === 'helios_bio') drift += 0.06;

      // Starbase policy ripple
      if (freePort && (s.id === 'auric_syndicate' || s.id === 'nova_starlines')) drift += 0.04;
      if (highTariff && s.id === 'nova_starlines') drift -= 0.04;

      // Active Butterfly Effect market drifts from player decisions
      for (const fx of effects) {
        const d = fx.stockDrift[s.id];
        if (d) drift += d;
      }

      const nextPrice = Math.max(25, Math.min(2400, Math.round(s.price * (1 + drift))));
      const nextHistory = [...s.history, nextPrice].slice(-12);

      if (s.sharesOwned > 0) {
        totalDividends += Math.round(
          s.sharesOwned * s.dividendPerShare * (mpBonuses.hasGalacticExchange ? 1.6 : 1)
        );
      }

      return {
        ...s,
        previousPrice: s.price,
        price: nextPrice,
        history: nextHistory,
      };
    }
  );

  return { stocks, totalDividends };
}

// ---------- 3. MARCHÉ NOIR, OCCULTATION & ENCHÈRES DE RELIQUES ----------

export interface BlackMarketGearDef {
  id: BlackMarketGearId;
  name: string;
  summary: string;
  effectText: string;
  costCredits: number;
}

export const BLACK_MARKET_GEAR: BlackMarketGearDef[] = [
  {
    id: 'cloaking_device',
    name: 'Dispositif d’occultation phasique',
    summary: 'Émetteur furtif prohibé récupéré au-delà de la frontière d’Obsidienne. Permet de disparaître en plein combat.',
    effectText: 'Débloque Occultation (+60 % embuscade critique & 2 tours d’esquive) en combat tactique',
    costCredits: 3200,
  },
  {
    id: 'shielded_holds',
    name: 'Soutes blindées anti-capteurs',
    summary: 'Compartiments sub-spatiaux doublés au plomb invisibles aux patrouilles douanières.',
    effectText: '+45 capacité de soute & -40 % risque d’inspection douanière',
    costCredits: 1900,
  },
  {
    id: 'overclocked_phasers',
    name: 'Batterie de disrupteurs surcadencés',
    summary: 'Relais d’armement haute puissance non réglementés et interdits par les traités fédéraux.',
    effectText: '+18 % dégâts d’armement en combat tactique & +15 % puissance navale',
    costCredits: 2600,
  },
];

export function pickMonthlyAuctionArtifact(discoveredArtifacts: string[]): string | null {
  const remaining = PRECURSOR_ARTIFACTS.filter((a) => !discoveredArtifacts.includes(a.id));
  if (remaining.length === 0) return null;
  return pickRandom(remaining).id;
}

export function buyBlackMarketGear(state: GameState, gearId: BlackMarketGearId): GameState | null {
  const gear = BLACK_MARKET_GEAR.find((g) => g.id === gearId);
  if (!gear) return null;
  if ((state.blackMarketGear || []).includes(gearId)) return null;
  if (state.officer.credits < gear.costCredits) return null;

  const next: GameState = {
    ...state,
    officer: {
      ...state.officer,
      credits: state.officer.credits - gear.costCredits,
    },
    blackMarketGear: [...(state.blackMarketGear || []), gearId],
  };

  return {
    ...next,
    log: addLog(
      next,
      'shipyard',
      `Installation clandestine : ${gear.name}`,
      `Des ingénieurs clandestins ont monté ${gear.name} (${gear.effectText}).`
    ),
  };
}

export function buyAuctionRelic(state: GameState): GameState | null {
  if (!state.monthlyAuctionArtifactId) return null;
  const art = PRECURSOR_ARTIFACTS.find((a) => a.id === state.monthlyAuctionArtifactId);
  if (!art || state.discoveredArtifacts.includes(art.id)) return null;

  const price = 4800;
  if (state.officer.credits < price) return null;

  const next: GameState = {
    ...state,
    officer: grantOfficerXp(
      { ...state.officer, credits: state.officer.credits - price, standing: state.officer.standing + 35 },
      120,
      false
    ),
    discoveredArtifacts: [...state.discoveredArtifacts, art.id],
    monthlyAuctionArtifactId: null,
  };

  const evaluated = evaluateAchievements(next);
  return {
    ...evaluated,
    log: addLog(
      evaluated,
      'economy',
      `Enchère remportée : ${art.name}`,
      `Vous avez surenchéri sur les syndicats rivaux pour ${art.name} (${price.toLocaleString('fr-FR')} CR). Prêt à équiper au Chantier !`
    ),
  };
}

export function runSmugglingContract(state: GameState): { next: GameState; caught: boolean; summary: string } | null {
  if (state.officer.energy < 20) return null;

  const hasHolds = (state.blackMarketGear || []).includes('shielded_holds');
  const hasCloak = (state.blackMarketGear || []).includes('cloaking_device');
  const inspectionChance = Math.max(8, 36 - (hasHolds ? 15 : 0) - (hasCloak ? 10 : 0) - Math.floor(state.officer.stats.diplomacy / 10));
  const caught = Math.random() * 100 < inspectionChance;

  let officer = {
    ...state.officer,
    energy: state.officer.energy - 20,
  };
  let resources = { ...state.resources };
  let title = '';
  let summary = '';

  const globalMods = getGlobalGameplayModifiers(state);
  const effRankIdx = getEffectiveRankIndex(state.officer);

  if (!caught) {
    const payout = Math.round((950 + effRankIdx * 240) * globalMods.smugglingRewardMult);
    officer.credits += payout;
    officer = grantOfficerXp(officer, 85, false);
    const cap = getCargoCapacity(state);
    const space = Math.max(0, cap - getCargoUsed(resources));
    const bonusIso = Math.min(2, space);
    resources.isolinear += bonusIso;
    title = 'Livraison de contrebande réussie !';
    summary = `Vous avez franchi les douanes sectorielles et livré une cargaison à forte marge (+${payout.toLocaleString('fr-FR')} CR${
      bonusIso > 0 ? `, +${bonusIso} Isolinéaire` : ''
    }).`;
  } else {
    const fine = Math.min(officer.credits, 520 + effRankIdx * 80);
    officer.credits -= fine;
    officer.standing = Math.max(0, officer.standing - 18);
    officer.morale = Math.max(15, officer.morale - 6);
    title = 'Amende d’inspection douanière !';
    summary = `Une patrouille a scanné votre manifeste et infligé une amende de -${fine.toLocaleString('fr-FR')} CR (-18 Prestige). Installez des soutes blindées ou l’occultation pour réduire le risque !`;
  }

  const next: GameState = {
    ...state,
    officer,
    resources,
  };
  return {
    next: {
      ...next,
      log: addLog(next, 'economy', title, summary),
    },
    caught,
    summary,
  };
}

// ---------- 4. COMBAT SPATIAL TACTIQUE AU TOUR PAR TOUR ----------

function rollEnemyIntent(isBoss: boolean, enemyShieldPct: number): {
  intent: EnemyIntentKind;
  label: string;
} {
  const r = Math.random();
  if (enemyShieldPct < 0.35 && r < 0.32) {
    return {
      intent: 'shield_boost',
      label: 'Recharge ses boucliers déflecteurs (+28 % boucliers)',
    };
  }
  if (r < (isBoss ? 0.42 : 0.3)) {
    return {
      intent: 'heavy_plasma',
      label: 'CHARGE UN RAYON PLASMA MASSIF (×1,65 dégâts — passez en Boucliers ou Moteurs !)',
    };
  }
  if (r < 0.5) {
    return {
      intent: 'disruptor_jam',
      label: 'Salve disruptrice anti-boucliers (perce partiellement les déflecteurs)',
    };
  }
  return {
    intent: 'beam',
    label: 'Salve de phaseurs standard',
  };
}

export function startTacticalBattle(state: GameState, node: StarNode): TacticalBattleState {
  const q = QUADRANTS.find((x) => x.id === node.quadrantId) || QUADRANTS[0];
  const isBoss = node.type === 'boss';
  const hasNanites = hasTech(state, 'nanite_hulls');
  const hasQuantum = hasTech(state, 'quantum_shields');

  const baseMaxHull = state.ship ? state.ship.maxHull : 110;
  const baseHull = state.ship ? state.ship.hull : 110;
  const baseMaxShields = state.ship ? state.ship.maxShields : 85;
  const baseShields = state.ship ? state.ship.shields : 85;

  const globalMods = getGlobalGameplayModifiers(state);
  const playerMaxHull = Math.round(baseMaxHull * (hasNanites ? 1.15 : 1));
  const playerHull = Math.min(playerMaxHull, Math.round(baseHull * (hasNanites ? 1.15 : 1)));
  const playerMaxShields = Math.round(baseMaxShields * (hasQuantum ? 1.25 : 1) * globalMods.combatShieldMult);
  const playerShields = Math.min(
    playerMaxShields,
    Math.round(baseShields * (hasQuantum ? 1.25 : 1) * globalMods.combatShieldMult)
  );

  const enemyNames = isBoss
    ? ['Cuirassé du Vide de Fer', 'Léviathan d’Obsidienne', 'Barge de guerre Oméga']
    : ['Maraudeur Corsaire', 'Canonnière du Syndicat', 'Frégate Pillarde', 'Intercepteur Mercenaire'];

  const enemyMaxHull = Math.round((isBoss ? 240 : 105) * (0.75 + node.danger * 0.28) * q.rewardMultiplier);
  const enemyMaxShields = Math.round((isBoss ? 180 : 75) * (0.75 + node.danger * 0.25) * q.rewardMultiplier);
  const enemyWeaponPower = Math.round((isBoss ? 34 : 18) * (0.75 + node.danger * 0.25));
  const initialIntent = rollEnemyIntent(isBoss, 1);

  return {
    id: randomId('bat'),
    nodeId: node.id,
    nodeName: node.name,
    enemyName: pickRandom(enemyNames),
    enemyClass: isBoss ? 'Cuirassé Boss de secteur' : `Vaisseau hostile · Danger ${node.danger}`,
    isBoss,
    danger: node.danger,
    round: 1,
    playerHull,
    playerMaxHull,
    playerShields,
    playerMaxShields,
    enemyHull: enemyMaxHull,
    enemyMaxHull,
    enemyShields: enemyMaxShields,
    enemyMaxShields,
    enemyWeaponPower,
    enemyIntent: initialIntent.intent,
    enemyIntentLabel: initialIntent.label,
    scannedWeaknessTurns: 0,
    usedCrewAbilities: [],
    torpedoes: isBoss ? 4 : 3,
    cloakedTurns: 0,
    cloakCooldown: 0,
    powerMode: 'balanced',
    combatLog: [
      `Alerte rouge ! Signature hostile interceptée près de ${node.name}. Surveillez l’intention ennemie et utilisez les ordres de votre équipage !`,
    ],
    status: 'active',
  };
}

export function startNemesisTacticalBattle(state: GameState, ambush: boolean): TacticalBattleState {
  const variety = hydrateVarietyState(state);
  const nem = variety.nemesis;
  const hasNanites = hasTech(state, 'nanite_hulls');
  const hasQuantum = hasTech(state, 'quantum_shields');
  const globalMods = getGlobalGameplayModifiers(state);

  const baseMaxHull = state.ship ? state.ship.maxHull : 120;
  const baseHull = state.ship ? state.ship.hull : 120;
  const baseMaxShields = state.ship ? state.ship.maxShields : 90;
  const baseShields = state.ship ? state.ship.shields : 90;

  const playerMaxHull = Math.round(baseMaxHull * (hasNanites ? 1.15 : 1));
  const playerHull = Math.min(playerMaxHull, Math.round(baseHull * (hasNanites ? 1.15 : 1)));
  const playerMaxShields = Math.round(baseMaxShields * (hasQuantum ? 1.25 : 1) * globalMods.combatShieldMult);
  const playerShields = Math.min(
    playerMaxShields,
    Math.round(baseShields * (hasQuantum ? 1.25 : 1) * globalMods.combatShieldMult)
  );

  const scale = 0.85 + nem.level * 0.16;
  const enemyMaxHull = Math.round(165 * scale);
  const enemyMaxShields = Math.round(130 * scale);
  const enemyShields = ambush ? Math.round(enemyMaxShields * 0.55) : enemyMaxShields;
  const enemyWeaponPower = Math.round(22 * (0.85 + nem.level * 0.12));
  const initialIntent = rollEnemyIntent(true, enemyShields / Math.max(1, enemyMaxShields));

  return {
    id: randomId('bat_nem'),
    nodeId: 'nemesis_duel',
    nodeName: 'Secteur d’interception Némésis',
    enemyName: `${nem.name} — ${nem.shipName}`,
    enemyClass: `Némésis Niv.${nem.level} · ${nem.title}`,
    isBoss: true,
    isNemesisBattle: true,
    danger: Math.min(5, Math.max(2, Math.ceil(nem.level / 2))),
    round: 1,
    playerHull,
    playerMaxHull,
    playerShields,
    playerMaxShields,
    enemyHull: enemyMaxHull,
    enemyMaxHull,
    enemyShields,
    enemyMaxShields,
    enemyWeaponPower,
    enemyIntent: initialIntent.intent,
    enemyIntentLabel: initialIntent.label,
    scannedWeaknessTurns: ambush ? 2 : 0,
    usedCrewAbilities: [],
    torpedoes: 4,
    cloakedTurns: 0,
    cloakCooldown: 0,
    powerMode: 'balanced',
    combatLog: [
      ambush
        ? `Embuscade parfaite sur ${nem.shipName} ! Ses boucliers démarrent à 55 % et ses points faibles sont exposés (2 tours).`
        : `Duel direct engagé contre votre Némésis ${nem.name} (${nem.shipName}) ! Battez ou abordez-le pour pouvoir le recruter.`,
    ],
    status: 'active',
  };
}

export function startCrisisBossBattle(state: GameState): TacticalBattleState | null {
  if (!state.activeCrisis) return null;
  const c = state.activeCrisis;
  const hasNanites = hasTech(state, 'nanite_hulls');
  const hasQuantum = hasTech(state, 'quantum_shields');
  const globalMods = getGlobalGameplayModifiers(state);

  const playerMaxHull = Math.round((state.ship ? state.ship.maxHull : 130) * (hasNanites ? 1.15 : 1));
  const playerHull = Math.min(playerMaxHull, Math.round((state.ship ? state.ship.hull : 130) * (hasNanites ? 1.15 : 1)));
  const playerMaxShields = Math.round((state.ship ? state.ship.maxShields : 100) * (hasQuantum ? 1.25 : 1) * globalMods.combatShieldMult);
  const playerShields = Math.min(playerMaxShields, Math.round((state.ship ? state.ship.shields : 100) * (hasQuantum ? 1.25 : 1) * globalMods.combatShieldMult));

  const enemyMaxHull = Math.round(230 + c.severity * 45);
  const enemyMaxShields = Math.round(170 + c.severity * 35);
  const initialIntent = rollEnemyIntent(true, 1);

  return {
    id: randomId('bat_crisis'),
    nodeId: 'crisis_boss',
    nodeName: c.targetName,
    enemyName: `Vaisseau-Mère · ${c.title}`,
    enemyClass: `Boss de Crise Galactique (Sévérité ${c.severity}/5)`,
    isBoss: true,
    isCrisisBoss: true,
    danger: Math.min(5, c.severity),
    round: 1,
    playerHull,
    playerMaxHull,
    playerShields,
    playerMaxShields,
    enemyHull: enemyMaxHull,
    enemyMaxHull,
    enemyShields: enemyMaxShields,
    enemyMaxShields,
    enemyWeaponPower: 26 + c.severity * 5,
    enemyIntent: initialIntent.intent,
    enemyIntentLabel: initialIntent.label,
    scannedWeaknessTurns: 0,
    usedCrewAbilities: [],
    torpedoes: 5,
    cloakedTurns: 0,
    cloakCooldown: 0,
    powerMode: 'balanced',
    combatLog: [
      `Assaut final contre le vaisseau-mère de la crise « ${c.title} » ! Une victoire ici met fin immédiatement à la crise avec un double butin !`,
    ],
    status: 'active',
  };
}

export function useCrewBattleAbility(state: GameState, station: BridgeStation): GameState {
  const b = state.activeBattle;
  if (!b || b.status !== 'active') return state;
  const used = b.usedCrewAbilities || [];
  if (used.includes(station)) return state;
  const member = state.crew.find((c) => c.station === station);
  if (!member) return state;

  let playerHull = b.playerHull;
  let playerShields = b.playerShields;
  let enemyHull = b.enemyHull;
  let enemyShields = b.enemyShields;
  let torpedoes = b.torpedoes;
  let scannedWeaknessTurns = b.scannedWeaknessTurns || 0;
  let cloakCooldown = b.cloakCooldown;
  let note = '';

  const powerBonus = 1 + member.level * 0.08 + member.skill * 0.005;

  if (station === 'tactical') {
    const dmg = Math.round(42 * powerBonus);
    const abs = Math.min(enemyShields, dmg);
    enemyShields -= abs;
    enemyHull = Math.max(1, enemyHull - (dmg - abs));
    note = `${member.name} (Tactique) lance un Barrage de Précision : ${dmg} dégâts instantanés !`;
  } else if (station === 'engineering') {
    const sGain = Math.round(b.playerMaxShields * 0.45);
    const hGain = Math.round(b.playerMaxHull * 0.16);
    playerShields = Math.min(b.playerMaxShields, playerShields + sGain);
    playerHull = Math.min(b.playerMaxHull, playerHull + hGain);
    note = `${member.name} (Ingénierie) active la Surcharge Déflectrice (+${sGain} boucliers, +${hGain} coque) !`;
  } else if (station === 'science') {
    scannedWeaknessTurns = 2;
    const drain = Math.round(enemyShields * 0.3);
    enemyShields = Math.max(0, enemyShields - drain);
    note = `${member.name} (Science) expose les failles du réacteur ennemi (-${drain} boucliers ennemis, +35 % dégâts pendant 2 tours) !`;
  } else if (station === 'medical') {
    const hGain = Math.round(b.playerMaxHull * 0.22);
    playerHull = Math.min(b.playerMaxHull, playerHull + hGain);
    torpedoes += 1;
    note = `${member.name} (Médical) distribue des stimulants d’urgence (+${hGain} coque stabilisée, +1 torpille chargée) !`;
  } else {
    torpedoes += 2;
    cloakCooldown = 0;
    note = `${member.name} (Second) coordonne la passerelle (+2 torpilles à photons & recharge immédiate d’occultation) !`;
  }

  return {
    ...state,
    activeBattle: {
      ...b,
      playerHull,
      playerShields,
      enemyHull,
      enemyShields,
      torpedoes,
      scannedWeaknessTurns,
      cloakCooldown,
      usedCrewAbilities: [...used, station],
      combatLog: [note, ...b.combatLog].slice(0, 10),
    },
  };
}

export function setBattlePowerMode(state: GameState, mode: CombatPowerMode): GameState {
  if (!state.activeBattle || state.activeBattle.status !== 'active') return state;
  return {
    ...state,
    activeBattle: {
      ...state.activeBattle,
      powerMode: mode,
    },
  };
}

export function executeBattleAction(
  state: GameState,
  action: 'phaser' | 'torpedo' | 'shields' | 'cloak' | 'board' | 'retreat'
): GameState {
  const b = state.activeBattle;
  if (!b || b.status !== 'active') return state;

  const shipPower = getShipPowerScore(state);
  const globalMods = getGlobalGameplayModifiers(state);
  const duoCombatPct = getCrewDuoSynergies(state.crew).reduce((s, d) => s + (d.combatPct || 0), 0);
  const mpBonuses = getMegaprojectBonuses(state.colony?.starbase);
  const hasOverclock = (state.blackMarketGear || []).includes('overclocked_phasers');
  const hasCloakGear = (state.blackMarketGear || []).includes('cloaking_device');
  const weaknessMult = (b.scannedWeaknessTurns || 0) > 0 ? 1.35 : 1;
  const weaponMult =
    (b.powerMode === 'weapons' ? 1.35 : 1) *
    (hasOverclock ? 1.18 : 1) *
    (b.cloakedTurns > 0 ? 1.6 : 1) *
    weaknessMult *
    (1 + duoCombatPct / 100) *
    (mpBonuses.hasOrbitalCitadel ? 1.35 : 1) *
    globalMods.combatPowerMult;
  const shieldRegenMult = b.powerMode === 'shields' ? 1.45 : 1;
  const evadeChance =
    (b.powerMode === 'engines' ? 0.34 : 0.1) + (b.cloakedTurns > 0 ? 0.75 : 0);

  let playerHull = b.playerHull;
  let playerShields = b.playerShields;
  let enemyHull = b.enemyHull;
  let enemyShields = b.enemyShields;
  let torpedoes = b.torpedoes;
  let cloakedTurns = b.cloakedTurns;
  let cloakCooldown = Math.max(0, b.cloakCooldown - 1);
  let scannedWeaknessTurns = Math.max(0, (b.scannedWeaknessTurns || 0) - 1);
  const logs: string[] = [];

  if (action === 'retreat') {
    const retiredBattle: TacticalBattleState = {
      ...b,
      status: 'retreated',
      combatLog: ['Distorsion d’urgence enclenchée — désengagement sécurisé du vecteur de combat.', ...b.combatLog].slice(0, 10),
      rewardSummary: 'Désengagement réussi sans perte majeure de coque.',
    };
    const nextShip = state.ship
      ? { ...state.ship, hull: Math.max(15, Math.min(state.ship.maxHull, playerHull)) }
      : null;
    return {
      ...state,
      ship: nextShip,
      activeBattle: retiredBattle,
    };
  }

  let captured = false;

  if (action === 'cloak') {
    if (!hasCloakGear || cloakCooldown > 0) return state;
    cloakedTurns = 2;
    cloakCooldown = 4;
    logs.push('Occultation phasique activée ! Votre vaisseau disparaît des capteurs ennemis (+60 % sur la prochaine frappe).');
  } else if (action === 'phaser') {
    const rawDmg = Math.round((24 + shipPower * 0.24 + state.officer.stats.tactics * 0.4) * weaponMult);
    const absorbed = Math.min(enemyShields, rawDmg);
    enemyShields -= absorbed;
    const hullDmg = rawDmg - absorbed;
    enemyHull = Math.max(0, enemyHull - hullDmg);
    if (cloakedTurns > 0) cloakedTurns = 0;
    logs.push(
      `Salve de phaseurs sur ${b.enemyName} : ${rawDmg} dégâts totaux (${absorbed} boucliers, ${hullDmg} coque).`
    );
  } else if (action === 'torpedo') {
    if (torpedoes <= 0) return state;
    torpedoes -= 1;
    const rawDmg = Math.round((44 + shipPower * 0.3 + state.officer.stats.tactics * 0.55) * weaponMult);
    const directHull = Math.round(rawDmg * 0.45);
    const shieldPart = rawDmg - directHull;
    const absorbed = Math.min(enemyShields, shieldPart);
    enemyShields -= absorbed;
    const totalHullDmg = directHull + (shieldPart - absorbed);
    enemyHull = Math.max(0, enemyHull - totalHullDmg);
    if (cloakedTurns > 0) cloakedTurns = 0;
    logs.push(
      `Impact de torpilles à photons sur ${b.enemyName} (${absorbed} boucliers, ${totalHullDmg} dégâts perforants à la coque) !`
    );
  } else if (action === 'shields') {
    const shieldGain = Math.round(b.playerMaxShields * 0.34 * shieldRegenMult);
    const hullPatch = Math.round(b.playerMaxHull * 0.08);
    playerShields = Math.min(b.playerMaxShields, playerShields + shieldGain);
    playerHull = Math.min(b.playerMaxHull, playerHull + hullPatch);
    logs.push(`L’ingénierie renforce les déflecteurs (+${shieldGain} boucliers) et colmate +${hullPatch} de coque.`);
  } else if (action === 'board') {
    const enemyShieldPct = enemyShields / Math.max(1, b.enemyMaxShields);
    if (enemyShieldPct > 0.3) return state;
    const boardChance = Math.min(
      92,
      48 +
        Math.round(state.officer.stats.tactics * 0.45) +
        (b.powerMode === 'engines' ? 14 : 0) +
        (enemyHull / Math.max(1, b.enemyMaxHull) < 0.45 ? 18 : 0)
    );
    if (Math.random() * 100 <= boardChance) {
      captured = true;
      enemyHull = 0;
      logs.push(`L’équipe d’abordage a pris la passerelle de ${b.enemyName} ! Vaisseau capturé intact pour une prime massive !`);
    } else {
      const dmg = Math.round(18 + state.officer.stats.tactics * 0.3);
      enemyHull = Math.max(1, enemyHull - dmg);
      logs.push(`L’équipe d’abordage a saboté le pont 4 (-${dmg} coque ennemie) avant de se téléporter sous les tirs.`);
    }
  }

  // Vérification victoire / capture
  if (enemyHull <= 0 || captured) {
    const q = QUADRANTS.find((x) => x.id === state.currentQuadrant) || QUADRANTS[0];
    const captureMult = captured ? 1.55 : 1;
    const crisisMult = b.isCrisisBoss ? 1.8 : 1;
    const variety = hydrateVarietyState(state);
    const credReward = b.isNemesisBattle
      ? Math.round(variety.nemesis.bountyCredits * captureMult)
      : Math.round((b.isBoss ? 2400 : 880) * q.rewardMultiplier * (0.8 + b.danger * 0.25) * captureMult * crisisMult);
    const xpReward = Math.round((b.isBoss ? 260 : 125) * q.rewardMultiplier * captureMult);
    const tritGain = Math.round((b.isBoss ? 8 : 3) * captureMult);
    const isoGain = Math.round((b.isBoss ? 5 : 2) * captureMult);

    let officer = {
      ...state.officer,
      credits: state.officer.credits + credReward,
      standing: state.officer.standing + (b.isBoss ? 85 : 32),
      morale: Math.min(100, state.officer.morale + 8),
      careerStats: {
        ...state.officer.careerStats,
        battlesWon: state.officer.careerStats.battlesWon + 1,
        peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + credReward),
      },
    };
    officer = grantOfficerXp(officer, xpReward, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

    const resources = { ...state.resources };
    const cap = getCargoCapacity(state);
    const addT = Math.min(tritGain, Math.max(0, cap - getCargoUsed(resources)));
    resources.tritanium += addT;
    const addI = Math.min(isoGain, Math.max(0, cap - getCargoUsed(resources)));
    resources.isolinear += addI;

    let discoveredArtifacts = [...state.discoveredArtifacts];
    let relicText = '';
    if (b.isBoss) {
      const remaining = PRECURSOR_ARTIFACTS.filter((a) => !discoveredArtifacts.includes(a.id));
      if (remaining.length > 0) {
        const relic = pickRandom(remaining);
        discoveredArtifacts = [...discoveredArtifacts, relic.id];
        relicText = ` · Relique précurseur récupérée : ${relic.name} !`;
      }
    }

    const nextShip = state.ship
      ? {
          ...state.ship,
          hull: Math.max(10, Math.min(state.ship.maxHull, playerHull)),
          shields: Math.min(state.ship.maxShields, playerShields),
        }
      : null;

    const rewardSummary = `${captured ? 'PRISE CAPTURÉE ! ' : 'VICTOIRE ! '}+${credReward.toLocaleString('fr-FR')} CR · +${xpReward} XP · +${addT} Tri · +${addI} Iso${relicText}${
      b.isNemesisBattle ? ' · Némésis affaibli : recrutement disponible dans Galaxie & Défis !' : ''
    }`;

    const finishedBattle: TacticalBattleState = {
      ...b,
      playerHull,
      playerShields,
      enemyHull: 0,
      enemyShields: 0,
      torpedoes,
      status: captured ? 'captured' : 'victory',
      rewardSummary,
      combatLog: [rewardSummary, ...logs, ...b.combatLog].slice(0, 10),
    };

    const crewXpAward = Math.round((b.isBoss ? 120 : 65) * globalMods.crewXpMult);
    const crewRes = grantCrewXpToRoster(state.crew, crewXpAward, true);

    const nextVariety = b.isNemesisBattle
      ? {
          ...variety,
          nemesisDefeatedTotal: variety.nemesisDefeatedTotal + 1,
          nemesis: {
            ...variety.nemesis,
            defeatsCount: variety.nemesis.defeatsCount + 1,
            threat: 12,
            status: 'weakened' as const,
            lastAction: captured
              ? 'Vaisseau capturé par abordage ! Prêt à être recruté sur votre passerelle.'
              : 'Vaincu en duel spatial tactique ! Vous pouvez désormais le recruter.',
          },
        }
      : state.variety;

    let nextState: GameState = evaluateAchievements({
      ...state,
      officer,
      crew: crewRes.crew,
      ship: nextShip,
      resources,
      discoveredArtifacts,
      activeCrisis: b.isCrisisBoss ? null : state.activeCrisis,
      addictive: {
        ...state.addictive,
        cratesReady: state.addictive.cratesReady + (b.isNemesisBattle || b.isCrisisBoss ? 1 : 0),
      },
      variety: nextVariety,
      activeBattle: finishedBattle,
    });

    if (b.isNemesisBattle || b.isCrisisBoss) {
      nextState = applyMarketShock(nextState, {
        title: b.isCrisisBoss ? 'Crise Galactique écrasée !' : `Némésis ${variety.nemesis.name} neutralisé`,
        summary: 'La sécurisation des routes dope Lignes Nova (+11 %) et Syndicat Auric (+8 %).',
        instantPct: { nova_starlines: 11, auric_syndicate: 8, aegis_defense: -5 },
        persistentMonths: 2,
        persistentDrift: { nova_starlines: 0.04 },
      });
    }

    return {
      ...nextState,
      log: addLog(
        nextState,
        'combat',
        `${captured ? 'Capture de' : 'Victoire contre'} ${b.enemyName}`,
        rewardSummary
      ),
    };
  }

  // Riposte ennemie selon son intention annoncée !
  const intent = b.enemyIntent || 'beam';
  if (intent === 'shield_boost') {
    const regen = Math.round(b.enemyMaxShields * 0.28);
    enemyShields = Math.min(b.enemyMaxShields, enemyShields + regen);
    logs.push(`${b.enemyName} exécute son manœuvre défensive et régénère +${regen} boucliers !`);
  } else if (cloakedTurns > 0) {
    cloakedTurns -= 1;
    logs.push(`${b.enemyName} balaye le vide à l’aveugle — votre occultation esquive totalement sa salve !`);
  } else if (Math.random() < evadeChance) {
    logs.push(`Les manœuvres d’esquive de la barre évitent l’attaque (${intent === 'heavy_plasma' ? 'Rayon Plasma Massif' : 'disrupteurs'}) de ${b.enemyName} !`);
  } else {
    const intentMult = intent === 'heavy_plasma' ? 1.65 : intent === 'disruptor_jam' ? 1.1 : 1;
    const incoming = Math.round(
      b.enemyWeaponPower * intentMult * (0.88 + Math.random() * 0.24) * (b.powerMode === 'shields' ? 0.68 : 1)
    );
    if (intent === 'disruptor_jam') {
      const pierceHull = Math.round(incoming * 0.35);
      const shieldPart = incoming - pierceHull;
      const sAbs = Math.min(playerShields, shieldPart);
      playerShields -= sAbs;
      const hDmg = pierceHull + (shieldPart - sAbs);
      playerHull = Math.max(0, playerHull - hDmg);
      logs.push(`${b.enemyName} tire une salve disruptrice (${sAbs} boucliers, ${hDmg} dégâts perforants coque) !`);
    } else {
      const sAbs = Math.min(playerShields, incoming);
      playerShields -= sAbs;
      const hDmg = incoming - sAbs;
      playerHull = Math.max(0, playerHull - hDmg);
      logs.push(
        `${b.enemyName} ${intent === 'heavy_plasma' ? 'déchaîne son RAYON PLASMA MASSIF' : 'riposte'} pour ${incoming} dégâts (${sAbs} boucliers, ${hDmg} coque).`
      );
    }
  }

  if (b.powerMode === 'shields' && playerHull > 0) {
    const trickle = Math.round(b.playerMaxShields * 0.08);
    playerShields = Math.min(b.playerMaxShields, playerShields + trickle);
  }

  if (playerHull <= 0) {
    const nextShip = state.ship ? { ...state.ship, hull: Math.max(15, Math.round(state.ship.maxHull * 0.2)), shields: 0 } : null;
    const officer = {
      ...state.officer,
      health: Math.max(25, state.officer.health - 12),
      morale: Math.max(20, state.officer.morale - 10),
    };
    const defeatBattle: TacticalBattleState = {
      ...b,
      playerHull: 0,
      playerShields: 0,
      enemyHull,
      enemyShields,
      torpedoes,
      status: 'defeat',
      rewardSummary: 'Coque critique ! Le pilote automatique d’urgence vous a ramené en espace allié pour réparations.',
      combatLog: ['Coque critique — saut de distorsion d’urgence déclenché pour sauver l’équipage !', ...logs, ...b.combatLog].slice(0, 10),
    };
    const nextState: GameState = {
      ...state,
      officer,
      ship: nextShip,
      activeBattle: defeatBattle,
    };
    return {
      ...nextState,
      log: addLog(
        nextState,
        'combat',
        `Retraite d’urgence face à ${b.enemyName}`,
        'Coque tombée à un seuil critique durant l’affrontement ; vaisseau rapatrié en cale sèche pour réparations.'
      ),
    };
  }

  const nextIntent = rollEnemyIntent(b.isBoss, enemyShields / Math.max(1, b.enemyMaxShields));

  return {
    ...state,
    activeBattle: {
      ...b,
      round: b.round + 1,
      playerHull,
      playerShields,
      enemyHull,
      enemyShields,
      enemyIntent: nextIntent.intent,
      enemyIntentLabel: nextIntent.label,
      scannedWeaknessTurns,
      torpedoes,
      cloakedTurns,
      cloakCooldown,
      combatLog: [...logs, ...b.combatLog].slice(0, 10),
    },
  };
}

// ---------- 5. CODEX GALACTIQUE & HAUTS FAITS DYNASTIQUES ----------

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  dynastyBonusLabel: string;
  check: (s: GameState) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_commission',
    title: 'Maître à bord',
    description: 'Construisez ou achetez votre propre vaisseau personnel au Chantier spatial.',
    dynastyBonusLabel: '+3 % puissance de combat navale',
    check: (s) => Boolean(s.ship),
  },
  {
    id: 'colony_pioneer',
    title: 'Fondateur de monde',
    description: 'Quittez le service actif et établissez votre propre colonie planétaire.',
    dynastyBonusLabel: '+4 % rendement colonial',
    check: (s) => Boolean(s.colony),
  },
  {
    id: 'orbital_tycoon',
    title: 'Architecte orbital',
    description: 'Construisez une base spatiale orbitale au-dessus de votre monde colonial.',
    dynastyBonusLabel: '+5 % revenus de base spatiale',
    check: (s) => Boolean(s.colony?.starbase),
  },
  {
    id: 'multi_world',
    title: 'Fédération interstellaire',
    description: 'Reliez au moins 1 avant-poste frontalier à votre réseau colonial principal.',
    dynastyBonusLabel: '+150 CR/mois d’allocation dynastique',
    check: (s) => (s.secondaryColonies?.length || 0) >= 1,
  },
  {
    id: 'ace_tactician',
    title: 'As tactique',
    description: 'Remportez 3 batailles spatiales à travers la galaxie.',
    dynastyBonusLabel: '+5 % puissance de combat',
    check: (s) => s.officer.careerStats.battlesWon >= 3,
  },
  {
    id: 'research_pioneer',
    title: 'Visionnaire quantique',
    description: 'Débloquez 3 technologies dans le Laboratoire dynastique.',
    dynastyBonusLabel: '+8 % gain d’XP officier',
    check: (s) => (s.researchedTechs?.length || 0) >= 3,
  },
  {
    id: 'grand_diplomat',
    title: 'Artisan de la paix',
    description: 'Ratifiez un pacte commercial ou une alliance stratégique avec une faction galactique.',
    dynastyBonusLabel: '+5 % revenus mensuels',
    check: (s) => (s.factions || []).some((f) => f.treaty !== 'none'),
  },
  {
    id: 'market_mogul',
    title: 'Magnat de la Bourse galactique',
    description: 'Détenez au moins 20 actions d’entreprises à la Bourse galactique.',
    dynastyBonusLabel: '+10 % dividendes boursiers',
    check: (s) => (s.stocks || []).reduce((sum, st) => sum + st.sharesOwned, 0) >= 20,
  },
  {
    id: 'relic_hunter',
    title: 'Conservateur des Anciens',
    description: 'Récupérez au moins 2 artefacts précurseurs.',
    dynastyBonusLabel: '+4 % maîtrise globale',
    check: (s) => s.discoveredArtifacts.length >= 2,
  },
  {
    id: 'dynasty_legacy',
    title: 'Lignée stellaire éternelle',
    description: 'Transmettez le commandement à un héritier de Génération 2 ou plus.',
    dynastyBonusLabel: '+300 CR/mois d’allocation dynastique',
    check: (s) => s.officer.generation >= 2,
  },
];

export function evaluateAchievements(state: GameState): GameState {
  const existing = new Set(state.unlockedAchievements || []);
  const newlyUnlocked: AchievementDef[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (!existing.has(ach.id) && ach.check(state)) {
      existing.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length === 0) return state;

  let next: GameState = {
    ...state,
    unlockedAchievements: Array.from(existing),
  };

  for (const ach of newlyUnlocked) {
    next = {
      ...next,
      officer: {
        ...next.officer,
        standing: next.officer.standing + 25,
      },
      log: addLog(
        next,
        'career',
        `Trophée débloqué : ${ach.title}`,
        `${ach.description} Bonus dynastique permanent actif : ${ach.dynastyBonusLabel}.`
      ),
    };
  }
  return next;
}

export function getDynastyAchievementBonus(state: GameState) {
  const unlocked = new Set(state.unlockedAchievements || []);
  return {
    shipPowerMult: 1 + (unlocked.has('first_commission') ? 0.03 : 0) + (unlocked.has('ace_tactician') ? 0.05 : 0),
    colonyYieldMult: 1 + (unlocked.has('colony_pioneer') ? 0.04 : 0),
    starbaseMult: 1 + (unlocked.has('orbital_tycoon') ? 0.05 : 0),
    xpMult: 1 + (unlocked.has('research_pioneer') ? 0.08 : 0),
    dividendMult: 1 + (unlocked.has('market_mogul') ? 0.1 : 0),
    stipendCredits: (unlocked.has('multi_world') ? 150 : 0) + (unlocked.has('dynasty_legacy') ? 300 : 0),
  };
}
