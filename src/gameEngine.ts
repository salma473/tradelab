import { formatPairPrice } from './marketFeed';
import {
  BosEvent,
  Candle,
  CandleFootprint,
  CompetitionChallengeConfig,
  CompetitionDebriefResult,
  CompetitionReadinessReport,
  ConfluenceCheckItem,
  ConfluenceScanResult,
  DataFreshnessMode,
  DrillScenarioId,
  FootprintSlice,
  FundingRateSnapshot,
  GameMode,
  HeatmapBand,
  HtfBiasAnalysis,
  HtfTimeframeSummary,
  InstitutionalAlertItem,
  InstitutionalFlowAction,
  LabTier,
  LeverageLevel,
  LiquidityZone,
  MarketNewsItem,
  MarketPairConfig,
  MentorChatPromptId,
  NewsEvent,
  OrderBlockZone,
  PairId,
  PriceMarkerPoint,
  ResistanceZone,
  RiskCalculationPreview,
  RiskSizeMode,
  RoundSummaryData,
  ScenarioDrillConfig,
  ScenarioDrillResult,
  ScenarioDrillRuleResult,
  SessionVolatilityContext,
  SetupAlertItem,
  SetupDirection,
  SetupGrade,
  SetupSignalGrade,
  SetupTradePlan,
  StructureTag,
  SwingPoint,
  Timeframe,
  TradeJournalEntry,
  TradeRecord,
  TraderStyleProfile,
  TrendBias,
  WhaleActivityEvent,
} from './types';

export const STOP_LOSS_PCT = 0.05; // 5% safety stop-loss floor
export const TRADE_ALLOCATION = 2500; // Fixed $2,500 Virtual Lab Coin ticket per Buy

export const LAB_TIERS: LabTier[] = [
  {
    level: 1,
    name: 'Starter Room',
    badgeTitle: 'Starter Room (Level 1 Lab)',
    cost: 0,
    description: 'Kitchen table & notepad. Learn Buy, Sell, Stop-Loss, and live chart structure.',
    perk: 'Base live market feed',
  },
  {
    level: 2,
    name: 'Old Laptop',
    badgeTitle: 'Old Laptop (Level 2 Lab)',
    cost: 400,
    description: 'Trusty secondhand laptop with cleaner candlestick structure & setup cues.',
    perk: '+5% Study Bonus on session review',
  },
  {
    level: 3,
    name: 'Dual Monitors',
    badgeTitle: 'Dual Monitors (Level 3 Lab)',
    cost: 1200,
    description: 'Side-by-side multi-chart & Lightweight Candlestick view so liquidity sweeps are easier to spot.',
    perk: '+10% Study Bonus & faster FOMO cooldown',
  },
  {
    level: 4,
    name: 'Pro Trading Desk',
    badgeTitle: 'Pro Trading Desk (Level 4 Lab)',
    cost: 3000,
    description: 'Full ergonomic lab setup built for patient Limit orders and disciplined risk.',
    perk: '+20% Study Bonus & maximum FOMO resilience',
  },
];

export interface ModeConfig {
  id: GameMode;
  title: string;
  shortDesc: string;
  beginnerRule: string;
  completionBonus: number;
}

export const MODE_CONFIGS: Record<GameMode, ModeConfig> = {
  academy: {
    id: 'academy',
    title: 'Academy Mode',
    shortDesc: 'Live chart basics · Practice Buy/Sell, Stop-Loss, Structure & Limit orders',
    beginnerRule: 'Watch real HH/HL/LH/LL swings, wait for dips or Order Blocks, and avoid buying into Resistance.',
    completionBonus: 150,
  },
  news: {
    id: 'news',
    title: 'News & Rumor Mode',
    shortDesc: 'Live chart + headline trap drills · Spot verified catalysts vs. hype',
    beginnerRule: 'Verify source labels before reacting on the live chart—ignore unverified chatroom rumors!',
    completionBonus: 250,
  },
  black_swan: {
    id: 'black_swan',
    title: 'Risk & Crash Guard',
    shortDesc: 'Live market volatility drill · Keep Safety Stop-Loss (-5%) armed',
    beginnerRule: 'Real markets can drop fast anytime. Keep Safety Stop-Loss ON whenever you hold a position.',
    completionBonus: 350,
  },
};

export function generateNewsPromptsForSession(pairId: PairId): NewsEvent[] {
  const pool: Omit<NewsEvent, 'id' | 'timeSec' | 'triggered'>[] = [
    {
      headline: `Institutional volume update shows steady interest in ${pairId}`,
      sourceLabel: 'Verified Market Report · Real Context',
      isTrap: false,
      direction: 'up',
    },
    {
      headline: `Anonymous social post claims ${pairId} will double in the next 5 minutes!`,
      sourceLabel: 'Unverified Social Rumor · Potential Trap',
      isTrap: true,
      direction: 'up',
    },
    {
      headline: `Viral chatroom rumor warns of sudden ${pairId} freeze (no official source)`,
      sourceLabel: 'Unverified Chatroom Hype · Potential Trap',
      isTrap: true,
      direction: 'down',
    },
  ];
  return pool.map((item, idx) => ({
    ...item,
    id: `news-${idx}-${Date.now()}`,
    timeSec: (idx + 1) * 20,
    triggered: false,
  }));
}

export interface LiveStructureSnapshot {
  swings: SwingPoint[];
  resistanceZone: ResistanceZone | null;
  liquidityZones: LiquidityZone[];
  bosEvents: BosEvent[];
  orderBlocks: OrderBlockZone[];
  sweepMarkers: PriceMarkerPoint[];
  latestSweepExplanation: string | null;
  latestBosExplanation: string | null;
}

/**
 * Deterministically analyzes real live OHLC candles to overlay:
 * - Swing Highs / Lows (H, L, HH, HL, LH, LL)
 * - Resistance Ceiling
 * - Liquidity Zones & Liquidity Sweeps (SW)
 * - Break of Structure (BOS)
 * - Order Blocks (OB)
 */
export function analyzeLiveMarketStructure(
  pair: MarketPairConfig,
  candles: Candle[]
): LiveStructureSnapshot {
  const swings: SwingPoint[] = [];
  const liquidityZones: LiquidityZone[] = [];
  const bosEvents: BosEvent[] = [];
  const orderBlocks: OrderBlockZone[] = [];
  const sweepMarkers: PriceMarkerPoint[] = [];

  if (candles.length < 3) {
    return {
      swings,
      resistanceZone: null,
      liquidityZones,
      bosEvents,
      orderBlocks,
      sweepMarkers,
      latestSweepExplanation: null,
      latestBosExplanation: null,
    };
  }

  const refPrice = candles[candles.length - 1].close || 1;
  const roundP = (val: number) => Number(val.toFixed(pair.decimals));

  // Compute adaptive amplitude from real candle range so 1m..1D multi-day charts detect clear levels
  const avgRange =
    candles.reduce((acc, c) => acc + Math.max(0, c.high - c.low), 0) / candles.length;
  const isMultiWindow = candles.length > 80;
  const minSwingSep = isMultiWindow ? 6 : 3;
  const minSwingAmp = Math.max(avgRange * (isMultiWindow ? 1.55 : 0.9), refPrice * 0.0003);
  const sameTol = Math.max(avgRange * 0.18, refPrice * 0.00008);
  const sweepPoke = Math.max(avgRange * 0.14, refPrice * 0.00005);
  const bosBuffer = Math.max(avgRange * 0.30, refPrice * 0.00012);
  const resHalfBand = Math.max(avgRange * 0.75, refPrice * 0.00035);

  let resistanceZone: ResistanceZone | null = null;
  let latestSweepExplanation: string | null = null;
  let latestBosExplanation: string | null = null;

  for (let i = 2; i < candles.length; i++) {
    const prev = candles[i - 2];
    const mid = candles[i - 1];
    const curr = candles[i];

    const lastHigh = [...swings].reverse().find((s) => s.kind === 'high');
    const lastLow = [...swings].reverse().find((s) => s.kind === 'low');

    const isSwingHigh =
      mid.high >= prev.high &&
      mid.high >= curr.high &&
      mid.high - Math.min(prev.low, curr.low) >= minSwingAmp &&
      (!lastHigh || mid.index - lastHigh.candleIndex >= minSwingSep);

    const isSwingLow =
      mid.low <= prev.low &&
      mid.low <= curr.low &&
      Math.max(prev.high, curr.high) - mid.low >= minSwingAmp &&
      (!lastLow || mid.index - lastLow.candleIndex >= minSwingSep);

    if (isSwingHigh) {
      let label: StructureTag = 'H';
      if (lastHigh) {
        label = mid.high >= lastHigh.price - sameTol ? 'HH' : 'LH';
      }
      const sh: SwingPoint = {
        id: `sh-${mid.index}`,
        candleIndex: mid.index,
        timeMs: mid.timeMs,
        price: roundP(mid.high),
        kind: 'high',
        label,
        swept: false,
        broken: false,
      };
      swings.push(sh);
      liquidityZones.push({
        id: `liq-h-${mid.index}`,
        kind: 'buy_side',
        level: sh.price,
        timeMs: mid.timeMs,
        swept: false,
      });

      if (!resistanceZone || sh.price >= resistanceZone.low - resHalfBand) {
        resistanceZone = {
          low: roundP(sh.price - resHalfBand),
          high: roundP(sh.price + resHalfBand * 1.15),
          timeMs: mid.timeMs,
        };
      }
    } else if (isSwingLow) {
      let label: StructureTag = 'L';
      if (lastLow) {
        label = mid.low >= lastLow.price + sameTol ? 'HL' : 'LL';
      }
      const sl: SwingPoint = {
        id: `sl-${mid.index}`,
        candleIndex: mid.index,
        timeMs: mid.timeMs,
        price: roundP(mid.low),
        kind: 'low',
        label,
        swept: false,
        broken: false,
      };
      swings.push(sl);
      liquidityZones.push({
        id: `liq-l-${mid.index}`,
        kind: 'sell_side',
        level: sl.price,
        timeMs: mid.timeMs,
        swept: false,
      });
    }

    // Check Liquidity Sweep on closed candles
    if (curr.isClosed) {
      for (const lz of liquidityZones) {
        if (lz.swept) continue;
        if (
          lz.kind === 'buy_side' &&
          curr.high > lz.level + sweepPoke &&
          curr.close < lz.level - sweepPoke * 0.25
        ) {
          lz.swept = true;
          lz.sweepTimeMs = curr.timeMs;
          latestSweepExplanation = `Liquidity Sweep! ${pair.id} poked above ${formatPairPrice(lz.level, pair)} to trigger stops, then snapped back down.`;
          sweepMarkers.push({
            timeMs: curr.timeMs,
            price: curr.high,
            marker: { type: 'sweep', label: 'Liquidity Sweep' },
          });
          break;
        }
        if (
          lz.kind === 'sell_side' &&
          curr.low < lz.level - sweepPoke &&
          curr.close > lz.level + sweepPoke * 0.25
        ) {
          lz.swept = true;
          lz.sweepTimeMs = curr.timeMs;
          latestSweepExplanation = `Liquidity Sweep! ${pair.id} dipped below ${formatPairPrice(lz.level, pair)} to shake out weak stops, then bounced.`;
          sweepMarkers.push({
            timeMs: curr.timeMs,
            price: curr.low,
            marker: { type: 'sweep', label: 'Liquidity Sweep' },
          });
          break;
        }
      }

      // Break of Structure (BOS) + Order Block (OB)
      const activeHigh = [...swings].reverse().find((s) => s.kind === 'high' && !s.broken);
      const activeLow = [...swings].reverse().find((s) => s.kind === 'low' && !s.broken);

      if (activeHigh && curr.close > activeHigh.price + bosBuffer) {
        activeHigh.broken = true;
        liquidityZones
          .filter((z) => z.kind === 'buy_side' && Math.abs(z.level - activeHigh.price) <= bosBuffer * 2)
          .forEach((z) => {
            z.swept = true;
          });

        latestBosExplanation = `Break of Structure (BOS): ${pair.id} closed cleanly past ${formatPairPrice(activeHigh.price, pair)}—buyers shifted the rhythm upward.`;
        bosEvents.push({
          id: `bos-bull-${curr.index}`,
          direction: 'bullish',
          level: activeHigh.price,
          tStartMs: activeHigh.timeMs,
          tBreakMs: curr.timeMs,
          explanation: latestBosExplanation,
        });

        const lookback = candles.slice(Math.max(0, i - 4), i).reverse();
        const obCandle = lookback.find((c) => c.close < c.open) ?? lookback[0];
        if (obCandle) {
          const obLow = roundP(obCandle.low);
          const obHigh = roundP(Math.max(obCandle.open, obCandle.close, obLow + resHalfBand * 0.4));
          orderBlocks.push({
            id: `ob-bull-${curr.index}`,
            kind: 'bullish',
            low: obLow,
            high: obHigh,
            timeMs: obCandle.timeMs,
            tested: false,
          });
        }

        resistanceZone = {
          low: roundP(curr.high + resHalfBand * 1.1),
          high: roundP(curr.high + resHalfBand * 2.6),
          timeMs: curr.timeMs,
        };
      } else if (activeLow && curr.close < activeLow.price - bosBuffer) {
        activeLow.broken = true;
        liquidityZones
          .filter((z) => z.kind === 'sell_side' && Math.abs(z.level - activeLow.price) <= bosBuffer * 2)
          .forEach((z) => {
            z.swept = true;
          });

        latestBosExplanation = `Break of Structure (BOS): ${pair.id} closed below ${formatPairPrice(activeLow.price, pair)}—sellers shifted the rhythm downward.`;
        bosEvents.push({
          id: `bos-bear-${curr.index}`,
          direction: 'bearish',
          level: activeLow.price,
          tStartMs: activeLow.timeMs,
          tBreakMs: curr.timeMs,
          explanation: latestBosExplanation,
        });

        const lookback = candles.slice(Math.max(0, i - 4), i).reverse();
        const obCandle = lookback.find((c) => c.close > c.open) ?? lookback[0];
        if (obCandle) {
          const obHigh = roundP(obCandle.high);
          const obLow = roundP(Math.min(obCandle.open, obCandle.close, obHigh - resHalfBand * 0.4));
          orderBlocks.push({
            id: `ob-bear-${curr.index}`,
            kind: 'bearish',
            low: obLow,
            high: obHigh,
            timeMs: obCandle.timeMs,
            tested: false,
          });
        }
      }
    }

    // Check Order Block revisit
    for (const ob of orderBlocks) {
      if (!ob.tested && curr.timeMs > ob.timeMs) {
        if (curr.low <= ob.high && curr.high >= ob.low) {
          ob.tested = true;
        }
      }
    }
  }

  // Fallback Resistance from overall high if no swing high detected yet
  if (!resistanceZone && candles.length >= 4) {
    let maxC = candles[0];
    candles.forEach((c) => {
      if (c.high > maxC.high) maxC = c;
    });
    resistanceZone = {
      low: roundP(maxC.high - resHalfBand),
      high: roundP(maxC.high + resHalfBand * 0.8),
      timeMs: maxC.timeMs,
    };
  }

  return {
    swings,
    resistanceZone,
    liquidityZones,
    bosEvents,
    orderBlocks,
    sweepMarkers,
    latestSweepExplanation,
    latestBosExplanation,
  };
}

