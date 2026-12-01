import {
  ASSETS,
  COLONIST_ROLE_LABELS,
  PRECURSOR_ARTIFACTS,
  QUADRANTS,
  RANKS,
  generateColonistCandidates,
  pickRandom,
  randomId,
} from './data';
import { BridgeCrewMember, EventChoice, GameState, NarrativeEvent, SkillKey, StarNode } from './types';
import { getEffectiveRankIndex, getOfficerDisplayTitle } from './varietySystems';

function clampChance(val: number): number {
  return Math.max(18, Math.min(96, Math.round(val)));
}

export function getShipPowerScore(state: GameState): number {
  if (!state.ship) return 15 + state.officer.stats.tactics * 0.7;
  const classMult: Record<string, number> = {
    shuttle: 1.0,
    corvette: 1.45,
    frigate: 2.05,
    cruiser: 2.9,
    flagship: 4.1,
  };
  const m = state.ship.modules;
  const modPower = (m.weapons * 16 + m.shields * 12 + m.hull * 10 + m.warp * 8 + m.sensors * 6) * (classMult[state.ship.classId] || 1);
  const crewPower = state.crew.reduce((sum, c) => sum + (c.injuredTurns > 0 ? 0 : c.skill * 0.45), 0);
  const escortMult = state.officer.perks.includes('fleet_tactician') ? 34 : 18;
  const escortPower = state.escortWingmen * escortMult;
  const relicBonus = state.ship.artifacts.includes('singularity_lens') ? 1.15 : 1;
  const valkyrTreaty = state.factions?.find((f) => f.id === 'valkyr_clans')?.treaty;
  const factionBonus = valkyrTreaty === 'alliance' ? 1.2 : valkyrTreaty === 'trade_pact' ? 1.1 : 1;
  const techs = state.researchedTechs || [];
  const techBonus = (techs.includes('quantum_shields') ? 1.12 : 1) * (techs.includes('transwarp_coils') ? 1.18 : 1);
  const bmBonus = (state.blackMarketGear || []).includes('overclocked_phasers') ? 1.15 : 1;
  const achs = state.unlockedAchievements || [];
  const achBonus = 1 + (achs.includes('first_commission') ? 0.03 : 0) + (achs.includes('ace_tactician') ? 0.05 : 0);
  return Math.round((modPower + crewPower + escortPower) * relicBonus * factionBonus * techBonus * bmBonus * achBonus);
}

export function getActiveSynergies(crew: BridgeCrewMember[]): string[] {
  const activeStations = new Set(crew.filter((c) => c.injuredTurns === 0 && c.loyalty >= 60).map((c) => c.station));
  const list: string[] = [];
  if (activeStations.has('tactical') && activeStations.has('engineering')) {
    list.push('Barrage de phaseurs surchargé');
  }
  if (activeStations.has('science') && activeStations.has('medical')) {
    list.push('Protocole de bio-confinement');
  }
  if (activeStations.has('first_officer') && activeStations.has('tactical')) {
    list.push('Frappe terrain de précision');
  }
  if (activeStations.has('first_officer') && activeStations.has('science')) {
    list.push('Premier contact diplomatique');
  }
  return list;
}

function getEffectiveSkill(state: GameState, key: SkillKey): number {
  let base = state.officer.stats[key];
  const stationMap: Record<SkillKey, string> = {
    command: 'first_officer',
    tactics: 'tactical',
    engineering: 'engineering',
    science: 'science',
    diplomacy: 'medical',
  };
  const matchingCrew = state.crew.find((c) => c.station === stationMap[key] && c.injuredTurns === 0);
  if (matchingCrew) {
    base += Math.round(matchingCrew.skill * 0.35);
  }
  return base;
}

