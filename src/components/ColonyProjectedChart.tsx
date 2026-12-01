import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  CheckSquare,
  Hammer,
  Home,
  Square,
  TrendingUp,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  COLONIST_ROLE_LABELS,
  COLONY_BUILDINGS,
  CROPS,
  MONTH_NAMES,
  TAX_POLICIES,
} from '../game/data';
import {
  getColonyBuildingCost,
  getColonyHousingCap,
  getColonySurveyFarmMult,
} from '../game/engine';
import {
  ChiefDelegation,
  Colonist,
  ColonyBuildingId,
  GameState,
} from '../game/types';

interface ColonyProjectedChartProps {
  state: GameState;
  onBuildColonyStructure: (buildingId: ColonyBuildingId) => void;
  onInviteColonist: (colonist: Colonist) => void;
  onToggleDelegation: (key: keyof ChiefDelegation) => void;
  onOpenChiefTab: () => void;
}

interface ProjectionPoint {
  monthLabel: string;
  food: number;
  duranium: number;
  dilithium: number;
  biosamples: number;
  treasury: number;
  officerXp: number;
}

const WEATHER_FR: Record<string, string> = {
  'Clear Skies': 'Ciel dégagé',
  'Solar Bloom': 'Floraison solaire',
  Monsoon: 'Mousson',
  'Dust Storm': 'Tempête de poussière',
};

const PRODUCTION_UPGRADE_IDS: ColonyBuildingId[] = [
  'farm_hub',
  'extractor',
  'cantina',
  'research_dome',
];