export function buildRoundSummary(params: {
  mode: GameMode;
  pairId: PairId;
  timeframe: Timeframe;
  startingCoins: number;
  endingCoins: number;
  peakFomo: number;
  stopLossUsed: boolean;
  stopLossSaved: boolean;
  trades: TradeRecord[];
  fellForTrap: boolean;
  labLevel: number;
  limitBuysFilled: number;
  sweepsObserved: number;
  bosObserved: number;
  obTestedCount: number;
  boughtAtResistance: boolean;
}): RoundSummaryData {
  const {
    mode,
    pairId,
    timeframe,
    startingCoins,
    endingCoins,
    peakFomo,
    stopLossUsed,
    stopLossSaved,
    trades,
    fellForTrap,
    labLevel,
    limitBuysFilled,
    sweepsObserved,
    bosObserved,
    obTestedCount,
    boughtAtResistance,
  } = params;

  const roundPnl = Number((endingCoins - startingCoins).toFixed(2));
  const roundPnlPct = Number(((roundPnl / startingCoins) * 100).toFixed(2));

  const tierBonusMultiplier =
    labLevel === 1 ? 1 : labLevel === 2 ? 1.05 : labLevel === 3 ? 1.1 : 1.2;
  const baseCompletionBonus = MODE_CONFIGS[mode].completionBonus;
  const studyBonus =
    trades.length > 0 ? Math.round(baseCompletionBonus * tierBonusMultiplier) : 50;

  const earnedCoinsAdded = Math.max(0, Math.round(Math.max(0, roundPnl) + studyBonus));
  const finalCoins = Number((endingCoins + studyBonus).toFixed(2));

  let badgeId = 'steady_learner';
  let badgeTitle = 'Steady Learner';
  let line1 = '';
  let line2 = '';

  if (trades.length === 0) {
    badgeId = 'observer';
    badgeTitle = 'Live Market Observer';
    line1 = `You watched live ${pairId} (${timeframe}) candles and observed ${bosObserved} BOS shift${bosObserved === 1 ? '' : 's'} and ${sweepsObserved} Liquidity Sweep${sweepsObserved === 1 ? '' : 's'}.`;
    line2 =
      'Next session, try placing a patient Limit Buy near a Bullish Order Block with Safety Stop-Loss ON.';
  } else if (stopLossSaved) {
    badgeId = 'crash_survivor';
    badgeTitle = 'Risk Guard Survivor';
    line1 = `Your Safety Stop-Loss automatically closed ${pairId} at -5% so a live market drop could not drain your virtual Lab Coins.`;
    line2 =
      'Protecting downside automatically is what keeps beginners safe on real-time world charts.';
  } else if (limitBuysFilled > 0 && roundPnl >= 0) {
    badgeId = 'patient_sniper';
    badgeTitle = 'Patient Limit Trader';
    line1 = `Your Limit Buy on live ${pairId} waited calmly for price to dip to your target level instead of chasing at market.`;
    line2 =
      obTestedCount > 0
        ? 'Great discipline watching Order Block zones and keeping your FOMO meter low!'
        : 'Pairing Limit Buys with Order Block zones and Safety Stop-Loss builds strong habits.';
  } else if (peakFomo >= 72) {
    badgeId = 'fomo_chaser';
    badgeTitle = 'FOMO Chaser';
    line1 = `Your FOMO meter spiked to ${Math.round(peakFomo)}% from rapid emotional clicks on live ${pairId} candles.`;
    line2 =
      'Instead of clicking Market Buy rapidly, set a calm Limit Buy below price and wait for a Break of Structure (BOS).';
  } else if (boughtAtResistance) {
    badgeId = 'resistance_lesson';
    badgeTitle = 'Ceiling Checker';
    line1 = `You bought ${pairId} right inside its live Resistance ceiling zone, where sellers often pause rallies or sweep highs.`;
    line2 =
      'Next session, wait for price to pull back toward a Higher Low (HL) or Bullish Order Block—or set a Limit Buy below.';
  } else if (mode === 'news' && fellForTrap) {
    badgeId = 'trap_spotted';
    badgeTitle = 'Rumor Detective';
    line1 = `You reacted during an unverified ${pairId} rumor alert instead of checking the source label first.`;
    line2 =
      'Always verify catalysts and wait for a clean Break of Structure (BOS) on live candles.';
  } else if (sweepsObserved > 0 && roundPnl >= 0) {
    badgeId = 'liquidity_reader';
    badgeTitle = 'Liquidity Reader';
    line1 = `You navigated live ${pairId} candles calmly across ${sweepsObserved} Liquidity Sweep${sweepsObserved === 1 ? '' : 's'} with +$${roundPnl.toFixed(2)} virtual profit.`;
    line2 = stopLossUsed
      ? 'Combining Stop-Loss safety with patience around sweeps and Order Blocks keeps your Lab growing!'
      : 'Remember to keep Safety Stop-Loss ON whenever you open a live trade.';
  } else if (roundPnl > 0 && peakFomo < 45) {
    badgeId = 'cool_head';
    badgeTitle = 'Cool Head';
    line1 = `You earned +$${roundPnl.toFixed(2)} on live ${pairId} (${timeframe}) while staying calm (${Math.round(peakFomo)}% peak FOMO).`;
    line2 =
      bosObserved > 0
        ? 'Reading Highs/Lows and Break of Structure (BOS) on real candles helps you trade with the rhythm.'
        : 'Try setting a Limit Buy below price next session to practice entering on dips.';
  } else if (stopLossUsed) {
    badgeId = 'safety_first';
    badgeTitle = 'Safety First';
    line1 = `You kept Safety Stop-Loss armed on live ${pairId} to cap downside risk on your virtual trades.`;
    line2 =
      'Watch for a Bullish BOS or Order Block revisit in the Pre-Entry Checklist before clicking Buy.';
  } else {
    badgeId = 'steady_learner';
    badgeTitle = 'Steady Learner';
    line1 = `You completed ${trades.length} live virtual trade${trades.length > 1 ? 's' : ''} on ${pairId} (${timeframe}).`;
    line2 =
      'Next session, turn Safety Stop-Loss ON and practice placing a Limit Buy near an Order Block zone.';
  }

  return {
    mode,
    pairId,
    timeframe,
    startingCoins,
    finalCoins,
    roundPnl,
    roundPnlPct,
    studyBonus,
    earnedCoinsAdded,
    peakFomo: Math.round(peakFomo),
    stopLossUsed,
    stopLossSaved,
    tradesCount: trades.length,
    limitBuysFilled,
    sweepsObserved,
    bosObserved,
    obTestedCount,
    boughtAtResistance,
    badgeId,
    badgeTitle,
    line1,
    line2,
  };
}

export function evaluateSetupConfluence(params: {
  pair: MarketPairConfig;
  currentPrice: number;
  structure: LiveStructureSnapshot;
  stopLossEnabled: boolean;
  candles: Candle[];
  fundingSnapshot?: FundingRateSnapshot | null;
  orderflow?: OrderflowSnapshot | null;
}): ConfluenceScanResult {
  const {
    pair,
    currentPrice,
    structure,
    stopLossEnabled,
    candles,
    fundingSnapshot = null,
    orderflow = null,
  } = params;

  if (candles.length < 10 || currentPrice <= 0) {
    return {
      grade: 'Wait / No Clear Setup',
      score: 0,
      maxScore: 5,
      summaryLine: `Waiting for ${pair.id} live candles to finish loading before scanning setup confluence.`,
      checks: [
        {
          id: 'loading',
          label: 'Chart Data',
          passed: false,
          detail: 'Need at least 10 candles to evaluate swings, BOS, and Order Blocks.',
        },
      ],
    };
  }

  const recentHigh = [...structure.swings].reverse().find((s) => s.kind === 'high');
  const recentLow = [...structure.swings].reverse().find((s) => s.kind === 'low');
  const trendBullish =
    (recentHigh?.label === 'HH' && recentLow?.label === 'HL') ||
    recentHigh?.label === 'HH' ||
    recentLow?.label === 'HL';

  const latestBos = structure.bosEvents[structure.bosEvents.length - 1] ?? null;
  const cleanBullBos = latestBos !== null && latestBos.direction === 'bullish';

  const bullOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bullish') ?? null;
  const nearBullOb =
    bullOb !== null &&
    currentPrice >= bullOb.low * 0.992 &&
    currentPrice <= bullOb.high * 1.008;

  const recentSellSweep = structure.liquidityZones.some(
    (z) => z.kind === 'sell_side' && z.swept
  );
  const valueZoneReady = nearBullOb || (recentSellSweep && trendBullish);

  const insideResistance =
    structure.resistanceZone !== null &&
    currentPrice >= structure.resistanceZone.low &&
    currentPrice <= structure.resistanceZone.high * 1.004;
  const clearOfResistance = !insideResistance;

  const hasWhaleEntry = Boolean(
    orderflow?.whaleEvents.some((w) => w.actionTag === 'Whale Entry')
  );
  const hasWhaleExit = Boolean(
    orderflow?.whaleEvents.some((w) => w.actionTag === 'Whale Exit')
  );
  const fundingApplicable = fundingSnapshot && fundingSnapshot.status !== 'na';
  const fundingSafeOrSqueeze =
    !fundingApplicable ||
    (fundingSnapshot.regime !== 'extreme_high' && !hasWhaleExit);

  const checks: ConfluenceCheckItem[] = [
    {
      id: 'trend',
      label: 'Trend / Structure Rhythm',
      passed: trendBullish,
      detail: trendBullish
        ? `Aligned upward (${recentHigh?.label ?? 'H'} + ${recentLow?.label ?? 'L'})`
        : `Mixed or downward (${recentHigh?.label ?? 'H'} / ${recentLow?.label ?? 'L'}) — patience pays`,
    },
    {
      id: 'bos',
      label: 'Break of Structure (BOS)',
      passed: cleanBullBos,
      detail: cleanBullBos
        ? `Latest BOS shifted upward at ${formatPairPrice(latestBos!.level, pair)}`
        : latestBos
        ? `Latest BOS is Bearish at ${formatPairPrice(latestBos.level, pair)}`
        : 'No recent BOS break detected yet',
    },
    {
      id: 'ob_sweep',
      label: 'Order Block / Sweep Pullback',
      passed: valueZoneReady,
      detail: nearBullOb
        ? `Price is near Bullish OB (${formatPairPrice(bullOb!.low, pair)}–${formatPairPrice(bullOb!.high, pair)})`
        : recentSellSweep && trendBullish
        ? 'Sell-side Liquidity Sweep already shook out weak stops'
        : bullOb
        ? `Nearest Bullish OB sits below at ${formatPairPrice(bullOb.high, pair)} (try Limit Buy)`
        : 'No nearby Bullish OB zone right now',
    },
    {
      id: 'resistance',
      label: 'Clear of Resistance Ceiling',
      passed: clearOfResistance,
      detail: clearOfResistance
        ? 'Room above current price—not buying straight into a ceiling'
        : 'Caution: Price is pressing inside the red Resistance Ceiling',
    },
    {
      id: 'funding_whale',
      label: 'Funding & Whale Flow',
      passed: fundingApplicable
        ? (fundingSnapshot.regime === 'negative' && hasWhaleEntry) || fundingSafeOrSqueeze
        : hasWhaleEntry || !hasWhaleExit,
      detail: fundingApplicable
        ? fundingSnapshot.regime === 'negative' && hasWhaleEntry
          ? `Confluence: Negative funding (${fundingSnapshot.ratePct.toFixed(4)}%) + Whale Entry detected`
          : fundingSnapshot.regime === 'extreme_high'
          ? `Caution: Extreme funding (+${fundingSnapshot.ratePct.toFixed(4)}%) — longs are crowded`
          : hasWhaleExit
          ? 'Whale Exit detected nearby — watch for short-term distribution'
          : hasWhaleEntry
          ? `Whale Entry + balanced funding (${fundingSnapshot.ratePct >= 0 ? '+' : ''}${fundingSnapshot.ratePct.toFixed(4)}%)`
          : `Funding ${fundingSnapshot.ratePct >= 0 ? '+' : ''}${fundingSnapshot.ratePct.toFixed(4)}% (neutral crowding)`
        : hasWhaleEntry
        ? 'Whale Entry accumulation detected in recent candles'
        : hasWhaleExit
        ? 'Whale Exit profit-taking detected near highs'
        : 'No heavy Whale Exit warning right now',
    },
    {
      id: 'stoploss',
      label: 'Safety Stop-Loss (-5%) Ready',
      passed: stopLossEnabled,
      detail: stopLossEnabled
        ? 'Safety Stop-Loss (-5%) is armed to cap downside risk'
        : 'Stop-Loss is OFF—turn it ON before opening a trade',
    },
  ];

  const score = checks.filter((c) => c.passed).length;

  let grade: SetupGrade = 'Wait / No Clear Setup';
  let summaryLine = '';

  if (insideResistance || (fundingApplicable && fundingSnapshot.regime === 'extreme_high' && hasWhaleExit)) {
    grade = score >= 4 ? 'B Setup' : 'Wait / No Clear Setup';
    summaryLine = insideResistance
      ? 'Price is currently inside Resistance. Even with bullish structure, waiting for a pullback reduces chase risk.'
      : 'Extreme high funding + Whale Exit detected—crowded longs risk a sharp pullback.';
  } else if (score >= 5 && trendBullish && clearOfResistance) {
    grade = 'A+ Setup';
    summaryLine =
      'Strong confluence: uptrend rhythm, clean orderflow/funding, clear of Resistance, and risk rules aligned.';
  } else if (score >= 3) {
    grade = 'B Setup';
    summaryLine =
      'Partial confluence—some checklist items align, but consider waiting for an Order Block pullback or arming Stop-Loss.';
  } else {
    grade = 'Wait / No Clear Setup';
    summaryLine =
      'Low confluence right now. Best practice is waiting calmly instead of forcing a trade.';
  }

  return {
    grade,
    score,
    maxScore: checks.length,
    summaryLine,
    checks,
  };
}

/**
 * Evaluates both Bullish (LONG) and Bearish (SHORT) Smart Money + Funding + Whale Confluence setups
 * for any watchlist pair using live candles, structure, orderflow, and perpetual funding rates.
 */
