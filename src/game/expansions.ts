import {
  CRISIS_TEMPLATES,
  PRECURSOR_ARTIFACTS,
  RESOURCES,
  SECONDARY_COLONY_SPECS,
  generateMissionContracts,
  pickRandom,
  randomId,
} from './data';
import {
  addLog,
  buildLegacyRecord,
  getCargoCapacity,
  getCargoUsed,
  grantOfficerXp,
  saveLegacyRecord,
} from './engine';
import { getShipPowerScore } from './events';
import { getEffectiveRankIndex } from './varietySystems';
import {
  AutonomousMission,
  FactionId,
  FactionStanding,
  GalacticCrisis,
  GameState,
  PersonalBond,
  ResourceId,
  SecondaryColony,
  SecondaryColonySpec,
  StarNode,
} from './types';

export function createInitialRelationships(officerAge: number): PersonalBond[] {
  return [
    {
      id: randomId('bond'),
      name: 'Enseigne Maya Lin',
      species: 'Humaine',
      roleTitle: 'Spécialiste en propulsion Warp',
      source: 'fleet',
      relation: 'friend',
      affinity: 62,
      age: officerAge + 1,
    },
    {
      id: randomId('bond'),
      name: 'Lt. Korvath T’Rel',
      species: 'Cryonien',
      roleTitle: 'Sous-officier tactique',
      source: 'fleet',
      relation: 'rival',
      affinity: 34,
      age: officerAge + 3,
    },
  ];
}

// ---------- 1. FACTIONS & DIPLOMACY ----------

export function getFactionTreaty(
  factions: FactionStanding[],
  id: FactionId
): FactionStanding['treaty'] {
  return factions.find((f) => f.id === id)?.treaty || 'none';
}

export function adjustFactionReputation(
  factions: FactionStanding[],
  id: FactionId,
  delta: number,
  note?: string
): FactionStanding[] {
  return factions.map((f) => {
    if (f.id !== id) return f;
    const nextRep = Math.max(-100, Math.min(100, f.reputation + delta));
    return {
      ...f,
      reputation: nextRep,
      lastNote: note || f.lastNote,
    };
  });
}

