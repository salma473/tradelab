import React, { useCallback, useEffect, useRef } from 'react';
import { formatPairPrice } from '../marketFeed';
import {
  BosEvent,
  Candle,
  CandleFootprint,
  ChartStyle,
  HeatmapBand,
  HighlightedChartLevel,
  LiquidityZone,
  MarketPairConfig,
  OrderBlockZone,
  PendingLimitOrder,
  PriceMarkerPoint,
  ResistanceZone,
  SetupTradePlan,
  SwingPoint,
  Timeframe,
  WhaleActivityEvent,
} from '../types';

interface PriceChartProps {
  pair: MarketPairConfig;
  timeframe: Timeframe;
  chartStyle: ChartStyle;
  candles: Candle[];
  markers: PriceMarkerPoint[];
  swings: SwingPoint[];
  resistanceZone: ResistanceZone | null;
  liquidityZones: LiquidityZone[];
  bosEvents: BosEvent[];
  orderBlocks: OrderBlockZone[];
  pendingLimit: PendingLimitOrder | null;
  currentPrice: number;
  entryPrice: number | null;
  stopLossEnabled: boolean;
  stopLossPrice: number | null;
  isLiveConnected: boolean;
  showOverlays: boolean;
  showHeatmap: boolean;
  showFootprint: boolean;
  heatmapBands: HeatmapBand[];
  footprints: CandleFootprint[];
  whaleEvents: WhaleActivityEvent[];
  activeTradePlan: SetupTradePlan | null;
  highlightedLevel?: HighlightedChartLevel | null;
  visibleCount: number;
  panOffset: number;
  onViewChange: (nextVisibleCount: number, nextPanOffset: number) => void;
}