export function evaluateLiveSetupSignal(params: {
  pair: MarketPairConfig;
  candles: Candle[];
  structure: LiveStructureSnapshot;
  orderflow?: OrderflowSnapshot | null;
  fundingSnapshot?: FundingRateSnapshot | null;
  dataSourceMode?: DataFreshnessMode;
  sourceLabel?: string;
  timestampMs?: number;
}): SetupAlertItem {
  const {
    pair,
    candles,
    structure,
    orderflow = null,
    fundingSnapshot = null,
    dataSourceMode = 'snapshot_poll',
    sourceLabel,
    timestampMs = Date.now(),
  } = params;
  const resolvedSourceLabel =
    sourceLabel ??
    (dataSourceMode === 'live_stream'
      ? 'Live Market Stream'
      : dataSourceMode === 'snapshot_poll'
      ? 'Snapshot / Delayed Feed'
      : 'Simulated Practice Feed');
  const roundP = (val: number) => Number(val.toFixed(pair.decimals));
  const lastCandle = candles[candles.length - 1];
  const price = lastCandle ? lastCandle.close : pair.fallbackRefPrice;

  if (candles.length < 10 || price <= 0) {
    return {
      id: `sig-${pair.id}`,
      pairId: pair.id,
      category: pair.category,
      direction: 'NEUTRAL / WAIT',
      grade: 'Wait / Choppy',
      score: 0,
      maxScore: 5,
      currentPrice: price,
      entryZoneLow: roundP(price * 0.996),
      entryZoneHigh: roundP(price * 1.002),
      stopLossLevel: roundP(price * (1 - STOP_LOSS_PCT)),
      fundingRatePct: fundingSnapshot && fundingSnapshot.status !== 'na' ? fundingSnapshot.ratePct : null,
      fundingRegime: fundingSnapshot?.regime,
      whaleAction: null,
      fundingWhaleConfluence: false,
      dataSourceMode,
      sourceLabel: resolvedSourceLabel,
      rationale: 'Collecting live candles to map Highs/Lows, Order Blocks, and Large-Flow volume cues.',
      detectedAtMs: timestampMs,
      refreshedAtMs: timestampMs,
    };
  }

  const recentHigh = [...structure.swings].reverse().find((s) => s.kind === 'high') ?? null;
  const recentLow = [...structure.swings].reverse().find((s) => s.kind === 'low') ?? null;
  const latestBos = structure.bosEvents[structure.bosEvents.length - 1] ?? null;

  const bullOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bullish') ?? null;
  const bearOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bearish') ?? null;

  const recentSellSweep = structure.liquidityZones.some((z) => z.kind === 'sell_side' && z.swept);
  const recentBuySweep = structure.liquidityZones.some((z) => z.kind === 'buy_side' && z.swept);

  const insideResistance =
    structure.resistanceZone !== null &&
    price >= structure.resistanceZone.low &&
    price <= structure.resistanceZone.high * 1.004;

  // Score Bullish (LONG) confluence out of 4
  const bullTrend =
    (recentHigh?.label === 'HH' && recentLow?.label === 'HL') ||
    recentHigh?.label === 'HH' ||
    recentLow?.label === 'HL';
  const bullBos = latestBos !== null && latestBos.direction === 'bullish';
  const nearBullOb =
    bullOb !== null && price >= bullOb.low * 0.99 && price <= bullOb.high * 1.012;
  const bullValue = nearBullOb || recentSellSweep;
  const clearOfCeiling = !insideResistance;

  const bullWhaleEntry =
    orderflow?.whaleEvents.some((w) => w.actionTag === 'Whale Entry') ?? false;
  const bearWhaleExit =
    orderflow?.whaleEvents.some((w) => w.actionTag === 'Whale Exit') ?? false;
  const latestActionTag =
    orderflow?.whaleEvents.find(
      (w) => w.actionTag === 'Whale Entry' || w.actionTag === 'Whale Exit'
    )?.actionTag ?? null;

  const hasFundingData = Boolean(fundingSnapshot && fundingSnapshot.status !== 'na');
  const fundingBullConfluence =
    hasFundingData && fundingSnapshot!.regime === 'negative' && bullWhaleEntry;
  const fundingBearConfluence =
    hasFundingData && fundingSnapshot!.regime === 'extreme_high' && bearWhaleExit;
  const whaleOnlyBullBoost = !hasFundingData && bullWhaleEntry;
  const whaleOnlyBearBoost = !hasFundingData && bearWhaleExit;

  const bullScore =
    (bullTrend ? 1 : 0) +
    (bullBos ? 1 : 0) +
    (bullValue ? 1 : 0) +
    (clearOfCeiling ? 1 : 0) +
    (fundingBullConfluence || whaleOnlyBullBoost ? 1 : 0);

  // Score Bearish (SHORT) confluence out of 5
  const bearTrend =
    (recentHigh?.label === 'LH' && recentLow?.label === 'LL') ||
    recentHigh?.label === 'LH' ||
    recentLow?.label === 'LL';
  const bearBos = latestBos !== null && latestBos.direction === 'bearish';
  const nearBearOb =
    bearOb !== null && price >= bearOb.low * 0.988 && price <= bearOb.high * 1.01;
  const bearValue = nearBearOb || recentBuySweep || insideResistance;
  const bearRoomDown =
    !recentLow || price > recentLow.price * 1.002;

  const bearScore =
    (bearTrend ? 1 : 0) +
    (bearBos ? 1 : 0) +
    (bearValue ? 1 : 0) +
    (bearRoomDown ? 1 : 0) +
    (fundingBearConfluence || whaleOnlyBearBoost ? 1 : 0);

  const useBearish = bearScore > bullScore && bearScore >= 2;
  const bestScore = useBearish ? bearScore : bullScore;
  const maxScore = 5;
  const fundingWhaleConfluence = useBearish ? fundingBearConfluence : fundingBullConfluence;

  let direction: SetupDirection = 'NEUTRAL / WAIT';
  let grade: SetupSignalGrade = 'Wait / Choppy';
  let entryZoneLow = roundP(price * 0.996);
  let entryZoneHigh = roundP(price * 1.001);
  let stopLossLevel = roundP(price * (1 - STOP_LOSS_PCT));
  let rationale = '';

  if (useBearish) {
    direction = 'SHORT / BEARISH';
    if (bestScore >= 4 || (fundingBearConfluence && bestScore >= 3)) {
      grade = 'A+ Setup';
      rationale = fundingBearConfluence
        ? `Funding + Whale Exit Confluence: Extreme high funding (+${fundingSnapshot!.ratePct.toFixed(4)}%) + Whale Exit near ${nearBearOb ? 'Bearish OB' : 'Resistance'} signals crowded longs.`
        : bearBos
        ? `Bearish BOS + ${bearWhaleExit ? 'Whale Exit & ' : ''}${nearBearOb ? 'Bearish OB test' : insideResistance ? 'Resistance rejection' : 'Buy-side sweep'} with LH/LL structure.`
        : 'Strong LH/LL downtrend rhythm rejecting Resistance after a liquidity grab.';
    } else if (bestScore === 3) {
      grade = 'B+ Setup';
      rationale = bearWhaleExit
        ? `Whale Exit detected + Bearish structure; watch pullback toward ${bearOb ? 'Bearish OB' : 'Resistance ceiling'} before acting.`
        : bearBos
        ? `Bearish BOS confirmed; watch pullback toward ${bearOb ? 'Bearish OB' : 'Resistance ceiling'} before acting.`
        : `Downtrend rhythm (${recentHigh?.label ?? 'H'}/${recentLow?.label ?? 'L'}) near ceiling—watch for clean BOS confirmation.`;
    } else {
      grade = 'B Setup';
      rationale = 'Early bearish tilt, but waiting for a cleaner Bearish OB retest improves safety.';
    }

    if (bearOb) {
      entryZoneLow = roundP(bearOb.low);
      entryZoneHigh = roundP(bearOb.high);
    } else if (structure.resistanceZone) {
      entryZoneLow = roundP(structure.resistanceZone.low);
      entryZoneHigh = roundP(structure.resistanceZone.high);
    } else {
      entryZoneLow = roundP(price * 0.998);
      entryZoneHigh = roundP(price * 1.004);
    }

    const structStop = Math.max(entryZoneHigh * 1.008, price * (1 + STOP_LOSS_PCT * 0.6));
    stopLossLevel = roundP(Math.min(price * (1 + STOP_LOSS_PCT), structStop));
  } else {
    if ((bestScore >= 4 || (fundingBullConfluence && bestScore >= 3)) && clearOfCeiling) {
      direction = 'LONG / BULLISH';
      grade = 'A+ Setup';
      rationale = fundingBullConfluence
        ? `Funding + Whale Entry Confluence: Negative funding (${fundingSnapshot!.ratePct.toFixed(4)}%) + Whale Entry accumulation creates short-squeeze fuel above the OB.`
        : nearBullOb
        ? `Uptrend (HH/HL) + Bullish BOS${bullWhaleEntry ? ' + Whale Entry' : ''} pulling right into a clean Bullish Order Block.`
        : recentSellSweep
        ? `Sell-side Liquidity Sweep shook out weak stops, backed by Bullish BOS${bullWhaleEntry ? ' & Whale Entry' : ''}.`
        : 'Clean HH/HL rhythm + Bullish BOS with clear room below the Resistance ceiling.';
    } else if (bestScore === 3 && clearOfCeiling) {
      direction = 'LONG / BULLISH';
      grade = 'B+ Setup';
      rationale = bullWhaleEntry
        ? `Whale Entry spotted + Bullish structure; consider a patient Limit Buy near ${bullOb ? 'the Bullish OB' : 'the last Higher Low'}.`
        : bullBos
        ? `Bullish BOS active; consider a patient Limit Buy near ${bullOb ? 'the Bullish OB' : 'the last Higher Low'}.`
        : 'Uptrend rhythm is clear of Resistance—waiting for an OB pullback or sweep adds confluence.';
    } else if (bullScore === 2 || (insideResistance && bullTrend)) {
      direction = insideResistance ? 'NEUTRAL / WAIT' : 'LONG / BULLISH';
      grade = insideResistance ? 'Wait / Choppy' : 'B Setup';
      rationale = insideResistance
        ? 'Price is pressing inside the red Resistance ceiling—wait for a dip instead of chasing.'
        : 'Partial bullish clues, but structure needs a stronger BOS or Order Block test.';
    } else {
      direction = 'NEUTRAL / WAIT';
      grade = 'Wait / Choppy';
      rationale = 'Mixed Highs/Lows without clean BOS or OB confluence—best move is to stay patient.';
    }

    if (bullOb && bullOb.high <= price * 1.015) {
      entryZoneLow = roundP(bullOb.low);
      entryZoneHigh = roundP(bullOb.high);
    } else if (recentLow && recentLow.price < price) {
      entryZoneLow = roundP(recentLow.price);
      entryZoneHigh = roundP(Math.min(price * 0.999, recentLow.price * 1.005));
    } else {
      entryZoneLow = roundP(Math.max(price * 0.5, price - pair.priceStep * 2.5));
      entryZoneHigh = roundP(Math.max(price * 0.5, price - pair.priceStep * 0.5));
    }

    const maxSafeFloor = price * (1 - STOP_LOSS_PCT);
    const obStop = entryZoneLow * 0.992;
    stopLossLevel = roundP(Math.max(maxSafeFloor, Math.min(obStop, price * 0.985)));
  }

  const entryRef = useBearish ? (entryZoneLow + entryZoneHigh) / 2 : entryZoneHigh;
  const riskDist = Math.max(pair.priceStep, Math.abs(entryRef - stopLossLevel));
  const tp1Level = roundP(useBearish ? entryRef - riskDist * 1.5 : entryRef + riskDist * 1.5);
  const tp2Level = roundP(useBearish ? entryRef - riskDist * 2.4 : entryRef + riskDist * 2.4);

  const latestVolSpikeNote =
    orderflow?.latestWhaleAlert &&
    orderflow.latestWhaleAlert.strengthLabel.includes('x Vol') &&
    Math.abs((lastCandle?.timeMs ?? 0) - orderflow.latestWhaleAlert.timeMs) <= 2 * 60 * 60_000
      ? ` (${orderflow.latestWhaleAlert.strengthLabel} ${orderflow.latestWhaleAlert.actionTag} cue active).`
      : '';

  const finalRationale =
    latestVolSpikeNote && !rationale.includes('x Vol')
      ? `${rationale.replace(/\.$/, '')}${latestVolSpikeNote}`
      : rationale;

  return {
    id: `sig-${pair.id}`,
    pairId: pair.id,
    category: pair.category,
    direction,
    grade,
    score: bestScore,
    maxScore,
    currentPrice: price,
    entryZoneLow,
    entryZoneHigh,
    stopLossLevel,
    tp1Level,
    tp2Level,
    fundingRatePct: hasFundingData ? fundingSnapshot!.ratePct : null,
    fundingRegime: fundingSnapshot?.regime,
    whaleAction: latestActionTag === 'Whale Entry' || latestActionTag === 'Whale Exit' ? latestActionTag : null,
    fundingWhaleConfluence,
    dataSourceMode,
    sourceLabel: resolvedSourceLabel,
    rationale: finalRationale,
    detectedAtMs: timestampMs,
    refreshedAtMs: timestampMs,
  };
}

export function buildMentorChatReply(
  promptId: MentorChatPromptId,
  params: {
    pair: MarketPairConfig;
    signal: SetupAlertItem;
    stopLossEnabled: boolean;
    activeStopLossPrice: number | null;
    leverage: number;
    fomoMeter: number;
    mode: GameMode;
    marketNews: MarketNewsItem[];
    fundingSnapshot?: FundingRateSnapshot | null;
    orderflow?: OrderflowSnapshot | null;
  }
): { title: string; text: string; tone: 'info' | 'warning' | 'positive' } {
  const {
    pair,
    signal,
    stopLossEnabled,
    activeStopLossPrice,
    leverage,
    fomoMeter,
    mode,
    marketNews,
    fundingSnapshot = null,
    orderflow = null,
  } = params;

  const entryRange = `${formatPairPrice(signal.entryZoneLow, pair)} – ${formatPairPrice(signal.entryZoneHigh, pair)}`;
  const slText = formatPairPrice(activeStopLossPrice ?? signal.stopLossLevel, pair);

  if (promptId === 'funding_whale') {
    const latestEntry = orderflow?.whaleEvents.find((w) => w.actionTag === 'Whale Entry');
    const latestExit = orderflow?.whaleEvents.find((w) => w.actionTag === 'Whale Exit');
    const whaleSummary = latestEntry
      ? `Latest Whale Entry spotted near ${formatPairPrice(latestEntry.price, pair)} (${latestEntry.strengthLabel}).`
      : latestExit
      ? `Latest Whale Exit spotted near ${formatPairPrice(latestExit.price, pair)} (${latestExit.strengthLabel}).`
      : 'No extreme Whale Entry/Exit spike on the most recent candles yet.';

    if (fundingSnapshot && fundingSnapshot.status !== 'na') {
      return {
        title: `Funding & Whale Flow (${pair.id})`,
        text: `${fundingSnapshot.headline}. ${fundingSnapshot.beginnerExplanation} ${whaleSummary} Educational practice only—never guaranteed profit.`,
        tone:
          fundingSnapshot.regime === 'extreme_high' || latestExit
            ? 'warning'
            : fundingSnapshot.regime === 'negative' && latestEntry
            ? 'positive'
            : 'info',
      };
    }

    return {
      title: `Whale Entry/Exit Check (${pair.id})`,
      text: `${pair.id} is a ${pair.category} market (perpetual crypto Funding Rates do not apply here). ${whaleSummary}`,
      tone: latestEntry ? 'positive' : latestExit ? 'warning' : 'info',
    };
  }

  if (promptId === 'why_grade') {
    if (signal.grade === 'A+ Setup') {
      return {
        title: `Why ${pair.id} earned ${signal.grade} (${signal.score}/${signal.maxScore})`,
        text: `${signal.rationale} Remember: A+ is an educational high-confluence practice setup—never guaranteed profit, so always keep Safety Stop-Loss ON.`,
        tone: 'positive',
      };
    }
    return {
      title: `Why ${pair.id} is rated ${signal.grade} (${signal.score}/${signal.maxScore})`,
      text: `${signal.rationale} To reach A+, look for trend rhythm, clean Break of Structure (BOS), an Order Block/Liquidity Sweep zone, Funding + Whale alignment, and clear room away from Resistance.`,
      tone: 'info',
    };
  }

  if (promptId === 'stop_loss') {
    const levNote =
      leverage > 1
        ? ` Because you selected ${leverage}x virtual leverage, a -5% move equals -${leverage * 5}% of margin (-$${(2500 * STOP_LOSS_PCT * leverage).toFixed(0)} on $2,500).`
        : ' At 1x spot pace, a -5% Stop-Loss limits loss on a $2,500 virtual ticket to -$125.';
    return {
      title: `Safety Stop-Loss Guide for ${pair.id}`,
      text: `${
        stopLossEnabled
          ? `Your Safety Stop-Loss is ON${activeStopLossPrice ? ` at ${slText}` : ''}.`
          : `Turn Safety Stop-Loss ON!`
      } Suggested structural safety reference is ${slText} (beyond the ${entryRange} zone).${levNote}`,
      tone: stopLossEnabled ? 'positive' : 'warning',
    };
  }

  if (promptId === 'news_risk') {
    const highImpact = marketNews.filter((n) => n.impact === 'High Impact');
    const relCat =
      pair.category === 'crypto' || pair.category === 'futures'
        ? 'Crypto'
        : pair.category === 'forex'
        ? 'Forex'
        : pair.category === 'index' || pair.category === 'nse' || pair.category === 'bse'
        ? 'Indices'
        : 'Gold';
    const matchingHigh = highImpact.find(
      (n) => n.category === relCat || n.category === 'Macro'
    );

    if (mode === 'news' || matchingHigh) {
      return {
        title: `Headline & Volatility Check (${pair.id})`,
        text: `${
          mode === 'news'
            ? 'News & Rumor Mode is active with potential trap headlines! '
            : ''
        }${
          matchingHigh
            ? `High-Impact headline active: "${matchingHigh.title}". `
            : ''
        }Fast spikes around news can sweep stops on both sides—wait for a closed candle BOS and avoid chasing green/red candles.`,
        tone: 'warning',
      };
    }
    return {
      title: `News Risk Check (${pair.id})`,
      text: `No urgent high-impact headline trap is flagged on ${pair.id} right now, though Macro headlines can still cause sudden wicks. Keep Safety Stop-Loss (-5%) armed just in case.`,
      tone: 'info',
    };
  }

  // 'safe_entry'
  const fomoNote =
    fomoMeter >= 65
      ? `First take a breath: your FOMO meter is at ${fomoMeter}%, so avoid Market Buy impulse clicks! `
      : '';
  return {
    title: `Calm Entry Plan for ${pair.id}`,
    text: `${fomoNote}Wait for ${pair.id} to test the ${entryRange} zone instead of buying straight into Resistance, use "Snap to OB / Dip" for a patient Limit Buy, keep Safety Stop-Loss ON near ${slText}, and stick to 1x while learning.`,
    tone: fomoMeter >= 65 ? 'warning' : 'positive',
  };
}