export function ColonyProjectedChart({
  state,
  onBuildColonyStructure,
  onInviteColonist,
  onToggleDelegation,
  onOpenChiefTab,
}: ColonyProjectedChartProps) {
  const [chartMode, setChartMode] = useState<'resources' | 'treasury'>('resources');
  const { colony, officer, resources, ship } = state;

  const forecast = useMemo(() => {
    if (!colony) return null;

    const farmers = colony.colonists.filter((c) => c.role === 'farmer');
    const miners = colony.colonists.filter((c) => c.role === 'miner');
    const traders = colony.colonists.filter((c) => c.role === 'trader');
    const scientists = colony.colonists.filter((c) => c.role === 'scientist');
    const farmerSkill = farmers.reduce((s, c) => s + c.skill, 0);

    const weatherMult =
      colony.weather === 'Solar Bloom'
        ? 1.35
        : colony.weather === 'Monsoon'
        ? 1.15
        : colony.weather === 'Dust Storm'
        ? 0.78
        : 1.0;

    const chief = colony.chief;
    const agrarianBonus =
      (chief?.archetype === 'agrarian' ? 1.25 : 1) *
      (officer.perks.includes('agrarian_visionary') ? 1.3 : 1) *
      (ship?.artifacts.includes('solaris_seed_core') ? 1.4 : 1) *
      getColonySurveyFarmMult(colony);
    const granaryMult = 1 + colony.buildings.farm_hub * 0.15;
    const fertilityMult = colony.fertility / 80;

    const durPerMo =
      colony.buildings.extractor > 0
        ? Math.max(
            1,
            Math.round((colony.buildings.extractor * 1.6 + miners.length * 0.8) * (colony.minerals / 75))
          )
        : 0;
    const dilPerMo =
      colony.buildings.extractor > 0 && (colony.buildings.extractor >= 2 || colony.minerals >= 85)
        ? Math.max(1, Math.floor((colony.buildings.extractor + miners.length) / 2))
        : 0;
    const domeBioPerMo =
      colony.buildings.research_dome > 0
        ? colony.buildings.research_dome + Math.floor(scientists.length * 0.6)
        : 0;
    const xpPerMo = colony.buildings.research_dome * 22 + scientists.length * 10;

    const villageTaxPerMo =
      colony.buildings.cantina * 165 + traders.length * 110 + colony.colonists.length * 28;
    const foodConsumedPerMo = Math.max(4, colony.colonists.length * 3);
    const baseFarmerFoodPerMo = Math.round(6 + farmers.length * 4 + farmerSkill * 0.8);

    let estStarbaseTreasuryPerMo = 0;
    if (colony.starbase) {
      const sb = colony.starbase;
      const taxDef = TAX_POLICIES.find((t) => t.id === sb.taxPolicy) || TAX_POLICIES[1];
      const chiefTradeMult =
        chief?.archetype === 'merchant' ? 1.25 : chief?.archetype === 'maverick' ? 1.18 : 1;
      const perkMagnateMult = officer.perks.includes('starbase_magnate') ? 1.25 : 1;
      const relicTraffic = ship?.artifacts.includes('omega_transponder') ? 2 : 0;
      const maxDockable = 1 + sb.modules.docking_ring * 2 + relicTraffic;
      const estShips = Math.max(
        1,
        Math.min(
          maxDockable,
          Math.round(
            (1.5 + sb.modules.docking_ring * 1.15 + sb.reputation / 42 + sb.modules.sensor_spire * 0.35) *
              taxDef.trafficMult *
              chiefTradeMult
          )
        )
      );
      const avgPerShip =
        (140 + sb.modules.docking_ring * 55 + 1300 * (taxDef.ratePct / 100) * (1 + (sb.modules.customs_exchange - 1) * 0.3) + 185 + sb.modules.repair_yard * 55) *
        perkMagnateMult;
      estStarbaseTreasuryPerMo = Math.round(estShips * avgPerShip * (colony.treasurySplitPct / 100));
    }

    const simPlots = colony.farms.map((f) => ({ ...f }));
    let runningFood = colony.foodStock;
    let runningDur = resources.duranium;
    let runningDil = resources.dilithium;
    let runningBio = resources.biosamples;
    let runningTreasury = colony.treasury;
    let runningXp = 0;

    const getMonthName = (offset: number) => {
      const idx = (officer.month - 1 + offset) % 12;
      return MONTH_NAMES[idx] || 'Janv';
    };

    const points: ProjectionPoint[] = [
      {
        monthLabel: `${getMonthName(0)} (Actuel)`,
        food: runningFood,
        duranium: runningDur,
        dilithium: runningDil,
        biosamples: runningBio,
        treasury: runningTreasury,
        officerXp: 0,
      },
    ];

    for (let step = 1; step <= 3; step += 1) {
      let monthFoodProd = baseFarmerFoodPerMo;
      let monthCropCredits = 0;
      let monthBioCrop = 0;

      for (const plot of simPlots) {
        if (plot.cropId) {
          const crop = CROPS[plot.cropId];
          const growthStep = 1 + (plot.greenhouse ? 0.5 : 0);
          plot.progress += growthStep;
          if (plot.progress >= plot.requiredTurns) {
            const plotMult =
              weatherMult * agrarianBonus * granaryMult * fertilityMult * (plot.irrigated ? 1.25 : 1);
            monthFoodProd += Math.round(crop.foodYield * plotMult);
            monthCropCredits += Math.round(crop.creditValue * plotMult * (chief ? 0.6 : 1));
            monthBioCrop += Math.round(crop.bioYield * (plot.greenhouse ? 1.5 : 1));
            plot.progress = 0;
          }
        } else if (chief && (chief.directive === 'farming' || chief.directive === 'balanced')) {
          plot.cropId = 'terran_wheat';
          plot.progress = 0;
          plot.requiredTurns = CROPS.terran_wheat.growTurns;
        }
      }

      runningFood = Math.max(0, runningFood + monthFoodProd - foodConsumedPerMo);
      runningDur += durPerMo;
      runningDil += dilPerMo;
      runningBio += domeBioPerMo + monthBioCrop;
      runningTreasury = Math.max(
        0,
        runningTreasury + villageTaxPerMo + monthCropCredits + estStarbaseTreasuryPerMo - (chief ? chief.salary : 0)
      );
      runningXp += xpPerMo;

      points.push({
        monthLabel: `${getMonthName(step)} (+${step} m)`,
        food: runningFood,
        duranium: runningDur,
        dilithium: runningDil,
        biosamples: runningBio,
        treasury: runningTreasury,
        officerXp: runningXp,
      });
    }

    const end = points[3];
    const start = points[0];
    return {
      points,
      delta3Mo: {
        food: end.food - start.food,
        duranium: end.duranium - start.duranium,
        dilithium: end.dilithium - start.dilithium,
        biosamples: end.biosamples - start.biosamples,
        treasury: end.treasury - start.treasury,
        officerXp: end.officerXp,
      },
      installedUpgradesCount:
        colony.farms.filter((f) => f.irrigated).length +
        colony.farms.filter((f) => f.greenhouse).length +
        Object.values(colony.buildings).reduce((s, v) => s + v, 0),
    };
  }, [colony, officer.month, officer.perks, resources.biosamples, resources.dilithium, resources.duranium, ship?.artifacts]);

  if (!colony || !forecast) return null;

  const housingCap = getColonyHousingCap(colony);
  const housingFull = colony.colonists.length >= housingCap;
  const delegation = colony.delegation ?? {
    autoBuildHouses: true,
    autoUpgradeBuildings: true,
    autoRecruitColonists: false,
  };

  const cottageCost = getColonyBuildingCost('cottage', colony.buildings.cottage);
  const canAffordCottage =
    colony.buildings.cottage < COLONY_BUILDINGS.cottage.maxLevel &&
    officer.credits >= cottageCost.credits &&
    resources.duranium >= cottageCost.duranium &&
    resources.tritanium >= cottageCost.tritanium;

  const shelterCost = getColonyBuildingCost('shelter', colony.buildings.shelter);
  const canAffordShelter =
    colony.buildings.shelter < COLONY_BUILDINGS.shelter.maxLevel &&
    officer.credits >= shelterCost.credits &&
    resources.duranium >= shelterCost.duranium &&
    resources.tritanium >= shelterCost.tritanium;

  const weatherLabel = WEATHER_FR[colony.weather] || colony.weather;

  return (
    <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#243047] pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#34D399]" />
            Production projetée · Prévisions sur 3 mois
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Accumulation cumulée sur les 3 prochains mois selon le rendement actuel, la météo ({weatherLabel}) et {forecast.installedUpgradesCount} améliorations installées.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047] self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setChartMode('resources')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              chartMode === 'resources'
                ? 'bg-[#182133] text-[#34D399]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Accumulation de ressources
          </button>
          <button
            type="button"
            onClick={() => setChartMode('treasury')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              chartMode === 'treasury'
                ? 'bg-[#182133] text-[#E5A93B]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Trésor &amp; XP recherche
          </button>
        </div>
      </div>

      {/* Recharts 3-Month Projection Visualization */}
      <div className="rounded-lg border border-[#243047] bg-[#0B0E17] p-3 sm:p-4">
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'resources' ? (
              <AreaChart data={forecast.points} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradFood" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34D399" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradDur" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E5A93B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#E5A93B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradDil" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A78BFA" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradBio" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="monthLabel"
                  stroke="#94A3B8"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#243047' }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#94A3B8"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121826',
                    borderColor: '#2C3A57',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  labelStyle={{ color: '#E5A93B', fontWeight: 600, marginBottom: '4px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="food"
                  name="Stock de vivres"
                  stroke="#34D399"
                  strokeWidth={2}
                  fill="url(#gradFood)"
                />
                <Area
                  type="monotone"
                  dataKey="duranium"
                  name="Minerai de duranium"
                  stroke="#E5A93B"
                  strokeWidth={2}
                  fill="url(#gradDur)"
                />
                <Area
                  type="monotone"
                  dataKey="dilithium"
                  name="Dilithium"
                  stroke="#A78BFA"
                  strokeWidth={2}
                  fill="url(#gradDil)"
                />
                <Area
                  type="monotone"
                  dataKey="biosamples"
                  name="Bio-échantillons xéno"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fill="url(#gradBio)"
                />
              </AreaChart>
            ) : (
              <BarChart data={forecast.points} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="monthLabel"
                  stroke="#94A3B8"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#243047' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#E5A93B"
                  tick={{ fill: '#E5A93B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#38BDF8"
                  tick={{ fill: '#38BDF8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121826',
                    borderColor: '#2C3A57',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  labelStyle={{ color: '#E5A93B', fontWeight: 600, marginBottom: '4px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="treasury"
                  name="Trésor communautaire (CR)"
                  fill="#E5A93B"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="officerXp"
                  name="XP recherche cumulée"
                  fill="#38BDF8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* 3-Month Net Accumulation Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 mt-3 border-t border-[#1E293B] text-xs font-mono tabular-nums">
          <div>
            <span className="text-[11px] text-[#64748B] block">Vivres nets (3 m)</span>
            <span className={forecast.delta3Mo.food >= 0 ? 'text-[#34D399] font-semibold' : 'text-[#F87171] font-semibold'}>
              {forecast.delta3Mo.food >= 0 ? '+' : ''}{forecast.delta3Mo.food}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] block">Duranium (3 m)</span>
            <span className="text-[#E5A93B] font-semibold">+{forecast.delta3Mo.duranium} t</span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] block">Dilithium (3 m)</span>
            <span className="text-[#A78BFA] font-semibold">+{forecast.delta3Mo.dilithium} ct</span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] block">Bio-échant. (3 m)</span>
            <span className="text-[#38BDF8] font-semibold">+{forecast.delta3Mo.biosamples} u</span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748B] block">Trésor (3 m)</span>
            <span className="text-[#F8FAFC] font-semibold">
              {forecast.delta3Mo.treasury >= 0 ? '+' : ''}{forecast.delta3Mo.treasury.toLocaleString('fr-FR')} CR
            </span>
          </div>
        </div>
      </div>

      {/* Colony Quick Command Deck: Build Houses · Upgrade Buildings · Recruit · Delegate to Chief */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Build & Upgrade Houses + Production Upgrades */}
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <Home className="w-3.5 h-3.5 text-[#34D399]" />
              Logements &amp; Améliorations
            </h3>
            <span className="font-mono tabular-nums text-[11px] text-[#34D399]">
              {colony.colonists.length}/{housingCap} Places
            </span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={!canAffordCottage}
              onClick={() => onBuildColonyStructure('cottage')}
              className="w-full px-3 py-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Hammer className="w-3.5 h-3.5 shrink-0" />
                {colony.buildings.cottage >= COLONY_BUILDINGS.cottage.maxLevel
                  ? 'Pavillons au max'
                  : `Pavillon Niv. ${colony.buildings.cottage + 1} (+4 places)`}
              </span>
              {colony.buildings.cottage < COLONY_BUILDINGS.cottage.maxLevel && (
                <span className="font-mono tabular-nums text-[11px] shrink-0">
                  {cottageCost.credits.toLocaleString('fr-FR')} CR
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={!canAffordShelter}
              onClick={() => onBuildColonyStructure('shelter')}
              className="w-full px-3 py-2 rounded-md border border-[#243047] bg-[#182133] text-[#F8FAFC] text-xs font-semibold hover:border-[#38BDF8] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Building2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                {colony.buildings.shelter >= COLONY_BUILDINGS.shelter.maxLevel
                  ? 'Abri central au max'
                  : `Abri central Niv. ${colony.buildings.shelter + 1} (+3 places)`}
              </span>
              {colony.buildings.shelter < COLONY_BUILDINGS.shelter.maxLevel && (
                <span className="font-mono tabular-nums text-[11px] text-[#94A3B8] shrink-0">
                  {shelterCost.credits.toLocaleString('fr-FR')} CR
                </span>
              )}
            </button>
          </div>

          <div className="pt-2 border-t border-[#1E293B] space-y-1.5">
            <p className="text-[11px] font-medium text-[#94A3B8]">Améliorations rapides</p>
            <div className="grid grid-cols-2 gap-1.5">
              {PRODUCTION_UPGRADE_IDS.map((bId) => {
                const def = COLONY_BUILDINGS[bId];
                const lvl = colony.buildings[bId];
                const maxed = lvl >= def.maxLevel;
                const cost = getColonyBuildingCost(bId, lvl);
                const ok =
                  !maxed &&
                  officer.credits >= cost.credits &&
                  resources.duranium >= cost.duranium &&
                  resources.tritanium >= cost.tritanium;
                const shortName =
                  bId === 'farm_hub'
                    ? 'Grenier'
                    : bId === 'extractor'
                    ? 'Extracteur'
                    : bId === 'cantina'
                    ? 'Cantina'
                    : 'Bio-Dôme';
                return (
                  <button
                    key={bId}
                    type="button"
                    disabled={!ok}
                    onClick={() => onBuildColonyStructure(bId)}
                    title={
                      maxed
                        ? `${def.name} au niveau maximum`
                        : `${def.name} Niv. ${lvl + 1} : ${cost.credits.toLocaleString('fr-FR')} CR, ${cost.duranium} Dur, ${cost.tritanium} Tri`
                    }
                    className="px-2 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-[11px] font-semibold text-[#E6ECF5] hover:border-[#E5A93B] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-between gap-1"
                  >
                    <span className="truncate">{shortName}</span>
                    <span className="font-mono text-[#E5A93B] shrink-0">
                      {maxed ? 'MAX' : `Niv. ${lvl + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column 2: Direct Pioneer Recruitment */}
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-[#38BDF8]" />
              Recrutement direct de colons
            </h3>
            <span className="text-[11px] text-[#94A3B8]">
              {housingFull ? 'Construisez des logements' : `${housingCap - colony.colonists.length} libre(s)`}
            </span>
          </div>

          {state.colonistCandidates.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-4">
              Tous les candidats de ce mois ont été recrutés. Avancez d’un mois pour renouveler les pionniers entrants.
            </p>
          ) : (
            <div className="space-y-2">
              {state.colonistCandidates.slice(0, 3).map((cand) => {
                const inviteCost = 220 + cand.skill * 40;
                const canRecruit = !housingFull && officer.credits >= inviteCost;
                return (
                  <div
                    key={cand.id}
                    className="p-2.5 rounded-md border border-[#1E293B] bg-[#182133] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#F8FAFC] truncate">{cand.name}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate">
                        {COLONIST_ROLE_LABELS[cand.role]} · Niv. {cand.skill}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canRecruit}
                      onClick={() => onInviteColonist(cand)}
                      className="px-2.5 py-1.5 rounded-md bg-[#34D399] text-[#0B0E17] text-[11px] font-semibold hover:bg-[#4ADE80] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                    >
                      {housingFull ? 'Complet' : `Recruter (${inviteCost})`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 3: Delegate to Colony Chief */}
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#E5A93B]" />
                Déléguer au Chef de colonie
              </h3>
              <button
                type="button"
                onClick={onOpenChiefTab}
                className="text-[11px] font-medium text-[#E5A93B] hover:underline whitespace-nowrap"
              >
                {colony.chief ? 'Paramètres' : 'Nommer'}
              </button>
            </div>

            {colony.chief ? (
              <>
                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  Le Chef <strong className="text-[#F8FAFC]">{colony.chief.name}</strong> exécute les tâches déléguées chaque mois grâce au Trésor communautaire ({colony.treasury.toLocaleString('fr-FR')} CR).
                </p>
                <div className="space-y-2">
                  {(
                    [
                      {
                        key: 'autoBuildHouses' as const,
                        label: 'Construction auto des logements',
                        desc: 'Agrandit pavillons et abris dès saturation',
                      },
                      {
                        key: 'autoUpgradeBuildings' as const,
                        label: 'Amélioration auto des bâtiments',
                        desc: 'Améliore fermes, extracteurs, cantina & défenses',
                      },
                      {
                        key: 'autoRecruitColonists' as const,
                        label: 'Recrutement auto de pionniers',
                        desc: 'Engage des colons qualifiés dès qu’un lit se libère',
                      },
                    ] as const
                  ).map((item) => {
                    const enabled = delegation[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onToggleDelegation(item.key)}
                        className={`w-full p-2.5 rounded-md border text-left transition-colors flex items-start gap-2.5 ${
                          enabled
                            ? 'border-[#34D399]/60 bg-[#122624]'
                            : 'border-[#243047] bg-[#182133] hover:border-[#3A4D6F]'
                        }`}
                      >
                        {enabled ? (
                          <CheckSquare className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F8FAFC] leading-tight">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-3 py-2">
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Aucun Chef de colonie nommé. Désignez un responsable pour déléguer la construction de logements, l’amélioration des bâtiments, les semailles et le recrutement pendant vos expéditions.
                </p>
                <button
                  type="button"
                  onClick={onOpenChiefTab}
                  className="w-full py-2.5 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52]"
                >
                  Nommer un Chef pour activer la délégation
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