function formatAxisLabel(timeMs: number, timeframe: Timeframe, spansMultipleDays: boolean): string {
  const d = new Date(timeMs);
  if (timeframe === '1d') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  if (spansMultipleDays || timeframe === '1h' || timeframe === '4h') {
    const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${datePart} ${timePart}`;
  }
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatFullTooltipDate(timeMs: number, timeframe: Timeframe): string {
  const d = new Date(timeMs);
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  if (timeframe === '1d') return datePart;
  const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${datePart} ${timePart}`;
}

export const PriceChart: React.FC<PriceChartProps> = ({
  pair,
  timeframe,
  chartStyle,
  candles,
  markers,
  swings,
  resistanceZone,
  liquidityZones,
  bosEvents,
  orderBlocks,
  pendingLimit,
  currentPrice,
  entryPrice,
  stopLossEnabled,
  stopLossPrice,
  isLiveConnected,
  showOverlays,
  showHeatmap,
  showFootprint,
  heatmapBands,
  footprints,
  whaleEvents,
  activeTradePlan,
  highlightedLevel = null,
  visibleCount,
  panOffset,
  onViewChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animPhaseRef = useRef(0);
  const hoverPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragStateRef = useRef<{
    isDragging: boolean;
    startX: number;
    startPanOffset: number;
    chartW: number;
    visibleLen: number;
  }>({
    isDragging: false,
    startX: 0,
    startPanOffset: 0,
    chartW: 600,
    visibleLen: 60,
  });

  const latestPropsRef = useRef({
    pair,
    timeframe,
    chartStyle,
    candles,
    markers,
    swings,
    resistanceZone,
    liquidityZones,
    bosEvents,
    orderBlocks,
    pendingLimit,
    currentPrice,
    entryPrice,
    stopLossEnabled,
    stopLossPrice,
    isLiveConnected,
    showOverlays,
    showHeatmap,
    showFootprint,
    heatmapBands,
    footprints,
    whaleEvents,
    activeTradePlan,
    highlightedLevel,
    visibleCount,
    panOffset,
    onViewChange,
  });

  latestPropsRef.current = {
    pair,
    timeframe,
    chartStyle,
    candles,
    markers,
    swings,
    resistanceZone,
    liquidityZones,
    bosEvents,
    orderBlocks,
    pendingLimit,
    currentPrice,
    entryPrice,
    stopLossEnabled,
    stopLossPrice,
    isLiveConnected,
    showOverlays,
    showHeatmap,
    showFootprint,
    heatmapBands,
    footprints,
    whaleEvents,
    activeTradePlan,
    highlightedLevel,
    visibleCount,
    panOffset,
    onViewChange,
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const {
      pair: activePair,
      timeframe: tf,
      chartStyle: styleMode,
      candles: allCandles,
      markers: markerList,
      swings: swingList,
      resistanceZone: resZone,
      liquidityZones: liqList,
      bosEvents: bosList,
      orderBlocks: obList,
      pendingLimit: limitOrder,
      currentPrice: curPrice,
      entryPrice: ePrice,
      stopLossEnabled: slEnabled,
      stopLossPrice: slPrice,
      isLiveConnected: liveOn,
      showOverlays: overlaysOn,
      showHeatmap: heatmapOn,
      showFootprint: footprintOn,
      heatmapBands: hmBands,
      footprints: fpList,
      whaleEvents: whaleList,
      activeTradePlan: tradePlan,
      highlightedLevel: focusLevel,
      visibleCount: reqVisibleCount,
      panOffset: reqPanOffset,
    } = latestPropsRef.current;

    const rect = container.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(280, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    if (allCandles.length === 0) {
      ctx.font = '500 13px "DM Sans", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Loading multi-day history & live feed for ${activePair.id}...`, width / 2, height / 2);
      ctx.restore();
      return;
    }

    const padLeft = 14;
    const padRight = activePair.id === 'BTC/USDT' ? 88 : 78;
    const padTop = 30;
    const padBottom = 30;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    // Slice visible window for pan & zoom across multi-day history
    const effectiveVisible = Math.min(allCandles.length, Math.max(16, reqVisibleCount));
    const maxPan = Math.max(0, allCandles.length - effectiveVisible);
    const clampedPan = Math.min(maxPan, Math.max(0, reqPanOffset));
    const endIdx = allCandles.length - clampedPan;
    const startIdx = Math.max(0, endIdx - effectiveVisible);
    const visibleCandles = allCandles.slice(startIdx, endIdx);

    dragStateRef.current.chartW = chartW;
    dragStateRef.current.visibleLen = visibleCandles.length;

    const firstVis = visibleCandles[0];
    const lastVis = visibleCandles[visibleCandles.length - 1];
    const isLatestVisible = clampedPan === 0;
    const spansMultipleDays =
      new Date(firstVis.timeMs).toDateString() !== new Date(lastVis.timeMs).toDateString();

    // Collect Y values across visible candles & active trade levels
    const prices: number[] = [];
    visibleCandles.forEach((c) => {
      prices.push(c.high, c.low);
    });
    if (isLatestVisible && curPrice > 0) prices.push(curPrice);
    if (ePrice !== null) prices.push(ePrice);
    if (slEnabled && slPrice !== null) prices.push(slPrice);
    if (limitOrder !== null) prices.push(limitOrder.targetPrice);

    const visRawMin = Math.min(...prices);
    const visRawMax = Math.max(...prices);
    const visSpan = Math.max(curPrice * 0.001 || visRawMax * 0.001, visRawMax - visRawMin);

    // Include nearby Resistance / recent Order Blocks / Active Setup Plan levels if reasonably close
    if (overlaysOn && resZone && resZone.high <= visRawMax + visSpan * 0.65 && resZone.low >= visRawMin - visSpan * 0.45) {
      prices.push(resZone.high, resZone.low);
    }
    if (overlaysOn) {
      obList.slice(-3).forEach((ob) => {
        if (ob.high <= visRawMax + visSpan * 0.5 && ob.low >= visRawMin - visSpan * 0.5) {
          prices.push(ob.low, ob.high);
        }
      });
    }
    if (heatmapOn) {
      hmBands.forEach((band) => {
        if (band.high <= visRawMax + visSpan * 0.7 && band.low >= visRawMin - visSpan * 0.7) {
          prices.push(band.low, band.high);
        }
      });
    }
    if (tradePlan && isLatestVisible) {
      [tradePlan.entryLow, tradePlan.entryHigh, tradePlan.stopLoss, tradePlan.tp1, tradePlan.tp2].forEach((lvl) => {
        if (lvl <= visRawMax + visSpan * 1.4 && lvl >= visRawMin - visSpan * 1.4) {
          prices.push(lvl);
        }
      });
    }
    if (focusLevel && focusLevel.pairId === activePair.id) {
      prices.push(focusLevel.price);
      if (
        focusLevel.low !== undefined &&
        focusLevel.low >= visRawMin - visSpan * 2 &&
        focusLevel.low <= visRawMax + visSpan * 2
      ) {
        prices.push(focusLevel.low);
      }
      if (
        focusLevel.high !== undefined &&
        focusLevel.high >= visRawMin - visSpan * 2 &&
        focusLevel.high <= visRawMax + visSpan * 2
      ) {
        prices.push(focusLevel.high);
      }
    }

    const rawMin = Math.min(...prices);
    const rawMax = Math.max(...prices);
    const span = Math.max(curPrice * 0.001 || rawMax * 0.001, rawMax - rawMin);
    const minY = rawMin - span * 0.16;
    const maxY = rawMax + span * 0.16;

    const totalSlots = Math.max(visibleCandles.length, 12);
    const stepX = chartW / totalSlots;
    const xForVisibleIdx = (vIdx: number) => padLeft + vIdx * stepX + stepX * 0.5;

    const findXForTimeMs = (tMs: number): number => {
      if (tMs <= firstVis.timeMs) return padLeft;
      if (tMs >= lastVis.closeTimeMs) return padLeft + chartW;
      let bestIdx = 0;
      let bestDist = Math.abs(visibleCandles[0].timeMs - tMs);
      for (let i = 1; i < visibleCandles.length; i++) {
        const d = Math.abs(visibleCandles[i].timeMs - tMs);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return xForVisibleIdx(bestIdx);
    };

    const yForPrice = (p: number) => padTop + ((maxY - p) / (maxY - minY)) * chartH;

    // 1. Horizontal Gridlines & Right Price Axis
    const gridCount = 5;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= gridCount; i++) {
      const ratio = i / gridCount;
      const priceVal = maxY - ratio * (maxY - minY);
      const y = padTop + ratio * chartH;

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.lineWidth = 1;
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + chartW, y);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.fillText(formatPairPrice(priceVal, activePair), padLeft + chartW + 8, y);
    }

    // 2. Multi-Day / Real Clock Timestamps on X-Axis
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const maxTicks = width < 520 ? 4 : 6;
    const labelStride = Math.max(1, Math.floor(visibleCandles.length / maxTicks));
    visibleCandles.forEach((c, vIdx) => {
      const isLast = vIdx === visibleCandles.length - 1;
      if (vIdx % labelStride === 0 || (isLast && vIdx > 2)) {
        const x = xForVisibleIdx(vIdx);
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
        ctx.lineWidth = 1;
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + chartH);
        ctx.stroke();

        ctx.fillStyle = isLast ? '#94a3b8' : '#64748b';
        ctx.fillText(formatAxisLabel(c.timeMs, tf, spansMultipleDays), x, padTop + chartH + 8);
      }
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, chartW, chartH);
    ctx.clip();

    // 2.5 Liquidity Heatmap Overlay (glowing horizontal pools behind candles)
    if (heatmapOn && hmBands.length > 0) {
      let labeledCount = 0;
      hmBands.forEach((band) => {
        const yTop = yForPrice(band.high);
        const yBot = yForPrice(band.low);
        const yMid = yForPrice(band.mid);
        if (yBot < padTop || yTop > padTop + chartH) return;

        const bandH = Math.max(14, yBot - yTop);
        const alphaBase = 0.08 + band.strength * 0.16;
        const isMagnetPool = band.role === 'High Liquidity Pool (Magnet / TP Zone)';
        const rgb = isMagnetPool ? '245, 158, 11' : '20, 184, 166';

        const grad = ctx.createLinearGradient(0, yMid - bandH / 2, 0, yMid + bandH / 2);
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.5, `rgba(${rgb}, ${alphaBase.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(padLeft, yMid - bandH / 2, chartW, bandH);

        // Glowing core heat ridge
        ctx.strokeStyle = `rgba(${rgb}, ${(0.28 + band.strength * 0.35).toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(padLeft, yMid);
        ctx.lineTo(padLeft + chartW, yMid);
        ctx.stroke();

        // Label top 3 major bands unobtrusively
        if (labeledCount < 3) {
          labeledCount += 1;
          ctx.font = '600 9.5px "DM Sans", sans-serif';
          ctx.fillStyle = isMagnetPool ? '#fde68a' : '#5eead4';
          ctx.textAlign = 'left';
          ctx.textBaseline = band.side === 'above' ? 'bottom' : 'top';
          ctx.fillText(
            `${band.role} · ${formatPairPrice(band.mid, activePair)}`,
            padLeft + 10,
            band.side === 'above' ? yMid - 3 : yMid + 3
          );
        }
      });
    }

    // 3. Resistance Zone Ceiling Band
    if (overlaysOn && resZone) {
      const yTop = yForPrice(resZone.high);
      const yBot = yForPrice(resZone.low);
      const xStart = Math.max(padLeft, findXForTimeMs(resZone.timeMs));
      const boxH = Math.max(8, yBot - yTop);

      if (yBot >= padTop && yTop <= padTop + chartH) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.10)';
        ctx.fillRect(xStart, yTop, padLeft + chartW - xStart, boxH);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xStart, yTop);
        ctx.lineTo(padLeft + chartW, yTop);
        ctx.moveTo(xStart, yBot);
        ctx.lineTo(padLeft + chartW, yBot);
        ctx.stroke();

        ctx.font = '600 10px "DM Sans", sans-serif';
        ctx.fillStyle = '#fda4af';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(
          `Resistance Ceiling ${formatPairPrice(resZone.low, activePair)}–${formatPairPrice(resZone.high, activePair)}`,
          padLeft + chartW - 8,
          Math.max(padTop + 12, yTop - 3)
        );
      }
    }

    // 4. Order Block (OB) Zones (carry historical OBs forward cleanly)
    if (overlaysOn) {
      obList
        .filter((ob) => ob.timeMs <= lastVis.closeTimeMs)
        .slice(-3)
        .forEach((ob) => {
          const yTop = yForPrice(ob.high);
          const yBot = yForPrice(ob.low);
          if (yBot < padTop || yTop > padTop + chartH) return;

          const xStart = Math.max(padLeft, findXForTimeMs(ob.timeMs));
          const boxH = Math.max(10, yBot - yTop);
          const isBull = ob.kind === 'bullish';

          ctx.fillStyle = isBull ? 'rgba(16, 185, 129, 0.12)' : 'rgba(168, 85, 247, 0.12)';
          ctx.fillRect(xStart, yTop, padLeft + chartW - xStart, boxH);

          ctx.strokeStyle = isBull ? 'rgba(16, 185, 129, 0.45)' : 'rgba(168, 85, 247, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(xStart, yTop, padLeft + chartW - xStart, boxH);

          ctx.font = '600 10px "DM Sans", sans-serif';
          ctx.fillStyle = isBull ? '#6ee7b7' : '#d8b4fe';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            `${isBull ? 'Bullish OB' : 'Bearish OB'} ${formatPairPrice(ob.low, activePair)}–${formatPairPrice(ob.high, activePair)}`,
            xStart + 6,
            yTop + boxH / 2
          );
        });
    }

    // 5. Liquidity Zones
    if (overlaysOn) {
      const relevantLiq = liqList.filter((z) => z.timeMs <= lastVis.closeTimeMs);
      const latestBuyLiq = [...relevantLiq].reverse().find((z) => z.kind === 'buy_side');
      const latestSellLiq = [...relevantLiq].reverse().find((z) => z.kind === 'sell_side');
      [latestBuyLiq, latestSellLiq].forEach((lz) => {
        if (!lz) return;
        const y = yForPrice(lz.level);
        if (y < padTop || y > padTop + chartH) return;

        const xStart = Math.max(padLeft, findXForTimeMs(lz.timeMs));
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([2, 4]);
        ctx.strokeStyle = lz.swept ? 'rgba(251, 191, 36, 0.5)' : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.25;
        ctx.moveTo(xStart, y);
        ctx.lineTo(padLeft + chartW, y);
        ctx.stroke();
        ctx.restore();

        ctx.font = '600 9.5px "DM Sans", sans-serif';
        ctx.fillStyle = lz.swept ? '#fcd34d' : '#94a3b8';
        ctx.textAlign = 'right';
        ctx.textBaseline = lz.kind === 'buy_side' ? 'bottom' : 'top';
        const label = lz.swept
          ? `Liquidity Swept ${formatPairPrice(lz.level, activePair)}`
          : lz.kind === 'buy_side'
          ? `Liquidity High ${formatPairPrice(lz.level, activePair)}`
          : `Liquidity Low ${formatPairPrice(lz.level, activePair)}`;
        ctx.fillText(label, padLeft + chartW - 8, lz.kind === 'buy_side' ? y - 3 : y + 3);
      });
    }

    // 6. Break of Structure (BOS) Lines intersecting visible slice
    if (overlaysOn) {
      bosList
        .filter((b) => b.tBreakMs >= firstVis.timeMs && b.tStartMs <= lastVis.closeTimeMs)
        .slice(-4)
        .forEach((bos) => {
          const y = yForPrice(bos.level);
          if (y < padTop || y > padTop + chartH) return;

          const x1 = Math.max(padLeft, findXForTimeMs(bos.tStartMs));
          const x2 = Math.min(padLeft + chartW, findXForTimeMs(bos.tBreakMs));
          const color = bos.direction === 'bullish' ? '#34d399' : '#fb7185';

          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([5, 3]);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();
          ctx.restore();

          const midX = (x1 + x2) / 2;
          const badgeText = bos.direction === 'bullish' ? 'BOS ↑' : 'BOS ↓';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          const tw = ctx.measureText(badgeText).width;
          ctx.fillStyle = 'rgba(11, 16, 27, 0.9)';
          ctx.fillRect(midX - tw / 2 - 4, y - 8, tw + 8, 16);
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeText, midX, y);
        });
    }

    // 7. Pending Limit Buy Line
    if (limitOrder !== null) {
      const limY = yForPrice(limitOrder.targetPrice);
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.moveTo(padLeft, limY);
      ctx.lineTo(padLeft + chartW, limY);
      ctx.stroke();
      ctx.restore();

      const limLabel = `Limit Buy @ ${formatPairPrice(limitOrder.targetPrice, activePair)} (Waiting)`;
      ctx.font = '600 10.5px "DM Sans", sans-serif';
      const lw = ctx.measureText(limLabel).width;
      ctx.fillStyle = 'rgba(14, 21, 35, 0.92)';
      ctx.fillRect(padLeft + 8, limY - 21, lw + 14, 18);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft + 8, limY - 21, lw + 14, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(limLabel, padLeft + 15, limY - 12);
    }

    // 8. Safety Stop-Loss Zone & Line
    const effectiveStopPrice =
      slEnabled && slPrice !== null
        ? slPrice
        : slEnabled
        ? Number((curPrice * 0.95).toFixed(activePair.decimals))
        : null;

    if (effectiveStopPrice !== null) {
      const slY = Math.min(padTop + chartH, Math.max(padTop, yForPrice(effectiveStopPrice)));

      const dangerGrad = ctx.createLinearGradient(0, slY, 0, padTop + chartH);
      dangerGrad.addColorStop(0, ePrice !== null ? 'rgba(245, 158, 11, 0.13)' : 'rgba(245, 158, 11, 0.05)');
      dangerGrad.addColorStop(1, 'rgba(239, 68, 68, 0.02)');
      ctx.fillStyle = dangerGrad;
      ctx.fillRect(padLeft, slY, chartW, padTop + chartH - slY);

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = ePrice !== null ? 'rgba(245, 158, 11, 0.92)' : 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = ePrice !== null ? 1.75 : 1.25;
      ctx.moveTo(padLeft, slY);
      ctx.lineTo(padLeft + chartW, slY);
      ctx.stroke();
      ctx.restore();

      const slLabel =
        ePrice !== null
          ? `Safety Stop-Loss ${formatPairPrice(effectiveStopPrice, activePair)}`
          : `Stop-Loss Preview ${formatPairPrice(effectiveStopPrice, activePair)}`;
      ctx.font = '600 10.5px "DM Sans", sans-serif';
      const textW = ctx.measureText(slLabel).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(padLeft + 8, slY + 4, textW + 14, 18);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft + 8, slY + 4, textW + 14, 18);
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(slLabel, padLeft + 15, slY + 13);
    }

    // 9. Entry Price Line
    if (ePrice !== null) {
      const entryY = Math.min(padTop + chartH, Math.max(padTop, yForPrice(ePrice)));
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.moveTo(padLeft, entryY);
      ctx.lineTo(padLeft + chartW, entryY);
      ctx.stroke();
      ctx.restore();

      const entryLabel = `Your Buy ${formatPairPrice(ePrice, activePair)}`;
      ctx.font = '600 10.5px "DM Sans", sans-serif';
      const ew = ctx.measureText(entryLabel).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(padLeft + 8, entryY - 21, ew + 14, 18);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padLeft + 8, entryY - 21, ew + 14, 18);
      ctx.fillStyle = '#7dd3fc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(entryLabel, padLeft + 15, entryY - 12);
    }

    // 9.5 Visual Entry Zone, Safety SL, TP1 & TP2 Lines (for active/inspected A+ or B+ setups)
    if (tradePlan) {
      const eLowY = yForPrice(tradePlan.entryLow);
      const eHighY = yForPrice(tradePlan.entryHigh);
      const eMidY = yForPrice(tradePlan.entryMid);
      const tp1Y = yForPrice(tradePlan.tp1);
      const tp2Y = yForPrice(tradePlan.tp2);
      const planSlY = yForPrice(tradePlan.stopLoss);

      // Entry Zone band
      if (eLowY >= padTop && eHighY <= padTop + chartH) {
        const bandTop = Math.min(eHighY, eLowY);
        const bandHeight = Math.max(8, Math.abs(eLowY - eHighY));
        ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.fillRect(padLeft, bandTop, chartW, bandHeight);
      }

      const drawPlanLine = (
        yRaw: number,
        color: string,
        label: string,
        alignRight: boolean,
        dash: number[]
      ) => {
        if (yRaw < padTop - 4 || yRaw > padTop + chartH + 4) return;
        const y = Math.min(padTop + chartH - 2, Math.max(padTop + 2, yRaw));
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash(dash);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + chartW, y);
        ctx.stroke();
        ctx.restore();

        ctx.font = '700 10px "JetBrains Mono", monospace';
        const tw = ctx.measureText(label).width;
        const boxX = alignRight ? padLeft + chartW - tw - 22 : padLeft + 10;
        const boxY = Math.max(padTop + 2, Math.min(padTop + chartH - 18, y - 9));
        ctx.fillStyle = 'rgba(11, 16, 27, 0.92)';
        ctx.fillRect(boxX, boxY, tw + 12, 16);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX, boxY, tw + 12, 16);
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, boxX + 6, boxY + 8);
      };

      drawPlanLine(
        eMidY,
        '#38bdf8',
        `Entry ${formatPairPrice(tradePlan.entryMid, activePair)}`,
        true,
        [5, 4]
      );
      drawPlanLine(
        planSlY,
        '#fb7185',
        `SL ${formatPairPrice(tradePlan.stopLoss, activePair)}`,
        true,
        [4, 4]
      );
      drawPlanLine(
        tp1Y,
        '#34d399',
        `TP1 ${formatPairPrice(tradePlan.tp1, activePair)} (1:${tradePlan.rrRatio1.toFixed(1)})`,
        true,
        [6, 3]
      );
      drawPlanLine(
        tp2Y,
        '#2dd4bf',
        `TP2 ${formatPairPrice(tradePlan.tp2, activePair)} (1:${tradePlan.rrRatio2.toFixed(1)} R:R)`,
        true,
        [6, 3]
      );
    }

    // 9.7 Highlighted Institutional / Hedge Fund Price Level
    if (focusLevel && focusLevel.pairId === activePair.id) {
      const fy = yForPrice(focusLevel.price);
      if (fy >= padTop - 6 && fy <= padTop + chartH + 6) {
        const clampedFy = Math.min(padTop + chartH - 2, Math.max(padTop + 2, fy));
        const isBull = focusLevel.tone === 'bull';
        const lineCol = isBull ? '#2dd4bf' : '#fb7185';
        const bandCol = isBull ? 'rgba(45, 212, 191, 0.14)' : 'rgba(251, 113, 133, 0.14)';

        if (focusLevel.low !== undefined && focusLevel.high !== undefined) {
          const fyTop = Math.max(padTop, yForPrice(focusLevel.high));
          const fyBot = Math.min(padTop + chartH, yForPrice(focusLevel.low));
          ctx.fillStyle = bandCol;
          ctx.fillRect(padLeft, fyTop, chartW, Math.max(8, fyBot - fyTop));
        }

        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([7, 4]);
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 2;
        ctx.moveTo(padLeft, clampedFy);
        ctx.lineTo(padLeft + chartW, clampedFy);
        ctx.stroke();
        ctx.restore();

        if (
          focusLevel.timeMs &&
          focusLevel.timeMs >= firstVis.timeMs &&
          focusLevel.timeMs <= lastVis.closeTimeMs
        ) {
          const fx = findXForTimeMs(focusLevel.timeMs);
          ctx.beginPath();
          ctx.arc(fx, clampedFy, 7, 0, Math.PI * 2);
          ctx.fillStyle = bandCol;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(fx, clampedFy, 4, 0, Math.PI * 2);
          ctx.fillStyle = lineCol;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#0b101b';
          ctx.stroke();
        }

        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        const fTw = ctx.measureText(focusLevel.label).width;
        const fBoxW = fTw + 14;
        const fBoxX = padLeft + 10;
        const fBoxY = Math.max(padTop + 4, Math.min(padTop + chartH - 22, clampedFy - 10));
        ctx.fillStyle = 'rgba(11, 16, 27, 0.94)';
        ctx.fillRect(fBoxX, fBoxY, fBoxW, 19);
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(fBoxX, fBoxY, fBoxW, 19);
        ctx.fillStyle = lineCol;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(focusLevel.label, fBoxX + 7, fBoxY + 9.5);
      }
    }

    // 10. Real Live Candlesticks (with optional Footprint & Delta Imbalance overlay) OR Line Curve
    if (styleMode === 'candles') {
      const bodyW = footprintOn
        ? Math.max(4, Math.min(22, stepX * 0.78))
        : Math.max(2, Math.min(14, stepX * 0.66));
      let lastDeltaLabelX = -100;

      visibleCandles.forEach((c, vIdx) => {
        const cx = xForVisibleIdx(vIdx);
        const yOpen = yForPrice(c.open);
        const yClose = yForPrice(c.close);
        const yHigh = yForPrice(c.high);
        const yLow = yForPrice(c.low);
        const isBull = c.close >= c.open;
        const color = isBull ? '#10b981' : '#f43f5e';
        const fp = fpList[startIdx + vIdx];

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = stepX < 5 ? 1 : 1.5;
        ctx.moveTo(cx, yHigh);
        ctx.lineTo(cx, yLow);
        ctx.stroke();

        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(2, Math.abs(yClose - yOpen));

        if (footprintOn && fp) {
          // Draw candle body shell tinted softly so internal Footprint slices shine through
          ctx.fillStyle = isBull ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.22)';
          ctx.fillRect(cx - bodyW / 2, bodyTop, bodyW, bodyH);
          ctx.strokeStyle =
            fp.imbalance === 'buy_imbalance'
              ? '#34d399'
              : fp.imbalance === 'sell_imbalance'
              ? '#fb7185'
              : fp.imbalance === 'absorption'
              ? '#fbbf24'
              : color;
          ctx.lineWidth = fp.imbalance !== 'neutral' ? 1.6 : 1;
          ctx.strokeRect(cx - bodyW / 2, bodyTop, bodyW, bodyH);

          // Render internal Buy (right) vs Sell (left) pressure bars inside the candle range
          const rangeH = Math.max(6, yLow - yHigh);
          const sliceH = Math.max(2, (rangeH / fp.slices.length) - 1);
          const halfBarW = Math.max(2, bodyW * 0.48);

          fp.slices.forEach((sl, sIdx) => {
            const sy = yLow - ((sIdx + 0.5) / fp.slices.length) * rangeH;
            const sellW = halfBarW * sl.sellShare;
            const buyW = halfBarW * sl.buyShare;

            ctx.fillStyle = sl.imbalance === 'sell' ? '#fb7185' : 'rgba(244, 63, 94, 0.72)';
            ctx.fillRect(cx - sellW, sy - sliceH / 2, sellW, sliceH);

            ctx.fillStyle = sl.imbalance === 'buy' ? '#34d399' : 'rgba(16, 185, 129, 0.72)';
            ctx.fillRect(cx, sy - sliceH / 2, buyW, sliceH);
          });

          // Draw Net Delta label on key imbalance candles without crowding
          if (
            (fp.imbalance !== 'neutral' || vIdx === visibleCandles.length - 1) &&
            cx - lastDeltaLabelX >= 42
          ) {
            lastDeltaLabelX = cx;
            const dVal = Math.round(fp.netDelta);
            const dLabel = `${dVal >= 0 ? '+' : ''}${dVal}Δ`;
            ctx.font = '700 8.5px "JetBrains Mono", monospace';
            ctx.fillStyle = dVal >= 0 ? '#6ee7b7' : '#fda4af';
            ctx.textAlign = 'center';
            ctx.textBaseline = dVal >= 0 ? 'top' : 'bottom';
            ctx.fillText(
              dLabel,
              cx,
              dVal >= 0 ? Math.min(padTop + chartH - 12, yLow + 3) : Math.max(padTop + 12, yHigh - 3)
            );
          }
        } else {
          ctx.fillStyle = color;
          ctx.fillRect(cx - bodyW / 2, bodyTop, bodyW, bodyH);
        }
      });
    } else {
      const firstOpen = visibleCandles[0].open;
      const isUp = lastVis.close >= (ePrice ?? firstOpen);
      const lineColor = isUp ? '#10b981' : '#f43f5e';
      const fillTop = isUp ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.18)';

      ctx.beginPath();
      visibleCandles.forEach((c, vIdx) => {
        const x = xForVisibleIdx(vIdx);
        const y = yForPrice(c.close);
        if (vIdx === 0) {
          ctx.moveTo(x, y);
        } else {
          const prevX = xForVisibleIdx(vIdx - 1);
          const prevY = yForPrice(visibleCandles[vIdx - 1].close);
          const midX = (prevX + x) / 2;
          ctx.bezierCurveTo(midX, prevY, midX, y, x, y);
        }
      });

      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.lineTo(xForVisibleIdx(visibleCandles.length - 1), padTop + chartH);
      ctx.lineTo(xForVisibleIdx(0), padTop + chartH);
      ctx.closePath();

      const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
      areaGrad.addColorStop(0, fillTop);
      areaGrad.addColorStop(1, 'rgba(11, 16, 27, 0.0)');
      ctx.fillStyle = areaGrad;
      ctx.fill();
    }

    // 11. Swing Structure Labels inside visible window (H, L, HH, HL, LH, LL)
    if (overlaysOn) {
      swingList
        .filter((sw) => sw.candleIndex >= startIdx && sw.candleIndex < endIdx)
        .slice(-12)
        .forEach((sw) => {
          const vIdx = sw.candleIndex - startIdx;
          const sx = xForVisibleIdx(vIdx);
          const sy = yForPrice(sw.price);
          const isHigh = sw.kind === 'high';
          const yOffset = isHigh ? sy - 13 : sy + 13;

          const isBullTag = sw.label === 'HH' || sw.label === 'HL';
          const isBearTag = sw.label === 'LH' || sw.label === 'LL';

          ctx.font = '700 10px "JetBrains Mono", monospace';
          const tw = ctx.measureText(sw.label).width;
          ctx.fillStyle = 'rgba(11, 16, 27, 0.88)';
          ctx.fillRect(sx - tw / 2 - 4, yOffset - 7, tw + 8, 14);
          ctx.fillStyle = isBullTag ? '#34d399' : isBearTag ? '#fda4af' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sw.label, sx, yOffset);
        });
    }

    // 12. Trade & Sweep Markers inside visible window
    markerList
      .filter((pt) => pt.timeMs >= firstVis.timeMs && pt.timeMs <= lastVis.closeTimeMs)
      .forEach((pt) => {
        const mx = findXForTimeMs(pt.timeMs);
        const my = yForPrice(pt.price);

        let bg = '#38bdf8';
        let shortText = '•';
        if (pt.marker.type === 'buy') {
          bg = '#10b981';
          shortText = 'B';
        } else if (pt.marker.type === 'limit_buy') {
          bg = '#38bdf8';
          shortText = 'LB';
        } else if (pt.marker.type === 'sell') {
          bg = '#cbd5e1';
          shortText = 'S';
        } else if (pt.marker.type === 'stoploss') {
          bg = '#f59e0b';
          shortText = 'SL';
        } else if (pt.marker.type === 'news') {
          bg = '#a78bfa';
          shortText = 'N';
        } else if (pt.marker.type === 'sweep') {
          bg = '#fbbf24';
          shortText = 'SW';
        }

        ctx.beginPath();
        ctx.arc(mx, my, 9.5, 0, Math.PI * 2);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0b101b';
        ctx.stroke();

        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0b101b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortText, mx, my + 0.5);
      });

    // 12.5 Whale Entry, Whale Exit & Defense Wall Markers inside visible window
    if (overlaysOn || heatmapOn || footprintOn) {
      whaleList
        .filter((w) => w.timeMs >= firstVis.timeMs && w.timeMs <= lastVis.closeTimeMs)
        .slice(0, 4)
        .forEach((w) => {
          const wx = findXForTimeMs(w.timeMs);
          const wy = yForPrice(w.price);
          if (wy < padTop || wy > padTop + chartH) return;

          const isEntry =
            w.actionTag === 'Whale Entry' ||
            w.kind === 'whale_entry' ||
            w.kind === 'whale_buy_wall' ||
            w.kind === 'whale_buy_absorption';
          const tag =
            w.actionTag === 'Whale Entry'
              ? 'W-IN ↑'
              : w.actionTag === 'Whale Exit'
              ? 'W-OUT ↓'
              : isEntry
              ? 'W↑'
              : 'W↓';

          const yTag = isEntry
            ? Math.min(padTop + chartH - 12, wy + 16)
            : Math.max(padTop + 12, wy - 16);

          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const tagW = Math.max(24, ctx.measureText(tag).width + 10);
          ctx.fillStyle = isEntry ? 'rgba(20, 184, 166, 0.94)' : 'rgba(244, 63, 94, 0.94)';
          ctx.fillRect(wx - tagW / 2, yTag - 7.5, tagW, 15);
          ctx.strokeStyle = '#0b101b';
          ctx.lineWidth = 1;
          ctx.strokeRect(wx - tagW / 2, yTag - 7.5, tagW, 15);
          ctx.fillStyle = '#0b101b';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, wx, yTag + 0.5);
        });
    }

    // 13. Crosshair Hover Guide
    let hoveredCandle: Candle | null = null;
    const hp = hoverPosRef.current;
    if (
      hp &&
      !dragStateRef.current.isDragging &&
      hp.x >= padLeft &&
      hp.x <= padLeft + chartW &&
      hp.y >= padTop &&
      hp.y <= padTop + chartH
    ) {
      const approxIdx = Math.min(
        visibleCandles.length - 1,
        Math.max(0, Math.floor((hp.x - padLeft) / stepX))
      );
      hoveredCandle = visibleCandles[approxIdx] ?? null;
      const snapX = xForVisibleIdx(approxIdx);

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.moveTo(snapX, padTop);
      ctx.lineTo(snapX, padTop + chartH);
      ctx.moveTo(padLeft, hp.y);
      ctx.lineTo(padLeft + chartW, hp.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // 14. Top OHLC / Multi-Day Inspection Readout (+ Footprint Buy/Sell & Delta when active)
    const readoutCandle = hoveredCandle ?? allCandles[allCandles.length - 1];
    if (readoutCandle) {
      const isUp = readoutCandle.close >= readoutCandle.open;
      const readoutFp = fpList[readoutCandle.index];
      const deltaPart =
        footprintOn && readoutFp
          ? `  |  Buy ${Math.round(readoutFp.buyVolume)} · Sell ${Math.round(readoutFp.sellVolume)} · Δ ${readoutFp.netDelta >= 0 ? '+' : ''}${Math.round(readoutFp.netDelta)}${
              readoutFp.imbalance === 'buy_imbalance'
                ? ' [Buy Imb]'
                : readoutFp.imbalance === 'sell_imbalance'
                ? ' [Sell Imb]'
                : readoutFp.imbalance === 'absorption'
                ? ' [Absorb]'
                : ''
            }`
          : '';
      const readoutText = `${formatFullTooltipDate(readoutCandle.timeMs, tf)}  ·  O ${formatPairPrice(readoutCandle.open, activePair)}  H ${formatPairPrice(readoutCandle.high, activePair)}  L ${formatPairPrice(readoutCandle.low, activePair)}  C ${formatPairPrice(readoutCandle.close, activePair)}${deltaPart}`;
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = hoveredCandle ? (isUp ? '#6ee7b7' : '#fda4af') : '#94a3b8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(readoutText, padLeft + 2, 7);
    }

    // 15. Live Price Line + Tip + Right-Axis Tag
    const liveCandle = allCandles[allCandles.length - 1];
    if (liveCandle) {
      const isUp = liveCandle.close >= liveCandle.open;
      const lineColor = isUp ? '#10b981' : '#f43f5e';
      const tipY = Math.min(padTop + chartH, Math.max(padTop, yForPrice(liveCandle.close)));

      // Horizontal dotted live reference line across chart
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = isUp ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 1;
      ctx.moveTo(padLeft, tipY);
      ctx.lineTo(padLeft + chartW, tipY);
      ctx.stroke();
      ctx.restore();

      if (isLatestVisible) {
        const tipX = xForVisibleIdx(visibleCandles.length - 1);
        if (liveOn) {
          animPhaseRef.current = (animPhaseRef.current + 0.05) % (Math.PI * 2);
          const pulseRadius = 7 + Math.sin(animPhaseRef.current) * 3;
          ctx.beginPath();
          ctx.arc(tipX, tipY, pulseRadius, 0, Math.PI * 2);
          ctx.fillStyle = isUp ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.28)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = lineColor;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0b101b';
        ctx.stroke();
      }

      const tagW = padRight - 6;
      ctx.fillStyle = lineColor;
      ctx.fillRect(padLeft + chartW + 4, tipY - 10, tagW, 20);
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#0b101b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        formatPairPrice(liveCandle.close, activePair),
        padLeft + chartW + 4 + tagW / 2,
        tipY + 0.5
      );
    }

    ctx.restore();
  }, []);

  useEffect(() => {
    draw();
  }, [
    draw,
    pair,
    timeframe,
    chartStyle,
    candles,
    markers,
    swings,
    resistanceZone,
    liquidityZones,
    bosEvents,
    orderBlocks,
    pendingLimit,
    currentPrice,
    entryPrice,
    stopLossEnabled,
    stopLossPrice,
    isLiveConnected,
    showOverlays,
    showHeatmap,
    showFootprint,
    heatmapBands,
    footprints,
    whaleEvents,
    activeTradePlan,
    highlightedLevel,
    visibleCount,
    panOffset,
  ]);

  useEffect(() => {
    if (!isLiveConnected) return;
    let rafId = 0;
    const tick = () => {
      draw();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isLiveConnected, draw]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let resizeRafId = 0;
    const observer = new ResizeObserver(() => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        draw();
      });
    });

    observer.observe(container);
    return () => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      observer.disconnect();
    };
  }, [draw]);

  // Native non-passive wheel zoom listener so scrolling inside the chart zooms smoothly without scrolling the page
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      const { candles: allCandles, visibleCount: curVis, panOffset: curPan, onViewChange: emit } =
        latestPropsRef.current;
      if (allCandles.length < 18) return;
      e.preventDefault();

      const step = Math.max(4, Math.round(curVis * 0.14));
      const nextVis =
        e.deltaY < 0
          ? Math.max(16, curVis - step)
          : Math.min(allCandles.length, curVis + step);
      const maxPan = Math.max(0, allCandles.length - nextVis);
      const nextPan = Math.min(maxPan, Math.max(0, curPan));
      emit(nextVis, nextPan);
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const { panOffset: curPan } = latestPropsRef.current;
    dragStateRef.current.isDragging = true;
    dragStateRef.current.startX = e.clientX;
    dragStateRef.current.startPanOffset = curPan;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    hoverPosRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (dragStateRef.current.isDragging) {
      const { candles: allCandles, visibleCount: curVis, onViewChange: emit } =
        latestPropsRef.current;
      const pxDelta = e.clientX - dragStateRef.current.startX;
      const pxPerCandle = Math.max(
        2,
        dragStateRef.current.chartW / Math.max(1, dragStateRef.current.visibleLen)
      );
      const candleShift = Math.round(pxDelta / pxPerCandle);
      const maxPan = Math.max(0, allCandles.length - Math.min(allCandles.length, Math.max(16, curVis)));
      const nextPan = Math.min(maxPan, Math.max(0, dragStateRef.current.startPanOffset + candleShift));
      emit(curVis, nextPan);
    } else {
      draw();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.isDragging) {
      dragStateRef.current.isDragging = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
      draw();
    }
  };

  const handlePointerLeave = () => {
    hoverPosRef.current = null;
    dragStateRef.current.isDragging = false;
    draw();
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      className="relative h-full w-full min-h-[380px] select-none overflow-hidden cursor-grab active:cursor-grabbing touch-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
    </div>
  );
};