export interface OrderflowSnapshot {
  footprints: CandleFootprint[];
  heatmapBands: HeatmapBand[];
  whaleEvents: WhaleActivityEvent[];
  latestDelta: number;
  cumulativeDelta: number;
  latestWhaleAlert: WhaleActivityEvent | null;
}

export function analyzeOrderflowSuite(
  pair: MarketPairConfig,
  candles: Candle[],
  structure: LiveStructureSnapshot,
  options?: { dataSourceMode?: DataFreshnessMode; sourceLabel?: string }
): OrderflowSnapshot {
  if (candles.length < 4) {
    return {
      footprints: [],
      heatmapBands: [],
      whaleEvents: [],
      latestDelta: 0,
      cumulativeDelta: 0,
      latestWhaleAlert: null,
    };
  }

  const dataSourceMode: DataFreshnessMode =
    options?.dataSourceMode ??
    (pair.binanceSymbol || pair.binanceFuturesSymbol ? 'snapshot_poll' : 'simulated');
  const flowSourceLabel =
    options?.sourceLabel ??
    (dataSourceMode === 'live_stream'
      ? 'Live Exchange Volume'
      : dataSourceMode === 'snapshot_poll'
      ? 'Snapshot Volume/Price'
      : 'Simulated Flow Cue');

  const roundP = (val: number) => Number(val.toFixed(pair.decimals));
  const lastCandle = candles[candles.length - 1];
  const curPrice = lastCandle.close || pair.fallbackRefPrice;
  const avgRange =
    candles.reduce((acc, c) => acc + Math.max(0.000001, c.high - c.low), 0) / candles.length;

  // 1. Candle Footprint & Delta Imbalances
  let cumulativeDelta = 0;
  const footprints: CandleFootprint[] = candles.map((c, idx) => {
    const span = Math.max(curPrice * 0.00015, c.high - c.low);
    const body = Math.abs(c.close - c.open);
    const bodyRatio = Math.min(1, body / span);
    const closePos = Math.min(1, Math.max(0, (c.close - c.low) / span));
    const lowerWick = Math.max(0, Math.min(c.open, c.close) - c.low);
    const upperWick = Math.max(0, c.high - Math.max(c.open, c.close));

    const fallbackTotalVol =
      100 + (span / Math.max(curPrice * 0.0002, avgRange)) * 240 + bodyRatio * 140;
    const totalVolume = Number(
      (c.volume && c.volume > 0 ? c.volume : fallbackTotalVol).toFixed(2)
    );

    let buyVolume: number;
    if (c.buyVolume !== undefined && c.buyVolume >= 0 && c.buyVolume <= totalVolume * 1.01) {
      buyVolume = Math.min(totalVolume, c.buyVolume);
    } else {
      const wickAdj = ((lowerWick - upperWick) / span) * 0.14;
      const bodyAdj = c.close >= c.open ? 0.07 : -0.07;
      const buyRatio = Math.min(0.86, Math.max(0.14, 0.24 + closePos * 0.48 + wickAdj + bodyAdj));
      buyVolume = Number((totalVolume * buyRatio).toFixed(2));
    }

    const sellVolume = Number(Math.max(0, totalVolume - buyVolume).toFixed(2));
    const netDelta = Number((buyVolume - sellVolume).toFixed(2));
    if (idx >= Math.max(0, candles.length - 40)) {
      cumulativeDelta += netDelta;
    }

    const ratio = buyVolume / Math.max(0.0001, sellVolume);
    const isLongWickAbsorb =
      (lowerWick >= span * 0.42 && netDelta >= -totalVolume * 0.08) ||
      (upperWick >= span * 0.42 && netDelta <= totalVolume * 0.08);

    let imbalance: CandleFootprint['imbalance'] = 'neutral';
    if (ratio >= 1.42 && c.close >= c.open) {
      imbalance = 'buy_imbalance';
    } else if (1 / Math.max(0.0001, ratio) >= 1.42 && c.close <= c.open) {
      imbalance = 'sell_imbalance';
    } else if (isLongWickAbsorb && span >= avgRange * 0.9) {
      imbalance = 'absorption';
    }

    // Build 3 internal price slices (Top / Mid / Bottom) inside the candle
    const sliceCount = 3;
    const slices: FootprintSlice[] = [];
    for (let sIdx = 0; sIdx < sliceCount; sIdx++) {
      const frac = (sIdx + 0.5) / sliceCount; // 0.16..0.83 from low to high
      const priceMid = roundP(c.low + frac * (c.high - c.low));
      // Buyers dominate lower rejection & bullish upper drive; sellers dominate upper rejection & bearish drive
      const baseBuy = buyVolume / totalVolume;
      const sliceTilt =
        sIdx === 0
          ? (lowerWick / span) * 0.22 - (c.close < c.open ? 0.08 : -0.06)
          : sIdx === 2
          ? -(upperWick / span) * 0.22 + (c.close >= c.open ? 0.12 : -0.1)
          : c.close >= c.open
          ? 0.08
          : -0.08;
      const buyShare = Math.min(0.88, Math.max(0.12, baseBuy + sliceTilt));
      const sellShare = 1 - buyShare;
      slices.push({
        priceMid,
        buyShare,
        sellShare,
        imbalance: buyShare >= 0.64 ? 'buy' : sellShare >= 0.64 ? 'sell' : 'none',
      });
    }

    return {
      candleIndex: c.index,
      timeMs: c.timeMs,
      totalVolume,
      buyVolume,
      sellVolume,
      netDelta,
      imbalance,
      slices,
    };
  });

  const avgVol =
    footprints.reduce((acc, f) => acc + f.totalVolume, 0) / Math.max(1, footprints.length);

  // 2. Liquidity Heatmap Bands above and below current price
  const heatmapBands: HeatmapBand[] = [];
  const bandHalf = Math.max(avgRange * 0.55, curPrice * 0.0011);

  const pushBand = (
    id: string,
    midPrice: number,
    strength: number,
    role: HeatmapBand['role'],
    explicitSide?: 'above' | 'below'
  ) => {
    if (!Number.isFinite(midPrice) || midPrice <= 0) return;
    const side: 'above' | 'below' = explicitSide ?? (midPrice >= curPrice ? 'above' : 'below');
    // Avoid overlapping duplicate bands within 0.45 * bandHalf
    const duplicate = heatmapBands.find((b) => Math.abs(b.mid - midPrice) < bandHalf * 0.9);
    if (duplicate) {
      if (strength > duplicate.strength) {
        duplicate.strength = strength;
        duplicate.role = role;
        duplicate.label = `${role} · ${formatPairPrice(duplicate.mid, pair)}`;
      }
      return;
    }
    const mid = roundP(midPrice);
    heatmapBands.push({
      id,
      low: roundP(mid - bandHalf * 0.75),
      high: roundP(mid + bandHalf * 0.75),
      mid,
      strength: Math.min(1, Math.max(0.3, strength)),
      side,
      role,
      label: `${role} · ${formatPairPrice(mid, pair)}`,
    });
  };

  if (structure.resistanceZone) {
    const resMid = (structure.resistanceZone.low + structure.resistanceZone.high) / 2;
    pushBand(
      'hm-res',
      resMid,
      0.92,
      resMid >= curPrice ? 'High Liquidity Pool (Magnet / TP Zone)' : 'Whale Defense Wall',
      resMid >= curPrice ? 'above' : 'below'
    );
  }

  structure.liquidityZones
    .filter((lz) => !lz.swept)
    .slice(-6)
    .forEach((lz, i) => {
      pushBand(
        `hm-liq-${lz.id}-${i}`,
        lz.level,
        lz.kind === 'buy_side' ? 0.86 : 0.78,
        'High Liquidity Pool (Magnet / TP Zone)'
      );
    });

  structure.orderBlocks.slice(-4).forEach((ob, i) => {
    const obMid = (ob.low + ob.high) / 2;
    pushBand(
      `hm-ob-${ob.id}-${i}`,
      obMid,
      ob.tested ? 0.72 : 0.9,
      'Whale Defense Wall'
    );
  });

  // Add volume-cluster resting order shelves above & below current price if sparse
  const recentWindow = candles.slice(-45);
  const recentHigh = Math.max(...recentWindow.map((c) => c.high));
  const recentLow = Math.min(...recentWindow.map((c) => c.low));
  if (!heatmapBands.some((b) => b.side === 'above')) {
    pushBand(
      'hm-upper-pool',
      Math.max(curPrice * 1.006, recentHigh),
      0.78,
      'High Liquidity Pool (Magnet / TP Zone)',
      'above'
    );
  }
  if (!heatmapBands.some((b) => b.side === 'below')) {
    pushBand(
      'hm-lower-wall',
      Math.min(curPrice * 0.994, recentLow),
      0.8,
      'Whale Defense Wall',
      'below'
    );
  }

  // Sort by strength desc and keep top 6 cleanest bands so chart stays readable
  heatmapBands.sort((a, b) => b.strength - a.strength);
  const topBands = heatmapBands.slice(0, 6);

  // 3. Large-Flow / Volume Spike & Whale Entry / Exit Tracker + Resting Defense Wall Alerts
  const whaleEvents: WhaleActivityEvent[] = [];
  const bullOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bullish') ?? null;
  const bearOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bearish') ?? null;
  const candleStepMs =
    candles.length >= 2 ? Math.max(60_000, candles[1].timeMs - candles[0].timeMs) : 15 * 60_000;
  const matchWindowMs = candleStepMs * 1.1;

  const inspectStart = Math.max(0, candles.length - 26);
  for (let i = candles.length - 1; i >= inspectStart; i--) {
    const c = candles[i];
    const fp = footprints[i];
    if (!fp) continue;
    const volMultiple = fp.totalVolume / Math.max(1, avgVol);
    const isVolSpike = volMultiple >= 1.32;
    const isMajorVolSpike = volMultiple >= 1.55;
    const barRange = Math.max(0.000001, c.high - c.low);
    const isSharpExpansion = barRange >= avgRange * 1.35;
    const nearBullOb =
      bullOb !== null && c.low <= bullOb.high * 1.005 && c.high >= bullOb.low * 0.995;
    const nearBearOb =
      bearOb !== null && c.high >= bearOb.low * 0.995 && c.low <= bearOb.high * 1.005;
    const nearRes =
      structure.resistanceZone !== null &&
      c.high >= structure.resistanceZone.low * 0.997;
    const nearSellSweep = structure.sweepMarkers.some(
      (sw) => Math.abs(sw.timeMs - c.timeMs) <= matchWindowMs && sw.price <= c.close
    );
    const nearBuySweep = structure.sweepMarkers.some(
      (sw) => Math.abs(sw.timeMs - c.timeMs) <= matchWindowMs && sw.price >= c.close
    );
    const flowBasisNote =
      dataSourceMode === 'live_stream'
        ? 'derived from live exchange candle volume & taker delta'
        : dataSourceMode === 'snapshot_poll'
        ? 'derived from polled snapshot candle volume & range'
        : 'derived from simulated practice candle flow';

    if (
      ((fp.imbalance === 'buy_imbalance' || fp.imbalance === 'absorption') &&
        fp.netDelta > 0 &&
        (isVolSpike || nearBullOb || nearSellSweep)) ||
      (isMajorVolSpike && fp.netDelta > 0 && (isSharpExpansion || c.close > c.open))
    ) {
      const isDirectEntry = isVolSpike || nearBullOb || nearSellSweep;
      whaleEvents.push({
        id: `whale-entry-${pair.id}-${c.timeMs}`,
        pairId: pair.id,
        kind: isDirectEntry ? 'whale_entry' : 'whale_buy_absorption',
        actionTag: 'Whale Entry',
        price: roundP(c.low),
        timeMs: c.timeMs,
        strengthLabel: isVolSpike ? `${volMultiple.toFixed(1)}x Vol` : '+Delta Entry',
        dataSourceMode,
        sourceLabel: flowSourceLabel,
        headline: nearBullOb
          ? `Large Buy Flow at Bullish Order Block (+${Math.round(fp.netDelta)} Δ)`
          : nearSellSweep
          ? `Whale Entry Cue on Liquidity Sweep (+${Math.round(fp.netDelta)} Δ)`
          : isMajorVolSpike
          ? `Large-Flow Volume Spike Buy (${volMultiple.toFixed(1)}x Vol · +${Math.round(fp.netDelta)} Δ)`
          : `Whale Entry & Buy Accumulation Spike (+${Math.round(fp.netDelta)} Δ)`,
        detail: `Large buying pressure stepped in near ${formatPairPrice(c.low, pair)} (${isVolSpike ? `${volMultiple.toFixed(1)}x avg volume` : 'OB support'}, ${flowBasisNote}).`,
      });
      if (whaleEvents.length >= 4) break;
    } else if (
      ((fp.imbalance === 'sell_imbalance' || fp.imbalance === 'absorption') &&
        fp.netDelta < 0 &&
        (isVolSpike || nearBearOb || nearRes || nearBuySweep)) ||
      (isMajorVolSpike && fp.netDelta < 0 && (isSharpExpansion || c.close < c.open))
    ) {
      const isDirectExit = isVolSpike || nearRes || nearBearOb || nearBuySweep;
      whaleEvents.push({
        id: `whale-exit-${pair.id}-${c.timeMs}`,
        pairId: pair.id,
        kind: isDirectExit ? 'whale_exit' : 'whale_sell_absorption',
        actionTag: 'Whale Exit',
        price: roundP(c.high),
        timeMs: c.timeMs,
        strengthLabel: isVolSpike ? `${volMultiple.toFixed(1)}x Vol` : '-Delta Exit',
        dataSourceMode,
        sourceLabel: flowSourceLabel,
        headline:
          nearRes || nearBearOb
            ? `Large Sell Flow near Resistance / OB (${Math.round(fp.netDelta)} Δ)`
            : nearBuySweep
            ? `Whale Exit Cue after High Sweep (${Math.round(fp.netDelta)} Δ)`
            : isMajorVolSpike
            ? `Large-Flow Volume Spike Sell (${volMultiple.toFixed(1)}x Vol · ${Math.round(fp.netDelta)} Δ)`
            : `Whale Exit & Profit-Taking Sell Spike (${Math.round(fp.netDelta)} Δ)`,
        detail: `Heavy sell pressure unloaded near ${formatPairPrice(c.high, pair)} (${Math.round(fp.netDelta)} Net Delta, ${flowBasisNote}).`,
      });
      if (whaleEvents.length >= 4) break;
    }
  }

  // Always surface at least one active Defense Wall / Pool observation from current Heatmap
  if (whaleEvents.length === 0 && topBands.length > 0) {
    const strongest = topBands[0];
    const isBelow = strongest.side === 'below';
    whaleEvents.push({
      id: `whale-wall-${pair.id}-${strongest.mid}`,
      pairId: pair.id,
      kind: isBelow ? 'whale_buy_wall' : 'whale_sell_wall',
      actionTag: 'Defense Wall',
      price: strongest.mid,
      timeMs: lastCandle.timeMs,
      strengthLabel: 'Resting Wall',
      dataSourceMode,
      sourceLabel: flowSourceLabel,
      headline: isBelow
        ? `Whale Defense Wall resting below at ${formatPairPrice(strongest.mid, pair)}`
        : `Whale Sell Wall & Liquidity Pool resting above at ${formatPairPrice(strongest.mid, pair)}`,
      detail: isBelow
        ? `Estimated resting bids near ${formatPairPrice(strongest.mid, pair)} act as a cushion; watch for buyer absorption if price revisits.`
        : `Estimated resting offers near ${formatPairPrice(strongest.mid, pair)} act as a Liquidity Magnet / profit-taking zone.`,
    });
  }

  const latestFp = footprints[footprints.length - 1];
  return {
    footprints,
    heatmapBands: topBands,
    whaleEvents,
    latestDelta: latestFp ? latestFp.netDelta : 0,
    cumulativeDelta: Number(cumulativeDelta.toFixed(2)),
    latestWhaleAlert: whaleEvents[0] ?? null,
  };
}

