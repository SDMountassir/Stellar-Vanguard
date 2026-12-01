import { useState } from 'react';
import { CheckCircle2, Compass, Layers, Radar, Sparkles, Sprout } from 'lucide-react';
import { BIOME_LABELS, RESOURCES } from '../game/data';
import {
  getColonySurveyFarmBoostPct,
  getPlanetarySurveyCost,
} from '../game/engine';
import { GameState } from '../game/types';

interface PlanetarySurveySectionProps {
  state: GameState;
  onRunPlanetarySurvey: () => void;
}

const SECTOR_SLOTS = [
  'Secteur Alpha · Croûte souterraine',
  'Secteur Bêta · Bassin hydrothermal',
  'Secteur Gamma · Anomalie du manteau profond',
];

const RARITY_FR: Record<string, string> = {
  Uncommon: 'Peu commun',
  Rare: 'Rare',
  Precursor: 'Précurseur',
};

export function PlanetarySurveySection({
  state,
  onRunPlanetarySurvey,
}: PlanetarySurveySectionProps) {
  const [scanning, setScanning] = useState(false);
  const { colony, officer } = state;
  if (!colony) return null;

  const deposits = colony.surveyedDeposits || [];
  const scansLeft = colony.surveyScansRemaining ?? Math.max(0, 3 - deposits.length);
  const totalFarmBoostPct = getColonySurveyFarmBoostPct(colony);
  const cost = getPlanetarySurveyCost(colony);
  const canScan =
    !scanning &&
    scansLeft > 0 &&
    officer.energy >= cost.energy &&
    officer.credits >= cost.credits;

  const handleScanClick = () => {
    if (!canScan) return;
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      onRunPlanetarySurvey();
    }, 300);
  };

  return (
    <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-4">
      {/* Header & Live Yield Boost Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#243047] pb-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-[#F8FAFC] flex items-center gap-2">
            <Radar className="w-4 h-4 text-[#38BDF8]" />
            Étude planétaire · {colony.planetName}
          </h2>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Scannez les strates géologiques de votre monde ({BIOME_LABELS[colony.biome].name.toLowerCase()}) pour découvrir des gisements rares qui augmentent durablement le rendement de toutes vos parcelles agricoles sur {colony.planetName}.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums pt-0.5 text-[#94A3B8]">
            <span className="text-[#34D399] font-semibold">
              Bonus agricole actif : +{totalFarmBoostPct}%
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Gisements découverts : <strong className="text-[#F8FAFC]">{deposits.length}/3</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Bonus Science : <strong className="text-[#38BDF8]">Sci {officer.stats.science}</strong>
              {colony.buildings.research_dome > 0
                ? ` + Dôme Niv. ${colony.buildings.research_dome} (Réduction active)`
                : ''}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={!canScan}
          onClick={handleScanClick}
          className="px-4 py-2.5 rounded-lg bg-[#38BDF8] text-[#0B0E17] text-xs font-bold hover:bg-[#7DD3FC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
        >
          <Compass className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          {scansLeft <= 0
            ? 'Planète entièrement sondée'
            : scanning
            ? 'Analyse des strates souterraines...'
            : `Sonder un gisement rare (-${cost.energy} ÉN · ${cost.credits} CR)`}
        </button>
      </div>

      {/* 3 Geological Survey Sector Slots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {SECTOR_SLOTS.map((slotLabel, idx) => {
          const dep = deposits[idx];
          if (dep) {
            const rarityColor =
              dep.rarity === 'Precursor'
                ? 'text-[#A78BFA]'
                : dep.rarity === 'Rare'
                ? 'text-[#E5A93B]'
                : 'text-[#34D399]';
            const cardBorder =
              dep.rarity === 'Precursor'
                ? 'border-[#A78BFA]/60 bg-[#1A1629]'
                : dep.rarity === 'Rare'
                ? 'border-[#E5A93B]/60 bg-[#211C14]'
                : 'border-[#34D399]/60 bg-[#122422]';

            return (
              <div
                key={dep.id}
                className={`p-4 rounded-xl border space-y-2 flex flex-col justify-between ${cardBorder}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={rarityColor}>Gisement {RARITY_FR[dep.rarity] || dep.rarity}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                  </div>
                  <h3 className="text-sm font-bold text-[#F8FAFC]">{dep.name}</h3>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{dep.description}</p>
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className="text-[#34D399] font-semibold flex items-center gap-1">
                    <Sprout className="w-3.5 h-3.5" />
                    +{dep.farmYieldBoostPct}% Récolte
                  </span>
                  <span className="text-[#38BDF8] flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    +{dep.sampleQty} {RESOURCES[dep.resourceId].name.split(' ')[0]}
                  </span>
                </div>
              </div>
            );
          }

          return (
            <div
              key={slotLabel}
              className="p-4 rounded-xl border border-dashed border-[#2A3854] bg-[#0F1422] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-[#64748B]">{slotLabel}</p>
                <h3 className="text-sm font-semibold text-[#94A3B8]">Zone non sondée</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Les relevés souterrains signalent des anomalies minérales susceptibles d’enrichir les sols agricoles de {colony.planetName}.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#38BDF8]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Minerais rares + Bonus agricole permanent</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
