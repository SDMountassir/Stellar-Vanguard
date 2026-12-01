import { PRECURSOR_ARTIFACTS, RESOURCES, pickRandom, randomId } from './data';
import { addLog, getCargoCapacity, getCargoUsed, grantOfficerXp } from './engine';
import { evaluateAchievements } from './advancedSystems';
import { getEffectiveRankIndex } from './varietySystems';
import {
  AddictiveState,
  BountyMetric,
  BountyTask,
  GameState,
  ResourceId,
  SalvageCell,
  SalvageDiveState,
} from './types';

// ---------- 1. INITIALIZATION & BOUNTY SYSTEM ----------

const BOUNTY_TEMPLATES: {
  metric: BountyMetric;
  title: string;
  description: string;
  targetDelta: number;
  rewardCredits: number;
  rewardXp: number;
  rewardResource?: { id: ResourceId; qty: number };
}[] = [
  {
    metric: 'dives',
    title: 'Récupération sur épave',
    description: 'Revenez avec un butin d’une plongée sur épave spatiale.',
    targetDelta: 1,
    rewardCredits: 650,
    rewardXp: 75,
    rewardResource: { id: 'tritanium', qty: 3 },
  },
  {
    metric: 'dabo_spins',
    title: 'Flambeur de la Promenade',
    description: 'Jouez 3 tours sur la Roue Dabo Quantique de la Cantina.',
    targetDelta: 3,
    rewardCredits: 550,
    rewardXp: 65,
    rewardResource: { id: 'deuterium', qty: 4 },
  },
  {
    metric: 'charted',
    title: 'Cartographe de la frontière',
    description: 'Scannez ou cartographiez 2 systèmes inexplorés sur la Carte stellaire.',
    targetDelta: 2,
    rewardCredits: 700,
    rewardXp: 90,
    rewardResource: { id: 'biosamples', qty: 2 },
  },
  {
    metric: 'battles',
    title: 'Engagement tactique',
    description: 'Remportez 1 combat spatial tactique contre des hostiles ou un boss.',
    targetDelta: 1,
    rewardCredits: 900,
    rewardXp: 110,
    rewardResource: { id: 'isolinear', qty: 2 },
  },
  {
    metric: 'stocks',
    title: 'Expansion de portefeuille',
    description: 'Acquérez 5 actions supplémentaires à la Bourse galactique.',
    targetDelta: 5,
    rewardCredits: 750,
    rewardXp: 80,
    rewardResource: { id: 'dilithium', qty: 2 },
  },
  {
    metric: 'harvests',
    title: 'Quota exo-agricole',
    description: 'Récoltez 1 exo-culture mûre dans votre colonie planétaire.',
    targetDelta: 1,
    rewardCredits: 600,
    rewardXp: 70,
    rewardResource: { id: 'duranium', qty: 4 },
  },
  {
    metric: 'techs',
    title: 'Percée de laboratoire',
    description: 'Recherchez 1 nouvelle technologie au Laboratoire dynastique.',
    targetDelta: 1,
    rewardCredits: 1100,
    rewardXp: 120,
    rewardResource: { id: 'isolinear', qty: 3 },
  },
];

export function getMetricCurrentValue(state: GameState, metric: BountyMetric): number {
  const add = state.addictive;
  switch (metric) {
    case 'battles':
      return state.officer.careerStats.battlesWon;
    case 'charted':
      return state.officer.careerStats.sectorsCharted;
    case 'dives':
      return add?.totalDivesCompleted || 0;
    case 'dabo_spins':
      return add?.totalDaboSpins || 0;
    case 'stocks':
      return (state.stocks || []).reduce((s, st) => s + st.sharesOwned, 0);
    case 'harvests':
      return state.officer.careerStats.cropsHarvested;
    case 'techs':
      return (state.researchedTechs || []).length;
  }
}

function makeBountyFromTemplate(
  tpl: (typeof BOUNTY_TEMPLATES)[number],
  baseline: number
): BountyTask {
  return {
    id: randomId('bnt'),
    title: tpl.title,
    description: tpl.description,
    metric: tpl.metric,
    targetDelta: tpl.targetDelta,
    baseline,
    rewardCredits: tpl.rewardCredits,
    rewardXp: tpl.rewardXp,
    rewardResource: tpl.rewardResource ? { ...tpl.rewardResource } : undefined,
  };
}

