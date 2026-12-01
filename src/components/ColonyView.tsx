import { useState } from 'react';
import {
  Building2,
  Compass,
  Droplets,
  Globe2,
  Hammer,
  Heart,
  Lock,
  LogOut,
  Orbit,
  Radio,
  ShieldCheck,
  Sparkles,
  Sprout,
  Truck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  ASSETS,
  BIOME_LABELS,
  CHIEF_ARCHETYPES,
  CHIEF_DIRECTIVES,
  COLONIST_ROLE_LABELS,
  COLONY_BUILDING_LIST,
  CROPS,
  CROP_LIST,
  REPAIR_POLICIES,
  SECONDARY_COLONY_SPECS,
  SETTLEMENT_TIERS,
  STARBASE_MODULE_LIST,
  TAX_POLICIES,
} from '../game/data';
import {
  getColonyBuildingCost,
  getColonyHousingCap,
  getColonySurveyFarmBoostPct,
  getStarbaseModuleCost,
} from '../game/engine';
import {
  COLONY_CHARTERS,
  COLONY_LANDING_SITES,
  ORBITAL_REFINERY_RECIPES,
  STARBASE_MEGAPROJECTS,
  createInitialDistricts,
  getDistrictSynergySummary,
  getResourceLabel,
} from '../game/livingGalaxySystems';
import { getEffectiveRankIndex } from '../game/varietySystems';
import {
  ChiefDelegation,
  ChiefDirective,
  Colonist,
  ColonyBuildingId,
  ColonyChief,
  ColonyPerkId,
  CropId,
  ExportTradeItemId,
  GameState,
  MainTab,
  MegaprojectId,
  RepairFeePolicy,
  StarbaseModuleId,
  TaxPolicy,
} from '../game/types';
import { ColonyExportAutoTrade } from './ColonyExportAutoTrade';
import { ColonyProductionModule } from './ColonyProductionModule';
import { ColonyProjectedChart } from './ColonyProjectedChart';
import { PerksUpgradePanel } from './PerksUpgradePanel';
import { PlanetarySurveySection } from './PlanetarySurveySection';
import { ResilientImage } from './ResilientImage';

interface ColonyViewProps {
  state: GameState;
  onNavigate: (tab: MainTab) => void;
  onLeaveStarfleet: () => void;
  onPlantCrop: (plotId: string, cropId: CropId) => void;
  onHarvestPlot: (plotId: string) => void;
  onUpgradePlot: (plotId: string, upgrade: 'irrigated' | 'greenhouse') => void;
  onBuildColonyStructure: (buildingId: ColonyBuildingId) => void;
  onInviteColonist: (colonist: Colonist) => void;
  onHostFestival: () => void;
  onAppointChief: (chief: ColonyChief) => void;
  onSetDirective: (directive: ChiefDirective) => void;
  onToggleDelegation: (key: keyof ChiefDelegation) => void;
  onSetTreasurySplit: (pct: number) => void;
  onTransferTreasury: (direction: 'deposit' | 'withdraw', amount: number) => void;
  onBuildStarbase: (name: string) => void;
  onUpgradeStarbaseModule: (modId: StarbaseModuleId) => void;
  onSetStarbasePolicies: (taxPolicy: TaxPolicy, repairPolicy: RepairFeePolicy) => void;
  onHomeRepairShip: () => void;
  onUpgradeSecondaryColony: (secId: string) => void;
  onToggleSecondaryCargoRoute: (secId: string) => void;
  onBefriendPerson: (person: { name: string; species: string; roleTitle: string; source: 'crew' | 'colonist' | 'fleet' }) => void;
  onRunPlanetarySurvey: () => void;
  onToggleExportItem: (itemId: ExportTradeItemId) => void;
  onAdjustExportReserve: (itemId: ExportTradeItemId, delta: number) => void;
  onToggleCropAutoExport: (cropId: CropId) => void;
  onSetAllExportItems: (enabled: boolean) => void;
  onUpgradeColonyPerk: (perkId: ColonyPerkId, steps: number) => void;
  onBuildInDistrict: (slotId: string, buildingId: ColonyBuildingId) => void;
  onAdvanceTerraforming: () => void;
  onResolveColonyRequest: (choiceId: string) => void;
  onCompleteStarbaseContract: (contractId: string) => void;
  onRunOrbitalRefinery: (recipeId: string) => void;
  onInvestMegaproject: (projectId: MegaprojectId) => void;
}

const WEATHER_FR: Record<string, string> = {
  'Clear Skies': 'Ciel dégagé',
  'Solar Bloom': 'Floraison solaire',
  Monsoon: 'Mousson',
  'Dust Storm': 'Tempête de poussière',
};

