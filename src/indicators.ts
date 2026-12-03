import { Candle, ChartIndicator, IndicatorType } from './types';

export interface IndicatorCatalogEntry {
  type: IndicatorType;
  label: string;
  shortName: string;
  placement: 'overlay' | 'pane';
  description: string;
  defaultColor: string;
  secondaryColor?: string;
}

export const INDICATOR_CATALOG: IndicatorCatalogEntry[] = [
  {
    type: 'ema',
    label: 'Exponential Moving Average (EMA)',
    shortName: 'EMA',
    placement: 'overlay',
    description: 'Weighted trend-following moving average reacting faster to recent price ticks.',
    defaultColor: '#38bdf8',
  },
  {
    type: 'sma',
    label: 'Simple Moving Average (SMA)',
    shortName: 'SMA',
    placement: 'overlay',
    description: 'Smooth arithmetic average across the selected candle lookback.',
    defaultColor: '#f59e0b',
  },
  {
    type: 'bollinger',
    label: 'Bollinger Bands (BB)',
    shortName: 'BB',
    placement: 'overlay',
    description: 'Volatility envelope built from an SMA centerline and standard deviation bands.',
    defaultColor: '#a78bfa',
    secondaryColor: '#6366f1',
  },
  {
    type: 'vwap',
    label: 'Volume Weighted Average Price (VWAP)',
    shortName: 'VWAP',
    placement: 'overlay',
    description: 'Session fair-value benchmark weighted by cumulative candle volume.',
    defaultColor: '#2dd4bf',
  },
  {
    type: 'supertrend',
    label: 'Supertrend',
    shortName: 'Supertrend',
    placement: 'overlay',
    description: 'ATR-based trailing trend regime overlay flipping green/red on structure shifts.',
    defaultColor: '#10b981',
    secondaryColor: '#f43f5e',
  },
  {
    type: 'rsi',
    label: 'Relative Strength Index (RSI)',
    shortName: 'RSI',
    placement: 'pane',
    description: 'Momentum oscillator (0–100) highlighting overbought (>70) and oversold (<30) conditions.',
    defaultColor: '#c084fc',
  },
  {
    type: 'macd',
    label: 'MACD (12, 26, 9)',
    shortName: 'MACD',
    placement: 'pane',
    description: 'Trend momentum convergence/divergence lines with histogram.',
    defaultColor: '#38bdf8',
    secondaryColor: '#fb923c',
  },
  {
    type: 'volume',
    label: 'Volume Histogram',
    shortName: 'Vol',
    placement: 'pane',
    description: 'Lower candle volume bars colored by bar direction with optional average line.',
    defaultColor: '#34d399',
    secondaryColor: '#f43f5e',
  },
];

export const INDICATOR_COLOR_PALETTE = [
  '#38bdf8',
  '#f59e0b',
  '#2dd4bf',
  '#a78bfa',
  '#ec4899',
  '#10b981',
  '#fb7185',
  '#facc15',
  '#60a5fa',
  '#e879f9',
];

