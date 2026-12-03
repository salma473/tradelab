import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickData,
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  HistogramData,
  HistogramSeries,
  IChartApi,
  IPriceLine,
  ISeriesApi,
  ISeriesMarkersPluginApi,
  LineData,
  LineSeries,
  LineStyle,
  SeriesMarker,
  SeriesType,
  Time,
  UTCTimestamp,
} from 'lightweight-charts';
import {
  computeBollingerBands,
  computeEMAValues,
  computeMACD,
  computeRSI,
  computeSMAValues,
  computeSupertrend,
  computeVWAP,
  formatIndicatorLabel,
  isOverlayIndicator,
} from '../indicators';
import { formatPairPrice, isSubMinuteTimeframe, TF_MS_MAP } from '../marketFeed';
import {
  Candle,
  ChartIndicator,
  ChartStyle,
  DataFreshnessMode,
  HighlightedChartLevel,
  MarketPairConfig,
  PendingLimitOrder,
  PriceMarkerPoint,
  SetupTradePlan,
  Timeframe,
} from '../types';

interface LightweightCandlestickChartProps {
  pair: MarketPairConfig;
  timeframe: Timeframe;
  chartStyle: ChartStyle;
  candles: Candle[];
  markers?: PriceMarkerPoint[];
  currentPrice: number;
  entryPrice: number | null;
  stopLossEnabled: boolean;
  stopLossPrice: number | null;
  pendingLimit: PendingLimitOrder | null;
  activeTradePlan: SetupTradePlan | null;
  highlightedLevel?: HighlightedChartLevel | null;
  indicators?: ChartIndicator[];
  feedFreshness?: DataFreshnessMode;
  feedSourceName?: string;
  compact?: boolean;
}