export function createStardateLifeEvent(state: GameState): NarrativeEvent {
  const { officer, colony } = state;
  const effRank = getEffectiveRankIndex(officer);
  const rankTitle = getOfficerDisplayTitle(officer);
  const hostShip = officer.assignedFleetShipId
    ? state.fleetVessels.find((v) => v.id === officer.assignedFleetShipId)
    : null;
  const currentNode = state.nodes.find((n) => n.id === state.currentNodeId);
  const vesselLabel = state.ship
    ? state.ship.name
    : hostShip
    ? hostShip.name
    : 'Charte indépendante';
  const sectorLabel = currentNode ? currentNode.name : 'Espace profond';

  const pool: (() => NarrativeEvent)[] = [
    ...(hostShip
      ? [
          () => {
            const awayChance = clampChance(50 + getEffectiveSkill(state, 'science') * 0.8);
            const tacChance = clampChance(52 + getEffectiveSkill(state, 'tactics') * 0.8);
            return {
              id: randomId('evt'),
              category: 'away' as const,
              title: `Mission de voyage : ${sectorLabel}`,
              subtitle: `À bord de ${hostShip.name} · ${hostShip.captainName}`,
              description: `${hostShip.name} vient de sortir de distorsion près de ${sectorLabel}. ${hostShip.captainName} vous désigne pour la navette d’avant-garde chargée d’examiner un pic énergétique inconnu avant de reprendre la route.`,
              image: currentNode?.type === 'planet' ? ASSETS.colony : ASSETS.expedition,
              choices: [
                {
                  id: 'lead_scan',
                  label: 'Se porter volontaire pour la télémétrie et le balayage tricordeur',
                  detail: `Forte XP et matériaux rares à bord de ${hostShip.name}.`,
                  statCheck: 'science' as SkillKey,
                  successChance: awayChance,
                  onSuccessText: `Vos relevés en direct ont localisé une riche poche minérale sur ${sectorLabel}. ${hostShip.captainName} vous accorde une prime de risque et une part du butin !`,
                  onFailureText: 'Des interférences ioniques ont brouillé votre tricordeur, forçant une téléportation d’urgence vers le hangar.',
                  successDelta: {
                    xp: 95 + officer.level * 12,
                    credits: 320 + effRank * 90,
                    standing: 28,
                    resources: { duranium: 3, isolinear: 1, biosamples: 1 },
                  },
                  failureDelta: { xp: 40, energy: -10, morale: -4 },
                },
                {
                  id: 'security_escort',
                  label: 'Assurer le périmètre de sécurité au phaseur pour l’équipe',
                  detail: 'Protégez les scientifiques et impressionnez les évaluateurs tactiques.',
                  statCheck: 'tactics' as SkillKey,
                  successChance: tacChance,
                  onSuccessText: `Vous avez neutralisé un drone capteur hostile rôdant près de ${sectorLabel} et récupéré un blindage en tritanium intact.`,
                  onFailureText: 'Une décharge de plasma rasante vous a blessé à l’épaule avant l’extraction de l’équipe.',
                  successDelta: {
                    xp: 90 + officer.level * 12,
                    credits: 280 + effRank * 80,
                    standing: 32,
                    resources: { tritanium: 3, deuterium: 2 },
                  },
                  failureDelta: { xp: 35, health: -9, standing: 8 },
                },
                {
                  id: 'bridge_watch',
                  label: `Rester sur la passerelle de ${hostShip.name} aux communications`,
                  detail: 'Quart stable sans risque tout en suivant la télémétrie orbitale.',
                  successChance: 100,
                  onSuccessText: `Vous avez maintenu le verrouillage de téléportation limpide durant toute l’escale de ${hostShip.name} à ${sectorLabel}.`,
                  successDelta: { xp: 50, standing: 12, credits: 140, morale: 4 },
                },
              ],
            };
          },
          () => {
            const cmdChance = clampChance(48 + getEffectiveSkill(state, 'command') * 0.85);
            const dipChance = clampChance(50 + getEffectiveSkill(state, 'diplomacy') * 0.85);
            return {
              id: randomId('evt'),
              category: 'career' as const,
              title: `Rendez-vous spatial près de ${sectorLabel}`,
              subtitle: `À bord de ${hostShip.name} · ${rankTitle}`,
              description: `En croisière près de ${sectorLabel}, ${hostShip.name} intercepte un convoi marchand extraterrestre demandant des cartes de navigation et du liquide de refroidissement Warp.`,
              image: ASSETS.bridge,
              choices: [
                {
                  id: 'negotiate_exchange',
                  label: 'Coordonner l’échange culturel et commercial sur le pont',
                  detail: 'Test de Diplomatie pour Prestige, Crédits et marchandises rares.',
                  statCheck: 'diplomacy' as SkillKey,
                  successChance: dipChance,
                  onSuccessText: 'Le capitaine étranger a salué votre professionnalisme et offert des éclats de dilithium ainsi que des crédits à votre quart.',
                  onFailureText: 'Des couacs de traduction ont bloqué l’échange, laissant les deux équipages polis mais bredouilles.',
                  successDelta: {
                    xp: 90 + officer.level * 10,
                    credits: 410 + effRank * 110,
                    standing: 30,
                    resources: { dilithium: 2, deuterium: 3 },
                  },
                  failureDelta: { xp: 35, morale: -3 },
                },
                {
                  id: 'helm_escort',
                  label: 'Tracer un couloir Warp sûr hors des dangers locaux',
                  detail: 'Test de Commandement pour une citation du capitaine et de l’XP.',
                  statCheck: 'command' as SkillKey,
                  successChance: cmdChance,
                  onSuccessText: `${hostShip.captainName} a félicité votre carte d’astrogation avant que les deux vaisseaux ne passent proprement en distorsion.`,
                  onFailureText: 'Un remous gravitationnel mineur a imposé une correction de cap secouée.',
                  successDelta: { xp: 85 + officer.level * 10, standing: 26, morale: 6 },
                  failureDelta: { xp: 30, morale: -4 },
                },
              ],
            };
          },
        ]
      : []),
    () => {
      const engChance = clampChance(45 + getEffectiveSkill(state, 'engineering') * 0.85);
      const cmdChance = clampChance(48 + getEffectiveSkill(state, 'command') * 0.8);
      return {
        id: randomId('evt'),
        category: 'career',
        title: `Surtension de conduit plasma sur ${vesselLabel}`,
        subtitle: `${sectorLabel} · ${rankTitle}`,
        description:
          `Une surcharge EPS soudaine menace de griller les relais des propulseurs auxiliaires près de ${sectorLabel}. Tout le pont observe votre réaction.`,
        image: ASSETS.bridge,
        choices: [
          {
            id: 'reroute',
            label: 'Dévier le plasma via les déflecteurs secondaires',
            detail: 'Intervention d’ingénierie de précision pour sauver le relais et impressionner.',
            statCheck: 'engineering',
            successChance: engChance,
            onSuccessText: 'Votre dérivation rapide a stabilisé le réseau sans perdre un seul circuit. Le commandement note une citation.',
            onFailureText: 'Un arc de retour a roussi votre console et votre uniforme, mais les cloisons ont tenu.',
            successDelta: { xp: 85 + officer.level * 12, standing: 28, credits: 260, morale: 6 },
            failureDelta: { xp: 35, health: -10, morale: -5, standing: -6 },
          },
          {
            id: 'coordinate',
            label: 'Diriger une équipe d’urgence anti-avaries',
            detail: 'Coordonnez les techniciens de pont pour isoler le conduit en sécurité.',
            statCheck: 'command',
            successChance: cmdChance,
            onSuccessText: 'Sous vos ordres limpides, l’équipe a isolé le Pont 4 en moins de quatre-vingt-dix secondes.',
            onFailureText: 'Des signaux contradictoires ont retardé le confinement, ralentissant le quart.',
            successDelta: { xp: 75 + officer.level * 10, standing: 24, morale: 8 },
            failureDelta: { xp: 30, morale: -6 },
          },
          {
            id: 'evacuate',
            label: 'Purger le couloir et déposer un rapport standard',
            detail: 'Protocole réglementaire sûr sans aucun risque personnel.',
            successChance: 100,
            onSuccessText: 'Tout le monde s’en sort indemne. Prudent, fiable et conforme au règlement.',
            successDelta: { xp: 40, standing: 8, health: 2 },
          },
        ],
      };
    },
    () => {
      const dipChance = clampChance(
        46 + getEffectiveSkill(state, 'diplomacy') * 0.85 + (officer.perks.includes('silver_tongue') ? 10 : 0)
      );
      const sciChance = clampChance(44 + getEffectiveSkill(state, 'science') * 0.85);
      return {
        id: randomId('evt'),
        category: 'career',
        title: 'Litige d’envoyés marchands à la frontière',
        subtitle: 'Dépêche diplomatique · Commandement Sol',
        description:
          'Deux capitaines de cargos indépendants se disputent les droits de récupération d’une capsule de dilithium à la dérive près de votre secteur.',
        image: ASSETS.bridge,
        choices: [
          {
            id: 'broker',
            label: 'Négocier une charte de partage équitable',
            detail: 'Utilisez la diplomatie pour conclure un accord et toucher une commission.',
            statCheck: 'diplomacy',
            successChance: dipChance,
            perkTag: officer.perks.includes('silver_tongue') ? 'Diplomate d’argent' : undefined,
            onSuccessText: 'Les deux capitaines ont signé votre accord et vous ont offert une part du dilithium plus une belle commission.',
            onFailureText: 'Les pourparlers ont tourné à la dispute, laissant les deux parties irritées par la bureaucratie.',
            successDelta: {
              xp: 90 + officer.level * 12,
              credits: 550 + effRank * 180,
              standing: 32,
              resources: { dilithium: 2 },
            },
            failureDelta: { xp: 30, standing: -8, morale: -4 },
          },
          {
            id: 'scan_origin',
            label: 'Retracer le registre isotopique de la capsule',
            detail: 'Appliquez les capteurs scientifiques pour prouver la propriété objectivement.',
            statCheck: 'science',
            successChance: sciChance,
            onSuccessText: 'Votre analyse métallurgique prouve que la capsule provient d’une balise abandonnée de la Flotte — la récupération vous revient !',
            onFailureText: 'Les radiations ont brouillé la signature, menant à une mise sous séquestre sans suite.',
            successDelta: {
              xp: 95 + officer.level * 12,
              standing: 26,
              resources: { dilithium: 2, isolinear: 2 },
            },
            failureDelta: { xp: 35, morale: -3 },
          },
          {
            id: 'buy_pod',
            label: 'Racheter les deux revendications pour 450 CR',
            detail: 'Réglez la querelle immédiatement et empochez les cristaux.',
            costCredits: 450,
            successChance: 100,
            onSuccessText: 'Les deux capitaines ont volontiers pris l’argent et sauté en Warp, vous laissant des cristaux intacts.',
            successDelta: { xp: 55, resources: { dilithium: 3, tritanium: 2 } },
          },
        ],
      };
    },
    () => {
      const tacChance = clampChance(48 + getEffectiveSkill(state, 'tactics') * 0.85);
      return {
        id: randomId('evt'),
        category: 'career',
        title: 'Simulation tactique de la Flotte',
        subtitle: 'Évaluation de préparation au combat',
        description:
          'Le Commandement a sélectionné votre quart pour un exercice surprise d’embuscade holographique en conditions extrêmes.',
        image: ASSETS.expedition,
        choices: [
          {
            id: 'flank',
            label: 'Exécuter une manœuvre audacieuse de flanc en nébuleuse',
            detail: 'Pari tactique très rentable pour dominer le classement de l’académie.',
            statCheck: 'tactics',
            successChance: tacChance,
            onSuccessText: 'Vous avez neutralisé trois croiseurs simulés sans perdre vos boucliers. Les évaluateurs saluent votre sang-froid !',
            onFailureText: 'Les pillards holographiques ont verrouillé votre flanc, vous valant un débriefing sévère.',
            successDelta: { xp: 115 + officer.level * 14, standing: 42, morale: 10, credits: 350 },
            failureDelta: { xp: 45, morale: -6 },
          },
          {
            id: 'shield_rescue',
            label: 'Prioriser l’évacuation des capsules civiles',
            detail: 'Démontrez l’éthique de la Flotte et un commandement posé.',
            successChance: 100,
            onSuccessText: 'Votre vaisseau a subi des dégâts simulés, mais chaque civil a survécu. Le Commandement loue votre intégrité.',
            successDelta: { xp: 70 + officer.level * 8, standing: 24, morale: 6 },
          },
        ],
      };
    },
    () => {
      return {
        id: randomId('evt'),
        category: 'career',
        title: 'Bricoleur errant de la frontière',
        subtitle: 'Opportunité à quai',
        description:
          'Un ferrailleur excentrique propose une caisse anonyme d’alliages spatiaux démontés et de graines hydroponiques à prix cassé.',
        image: ASSETS.drydock,
        choices: [
          {
            id: 'buy_crate',
            label: 'Acheter la caisse mystère de récupération (500 CR)',
            detail: 'Peut contenir de précieux alliages de vaisseau et des échantillons rares.',
            costCredits: 500,
            successChance: 78,
            onSuccessText: 'Jackpot ! À l’intérieur : circuits isolinéaires intacts, lingots de duranium et bio-cultures vivantes.',
            onFailureText: 'La moitié du blindage était corrodée, mais vous avez sauvé quelques plaques de duranium utilisables.',
            successDelta: { xp: 60, resources: { duranium: 4, tritanium: 4, isolinear: 3, biosamples: 2 } },
            failureDelta: { xp: 25, resources: { duranium: 2 } },
          },
          {
            id: 'inspect_swap',
            label: 'Échanger une expertise technique contre du carburant',
            detail: 'Aidez-le à régler son injecteur de poussée contre du deutérium.',
            statCheck: 'engineering',
            successChance: clampChance(55 + getEffectiveSkill(state, 'engineering') * 0.7),
            onSuccessText: 'Le courtier ravi de sa courbe de poussée fluide a rempli vos réservoirs de carburant.',
            onFailureText: 'Son moteur bricolé a résisté aux réglages, vous faisant perdre l’après-midi.',
            successDelta: { xp: 75, resources: { deuterium: 5 }, credits: 220 },
            failureDelta: { xp: 25, energy: -8 },
          },
          {
            id: 'decline',
            label: 'Décliner poliment et garder vos crédits',
            detail: 'Restez concentré sur vos fonctions de flotte.',
            successChance: 100,
            onSuccessText: 'Vous préservez votre budget et profitez d’une heure de repos supplémentaire.',
            successDelta: { energy: 10, morale: 3 },
          },
        ],
      };
    },
    () => {
      const candidate = generateColonistCandidates(1)[0];
      return {
        id: randomId('evt'),
        category: 'career',
        title: 'Navette de pionnier en détresse',
        subtitle: 'Signal de détresse subspatial',
        description: `Un(e) pionnier civil nommé(e) ${candidate.name} (${COLONIST_ROLE_LABELS[candidate.role]}) émet un faible appel de détresse après qu’une micrométéorite a percé sa propulsion.`,
        image: ASSETS.expedition,
        choices: [
          {
            id: 'rescue',
            label: colony ? 'Secourir et inviter dans votre colonie' : 'Secourir et escorter jusqu’à la base',
            detail: colony
              ? `Ajoute directement ${candidate.name} à ${colony.colonyName} plus du Prestige.`
              : 'Gagnez la gratitude fédérale, de l’XP et une prime de sauvetage.',
            successChance: 92,
            onSuccessText: colony
              ? `${candidate.name} a accepté votre invitation avec soulagement et a immédiatement rejoint ${colony.colonyName} !`
              : `${candidate.name} a atteint la base sain et sauf et a récompensé votre équipage en crédits et carburant.`,
            onFailureText: 'Le câble tracteur a cédé une fois en éraflant votre coque, mais le pilote a survécu.',
            successDelta: {
              xp: 95 + officer.level * 10,
              standing: 35,
              morale: 8,
              credits: colony ? 180 : 520,
              addColonist: colony ? candidate : undefined,
            },
            failureDelta: { xp: 40, hull: -8, standing: 12 },
          },
          {
            id: 'relay',
            label: 'Relayer les coordonnées à la patrouille la plus proche',
            detail: 'Économisez carburant et énergie tout en assurant les secours.',
            successChance: 100,
            onSuccessText: 'Un cotre voisin a recueilli le pionnier dans l’heure.',
            successDelta: { xp: 35, standing: 10 },
          },
        ],
      };
    },
  ];

  return pickRandom(pool)();
}

