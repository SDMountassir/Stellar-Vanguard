import { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Coins,
  Cpu,
  FlaskConical,
  Hammer,
  Home,
  Pickaxe,
  Shield,
  Sprout,
} from 'lucide-react';
import { CHIEF_ARCHETYPES, COLONY_BUILDINGS, CROPS } from '../game/data';
import {
  getColonyBuildingCost,
  getColonyHousingCap,
  getColonySurveyFarmBoostPct,
  getColonySurveyFarmMult,
  getMaxFarmPlots,
} from '../game/engine';
import { ColonyBuildingId, GameState } from '../game/types';

const WEATHER_FR: Record<string, string> = {
  'Clear Skies': 'Ciel dégagé',
  'Solar Bloom': 'Floraison solaire',
  Monsoon: 'Mousson',
  'Dust Storm': 'Tempête de poussière',
};

interface ColonyProductionModuleProps {
  state: GameState;
  onBuildColonyStructure: (buildingId: ColonyBuildingId) => void;
}

interface BuildingTelemetryRow {
  id: ColonyBuildingId;
  name: string;
  category: 'production' | 'infrastructure';
  level: number;
  maxLevel: number;
  currentOutputLabel: string;
  techCapLabel: string;
  maxPotentialLabel: string;
  /** Live output as % of Max Tech Potential (0..100) */
  liveVsMaxPct: number;
  /** Current built level's optimal ceiling as % of Max Tech Potential (0..100) */
  tierCeilingPct: number;
  /** Current output as % of what the currently built level can achieve (0..100) */
  tierUtilizationPct: number;
  diagnostic: string;
  accentColor: string;
}

const BUILDING_ICONS: Record<ColonyBuildingId, typeof Home> = {
  shelter: Home,
  cottage: Building2,
  farm_hub: Sprout,
  extractor: Pickaxe,
  cantina: Coins,
  research_dome: FlaskConical,
  defense_turret: Shield,
};

