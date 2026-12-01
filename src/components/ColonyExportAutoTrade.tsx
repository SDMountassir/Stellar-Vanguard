import { ArrowUpRight, Minus, Plus, Repeat, Sprout, TrendingUp } from 'lucide-react';
import { CROP_LIST } from '../game/data';
import {
  getExportAutoTradeMultiplier,
  getProjectedExportAutoTrade,
  hydrateExportAutoTrade,
} from '../game/engine';
import { CropId, ExportTradeItemId, GameState } from '../game/types';

interface ColonyExportAutoTradeProps {
  state: GameState;
  onToggleExportItem: (itemId: ExportTradeItemId) => void;
  onAdjustExportReserve: (itemId: ExportTradeItemId, delta: number) => void;
  onToggleCropAutoExport: (cropId: CropId) => void;
  onSetAllExportItems: (enabled: boolean) => void;
}

export function ColonyExportAutoTrade({
  state,
  onToggleExportItem,
  onAdjustExportReserve,
  onToggleCropAutoExport,
  onSetAllExportItems,
}: ColonyExportAutoTradeProps) {
  const colony = state.colony;
  if (!colony) return null;

  const cfg = hydrateExportAutoTrade(colony.exportAutoTrade);
  const mult = getExportAutoTradeMultiplier(state, colony);
  const bonusPct = Math.round((mult - 1) * 100);
  const projection = getProjectedExportAutoTrade(state, colony);

  const bonusSources: string[] = [];
  if (colony.starbase) bonusSources.push('Base stellaire +10%');
  if (state.researchedTechs.includes('orbital_logistics')) bonusSources.push('Logistique orbitale +15%');
  if (colony.chief?.archetype === 'merchant') bonusSources.push('Chef marchand +10%');

  const plotCountsByCrop = colony.farms.reduce<Partial<Record<CropId, number>>>((acc, p) => {
    if (p.cropId) acc[p.cropId] = (acc[p.cropId] || 0) + 1;
    return acc;
  }, {});

  const allStorageEnabled = projection.activeStorageRoutes === projection.rows.length;

  return (
    <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-5">
      {/* Header & Trade Bonus Telemetry */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Repeat className="w-4 h-4 text-[#E5A93B]" />
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Commerce automatique d’exportation
            </h2>
          </div>
          <p className="text-xs text-[#94A3B8] mt-1">
            Activez l’exportation mensuelle automatique des excédents en stock et des exo-cultures mûres. Tout surplus au-dessus de votre seuil de réserve est vendu automatiquement au cours du marché chaque mois.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSetAllExportItems(!allStorageEnabled)}
            className="px-3 py-1.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#CBD5E1] hover:border-[#E5A93B] hover:text-[#F8FAFC] transition-colors"
          >
            {allStorageEnabled ? 'Mettre en pause les stocks' : 'Activer tous les stocks'}
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] px-3.5 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Routes actives</p>
          <p className="font-mono text-base font-bold text-[#F8FAFC] tabular-nums mt-0.5">
            {projection.activeStorageRoutes + projection.activeCropRoutes}
            <span className="text-xs font-normal text-[#94A3B8] ml-1.5">
              ({projection.activeStorageRoutes} stocks · {projection.activeCropRoutes} cultures)
            </span>
          </p>
        </div>

        <div className="rounded-lg border border-[#243047] bg-[#0F1422] px-3.5 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Surplus prêt à vendre</p>
          <p className="font-mono text-base font-bold text-[#34D399] tabular-nums mt-0.5">
            +{projection.totalProjectedCredits.toLocaleString('fr-FR')} CR
          </p>
        </div>

        <div className="rounded-lg border border-[#243047] bg-[#0F1422] px-3.5 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Vendu le mois dernier</p>
          <p className="font-mono text-base font-bold text-[#E5A93B] tabular-nums mt-0.5">
            +{cfg.lastMonthCredits.toLocaleString('fr-FR')} CR
            <span className="text-xs font-normal text-[#94A3B8] ml-1.5">
              ({cfg.lastMonthUnitsSold} u)
            </span>
          </p>
        </div>

        <div className="rounded-lg border border-[#243047] bg-[#0F1422] px-3.5 py-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-[#38BDF8]" />
            Marge d’export
          </p>
          <p className="font-mono text-base font-bold text-[#38BDF8] tabular-nums mt-0.5">
            {bonusPct > 0 ? `+${bonusPct}%` : 'Standard'}
            <span className="text-[11px] font-normal text-[#94A3B8] ml-1.5">
              {cfg.lifetimeCredits > 0 ? `· ${cfg.lifetimeCredits.toLocaleString('fr-FR')} CR cumulés` : ''}
            </span>
          </p>
          {bonusSources.length > 0 && (
            <p className="text-[10px] text-[#94A3B8] truncate mt-0.5">{bonusSources.join(' · ')}</p>
          )}
        </div>
      </div>

      {/* Part 1: Surplus Storage Auto-Trade Rules */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
            Vente auto des stocks excédentaires (Grenier &amp; Soute)
          </h3>
          <span className="text-[11px] text-[#94A3B8]">
            Définissez une réserve — le surplus est vendu automatiquement chaque mois
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#243047] bg-[#0F1422]">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#243047] text-[11px] uppercase tracking-wider text-[#94A3B8]">
                <th className="py-2.5 px-3 font-medium">Ressource</th>
                <th className="py-2.5 px-3 font-medium text-right">En stock</th>
                <th className="py-2.5 px-3 font-medium text-center">Réserve</th>
                <th className="py-2.5 px-3 font-medium text-right">Surplus</th>
                <th className="py-2.5 px-3 font-medium text-right">Prix unitaire</th>
                <th className="py-2.5 px-3 font-medium text-right">Gain estimé</th>
                <th className="py-2.5 px-3 font-medium text-right">Auto-vente</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] text-xs">
              {projection.rows.map((row) => {
                const step = row.id === 'food' ? 20 : 5;
                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      row.enabled ? 'bg-[#131D2E]/80' : 'hover:bg-[#141C2C]/60'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-semibold text-[#F8FAFC]">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#E2E8F0]">
                      {row.currentQty.toLocaleString('fr-FR')} {row.unit}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustExportReserve(row.id, -step)}
                          disabled={row.reserveThreshold <= 0}
                          aria-label={`Réduire la réserve de ${row.name}`}
                          className="p-1 rounded border border-[#243047] bg-[#121826] text-[#CBD5E1] hover:border-[#E5A93B] disabled:opacity-40"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono tabular-nums text-[#F8FAFC] w-14 text-center">
                          {row.reserveThreshold} {row.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustExportReserve(row.id, step)}
                          aria-label={`Augmenter la réserve de ${row.name}`}
                          className="p-1 rounded border border-[#243047] bg-[#121826] text-[#CBD5E1] hover:border-[#E5A93B]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                        row.excessQty > 0 ? 'text-[#34D399] font-semibold' : 'text-[#64748B]'
                      }`}
                    >
                      {row.excessQty > 0 ? `${row.excessQty} ${row.unit}` : '0'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {row.unitPrice.toLocaleString('fr-FR')} CR
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                        row.projectedCredits > 0 ? 'text-[#E5A93B] font-semibold' : 'text-[#64748B]'
                      }`}
                    >
                      {row.projectedCredits > 0 ? `+${row.projectedCredits.toLocaleString('fr-FR')} CR` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={row.enabled}
                        onClick={() => onToggleExportItem(row.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                          row.enabled
                            ? 'border-[#34D399]/70 bg-[#102B25] text-[#34D399]'
                            : 'border-[#243047] bg-[#121826] text-[#94A3B8] hover:text-[#F8FAFC]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            row.enabled ? 'bg-[#34D399]' : 'bg-[#64748B]'
                          }`}
                        />
                        <span>{row.enabled ? 'Actif' : 'Arrêt'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Part 2: Specific Exo-Crop Direct Export Toggles */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1] flex items-center gap-1.5">
            <Sprout className="w-3.5 h-3.5 text-[#34D399]" />
            Export auto des exo-cultures excédentaires (+25% marge orbitale)
          </h3>
          <span className="text-[11px] text-[#94A3B8]">
            Vend automatiquement les récoltes mûres si le stock de vivres dépasse 2× la demande mensuelle
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {CROP_LIST.map((crop) => {
            const enabled = Boolean(cfg.cropAutoExport[crop.id]);
            const planted = plotCountsByCrop[crop.id] || 0;
            const estExportCr = Math.round(crop.creditValue * 1.25 * mult);
            return (
              <button
                key={crop.id}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => onToggleCropAutoExport(crop.id)}
                className={`text-left rounded-lg border p-3 transition-colors space-y-2 ${
                  enabled
                    ? 'border-[#E5A93B]/70 bg-[#1A1A14]'
                    : 'border-[#243047] bg-[#0F1422] hover:border-[#38BDF8]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F8FAFC] leading-tight">
                    {crop.name}
                  </span>
                  <span
                    className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border shrink-0 ${
                      enabled
                        ? 'border-[#E5A93B]/60 text-[#E5A93B] bg-[#241F12]'
                        : 'border-[#243047] text-[#64748B]'
                    }`}
                  >
                    {enabled ? 'Auto' : 'Stock'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="text-[#94A3B8]">{planted} parcelle{planted === 1 ? '' : 's'}</span>
                  <span className="text-[#34D399] inline-flex items-center gap-0.5">
                    <ArrowUpRight className="w-3 h-3" />
                    ~{estExportCr} CR
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
