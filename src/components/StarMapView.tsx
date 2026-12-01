import { useEffect, useState } from 'react';
import {
  BarChart3,
  Compass,
  Crosshair,
  Eye,
  Flag,
  Fuel,
  Gift,
  Handshake,
  Lock,
  LogOut,
  Navigation,
  Pickaxe,
  Radar,
  RefreshCw,
  Rocket,
  Scale,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ASSETS,
  BIOME_LABELS,
  QUADRANTS,
  RANKS,
  RESOURCE_LIST,
  SECONDARY_COLONY_SPECS,
} from '../game/data';
import { getCargoCapacity, getCargoUsed } from '../game/engine';
import { getMegaprojectBonuses, hydrateLivingPlanet } from '../game/livingGalaxySystems';
import { getEffectiveRankIndex } from '../game/varietySystems';
import {
  FactionId,
  GameState,
  QuadrantId,
  ResourceId,
  SecondaryColonySpec,
  StarNode,
} from '../game/types';
import { ResilientImage } from './ResilientImage';
import { StockExchangePanel } from './StockExchangePanel';

interface StarMapViewProps {
  state: GameState;
  onSelectQuadrant: (q: QuadrantId) => void;
  onScanNode: (nodeId: string) => void;
  onEngageNode: (node: StarNode) => void;
  onClaimPlanet: (node: StarNode, colonyName: string) => void;
  onOpenPlanetExplorer: (node: StarNode) => void;
  onOpenFoundColony: (node: StarNode) => void;
  onRegenerateSector: (q: QuadrantId) => void;
  onClaimEphemeralEvent: (nodeId: string) => void;
  onClaimSecondaryColony: (node: StarNode, name: string, spec: SecondaryColonySpec) => void;
  onTradeResource: (resId: ResourceId, action: 'buy' | 'sell', qty: number) => void;
  onTradeStock: (companyId: string, action: 'buy' | 'sell', qty: number) => void;
  onTransferFleetShip: (vesselId: string) => void;
  onLeaveStarfleet: () => void;
  onSendEnvoy: (factionId: FactionId) => void;
  onGiftTribute: (factionId: FactionId, resId: ResourceId) => void;
  onSignTreaty: (factionId: FactionId, treaty: 'trade_pact' | 'alliance') => void;
}

const NODE_COLORS: Record<StarNode['type'], string> = {
  starbase: '#38BDF8',
  planet: '#34D399',
  mining: '#E5A93B',
  hostile: '#F87171',
  anomaly: '#A78BFA',
  boss: '#FB7185',
};

const NODE_TYPE_LABELS: Record<StarNode['type'], string> = {
  starbase: 'Base spatiale marchande',
  planet: 'Planète habitable',
  mining: 'Champ de ressources spatiales',
  hostile: 'Patrouille hostile',
  anomaly: 'Anomalie spatiale',
  boss: 'Cuirassé Boss',
};

const SOURCE_FR: Record<'Ground' | 'Space', string> = {
  Ground: 'Surface',
  Space: 'Spatial',
};