export function createInitialAddictiveState(): AddictiveState {
  // Starter bounties immediately playable on turn 1
  const starterTemplates = [
    BOUNTY_TEMPLATES[0], // Salvage Dive
    BOUNTY_TEMPLATES[1], // Quantum Dabo
    BOUNTY_TEMPLATES[2], // Chart 2 Systems
  ];
  return {
    feverMeter: 20,
    cantinaStreak: 0,
    bountyStreak: 0,
    bountiesCompletedTotal: 0,
    cratesReady: 1, // Welcome Supply Crate to hook the player right away!
    precursorShards: 0,
    totalDivesCompleted: 0,
    totalDaboSpins: 0,
    totalJackpots: 0,
    activeBounties: starterTemplates.map((t) =>
      makeBountyFromTemplate(t, t.metric === 'charted' ? 2 : 0)
    ),
    activeDive: null,
  };
}

export function hydrateAddictiveState(existing: AddictiveState | undefined, state: Partial<GameState>): AddictiveState {
  if (!existing) {
    const fresh = createInitialAddictiveState();
    const charted = state.officer?.careerStats?.sectorsCharted ?? 2;
    fresh.activeBounties = fresh.activeBounties.map((b) =>
      b.metric === 'charted' ? { ...b, baseline: charted } : b
    );
    return fresh;
  }
  return {
    ...createInitialAddictiveState(),
    ...existing,
    activeBounties:
      existing.activeBounties && existing.activeBounties.length > 0
        ? existing.activeBounties
        : createInitialAddictiveState().activeBounties,
  };
}

export function getBountyProgress(state: GameState, bounty: BountyTask): { current: number; target: number; complete: boolean } {
  const rawVal = getMetricCurrentValue(state, bounty.metric);
  const delta = Math.max(0, rawVal - bounty.baseline);
  return {
    current: Math.min(bounty.targetDelta, delta),
    target: bounty.targetDelta,
    complete: delta >= bounty.targetDelta,
  };
}

export function getStreakMultiplier(bountyStreak: number): number {
  return 1 + Math.min(5, bountyStreak) * 0.15; // up to 1.75x
}

export function claimBounty(state: GameState, bountyId: string): GameState | null {
  const add = state.addictive;
  const bounty = add.activeBounties.find((b) => b.id === bountyId);
  if (!bounty) return null;
  const prog = getBountyProgress(state, bounty);
  if (!prog.complete) return null;

  const nextStreak = add.bountyStreak + 1;
  const nextCompleted = add.bountiesCompletedTotal + 1;
  const mult = getStreakMultiplier(add.bountyStreak);
  const creditsGain = Math.round(bounty.rewardCredits * mult);
  const xpGain = Math.round(bounty.rewardXp * mult);
  const earnedCrate = nextCompleted % 2 === 0 ? 1 : 0;

  let officer = {
    ...state.officer,
    credits: state.officer.credits + creditsGain,
    standing: state.officer.standing + 15,
    careerStats: {
      ...state.officer.careerStats,
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + creditsGain),
    },
  };
  officer = grantOfficerXp(officer, xpGain, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  const resources = { ...state.resources };
  let resNote = '';
  if (bounty.rewardResource) {
    const cap = getCargoCapacity(state);
    const space = Math.max(0, cap - getCargoUsed(resources));
    const addable = Math.min(bounty.rewardResource.qty, space);
    if (addable > 0) {
      resources[bounty.rewardResource.id] += addable;
      resNote = ` · +${addable} ${RESOURCES[bounty.rewardResource.id].name}`;
    }
  }

  // Replace claimed bounty with a fresh one not currently active (skip harvests if no colony yet)
  const existingMetrics = new Set(add.activeBounties.filter((b) => b.id !== bountyId).map((b) => b.metric));
  const pool = BOUNTY_TEMPLATES.filter((t) => {
    if (existingMetrics.has(t.metric)) return false;
    if (t.metric === 'harvests' && !state.colony) return false;
    if (t.metric === 'techs' && (state.researchedTechs?.length || 0) >= 8) return false;
    return true;
  });
  const nextTpl = pool.length > 0 ? pickRandom(pool) : pickRandom(BOUNTY_TEMPLATES.slice(0, 4));
  const nextBounty = makeBountyFromTemplate(nextTpl, getMetricCurrentValue(state, nextTpl.metric));

  const nextAdd: AddictiveState = {
    ...add,
    bountyStreak: nextStreak,
    bountiesCompletedTotal: nextCompleted,
    cratesReady: add.cratesReady + earnedCrate,
    activeBounties: add.activeBounties.map((b) => (b.id === bountyId ? nextBounty : b)),
  };

  const next: GameState = evaluateAchievements({
    ...state,
    officer,
    resources,
    addictive: nextAdd,
  });

  return {
    ...next,
    log: addLog(
      next,
      'career',
      `Prime réclamée : ${bounty.title} (Série ×${nextStreak})`,
      `Perçu +${creditsGain.toLocaleString('fr-FR')} CR · +${xpGain} XP${resNote}${
        earnedCrate > 0 ? ' · BONUS : Caisse de ravitaillement débloquée !' : ''
      }`
    ),
  };
}

