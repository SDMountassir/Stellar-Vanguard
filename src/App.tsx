import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Compass,
  FastForward,
  Home,
  LayoutDashboard,
  Menu,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { AddictiveHubView } from './components/AddictiveHubView';
import { AdventuresView } from './components/AdventuresView';
import { CareerLogView } from './components/CareerLogView';
import { CareerModal } from './components/CareerModal';
import { ColonyFoundingModal } from './components/ColonyFoundingModal';
import { ColonyView } from './components/ColonyView';
import { CommissionScreen } from './components/CommissionScreen';
import { CrewView } from './components/CrewView';
import { CrisisBanner } from './components/CrisisBanner';
import { DashboardView } from './components/DashboardView';
import { EventModal } from './components/EventModal';
import { MiniGameModal } from './components/MiniGameModal';
import { MissionsView } from './components/MissionsView';
import { OfficerSidebar } from './components/OfficerSidebar';
import { PlanetExplorerModal } from './components/PlanetExplorerModal';
import { GoogleDriveExportButton } from './components/GoogleDriveExportButton';
import { PromotionCeremonyModal } from './components/PromotionCeremonyModal';
import { OfflineIndicator, PWAInstallButton, UpdateReadyBanner } from './components/PWAInstallButton';
import { ShipyardView } from './components/ShipyardView';
import { SpaceDungeonModal } from './components/SpaceDungeonModal';
import { StarMapView } from './components/StarMapView';
import { TacticalCombatModal } from './components/TacticalCombatModal';
import { ToastItem, ToastStack } from './components/ToastStack';
import { ZimaOSOfflineButton } from './components/ZimaOSOfflineButton';
import { usePWAUpdate } from './hooks/usePWAUpdate';
import { getAccessToken } from './services/googleAuth';
import { autoSyncSaveToGoogleDrive, getDriveAutoSyncEnabled } from './services/googleDriveExport';
import { sfx } from './game/audio';
import {
  COLONIST_ROLE_LABELS,
  COLONY_BUILDINGS,
  CROPS,
  QUADRANTS,
  RANKS,
  RESOURCES,
  STARBASE_MODULES,
} from './game/data';
import {
  addLog,
  advanceStardate,
  buildLegacyRecord,
  buildOrBuyShip,
  buildOrbitalStarbase,
  canPromote,
  claimPlanetColony,
  createInitialGameState,
  formatCalendarDate,
  formatStardate,
  getCargoCapacity,
  getCargoUsed,
  getColonyBuildingCost,
  getColonyHousingCap,
  getColonySurveyFarmMult,
  getMaxFarmPlots,
  getStarbaseModuleCost,
  getWaitingDecisionCount,
  grantOfficerXp,
  hydrateExportAutoTrade,
  EXPORT_TRADE_ITEM_IDS,
  leaveStarfleetService,
  loadLegacyHall,
  loadSavedGame,
  rejoinStarfleetService,
  resolveEventChoice,
  runPlanetarySurveyScan,
  saveGame,
  saveLegacyRecord,
  transferToFleetShip,
  upgradeShipModule,
} from './game/engine';
import {
  buyAuctionRelic,
  buyBlackMarketGear,
  executeBattleAction,
  researchTechnology,
  runSmugglingContract,
  setBattlePowerMode,
  startCrisisBossBattle,
  startNemesisTacticalBattle,
  startTacticalBattle,
  tradeStock,
  useCrewBattleAbility,
} from './game/advancedSystems';
import {
  advanceTerraforming,
  appendTimelineMilestone,
  applyMarketShock,
  buildInDistrict,
  completeStarbaseContract,
  formatRealPlayTime,
  generateProceduralSector,
  getMegaprojectBonuses,
  investInMegaproject,
  renamePlanetOrDiscovery,
  resolveColonyRequestChoice,
  runOrbitalRefinery,
  scanPlanetDiscovery,
} from './game/livingGalaxySystems';
import {
  CrateDropResult,
  DaboSpinResult,
  breachSalvageCell,
  cashOutSalvageDive,
  claimBounty,
  clearFinishedDive,
  forgePrecursorRelicFromShards,
  getBountyProgress,
  openSupplyCrate,
  resolveVoid21Hand,
  spinQuantumDabo,
  startSalvageDive,
  useSalvageScanner,
} from './game/addictiveSystems';
import {
  createAwayMissionEvent,
  createMultiStepExpeditionEvent,
} from './game/events';
import {
  addPersonalBond,
  claimSecondaryColony,
  continueAsHeir,
  depositResourcesRespectingCap,
  dispatchAutonomousMission,
  giftFactionTribute,
  interactWithBond,
  respondToGalacticCrisis,
  sendDiplomaticEnvoy,
  signFactionTreaty,
  toggleSecondaryCargoRoute,
  upgradeSecondaryColony,
} from './game/expansions';
import {
  activateOverdrive,
  claimMonthlyChallenge,
  claimMonthlySupplyDrop,
  claimSeasonTier,
  createPromotionCeremony,
  executeOperationChainStep,
  executePlayableMission,
  generatePlayableMissions,
  generateSingleRandomMission,
  getColonyPerkEffects,
  getEffectiveMissionEnergyCost,
  getEffectiveMissionFuelCost,
  getOfficerPerkEffects,
  getReadySeasonTiers,
  getUnlockedFeatures,
  grantColonyXp,
  incrementChallengeProgress,
  resolveDoubleOrNothing,
  upgradeColonyPerk,
  upgradeOfficerPerk,
} from './game/progressionSystems';
import {
  COMMAND_DOCTRINES,
  MINIGAME_LABELS,
  STORY_CAMPAIGNS,
  chooseCrewSpecialization,
  createNemesis,
  createSpaceDungeon,
  descendDungeonDepth,
  getCrewNextLevelXp,
  getDoctrineDef,
  getEffectiveRankIndex,
  getMiniGameForMission,
  getOfficerDisplayTitle,
  grantCrewXpToRoster,
  hydrateCrewMember,
  hydrateVarietyState,
  moveDungeonPlayer,
  resolveDungeonRoomChoice,
} from './game/varietySystems';
import {
  BlackMarketGearId,
  BridgeCrewMember,
  BridgeStation,
  CareerMode,
  ChiefDelegation,
  ChiefDirective,
  Colonist,
  ColonyBuildingId,
  ColonyCharterId,
  ColonyChief,
  ColonyLandingSiteId,
  ColonyPerkId,
  CombatPowerMode,
  CropId,
  DivisionId,
  DoctrineId,
  EventChoice,
  ExportTradeItemId,
  FactionId,
  GameState,
  LegacyRecord,
  MainTab,
  MegaprojectId,
  MiniGameKind,
  OfficerProfile,
  PlayableMission,
  QuadrantId,
  RepairFeePolicy,
  ResourceId,
  SecondaryColonySpec,
  ShipClassId,
  ShipModuleKey,
  SkillKey,
  SpeciesId,
  StarNode,
  StarbaseModuleId,
  TaxPolicy,
  TechId,
} from './game/types';

const SKILL_FR: Record<SkillKey, string> = {
  command: 'Commandement',
  tactics: 'Tactique',
  science: 'Science',
  engineering: 'Ingénierie',
  diplomacy: 'Diplomatie',
};

const MODULE_FR: Record<ShipModuleKey, string> = {
  hull: 'Coque',
  warp: 'Distorsion',
  weapons: 'Armement',
  shields: 'Boucliers',
  sensors: 'Capteurs',
  cargo: 'Soute',
};