export function StarMapView({
  state,
  onSelectQuadrant,
  onScanNode,
  onEngageNode,
  onOpenPlanetExplorer,
  onOpenFoundColony,
  onRegenerateSector,
  onClaimEphemeralEvent,
  onClaimSecondaryColony,
  onTradeResource,
  onTradeStock,
  onTransferFleetShip,
  onLeaveStarfleet,
  onSendEnvoy,
  onGiftTribute,
  onSignTreaty,
}: StarMapViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>(state.currentNodeId);
  const [outpostNameInput, setOutpostNameInput] = useState('');
  const [outpostSpec, setOutpostSpec] = useState<SecondaryColonySpec>('agri_world');
  const [tributeRes, setTributeRes] = useState<ResourceId>('duranium');
  const [tradeQty, setTradeQty] = useState<1 | 5 | 99>(1);
  const [viewMode, setViewMode] = useState<'chart' | 'fleet' | 'factions' | 'stocks' | 'market'>('chart');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);

  const effRank = getEffectiveRankIndex(state.officer);
  const canColonizeNow = state.officer.careerMode === 'INDEPENDENT_PIONEER' || effRank >= 6;
  const hasTranswarpGate = getMegaprojectBonuses(state.colony?.starbase).hasTranswarpGate;

  // Garde l’inspecteur synchronisé lors des déplacements ou transferts
  useEffect(() => {
    setSelectedNodeId(state.currentNodeId);
  }, [state.currentNodeId]);

  const quadrantNodes = state.nodes.filter((n) => n.quadrantId === state.currentQuadrant);
  const selectedNode =
    quadrantNodes.find((n) => n.id === selectedNodeId) ||
    quadrantNodes[0] ||
    state.nodes[0];

  const activeQuadrantDef = QUADRANTS.find((q) => q.id === state.currentQuadrant)!;
  const warpTier = state.ship ? state.ship.modules.warp : 1;
  const hasWarpPerk = state.officer.perks.includes('warp_whisperer');
  const cargoUsed = getCargoUsed(state.resources);
  const cargoCap = getCargoCapacity(state);

  const assignedVessel = state.officer.assignedFleetShipId
    ? state.fleetVessels.find((v) => v.id === state.officer.assignedFleetShipId)
    : null;

  const vesselsInQuadrant = state.fleetVessels.filter((v) => v.currentQuadrant === state.currentQuadrant);
  const vesselsAtSelectedNode = selectedNode
    ? state.fleetVessels.filter((v) => v.currentNodeId === selectedNode.id)
    : [];

  const hasTranswarp = (state.researchedTechs || []).includes('transwarp_coils');
  const effectiveFuelCost = (node: StarNode) => {
    if (!state.ship) return 0; // Transport par navette ou vaisseau hôte
    return Math.max(1, node.fuelCost - (hasWarpPerk ? 1 : 0) - (hasTranswarp ? 1 : 0));
  };

  const scanEnergyCost = hasWarpPerk ? 10 : 15;

  const handleQuadrantClick = (qId: QuadrantId) => {
    onSelectQuadrant(qId);
    const first = state.nodes.find((n) => n.quadrantId === qId);
    if (first) setSelectedNodeId(first.id);
  };

  return (
    <div className="space-y-6">
      {/* Sélecteur de quadrant & barre de modes */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-[#F8FAFC]">
              Carte stellaire galactique &amp; Flotte en patrouille
            </h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Servez à bord de n’importe quel vaisseau de la Flotte sillonnant la galaxie, sondez des mondes inexplorés ou négociez dans les bourses sectorielles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                viewMode === 'chart'
                  ? 'bg-[#182133] text-[#E5A93B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Carte stellaire
            </button>
            <button
              type="button"
              onClick={() => setViewMode('fleet')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                viewMode === 'fleet'
                  ? 'bg-[#182133] text-[#38BDF8]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              Flotte ({state.fleetVessels.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('factions')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                viewMode === 'factions'
                  ? 'bg-[#182133] text-[#34D399]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Factions ({state.factions.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('stocks')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                viewMode === 'stocks'
                  ? 'bg-[#182133] text-[#E5A93B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Bourse
            </button>
            <button
              type="button"
              onClick={() => setViewMode('market')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                viewMode === 'market'
                  ? 'bg-[#182133] text-[#E5A93B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Comptoir
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {QUADRANTS.map((q) => {
            const onAssignedShipHere = assignedVessel?.currentQuadrant === q.id;
            const lockedByRank = !onAssignedShipHere && effRank < q.minRankIndex;
            const lockedByWarp =
              !onAssignedShipHere && q.id !== 'sol_core' && (!state.ship || warpTier < q.minWarpTier);
            const locked = lockedByRank || lockedByWarp;
            const active = state.currentQuadrant === q.id;
            const fleetCount = state.fleetVessels.filter((v) => v.currentQuadrant === q.id).length;

            return (
              <button
                key={q.id}
                type="button"
                disabled={locked}
                onClick={() => handleQuadrantClick(q.id)}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  active
                    ? 'border-[#E5A93B] bg-[#182133]'
                    : locked
                    ? 'border-[#1E293B] bg-[#0D121F] opacity-50 cursor-not-allowed'
                    : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#F8FAFC] truncate">{q.name}</span>
                  {locked ? (
                    <Lock className="w-3 h-3 text-[#64748B] shrink-0" />
                  ) : fleetCount > 0 ? (
                    <span className="text-[10px] font-mono tabular-nums text-[#38BDF8] shrink-0">
                      {fleetCount} {fleetCount === 1 ? 'vaisseau' : 'vaisseaux'}
                    </span>
                  ) : null}
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-1 truncate">
                  {onAssignedShipHere
                    ? `À bord : ${assignedVessel?.name}`
                    : locked
                    ? !state.ship && q.id !== 'sol_core'
                      ? 'Transfert ou vaisseau propre'
                      : lockedByRank
                      ? `Grade : ${RANKS[q.minRankIndex].short}`
                      : `Distorsion Mk ${q.minWarpTier}`
                    : `${q.dangerLabel} · ×${q.rewardMultiplier}`}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {viewMode === 'fleet' ? (
        /* Liste des vaisseaux de la Flotte en patrouille & Transferts */
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#243047] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Vaisseaux actifs de la Flotte · Demander une mutation
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Chaque vaisseau navigue en temps réel d’un système à l’autre chaque mois. Demandez votre mutation à bord d’un bâtiment éligible pour explorer de nouveaux quadrants avec son équipage.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#38BDF8] shrink-0">
              {state.officer.careerMode === 'STARFLEET_ACTIVE'
                ? assignedVessel
                  ? `Affectation : ${assignedVessel.name}`
                  : 'Service actif · Commandement propre'
                : 'Pionnier indépendant (Réengagez-vous dans Carrière pour muter)'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.fleetVessels.map((vessel) => {
              const isAboard = state.officer.assignedFleetShipId === vessel.id;
              const rankLocked = state.officer.rankIndex < vessel.minRankIndex;
              const notActiveDuty = state.officer.careerMode !== 'STARFLEET_ACTIVE';
              const node = state.nodes.find((n) => n.id === vessel.currentNodeId);
              const quad = QUADRANTS.find((q) => q.id === vessel.currentQuadrant);
              const routeNames = vessel.routeNodeIds
                .map((id) => state.nodes.find((n) => n.id === id)?.name || id)
                .join(' → ');

              return (
                <div
                  key={vessel.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                    isAboard
                      ? 'border-[#38BDF8] bg-[#132033]'
                      : 'border-[#243047] bg-[#182133]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                          {vessel.name}
                          {isAboard && (
                            <span className="text-xs font-sans font-semibold text-[#38BDF8]">· Votre affectation</span>
                          )}
                        </h3>
                        <p className="text-xs text-[#E5A93B]">
                          {vessel.shipClass} · {vessel.captainName}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-[#94A3B8] shrink-0">
                        Min : {RANKS[vessel.minRankIndex].short}
                      </span>
                    </div>

                    <p className="text-xs text-[#CBD5E1] leading-relaxed">{vessel.missionRole}</p>

                    <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3 space-y-1 text-xs">
                      <p className="text-[#38BDF8] font-medium flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 shrink-0" />
                        Position actuelle : {node?.name || 'Espace profond'} ({quad?.name})
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">{vessel.lastActivity}</p>
                      <p className="text-[11px] text-[#64748B] truncate" title={routeNames}>
                        Itinéraire : {routeNames}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-[#34D399]">
                      {vessel.bonusText} · Équipage {vessel.crewSize}
                    </span>
                    {isAboard ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectQuadrant(vessel.currentQuadrant);
                          setSelectedNodeId(vessel.currentNodeId);
                          setViewMode('chart');
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[#38BDF8] bg-[#0F1422] text-xs font-semibold text-[#38BDF8] hover:bg-[#182840] whitespace-nowrap shrink-0"
                      >
                        Voir sur la carte
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={rankLocked || notActiveDuty}
                        onClick={() => {
                          onTransferFleetShip(vessel.id);
                          setViewMode('chart');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                      >
                        {notActiveDuty
                          ? 'Service actif requis'
                          : rankLocked
                          ? `Requiert ${RANKS[vessel.minRankIndex].short}`
                          : 'Rejoindre le bord'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : viewMode === 'factions' ? (
        /* Factions galactiques & Diplomatie */
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#243047] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Factions galactiques &amp; Traités diplomatiques
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Améliorez votre réputation auprès des grandes puissances pour débloquer des bonus de combat, du trafic orbital, des bio-échantillons mensuels et des renforts de crise.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="tribute-res-select" className="text-[#94A3B8] whitespace-nowrap">
                Tribut en cargaison (×3) :
              </label>
              <select
                id="tribute-res-select"
                value={tributeRes}
                onChange={(e) => setTributeRes(e.target.value as ResourceId)}
                className="rounded-md border border-[#243047] bg-[#0B0E17] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#E5A93B]"
              >
                {RESOURCE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({state.resources[r.id]} en soute)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.factions.map((fac) => {
              const repPct = Math.max(0, Math.min(100, Math.round(((fac.reputation + 100) / 200) * 100)));
              const treatyLabel =
                fac.treaty === 'alliance'
                  ? 'Alliance stratégique active'
                  : fac.treaty === 'trade_pact'
                  ? 'Pacte commercial actif'
                  : 'Aucun traité officiel';
              const canSignPact =
                fac.treaty === 'none' && fac.reputation >= 30 && state.officer.credits >= 600;
              const canSignAlliance =
                fac.treaty !== 'alliance' && fac.reputation >= 65 && state.officer.credits >= 1400;

              return (
                <div
                  key={fac.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3.5 ${
                    fac.treaty === 'alliance'
                      ? 'border-[#34D399]/60 bg-[#122223]'
                      : fac.treaty === 'trade_pact'
                      ? 'border-[#38BDF8]/50 bg-[#131F30]'
                      : 'border-[#243047] bg-[#182133]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                          {fac.name}
                        </h3>
                        <p className="text-xs text-[#E5A93B]">{fac.ethos}</p>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                          fac.reputation >= 65
                            ? 'text-[#34D399]'
                            : fac.reputation >= 20
                            ? 'text-[#38BDF8]'
                            : fac.reputation >= 0
                            ? 'text-[#E5A93B]'
                            : 'text-[#F87171]'
                        }`}
                      >
                        Rép {fac.reputation > 0 ? `+${fac.reputation}` : fac.reputation}
                      </span>
                    </div>

                    {/* Jauge de réputation */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={
                            fac.treaty === 'alliance'
                              ? 'font-semibold text-[#34D399]'
                              : fac.treaty === 'trade_pact'
                              ? 'font-semibold text-[#38BDF8]'
                              : 'text-[#94A3B8]'
                          }
                        >
                          {treatyLabel}
                        </span>
                        <span className="font-mono tabular-nums text-[#94A3B8]">
                          Pacte : +30 · Alliance : +65
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#0B0E17] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${repPct}%`,
                            backgroundColor:
                              fac.reputation >= 65
                                ? '#34D399'
                                : fac.reputation >= 20
                                ? '#38BDF8'
                                : '#E5A93B',
                          }}
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3 space-y-1 text-xs">
                      <p className="text-[#34D399] font-medium">Avantages du traité : {fac.perkSummary}</p>
                      <p className="text-[11px] text-[#94A3B8]">{fac.lastNote}</p>
                    </div>
                  </div>

                  {/* Actions diplomatiques */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={state.officer.credits < 350 || state.officer.energy < 15}
                      onClick={() => onSendEnvoy(fac.id)}
                      className="px-2.5 py-2 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#E5A93B] hover:border-[#E5A93B] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                    >
                      <Handshake className="w-3.5 h-3.5 shrink-0" />
                      Émissaire (350 CR · 15 EN)
                    </button>
                    <button
                      type="button"
                      disabled={state.resources[tributeRes] < 3}
                      onClick={() => onGiftTribute(fac.id, tributeRes)}
                      className="px-2.5 py-2 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      Offrir 3 unités (+16)
                    </button>

                    {fac.treaty === 'none' && (
                      <button
                        type="button"
                        disabled={!canSignPact}
                        onClick={() => onSignTreaty(fac.id, 'trade_pact')}
                        className="col-span-2 py-2 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-semibold hover:bg-[#7DD3FC] disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        {fac.reputation < 30
                          ? 'Signer un pacte commercial (Requiert +30 Rép · 600 CR)'
                          : 'Signer un pacte commercial (600 CR)'}
                      </button>
                    )}

                    {fac.treaty !== 'alliance' && (
                      <button
                        type="button"
                        disabled={!canSignAlliance}
                        onClick={() => onSignTreaty(fac.id, 'alliance')}
                        className="col-span-2 py-2 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-semibold hover:bg-[#4ADE80] disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        {fac.reputation < 65
                          ? 'Forger une alliance stratégique (Requiert +65 Rép · 1 400 CR)'
                          : 'Forger une alliance stratégique (1 400 CR)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : viewMode === 'stocks' ? (
        <StockExchangePanel state={state} onTradeStock={onTradeStock} />
      ) : viewMode === 'market' ? (
        /* Comptoir marchand dynamique */
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#243047] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Comptoir marchand · {activeQuadrantDef.name}
              </h2>
              <p className="text-xs text-[#E5A93B] mt-0.5">{state.market.shockBanner}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                Soute : <strong className="text-[#F8FAFC]">{cargoUsed}/{cargoCap}</strong>
              </span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047]">
                {([1, 5, 99] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setTradeQty(q)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors ${
                      tradeQty === q ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {q === 99 ? 'Max' : `×${q}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#243047]">
            {RESOURCE_LIST.map((res) => {
              const price = state.market.prices[res.id];
              const trend = state.market.trends[res.id];
              const owned = state.resources[res.id];
              const sellPrice = Math.max(10, Math.round(price * (state.officer.perks.includes('silver_tongue') ? 0.92 : 0.85)));
              const maxBuyable = Math.min(
                Math.max(0, cargoCap - cargoUsed),
                Math.floor(state.officer.credits / price)
              );
              const buyAmount = tradeQty === 99 ? Math.max(1, maxBuyable) : tradeQty;
              const sellAmount = tradeQty === 99 ? Math.max(1, owned) : tradeQty;

              return (
                <div
                  key={res.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F8FAFC]">{res.name}</span>
                      <span className="text-xs text-[#94A3B8]">· Ressource ({SOURCE_FR[res.source]})</span>
                      <span aria-hidden="true" className="text-[#475569]">·</span>
                      <span
                        className={`text-xs font-medium flex items-center gap-0.5 ${
                          trend === 'rising'
                            ? 'text-[#34D399]'
                            : trend === 'surplus'
                            ? 'text-[#38BDF8]'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {trend === 'rising' && <TrendingUp className="w-3.5 h-3.5" />}
                        {trend === 'surplus' && <TrendingDown className="w-3.5 h-3.5" />}
                        {trend === 'rising' ? 'Forte demande' : trend === 'surplus' ? 'Surplus bradé' : 'Stable'}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8]">{res.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right font-mono tabular-nums text-xs">
                      <p className="text-[#E6ECF5]">
                        Stock : <strong className="text-[#F8FAFC]">{owned}</strong> {res.unit}
                      </p>
                      <p className="text-[#94A3B8]">
                        Achat {price} · Vente {sellPrice} CR
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={maxBuyable < 1 || state.officer.credits < price * Math.min(buyAmount, maxBuyable)}
                      onClick={() => onTradeResource(res.id, 'buy', Math.min(buyAmount, maxBuyable))}
                      className="px-3 py-1.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Acheter {tradeQty === 99 ? maxBuyable : buyAmount}
                    </button>
                    <button
                      type="button"
                      disabled={owned < 1}
                      onClick={() => onTradeResource(res.id, 'sell', Math.min(sellAmount, owned))}
                      className="px-3 py-1.5 rounded-lg border border-[#243047] bg-[#182133] text-[#E6ECF5] text-xs font-semibold hover:border-[#34D399] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      Vendre {tradeQty === 99 ? owned : Math.min(sellAmount, owned)}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* Carte stellaire interactive + Détail du système sélectionné */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Carte SVG interactive avec zoom, déplacement, nébuleuses et phénomènes dynamiques */}
          <div className="xl:col-span-7 rounded-xl border border-[#243047] bg-[#0A101E] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[#243047] bg-[#121826] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-[#F8FAFC]">{activeQuadrantDef.name}</span>
                <span className="text-[#64748B] mx-1.5">·</span>
                <span className="text-[#38BDF8] font-medium">
                  {state.galaxySectorName || 'Secteur Origine #1'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))}
                  title="Dézoomer"
                  className="p-1.5 rounded-md bg-[#0B0E17] border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMapZoom(1);
                    setMapPan({ x: 0, y: 0 });
                  }}
                  className="px-2 py-1 rounded-md bg-[#0B0E17] border border-[#243047] font-mono tabular-nums text-[11px] text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
                >
                  {Math.round(mapZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(1.5, Number((z + 0.2).toFixed(2))))}
                  title="Zoomer"
                  className="p-1.5 rounded-md bg-[#0B0E17] border border-[#243047] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!hasTranswarpGate && (state.officer.energy < 15 || state.resources.deuterium < 2)}
                  onClick={() => onRegenerateSector(state.currentQuadrant)}
                  title="Génère de nouvelles planètes vivantes, anomalies et ressources dans ce quadrant tout en préservant vos colonies"
                  className="px-2.5 py-1.5 rounded-md bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 disabled:opacity-40 border border-[#38BDF8]/40 text-[#38BDF8] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    Nouveau secteur {hasTranswarpGate ? '(Gratuit)' : '(15 ÉN · 2 Deut.)'}
                  </span>
                </button>
              </div>
            </div>
            <div
              className="relative flex-1 min-h-[370px] select-none overflow-hidden"
              onMouseDown={(e) => setDragOrigin({ x: e.clientX - mapPan.x, y: e.clientY - mapPan.y })}
              onMouseMove={(e) => {
                if (!dragOrigin) return;
                setMapPan({
                  x: Math.max(-90, Math.min(90, e.clientX - dragOrigin.x)),
                  y: Math.max(-70, Math.min(70, e.clientY - dragOrigin.y)),
                });
              }}
              onMouseUp={() => setDragOrigin(null)}
              onMouseLeave={() => setDragOrigin(null)}
            >
              <ResilientImage
                src={ASSETS.expedition}
                alt="Arrière-plan de secteur spatial profond"
                className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                fallbackTitle={activeQuadrantDef.name}
              />
              <svg
                viewBox="0 0 100 100"
                className="relative z-10 w-full h-full min-h-[370px] cursor-grab active:cursor-grabbing"
                style={{
                  transform: `translate(${mapPan.x}px, ${mapPan.y}px) scale(${mapZoom})`,
                  transition: dragOrigin ? 'none' : 'transform 180ms ease-out',
                }}
              >
                <defs>
                  <radialGradient id="nebulaA" cx="25%" cy="28%" r="48%">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#0A101E" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="nebulaB" cx="76%" cy="70%" r="46%">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#0A101E" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="nebulaC" cx="62%" cy="24%" r="36%">
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#0A101E" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Nébuleuses profondes et champ d'étoiles */}
                <rect x="0" y="0" width="100" height="100" fill="url(#nebulaA)" />
                <rect x="0" y="0" width="100" height="100" fill="url(#nebulaB)" />
                <rect x="0" y="0" width="100" height="100" fill="url(#nebulaC)" />
                {[
                  [8, 12], [19, 82], [35, 16], [42, 88], [62, 14], [79, 22], [91, 44], [85, 84], [12, 54], [52, 46],
                ].map(([sx, sy], i) => (
                  <circle key={i} cx={sx} cy={sy} r={i % 3 === 0 ? 0.45 : 0.28} fill="#CBD5E1" opacity="0.55" />
                ))}

                {/* Anneaux de coordonnées */}
                <circle cx="50" cy="50" r="39" fill="none" stroke="#243047" strokeWidth="0.3" strokeDasharray="1.5 1.5" />
                <circle cx="50" cy="50" r="22" fill="none" stroke="#243047" strokeWidth="0.25" />

                {/* Couloirs de distorsion */}
                {quadrantNodes.map((n, i) => {
                  const next = quadrantNodes[i + 1];
                  if (!next) return null;
                  return (
                    <line
                      key={`${n.id}-${next.id}`}
                      x1={n.x}
                      y1={n.y}
                      x2={next.x}
                      y2={next.y}
                      stroke="#3B5278"
                      strokeWidth="0.45"
                      strokeDasharray={n.fogState === 'uncharted' || next.fogState === 'uncharted' ? '1.4 1.4' : '2.2 1.2'}
                    />
                  );
                })}

                {/* Nœuds stellaires cliquables */}
                {quadrantNodes.map((node) => {
                  const isSelected = selectedNode?.id === node.id;
                  const isPlayerHere = state.currentNodeId === node.id;
                  const isFog = node.fogState === 'uncharted';
                  const living = node.planet ? hydrateLivingPlanet(node) : null;
                  const color = isFog ? '#64748B' : living ? living.primaryColor : NODE_COLORS[node.type];
                  const isClaimed = Boolean(node.planet?.claimed);
                  const shipsHere = vesselsInQuadrant.filter((v) => v.currentNodeId === node.id);
                  const hasEphemeral = Boolean(node.ephemeralEvent);

                  return (
                    <g
                      key={node.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(node.id);
                      }}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedNodeId(node.id);
                      }}
                    >
                      {isPlayerHere && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="7.1"
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="0.55"
                          strokeDasharray="1.8 1.2"
                        />
                      )}
                      {isSelected && (
                        <circle cx={node.x} cy={node.y} r="5.6" fill="none" stroke="#E5A93B" strokeWidth="0.7" />
                      )}
                      {isClaimed && (
                        <circle cx={node.x} cy={node.y} r="4.4" fill="none" stroke="#34D399" strokeWidth="0.6" />
                      )}
                      {living?.hasRings && !isFog && (
                        <ellipse
                          cx={node.x}
                          cy={node.y}
                          rx="4.6"
                          ry="1.3"
                          fill="none"
                          stroke={living.atmosphereColor}
                          strokeWidth="0.45"
                          opacity="0.75"
                          transform={`rotate(-18 ${node.x} ${node.y})`}
                        />
                      )}
                      <circle cx={node.x} cy={node.y} r="3.2" fill="#0B0E17" stroke={color} strokeWidth="0.95" />
                      <circle cx={node.x} cy={node.y} r="1.7" fill={color} />

                      {/* Phénomène dynamique mensuel */}
                      {hasEphemeral && (
                        <g>
                          <circle cx={node.x - 4.2} cy={node.y - 3.8} r="1.8" fill="#E5A93B" stroke="#0B0E17" strokeWidth="0.35" />
                          <text
                            x={node.x - 4.2}
                            y={node.y - 3.0}
                            textAnchor="middle"
                            fill="#0B0E17"
                            fontSize="2.2"
                            fontWeight="800"
                          >
                            !
                          </text>
                        </g>
                      )}

                      {/* Marqueurs des vaisseaux en patrouille */}
                      {shipsHere.map((vessel, sIdx) => {
                        const isMine = vessel.id === state.officer.assignedFleetShipId;
                        const vx = node.x + 5.2 + sIdx * 3.5;
                        const vy = node.y - 4.5;
                        return (
                          <g key={vessel.id}>
                            <polygon
                              points={`${vx},${vy - 2.1} ${vx + 2.1},${vy} ${vx},${vy + 2.1} ${vx - 2.1},${vy}`}
                              fill={isMine ? '#E5A93B' : '#38BDF8'}
                              stroke="#0B0E17"
                              strokeWidth="0.4"
                            />
                            <text
                              x={vx}
                              y={vy - 3.1}
                              textAnchor="middle"
                              fill={isMine ? '#E5A93B' : '#7DD3FC'}
                              fontSize="2.3"
                              fontWeight="600"
                            >
                              {vessel.name.replace('USS ', '')}
                            </text>
                          </g>
                        );
                      })}

                      <text
                        x={node.x}
                        y={node.y + 7.4}
                        textAnchor="middle"
                        fill={isSelected ? '#F8FAFC' : '#CBD5E1'}
                        fontSize="2.9"
                        fontWeight={isSelected ? '700' : '500'}
                      >
                        {isFog ? 'Signal inexploré' : living?.customName || node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="px-4 py-2.5 border-t border-[#243047] bg-[#121826] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                <span className="text-[#38BDF8]">◆ Vaisseau</span>
                <span className="text-[#34D399]">● Planète vivante</span>
                <span className="text-[#E5A93B]">● Minier / ! Phénomène</span>
                <span className="text-[#F87171]">● Hostile / Boss</span>
              </div>
              <span className="font-mono tabular-nums text-[#CBD5E1]">
                Atlas : {state.atlasPlanetsCataloged || 0} monde(s) 100 %
              </span>
            </div>
          </div>

          {/* Inspecteur du système sélectionné */}
          <div className="xl:col-span-5 rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-5">
            {selectedNode && (
              <>
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#E5A93B]">
                      {selectedNode.fogState === 'uncharted'
                        ? 'Brouillard capteurs · Balayage requis'
                        : `${NODE_TYPE_LABELS[selectedNode.type]} · Danger ${selectedNode.danger}/5`}
                      {state.currentNodeId === selectedNode.id ? ' · Position actuelle' : ''}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                      {selectedNode.fogState === 'uncharted' ? 'Système inexploré' : selectedNode.name}
                    </h2>
                    <p className="text-sm text-[#CBD5E1] leading-relaxed">
                      {selectedNode.fogState === 'uncharted'
                        ? 'La télémétrie longue portée détecte une signature nette dans le brouillard des capteurs. Lancez un balayage actif pour cartographier les coordonnées et débloquer la navigation.'
                        : selectedNode.description}
                    </p>
                  </div>

                  {/* Vaisseaux en orbite ici */}
                  {vesselsAtSelectedNode.length > 0 && (
                    <div className="rounded-lg border border-[#38BDF8]/40 bg-[#0F1B2B] p-3.5 space-y-2">
                      <p className="text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5">
                        <Rocket className="w-3.5 h-3.5" />
                        Vaisseaux de la Flotte en orbite
                      </p>
                      {vesselsAtSelectedNode.map((v) => {
                        const isAboard = state.officer.assignedFleetShipId === v.id;
                        const rankLocked = state.officer.rankIndex < v.minRankIndex;
                        const canTransfer =
                          !isAboard && !rankLocked && state.officer.careerMode === 'STARFLEET_ACTIVE';
                        return (
                          <div key={v.id} className="flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold text-[#F8FAFC] truncate">
                                {v.name} <span className="font-normal text-[#94A3B8]">· {v.captainName}</span>
                              </p>
                              <p className="text-[11px] text-[#94A3B8] truncate">{v.lastActivity}</p>
                            </div>
                            {isAboard ? (
                              <span className="text-[11px] font-semibold text-[#E5A93B] shrink-0">À bord</span>
                            ) : canTransfer ? (
                              <button
                                type="button"
                                onClick={() => onTransferFleetShip(v.id)}
                                className="px-2.5 py-1 rounded-md bg-[#38BDF8] text-[#0B0E17] text-[11px] font-semibold hover:bg-[#7DD3FC] shrink-0"
                              >
                                Rejoindre
                              </button>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Détails de relevé planétaire */}
                  {selectedNode.fogState !== 'uncharted' && selectedNode.planet && (
                    <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#34D399]">
                          {BIOME_LABELS[selectedNode.planet.biome].name}
                        </span>
                        <span className="text-[#94A3B8]">{selectedNode.planet.atmosphere}</span>
                      </div>
                      <p className="text-xs text-[#94A3B8]">
                        {BIOME_LABELS[selectedNode.planet.biome].highlight}
                      </p>
                      <div className="grid grid-cols-2 gap-3 pt-1 font-mono tabular-nums text-xs">
                        <div>
                          <span className="text-[#94A3B8]">Fertilité des sols : </span>
                          <strong className="text-[#34D399]">{selectedNode.planet.fertility}%</strong>
                        </div>
                        <div>
                          <span className="text-[#94A3B8]">Densité minérale : </span>
                          <strong className="text-[#E5A93B]">{selectedNode.planet.minerals}%</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Coûts de mission */}
                  <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5 flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-[#94A3B8] flex items-center gap-1.5">
                      <Fuel className="w-3.5 h-3.5 text-[#38BDF8]" />
                      Carburant distorsion : <strong className="text-[#F8FAFC]">{effectiveFuelCost(selectedNode)} kL</strong>
                    </span>
                    <span className="text-[#94A3B8]">
                      Énergie : <strong className="text-[#E5A93B]">{selectedNode.fogState === 'uncharted' ? scanEnergyCost : 25} EN</strong>
                    </span>
                  </div>
                </div>

                {/* Boutons d’action */}
                <div className="space-y-3 pt-2 border-t border-[#243047]">
                  {selectedNode.fogState === 'uncharted' ? (
                    <button
                      type="button"
                      disabled={state.officer.energy < scanEnergyCost}
                      onClick={() => onScanNode(selectedNode.id)}
                      className="w-full py-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Radar className="w-4 h-4" />
                      Balayer le brouillard (-{scanEnergyCost} Énergie)
                    </button>
                  ) : selectedNode.type === 'starbase' ? (
                    <button
                      type="button"
                      onClick={() => setViewMode('market')}
                      className="w-full py-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-semibold hover:bg-[#F0BA52] flex items-center justify-center gap-2"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      S’amarrer &amp; ouvrir le comptoir marchand
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        selectedNode.cooldownTurns > 0 ||
                        state.officer.energy < 25 ||
                        state.resources.deuterium < effectiveFuelCost(selectedNode)
                      }
                      onClick={() => onEngageNode(selectedNode)}
                      className="w-full py-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {selectedNode.type === 'hostile' || selectedNode.type === 'boss' ? (
                        <Crosshair className="w-4 h-4" />
                      ) : selectedNode.type === 'mining' ? (
                        <Pickaxe className="w-4 h-4" />
                      ) : selectedNode.type === 'anomaly' ? (
                        <Sparkles className="w-4 h-4" />
                      ) : (
                        <Compass className="w-4 h-4" />
                      )}
                      {selectedNode.cooldownTurns > 0
                        ? `Secteur en recharge (${selectedNode.cooldownTurns} mois)`
                        : selectedNode.type === 'hostile' || selectedNode.type === 'boss'
                        ? 'Sauter & engager le combat spatial'
                        : selectedNode.type === 'mining'
                        ? 'Sauter & récolter les ressources spatiales'
                        : selectedNode.type === 'anomaly'
                        ? 'Sauter & lancer l’expédition'
                        : 'Téléportation pour mission au sol'}
                    </button>
                  )}

                  {/* Phénomène dynamique mensuel sur ce nœud */}
                  {selectedNode.ephemeralEvent && (
                    <div className="rounded-lg border border-[#E5A93B]/60 bg-[#1B1710] p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#E5A93B] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          {selectedNode.ephemeralEvent.label}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-[#CBD5E1]">
                          Expire dans {selectedNode.ephemeralEvent.expiresInMonths} mois
                        </span>
                      </div>
                      <p className="text-xs text-[#CBD5E1]">{selectedNode.ephemeralEvent.rewardHint}</p>
                      <button
                        type="button"
                        disabled={state.officer.energy < 10}
                        onClick={() => onClaimEphemeralEvent(selectedNode.id)}
                        className="w-full min-h-[40px] py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-40 cursor-pointer"
                      >
                        Intercepter le phénomène (-10 Énergie)
                      </button>
                    </div>
                  )}

                  {/* Planète vivante façon No Man's Sky : Visière d'analyse au sol */}
                  {selectedNode.fogState !== 'uncharted' && selectedNode.planet && (
                    <button
                      type="button"
                      onClick={() => onOpenPlanetExplorer(selectedNode)}
                      className="w-full min-h-[44px] py-2.5 rounded-lg border border-[#38BDF8]/60 bg-[#0F1E2E] text-[#38BDF8] hover:bg-[#162C42] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      {(() => {
                        const lv = hydrateLivingPlanet(selectedNode);
                        const done = lv ? lv.discoveries.filter((d) => d.scanned).length : 0;
                        const tot = lv ? lv.discoveries.length : 5;
                        return `Explorer la surface (Visière Atlas · ${done}/${tot} scannés)`;
                      })()}
                    </button>
                  )}

                  {/* Revendiquer une planète pour fonder une colonie (Pionnier OU Starfleet Capitaine+) */}
                  {selectedNode.fogState !== 'uncharted' &&
                    selectedNode.planet &&
                    !selectedNode.planet.claimed &&
                    !state.colony &&
                    (!canColonizeNow ? (
                      <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5 space-y-2.5">
                        <p className="text-xs font-semibold text-[#E5A93B] flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          Colonisation accessible dès Capitaine ou en Carrière Libre
                        </p>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">
                          Atteignez le grade de Capitaine dans Starfleet, ou passez en Capitaine Libre pour fonder immédiatement votre colonie sur {selectedNode.name}.
                        </p>
                        <button
                          type="button"
                          onClick={onLeaveStarfleet}
                          className="w-full min-h-[40px] py-2 rounded-md border border-[#34D399] bg-[#122624] text-[#34D399] text-xs font-semibold hover:bg-[#19332F] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Passer en Capitaine Libre &amp; débloquer la colonisation
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenFoundColony(selectedNode)}
                        className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-bold hover:bg-[#4ADE80] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" />
                        Fonder une colonie (Site, Charte &amp; Impact Bourse)
                      </button>
                    ))}

                  {/* Fonder un avant-poste frontalier (Colonies secondaires #2 et #3) */}
                  {selectedNode.fogState !== 'uncharted' &&
                    selectedNode.planet &&
                    !selectedNode.planet.claimed &&
                    Boolean(state.colony) &&
                    state.secondaryColonies.length < 2 &&
                    canColonizeNow && (
                      <div className="rounded-lg border border-[#38BDF8]/50 bg-[#0F1B2B] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5">
                            <Flag className="w-3.5 h-3.5" />
                            Fonder un avant-poste frontalier ({state.secondaryColonies.length + 1}/2)
                          </p>
                          <span className="text-[11px] font-mono text-[#94A3B8]">Liaison cargo auto</span>
                        </div>
                        <input
                          type="text"
                          maxLength={28}
                          value={outpostNameInput}
                          onChange={(e) => setOutpostNameInput(e.target.value)}
                          placeholder={`Avant-poste ${selectedNode.name}`}
                          className="w-full rounded-md border border-[#243047] bg-[#0B0E17] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          {(Object.keys(SECONDARY_COLONY_SPECS) as SecondaryColonySpec[]).map((specKey) => {
                            const specDef = SECONDARY_COLONY_SPECS[specKey];
                            return (
                              <button
                                key={specKey}
                                type="button"
                                onClick={() => setOutpostSpec(specKey)}
                                className={`p-2 rounded-md border text-left transition-colors ${
                                  outpostSpec === specKey
                                    ? 'border-[#38BDF8] bg-[#182840] text-[#F8FAFC]'
                                    : 'border-[#243047] bg-[#0B0E17] text-[#94A3B8]'
                                }`}
                              >
                                <p className="text-[11px] font-semibold truncate">{specDef.label}</p>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-[#94A3B8]">
                          {SECONDARY_COLONY_SPECS[outpostSpec].baseOutputText}
                        </p>
                        <button
                          type="button"
                          disabled={state.officer.credits < 1600 || state.resources.duranium < 6}
                          onClick={() => {
                            onClaimSecondaryColony(selectedNode, outpostNameInput, outpostSpec);
                            setOutpostNameInput('');
                          }}
                          className="w-full py-2 rounded-md bg-[#38BDF8] text-[#0B0E17] text-xs font-semibold hover:bg-[#7DD3FC] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Déployer l’avant-poste frontalier (1 600 CR · 6 Duranium)
                        </button>
                      </div>
                    )}

                  {selectedNode.planet?.claimed && (
                    <p className="text-xs text-center font-medium text-[#34D399]">
                      Monde revendiqué · Géré dans l’onglet Colonie
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
