import React, { useState } from 'react';
import { Building2, Check, MapPin, TrendingUp, X } from 'lucide-react';
import { BIOME_LABELS } from '../game/data';
import { COLONY_CHARTERS, COLONY_LANDING_SITES } from '../game/livingGalaxySystems';
import { ColonyCharterId, ColonyLandingSiteId, StarNode } from '../game/types';

interface Props {
  node: StarNode;
  credits: number;
  duranium: number;
  isFreePioneer: boolean;
  onConfirm: (
    node: StarNode,
    colonyName: string,
    landingSite: ColonyLandingSiteId,
    charter: ColonyCharterId
  ) => void;
  onClose: () => void;
}

export const ColonyFoundingModal: React.FC<Props> = ({
  node,
  credits,
  duranium,
  isFreePioneer,
  onConfirm,
  onClose,
}) => {
  const defaultName = `Havre ${node.planet?.living?.customName || node.name}`;
  const [colonyName, setColonyName] = useState(defaultName);
  const [landingSite, setLandingSite] = useState<ColonyLandingSiteId>('fertile_valley');
  const [charter, setCharter] = useState<ColonyCharterId>('trade_city');

  const creditCost = isFreePioneer ? 0 : 1200;
  const durCost = isFreePioneer ? 0 : 4;
  const canAfford = credits >= creditCost && duranium >= durCost;
  const selectedCharter = COLONY_CHARTERS.find((c) => c.id === charter) || COLONY_CHARTERS[0];
  const biomeName = node.planet ? BIOME_LABELS[node.planet.biome].name : 'Tempéré';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#0D1321] border border-[#243047] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#121826] border-b border-[#243047] flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#E5A93B] font-semibold">
              Protocole de Fondation Planétaire
            </div>
            <h2 className="text-xl font-bold text-[#F1F5F9] mt-0.5">
              Coloniser {node.planet?.living?.customName || node.name} ({biomeName})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#182133] hover:bg-[#243047] text-[#94A3B8] hover:text-[#F1F5F9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* Step 1: Colony Name */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#94A3B8] font-semibold mb-2">
              1. Nom de la colonie capitale
            </label>
            <input
              type="text"
              value={colonyName}
              onChange={(e) => setColonyName(e.target.value)}
              maxLength={32}
              placeholder="Ex. Nouvelle-Genève"
              className="w-full bg-[#121826] border border-[#243047] focus:border-[#E5A93B] rounded-xl px-4 py-3 text-sm text-[#F1F5F9] focus:outline-none"
            />
          </div>

          {/* Step 2: Landing Site */}
          <div>
            <div className="text-xs uppercase tracking-wider text-[#94A3B8] font-semibold mb-2 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
              2. Choisir le site d’atterrissage (façonne les 6 districts de surface)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {COLONY_LANDING_SITES.map((site) => {
                const active = landingSite === site.id;
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => setLandingSite(site.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#182133] border-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                        : 'bg-[#121826] border-[#243047] hover:border-[#38BDF8]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#F1F5F9]">{site.name}</span>
                      {active && <Check className="w-4 h-4 text-[#38BDF8]" />}
                    </div>
                    <div className="text-xs text-[#94A3B8] mt-1">{site.bonusText}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Founding Charter */}
          <div>
            <div className="text-xs uppercase tracking-wider text-[#94A3B8] font-semibold mb-2 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#E5A93B]" />
              3. Charte fondatrice (bonus permanent & onde de choc boursière)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {COLONY_CHARTERS.map((ch) => {
                const active = charter === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setCharter(ch.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#182133] border-[#E5A93B] ring-1 ring-[#E5A93B]/40'
                        : 'bg-[#121826] border-[#243047] hover:border-[#E5A93B]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#F1F5F9]">{ch.name}</span>
                      {active && <Check className="w-4 h-4 text-[#E5A93B]" />}
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1">{ch.tagline}</p>
                    <div className="text-xs text-[#34D399] font-medium mt-1.5">{ch.bonusText}</div>
                    <div className="text-[11px] text-[#38BDF8] font-mono mt-1 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 shrink-0" />
                      <span>{ch.marketPreview}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 bg-[#121826] border-t border-[#243047] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <div className="text-[#CBD5E1] font-mono tabular-nums">
              Coût : {creditCost.toLocaleString('fr-FR')} CR · {durCost} Duranium
              {isFreePioneer ? ' (Gratuit — Héritage Pionnier)' : ''}
            </div>
            <div className="text-[11px] text-[#38BDF8] mt-0.5">{selectedCharter.marketPreview}</div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182133] hover:bg-[#243047] text-[#CBD5E1] text-sm font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onConfirm(node, colonyName, landingSite, charter)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#E5A93B] hover:bg-[#F5BA4B] disabled:opacity-40 text-[#0B0E17] font-bold text-sm cursor-pointer"
            >
              Déployer la balise coloniale
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