export default function App() {
  const [savedCareer, setSavedCareer] = useState<GameState | null>(() => loadSavedGame());
  const [legacyRecords, setLegacyRecords] = useState<LegacyRecord[]>(() => loadLegacyHall());
  const [state, setState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [careerModal, setCareerModal] = useState<'skills' | 'promotion' | 'career' | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lastCrateDrop, setLastCrateDrop] = useState<CrateDropResult | null>(null);
  const [lastDaboResult, setLastDaboResult] = useState<DaboSpinResult | null>(null);
  const [dungeonOpen, setDungeonOpen] = useState(false);
  const [explorerNodeId, setExplorerNodeId] = useState<string | null>(null);
  const [foundingNode, setFoundingNode] = useState<StarNode | null>(null);
  const [clockSpeed, setClockSpeed] = useState<'manual' | 'x1' | 'x2'>('manual');
  const [activeMiniGame, setActiveMiniGame] = useState<{
    kind: MiniGameKind;
    title: string;
    subtitle: string;
    difficulty: number;
    missionId?: string;
  } | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const advanceMonthRef = useRef<() => void>(() => {});
  const lastSavedSnapshotRef = useRef<{
    time: number;
    credits: number;
    stardate: number;
    energy: number;
    playTime: number;
  }>({ time: 0, credits: -1, stardate: -1, energy: -1, playTime: -1 });
  const pwaUpdate = usePWAUpdate();

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (title: string, detail?: string, tone: ToastItem['tone'] = 'gold') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const showToast = (msg: string, detail?: string, tone: ToastItem['tone'] = 'gold') => {
    pushToast(msg, detail, tone);
  };

  const isPlayingActive = Boolean(state && state.phase === 'PLAYING');
  const clockAutoPaused = Boolean(
    !state ||
      state.phase !== 'PLAYING' ||
      getWaitingDecisionCount(state) > 0 ||
      state.activeEvent ||
      state.lastOutcome ||
      state.activeBattle ||
      state.activeCrisis ||
      state.promotionCeremony ||
      dungeonOpen ||
      activeMiniGame ||
      explorerNodeId ||
      foundingNode ||
      careerModal
  );

  // Auto-save active career (immediate on real actions, throttled every 5s for pure play-timer ticks)
  useEffect(() => {
    if (state && state.phase === 'PLAYING') {
      sfx.enabled = state.soundEnabled;
      const now = Date.now();
      const snap = lastSavedSnapshotRef.current;
      const onlyPlayTimerTicked =
        (state.playTimeSeconds || 0) !== snap.playTime &&
        state.officer.credits === snap.credits &&
        state.officer.stardate === snap.stardate &&
        state.officer.energy === snap.energy;
      if (!onlyPlayTimerTicked || now - snap.time >= 5000) {
        saveGame(state);
        setSavedCareer(state);
        lastSavedSnapshotRef.current = {
          time: now,
          credits: state.officer.credits,
          stardate: state.officer.stardate,
          energy: state.officer.energy,
          playTime: state.playTimeSeconds || 0,
        };
      }
    }
  }, [state]);

  // Real play time accumulator (1s while active & tab visible)
  useEffect(() => {
    if (!isPlayingActive) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setState((prev) =>
        prev && prev.phase === 'PLAYING'
          ? { ...prev, playTimeSeconds: (prev.playTimeSeconds || 0) + 1 }
          : prev
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlayingActive]);

  // Optional Galactic Auto-Clock (x1 = 12s/month, x2 = 6s/month, auto-pauses on modals/events/crisis)
  useEffect(() => {
    if (clockSpeed === 'manual' || clockAutoPaused) return;
    const delayMs = clockSpeed === 'x2' ? 6000 : 12000;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      advanceMonthRef.current();
    }, delayMs);
    return () => window.clearInterval(id);
  }, [clockSpeed, clockAutoPaused]);

  const handleStartNew = (params: {
    name: string;
    species: SpeciesId;
    division: DivisionId;
    careerMode: CareerMode;
    legacyBonusId: string | null;
  }) => {
    const fresh = createInitialGameState(params);
    setState(fresh);
    setActiveTab('dashboard');
    sfx.playPromotion();
  };

  const handleContinue = () => {
    if (savedCareer) {
      setState(savedCareer);
      setActiveTab('dashboard');
      sfx.playTick();
    }
  };

  const handleRestoreCloudSave = (
    payload: {
      activeCareer: GameState | null;
      legacyHall: LegacyRecord[];
    },
    sourceLabel = 'Google Drive'
  ) => {
    if (Array.isArray(payload.legacyHall) && payload.legacyHall.length > 0) {
      for (const rec of payload.legacyHall) {
        saveLegacyRecord(rec);
      }
      setLegacyRecords(loadLegacyHall());
    }
    if (payload.activeCareer) {
      saveGame(payload.activeCareer);
      const hydrated = loadSavedGame();
      if (hydrated) {
        setSavedCareer(hydrated);
        setState(hydrated);
        setActiveTab('dashboard');
        showToast(`Carrière restaurée depuis ${sourceLabel} !`);
      }
    }
  };

  if (!state) {
    return (
      <>
        <div className="fixed top-3 right-3 z-40 flex flex-wrap items-center justify-end gap-1.5 max-w-[calc(100vw-1.5rem)]">
          <ZimaOSOfflineButton
            currentSave={savedCareer}
            legacyRecords={legacyRecords}
            pwaUpdate={pwaUpdate}
            onRestoreLocalSave={handleRestoreCloudSave}
          />
          <GoogleDriveExportButton
            currentSave={savedCareer}
            legacyRecords={legacyRecords}
            onRestoreCloudSave={handleRestoreCloudSave}
          />
          <PWAInstallButton pwaUpdate={pwaUpdate} />
        </div>
        <UpdateReadyBanner pwaUpdate={pwaUpdate} />
        <CommissionScreen
          hasSavedCareer={Boolean(savedCareer)}
          savedSummary={
            savedCareer
              ? {
                  name: savedCareer.officer.name,
                  rank: getOfficerDisplayTitle(savedCareer.officer),
                  stardate: formatStardate(savedCareer.officer.stardate),
                }
              : undefined
          }
          legacyRecords={legacyRecords}
          onContinue={handleContinue}
          onStartNew={handleStartNew}
        />
        <OfflineIndicator />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Clear unread report badge when visiting Colony tab & close mobile drawer
  const handleNavigate = (tab: MainTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (tab === 'colony' && state.colony && state.colony.unreadReports > 0) {
      setState((prev) =>
        prev && prev.colony ? { ...prev, colony: { ...prev.colony, unreadReports: 0 } } : prev
      );
    }
  };

  const waitingCount = getWaitingDecisionCount(state);

  const handleOpenWaitingDecision = () => {
    setState((prev) => {
      if (!prev) return prev;
      if (prev.activeEvent || prev.lastOutcome) return prev;
      if (prev.pendingDecisions.length === 0) return prev;
      const [nextEvent, ...rest] = prev.pendingDecisions;
      return {
        ...prev,
        activeEvent: nextEvent,
        pendingDecisions: rest,
      };
    });
    sfx.playTick();
  };

  const handleDeferEvent = () => {
    setState((prev) => {
      if (!prev || !prev.activeEvent) return prev;
      return {
        ...prev,
        activeEvent: null,
        pendingDecisions: [prev.activeEvent, ...prev.pendingDecisions],
      };
    });
    showToast('Décision mise en attente — répondez-y avant d’avancer le mois');
    sfx.playTick();
  };

  const handleAdvanceStardate = () => {
    if (getWaitingDecisionCount(state) > 0) {
      handleOpenWaitingDecision();
      pushToast('Décisions en attente', 'Répondez aux événements avant d’avancer le mois.', 'coral');
      return;
    }
    sfx.playTick();
    const prevCredits = state.officer.credits;
    const next = advanceStardate(state);
    setState(next);

    const deltaCr = next.officer.credits - prevCredits;
    const streak = next.addictive.activeMonthsStreak || 0;
    const streakBonusNote =
      streak > 0 && streak % 5 === 0
        ? ' · Bonus 5 mois (+1 Caisse, +2 Atouts)'
        : streak > 0 && streak % 3 === 0
        ? ' · Bonus 3 mois (+1 Caisse)'
        : '';

    pushToast(
      `Nouveau mois : ${formatCalendarDate(next.officer)}`,
      `${deltaCr >= 0 ? '+' : ''}${deltaCr.toLocaleString('fr-FR')} CR · ÉN 100/100 · +45 Pts Saison${streakBonusNote}`,
      'cyan'
    );

    // Opt-in monthly Google Drive cloud auto-sync (only if explicitly confirmed by user & signed in)
    if (getDriveAutoSyncEnabled()) {
      const token = getAccessToken();
      if (token) {
        void autoSyncSaveToGoogleDrive(token, {
          version: 1,
          exportedAt: new Date().toISOString(),
          activeCareer: next,
          legacyHall: legacyRecords,
        })
          .then(() => {
            pushToast('Sauvegarde Drive synchronisée', 'Carrière enregistrée dans Stellar Vanguard WebApp.', 'emerald');
          })
          .catch(() => {
            // Silent non-blocking fallback if token expired or offline
          });
      }
    }
  };

  const handleTransferFleetShip = (vesselId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = transferToFleetShip(prev, vesselId);
      if (!next) return prev;
      const target = next.fleetVessels.find((v) => v.id === vesselId);
      sfx.playWarp();
      showToast(`Muté à bord de ${target?.name || 'un vaisseau de la Flotte'} !`);
      return next;
    });
  };

  const handleLeaveStarfleet = () => {
    setState((prev) => {
      if (!prev || prev.officer.careerMode === 'INDEPENDENT_PIONEER') return prev;
      sfx.playPromotion();
      showToast('Service actif quitté — vous pouvez désormais revendiquer une planète et bâtir votre colonie !');
      return leaveStarfleetService(prev);
    });
  };

  const handleRejoinStarfleet = () => {
    setState((prev) => {
      if (!prev || prev.officer.careerMode === 'STARFLEET_ACTIVE') return prev;
      sfx.playPromotion();
      showToast('Réengagé dans le service actif de la Flotte !');
      return rejoinStarfleetService(prev);
    });
  };

  const handleQuickAction = (action: 'duty_shift' | 'academy_study' | 'shore_leave' | 'sim_drill') => {
    setState((prev) => {
      if (!prev) return prev;
      let officer = { ...prev.officer, stats: { ...prev.officer.stats } };
      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));
      const overdriveActive = (prev.addictive.overdriveActionsLeft || 0) > 0 && action !== 'shore_leave';
      const overdriveTier = prev.addictive.overdriveTier === 3 ? 3 : 2;
      const mult = overdriveActive ? overdriveTier : 1;
      const modeLabel = overdriveActive ? (overdriveTier === 3 ? ' · Mode Nova ×3' : ' · Hyper-Élan ×2') : '';
      let title = '';
      let summary = '';
      let toastDetail = '';

      if (action === 'duty_shift') {
        if (officer.energy < 25) return prev;
        const pay = (260 + getEffectiveRankIndex(officer) * 115) * mult;
        officer.energy -= 25;
        officer.credits += pay;
        officer.standing += 16;
        officer = grantOfficerXp(officer, 55 * mult, hasChronos);
        title = 'Quart supplémentaire accompli';
        summary = `Quart additionnel assuré à la console des opérations (+${pay.toLocaleString('fr-FR')} CR, +${55 * mult} XP, +16 Prestige${modeLabel}).`;
        toastDetail = `+${pay.toLocaleString('fr-FR')} CR · +${55 * mult} XP · +16 Prestige${modeLabel}`;
      } else if (action === 'academy_study') {
        if (officer.energy < 25) return prev;
        officer.energy -= 25;
        const stat: SkillKey = Math.random() > 0.5 ? 'science' : 'engineering';
        officer.stats[stat] += 1;
        officer = grantOfficerXp(officer, 85 * mult, hasChronos);
        title = 'Séminaire de l’Académie';
        summary = `Cours avancé validé (+${85 * mult} XP, +1 ${SKILL_FR[stat]}${modeLabel}).`;
        toastDetail = `+${85 * mult} XP · +1 ${SKILL_FR[stat]}${modeLabel}`;
      } else if (action === 'sim_drill') {
        if (officer.energy < 25) return prev;
        officer.energy -= 25;
        const stat: SkillKey = Math.random() > 0.5 ? 'tactics' : 'command';
        officer.stats[stat] += 1;
        officer.standing += 18;
        officer = grantOfficerXp(officer, 75 * mult, hasChronos);
        title = 'Exercice tactique en holopont';
        summary = `Réflexes de passerelle aiguisés en simulation de combat (+${75 * mult} XP, +1 ${SKILL_FR[stat]}, +18 Prestige${modeLabel}).`;
        toastDetail = `+${75 * mult} XP · +1 ${SKILL_FR[stat]} · +18 Prestige${modeLabel}`;
      } else {
        if (officer.credits < 180) return prev;
        officer.credits -= 180;
        officer.health = Math.min(100, officer.health + 20);
        officer.morale = Math.min(100, officer.morale + 18);
        officer.energy = Math.min(100, officer.energy + 25);
        title = 'Permission à la base spatiale';
        summary = 'Repos mérité sur la promenade (+20 Santé, +18 Moral, +25 Énergie).';
        toastDetail = '+20 Santé · +18 Moral · +25 ÉN';
      }

      const perkFx = getOfficerPerkEffects(officer);
      const nextOverdriveActions = overdriveActive
        ? Math.max(0, (prev.addictive.overdriveActionsLeft || 0) - 1)
        : prev.addictive.overdriveActionsLeft || 0;
      const nextOverdriveCharge =
        action === 'shore_leave' || overdriveActive
          ? prev.addictive.overdriveCharge || 0
          : Math.min(100, (prev.addictive.overdriveCharge || 0) + 18 + perkFx.overdriveBonusCharge);

      sfx.playSuccess();
      pushToast(title, toastDetail, overdriveActive ? 'gold' : 'cyan');
      let nextState: GameState = {
        ...prev,
        officer,
        addictive: {
          ...prev.addictive,
          overdriveCharge: nextOverdriveCharge,
          overdriveActionsLeft: nextOverdriveActions,
          overdriveTier: nextOverdriveActions > 0 ? overdriveTier : 2,
        },
        log: addLog(prev, 'career', title, summary),
      };
      nextState = incrementChallengeProgress(nextState, 'actions', 1);
      return nextState;
    });
  };

  const handleSelectChoice = (choice: EventChoice) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = resolveEventChoice(prev, choice);
      if (next.lastOutcome?.succeeded) {
        sfx.playSuccess();
      } else {
        sfx.playAlert();
      }
      return next;
    });
  };

  const handleContinueOutcome = () => {
    setState((prev) => {
      if (!prev) return prev;
      if (prev.lastOutcome?.nextStep) {
        return {
          ...prev,
          activeEvent: prev.lastOutcome.nextStep,
          lastOutcome: null,
        };
      }
      if (prev.pendingDecisions.length > 0) {
        const [nextEvent, ...rest] = prev.pendingDecisions;
        return {
          ...prev,
          activeEvent: nextEvent,
          pendingDecisions: rest,
          lastOutcome: null,
        };
      }
      return { ...prev, lastOutcome: null };
    });
  };

  const handleSpendSkill = (key: SkillKey) => {
    setState((prev) => {
      if (!prev || prev.officer.skillPoints <= 0) return prev;
      sfx.playTick();
      return {
        ...prev,
        officer: {
          ...prev.officer,
          skillPoints: prev.officer.skillPoints - 1,
          stats: {
            ...prev.officer.stats,
            [key]: prev.officer.stats[key] + 2,
          },
        },
      };
    });
  };

  const handleUpgradeOfficerPerk = (perkId: string, steps: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = upgradeOfficerPerk(prev, perkId, steps);
      if (!res) return prev;
      if (res.milestonesReached.length > 0) {
        const highest = res.milestonesReached[res.milestonesReached.length - 1];
        sfx.playPromotion();
        pushToast(
          `${highest.title} atteint !`,
          `+${highest.credits.toLocaleString('fr-FR')} CR · +${highest.crates} caisse(s)${
            highest.shards > 0 ? ` · +${highest.shards} Éclat(s)` : ''
          }`,
          'gold'
        );
      } else {
        sfx.playSuccess();
        pushToast(
          `Atout d’officier · Niv. ${res.newLevel}/100`,
          `+${res.upgradedBy} niveau${res.upgradedBy > 1 ? 'x' : ''} · +${res.upgradedBy * 18} Pts Saison`,
          'emerald'
        );
      }
      return res.next;
    });
  };

  const handleUpgradeColonyPerk = (perkId: ColonyPerkId, steps: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = upgradeColonyPerk(prev, perkId, steps);
      if (!res) return prev;
      if (res.milestonesReached.length > 0) {
        const highest = res.milestonesReached[res.milestonesReached.length - 1];
        sfx.playPromotion();
        pushToast(
          `Colonie · ${highest.title} !`,
          `+${highest.credits.toLocaleString('fr-FR')} CR trésor · +${highest.crates} caisse(s)${
            highest.shards > 0 ? ` · +${highest.shards} Éclat(s)` : ''
          }`,
          'gold'
        );
      } else {
        sfx.playSuccess();
        pushToast(
          `Atout colonial · Niv. ${res.newLevel}/100`,
          `+${res.upgradedBy} niveau${res.upgradedBy > 1 ? 'x' : ''} · +${res.upgradedBy * 18} Pts Saison`,
          'emerald'
        );
      }
      return res.next;
    });
  };

  const handleStartPromotionCeremony = () => {
    setState((prev) => {
      if (!prev || prev.officer.careerMode !== 'STARFLEET_ACTIVE' || !canPromote(prev.officer)) return prev;
      const ceremony = createPromotionCeremony(prev.officer.rankIndex, prev.officer.rankIndex + 1);
      sfx.playPromotion();
      setCareerModal(null);
      return {
        ...prev,
        promotionCeremony: ceremony,
      };
    });
  };

  const handleCompletePromotionCeremony = (choiceId: string) => {
    setState((prev) => {
      if (!prev || !prev.promotionCeremony) return prev;
      const cer = prev.promotionCeremony;
      const nextRank = RANKS[cer.toRankIndex];
      const base = cer.baseGift;
      const bonus = cer.bonusChoices.find((c) => c.id === choiceId) || cer.bonusChoices[0];
      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));

      const totalCredits = base.credits + (bonus?.credits || 0);
      const totalPerkPts = base.perkPoints + (bonus?.perkPoints || 0);
      const totalCrates = base.crates + (bonus?.crates || 0);
      const totalShards = base.shards + (bonus?.shards || 0);

      let resources = depositResourcesRespectingCap(prev, prev.resources, base.resources);
      if (bonus?.resources) {
        resources = depositResourcesRespectingCap(prev, resources, bonus.resources);
      }

      let officer: OfficerProfile = {
        ...prev.officer,
        rankIndex: cer.toRankIndex,
        credits: prev.officer.credits + totalCredits,
        morale: Math.min(100, prev.officer.morale + 20),
        energy: 100,
        skillPoints: prev.officer.skillPoints + base.skillPoints,
        perkPoints: (prev.officer.perkPoints ?? 0) + totalPerkPts,
        careerStats: {
          ...prev.officer.careerStats,
          peakCredits: Math.max(prev.officer.careerStats.peakCredits, prev.officer.credits + totalCredits),
        },
      };
      if (bonus?.xp) {
        officer = grantOfficerXp(officer, bonus.xp, hasChronos);
      }

      sfx.playPromotion();
      showToast(`Promotion accomplie : ${nextRank.title} ! Coffret cadeau + Don bonus crédités.`);

      return {
        ...prev,
        officer,
        resources,
        promotionCeremony: null,
        addictive: {
          ...prev.addictive,
          cratesReady: prev.addictive.cratesReady + totalCrates,
          precursorShards: prev.addictive.precursorShards + totalShards,
        },
        log: addLog(
          prev,
          'career',
          `Cérémonie de promotion : ${nextRank.title}`,
          `Promu ${nextRank.title} (${nextRank.salary.toLocaleString('fr-FR')} CR/mois). Cadeaux reçus : +${totalCredits.toLocaleString('fr-FR')} CR, +${base.skillPoints} pts Comp., +${totalPerkPts} pts Atout, +${totalCrates} caisse(s) et « ${bonus?.label || 'Don du Commandement'} ».`
        ),
      };
    });
  };

  // Missions & Fast-Play Addictive Loops Handlers
  const handleExecuteMission = (missionId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = executePlayableMission(prev, missionId, grantOfficerXp, getCargoCapacity(prev));
      if (!res) return prev;
      if (res.outcome.succeeded) {
        if (res.outcome.isCritical) {
          sfx.playPromotion();
        } else {
          sfx.playSuccess();
        }
        const extras = [
          res.outcome.perkPointsEarned > 0 ? `+${res.outcome.perkPointsEarned} Atout` : null,
          res.outcome.crateEarned ? '+1 Caisse' : null,
          res.outcome.shardEarned ? '+1 Éclat' : null,
        ].filter(Boolean);
        pushToast(
          res.outcome.isCritical ? 'COUP CRITIQUE ×2 !' : 'Mission réussie !',
          `+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR · +${res.outcome.xpEarned} XP${
            extras.length > 0 ? ` · ${extras.join(' · ')}` : ''
          }`,
          res.outcome.isCritical ? 'gold' : 'emerald'
        );
      } else {
        sfx.playAlert();
        pushToast(
          'Repli tactique',
          `+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR · +${res.outcome.xpEarned} XP récupérés`,
          'coral'
        );
      }
      return {
        ...res.next,
        log: addLog(
          res.next,
          res.outcome.domain === 'space' ? 'combat' : 'away',
          `Mission : ${res.outcome.title}`,
          `${res.outcome.summary} (+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR, +${res.outcome.xpEarned} XP)`
        ),
      };
    });
  };

  const handleLaunchSpaceCombatMission = (mission: PlayableMission) => {
    setState((prev) => {
      if (!prev || !prev.ship) return prev;
      const syntheticNode: StarNode = {
        id: mission.id,
        quadrantId: prev.currentQuadrant,
        name: mission.title,
        type: mission.difficulty >= 5 ? 'boss' : 'hostile',
        x: 50,
        y: 50,
        fogState: 'explored',
        danger: mission.difficulty,
        fuelCost: mission.fuelCost,
        description: mission.briefing,
        cooldownTurns: 0,
      };
      const energyCost = Math.max(10, mission.energyCost);
      if (prev.officer.energy < energyCost) return prev;
      sfx.playAlert();
      // Hide launched mission immediately and generate a fresh random space contract (unless Flash Alert)
      const remaining = (prev.availableMissions || []).filter(
        (m) => m.id !== mission.id && !m.completed && m.minLevel <= prev.officer.level
      );
      if (!mission.isFlashAlert) {
        remaining.push(generateSingleRandomMission(prev.officer.level, 'space'));
      }
      const working: GameState = {
        ...prev,
        officer: { ...prev.officer, energy: Math.max(0, prev.officer.energy - energyCost) },
        availableMissions: remaining,
      };
      return {
        ...working,
        activeBattle: startTacticalBattle(working, syntheticNode),
      };
    });
  };

  const handleExecuteOperationChainStep = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = executeOperationChainStep(prev, grantOfficerXp);
      if (!res) return prev;
      if (res.outcome.chainCompleted) {
        sfx.playPromotion();
        pushToast(
          'Chaîne d’opération terminée !',
          `+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR · Coffre Légendaire + Éclat Précurseur`,
          'gold'
        );
      } else if (res.outcome.succeeded) {
        sfx.playSuccess();
        pushToast(
          `Étape ${res.outcome.chainStepCompleted}/3 validée !`,
          `+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR · +${res.outcome.xpEarned} XP`,
          'emerald'
        );
      } else {
        sfx.playAlert();
        pushToast('Étape repoussée', 'Chaîne conservée — vous pouvez relancer l’assaut.', 'coral');
      }
      return {
        ...res.next,
        log: addLog(
          res.next,
          res.outcome.domain === 'space' ? 'combat' : 'away',
          res.outcome.title,
          `${res.outcome.summary} (+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR, +${res.outcome.xpEarned} XP)`
        ),
      };
    });
  };

  const handleResolveDoubleOrNothing = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = resolveDoubleOrNothing(prev);
      if (!res) return prev;
      if (res.won) {
        sfx.playPromotion();
        pushToast(
          'QUITTE OU DOUBLE REMPORTÉ !',
          `+${res.netCredits.toLocaleString('fr-FR')} CR · +${res.bonusPerkPoints} Atout${
            res.bonusShard ? ' · +1 Éclat' : ''
          }`,
          'gold'
        );
      } else {
        sfx.playAlert();
        pushToast(
          'Pari perdu',
          `${res.netCredits.toLocaleString('fr-FR')} CR (XP & Prestige conservés)`,
          'coral'
        );
      }
      return res.next;
    });
  };

  const handleDismissDoubleOrNothing = () => {
    setState((prev) => {
      if (!prev || !prev.addictive.pendingDoubleOrNothing) return prev;
      sfx.playTick();
      pushToast('Prime sécurisée', 'Vos crédits de mission sont à l’abri.', 'emerald');
      return {
        ...prev,
        addictive: {
          ...prev.addictive,
          pendingDoubleOrNothing: null,
        },
      };
    });
  };

  const handleRefreshMissions = () => {
    setState((prev) => {
      if (!prev || prev.officer.credits < 120) return prev;
      sfx.playScan();
      pushToast('Nouveaux contrats aléatoires', 'Tableau spatial & terrain actualisé (-120 CR).', 'cyan');
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - 120 },
        availableMissions: generatePlayableMissions(prev.officer.level),
      };
    });
  };

  const handleActivateOverdrive = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = activateOverdrive(prev);
      if (!res) return prev;
      sfx.playPromotion();
      if (res.tier === 3) {
        pushToast(
          'MODE NOVA ×3 ACTIVÉ !',
          '×3 CR & XP · +20 % réussite · +50 ÉN · Caisse garantie à la 3e action',
          'gold'
        );
      } else {
        pushToast(
          'Hyper-Élan ×2 activé !',
          '×2 CR & XP · +15 % réussite pendant 3 actions (+35 ÉN)',
          'cyan'
        );
      }
      return res.next;
    });
  };

  const handleClaimMonthlySupply = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = claimMonthlySupplyDrop(prev);
      if (!res) return prev;
      sfx.playPromotion();
      pushToast(
        `Colis mensuel (Série ×${res.streak})`,
        `+${res.credits.toLocaleString('fr-FR')} CR · +${res.perkPoints} Atout · +20 ÉN${
          res.crateGranted ? ' · +1 Caisse' : ''
        }`,
        'gold'
      );
      return res.next;
    });
  };

  const handleClaimSeasonTier = (tierNumber: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = claimSeasonTier(prev, tierNumber);
      if (!res) return prev;
      sfx.playPromotion();
      pushToast(
        res.rolledOver ? `Saison complète ! Palier ${tierNumber} réclamé` : res.reward.title,
        `+${res.reward.credits.toLocaleString('fr-FR')} CR · +${res.reward.perkPoints} Atout${
          res.reward.crates > 0 ? ` · +${res.reward.crates} Caisse(s)` : ''
        }${res.reward.shards > 0 ? ` · +${res.reward.shards} Éclat(s)` : ''}`,
        'gold'
      );
      return res.next;
    });
  };

  const handleClaimMonthlyChallenge = (challengeId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = claimMonthlyChallenge(prev, challengeId);
      if (!res) return prev;
      sfx.playSuccess();
      pushToast(
        'Défi Flash validé !',
        `+${res.challenge.rewardCredits.toLocaleString('fr-FR')} CR · +${res.challenge.rewardPerkPoints} Atout · +${res.challenge.rewardSeasonPts} Pts Saison`,
        'emerald'
      );
      return res.next;
    });
  };

  const handleOpenAllCrates = () => {
    setState((prev) => {
      if (!prev || prev.addictive.cratesReady <= 0) return prev;
      let working = prev;
      let opened = 0;
      let lastDrop: CrateDropResult | null = null;
      const startCredits = prev.officer.credits;
      const startShards = prev.addictive.precursorShards;

      while (working.addictive.cratesReady > 0 && opened < 25) {
        const res = openSupplyCrate(working);
        if (!res) break;
        working = res.next;
        lastDrop = res.drop;
        opened += 1;
      }

      if (opened === 0) return prev;
      if (lastDrop) setLastCrateDrop(lastDrop);
      const crDiff = working.officer.credits - startCredits;
      const shardDiff = working.addictive.precursorShards - startShards;
      sfx.playPromotion();
      pushToast(
        `${opened} caisse${opened > 1 ? 's' : ''} ouverte${opened > 1 ? 's' : ''} !`,
        `+${crDiff.toLocaleString('fr-FR')} CR${shardDiff > 0 ? ` · +${shardDiff} Éclat(s)` : ''} · Butin en soute`,
        'gold'
      );
      return working;
    });
  };

  const handleClaimAllRewards = () => {
    setState((prev) => {
      if (!prev) return prev;
      let working = prev;
      let itemsClaimed = 0;
      const startCredits = prev.officer.credits;
      const startPerks = prev.officer.perkPoints ?? 0;
      const startCrates = prev.addictive.cratesReady;
      const startShards = prev.addictive.precursorShards;

      // 1. Monthly supply drop
      if (!working.addictive.monthlySupplyClaimed) {
        const supply = claimMonthlySupplyDrop(working);
        if (supply) {
          working = supply.next;
          itemsClaimed += 1;
        }
      }

      // 2. All ripe colony crops
      if (working.colony) {
        const ripe = working.colony.farms.filter((f) => f.cropId && f.progress >= f.requiredTurns);
        if (ripe.length > 0) {
          const officerPerkFx = getOfficerPerkEffects(working.officer);
          const colonyPerkFx = getColonyPerkEffects(working.colony);
          let totalFood = 0;
          let totalCred = 0;
          let totalBio = 0;

          const farms = working.colony.farms.map((plot) => {
            if (!plot.cropId || plot.progress < plot.requiredTurns) return plot;
            const crop = CROPS[plot.cropId];
            const mult =
              (working.colony!.fertility / 80) *
              (1 + working.colony!.buildings.farm_hub * 0.15) *
              (plot.irrigated ? 1.25 : 1) *
              officerPerkFx.farmYieldMult *
              colonyPerkFx.farmYieldMult *
              (working.ship?.artifacts.includes('solaris_seed_core') ? 1.4 : 1) *
              getColonySurveyFarmMult(working.colony);
            totalFood += Math.round(crop.foodYield * mult);
            totalCred += Math.round(crop.creditValue * mult);
            totalBio += Math.round(crop.bioYield * (plot.greenhouse ? 1.5 : 1));
            return { ...plot, cropId: null, progress: 0 };
          });

          const resources = { ...working.resources };
          if (totalBio > 0) {
            const cap = getCargoCapacity(working);
            resources.biosamples += Math.min(totalBio, Math.max(0, cap - getCargoUsed(resources)));
          }

          const colXp = grantColonyXp(
            { ...working.colony, farms, foodStock: working.colony.foodStock + totalFood },
            ripe.length * 32
          );
          const officer = grantOfficerXp(
            {
              ...working.officer,
              credits: working.officer.credits + totalCred,
              careerStats: {
                ...working.officer.careerStats,
                cropsHarvested: working.officer.careerStats.cropsHarvested + ripe.length,
              },
            },
            ripe.length * 45,
            false
          );
          working = {
            ...working,
            officer,
            resources,
            colony: colXp.colony,
          };
          working = incrementChallengeProgress(working, 'harvests', ripe.length);
          itemsClaimed += ripe.length;
        }
      }

      // 3. All completed bounties
      for (const b of [...working.addictive.activeBounties]) {
        if (getBountyProgress(working, b).complete) {
          const nextBounty = claimBounty(working, b.id);
          if (nextBounty) {
            working = nextBounty;
            itemsClaimed += 1;
          }
        }
      }

      // 4. All completed Monthly Flash Challenges
      for (const ch of working.addictive.monthlyChallenges || []) {
        if (!ch.claimed && ch.progress >= ch.target) {
          const nextCh = claimMonthlyChallenge(working, ch.id);
          if (nextCh) {
            working = nextCh.next;
            itemsClaimed += 1;
          }
        }
      }

      // 5. All ready Season Pass tiers (re-evaluated after challenge points were added!)
      let readyTiers = getReadySeasonTiers(working);
      let guard = 0;
      while (readyTiers.length > 0 && guard < 15) {
        const resTier = claimSeasonTier(working, readyTiers[0].tier);
        if (!resTier) break;
        working = resTier.next;
        itemsClaimed += 1;
        guard += 1;
        readyTiers = getReadySeasonTiers(working);
      }

      if (itemsClaimed === 0) return prev;

      const crGain = working.officer.credits - startCredits;
      const perkGain = (working.officer.perkPoints ?? 0) - startPerks;
      const crateGain = working.addictive.cratesReady - startCrates;
      const shardGain = working.addictive.precursorShards - startShards;

      sfx.playPromotion();
      pushToast(
        `Tout réclamé (${itemsClaimed} récompense${itemsClaimed > 1 ? 's' : ''}) !`,
        `+${crGain.toLocaleString('fr-FR')} CR${perkGain > 0 ? ` · +${perkGain} Atouts` : ''}${
          crateGain > 0 ? ` · +${crateGain} Caisse(s)` : ''
        }${shardGain > 0 ? ` · +${shardGain} Éclat(s)` : ''}`,
        'gold'
      );
      return working;
    });
  };

  const handleHarvestAllRipe = () => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const ripe = prev.colony.farms.filter((f) => f.cropId && f.progress >= f.requiredTurns);
      if (ripe.length === 0) return prev;

      const officerPerkFx = getOfficerPerkEffects(prev.officer);
      const colonyPerkFx = getColonyPerkEffects(prev.colony);
      let totalFood = 0;
      let totalCred = 0;
      let totalBio = 0;

      const farms = prev.colony.farms.map((plot) => {
        if (!plot.cropId || plot.progress < plot.requiredTurns) return plot;
        const crop = CROPS[plot.cropId];
        const mult =
          (prev.colony!.fertility / 80) *
          (1 + prev.colony!.buildings.farm_hub * 0.15) *
          (plot.irrigated ? 1.25 : 1) *
          officerPerkFx.farmYieldMult *
          colonyPerkFx.farmYieldMult *
          (prev.ship?.artifacts.includes('solaris_seed_core') ? 1.4 : 1) *
          getColonySurveyFarmMult(prev.colony);
        totalFood += Math.round(crop.foodYield * mult);
        totalCred += Math.round(crop.creditValue * mult);
        totalBio += Math.round(crop.bioYield * (plot.greenhouse ? 1.5 : 1));
        return { ...plot, cropId: null, progress: 0 };
      });

      const resources = { ...prev.resources };
      if (totalBio > 0) {
        const cap = getCargoCapacity(prev);
        resources.biosamples += Math.min(totalBio, Math.max(0, cap - getCargoUsed(resources)));
      }

      const colXp = grantColonyXp(
        { ...prev.colony, farms, foodStock: prev.colony.foodStock + totalFood },
        ripe.length * 32
      );
      const officer = grantOfficerXp(
        {
          ...prev.officer,
          credits: prev.officer.credits + totalCred,
          careerStats: {
            ...prev.officer.careerStats,
            cropsHarvested: prev.officer.careerStats.cropsHarvested + ripe.length,
          },
        },
        ripe.length * 45,
        false
      );

      sfx.playSuccess();
      pushToast(
        `${ripe.length} parcelle(s) récoltée(s)`,
        `+${totalFood} Vivres · +${totalCred.toLocaleString('fr-FR')} CR`,
        'emerald'
      );
      let nextState: GameState = {
        ...prev,
        officer,
        resources,
        colony: colXp.colony,
      };
      nextState = incrementChallengeProgress(nextState, 'harvests', ripe.length);
      return nextState;
    });
  };

  // Actions de la carte stellaire
  const handleScanNode = (nodeId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const perkFx = getOfficerPerkEffects(prev.officer);
      const cost = Math.max(5, 15 - perkFx.scanEnergyReduction);
      if (prev.officer.energy < cost) return prev;
      const target = prev.nodes.find((n) => n.id === nodeId);
      if (!target || target.fogState !== 'uncharted') return prev;
      sfx.playScan();
      const nodes = prev.nodes.map((n) => (n.id === nodeId ? { ...n, fogState: 'scanned' as const } : n));
      let officer = {
        ...prev.officer,
        energy: prev.officer.energy - cost,
        careerStats: { ...prev.officer.careerStats, sectorsCharted: prev.officer.careerStats.sectorsCharted + 1 },
      };
      officer = grantOfficerXp(officer, 35, Boolean(prev.ship?.artifacts.includes('chronos_sextant')));
      showToast(`Système cartographié : ${target.name} !`);
      return {
        ...prev,
        officer,
        nodes,
        log: addLog(prev, 'away', `Système cartographié : ${target.name}`, `Les capteurs ont percé le brouillard autour de ${target.name} (+35 XP).`),
      };
    });
  };

  const handleEngageNode = (node: StarNode) => {
    setState((prev) => {
      if (!prev) return prev;
      const perkFx = getOfficerPerkEffects(prev.officer);
      const hasTranswarp = (prev.researchedTechs || []).includes('transwarp_coils');
      const fuelCost = prev.ship
        ? Math.max(1, node.fuelCost - perkFx.warpFuelReduction - (hasTranswarp ? 1 : 0))
        : 0;
      if (prev.officer.energy < 25 || prev.resources.deuterium < fuelCost) return prev;

      sfx.playWarp();
      const nodes = prev.nodes.map((n) =>
        n.id === node.id ? { ...n, fogState: 'explored' as const, cooldownTurns: 1 } : n
      );
      const resources = { ...prev.resources, deuterium: prev.resources.deuterium - fuelCost };
      let officer = { ...prev.officer, energy: prev.officer.energy - 25 };

      // Mining node: Instant rewarding harvest!
      if (node.type === 'mining') {
        const q = QUADRANTS.find((x) => x.id === node.quadrantId)!;
        const mult = q.rewardMultiplier * perkFx.miningYieldMult;
        const relicExtra = prev.ship?.artifacts.includes('quantum_harvester') ? 2 : 0;
        const cap = getCargoCapacity(prev);
        const gains: Partial<Record<ResourceId, number>> = {
          tritanium: Math.round((3 + node.danger) * mult) + relicExtra,
          deuterium: Math.round((4 + node.danger) * mult),
          isolinear: Math.max(1, Math.round(1.6 * mult)) + (relicExtra > 0 ? 1 : 0),
          duranium: Math.round(2 * mult),
        };
        const gainedText: string[] = [];
        for (const [k, v] of Object.entries(gains)) {
          if (!v) continue;
          const key = k as ResourceId;
          const addable = Math.min(v, Math.max(0, cap - getCargoUsed(resources)));
          if (addable > 0) {
            resources[key] += addable;
            gainedText.push(`+${addable} ${RESOURCES[key].name}`);
          }
        }
        const xpGain = Math.round(95 * q.rewardMultiplier);
        officer = grantOfficerXp(officer, xpGain, Boolean(prev.ship?.artifacts.includes('chronos_sextant')));
        sfx.playSuccess();
        showToast(`Récolte achevée à ${node.name} !`);
        return {
          ...prev,
          officer,
          resources,
          nodes,
          currentNodeId: node.id,
          log: addLog(
            prev,
            'economy',
            `Récolte spatiale : ${node.name}`,
            `Ressources extraites : ${gainedText.join(', ')} (+${xpGain} XP).`
          ),
        };
      }

      const working: GameState = { ...prev, officer, resources, nodes, currentNodeId: node.id };

      // Combat spatial tactique au tour par tour pour les nœuds Hostiles et Boss
      if (node.type === 'hostile' || node.type === 'boss') {
        sfx.playAlert();
        return {
          ...working,
          activeBattle: startTacticalBattle(working, node),
        };
      }

      const event =
        node.type === 'anomaly'
          ? createMultiStepExpeditionEvent(working, node)
          : createAwayMissionEvent(working, node);

      return {
        ...working,
        activeEvent: event,
      };
    });
  };

  const handleClaimPlanet = (node: StarNode, colonyName: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = claimPlanetColony(prev, node, colonyName);
      if (!next) return prev;
      sfx.playPromotion();
      showToast(`Colonie ${next.colony?.colonyName} fondée !`);
      setActiveTab('colony');
      return next;
    });
  };

  const handleFoundColonyDeep = (
    node: StarNode,
    colonyName: string,
    landingSite: ColonyLandingSiteId,
    charter: ColonyCharterId
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = claimPlanetColony(prev, node, colonyName, { landingSite, charter });
      if (!next) {
        sfx.playAlert();
        pushToast('Fondation impossible', 'Vérifiez vos crédits, votre duranium ou votre rang (Capitaine+ / Pionnier).', 'coral');
        return prev;
      }
      sfx.playPromotion();
      pushToast(
        `Colonie fondée : ${next.colony?.colonyName}`,
        'Charte signée · Marchés galactiques en mouvement !',
        'gold'
      );
      setFoundingNode(null);
      setExplorerNodeId(null);
      setActiveTab('colony');
      return next;
    });
  };

  const handleScanPlanetDiscovery = (nodeId: string, discoveryId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = scanPlanetDiscovery(
        prev,
        nodeId,
        discoveryId,
        grantOfficerXp,
        depositResourcesRespectingCap
      );
      if (!res) {
        sfx.playAlert();
        pushToast('Scan impossible', 'Il faut au moins 6 ÉN pour utiliser la Visière Atlas.', 'coral');
        return prev;
      }
      if (res.completedPlanet) {
        sfx.playPromotion();
        const nodeName =
          res.next.nodes.find((n) => n.id === nodeId)?.planet?.living?.customName ||
          res.next.nodes.find((n) => n.id === nodeId)?.name ||
          'Monde';
        pushToast(
          `Atlas 100 % : ${nodeName} !`,
          `+${res.bonusCredits.toLocaleString('fr-FR')} CR bonus · +1 Éclat · Hélios Bio +14 % !`,
          'gold'
        );
        return {
          ...res.next,
          timeline: appendTimelineMilestone(
            res.next,
            `Atlas planétaire achevé : ${nodeName}`,
            `Toutes les espèces et sites catalogués (+${res.bonusCredits.toLocaleString('fr-FR')} CR, choc boursier).`,
            formatStardate(res.next.officer.stardate),
            formatCalendarDate(res.next.officer)
          ),
        };
      }
      sfx.playScan();
      pushToast(
        `Analysé : ${res.item.customName || res.item.name}`,
        `+${res.item.rewardCredits} CR · +${res.item.rewardXp} XP`,
        'cyan'
      );
      return res.next;
    });
  };

  const handleRenamePlanetOrDiscovery = (
    nodeId: string,
    newPlanetName?: string,
    discoveryId?: string,
    newDiscoveryName?: string
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      sfx.playTick();
      showToast(newPlanetName ? `Planète renommée : ${newPlanetName}` : `Découverte renommée : ${newDiscoveryName}`);
      return renamePlanetOrDiscovery(prev, nodeId, newPlanetName, discoveryId, newDiscoveryName);
    });
  };

  const handleRegenerateSector = (q: QuadrantId) => {
    setState((prev) => {
      if (!prev) return prev;
      const mega = getMegaprojectBonuses(prev.colony?.starbase);
      const energyCost = mega.hasTranswarpGate ? 0 : 15;
      const fuelCost = mega.hasTranswarpGate ? 0 : 2;
      if (prev.officer.energy < energyCost || prev.resources.deuterium < fuelCost) {
        sfx.playAlert();
        pushToast(
          'Carburant ou énergie insuffisant',
          `Requis : ${energyCost} ÉN et ${fuelCost} Deutérium (gratuit avec le Portail de Trans-Distorsion).`,
          'coral'
        );
        return prev;
      }
      const res = generateProceduralSector(prev, q);
      const quadName = QUADRANTS.find((item) => item.id === q)?.name || q;
      const next: GameState = {
        ...res.nextState,
        officer: {
          ...res.nextState.officer,
          energy: Math.max(0, res.nextState.officer.energy - energyCost),
        },
        resources: {
          ...res.nextState.resources,
          deuterium: Math.max(0, res.nextState.resources.deuterium - fuelCost),
        },
        timeline: appendTimelineMilestone(
          res.nextState,
          `Saut vers ${res.sectorName}`,
          `${res.generatedCount} nouveaux systèmes générés dans le Quadrant ${quadName}.`,
          formatStardate(res.nextState.officer.stardate),
          formatCalendarDate(res.nextState.officer)
        ),
      };
      sfx.playWarp();
      pushToast(
        `Nouveau secteur : ${res.sectorName}`,
        `${res.generatedCount} systèmes inédits générés (vos colonies restent intactes).`,
        'cyan'
      );
      return next;
    });
  };

  const handleClaimEphemeralEvent = (nodeId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const node = prev.nodes.find((n) => n.id === nodeId);
      if (!node || !node.ephemeralEvent) return prev;
      if (prev.officer.energy < 10) {
        sfx.playAlert();
        pushToast('Énergie insuffisante', 'Il faut 10 ÉN pour intercepter ce phénomène galactique.', 'coral');
        return prev;
      }
      const ev = node.ephemeralEvent;
      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));
      let creditsAdd = 380 + prev.officer.level * 45;
      let xpAdd = 110;
      let shardsAdd = 0;
      let cratesAdd = 0;
      let resAdd: Partial<Record<ResourceId, number>> = {};

      if (ev.kind === 'comet') {
        resAdd = { dilithium: 3, deuterium: 4 };
        creditsAdd = 420;
      } else if (ev.kind === 'pirate_cache') {
        creditsAdd = 780 + prev.officer.level * 55;
        cratesAdd = 1;
      } else if (ev.kind === 'wormhole') {
        xpAdd = 175;
        shardsAdd = 1;
      } else {
        creditsAdd = 520;
        xpAdd = 135;
        resAdd = { biosamples: 2, duranium: 3 };
      }

      const officer = grantOfficerXp(
        {
          ...prev.officer,
          energy: Math.max(0, prev.officer.energy - 10),
          credits: prev.officer.credits + creditsAdd,
          standing: prev.officer.standing + 22,
        },
        xpAdd,
        hasChronos
      );
      const resources = depositResourcesRespectingCap(prev, prev.resources, resAdd);
      let next: GameState = {
        ...prev,
        officer,
        resources,
        addictive: {
          ...prev.addictive,
          cratesReady: prev.addictive.cratesReady + cratesAdd,
          precursorShards: prev.addictive.precursorShards + shardsAdd,
        },
        nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, ephemeralEvent: null } : n)),
        log: addLog(prev, 'away', `Phénomène résolu : ${ev.label}`, `${ev.rewardHint} (+${creditsAdd} CR, +${xpAdd} XP).`),
      };
      if (ev.kind === 'comet') {
        next = applyMarketShock(next, {
          title: `Récolte cométaire : ${node.name}`,
          summary: 'L’afflux de dilithium cométaire stimule Solis Mining (+6 %).',
          instantPct: { solis_mining: 6 },
        });
      }
      sfx.playPromotion();
      pushToast(
        `${ev.label} intercepté !`,
        `+${creditsAdd.toLocaleString('fr-FR')} CR · +${xpAdd} XP${cratesAdd ? ' · +1 Caisse' : ''}${shardsAdd ? ' · +1 Éclat' : ''}`,
        'gold'
      );
      return next;
    });
  };

  const handleTradeResource = (resId: ResourceId, action: 'buy' | 'sell', qty: number) => {
    if (qty <= 0) return;
    setState((prev) => {
      if (!prev) return prev;
      const price = prev.market.prices[resId];
      const sellPrice = Math.max(10, Math.round(price * (prev.officer.perks.includes('silver_tongue') ? 0.92 : 0.85)));
      const resources = { ...prev.resources };
      let credits = prev.officer.credits;

      if (action === 'buy') {
        const space = getCargoCapacity(prev) - getCargoUsed(resources);
        const actual = Math.min(qty, space, Math.floor(credits / price));
        if (actual <= 0) return prev;
        credits -= actual * price;
        resources[resId] += actual;
        sfx.playTrade();
        showToast(`Acheté : ${actual} ${RESOURCES[resId].name}`);
      } else {
        const actual = Math.min(qty, resources[resId]);
        if (actual <= 0) return prev;
        credits += actual * sellPrice;
        resources[resId] -= actual;
        sfx.playTrade();
        showToast(`Vendu : ${actual} ${RESOURCES[resId].name} (+${(actual * sellPrice).toLocaleString('fr-FR')} CR)`);
      }

      return {
        ...prev,
        officer: {
          ...prev.officer,
          credits,
          careerStats: { ...prev.officer.careerStats, peakCredits: Math.max(prev.officer.careerStats.peakCredits, credits) },
        },
        resources,
      };
    });
  };

  // Colony & Starbase Handlers
  const handlePlantCrop = (plotId: string, cropId: CropId) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const crop = CROPS[cropId];
      if (prev.officer.credits < crop.seedCost) return prev;
      sfx.playTick();
      const farms = prev.colony.farms.map((f) =>
        f.id === plotId ? { ...f, cropId, progress: 0, requiredTurns: crop.growTurns } : f
      );
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - crop.seedCost },
        colony: { ...prev.colony, farms },
      };
    });
  };

  const handleHarvestPlot = (plotId: string) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const plot = prev.colony.farms.find((f) => f.id === plotId);
      if (!plot || !plot.cropId || plot.progress < plot.requiredTurns) return prev;
      const crop = CROPS[plot.cropId];
      const officerPerkFx = getOfficerPerkEffects(prev.officer);
      const colonyPerkFx = getColonyPerkEffects(prev.colony);
      const mult =
        (prev.colony.fertility / 80) *
        (1 + prev.colony.buildings.farm_hub * 0.15) *
        (plot.irrigated ? 1.25 : 1) *
        officerPerkFx.farmYieldMult *
        colonyPerkFx.farmYieldMult *
        (prev.ship?.artifacts.includes('solaris_seed_core') ? 1.4 : 1) *
        getColonySurveyFarmMult(prev.colony);

      const foodGain = Math.round(crop.foodYield * mult);
      const credGain = Math.round(crop.creditValue * mult);
      const bioGain = Math.round(crop.bioYield * (plot.greenhouse ? 1.5 : 1));
      const farms = prev.colony.farms.map((f) => (f.id === plotId ? { ...f, cropId: null, progress: 0 } : f));
      const resources = { ...prev.resources };
      if (bioGain > 0) {
        const cap = getCargoCapacity(prev);
        resources.biosamples += Math.min(bioGain, Math.max(0, cap - getCargoUsed(resources)));
      }
      let officer = {
        ...prev.officer,
        credits: prev.officer.credits + credGain,
        careerStats: { ...prev.officer.careerStats, cropsHarvested: prev.officer.careerStats.cropsHarvested + 1 },
      };
      officer = grantOfficerXp(officer, 45, false);
      const colXpRes = grantColonyXp(
        { ...prev.colony, farms, foodStock: prev.colony.foodStock + foodGain },
        32
      );
      sfx.playSuccess();
      pushToast(
        `Récolte : ${crop.name}`,
        `+${foodGain} Vivres · +${credGain} CR${
          colXpRes.levelsGained > 0 ? ` · Colonie Niv. ${colXpRes.colony.level}` : ''
        }`,
        'emerald'
      );
      const harvestedState: GameState = {
        ...prev,
        officer,
        resources,
        colony: colXpRes.colony,
        log: addLog(prev, 'colony', `Récolte : ${crop.name}`, `+${foodGain} Vivres et +${credGain} CR récoltés à ${prev.colony.colonyName}.`),
      };
      return incrementChallengeProgress(harvestedState, 'harvests', 1);
    });
  };

  const handleUpgradePlot = (plotId: string, upgrade: 'irrigated' | 'greenhouse') => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const cred = upgrade === 'irrigated' ? 450 : 950;
      const resKey: ResourceId = upgrade === 'irrigated' ? 'duranium' : 'tritanium';
      const resQty = upgrade === 'irrigated' ? 2 : 3;
      if (prev.officer.credits < cred || prev.resources[resKey] < resQty) return prev;
      sfx.playTrade();
      const farms = prev.colony.farms.map((f) => (f.id === plotId ? { ...f, [upgrade]: true } : f));
      showToast(upgrade === 'irrigated' ? 'Irrigation automatique installée !' : 'Serre biodôme construite !');
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - cred },
        resources: { ...prev.resources, [resKey]: prev.resources[resKey] - resQty },
        colony: { ...prev.colony, farms },
      };
    });
  };

  const handleBuildColonyStructure = (buildingId: ColonyBuildingId) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const def = COLONY_BUILDINGS[buildingId];
      const curr = prev.colony.buildings[buildingId];
      if (curr >= def.maxLevel) return prev;
      const cost = getColonyBuildingCost(buildingId, curr);
      if (
        prev.officer.credits < cost.credits ||
        prev.resources.duranium < cost.duranium ||
        prev.resources.tritanium < cost.tritanium
      ) {
        return prev;
      }

      const nextBuildings = { ...prev.colony.buildings, [buildingId]: curr + 1 };
      const farms = [...prev.colony.farms];
      const tempCol = { ...prev.colony, buildings: nextBuildings };
      if (buildingId === 'farm_hub' && farms.length < getMaxFarmPlots(tempCol)) {
        farms.push({
          id: `plot_${Date.now()}`,
          cropId: null,
          progress: 0,
          requiredTurns: 1,
          irrigated: false,
          greenhouse: false,
        });
      }

      const colXpRes = grantColonyXp({ ...prev.colony, buildings: nextBuildings, farms }, 45);
      sfx.playSuccess();
      showToast(
        `${def.name} Niv.${curr + 1} construit !${
          colXpRes.levelsGained > 0 ? ` Colonie Niv. ${colXpRes.colony.level} !` : ''
        }`
      );
      return {
        ...prev,
        officer: grantOfficerXp(
          { ...prev.officer, credits: prev.officer.credits - cost.credits },
          65,
          false
        ),
        resources: {
          ...prev.resources,
          duranium: prev.resources.duranium - cost.duranium,
          tritanium: prev.resources.tritanium - cost.tritanium,
        },
        colony: colXpRes.colony,
        log: addLog(prev, 'colony', `Construit : ${def.name} Niv.${curr + 1}`, `Infrastructure agrandie à ${prev.colony.colonyName}.`),
      };
    });
  };

  const handleInviteColonist = (colonist: Colonist) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const cost = 220 + colonist.skill * 40;
      if (prev.officer.credits < cost || prev.colony.colonists.length >= getColonyHousingCap(prev.colony)) {
        return prev;
      }
      sfx.playSuccess();
      showToast(`${colonist.name} a rejoint ${prev.colony.colonyName} !`);
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - cost },
        colony: { ...prev.colony, colonists: [...prev.colony.colonists, colonist] },
        colonistCandidates: prev.colonistCandidates.filter((c) => c.id !== colonist.id),
        log: addLog(prev, 'colony', `Colon recruté : ${colonist.name}`, `${colonist.name} (${COLONIST_ROLE_LABELS[colonist.role]}) s’est installé(e) à ${prev.colony.colonyName}.`),
      };
    });
  };

  const handleHostFestival = () => {
    setState((prev) => {
      if (!prev || !prev.colony || prev.officer.credits < 350) return prev;
      sfx.playPromotion();
      showToast('Fête des récoltes célébrée (+14 Moral colonial) !');
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - 350, morale: Math.min(100, prev.officer.morale + 8) },
        colony: { ...prev.colony, morale: Math.min(100, prev.colony.morale + 14) },
        log: addLog(prev, 'colony', 'Fête des récoltes du village', `Les colons ont célébré à travers ${prev.colony.colonyName} (+14 Moral).`),
      };
    });
  };

  const handleAppointChief = (chief: ColonyChief) => {
    setState((prev) => {
      if (!prev || !prev.colony || prev.officer.credits < 400) return prev;
      sfx.playPromotion();
      showToast(`Le Chef ${chief.name} gouverne désormais ${prev.colony.colonyName} !`);
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - 400 },
        colony: { ...prev.colony, chief },
        chiefCandidates: prev.chiefCandidates.filter((c) => c.id !== chief.id),
        log: addLog(prev, 'colony', `Chef nommé : ${chief.name}`, `Le Chef ${chief.name} a pris la gouvernance autonome de ${prev.colony.colonyName}.`),
      };
    });
  };

  const handleSetDirective = (directive: ChiefDirective) => {
    setState((prev) =>
      prev && prev.colony && prev.colony.chief
        ? { ...prev, colony: { ...prev.colony, chief: { ...prev.colony.chief, directive } } }
        : prev
    );
    sfx.playTick();
  };

  const handleToggleDelegation = (key: keyof ChiefDelegation) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const current = prev.colony.delegation ?? {
        autoBuildHouses: true,
        autoUpgradeBuildings: true,
        autoRecruitColonists: false,
      };
      const nextVal = !current[key];
      const labels: Record<keyof ChiefDelegation, string> = {
        autoBuildHouses: 'Construction auto des habitats',
        autoUpgradeBuildings: 'Amélioration auto des bâtiments',
        autoRecruitColonists: 'Recrutement auto des colons',
      };
      showToast(
        nextVal
          ? `Délégué au Chef : ${labels[key]}`
          : `Passé en manuel : ${labels[key]}`
      );
      return {
        ...prev,
        colony: {
          ...prev.colony,
          delegation: {
            ...current,
            [key]: nextVal,
          },
        },
      };
    });
    sfx.playTick();
  };

  const handleSetTreasurySplit = (pct: number) => {
    setState((prev) =>
      prev && prev.colony ? { ...prev, colony: { ...prev.colony, treasurySplitPct: pct } } : prev
    );
    sfx.playTick();
  };

  const handleTransferTreasury = (direction: 'deposit' | 'withdraw', amount: number) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      if (direction === 'deposit' && prev.officer.credits < amount) return prev;
      if (direction === 'withdraw' && prev.colony.treasury < amount) return prev;
      sfx.playTrade();
      return {
        ...prev,
        officer: {
          ...prev.officer,
          credits: prev.officer.credits + (direction === 'deposit' ? -amount : amount),
        },
        colony: {
          ...prev.colony,
          treasury: prev.colony.treasury + (direction === 'deposit' ? amount : -amount),
        },
      };
    });
  };

  const handleBuildStarbase = (name: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = buildOrbitalStarbase(prev, name);
      if (!next) return prev;
      sfx.playPromotion();
      showToast(`Base spatiale orbitale ${next.colony?.starbase?.name} en ligne !`);
      return next;
    });
  };

  const handleUpgradeStarbaseModule = (modId: StarbaseModuleId) => {
    setState((prev) => {
      if (!prev || !prev.colony || !prev.colony.starbase) return prev;
      const sb = prev.colony.starbase;
      const def = STARBASE_MODULES[modId];
      const curr = sb.modules[modId];
      if (curr >= def.maxLevel) return prev;
      const cost = getStarbaseModuleCost(modId, curr);
      if (
        prev.officer.credits < cost.credits ||
        prev.resources.duranium < cost.duranium ||
        prev.resources.tritanium < cost.tritanium ||
        prev.resources.isolinear < cost.isolinear
      ) {
        return prev;
      }
      sfx.playSuccess();
      showToast(`${def.name} amélioré au niveau Mk ${curr + 1} !`);
      return {
        ...prev,
        officer: grantOfficerXp({ ...prev.officer, credits: prev.officer.credits - cost.credits }, 95, false),
        resources: {
          ...prev.resources,
          duranium: prev.resources.duranium - cost.duranium,
          tritanium: prev.resources.tritanium - cost.tritanium,
          isolinear: prev.resources.isolinear - cost.isolinear,
        },
        colony: {
          ...prev.colony,
          starbase: {
            ...sb,
            reputation: Math.min(100, sb.reputation + 4),
            modules: { ...sb.modules, [modId]: curr + 1 },
          },
        },
        log: addLog(prev, 'starbase', `Amélioration base : ${def.name} Mk ${curr + 1}`, `Infrastructure orbitale agrandie sur ${sb.name}.`),
      };
    });
  };

  const handleSetStarbasePolicies = (taxPolicy: TaxPolicy, repairPolicy: RepairFeePolicy) => {
    setState((prev) => {
      if (!prev || !prev.colony || !prev.colony.starbase) return prev;
      const taxChanged = prev.colony.starbase.taxPolicy !== taxPolicy;
      let next: GameState = {
        ...prev,
        colony: {
          ...prev.colony,
          starbase: { ...prev.colony.starbase, taxPolicy, repairPolicy },
        },
      };
      if (taxChanged) {
        if (taxPolicy === 'free_port') {
          next = applyMarketShock(next, {
            title: `Zone franche orbitale sur ${prev.colony.starbase.name}`,
            summary: 'Vos taxes basses stimulent le commerce : Lignes Nova (+5 %) et Syndicat Auric (+4 %).',
            instantPct: { nova_starlines: 5, auric_syndicate: 4 },
          });
        } else if (taxPolicy === 'high_tariff') {
          next = applyMarketShock(next, {
            title: `Tarifs douaniers relevés sur ${prev.colony.starbase.name}`,
            summary: 'Les transporteurs freinent : Lignes Nova (-4 %), mais Armements Aegis gagne +3 %.',
            instantPct: { nova_starlines: -4, aegis_defense: 3 },
          });
        }
      }
      return next;
    });
    sfx.playTick();
  };

  const handleBuildInDistrict = (slotId: string, buildingId: ColonyBuildingId) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = buildInDistrict(prev, slotId, buildingId);
      if (!res) {
        sfx.playAlert();
        pushToast('Construction impossible', 'Vérifiez vos crédits et votre Duranium (max Niv. 4 par quartier).', 'coral');
        return prev;
      }
      sfx.playSuccess();
      pushToast('Quartier planétaire développé', res.label, 'emerald');
      return {
        ...res.next,
        log: addLog(res.next, 'colony', 'Aménagement de quartier', res.label),
      };
    });
  };

  const handleAdvanceTerraforming = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = advanceTerraforming(prev);
      if (!res) {
        sfx.playAlert();
        pushToast('Terraformation indisponible', 'Vérifiez vos crédits et vos Bio-échantillons (3 requis).', 'coral');
        return prev;
      }
      let next = res.next;
      if (res.newPct >= 100 && (prev.colony?.terraformingProgress || 0) < 100) {
        next = {
          ...next,
          timeline: appendTimelineMilestone(
            next,
            `Monde Paradisiaque : ${prev.colony?.colonyName}`,
            'Terraformation achevée à 100 % ! Fertilité maximale et boom écologique.',
            formatStardate(next.officer.stardate),
            formatCalendarDate(next.officer)
          ),
        };
        sfx.playPromotion();
        pushToast('TERRAFORMATION 100 % !', `${prev.colony?.colonyName} devient un Monde Paradisiaque !`, 'gold');
      } else {
        sfx.playSuccess();
        pushToast(`Terraformation : ${res.newPct} %`, 'Fertilité +4 · Moral +5 · Hélios Bio +9 %', 'emerald');
      }
      return next;
    });
  };

  const handleResolveColonyRequest = (choiceId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = resolveColonyRequestChoice(prev, choiceId);
      if (!res) return prev;
      sfx.playSuccess();
      pushToast('Décision du Gouverneur appliquée', res.summary, 'gold');
      return {
        ...res.next,
        log: addLog(res.next, 'colony', 'Arbitrage colonial', res.summary),
      };
    });
  };

  const handleCompleteStarbaseContract = (contractId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = completeStarbaseContract(prev, contractId, grantOfficerXp);
      if (!res) {
        sfx.playAlert();
        pushToast('Ressources insuffisantes', 'Vérifiez votre soute pour honorer ce contrat d’amarrage.', 'coral');
        return prev;
      }
      sfx.playTrade();
      pushToast(
        `Contrat honoré : ${res.contract.shipName}`,
        `+${res.contract.rewardCredits.toLocaleString('fr-FR')} CR · +${res.contract.rewardXp} XP · +${res.contract.rewardRep} Rép. Base`,
        'emerald'
      );
      return {
        ...res.next,
        log: addLog(res.next, 'starbase', `Contrat d’amarrage : ${res.contract.shipName}`, `+${res.contract.rewardCredits} CR`),
      };
    });
  };

  const handleRunOrbitalRefinery = (recipeId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = runOrbitalRefinery(prev, recipeId, grantOfficerXp, depositResourcesRespectingCap);
      if (!res) {
        sfx.playAlert();
        pushToast('Raffinage indisponible', 'Vérifiez vos intrants ou le quota mensuel (3/mois).', 'coral');
        return prev;
      }
      sfx.playSuccess();
      pushToast(`Raffinerie : ${res.recipeName}`, `Produit : ${res.outputLabel}`, 'cyan');
      return res.next;
    });
  };

  const handleInvestMegaproject = (projectId: MegaprojectId) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = investInMegaproject(prev, projectId);
      if (!res) {
        sfx.playAlert();
        pushToast('Financement insuffisant', 'Vérifiez vos crédits (ou trésorerie) et la ressource requise.', 'coral');
        return prev;
      }
      let next = res.next;
      if (res.completed) {
        next = {
          ...next,
          timeline: appendTimelineMilestone(
            next,
            `Mégaprojet inauguré : ${res.def.name}`,
            `${res.def.effectText} — Onde de choc majeure sur les marchés galactiques !`,
            formatStardate(next.officer.stardate),
            formatCalendarDate(next.officer)
          ),
        };
        sfx.playPromotion();
        pushToast(`MÉGAPROJET ACHEVÉ : ${res.def.name} !`, res.def.effectText, 'gold');
      } else {
        sfx.playSuccess();
        pushToast(`${res.def.name} · ${res.newProgress} %`, 'Phase orbitale validée (+25 %).', 'cyan');
      }
      return next;
    });
  };

  const handleHomeRepairShip = () => {
    setState((prev) => {
      if (!prev || !prev.ship || !prev.colony?.starbase) return prev;
      sfx.playSuccess();
      const cap = getCargoCapacity(prev);
      const addFuel = Math.min(6, Math.max(0, cap - getCargoUsed(prev.resources)));
      showToast(`${prev.ship.name} réparé à 100 % sur ${prev.colony.starbase.name} !`);
      return {
        ...prev,
        ship: { ...prev.ship, hull: prev.ship.maxHull, shields: prev.ship.maxShields },
        resources: { ...prev.resources, deuterium: prev.resources.deuterium + addFuel },
      };
    });
  };

  const handleRunPlanetarySurvey = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = runPlanetarySurveyScan(prev);
      if (!res) return prev;
      sfx.playScan();
      if (res.deposit.rarity === 'Precursor') {
        sfx.playPromotion();
      } else {
        sfx.playSuccess();
      }
      showToast(
        `Gisement découvert : ${res.deposit.name} (+${res.deposit.farmYieldBoostPct} % rendement agricole & +${res.deposit.sampleQty} ${RESOURCES[res.deposit.resourceId].name}) !`
      );
      return res.next;
    });
  };

  const handleToggleExportItem = (itemId: ExportTradeItemId) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const current = hydrateExportAutoTrade(prev.colony.exportAutoTrade);
      const nextEnabled = !current.items[itemId].enabled;
      sfx.playTick();
      const label = itemId === 'food' ? 'Vivres coloniaux' : RESOURCES[itemId].name;
      showToast(`Export auto ${nextEnabled ? 'activé' : 'en pause'} pour ${label}.`);
      return {
        ...prev,
        colony: {
          ...prev.colony,
          exportAutoTrade: {
            ...current,
            items: {
              ...current.items,
              [itemId]: {
                ...current.items[itemId],
                enabled: nextEnabled,
              },
            },
          },
        },
      };
    });
  };

  const handleAdjustExportReserve = (itemId: ExportTradeItemId, delta: number) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const current = hydrateExportAutoTrade(prev.colony.exportAutoTrade);
      const nextReserve = Math.max(0, Math.min(5000, current.items[itemId].reserveThreshold + delta));
      sfx.playTick();
      return {
        ...prev,
        colony: {
          ...prev.colony,
          exportAutoTrade: {
            ...current,
            items: {
              ...current.items,
              [itemId]: {
                ...current.items[itemId],
                reserveThreshold: nextReserve,
              },
            },
          },
        },
      };
    });
  };

  const handleToggleCropAutoExport = (cropId: CropId) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const current = hydrateExportAutoTrade(prev.colony.exportAutoTrade);
      const nextEnabled = !current.cropAutoExport[cropId];
      sfx.playTick();
      showToast(
        `Export direct de récolte (${CROPS[cropId].name}) ${nextEnabled ? 'activé (+25 % de marge)' : 'désactivé'}.`
      );
      return {
        ...prev,
        colony: {
          ...prev.colony,
          exportAutoTrade: {
            ...current,
            cropAutoExport: {
              ...current.cropAutoExport,
              [cropId]: nextEnabled,
            },
          },
        },
      };
    });
  };

  const handleSetAllExportItems = (enabled: boolean) => {
    setState((prev) => {
      if (!prev || !prev.colony) return prev;
      const current = hydrateExportAutoTrade(prev.colony.exportAutoTrade);
      const nextItems = { ...current.items };
      for (const id of EXPORT_TRADE_ITEM_IDS) {
        nextItems[id] = { ...nextItems[id], enabled };
      }
      sfx.playTick();
      showToast(
        enabled
          ? 'Toutes les routes d’exportation automatique de surplus activées.'
          : 'Toutes les routes d’exportation automatique mises en pause.'
      );
      return {
        ...prev,
        colony: {
          ...prev.colony,
          exportAutoTrade: {
            ...current,
            items: nextItems,
          },
        },
      };
    });
  };

  // Shipyard Handlers
  const handleAcquireShip = (classId: ShipClassId, mode: 'build' | 'buy', customName: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = buildOrBuyShip(prev, classId, mode, customName);
      if (!next) return prev;
      sfx.playPromotion();
      showToast(`Vaisseau mis en service : ${next.ship?.name} !`);
      return next;
    });
  };

  const handleUpgradeModule = (moduleKey: ShipModuleKey, mode: 'craft' | 'buy') => {
    setState((prev) => {
      if (!prev) return prev;
      const next = upgradeShipModule(prev, moduleKey, mode);
      if (!next) return prev;
      sfx.playSuccess();
      showToast(`Module ${MODULE_FR[moduleKey]} amélioré !`);
      return next;
    });
  };

  const handleRepairShip = () => {
    setState((prev) => {
      if (!prev || !prev.ship) return prev;
      const missing = prev.ship.maxHull - prev.ship.hull;
      if (missing <= 0) return prev;
      const cost = prev.colony?.starbase
        ? 0
        : Math.round(missing * 5 * (prev.officer.perks.includes('master_shipwright') ? 0.8 : 1));
      if (prev.officer.credits < cost) return prev;
      sfx.playSuccess();
      showToast('Coque du vaisseau réparée à 100 % !');
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - cost },
        ship: { ...prev.ship, hull: prev.ship.maxHull, shields: prev.ship.maxShields },
      };
    });
  };

  const handleToggleArtifact = (artifactId: string) => {
    setState((prev) => {
      if (!prev || !prev.ship) return prev;
      const has = prev.ship.artifacts.includes(artifactId);
      const nextArts = has
        ? prev.ship.artifacts.filter((a) => a !== artifactId)
        : [...prev.ship.artifacts, artifactId];
      sfx.playTick();
      return { ...prev, ship: { ...prev.ship, artifacts: nextArts } };
    });
  };

  const handleCommissionEscort = () => {
    setState((prev) => {
      if (!prev || getEffectiveRankIndex(prev.officer) < 8 || prev.escortWingmen >= 4) return prev;
      const cost = 14000 + prev.escortWingmen * 6500;
      if (prev.officer.credits < cost) return prev;
      sfx.playPromotion();
      showToast(`Corvette d’escorte n°${prev.escortWingmen + 1} intégrée à votre flotte !`);
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - cost, standing: prev.officer.standing + 60 },
        escortWingmen: prev.escortWingmen + 1,
        log: addLog(prev, 'shipyard', 'Corvette d’escorte armée', `Escorte n°${prev.escortWingmen + 1} ajoutée à votre armada de commandement.`),
      };
    });
  };

  // Gestionnaires d’équipage
  const handleRecruitCrew = (cand: BridgeCrewMember) => {
    setState((prev) => {
      if (!prev || !prev.ship) return prev;
      const fee = cand.salary * 2;
      if (prev.officer.credits < fee) return prev;
      sfx.playSuccess();
      showToast(`${cand.name} a pris son poste sur la passerelle !`);
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - fee },
        crew: [...prev.crew, hydrateCrewMember(cand)],
        crewCandidates: prev.crewCandidates.filter((c) => c.id !== cand.id),
        log: addLog(prev, 'crew', `Recrutement : ${cand.name}`, `${cand.name} a pris ses fonctions à bord de ${prev.ship.name}.`),
      };
    });
  };

  const handleCrewInteraction = (crewId: string, action: 'train' | 'praise' | 'leave' | 'dismiss') => {
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.crew.find((c) => c.id === crewId);
      if (!target) return prev;

      if (action === 'dismiss') {
        sfx.playTick();
        showToast(`${target.name} réaffecté(e) hors du vaisseau.`);
        return { ...prev, crew: prev.crew.filter((c) => c.id !== crewId) };
      }

      if (action === 'train') {
        if (prev.officer.credits < 260) return prev;
        sfx.playSuccess();
        showToast(`${target.name} a terminé sa formation tactique (+1 Niveau, +5 Compét.) !`);
        return {
          ...prev,
          officer: { ...prev.officer, credits: prev.officer.credits - 260 },
          crew: prev.crew.map((c) =>
            c.id === crewId
              ? {
                  ...hydrateCrewMember(c),
                  level: c.level + 1,
                  nextLevelXp: getCrewNextLevelXp(c.level + 1),
                  skill: Math.min(100, c.skill + 5),
                  loyalty: Math.min(100, c.loyalty + 6),
                }
              : c
          ),
        };
      }

      if (action === 'praise') {
        if (prev.officer.energy < 10) return prev;
        sfx.playTick();
        showToast(`Félicitations adressées à ${target.name} (+8 Loyauté, +6 Moral)`);
        return {
          ...prev,
          officer: { ...prev.officer, energy: prev.officer.energy - 10 },
          crew: prev.crew.map((c) =>
            c.id === crewId
              ? { ...c, loyalty: Math.min(100, c.loyalty + 8), morale: Math.min(100, c.morale + 6) }
              : c
          ),
        };
      }

      if (prev.officer.credits < 180) return prev;
      sfx.playSuccess();
      showToast(`Permission accordée à ${target.name} (+18 Moral)`);
      return {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - 180 },
        crew: prev.crew.map((c) =>
          c.id === crewId
            ? { ...c, morale: Math.min(100, c.morale + 18), loyalty: Math.min(100, c.loyalty + 5) }
            : c
        ),
      };
    });
  };

  const handleChooseCrewSpec = (crewId: string, specId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.crew.find((c) => c.id === crewId);
      if (!target) return prev;
      const next = chooseCrewSpecialization(prev, crewId, specId);
      sfx.playPromotion();
      pushToast('Évolution d’équipage', `${target.name} a débloqué une nouvelle spécialisation permanente !`, 'gold');
      return {
        ...next,
        log: addLog(
          next,
          'crew',
          `Spécialisation : ${target.name}`,
          `${target.name} a adopté une spécialisation d’élite sur la passerelle.`
        ),
      };
    });
  };

  // Systèmes de variété (Doctrines, Décrets, Donjon 5×5, Némésis, Campagnes, Mini-Jeux)
  const handleAdoptDoctrine = (doctrineId: DoctrineId) => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      if (variety.doctrineId === doctrineId) return prev;
      const cost = variety.doctrineId ? 600 : 0;
      if (prev.officer.credits < cost) {
        sfx.playAlert();
        pushToast('Crédits insuffisants', `Il faut ${cost} CR pour changer de Doctrine.`, 'coral');
        return prev;
      }
      const doc = COMMAND_DOCTRINES.find((d) => d.id === doctrineId);
      if (!doc) return prev;
      sfx.playPromotion();
      pushToast(`Doctrine : ${doc.name}`, doc.passiveSummary, 'gold');

      const docShockMap: Record<DoctrineId, { instantPct: Record<string, number>; summary: string }> = {
        merchant_empire: {
          instantPct: { auric_syndicate: 8, nova_starlines: 5 },
          summary: 'L’adoption d’une doctrine marchande dope Syndicat Auric (+8 %) et Lignes Nova (+5 %).',
        },
        science_vanguard: {
          instantPct: { helios_bio: 8, quantum_drives: 5 },
          summary: 'Votre virage scientifique propulse Hélios Bio (+8 %) et Propulseurs Quantiques (+5 %).',
        },
        outlaw_corsair: {
          instantPct: { solis_mining: 6, aegis_defense: 5 },
          summary: 'Les marchés frontaliers s’agitent : Solis Mining (+6 %) et Armements Aegis (+5 %).',
        },
        war_fleet: {
          instantPct: { aegis_defense: 9, quantum_drives: 4 },
          summary: 'Votre doctrine martiale fait grimper Armements Aegis (+9 %) et Propulseurs Quantiques (+4 %).',
        },
      };
      const shock = docShockMap[doctrineId];

      let next: GameState = {
        ...prev,
        officer: { ...prev.officer, credits: prev.officer.credits - cost },
        variety: {
          ...variety,
          doctrineId,
        },
        log: addLog(
          prev,
          'career',
          `Doctrine adoptée : ${doc.name}`,
          `${doc.tagline} (${doc.passiveSummary})`
        ),
      };
      next = applyMarketShock(next, {
        title: `Doctrine adoptée : ${doc.name}`,
        summary: shock.summary,
        instantPct: shock.instantPct,
        persistentMonths: 2,
        persistentDrift: Object.fromEntries(
          Object.entries(shock.instantPct).map(([k, v]) => [k, v / 250])
        ),
      });
      return next;
    });
  };

  const handleActivateDecree = () => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const doc = getDoctrineDef(variety.doctrineId);
      if (!doc || variety.decreeUsedThisMonth) return prev;

      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));
      let officer: OfficerProfile = { ...prev.officer };
      let ship = prev.ship ? { ...prev.ship } : null;
      let crew = prev.crew;
      let addictive = { ...prev.addictive };
      const nemesis = { ...variety.nemesis };
      let detail = '';

      if (doc.id === 'merchant_empire') {
        const bonusCr = 450 + officer.level * 45;
        officer.credits += bonusCr;
        officer.morale = Math.min(100, officer.morale + 10);
        detail = `+${bonusCr.toLocaleString('fr-FR')} CR et +10 Moral`;
      } else if (doc.id === 'outlaw_corsair') {
        officer.energy = Math.min(125, officer.energy + 35);
        addictive = {
          ...addictive,
          cratesReady: addictive.cratesReady + 1,
          overdriveCharge: Math.min(100, (addictive.overdriveCharge || 0) + 15),
        };
        detail = '+35 ÉN, +1 Caisse et +15 % Hyper-Élan';
      } else if (doc.id === 'science_vanguard') {
        officer = grantOfficerXp(officer, 140, hasChronos);
        officer.energy = Math.min(125, officer.energy + 25);
        const crewRes = grantCrewXpToRoster(crew, 90, false);
        crew = crewRes.crew;
        detail = `+140 XP Officier, +90 XP Équipage et +25 ÉN${
          crewRes.leveledUpNames.length > 0 ? ` · Montées : ${crewRes.leveledUpNames.join(', ')}` : ''
        }`;
      } else {
        if (ship) {
          ship.hull = Math.min(ship.maxHull, ship.hull + Math.round(ship.maxHull * 0.5));
          ship.shields = ship.maxShields;
        }
        officer.energy = Math.min(125, officer.energy + 30);
        if (nemesis) {
          nemesis.threat = Math.max(0, nemesis.threat - 20);
        }
        detail = 'Coque +50 %, +30 ÉN et -20 % menace Némésis';
      }

      sfx.playPromotion();
      pushToast(`Décret : ${doc.decreeName}`, detail, 'gold');

      const decreeStockId =
        doc.id === 'merchant_empire'
          ? 'auric_syndicate'
          : doc.id === 'science_vanguard'
          ? 'helios_bio'
          : doc.id === 'outlaw_corsair'
          ? 'solis_mining'
          : 'aegis_defense';

      let next: GameState = {
        ...prev,
        officer,
        ship,
        crew,
        addictive,
        variety: {
          ...variety,
          nemesis,
          decreeUsedThisMonth: true,
        },
        log: addLog(prev, 'career', `Décret mensuel : ${doc.decreeName}`, detail),
      };
      next = applyMarketShock(next, {
        title: `Décret exécutif : ${doc.decreeName}`,
        summary: `Les investisseurs réagissent immédiatement à votre décret (+6 % sur le secteur associé).`,
        instantPct: { [decreeStockId]: 6 },
      });
      return next;
    });
  };

  const handleStartSpaceDungeon = () => {
    setState((prev) => {
      if (!prev) return prev;
      if (prev.officer.energy < 15) {
        sfx.playAlert();
        pushToast('Énergie insuffisante', 'Il faut 15 ÉN pour lancer une incursion en donjon.', 'coral');
        return prev;
      }
      const variety = hydrateVarietyState(prev);
      const dungeon = createSpaceDungeon(prev);
      sfx.playSuccess();
      setDungeonOpen(true);
      return {
        ...prev,
        officer: { ...prev.officer, energy: prev.officer.energy - 15 },
        variety: {
          ...variety,
          activeDungeon: dungeon,
        },
      };
    });
  };

  const handleMoveDungeon = (row: number, col: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const res = moveDungeonPlayer(prev, row, col);
      if (!res) return prev;
      if (res.eventTone === 'gold') {
        sfx.playPromotion();
      } else if (res.eventTone === 'coral') {
        sfx.playAlert();
      } else {
        sfx.playTick();
      }
      return {
        ...prev,
        variety: {
          ...variety,
          activeDungeon: res.dungeon,
        },
      };
    });
  };

  const handleDescendDungeon = () => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const nextDungeon = descendDungeonDepth(prev);
      if (!nextDungeon) return prev;
      sfx.playWarp();
      pushToast(
        `Profondeur ${nextDungeon.depth || 2}/3 atteinte !`,
        'Butin amplifié · Gardiens renforcés · +6 Oxygène',
        'cyan'
      );
      return {
        ...prev,
        variety: {
          ...variety,
          activeDungeon: nextDungeon,
        },
      };
    });
  };

  const handleResolveDungeonChoice = (choiceId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const res = resolveDungeonRoomChoice(prev, choiceId);
      if (!res) return prev;
      if (res.eventTone === 'gold') sfx.playPromotion();
      else if (res.eventTone === 'coral') sfx.playAlert();
      else sfx.playSuccess();
      return {
        ...prev,
        variety: {
          ...variety,
          activeDungeon: res.dungeon,
        },
      };
    });
  };

  const handleExtractDungeon = () => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const d = variety.activeDungeon;
      if (!d) return prev;

      const atEntrance = d.playerRow === 0 && d.playerCol === 0;
      const keepRatio = d.status === 'failed' ? 0.3 : atEntrance || d.bossDefeated ? 1 : 0.85;

      const creditsGain = Math.round(d.lootCredits * keepRatio);
      const xpGain = Math.round(d.lootXp * keepRatio);
      const cratesGain = d.status === 'failed' ? 0 : d.lootCrates;
      const shardsGain = d.status === 'failed' ? Math.floor(d.lootShards * 0.5) : d.lootShards;

      const scaledRes: Partial<Record<ResourceId, number>> = {};
      for (const [resId, qty] of Object.entries(d.lootResources)) {
        const kept = Math.floor((qty || 0) * keepRatio);
        if (kept > 0) scaledRes[resId as ResourceId] = kept;
      }

      const resources = depositResourcesRespectingCap(prev, prev.resources, scaledRes);
      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));
      const officer = grantOfficerXp(
        {
          ...prev.officer,
          credits: prev.officer.credits + creditsGain,
          standing: prev.officer.standing + (d.bossDefeated ? 35 : 15),
        },
        xpGain,
        hasChronos
      );
      const crewRes = grantCrewXpToRoster(prev.crew, Math.max(25, Math.round(xpGain * 0.7)), true);

      setDungeonOpen(false);
      if (d.status === 'failed') {
        sfx.playAlert();
        pushToast('Évacuation d’urgence', `Butin sauvé : +${creditsGain} CR · +${xpGain} XP`, 'coral');
      } else {
        sfx.playPromotion();
        pushToast(
          d.bossDefeated ? 'Donjon conquis !' : 'Extraction réussie !',
          `+${creditsGain.toLocaleString('fr-FR')} CR · +${xpGain} XP${cratesGain > 0 ? ` · +${cratesGain} caisse(s)` : ''}${
            shardsGain > 0 ? ` · +${shardsGain} éclat(s)` : ''
          }`,
          'gold'
        );
      }

      return {
        ...prev,
        officer,
        crew: crewRes.crew,
        resources,
        addictive: {
          ...prev.addictive,
          cratesReady: prev.addictive.cratesReady + cratesGain,
          precursorShards: prev.addictive.precursorShards + shardsGain,
        },
        variety: {
          ...variety,
          activeDungeon: null,
          dungeonsCleared: variety.dungeonsCleared + (d.status === 'failed' ? 0 : 1),
        },
        log: addLog(
          prev,
          'away',
          `Donjon spatial : ${d.title}`,
          `${d.status === 'failed' ? 'Évacuation d’urgence' : d.bossDefeated ? 'Boss éliminé et extraction complète' : 'Extraction tactique'} (+${creditsGain} CR, +${xpGain} XP${
            crewRes.leveledUpNames.length > 0 ? `, Montées équipage : ${crewRes.leveledUpNames.join(', ')}` : ''
          }).`
        ),
      };
    });
  };

  const handleConfrontNemesis = (mode: 'duel' | 'ambush' | 'recruit') => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const nem = variety.nemesis;
      if (!nem) return prev;

      if (mode === 'recruit') {
        if (!prev.ship) {
          sfx.playAlert();
          pushToast('Vaisseau requis', 'Acquérez un vaisseau pour recruter votre Némésis sur la passerelle.', 'coral');
          return prev;
        }
        if (nem.status !== 'weakened' && nem.defeatsCount < 1) return prev;

        const allStations: BridgeStation[] = ['tactical', 'first_officer', 'engineering', 'science', 'medical'];
        const usedStations = new Set(prev.crew.map((c) => c.station));
        const openStation = allStations.find((st) => !usedStations.has(st)) || 'tactical';
        const recruitLevel = Math.max(3, nem.level);
        const recruitedMember: BridgeCrewMember = hydrateCrewMember({
          id: `crew_nem_${Date.now()}`,
          name: nem.name,
          species: nem.species,
          station: openStation,
          level: recruitLevel,
          skill: Math.min(95, 58 + recruitLevel * 4),
          morale: 84,
          loyalty: 76,
          salary: 140 + recruitLevel * 20,
          trait: `Ex-Némésis (${nem.title})`,
          injuredTurns: 0,
          isFormerNemesis: true,
        });

        const nextCrew =
          prev.crew.length < 5
            ? [...prev.crew, recruitedMember]
            : [...prev.crew.filter((c) => c.station !== openStation), recruitedMember];
        const nextNem = createNemesis(prev.officer.level, variety.nemesisDefeatedTotal + 1);

        sfx.playPromotion();
        pushToast(
          `${nem.name} rejoint votre équipage !`,
          `Officier d’élite Niv. ${recruitLevel} · Nouveau rival détecté : ${nextNem.name}`,
          'gold'
        );

        return {
          ...prev,
          crew: nextCrew,
          variety: {
            ...variety,
            nemesis: nextNem,
            nemesisDefeatedTotal: variety.nemesisDefeatedTotal + 1,
          },
          log: addLog(
            prev,
            'crew',
            `Némésis recruté : ${nem.name}`,
            `${nem.name} a prêté serment à bord de ${prev.ship.name}. Un nouveau rival (${nextNem.name}) surgit dans le secteur.`
          ),
        };
      }

      const energyCost = mode === 'ambush' ? 15 : 20;
      const creditsCost = mode === 'ambush' ? 350 : 0;
      if (prev.officer.energy < energyCost || prev.officer.credits < creditsCost) {
        sfx.playAlert();
        pushToast(
          'Ressources insuffisantes',
          `Requis : ${energyCost} ÉN${creditsCost > 0 ? ` et ${creditsCost} CR` : ''}.`,
          'coral'
        );
        return prev;
      }

      // If the player commands a starship, launch a real Tactical Bridge Battle against the Nemesis!
      if (prev.ship) {
        const battle = startNemesisTacticalBattle(prev, mode === 'ambush');
        sfx.playAlert();
        pushToast(
          `Combat tactique contre ${nem.name} !`,
          mode === 'ambush' ? 'Embuscade réussie : boucliers ennemis affaiblis !' : 'Duel spatial engagé — aux postes de combat !',
          'gold'
        );
        return {
          ...prev,
          officer: {
            ...prev.officer,
            energy: prev.officer.energy - energyCost,
            credits: prev.officer.credits - creditsCost,
          },
          activeBattle: battle,
        };
      }

      const playerPower =
        prev.officer.stats.tactics + prev.officer.stats.command + prev.crew.length * 6;
      const nemPower = 38 + nem.level * 12 + Math.floor(nem.threat * 0.25);
      const winChance = Math.max(
        25,
        Math.min(92, 54 + (mode === 'ambush' ? 16 : 0) + Math.round((playerPower - nemPower) * 0.7))
      );
      const won = Math.random() * 100 < winChance;
      const hasChronos = false;

      if (won) {
        const bounty = nem.bountyCredits;
        const xpGain = 150 + nem.level * 25;
        const officer = grantOfficerXp(
          {
            ...prev.officer,
            energy: prev.officer.energy - energyCost,
            credits: prev.officer.credits - creditsCost + bounty,
            standing: prev.officer.standing + 45,
          },
          xpGain,
          hasChronos
        );
        const crewRes = grantCrewXpToRoster(prev.crew, 95, true);
        const nextDefeats = nem.defeatsCount + 1;
        const nextNem = {
          ...nem,
          defeatsCount: nextDefeats,
          threat: 15,
          status: 'weakened' as const,
          lastAction: `Battu lors de votre ${mode === 'ambush' ? 'embuscade' : 'duel direct'}. Vous pouvez désormais le recruter sur votre passerelle !`,
        };

        sfx.playPromotion();
        pushToast(
          `${nem.name} vaincu !`,
          `+${bounty.toLocaleString('fr-FR')} CR · +${xpGain} XP · +1 Caisse · Recrutement disponible !`,
          'gold'
        );

        return {
          ...prev,
          officer,
          crew: crewRes.crew,
          addictive: {
            ...prev.addictive,
            cratesReady: prev.addictive.cratesReady + 1,
          },
          variety: {
            ...variety,
            nemesis: nextNem,
            nemesisDefeatedTotal: variety.nemesisDefeatedTotal + 1,
          },
          log: addLog(
            prev,
            'combat',
            `Victoire contre le Némésis : ${nem.name}`,
            `Prime encaissée (+${bounty} CR, +${xpGain} XP, +1 Caisse). ${nem.name} est affaibli et prêt à négocier son ralliement.`
          ),
        };
      }

      const officer = {
        ...prev.officer,
        energy: prev.officer.energy - energyCost,
        credits: prev.officer.credits - creditsCost,
        health: Math.max(20, prev.officer.health - 12),
        morale: Math.max(15, prev.officer.morale - 8),
      };
      const nextNem = {
        ...nem,
        threat: Math.min(100, nem.threat + 12),
        lastAction: `A repoussé votre assaut et renforcé son influence (+12 % Menace).`,
      };
      sfx.playAlert();
      pushToast(`Repli face à ${nem.name}`, '-12 Santé · -8 Moral · Menace +12 %', 'coral');

      return {
        ...prev,
        officer,
        variety: {
          ...variety,
          nemesis: nextNem,
        },
        log: addLog(
          prev,
          'combat',
          `Escarmouche contre ${nem.name}`,
          `${nem.name} a échappé à votre piège et s’est renforcé.`
        ),
      };
    });
  };

  const handleCampaignChoice = (campaignId: string, choiceId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const variety = hydrateVarietyState(prev);
      const camp = STORY_CAMPAIGNS.find((c) => c.id === campaignId);
      if (!camp) return prev;
      const progress = variety.campaigns[campaignId] || {
        campaignId,
        currentChapter: 0,
        choicesMade: [],
        completed: false,
      };
      if (progress.completed) return prev;
      const chapter = camp.chapters[progress.currentChapter];
      if (!chapter) return prev;
      const choice = chapter.choices.find((ch) => ch.id === choiceId);
      if (!choice) return prev;

      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));
      let officer: OfficerProfile = {
        ...prev.officer,
        credits: prev.officer.credits + (choice.creditsDelta || 0),
        perkPoints: (prev.officer.perkPoints ?? 0) + (choice.perkPointsDelta || 0),
      };
      if (choice.xpDelta) {
        officer = grantOfficerXp(officer, choice.xpDelta, hasChronos);
      }

      const crewRes = choice.crewXpDelta
        ? grantCrewXpToRoster(prev.crew, choice.crewXpDelta, true)
        : { crew: prev.crew, leveledUpNames: [] };

      const nextChapterIdx = progress.currentChapter + 1;
      const isFinal = nextChapterIdx >= camp.chapters.length;
      const nextPermanentBonuses =
        choice.permanentBonusId && !variety.permanentCampaignBonuses.includes(choice.permanentBonusId)
          ? [...variety.permanentCampaignBonuses, choice.permanentBonusId]
          : variety.permanentCampaignBonuses;

      const nextProgress = {
        ...progress,
        currentChapter: nextChapterIdx,
        choicesMade: [...progress.choicesMade, choice.id],
        completed: isFinal,
        endingTitle: isFinal ? choice.endingTitle || choice.label : progress.endingTitle,
        permanentBonusLabel: isFinal ? choice.permanentBonusLabel : progress.permanentBonusLabel,
      };

      sfx.playPromotion();
      pushToast(
        isFinal ? `Campagne terminée : ${camp.title}` : `${camp.title} · Chap. ${chapter.chapterNumber}`,
        isFinal && choice.permanentBonusLabel ? choice.permanentBonusLabel : choice.consequenceHint,
        'gold'
      );

      let next: GameState = {
        ...prev,
        officer,
        crew: crewRes.crew,
        addictive: {
          ...prev.addictive,
          cratesReady: prev.addictive.cratesReady + (choice.cratesDelta || 0),
          precursorShards: prev.addictive.precursorShards + (choice.shardsDelta || 0),
        },
        variety: {
          ...variety,
          campaigns: {
            ...variety.campaigns,
            [campaignId]: nextProgress,
          },
          permanentCampaignBonuses: nextPermanentBonuses,
        },
        log: addLog(
          prev,
          'career',
          `${camp.title} — ${chapter.title}`,
          `Décision : « ${choice.label} ». ${choice.consequenceHint}`
        ),
      };

      // Butterfly effect: story campaign choices move galactic markets!
      const stockPair =
        campaignId.includes('syndicate') || campaignId.includes('trade')
          ? { auric_syndicate: 9, nova_starlines: 6 }
          : campaignId.includes('precursor') || campaignId.includes('chrono')
          ? { quantum_drives: 9, helios_bio: 6 }
          : { aegis_defense: 8, solis_mining: 6 };
      next = applyMarketShock(next, {
        title: `Écho de campagne : ${camp.title}`,
        summary: `Votre choix « ${choice.label} » secoue les marchés galactiques.`,
        instantPct: stockPair,
        persistentMonths: isFinal ? 4 : 2,
        persistentDrift: Object.fromEntries(
          Object.entries(stockPair).map(([k, v]) => [k, v / 220])
        ),
      });
      if (isFinal) {
        next = {
          ...next,
          timeline: appendTimelineMilestone(
            next,
            `Campagne achevée : ${camp.title}`,
            `Fin obtenue : ${choice.endingTitle || choice.label}.`,
            formatStardate(next.officer.stardate),
            formatCalendarDate(next.officer)
          ),
        };
      }
      return next;
    });
  };

  const handlePlayMissionMiniGame = (mission: PlayableMission) => {
    if (!state) return;
    const energyCost = getEffectiveMissionEnergyCost(state, mission);
    const fuelCost = getEffectiveMissionFuelCost(state, mission);
    if (state.officer.energy < energyCost) {
      sfx.playAlert();
      pushToast('Énergie insuffisante', `Il faut ${energyCost} ÉN pour ce défi de mission.`, 'coral');
      return;
    }
    if (fuelCost > 0 && state.resources.deuterium < fuelCost) {
      sfx.playAlert();
      pushToast('Carburant insuffisant', `Il faut ${fuelCost} Deutérium pour cette mission.`, 'coral');
      return;
    }
    const kind = getMiniGameForMission(mission);
    setActiveMiniGame({
      kind,
      title: `${MINIGAME_LABELS[kind].name} · ${mission.title}`,
      subtitle: 'Réussissez ce défi tactique pour garantir la mission et gagner ×1,5 récompenses !',
      difficulty: mission.difficulty,
      missionId: mission.id,
    });
    sfx.playTick();
  };

  const handleLaunchPracticeMiniGame = (kind: MiniGameKind) => {
    if (!state) return;
    if (state.officer.energy < 10) {
      sfx.playAlert();
      pushToast('Énergie insuffisante', 'Il faut 10 ÉN pour lancer un défi tactique.', 'coral');
      return;
    }
    setActiveMiniGame({
      kind,
      title: MINIGAME_LABELS[kind].name,
      subtitle: MINIGAME_LABELS[kind].hint,
      difficulty: Math.min(5, Math.max(1, Math.ceil(state.officer.level / 3))),
    });
    sfx.playTick();
  };

  const handleCompleteMiniGame = (won: boolean, summary: string, perfect?: boolean) => {
    const current = activeMiniGame;
    setActiveMiniGame(null);
    if (!current) return;

    setState((prev) => {
      if (!prev) return prev;
      const perfectBonus = Boolean(won && perfect);

      if (current.missionId) {
        const res = executePlayableMission(prev, current.missionId, grantOfficerXp, getCargoCapacity(prev), {
          miniGamePlayed: true,
          miniGameWon: won,
        });
        if (!res) return prev;
        if (res.outcome.succeeded) {
          sfx.playPromotion();
          const extras = [
            won ? 'Bonus Défi ×1,5' : null,
            perfectBonus ? 'SCORE PARFAIT (+1 Caisse, +1 Éclat)' : null,
            res.outcome.perkPointsEarned > 0 ? `+${res.outcome.perkPointsEarned} Atout` : null,
            res.outcome.crateEarned ? '+1 Caisse' : null,
            res.outcome.shardEarned ? '+1 Éclat' : null,
          ].filter(Boolean);
          pushToast(
            perfectBonus ? 'SCORE PARFAIT (×1,5 + BONUS) !' : won ? 'DÉFI RÉUSSI (×1,5) !' : 'Mission accomplie',
            `+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR · +${res.outcome.xpEarned} XP${
              extras.length > 0 ? ` · ${extras.join(' · ')}` : ''
            }`,
            'gold'
          );
        } else {
          sfx.playAlert();
          pushToast(
            'Repli après défi',
            `+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR · +${res.outcome.xpEarned} XP récupérés`,
            'coral'
          );
        }
        return {
          ...res.next,
          addictive: perfectBonus
            ? {
                ...res.next.addictive,
                cratesReady: res.next.addictive.cratesReady + 1,
                precursorShards: res.next.addictive.precursorShards + 1,
              }
            : res.next.addictive,
          log: addLog(
            res.next,
            res.outcome.domain === 'space' ? 'combat' : 'away',
            `Mission (Défi${perfectBonus ? ' Parfait' : ''}) : ${res.outcome.title}`,
            `${summary} — ${res.outcome.summary} (+${res.outcome.creditsEarned.toLocaleString('fr-FR')} CR, +${res.outcome.xpEarned} XP)`
          ),
        };
      }

      // Standalone practice mini-game from AdventuresView
      if (prev.officer.energy < 10) return prev;
      const variety = hydrateVarietyState(prev);
      const hasChronos = Boolean(prev.ship?.artifacts.includes('chronos_sextant'));
      const creditsGain = won ? (perfectBonus ? 340 : 220) + prev.officer.level * 45 : 65;
      const xpGain = won ? (perfectBonus ? 130 : 85) + prev.officer.level * 12 : 30;
      const crewXpGain = won ? (perfectBonus ? 90 : 60) : 20;

      const officer = grantOfficerXp(
        {
          ...prev.officer,
          energy: prev.officer.energy - 10,
          credits: prev.officer.credits + creditsGain,
          standing: prev.officer.standing + (won ? 16 : 4),
        },
        xpGain,
        hasChronos
      );
      const crewRes = grantCrewXpToRoster(prev.crew, crewXpGain, false);

      if (won) {
        sfx.playPromotion();
        pushToast(
          perfectBonus ? `SCORE PARFAIT : ${current.title} !` : `Défi remporté : ${current.title}`,
          `+${creditsGain.toLocaleString('fr-FR')} CR · +${xpGain} XP · +${crewXpGain} XP Équipage${
            perfectBonus ? ' · +1 Caisse · +1 Éclat' : ''
          }`,
          'gold'
        );
      } else {
        sfx.playAlert();
        pushToast(`Entraînement terminé`, `${summary} (+${creditsGain} CR, +${xpGain} XP)`, 'cyan');
      }

      return {
        ...prev,
        officer,
        crew: crewRes.crew,
        addictive: perfectBonus
          ? {
              ...prev.addictive,
              cratesReady: prev.addictive.cratesReady + 1,
              precursorShards: prev.addictive.precursorShards + 1,
            }
          : prev.addictive,
        variety: {
          ...variety,
          miniGamesWon: variety.miniGamesWon + (won ? 1 : 0),
        },
        log: addLog(
          prev,
          'away',
          `Défi tactique${perfectBonus ? ' (Parfait)' : ''} : ${current.title}`,
          `${summary} (+${creditsGain} CR, +${xpGain} XP).`
        ),
      };
    });
  };

  // Systèmes d’expansion (Factions, Dynastie, Multi-Colonies, Expéditions, Crises)
  const handleSendEnvoy = (factionId: FactionId) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = sendDiplomaticEnvoy(prev, factionId);
      if (!next) return prev;
      sfx.playSuccess();
      showToast('Émissaire diplomatique dépêché (+Réputation faction) !');
      return next;
    });
  };

  const handleGiftTribute = (factionId: FactionId, resId: ResourceId) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = giftFactionTribute(prev, factionId, resId);
      if (!next) return prev;
      sfx.playTrade();
      showToast(`Tribut livré : 3 ${RESOURCES[resId].name} (+16 Rép) !`);
      return next;
    });
  };

  const handleSignTreaty = (factionId: FactionId, treaty: 'trade_pact' | 'alliance') => {
    setState((prev) => {
      if (!prev) return prev;
      const next = signFactionTreaty(prev, factionId, treaty);
      if (!next) return prev;
      sfx.playPromotion();
      showToast(treaty === 'alliance' ? 'Alliance stratégique forgée !' : 'Pacte commercial signé !');
      return next;
    });
  };

  const handleBefriendPerson = (person: {
    name: string;
    species: string;
    roleTitle: string;
    source: 'crew' | 'colonist' | 'fleet';
  }) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = addPersonalBond(prev, person);
      if (!next) return prev;
      sfx.playSuccess();
      showToast(`Nouveau lien personnel : ${person.name}`);
      return next;
    });
  };

  const handleInteractBond = (
    bondId: string,
    action: 'socialize' | 'gift' | 'flirt' | 'propose' | 'have_child' | 'mentor'
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = interactWithBond(prev, bondId, action);
      if (!next) return prev;
      if (action === 'propose' || action === 'have_child') {
        sfx.playPromotion();
      } else {
        sfx.playSuccess();
      }
      const newestLog = next.log[0];
      if (newestLog) showToast(newestLog.title);
      return next;
    });
  };

  const handleContinueAsHeir = (childId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = continueAsHeir(prev, childId);
      if (!next) return prev;
      setLegacyRecords(loadLegacyHall());
      sfx.playPromotion();
      showToast(`La Génération ${next.officer.generation} commence : ${next.officer.name} !`);
      setActiveTab('log');
      return next;
    });
  };

  const handleClaimSecondaryColony = (node: StarNode, name: string, spec: SecondaryColonySpec) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = claimSecondaryColony(prev, node, name, spec);
      if (!next) return prev;
      sfx.playPromotion();
      showToast(`Avant-poste frontalier fondé sur ${node.name} !`);
      return next;
    });
  };

  const handleUpgradeSecondaryColony = (secId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = upgradeSecondaryColony(prev, secId);
      if (!next) return prev;
      sfx.playSuccess();
      showToast('Avant-poste frontalier amélioré !');
      return next;
    });
  };

  const handleToggleSecondaryCargoRoute = (secId: string) => {
    setState((prev) => (prev ? toggleSecondaryCargoRoute(prev, secId) : prev));
    sfx.playTick();
  };

  const handleDispatchMission = (contractId: string, crewId: string | null, useEscort: boolean) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = dispatchAutonomousMission(prev, contractId, crewId, useEscort);
      if (!next) return prev;
      sfx.playWarp();
      showToast('Expédition autonome lancée !');
      return next;
    });
  };

  const handleRespondCrisis = (
    tactic: 'fleet_sortie' | 'colony_shields' | 'allied_call' | 'science_counter'
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = respondToGalacticCrisis(prev, tactic);
      if (!next) return prev;
      if (!next.activeCrisis) {
        sfx.playPromotion();
        showToast('Crise galactique vaincue ! Récompenses sectorielles perçues !');
      } else {
        sfx.playSuccess();
        showToast(`Défense contre la crise : ${next.activeCrisis.defenseProgress} %`);
      }
      return next;
    });
  };

  // Systèmes avancés (Labo Tech, Bourse, Marché noir, Combat tactique)
  const handleResearchTech = (techId: TechId) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = researchTechnology(prev, techId);
      if (!next) return prev;
      sfx.playPromotion();
      showToast('Technologie dynastique développée !');
      return next;
    });
  };

  const handleTradeStock = (companyId: string, action: 'buy' | 'sell', qty: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = tradeStock(prev, companyId, action, qty);
      if (!next) return prev;
      sfx.playTrade();
      showToast(action === 'buy' ? `${qty} action(s) achetée(s) !` : `${qty} action(s) vendue(s) !`);
      return next;
    });
  };

  const handleBuyBlackMarketGear = (gearId: BlackMarketGearId) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = buyBlackMarketGear(prev, gearId);
      if (!next) return prev;
      sfx.playPromotion();
      showToast('Équipement du marché noir installé !');
      return next;
    });
  };

  const handleBuyAuctionRelic = () => {
    setState((prev) => {
      if (!prev) return prev;
      const next = buyAuctionRelic(prev);
      if (!next) return prev;
      sfx.playPromotion();
      showToast('Enchère mensuelle de relique précurseur remportée !');
      return next;
    });
  };

  const handleRunSmuggling = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = runSmugglingContract(prev);
      if (!res) return prev;
      if (res.caught) {
        sfx.playAlert();
      } else {
        sfx.playSuccess();
      }
      showToast(res.caught ? 'Amende des douanes !' : 'Mission de contrebande réussie (+CR) !');
      return res.next;
    });
  };

  const handleSetBattlePower = (mode: CombatPowerMode) => {
    setState((prev) => (prev ? setBattlePowerMode(prev, mode) : prev));
    sfx.playTick();
  };

  const handleBattleAction = (action: 'phaser' | 'torpedo' | 'shields' | 'cloak' | 'board' | 'retreat') => {
    setState((prev) => {
      if (!prev) return prev;
      const next = executeBattleAction(prev, action);
      if (next.activeBattle?.status === 'victory' || next.activeBattle?.status === 'captured') {
        sfx.playPromotion();
      } else if (next.activeBattle?.status === 'defeat') {
        sfx.playAlert();
      } else {
        sfx.playTick();
      }
      return next;
    });
  };

  const handleUseCrewBattleAbility = (station: BridgeStation) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = useCrewBattleAbility(prev, station);
      sfx.playSuccess();
      return next;
    });
  };

  const handleLaunchCrisisBoss = () => {
    setState((prev) => {
      if (!prev || !prev.activeCrisis) return prev;
      if (!prev.ship) {
        sfx.playAlert();
        pushToast('Vaisseau requis', 'Un vaisseau est nécessaire pour affronter le vaisseau-mère de la crise.', 'coral');
        return prev;
      }
      if (prev.officer.energy < 25) {
        sfx.playAlert();
        pushToast('Énergie insuffisante', 'Il faut 25 ÉN pour lancer l’assaut contre le Boss de Crise.', 'coral');
        return prev;
      }
      const battle = startCrisisBossBattle(prev);
      if (!battle) return prev;
      sfx.playAlert();
      pushToast('ASSAUT BOSS DE CRISE !', 'Détruisez le vaisseau amiral pour mettre fin à la crise galactique !', 'gold');
      return {
        ...prev,
        officer: { ...prev.officer, energy: prev.officer.energy - 25 },
        activeBattle: battle,
      };
    });
  };

  const handleCloseBattle = () => {
    setState((prev) => (prev ? { ...prev, activeBattle: null } : prev));
  };

  // Boucles de jeu (Plongée sur épave, Cantina, Primes & Caisses)
  const handleStartDive = (payMode: 'energy' | 'credits') => {
    setState((prev) => {
      if (!prev) return prev;
      const next = startSalvageDive(prev, payMode);
      if (!next) return prev;
      sfx.playWarp();
      showToast('Épave abordée ! Forcez les cloisons ou téléportez-vous à tout moment.');
      return next;
    });
  };

  const handleBreachCell = (index: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = breachSalvageCell(prev, index);
      if (!next) return prev;
      const dive = next.addictive.activeDive;
      if (dive?.status === 'busted') {
        sfx.playAlert();
        showToast('Brèche de coque ! Téléportation d’urgence déclenchée.');
      } else if (dive?.status === 'cashed_out') {
        sfx.playPromotion();
        showToast('EXPLORATION PARFAITE ! Toute l’épave a été pillée !');
      } else if (dive && dive.cells[index]?.kind === 'mine') {
        sfx.playAlert();
      } else {
        sfx.playSuccess();
      }
      return next;
    });
  };

  const handleUseScanner = () => {
    setState((prev) => {
      if (!prev) return prev;
      const next = useSalvageScanner(prev);
      if (!next) return prev;
      sfx.playScan();
      showToast('Impulsion capteur : une mine à plasma cachée a été désamorcée !');
      return next;
    });
  };

  const handleCashOutDive = () => {
    setState((prev) => {
      if (!prev) return prev;
      const next = cashOutSalvageDive(prev);
      if (!next) return prev;
      sfx.playPromotion();
      showToast('Téléportation réussie — butin de récupération encaissé !');
      return next;
    });
  };

  const handleClearDive = () => {
    setState((prev) => (prev ? clearFinishedDive(prev) : prev));
    sfx.playTick();
  };

  const handleSpinDabo = (wager: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = spinQuantumDabo(prev, wager);
      if (!res) return prev;
      setLastDaboResult(res.result);
      if (res.result.isJackpot) {
        sfx.playPromotion();
        showToast(res.result.headline);
      } else if (res.result.payout > 0) {
        sfx.playSuccess();
      } else {
        sfx.playTick();
      }
      return res.next;
    });
  };

  const handleResolveVoid21 = (
    wager: number,
    outcome: 'blackjack' | 'win' | 'push' | 'lose',
    doubled: boolean
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = resolveVoid21Hand(prev, wager, outcome, doubled);
      if (!next) return prev;
      if (outcome === 'blackjack') {
        sfx.playPromotion();
        showToast('Vide-21 naturel ! Gain 1,5× !');
      } else if (outcome === 'win') {
        sfx.playSuccess();
      } else if (outcome === 'lose') {
        sfx.playAlert();
      } else {
        sfx.playTick();
      }
      return next;
    });
  };

  const handleClaimBounty = (bountyId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = claimBounty(prev, bountyId);
      if (!next) return prev;
      sfx.playPromotion();
      showToast('Prime de commandement réclamée ! Multiplicateur de série augmenté !');
      return next;
    });
  };

  const handleOpenCrate = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = openSupplyCrate(prev);
      if (!res) return prev;
      setLastCrateDrop(res.drop);
      sfx.playPromotion();
      showToast(`${res.drop.headline} : ${res.drop.details}`);
      return res.next;
    });
  };

  const handleForgeRelic = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = forgePrecursorRelicFromShards(prev);
      if (!res) return prev;
      sfx.playPromotion();
      showToast(res.summary);
      return res.next;
    });
  };

  const handleRetire = () => {
    const rec = buildLegacyRecord(state);
    const updated = saveLegacyRecord(rec);
    setLegacyRecords(updated);
    localStorage.removeItem('starfleet_chronicle_save_v1');
    setSavedCareer(null);
    setCareerModal(null);
    setState(null);
    sfx.playPromotion();
  };

  const toggleSound = () => {
    setState((prev) => {
      if (!prev) return prev;
      const next = !prev.soundEnabled;
      sfx.enabled = next;
      return { ...prev, soundEnabled: next };
    });
  };

  // Keep ref pointing to latest handleAdvanceStardate for the optional auto-clock
  advanceMonthRef.current = handleAdvanceStardate;

  const unlockedFeatures = getUnlockedFeatures(state);
  const mobileQuickTabs: { id: MainTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Pont', icon: LayoutDashboard },
    { id: 'missions', label: 'Missions', icon: Target },
    { id: 'adventures', label: 'Galaxie', icon: Sparkles },
    { id: 'starmap', label: 'Carte', icon: Compass },
    ...(unlockedFeatures.colony
      ? [{ id: 'colony' as MainTab, label: 'Colonie', icon: Home }]
      : unlockedFeatures.shipyard
      ? [{ id: 'shipyard' as MainTab, label: 'Chantier', icon: Wrench }]
      : []),
  ];

  const explorerNode = explorerNodeId
    ? state.nodes.find((n) => n.id === explorerNodeId) || null
    : null;
  const canFoundColonyNow =
    state.officer.careerMode === 'INDEPENDENT_PIONEER' ||
    getEffectiveRankIndex(state.officer) >= 6;

  return (
    <div className="h-[100dvh] w-full command-starfield text-[#E6ECF5] flex flex-col overflow-hidden">
      {/* Clean 3-Zone Top Bar */}
      <header className="shrink-0 z-30 border-b border-[#243047] bg-[#0B0E17]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Zone 1: Menu Trigger (mobile) + Single-line Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de commandement"
              className="lg:hidden p-2 rounded-lg border border-[#243047] bg-[#121826] text-[#E6ECF5] hover:border-[#E5A93B]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              Stellar Vanguard
            </button>
          </div>

          {/* Zone 2: Inline Quiet Telemetry Readout */}
          <div className="hidden sm:flex items-center gap-3 text-xs font-mono tabular-nums text-[#94A3B8] min-w-0">
            <span className="text-[#F8FAFC] font-semibold whitespace-nowrap">
              {formatCalendarDate(state.officer)}
            </span>
            <span aria-hidden="true" className="hidden xl:inline">·</span>
            <span
              className="hidden xl:inline-flex items-center gap-1 text-[#94A3B8] whitespace-nowrap"
              title="Temps de jeu réel accumulé"
            >
              <Clock className="w-3 h-3 text-[#38BDF8]" />
              {formatRealPlayTime(state.playTimeSeconds)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#E5A93B] font-semibold whitespace-nowrap">
              {state.officer.credits.toLocaleString('fr-FR')} CR
            </span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline text-[#38BDF8] whitespace-nowrap">
              ÉN {state.officer.energy}/100
            </span>
          </div>

          {/* Zone 3: Primary Advance Action + Compact Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            {waitingCount > 0 ? (
              <button
                type="button"
                onClick={handleOpenWaitingDecision}
                className="px-3.5 py-2 rounded-lg border border-[#E5A93B] bg-[#221A0E] text-[#E5A93B] text-xs font-bold hover:bg-[#2E2312] transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Décisions ({waitingCount})
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAdvanceStardate}
                className="px-3.5 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <FastForward className="w-3.5 h-3.5 shrink-0" />
                Avancer d’un mois
              </button>
            )}
            <div className="hidden md:flex items-center gap-1.5">
              <ZimaOSOfflineButton
                currentSave={state}
                legacyRecords={legacyRecords}
                pwaUpdate={pwaUpdate}
                onRestoreLocalSave={handleRestoreCloudSave}
              />
              <GoogleDriveExportButton
                currentSave={state}
                legacyRecords={legacyRecords}
                onRestoreCloudSave={handleRestoreCloudSave}
              />
              <PWAInstallButton pwaUpdate={pwaUpdate} />
            </div>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={state.soundEnabled ? 'Couper les effets sonores' : 'Activer les effets sonores'}
              className="p-2 rounded-lg border border-[#243047] bg-[#121826] text-[#CBD5E1] hover:border-[#E5A93B] transition-colors shrink-0"
            >
              {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>
      <OfflineIndicator />
      <UpdateReadyBanner pwaUpdate={pwaUpdate} />

      {/* Mobile Slide-Over Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[300px] max-w-[85vw] h-full bg-[#0B0E17] border-r border-[#243047] p-4 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#243047]">
              <span className="font-display text-base font-bold text-[#F8FAFC]">Menu de commandement</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="p-1.5 rounded-lg border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <OfficerSidebar
              state={state}
              activeTab={activeTab}
              onOpenSkills={() => {
                setMobileMenuOpen(false);
                setCareerModal('skills');
              }}
              onOpenPromotion={() => {
                setMobileMenuOpen(false);
                setCareerModal('promotion');
              }}
              onOpenCareer={() => {
                setMobileMenuOpen(false);
                setCareerModal('career');
              }}
              onNavigate={handleNavigate}
            />
            <div className="pt-2 border-t border-[#243047] flex flex-wrap gap-2">
              <ZimaOSOfflineButton
                currentSave={state}
                legacyRecords={legacyRecords}
                pwaUpdate={pwaUpdate}
                onRestoreLocalSave={handleRestoreCloudSave}
              />
              <GoogleDriveExportButton
                currentSave={state}
                legacyRecords={legacyRecords}
                onRestoreCloudSave={handleRestoreCloudSave}
              />
              <PWAInstallButton pwaUpdate={pwaUpdate} />
            </div>
          </div>
        </div>
      )}

      {/* Scrollable Main Command Deck Workspace */}
      <div ref={mainRef} className="flex-1 overflow-y-auto overscroll-contain">
        <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 pb-8 flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Persistent Left Menu System */}
          <div className="hidden lg:block sticky top-5">
            <OfficerSidebar
              state={state}
              activeTab={activeTab}
              onOpenSkills={() => setCareerModal('skills')}
              onOpenPromotion={() => setCareerModal('promotion')}
              onOpenCareer={() => setCareerModal('career')}
              onNavigate={handleNavigate}
            />
          </div>

          <div className="flex-1 min-w-0 w-full">
            <CrisisBanner
              state={state}
              onRespondCrisis={handleRespondCrisis}
              onLaunchCrisisBoss={handleLaunchCrisisBoss}
            />

            {activeTab === 'dashboard' && (
              <DashboardView
                state={state}
                clockSpeed={clockSpeed}
                clockAutoPaused={clockAutoPaused}
                onSetClockSpeed={setClockSpeed}
                onAdvanceMonth={handleAdvanceStardate}
                onClaimAllRewards={handleClaimAllRewards}
                onOpenAllCrates={handleOpenAllCrates}
                onClaimSeasonTier={handleClaimSeasonTier}
                onClaimMonthlyChallenge={handleClaimMonthlyChallenge}
                onQuickAction={handleQuickAction}
                onNavigate={handleNavigate}
                onOpenWaitingDecision={handleOpenWaitingDecision}
                onOpenSkills={() => setCareerModal('skills')}
                onOpenPromotion={() => setCareerModal('promotion')}
                onStartPromotionCeremony={handleStartPromotionCeremony}
                onClaimMonthlySupply={handleClaimMonthlySupply}
                onActivateOverdrive={handleActivateOverdrive}
                onHarvestAllRipe={handleHarvestAllRipe}
                onRepairShip={handleRepairShip}
                onOpenCrate={handleOpenCrate}
                onActivateDecree={handleActivateDecree}
              />
            )}

            {activeTab === 'missions' && (
              <MissionsView
                state={state}
                onExecuteMission={handleExecuteMission}
                onPlayMissionMiniGame={handlePlayMissionMiniGame}
                onLaunchSpaceCombatMission={handleLaunchSpaceCombatMission}
                onExecuteOperationChainStep={handleExecuteOperationChainStep}
                onResolveDoubleOrNothing={handleResolveDoubleOrNothing}
                onDismissDoubleOrNothing={handleDismissDoubleOrNothing}
                onRefreshMissions={handleRefreshMissions}
                onActivateOverdrive={handleActivateOverdrive}
                onDispatchCrewMission={handleDispatchMission}
              />
            )}

            {activeTab === 'adventures' && (
              <AdventuresView
                state={state}
                onStartSpaceDungeon={handleStartSpaceDungeon}
                onResumeSpaceDungeon={() => setDungeonOpen(true)}
                onAdoptDoctrine={handleAdoptDoctrine}
                onActivateDecree={handleActivateDecree}
                onConfrontNemesis={handleConfrontNemesis}
                onCampaignChoice={handleCampaignChoice}
                onLaunchPracticeMiniGame={handleLaunchPracticeMiniGame}
              />
            )}

            {activeTab === 'starmap' && (
              <StarMapView
                state={state}
                onSelectQuadrant={(q) => setState((prev) => (prev ? { ...prev, currentQuadrant: q } : prev))}
                onScanNode={handleScanNode}
                onEngageNode={handleEngageNode}
                onClaimPlanet={handleClaimPlanet}
                onOpenPlanetExplorer={(node) => {
                  setExplorerNodeId(node.id);
                  sfx.playScan();
                }}
                onOpenFoundColony={(node) => {
                  setFoundingNode(node);
                  sfx.playTick();
                }}
                onRegenerateSector={handleRegenerateSector}
                onClaimEphemeralEvent={handleClaimEphemeralEvent}
                onClaimSecondaryColony={handleClaimSecondaryColony}
                onTradeResource={handleTradeResource}
                onTradeStock={handleTradeStock}
                onTransferFleetShip={handleTransferFleetShip}
                onLeaveStarfleet={handleLeaveStarfleet}
                onSendEnvoy={handleSendEnvoy}
                onGiftTribute={handleGiftTribute}
                onSignTreaty={handleSignTreaty}
              />
            )}

            {activeTab === 'colony' && unlockedFeatures.colony && (
              <ColonyView
                state={state}
                onNavigate={handleNavigate}
                onLeaveStarfleet={handleLeaveStarfleet}
                onPlantCrop={handlePlantCrop}
                onHarvestPlot={handleHarvestPlot}
                onUpgradePlot={handleUpgradePlot}
                onBuildColonyStructure={handleBuildColonyStructure}
                onInviteColonist={handleInviteColonist}
                onHostFestival={handleHostFestival}
                onAppointChief={handleAppointChief}
                onSetDirective={handleSetDirective}
                onToggleDelegation={handleToggleDelegation}
                onSetTreasurySplit={handleSetTreasurySplit}
                onTransferTreasury={handleTransferTreasury}
                onBuildStarbase={handleBuildStarbase}
                onUpgradeStarbaseModule={handleUpgradeStarbaseModule}
                onSetStarbasePolicies={handleSetStarbasePolicies}
                onHomeRepairShip={handleHomeRepairShip}
                onUpgradeSecondaryColony={handleUpgradeSecondaryColony}
                onToggleSecondaryCargoRoute={handleToggleSecondaryCargoRoute}
                onBefriendPerson={handleBefriendPerson}
                onRunPlanetarySurvey={handleRunPlanetarySurvey}
                onToggleExportItem={handleToggleExportItem}
                onAdjustExportReserve={handleAdjustExportReserve}
                onToggleCropAutoExport={handleToggleCropAutoExport}
                onSetAllExportItems={handleSetAllExportItems}
                onUpgradeColonyPerk={handleUpgradeColonyPerk}
                onBuildInDistrict={handleBuildInDistrict}
                onAdvanceTerraforming={handleAdvanceTerraforming}
                onResolveColonyRequest={handleResolveColonyRequest}
                onCompleteStarbaseContract={handleCompleteStarbaseContract}
                onRunOrbitalRefinery={handleRunOrbitalRefinery}
                onInvestMegaproject={handleInvestMegaproject}
              />
            )}

            {activeTab === 'shipyard' && unlockedFeatures.shipyard && (
              <ShipyardView
                state={state}
                onAcquireShip={handleAcquireShip}
                onUpgradeModule={handleUpgradeModule}
                onRepairShip={handleRepairShip}
                onToggleArtifact={handleToggleArtifact}
                onCommissionEscort={handleCommissionEscort}
                onResearchTech={handleResearchTech}
                onBuyBlackMarketGear={handleBuyBlackMarketGear}
                onBuyAuctionRelic={handleBuyAuctionRelic}
                onRunSmuggling={handleRunSmuggling}
              />
            )}

            {activeTab === 'crew' && unlockedFeatures.crew && (
              <CrewView
                state={state}
                onRecruitCrew={handleRecruitCrew}
                onCrewInteraction={handleCrewInteraction}
                onChooseCrewSpec={handleChooseCrewSpec}
                onInteractBond={handleInteractBond}
                onBefriendPerson={handleBefriendPerson}
                onContinueAsHeir={handleContinueAsHeir}
                onDispatchMission={handleDispatchMission}
                onNavigate={handleNavigate}
              />
            )}

            {activeTab === 'arcade' && unlockedFeatures.arcade && (
              <AddictiveHubView
                state={state}
                lastCrateDrop={lastCrateDrop}
                lastDaboResult={lastDaboResult}
                onStartDive={handleStartDive}
                onBreachCell={handleBreachCell}
                onUseScanner={handleUseScanner}
                onCashOutDive={handleCashOutDive}
                onClearDive={handleClearDive}
                onSpinDabo={handleSpinDabo}
                onResolveVoid21={handleResolveVoid21}
                onClaimBounty={handleClaimBounty}
                onOpenCrate={handleOpenCrate}
                onForgeRelic={handleForgeRelic}
              />
            )}

            {activeTab === 'log' && (
              <CareerLogView state={state} onNavigate={handleNavigate} />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Compact Bottom Quick Dock (hidden on desktop where left menu lives) */}
      <footer className="lg:hidden shrink-0 z-40 border-t border-[#243047] bg-[#0B0E17]">
        <nav
          aria-label="Navigation rapide mobile"
          className="grid"
          style={{ gridTemplateColumns: `repeat(${mobileQuickTabs.length + 1}, minmax(0, 1fr))` }}
        >
          {mobileQuickTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`py-2 px-1 flex flex-col items-center justify-center gap-1 border-t-2 transition-colors ${
                  active
                    ? 'border-[#E5A93B] bg-[#121826] text-[#E5A93B]'
                    : 'border-transparent text-[#94A3B8]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px] font-semibold leading-none truncate">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="py-2 px-1 flex flex-col items-center justify-center gap-1 border-t-2 border-transparent text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <Menu className="w-4 h-4" />
            <span className="text-[11px] font-semibold leading-none">Menu</span>
          </button>
        </nav>
      </footer>

      {/* Floating Reward Toast Stack */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Turn-Based Tactical Bridge Space Combat Modal */}
      <TacticalCombatModal
        state={state}
        onSetPowerMode={handleSetBattlePower}
        onBattleAction={handleBattleAction}
        onUseCrewAbility={handleUseCrewBattleAbility}
        onCloseBattle={handleCloseBattle}
      />

      {/* Living Planet Explorer (NMS-style Atlas Visor) */}
      {explorerNode && (
        <PlanetExplorerModal
          node={explorerNode}
          officerEnergy={state.officer.energy}
          canFoundColony={canFoundColonyNow}
          hasColonyAlready={Boolean(state.colony)}
          onScanDiscovery={handleScanPlanetDiscovery}
          onRename={handleRenamePlanetOrDiscovery}
          onOpenFoundColony={(node) => {
            setExplorerNodeId(null);
            setFoundingNode(node);
          }}
          onClose={() => setExplorerNodeId(null)}
        />
      )}

      {/* 3-Step Deep Colony Founding Modal */}
      {foundingNode && (
        <ColonyFoundingModal
          node={foundingNode}
          credits={state.officer.credits}
          duranium={state.resources.duranium}
          isFreePioneer={state.officer.careerMode === 'INDEPENDENT_PIONEER'}
          onConfirm={handleFoundColonyDeep}
          onClose={() => setFoundingNode(null)}
        />
      )}

      {/* BitLife Narrative Event & Outcome Modal */}
      <EventModal
        event={state.activeEvent}
        outcome={state.lastOutcome}
        pendingCount={state.pendingDecisions.length}
        credits={state.officer.credits}
        onSelectChoice={handleSelectChoice}
        onContinueOutcome={handleContinueOutcome}
        onDeferEvent={handleDeferEvent}
      />

      {/* 3-Step Promotion Ceremony & Gift Selection Modal */}
      <PromotionCeremonyModal
        ceremony={state.promotionCeremony || null}
        officerName={state.officer.name}
        onChooseBonusAndFinish={handleCompletePromotionCeremony}
      />

      {/* Space Dungeon 5x5 Explorer Modal */}
      <SpaceDungeonModal
        dungeon={state.variety?.activeDungeon || null}
        open={dungeonOpen}
        onMove={handleMoveDungeon}
        onDescendDepth={handleDescendDungeon}
        onResolveRoomChoice={handleResolveDungeonChoice}
        onExtract={handleExtractDungeon}
        onClose={() => setDungeonOpen(false)}
      />

      {/* Interactive Tactical Mini-Game Modal */}
      {activeMiniGame && (
        <MiniGameModal
          kind={activeMiniGame.kind}
          title={activeMiniGame.title}
          subtitle={activeMiniGame.subtitle}
          difficulty={activeMiniGame.difficulty}
          onComplete={handleCompleteMiniGame}
          onCancel={() => setActiveMiniGame(null)}
        />
      )}

      {/* Skills, 1-100 Officer/Colony Perks, Promotion Board & Legacy Modal */}
      <CareerModal
        mode={careerModal}
        state={state}
        legacyRecords={legacyRecords}
        onClose={() => setCareerModal(null)}
        onSpendSkill={handleSpendSkill}
        onUpgradeOfficerPerk={handleUpgradeOfficerPerk}
        onUpgradeColonyPerk={handleUpgradeColonyPerk}
        onPromote={handleStartPromotionCeremony}
        onLeaveStarfleet={handleLeaveStarfleet}
        onRejoinStarfleet={handleRejoinStarfleet}
        onRetire={handleRetire}
        onStartFresh={() => {
          setCareerModal(null);
          setState(null);
        }}
      />
    </div>
  );
}