export function sendDiplomaticEnvoy(state: GameState, factionId: FactionId): GameState | null {
  if (state.officer.credits < 350 || state.officer.energy < 15) return null;
  const faction = state.factions.find((f) => f.id === factionId);
  if (!faction) return null;

  const repGain = Math.min(20, 10 + Math.floor(state.officer.stats.diplomacy / 10));
  const factions = adjustFactionReputation(
    state.factions,
    factionId,
    repGain,
    `L’émissaire diplomatique a mené des pourparlers culturels et stratégiques (+${repGain} Rép.).`
  );

  let officer = {
    ...state.officer,
    credits: state.officer.credits - 350,
    energy: state.officer.energy - 15,
    standing: state.officer.standing + 12,
  };
  officer = grantOfficerXp(officer, 45, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  const next: GameState = { ...state, officer, factions };
  return {
    ...next,
    log: addLog(
      next,
      'career',
      `Émissaire diplomatique : ${faction.name}`,
      `Émissaire dépêché auprès de ${faction.name} (+${repGain} Réputation, +45 XP).`
    ),
  };
}

export function giftFactionTribute(
  state: GameState,
  factionId: FactionId,
  resId: ResourceId
): GameState | null {
  if (state.resources[resId] < 3) return null;
  const faction = state.factions.find((f) => f.id === factionId);
  if (!faction) return null;

  const repGain = 16;
  const resources = { ...state.resources, [resId]: state.resources[resId] - 3 };
  const factions = adjustFactionReputation(
    state.factions,
    factionId,
    repGain,
    `Cargaison de bonne volonté acceptée : 3 ${RESOURCES[resId].name} (+${repGain} Rép.).`
  );

  const next: GameState = {
    ...state,
    resources,
    factions,
    officer: { ...state.officer, standing: state.officer.standing + 14 },
  };
  return {
    ...next,
    log: addLog(
      next,
      'economy',
      `Tribut de ressources : ${faction.name}`,
      `Livré 3 ${RESOURCES[resId].name} à ${faction.name} (+${repGain} Réputation).`
    ),
  };
}

export function signFactionTreaty(
  state: GameState,
  factionId: FactionId,
  treaty: 'trade_pact' | 'alliance'
): GameState | null {
  const faction = state.factions.find((f) => f.id === factionId);
  if (!faction) return null;

  const reqRep = treaty === 'alliance' ? 65 : 30;
  const fee = treaty === 'alliance' ? 1400 : 600;
  if (faction.reputation < reqRep || state.officer.credits < fee) return null;
  if (faction.treaty === treaty || (treaty === 'trade_pact' && faction.treaty === 'alliance')) {
    return null;
  }

  const factions = state.factions.map((f) =>
    f.id === factionId
      ? {
          ...f,
          treaty,
          reputation: Math.min(100, f.reputation + 8),
          lastNote:
            treaty === 'alliance'
              ? 'Alliance stratégique formelle ratifiée — tous les bonus de secteur sont actifs !'
              : 'Pacte de commerce et de passage signé — bonus bilatéraux actifs.',
        }
      : f
  );

  let officer = {
    ...state.officer,
    credits: state.officer.credits - fee,
    standing: state.officer.standing + (treaty === 'alliance' ? 80 : 35),
  };
  officer = grantOfficerXp(officer, treaty === 'alliance' ? 160 : 85, false);

  const next: GameState = { ...state, officer, factions };
  return {
    ...next,
    log: addLog(
      next,
      'career',
      `${treaty === 'alliance' ? 'Alliance stratégique' : 'Pacte commercial'} : ${faction.name}`,
      `${treaty === 'alliance' ? 'Alliance stratégique ratifiée' : 'Pacte commercial ratifié'} avec ${faction.name}. ${faction.perkSummary}`
    ),
  };
}

// ---------- 2. RELATIONSHIPS, MARRIAGE & DYNASTY ----------

export function addPersonalBond(
  state: GameState,
  person: { name: string; species: string; roleTitle: string; source: 'crew' | 'colonist' | 'fleet' }
): GameState | null {
  if (state.relationships.some((r) => r.name === person.name)) return null;
  const bond: PersonalBond = {
    id: randomId('bond'),
    name: person.name,
    species: person.species,
    roleTitle: person.roleTitle,
    source: person.source,
    relation: 'friend',
    affinity: 52,
    age: Math.max(19, state.officer.age + Math.floor(Math.random() * 7) - 3),
  };
  const next: GameState = {
    ...state,
    relationships: [bond, ...state.relationships],
  };
  return {
    ...next,
    log: addLog(
      next,
      'crew',
      `Nouveau lien personnel : ${bond.name}`,
      `Vous avez noué une solide amitié personnelle avec ${bond.name} (${bond.roleTitle}).`
    ),
  };
}

export function interactWithBond(
  state: GameState,
  bondId: string,
  action: 'socialize' | 'gift' | 'flirt' | 'propose' | 'have_child' | 'mentor'
): GameState | null {
  const bond = state.relationships.find((r) => r.id === bondId);
  if (!bond) return null;

  let creditsCost = 0;
  let energyCost = 0;
  if (action === 'socialize') energyCost = 10;
  if (action === 'gift') creditsCost = 220;
  if (action === 'flirt') energyCost = 12;
  if (action === 'propose') creditsCost = 650;
  if (action === 'have_child') creditsCost = 400;
  if (action === 'mentor') energyCost = 15;

  if (state.officer.credits < creditsCost || state.officer.energy < energyCost) return null;

  const hasSpouse = state.relationships.some((r) => r.relation === 'spouse');
  let nextBonds = [...state.relationships];
  let title = '';
  let summary = '';
  let moraleDelta = 6;
  let xpDelta = 25;

  if (action === 'socialize') {
    const gain = 10 + Math.floor(state.officer.stats.diplomacy / 12);
    nextBonds = nextBonds.map((b) =>
      b.id === bondId
        ? {
            ...b,
            affinity: Math.min(100, b.affinity + gain),
            relation: b.relation === 'rival' && b.affinity + gain >= 55 ? 'friend' : b.relation,
          }
        : b
    );
    title = `Temps libre partagé avec ${bond.name}`;
    summary = `Récits échangés dans le salon d’observation (+${gain} Affinité, +6 Moral).`;
  } else if (action === 'gift') {
    nextBonds = nextBonds.map((b) =>
      b.id === bondId
        ? {
            ...b,
            affinity: Math.min(100, b.affinity + 18),
            relation: b.relation === 'rival' && b.affinity + 18 >= 55 ? 'friend' : b.relation,
          }
        : b
    );
    title = `Souvenir rare offert à ${bond.name}`;
    summary = `${bond.name} a été ravi(e) par ce présent (+18 Affinité).`;
    moraleDelta = 8;
  } else if (action === 'flirt') {
    if (bond.relation === 'child' || bond.relation === 'spouse') return null;
    const success = bond.affinity >= 55 || Math.random() < 0.65;
    nextBonds = nextBonds.map((b) =>
      b.id === bondId
        ? {
            ...b,
            affinity: Math.max(10, Math.min(100, b.affinity + (success ? 14 : -6))),
            relation: success ? 'romance' : b.relation,
          }
        : b
    );
    title = success ? `Romance naissante avec ${bond.name}` : `Moment gênant avec ${bond.name}`;
    summary = success
      ? `Des étincelles sous la baie stellaire — vous et ${bond.name} vivez désormais une romance !`
      : `${bond.name} préfère garder une relation strictement professionnelle pour l’instant.`;
    moraleDelta = success ? 12 : -4;
  } else if (action === 'propose') {
    if (bond.relation !== 'romance' || bond.affinity < 75 || hasSpouse) return null;
    nextBonds = nextBonds.map((b) =>
      b.id === bondId ? { ...b, relation: 'spouse', affinity: 100 } : b
    );
    title = `Mariage avec ${bond.name} !`;
    summary = `Vous et ${bond.name} vous êtes unis sur le pont Promenade devant les officiers et colons en liesse (+20 Moral) !`;
    moraleDelta = 20;
    xpDelta = 90;
  } else if (action === 'have_child') {
    if (bond.relation !== 'spouse') return null;
    const childFirstNames = ['Lyra', 'Kael', 'Nova', 'Taren', 'Sora', 'Orion', 'Celia', 'Dax', 'Vesper', 'Elara'];
    const childName = `${pickRandom(childFirstNames)} ${state.officer.lineageName}`;
    const child: PersonalBond = {
      id: randomId('heir'),
      name: childName,
      species: bond.species,
      roleTitle: `Héritier·ère de Génération ${state.officer.generation + 1}`,
      source: 'fleet',
      relation: 'child',
      affinity: 85,
      age: 0,
    };
    nextBonds = [child, ...nextBonds];
    title = `Naissance d’un héritier : ${childName}`;
    summary = `Vous et ${bond.name} avez accueilli ${childName} dans la dynastie ${state.officer.lineageName} ! Formez-le/la pour hériter de votre vaisseau, colonie et héritage de flotte.`;
    moraleDelta = 22;
    xpDelta = 110;
  } else if (action === 'mentor') {
    if (bond.relation !== 'child') return null;
    nextBonds = nextBonds.map((b) =>
      b.id === bondId ? { ...b, affinity: Math.min(100, b.affinity + 12) } : b
    );
    title = `Mentorat de l’héritier ${bond.name}`;
    summary = `Formation de ${bond.name} en astrogation, commandement et gestion coloniale (+12 Affinité, héritage dynastique renforcé).`;
    moraleDelta = 10;
    xpDelta = 40;
  }

  let officer = {
    ...state.officer,
    credits: state.officer.credits - creditsCost,
    energy: state.officer.energy - energyCost,
    morale: Math.max(10, Math.min(100, state.officer.morale + moraleDelta)),
  };
  officer = grantOfficerXp(officer, xpDelta, false);

  const next: GameState = { ...state, officer, relationships: nextBonds };
  return {
    ...next,
    log: addLog(next, 'career', title, summary),
  };
}

export function continueAsHeir(state: GameState, childId: string): GameState | null {
  const heir = state.relationships.find((r) => r.id === childId && r.relation === 'child');
  if (!heir) return null;

  // Record parent's career in Hall of Legends automatically
  const parentRecord = buildLegacyRecord(state);
  saveLegacyRecord(parentRecord);

  const inheritedCredits = Math.round(state.officer.credits * 0.75) + 1200;
  const mentorBonus = Math.round(heir.affinity / 14);
  const nextGen = state.officer.generation + 1;
  const heirStartAge = Math.max(20, heir.age);
  const yearsFastForward = Math.max(0, 20 - heir.age);
  const nextYear = state.officer.year + yearsFastForward;

  const nextState: GameState = {
    ...state,
    officer: {
      ...state.officer,
      name: heir.name,
      generation: nextGen,
      age: heirStartAge,
      year: nextYear,
      stardate: Number((nextYear + state.officer.month / 10).toFixed(1)),
      yearsServed: 0,
      rankIndex: state.colony ? state.officer.rankIndex : Math.min(2, Math.floor(state.officer.rankIndex / 3)),
      level: 1 + Math.floor(mentorBonus / 2),
      xp: 0,
      nextLevelXp: 160,
      skillPoints: 4 + Math.floor(mentorBonus / 2),
      stats: {
        command: Math.max(16, Math.round(state.officer.stats.command * 0.45) + mentorBonus),
        tactics: Math.max(16, Math.round(state.officer.stats.tactics * 0.45) + mentorBonus),
        science: Math.max(16, Math.round(state.officer.stats.science * 0.45) + mentorBonus),
        engineering: Math.max(16, Math.round(state.officer.stats.engineering * 0.45) + mentorBonus),
        diplomacy: Math.max(16, Math.round(state.officer.stats.diplomacy * 0.45) + mentorBonus),
      },
      health: 100,
      morale: 92,
      energy: 100,
      credits: inheritedCredits,
      actionsTakenThisTurn: 0,
    },
    relationships: createInitialRelationships(heirStartAge),
    activeEvent: null,
    lastOutcome: null,
    pendingDecisions: [],
  };

  return {
    ...nextState,
    log: addLog(
      nextState,
      'career',
      `Début de la Génération ${nextGen} : ${heir.name}`,
      `${heir.name} hérite de la dynastie ${state.officer.lineageName} (${inheritedCredits.toLocaleString('fr-FR')} CR${
        state.ship ? `, ${state.ship.name}` : ''
      }${state.colony ? `, ${state.colony.colonyName}` : ''}). Parent archivé au Panthéon des Légendes !`
    ),
  };
}

// ---------- 3. MULTI-COLONY NETWORK & AUTOMATED CARGO ROUTES ----------

export function claimSecondaryColony(
  state: GameState,
  node: StarNode,
  customName: string,
  specialization: SecondaryColonySpec
): GameState | null {
  const canColonize =
    state.officer.careerMode === 'INDEPENDENT_PIONEER' || getEffectiveRankIndex(state.officer) >= 6;
  if (!canColonize) return null;
  if (!state.colony || state.secondaryColonies.length >= 2) return null;
  if (!node.planet || node.planet.claimed) return null;

  const creditCost = 1600;
  const durCost = 6;
  if (state.officer.credits < creditCost || state.resources.duranium < durCost) return null;

  const outpostName = customName.trim() || `Avant-poste ${node.name}`;
  const newOutpost: SecondaryColony = {
    id: randomId('sec'),
    planetNodeId: node.id,
    planetName: node.name,
    name: outpostName,
    biome: node.planet.biome,
    fertility: node.planet.fertility,
    minerals: node.planet.minerals,
    specialization,
    level: 1,
    cargoRouteActive: true,
    settlers: 4,
  };

  const nodes = state.nodes.map((n) =>
    n.id === node.id && n.planet
      ? { ...n, fogState: 'explored' as const, planet: { ...n.planet, claimed: true } }
      : n
  );

  let officer = {
    ...state.officer,
    credits: state.officer.credits - creditCost,
    standing: state.officer.standing + 50,
  };
  officer = grantOfficerXp(officer, 150, false);

  const next: GameState = {
    ...state,
    officer,
    resources: { ...state.resources, duranium: state.resources.duranium - durCost },
    nodes,
    secondaryColonies: [...state.secondaryColonies, newOutpost],
  };

  return {
    ...next,
    log: addLog(
      next,
      'colony',
      `Avant-poste frontalier fondé : ${outpostName}`,
      `Établi un(e) ${SECONDARY_COLONY_SPECS[specialization].label} sur ${node.name} avec une navette cargo automatisée reliée à ${state.colony.colonyName} !`
    ),
  };
}

export function upgradeSecondaryColony(state: GameState, secId: string): GameState | null {
  const target = state.secondaryColonies.find((c) => c.id === secId);
  if (!target || target.level >= 5) return null;

  const creditCost = 950 * target.level;
  const durCost = 4 * target.level;
  if (state.officer.credits < creditCost || state.resources.duranium < durCost) return null;

  const secondaryColonies = state.secondaryColonies.map((c) =>
    c.id === secId ? { ...c, level: c.level + 1, settlers: c.settlers + 3 } : c
  );

  const next: GameState = {
    ...state,
    officer: grantOfficerXp(
      { ...state.officer, credits: state.officer.credits - creditCost },
      70,
      false
    ),
    resources: { ...state.resources, duranium: state.resources.duranium - durCost },
    secondaryColonies,
  };

  return {
    ...next,
    log: addLog(
      next,
      'colony',
      `Avant-poste amélioré : ${target.name} Niv.${target.level + 1}`,
      `Débit des cargos automatisés et dômes d’habitat étendus à ${target.name}.`
    ),
  };
}

export function toggleSecondaryCargoRoute(state: GameState, secId: string): GameState {
  return {
    ...state,
    secondaryColonies: state.secondaryColonies.map((c) =>
      c.id === secId ? { ...c, cargoRouteActive: !c.cargoRouteActive } : c
    ),
  };
}

export function processSecondaryColoniesTurn(state: GameState): {
  foodDelivered: number;
  resourcesDelivered: Partial<Record<ResourceId, number>>;
  xpDelivered: number;
  starbaseBonusCredits: number;
  summaryLines: string[];
} {
  let foodDelivered = 0;
  let xpDelivered = 0;
  let starbaseBonusCredits = 0;
  const resourcesDelivered: Partial<Record<ResourceId, number>> = {};
  const summaryLines: string[] = [];

  for (const out of state.secondaryColonies) {
    if (!out.cargoRouteActive) continue;
    const fertMult = out.fertility / 80;
    const minMult = out.minerals / 75;

    if (out.specialization === 'agri_world') {
      const f = Math.round(28 * out.level * fertMult);
      const b = Math.max(1, Math.floor(out.level * 0.7));
      foodDelivered += f;
      resourcesDelivered.biosamples = (resourcesDelivered.biosamples || 0) + b;
      summaryLines.push(`La navette de ${out.name} a livré +${f} Nourriture et +${b} Bio-échantillons`);
    } else if (out.specialization === 'dilithium_mine') {
      const dur = Math.max(2, Math.round(3 * out.level * minMult));
      const dil = Math.max(1, Math.round(1.6 * out.level * minMult));
      resourcesDelivered.duranium = (resourcesDelivered.duranium || 0) + dur;
      resourcesDelivered.dilithium = (resourcesDelivered.dilithium || 0) + dil;
      summaryLines.push(`La barge minière de ${out.name} a livré +${dur} Dur et +${dil} Dil`);
    } else {
      const bio = Math.max(1, Math.round(2 * out.level));
      const xp = 35 * out.level;
      resourcesDelivered.biosamples = (resourcesDelivered.biosamples || 0) + bio;
      xpDelivered += xp;
      summaryLines.push(`Le courrier de ${out.name} a transmis +${bio} Bio-échantillons et +${xp} XP`);
    }

    if (state.colony?.starbase) {
      starbaseBonusCredits += 140 * out.level;
    }
  }

  return {
    foodDelivered,
    resourcesDelivered,
    xpDelivered,
    starbaseBonusCredits,
    summaryLines,
  };
}

// ---------- 4. AUTONOMOUS CREW EXPEDITIONS & CONTRACTS ----------

export function dispatchAutonomousMission(
  state: GameState,
  contractId: string,
  crewId: string | null,
  useEscort: boolean
): GameState | null {
  const contract = state.availableContracts.find((c) => c.id === contractId);
  if (!contract) return null;

  // Prevent dispatching an already-deployed crew member
  if (crewId && state.activeMissions.some((m) => m.assignedCrewId === crewId)) {
    return null;
  }
  const activeEscortsUsed = state.activeMissions.filter((m) => m.useEscort).length;
  if (useEscort && activeEscortsUsed >= state.escortWingmen) {
    return null;
  }

  const crewMember = crewId ? state.crew.find((c) => c.id === crewId) : null;
  const dispatchFee = crewMember || useEscort ? 0 : 180;
  if (state.officer.credits < dispatchFee) return null;

  const assignedName = crewMember
    ? crewMember.name
    : useEscort
    ? 'Escorteur ailier de l’Amiral'
    : 'Détachement d’intervention sous contrat';

  const launched: AutonomousMission = {
    ...contract,
    assignedCrewId: crewMember ? crewMember.id : null,
    assignedCrewName: assignedName,
    useEscort,
    remainingMonths: contract.durationMonths,
  };

  const next: GameState = {
    ...state,
    officer: { ...state.officer, credits: state.officer.credits - dispatchFee },
    activeMissions: [launched, ...state.activeMissions],
    availableContracts: state.availableContracts.filter((c) => c.id !== contractId),
  };

  return {
    ...next,
    log: addLog(
      next,
      'away',
      `Expédition dépêchée : ${contract.title}`,
      `${assignedName} parti(e) en contrat autonome de ${contract.durationMonths} mois (est. +${contract.rewardCredits.toLocaleString('fr-FR')} CR).`
    ),
  };
}

export function processAutonomousMissionsTurn(state: GameState): {
  activeMissions: AutonomousMission[];
  creditsEarned: number;
  xpEarned: number;
  resourcesEarned: Partial<Record<ResourceId, number>>;
  factionDeltas: { id: FactionId; delta: number }[];
  crewXpAwards: { crewId: string; xp: number }[];
  completedLogs: { title: string; summary: string }[];
} {
  const stillActive: AutonomousMission[] = [];
  let creditsEarned = 0;
  let xpEarned = 0;
  const resourcesEarned: Partial<Record<ResourceId, number>> = {};
  const factionDeltas: { id: FactionId; delta: number }[] = [];
  const crewXpAwards: { crewId: string; xp: number }[] = [];
  const completedLogs: { title: string; summary: string }[] = [];

  for (const m of state.activeMissions) {
    const nextRem = m.remainingMonths - 1;
    if (nextRem > 0) {
      stillActive.push({ ...m, remainingMonths: nextRem });
      continue;
    }

    const crewMember = m.assignedCrewId ? state.crew.find((c) => c.id === m.assignedCrewId) : null;
    const skillScore = crewMember ? crewMember.skill : 52;
    const escortBonus = m.useEscort ? 18 : 0;
    const successOdds = Math.min(96, Math.max(45, 76 + Math.round((skillScore - 50) * 0.4) + escortBonus - m.riskLevel * 6));
    const succeeded = Math.random() * 100 <= successOdds;

    if (succeeded) {
      creditsEarned += m.rewardCredits;
      xpEarned += m.rewardXp;
      if (crewMember) {
        crewXpAwards.push({ crewId: crewMember.id, xp: Math.max(60, Math.round(m.rewardXp * 0.9)) });
      }
      if (m.rewardResource) {
        resourcesEarned[m.rewardResource.id] =
          (resourcesEarned[m.rewardResource.id] || 0) + m.rewardResource.qty;
      }
      if (m.factionId) {
        factionDeltas.push({ id: m.factionId, delta: 8 });
      }
      completedLogs.push({
        title: `Succès d’expédition : ${m.title}`,
        summary: `${m.assignedCrewName} de retour victorieux (+${m.rewardCredits.toLocaleString('fr-FR')} CR, +${m.rewardXp} XP${
          crewMember ? ', +XP Équipage' : ''
        }${
          m.rewardResource ? `, +${m.rewardResource.qty} ${RESOURCES[m.rewardResource.id].name}` : ''
        }).`,
      });
    } else {
      const partialCr = Math.round(m.rewardCredits * 0.35);
      creditsEarned += partialCr;
      xpEarned += Math.round(m.rewardXp * 0.45);
      if (crewMember) {
        crewXpAwards.push({ crewId: crewMember.id, xp: Math.max(25, Math.round(m.rewardXp * 0.35)) });
      }
      completedLogs.push({
        title: `Retour partiel d’expédition : ${m.title}`,
        summary: `${m.assignedCrewName} a rencontré une forte opposition et a dû interrompre la mission (+${partialCr.toLocaleString('fr-FR')} CR de récupération).`,
      });
    }
  }

  return {
    activeMissions: stillActive,
    creditsEarned,
    xpEarned,
    resourcesEarned,
    factionDeltas,
    crewXpAwards,
    completedLogs,
  };
}

// ---------- 5. GALACTIC CRISES & COLONY / STATION DEFENSE ----------

export function createGalacticCrisis(state: GameState): GalacticCrisis {
  const tpl = pickRandom(CRISIS_TEMPLATES);
  const targetName =
    state.colony?.starbase?.name ||
    state.colony?.colonyName ||
    state.ship?.name ||
    'Secteur frontalier de Sol';
  return {
    ...tpl,
    id: randomId('crisis'),
    defenseProgress: 12,
    targetName,
  };
}

export function respondToGalacticCrisis(
  state: GameState,
  tactic: 'fleet_sortie' | 'colony_shields' | 'allied_call' | 'science_counter'
): GameState | null {
  if (!state.activeCrisis) return null;
  const crisis = state.activeCrisis;

  const energyCost = tactic === 'allied_call' ? 10 : 20;
  const creditsCost = tactic === 'allied_call' ? 450 : 0;
  if (state.officer.energy < energyCost || state.officer.credits < creditsCost) return null;

  const shipPower = getShipPowerScore(state);
  const colonySec = state.colony ? state.colony.security : 35;
  const alliedCount = state.factions.filter((f) => f.treaty === 'alliance').length;
  const pactCount = state.factions.filter((f) => f.treaty === 'trade_pact').length;

  let progressGain = 24;
  let actionLabel = '';

  if (tactic === 'fleet_sortie') {
    progressGain = Math.min(48, 22 + Math.round(shipPower / 8) + state.escortWingmen * 6 + Math.round(state.officer.stats.tactics / 6));
    actionLabel = 'Contre-sortie tactique de flotte menée';
  } else if (tactic === 'colony_shields') {
    const chiefBonus = state.colony?.chief?.archetype === 'warden' ? 10 : state.colony?.chief ? 5 : 0;
    progressGain = Math.min(46, 20 + Math.round(colonySec / 4) + chiefBonus);
    actionLabel = 'Tourelles planétaires et grille de défense orbitale surchargées';
  } else if (tactic === 'allied_call') {
    progressGain = Math.min(50, 20 + alliedCount * 14 + pactCount * 7 + Math.round(state.officer.stats.diplomacy / 6));
    actionLabel = 'Renforts des factions alliées mobilisés';
  } else {
    progressGain = Math.min(46, 22 + Math.round((state.officer.stats.science + state.officer.stats.engineering) / 5));
    actionLabel = 'Contre-mesure scientifique harmonique déployée';
  }

  const nextProgress = Math.min(100, crisis.defenseProgress + progressGain);

  let officer = {
    ...state.officer,
    energy: state.officer.energy - energyCost,
    credits: state.officer.credits - creditsCost,
    standing: state.officer.standing + 20,
  };
  officer = grantOfficerXp(officer, 95, Boolean(state.ship?.artifacts.includes('chronos_sextant')));

  // Victory!
  if (nextProgress >= 100) {
    const rewardCredits = 1600 + crisis.severity * 650;
    officer.credits += rewardCredits;
    officer.standing += 85;
    officer.morale = Math.min(100, officer.morale + 14);
    officer.careerStats = {
      ...officer.careerStats,
      battlesWon: officer.careerStats.battlesWon + 1,
      peakCredits: Math.max(officer.careerStats.peakCredits, officer.credits),
    };

    const undiscovered = PRECURSOR_ARTIFACTS.filter(
      (a) => !state.discoveredArtifacts.includes(a.id)
    );
    const relic = undiscovered.length > 0 ? pickRandom(undiscovered) : null;
    const discoveredArtifacts = relic
      ? [...state.discoveredArtifacts, relic.id]
      : state.discoveredArtifacts;

    const factions = state.factions.map((f) => ({
      ...f,
      reputation: Math.min(100, f.reputation + 10),
    }));

    const next: GameState = {
      ...state,
      officer,
      factions,
      discoveredArtifacts,
      activeCrisis: null,
    };
    return {
      ...next,
      log: addLog(
        next,
        'combat',
        `Crise repoussée : ${crisis.title}`,
        `${actionLabel} — la défense du secteur a atteint 100 % ! Gagné +${rewardCredits.toLocaleString('fr-FR')} CR, +10 Rép. auprès de toutes les factions${
          relic ? `, et récupéré la relique Précurseur : ${relic.name}` : ''
        } !`
      ),
    };
  }

  const next: GameState = {
    ...state,
    officer,
    activeCrisis: { ...crisis, defenseProgress: nextProgress },
  };
  return {
    ...next,
    log: addLog(
      next,
      'combat',
      `Défense de crise : ${nextProgress} %`,
      `${actionLabel} (+${progressGain} % de défense face à ${crisis.title}).`
    ),
  };
}

export function refreshMonthlyContracts(state: GameState): AutonomousMission[] {
  return generateMissionContracts(getEffectiveRankIndex(state.officer), 4);
}

export function depositResourcesRespectingCap(
  state: GameState,
  resources: Record<ResourceId, number>,
  additions: Partial<Record<ResourceId, number>>
): Record<ResourceId, number> {
  const next = { ...resources };
  const cap = getCargoCapacity(state);
  for (const [k, v] of Object.entries(additions)) {
    if (!v) continue;
    const key = k as ResourceId;
    const addable = Math.min(v, Math.max(0, cap - getCargoUsed(next)));
    next[key] += addable;
  }
  return next;
}