// ---------- 2. STARFLEET SUPPLY CRATES & PRECURSOR SHARD FORGE ----------

export interface CrateDropResult {
  rarity: 'Standard' | 'Rare' | 'Epic' | 'Precursor Gold';
  headline: string;
  details: string;
}

export function openSupplyCrate(state: GameState): { next: GameState; drop: CrateDropResult } | null {
  if (state.addictive.cratesReady <= 0) return null;

  const roll = Math.random() * 100;
  let rarity: CrateDropResult['rarity'] = 'Standard';
  if (roll >= 93) rarity = 'Precursor Gold';
  else if (roll >= 75) rarity = 'Epic';
  else if (roll >= 42) rarity = 'Rare';

  let credits = 0;
  let xp = 0;
  let skillPts = 0;
  let shards = 0;
  let resId: ResourceId = 'tritanium';
  let resQty = 0;
  let unlockedRelicName: string | null = null;
  let discoveredArtifacts = [...state.discoveredArtifacts];

  const effRank = getEffectiveRankIndex(state.officer);
  if (rarity === 'Standard') {
    credits = 550 + effRank * 120;
    xp = 65;
    resId = pickRandom(['duranium', 'tritanium', 'deuterium']);
    resQty = 4;
  } else if (rarity === 'Rare') {
    credits = 1150 + effRank * 180;
    xp = 120;
    resId = pickRandom(['dilithium', 'isolinear', 'biosamples']);
    resQty = 4;
    shards = 1;
  } else if (rarity === 'Epic') {
    credits = 2100 + effRank * 260;
    xp = 190;
    skillPts = 1;
    resId = 'isolinear';
    resQty = 5;
    shards = 1;
  } else {
    credits = 3600 + effRank * 350;
    xp = 280;
    skillPts = 2;
    resId = 'dilithium';
    resQty = 6;
    const unowned = PRECURSOR_ARTIFACTS.filter((a) => !discoveredArtifacts.includes(a.id));
    if (unowned.length > 0) {
      const relic = pickRandom(unowned);
      discoveredArtifacts = [...discoveredArtifacts, relic.id];
      unlockedRelicName = relic.name;
    } else {
      shards = 2;
    }
  }

  let officer = {
    ...state.officer,
    credits: state.officer.credits + credits,
    skillPoints: state.officer.skillPoints + skillPts,
    morale: Math.min(100, state.officer.morale + 6),
    careerStats: {
      ...state.officer.careerStats,
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + credits),
    },
  };
  officer = grantOfficerXp(officer, xp, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  const resources = { ...state.resources };
  const cap = getCargoCapacity(state);
  const addable = Math.min(resQty, Math.max(0, cap - getCargoUsed(resources)));
  resources[resId] += addable;

  const CRATE_RARITY_FR: Record<CrateDropResult['rarity'], string> = {
    Standard: 'Standard',
    Rare: 'Rare',
    Epic: 'Épique',
    'Precursor Gold': 'Or Précurseur',
  };

  const parts = [
    `+${credits.toLocaleString('fr-FR')} CR`,
    `+${xp} XP`,
    addable > 0 ? `+${addable} ${RESOURCES[resId].name}` : null,
    skillPts > 0 ? `+${skillPts} point${skillPts > 1 ? 's' : ''} de compétence` : null,
    shards > 0 ? `+${shards} fragment${shards > 1 ? 's' : ''} Précurseur` : null,
    unlockedRelicName ? `RELIQUE : ${unlockedRelicName}` : null,
  ].filter(Boolean);

  const drop: CrateDropResult = {
    rarity,
    headline: `Caisse de ravitaillement ${CRATE_RARITY_FR[rarity]} ouverte !`,
    details: parts.join(' · '),
  };

  const next: GameState = evaluateAchievements({
    ...state,
    officer,
    resources,
    discoveredArtifacts,
    addictive: {
      ...state.addictive,
      cratesReady: state.addictive.cratesReady - 1,
      precursorShards: state.addictive.precursorShards + shards,
    },
  });

  return {
    next: {
      ...next,
      log: addLog(next, 'economy', drop.headline, drop.details),
    },
    drop,
  };
}