export function createColonyExecutiveEvent(state: GameState): NarrativeEvent {
  const colony = state.colony!;
  const chief = colony.chief!;
  const newSettler = generateColonistCandidates(1)[0];

  const pool: (() => NarrativeEvent)[] = [
    () => ({
      id: randomId('col_evt'),
      category: 'colony',
      title: `Dépêche subspatiale du Chef ${chief.name}`,
      subtitle: `${colony.colonyName} · Décision exécutive`,
      description: `Le Chef ${chief.name} rapporte : « Un convoi de la Guilde marchande souhaite louer un entrepôt de surface dédié pour 1 600 CR d’avance. Cela gonflera notre trésorerie communautaire, mais les fermiers redoutent le bruit. »`,
      image: ASSETS.colony,
      choices: [
        {
          id: 'approve_lease',
          label: 'Approuver le bail de la Guilde (+1 600 CR en trésorerie)',
          detail: 'Financement rapide pour l’expansion autonome ; légère baisse de moral.',
          successChance: 100,
          onSuccessText: `Le Chef ${chief.name} a signé la charte et déposé 1 600 CR dans la trésorerie de ${colony.colonyName}.`,
          successDelta: { treasury: 1600, colonyMorale: -4, xp: 75, standing: 15 },
        },
        {
          id: 'revenue_share',
          label: 'Négocier une charte de marché écologique',
          detail: 'Test de Diplomatie pour revenus de trésorerie et hausse de moral.',
          statCheck: 'diplomacy',
          successChance: clampChance(50 + getEffectiveSkill(state, 'diplomacy') * 0.8),
          onSuccessText: 'La Guilde a accepté de financer des serres solaires à côté de son dépôt — tout le monde y gagne !',
          onFailureText: 'La Guilde a refusé ces conditions, mais les colons ont apprécié votre défense de leurs intérêts.',
          successDelta: { treasury: 1100, colonyMorale: 8, food: 25, xp: 110 },
          failureDelta: { colonyMorale: 4, xp: 40 },
        },
        {
          id: 'decline_lease',
          label: 'Refuser et organiser une Fête des récoltes (300 CR)',
          detail: 'Préservez la quiétude du village et attirez un nouveau colon.',
          costCredits: 300,
          successChance: 100,
          onSuccessText: `La musique a résonné sur les terrasses cultivées ! Le moral a bondi et ${newSettler.name} a décidé de s’installer durablement.`,
          successDelta: { colonyMorale: 14, addColonist: newSettler, xp: 85, morale: 6 },
        },
      ],
    }),
    () => ({
      id: randomId('col_evt'),
      category: 'colony',
      title: `Pic de trafic orbital à ${colony.starbase ? colony.starbase.name : colony.colonyName}`,
      subtitle: `Chef ${chief.name} · Opérations coloniales`,
      description: `Le Chef ${chief.name} transmet : « Trois cargos frontaliers avariés viennent d’arriver en demandant des soudures de coque d’urgence et des vivres frais. Nous pouvons facturer au tarif fort ou troquer contre des minerais rares. »`,
      image: colony.starbase ? ASSETS.starbase : ASSETS.colony,
      choices: [
        {
          id: 'bill_cash',
          label: 'Facturer plein tarif les réparations et vivres d’urgence',
          detail: 'Manne financière partagée entre vous et la trésorerie communautaire.',
          successChance: 100,
          onSuccessText: 'Les capitaines ont payé rubis sur l’ongle — alimentant votre budget de flotte et la trésorerie du village.',
          successDelta: { credits: 950, treasury: 950, xp: 80 },
        },
        {
          id: 'barter_ores',
          label: 'Accepter du dilithium et des isolinéaires en paiement',
          detail: 'Constituez un stock de matériaux navals de haute qualité.',
          successChance: 100,
          onSuccessText: 'Leurs soutes ont livré du dilithium pur et des bobines isolinéaires pour votre chantier spatial.',
          successDelta: { resources: { dilithium: 3, isolinear: 3, tritanium: 4 }, xp: 85, colonyMorale: 4 },
        },
        {
          id: 'humanitarian',
          label: 'Réparer à prix coûtant pour bâtir votre réputation',
          detail: 'Augmente le Prestige, le moral colonial et attire des colons qualifiés.',
          successChance: 100,
          onSuccessText: `La générosité de ${colony.colonyName} a fait le tour du quadrant. ${newSettler.name} a signé pour vous rejoindre !`,
          successDelta: { standing: 45, colonyMorale: 10, addColonist: newSettler, xp: 90 },
        },
      ],
    }),
  ];

  return pickRandom(pool)();
}

