import {
  Candle,
  DataFreshnessMode,
  FeedStatus,
  FundingRateRegime,
  FundingRateSnapshot,
  MarketNewsItem,
  MarketPairConfig,
  PairId,
  Timeframe,
  WatchlistTicker,
} from './types';

export function formatFreshnessLabel(mode: DataFreshnessMode): string {
  if (mode === 'live_stream') return 'Live Stream';
  if (mode === 'snapshot_poll') return 'Snapshot / Delayed';
  return 'Simulated';
}

export function formatAgeCompact(timestampMs: number, nowMs: number = Date.now()): string {
  if (!timestampMs || timestampMs <= 0) return 'Pending';
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 3) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

export const MARKET_PAIRS: Record<PairId, MarketPairConfig> = {
  // Crypto Spot (9)
  'BTC/USDT': {
    id: 'BTC/USDT',
    shortName: 'BTC/USDT',
    label: 'Bitcoin / Tether USD',
    category: 'crypto',
    decimals: 2,
    priceStep: 100,
    binanceSymbol: 'BTCUSDT',
    tvSymbol: 'BINANCE:BTCUSDT',
    fallbackRefPrice: 94200.0,
  },
  'ETH/USDT': {
    id: 'ETH/USDT',
    shortName: 'ETH/USDT',
    label: 'Ethereum / Tether USD',
    category: 'crypto',
    decimals: 2,
    priceStep: 10,
    binanceSymbol: 'ETHUSDT',
    tvSymbol: 'BINANCE:ETHUSDT',
    fallbackRefPrice: 3280.0,
  },
  'SOL/USDT': {
    id: 'SOL/USDT',
    shortName: 'SOL/USDT',
    label: 'Solana / Tether USD',
    category: 'crypto',
    decimals: 2,
    priceStep: 1,
    binanceSymbol: 'SOLUSDT',
    tvSymbol: 'BINANCE:SOLUSDT',
    fallbackRefPrice: 215.0,
  },
  'BNB/USDT': {
    id: 'BNB/USDT',
    shortName: 'BNB/USDT',
    label: 'BNB / Tether USD',
    category: 'crypto',
    decimals: 2,
    priceStep: 2,
    binanceSymbol: 'BNBUSDT',
    tvSymbol: 'BINANCE:BNBUSDT',
    fallbackRefPrice: 640.0,
  },
  'XRP/USDT': {
    id: 'XRP/USDT',
    shortName: 'XRP/USDT',
    label: 'Ripple / Tether USD',
    category: 'crypto',
    decimals: 4,
    priceStep: 0.01,
    binanceSymbol: 'XRPUSDT',
    tvSymbol: 'BINANCE:XRPUSDT',
    fallbackRefPrice: 1.48,
  },
  'DOGE/USDT': {
    id: 'DOGE/USDT',
    shortName: 'DOGE/USDT',
    label: 'Dogecoin / Tether USD',
    category: 'crypto',
    decimals: 5,
    priceStep: 0.002,
    binanceSymbol: 'DOGEUSDT',
    tvSymbol: 'BINANCE:DOGEUSDT',
    fallbackRefPrice: 0.412,
  },
  'ADA/USDT': {
    id: 'ADA/USDT',
    shortName: 'ADA/USDT',
    label: 'Cardano / Tether USD',
    category: 'crypto',
    decimals: 4,
    priceStep: 0.01,
    binanceSymbol: 'ADAUSDT',
    tvSymbol: 'BINANCE:ADAUSDT',
    fallbackRefPrice: 1.045,
  },
  'LINK/USDT': {
    id: 'LINK/USDT',
    shortName: 'LINK/USDT',
    label: 'Chainlink / Tether USD',
    category: 'crypto',
    decimals: 2,
    priceStep: 0.25,
    binanceSymbol: 'LINKUSDT',
    tvSymbol: 'BINANCE:LINKUSDT',
    fallbackRefPrice: 18.4,
  },
  'AVAX/USDT': {
    id: 'AVAX/USDT',
    shortName: 'AVAX/USDT',
    label: 'Avalanche / Tether USD',
    category: 'crypto',
    decimals: 2,
    priceStep: 0.5,
    binanceSymbol: 'AVAXUSDT',
    tvSymbol: 'BINANCE:AVAXUSDT',
    fallbackRefPrice: 42.5,
  },

  // Crypto Futures Perpetuals (5)
  'BTCUSDT.P': {
    id: 'BTCUSDT.P',
    shortName: 'BTCUSDT.P',
    label: 'Bitcoin Perpetual Futures',
    category: 'futures',
    decimals: 2,
    priceStep: 100,
    binanceSymbol: 'BTCUSDT',
    binanceFuturesSymbol: 'BTCUSDT',
    tvSymbol: 'BINANCE:BTCUSDT.P',
    fallbackRefPrice: 94260.0,
  },
  'ETHUSDT.P': {
    id: 'ETHUSDT.P',
    shortName: 'ETHUSDT.P',
    label: 'Ethereum Perpetual Futures',
    category: 'futures',
    decimals: 2,
    priceStep: 10,
    binanceSymbol: 'ETHUSDT',
    binanceFuturesSymbol: 'ETHUSDT',
    tvSymbol: 'BINANCE:ETHUSDT.P',
    fallbackRefPrice: 3284.0,
  },
  'SOLUSDT.P': {
    id: 'SOLUSDT.P',
    shortName: 'SOLUSDT.P',
    label: 'Solana Perpetual Futures',
    category: 'futures',
    decimals: 2,
    priceStep: 1,
    binanceSymbol: 'SOLUSDT',
    binanceFuturesSymbol: 'SOLUSDT',
    tvSymbol: 'BINANCE:SOLUSDT.P',
    fallbackRefPrice: 215.4,
  },
  'XRPUSDT.P': {
    id: 'XRPUSDT.P',
    shortName: 'XRPUSDT.P',
    label: 'Ripple Perpetual Futures',
    category: 'futures',
    decimals: 4,
    priceStep: 0.01,
    binanceSymbol: 'XRPUSDT',
    binanceFuturesSymbol: 'XRPUSDT',
    tvSymbol: 'BINANCE:XRPUSDT.P',
    fallbackRefPrice: 1.482,
  },
  'DOGEUSDT.P': {
    id: 'DOGEUSDT.P',
    shortName: 'DOGEUSDT.P',
    label: 'Dogecoin Perpetual Futures',
    category: 'futures',
    decimals: 5,
    priceStep: 0.002,
    binanceSymbol: 'DOGEUSDT',
    binanceFuturesSymbol: 'DOGEUSDT',
    tvSymbol: 'BINANCE:DOGEUSDT.P',
    fallbackRefPrice: 0.4125,
  },

  // Forex Majors & Crosses (8)
  'EUR/USD': {
    id: 'EUR/USD',
    shortName: 'EUR/USD',
    label: 'Euro / US Dollar',
    category: 'forex',
    decimals: 4,
    priceStep: 0.0005,
    binanceSymbol: 'EURUSDT',
    tvSymbol: 'FX:EURUSD',
    fxBase: 'EUR',
    fxQuote: 'USD',
    fallbackRefPrice: 1.056,
  },
  'GBP/USD': {
    id: 'GBP/USD',
    shortName: 'GBP/USD',
    label: 'British Pound / US Dollar',
    category: 'forex',
    decimals: 4,
    priceStep: 0.0005,
    tvSymbol: 'FX:GBPUSD',
    fxBase: 'GBP',
    fxQuote: 'USD',
    fallbackRefPrice: 1.268,
  },
  'USD/JPY': {
    id: 'USD/JPY',
    shortName: 'USD/JPY',
    label: 'US Dollar / Japanese Yen',
    category: 'forex',
    decimals: 2,
    priceStep: 0.1,
    tvSymbol: 'FX:USDJPY',
    fxBase: 'USD',
    fxQuote: 'JPY',
    fallbackRefPrice: 151.8,
  },
  'USD/CAD': {
    id: 'USD/CAD',
    shortName: 'USD/CAD',
    label: 'US Dollar / Canadian Dollar',
    category: 'forex',
    decimals: 4,
    priceStep: 0.0005,
    tvSymbol: 'FX:USDCAD',
    fxBase: 'USD',
    fxQuote: 'CAD',
    fallbackRefPrice: 1.401,
  },
  'AUD/USD': {
    id: 'AUD/USD',
    shortName: 'AUD/USD',
    label: 'Australian Dollar / US Dollar',
    category: 'forex',
    decimals: 4,
    priceStep: 0.0005,
    tvSymbol: 'FX:AUDUSD',
    fxBase: 'AUD',
    fxQuote: 'USD',
    fallbackRefPrice: 0.651,
  },
  'USD/CHF': {
    id: 'USD/CHF',
    shortName: 'USD/CHF',
    label: 'US Dollar / Swiss Franc',
    category: 'forex',
    decimals: 4,
    priceStep: 0.0005,
    tvSymbol: 'FX:USDCHF',
    fxBase: 'USD',
    fxQuote: 'CHF',
    fallbackRefPrice: 0.881,
  },
  'EUR/JPY': {
    id: 'EUR/JPY',
    shortName: 'EUR/JPY',
    label: 'Euro / Japanese Yen',
    category: 'forex',
    decimals: 2,
    priceStep: 0.1,
    tvSymbol: 'FX:EURJPY',
    fxBase: 'EUR',
    fxQuote: 'JPY',
    fallbackRefPrice: 160.3,
  },
  'GBP/JPY': {
    id: 'GBP/JPY',
    shortName: 'GBP/JPY',
    label: 'British Pound / Japanese Yen',
    category: 'forex',
    decimals: 2,
    priceStep: 0.1,
    tvSymbol: 'FX:GBPJPY',
    fxBase: 'GBP',
    fxQuote: 'JPY',
    fallbackRefPrice: 192.4,
  },

  // Commodities (3)
  'XAU/USD': {
    id: 'XAU/USD',
    shortName: 'XAU/USD',
    label: 'Gold Spot / US Dollar',
    category: 'commodity',
    decimals: 2,
    priceStep: 5,
    binanceSymbol: 'PAXGUSDT',
    tvSymbol: 'OANDA:XAUUSD',
    fxBase: 'XAU',
    fxQuote: 'USD',
    fallbackRefPrice: 2650.0,
  },
  'XAG/USD': {
    id: 'XAG/USD',
    shortName: 'XAG/USD',
    label: 'Silver Spot / US Dollar',
    category: 'commodity',
    decimals: 3,
    priceStep: 0.15,
    tvSymbol: 'OANDA:XAGUSD',
    fxBase: 'XAG',
    fxQuote: 'USD',
    fallbackRefPrice: 31.25,
  },
  'WTI/USD': {
    id: 'WTI/USD',
    shortName: 'WTI/USD',
    label: 'WTI Crude Oil / US Dollar',
    category: 'commodity',
    decimals: 2,
    priceStep: 0.5,
    tvSymbol: 'TVC:USOIL',
    fallbackRefPrice: 68.8,
  },

  // Global Equity Indices (3)
  US30: {
    id: 'US30',
    shortName: 'US30',
    label: 'Dow Jones 30 Index',
    category: 'index',
    decimals: 1,
    priceStep: 50,
    tvSymbol: 'CAPITALCOM:US30',
    fallbackRefPrice: 44720.0,
  },
  NAS100: {
    id: 'NAS100',
    shortName: 'NAS100',
    label: 'Nasdaq 100 Tech Index',
    category: 'index',
    decimals: 1,
    priceStep: 25,
    tvSymbol: 'CAPITALCOM:US100',
    fallbackRefPrice: 20920.0,
  },
  SPX500: {
    id: 'SPX500',
    shortName: 'SPX500',
    label: 'S&P 500 Index',
    category: 'index',
    decimals: 1,
    priceStep: 10,
    tvSymbol: 'CAPITALCOM:US500',
    fallbackRefPrice: 6032.0,
  },

  // Indian Equities & Indices — NSE (4)
  'NIFTY 50': {
    id: 'NIFTY 50',
    shortName: 'NIFTY 50',
    label: 'NSE Nifty 50 Index',
    category: 'nse',
    decimals: 2,
    priceStep: 25,
    tickSize: 0.05,
    currency: 'INR',
    tvSymbol: 'NSE:NIFTY',
    fallbackRefPrice: 24350.0,
  },
  BANKNIFTY: {
    id: 'BANKNIFTY',
    shortName: 'BANKNIFTY',
    label: 'NSE Bank Nifty Index',
    category: 'nse',
    decimals: 2,
    priceStep: 50,
    tickSize: 0.05,
    currency: 'INR',
    tvSymbol: 'NSE:BANKNIFTY',
    fallbackRefPrice: 52180.0,
  },
  RELIANCE: {
    id: 'RELIANCE',
    shortName: 'RELIANCE',
    label: 'Reliance Industries (NSE)',
    category: 'nse',
    decimals: 2,
    priceStep: 5,
    tickSize: 0.05,
    currency: 'INR',
    tvSymbol: 'NSE:RELIANCE',
    fallbackRefPrice: 1305.5,
  },
  HDFCBANK: {
    id: 'HDFCBANK',
    shortName: 'HDFCBANK',
    label: 'HDFC Bank Ltd (NSE)',
    category: 'nse',
    decimals: 2,
    priceStep: 5,
    tickSize: 0.05,
    currency: 'INR',
    tvSymbol: 'NSE:HDFCBANK',
    fallbackRefPrice: 1792.4,
  },

  // Indian Benchmark — BSE (1)
  SENSEX: {
    id: 'SENSEX',
    shortName: 'SENSEX',
    label: 'BSE Sensex 30 Index',
    category: 'bse',
    decimals: 2,
    priceStep: 50,
    tickSize: 0.05,
    currency: 'INR',
    tvSymbol: 'BSE:SENSEX',
    fallbackRefPrice: 80140.0,
  },

  // Indian Commodities — MCX (4)
  'MCX GOLD': {
    id: 'MCX GOLD',
    shortName: 'MCX GOLD',
    label: 'MCX Gold Futures (10g)',
    category: 'mcx',
    decimals: 0,
    priceStep: 100,
    tickSize: 1,
    currency: 'INR',
    tvSymbol: 'MCX:GOLD1!',
    fallbackRefPrice: 76480,
  },
  'MCX SILVER': {
    id: 'MCX SILVER',
    shortName: 'MCX SILVER',
    label: 'MCX Silver Futures (1kg)',
    category: 'mcx',
    decimals: 0,
    priceStep: 150,
    tickSize: 1,
    currency: 'INR',
    tvSymbol: 'MCX:SILVER1!',
    fallbackRefPrice: 91250,
  },
  'MCX CRUDEOIL': {
    id: 'MCX CRUDEOIL',
    shortName: 'CRUDEOIL MCX',
    label: 'MCX Crude Oil Futures',
    category: 'mcx',
    decimals: 0,
    priceStep: 25,
    tickSize: 1,
    currency: 'INR',
    tvSymbol: 'MCX:CRUDEOIL1!',
    fallbackRefPrice: 5845,
  },
  'MCX NATURALGAS': {
    id: 'MCX NATURALGAS',
    shortName: 'NATGAS MCX',
    label: 'MCX Natural Gas Futures',
    category: 'mcx',
    decimals: 1,
    priceStep: 2,
    tickSize: 0.1,
    currency: 'INR',
    tvSymbol: 'MCX:NATURALGAS1!',
    fallbackRefPrice: 248.4,
  },
};