export function createChartIndicator(
  type: IndicatorType,
  existingCount = 0,
  overrides?: Partial<ChartIndicator>
): ChartIndicator {
  const entry = INDICATOR_CATALOG.find((e) => e.type === type) ?? INDICATOR_CATALOG[0];
  const colorCycle =
    INDICATOR_COLOR_PALETTE[existingCount % INDICATOR_COLOR_PALETTE.length] ?? entry.defaultColor;
  const id = `ind-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  switch (type) {
    case 'ema':
      return {
        id,
        type,
        visible: true,
        color: existingCount === 0 ? entry.defaultColor : colorCycle,
        period: existingCount === 0 ? 20 : existingCount === 1 ? 50 : existingCount === 2 ? 200 : 9,
        ...overrides,
      };
    case 'sma':
      return {
        id,
        type,
        visible: true,
        color: existingCount === 0 ? entry.defaultColor : colorCycle,
        period: existingCount === 0 ? 50 : existingCount === 1 ? 200 : 20,
        ...overrides,
      };
    case 'bollinger':
      return {
        id,
        type,
        visible: true,
        color: entry.defaultColor,
        secondaryColor: entry.secondaryColor,
        period: 20,
        stdDev: 2,
        ...overrides,
      };
    case 'vwap':
      return {
        id,
        type,
        visible: true,
        color: entry.defaultColor,
        ...overrides,
      };
    case 'supertrend':
      return {
        id,
        type,
        visible: true,
        color: entry.defaultColor,
        secondaryColor: entry.secondaryColor,
        period: 10,
        multiplier: 3,
        ...overrides,
      };
    case 'rsi':
      return {
        id,
        type,
        visible: true,
        color: entry.defaultColor,
        period: 14,
        ...overrides,
      };
    case 'macd':
      return {
        id,
        type,
        visible: true,
        color: entry.defaultColor,
        secondaryColor: entry.secondaryColor,
        fastPeriod: 12,
        slowPeriod: 26,
        signalPeriod: 9,
        ...overrides,
      };
    case 'volume':
      return {
        id,
        type,
        visible: true,
        color: entry.defaultColor,
        secondaryColor: entry.secondaryColor,
        period: 20,
        ...overrides,
      };
  }
}

export function formatIndicatorLabel(ind: ChartIndicator): string {
  switch (ind.type) {
    case 'ema':
      return `EMA (${ind.period ?? 20})`;
    case 'sma':
      return `SMA (${ind.period ?? 50})`;
    case 'bollinger':
      return `BB (${ind.period ?? 20}, ${(ind.stdDev ?? 2).toFixed(1)})`;
    case 'vwap':
      return 'VWAP';
    case 'supertrend':
      return `Supertrend (${ind.period ?? 10}, ${(ind.multiplier ?? 3).toFixed(1)})`;
    case 'rsi':
      return `RSI (${ind.period ?? 14})`;
    case 'macd':
      return `MACD (${ind.fastPeriod ?? 12},${ind.slowPeriod ?? 26},${ind.signalPeriod ?? 9})`;
    case 'volume':
      return `Volume (${ind.period ?? 20})`;
  }
}

export function isOverlayIndicator(type: IndicatorType): boolean {
  return (
    type === 'ema' ||
    type === 'sma' ||
    type === 'bollinger' ||
    type === 'vwap' ||
    type === 'supertrend'
  );
}

export function computeSMAValues(values: number[], period: number): Array<number | null> {
  const p = Math.max(1, Math.round(period));
  const out: Array<number | null> = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= p) {
      sum -= values[i - p];
    }
    if (i >= p - 1) {
      out[i] = sum / p;
    }
  }
  return out;
}

export function computeEMAValues(values: number[], period: number): Array<number | null> {
  const p = Math.max(1, Math.round(period));
  const out: Array<number | null> = new Array(values.length).fill(null);
  if (values.length < p) return out;
  const k = 2 / (p + 1);
  let seedSum = 0;
  for (let i = 0; i < p; i++) {
    seedSum += values[i];
  }
  let ema = seedSum / p;
  out[p - 1] = ema;
  for (let i = p; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function computeBollingerBands(
  candles: Candle[],
  period = 20,
  stdDevMult = 2
): {
  upper: Array<number | null>;
  middle: Array<number | null>;
  lower: Array<number | null>;
} {
  const p = Math.max(2, Math.round(period));
  const closes = candles.map((c) => c.close);
  const middle = computeSMAValues(closes, p);
  const upper: Array<number | null> = new Array(candles.length).fill(null);
  const lower: Array<number | null> = new Array(candles.length).fill(null);

  for (let i = p - 1; i < closes.length; i++) {
    const mean = middle[i];
    if (mean === null) continue;
    let sqSum = 0;
    for (let j = i - p + 1; j <= i; j++) {
      const diff = closes[j] - mean;
      sqSum += diff * diff;
    }
    const sd = Math.sqrt(sqSum / p);
    upper[i] = mean + stdDevMult * sd;
    lower[i] = mean - stdDevMult * sd;
  }

  return { upper, middle, lower };
}

export function computeVWAP(candles: Candle[]): Array<number | null> {
  const out: Array<number | null> = new Array(candles.length).fill(null);
  if (candles.length === 0) return out;

  let cumPV = 0;
  let cumVol = 0;
  let currentDayKey = '';

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const d = new Date(c.timeMs);
    const dayKey = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
    if (dayKey !== currentDayKey) {
      currentDayKey = dayKey;
      cumPV = 0;
      cumVol = 0;
    }
    const typical = (c.high + c.low + c.close) / 3;
    const vol =
      typeof c.volume === 'number' && c.volume > 0
        ? c.volume
        : Math.max(1, ((c.high - c.low) / Math.max(0.0001, c.close)) * 10000);
    cumPV += typical * vol;
    cumVol += vol;
    out[i] = cumVol > 0 ? cumPV / cumVol : typical;
  }
  return out;
}

export interface SupertrendPoint {
  value: number;
  trend: 'up' | 'down';
}

export function computeSupertrend(
  candles: Candle[],
  period = 10,
  multiplier = 3
): Array<SupertrendPoint | null> {
  const p = Math.max(2, Math.round(period));
  const out: Array<SupertrendPoint | null> = new Array(candles.length).fill(null);
  if (candles.length <= p) return out;

  const tr: number[] = new Array(candles.length).fill(0);
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    if (i === 0) {
      tr[i] = c.high - c.low;
    } else {
      const prevClose = candles[i - 1].close;
      tr[i] = Math.max(
        c.high - c.low,
        Math.abs(c.high - prevClose),
        Math.abs(c.low - prevClose)
      );
    }
  }

  const atr: Array<number | null> = new Array(candles.length).fill(null);
  let trSum = 0;
  for (let i = 0; i < p; i++) trSum += tr[i];
  let curAtr = trSum / p;
  atr[p - 1] = curAtr;
  for (let i = p; i < candles.length; i++) {
    curAtr = (curAtr * (p - 1) + tr[i]) / p;
    atr[i] = curAtr;
  }

  let finalUpper = 0;
  let finalLower = 0;
  let trend: 'up' | 'down' = 'up';

  for (let i = p - 1; i < candles.length; i++) {
    const curAtrVal = atr[i];
    if (curAtrVal === null) continue;
    const c = candles[i];
    const hl2 = (c.high + c.low) / 2;
    const basicUpper = hl2 + multiplier * curAtrVal;
    const basicLower = hl2 - multiplier * curAtrVal;

    if (i === p - 1) {
      finalUpper = basicUpper;
      finalLower = basicLower;
      trend = c.close >= hl2 ? 'up' : 'down';
    } else {
      const prevClose = candles[i - 1].close;
      finalUpper =
        basicUpper < finalUpper || prevClose > finalUpper ? basicUpper : finalUpper;
      finalLower =
        basicLower > finalLower || prevClose < finalLower ? basicLower : finalLower;

      if (trend === 'up' && c.close < finalLower) {
        trend = 'down';
      } else if (trend === 'down' && c.close > finalUpper) {
        trend = 'up';
      }
    }

    out[i] = {
      value: trend === 'up' ? finalLower : finalUpper,
      trend,
    };
  }

  return out;
}

export function computeRSI(candles: Candle[], period = 14): Array<number | null> {
  const p = Math.max(2, Math.round(period));
  const out: Array<number | null> = new Array(candles.length).fill(null);
  if (candles.length <= p) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= p; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gainSum += diff;
    else lossSum -= diff;
  }

  let avgGain = gainSum / p;
  let avgLoss = lossSum / p;
  out[p] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = p + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (p - 1) + gain) / p;
    avgLoss = (avgLoss * (p - 1) + loss) / p;
    if (avgLoss === 0) {
      out[i] = 100;
    } else {
      const rs = avgGain / avgLoss;
      out[i] = 100 - 100 / (1 + rs);
    }
  }

  return out;
}

export function computeMACD(
  candles: Candle[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): {
  macd: Array<number | null>;
  signal: Array<number | null>;
  histogram: Array<number | null>;
} {
  const fast = Math.max(2, Math.round(fastPeriod));
  const slow = Math.max(fast + 1, Math.round(slowPeriod));
  const sig = Math.max(2, Math.round(signalPeriod));

  const closes = candles.map((c) => c.close);
  const emaFast = computeEMAValues(closes, fast);
  const emaSlow = computeEMAValues(closes, slow);

  const macd: Array<number | null> = new Array(candles.length).fill(null);
  const validMacdVals: number[] = [];
  const validIndices: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    const f = emaFast[i];
    const s = emaSlow[i];
    if (f !== null && s !== null) {
      const val = f - s;
      macd[i] = val;
      validMacdVals.push(val);
      validIndices.push(i);
    }
  }

  const sigEma = computeEMAValues(validMacdVals, sig);
  const signal: Array<number | null> = new Array(candles.length).fill(null);
  const histogram: Array<number | null> = new Array(candles.length).fill(null);

  for (let k = 0; k < validIndices.length; k++) {
    const origIdx = validIndices[k];
    const sVal = sigEma[k];
    const mVal = macd[origIdx];
    if (sVal !== null && mVal !== null) {
      signal[origIdx] = sVal;
      histogram[origIdx] = mVal - sVal;
    }
  }

  return { macd, signal, histogram };
}