export function createSpaceBattleEvent(state: GameState, node: StarNode): NarrativeEvent {
  const quadrant = QUADRANTS.find((q) => q.id === node.quadrantId)!;
  const mult = quadrant.rewardMultiplier;
  const isBoss = node.type === 'boss';
  const shipPower = getShipPowerScore(state);
  const targetPower = isBoss ? node.danger * 135 : node.danger * 72;
  const powerDelta = (shipPower - targetPower) * 0.35;
  const perkBonus = state.officer.perks.includes('phaser_overclock') ? 14 : 0;
  const relicBossBonus = isBoss && state.ship?.artifacts.includes('singularity_lens') ? 12 : 0;
  const synergies = getActiveSynergies(state.crew);
  const hasOvercharge = synergies.includes('Barrage de phaseurs surchargé');

  const attackChance = clampChance(56 + powerDelta + getEffectiveSkill(state, 'tactics') * 0.45 + perkBonus + relicBossBonus);
  const synChance = clampChance(attackChance + 14);
  const bluffChance = clampChance(
    44 + getEffectiveSkill(state, 'diplomacy') * 0.7 + (state.officer.perks.includes('silver_tongue') ? 10 : 0) - (isBoss ? 12 : 0)
  );
  const evadeChance = clampChance(58 + (state.ship ? state.ship.modules.warp * 8 : 0) + getEffectiveSkill(state, 'command') * 0.5);

  const rewardCredits = Math.round((isBoss ? 2400 : 880) * mult * (state.officer.perks.includes('phaser_overclock') ? 1.25 : 1));
  const rewardXp = Math.round((isBoss ? 360 : 140) * mult);
  const salvageQty = Math.max(2, Math.round((isBoss ? 8 : 3) * mult));
  const hullHit = isBoss ? 28 : 16;

  // Potential undiscovered artifact on Boss victory!
  const missingArtifacts = PRECURSOR_ARTIFACTS.filter((a) => !state.discoveredArtifacts.includes(a.id));
  const bossArtifact = isBoss && missingArtifacts.length > 0 ? pickRandom(missingArtifacts).id : undefined;

  const choices: EventChoice[] = [
    {
      id: 'phaser_barrage',
      label: isBoss ? 'Lancer un barrage complet sur le cœur du cuirassé' : 'Verrouiller phaseurs et salve de torpilles',
      detail: `Puissance ${shipPower} contre Menace ${targetPower}. Fort butin, XP et récupération.`,
      statCheck: 'tactics' as SkillKey,
      successChance: attackChance,
      perkTag: state.officer.perks.includes('phaser_overclock') ? 'Surcharge phaseurs' : undefined,
      onSuccessText: isBoss
        ? 'Votre salve a fracturé le cœur du Léviathan ! Les capsules de sauvetage se dispersent tandis que vos équipes récupèrent des alliages rares.'
        : 'Des coups directs ont effondré les boucliers ennemis ! Leur équipage a largué ses soutes avant de fuir en distorsion.',
      onFailureText: 'Un tir de riposte intense a frappé vos déflecteurs et tordu le blindage externe avant votre décrochage.',
      successDelta: {
        xp: rewardXp,
        credits: rewardCredits,
        standing: isBoss ? 120 : 40,
        morale: 8,
        hull: -Math.round(hullHit * 0.35),
        resources: {
          tritanium: salvageQty,
          isolinear: Math.max(1, Math.floor(salvageQty * 0.65)),
          dilithium: isBoss ? Math.max(2, Math.floor(salvageQty * 0.5)) : 1,
        },
        unlockArtifactId: bossArtifact,
      },
      failureDelta: {
        xp: Math.round(rewardXp * 0.35),
        hull: -hullHit,
        morale: -8,
      },
    },
  ];

  if (hasOvercharge) {
    choices.unshift({
      id: 'synergy_overcharge',
      label: 'Synergie passerelle : Barrage de phaseurs surchargé',
      detail: 'Tactique + Ingénierie injectent le plasma Warp directement dans les batteries avant.',
      statCheck: 'tactics' as SkillKey,
      successChance: synChance,
      synergyTag: 'Synergie passerelle',
      perkTag: undefined,
      onSuccessText: 'La surcharge synchronisée Tactique–Ingénierie a tranché net les boucliers adverses en une seule passe aveuglante !',
      onFailureText: 'La décharge a entaillé leur coque mais provoqué un léger retour sur vos boucliers.',
      successDelta: {
        xp: Math.round(rewardXp * 1.15),
        credits: Math.round(rewardCredits * 1.15),
        standing: isBoss ? 140 : 48,
        morale: 10,
        hull: -Math.round(hullHit * 0.2),
        resources: {
          tritanium: salvageQty + 2,
          isolinear: Math.max(2, Math.floor(salvageQty * 0.8)),
          dilithium: isBoss ? 4 : 2,
        },
        unlockArtifactId: bossArtifact,
      },
      failureDelta: {
        xp: Math.round(rewardXp * 0.45),
        hull: -Math.round(hullHit * 0.65),
        morale: -4,
      },
    });
  }

  choices.push(
    {
      id: 'hail_bluff',
      label: 'Ouvrir les fréquences et bluffer l’arrivée de renforts',
      detail: 'Utilisez la Diplomatie pour éviter les dégâts et extorquer un tribut.',
      statCheck: 'diplomacy' as SkillKey,
      successChance: bluffChance,
      perkTag: state.officer.perks.includes('silver_tongue') ? 'Diplomate d’argent' : undefined,
      onSuccessText: 'Convaincu qu’une escadre arrivait dans la seconde, le commandant hostile a largué des caisses de tribut et battu en retraite.',
      onFailureText: 'Ils ont percé à jour le leurre de capteurs et lâché une salve d’adieu sur votre proue.',
      successDelta: {
        xp: Math.round(rewardXp * 0.85),
        credits: Math.round(rewardCredits * 0.72),
        standing: 38,
        resources: { deuterium: Math.max(2, Math.round(3 * mult)), isolinear: 1 },
      },
      failureDelta: {
        xp: 35,
        hull: -Math.round(hullHit * 0.8),
        morale: -5,
      },
    },
    {
      id: 'evasive',
      label: 'Exécuter un décrochage évasif à haute distorsion',
      detail: 'Préservez votre coque et quittez l’engagement proprement.',
      statCheck: 'command' as SkillKey,
      successChance: evadeChance,
      perkTag: undefined,
      onSuccessText: 'Votre barre a fendu leur arc de tir et sauté hors de portée en toute sécurité.',
      onFailureText: 'Une torpille rasante a éraflé votre blindage arrière au moment où le champ Warp s’enclenchait.',
      successDelta: { xp: 40, morale: 2 },
      failureDelta: { xp: 25, hull: -10 },
    }
  );

  return {
    id: randomId('battle'),
    category: 'combat',
    title: isBoss ? `Affrontement de boss : ${node.name}` : `Contact hostile à ${node.name}`,
    subtitle: `${quadrant.name} · Danger ${node.danger}/5`,
    description: isBoss
      ? `${node.description} Les klaxons d’alerte rouge résonnent sur la passerelle — vaincre ce vaisseau ultime garantit un butin et un prestige immenses.`
      : `${node.description} Leurs systèmes d’armes se verrouillent sur votre coque.`,
    image: ASSETS.expedition,
    choices,
  };
}