export const PAIR_LIST: MarketPairConfig[] = Object.values(MARKET_PAIRS);

export const TIMEFRAME_OPTIONS: Array<{ id: Timeframe; label: string; hint: string }> = [
  { id: '5s', label: '5s', hint: '25 mins' },
  { id: '15s', label: '15s', hint: '75 mins' },
  { id: '30s', label: '30s', hint: '2.5 hours' },
  { id: '1m', label: '1m', hint: '5 hours' },
  { id: '5m', label: '5m', hint: '25 hours' },
  { id: '15m', label: '15m', hint: '3 days' },
  { id: '1h', label: '1H', hint: '12 days' },
  { id: '4h', label: '4H', hint: '50 days' },
  { id: '1d', label: '1D', hint: '300 days' },
];

export const TF_MS_MAP: Record<Timeframe, number> = {
  '5s': 5_000,
  '15s': 15_000,
  '30s': 30_000,
  '1m': 60_000,
  '5m': 5 * 60_000,
  '15m': 15 * 60_000,
  '1h': 60 * 60_000,
  '4h': 4 * 60 * 60_000,
  '1d': 24 * 60 * 60_000,
};

export function isSubMinuteTimeframe(tf: Timeframe): boolean {
  return tf === '5s' || tf === '15s' || tf === '30s';
}

export function snapPairPrice(price: number, pair: MarketPairConfig): number {
  const safe = Math.max(0, price);
  if (pair.tickSize && pair.tickSize > 0) {
    const snapped = Math.round(safe / pair.tickSize) * pair.tickSize;
    return Number(snapped.toFixed(pair.decimals));
  }
  return Number(safe.toFixed(pair.decimals));
}

export function formatPairPrice(price: number, pair: MarketPairConfig): string {
  const isInr =
    pair.currency === 'INR' ||
    pair.category === 'nse' ||
    pair.category === 'bse' ||
    pair.category === 'mcx';
  if (isInr) {
    const formattedInr = price.toLocaleString('en-IN', {
      minimumFractionDigits: pair.decimals,
      maximumFractionDigits: pair.decimals,
    });
    return `₹${formattedInr}`;
  }
  const formatted = price.toLocaleString('en-US', {
    minimumFractionDigits: pair.decimals,
    maximumFractionDigits: pair.decimals,
  });
  return pair.category === 'crypto' || pair.category === 'futures' || pair.category === 'commodity'
    ? `$${formatted}`
    : formatted;
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(id);
  }
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates deterministic, market-realistic multi-bar candles for simulated pairs, sub-minute warm-up, or offline backup.
 */
function generateSimulatedHistory(pair: MarketPairConfig, timeframe: Timeframe, limit = 300): Candle[] {
  const stepMs = TF_MS_MAP[timeframe];
  const now = Date.now();
  const latestOpenMs = Math.floor(now / stepMs) * stepMs;
  const startMs = latestOpenMs - (limit - 1) * stepMs;

  const base = pair.fallbackRefPrice;
  const volScale =
    timeframe === '5s'
      ? 0.00022
      : timeframe === '15s'
      ? 0.00036
      : timeframe === '30s'
      ? 0.0005
      : timeframe === '1m'
      ? 0.0007
      : timeframe === '5m'
      ? 0.0014
      : timeframe === '15m'
      ? 0.0022
      : timeframe === '1h'
      ? 0.0038
      : timeframe === '4h'
      ? 0.0065
      : 0.011;

  const rng = createPrng(hashSeed(`${pair.id}-${timeframe}`));
  const candles: Candle[] = [];
  let price = base * (0.985 + rng() * 0.025);

  for (let i = 0; i < limit; i++) {
    const tMs = startMs + i * stepMs;
    const wave =
      Math.sin(i * 0.08 + (hashSeed(pair.id) % 7)) * (volScale * 1.4) +
      Math.cos(i * 0.21) * (volScale * 0.8);
    const pullToBase = ((base - price) / base) * 0.03;
    const impulse = (rng() - 0.485) * volScale;
    const open = snapPairPrice(price, pair);
    const nextCloseRaw = Math.max(base * 0.65, price * (1 + wave + pullToBase + impulse));
    const close = snapPairPrice(nextCloseRaw, pair);
    const wickUp = Math.abs(rng()) * volScale * 0.55 * price;
    const wickDn = Math.abs(rng()) * volScale * 0.55 * price;
    const high = snapPairPrice(Math.max(open, close) + wickUp, pair);
    const low = snapPairPrice(Math.max(base * 0.5, Math.min(open, close) - wickDn), pair);

    const bodyPct = Math.abs(close - open) / Math.max(0.0001, price);
    const rangePct = Math.max(0.0002, (high - low) / Math.max(0.0001, price));
    const simVol = Number((120 + (rangePct / volScale) * 280 + rng() * 190).toFixed(2));
    const closePos = high > low ? (close - low) / (high - low) : 0.5;
    const buyBias = Math.min(
      0.84,
      Math.max(0.16, 0.28 + closePos * 0.44 + (close >= open ? 0.06 : -0.06) + bodyPct * 2)
    );
    const simBuyVol = Number((simVol * buyBias).toFixed(2));

    candles.push({
      index: i,
      timeMs: tMs,
      closeTimeMs: tMs + stepMs - 1,
      open,
      high,
      low,
      close,
      isClosed: i < limit - 1,
      volume: simVol,
      buyVolume: simBuyVol,
    });
    price = nextCloseRaw;
  }

  return candles;
}

