import React from 'react';
import { Eye, EyeOff, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react';
import {
  createChartIndicator,
  formatIndicatorLabel,
  INDICATOR_CATALOG,
  INDICATOR_COLOR_PALETTE,
} from '../indicators';
import { ChartIndicator, IndicatorType } from '../types';

interface IndicatorManagerModalProps {
  isOpen: boolean;
  chartTitle: string;
  indicators: ChartIndicator[];
  onChangeIndicators: (next: ChartIndicator[]) => void;
  onClose: () => void;
}

export const IndicatorManagerModal: React.FC<IndicatorManagerModalProps> = ({
  isOpen,
  chartTitle,
  indicators,
  onChangeIndicators,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleAdd = (type: IndicatorType) => {
    const sameTypeCount = indicators.filter((i) => i.type === type).length;
    const created = createChartIndicator(type, sameTypeCount);
    onChangeIndicators([...indicators, created]);
  };

  const handleUpdate = (id: string, patch: Partial<ChartIndicator>) => {
    onChangeIndicators(
      indicators.map((ind) => (ind.id === id ? { ...ind, ...patch } : ind))
    );
  };

  const handleRemove = (id: string) => {
    onChangeIndicators(indicators.filter((ind) => ind.id !== id));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Manage indicators for ${chartTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-[#121A2B] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                Technical Indicators · {chartTitle}
              </h2>
              <p className="text-xs text-slate-400">
                Add unlimited overlays &amp; lower panes with custom periods and colors
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close indicator manager"
            className="rounded-lg border border-slate-700 bg-[#0B101B] p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Add Indicator Catalog */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Add Indicator (Stack Unlimited Instances)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INDICATOR_CATALOG.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handleAdd(item.type)}
                  className="flex items-start justify-between gap-2.5 rounded-lg border border-slate-800 bg-[#0E1523] p-3 text-left hover:border-cyan-500/50 hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.defaultColor }}
                      />
                      <span className="font-display text-xs font-bold text-white">
                        {item.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {item.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/12 px-2 py-1 text-[11px] font-semibold text-cyan-300 shrink-0">
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Indicators List */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active on Chart ({indicators.length})
              </p>
              {indicators.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeIndicators([])}
                  className="text-xs font-medium text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  Remove All
                </button>
              )}
            </div>

            {indicators.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 bg-[#0B101B] p-4 text-center text-xs text-slate-400">
                No indicators active on this chart yet. Click any indicator above to add it.
              </div>
            ) : (
              <div className="space-y-2.5">
                {indicators.map((ind) => (
                  <div
                    key={ind.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      ind.visible
                        ? 'border-slate-700/80 bg-[#0E1523]'
                        : 'border-slate-800/60 bg-[#0B101B] opacity-70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <label className="sr-only" htmlFor={`color-${ind.id}`}>
                          Color for {formatIndicatorLabel(ind)}
                        </label>
                        <input
                          id={`color-${ind.id}`}
                          type="color"
                          value={ind.color}
                          onChange={(e) => handleUpdate(ind.id, { color: e.target.value })}
                          className="h-6 w-6 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                        />
                        <span className="font-mono text-xs font-bold text-white">
                          {formatIndicatorLabel(ind)}
                        </span>
                        <div className="hidden sm:flex items-center gap-1 ml-1">
                          {INDICATOR_COLOR_PALETTE.slice(0, 5).map((col) => (
                            <button
                              key={col}
                              type="button"
                              aria-label={`Set color ${col}`}
                              onClick={() => handleUpdate(ind.id, { color: col })}
                              className={`h-3.5 w-3.5 rounded-full cursor-pointer ${
                                ind.color === col ? 'ring-2 ring-white/80' : 'opacity-70 hover:opacity-100'
                              }`}
                              style={{ backgroundColor: col }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdate(ind.id, { visible: !ind.visible })}
                          title={ind.visible ? 'Hide indicator' : 'Show indicator'}
                          aria-label={ind.visible ? 'Hide indicator' : 'Show indicator'}
                          className="rounded border border-slate-700 bg-[#0B101B] p-1.5 text-slate-300 hover:text-white cursor-pointer"
                        >
                          {ind.visible ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(ind.id)}
                          title="Remove indicator"
                          aria-label="Remove indicator"
                          className="rounded border border-slate-700 bg-[#0B101B] p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Parameter Inputs */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                      {(ind.type === 'ema' ||
                        ind.type === 'sma' ||
                        ind.type === 'rsi' ||
                        ind.type === 'volume') && (
                        <label className="flex items-center gap-1.5 text-slate-300">
                          <span>Period:</span>
                          <input
                            type="number"
                            min={2}
                            max={500}
                            value={ind.period ?? 20}
                            onChange={(e) =>
                              handleUpdate(ind.id, {
                                period: Math.max(2, Math.min(500, Number(e.target.value) || 2)),
                              })
                            }
                            className="w-20 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                          />
                        </label>
                      )}

                      {ind.type === 'bollinger' && (
                        <>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>Period:</span>
                            <input
                              type="number"
                              min={2}
                              max={200}
                              value={ind.period ?? 20}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  period: Math.max(2, Math.min(200, Number(e.target.value) || 20)),
                                })
                              }
                              className="w-16 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>StdDev:</span>
                            <input
                              type="number"
                              min={0.5}
                              max={5}
                              step={0.1}
                              value={ind.stdDev ?? 2}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  stdDev: Math.max(0.5, Math.min(5, Number(e.target.value) || 2)),
                                })
                              }
                              className="w-16 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                        </>
                      )}

                      {ind.type === 'supertrend' && (
                        <>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>ATR Period:</span>
                            <input
                              type="number"
                              min={2}
                              max={100}
                              value={ind.period ?? 10}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  period: Math.max(2, Math.min(100, Number(e.target.value) || 10)),
                                })
                              }
                              className="w-16 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>Multiplier:</span>
                            <input
                              type="number"
                              min={0.5}
                              max={10}
                              step={0.1}
                              value={ind.multiplier ?? 3}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  multiplier: Math.max(0.5, Math.min(10, Number(e.target.value) || 3)),
                                })
                              }
                              className="w-16 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                        </>
                      )}

                      {ind.type === 'macd' && (
                        <>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>Fast:</span>
                            <input
                              type="number"
                              min={2}
                              max={100}
                              value={ind.fastPeriod ?? 12}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  fastPeriod: Math.max(2, Math.min(100, Number(e.target.value) || 12)),
                                })
                              }
                              className="w-14 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>Slow:</span>
                            <input
                              type="number"
                              min={3}
                              max={200}
                              value={ind.slowPeriod ?? 26}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  slowPeriod: Math.max(3, Math.min(200, Number(e.target.value) || 26)),
                                })
                              }
                              className="w-14 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-slate-300">
                            <span>Signal:</span>
                            <input
                              type="number"
                              min={2}
                              max={50}
                              value={ind.signalPeriod ?? 9}
                              onChange={(e) =>
                                handleUpdate(ind.id, {
                                  signalPeriod: Math.max(2, Math.min(50, Number(e.target.value) || 9)),
                                })
                              }
                              className="w-14 rounded border border-slate-700 bg-[#0B101B] px-2 py-1 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                            />
                          </label>
                        </>
                      )}

                      {ind.type === 'vwap' && (
                        <span className="text-[11px] text-slate-400">
                          Session-anchored cumulative Volume Weighted Average Price
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 px-5 py-3 bg-[#0E1523]">
          <span className="text-xs text-slate-400">
            {indicators.filter((i) => i.visible).length} visible · {indicators.length} total
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