export function ColonyProductionModule({
  state,
  onBuildColonyStructure,
}: ColonyProductionModuleProps) {
  const [filter, setFilter] = useState<'all' | 'production' | 'infrastructure'>('all');
  const { colony, officer, resources, ship } = state;

  const telemetry = useMemo(() => {
    if (!colony) return null;

    const weatherLabel = WEATHER_FR[colony.weather] || colony.weather;
    const housingCap = getColonyHousingCap(colony);
    const maxFarmsAtCurrentTech = getMaxFarmPlots(colony);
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

    const hasAgrarianPerk = officer.perks.includes('agrarian_visionary');
    const hasSolarisRelic = Boolean(ship?.artifacts.includes('solaris_seed_core'));
    const techs = state.researchedTechs || [];
    const hasHydroDrones = techs.includes('hydro_drones');
    const hasTerraCatalysts = techs.includes('terra_catalysts');
    const hasReplicatorGrid = techs.includes('replicator_grid');
    const chiefAgrarian = colony.chief?.archetype === 'agrarian';
    const chiefWarden = colony.chief?.archetype === 'warden';
    const surveyBoostPct = getColonySurveyFarmBoostPct(colony);
    const surveyFarmMult = getColonySurveyFarmMult(colony);
    const agrarianMult =
      (chiefAgrarian ? 1.25 : 1) *
      (hasAgrarianPerk ? 1.3 : 1) *
      (hasSolarisRelic ? 1.4 : 1) *
      (hasHydroDrones ? 1.25 : 1) *
      surveyFarmMult;
    const terraMult = hasTerraCatalysts ? 1.2 : 1;
    const taxTechMult = hasReplicatorGrid ? 1.25 : 1;
    const fertilityMult = colony.fertility / 80;

    // 1. Command Shelter & Power Core
    const shelterLvl = colony.buildings.shelter;
    const shelterMax = COLONY_BUILDINGS.shelter.maxLevel;
    const shelterSlots = shelterLvl * 3;
    const shelterMaxSlots = shelterMax * 3;
    const weatherPenalty = colony.weather === 'Dust Storm' && shelterLvl < 3 ? 0.85 : 1.0;
    const shelterEffective = Math.round(shelterSlots * weatherPenalty * 10) / 10;
    const shelterTierPct = Math.round((shelterLvl / shelterMax) * 100);
    const shelterLivePct = Math.min(100, Math.round((shelterEffective / shelterMaxSlots) * 100));
    const shelterUtilPct = shelterLvl > 0 ? Math.min(100, Math.round(weatherPenalty * 100)) : 0;

    // 2. Hab-Cottages
    const cottageLvl = colony.buildings.cottage;
    const cottageMax = COLONY_BUILDINGS.cottage.maxLevel;
    const cottageSlots = cottageLvl * 4;
    const cottageMaxSlots = cottageMax * 4;
    const filledCottageSlots = Math.min(cottageSlots, Math.max(0, colony.colonists.length - (2 + shelterSlots)));
    const cottageTierPct = Math.round((cottageLvl / cottageMax) * 100);
    const cottageLivePct = Math.round((cottageSlots / cottageMaxSlots) * 100);
    const cottageUtilPct =
      cottageSlots > 0 ? Math.min(100, Math.round((colony.colonists.length / housingCap) * 100)) : 0;

    // 3. Hydroponic Granary & Exo-Farms
    const farmLvl = colony.buildings.farm_hub;
    const farmMax = COLONY_BUILDINGS.farm_hub.maxLevel;
    const granaryMult = 1 + farmLvl * 0.15;
    const maxGranaryMult = 1 + farmMax * 0.15;
    const baseFarmerFood = Math.round(6 + farmers.length * 4 + farmerSkill * 0.8);

    let livePlotFoodPerMonth = 0;
    let plantedCount = 0;
    for (const plot of colony.farms) {
      if (plot.cropId) {
        plantedCount += 1;
        const crop = CROPS[plot.cropId];
        const plotMult = weatherMult * agrarianMult * granaryMult * fertilityMult * (plot.irrigated ? 1.25 : 1);
        const speedMult = 1 + (plot.greenhouse ? 0.5 : 0);
        const effectiveTurns = Math.max(1, crop.growTurns / speedMult);
        livePlotFoodPerMonth += (crop.foodYield * plotMult) / effectiveTurns;
      }
    }
    const liveFoodTotal = Math.round(baseFarmerFood + livePlotFoodPerMonth);

    const wheatBasePerPlot = CROPS.terran_wheat.foodYield * fertilityMult * agrarianMult * 1.25;
    const currentTierFoodCap = Math.max(
      liveFoodTotal,
      Math.round(baseFarmerFood + colony.farms.length * wheatBasePerPlot * granaryMult * 1.15)
    );
    const maxTechFoodCap = Math.max(
      currentTierFoodCap,
      Math.round((6 + Math.max(farmers.length, 3) * 10) + Math.max(colony.farms.length, maxFarmsAtCurrentTech + (farmMax - farmLvl)) * wheatBasePerPlot * maxGranaryMult * 1.25)
    );
    const farmLivePct = Math.min(100, Math.round((liveFoodTotal / Math.max(1, maxTechFoodCap)) * 100));
    const farmTierPct = Math.min(100, Math.round((currentTierFoodCap / Math.max(1, maxTechFoodCap)) * 100));
    const farmUtilPct = Math.min(100, Math.round((liveFoodTotal / Math.max(1, currentTierFoodCap)) * 100));

    // 4. Surface Ore Extractor
    const extLvl = colony.buildings.extractor;
    const extMax = COLONY_BUILDINGS.extractor.maxLevel;
    const liveDur =
      extLvl > 0 ? Math.max(1, Math.round((extLvl * 1.6 + miners.length * 0.8) * (colony.minerals / 75) * terraMult)) : 0;
    const liveDil =
      extLvl > 0 && (extLvl >= 2 || colony.minerals >= 85)
        ? Math.max(1, Math.floor(((extLvl + miners.length) / 2) * terraMult))
        : 0;
    const optimalMiners = Math.max(miners.length, 3);
    const tierCapDur =
      extLvl > 0 ? Math.max(1, Math.round((extLvl * 1.6 + optimalMiners * 0.8) * (colony.minerals / 75) * terraMult)) : 0;
    const tierCapDil =
      extLvl > 0 && (extLvl >= 2 || colony.minerals >= 85)
        ? Math.max(1, Math.floor(((extLvl + optimalMiners) / 2) * terraMult))
        : 0;
    const maxDur = Math.max(1, Math.round((extMax * 1.6 + optimalMiners * 0.8) * (colony.minerals / 75) * terraMult));
    const maxDil = Math.max(1, Math.floor(((extMax + optimalMiners) / 2) * terraMult));
    const liveOreScore = liveDur + liveDil * 3;
    const tierOreScore = tierCapDur + tierCapDil * 3;
    const maxOreScore = maxDur + maxDil * 3;
    const extLivePct = Math.min(100, Math.round((liveOreScore / Math.max(1, maxOreScore)) * 100));
    const extTierPct = Math.min(100, Math.round((tierOreScore / Math.max(1, maxOreScore)) * 100));
    const extUtilPct = extLvl > 0 ? Math.min(100, Math.round((liveOreScore / Math.max(1, tierOreScore)) * 100)) : 0;

    // 5. Village Cantina & Market
    const cantinaLvl = colony.buildings.cantina;
    const cantinaMax = COLONY_BUILDINGS.cantina.maxLevel;
    const liveTax = Math.round((cantinaLvl * 165 + traders.length * 110 + colony.colonists.length * 28) * taxTechMult);
    const optimalTraders = Math.max(traders.length, 3);
    const tierCapTax = Math.round((cantinaLvl * 165 + optimalTraders * 110 + housingCap * 28) * taxTechMult);
    const maxTechTax = Math.round((cantinaMax * 165 + optimalTraders * 110 + Math.max(housingCap, 24) * 28) * taxTechMult);
    const cantinaLivePct = Math.min(100, Math.round((liveTax / Math.max(1, maxTechTax)) * 100));
    const cantinaTierPct = Math.min(100, Math.round((tierCapTax / Math.max(1, maxTechTax)) * 100));
    const cantinaUtilPct = Math.min(100, Math.round((liveTax / Math.max(1, tierCapTax)) * 100));

    // 6. Exo-Botany Research Dome
    const domeLvl = colony.buildings.research_dome;
    const domeMax = COLONY_BUILDINGS.research_dome.maxLevel;
    const liveXp = domeLvl * 22 + scientists.length * 10;
    const liveBio = domeLvl > 0 ? domeLvl + Math.floor(scientists.length * 0.6) : 0;
    const optimalScientists = Math.max(scientists.length, 3);
    const tierCapXp = domeLvl * 22 + optimalScientists * 10;
    const tierCapBio = domeLvl > 0 ? domeLvl + Math.floor(optimalScientists * 0.6) : 0;
    const maxXp = domeMax * 22 + optimalScientists * 10;
    const maxBio = domeMax + Math.floor(optimalScientists * 0.6);
    const liveSciScore = liveXp + liveBio * 14;
    const tierSciScore = tierCapXp + tierCapBio * 14;
    const maxSciScore = maxXp + maxBio * 14;
    const domeLivePct = Math.min(100, Math.round((liveSciScore / Math.max(1, maxSciScore)) * 100));
    const domeTierPct = Math.min(100, Math.round((tierSciScore / Math.max(1, maxSciScore)) * 100));
    const domeUtilPct = domeLvl > 0 ? Math.min(100, Math.round((liveSciScore / Math.max(1, tierSciScore)) * 100)) : 0;

    // 7. Planetary Shield Turrets
    const turretLvl = colony.buildings.defense_turret;
    const turretMax = COLONY_BUILDINGS.defense_turret.maxLevel;
    const wardenMult = chiefWarden ? 1.35 : 1;
    const orbitalDef = colony.starbase ? colony.starbase.modules.defense_grid * 14 : 0;
    const liveSec = Math.min(100, Math.round((20 + turretLvl * 16 + orbitalDef) * wardenMult));
    const tierCapSec = Math.min(100, Math.round((20 + turretLvl * 16 + orbitalDef) * 1.35));
    const turretLivePct = liveSec;
    const turretTierPct = tierCapSec;
    const turretUtilPct = Math.min(100, Math.round((liveSec / Math.max(1, tierCapSec)) * 100));

    const rows: BuildingTelemetryRow[] = [
      {
        id: 'farm_hub',
        name: COLONY_BUILDINGS.farm_hub.name,
        category: 'production',
        level: farmLvl,
        maxLevel: farmMax,
        currentOutputLabel: `${liveFoodTotal} Vivres/m · +${farmLvl * 15}% Rdt`,
        techCapLabel: `${currentTierFoodCap} Vivres/m (plafond Niv. ${farmLvl})`,
        maxPotentialLabel: `${maxTechFoodCap} Vivres/m (Niv. ${farmMax})`,
        liveVsMaxPct: farmLivePct,
        tierCeilingPct: farmTierPct,
        tierUtilizationPct: farmUtilPct,
        diagnostic:
          plantedCount < colony.farms.length
            ? `${colony.farms.length - plantedCount} parcelle${colony.farms.length - plantedCount === 1 ? '' : 's'} en jachère réduisant le rendement`
            : colony.weather === 'Dust Storm'
            ? 'Tempête de poussière freinant les récoltes (-22%)'
            : farmers.length === 0
            ? 'Recrutez des colons agriculteurs pour augmenter la récolte de base'
            : `${plantedCount}/${colony.farms.length} parcelles actives · fertilité du sol ${colony.fertility}%`,
        accentColor: '#34D399',
      },
      {
        id: 'extractor',
        name: COLONY_BUILDINGS.extractor.name,
        category: 'production',
        level: extLvl,
        maxLevel: extMax,
        currentOutputLabel: extLvl > 0 ? `${liveDur} Dur · ${liveDil} Dil /m` : 'Hors ligne (0 minerai/m)',
        techCapLabel: extLvl > 0 ? `${tierCapDur} Dur · ${tierCapDil} Dil /m` : 'Construire Niv. 1 pour activer',
        maxPotentialLabel: `${maxDur} Dur · ${maxDil} Dil /m (Niv. ${extMax})`,
        liveVsMaxPct: extLivePct,
        tierCeilingPct: extTierPct,
        tierUtilizationPct: extUtilPct,
        diagnostic:
          extLvl === 0
            ? 'Non construit — bâtissez Niv. 1 pour extraire le duranium planétaire'
            : extLvl < 2 && colony.minerals < 85
            ? 'Améliorez au Niv. 2 pour débloquer l’extraction profonde de dilithium'
            : miners.length < 3
            ? `${miners.length}/3 mineurs optimaux assignés · richesse minérale ${colony.minerals}%`
            : `Équipe minière au complet · richesse minérale ${colony.minerals}%`,
        accentColor: '#E5A93B',
      },
      {
        id: 'cantina',
        name: COLONY_BUILDINGS.cantina.name,
        category: 'production',
        level: cantinaLvl,
        maxLevel: cantinaMax,
        currentOutputLabel: `${liveTax.toLocaleString('fr-FR')} CR/m · +${cantinaLvl * 2} Moral`,
        techCapLabel: `${tierCapTax.toLocaleString('fr-FR')} CR/m (plafond Niv. ${cantinaLvl})`,
        maxPotentialLabel: `${maxTechTax.toLocaleString('fr-FR')} CR/m (Niv. ${cantinaMax})`,
        liveVsMaxPct: cantinaLivePct,
        tierCeilingPct: cantinaTierPct,
        tierUtilizationPct: cantinaUtilPct,
        diagnostic:
          cantinaLvl === 0
            ? `Taxes de base uniquement (${colony.colonists.length} colons) — construisez la Cantina (+165 CR/niv.)`
            : traders.length < 3
            ? `${traders.length}/3 marchands optimaux · ${colony.colonists.length}/${housingCap} colons actifs`
            : `Commerce florissant · ${traders.length} marchands stimulent les recettes`,
        accentColor: '#E5A93B',
      },
      {
        id: 'research_dome',
        name: COLONY_BUILDINGS.research_dome.name,
        category: 'production',
        level: domeLvl,
        maxLevel: domeMax,
        currentOutputLabel: domeLvl > 0 ? `+${liveXp} XP · ${liveBio} Bio/m` : `+${liveXp} XP · 0 Bio/m`,
        techCapLabel: domeLvl > 0 ? `+${tierCapXp} XP · ${tierCapBio} Bio/m` : 'Construire Niv. 1 pour Bio-échantillons',
        maxPotentialLabel: `+${maxXp} XP · ${maxBio} Bio/m (Niv. ${domeMax})`,
        liveVsMaxPct: domeLivePct,
        tierCeilingPct: domeTierPct,
        tierUtilizationPct: domeUtilPct,
        diagnostic:
          domeLvl === 0
            ? 'Non construit — bâtissez le Dôme pour synthétiser des bio-échantillons et de l’XP'
            : scientists.length < 3
            ? `${scientists.length}/3 scientifiques optimaux (+10 XP/scientifique)`
            : `Laboratoire à plein rendement (${scientists.length} scientifiques)`,
        accentColor: '#38BDF8',
      },
      {
        id: 'shelter',
        name: COLONY_BUILDINGS.shelter.name,
        category: 'infrastructure',
        level: shelterLvl,
        maxLevel: shelterMax,
        currentOutputLabel: `+${shelterSlots} Places · Réseau ${Math.round(weatherPenalty * 100)}%`,
        techCapLabel: `+${shelterSlots} Places (Niv. ${shelterLvl})`,
        maxPotentialLabel: `+${shelterMaxSlots} Places (Niv. ${shelterMax})`,
        liveVsMaxPct: shelterLivePct,
        tierCeilingPct: shelterTierPct,
        tierUtilizationPct: shelterUtilPct,
        diagnostic:
          colony.weather === 'Dust Storm' && shelterLvl < 3
            ? 'Tempête de poussière sur le réseau solaire — passez Niv. 3 pour un blindage complet'
            : `Réacteur central stable sous ${weatherLabel} · alimente ${shelterSlots} quartiers`,
        accentColor: '#38BDF8',
      },
      {
        id: 'cottage',
        name: COLONY_BUILDINGS.cottage.name,
        category: 'infrastructure',
        level: cottageLvl,
        maxLevel: cottageMax,
        currentOutputLabel: `+${cottageSlots} Places (${colony.colonists.length}/${housingCap} total)`,
        techCapLabel: `${cottageSlots} lits en pavillons (${filledCottageSlots} occupés)`,
        maxPotentialLabel: `+${cottageMaxSlots} Places (Niv. ${cottageMax})`,
        liveVsMaxPct: cottageLivePct,
        tierCeilingPct: cottageTierPct,
        tierUtilizationPct: cottageUtilPct,
        diagnostic:
          colony.colonists.length >= housingCap
            ? 'Logements saturés à 100% — agrandissez les pavillons pour accueillir de nouveaux colons'
            : `${housingCap - colony.colonists.length} places libres pour les pionniers entrants`,
        accentColor: '#34D399',
      },
      {
        id: 'defense_turret',
        name: COLONY_BUILDINGS.defense_turret.name,
        category: 'infrastructure',
        level: turretLvl,
        maxLevel: turretMax,
        currentOutputLabel: `Sécurité ${liveSec}% (+${turretLvl * 16} tourelles)`,
        techCapLabel: `Sécurité ${tierCapSec}% (avec Gardien)`,
        maxPotentialLabel: `Réseau complet 100% (Niv. ${turretMax})`,
        liveVsMaxPct: turretLivePct,
        tierCeilingPct: turretTierPct,
        tierUtilizationPct: turretUtilPct,
        diagnostic:
          liveSec >= 95
            ? 'Périmètre planétaire fortifié contre les pillards spatiaux'
            : orbitalDef > 0
            ? `Tourelles +${turretLvl * 16} + Grille orbitale +${orbitalDef}${chiefWarden ? ' ×1,35 Gardien' : ''}`
            : `Tourelles +${turretLvl * 16}${chiefWarden ? ' ×1,35 Gardien' : ' · nommez un Chef Gardien ou bâtissez la Grille orbitale (+35%)'}`,
        accentColor: '#38BDF8',
      },
    ];

    const overallTechEfficiency = Math.round(
      rows.reduce((sum, r) => sum + r.liveVsMaxPct, 0) / rows.length
    );
    const activeBuiltRows = rows.filter((r) => r.level > 0);
    const overallTierUtilization =
      activeBuiltRows.length > 0
        ? Math.round(activeBuiltRows.reduce((sum, r) => sum + r.tierUtilizationPct, 0) / activeBuiltRows.length)
        : 0;

    const foodConsumed = Math.max(4, colony.colonists.length * 3);
    const activeTechBonuses: string[] = [];
    if (colony.chief) activeTechBonuses.push(`Chef ${colony.chief.name} (${CHIEF_ARCHETYPES[colony.chief.archetype].title})`);
    if (hasAgrarianPerk) activeTechBonuses.push('Visionnaire agraire (+30%)');
    if (hasSolarisRelic) activeTechBonuses.push('Noyau de graines Solaris (+40%)');
    if (hasHydroDrones) activeTechBonuses.push('Drones de récolte (+25%)');
    if (hasTerraCatalysts) activeTechBonuses.push('Catalyseurs de terraformation (+20%)');
    if (hasReplicatorGrid) activeTechBonuses.push('Réseau réplicateur (+25% taxes)');
    if (surveyBoostPct > 0) activeTechBonuses.push(`Étude planétaire (+${surveyBoostPct}% récolte)`);
    if (colony.starbase) activeTechBonuses.push(`Grille orbitale Mk ${colony.starbase.modules.defense_grid}`);

    return {
      rows,
      weatherLabel,
      overallTechEfficiency,
      overallTierUtilization,
      liveFoodTotal,
      foodConsumed,
      liveDur,
      liveDil,
      liveBio,
      liveTax,
      liveXp,
      activeTechBonuses,
    };
  }, [colony, officer.perks, ship?.artifacts, state.researchedTechs]);

  if (!colony || !telemetry) return null;

  const visibleRows =
    filter === 'all' ? telemetry.rows : telemetry.rows.filter((r) => r.category === filter);

  // SVG circular gauge geometry
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (telemetry.overallTechEfficiency / 100) * circumference;

  return (
    <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-5">
      {/* Header & Overall Efficiency Gauge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#243047] pb-4">
        <div className="flex items-center gap-4">
          {/* Precision Circular Telemetry Gauge */}
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#1E293B"
                strokeWidth="5"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke={
                  telemetry.overallTechEfficiency >= 75
                    ? '#34D399'
                    : telemetry.overallTechEfficiency >= 40
                    ? '#E5A93B'
                    : '#38BDF8'
                }
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute font-mono tabular-nums text-sm font-bold text-[#F8FAFC]">
              {telemetry.overallTechEfficiency}%
            </span>
          </div>

          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
              Production coloniale en temps réel &amp; Rendement tech
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Production actuelle face au plafond du palier ({telemetry.overallTierUtilization}% utilisé) et au potentiel technologique maximal.
            </p>
            <p className="text-[11px] text-[#38BDF8] mt-1">
              Environnement : {telemetry.weatherLabel} · Sol {colony.fertility}% · Minerais {colony.minerals}%
              {telemetry.activeTechBonuses.length > 0 ? ` · ${telemetry.activeTechBonuses.join(' · ')}` : ''}
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047] self-start md:self-auto shrink-0">
          {(
            [
              { id: 'all', label: 'Tous (7)' },
              { id: 'production', label: 'Production' },
              { id: 'infrastructure', label: 'Infrastructure' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#182133] text-[#E5A93B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Monthly Yield Readout Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
          <p className="text-[11px] text-[#94A3B8]">Vivres mensuels est.</p>
          <p className="font-mono tabular-nums text-sm font-bold text-[#34D399] mt-0.5">
            +{telemetry.liveFoodTotal} / -{telemetry.foodConsumed}
          </p>
          <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
            Net {telemetry.liveFoodTotal - telemetry.foodConsumed >= 0 ? '+' : ''}
            {telemetry.liveFoodTotal - telemetry.foodConsumed} Vivres/m
          </p>
        </div>

        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
          <p className="text-[11px] text-[#94A3B8]">Extraction minerais &amp; bio</p>
          <p className="font-mono tabular-nums text-sm font-bold text-[#E5A93B] mt-0.5">
            {telemetry.liveDur} Dur · {telemetry.liveDil} Dil
          </p>
          <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
            +{telemetry.liveBio} Bio-échantillons/m
          </p>
        </div>

        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
          <p className="text-[11px] text-[#94A3B8]">Taxes locales du village</p>
          <p className="font-mono tabular-nums text-sm font-bold text-[#F8FAFC] mt-0.5">
            +{telemetry.liveTax.toLocaleString('fr-FR')} CR/m
          </p>
          <p className="text-[11px] text-[#64748B]">Versées au Trésor communautaire</p>
        </div>

        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3">
          <p className="text-[11px] text-[#94A3B8]">Production scientifique</p>
          <p className="font-mono tabular-nums text-sm font-bold text-[#38BDF8] mt-0.5">
            +{telemetry.liveXp} XP/m
          </p>
          <p className="text-[11px] text-[#64748B] flex items-center gap-1">
            <Cpu className="w-3 h-3" />
            Utilisation tech {telemetry.overallTierUtilization}%
          </p>
        </div>
      </div>

      {/* Bar Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-[#94A3B8]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-2 rounded-sm bg-[#34D399]" />
          Production en direct
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-2 rounded-sm bg-[#334563]" />
          Plafond du niveau actuel
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-2 rounded-sm bg-[#0B0E17] border border-[#243047]" />
          Potentiel technologique max
        </span>
      </div>

      {/* Per-Building Production vs. Potential Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visibleRows.map((row) => {
          const Icon = BUILDING_ICONS[row.id];
          const maxed = row.level >= row.maxLevel;
          const cost = getColonyBuildingCost(row.id, row.level);
          const canAfford =
            !maxed &&
            officer.credits >= cost.credits &&
            resources.duranium >= cost.duranium &&
            resources.tritanium >= cost.tritanium;

          return (
            <div
              key={row.id}
              className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                {/* Row Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" style={{ color: row.accentColor }} />
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-[#F8FAFC] truncate">{row.name}</h3>
                      <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                        Niv. {row.level}/{row.maxLevel} · Rendement palier {row.tierUtilizationPct}%
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p
                      className={`text-sm font-bold ${
                        row.liveVsMaxPct >= 75
                          ? 'text-[#34D399]'
                          : row.liveVsMaxPct >= 40
                          ? 'text-[#E5A93B]'
                          : row.liveVsMaxPct > 0
                          ? 'text-[#38BDF8]'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {row.liveVsMaxPct}%
                    </p>
                    <p className="text-[10px] text-[#64748B]">du max tech</p>
                  </div>
                </div>

                {/* Dual-Layer Comparative Bar: Live Output vs Current Tier Cap vs Max Tech */}
                <div className="relative h-2.5 w-full rounded-full bg-[#0B0E17] border border-[#1E293B] overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#2C3E5E] transition-all duration-300"
                    style={{ width: `${Math.max(row.liveVsMaxPct, row.tierCeilingPct)}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                    style={{
                      width: `${row.liveVsMaxPct}%`,
                      backgroundColor: row.accentColor,
                    }}
                  />
                  {row.tierCeilingPct > 0 && row.tierCeilingPct < 100 && (
                    <div
                      className="absolute inset-y-0 w-0.5 bg-[#E6ECF5]/75"
                      style={{ left: `${row.tierCeilingPct}%` }}
                      title={`Plafond du niveau actuel (${row.tierCeilingPct}%)`}
                    />
                  )}
                </div>

                {/* Output Comparison Readout */}
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                  <div>
                    <span className="text-[#64748B] block">Production actuelle</span>
                    <span className="text-[#F8FAFC] font-medium">{row.currentOutputLabel}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#64748B] block">Potentiel max</span>
                    <span className="text-[#CBD5E1]">{row.maxPotentialLabel}</span>
                  </div>
                </div>
              </div>

              {/* Diagnostic + Quick Tech Upgrade */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1E293B]">
                <p className="text-[11px] text-[#94A3B8] leading-snug">{row.diagnostic}</p>
                {!maxed && (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuildColonyStructure(row.id)}
                    title={`Améliorer au Niv. ${row.level + 1} : ${cost.credits.toLocaleString('fr-FR')} CR, ${cost.duranium} Dur, ${cost.tritanium} Tri`}
                    className="px-2.5 py-1 rounded-md border border-[#243047] bg-[#182133] text-[11px] font-semibold text-[#E5A93B] hover:border-[#E5A93B] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0 flex items-center gap-1"
                  >
                    <Hammer className="w-3 h-3" />
                    Niv. {row.level + 1}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