function expand1mCandlesToSubMinute(
  oneMinCandles: Candle[],
  pair: MarketPairConfig,
  timeframe: Timeframe,
  targetBars = 240
): Candle[] {
  const stepMs = TF_MS_MAP[timeframe];
  const subsPerMin = Math.max(2, Math.round(60_000 / stepMs));
  const out: Candle[] = [];
  const rng = createPrng(hashSeed(`${pair.id}-${timeframe}-sub`));
  const neededMins = Math.ceil(targetBars / subsPerMin) + 2;
  const slice = oneMinCandles.slice(-neededMins);

  slice.forEach((mBar) => {
    const startT = Math.floor(mBar.timeMs / 60_000) * 60_000;
    const totalVol = mBar.volume ?? 180;
    const totalBuyRatio =
      mBar.volume && mBar.volume > 0 && mBar.buyVolume !== undefined
        ? mBar.buyVolume / mBar.volume
        : mBar.close >= mBar.open
        ? 0.58
        : 0.42;

    let prevC = mBar.open;
    for (let s = 0; s < subsPerMin; s++) {
      const subTime = startT + s * stepMs;
      if (subTime > Date.now()) break;
      const fracEnd = (s + 1) / subsPerMin;
      const anchor = mBar.open + (mBar.close - mBar.open) * fracEnd;
      const jitter = (rng() - 0.5) * Math.max(pair.priceStep * 0.08, (mBar.high - mBar.low) * 0.35);
      const rawClose = s === subsPerMin - 1 ? mBar.close : Math.min(mBar.high, Math.max(mBar.low, anchor + jitter));
      const open = snapPairPrice(prevC, pair);
      const close = snapPairPrice(rawClose, pair);
      const microWick = Math.max(pair.tickSize ?? 0, (mBar.high - mBar.low) * 0.14 * rng());
      const high = snapPairPrice(Math.min(mBar.high, Math.max(open, close) + microWick), pair);
      const low = snapPairPrice(Math.max(mBar.low, Math.min(open, close) - microWick), pair);
      const subVol = Number((totalVol / subsPerMin * (0.7 + rng() * 0.6)).toFixed(2));
      const subBuy = Number(
        (subVol * Math.min(0.85, Math.max(0.15, totalBuyRatio + (close >= open ? 0.08 : -0.08)))).toFixed(2)
      );

      out.push({
        index: out.length,
        timeMs: subTime,
        closeTimeMs: subTime + stepMs - 1,
        open,
        high,
        low,
        close,
        isClosed: subTime + stepMs <= Date.now(),
        volume: subVol,
        buyVolume: subBuy,
      });
      prevC = close;
    }
  });

  const trimmed = out.slice(-targetBars).map((c, idx, arr) => ({
    ...c,
    index: idx,
    isClosed: idx < arr.length - 1,
  }));
  return trimmed;
}

export interface LiveHistoryResult {
  candles: Candle[];
  sourceName: string;
  isSimulated: boolean;
  freshness: DataFreshnessMode;
}

async function fetchBinanceKlines(
  symbol: string,
  timeframe: Timeframe,
  decimals: number,
  isFutures: boolean,
  limit = 300
): Promise<{ candles: Candle[]; sourceName: string } | null> {
  const endpoints = isFutures
    ? [
        {
          url: `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`,
          name: 'Binance Futures REST + WS',
        },
        {
          url: `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`,
          name: 'Binance Spot Mirror + WS',
        },
        {
          url: `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`,
          name: 'Binance Vision + WS',
        },
      ]
    : [
        {
          url: `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`,
          name: 'Binance REST + Live WS',
        },
        {
          url: `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`,
          name: 'Binance Vision REST + WS',
        },
      ];

  for (const ep of endpoints) {
    try {
      const res = await fetchWithTimeout(ep.url, 4000);
      if (!res.ok) continue;
      const rows = (await res.json()) as Array<
        [number, string, string, string, string, string, number, string?, number?, string?]
      >;
      if (!Array.isArray(rows) || rows.length === 0) continue;

      const candles: Candle[] = rows.map((row, idx) => {
        const vol = row[5] ? parseFloat(row[5]) : undefined;
        const buyVol = row[9] ? parseFloat(row[9]) : undefined;
        return {
          index: idx,
          timeMs: row[0],
          closeTimeMs: row[6],
          open: Number(parseFloat(row[1]).toFixed(decimals)),
          high: Number(parseFloat(row[2]).toFixed(decimals)),
          low: Number(parseFloat(row[3]).toFixed(decimals)),
          close: Number(parseFloat(row[4]).toFixed(decimals)),
          isClosed: idx < rows.length - 1,
          volume: vol && Number.isFinite(vol) ? vol : undefined,
          buyVolume: buyVol && Number.isFinite(buyVol) ? buyVol : undefined,
        };
      });
      return { candles, sourceName: ep.name };
    } catch {
      // Try next mirror
    }
  }
  return null;
}

function getCryptoCompareEndpoint(
  fsym: string,
  tsym: string,
  timeframe: Timeframe,
  limit = 260
): { url: string; stepMs: number } {
  if (timeframe === '5s' || timeframe === '15s' || timeframe === '30s' || timeframe === '1m') {
    return {
      url: `https://min-api.cryptocompare.com/data/v2/histominute?fsym=${fsym}&tsym=${tsym}&limit=${limit}&aggregate=1`,
      stepMs: 60_000,
    };
  }
  if (timeframe === '5m') {
    return {
      url: `https://min-api.cryptocompare.com/data/v2/histominute?fsym=${fsym}&tsym=${tsym}&limit=${limit}&aggregate=5`,
      stepMs: 5 * 60_000,
    };
  }
  if (timeframe === '15m') {
    return {
      url: `https://min-api.cryptocompare.com/data/v2/histominute?fsym=${fsym}&tsym=${tsym}&limit=${limit}&aggregate=15`,
      stepMs: 15 * 60_000,
    };
  }
  if (timeframe === '1h') {
    return {
      url: `https://min-api.cryptocompare.com/data/v2/histohour?fsym=${fsym}&tsym=${tsym}&limit=${limit}&aggregate=1`,
      stepMs: 60 * 60_000,
    };
  }
  if (timeframe === '4h') {
    return {
      url: `https://min-api.cryptocompare.com/data/v2/histohour?fsym=${fsym}&tsym=${tsym}&limit=${limit}&aggregate=4`,
      stepMs: 4 * 60 * 60_000,
    };
  }
  return {
    url: `https://min-api.cryptocompare.com/data/v2/histoday?fsym=${fsym}&tsym=${tsym}&limit=${limit}&aggregate=1`,
    stepMs: 24 * 60 * 60_000,
  };
}

async function fetchCryptoCompareKlines(
  fsym: string,
  tsym: string,
  timeframe: Timeframe,
  decimals: number
): Promise<{ candles: Candle[]; sourceName: string } | null> {
  try {
    const { url, stepMs } = getCryptoCompareEndpoint(fsym, tsym, timeframe, 240);
    const res = await fetchWithTimeout(url, 4500);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      Data?: {
        Data?: Array<{
          time: number;
          open: number;
          high: number;
          low: number;
          close: number;
          volumefrom?: number;
        }>;
      };
    };
    const rows = json?.Data?.Data;
    if (!Array.isArray(rows) || rows.length < 8) return null;

    const valid = rows.filter((r) => r.close > 0 && r.open > 0);
    if (valid.length < 8) return null;

    const candles: Candle[] = valid.map((r, idx) => ({
      index: idx,
      timeMs: r.time * 1000,
      closeTimeMs: r.time * 1000 + stepMs - 1,
      open: Number(r.open.toFixed(decimals)),
      high: Number(r.high.toFixed(decimals)),
      low: Number(r.low.toFixed(decimals)),
      close: Number(r.close.toFixed(decimals)),
      isClosed: idx < valid.length - 1,
      volume: typeof r.volumefrom === 'number' && r.volumefrom > 0 ? r.volumefrom : undefined,
    }));
    return { candles, sourceName: 'CryptoCompare Multi-Day Feed' };
  } catch {
    return null;
  }
}

