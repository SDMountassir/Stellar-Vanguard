import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Coins, Radio, TrendingDown, TrendingUp } from 'lucide-react';
import { getMegaprojectBonuses } from '../game/livingGalaxySystems';
import { getGalacticYearDef } from '../game/varietySystems';
import { GameState } from '../game/types';

interface StockExchangePanelProps {
  state: GameState;
  onTradeStock: (companyId: string, action: 'buy' | 'sell', qty: number) => void;
}

export function StockExchangePanel({ state, onTradeStock }: StockExchangePanelProps) {
  const stocks = state.stocks || [];
  const [selectedId, setSelectedId] = useState<string>(stocks[0]?.id || 'solis_mining');
  const [qty, setQty] = useState<1 | 5 | 25>(5);

  const selected = stocks.find((s) => s.id === selectedId) || stocks[0];
  const hasExchangeMega = getMegaprojectBonuses(state.colony?.starbase).hasGalacticExchange;
  const galacticYear = getGalacticYearDef(state.variety?.galacticYearId || 'golden_trade');
  const activeEffects = state.marketEffects || [];

  const portfolioStats = useMemo(() => {
    let totalValue = 0;
    let totalCost = 0;
    let monthlyDividends = 0;
    for (const s of stocks) {
      totalValue += s.sharesOwned * s.price;
      totalCost += s.sharesOwned * s.avgBuyPrice;
      monthlyDividends += s.sharesOwned * s.dividendPerShare;
    }
    if (hasExchangeMega) {
      monthlyDividends = Math.round(monthlyDividends * 1.6);
    }
    return {
      totalValue,
      unrealizedPL: totalValue - totalCost,
      monthlyDividends,
    };
  }, [stocks, hasExchangeMega]);

  const chartData = useMemo(() => {
    if (!selected) return [];
    return selected.history.map((p, idx) => ({
      step: idx === selected.history.length - 1 ? 'Actuel' : `M-${selected.history.length - 1 - idx}`,
      price: p,
    }));
  }, [selected]);

  return (
    <section className="rounded-xl border border-[#243047] bg-[#121826] p-5 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#243047] pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#E5A93B]" />
            Bourse galactique &amp; Effet Papillon
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Vos décisions (chartes coloniales, décrets, campagnes, scans 100 %, mégaprojets et crises) font basculer les cours et les dividendes en temps réel.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0E17] border border-[#243047] self-start md:self-auto">
          {([1, 5, 25] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setQty(n)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold ${
                qty === n ? 'bg-[#182133] text-[#E5A93B]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              ×{n}
            </button>
          ))}
        </div>
      </div>

      {/* Flash Marchés & Ondes de choc actives */}
      <div className="rounded-xl border border-[#38BDF8]/35 bg-[#0E1726] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#38BDF8] flex items-center gap-1.5">
            <Radio className="w-4 h-4" />
            Flash Marchés en direct
          </span>
          <span className="text-[#94A3B8]">
            Conjoncture : <strong className="text-[#E5A93B]">{galacticYear.name}</strong>
          </span>
        </div>
        <p className="text-xs text-[#E2E8F0]">
          {state.lastMarketHeadline || state.market.shockBanner || 'Les marchés observent vos prochaines décisions stratégiques.'}
        </p>
        {activeEffects.length > 0 && (
          <div className="pt-2 border-t border-[#1E293B] grid grid-cols-1 md:grid-cols-2 gap-2">
            {activeEffects.map((fx) => (
              <div key={fx.id} className="rounded-lg bg-[#0B0E17] border border-[#243047] px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#F8FAFC] truncate">{fx.title}</span>
                  <span className="font-mono tabular-nums text-[11px] text-[#E5A93B] shrink-0">
                    {fx.remainingMonths} mois
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">{fx.summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portfolio Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5">
          <p className="text-[11px] text-[#94A3B8]">Valeur du portefeuille</p>
          <p className="font-mono tabular-nums text-lg font-bold text-[#F8FAFC] mt-0.5">
            {portfolioStats.totalValue.toLocaleString('fr-FR')} CR
          </p>
        </div>
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5">
          <p className="text-[11px] text-[#94A3B8]">Plus / Moins-value latente</p>
          <p
            className={`font-mono tabular-nums text-lg font-bold mt-0.5 ${
              portfolioStats.unrealizedPL >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
            }`}
          >
            {portfolioStats.unrealizedPL >= 0 ? '+' : ''}
            {portfolioStats.unrealizedPL.toLocaleString('fr-FR')} CR
          </p>
        </div>
        <div className="rounded-lg border border-[#243047] bg-[#0F1422] p-3.5">
          <p className="text-[11px] text-[#94A3B8] flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-[#E5A93B]" />
            Dividendes mensuels {hasExchangeMega ? '(×1,6 Bourse Orbitale)' : 'passifs'}
          </p>
          <p className="font-mono tabular-nums text-lg font-bold text-[#E5A93B] mt-0.5">
            +{portfolioStats.monthlyDividends.toLocaleString('fr-FR')} CR/m
          </p>
        </div>
      </div>

      {/* Interactive Recharts Price History for Selected Corporation */}
      {selected && (
        <div className="rounded-xl border border-[#243047] bg-[#0F1422] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-mono font-bold text-[#E5A93B]">{selected.ticker}</span>
              <span className="mx-1.5 text-[#475569]">·</span>
              <span className="font-semibold text-[#F8FAFC]">{selected.name}</span>
              <span className="ml-2 text-[#94A3B8]">({selected.sector})</span>
            </div>
            <span className="font-mono tabular-nums text-[#34D399]">
              Dividende : +{selected.dividendPerShare} CR/action/mois
            </span>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="step" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0E17',
                    borderColor: '#243047',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  name="Cours de l’action (CR)"
                  stroke="#38BDF8"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: '#38BDF8' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Corporate Stock Ticker List */}
      <div className="divide-y divide-[#243047]">
        {stocks.map((s) => {
          const delta = s.price - s.previousPrice;
          const pct = s.previousPrice > 0 ? Math.round((delta / s.previousPrice) * 100) : 0;
          const isSelected = selected?.id === s.id;
          const canBuy = state.officer.credits >= s.price;
          const buyCount = Math.min(qty, Math.floor(state.officer.credits / s.price));

          return (
            <div
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`py-3.5 px-3 -mx-3 rounded-lg cursor-pointer transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                isSelected ? 'bg-[#182133]' : 'hover:bg-[#151D2E]'
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-mono font-bold text-[#E5A93B]">{s.ticker}</span>
                  <span className="font-semibold text-[#F8FAFC]">{s.name}</span>
                  <span
                    className={`text-xs font-mono tabular-nums flex items-center gap-0.5 ${
                      delta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {delta >= 0 ? '+' : ''}
                    {pct}%
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8]">
                  {s.sector} · Dividende +{s.dividendPerShare} CR/m · Détenues :{' '}
                  <strong className="font-mono text-[#F8FAFC]">{s.sharesOwned}</strong>
                  {s.sharesOwned > 0 ? ` (Moy. ${s.avgBuyPrice} CR)` : ''}
                </p>
              </div>

              <div
                className="flex flex-wrap items-center gap-2 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="font-mono tabular-nums text-sm font-bold text-[#F8FAFC] mr-2">
                  {s.price} CR
                </span>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onTradeStock(s.id, 'buy', Math.max(1, buyCount))}
                  className="px-3 py-1.5 rounded-lg bg-[#E5A93B] text-[#0B0E17] text-xs font-semibold hover:bg-[#F0BA52] disabled:opacity-35 whitespace-nowrap"
                >
                  Acheter {buyCount > 0 ? buyCount : qty}
                </button>
                <button
                  type="button"
                  disabled={s.sharesOwned <= 0}
                  onClick={() => onTradeStock(s.id, 'sell', Math.min(qty, s.sharesOwned))}
                  className="px-3 py-1.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-semibold text-[#34D399] hover:border-[#34D399] disabled:opacity-35 whitespace-nowrap"
                >
                  Vendre {Math.min(qty, s.sharesOwned) || qty}
                </button>
                {s.sharesOwned > 0 && (
                  <button
                    type="button"
                    onClick={() => onTradeStock(s.id, 'sell', s.sharesOwned)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#243047] bg-[#0F1422] text-xs font-medium text-[#CBD5E1] hover:border-[#F87171] whitespace-nowrap"
                  >
                    Tout vendre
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