export function forgePrecursorRelicFromShards(state: GameState): { next: GameState; summary: string } | null {
  if (state.addictive.precursorShards < 3) return null;

  const remaining = PRECURSOR_ARTIFACTS.filter((a) => !state.discoveredArtifacts.includes(a.id));
  let discoveredArtifacts = [...state.discoveredArtifacts];
  let officer = { ...state.officer };
  let summary = '';

  if (remaining.length > 0) {
    const relic = pickRandom(remaining);
    discoveredArtifacts.push(relic.id);
    officer.standing += 45;
    officer = grantOfficerXp(officer, 150, false);
    summary = `Relique Précurseur forgée : ${relic.name} ! Équipez-la dans la cale sèche du chantier spatial.`;
  } else {
    officer.credits += 3500;
    officer.skillPoints += 2;
    summary = 'Toutes les reliques déjà possédées — 3 fragments convertis en +3 500 CR et +2 points de compétence !';
  }

  const next: GameState = evaluateAchievements({
    ...state,
    officer,
    discoveredArtifacts,
    addictive: {
      ...state.addictive,
      precursorShards: state.addictive.precursorShards - 3,
    },
  });

  return {
    next: {
      ...next,
      log: addLog(next, 'shipyard', 'Forge de fragments Précurseurs activée', summary),
    },
    summary,
  };
}

// ---------- 3. DEEP-SPACE DERELICT SALVAGE DIVE (PUSH-YOUR-LUCK 4×4 GRID) ----------