export function buildSetupTradePlan(params: {
  pair: MarketPairConfig;
  signal: SetupAlertItem;
  structure: LiveStructureSnapshot;
  orderflow: OrderflowSnapshot;
  currentPrice: number;
  fundingSnapshot?: FundingRateSnapshot | null;
}): SetupTradePlan | null {
  const { pair, signal, structure, orderflow, currentPrice, fundingSnapshot = null } = params;
  if (signal.grade !== 'A+ Setup' && signal.grade !== 'B+ Setup') {
    return null;
  }
  const refP = currentPrice > 0 ? currentPrice : signal.currentPrice;
  if (refP <= 0) return null;

  const roundP = (val: number) => Number(val.toFixed(pair.decimals));
  const isShort = signal.direction === 'SHORT / BEARISH';

  const entryLow = roundP(Math.min(signal.entryZoneLow, signal.entryZoneHigh));
  const entryHigh = roundP(Math.max(signal.entryZoneLow, signal.entryZoneHigh));
  const entryMid = roundP(isShort ? (entryLow + entryHigh) / 2 : entryHigh);

  const whaleWallBelow = orderflow.heatmapBands
    .filter((b) => b.side === 'below' && b.mid < entryLow)
    .sort((a, b) => b.mid - a.mid)[0];
  const whaleWallAbove = orderflow.heatmapBands
    .filter((b) => b.side === 'above' && b.mid > entryHigh)
    .sort((a, b) => a.mid - b.mid)[0];

  const sweptLow = [...structure.liquidityZones]
    .reverse()
    .find((z) => z.kind === 'sell_side' && z.swept && z.level < entryLow);
  const sweptHigh = [...structure.liquidityZones]
    .reverse()
    .find((z) => z.kind === 'buy_side' && z.swept && z.level > entryHigh);

  if (!isShort) {
    // Place SL safely just beyond Whale Defense Wall or Liquidity Sweep low, capped at 5% max beginner risk
    const structuralFloor = whaleWallBelow
      ? whaleWallBelow.low * 0.997
      : sweptLow
      ? sweptLow.level * 0.996
      : signal.stopLossLevel;
    const minRisk = Math.max(entryMid * 0.0035, pair.priceStep * 2);
    const maxAllowedFloor = entryMid * (1 - STOP_LOSS_PCT);
    const stopLoss = roundP(
      Math.max(maxAllowedFloor, Math.min(entryMid - minRisk, structuralFloor))
    );
    const riskDist = Math.max(pair.priceStep, entryMid - stopLoss);

    const upperPools = orderflow.heatmapBands
      .filter((b) => b.mid > entryMid + riskDist * 1.15)
      .sort((a, b) => a.mid - b.mid);

    const rawTp1 = upperPools[0]
      ? upperPools[0].low * 0.999
      : entryMid + riskDist * 1.5;
    const tp1 = roundP(Math.max(entryMid + riskDist * 1.35, rawTp1));

    const rawTp2 = upperPools[1]
      ? upperPools[1].low * 0.999
      : structure.resistanceZone && structure.resistanceZone.low > tp1
      ? structure.resistanceZone.low
      : entryMid + riskDist * 2.4;
    const tp2 = roundP(Math.max(tp1 + riskDist * 0.75, entryMid + riskDist * 2.2, rawTp2));

    const rrRatio1 = Number(((tp1 - entryMid) / riskDist).toFixed(1));
    const rrRatio2 = Number(((tp2 - entryMid) / riskDist).toFixed(1));

    const whaleContext =
      orderflow.latestWhaleAlert?.headline ??
      (whaleWallBelow
        ? `Whale Defense Wall supporting near ${formatPairPrice(whaleWallBelow.mid, pair)}`
        : 'Positive Orderflow & Bullish Order Block alignment');

    const fundingContext =
      fundingSnapshot && fundingSnapshot.status !== 'na'
        ? fundingSnapshot.regime === 'negative'
          ? `Negative Funding (${fundingSnapshot.ratePct.toFixed(4)}%) adds short-squeeze fuel`
          : fundingSnapshot.regime === 'extreme_high'
          ? `High Funding (+${fundingSnapshot.ratePct.toFixed(4)}%) — keep size conservative`
          : `Funding ${fundingSnapshot.ratePct >= 0 ? '+' : ''}${fundingSnapshot.ratePct.toFixed(4)}%`
        : undefined;

    return {
      pairId: pair.id,
      grade: signal.grade,
      direction: signal.direction,
      entryLow,
      entryHigh,
      entryMid,
      stopLoss,
      tp1,
      tp2,
      rrRatio1,
      rrRatio2,
      whaleContext,
      fundingContext,
      explanation: `Practice Plan (not financial advice): Entry targets the Bullish Order Block (${formatPairPrice(entryLow, pair)}–${formatPairPrice(entryHigh, pair)})${fundingContext ? ` with ${fundingContext}` : ''}. Safety SL (${formatPairPrice(stopLoss, pair)}) sits beneath the Whale Defense Wall, while TP1 & TP2 aim ahead of upper Liquidity Pools for a 1:${rrRatio2.toFixed(1)} R:R.`,
    };
  }

  // SHORT / BEARISH plan
  const structuralCap = whaleWallAbove
    ? whaleWallAbove.high * 1.003
    : sweptHigh
    ? sweptHigh.level * 1.004
    : signal.stopLossLevel;
  const minRisk = Math.max(entryMid * 0.0035, pair.priceStep * 2);
  const maxAllowedCap = entryMid * (1 + STOP_LOSS_PCT);
  const stopLoss = roundP(
    Math.min(maxAllowedCap, Math.max(entryMid + minRisk, structuralCap))
  );
  const riskDist = Math.max(pair.priceStep, stopLoss - entryMid);

  const lowerPools = orderflow.heatmapBands
    .filter((b) => b.mid < entryMid - riskDist * 1.15)
    .sort((a, b) => b.mid - a.mid);

  const rawTp1 = lowerPools[0]
    ? lowerPools[0].high * 1.001
    : entryMid - riskDist * 1.5;
  const tp1 = roundP(Math.min(entryMid - riskDist * 1.35, rawTp1));

  const rawTp2 = lowerPools[1]
    ? lowerPools[1].high * 1.001
    : entryMid - riskDist * 2.4;
  const tp2 = roundP(Math.min(tp1 - riskDist * 0.75, entryMid - riskDist * 2.2, rawTp2));

  const rrRatio1 = Number(((entryMid - tp1) / riskDist).toFixed(1));
  const rrRatio2 = Number(((entryMid - tp2) / riskDist).toFixed(1));

  const whaleContext =
    orderflow.latestWhaleAlert?.headline ??
    (whaleWallAbove
      ? `Whale Exit / Sell Wall capping near ${formatPairPrice(whaleWallAbove.mid, pair)}`
      : 'Bearish OB & Negative Footprint Delta alignment');

  const fundingContext =
    fundingSnapshot && fundingSnapshot.status !== 'na'
      ? fundingSnapshot.regime === 'extreme_high'
        ? `Extreme High Funding (+${fundingSnapshot.ratePct.toFixed(4)}%) shows crowded longs`
        : `Funding ${fundingSnapshot.ratePct >= 0 ? '+' : ''}${fundingSnapshot.ratePct.toFixed(4)}%`
      : undefined;

  return {
    pairId: pair.id,
    grade: signal.grade,
    direction: signal.direction,
    entryLow,
    entryHigh,
    entryMid,
    stopLoss,
    tp1,
    tp2,
    rrRatio1,
    rrRatio2,
    whaleContext,
    fundingContext,
    explanation: `Practice Plan (not financial advice): Entry maps the Bearish Order Block / Resistance zone (${formatPairPrice(entryLow, pair)}–${formatPairPrice(entryHigh, pair)})${fundingContext ? ` with ${fundingContext}` : ''}. Safety SL (${formatPairPrice(stopLoss, pair)}) sits above the Whale Sell Wall, while TP1 & TP2 aim ahead of lower Liquidity Pools for a 1:${rrRatio2.toFixed(1)} R:R.`,
  };
}

function formatSimulatedNotional(pair: MarketPairConfig, volMultiple: number): string {
  const isInr =
    pair.currency === 'INR' ||
    pair.category === 'nse' ||
    pair.category === 'bse' ||
    pair.category === 'mcx';
  if (isInr) {
    const baseCr = pair.category === 'mcx' ? 18.5 : 42.0;
    const estCr = baseCr * Math.max(1.05, Math.min(4.2, volMultiple));
    return `~₹${estCr.toFixed(1)}Cr Est.`;
  }
  const baseMillions =
    pair.id === 'BTC/USDT' || pair.id === 'BTCUSDT.P'
      ? 16.5
      : pair.id === 'ETH/USDT' || pair.id === 'ETHUSDT.P'
      ? 11.2
      : pair.category === 'index'
      ? 24.0
      : pair.category === 'forex'
      ? 18.5
      : pair.category === 'commodity'
      ? 9.4
      : 5.2;
  const est = baseMillions * Math.max(1.05, Math.min(4.2, volMultiple));
  return `~$${est >= 10 ? est.toFixed(1) : est.toFixed(2)}M Est.`;
}

export function detectInstitutionalFlowAlerts(params: {
  pair: MarketPairConfig;
  candles: Candle[];
  structure: LiveStructureSnapshot;
  orderflow: OrderflowSnapshot;
  dataSourceMode?: DataFreshnessMode;
}): InstitutionalAlertItem[] {
  const {
    pair,
    candles,
    structure,
    orderflow,
    dataSourceMode = pair.binanceSymbol || pair.binanceFuturesSymbol ? 'snapshot_poll' : 'simulated',
  } = params;
  if (candles.length < 8 || orderflow.footprints.length < 8) return [];

  const roundP = (val: number) => Number(val.toFixed(pair.decimals));
  const avgVol =
    orderflow.footprints.reduce((acc, f) => acc + f.totalVolume, 0) /
    Math.max(1, orderflow.footprints.length);
  const bullOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bullish') ?? null;
  const bearOb = [...structure.orderBlocks].reverse().find((o) => o.kind === 'bearish') ?? null;
  const candleStepMs =
    candles.length >= 2 ? Math.max(5_000, candles[1].timeMs - candles[0].timeMs) : 15 * 60_000;
  const matchWindowMs = candleStepMs * 1.1;
  const instSourceLabel =
    dataSourceMode === 'simulated'
      ? 'Simulated Institutional Cue (Sim Feed)'
      : 'Simulated Institutional Cue (Live Market Vol)';

  const alerts: InstitutionalAlertItem[] = [];
  const startIdx = Math.max(2, candles.length - 32);

  for (let i = candles.length - 1; i >= startIdx; i--) {
    const c = candles[i];
    const fp = orderflow.footprints[i];
    if (!fp) continue;

    const volMult = fp.totalVolume / Math.max(0.0001, avgVol);
    const hasBosAtBar = structure.bosEvents.find(
      (b) => Math.abs(b.tBreakMs - c.timeMs) <= matchWindowMs
    );
    const hasSweepAtBar = structure.sweepMarkers.find(
      (sw) => Math.abs(sw.timeMs - c.timeMs) <= matchWindowMs
    );
    const nearBullOb =
      bullOb !== null && c.low <= bullOb.high * 1.005 && c.high >= bullOb.low * 0.995;
    const nearBearOb =
      bearOb !== null && c.high >= bearOb.low * 0.995 && c.low <= bearOb.high * 1.005;
    const nearRes =
      structure.resistanceZone !== null && c.high >= structure.resistanceZone.low * 0.997;

    const strongVol = volMult >= 1.28;
    const hasStructureOrDelta =
      fp.imbalance !== 'neutral' ||
      Boolean(hasBosAtBar) ||
      Boolean(hasSweepAtBar) ||
      nearBullOb ||
      nearBearOb;

    if (!strongVol && !hasStructureOrDelta) continue;
    if (alerts.some((a) => Math.abs(a.timestampMs - c.timeMs) < candleStepMs * 1.8)) continue;

    const bullScore =
      (fp.netDelta > 0 ? 1 : 0) +
      (fp.imbalance === 'buy_imbalance' ? 1.5 : 0) +
      (hasBosAtBar?.direction === 'bullish' ? 1.5 : 0) +
      (nearBullOb ? 1.2 : 0) +
      (hasSweepAtBar && hasSweepAtBar.price <= c.close ? 1.2 : 0) +
      (c.close >= c.open ? 0.5 : 0);

    const bearScore =
      (fp.netDelta < 0 ? 1 : 0) +
      (fp.imbalance === 'sell_imbalance' ? 1.5 : 0) +
      (hasBosAtBar?.direction === 'bearish' ? 1.5 : 0) +
      (nearBearOb ? 1.2 : 0) +
      (nearRes ? 1.0 : 0) +
      (hasSweepAtBar && hasSweepAtBar.price >= c.close ? 1.2 : 0) +
      (c.close < c.open ? 0.5 : 0);

    if (Math.max(bullScore, bearScore) < 2) continue;

    const isBuy = bullScore >= bearScore;
    const action: InstitutionalFlowAction = isBuy
      ? 'Institutional Buy / Long'
      : 'Institutional Sell / Short';

    const priceLevel = isBuy
      ? roundP(nearBullOb && bullOb ? (bullOb.low + bullOb.high) / 2 : c.low)
      : roundP(nearBearOb && bearOb ? (bearOb.low + bearOb.high) / 2 : c.high);
    const zoneLow = isBuy
      ? roundP(nearBullOb && bullOb ? bullOb.low : Math.min(c.open, c.low))
      : roundP(nearBearOb && bearOb ? bearOb.low : Math.min(c.open, c.close));
    const zoneHigh = isBuy
      ? roundP(nearBullOb && bullOb ? bullOb.high : Math.max(c.open, c.close))
      : roundP(nearBearOb && bearOb ? bearOb.high : c.high);

    let zoneLabel = isBuy ? 'Demand / Accumulation Zone' : 'Supply / Distribution Zone';
    let beginnerNote = '';
    if (isBuy) {
      if (hasSweepAtBar) {
        zoneLabel = 'Sell-Side Liquidity Sweep Low';
        beginnerNote =
          'Simulated institutional buy absorption right after stops were swept—funds often accumulate into panic selling before a rebound.';
      } else if (nearBullOb && bullOb) {
        zoneLabel = 'Bullish Order Block Zone';
        beginnerNote =
          'Simulated long positioning inside a Bullish Order Block—big players frequently defend prior launch zones when price pulls back.';
      } else if (hasBosAtBar?.direction === 'bullish') {
        zoneLabel = 'Bullish BOS Breakout Level';
        beginnerNote =
          'Simulated high-volume breakout buying (BOS)—momentum funds may be pressing higher, though chasing above Resistance carries pullback risk.';
      } else {
        beginnerNote =
          'Simulated institutional buy imbalance on elevated volume—watch if price holds above this level on the next candle.';
      }
    } else {
      if (hasSweepAtBar) {
        zoneLabel = 'Buy-Side Sweep Rejection High';
        beginnerNote =
          'Simulated institutional selling into a high sweep—large players often offload into breakout buyers above old highs.';
      } else if (nearRes) {
        zoneLabel = 'Resistance Ceiling Supply';
        beginnerNote =
          'Simulated institutional profit-taking or short hedging near Resistance—avoid buying blindly straight into heavy overhead supply.';
      } else if (nearBearOb) {
        zoneLabel = 'Bearish Order Block Zone';
        beginnerNote =
          'Simulated institutional sell pressure inside a Bearish Order Block—rallies into prior distribution zones often stall or reverse.';
      } else {
        beginnerNote =
          'Simulated institutional sell delta spike on heavy volume—signals big players trimming risk or rotating defensive.';
      }
    }

    const triggerParts = [
      hasBosAtBar ? `${hasBosAtBar.direction === 'bullish' ? 'Bullish' : 'Bearish'} BOS` : null,
      hasSweepAtBar ? 'Liquidity Sweep' : null,
      nearBullOb ? 'Bullish OB' : nearBearOb ? 'Bearish OB' : nearRes ? 'Resistance' : null,
      `${volMult.toFixed(1)}x Vol`,
      `${fp.netDelta >= 0 ? '+' : ''}${Math.round(fp.netDelta)} Δ`,
    ].filter(Boolean);

    alerts.push({
      id: `inst-${pair.id}-${c.timeMs}-${isBuy ? 'buy' : 'sell'}`,
      pairId: pair.id,
      category: pair.category,
      action,
      zoneLabel,
      priceLevel,
      zoneLow: Math.min(zoneLow, zoneHigh),
      zoneHigh: Math.max(zoneLow, zoneHigh),
      estimatedNotionalLabel: formatSimulatedNotional(pair, volMult),
      volumeMultipleLabel: `${volMult.toFixed(1)}x Avg Vol`,
      triggerCue: triggerParts.join(' · '),
      beginnerNote,
      dataSourceMode,
      sourceLabel: instSourceLabel,
      timestampMs: c.timeMs,
    });

    if (alerts.length >= 2) break;
  }

  return alerts;
}