async function fetchBinance1sAggregatedSubMinute(
  symbol: string,
  pair: MarketPairConfig,
  timeframe: Timeframe
): Promise<Candle[] | null> {
  const stepMs = TF_MS_MAP[timeframe];
  const endpoints = [
    `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1s&limit=1000`,
    `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=1s&limit=1000`,
  ];
  for (const url of endpoints) {
    try {
      const res = await fetchWithTimeout(url, 3200);
      if (!res.ok) continue;
      const rows = (await res.json()) as Array<
        [number, string, string, string, string, string, number, string?, number?, string?]
      >;
      if (!Array.isArray(rows) || rows.length < 20) continue;

      const buckets = new Map<number, Candle>();
      rows.forEach((row) => {
        const t = row[0];
        const bOpen = Math.floor(t / stepMs) * stepMs;
        const o = snapPairPrice(parseFloat(row[1]), pair);
        const h = snapPairPrice(parseFloat(row[2]), pair);
        const l = snapPairPrice(parseFloat(row[3]), pair);
        const c = snapPairPrice(parseFloat(row[4]), pair);
        const v = row[5] ? parseFloat(row[5]) : 0;
        const bv = row[9] ? parseFloat(row[9]) : v * 0.5;
        const existing = buckets.get(bOpen);
        if (!existing) {
          buckets.set(bOpen, {
            index: 0,
            timeMs: bOpen,
            closeTimeMs: bOpen + stepMs - 1,
            open: o,
            high: h,
            low: l,
            close: c,
            isClosed: false,
            volume: v,
            buyVolume: bv,
          });
        } else {
          existing.high = Math.max(existing.high, h);
          existing.low = Math.min(existing.low, l);
          existing.close = c;
          existing.volume = Number(((existing.volume ?? 0) + v).toFixed(4));
          existing.buyVolume = Number(((existing.buyVolume ?? 0) + bv).toFixed(4));
        }
      });

      const sorted = [...buckets.values()].sort((a, b) => a.timeMs - b.timeMs);
      if (sorted.length >= 12) {
        return sorted.map((c, idx) => ({
          ...c,
          index: idx,
          isClosed: idx < sorted.length - 1,
        }));
      }
    } catch {
      // Try next endpoint
    }
  }
  return null;
}

export async function fetchRealHistoricalCandles(
  pairId: PairId,
  timeframe: Timeframe
): Promise<LiveHistoryResult> {
  const pair = MARKET_PAIRS[pairId];
  const subMin = isSubMinuteTimeframe(timeframe);
  const fetchTf: Timeframe = subMin ? '1m' : timeframe;

  // 1. Binance Futures / Spot Public REST API
  if (pair.binanceFuturesSymbol) {
    const futRes = await fetchBinanceKlines(
      pair.binanceFuturesSymbol,
      fetchTf,
      pair.decimals,
      true,
      subMin ? 90 : 300
    );
    if (futRes) {
      if (subMin) {
        const baseSub = expand1mCandlesToSubMinute(futRes.candles, pair, timeframe, 220);
        const real1s = await fetchBinance1sAggregatedSubMinute(
          pair.binanceSymbol ?? pair.binanceFuturesSymbol,
          pair,
          timeframe
        );
        const merged = mergeSubMinuteTail(baseSub, real1s);
        return {
          candles: merged,
          sourceName: `Binance Futures ${timeframe} Live`,
          isSimulated: false,
          freshness: 'live_stream',
        };
      }
      return { ...futRes, isSimulated: false, freshness: 'live_stream' };
    }
  }

  if (pair.binanceSymbol) {
    const spotRes = await fetchBinanceKlines(
      pair.binanceSymbol,
      fetchTf,
      pair.decimals,
      false,
      subMin ? 90 : 300
    );
    if (spotRes) {
      if (subMin) {
        const baseSub = expand1mCandlesToSubMinute(spotRes.candles, pair, timeframe, 220);
        const real1s = await fetchBinance1sAggregatedSubMinute(pair.binanceSymbol, pair, timeframe);
        const merged = mergeSubMinuteTail(baseSub, real1s);
        return {
          candles: merged,
          sourceName: `Binance ${timeframe} Live Stream`,
          isSimulated: false,
          freshness: 'live_stream',
        };
      }
      return { ...spotRes, isSimulated: false, freshness: 'live_stream' };
    }
  }

  // 2. CryptoCompare Multi-Day History for Forex / Gold / Silver / Crypto fallback
  if (pair.category === 'crypto' || pair.category === 'futures' || pair.fxBase) {
    const fsym =
      pair.category === 'crypto' || pair.category === 'futures'
        ? pair.id.replace('USDT.P', '').split('/')[0]
        : pair.fxBase ?? 'EUR';
    const tsym =
      pair.category === 'crypto' || pair.category === 'futures' ? 'USD' : pair.fxQuote ?? 'USD';

    const ccRes = await fetchCryptoCompareKlines(fsym, tsym, fetchTf, pair.decimals);
    if (ccRes) {
      const finalCandles = subMin
        ? expand1mCandlesToSubMinute(ccRes.candles, pair, timeframe, 200)
        : ccRes.candles;
      return { candles: finalCandles, sourceName: ccRes.sourceName, isSimulated: false, freshness: 'snapshot_poll' };
    }
  }

  // 3. Frankfurter Multi-Day FX History for Forex pairs
  if (pair.fxBase && pair.fxQuote && pair.fxBase !== 'XAU' && pair.fxBase !== 'XAG') {
    try {
      const end = new Date();
      const start = new Date(end.getTime() - 90 * 24 * 60 * 60_000);
      const startStr = start.toISOString().slice(0, 10);
      const endStr = end.toISOString().slice(0, 10);
      const res = await fetchWithTimeout(
        `https://api.frankfurter.app/${startStr}..${endStr}?from=${pair.fxBase}&to=${pair.fxQuote}`,
        4000
      );
      if (res.ok) {
        const json = (await res.json()) as { rates?: Record<string, Record<string, number>> };
        if (json?.rates) {
          const dates = Object.keys(json.rates).sort();
          if (dates.length >= 4) {
            const candles: Candle[] = dates.map((d, idx) => {
              const rate = json.rates![d][pair.fxQuote!] ?? pair.fallbackRefPrice;
              const prevRate =
                idx > 0
                  ? json.rates![dates[idx - 1]][pair.fxQuote!] ?? rate
                  : rate;
              const tMs = new Date(`${d}T00:00:00Z`).getTime();
              const val = Number(rate.toFixed(pair.decimals));
              const openVal = Number(prevRate.toFixed(pair.decimals));
              return {
                index: idx,
                timeMs: tMs,
                closeTimeMs: tMs + 86_400_000 - 1,
                open: openVal,
                high: Math.max(openVal, val),
                low: Math.min(openVal, val),
                close: val,
                isClosed: idx < dates.length - 1,
              };
            });
            return { candles, sourceName: 'Frankfurter Delayed FX', isSimulated: false, freshness: 'snapshot_poll' };
          }
        }
      }
    } catch {
      // Fall through cleanly to smooth simulated practice feed
    }
  }

  // 4. Clean Simulated Multi-Day / Sub-Minute Practice Feed (NSE, BSE, MCX, Indices, WTI Oil, offline fallback)
  const simLabel =
    pair.category === 'nse'
      ? 'NSE Sim Feed (Practice)'
      : pair.category === 'bse'
      ? 'BSE Sim Feed (Practice)'
      : pair.category === 'mcx'
      ? 'MCX Sim Feed (Practice)'
      : 'Sim Feed (Practice Backup)';
  return {
    candles: generateSimulatedHistory(pair, timeframe, subMin ? 220 : 300),
    sourceName: simLabel,
    isSimulated: true,
    freshness: 'simulated',
  };
}

function mergeSubMinuteTail(baseSub: Candle[], real1s: Candle[] | null): Candle[] {
  if (!real1s || real1s.length === 0) return baseSub;
  const firstRealT = real1s[0].timeMs;
  const prefix = baseSub.filter((c) => c.timeMs < firstRealT);
  const combined = [...prefix, ...real1s].slice(-240);
  return combined.map((c, idx, arr) => ({
    ...c,
    index: idx,
    isClosed: idx < arr.length - 1,
  }));
}