export function ColonyView({
  state,
  onNavigate,
  onLeaveStarfleet,
  onPlantCrop,
  onHarvestPlot,
  onUpgradePlot,
  onBuildColonyStructure,
  onInviteColonist,
  onHostFestival,
  onAppointChief,
  onSetDirective,
  onToggleDelegation,
  onSetTreasurySplit,
  onTransferTreasury,
  onBuildStarbase,
  onUpgradeStarbaseModule,
  onSetStarbasePolicies,
  onHomeRepairShip,
  onUpgradeSecondaryColony,
  onToggleSecondaryCargoRoute,
  onBefriendPerson,
  onRunPlanetarySurvey,
  onToggleExportItem,
  onAdjustExportReserve,
  onToggleCropAutoExport,
  onSetAllExportItems,
  onUpgradeColonyPerk,
  onBuildInDistrict,
  onAdvanceTerraforming,
  onResolveColonyRequest,
  onCompleteStarbaseContract,
  onRunOrbitalRefinery,
  onInvestMegaproject,
}: ColonyViewProps) {
  const [subTab, setSubTab] = useState<'village' | 'perks' | 'chief' | 'starbase' | 'network'>('village');
  const [selectedCrop, setSelectedCrop] = useState<CropId>('terran_wheat');
  const [stationNameInput, setStationNameInput] = useState('');
  const [selectedDistrictBld, setSelectedDistrictBld] = useState<ColonyBuildingId>('farm_hub');

  const { colony, officer, resources } = state;

  if (!colony) {
    const canColonizeNow =
      officer.careerMode === 'INDEPENDENT_PIONEER' || getEffectiveRankIndex(officer) >= 6;
    return (
      <div className="rounded-xl border border-[#243047] bg-[#121826] overflow-hidden">
        <div className="relative h-56">
          <ResilientImage
            src={ASSETS.colony}
            alt="Vallée planétaire inexplorée"
            className="w-full h-full object-cover"
            fallbackTitle="Revendiquez votre monde"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121826] via-[#121826]/65 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <p className="text-xs font-medium text-[#34D399]">Colonisation planétaire &amp; Base stellaire orbitale</p>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mt-1">
              {!canColonizeNow
                ? 'Atteignez Capitaine ou passez en Capitaine Libre pour fonder une colonie'
                : 'Revendiquez une planète vivante pour fonder votre colonie'}
            </h1>
          </div>
        </div>
        <div className="p-6 space-y-4">
          {!canColonizeNow ? (
            <>
              <div className="rounded-lg border border-[#E5A93B]/40 bg-[#1B1810] p-4 flex items-start gap-3">
                <Lock className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#E5A93B]">Deux voies pour coloniser</p>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    Vous pouvez soit monter au grade de <strong>Capitaine</strong> dans Starfleet pour fonder une
                    colonie officielle sans quitter la Flotte, soit passer dès maintenant en{' '}
                    <strong>Capitaine Libre (Sans Grade)</strong> pour revendiquer immédiatement une planète.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onLeaveStarfleet}
                  className="px-5 py-2.5 rounded-lg bg-[#34D399] text-[#0B0E17] text-sm font-semibold hover:bg-[#4ADE80] inline-flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Passer en Capitaine Libre &amp; coloniser dès maintenant
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('starmap')}
                  className="px-4 py-2.5 rounded-lg border border-[#243047] bg-[#182133] text-[#E6ECF5] text-sm font-semibold hover:border-[#E5A93B] inline-flex items-center gap-2"
                >
                  <Compass className="w-4 h-4" />
                  Explorer les planètes sur la Carte
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-2xl">
                Vous êtes désormais <strong>Pionnier indépendant</strong> ! Ouvrez la Carte stellaire et sélectionnez
                une planète habitable reconnue (comme <strong>New Eden IV</strong>, <strong>Pelagia Atoll</strong> ou{' '}
                <strong>Aurelia Prime</strong>), puis cliquez sur <strong>Déployer la balise coloniale</strong>.
                Construisez ensuite vos abris, cultivez des exo-plantes, invitez des colons, nommez un Chef de colonie
                pour gouverner en autonomie et bâtissez votre Base stellaire orbitale pour percevoir des taxes d’amarrage
                et des frais de réparation.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('starmap')}
                className="px-5 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-semibold hover:bg-[#F0BA52] inline-flex items-center gap-2"
              >
                <Compass className="w-4 h-4" />
                Explorer les planètes sur la Carte
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const tier = SETTLEMENT_TIERS[colony.tierIndex];
  const nextTier = SETTLEMENT_TIERS[colony.tierIndex + 1];
  const housingCap = getColonyHousingCap(colony);
  const sb = colony.starbase;
  const siteDef = COLONY_LANDING_SITES.find((s) => s.id === colony.landingSite) || COLONY_LANDING_SITES[0];
  const charterDef = COLONY_CHARTERS.find((c) => c.id === colony.charter) || COLONY_CHARTERS[0];
  const districts =
    colony.districts && colony.districts.length > 0
      ? colony.districts
      : createInitialDistricts(colony.biome, colony.landingSite);
  const districtSynergy = getDistrictSynergySummary(districts);
  const terraPct = colony.terraformingProgress || 0;
  const terraCreditCost = 850 + Math.floor(terraPct / 10) * 180;

  return (
    <div className="space-y-6">
      {/* Visual Colony / Starbase Header */}
      <div className="relative rounded-xl overflow-hidden border border-[#243047] bg-[#121826]">
        <ResilientImage
          src={subTab === 'starbase' ? ASSETS.starbase : ASSETS.colony}
          alt={subTab === 'starbase' ? 'Baie d’amarrage de la Base orbitale' : `Village ${colony.colonyName}`}
          className="w-full h-44 object-cover"
          fallbackTitle={colony.colonyName}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E17] via-[#0B0E17]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#34D399]">
              {colony.planetName} · {BIOME_LABELS[colony.biome].name} · {siteDef.name} · Charte : {charterDef.name}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mt-0.5">
              {colony.colonyName}{' '}
              <span className="text-base font-medium text-[#E5A93B]">
                · {tier.name} · Niv. {colony.level ?? 1} · Météo : {WEATHER_FR[colony.weather] || colony.weather}
              </span>
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#E6ECF5]">
            <span>Pop {colony.colonists.length}/{housingCap}</span>
            <span>Vivres {colony.foodStock}</span>
            <span className="text-[#34D399]">Moral {colony.morale}%</span>
            <span className="text-[#38BDF8]">Sécurité {colony.security}%</span>
            <span className="text-[#E5A93B]">Trésor {colony.treasury.toLocaleString('fr-FR')} CR</span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#121826] border border-[#243047]">
          <button
            type="button"
            onClick={() => setSubTab('village')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'village' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Sprout className="w-3.5 h-3.5" />
            Village &amp; Exo-fermes
          </button>
          <button
            type="button"
            onClick={() => setSubTab('chief')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'chief' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Chef &amp; Rapports ({colony.reports.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('starbase')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'starbase' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            Base orbitale {sb ? `(${sb.lastDockedVessels.length})` : '(Construire)'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('perks')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'perks' ? 'bg-[#182133] text-[#34D399]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Atouts coloniaux (1–100){(colony.perkPoints ?? 0) > 0 ? ` · ${colony.perkPoints}` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('network')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'network' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            Réseau colonial ({1 + state.secondaryColonies.length}/3)
          </button>
        </div>

        {nextTier && (
          <p className="text-xs text-[#94A3B8]">
            Prochaine évolution : <strong className="text-[#F8FAFC]">{nextTier.name}</strong> ({nextTier.minPop} colons,{' '}
            {nextTier.minBuildings} niveaux de bâtiments)
          </p>
        )}
      </div>

      {/* SUB-TAB PERKS: COLONY PERKS LEVEL 1-100 */}
      {subTab === 'perks' && (
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5">
          <PerksUpgradePanel
            state={state}
            lockScope="colony"
            onUpgradeOfficerPerk={() => {}}
            onUpgradeColonyPerk={onUpgradeColonyPerk}
          />
        </section>
      )}

      {/* SUB-TAB 1: SURFACE VILLAGE, DISTRICTS, TERRAFORMATION & EXO-FARMS */}
      {subTab === 'village' && (
        <div className="space-y-6">
          {/* Requête mensuelle du Gouverneur (Impact Colonie & Bourse) */}
          {colony.activeRequest && (
            <section className="rounded-xl border border-[#E5A93B]/60 bg-[#1A160E] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-[#E5A93B]">
                    Requête de surface · {colony.activeRequest.speaker}
                  </p>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC] mt-0.5">
                    {colony.activeRequest.title}
                  </h2>
                </div>
                <span className="text-xs text-[#38BDF8] font-medium">Effet Papillon actif</span>
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">{colony.activeRequest.description}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {colony.activeRequest.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onResolveColonyRequest(ch.id)}
                    className="text-left p-3.5 rounded-lg border border-[#243047] hover:border-[#E5A93B] bg-[#121826] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-bold text-[#F8FAFC]">{ch.label}</p>
                    <p className="text-[11px] text-[#38BDF8] font-mono mt-1">{ch.hint}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Carte des 6 Districts de Surface + Terraformation */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <section className="xl:col-span-8 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                    Carte des 6 Districts de surface &amp; Synergies de terrain
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Placez vos bâtiments sur le bon relief (Ferme sur Plaine, Extracteur sur Cristal, Cantina sur Côte, Dôme sur Ruines, Tourelle sur Colline).
                  </p>
                </div>
                <select
                  value={selectedDistrictBld}
                  onChange={(e) => setSelectedDistrictBld(e.target.value as ColonyBuildingId)}
                  className="rounded-lg border border-[#243047] bg-[#0B0E17] px-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#E5A93B]"
                >
                  {COLONY_BUILDING_LIST.map((b) => (
                    <option key={b.id} value={b.id}>
                      Construire : {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {districts.map((slot) => {
                  const targetBldId = slot.buildingId || selectedDistrictBld;
                  const bldDef = COLONY_BUILDING_LIST.find((b) => b.id === targetBldId)!;
                  const nextLvl = slot.level + 1;
                  const creditCost = Math.round(bldDef.baseCredits * (0.75 + nextLvl * 0.45));
                  const durCost = Math.max(1, Math.round(bldDef.baseDuranium * (0.6 + nextLvl * 0.35)));
                  const canAfford =
                    slot.level < 4 &&
                    colony.treasury + officer.credits >= creditCost &&
                    resources.duranium >= durCost;

                  return (
                    <div
                      key={slot.id}
                      className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#CBD5E1]">{slot.label}</span>
                          <span className="uppercase tracking-wider font-mono text-[#38BDF8]">
                            {slot.terrain}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#F8FAFC] mt-1">
                          {slot.buildingId
                            ? `${bldDef.name} · Niv. ${slot.level}/4`
                            : 'Parcelle vierge'}
                        </p>
                      </div>
                      {slot.level >= 4 ? (
                        <span className="text-[11px] font-semibold text-[#34D399]">District maximal</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuildInDistrict(slot.id, targetBldId)}
                          className="w-full min-h-[38px] py-1.5 px-2.5 rounded-md bg-[#182133] hover:bg-[#243047] disabled:opacity-40 border border-[#334155] text-[11px] font-semibold text-[#E5A93B] cursor-pointer"
                        >
                          {slot.buildingId ? `Améliorer Niv.${nextLvl}` : `Bâtir ${bldDef.name}`} · {creditCost} CR, {durCost} Dur
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {districtSynergy.activeSynergies.length > 0 && (
                <div className="rounded-lg border border-[#34D399]/35 bg-[#0D1E1D] px-3.5 py-2.5 text-xs text-[#A7F3D0] space-y-1">
                  <p className="font-bold text-[#34D399]">Synergies de districts actives :</p>
                  <p className="text-[11px] leading-relaxed">
                    {districtSynergy.activeSynergies.join(' · ')}
                  </p>
                </div>
              )}
            </section>

            {/* Terraformation Planétaire */}
            <section className="xl:col-span-4 rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                    Terraformation planétaire
                  </h2>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#34D399]">
                    {terraPct} %
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Ensemencez l’atmosphère pour stabiliser le climat vers « Floraison solaire », accroître la fertilité et propulser l’action Hélios Bio en Bourse.
                </p>
                <div className="h-2.5 rounded-full bg-[#0B0E17] border border-[#1E293B] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#38BDF8] to-[#34D399] transition-all duration-300"
                    style={{ width: `${terraPct}%` }}
                  />
                </div>
                <div className="text-xs text-[#CBD5E1] font-mono tabular-nums">
                  Charte : {charterDef.name} ({charterDef.bonusText})
                </div>
              </div>

              {terraPct >= 100 ? (
                <div className="rounded-lg border border-[#34D399]/40 bg-[#0D1E1D] p-3 text-xs font-semibold text-[#34D399]">
                  Monde-Paradis achevé : atmosphère optimale et climat stabilisé !
                </div>
              ) : (
                <button
                  type="button"
                  disabled={officer.credits < terraCreditCost || resources.biosamples < 3}
                  onClick={onAdvanceTerraforming}
                  className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#34D399] hover:bg-[#4ADE80] disabled:opacity-40 text-[#0B0E17] text-xs font-bold cursor-pointer"
                >
                  Lancer un cycle de terraformation ({terraCreditCost.toLocaleString('fr-FR')} CR · 3 Bio)
                </button>
              )}
            </section>
          </div>

          <ColonyProductionModule
            state={state}
            onBuildColonyStructure={onBuildColonyStructure}
          />

          <ColonyProjectedChart
            state={state}
            onBuildColonyStructure={onBuildColonyStructure}
            onInviteColonist={onInviteColonist}
            onToggleDelegation={onToggleDelegation}
            onOpenChiefTab={() => setSubTab('chief')}
          />

          <PlanetarySurveySection
            state={state}
            onRunPlanetarySurvey={onRunPlanetarySurvey}
          />

          <ColonyExportAutoTrade
            state={state}
            onToggleExportItem={onToggleExportItem}
            onAdjustExportReserve={onAdjustExportReserve}
            onToggleCropAutoExport={onToggleCropAutoExport}
            onSetAllExportItems={onSetAllExportItems}
          />

          {/* Exo-Farming Plots */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Parcelles d’exo-agriculture ({colony.farms.length} actives
                  {getColonySurveyFarmBoostPct(colony) > 0
                    ? ` · +${getColonySurveyFarmBoostPct(colony)}% bonus d’étude`
                    : ''}
                  )
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Sélectionnez une semence, plantez sur les parcelles libres et récoltez chaque mois (ou nommez un Chef pour récolter et replanter automatiquement).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {CROP_LIST.map((crop) => (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => setSelectedCrop(crop.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      selectedCrop === crop.id
                        ? 'border-[#34D399] bg-[#132624] text-[#34D399]'
                        : 'border-[#243047] bg-[#0F1422] text-[#CBD5E1] hover:border-[#3A4D6F]'
                    }`}
                  >
                    {crop.name} ({crop.seedCost} CR)
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {colony.farms.map((plot, idx) => {
                const crop = plot.cropId ? CROPS[plot.cropId] : null;
                const ready = Boolean(crop && plot.progress >= plot.requiredTurns);
                const pct = crop ? Math.min(100, Math.round((plot.progress / plot.requiredTurns) * 100)) : 0;

                return (
                  <div
                    key={plot.id}
                    className={`p-4 rounded-lg border space-y-3 ${
                      ready
                        ? 'border-[#34D399] bg-[#122624]'
                        : 'border-[#243047] bg-[#182133]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F8FAFC]">Parcelle {idx + 1}</span>
                      <span className="text-[#94A3B8]">
                        {plot.greenhouse ? 'Biodôme' : plot.irrigated ? 'Irriguée' : 'Sol standard'}
                      </span>
                    </div>

                    {crop ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#34D399]">{crop.name}</span>
                          <span className="font-mono tabular-nums text-[#CBD5E1]">
                            {ready ? 'Prête à récolter' : `Maturation ${pct}%`}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#0B0E17] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#34D399]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {ready && (
                          <button
                            type="button"
                            onClick={() => onHarvestPlot(plot.id)}
                            className="w-full py-2 rounded-md bg-[#34D399] text-[#0B0E17] text-xs font-semibold hover:bg-[#4ADE80]"
                          >
                            Récolter (+Vivres &amp; Crédits)
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={officer.credits < CROPS[selectedCrop].seedCost}
                        onClick={() => onPlantCrop(plot.id, selectedCrop)}
                        className="w-full py-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40"
                      >
                        Semer : {CROPS[selectedCrop].name} ({CROPS[selectedCrop].seedCost} CR)
                      </button>
                    )}

                    <div className="flex items-center gap-2 pt-1 border-t border-[#243047]">
                      {!plot.irrigated && (
                        <button
                          type="button"
                          disabled={officer.credits < 450 || resources.duranium < 2}
                          onClick={() => onUpgradePlot(plot.id, 'irrigated')}
                          className="flex-1 py-1.5 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#38BDF8] hover:border-[#38BDF8] disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <Droplets className="w-3 h-3" />
                          Irriguer (450 CR, 2 Dur)
                        </button>
                      )}
                      {plot.irrigated && !plot.greenhouse && (
                        <button
                          type="button"
                          disabled={officer.credits < 950 || resources.tritanium < 3}
                          onClick={() => onUpgradePlot(plot.id, 'greenhouse')}
                          className="flex-1 py-1.5 rounded-md border border-[#243047] bg-[#0F1422] text-[11px] font-medium text-[#34D399] hover:border-[#34D399] disabled:opacity-40"
                        >
                          Biodôme (950 CR, 3 Tri)
                        </button>
                      )}
                      {plot.greenhouse && (
                        <span className="text-[11px] text-[#34D399]">Serre max (+50% vitesse)</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Village & Colony Buildings */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#E5A93B]" />
                  Structures de la colonie
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Construisez directement avec vos ressources ou laissez votre Chef de colonie améliorer automatiquement avec le Trésor communautaire.
                </p>
              </div>
              <button
                type="button"
                disabled={officer.credits < 350}
                onClick={onHostFestival}
                className="px-3.5 py-2 rounded-lg border border-[#243047] bg-[#182133] text-xs font-semibold text-[#34D399] hover:border-[#34D399] disabled:opacity-40"
              >
                Fête des récoltes (350 CR · +14 Moral)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COLONY_BUILDING_LIST.map((b) => {
                const lvl = colony.buildings[b.id];
                const maxed = lvl >= b.maxLevel;
                const cost = getColonyBuildingCost(b.id, lvl);
                const canAfford =
                  !maxed &&
                  officer.credits >= cost.credits &&
                  resources.duranium >= cost.duranium &&
                  resources.tritanium >= cost.tritanium;

                return (
                  <div
                    key={b.id}
                    className="p-4 rounded-lg border border-[#243047] bg-[#182133] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#F8FAFC]">{b.name}</h3>
                        <span className="font-mono tabular-nums text-xs text-[#E5A93B]">
                          Niv. {lvl}/{b.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8]">{b.summary}</p>
                    </div>
                    {maxed ? (
                      <p className="text-xs font-medium text-[#34D399]">Niveau maximum atteint</p>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuildColonyStructure(b.id)}
                        className="w-full py-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40 flex items-center justify-center gap-1.5"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        {lvl === 0 ? 'Construire' : `Améliorer Niv. ${lvl + 1}`} · {cost.credits.toLocaleString('fr-FR')} CR, {cost.duranium} Dur, {cost.tritanium} Tri
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Colonist Roster & Invitation Board */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#38BDF8]" />
                Colons ({colony.colonists.length}/{housingCap} places)
              </h2>
              <span className="text-xs text-[#94A3B8]">Construisez des pavillons pour augmenter la capacité</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Current Settlers */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#CBD5E1]">Citoyens actifs</h3>
                <div className="divide-y divide-[#243047] rounded-lg border border-[#243047] bg-[#0F1422] max-h-60 overflow-y-auto">
                  {colony.colonists.map((col) => {
                    const alreadyBond = state.relationships.some((r) => r.name === col.name);
                    return (
                      <div key={col.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F8FAFC] truncate">{col.name}</p>
                          <p className="text-[#94A3B8] truncate">
                            {COLONIST_ROLE_LABELS[col.role]} · Niv. {col.skill} · {col.origin}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-[#34D399]">{col.happiness}%</span>
                          {!alreadyBond && (
                            <button
                              type="button"
                              onClick={() =>
                                onBefriendPerson({
                                  name: col.name,
                                  species: col.origin,
                                  roleTitle: `${COLONIST_ROLE_LABELS[col.role]} (${colony.colonyName})`,
                                  source: 'colonist',
                                })
                              }
                              className="px-2 py-1 rounded-md border border-[#243047] bg-[#182133] text-[11px] font-medium text-[#38BDF8] hover:border-[#38BDF8] flex items-center gap-1"
                            >
                              <Heart className="w-3 h-3" />
                              Se lier
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Invite New Colonists */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#CBD5E1]">Inviter des pionniers de la station</h3>
                <div className="space-y-2">
                  {state.colonistCandidates.map((cand) => {
                    const inviteCost = 220 + cand.skill * 40;
                    const full = colony.colonists.length >= housingCap;
                    return (
                      <div
                        key={cand.id}
                        className="p-3 rounded-lg border border-[#243047] bg-[#182133] flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#F8FAFC]">{cand.name}</p>
                          <p className="text-[#94A3B8]">
                            {COLONIST_ROLE_LABELS[cand.role]} · Niv. {cand.skill} · {cand.origin}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={full || officer.credits < inviteCost}
                          onClick={() => onInviteColonist(cand)}
                          className="px-3 py-1.5 rounded-md bg-[#34D399] text-[#0B0E17] font-semibold hover:bg-[#4ADE80] disabled:opacity-40 whitespace-nowrap shrink-0"
                        >
                          {full ? 'Complet' : `Inviter (${inviteCost} CR)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: COLONY CHIEF, AUTONOMY & SUBSPACE REPORTS */}
      {subTab === 'chief' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Appointed Chief & Directives */}
            <section className="lg:col-span-6 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#E5A93B]" />
                Chef de colonie nommé
              </h2>

              {colony.chief ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-[#E5A93B]/50 bg-[#182133] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-[#F8FAFC]">Chef {colony.chief.name}</h3>
                      <span className="font-mono tabular-nums text-xs text-[#E5A93B]">
                        Niv. {colony.chief.skill} · {colony.chief.salary} CR/m
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#34D399]">
                      {CHIEF_ARCHETYPES[colony.chief.archetype].title} · {colony.chief.traitLabel}
                    </p>
                    <p className="text-xs text-[#CBD5E1]">
                      {CHIEF_ARCHETYPES[colony.chief.archetype].summary}
                    </p>
                  </div>

                  {/* Standing Directive Selector */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#CBD5E1]">Directive autonome permanente</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {CHIEF_DIRECTIVES.map((dir) => (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => onSetDirective(dir.id)}
                          className={`p-2.5 rounded-lg border text-left transition-colors ${
                            colony.chief?.directive === dir.id
                              ? 'border-[#E5A93B] bg-[#182133]'
                              : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#F8FAFC]">{dir.label}</p>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5">{dir.summary}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Aucun Chef de colonie nommé pour l’instant. Nommez un responsable ci-dessous pour récolter automatiquement les cultures mûres, bâtir des logements et des défenses avec le Trésor communautaire pendant vos voyages, et transmettre des rapports subspatiaux mensuels.
                </p>
              )}

              {/* Community Treasury Controls */}
              <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F8FAFC]">Trésor communautaire</span>
                  <span className="font-mono tabular-nums text-base font-bold text-[#E5A93B]">
                    {colony.treasury.toLocaleString('fr-FR')} CR
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>Répartition des revenus orbitaux</span>
                    <span className="font-mono text-[#E6ECF5]">
                      {colony.treasurySplitPct}% Colonie / {100 - colony.treasurySplitPct}% Personnel
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[30, 50, 70, 90].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => onSetTreasurySplit(pct)}
                        className={`flex-1 py-1.5 rounded-md text-xs font-mono border ${
                          colony.treasurySplitPct === pct
                            ? 'border-[#E5A93B] bg-[#182133] text-[#E5A93B]'
                            : 'border-[#243047] bg-[#0B0E17] text-[#94A3B8]'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={officer.credits < 500}
                    onClick={() => onTransferTreasury('deposit', 500)}
                    className="flex-1 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-xs font-medium text-[#34D399] hover:border-[#34D399] disabled:opacity-40"
                  >
                    Déposer +500 CR
                  </button>
                  <button
                    type="button"
                    disabled={colony.treasury < 500}
                    onClick={() => onTransferTreasury('withdraw', 500)}
                    className="flex-1 py-1.5 rounded-md border border-[#243047] bg-[#182133] text-xs font-medium text-[#E5A93B] hover:border-[#E5A93B] disabled:opacity-40"
                  >
                    Retirer 500 CR
                  </button>
                </div>
              </div>
            </section>

            {/* Chief Candidates Board */}
            <section className="lg:col-span-6 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  {colony.chief ? 'Remplacer le Chef de colonie' : 'Nommer un Chef de colonie'}
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Les candidats se renouvellent chaque mois. Leur salaire est prélevé directement sur le Trésor communautaire.
                </p>
              </div>
              <div className="space-y-3">
                {state.chiefCandidates.map((cand) => {
                  const def = CHIEF_ARCHETYPES[cand.archetype];
                  const appointCost = 400;
                  return (
                    <div
                      key={cand.id}
                      className="p-4 rounded-lg border border-[#243047] bg-[#182133] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#F8FAFC]">{cand.name}</p>
                          <p className="text-xs text-[#34D399]">
                            {def.title} · {cand.traitLabel}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-xs text-[#94A3B8]">
                          Niv. {cand.skill} · {cand.salary} CR/m
                        </span>
                      </div>
                      <p className="text-xs text-[#CBD5E1]">{def.summary}</p>
                      <button
                        type="button"
                        disabled={officer.credits < appointCost}
                        onClick={() => onAppointChief(cand)}
                        className="w-full py-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40"
                      >
                        Nommer Chef ({appointCost} CR de charte)
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Chronological Subspace Colony Progress Reports */}
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-[#34D399]" />
              Rapports subspatiaux d’avancement colonial
            </h2>
            {colony.reports.length === 0 ? (
              <p className="text-sm text-[#94A3B8] py-4">
                Aucun rapport transmis pour le moment. Avancez d’un mois pour recevoir votre première dépêche mensuelle.
              </p>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {colony.reports.map((rep) => (
                  <article
                    key={rep.id}
                    className="p-4 rounded-lg border border-[#243047] bg-[#0F1422] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#E5A93B]">
                        DS {rep.stardate} · Transmis par {rep.chiefName}
                      </span>
                      <span className="font-mono tabular-nums text-[#94A3B8]">
                        {rep.settlementTierName} · Météo : {WEATHER_FR[rep.weatherNote] || rep.weatherNote} · Moral {rep.morale}%
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#E6ECF5]">
                      {rep.autonomousActions.map((act, i) => (
                        <li key={i}>• {act}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-[#243047] text-xs font-mono tabular-nums text-[#94A3B8]">
                      <span>Vivres +{rep.foodProduced} / -{rep.foodConsumed}</span>
                      {rep.populationDelta > 0 && <span className="text-[#34D399]">+{rep.populationDelta} colon</span>}
                      {rep.starbaseSummary && (
                        <span className="text-[#38BDF8]">
                          Base : {rep.starbaseSummary.vesselsDocked} vaisseaux · Quai {rep.starbaseSummary.dockingTotal} · Taxe{' '}
                          {rep.starbaseSummary.taxTotal} · Répar. {rep.starbaseSummary.repairTotal} CR (Trésor +
                          {rep.starbaseSummary.toTreasury}, Vous +{rep.starbaseSummary.toOfficer})
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 3: ORBITAL STARBASE (DOCKING TRAFFIC, TAXES & REPAIR FEES) */}
      {subTab === 'starbase' && (
        <div className="space-y-6">
          {!sb ? (
            <section className="rounded-xl border border-[#243047] bg-[#121826] p-6 space-y-4">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                  Construire votre Base stellaire orbitale personnelle
                </h2>
                <p className="text-sm text-[#CBD5E1] max-w-2xl leading-relaxed">
                  Mettez en orbite une station permanente au-dessus de {colony.planetName}. Chaque mois, des cargos,
                  courriers et vaisseaux endommagés s’amarrent à vos quais — versant{' '}
                  <strong>droits d’amarrage, taxes commerciales et frais de réparation / ravitaillement</strong> directement
                  dans votre Trésor communautaire et votre compte personnel.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                <input
                  type="text"
                  maxLength={28}
                  value={stationNameInput}
                  onChange={(e) => setStationNameInput(e.target.value)}
                  placeholder={`${colony.colonyName} Orbitale`}
                  className="rounded-lg border border-[#243047] bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#E5A93B]"
                />
                <button
                  type="button"
                  disabled={
                    officer.credits < 4200 ||
                    resources.duranium < 14 ||
                    resources.tritanium < 14 ||
                    resources.isolinear < 6
                  }
                  onClick={() => onBuildStarbase(stationNameInput)}
                  className="px-4 py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-sm font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Lancer la Base stellaire orbitale
                </button>
              </div>
              <p className="text-xs font-mono tabular-nums text-[#94A3B8]">
                Coût de construction : 4 200 CR · 14 Duranium ({resources.duranium}) · 14 Tritanium ({resources.tritanium}) · 6 Isolinéaires ({resources.isolinear})
              </p>
            </section>
          ) : (
            <>
              {/* Starbase Overview & Policy Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#F8FAFC]">{sb.name}</h2>
                      <p className="text-xs text-[#94A3B8]">
                        Réputation de la station <strong className="font-mono text-[#38BDF8]">{sb.reputation}/100</strong> ·
                        Revenus cumulés{' '}
                        <strong className="font-mono text-[#E5A93B]">{sb.lifetimeRevenue.toLocaleString('fr-FR')} CR</strong>
                      </p>
                    </div>
                    {state.ship && (
                      <button
                        type="button"
                        onClick={onHomeRepairShip}
                        className="px-3.5 py-2 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-semibold hover:bg-[#4ADE80] flex items-center gap-1.5"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        Réparation &amp; plein gratuits
                      </button>
                    )}
                  </div>

                  {/* Tax Policy */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#CBD5E1]">Politique d’amarrage &amp; taxes commerciales</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {TAX_POLICIES.map((pol) => (
                        <button
                          key={pol.id}
                          type="button"
                          onClick={() => onSetStarbasePolicies(pol.id, sb.repairPolicy)}
                          className={`p-3 rounded-lg border text-left transition-colors ${
                            sb.taxPolicy === pol.id
                              ? 'border-[#E5A93B] bg-[#182133]'
                              : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#F8FAFC]">{pol.label}</p>
                          <p className="text-[11px] text-[#94A3B8] mt-1">{pol.summary}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Repair Fee Policy */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#CBD5E1]">Tarification des réparations &amp; du carburant</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {REPAIR_POLICIES.map((pol) => (
                        <button
                          key={pol.id}
                          type="button"
                          onClick={() => onSetStarbasePolicies(sb.taxPolicy, pol.id)}
                          className={`p-3 rounded-lg border text-left transition-colors ${
                            sb.repairPolicy === pol.id
                              ? 'border-[#38BDF8] bg-[#182133]'
                              : 'border-[#243047] bg-[#0F1422] hover:border-[#3A4D6F]'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#F8FAFC]">{pol.label}</p>
                          <p className="text-[11px] text-[#94A3B8] mt-1">{pol.summary}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Live Docked Vessels Traffic Ledger */}
                <section className="lg:col-span-5 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
                      Vaisseaux amarrés le mois dernier
                    </h2>
                    <span className="font-mono tabular-nums text-xs text-[#E5A93B]">
                      {sb.lastDockedVessels.length} navire{sb.lastDockedVessels.length > 1 ? 's' : ''}
                    </span>
                  </div>

                  {sb.lastDockedVessels.length === 0 ? (
                    <p className="text-xs text-[#94A3B8] py-6">
                      Les baies d’amarrage sont ouvertes et diffusent leurs balises. Avancez d’un mois pour accueillir votre première vague de vaisseaux visiteurs !
                    </p>
                  ) : (
                    <div className="divide-y divide-[#243047] overflow-y-auto max-h-[300px] pr-1">
                      {sb.lastDockedVessels.map((v) => (
                        <div key={v.id} className="py-2.5 space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#F8FAFC]">
                              {v.shipName} <span className="font-normal text-[#94A3B8]">· {v.shipType}</span>
                            </span>
                            <span className="font-mono tabular-nums font-bold text-[#34D399]">
                              +{v.totalRevenue} CR
                            </span>
                          </div>
                          <p className="font-mono tabular-nums text-[11px] text-[#94A3B8]">
                            Quai {v.dockingFee} · Taxe {v.tradeTax} · Répar. {v.repairFee}
                            {v.damageRepaired > 0 ? ` (${v.damageRepaired}% coque)` : ''} · Carb. {v.refuelFee}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Orbital Modules Expansion */}
              <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Modules de la Base stellaire orbitale
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {STARBASE_MODULE_LIST.map((mod) => {
                    const lvl = sb.modules[mod.id];
                    const maxed = lvl >= mod.maxLevel;
                    const cost = getStarbaseModuleCost(mod.id, lvl);
                    const canAfford =
                      !maxed &&
                      officer.credits >= cost.credits &&
                      resources.duranium >= cost.duranium &&
                      resources.tritanium >= cost.tritanium &&
                      resources.isolinear >= cost.isolinear;

                    return (
                      <div
                        key={mod.id}
                        className="p-4 rounded-lg border border-[#243047] bg-[#182133] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-[#F8FAFC]">{mod.name}</h3>
                            <span className="font-mono tabular-nums text-xs text-[#38BDF8]">
                              Mk {lvl}/{mod.maxLevel}
                            </span>
                          </div>
                          <p className="text-xs text-[#94A3B8]">{mod.summary}</p>
                        </div>
                        {maxed ? (
                          <p className="text-xs font-medium text-[#34D399]">Palier orbital maximum actif</p>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onUpgradeStarbaseModule(mod.id)}
                            className="w-full py-2 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40"
                          >
                            {lvl === 0 ? 'Construire' : `Améliorer Mk ${lvl + 1}`} · {cost.credits.toLocaleString('fr-FR')} CR,{' '}
                            {cost.duranium} Dur, {cost.tritanium} Tri, {cost.isolinear} Iso
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Contrats d'Amarrage & Raffinerie Orbitale */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-6 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                      Contrats d’amarrage du mois
                    </h2>
                    <span className="text-xs text-[#94A3B8]">Renouvelés chaque mois</span>
                  </div>
                  <div className="space-y-2.5">
                    {(sb.activeContracts || []).map((c) => {
                      const hasRes =
                        !c.costResource || resources[c.costResource.id] >= c.costResource.qty;
                      return (
                        <div
                          key={c.id}
                          className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-[#F8FAFC]">
                              {c.shipName} <span className="font-normal text-[#38BDF8]">· {c.factionLabel}</span>
                            </p>
                            <p className="text-[11px] text-[#94A3B8]">{c.summary}</p>
                            <p className="text-[11px] font-mono tabular-nums text-[#34D399]">
                              +{c.rewardCredits} CR · +{c.rewardXp} XP · +{c.rewardRep} Rép. station
                            </p>
                          </div>
                          {c.completed ? (
                            <span className="text-xs font-semibold text-[#34D399] shrink-0">Honoré</span>
                          ) : (
                            <button
                              type="button"
                              disabled={!hasRes}
                              onClick={() => onCompleteStarbaseContract(c.id)}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E5A93B] hover:bg-[#F0BA52] disabled:opacity-40 text-[#0B0E17] text-xs font-bold shrink-0 cursor-pointer"
                            >
                              {c.costResource
                                ? `Livrer ${c.costResource.qty} ${getResourceLabel(c.costResource.id)}`
                                : 'Accueillir'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="lg:col-span-6 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                      Raffinerie Orbitale
                    </h2>
                    <span className="font-mono tabular-nums text-xs text-[#38BDF8]">
                      {3 - (sb.refineryUsedThisMonth || 0)}/3 cycles restants ce mois
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {ORBITAL_REFINERY_RECIPES.map((rec) => {
                      const canCred = officer.credits >= (rec.inputCredits || 0);
                      const canRes = Object.entries(rec.inputRes).every(
                        ([k, q]) => !q || resources[k as keyof typeof resources] >= q
                      );
                      const canRun = (sb.refineryUsedThisMonth || 0) < 3 && canCred && canRes;
                      return (
                        <div
                          key={rec.id}
                          className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#F8FAFC]">{rec.name}</p>
                            <p className="text-[11px] text-[#94A3B8] mt-0.5">
                              Coût : {rec.inputLabel} → <strong className="text-[#34D399]">{rec.outputLabel}</strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!canRun}
                            onClick={() => onRunOrbitalRefinery(rec.id)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 disabled:opacity-40 border border-[#38BDF8]/40 text-[#38BDF8] text-xs font-bold shrink-0 cursor-pointer"
                          >
                            Raffiner
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* 5 Mégaprojets de Fin de Partie */}
              <section className="rounded-xl border border-[#E5A93B]/35 bg-[#121826] p-5 space-y-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                    Mégaprojets Orbitaux (Fin de Partie &amp; Chocs Boursiers Majeurs)
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Financez ces merveilles galactiques par tranches de 25 %. Chaque achèvement débloque un pouvoir permanent et déclenche un rallye boursier historique.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {STARBASE_MEGAPROJECTS.map((mp) => {
                    const prog = sb.megaprojects?.[mp.id] || 0;
                    const done = prog >= 100;
                    const canStep =
                      !done &&
                      officer.credits + colony.treasury >= mp.stepCredits &&
                      resources[mp.stepResource.id] >= mp.stepResource.qty;
                    return (
                      <div
                        key={mp.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          done
                            ? 'border-[#34D399]/50 bg-[#0F1E1E]'
                            : 'border-[#243047] bg-[#0F1422]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-[#F8FAFC]">{mp.name}</h3>
                            <span className="font-mono tabular-nums text-xs font-bold text-[#E5A93B]">
                              {prog} %
                            </span>
                          </div>
                          <p className="text-xs text-[#94A3B8]">{mp.summary}</p>
                          <p className="text-xs font-medium text-[#34D399]">{mp.effectText}</p>
                          <div className="h-2 rounded-full bg-[#0B0E17] border border-[#1E293B] overflow-hidden mt-1">
                            <div
                              className="h-full bg-gradient-to-r from-[#E5A93B] to-[#34D399] transition-all"
                              style={{ width: `${prog}%` }}
                            />
                          </div>
                        </div>

                        {done ? (
                          <span className="text-xs font-bold text-[#34D399]">Mégaprojet opérationnel</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canStep}
                            onClick={() => onInvestMegaproject(mp.id)}
                            className="w-full min-h-[40px] py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0BA52] disabled:opacity-40 text-[#0B0E17] text-xs font-bold cursor-pointer"
                          >
                            Financer +25 % ({mp.stepCredits.toLocaleString('fr-FR')} CR · {mp.stepResource.qty}{' '}
                            {getResourceLabel(mp.stepResource.id)})
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* SUB-TAB 4: MULTI-COLONY NETWORK & AUTOMATED CARGO ROUTES */}
      {subTab === 'network' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#243047] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Globe2 className="w-5 h-5 text-[#38BDF8]" />
                  Logistique multi-colonies &amp; Réseau cargo automatisé
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Revendiquez jusqu’à 2 avant-postes frontaliers spécialisés sur d’autres mondes habitables. Des navettes automatiques livrent vivres, minerais, bio-échantillons et recettes orbitales à votre Capitale chaque mois.
                </p>
              </div>
              {state.secondaryColonies.length < 2 && (
                <button
                  type="button"
                  onClick={() => onNavigate('starmap')}
                  className="px-3.5 py-2 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-semibold hover:bg-[#7DD3FC] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Revendiquer un avant-poste ({2 - state.secondaryColonies.length} restant{2 - state.secondaryColonies.length > 1 ? 's' : ''})
                </button>
              )}
            </div>

            {/* Capital Colony Hub Summary */}
            <div className="rounded-xl border border-[#E5A93B]/45 bg-[#182133] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#E5A93B]">Monde-Capitale</p>
                <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                  {colony.colonyName} · {colony.planetName}
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  {SETTLEMENT_TIERS[colony.tierIndex].name} · {colony.colonists.length} citoyens ·{' '}
                  {colony.starbase ? `Hub orbital : ${colony.starbase.name}` : 'Pas encore de Base orbitale'}
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#34D399]">
                {state.secondaryColonies.filter((s) => s.cargoRouteActive).length} route(s) cargo active(s)
              </span>
            </div>

            {/* Frontier Outposts Grid */}
            {state.secondaryColonies.length === 0 ? (
              <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-5 space-y-2 text-xs text-[#94A3B8]">
                <p className="font-semibold text-[#F8FAFC]">Aucun avant-poste frontalier revendiqué</p>
                <p className="leading-relaxed">
                  Visitez n’importe quelle autre planète habitable reconnue sur la Carte stellaire (comme Pelagia Atoll, Aurelia Prime ou Cryos Station) pour déployer un agri-monde, un avant-poste minier de dilithium ou une station de recherche exo-biologique.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.secondaryColonies.map((out) => {
                  const specDef = SECONDARY_COLONY_SPECS[out.specialization];
                  const upgradeCredits = 950 * out.level;
                  const upgradeDur = 4 * out.level;
                  const canUpgrade =
                    out.level < 5 && officer.credits >= upgradeCredits && resources.duranium >= upgradeDur;

                  return (
                    <div
                      key={out.id}
                      className="p-4 rounded-xl border border-[#243047] bg-[#182133] flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[#38BDF8]">{specDef.label}</p>
                            <h3 className="font-display text-base font-bold text-[#F8FAFC]">{out.name}</h3>
                            <p className="text-xs text-[#94A3B8]">
                              {out.planetName} · {BIOME_LABELS[out.biome].name}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-[#E5A93B]">
                            Niv. {out.level}/5
                          </span>
                        </div>

                        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3 space-y-1 text-xs">
                          <div className="flex items-center justify-between font-mono tabular-nums text-[#CBD5E1]">
                            <span>Colons : {out.settlers}</span>
                            <span>Fertilité {out.fertility}% · Minerais {out.minerals}%</span>
                          </div>
                          <p className="text-[11px] text-[#34D399]">{specDef.baseOutputText}</p>
                          {colony.starbase && out.cargoRouteActive && (
                            <p className="text-[11px] text-[#E5A93B]">
                              Bonus de route orbitale : +{(140 * out.level).toLocaleString('fr-FR')} CR/m au Trésor communautaire
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSecondaryCargoRoute(out.id)}
                          className={`flex-1 py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                            out.cargoRouteActive
                              ? 'border-[#34D399] bg-[#122624] text-[#34D399]'
                              : 'border-[#243047] bg-[#0F1422] text-[#94A3B8]'
                          }`}
                        >
                          <Truck className="w-3.5 h-3.5" />
                          {out.cargoRouteActive ? 'Navette cargo active' : 'Navette en pause'}
                        </button>

                        {out.level < 5 ? (
                          <button
                            type="button"
                            disabled={!canUpgrade}
                            onClick={() => onUpgradeSecondaryColony(out.id)}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            Améliorer Niv. {out.level + 1} ({upgradeCredits.toLocaleString('fr-FR')} CR · {upgradeDur} Dur)
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#34D399] text-center px-2">Palier max</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