function summarizeSingleHtf(
  pair: MarketPairConfig,
  tf: '1h' | '4h',
  candles: Candle[]
): HtfTimeframeSummary {
  if (candles.length < 14) {
    return { timeframe: tf, bias: 'Range', changePct: 0, label: 'Loading' };
  }
  const snap = analyzeLiveMarketStructure(pair, candles);
  const slice = candles.slice(-24);
  const firstClose = slice[0]?.close ?? candles[0].close;
  const lastClose = slice[slice.length - 1]?.close ?? firstClose;
  const changePct = firstClose > 0 ? ((lastClose - firstClose) / firstClose) * 100 : 0;

  // Simple 9 vs 21 EMA trend bias combined with HH/HL vs LH/LL swings
  let emaFast = slice[0].close;
  let emaSlow = slice[0].close;
  for (let i = 1; i < slice.length; i++) {
    const c = slice[i].close;
    emaFast = c * (2 / 10) + emaFast * (1 - 2 / 10);
    emaSlow = c * (2 / 22) + emaSlow * (1 - 2 / 22);
  }

  const recentHigh = [...snap.swings].reverse().find((s) => s.kind === 'high');
  const recentLow = [...snap.swings].reverse().find((s) => s.kind === 'low');
  const latestBos = snap.bosEvents[snap.bosEvents.length - 1] ?? null;

  let score = 0;
  if (recentHigh?.label === 'HH') score += 1;
  if (recentLow?.label === 'HL') score += 1;
  if (recentHigh?.label === 'LH') score -= 1;
  if (recentLow?.label === 'LL') score -= 1;
  if (latestBos?.direction === 'bullish') score += 1;
  if (latestBos?.direction === 'bearish') score -= 1;
  if (emaFast > emaSlow * 1.001) score += 1;
  else if (emaFast < emaSlow * 0.999) score -= 1;

  let bias: TrendBias = 'Range';
  if (score >= 2 || (score >= 1 && changePct > 0.35)) {
    bias = 'Bullish';
  } else if (score <= -2 || (score <= -1 && changePct < -0.35)) {
    bias = 'Bearish';
  }

  return {
    timeframe: tf,
    bias,
    changePct: Number(changePct.toFixed(2)),
    label:
      bias === 'Bullish'
        ? 'HH / HL Uptrend'
        : bias === 'Bearish'
        ? 'LH / LL Downtrend'
        : 'Sideways Range',
  };
}

export function analyzeHtfBias(params: {
  pair: MarketPairConfig;
  h1Candles: Candle[];
  h4Candles: Candle[];
  ltfDirection: SetupDirection;
  ltfRhythmTone: 'bull' | 'bear' | 'neutral';
}): HtfBiasAnalysis {
  const { pair, h1Candles, h4Candles, ltfDirection, ltfRhythmTone } = params;
  const h1 = summarizeSingleHtf(pair, '1h', h1Candles);
  const h4 = summarizeSingleHtf(pair, '4h', h4Candles);

  let overallBias: TrendBias = 'Range';
  if (h4.bias === h1.bias) {
    overallBias = h4.bias;
  } else if (h4.bias !== 'Range' && h1.bias === 'Range') {
    overallBias = h4.bias;
  } else if (h1.bias !== 'Range' && h4.bias === 'Range') {
    overallBias = h1.bias;
  }

  const ltfBullish = ltfDirection === 'LONG / BULLISH' || ltfRhythmTone === 'bull';
  const ltfBearish = ltfDirection === 'SHORT / BEARISH' || ltfRhythmTone === 'bear';

  let alignment: HtfBiasAnalysis['alignment'] = 'Mixed HTF';
  let summaryText = '';

  if (overallBias === 'Range') {
    alignment = 'Mixed HTF';
    summaryText =
      '1H and 4H higher timeframes are currently ranging. Look for Liquidity Sweeps at range highs/lows rather than chasing breakouts.';
  } else if (
    (overallBias === 'Bullish' && ltfBullish) ||
    (overallBias === 'Bearish' && ltfBearish)
  ) {
    alignment = 'Aligned with HTF';
    summaryText = `Current chart structure aligns with the ${overallBias} higher-timeframe trend (1H: ${h1.bias}, 4H: ${h4.bias}). Trading with the bigger tide improves setup odds.`;
  } else if (
    (overallBias === 'Bullish' && ltfBearish) ||
    (overallBias === 'Bearish' && ltfBullish)
  ) {
    alignment = 'Counter-Trend Caution';
    summaryText = `Caution: lower-timeframe rhythm is moving against the ${overallBias} HTF bias (1H: ${h1.bias}, 4H: ${h4.bias}). Keep stops tight or wait for HTF alignment.`;
  } else {
    alignment = 'Mixed HTF';
    summaryText = `HTF bias leans ${overallBias} (1H: ${h1.bias}, 4H: ${h4.bias}) while the active timeframe is still forming direction.`;
  }

  return {
    h1,
    h4,
    overallBias,
    alignment,
    summaryText,
  };
}

export function getMarketSessionContext(
  now: Date,
  candles: Candle[],
  pair: MarketPairConfig
): SessionVolatilityContext {
  const utcDay = now.getUTCDay();
  const utcHour = now.getUTCHours();
  const isWeekend = utcDay === 0 || utcDay === 6;

  let sessionName = 'New York Session';
  let overlapNote = 'Active US equity & crypto institutional flow; watch sharp NY sweeps.';

  if (pair.category === 'nse' || pair.category === 'bse') {
    sessionName = pair.category === 'nse' ? 'NSE India (Sim)' : 'BSE India (Sim)';
    overlapNote = 'Practice Indian equities & index levels (09:15–15:30 IST hours · 0.05 tick precision).';
  } else if (pair.category === 'mcx') {
    sessionName = 'MCX Commodities (Sim)';
    overlapNote = 'Practice MCX Gold, Silver, Crude Oil & Natural Gas (09:00–23:30 IST hours).';
  } else if (isWeekend && (pair.category === 'crypto' || pair.category === 'futures')) {
    sessionName = 'Weekend Crypto 24/7';
    overlapNote = 'Traditional FX/stocks closed; thinner order books can trigger sudden stop-hunt wicks.';
  } else if (utcHour >= 0 && utcHour < 7) {
    sessionName = 'Asia Session';
    overlapNote = 'Tokyo/Sydney range-building window; London often sweeps Asia highs/lows next.';
  } else if (utcHour >= 7 && utcHour < 12) {
    sessionName = 'London Session';
    overlapNote = 'European liquidity opens; strong BOS trends and FX/Gold sweeps are common.';
  } else if (utcHour >= 12 && utcHour < 16) {
    sessionName = 'London / NY Overlap';
    overlapNote = 'Peak global trading volume and fastest movement; size carefully around sweeps.';
  } else if (utcHour >= 16 && utcHour < 21) {
    sessionName = 'New York Session';
    overlapNote = 'US afternoon institutional flow; watch for reversals near London close & Resistance.';
  } else {
    sessionName = 'NY Close / Pre-Asia';
    overlapNote = 'Lower traditional FX volume between NY close and Tokyo open; spreads/wicks can stretch.';
  }

  let atrPct = 0.35;
  let latestBarMultiple = 1;
  if (candles.length >= 16) {
    const recent = candles.slice(-15);
    let sumRange = 0;
    for (let i = 0; i < recent.length - 1; i++) {
      const prevClose = recent[i].close;
      const cur = recent[i + 1];
      const tr = Math.max(
        cur.high - cur.low,
        Math.abs(cur.high - prevClose),
        Math.abs(cur.low - prevClose)
      );
      sumRange += tr;
    }
    const atr = sumRange / Math.max(1, recent.length - 1);
    const last = recent[recent.length - 1];
    const lastRange = Math.max(0.0000001, last.high - last.low);
    atrPct = last.close > 0 ? (atr / last.close) * 100 : 0.35;
    latestBarMultiple = atr > 0 ? lastRange / atr : 1;
  }

  const highThreshPct =
    pair.category === 'crypto' || pair.category === 'futures' ? 1.45 : 0.55;
  const elevThreshPct =
    pair.category === 'crypto' || pair.category === 'futures' ? 0.85 : 0.32;

  let volatilityLevel: SessionVolatilityContext['volatilityLevel'] = 'Normal';
  let volatilityAdvice =
    'Price movement is steady relative to recent bars—standard virtual sizing works well.';

  if (latestBarMultiple >= 1.75 || atrPct >= highThreshPct) {
    volatilityLevel = 'High Volatility Spike';
    volatilityAdvice = `Volatility spike (${latestBarMultiple.toFixed(1)}x avg bar range). Consider smaller position size and wider Stop-Loss to avoid getting wicked out.`;
  } else if (latestBarMultiple >= 1.32 || atrPct >= elevThreshPct) {
    volatilityLevel = 'Elevated';
    volatilityAdvice = `Movement is faster than average (${latestBarMultiple.toFixed(1)}x bar range). Confirm BOS or Order Block hold before clicking Buy.`;
  }

  return {
    sessionName,
    overlapNote,
    volatilityLevel,
    atrPct: Number(atrPct.toFixed(2)),
    latestBarMultiple: Number(latestBarMultiple.toFixed(2)),
    volatilityAdvice,
  };
}

export function calculateRiskPlanMetrics(params: {
  entryPrice: number;
  stopLossPrice: number;
  tp1Price: number;
  tp2Price: number;
  availableCash: number;
  leverage: LeverageLevel;
  riskMode: RiskSizeMode;
  riskPct: number;
  riskFixedCoins: number;
  decimals: number;
}): RiskCalculationPreview {
  const {
    entryPrice,
    stopLossPrice,
    tp1Price,
    tp2Price,
    availableCash,
    leverage,
    riskMode,
    riskPct,
    riskFixedCoins,
    decimals,
  } = params;

  const roundP = (v: number) => Number(v.toFixed(decimals));
  const safeEntry = entryPrice > 0 ? roundP(entryPrice) : 0;
  const safeSl = stopLossPrice > 0 ? roundP(stopLossPrice) : 0;
  const safeTp1 = tp1Price > 0 ? roundP(tp1Price) : 0;
  const safeTp2 = tp2Price > 0 ? roundP(tp2Price) : 0;

  if (safeEntry <= 0) {
    return {
      valid: false,
      errorMsg: 'Waiting for live price before calculating risk.',
      entryPrice: 0,
      stopLossPrice: safeSl,
      tp1Price: safeTp1,
      tp2Price: safeTp2,
      riskBudgetCoins: 0,
      positionMarginCoins: 0,
      positionNotionalCoins: 0,
      estimatedUnits: 0,
      slDistancePct: 0,
      lossAtSlCoins: 0,
      profitAtTp1Coins: 0,
      profitAtTp2Coins: 0,
      rrRatio1: 0,
      rrRatio2: 0,
    };
  }

  if (safeSl <= 0 || safeSl >= safeEntry) {
    return {
      valid: false,
      errorMsg: 'For a Long practice trade, Stop-Loss must be below your Entry price.',
      entryPrice: safeEntry,
      stopLossPrice: safeSl,
      tp1Price: safeTp1,
      tp2Price: safeTp2,
      riskBudgetCoins: 0,
      positionMarginCoins: 0,
      positionNotionalCoins: 0,
      estimatedUnits: 0,
      slDistancePct: 0,
      lossAtSlCoins: 0,
      profitAtTp1Coins: 0,
      profitAtTp2Coins: 0,
      rrRatio1: 0,
      rrRatio2: 0,
    };
  }

  if (safeTp1 <= safeEntry) {
    return {
      valid: false,
      errorMsg: 'Take-Profit (TP1) must be above your Entry price.',
      entryPrice: safeEntry,
      stopLossPrice: safeSl,
      tp1Price: safeTp1,
      tp2Price: safeTp2,
      riskBudgetCoins: 0,
      positionMarginCoins: 0,
      positionNotionalCoins: 0,
      estimatedUnits: 0,
      slDistancePct: 0,
      lossAtSlCoins: 0,
      profitAtTp1Coins: 0,
      profitAtTp2Coins: 0,
      rrRatio1: 0,
      rrRatio2: 0,
    };
  }

  const effectiveTp2 = safeTp2 > safeTp1 ? safeTp2 : safeTp1;
  const slDistance = safeEntry - safeSl;
  const slDistancePct = (slDistance / safeEntry) * 100;
  const tp1Distance = safeTp1 - safeEntry;
  const tp2Distance = effectiveTp2 - safeEntry;

  const rawRiskBudget =
    riskMode === 'pct'
      ? Math.max(10, availableCash * (Math.max(0.25, riskPct) / 100))
      : Math.max(10, riskFixedCoins);

  // Required notional so hitting SL loses approximately riskBudget
  const targetNotional = rawRiskBudget / Math.max(0.0005, slDistance / safeEntry);
  const rawMargin = targetNotional / Math.max(1, leverage);
  const positionMarginCoins = Number(
    Math.min(availableCash, Math.max(100, rawMargin)).toFixed(2)
  );
  const positionNotionalCoins = Number((positionMarginCoins * leverage).toFixed(2));
  const estimatedUnits = positionNotionalCoins / safeEntry;

  const lossAtSlCoins = Number((estimatedUnits * slDistance).toFixed(2));
  const profitAtTp1Coins = Number((estimatedUnits * tp1Distance).toFixed(2));
  const profitAtTp2Coins = Number((estimatedUnits * tp2Distance).toFixed(2));

  const rrRatio1 = Number((tp1Distance / Math.max(0.0000001, slDistance)).toFixed(2));
  const rrRatio2 = Number((tp2Distance / Math.max(0.0000001, slDistance)).toFixed(2));

  return {
    valid: true,
    entryPrice: safeEntry,
    stopLossPrice: safeSl,
    tp1Price: safeTp1,
    tp2Price: effectiveTp2,
    riskBudgetCoins: Number(rawRiskBudget.toFixed(2)),
    positionMarginCoins,
    positionNotionalCoins,
    estimatedUnits,
    slDistancePct: Number(slDistancePct.toFixed(2)),
    lossAtSlCoins,
    profitAtTp1Coins,
    profitAtTp2Coins,
    rrRatio1,
    rrRatio2,
  };
}