const DERELICT_NAMES = [
  'SS Dérive d’Éther (Carcasse de cargo)',
  'Épave de pillard Valkyr IX-4',
  'Chambre relais Précurseur 07',
  'Barge coloniale Horizon Doré',
  'Cotre contrebandier Obsidienne',
  'Vanguard Borealis (Coque d’exploration perdue)',
];

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function startSalvageDive(state: GameState, payMode: 'energy' | 'credits'): GameState | null {
  if (state.addictive.activeDive && state.addictive.activeDive.status === 'active') return null;
  if (payMode === 'energy' && state.officer.energy < 15) return null;
  if (payMode === 'credits' && state.officer.credits < 250) return null;

  const rankScale = 1 + getEffectiveRankIndex(state.officer) * 0.18;
  const blueprintCells: Omit<SalvageCell, 'index'>[] = [
    // 3 Plasma Mines
    { kind: 'mine', revealed: false, label: 'Mine à plasma', amount: 0 },
    { kind: 'mine', revealed: false, label: 'Brèche de coque', amount: 0 },
    { kind: 'mine', revealed: false, label: 'Surtension réacteur', amount: 0 },
    // 1 Precursor Shard
    { kind: 'shard', revealed: false, label: 'Fragment Précurseur', amount: 1 },
    // 2 Signal Multipliers (+0.5x each!)
    { kind: 'multiplier', revealed: false, label: 'Multiplicateur +0,5×', amount: 0.5 },
    { kind: 'multiplier', revealed: false, label: 'Multiplicateur +0,5×', amount: 0.5 },
    // 4 Ore Vaults
    { kind: 'ore', revealed: false, label: 'Tritanium', amount: 3, resourceId: 'tritanium' },
    { kind: 'ore', revealed: false, label: 'Dilithium', amount: 2, resourceId: 'dilithium' },
    { kind: 'ore', revealed: false, label: 'Isolinéaire', amount: 2, resourceId: 'isolinear' },
    { kind: 'ore', revealed: false, label: 'Bio-échantillon', amount: 2, resourceId: 'biosamples' },
    // 6 Credit Caches
    { kind: 'credits', revealed: false, label: 'Casier de crédits', amount: Math.round(220 * rankScale) },
    { kind: 'credits', revealed: false, label: 'Casier de crédits', amount: Math.round(280 * rankScale) },
    { kind: 'credits', revealed: false, label: 'Coffre-fort blindé', amount: Math.round(360 * rankScale) },
    { kind: 'credits', revealed: false, label: 'Coffre-fort blindé', amount: Math.round(420 * rankScale) },
    { kind: 'credits', revealed: false, label: 'Coffre du capitaine', amount: Math.round(520 * rankScale) },
    { kind: 'credits', revealed: false, label: 'Coffre du Syndicat', amount: Math.round(640 * rankScale) },
  ];

  const cells: SalvageCell[] = shuffleArray(blueprintCells).map((c, idx) => ({
    ...c,
    index: idx,
  }));

  const shieldSaves =
    1 + (state.officer.stats.engineering >= 26 || (state.ship?.modules.shields || 0) >= 3 ? 1 : 0);
  const scans = 1 + ((state.ship?.modules.sensors || 0) >= 3 ? 1 : 0);

  const dive: SalvageDiveState = {
    id: randomId('dive'),
    derelictName: pickRandom(DERELICT_NAMES),
    cells,
    accumulatedCredits: 0,
    accumulatedResources: {},
    multiplier: 1,
    shardsFound: 0,
    shieldSavesLeft: shieldSaves,
    scansLeft: scans,
    roomsCleared: 0,
    status: 'active',
    lastMessage: '',
  };
  dive.lastMessage = `À bord de ${dive.derelictName}. 3 mines à plasma cachées — utilisez l’Impulsion capteur ou téléportez-vous à tout moment !`;

  const officer = {
    ...state.officer,
    energy: payMode === 'energy' ? state.officer.energy - 15 : state.officer.energy,
    credits: payMode === 'credits' ? state.officer.credits - 250 : state.officer.credits,
  };

  return {
    ...state,
    officer,
    addictive: {
      ...state.addictive,
      activeDive: dive,
    },
  };
}

export function useSalvageScanner(state: GameState): GameState | null {
  const dive = state.addictive.activeDive;
  if (!dive || dive.status !== 'active' || dive.scansLeft <= 0) return null;

  const hiddenMines = dive.cells.filter((c) => c.kind === 'mine' && !c.revealed && !c.flaggedMine);
  if (hiddenMines.length === 0) return null;

  const target = pickRandom(hiddenMines);
  const cells = dive.cells.map((c) =>
    c.index === target.index ? { ...c, flaggedMine: true } : c
  );

  return {
    ...state,
    addictive: {
      ...state.addictive,
      activeDive: {
        ...dive,
        cells,
        scansLeft: dive.scansLeft - 1,
        lastMessage: `Impulsion capteur : mine à plasma verrouillée et désamorcée dans le compartiment #${target.index + 1} !`,
      },
    },
  };
}

