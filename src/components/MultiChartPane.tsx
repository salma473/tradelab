import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  fetchRealHistoricalCandles,
  formatPairPrice,
  MARKET_PAIRS,
  PAIR_LIST,
  subscribeLiveMarketStream,
  TIMEFRAME_OPTIONS,
} from '../marketFeed';
import { formatIndicatorLabel, isOverlayIndicator } from '../indicators';
import {
  Candle,
  ChartLayoutMode,
  ChartPaneConfig,
  DataFreshnessMode,
  FeedStatus,
  PairId,
  PendingLimitOrder,
  SetupTradePlan,
  Timeframe,
} from '../types';
import { LightweightCandlestickChart } from './LightweightCandlestickChart';

interface MultiChartPaneProps {
  pane: ChartPaneConfig;
  paneNumber: number;
  layoutMode: ChartLayoutMode;
  isFocused: boolean;
  activeTradePairId: PairId;
  activeEntryPrice: number | null;
  activeStopLossEnabled: boolean;
  activeStopLossPrice: number | null;
  activePendingLimit: PendingLimitOrder | null;
  activeTradePlan: SetupTradePlan | null;
  onFocusPane: (paneId: string) => void;
  onChangePair: (paneId: string, pairId: PairId) => void;
  onChangeTimeframe: (paneId: string, tf: Timeframe) => void;
  onToggleStyle: (paneId: string) => void;
  onOpenIndicators: (paneId: string) => void;
}