interface NormalizedCandle {
  time: UTCTimestamp;
  timeMs: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface BuiltIndicatorEntry {
  ind: ChartIndicator;
  seriesList: Array<ISeriesApi<SeriesType, Time>>;
}

function formatUtcSec(sec: number, showSeconds: boolean, isDaily: boolean): string {
  const d = new Date(sec * 1000);
  if (isDaily) {
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: '2-digit',
    });
  }
  if (showSeconds) {
    return d.toLocaleTimeString('en-GB', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }
  return d.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCrosshairSec(sec: number, isDaily: boolean): string {
  const d = new Date(sec * 1000);
  if (isDaily) {
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const timePart = d.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return `${datePart} ${timePart}`;
}

export const LightweightCandlestickChart: React.FC<LightweightCandlestickChartProps> = ({
  pair,
  timeframe,
  chartStyle,
  candles,
  markers = [],
  currentPrice,
  entryPrice,
  stopLossEnabled,
  stopLossPrice,
  pendingLimit,
  activeTradePlan,
  highlightedLevel = null,
  indicators = [],
  feedFreshness = 'live_stream',
  feedSourceName = 'Binance Live WS',
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<'Candlestick' | 'Line', Time> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram', Time> | null>(null);
  const markersPluginRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const builtIndicatorsRef = useRef<{
    configKey: string;
    entries: BuiltIndicatorEntry[];
  }>({ configKey: '', entries: [] });
  const lastIndUpdateMsRef = useRef<number>(0);

  const prevDataMetaRef = useRef<{
    key: string;
    count: number;
    lastTime: number;
  }>({ key: '', count: 0, lastTime: 0 });

  const [hoveredBar, setHoveredBar] = useState<NormalizedCandle | null>(null);
  const [countdownLabel, setCountdownLabel] = useState<string>('');

  const isSubMin = isSubMinuteTimeframe(timeframe);
  const isDaily = timeframe === '1d';
  const stepMs = TF_MS_MAP[timeframe];

  const minMove = useMemo(() => {
    const decimalMin = Math.pow(10, -Math.max(0, pair.decimals));
    if (pair.tickSize && pair.tickSize > 0) {
      return Math.max(decimalMin, pair.tickSize);
    }
    return decimalMin;
  }, [pair.decimals, pair.tickSize]);

  // Normalize candles into strictly ascending UTCTimestamp buckets
  const normalizedCandles = useMemo<NormalizedCandle[]>(() => {
    if (!candles || candles.length === 0) return [];
    const byTime = new Map<number, NormalizedCandle>();
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      if (!Number.isFinite(c.close) || c.close <= 0) continue;
      const tSec = Math.floor(c.timeMs / 1000) as UTCTimestamp;
      const derivedVol =
        typeof c.volume === 'number' && Number.isFinite(c.volume) && c.volume >= 0
          ? c.volume
          : Number(
              Math.max(
                10,
                ((Math.abs(c.high - c.low) + Math.abs(c.close - c.open)) /
                  Math.max(0.0001, c.close)) *
                  45000
              ).toFixed(2)
            );
      byTime.set(tSec, {
        time: tSec,
        timeMs: c.timeMs,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: derivedVol,
      });
    }
    return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
  }, [candles]);

  const normalizedMapRef = useRef<Map<number, NormalizedCandle>>(new Map());
  useEffect(() => {
    const m = new Map<number, NormalizedCandle>();
    normalizedCandles.forEach((c) => m.set(c.time, c));
    normalizedMapRef.current = m;
  }, [normalizedCandles]);

  // Live candle countdown timer (full mode only so 8 compact panes don't re-render every 250ms)
  useEffect(() => {
    if (compact) return;
    const updateCountdown = () => {
      const now = Date.now();
      const nextCloseMs = Math.ceil(now / stepMs) * stepMs;
      const remMs = Math.max(0, nextCloseMs - now);
      const totalSec = remMs / 1000;
      if (stepMs < 60_000) {
        setCountdownLabel(`${totalSec.toFixed(1)}s`);
      } else if (stepMs < 3_600_000) {
        const mins = Math.floor(totalSec / 60);
        const secs = Math.floor(totalSec % 60);
        setCountdownLabel(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
      } else {
        const hrs = Math.floor(totalSec / 3600);
        const mins = Math.floor((totalSec % 3600) / 60);
        setCountdownLabel(`${hrs}h ${String(mins).padStart(2, '0')}m`);
      }
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, stepMs < 60_000 ? 250 : 1000);
    return () => window.clearInterval(timer);
  }, [stepMs, compact]);

  const visibleIndicators = useMemo(
    () => indicators.filter((ind) => ind.visible),
    [indicators]
  );
  const paneIndicatorCount = useMemo(
    () => visibleIndicators.filter((ind) => !isOverlayIndicator(ind.type)).length,
    [visibleIndicators]
  );
  const indicatorConfigKey = useMemo(
    () =>
      `${pair.id}|${timeframe}|${chartStyle}|` +
      visibleIndicators
        .map(
          (i) =>
            `${i.id}:${i.type}:${i.color}:${i.secondaryColor ?? ''}:${i.period ?? ''}:${i.stdDev ?? ''}:${i.fastPeriod ?? ''}:${i.slowPeriod ?? ''}:${i.signalPeriod ?? ''}:${i.multiplier ?? ''}`
        )
        .join(','),
    [pair.id, timeframe, chartStyle, visibleIndicators]
  );

  // Create chart instance once per pair / timeframe / style
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth || 320,
      height: el.clientHeight || (compact ? 240 : 440),
      layout: {
        background: { type: ColorType.Solid, color: '#0B101B' },
        textColor: '#94a3b8',
        fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
        fontSize: compact ? 10 : 11,
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.08)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.08)' },
      },
      crosshair: {
        mode: 0,
        vertLine: {
          color: 'rgba(34, 211, 238, 0.45)',
          labelBackgroundColor: '#1e293b',
        },
        horzLine: {
          color: 'rgba(34, 211, 238, 0.45)',
          labelBackgroundColor: '#1e293b',
        },
      },
      rightPriceScale: {
        borderColor: 'rgba(148, 163, 184, 0.16)',
        scaleMargins: { top: 0.08, bottom: 0.22 },
      },
      timeScale: {
        borderColor: 'rgba(148, 163, 184, 0.16)',
        timeVisible: !isDaily,
        secondsVisible: isSubMin,
        rightOffset: compact ? 3 : 6,
        barSpacing: compact ? (isSubMin ? 8 : 6) : isSubMin ? 10 : 8,
        minBarSpacing: 2.5,
        tickMarkFormatter: (time: Time) => {
          if (typeof time === 'number') {
            return formatUtcSec(time, isSubMin, isDaily);
          }
          return String(time);
        },
      },
      localization: {
        timeFormatter: (time: Time) => {
          if (typeof time === 'number') {
            return formatCrosshairSec(time, isDaily);
          }
          return String(time);
        },
      },
    });

    const priceFormat = {
      type: 'price' as const,
      precision: Math.max(0, pair.decimals),
      minMove,
    };

    const mainSeries =
      chartStyle === 'line'
        ? chart.addSeries(LineSeries, {
            color: '#38bdf8',
            lineWidth: 2,
            priceFormat,
            lastValueVisible: true,
            priceLineVisible: true,
          })
        : chart.addSeries(CandlestickSeries, {
            upColor: '#10b981',
            downColor: '#f43f5e',
            borderUpColor: '#10b981',
            borderDownColor: '#f43f5e',
            wickUpColor: '#10b981',
            wickDownColor: '#f43f5e',
            priceFormat,
            lastValueVisible: true,
            priceLineVisible: true,
          });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      lastValueVisible: false,
      priceLineVisible: false,
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    const markersPlugin = compact ? null : createSeriesMarkers(mainSeries, []);

    if (!compact) {
      chart.subscribeCrosshairMove((param) => {
        if (!param || !param.time || typeof param.time !== 'number') {
          setHoveredBar(null);
          return;
        }
        const match = normalizedMapRef.current.get(param.time);
        setHoveredBar(match ?? null);
      });
    }

    chartRef.current = chart;
    mainSeriesRef.current = mainSeries;
    volumeSeriesRef.current = volumeSeries;
    markersPluginRef.current = markersPlugin;
    builtIndicatorsRef.current = { configKey: '', entries: [] };
    prevDataMetaRef.current = { key: '', count: 0, lastTime: 0 };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 0 && h > 0) {
          chart.applyOptions({ width: w, height: h });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      priceLinesRef.current = [];
      builtIndicatorsRef.current = { configKey: '', entries: [] };
      markersPluginRef.current = null;
      mainSeriesRef.current = null;
      volumeSeriesRef.current = null;
      chartRef.current = null;
      chart.remove();
    };
  }, [pair.id, pair.decimals, minMove, timeframe, chartStyle, isSubMin, isDaily, compact]);

  // Incremental candle + volume updates without re-fitting zoom on every live tick
  useEffect(() => {
    const chart = chartRef.current;
    const mainSeries = mainSeriesRef.current;
    const volumeSeries = volumeSeriesRef.current;
    if (!chart || !mainSeries || !volumeSeries) return;

    if (normalizedCandles.length === 0) {
      mainSeries.setData([]);
      volumeSeries.setData([]);
      prevDataMetaRef.current = { key: `${pair.id}-${timeframe}-${chartStyle}`, count: 0, lastTime: 0 };
      return;
    }

    const firstTime = normalizedCandles[0].time;
    const last = normalizedCandles[normalizedCandles.length - 1];
    const dataKey = `${pair.id}-${timeframe}-${chartStyle}-${firstTime}`;
    const prev = prevDataMetaRef.current;

    const canIncrementalUpdate =
      prev.key === dataKey &&
      prev.count > 0 &&
      (normalizedCandles.length === prev.count || normalizedCandles.length === prev.count + 1) &&
      last.time >= prev.lastTime;

    if (canIncrementalUpdate) {
      if (normalizedCandles.length === prev.count + 1 && normalizedCandles.length >= 2) {
        const closedPrev = normalizedCandles[normalizedCandles.length - 2];
        if (chartStyle === 'line') {
          (mainSeries as ISeriesApi<'Line', Time>).update({
            time: closedPrev.time,
            value: closedPrev.close,
          });
        } else {
          (mainSeries as ISeriesApi<'Candlestick', Time>).update({
            time: closedPrev.time,
            open: closedPrev.open,
            high: closedPrev.high,
            low: closedPrev.low,
            close: closedPrev.close,
          });
        }
        volumeSeries.update({
          time: closedPrev.time,
          value: closedPrev.volume,
          color: closedPrev.close >= closedPrev.open ? 'rgba(16, 185, 129, 0.42)' : 'rgba(244, 63, 94, 0.42)',
        });
      }

      if (chartStyle === 'line') {
        (mainSeries as ISeriesApi<'Line', Time>).update({
          time: last.time,
          value: last.close,
        });
      } else {
        (mainSeries as ISeriesApi<'Candlestick', Time>).update({
          time: last.time,
          open: last.open,
          high: last.high,
          low: last.low,
          close: last.close,
        });
      }
      volumeSeries.update({
        time: last.time,
        value: last.volume,
        color: last.close >= last.open ? 'rgba(16, 185, 129, 0.48)' : 'rgba(244, 63, 94, 0.48)',
      });
    } else {
      if (chartStyle === 'line') {
        const lineData: LineData<Time>[] = normalizedCandles.map((c) => ({
          time: c.time,
          value: c.close,
        }));
        (mainSeries as ISeriesApi<'Line', Time>).setData(lineData);
      } else {
        const candleData: CandlestickData<Time>[] = normalizedCandles.map((c) => ({
          time: c.time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));
        (mainSeries as ISeriesApi<'Candlestick', Time>).setData(candleData);
      }

      const volData: HistogramData<Time>[] = normalizedCandles.map((c) => ({
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(16, 185, 129, 0.42)' : 'rgba(244, 63, 94, 0.42)',
      }));
      volumeSeries.setData(volData);

      const total = normalizedCandles.length;
      const defaultShow = compact ? 50 : 75;
      if (total > defaultShow) {
        chart.timeScale().setVisibleLogicalRange({
          from: total - defaultShow,
          to: total + (compact ? 2 : 4),
        });
      } else {
        chart.timeScale().fitContent();
      }
    }

    prevDataMetaRef.current = {
      key: dataKey,
      count: normalizedCandles.length,
      lastTime: last.time,
    };
  }, [normalizedCandles, pair.id, timeframe, chartStyle, compact]);

  // Sync Entry, Stop-Loss, Take-Profit, Limit Buy & Highlighted Institutional Level price lines
  useEffect(() => {
    const mainSeries = mainSeriesRef.current;
    if (!mainSeries) return;

    priceLinesRef.current.forEach((line) => {
      try {
        mainSeries.removePriceLine(line);
      } catch {
        // Already removed
      }
    });
    priceLinesRef.current = [];

    const addLine = (
      price: number | null | undefined,
      color: string,
      title: string,
      lineStyle: LineStyle,
      lineWidth: 1 | 2 | 3 | 4 = 2
    ) => {
      if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return;
      const line = mainSeries.createPriceLine({
        price,
        color,
        lineWidth,
        lineStyle,
        axisLabelVisible: true,
        title,
      });
      priceLinesRef.current.push(line);
    };

    if (entryPrice && entryPrice > 0) {
      addLine(entryPrice, '#38bdf8', 'ENTRY', LineStyle.Solid, 2);
    }
    if (stopLossEnabled && stopLossPrice && stopLossPrice > 0) {
      addLine(stopLossPrice, '#fb7185', 'STOP LOSS', LineStyle.Dashed, 2);
    }
    if (pendingLimit) {
      addLine(pendingLimit.targetPrice, '#38bdf8', 'LIMIT BUY', LineStyle.Dotted, 2);
    }
    if (activeTradePlan && activeTradePlan.pairId === pair.id) {
      if (!entryPrice) {
        const midEntry = (activeTradePlan.entryLow + activeTradePlan.entryHigh) / 2;
        addLine(midEntry, '#38bdf8', compact ? 'ENTRY' : 'PLAN ENTRY', LineStyle.Dashed, 1);
      }
      if (!stopLossEnabled || !stopLossPrice) {
        addLine(activeTradePlan.stopLoss, '#fb7185', compact ? 'SL' : 'PLAN SL', LineStyle.Dotted, 1);
      }
      addLine(activeTradePlan.tp1, '#10b981', 'TP1', LineStyle.Dashed, compact ? 1 : 2);
      addLine(activeTradePlan.tp2, '#2dd4bf', 'TP2', LineStyle.Dashed, compact ? 1 : 2);
    }
    if (highlightedLevel && highlightedLevel.pairId === pair.id) {
      addLine(
        highlightedLevel.price,
        highlightedLevel.tone === 'bull' ? '#2dd4bf' : '#fb7185',
        highlightedLevel.label.slice(0, 18),
        LineStyle.LargeDashed,
        1
      );
    }
  }, [
    pair.id,
    chartStyle,
    entryPrice,
    stopLossEnabled,
    stopLossPrice,
    pendingLimit,
    activeTradePlan,
    highlightedLevel,
    compact,
  ]);

  // Sync BUY / SELL / SL / Sweep trade markers (full mode)
  useEffect(() => {
    const plugin = markersPluginRef.current;
    if (!plugin || normalizedCandles.length === 0) return;

    const findNearestTime = (targetMs: number): UTCTimestamp => {
      let best = normalizedCandles[normalizedCandles.length - 1].time;
      let bestDiff = Infinity;
      for (let i = 0; i < normalizedCandles.length; i++) {
        const diff = Math.abs(normalizedCandles[i].timeMs - targetMs);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = normalizedCandles[i].time;
        }
      }
      return best;
    };

    const mapped: SeriesMarker<UTCTimestamp>[] = markers
      .filter((m) => Number.isFinite(m.price))
      .map((m) => {
        const time = findNearestTime(m.timeMs);
        const mType = m.marker.type;
        const isBuy = mType === 'buy' || mType === 'limit_buy';
        return {
          time,
          position: (isBuy ? 'belowBar' : 'aboveBar') as 'belowBar' | 'aboveBar',
          color:
            mType === 'buy'
              ? '#10b981'
              : mType === 'limit_buy'
              ? '#38bdf8'
              : mType === 'sweep' || mType === 'news'
              ? '#f59e0b'
              : '#fb7185',
          shape: (isBuy ? 'arrowUp' : 'arrowDown') as 'arrowUp' | 'arrowDown',
          text: m.marker.label,
        };
      })
      .sort((a, b) => a.time - b.time);

    plugin.setMarkers(mapped);
  }, [markers, normalizedCandles]);

  // Unlimited Indicators: create series ONLY when indicator definitions change; update series data cleanly on ticks
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const configChanged = builtIndicatorsRef.current.configKey !== indicatorConfigKey;

    if (configChanged) {
      builtIndicatorsRef.current.entries.forEach((entry) => {
        entry.seriesList.forEach((s) => {
          try {
            chart.removeSeries(s);
          } catch {
            // Already removed
          }
        });
      });

      const newEntries: BuiltIndicatorEntry[] = [];
      let nextSubPaneIdx = 1;

      visibleIndicators.forEach((ind) => {
        if (ind.type === 'ema' || ind.type === 'sma') {
          const s = chart.addSeries(
            LineSeries,
            {
              color: ind.color,
              lineWidth: 2,
              lastValueVisible: !compact,
              priceLineVisible: false,
              title: compact ? undefined : formatIndicatorLabel(ind),
            },
            0
          );
          newEntries.push({ ind, seriesList: [s] });
        } else if (ind.type === 'vwap') {
          const s = chart.addSeries(
            LineSeries,
            {
              color: ind.color,
              lineWidth: 2,
              lineStyle: LineStyle.Dashed,
              lastValueVisible: !compact,
              priceLineVisible: false,
              title: compact ? undefined : 'VWAP',
            },
            0
          );
          newEntries.push({ ind, seriesList: [s] });
        } else if (ind.type === 'bollinger') {
          const upper = chart.addSeries(
            LineSeries,
            { color: ind.color, lineWidth: 1, lastValueVisible: false, priceLineVisible: false },
            0
          );
          const mid = chart.addSeries(
            LineSeries,
            {
              color: ind.secondaryColor ?? ind.color,
              lineWidth: 1,
              lineStyle: LineStyle.Dotted,
              lastValueVisible: false,
              priceLineVisible: false,
            },
            0
          );
          const lower = chart.addSeries(
            LineSeries,
            { color: ind.color, lineWidth: 1, lastValueVisible: false, priceLineVisible: false },
            0
          );
          newEntries.push({ ind, seriesList: [upper, mid, lower] });
        } else if (ind.type === 'supertrend') {
          const s = chart.addSeries(
            LineSeries,
            {
              color: ind.color,
              lineWidth: 2,
              lastValueVisible: !compact,
              priceLineVisible: false,
              title: compact ? undefined : formatIndicatorLabel(ind),
            },
            0
          );
          newEntries.push({ ind, seriesList: [s] });
        } else if (ind.type === 'rsi') {
          const pIdx = nextSubPaneIdx++;
          const s = chart.addSeries(
            LineSeries,
            {
              color: ind.color,
              lineWidth: 2,
              lastValueVisible: true,
              priceLineVisible: false,
              title: compact ? undefined : formatIndicatorLabel(ind),
            },
            pIdx
          );
          s.createPriceLine({
            price: 70,
            color: 'rgba(244, 63, 94, 0.5)',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: !compact,
            title: compact ? '' : '70',
          });
          s.createPriceLine({
            price: 30,
            color: 'rgba(16, 185, 129, 0.5)',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: !compact,
            title: compact ? '' : '30',
          });
          newEntries.push({ ind, seriesList: [s] });
        } else if (ind.type === 'macd') {
          const pIdx = nextSubPaneIdx++;
          const histSeries = chart.addSeries(
            HistogramSeries,
            { lastValueVisible: false, priceLineVisible: false },
            pIdx
          );
          const macdLine = chart.addSeries(
            LineSeries,
            {
              color: ind.color,
              lineWidth: 2,
              lastValueVisible: !compact,
              priceLineVisible: false,
              title: compact ? undefined : 'MACD',
            },
            pIdx
          );
          const sigLine = chart.addSeries(
            LineSeries,
            {
              color: ind.secondaryColor ?? '#fb923c',
              lineWidth: 1,
              lastValueVisible: false,
              priceLineVisible: false,
              title: compact ? undefined : 'Signal',
            },
            pIdx
          );
          newEntries.push({ ind, seriesList: [histSeries, macdLine, sigLine] });
        } else if (ind.type === 'volume') {
          const pIdx = nextSubPaneIdx++;
          const volSeries = chart.addSeries(
            HistogramSeries,
            {
              priceFormat: { type: 'volume' },
              lastValueVisible: false,
              priceLineVisible: false,
              title: compact ? undefined : 'Vol',
            },
            pIdx
          );
          const volSma = chart.addSeries(
            LineSeries,
            { color: '#facc15', lineWidth: 1, lastValueVisible: false, priceLineVisible: false },
            pIdx
          );
          newEntries.push({ ind, seriesList: [volSeries, volSma] });
        }
      });

      builtIndicatorsRef.current = { configKey: indicatorConfigKey, entries: newEntries };
      lastIndUpdateMsRef.current = 0;
    }

    const entries = builtIndicatorsRef.current.entries;
    if (entries.length === 0 || normalizedCandles.length < 3) return;

    // In compact multi-chart grids, throttle indicator math to ~420ms so 8 live charts never lag
    const nowMs = Date.now();
    if (!configChanged && compact && nowMs - lastIndUpdateMsRef.current < 420) {
      return;
    }
    lastIndUpdateMsRef.current = nowMs;

    const closes = normalizedCandles.map((c) => c.close);
    const candlesForCalc: Candle[] = normalizedCandles.map((c, idx) => ({
      index: idx,
      timeMs: c.timeMs,
      closeTimeMs: c.timeMs + stepMs - 1,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      isClosed: true,
      volume: c.volume,
    }));

    const buildLineData = (vals: Array<number | null>): LineData<Time>[] => {
      const out: LineData<Time>[] = [];
      for (let i = 0; i < vals.length; i++) {
        const v = vals[i];
        if (v !== null && Number.isFinite(v)) {
          out.push({ time: normalizedCandles[i].time, value: v });
        }
      }
      return out;
    };

    entries.forEach(({ ind, seriesList }) => {
      if (ind.type === 'ema') {
        (seriesList[0] as ISeriesApi<'Line', Time>).setData(
          buildLineData(computeEMAValues(closes, ind.period ?? 20))
        );
      } else if (ind.type === 'sma') {
        (seriesList[0] as ISeriesApi<'Line', Time>).setData(
          buildLineData(computeSMAValues(closes, ind.period ?? 50))
        );
      } else if (ind.type === 'vwap') {
        (seriesList[0] as ISeriesApi<'Line', Time>).setData(
          buildLineData(computeVWAP(candlesForCalc))
        );
      } else if (ind.type === 'bollinger') {
        const bb = computeBollingerBands(candlesForCalc, ind.period ?? 20, ind.stdDev ?? 2);
        (seriesList[0] as ISeriesApi<'Line', Time>).setData(buildLineData(bb.upper));
        (seriesList[1] as ISeriesApi<'Line', Time>).setData(buildLineData(bb.middle));
        (seriesList[2] as ISeriesApi<'Line', Time>).setData(buildLineData(bb.lower));
      } else if (ind.type === 'supertrend') {
        const st = computeSupertrend(candlesForCalc, ind.period ?? 10, ind.multiplier ?? 3);
        const pts: LineData<Time>[] = [];
        for (let i = 0; i < st.length; i++) {
          const item = st[i];
          if (item && Number.isFinite(item.value)) {
            pts.push({
              time: normalizedCandles[i].time,
              value: item.value,
              color: item.trend === 'up' ? ind.color : ind.secondaryColor ?? '#f43f5e',
            });
          }
        }
        (seriesList[0] as ISeriesApi<'Line', Time>).setData(pts);
      } else if (ind.type === 'rsi') {
        (seriesList[0] as ISeriesApi<'Line', Time>).setData(
          buildLineData(computeRSI(candlesForCalc, ind.period ?? 14))
        );
      } else if (ind.type === 'macd') {
        const macd = computeMACD(
          candlesForCalc,
          ind.fastPeriod ?? 12,
          ind.slowPeriod ?? 26,
          ind.signalPeriod ?? 9
        );
        const histData: HistogramData<Time>[] = [];
        for (let i = 0; i < macd.histogram.length; i++) {
          const v = macd.histogram[i];
          if (v !== null && Number.isFinite(v)) {
            histData.push({
              time: normalizedCandles[i].time,
              value: v,
              color: v >= 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(244, 63, 94, 0.55)',
            });
          }
        }
        (seriesList[0] as ISeriesApi<'Histogram', Time>).setData(histData);
        (seriesList[1] as ISeriesApi<'Line', Time>).setData(buildLineData(macd.macd));
        (seriesList[2] as ISeriesApi<'Line', Time>).setData(buildLineData(macd.signal));
      } else if (ind.type === 'volume') {
        (seriesList[0] as ISeriesApi<'Histogram', Time>).setData(
          normalizedCandles.map((c) => ({
            time: c.time,
            value: c.volume,
            color:
              c.close >= c.open
                ? ind.color
                : ind.secondaryColor ?? '#f43f5e',
          }))
        );
        (seriesList[1] as ISeriesApi<'Line', Time>).setData(
          buildLineData(
            computeSMAValues(
              normalizedCandles.map((c) => c.volume),
              ind.period ?? 20
            )
          )
        );
      }
    });
  }, [indicatorConfigKey, normalizedCandles, visibleIndicators, stepMs, compact]);

  const activeBar =
    hoveredBar ??
    (normalizedCandles.length > 0 ? normalizedCandles[normalizedCandles.length - 1] : null);
  const barIsUp = activeBar ? activeBar.close >= activeBar.open : true;

  if (compact) {
    return (
      <div
        ref={containerRef}
        className="relative h-full w-full min-h-[210px] bg-[#0B101B] overflow-hidden"
      />
    );
  }

  const containerHeightClass =
    paneIndicatorCount === 0
      ? 'h-[430px] lg:h-[490px]'
      : paneIndicatorCount === 1
      ? 'h-[520px] lg:h-[580px]'
      : 'h-[610px] lg:h-[670px]';

  return (
    <div className="flex flex-col w-full min-w-0">
      {/* Dhan-inspired TradeCharts Pro Header HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0E1523] px-3 py-2 text-[11px] font-mono tabular-nums rounded-t-lg">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span className="font-display font-bold text-cyan-300">
            TradeCharts Pro
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-display font-bold text-white">
            {pair.id} · {timeframe}
          </span>
          {activeBar && (
            <>
              <span className="text-slate-400">
                {formatCrosshairSec(activeBar.time, isDaily)}
              </span>
              <span>
                O <strong className="text-slate-200">{formatPairPrice(activeBar.open, pair)}</strong>
              </span>
              <span>
                H <strong className="text-emerald-300">{formatPairPrice(activeBar.high, pair)}</strong>
              </span>
              <span>
                L <strong className="text-rose-300">{formatPairPrice(activeBar.low, pair)}</strong>
              </span>
              <span>
                C{' '}
                <strong className={barIsUp ? 'text-emerald-400' : 'text-rose-400'}>
                  {formatPairPrice(activeBar.close, pair)}
                </strong>
              </span>
              <span className="text-slate-400">
                Vol <strong className="text-slate-200">{Math.round(activeBar.volume).toLocaleString()}</strong>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {countdownLabel && !isDaily && (
            <span className="text-cyan-300 font-semibold">
              Next {timeframe} bar: {countdownLabel}
            </span>
          )}
          <span
            className={
              feedFreshness === 'live_stream'
                ? 'text-emerald-400 font-semibold'
                : feedFreshness === 'snapshot_poll'
                ? 'text-sky-300 font-semibold'
                : 'text-amber-300 font-semibold'
            }
          >
            {feedSourceName}
          </span>
        </div>
      </div>

      {/* Active Indicators & Entry / SL / TP Strip */}
      {(visibleIndicators.length > 0 || entryPrice || (stopLossEnabled && stopLossPrice) || activeTradePlan) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-800/60 bg-[#0B101B] px-3 py-1.5 font-mono text-[10px] tabular-nums">
          {entryPrice && entryPrice > 0 && (
            <span className="text-sky-300 font-semibold">
              Entry: {formatPairPrice(entryPrice, pair)}
            </span>
          )}
          {stopLossEnabled && stopLossPrice && stopLossPrice > 0 && (
            <span className="text-rose-400 font-semibold">
              SL: {formatPairPrice(stopLossPrice, pair)}
            </span>
          )}
          {activeTradePlan && activeTradePlan.pairId === pair.id && (
            <>
              <span className="text-emerald-400 font-semibold">
                TP1: {formatPairPrice(activeTradePlan.tp1, pair)}
              </span>
              <span className="text-teal-300 font-semibold">
                TP2: {formatPairPrice(activeTradePlan.tp2, pair)}
              </span>
            </>
          )}
          {currentPrice > 0 && (
            <span className="text-slate-400">
              Live: <strong className="text-white">{formatPairPrice(currentPrice, pair)}</strong>
            </span>
          )}
          {visibleIndicators.map((ind) => (
            <span key={ind.id} style={{ color: ind.color }}>
              {formatIndicatorLabel(ind)}
            </span>
          ))}
        </div>
      )}

      {/* Lightweight Charts Canvas Mount */}
      <div
        ref={containerRef}
        className={`relative w-full ${containerHeightClass} bg-[#0B101B] rounded-b-lg overflow-hidden`}
      />
    </div>
  );
};