export function breachSalvageCell(state: GameState, cellIndex: number): GameState | null {
  const dive = state.addictive.activeDive;
  if (!dive || dive.status !== 'active') return null;
  const cell = dive.cells[cellIndex];
  if (!cell || cell.revealed || cell.flaggedMine) return null;

  const cells = dive.cells.map((c) => (c.index === cellIndex ? { ...c, revealed: true } : c));
  let accumulatedCredits = dive.accumulatedCredits;
  const accumulatedResources = { ...dive.accumulatedResources };
  let multiplier = dive.multiplier;
  let shardsFound = dive.shardsFound;
  let shieldSavesLeft = dive.shieldSavesLeft;
  let roomsCleared = dive.roomsCleared;
  let status: SalvageDiveState['status'] = 'active';
  let lastMessage = '';

  if (cell.kind === 'mine') {
    if (shieldSavesLeft > 0) {
      shieldSavesLeft -= 1;
      lastMessage = `ALERTE ! ${cell.label} déclenchée — le déflecteur personnel a absorbé le souffle (${shieldSavesLeft} bouclier${shieldSavesLeft > 1 ? 's' : ''} restant${shieldSavesLeft > 1 ? 's' : ''}) !`;
    } else {
      status = 'busted';
      accumulatedCredits = 0;
      shardsFound = 0;
      lastMessage = `BRÈCHE DE COQUE ! ${cell.label} a fait sauter le sas ! Le téléporteur d’urgence vous a évacué les mains vides.`;
      // Reveal all remaining mines so player sees the board
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].kind === 'mine') cells[i] = { ...cells[i], revealed: true };
      }
    }
  } else {
    roomsCleared += 1;
    if (cell.kind === 'credits') {
      accumulatedCredits += cell.amount;
      lastMessage = `${cell.label} ouvert : +${cell.amount.toLocaleString('fr-FR')} CR ajoutés au butin !`;
    } else if (cell.kind === 'ore' && cell.resourceId) {
      accumulatedResources[cell.resourceId] = (accumulatedResources[cell.resourceId] || 0) + cell.amount;
      lastMessage = `Chambre à minerai sécurisée : +${cell.amount} ${cell.label} !`;
    } else if (cell.kind === 'multiplier') {
      multiplier = Number((multiplier + cell.amount).toFixed(1));
      lastMessage = `Amplificateur de signal actif ! Multiplicateur de crédits porté à ×${multiplier.toFixed(1)} !`;
    } else if (cell.kind === 'shard') {
      shardsFound += 1;
      lastMessage = 'FRAGMENT PRÉCURSEUR TROUVÉ ! Téléportez-vous en sécurité pour l’ajouter à votre Forge !';
    }

    // All 13 safe rooms cleared -> auto-jackpot cashout bonus!
    if (roomsCleared >= 13) {
      accumulatedCredits += 600;
      const working: GameState = {
        ...state,
        addictive: {
          ...state.addictive,
          activeDive: {
            ...dive,
            cells,
            accumulatedCredits,
            accumulatedResources,
            multiplier,
            shardsFound,
            shieldSavesLeft,
            roomsCleared,
            status: 'active',
            lastMessage: 'NETTOYAGE PARFAIT ! Les 13 compartiments sûrs ont été pillés (+600 CR de bonus parfait) !',
          },
        },
      };
      return cashOutSalvageDive(working);
    }
  }

  return {
    ...state,
    addictive: {
      ...state.addictive,
      activeDive: {
        ...dive,
        cells,
        accumulatedCredits,
        accumulatedResources,
        multiplier,
        shardsFound,
        shieldSavesLeft,
        roomsCleared,
        status,
        lastMessage,
      },
    },
  };
}

export function cashOutSalvageDive(state: GameState): GameState | null {
  const dive = state.addictive.activeDive;
  if (!dive || dive.status !== 'active') return null;

  const totalCredits = Math.round(dive.accumulatedCredits * dive.multiplier);
  const xpGain = 45 + dive.roomsCleared * 12;

  let officer = {
    ...state.officer,
    credits: state.officer.credits + totalCredits,
    careerStats: {
      ...state.officer.careerStats,
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + totalCredits),
    },
  };
  officer = grantOfficerXp(officer, xpGain, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  const resources = { ...state.resources };
  const cap = getCargoCapacity(state);
  const oreNotes: string[] = [];
  for (const [k, qty] of Object.entries(dive.accumulatedResources)) {
    if (!qty) continue;
    const id = k as ResourceId;
    const addable = Math.min(qty, Math.max(0, cap - getCargoUsed(resources)));
    if (addable > 0) {
      resources[id] += addable;
      oreNotes.push(`+${addable} ${RESOURCES[id].name}`);
    }
  }

  const finishedDive: SalvageDiveState = {
    ...dive,
    cells: dive.cells.map((c) => ({ ...c, revealed: true })),
    status: 'cashed_out',
    lastMessage: `Téléportation réussie ! Encaissé +${totalCredits.toLocaleString('fr-FR')} CR (×${dive.multiplier.toFixed(1)})${
      oreNotes.length ? ` · ${oreNotes.join(', ')}` : ''
    }${dive.shardsFound > 0 ? ` · +${dive.shardsFound} fragment${dive.shardsFound > 1 ? 's' : ''} Précurseur` : ''} !`,
  };

  const next: GameState = evaluateAchievements({
    ...state,
    officer,
    resources,
    addictive: {
      ...state.addictive,
      precursorShards: state.addictive.precursorShards + dive.shardsFound,
      totalDivesCompleted: state.addictive.totalDivesCompleted + (dive.roomsCleared > 0 ? 1 : 0),
      activeDive: finishedDive,
    },
  });

  return {
    ...next,
    log: addLog(next, 'away', `Plongée épave : ${dive.derelictName}`, finishedDive.lastMessage),
  };
}