export const MultiChartPane: React.FC<MultiChartPaneProps> = ({
  pane,
  paneNumber,
  layoutMode,
  isFocused,
  activeTradePairId,
  activeEntryPrice,
  activeStopLossEnabled,
  activeStopLossPrice,
  activePendingLimit,
  activeTradePlan,
  onFocusPane,
  onChangePair,
  onChangeTimeframe,
  onToggleStyle,
  onOpenIndicators,
}) => {
  const pair = MARKET_PAIRS[pane.pairId];
  const [candles, setCandles] = useState<Candle[]>([]);
  const [feedStatus, setFeedStatus] = useState<FeedStatus>('connecting');
  const [freshness, setFreshness] = useState<DataFreshnessMode>('simulated');
  const candlesBufRef = useRef<Candle[]>([]);
  const flushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;
    setFeedStatus('connecting');
    candlesBufRef.current = [];
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }

    const scheduleFlush = () => {
      if (flushTimerRef.current !== null) return;
      const delayMs = layoutMode >= 8 ? 220 : layoutMode >= 4 ? 140 : 60;
      flushTimerRef.current = window.setTimeout(() => {
        flushTimerRef.current = null;
        if (active) {
          setCandles(candlesBufRef.current);
        }
      }, delayMs);
    };

    fetchRealHistoricalCandles(pane.pairId, pane.timeframe)
      .then((res) => {
        if (!active) return;
        candlesBufRef.current = res.candles;
        setCandles(res.candles);
        setFreshness(res.freshness);
        setFeedStatus('live');
        const latest = res.candles[res.candles.length - 1];

        unsubscribe = subscribeLiveMarketStream(
          pane.pairId,
          pane.timeframe,
          {
            onCandleTick: (tick) => {
              if (!active) return;
              const prev = candlesBufRef.current;
              if (prev.length === 0) {
                candlesBufRef.current = [{ ...tick, index: 0 }];
              } else {
                const last = prev[prev.length - 1];
                if (tick.timeMs > last.timeMs) {
                  const closedPrev = { ...last, isClosed: true };
                  const nextBar: Candle = {
                    ...tick,
                    index: prev.length,
                  };
                  const nextArr = [...prev.slice(0, -1), closedPrev, nextBar];
                  candlesBufRef.current =
                    nextArr.length > 220
                      ? nextArr.slice(-220).map((c, idx) => ({ ...c, index: idx }))
                      : nextArr;
                } else if (tick.timeMs === last.timeMs) {
                  const updated: Candle = {
                    ...last,
                    high: Math.max(last.high, tick.high),
                    low: Math.min(last.low, tick.low),
                    close: tick.close,
                    isClosed: tick.isClosed,
                    volume: tick.volume ?? last.volume,
                    buyVolume: tick.buyVolume ?? last.buyVolume,
                  };
                  candlesBufRef.current = [...prev.slice(0, -1), updated];
                }
              }
              scheduleFlush();
            },
            onStatusChange: (status, _label, mode) => {
              if (!active) return;
              setFeedStatus(status);
              if (mode) setFreshness(mode);
            },
          },
          latest
        );
      })
      .catch(() => {
        if (!active) return;
        setFeedStatus('error');
      });

    return () => {
      active = false;
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      if (unsubscribe) unsubscribe();
    };
  }, [pane.pairId, pane.timeframe, layoutMode]);

  const livePrice = candles[candles.length - 1]?.close ?? pair.fallbackRefPrice;
  const pctChange = useMemo(() => {
    if (candles.length < 2) return 0;
    const first = candles[0].open;
    const last = candles[candles.length - 1].close;
    return first > 0 ? ((last - first) / first) * 100 : 0;
  }, [candles]);

  const activeIndicators = pane.indicators.filter((i) => i.visible);
  const subPaneCount = activeIndicators.filter((i) => !isOverlayIndicator(i.type)).length;
  const isTradePairMatch = pane.pairId === activeTradePairId;

  const heightClass =
    layoutMode === 2
      ? subPaneCount > 0
        ? 'h-[370px] sm:h-[400px]'
        : 'h-[320px] sm:h-[350px]'
      : subPaneCount > 0
      ? 'h-[285px] sm:h-[310px]'
      : 'h-[235px] sm:h-[260px]';

  return (
    <div
      onClick={() => onFocusPane(pane.id)}
      className={`flex flex-col rounded-xl border bg-[#0E1523] overflow-hidden transition-colors min-w-0 ${
        isFocused
          ? 'border-cyan-400/80 ring-1 ring-cyan-400/35'
          : 'border-slate-800/90 hover:border-slate-700'
      }`}
    >
      {/* Pane Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800/80 bg-[#121A2B] px-2.5 py-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`inline-block h-2 w-2 rounded-full shrink-0 ${
              feedStatus === 'error'
                ? 'bg-rose-400'
                : feedStatus === 'connecting'
                ? 'bg-amber-400 animate-pulse'
                : freshness === 'live_stream'
                ? 'bg-emerald-400'
                : freshness === 'snapshot_poll'
                ? 'bg-sky-400'
                : 'bg-amber-400'
            }`}
            title={freshness === 'live_stream' ? 'Binance Live WS' : freshness === 'snapshot_poll' ? 'Snapshot Feed' : 'Simulated Practice Feed'}
          />
          <span className="font-mono text-[10px] text-slate-500 shrink-0">#{paneNumber}</span>
          <select
            aria-label={`Select market for chart ${paneNumber}`}
            value={pane.pairId}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onChangePair(pane.id, e.target.value as PairId)}
            className="max-w-[140px] truncate rounded border border-slate-700 bg-[#0B101B] px-1.5 py-1 font-display text-xs font-bold text-white focus:border-cyan-400 focus:outline-none cursor-pointer"
          >
            <optgroup label="Crypto Spot · Live WS">
              {PAIR_LIST.filter((p) => p.category === 'crypto').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="Crypto Futures (.P)">
              {PAIR_LIST.filter((p) => p.category === 'futures').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="NSE India">
              {PAIR_LIST.filter((p) => p.category === 'nse').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="BSE India">
              {PAIR_LIST.filter((p) => p.category === 'bse').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="MCX Commodities">
              {PAIR_LIST.filter((p) => p.category === 'mcx').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="Forex">
              {PAIR_LIST.filter((p) => p.category === 'forex').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="Global Commodities">
              {PAIR_LIST.filter((p) => p.category === 'commodity').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
            <optgroup label="Global Indices">
              {PAIR_LIST.filter((p) => p.category === 'index').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span className="font-bold text-white">{formatPairPrice(livePrice, pair)}</span>
          <span className={pctChange >= 0 ? 'text-emerald-400 text-[11px]' : 'text-rose-400 text-[11px]'}>
            {pctChange >= 0 ? '+' : ''}
            {pctChange.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Pane Timeframe + Indicators Strip */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800/70 bg-[#0B101B] px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-0.5">
          {TIMEFRAME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChangeTimeframe(pane.id, opt.id);
              }}
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                pane.timeframe === opt.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleStyle(pane.id);
            }}
            className="rounded border border-slate-800 bg-[#121A2B] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            {pane.chartStyle === 'candles' ? 'Candles' : 'Line'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenIndicators(pane.id);
            }}
            className="inline-flex items-center gap-1 rounded border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
          >
            <SlidersHorizontal className="h-2.5 w-2.5" aria-hidden="true" />
            Ind ({pane.indicators.length})
          </button>
        </div>
      </div>

      {/* Active indicator summary line if any */}
      {activeIndicators.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-slate-800/50 bg-[#0B101B]/80 px-2.5 py-1 font-mono text-[9.5px]">
          {activeIndicators.slice(0, 5).map((ind) => (
            <span key={ind.id} style={{ color: ind.color }}>
              {formatIndicatorLabel(ind)}
            </span>
          ))}
          {activeIndicators.length > 5 && (
            <span className="text-slate-400">+{activeIndicators.length - 5} more</span>
          )}
        </div>
      )}

      {/* TradeCharts Pro (Lightweight Charts) Canvas Area */}
      <div className={heightClass}>
        <LightweightCandlestickChart
          pair={pair}
          timeframe={pane.timeframe}
          chartStyle={pane.chartStyle}
          candles={candles}
          currentPrice={livePrice}
          entryPrice={isTradePairMatch ? activeEntryPrice : null}
          stopLossEnabled={isTradePairMatch ? activeStopLossEnabled : false}
          stopLossPrice={isTradePairMatch ? activeStopLossPrice : null}
          pendingLimit={isTradePairMatch ? activePendingLimit : null}
          activeTradePlan={isTradePairMatch ? activeTradePlan : null}
          indicators={pane.indicators}
          feedFreshness={freshness}
          compact={true}
        />
      </div>
    </div>
  );
};