export function createAwayMissionEvent(state: GameState, node: StarNode): NarrativeEvent {
  const quadrant = QUADRANTS.find((q) => q.id === node.quadrantId)!;
  const mult = quadrant.rewardMultiplier;
  const prospectorMult = state.officer.perks.includes('void_prospector') ? 1.35 : 1;
  const relicBonus = state.ship?.artifacts.includes('quantum_harvester') ? 2 : 0;
  const synergies = getActiveSynergies(state.crew);

  const sciChance = clampChance(50 + getEffectiveSkill(state, 'science') * 0.8 + (state.ship ? state.ship.modules.sensors * 4 : 0));
  const mineChance = clampChance(55 + getEffectiveSkill(state, 'engineering') * 0.75);
  const dipChance = clampChance(
    48 + getEffectiveSkill(state, 'diplomacy') * 0.85 + (synergies.includes('Premier contact diplomatique') ? 12 : 0)
  );

  const durYield = Math.round((3 + node.danger * 1.5) * mult * prospectorMult) + relicBonus;
  const dilYield = Math.max(1, Math.round(1.4 * mult * prospectorMult)) + (relicBonus > 0 ? 1 : 0);
  const bioYield = Math.round((2 + node.danger) * mult * prospectorMult) + relicBonus;
  const baseXp = Math.round(125 * mult);

  return {
    id: randomId('away'),
    category: 'away',
    title: `Mission planétaire : ${node.name}`,
    subtitle: `${quadrant.name} · Expédition de surface`,
    description: `${node.description} Votre téléporteur verrouille trois zones d’atterrissage prometteuses à la surface.`,
    image: ASSETS.colony,
    choices: [
      {
        id: 'surface_mine',
        label: 'Déployer les foreuses portables sur la crête minérale',
        detail: `Récolte de ressources au sol (+${durYield} duranium, +${dilYield} dilithium).`,
        statCheck: 'engineering',
        successChance: mineChance,
        perkTag: state.officer.perks.includes('void_prospector') ? 'Prospecteur du Vide' : undefined,
        onSuccessText: 'Les foreuses sismiques ont percé droit dans de riches veines de duranium et poches de dilithium lumineuses !',
        onFailureText: 'Un léger éboulement a forcé une téléportation anticipée, mais vous gardez une modeste sacoche de minerai.',
        successDelta: {
          xp: baseXp,
          resources: { duranium: durYield, dilithium: dilYield },
          credits: Math.round(240 * mult),
          standing: 20,
        },
        failureDelta: {
          xp: Math.round(baseXp * 0.45),
          health: -10,
          resources: { duranium: Math.max(1, Math.floor(durYield * 0.4)) },
        },
      },
      {
        id: 'bio_survey',
        label: 'Étudier la flore étrangère et scanner les monolithes anciens',
        detail: `Récoltez des bio-échantillons xéno (+${bioYield}) et beaucoup d’XP scientifique.`,
        statCheck: 'science',
        successChance: sciChance,
        synergyTag: synergies.includes('Protocole de bio-confinement') ? 'Bio-confinement' : undefined,
        onSuccessText: 'Votre tricordeur a catalogué une flore luminescente rare et déchiffré un fragment de carte stellaire enfoui !',
        onFailureText: 'Des spores en suspension ont déclenché un cycle de décontamination d’urgence sur la plateforme.',
        successDelta: {
          xp: Math.round(baseXp * 1.25),
          resources: { biosamples: bioYield, isolinear: Math.max(1, Math.floor(mult)) },
          standing: 32,
          credits: Math.round(320 * mult),
        },
        failureDelta: {
          xp: Math.round(baseXp * 0.4),
          health: -8,
          resources: { biosamples: 1 },
        },
      },
      {
        id: 'first_contact',
        label: 'Explorer l’avant-poste local et les signaux marchands',
        detail: 'Test de Diplomatie pour crédits, Prestige et volontaires potentiels.',
        statCheck: 'diplomacy',
        successChance: dipChance,
        synergyTag: synergies.includes('Premier contact diplomatique') ? 'Synergie passerelle' : undefined,
        onSuccessText: 'Votre protocole de premier contact respectueux a ravi l’avant-poste frontalier — ils vous offrent cristaux rares et crédits !',
        onFailureText: 'Un malentendu culturel a écourté les discussions, renvoyant votre équipe les mains vides.',
        successDelta: {
          xp: Math.round(baseXp * 1.15),
          credits: Math.round(620 * mult),
          standing: 48,
          morale: 8,
          resources: { dilithium: Math.max(1, Math.floor(mult)), biosamples: 2 },
        },
        failureDelta: {
          xp: 45,
          morale: -5,
        },
      },
    ],
  };
}