export async function fetchLiveWatchlistTickers(): Promise<Record<PairId, WatchlistTicker>> {
  const result = {} as Record<PairId, WatchlistTicker>;
  const nowMs = Date.now();

  PAIR_LIST.forEach((p) => {
    const sim = generateSimulatedHistory(p, '15m', 96);
    const first = sim[0];
    const last = sim[sim.length - 1];
    const high24 = Math.max(...sim.map((c) => c.high));
    const low24 = Math.min(...sim.map((c) => c.low));
    const pct = first.open > 0 ? Number((((last.close - first.open) / first.open) * 100).toFixed(2)) : 0;
    const isDefaultSim =
      p.category === 'index' ||
      p.category === 'nse' ||
      p.category === 'bse' ||
      p.category === 'mcx' ||
      p.id === 'WTI/USD' ||
      p.id === 'XAG/USD';

    result[p.id] = {
      pairId: p.id,
      price: last ? last.close : p.fallbackRefPrice,
      change24hPct: pct,
      high24h: snapPairPrice(high24, p),
      low24h: snapPairPrice(low24, p),
      status: isDefaultSim ? 'sim' : 'loading',
      freshness: isDefaultSim ? 'simulated' : 'snapshot_poll',
      source:
        p.category === 'nse'
          ? 'NSE Sim Practice'
          : p.category === 'bse'
          ? 'BSE Sim Practice'
          : p.category === 'mcx'
          ? 'MCX Sim Practice'
          : isDefaultSim
          ? 'Sim Practice Feed'
          : 'Connecting...',
      updatedAtMs: nowMs,
    };
  });

  // 1. Batch fetch Binance Spot 24hr Ticker API (Crypto Spot + PAXGUSDT + EURUSDT)
  const spotPairs = PAIR_LIST.filter((p) => Boolean(p.binanceSymbol) && p.category !== 'futures');
  const symbolsParam = encodeURIComponent(
    JSON.stringify(spotPairs.map((p) => p.binanceSymbol))
  );
  const tickerUrls = [
    `https://api.binance.com/api/v3/ticker/24hr?symbols=${symbolsParam}`,
    `https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${symbolsParam}`,
  ];

  let binanceSpotRows: Array<{
    symbol: string;
    lastPrice: string;
    priceChangePercent: string;
    highPrice: string;
    lowPrice: string;
  }> = [];

  for (const url of tickerUrls) {
    try {
      const res = await fetchWithTimeout(url, 4000);
      if (!res.ok) continue;
      const rows = (await res.json()) as typeof binanceSpotRows;
      if (Array.isArray(rows) && rows.length > 0) {
        binanceSpotRows = rows;
        rows.forEach((row) => {
          const match = spotPairs.find((p) => p.binanceSymbol === row.symbol);
          if (!match) return;
          result[match.id] = {
            pairId: match.id,
            price: Number(parseFloat(row.lastPrice).toFixed(match.decimals)),
            change24hPct: Number(parseFloat(row.priceChangePercent).toFixed(2)),
            high24h: Number(parseFloat(row.highPrice).toFixed(match.decimals)),
            low24h: Number(parseFloat(row.lowPrice).toFixed(match.decimals)),
            status: 'live',
            freshness: 'snapshot_poll',
            source: 'Binance 24h Snapshot',
            updatedAtMs: Date.now(),
          };
        });
        break;
      }
    } catch {
      // Try mirror
    }
  }

  // 2. Binance Futures 24hr Ticker (with graceful Spot mirror fallback if fapi geo-blocked)
  const futuresPairs = PAIR_LIST.filter((p) => p.category === 'futures');
  let futuresLoaded = false;
  try {
    const futRes = await fetchWithTimeout('https://fapi.binance.com/fapi/v1/ticker/24hr', 3500);
    if (futRes.ok) {
      const rows = (await futRes.json()) as typeof binanceSpotRows;
      if (Array.isArray(rows)) {
        futuresPairs.forEach((fp) => {
          const match = rows.find((r) => r.symbol === fp.binanceFuturesSymbol);
          if (!match) return;
          result[fp.id] = {
            pairId: fp.id,
            price: Number(parseFloat(match.lastPrice).toFixed(fp.decimals)),
            change24hPct: Number(parseFloat(match.priceChangePercent).toFixed(2)),
            high24h: Number(parseFloat(match.highPrice).toFixed(fp.decimals)),
            low24h: Number(parseFloat(match.lowPrice).toFixed(fp.decimals)),
            status: 'live',
            freshness: 'snapshot_poll',
            source: 'Binance Futures Snapshot',
            updatedAtMs: Date.now(),
          };
        });
        futuresLoaded = true;
      }
    }
  } catch {
    // Fall through to spot mirror
  }

  if (!futuresLoaded && binanceSpotRows.length > 0) {
    futuresPairs.forEach((fp) => {
      const row = binanceSpotRows.find((r) => r.symbol === fp.binanceSymbol);
      if (!row) return;
      result[fp.id] = {
        pairId: fp.id,
        price: Number(parseFloat(row.lastPrice).toFixed(fp.decimals)),
        change24hPct: Number(parseFloat(row.priceChangePercent).toFixed(2)),
        high24h: Number(parseFloat(row.highPrice).toFixed(fp.decimals)),
        low24h: Number(parseFloat(row.lowPrice).toFixed(fp.decimals)),
        status: 'live',
        freshness: 'snapshot_poll',
        source: 'Binance Spot Mirror',
        updatedAtMs: Date.now(),
      };
    });
  }

  // Mark any crypto/futures still loading as Sim Feed
  PAIR_LIST.filter((p) => p.category === 'crypto' || p.category === 'futures').forEach((p) => {
    if (result[p.id].status === 'loading') {
      result[p.id].status = 'sim';
      result[p.id].freshness = 'simulated';
      result[p.id].source = 'Sim Practice Feed';
      result[p.id].updatedAtMs = Date.now();
    }
  });

  // 3. Fetch FX live reference rates (majors + crosses)
  const fxUrls = [
    {
      url: 'https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY,CAD,AUD,CHF',
      name: 'Frankfurter Delayed FX',
    },
    {
      url: 'https://open.er-api.com/v6/latest/USD',
      name: 'Open ER-API Snapshot',
    },
  ];

  for (const fxEp of fxUrls) {
    try {
      const res = await fetchWithTimeout(fxEp.url, 3500);
      if (!res.ok) continue;
      const json = (await res.json()) as { rates?: Record<string, number> };
      const rates = json?.rates;
      if (!rates) continue;
      const fxTickMs = Date.now();

      if (typeof rates.EUR === 'number' && rates.EUR > 0 && result['EUR/USD'].status !== 'live') {
        result['EUR/USD'] = {
          ...result['EUR/USD'],
          price: Number((1 / rates.EUR).toFixed(4)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: fxEp.name,
          updatedAtMs: fxTickMs,
        };
      }
      if (typeof rates.GBP === 'number' && rates.GBP > 0) {
        result['GBP/USD'] = {
          ...result['GBP/USD'],
          price: Number((1 / rates.GBP).toFixed(4)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: fxEp.name,
          updatedAtMs: fxTickMs,
        };
      }
      if (typeof rates.JPY === 'number' && rates.JPY > 0) {
        result['USD/JPY'] = {
          ...result['USD/JPY'],
          price: Number(rates.JPY.toFixed(2)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: fxEp.name,
          updatedAtMs: fxTickMs,
        };
      }
      if (typeof rates.CAD === 'number' && rates.CAD > 0) {
        result['USD/CAD'] = {
          ...result['USD/CAD'],
          price: Number(rates.CAD.toFixed(4)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: fxEp.name,
          updatedAtMs: fxTickMs,
        };
      }
      if (typeof rates.AUD === 'number' && rates.AUD > 0) {
        result['AUD/USD'] = {
          ...result['AUD/USD'],
          price: Number((1 / rates.AUD).toFixed(4)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: fxEp.name,
          updatedAtMs: fxTickMs,
        };
      }
      if (typeof rates.CHF === 'number' && rates.CHF > 0) {
        result['USD/CHF'] = {
          ...result['USD/CHF'],
          price: Number(rates.CHF.toFixed(4)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: fxEp.name,
          updatedAtMs: fxTickMs,
        };
      }
      if (
        typeof rates.EUR === 'number' &&
        rates.EUR > 0 &&
        typeof rates.JPY === 'number' &&
        rates.JPY > 0
      ) {
        result['EUR/JPY'] = {
          ...result['EUR/JPY'],
          price: Number((rates.JPY / rates.EUR).toFixed(2)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: `${fxEp.name} Cross`,
          updatedAtMs: fxTickMs,
        };
      }
      if (
        typeof rates.GBP === 'number' &&
        rates.GBP > 0 &&
        typeof rates.JPY === 'number' &&
        rates.JPY > 0
      ) {
        result['GBP/JPY'] = {
          ...result['GBP/JPY'],
          price: Number((rates.JPY / rates.GBP).toFixed(2)),
          status: 'live_fx',
          freshness: 'snapshot_poll',
          source: `${fxEp.name} Cross`,
          updatedAtMs: fxTickMs,
        };
      }
      break;
    } catch {
      // Try next FX endpoint
    }
  }

  // Fallback any unresolved FX / Commodity pairs cleanly to Sim Feed
  PAIR_LIST.forEach((p) => {
    if (result[p.id].status === 'loading') {
      result[p.id].status = 'sim';
      result[p.id].freshness = 'simulated';
      result[p.id].source = 'Sim Practice Feed';
      result[p.id].updatedAtMs = Date.now();
    }
  });

  return result;
}

export interface LiveStreamCallbacks {
  onCandleTick: (candle: {
    timeMs: number;
    closeTimeMs: number;
    open: number;
    high: number;
    low: number;
    close: number;
    isClosed: boolean;
    volume?: number;
    buyVolume?: number;
  }) => void;
  onStatusChange: (
    status: FeedStatus,
    sourceLabel?: string,
    freshness?: DataFreshnessMode
  ) => void;
}

export function subscribeLiveMarketStream(
  pairId: PairId,
  timeframe: Timeframe,
  callbacks: LiveStreamCallbacks,
  initialLastCandle?: Candle
): () => void {
  const pair = MARKET_PAIRS[pairId];
  let disposed = false;
  let ws: WebSocket | null = null;
  let pollTimer: number | null = null;
  let reconnectTimer: number | null = null;
  let simTimer: number | null = null;
  let wsIndex = 0;

  const stepMs = TF_MS_MAP[timeframe];
  const subMin = isSubMinuteTimeframe(timeframe);
  let simCandle = initialLastCandle ? { ...initialLastCandle } : null;
  let aggBucketCandle: Candle | null = initialLastCandle ? { ...initialLastCandle } : null;
  let simStepCount = 0;
  let aggRollTimer: number | null = null;
  let wsWatchdogTimer: number | null = null;
  let wsHasOpened = false;
  let simFallbackActive = false;
  let restFailCount = 0;

  const stopSimTicks = () => {
    if (simTimer !== null) {
      window.clearInterval(simTimer);
      simTimer = null;
    }
    simFallbackActive = false;
  };

  const pushSimTick = (useSmallMicroMove: boolean) => {
    const now = Date.now();
    const bucketOpen = Math.floor(now / stepMs) * stepMs;
    const prevClose = simCandle ? simCandle.close : pair.fallbackRefPrice;
    simStepCount += 1;
    const amp = useSmallMicroMove ? 0.00024 : 0.00055;
    const deltaPct =
      Math.sin(simStepCount * 0.72 + hashSeed(pair.id)) * amp +
      Math.cos(simStepCount * 1.37) * (amp * 0.65);
    const nextClose = snapPairPrice(Math.max(pair.fallbackRefPrice * 0.6, prevClose * (1 + deltaPct)), pair);

    if (!simCandle || bucketOpen > simCandle.timeMs) {
      if (simCandle) {
        callbacks.onCandleTick({
          timeMs: simCandle.timeMs,
          closeTimeMs: simCandle.closeTimeMs,
          open: simCandle.open,
          high: simCandle.high,
          low: simCandle.low,
          close: simCandle.close,
          isClosed: true,
          volume: simCandle.volume,
          buyVolume: simCandle.buyVolume,
        });
      }
      const volBase = Number((110 + Math.abs(deltaPct) * 80000).toFixed(2));
      const buyRatio = nextClose >= prevClose ? 0.62 : 0.38;
      simCandle = {
        index: 0,
        timeMs: bucketOpen,
        closeTimeMs: bucketOpen + stepMs - 1,
        open: prevClose,
        high: Math.max(prevClose, nextClose),
        low: Math.min(prevClose, nextClose),
        close: nextClose,
        isClosed: false,
        volume: volBase,
        buyVolume: Number((volBase * buyRatio).toFixed(2)),
      };
    } else {
      const addedVol = Number(
        (16 + (Math.abs(nextClose - simCandle.close) / Math.max(0.0001, simCandle.close)) * 18000).toFixed(2)
      );
      const prevVol = simCandle.volume ?? 110;
      const prevBuy = simCandle.buyVolume ?? prevVol * 0.5;
      const addedBuy = nextClose >= simCandle.close ? addedVol * 0.72 : addedVol * 0.28;
      simCandle = {
        ...simCandle,
        high: Math.max(simCandle.high, nextClose),
        low: Math.min(simCandle.low, nextClose),
        close: nextClose,
        volume: Number((prevVol + addedVol).toFixed(2)),
        buyVolume: Number((prevBuy + addedBuy).toFixed(2)),
      };
    }

    aggBucketCandle = simCandle;
    callbacks.onCandleTick({
      timeMs: simCandle.timeMs,
      closeTimeMs: simCandle.closeTimeMs,
      open: simCandle.open,
      high: simCandle.high,
      low: simCandle.low,
      close: simCandle.close,
      isClosed: false,
      volume: simCandle.volume,
      buyVolume: simCandle.buyVolume,
    });
  };

  const startSimTicks = (label = 'Sim Feed (Practice)') => {
    if (simTimer !== null || disposed) return;
    simFallbackActive = true;
    if (!simCandle && aggBucketCandle) {
      simCandle = { ...aggBucketCandle };
    }
    const simLabel =
      pair.category === 'nse'
        ? 'NSE Sim Feed (Practice)'
        : pair.category === 'bse'
        ? 'BSE Sim Feed (Practice)'
        : pair.category === 'mcx'
        ? 'MCX Sim Feed (Practice)'
        : label;
    callbacks.onStatusChange('live', simLabel, 'simulated');
    const tickIntervalMs =
      timeframe === '5s' ? 650 : timeframe === '15s' || timeframe === '30s' ? 950 : 1850;
    simTimer = window.setInterval(() => {
      if (disposed) return;
      pushSimTick(subMin);
    }, tickIntervalMs);
  };

  const applyPriceToAggBucket = (
    rawPrice: number,
    tradeTimeMs: number,
    qty = 0,
    isBuyerMaker = false
  ) => {
    const price = snapPairPrice(rawPrice, pair);
    const bucketOpen = Math.floor(tradeTimeMs / stepMs) * stepMs;
    const effectiveQty = qty > 0 ? qty : 0.25;
    const buyAdd = isBuyerMaker ? 0 : effectiveQty;

    if (!aggBucketCandle || bucketOpen > aggBucketCandle.timeMs) {
      if (aggBucketCandle) {
        callbacks.onCandleTick({
          timeMs: aggBucketCandle.timeMs,
          closeTimeMs: aggBucketCandle.closeTimeMs,
          open: aggBucketCandle.open,
          high: aggBucketCandle.high,
          low: aggBucketCandle.low,
          close: aggBucketCandle.close,
          isClosed: true,
          volume: aggBucketCandle.volume,
          buyVolume: aggBucketCandle.buyVolume,
        });
      }
      const openVal = aggBucketCandle ? aggBucketCandle.close : price;
      aggBucketCandle = {
        index: 0,
        timeMs: bucketOpen,
        closeTimeMs: bucketOpen + stepMs - 1,
        open: openVal,
        high: Math.max(openVal, price),
        low: Math.min(openVal, price),
        close: price,
        isClosed: false,
        volume: Number(effectiveQty.toFixed(4)),
        buyVolume: Number(buyAdd.toFixed(4)),
      };
    } else {
      aggBucketCandle = {
        ...aggBucketCandle,
        high: Math.max(aggBucketCandle.high, price),
        low: Math.min(aggBucketCandle.low, price),
        close: price,
        volume: Number(((aggBucketCandle.volume ?? 0) + effectiveQty).toFixed(4)),
        buyVolume: Number(((aggBucketCandle.buyVolume ?? 0) + buyAdd).toFixed(4)),
      };
    }

    callbacks.onCandleTick({
      timeMs: aggBucketCandle.timeMs,
      closeTimeMs: aggBucketCandle.closeTimeMs,
      open: aggBucketCandle.open,
      high: aggBucketCandle.high,
      low: aggBucketCandle.low,
      close: aggBucketCandle.close,
      isClosed: false,
      volume: aggBucketCandle.volume,
      buyVolume: aggBucketCandle.buyVolume,
    });
  };

  const pollRestSpot = async () => {
    if (disposed) return;
    let succeeded = false;
    try {
      if (subMin && (pair.binanceFuturesSymbol || pair.binanceSymbol)) {
        const sym = pair.binanceFuturesSymbol ?? pair.binanceSymbol!;
        const priceUrls = pair.binanceFuturesSymbol
          ? [
              `https://fapi.binance.com/fapi/v1/ticker/price?symbol=${sym}`,
              `https://api.binance.com/api/v3/ticker/price?symbol=${sym}`,
            ]
          : [
              `https://api.binance.com/api/v3/ticker/price?symbol=${sym}`,
              `https://data-api.binance.vision/api/v3/ticker/price?symbol=${sym}`,
            ];
        for (const u of priceUrls) {
          try {
            const res = await fetchWithTimeout(u, 2200);
            if (!res.ok) continue;
            const json = (await res.json()) as { price?: string };
            const p = json?.price ? parseFloat(json.price) : NaN;
            if (Number.isFinite(p) && p > 0) {
              stopSimTicks();
              applyPriceToAggBucket(p, Date.now(), 1.2, Math.random() > 0.5);
              callbacks.onStatusChange('live', `Binance ${timeframe} Snapshot`, 'snapshot_poll');
              succeeded = true;
              break;
            }
          } catch {
            // Try next
          }
        }
      }

      if (!succeeded && pair.binanceFuturesSymbol) {
        try {
          const futRes = await fetchWithTimeout(
            `https://fapi.binance.com/fapi/v1/klines?symbol=${pair.binanceFuturesSymbol}&interval=${timeframe}&limit=2`,
            2800
          );
          if (futRes.ok) {
            const rows = (await futRes.json()) as Array<
              [number, string, string, string, string, string, number, string?, number?, string?]
            >;
            if (Array.isArray(rows) && rows.length > 0) {
              stopSimTicks();
              const last = rows[rows.length - 1];
              const vol = last[5] ? parseFloat(last[5]) : undefined;
              const buyVol = last[9] ? parseFloat(last[9]) : undefined;
              callbacks.onCandleTick({
                timeMs: last[0],
                closeTimeMs: last[6],
                open: Number(parseFloat(last[1]).toFixed(pair.decimals)),
                high: Number(parseFloat(last[2]).toFixed(pair.decimals)),
                low: Number(parseFloat(last[3]).toFixed(pair.decimals)),
                close: Number(parseFloat(last[4]).toFixed(pair.decimals)),
                isClosed: false,
                volume: vol && Number.isFinite(vol) ? vol : undefined,
                buyVolume: buyVol && Number.isFinite(buyVol) ? buyVol : undefined,
              });
              callbacks.onStatusChange('live', 'Binance Futures Snapshot', 'snapshot_poll');
              succeeded = true;
            }
          }
        } catch {
          // Try Spot fallback
        }
      }

      if (!succeeded && pair.binanceSymbol) {
        const urls = [
          `https://api.binance.com/api/v3/klines?symbol=${pair.binanceSymbol}&interval=${timeframe}&limit=2`,
          `https://data-api.binance.vision/api/v3/klines?symbol=${pair.binanceSymbol}&interval=${timeframe}&limit=2`,
        ];
        for (const url of urls) {
          try {
            const res = await fetchWithTimeout(url, 3000);
            if (!res.ok) continue;
            const rows = (await res.json()) as Array<
              [number, string, string, string, string, string, number, string?, number?, string?]
            >;
            if (Array.isArray(rows) && rows.length > 0) {
              stopSimTicks();
              const last = rows[rows.length - 1];
              const vol = last[5] ? parseFloat(last[5]) : undefined;
              const buyVol = last[9] ? parseFloat(last[9]) : undefined;
              callbacks.onCandleTick({
                timeMs: last[0],
                closeTimeMs: last[6],
                open: Number(parseFloat(last[1]).toFixed(pair.decimals)),
                high: Number(parseFloat(last[2]).toFixed(pair.decimals)),
                low: Number(parseFloat(last[3]).toFixed(pair.decimals)),
                close: Number(parseFloat(last[4]).toFixed(pair.decimals)),
                isClosed: false,
                volume: vol && Number.isFinite(vol) ? vol : undefined,
                buyVolume: buyVol && Number.isFinite(buyVol) ? buyVol : undefined,
              });
              callbacks.onStatusChange('live', 'Binance REST Snapshot', 'snapshot_poll');
              succeeded = true;
              break;
            }
          } catch {
            // Try next
          }
        }
      }

      if (!succeeded && pair.fxBase && pair.fxQuote) {
        try {
          const ccRes = await fetchWithTimeout(
            `https://min-api.cryptocompare.com/data/price?fsym=${pair.fxBase}&tsyms=${pair.fxQuote}`,
            2800
          );
          if (ccRes.ok) {
            const json = (await ccRes.json()) as Record<string, number>;
            const price = json?.[pair.fxQuote];
            if (typeof price === 'number' && price > 0) {
              stopSimTicks();
              applyPriceToAggBucket(price, Date.now(), 1, false);
              callbacks.onStatusChange('live', 'CryptoCompare Snapshot FX', 'snapshot_poll');
              succeeded = true;
            }
          }
        } catch {
          // Try Frankfurter
        }

        if (!succeeded && pair.fxBase !== 'XAU' && pair.fxBase !== 'XAG') {
          const fxRes = await fetchWithTimeout(
            `https://api.frankfurter.app/latest?from=${pair.fxBase}&to=${pair.fxQuote}`,
            2800
          );
          if (fxRes.ok) {
            const json = (await fxRes.json()) as { rates?: Record<string, number> };
            const rate = json?.rates?.[pair.fxQuote];
            if (typeof rate === 'number' && rate > 0) {
              stopSimTicks();
              applyPriceToAggBucket(rate, Date.now(), 1, false);
              callbacks.onStatusChange('live', 'Frankfurter Delayed FX', 'snapshot_poll');
              succeeded = true;
            }
          }
        }
      }
    } catch {
      // Ignore single poll failure
    }

    if (succeeded) {
      restFailCount = 0;
    } else {
      restFailCount += 1;
      if (
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        (!wsHasOpened && restFailCount >= 2)
      ) {
        startSimTicks('Sim Feed (Offline Backup)');
      }
    }
  };

  const startRestPolling = () => {
    if (pollTimer !== null || disposed) return;
    pollTimer = window.setInterval(pollRestSpot, subMin ? 1400 : 3500);
  };

  const stopRestPolling = () => {
    if (pollTimer !== null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const connectBinanceWs = () => {
    const sym = pair.binanceFuturesSymbol ?? pair.binanceSymbol;
    if (disposed || !sym) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      startSimTicks('Sim Feed (Offline Backup)');
      reconnectTimer = window.setTimeout(connectBinanceWs, 6000);
      return;
    }
    const stream = subMin
      ? `${sym.toLowerCase()}@aggTrade`
      : `${sym.toLowerCase()}@kline_${timeframe}`;
    const wsBases = pair.binanceFuturesSymbol
      ? [
          'wss://fstream.binance.com/ws',
          'wss://stream.binance.com:9443/ws',
          'wss://data-stream.binance.vision/ws',
        ]
      : [
          'wss://stream.binance.com:9443/ws',
          'wss://data-stream.binance.vision/ws',
        ];
    const currentUrl = `${wsBases[wsIndex % wsBases.length]}/${stream}`;

    if (wsWatchdogTimer !== null) window.clearTimeout(wsWatchdogTimer);
    wsWatchdogTimer = window.setTimeout(() => {
      if (!disposed && !wsHasOpened) {
        pollRestSpot();
        startRestPolling();
      }
    }, 3200);

    try {
      ws = new WebSocket(currentUrl);

      ws.onopen = () => {
        if (disposed) return;
        wsHasOpened = true;
        restFailCount = 0;
        if (wsWatchdogTimer !== null) {
          window.clearTimeout(wsWatchdogTimer);
          wsWatchdogTimer = null;
        }
        const wasOfflineSim = simFallbackActive;
        stopRestPolling();
        stopSimTicks();
        if (wasOfflineSim) {
          aggBucketCandle = null;
        }
        callbacks.onStatusChange(
          'live',
          subMin
            ? `${currentUrl.includes('fstream') ? 'Binance Futures' : 'Binance'} ${timeframe} Live Ticks`
            : currentUrl.includes('fstream')
            ? 'Binance Futures Live WS'
            : currentUrl.includes('vision')
            ? 'Binance Vision Live WS'
            : 'Binance Live WebSocket',
          'live_stream'
        );

        // Keep sub-minute candle rollovers exact at 5s / 15s / 30s boundaries even during brief quiet ticks
        if (subMin && aggRollTimer === null) {
          aggRollTimer = window.setInterval(() => {
            if (disposed || !aggBucketCandle) return;
            const now = Date.now();
            const bucketOpen = Math.floor(now / stepMs) * stepMs;
            if (bucketOpen > aggBucketCandle.timeMs) {
              applyPriceToAggBucket(aggBucketCandle.close, now, 0.05, false);
            }
          }, 500);
        }
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          if (subMin) {
            const msg = JSON.parse(event.data as string) as {
              p?: string;
              q?: string;
              T?: number;
              E?: number;
              m?: boolean;
            };
            const p = msg.p ? parseFloat(msg.p) : NaN;
            if (!Number.isFinite(p) || p <= 0) return;
            const q = msg.q ? parseFloat(msg.q) : 0.25;
            const tMs = msg.T ?? msg.E ?? Date.now();
            applyPriceToAggBucket(p, tMs, Number.isFinite(q) ? q : 0.25, Boolean(msg.m));
            return;
          }

          const msg = JSON.parse(event.data as string) as {
            k?: {
              t: number;
              T: number;
              o: string;
              h: string;
              l: string;
              c: string;
              v?: string;
              V?: string;
              x: boolean;
            };
          };
          const k = msg?.k;
          if (!k) return;
          const vol = k.v ? parseFloat(k.v) : undefined;
          const buyVol = k.V ? parseFloat(k.V) : undefined;
          callbacks.onCandleTick({
            timeMs: k.t,
            closeTimeMs: k.T,
            open: Number(parseFloat(k.o).toFixed(pair.decimals)),
            high: Number(parseFloat(k.h).toFixed(pair.decimals)),
            low: Number(parseFloat(k.l).toFixed(pair.decimals)),
            close: Number(parseFloat(k.c).toFixed(pair.decimals)),
            isClosed: Boolean(k.x),
            volume: vol && Number.isFinite(vol) ? vol : undefined,
            buyVolume: buyVol && Number.isFinite(buyVol) ? buyVol : undefined,
          });
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        if (disposed) return;
        ws?.close();
      };

      ws.onclose = () => {
        if (disposed) return;
        ws = null;
        wsIndex += 1;
        if (!simFallbackActive) {
          callbacks.onStatusChange('reconnecting', 'Reconnecting Live Stream...', 'snapshot_poll');
        }
        startRestPolling();
        if (!wsHasOpened && wsIndex >= 2) {
          startSimTicks('Sim Feed (Offline Backup)');
        }
        reconnectTimer = window.setTimeout(connectBinanceWs, 4500);
      };
    } catch {
      startSimTicks('Sim Feed (Offline Backup)');
    }
  };

  if (pair.binanceFuturesSymbol || pair.binanceSymbol) {
    connectBinanceWs();
  } else if (pair.fxBase && pair.fxQuote && pair.category === 'forex') {
    pollRestSpot();
    startRestPolling();
    if (subMin) {
      // Smooth local sub-minute bar transitions between FX polls so 5s/15s/30s candles roll live
      simTimer = window.setInterval(() => {
        if (disposed) return;
        if (aggBucketCandle) {
          simCandle = aggBucketCandle;
        }
        pushSimTick(true);
      }, timeframe === '5s' ? 850 : 1200);
    }
  } else {
    startSimTicks('Sim Feed (Practice)');
  }

  return () => {
    disposed = true;
    stopRestPolling();
    stopSimTicks();
    if (aggRollTimer !== null) window.clearInterval(aggRollTimer);
    if (wsWatchdogTimer !== null) window.clearTimeout(wsWatchdogTimer);
    if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
    if (ws) {
      ws.onclose = null;
      ws.onerror = null;
      ws.close();
      ws = null;
    }
  };
}

const CURATED_MACRO_NEWS: MarketNewsItem[] = [
  {
    id: 'macro-fed-1',
    title: 'US Treasury yields steady ahead of upcoming inflation & jobs commentary',
    source: 'Macro Desk',
    publishedLabel: 'Today',
    category: 'Macro',
    impact: 'High Impact',
    sentiment: 'Neutral',
    beginnerTip:
      'Avoid oversized entries right before high-impact inflation or Fed announcements—volatility spikes can sweep tight stops.',
  },
  {
    id: 'gold-1',
    title: 'Gold (XAU/USD) holds near upper demand zone as safe-haven flows stay active',
    source: 'Metals Wire',
    publishedLabel: 'Today',
    category: 'Gold',
    impact: 'Medium',
    sentiment: 'Bullish',
    beginnerTip:
      'Wait for price to revisit a Bullish Order Block or pullback low rather than buying straight into a resistance ceiling.',
  },
  {
    id: 'fx-jpy-1',
    title: 'USD/JPY and Yen crosses react to shifting central bank rate expectations',
    source: 'FX Briefing',
    publishedLabel: 'Today',
    category: 'Forex',
    impact: 'High Impact',
    sentiment: 'Neutral',
    beginnerTip:
      'FX crosses like EUR/JPY and GBP/JPY move quickly—keep Safety Stop-Loss ON and skip high leverage during news.',
  },
  {
    id: 'idx-nas-1',
    title: 'US Tech (NAS100) & S&P 500 (SPX500) test weekly swing highs on institutional rebalancing',
    source: 'Indices Desk',
    publishedLabel: 'Today',
    category: 'Indices',
    impact: 'Medium',
    sentiment: 'Bullish',
    beginnerTip:
      'Watch for a Liquidity Sweep above prior highs before jumping in—confirm structure stays HH + HL first.',
  },
];

function classifyNewsItem(title: string): {
  category: MarketNewsItem['category'];
  impact: MarketNewsItem['impact'];
  sentiment: MarketNewsItem['sentiment'];
  beginnerTip: string;
} {
  const lower = title.toLowerCase();
  const isMacro =
    lower.includes('fed') ||
    lower.includes('inflation') ||
    lower.includes('cpi') ||
    lower.includes('rate') ||
    lower.includes('treasury') ||
    lower.includes('etf') ||
    lower.includes('sec');
  const isGold = lower.includes('gold') || lower.includes('xau') || lower.includes('silver');
  const isForex = lower.includes('dollar') || lower.includes('eur') || lower.includes('yen');
  const isIndices = lower.includes('nasdaq') || lower.includes('s&p') || lower.includes('dow') || lower.includes('stock');

  const category: MarketNewsItem['category'] = isGold
    ? 'Gold'
    : isForex
    ? 'Forex'
    : isIndices
    ? 'Indices'
    : isMacro
    ? 'Macro'
    : 'Crypto';

  const bullWords = ['surge', 'rally', 'gain', 'high', 'inflow', 'adopt', 'approve', 'rise', 'jump', 'bull'];
  const bearWords = ['drop', 'fall', 'crash', 'hack', 'warn', 'ban', 'outflow', 'slump', 'fear', 'bear'];

  const bullScore = bullWords.filter((w) => lower.includes(w)).length;
  const bearScore = bearWords.filter((w) => lower.includes(w)).length;
  const sentiment: MarketNewsItem['sentiment'] =
    bullScore > bearScore ? 'Bullish' : bearScore > bullScore ? 'Bearish' : 'Neutral';

  const impact: MarketNewsItem['impact'] =
    isMacro || bullScore >= 2 || bearScore >= 2 ? 'High Impact' : 'Medium';

  const beginnerTip =
    impact === 'High Impact'
      ? 'Avoid oversized entries right around high-impact news; wait for a clean BOS and keep Safety Stop-Loss armed.'
      : sentiment === 'Bullish'
      ? 'Positive headlines still pull back—practice patience with a Limit Buy near an Order Block instead of chasing spikes.'
      : sentiment === 'Bearish'
      ? 'Bearish headlines can trigger quick stop-hunts. Protect capital with Stop-Loss ON and wait for Lower-Low exhaustion.'
      : 'Neutral headline—focus on live chart structure (HH/HL/LH/LL) rather than reacting emotionally to noise.';

  return { category, impact, sentiment, beginnerTip };
}

function formatRelativeMinutes(publishedUnixSec: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() / 1000 - publishedUnixSec) / 60));
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export async function fetchLiveMarketNews(): Promise<MarketNewsItem[]> {
  try {
    const res = await fetchWithTimeout(
      'https://min-api.cryptocompare.com/data/v2/news/?lang=EN',
      4000
    );
    if (res.ok) {
      const json = (await res.json()) as {
        Data?: Array<{
          id: string;
          title: string;
          published_on: number;
          source_info?: { name?: string };
        }>;
      };
      const rows = json?.Data;
      if (Array.isArray(rows) && rows.length > 0) {
        const liveItems: MarketNewsItem[] = rows.slice(0, 4).map((r) => {
          const meta = classifyNewsItem(r.title);
          return {
            id: `cc-news-${r.id}`,
            title: r.title,
            source: r.source_info?.name ?? 'CryptoCompare Wire',
            publishedLabel: formatRelativeMinutes(r.published_on),
            ...meta,
          };
        });
        return [...liveItems, ...CURATED_MACRO_NEWS.slice(0, 3)];
      }
    }
  } catch {
    // Use curated fallback news
  }
  return CURATED_MACRO_NEWS;
}

export function classifyFundingRegime(ratePct: number): FundingRateRegime {
  if (ratePct < 0) return 'negative';
  if (ratePct >= 0.03) return 'extreme_high';
  if (ratePct >= 0.018) return 'elevated';
  return 'neutral';
}

export function buildFundingRateSnapshot(params: {
  pairId: PairId;
  ratePct: number;
  status: 'live' | 'sim' | 'na';
  nextFundingTimeMs?: number | null;
  sourceLabel?: string;
}): FundingRateSnapshot {
  const { pairId, ratePct, status, nextFundingTimeMs = null, sourceLabel = 'Perp Funding' } = params;
  const roundedRate = Number(ratePct.toFixed(4));

  if (status === 'na') {
    return {
      pairId,
      ratePct: 0,
      regime: 'neutral',
      status: 'na',
      nextFundingTimeMs: null,
      sourceLabel: 'Spot FX / Index',
      headline: 'No Perpetual Funding (Spot Market)',
      beginnerExplanation:
        'Funding Rates apply to Crypto Perpetual Futures (.P) and spot-linked crypto sentiment. Forex, Commodities, and Indices use swap/rollover instead.',
    };
  }

  const regime = classifyFundingRegime(roundedRate);

  if (regime === 'extreme_high') {
    return {
      pairId,
      ratePct: roundedRate,
      regime,
      status,
      nextFundingTimeMs,
      sourceLabel,
      headline: `Extreme High Funding (+${roundedRate.toFixed(4)}%) · Crowded Longs`,
      beginnerExplanation:
        'Too many traders are leveraged Long paying Shorts every 8h. When positioning gets this crowded, sudden dips ("long squeezes") happen easily—avoid chasing highs!',
    };
  }

  if (regime === 'elevated') {
    return {
      pairId,
      ratePct: roundedRate,
      regime,
      status,
      nextFundingTimeMs,
      sourceLabel,
      headline: `Elevated Funding (+${roundedRate.toFixed(4)}%) · Bullish Crowding`,
      beginnerExplanation:
        'Long traders are paying Shorts above the 0.0100% baseline. Bullish momentum is strong, so look for calm Order Block pullbacks instead of market-chasing.',
    };
  }

  if (regime === 'negative') {
    return {
      pairId,
      ratePct: roundedRate,
      regime,
      status,
      nextFundingTimeMs,
      sourceLabel,
      headline: `Negative Funding (${roundedRate.toFixed(4)}%) · Below Baseline`,
      beginnerExplanation:
        'More traders are betting Short and paying Longs. If Whales start buying here while shorts are crowded, price can snap upward quickly ("short squeeze").',
    };
  }

  return {
    pairId,
    ratePct: roundedRate,
    regime,
    status,
    nextFundingTimeMs,
    sourceLabel,
    headline: `Balanced Funding (${roundedRate >= 0 ? '+' : ''}${roundedRate.toFixed(4)}%)`,
    beginnerExplanation:
      'Funding is near the +0.0100% baseline—neither Longs nor Shorts are overly crowded, so price moves cleanly with structure.',
  };
}

export function computeSimulatedFundingRate(
  pairId: PairId,
  candles?: Candle[]
): FundingRateSnapshot {
  const pair = MARKET_PAIRS[pairId];
  if (pair.category !== 'crypto' && pair.category !== 'futures') {
    return buildFundingRateSnapshot({ pairId, ratePct: 0, status: 'na' });
  }

  // Deterministic realistic perpetual rate informed by recent candle slope so setups vary naturally
  let bias = 0;
  if (candles && candles.length >= 12) {
    const recent = candles.slice(-12);
    const first = recent[0].close || 1;
    const last = recent[recent.length - 1].close || first;
    const pctMove = (last - first) / first;
    bias = Math.max(-0.045, Math.min(0.055, pctMove * 1.4));
  } else {
    const seedVal = (hashSeed(pairId) % 100) / 100;
    // Generate realistic mix across negative, neutral, and elevated rates
    bias = seedVal < 0.25 ? -0.024 + seedVal * 0.03 : (seedVal - 0.35) * 0.045;
  }

  const ratePct = Number((0.0085 + bias).toFixed(4));
  const now = Date.now();
  const eightHoursMs = 8 * 60 * 60 * 1000;
  const nextFundingTimeMs = Math.ceil(now / eightHoursMs) * eightHoursMs;

  return buildFundingRateSnapshot({
    pairId,
    ratePct,
    status: 'sim',
    nextFundingTimeMs,
    sourceLabel: 'Sim Funding Rate',
  });
}

export async function fetchLiveFundingRates(): Promise<Partial<Record<PairId, FundingRateSnapshot>>> {
  const result: Partial<Record<PairId, FundingRateSnapshot>> = {};

  // Seed crypto & futures pairs with simulated rates first so UI always has instant coverage
  PAIR_LIST.forEach((p) => {
    if (p.category === 'crypto' || p.category === 'futures') {
      result[p.id] = computeSimulatedFundingRate(p.id);
    }
  });

  try {
    const res = await fetchWithTimeout('https://fapi.binance.com/fapi/v1/premiumIndex', 3800);
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        symbol: string;
        lastFundingRate: string;
        nextFundingTime: number;
      }>;
      if (Array.isArray(rows) && rows.length > 0) {
        PAIR_LIST.forEach((p) => {
          const sym = p.binanceFuturesSymbol ?? p.binanceSymbol;
          if (!sym || (p.category !== 'crypto' && p.category !== 'futures')) return;
          const match = rows.find((r) => r.symbol === sym);
          if (!match) return;
          const rawRate = parseFloat(match.lastFundingRate);
          if (!Number.isFinite(rawRate)) return;
          const ratePct = rawRate * 100;
          result[p.id] = buildFundingRateSnapshot({
            pairId: p.id,
            ratePct,
            status: 'live',
            nextFundingTimeMs: match.nextFundingTime || null,
            sourceLabel: p.category === 'futures' ? 'Binance Perp Live' : 'Binance Perp Ref',
          });
        });
      }
    }
  } catch {
    // Keep safe simulated fallback
  }

  return result;
}

