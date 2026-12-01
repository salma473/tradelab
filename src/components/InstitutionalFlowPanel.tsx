import React from 'react';
import { ArrowDownRight, ArrowUpRight, Building2, Compass, Info } from 'lucide-react';
import { formatPairPrice, MARKET_PAIRS } from '../marketFeed';
import { InstitutionalAlertItem, InstitutionalFilter, PairId } from '../types';

interface InstitutionalFlowPanelProps {
  alerts: InstitutionalAlertItem[];
  filter: InstitutionalFilter;
  onChangeFilter: (next: InstitutionalFilter) => void;
  onInspectAlert: (alert: InstitutionalAlertItem) => void;
  selectedPairId: PairId;
  compact?: boolean;
  onViewAll?: () => void;
}

function formatAlertTimestamp(ms: number): string {
  const d = new Date(ms);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const timeStr = d.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  if (sameDay) return timeStr;
  const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${dateStr} ${timeStr}`;
}

export const InstitutionalFlowPanel: React.FC<InstitutionalFlowPanelProps> = ({
  alerts,
  filter,
  onChangeFilter,
  onInspectAlert,
  selectedPairId,
  compact = false,
  onViewAll,
}) => {
  const buyCount = alerts.filter((a) => a.action === 'Institutional Buy / Long').length;
  const sellCount = alerts.filter((a) => a.action === 'Institutional Sell / Short').length;

  const filtered = alerts.filter((item) => {
    if (filter === 'buy_long') return item.action === 'Institutional Buy / Long';
    if (filter === 'sell_short') return item.action === 'Institutional Sell / Short';
    return true;
  });

  const displayList = compact ? filtered.slice(0, 6) : filtered;

  return (
    <section
      aria-label="Hedge Fund and Institutional Activity Tracker"
      className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-4 sm:p-5 flex flex-col gap-3.5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/90 text-sky-400">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white">
              Hedge Funds &amp; Institutions Flow (Simulated)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulated institutional footprints derived from live market volume multiples, structure shifts &amp; delta
            </p>
          </div>
        </div>

        {/* All / Buy / Long / Sell / Short Filter */}
        <div
          role="tablist"
          aria-label="Filter institutional activity"
          className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1 text-xs shrink-0"
        >
          {(
            [
              { id: 'all', label: `All (${alerts.length})` },
              { id: 'buy_long', label: `Buy / Long (${buyCount})` },
              { id: 'sell_short', label: `Sell / Short (${sellCount})` },
            ] as const
          ).map((tab) => {
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clear Educational Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-100">
        <Info className="h-4 w-4 shrink-0 text-sky-300 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-semibold text-white">Educational Simulation Notice: </span>
          Real hedge fund and institutional intraday trades are generally private or delayed in public filings. TradeLab uses live market volume, structure shifts, and orderflow cues to simulate institutional activity for risk-free learning only.
        </p>
      </div>

      {/* Alert Cards */}
      {displayList.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-5 text-center text-xs text-slate-400">
          Scanning live candles across markets for simulated institutional volume &amp; structure footprints...
        </div>
      ) : (
        <div
          className={
            compact
              ? 'space-y-2.5 max-h-[380px] overflow-y-auto pr-1'
              : 'grid grid-cols-1 md:grid-cols-2 gap-3'
          }
        >
          {displayList.map((item) => {
            const pairCfg = MARKET_PAIRS[item.pairId];
            const isBuy = item.action === 'Institutional Buy / Long';
            const isSelected = item.pairId === selectedPairId;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onInspectAlert(item)}
                className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-sky-400/70 bg-sky-500/10'
                    : isBuy
                    ? 'border-teal-500/35 bg-[#0E1523] hover:border-teal-400/65 hover:bg-slate-800/40'
                    : 'border-rose-500/35 bg-[#0E1523] hover:border-rose-400/65 hover:bg-slate-800/40'
                }`}
              >
                {/* Row 1: Action + Timestamp */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      isBuy ? 'text-teal-300' : 'text-rose-300'
                    }`}
                  >
                    {isBuy ? (
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {item.action}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                    {formatAlertTimestamp(item.timestampMs)}
                  </span>
                </div>

                {/* Row 2: Pair / Zone + Transparent Cue Origin */}
                <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-sm font-bold text-white">
                    {item.pairId}{' '}
                    <span className="font-sans text-xs font-medium text-slate-300">
                      · {item.zoneLabel}
                    </span>
                  </p>
                  <span className="text-[10px] font-medium text-amber-300/90 whitespace-nowrap">
                    {item.sourceLabel}
                  </span>
                </div>

                {/* Row 3: Price Level & Estimated Size / Volume Multiple */}
                <div className="mt-2 grid grid-cols-3 gap-2 rounded-lg border border-slate-800/80 bg-[#0B101B] px-2.5 py-2 font-mono text-[11px] tabular-nums">
                  <div className="min-w-0">
                    <span className="font-sans text-[10px] text-slate-500 block">Price Level</span>
                    <span className="font-bold text-white">
                      {formatPairPrice(item.priceLevel, pairCfg)}
                    </span>
                  </div>
                  <div className="min-w-0 text-center">
                    <span className="font-sans text-[10px] text-slate-500 block">Est. Size (Sim)</span>
                    <span className="font-semibold text-sky-300">
                      {item.estimatedNotionalLabel}
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="font-sans text-[10px] text-slate-500 block">Volume Cue</span>
                    <span className="font-semibold text-amber-300">
                      {item.volumeMultipleLabel}
                    </span>
                  </div>
                </div>

                {/* Row 4: Beginner Note */}
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {item.beginnerNote}
                </p>

                {/* Row 5: Cue & Chart Inspect Action */}
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px]">
                  <span className="text-slate-400 truncate">{item.triggerCue}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 whitespace-nowrap shrink-0">
                    <Compass className="h-3 w-3" aria-hidden="true" />
                    Inspect Level →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {compact && onViewAll && (
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
          <span className="text-slate-400">
            Showing {displayList.length} of {filtered.length} matching alerts
          </span>
          <button
            type="button"
            onClick={onViewAll}
            className="font-semibold text-teal-300 hover:text-teal-200 cursor-pointer"
          >
            Open Full Hedge Fund Tracker →
          </button>
        </div>
      )}
    </section>
  );
};