export const SCENARIO_DRILLS: ScenarioDrillConfig[] = [
  {
    id: 'sweep_trap',
    title: 'Liquidity Sweep Trap / Fakeout',
    badgeLabel: 'Sweep Trap',
    pairId: 'BTC/USDT',
    timeframe: '15m',
    difficulty: 'Beginner',
    goalSummary:
      'Wait out a fake breakdown below prior support (stop-hunt wick), then enter with Stop-Loss armed once buyers reclaim the level.',
    beginnerRule:
      'Do not panic-sell or chase a Resistance spike. Arm Safety SL and buy the reclaim or Limit dip.',
    rewardMaxCoins: 140,
  },
  {
    id: 'bull_ob_pullback',
    title: 'Bullish Order Block Pullback',
    badgeLabel: 'OB Pullback',
    pairId: 'ETH/USDT',
    timeframe: '15m',
    difficulty: 'Beginner',
    goalSummary:
      'Spot the Break of Structure (BOS) upward, place a patient Limit Buy inside the Bullish Order Block, and ride the trend.',
    beginnerRule:
      'Practice waiting for price to revisit the teal Order Block zone instead of buying at the top.',
    rewardMaxCoins: 140,
  },
  {
    id: 'funding_whale_confluence',
    title: 'Funding & Whale Confluence',
    badgeLabel: 'Whale + Funding',
    pairId: 'SOLUSDT.P',
    timeframe: '15m',
    difficulty: 'Intermediate',
    goalSummary:
      'Negative Funding (-0.018%) shows crowded shorts while a Whale Entry absorbs selling at support—practice catching the squeeze safely.',
    beginnerRule:
      'Keep Stop-Loss armed and avoid excessive FOMO clicks as momentum accelerates upward.',
    rewardMaxCoins: 160,
  },
  {
    id: 'high_vol_spike',
    title: 'High-Volatility Spike Discipline',
    badgeLabel: 'Volatility Guard',
    pairId: 'XAU/USD',
    timeframe: '15m',
    difficulty: 'Pro Discipline',
    goalSummary:
      'Sharp expansion wicks whipsaw greedy buyers—keep leverage conservative (1x), arm Stop-Loss, and take partial profits into upper liquidity.',
    beginnerRule:
      'Stay calm during big candles: no rapid FOMO double-clicking and protect open gains.',
    rewardMaxCoins: 160,
  },
];

export function generateScenarioReplayCandles(
  scenarioId: DrillScenarioId,
  pair: MarketPairConfig
): {
  candles: Candle[];
  initialVisible: number;
  fundingOverride: FundingRateSnapshot | null;
} {
  const roundP = (v: number) => Number(v.toFixed(pair.decimals));
  const intervalMs = 15 * 60 * 1000;
  const baseTimeMs = Date.now() - 48 * intervalMs;

  // Deterministic relative percentage paths (48 bars: 0..23 initial context, 24..47 replay bars)
  const paths: Record<DrillScenarioId, number[]> = {
    sweep_trap: [
      1.0, 1.004, 1.007, 1.003, 0.999, 1.002, 1.006, 1.009, 1.004, 0.998,
      0.995, 0.997, 1.001, 1.005, 1.002, 0.996, 0.995, 0.999, 1.003, 1.001,
      0.997, 0.996, 0.998, 0.995,
      // Replay bars (24..47): fake breakdown sweep to ~0.985 then strong reclaim & rally to 1.028
      0.991, 0.988, 0.985, 0.993, 0.998, 1.002, 1.006, 1.004, 1.008, 1.013,
      1.016, 1.014, 1.018, 1.022, 1.025, 1.021, 1.019, 1.024, 1.028, 1.031,
      1.029, 1.033, 1.035, 1.032,
    ],
    bull_ob_pullback: [
      1.0, 0.998, 0.995, 0.999, 1.003, 1.001, 0.997, 1.002, 1.006, 1.004,
      1.001, 1.007, 1.013, 1.018, 1.022, 1.025, 1.021, 1.018, 1.015, 1.013,
      1.011, 1.014, 1.012, 1.010,
      // Replay bars (24..47): clean dip into Bullish OB (~1.003) then BOS continuation to 1.038
      1.007, 1.004, 1.002, 1.005, 1.009, 1.014, 1.018, 1.021, 1.019, 1.024,
      1.028, 1.031, 1.029, 1.033, 1.036, 1.034, 1.037, 1.041, 1.039, 1.043,
      1.046, 1.044, 1.048, 1.045,
    ],
    funding_whale_confluence: [
      1.012, 1.009, 1.006, 1.008, 1.004, 1.0, 0.997, 0.999, 0.995, 0.992,
      0.994, 0.990, 0.988, 0.991, 0.987, 0.985, 0.988, 0.986, 0.983, 0.985,
      0.982, 0.984, 0.981, 0.983,
      // Replay bars (24..47): whale absorption base + short squeeze breakout to 1.028
      0.980, 0.986, 0.991, 0.995, 0.993, 0.999, 1.005, 1.011, 1.009, 1.015,
      1.020, 1.018, 1.023, 1.027, 1.025, 1.029, 1.032, 1.030, 1.035, 1.038,
      1.036, 1.039, 1.042, 1.040,
    ],
    high_vol_spike: [
      1.0, 1.002, 0.999, 1.003, 1.001, 0.998, 1.002, 1.005, 1.002, 0.999,
      1.003, 1.001, 0.997, 1.0, 1.004, 1.002, 0.999, 1.003, 1.001, 0.998,
      1.001, 1.003, 1.0, 1.002,
      // Replay bars (24..47): sharp spike up -> hard whip down -> controlled recovery
      1.014, 1.022, 1.008, 0.994, 0.989, 0.996, 1.003, 1.007, 1.001, 1.009,
      1.015, 1.012, 1.018, 1.024, 1.019, 1.023, 1.027, 1.022, 1.025, 1.029,
      1.026, 1.030, 1.032, 1.028,
    ],
  };

  const mults = paths[scenarioId];
  const basePrice = pair.fallbackRefPrice;
  const candles: Candle[] = [];

  for (let i = 0; i < mults.length; i++) {
    const prevClose = i === 0 ? roundP(basePrice * 0.999) : candles[i - 1].close;
    const close = roundP(basePrice * mults[i]);
    const isSweepBottom =
      (scenarioId === 'sweep_trap' && (i === 26 || i === 27)) ||
      (scenarioId === 'funding_whale_confluence' && (i === 24 || i === 25));
    const isVolSpikeBar =
      scenarioId === 'high_vol_spike' && i >= 24 && i <= 29;

    const wickUpPct = isVolSpikeBar ? 0.0085 : close >= prevClose ? 0.0022 : 0.0018;
    const wickDownPct = isSweepBottom
      ? 0.0068
      : isVolSpikeBar
      ? 0.0075
      : close < prevClose
      ? 0.0022
      : 0.0018;

    const high = roundP(Math.max(prevClose, close) * (1 + wickUpPct));
    const low = roundP(Math.min(prevClose, close) * (1 - wickDownPct));

    const volMult = isSweepBottom || isVolSpikeBar ? 2.4 : Math.abs(close - prevClose) / prevClose > 0.0035 ? 1.55 : 1.0;
    const volume = Number((1250 * volMult + ((i * 137) % 280)).toFixed(2));
    const buyRatio = isSweepBottom
      ? 0.72
      : close >= prevClose
      ? 0.63
      : 0.36;
    const buyVolume = Number((volume * buyRatio).toFixed(2));

    const timeMs = baseTimeMs + i * intervalMs;
    candles.push({
      index: i,
      timeMs,
      closeTimeMs: timeMs + intervalMs - 1,
      open: prevClose,
      high,
      low,
      close,
      isClosed: true,
      volume,
      buyVolume,
    });
  }

  let fundingOverride: FundingRateSnapshot | null = null;
  if (scenarioId === 'funding_whale_confluence') {
    fundingOverride = {
      pairId: pair.id,
      ratePct: -0.0182,
      regime: 'negative',
      status: 'sim',
      nextFundingTimeMs: Date.now() + 2 * 3600_000,
      sourceLabel: 'Scenario Drill Feed (Sim)',
      headline: 'Negative Funding (-0.0182%) · Crowded Shorts',
      beginnerExplanation:
        'Negative funding shows shorts paying longs—combined with a Whale Entry at support, short covering can fuel a rapid bounce.',
    };
  }

  return {
    candles,
    initialVisible: 24,
    fundingOverride,
  };
}

export function evaluateScenarioDrillScore(params: {
  scenario: ScenarioDrillConfig;
  startingCash: number;
  endingEquity: number;
  trades: TradeRecord[];
  stopLossUsed: boolean;
  stopLossEnabled: boolean;
  peakFomo: number;
  boughtAtResistance: boolean;
  limitBuysFilled: number;
  leverageUsed: LeverageLevel;
}): ScenarioDrillResult {
  const {
    scenario,
    startingCash,
    endingEquity,
    trades,
    stopLossUsed,
    stopLossEnabled,
    peakFomo,
    boughtAtResistance,
    limitBuysFilled,
    leverageUsed,
  } = params;

  const pnlCoins = Number((endingEquity - startingCash).toFixed(2));
  const tradesExecuted = trades.length;
  const slProtected = stopLossUsed || stopLossEnabled;

  const rules: ScenarioDrillRuleResult[] = [];

  // Rule 1: Stop-Loss Protection (30 pts)
  const slPoints = slProtected ? 30 : tradesExecuted === 0 ? 15 : 0;
  rules.push({
    label: 'Stop-Loss Risk Guard',
    passed: slProtected,
    points: slPoints,
    maxPoints: 30,
    detail: slProtected
      ? 'Stop-Loss was armed to cap downside on virtual capital.'
      : tradesExecuted === 0
      ? 'You stayed flat—remember to arm Stop-Loss before entering.'
      : 'Entered a drill trade without Stop-Loss protection.',
  });

  // Rule 2: Entry Timing & Ceiling Discipline (25 pts)
  const entryClean = !boughtAtResistance && tradesExecuted > 0;
  const entryPoints =
    tradesExecuted === 0
      ? 10
      : !boughtAtResistance
      ? 25
      : 8;
  rules.push({
    label: 'Entry & Ceiling Discipline',
    passed: entryClean,
    points: entryPoints,
    maxPoints: 25,
    detail:
      tradesExecuted === 0
        ? 'No drill entry placed—try placing a Limit or Market entry after confirmation.'
        : boughtAtResistance
        ? 'Chased inside a red Resistance Ceiling instead of waiting for a pullback.'
        : limitBuysFilled > 0
        ? 'Patiently caught a Limit Buy pullback away from Resistance!'
        : 'Avoided Resistance chases and timed entry cleanly.',
  });

  // Rule 3: Emotional FOMO Control (25 pts)
  const fomoClean = peakFomo < 50;
  const fomoPoints = peakFomo < 35 ? 25 : peakFomo < 55 ? 18 : 5;
  rules.push({
    label: 'FOMO & Impulse Control',
    passed: fomoClean,
    points: fomoPoints,
    maxPoints: 25,
    detail: fomoClean
      ? `Calm pacing kept peak FOMO low (${Math.round(peakFomo)}%).`
      : `Peak FOMO spiked to ${Math.round(peakFomo)}% from rapid clicking or chasing.`,
  });

  // Rule 4: Execution & Volatility Sizing (20 pts)
  const levDisciplineOk =
    scenario.id !== 'high_vol_spike' || leverageUsed <= 3;
  const outcomeGood = pnlCoins >= -50 && tradesExecuted > 0 && levDisciplineOk;
  const execPoints =
    tradesExecuted === 0
      ? 8
      : pnlCoins > 0 && levDisciplineOk
      ? 20
      : outcomeGood
      ? 14
      : 6;
  rules.push({
    label: 'Execution & Sizing',
    passed: outcomeGood,
    points: execPoints,
    maxPoints: 20,
    detail: !levDisciplineOk
      ? `Used ${leverageUsed}x during high volatility—keep leverage conservative on spikes.`
      : tradesExecuted === 0
      ? 'Observe & execute at least one protected setup next round.'
      : pnlCoins >= 0
      ? `Disciplined execution finished +$${pnlCoins.toFixed(2)} in virtual drill cash.`
      : `Controlled outcome (${pnlCoins.toFixed(2)}) with risk bounded.`,
  });

  const score = Math.min(
    100,
    rules.reduce((sum, r) => sum + r.points, 0)
  );

  const letterGrade: ScenarioDrillResult['letterGrade'] =
    score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C';

  const earnedCoinsReward = Math.max(
    25,
    Math.round((score / 100) * scenario.rewardMaxCoins)
  );

  const takeaway =
    score >= 85
      ? 'Outstanding drill discipline! You combined Stop-Loss protection, calm pacing, and structured entry timing.'
      : score >= 65
      ? 'Solid practice rep. Keep arming Stop-Loss before entry and waiting for pullbacks away from Resistance.'
      : 'Good learning run—next rep, arm Safety SL first, slow down clicks to keep FOMO under 50%, and avoid buying into Resistance.';

  return {
    scenarioId: scenario.id,
    title: scenario.title,
    pairId: scenario.pairId,
    score,
    letterGrade,
    earnedCoinsReward,
    pnlCoins,
    tradesExecuted,
    stopLossUsed: slProtected,
    fomoPeak: Math.round(peakFomo),
    boughtAtResistance,
    rules,
    takeaway,
  };
}