export function clearFinishedDive(state: GameState): GameState {
  return {
    ...state,
    addictive: {
      ...state.addictive,
      activeDive: null,
    },
  };
}

// ---------- 4. PROMENADE CANTINA: QUANTUM DABO WHEEL & VOID-21 ----------

export interface DaboSymbol {
  id: 'relic' | 'crown' | 'warp' | 'dilithium' | 'delta' | 'skull';
  label: string;
  glyph: string;
  tripleMult: number;
}

export const DABO_SYMBOLS: DaboSymbol[] = [
  { id: 'relic', label: 'Précurseur', glyph: '◆', tripleMult: 12 },
  { id: 'crown', label: 'Nébuleuse', glyph: '♛', tripleMult: 7 },
  { id: 'warp', label: 'Cœur Warp', glyph: '⚡', tripleMult: 5 },
  { id: 'dilithium', label: 'Dilithium', glyph: '❖', tripleMult: 3.5 },
  { id: 'delta', label: 'Flotte', glyph: '▲', tripleMult: 2.5 },
  { id: 'skull', label: 'Vide', glyph: '✕', tripleMult: 0 },
];

export interface DaboSpinResult {
  reels: [DaboSymbol, DaboSymbol, DaboSymbol];
  wager: number;
  payout: number;
  netDelta: number;
  wasFever: boolean;
  isJackpot: boolean;
  bonusDrop?: string;
  headline: string;
}

