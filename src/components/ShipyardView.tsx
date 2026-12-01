import { useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  FlaskConical,
  Gavel,
  Hammer,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { BLACK_MARKET_GEAR, TECH_TREE } from '../game/advancedSystems';
import {
  ASSETS,
  PRECURSOR_ARTIFACTS,
  RANKS,
  RESOURCES,
  RESOURCE_LIST,
  SHIP_BLUEPRINTS,
  SHIP_BLUEPRINT_LIST,
  SHIP_MODULES,
} from '../game/data';
import {
  canAffordResources,
  getCargoCapacity,
  getCargoUsed,
  getModuleUpgradeCosts,
  getShipCraftDiscount,
} from '../game/engine';
import { getShipPowerScore } from '../game/events';
import { getEffectiveRankIndex } from '../game/varietySystems';
import {
  BlackMarketGearId,
  GameState,
  ResourceId,
  ShipClassId,
  ShipModuleKey,
  TechId,
} from '../game/types';
import { ResilientImage } from './ResilientImage';

interface ShipyardViewProps {
  state: GameState;
  onAcquireShip: (classId: ShipClassId, mode: 'build' | 'buy', customName: string) => void;
  onUpgradeModule: (moduleKey: ShipModuleKey, mode: 'craft' | 'buy') => void;
  onRepairShip: () => void;
  onToggleArtifact: (artifactId: string) => void;
  onCommissionEscort: () => void;
  onResearchTech: (techId: TechId) => void;
  onBuyBlackMarketGear: (gearId: BlackMarketGearId) => void;
  onBuyAuctionRelic: () => void;
  onRunSmuggling: () => void;
}

const BRANCH_FR: Record<'colony' | 'starship' | 'economy', string> = {
  colony: 'Colonie',
  starship: 'Vaisseau',
  economy: 'Économie',
};

export function ShipyardView({
  state,
  onAcquireShip,
  onUpgradeModule,
  onRepairShip,
  onToggleArtifact,
  onCommissionEscort,
  onResearchTech,
  onBuyBlackMarketGear,
  onBuyAuctionRelic,
  onRunSmuggling,
}: ShipyardViewProps) {
  const [subTab, setSubTab] = useState<'drydock' | 'tech' | 'blackmarket'>('drydock');
  const [shipNameInput, setShipNameInput] = useState(state.ship?.name || 'USS Horizon');
  const { officer, ship, resources } = state;
  const researched = state.researchedTechs || [];
  const ownedGear = state.blackMarketGear || [];
  const auctionRelic = state.monthlyAuctionArtifactId
    ? PRECURSOR_ARTIFACTS.find((a) => a.id === state.monthlyAuctionArtifactId) || null
    : null;
  const discount = getShipCraftDiscount(state);
  const cargoUsed = getCargoUsed(resources);
  const cargoCap = getCargoCapacity(state);

  const missingHull = ship ? ship.maxHull - ship.hull : 0;
  const repairCost = ship
    ? state.colony?.starbase
      ? 0
      : Math.max(0, Math.round(missingHull * 5 * (officer.perks.includes('master_shipwright') ? 0.8 : 1)))
    : 0;

  const effRankIdx = getEffectiveRankIndex(officer);
  const isRankless = officer.careerMode === 'INDEPENDENT_PIONEER';
  const escortCost = 14000 + state.escortWingmen * 6500;
  const canCommissionEscort = effRankIdx >= 8 && state.escortWingmen < 4 && officer.credits >= escortCost;

  return (
    <div className="space-y-6">
      {/* Bannière visuelle de la cale sèche */}
      <div className="relative rounded-xl overflow-hidden border border-[#243047] bg-[#121826]">
        <ResilientImage
          src={ASSETS.drydock}
          alt="Cale sèche orbitale de construction de vaisseaux"
          className="w-full h-44 object-cover"
          fallbackTitle="Cale sèche orbitale"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E17] via-[#0B0E17]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#E5A93B]">
              Cale sèche modulaire · {discount < 1 ? `Remise construction -${Math.round((1 - discount) * 100)} % active` : 'Tarifs d’assemblage standard'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] mt-0.5">
              {ship ? `${ship.name} (${SHIP_BLUEPRINTS[ship.classId].name})` : 'Mettez en service votre premier vaisseau'}
            </h1>
          </div>
          {ship && (
            <div className="flex items-center gap-3">
              <span className="font-mono tabular-nums text-xs text-[#CBD5E1]">
                Puissance de combat <strong className="text-[#E5A93B]">{getShipPowerScore(state)}</strong>
              </span>
              {missingHull > 0 && (
                <button
                  type="button"
                  disabled={officer.credits < repairCost}
                  onClick={onRepairShip}
                  className="px-3.5 py-2 rounded-lg bg-[#34D399] text-[#0B0E17] text-xs font-semibold hover:bg-[#4ADE80] disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  Réparer la coque ({repairCost === 0 ? 'Gratuit à la base' : `${repairCost.toLocaleString('fr-FR')} CR`})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sous-navigation : Cale sèche | Labo Tech | Marché noir */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#121826] border border-[#243047]">
          <button
            type="button"
            onClick={() => setSubTab('drydock')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'drydock' ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            Cale sèche
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tech')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'tech' ? 'bg-[#182133] text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Labo Tech ({researched.length}/{TECH_TREE.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('blackmarket')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              subTab === 'blackmarket' ? 'bg-[#182133] text-[#F87171]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            Marché noir &amp; Enchères
          </button>
        </div>

        <span className="font-mono tabular-nums text-xs text-[#94A3B8]">
          Bio-échantillons : <strong className="text-[#34D399]">{resources.biosamples}</strong> · Isolinéaire :{' '}
          <strong className="text-[#38BDF8]">{resources.isolinear}</strong>
        </span>
      </div>

      {/* Bandeau de stock en soute */}
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#F8FAFC]">Stock de ressources planétaires &amp; spatiales</span>
          <span className="font-mono tabular-nums text-[#94A3B8]">
            Soute : <strong className="text-[#F8FAFC]">{cargoUsed}/{cargoCap}</strong>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {RESOURCE_LIST.map((r) => (
            <div key={r.id} className="p-2.5 rounded-lg border border-[#243047] bg-[#0F1422]">
              <p className="text-[11px] text-[#94A3B8] truncate">{r.name}</p>
              <p className="font-mono tabular-nums text-sm font-bold text-[#F8FAFC] mt-0.5">
                {resources[r.id]} <span className="text-[10px] font-normal text-[#64748B]">{r.unit}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {subTab === 'tech' && (
        /* LABORATOIRE DE RECHERCHE & ARBRE TECHNOLOGIQUE */
        <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
          <div className="border-b border-[#243047] pb-4">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#38BDF8]" />
              Laboratoire de recherche dynastique &amp; Arbre technologique
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Investissez des bio-échantillons xéno, des puces isolinéaires et des crédits pour débloquer des avancées permanentes qui renforcent vos colonies, votre vaisseau et toute votre lignée.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TECH_TREE.map((tech) => {
              const unlocked = researched.includes(tech.id);
              const canAfford =
                !unlocked &&
                officer.credits >= tech.creditsCost &&
                resources.biosamples >= tech.bioCost &&
                resources.isolinear >= tech.isoCost;
              const branchColor =
                tech.branch === 'colony'
                  ? 'text-[#34D399]'
                  : tech.branch === 'starship'
                  ? 'text-[#38BDF8]'
                  : 'text-[#E5A93B]';

              return (
                <div
                  key={tech.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                    unlocked
                      ? 'border-[#34D399]/60 bg-[#122422]'
                      : 'border-[#243047] bg-[#182133]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-[11px] font-semibold uppercase tracking-wide ${branchColor}`}>
                          Branche {BRANCH_FR[tech.branch]}
                        </p>
                        <h3 className="font-display text-base font-bold text-[#F8FAFC]">{tech.name}</h3>
                      </div>
                      {unlocked && <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" />}
                    </div>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">{tech.summary}</p>
                    <p className="text-xs font-semibold text-[#34D399]">{tech.effectLabel}</p>
                  </div>

                  {unlocked ? (
                    <p className="text-xs font-semibold text-[#34D399] pt-1">Technologie active dans toute la dynastie</p>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onResearchTech(tech.id)}
                      className="w-full py-2 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold hover:bg-[#7DD3FC] disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      Rechercher · {tech.creditsCost.toLocaleString('fr-FR')} CR · {tech.bioCost} Bio · {tech.isoCost} Iso
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'blackmarket' && (
        /* MARCHÉ NOIR, OCCULTATION, ENCHÈRES DE RELIQUES & CONTREBANDE */
        <div className="space-y-6">
          {/* Équipement prohibé */}
          <section className="rounded-xl border border-[#F87171]/40 bg-[#18121B] p-5 space-y-4">
            <div className="border-b border-[#342336] pb-4">
              <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                <EyeOff className="w-5 h-5 text-[#F87171]" />
                Bazar de l’Ombre · Équipements de vaisseau prohibés
              </h2>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                Modifications clandestines interdites par les traités fédéraux. Installez-les de façon permanente pour dominer les combats tactiques et les missions de contrebande.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BLACK_MARKET_GEAR.map((g) => {
                const owned = ownedGear.includes(g.id);
                return (
                  <div
                    key={g.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      owned ? 'border-[#34D399]/60 bg-[#122422]' : 'border-[#3A283C] bg-[#120F18]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-display text-base font-bold text-[#F8FAFC]">{g.name}</h3>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">{g.summary}</p>
                      <p className="text-xs font-semibold text-[#E5A93B]">{g.effectText}</p>
                    </div>
                    {owned ? (
                      <span className="text-xs font-semibold text-[#34D399] flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        Installé de façon permanente
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={officer.credits < g.costCredits}
                        onClick={() => onBuyBlackMarketGear(g.id)}
                        className="w-full py-2 rounded-lg bg-[#F87171] text-[#0B0E17] text-xs font-bold hover:bg-[#FCA5A5] disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        Installer ({g.costCredits.toLocaleString('fr-FR')} CR)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Enchère mensuelle de relique + Contrebande */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-1.5">
                  <Gavel className="w-4 h-4 text-[#A78BFA]" />
                  Enchère mensuelle de relique précurseur
                </h3>
                {auctionRelic ? (
                  <>
                    <p className="text-sm font-semibold text-[#E5A93B]">{auctionRelic.name}</p>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">{auctionRelic.effectText}</p>
                  </>
                ) : (
                  <p className="text-xs text-[#94A3B8]">
                    Le lot de ce mois-ci a déjà été adjugé (ou vous possédez déjà tous les artefacts précurseurs !). Revenez le mois prochain.
                  </p>
                )}
              </div>
              {auctionRelic && (
                <button
                  type="button"
                  disabled={officer.credits < 4800}
                  onClick={onBuyAuctionRelic}
                  className="w-full py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0E17] text-xs font-bold hover:bg-[#C4B5FD] disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  Rachat immédiat du lot (4 800 CR)
                </button>
              )}
            </section>

            <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-1.5">
                  <Skull className="w-4 h-4 text-[#E5A93B]" />
                  Mission de contrebande à haut risque
                </h3>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  Faites passer de la technologie interdite à travers les douanes du secteur pour gagner rapidement des crédits (+{(950 + effRankIdx * 240).toLocaleString('fr-FR')} CR) et de rares puces isolinéaires. Les soutes blindées et le dispositif d’occultation réduisent fortement le risque d’inspection.
                </p>
                <p className="text-[11px] font-mono text-[#94A3B8]">
                  Coût en énergie : 20 EN · Risque d’inspection actuel :{' '}
                  <strong className="text-[#F87171]">
                    {Math.max(
                      8,
                      36 -
                        (ownedGear.includes('shielded_holds') ? 15 : 0) -
                        (ownedGear.includes('cloaking_device') ? 10 : 0) -
                        Math.floor(officer.stats.diplomacy / 10)
                    )}
                    %
                  </strong>
                </p>
              </div>
              <button
                type="button"
                disabled={officer.energy < 20}
                onClick={onRunSmuggling}
                className="w-full py-2.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-bold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed"
              >
                Lancer la contrebande (-20 EN)
              </button>
            </section>
          </div>
        </div>
      )}

      {/* Améliorations modulaires du vaisseau actif + Baies de reliques */}
      {subTab === 'drydock' && ship && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <section className="xl:col-span-8 rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Systèmes modulaires du vaisseau (Fabriquer avec ressources ou acheter)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Améliorez votre moteur de distorsion pour atteindre des quadrants plus profonds, vos armes/boucliers pour le combat et votre soute pour transporter davantage.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SHIP_MODULES.map((mod) => {
                const tier = ship.modules[mod.key];
                const maxed = tier >= 5;
                const costs = getModuleUpgradeCosts(mod.key, tier, discount);
                const canCraft = !maxed && officer.credits >= costs.craftCredits && canAffordResources(resources, costs.resources);
                const canBuy = !maxed && officer.credits >= costs.buyCredits;
                const resText = Object.entries(costs.resources)
                  .map(([k, v]) => `${v} ${RESOURCES[k as ResourceId].name.split(' ')[0]}`)
                  .join(', ');

                return (
                  <div
                    key={mod.key}
                    className="p-4 rounded-lg border border-[#243047] bg-[#182133] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#F8FAFC]">{mod.name}</h3>
                        <span className="font-mono tabular-nums text-xs text-[#E5A93B]">Mk {tier}/5</span>
                      </div>
                      <p className="text-xs text-[#94A3B8]">{mod.summary}</p>
                    </div>
                    {maxed ? (
                      <p className="text-xs font-medium text-[#34D399]">Niveau maximum Mk 5 installé</p>
                    ) : (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          disabled={!canCraft}
                          onClick={() => onUpgradeModule(mod.key, 'craft')}
                          className="w-full py-1.5 rounded-md bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 flex items-center justify-center gap-1"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          Fabriquer Mk {tier + 1} · {costs.craftCredits.toLocaleString('fr-FR')} CR + {resText}
                        </button>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onUpgradeModule(mod.key, 'buy')}
                          className="w-full py-1.5 rounded-md border border-[#243047] bg-[#0F1422] text-xs font-medium text-[#E6ECF5] hover:border-[#38BDF8] disabled:opacity-35"
                        >
                          Acheter préfabriqué Mk {tier + 1} · {costs.buyCredits.toLocaleString('fr-FR')} CR
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Baies de reliques précurseurs & Escadrille d’escorte */}
          <section className="xl:col-span-4 space-y-5">
            <div className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                  Baies de reliques précurseurs
                </h2>
                <span className="font-mono tabular-nums text-xs text-[#94A3B8]">
                  {ship.artifacts.length}/{SHIP_BLUEPRINTS[ship.classId].relicSlots}
                </span>
              </div>
              {state.discoveredArtifacts.length === 0 ? (
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Explorez les chaînes d’anomalies spatiales et battez les boss de quadrant pour récupérer des artefacts précurseurs légendaires.
                </p>
              ) : (
                <div className="space-y-2">
                  {state.discoveredArtifacts.map((artId) => {
                    const art = PRECURSOR_ARTIFACTS.find((a) => a.id === artId);
                    if (!art) return null;
                    const equipped = ship.artifacts.includes(artId);
                    const slotsFull = !equipped && ship.artifacts.length >= SHIP_BLUEPRINTS[ship.classId].relicSlots;
                    return (
                      <div key={artId} className="p-3 rounded-lg border border-[#243047] bg-[#182133] space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#F8FAFC]">{art.name}</span>
                          <button
                            type="button"
                            disabled={slotsFull}
                            onClick={() => onToggleArtifact(artId)}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                              equipped
                                ? 'bg-[#34D399] text-[#0B0E17]'
                                : 'bg-[#0F1422] text-[#E5A93B] border border-[#243047] disabled:opacity-40'
                            }`}
                          >
                            {equipped ? 'Équipée' : slotsFull ? 'Plein' : 'Installer'}
                          </button>
                        </div>
                        <p className="text-[11px] text-[#CBD5E1]">{art.effectText}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Escadrille d’escorte d’amiral */}
            <div className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#E5A93B]" />
                  Escadrille d’escorte d’amiral
                </h2>
                <span className="font-mono tabular-nums text-xs text-[#E5A93B]">{state.escortWingmen}/4 vaisseaux</span>
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Débloquée au grade de Contre-amiral (ou Niveau 17 en Carrière Libre). Chaque corvette d’escorte augmente la puissance de combat de la flotte et rapporte des primes de patrouille trimestrielles.
              </p>
              <button
                type="button"
                disabled={!canCommissionEscort}
                onClick={onCommissionEscort}
                className="w-full py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {effRankIdx < 8
                  ? isRankless
                    ? 'Requiert le Niveau 17 (Carrière Libre)'
                    : 'Requiert le grade de Contre-amiral'
                  : state.escortWingmen >= 4
                  ? 'Escadrille complète de 4 vaisseaux active'
                  : `Armer une escorte (${escortCost.toLocaleString('fr-FR')} CR)`}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Plans de coques de vaisseaux : Construire ou Acheter clé en main */}
      {subTab === 'drydock' && (
      <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Classes de coques de vaisseaux (Construire avec matériaux ou acheter clé en main)
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Nommez votre navire et assemblez-le à partir de vos minerais planétaires et spatiaux pour économiser gros, ou achetez-le clé en main avec des crédits.
            </p>
          </div>
          <input
            type="text"
            maxLength={28}
            value={shipNameInput}
            onChange={(e) => setShipNameInput(e.target.value)}
            placeholder="USS Horizon"
            aria-label="Nom personnalisé du vaisseau"
            className="w-full sm:w-56 rounded-lg border border-[#243047] bg-[#0B0E17] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#E5A93B]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SHIP_BLUEPRINT_LIST.map((bp) => {
            const rankLocked = effRankIdx < bp.minRankIndex;
            const currentOwned = ship?.classId === bp.id;
            const buildFee = Math.round(bp.buildFeeCredits * discount);
            const buyCost = Math.round(bp.buyCredits * (officer.perks.includes('silver_tongue') ? 0.92 : 1));
            const canBuild = !rankLocked && officer.credits >= buildFee && canAffordResources(resources, bp.buildResources);
            const canBuy = !rankLocked && officer.credits >= buyCost;

            const recipeText = Object.entries(bp.buildResources)
              .map(([k, v]) => `${v} ${RESOURCES[k as ResourceId].name.split(' ')[0]}`)
              .join(' · ');

            return (
              <div
                key={bp.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${
                  currentOwned
                    ? 'border-[#E5A93B] bg-[#182133]'
                    : rankLocked
                    ? 'border-[#1E293B] bg-[#0E1422] opacity-65'
                    : 'border-[#243047] bg-[#151D2E]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#F8FAFC]">{bp.name}</h3>
                      <p className="text-xs text-[#94A3B8]">{bp.role}</p>
                    </div>
                    {rankLocked ? (
                      <span className="text-xs font-mono text-[#94A3B8] flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />{' '}
                        {isRankless ? `Niv. ${bp.minRankIndex * 2 + 1}` : RANKS[bp.minRankIndex].short}
                      </span>
                    ) : currentOwned ? (
                      <span className="text-xs font-semibold text-[#E5A93B]">Classe actuelle</span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{bp.description}</p>
                  <div className="grid grid-cols-2 gap-1.5 pt-1 text-xs font-mono tabular-nums text-[#94A3B8]">
                    <span>Coque : <strong className="text-[#F8FAFC]">{bp.baseHull}</strong></span>
                    <span>Boucliers : <strong className="text-[#38BDF8]">{bp.baseShields}</strong></span>
                    <span>Soute : <strong className="text-[#F8FAFC]">{bp.baseCargo}</strong></span>
                    <span>Équip. : <strong className="text-[#F8FAFC]">{bp.crewSlots}</strong> · Reliques {bp.relicSlots}</span>
                  </div>
                  <p className="text-[11px] font-mono text-[#E5A93B] pt-1">
                    Plan de construction : {recipeText}
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#243047]">
                  <button
                    type="button"
                    disabled={!canBuild}
                    onClick={() => onAcquireShip(bp.id, 'build', shipNameInput)}
                    className="w-full py-2 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    Construire en cale sèche ({buildFee.toLocaleString('fr-FR')} CR + Minerais)
                  </button>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onAcquireShip(bp.id, 'buy', shipNameInput)}
                    className="w-full py-2 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#E6ECF5] hover:border-[#38BDF8] disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    Acheter clé en main ({buyCost.toLocaleString('fr-FR')} CR)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
}