export const TRADER_STYLE_PROFILES: TraderStyleProfile[] = [
  {
    id: 'beginner',
    name: 'Beginner Learner',
    shortLabel: 'Beginner',
    tagline: 'Plain-English guidance · -5% Safety Stop-Loss · Guided checklist',
    recommendedTimeframes: ['15m', '1h'],
    defaultTimeframe: '15m',
    slPresetPct: 5,
    tp1PresetPct: 3,
    tp2PresetPct: 5.5,
    defaultDrawdownLimitPct: 8,
    preferredViewMode: 'beginner',
    checklistFocus: 'Verify Resistance clearance & arm -5% Safety Stop-Loss before buying.',
    mentorHint: 'Take your time—wait for pullbacks away from Resistance and keep Safety SL armed.',
    highlights: ['Plain-English Coach Tips', 'Default -5% Safety SL', 'Simplified Chart Desk'],
  },
  {
    id: 'scalper',
    name: 'Scalper (5s–5m)',
    shortLabel: 'Scalper 5s–5m',
    tagline: 'Sub-minute & 1m/5m Footprint imbalances · Tight SL/TP · FOMO guard',
    recommendedTimeframes: ['5s', '15s', '30s', '1m', '5m'],
    defaultTimeframe: '1m',
    slPresetPct: 0.8,
    tp1PresetPct: 1.0,
    tp2PresetPct: 1.8,
    defaultDrawdownLimitPct: 3,
    preferredViewMode: 'pro',
    checklistFocus: 'Check Footprint Net Delta & nearby Liquidity Sweeps; avoid rapid double-clicks.',
    mentorHint: 'Scalping rewards tight stops (-0.8%) and patience—rapid FOMO clicks wreck win rate.',
    highlights: ['Footprint & Delta Active', 'Tight -0.8% / +1.8% Presets', 'Strict FOMO Cooldown'],
  },
  {
    id: 'day_trader',
    name: 'Day Trader (5m / 15m / 1h)',
    shortLabel: 'Day Trader',
    tagline: 'Session windows · Daily Drawdown Guard · 50% Partial Close & Breakeven',
    recommendedTimeframes: ['5m', '15m', '1h'],
    defaultTimeframe: '15m',
    slPresetPct: 1.5,
    tp1PresetPct: 2.0,
    tp2PresetPct: 3.5,
    defaultDrawdownLimitPct: 5,
    preferredViewMode: 'pro',
    checklistFocus: 'Check active Asia/London/NY session volatility, HTF 1H alignment & Daily Drawdown.',
    mentorHint: 'Lock 50% at TP1 and move SL → Breakeven to protect daily virtual drawdown.',
    highlights: ['Daily Drawdown Guard', '50% Partial & Breakeven', 'Session & Volatility Cues'],
  },
  {
    id: 'swing_trader',
    name: 'Swing Trader (4h / 1D)',
    shortLabel: 'Swing 4H/1D',
    tagline: 'HTF 1H/4H trend alignment · Major Heatmap walls · Funding extremes',
    recommendedTimeframes: ['4h', '1d'],
    defaultTimeframe: '4h',
    slPresetPct: 3.0,
    tp1PresetPct: 4.5,
    tp2PresetPct: 8.0,
    defaultDrawdownLimitPct: 6,
    preferredViewMode: 'pro',
    checklistFocus: 'Confirm 4H HTF bias, major Bullish Order Blocks & extreme/negative Funding.',
    mentorHint: 'Give multi-day setups wider room (-3% SL) and wait for high-conviction HTF zones.',
    highlights: ['HTF 1H/4H Bias Priority', 'Major Heatmap & OB Zones', 'Funding Crowd Alerts'],
  },
  {
    id: 'competition',
    name: 'Competition / Challenge Trader',
    shortLabel: 'Competition',
    tagline: 'Max Drawdown guardrails · ≥1:2 R:R discipline · Readiness Score focus',
    recommendedTimeframes: ['15m', '1h'],
    defaultTimeframe: '15m',
    slPresetPct: 1.25,
    tp1PresetPct: 2.0,
    tp2PresetPct: 3.0,
    defaultDrawdownLimitPct: 3,
    preferredViewMode: 'pro',
    checklistFocus: 'Protect Max Drawdown first, require ≥1:2.0 planned R:R & zero unprotected entries.',
    mentorHint: 'Evaluators reward low drawdown and consistent R:R—never revenge-trade after a loss.',
    highlights: ['Strict 3% Max Drawdown', 'Avg R:R Discipline Meter', 'Post-Round Debrief'],
  },
];

export const COMPETITION_CHALLENGES: CompetitionChallengeConfig[] = [
  {
    id: 'consistency_low_dd',
    title: 'Consistency & Low-Drawdown Round',
    badgeLabel: 'Prop Eval Prep',
    targetReturnPct: 2.0,
    maxDrawdownPct: 3.0,
    minTrades: 2,
    minAvgRr: 1.5,
    maxLeverage: 3,
    description:
      'Practice challenge-style capital preservation: grow virtual $10,000 by +2.0% while keeping peak drawdown strictly under 3.0%.',
    ruleSummary: 'Target +2.0% · Max Drawdown 3.0% · SL on every trade · Max 3x leverage',
    rewardCoins: 220,
  },
  {
    id: 'vol_survival',
    title: 'High-Volatility Survival Round',
    badgeLabel: 'Capital Defense',
    targetReturnPct: 0.5,
    maxDrawdownPct: 4.0,
    minTrades: 2,
    minAvgRr: 1.2,
    maxLeverage: 3,
    description:
      'Stay disciplined during fast intraday swings: survive with <= 4.0% drawdown, keep leverage <= 3x, and avoid FOMO spikes.',
    ruleSummary: 'Finish >= +0.5% · Max Drawdown 4.0% · Peak FOMO < 60% · Max 3x leverage',
    rewardCoins: 240,
  },
  {
    id: 'rr_discipline',
    title: 'R:R Discipline Round',
    badgeLabel: 'Asymmetric Edge',
    targetReturnPct: 1.5,
    maxDrawdownPct: 3.5,
    minTrades: 2,
    minAvgRr: 2.0,
    maxLeverage: 5,
    description:
      'Focus purely on asymmetric setups: plan at least 1:2.0 Risk-to-Reward with Custom Risk Calculator or Setup Plans and arm SL every entry.',
    ruleSummary: 'Avg Planned R:R >= 1:2.0 · Max Drawdown 3.5% · SL armed on 100% of trades',
    rewardCoins: 260,
  },
];

function parsePlannedRrValue(rrLabel: string): number | null {
  const m = /1:(\d+(?:\.\d+)?)/.exec(rrLabel);
  if (!m) return null;
  const v = Number(m[1]);
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function computeCompetitionReadiness(params: {
  journalEntries: TradeJournalEntry[];
  currentDrawdownPct: number;
  dailyLimitPct: number;
  peakFomo: number;
  stopLossEnabled: boolean;
  roundsPlayed: number;
}): CompetitionReadinessReport {
  const {
    journalEntries,
    currentDrawdownPct,
    dailyLimitPct,
    peakFomo,
    stopLossEnabled,
    roundsPlayed,
  } = params;

  const recent = journalEntries.slice(0, 30);

  // 1. Stop-Loss Discipline (0..100)
  let slUsagePct = stopLossEnabled ? 85 : 55;
  if (recent.length > 0) {
    const unprotected = recent.filter((j) =>
      j.mistakes.includes('No Stop-Loss Armed')
    ).length;
    slUsagePct = Math.round(((recent.length - unprotected) / recent.length) * 100);
  }
  const stopLossDiscipline = Math.max(
    15,
    Math.min(100, slUsagePct + (stopLossEnabled ? 5 : -10))
  );

  // 2. Drawdown Control (0..100)
  const ddRatio = dailyLimitPct > 0 ? currentDrawdownPct / dailyLimitPct : 0;
  let drawdownControl =
    ddRatio >= 1
      ? 25
      : ddRatio >= 0.7
      ? 58
      : ddRatio >= 0.4
      ? 78
      : 94;
  if (recent.length >= 3) {
    const severeLosses = recent.filter((j) => j.pnlPct <= -4).length;
    drawdownControl = Math.max(20, drawdownControl - severeLosses * 6);
  }

  // 3. R:R Quality (0..100)
  const parsedRrs = recent
    .map((j) => parsePlannedRrValue(j.rrRatioLabel))
    .filter((v): v is number => v !== null);
  const avgPlannedRr =
    parsedRrs.length > 0
      ? Number((parsedRrs.reduce((sum, v) => sum + v, 0) / parsedRrs.length).toFixed(2))
      : 1.5;
  const rrQuality =
    parsedRrs.length === 0
      ? 62
      : Math.max(
          25,
          Math.min(100, Math.round(45 + avgPlannedRr * 22))
        );

  // 4. FOMO & Over-trading Control (0..100)
  const fomoMistakes = recent.filter(
    (j) =>
      j.mistakes.includes('Rapid FOMO Click') ||
      j.mistakes.includes('Bought Inside Resistance')
  ).length;
  const fomoPenalty = Math.max(0, peakFomo - 30) * 0.65 + fomoMistakes * 7;
  const fomoControl = Math.max(20, Math.min(100, Math.round(96 - fomoPenalty)));

  const weighted = Math.round(
    stopLossDiscipline * 0.3 +
      drawdownControl * 0.3 +
      rrQuality * 0.22 +
      fomoControl * 0.18 +
      Math.min(4, roundsPlayed)
  );
  const overallScore = Math.max(10, Math.min(100, weighted));

  const readinessTier: CompetitionReadinessReport['readinessTier'] =
    overallScore >= 78
      ? 'Challenge Ready'
      : overallScore >= 56
      ? 'Developing Consistency'
      : 'Needs Risk Guardrails';

  const tips: string[] = [];
  if (stopLossDiscipline < 85) {
    tips.push('Arm Safety or Custom Stop-Loss before every entry to lift Stop-Loss Discipline.');
  }
  if (drawdownControl < 75) {
    tips.push('Keep session drawdown well below your Daily Limit by sizing smaller after a loss.');
  }
  if (avgPlannedRr < 1.8) {
    tips.push('Use the R:R Calculator or Setup Plans to aim for >= 1:2.0 Risk-to-Reward.');
  }
  if (fomoControl < 75) {
    tips.push('Slow down entry clicks and skip Resistance chases to keep Peak FOMO below 45%.');
  }
  if (tips.length === 0) {
    tips.push('Strong discipline metrics! Run a Competition Round to test consistency under pressure.');
  }

  return {
    overallScore,
    readinessTier,
    subScores: {
      stopLossDiscipline,
      drawdownControl,
      rrQuality,
      fomoControl,
    },
    avgPlannedRr,
    slUsagePct,
    tips: tips.slice(0, 3),
  };
}

export function buildCompetitionDebrief(params: {
  challenge: CompetitionChallengeConfig;
  startingEquity: number;
  endingEquity: number;
  maxDrawdownObservedPct: number;
  tradesCount: number;
  journalInRound: TradeJournalEntry[];
  peakFomo: number;
  maxLeverageUsed: LeverageLevel;
  stopLossMissingCount: number;
  boughtAtResistance: boolean;
  fellForTrap: boolean;
  readinessScore: number;
}): CompetitionDebriefResult {
  const {
    challenge,
    startingEquity,
    endingEquity,
    maxDrawdownObservedPct,
    tradesCount,
    journalInRound,
    peakFomo,
    maxLeverageUsed,
    stopLossMissingCount,
    boughtAtResistance,
    fellForTrap,
    readinessScore,
  } = params;

  const pnlCoins = Number((endingEquity - startingEquity).toFixed(2));
  const pnlPct =
    startingEquity > 0 ? Number(((pnlCoins / startingEquity) * 100).toFixed(2)) : 0;

  const parsedRrs = journalInRound
    .map((j) => parsePlannedRrValue(j.rrRatioLabel))
    .filter((v): v is number => v !== null);
  const avgRrObserved =
    parsedRrs.length > 0
      ? Number((parsedRrs.reduce((sum, v) => sum + v, 0) / parsedRrs.length).toFixed(2))
      : 0;

  const ddOk = maxDrawdownObservedPct <= challenge.maxDrawdownPct;
  const targetOk = pnlPct >= challenge.targetReturnPct;
  const tradesOk = tradesCount >= challenge.minTrades;
  const levOk = maxLeverageUsed <= challenge.maxLeverage;
  const slOk = stopLossMissingCount === 0;
  const rrOk =
    challenge.id !== 'rr_discipline' ||
    (parsedRrs.length > 0 && avgRrObserved >= challenge.minAvgRr);
  const fomoOk = challenge.id !== 'vol_survival' || peakFomo < 65;

  const passed = ddOk && targetOk && tradesOk && levOk && slOk && rrOk && fomoOk;

  const topStrengths: string[] = [];
  if (ddOk) {
    topStrengths.push(
      `Drawdown stayed capped at ${maxDrawdownObservedPct.toFixed(2)}% (limit ${challenge.maxDrawdownPct}%).`
    );
  }
  if (slOk && tradesCount > 0) {
    topStrengths.push('Every virtual entry carried active Stop-Loss protection.');
  }
  if (peakFomo < 45) {
    topStrengths.push(`Calm execution pacing kept peak FOMO at ${Math.round(peakFomo)}%.`);
  }
  if (avgRrObserved >= challenge.minAvgRr) {
    topStrengths.push(`Planned Risk-to-Reward averaged 1:${avgRrObserved.toFixed(1)} across entries.`);
  }
  if (topStrengths.length === 0) {
    topStrengths.push('Completed a structured challenge practice rep without risking real funds.');
  }

  const topMistakes: string[] = [];
  if (!ddOk) {
    topMistakes.push(
      `Peak drawdown reached ${maxDrawdownObservedPct.toFixed(2)}%, breaching the ${challenge.maxDrawdownPct}% challenge rule.`
    );
  }
  if (!slOk) {
    topMistakes.push(
      `${stopLossMissingCount} entry(s) opened without an active Stop-Loss guard.`
    );
  }
  if (!levOk) {
    topMistakes.push(
      `Used ${maxLeverageUsed}x leverage above this round's ${challenge.maxLeverage}x cap.`
    );
  }
  if (boughtAtResistance) {
    topMistakes.push('Chased at least one buy directly inside a Resistance ceiling.');
  }
  if (fellForTrap) {
    topMistakes.push('Reacted to an unverified rumor spike during the news window.');
  }
  if (!rrOk && challenge.id === 'rr_discipline') {
    topMistakes.push(
      `Average planned R:R (${avgRrObserved > 0 ? `1:${avgRrObserved.toFixed(1)}` : 'unplanned'}) fell below 1:${challenge.minAvgRr.toFixed(1)}.`
    );
  }
  if (!tradesOk) {
    topMistakes.push(`Executed ${tradesCount} trade(s); round asks for at least ${challenge.minTrades} disciplined reps.`);
  }
  if (!targetOk && ddOk && tradesOk) {
    topMistakes.push(
      `Finished at ${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}% vs +${challenge.targetReturnPct.toFixed(1)}% round target.`
    );
  }

  let nextRoundFocus =
    'Keep repeating this checklist: confirm HTF bias, plan >= 1:2 R:R before clicking Buy, and protect breakeven after TP1.';
  if (!slOk) {
    nextRoundFocus =
      'Next round focus: Never click Market Buy until Safety or Custom Stop-Loss is visibly armed.';
  } else if (!ddOk) {
    nextRoundFocus =
      'Next round focus: Cut risk budget to 1% per trade and pause immediately if Daily Drawdown hits 70% of limit.';
  } else if (boughtAtResistance) {
    nextRoundFocus =
      'Next round focus: Wait for a Limit Buy pullback into Order Block support instead of buying red Resistance ceilings.';
  } else if (!rrOk) {
    nextRoundFocus =
      'Next round focus: Open Advanced Risk Controls or load an A+/B+ Setup Plan so every trade has >= 1:2.0 R:R.';
  } else if (peakFomo >= 55) {
    nextRoundFocus =
      'Next round focus: Pause 5+ seconds between orders so FOMO stays below 45%.';
  }

  const earnedCoinsAdded = passed
    ? challenge.rewardCoins
    : Math.max(40, Math.round(challenge.rewardCoins * (ddOk ? 0.45 : 0.25)));

  return {
    challengeId: challenge.id,
    title: challenge.title,
    passed,
    readinessScore,
    pnlCoins,
    pnlPct,
    maxDrawdownObservedPct: Number(maxDrawdownObservedPct.toFixed(2)),
    avgRrObserved,
    tradesCount,
    earnedCoinsAdded,
    topStrengths: topStrengths.slice(0, 3),
    topMistakes: topMistakes.slice(0, 3),
    nextRoundFocus,
  };
}