export function createMultiStepExpeditionEvent(state: GameState, node: StarNode): NarrativeEvent {
  const quadrant = QUADRANTS.find((q) => q.id === node.quadrantId)!;
  const mult = quadrant.rewardMultiplier;
  const missingArtifacts = PRECURSOR_ARTIFACTS.filter((a) => !state.discoveredArtifacts.includes(a.id));
  const candidateArtifact = missingArtifacts.length > 0 ? pickRandom(missingArtifacts) : null;
  const rescuedSettler = generateColonistCandidates(1)[0];

  const step2: NarrativeEvent = {
    id: randomId('exp_s2'),
    category: 'expedition',
    title: `Chambre intérieure · ${node.name}`,
    subtitle: `${quadrant.name} · Chaîne spatiale profonde`,
    stepLabel: 'Étape 2 sur 2',
    description: candidateArtifact
      ? `Derrière la cloison forcée flotte un piédestal Précurseur intact abritant ${candidateArtifact.name}, flanqué d’arcs plasma instables.`
      : 'Dans la chambre centrale repose une réserve intacte de dilithium pur, de cœurs isolinéaires et d’un ancien registre stellaire.',
    image: ASSETS.expedition,
    choices: [
      {
        id: 'claim_relic',
        label: candidateArtifact
          ? `Extraire ${candidateArtifact.name} avant l’effondrement`
          : 'Sécuriser le cœur de la chambre Précurseur',
        detail: candidateArtifact
          ? `Test décisif pour obtenir un artefact Précurseur permanent (${candidateArtifact.effectText}).`
          : 'Jackpot massif de ressources rares, d’XP et de crédits.',
        statCheck: 'science',
        successChance: clampChance(50 + getEffectiveSkill(state, 'science') * 0.72 + (state.ship ? state.ship.modules.sensors * 5 : 0)),
        onSuccessText: candidateArtifact
          ? `Votre champ de confinement a tenu ! Vous revenez à bord en possession du légendaire ${candidateArtifact.name} !`
          : 'Vous avez extrait l’intégralité du cœur Précurseur proprement tandis que la chambre se refermait derrière vous !',
        onFailureText: 'Une onde de choc a secoué votre vaisseau et endommagé les boucliers, mais vous rapportez plusieurs fragments d’alliage.',
        successDelta: {
          xp: Math.round(280 * mult),
          credits: Math.round(1350 * mult),
          standing: 75,
          morale: 12,
          resources: { dilithium: Math.round(2 * mult), isolinear: Math.round(3 * mult) },
          unlockArtifactId: candidateArtifact?.id,
        },
        failureDelta: {
          xp: Math.round(90 * mult),
          hull: -14,
          resources: { isolinear: 2 },
        },
      },
      {
        id: 'safe_extract',
        label: 'Démonter les conduits stabilisateurs externes et se replier',
        detail: 'Matériaux garantis et sortie sûre sans aucun risque pour la coque.',
        successChance: 100,
        onSuccessText: 'Discipliné et net — votre équipe a sécurisé des alliages de grande valeur avant la surcharge de l’anomalie.',
        successDelta: {
          xp: Math.round(140 * mult),
          credits: Math.round(680 * mult),
          resources: { tritanium: Math.round(3 * mult), isolinear: Math.round(2 * mult), deuterium: 4 },
        },
      },
    ],
  };

  return {
    id: randomId('exp_s1'),
    category: 'expedition',
    title: `Anomalie profonde : ${node.name}`,
    subtitle: `${quadrant.name} · Expédition en plusieurs étapes`,
    stepLabel: 'Étape 1 sur 2',
    description: `${node.description} Les scans longue portée détectent une chambre scellée émettant de faibles harmoniques Précurseurs — ainsi qu’une capsule de survie accrochée à l’anneau externe.`,
    image: ASSETS.expedition,
    choices: [
      {
        id: 'breach_vault',
        label: 'Surcharger le sas externe et s’enfoncer à l’intérieur',
        detail: 'Débloque l’étape 2 de la chambre pour tenter de récupérer un artefact Précurseur.',
        statCheck: 'engineering',
        successChance: clampChance(58 + getEffectiveSkill(state, 'engineering') * 0.7),
        onSuccessText: 'Les sceaux antiques se sont ouverts dans un sifflement, révélant un couloir lumineux vers la chambre intérieure !',
        onFailureText: 'Une impulsion défensive automatisée a brûlé vos boucliers, vous forçant à abandonner la brèche.',
        successDelta: { xp: Math.round(90 * mult), resources: { isolinear: 1 } },
        failureDelta: { xp: 45, hull: -12 },
        nextStep: step2,
      },
      {
        id: 'rescue_pod',
        label: state.colony ? 'Tracter la capsule de survie et recruter le survivant' : 'Tracter la capsule pour la prime de sauvetage',
        detail: state.colony
          ? `Sauvetage sûr octroyant du Prestige et ajoutant ${rescuedSettler.name} à votre colonie.`
          : 'Sauvetage humanitaire sûr offrant de généreux crédits et de l’XP.',
        successChance: 95,
        onSuccessText: state.colony
          ? `Vous avez tiré ${rescuedSettler.name} de stase — il/elle a promis ses compétences à ${state.colony.colonyName} !`
          : `Vous avez tiré ${rescuedSettler.name} de stase ; sa guilde reconnaissante a viré une prime de sauvetage immédiate.`,
        onFailureText: 'La batterie de la capsule a lâché durant le transfert, ne laissant qu’une télémétrie récupérable.',
        successDelta: {
          xp: Math.round(135 * mult),
          credits: Math.round(520 * mult),
          standing: 42,
          morale: 8,
          addColonist: state.colony ? rescuedSettler : undefined,
        },
        failureDelta: { xp: 40, resources: { tritanium: 2 } },
      },
    ],
  };
}