export function spinQuantumDabo(state: GameState, wager: number): { next: GameState; result: DaboSpinResult } | null {
  if (wager <= 0 || state.officer.credits < wager) return null;

  const wasFever = state.addictive.feverMeter >= 100;
  let reels: [DaboSymbol, DaboSymbol, DaboSymbol];

  if (wasFever) {
    // HYPER-FEVER guarantees a high-tier triple or double match!
    const hotPool = DABO_SYMBOLS.slice(0, 4);
    const chosen = pickRandom(hotPool);
    reels = Math.random() < 0.72 ? [chosen, chosen, chosen] : [chosen, chosen, pickRandom(hotPool)];
  } else {
    // Weighted reel pool so hits feel fun and exciting
    const weighted: DaboSymbol[] = [
      DABO_SYMBOLS[0],
      DABO_SYMBOLS[1], DABO_SYMBOLS[1],
      DABO_SYMBOLS[2], DABO_SYMBOLS[2], DABO_SYMBOLS[2],
      DABO_SYMBOLS[3], DABO_SYMBOLS[3], DABO_SYMBOLS[3], DABO_SYMBOLS[3],
      DABO_SYMBOLS[4], DABO_SYMBOLS[4], DABO_SYMBOLS[4], DABO_SYMBOLS[4],
      DABO_SYMBOLS[5], DABO_SYMBOLS[5], DABO_SYMBOLS[5],
    ];
    reels = [pickRandom(weighted), pickRandom(weighted), pickRandom(weighted)];
  }

  let mult = 0;
  let isJackpot = false;
  const [a, b, c] = reels;
  if (a.id === b.id && b.id === c.id && a.id !== 'skull') {
    mult = a.tripleMult;
    isJackpot = a.id === 'relic' || a.id === 'crown' || a.id === 'warp';
  } else {
    // Any pair of non-skulls pays 1.4x (or 2.0x for Precursor/Crown pairs)
    const nonSkulls = reels.filter((r) => r.id !== 'skull');
    const counts: Record<string, number> = {};
    for (const r of nonSkulls) counts[r.id] = (counts[r.id] || 0) + 1;
    const pairEntry = Object.entries(counts).find(([, cnt]) => cnt === 2);
    if (pairEntry) {
      mult = pairEntry[0] === 'relic' || pairEntry[0] === 'crown' ? 2.1 : 1.4;
    }
  }

  const feverMult = wasFever ? 2 : 1;
  const payout = Math.round(wager * mult * feverMult);
  const netDelta = payout - wager;

  const resources = { ...state.resources };
  let bonusDrop: string | undefined;
  if (wasFever || isJackpot) {
    const cap = getCargoCapacity(state);
    const space = Math.max(0, cap - getCargoUsed(resources));
    const dropRes: ResourceId = isJackpot ? 'isolinear' : 'dilithium';
    const addQty = Math.min(2, space);
    if (addQty > 0) {
      resources[dropRes] += addQty;
      bonusDrop = `+${addQty} ${RESOURCES[dropRes].name}`;
    }
  }

  const nextCredits = state.officer.credits + netDelta;
  const nextFever = wasFever ? 0 : Math.min(100, state.addictive.feverMeter + 20);
  const nextStreak = payout > wager ? state.addictive.cantinaStreak + 1 : 0;

  const headline = isJackpot
    ? `JACKPOT DABO ! ${wasFever ? 'HYPER-FIÈVRE 2× ' : ''}+${payout.toLocaleString('fr-FR')} CR !`
    : payout > 0
    ? `${wasFever ? 'GAIN HYPER-FIÈVRE ! ' : 'Tour gagnant ! '}+${payout.toLocaleString('fr-FR')} CR`
    : 'Aucune combinaison — Fièvre quantique chargée à +20 % !';

  const next: GameState = evaluateAchievements({
    ...state,
    officer: {
      ...state.officer,
      credits: nextCredits,
      morale: Math.min(100, Math.max(20, state.officer.morale + (isJackpot ? 6 : payout > 0 ? 1 : 0))),
      careerStats: {
        ...state.officer.careerStats,
        peakCredits: Math.max(state.officer.careerStats.peakCredits, nextCredits),
      },
    },
    resources,
    addictive: {
      ...state.addictive,
      feverMeter: nextFever,
      cantinaStreak: nextStreak,
      totalDaboSpins: state.addictive.totalDaboSpins + 1,
      totalJackpots: state.addictive.totalJackpots + (isJackpot ? 1 : 0),
    },
  });

  return {
    next: isJackpot
      ? {
          ...next,
          log: addLog(
            next,
            'economy',
            `Jackpot Dabo de la Promenade (+${payout.toLocaleString('fr-FR')} CR)`,
            `Triple ${a.label} obtenu sur la Roue Dabo Quantique${bonusDrop ? ` (${bonusDrop})` : ''} !`
          ),
        }
      : next,
    result: {
      reels,
      wager,
      payout,
      netDelta,
      wasFever,
      isJackpot,
      bonusDrop,
      headline,
    },
  };
}

export function resolveVoid21Hand(
  state: GameState,
  wager: number,
  outcome: 'blackjack' | 'win' | 'push' | 'lose',
  doubled: boolean
): GameState | null {
  const effectiveWager = doubled ? wager * 2 : wager;
  if (effectiveWager <= 0) return null;

  const streakBonus = 1 + Math.min(4, state.addictive.cantinaStreak) * 0.15;
  let creditDelta = 0;
  let nextStreak = state.addictive.cantinaStreak;
  let xpGain = 0;

  if (outcome === 'blackjack') {
    creditDelta = Math.round(effectiveWager * 1.5 * streakBonus);
    nextStreak += 1;
    xpGain = 30;
  } else if (outcome === 'win') {
    creditDelta = Math.round(effectiveWager * streakBonus);
    nextStreak += 1;
    xpGain = 20;
  } else if (outcome === 'push') {
    creditDelta = 0;
  } else {
    creditDelta = -Math.min(state.officer.credits, effectiveWager);
    nextStreak = 0;
  }

  let officer = {
    ...state.officer,
    credits: Math.max(0, state.officer.credits + creditDelta),
    careerStats: {
      ...state.officer.careerStats,
      peakCredits: Math.max(state.officer.careerStats.peakCredits, state.officer.credits + creditDelta),
    },
  };
  if (xpGain > 0) {
    officer = grantOfficerXp(officer, xpGain, Boolean(state.ship?.artifacts.includes('chronos_sextant')));
  }

  return evaluateAchievements({
    ...state,
    officer,
    addictive: {
      ...state.addictive,
      cantinaStreak: nextStreak,
      feverMeter: Math.min(100, state.addictive.feverMeter + (outcome === 'lose' ? 10 : 5)),
    },
  });
}
