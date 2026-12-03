export type AppViewTab = 'home' | 'markets' | 'chart' | 'signals' | 'compete' | 'news';

export type GameMode = 'academy' | 'news' | 'black_swan';

export type ChartViewTab = 'tradingview' | 'tradecharts' | 'smart';

export type ChartStyle = 'candles' | 'line';

export type PairId =
  | 'BTC/USDT'
  | 'ETH/USDT'
  | 'SOL/USDT'
  | 'BNB/USDT'
  | 'XRP/USDT'
  | 'DOGE/USDT'
  | 'ADA/USDT'
  | 'LINK/USDT'
  | 'AVAX/USDT'
  | 'BTCUSDT.P'
  | 'ETHUSDT.P'
  | 'SOLUSDT.P'
  | 'XRPUSDT.P'
  | 'DOGEUSDT.P'
  | 'EUR/USD'
  | 'GBP/USD'
  | 'USD/JPY'
  | 'USD/CAD'
  | 'AUD/USD'
  | 'USD/CHF'
  | 'EUR/JPY'
  | 'GBP/JPY'
  | 'XAU/USD'
  | 'XAG/USD'
  | 'WTI/USD'
  | 'US30'
  | 'NAS100'
  | 'SPX500'
  | 'NIFTY 50'
  | 'BANKNIFTY'
  | 'RELIANCE'
  | 'HDFCBANK'
  | 'SENSEX'
  | 'MCX GOLD'
  | 'MCX SILVER'
  | 'MCX CRUDEOIL'
  | 'MCX NATURALGAS';

export type PairCategory =
  | 'crypto'
  | 'futures'
  | 'forex'
  | 'commodity'
  | 'index'
  | 'nse'
  | 'bse'
  | 'mcx';

export type WatchlistFilter =
  | 'all'
  | 'crypto'
  | 'futures'
  | 'forex'
  | 'nse_bse'
  | 'mcx'
  | 'commodities'
  | 'indices';

export type LeverageLevel = 1 | 3 | 5;

export type Timeframe = '5s' | '15s' | '30s' | '1m' | '5m' | '15m' | '1h' | '4h' | '1d';

export type FeedStatus = 'connecting' | 'live' | 'reconnecting' | 'error';

export type DataFreshnessMode = 'live_stream' | 'snapshot_poll' | 'simulated';

export type TickerStatus = 'live' | 'live_fx' | 'sim' | 'loading';

export interface MarketPairConfig {
  id: PairId;
  shortName: string;
  label: string;
  category: PairCategory;
  decimals: number;
  priceStep: number;
  tickSize?: number;
  currency?: 'USD' | 'INR';
  binanceSymbol?: string;
  binanceFuturesSymbol?: string;
  tvSymbol: string;
  fxBase?: string;
  fxQuote?: string;
  fallbackRefPrice: number;
}

export interface WatchlistTicker {
  pairId: PairId;
  price: number;
  change24hPct: number | null;
  high24h: number | null;
  low24h: number | null;
  status: TickerStatus;
  freshness: DataFreshnessMode;
  source: string;
  updatedAtMs: number;
}

export interface LabTier {
  level: number;
  name: string;
  badgeTitle: string;
  cost: number;
  description: string;
  perk: string;
}

export interface ChartMarker {
  type: 'buy' | 'limit_buy' | 'sell' | 'stoploss' | 'news' | 'sweep';
  label: string;
}

export interface Candle {
  index: number;
  timeMs: number;
  closeTimeMs: number;
  open: number;
  high: number;
  low: number;
  close: number;
  isClosed: boolean;
  volume?: number;
  buyVolume?: number;
}

export interface PriceMarkerPoint {
  timeMs: number;
  price: number;
  marker: ChartMarker;
}

export type StructureTag = 'H' | 'L' | 'HH' | 'HL' | 'LH' | 'LL';

export interface SwingPoint {
  id: string;
  candleIndex: number;
  timeMs: number;
  price: number;
  kind: 'high' | 'low';
  label: StructureTag;
  swept: boolean;
  broken: boolean;
}

export interface ResistanceZone {
  low: number;
  high: number;
  timeMs: number;
}

export interface LiquidityZone {
  id: string;
  kind: 'buy_side' | 'sell_side';
  level: number;
  timeMs: number;
  swept: boolean;
  sweepTimeMs?: number;
}

export interface BosEvent {
  id: string;
  direction: 'bullish' | 'bearish';
  level: number;
  tStartMs: number;
  tBreakMs: number;
  explanation: string;
}

export interface OrderBlockZone {
  id: string;
  kind: 'bullish' | 'bearish';
  low: number;
  high: number;
  timeMs: number;
  tested: boolean;
}

export interface PendingLimitOrder {
  id: string;
  targetPrice: number;
  amount: number;
  createdAtMs: number;
}

export interface NewsEvent {
  id: string;
  timeSec: number;
  headline: string;
  sourceLabel: string;
  isTrap: boolean;
  direction: 'up' | 'down';
  triggered: boolean;
}

export interface TradeRecord {
  id: string;
  type: 'BUY' | 'LIMIT_BUY' | 'SELL' | 'STOP_LOSS';
  price: number;
  shares: number;
  amount: number;
  timeMs: number;
  pnl?: number;
}

export interface RoundSummaryData {
  mode: GameMode;
  pairId: PairId;
  timeframe: Timeframe;
  startingCoins: number;
  finalCoins: number;
  roundPnl: number;
  roundPnlPct: number;
  studyBonus: number;
  earnedCoinsAdded: number;
  peakFomo: number;
  stopLossUsed: boolean;
  stopLossSaved: boolean;
  tradesCount: number;
  limitBuysFilled: number;
  sweepsObserved: number;
  bosObserved: number;
  obTestedCount: number;
  boughtAtResistance: boolean;
  badgeId: string;
  badgeTitle: string;
  line1: string;
  line2: string;
}

export interface ConfluenceCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export type SetupGrade = 'A+ Setup' | 'B Setup' | 'Wait / No Clear Setup';

export interface ConfluenceScanResult {
  grade: SetupGrade;
  score: number;
  maxScore: number;
  summaryLine: string;
  checks: ConfluenceCheckItem[];
}

export interface MarketNewsItem {
  id: string;
  title: string;
  source: string;
  publishedLabel: string;
  category: 'Crypto' | 'Macro' | 'Gold' | 'Forex' | 'Indices';
  impact: 'High Impact' | 'Medium';
  sentiment: 'Bullish' | 'Bearish' | 'Neutral';
  beginnerTip: string;
}

export type SetupSignalGrade = 'A+ Setup' | 'B+ Setup' | 'B Setup' | 'Wait / Choppy';

export type SetupDirection = 'LONG / BULLISH' | 'SHORT / BEARISH' | 'NEUTRAL / WAIT';

export type SetupFeedFilter =
  | 'all'
  | 'a_plus'
  | 'b_plus_up'
  | 'funding_whale'
  | 'institutional'
  | 'crypto_futures'
  | 'forex_gold';

export type FundingRateRegime = 'extreme_high' | 'elevated' | 'neutral' | 'negative';

export interface FundingRateSnapshot {
  pairId: PairId;
  ratePct: number; // e.g., 0.0125 means +0.0125% per 8h funding interval
  regime: FundingRateRegime;
  status: 'live' | 'sim' | 'na';
  nextFundingTimeMs: number | null;
  sourceLabel: string;
  headline: string;
  beginnerExplanation: string;
}

export interface SetupAlertItem {
  id: string;
  pairId: PairId;
  category: MarketPairConfig['category'];
  direction: SetupDirection;
  grade: SetupSignalGrade;
  score: number;
  maxScore: number;
  currentPrice: number;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLossLevel: number;
  tp1Level?: number;
  tp2Level?: number;
  fundingRatePct?: number | null;
  fundingRegime?: FundingRateRegime;
  whaleAction?: 'Whale Entry' | 'Whale Exit' | null;
  fundingWhaleConfluence?: boolean;
  dataSourceMode: DataFreshnessMode;
  sourceLabel: string;
  rationale: string;
  detectedAtMs: number;
  refreshedAtMs: number;
}

export type MentorChatPromptId =
  | 'why_grade'
  | 'stop_loss'
  | 'news_risk'
  | 'safe_entry'
  | 'funding_whale';

export interface MentorChatMessage {
  id: string;
  sender: 'mentor' | 'learner';
  title?: string;
  text: string;
  timestampMs: number;
  tone?: 'info' | 'warning' | 'positive';
}

export type HeatmapBandRole = 'High Liquidity Pool (Magnet / TP Zone)' | 'Whale Defense Wall';

export interface HeatmapBand {
  id: string;
  low: number;
  high: number;
  mid: number;
  strength: number;
  side: 'above' | 'below';
  role: HeatmapBandRole;
  label: string;
}

export interface FootprintSlice {
  priceMid: number;
  buyShare: number;
  sellShare: number;
  imbalance: 'buy' | 'sell' | 'none';
}

export interface CandleFootprint {
  candleIndex: number;
  timeMs: number;
  totalVolume: number;
  buyVolume: number;
  sellVolume: number;
  netDelta: number;
  imbalance: 'buy_imbalance' | 'sell_imbalance' | 'absorption' | 'neutral';
  slices: FootprintSlice[];
}

export type WhaleActivityKind =
  | 'whale_entry'
  | 'whale_exit'
  | 'whale_buy_wall'
  | 'whale_sell_wall'
  | 'whale_buy_absorption'
  | 'whale_sell_absorption';

export interface WhaleActivityEvent {
  id: string;
  pairId: PairId;
  kind: WhaleActivityKind;
  actionTag: 'Whale Entry' | 'Whale Exit' | 'Defense Wall';
  price: number;
  timeMs: number;
  strengthLabel: string;
  dataSourceMode: DataFreshnessMode;
  sourceLabel: string;
  headline: string;
  detail: string;
}

export interface SetupTradePlan {
  pairId: PairId;
  grade: SetupSignalGrade;
  direction: SetupDirection;
  entryLow: number;
  entryHigh: number;
  entryMid: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  rrRatio1: number;
  rrRatio2: number;
  whaleContext: string;
  fundingContext?: string;
  explanation: string;
}

export interface LoadedSetupTicket {
  pairId: PairId;
  direction: SetupDirection;
  grade: SetupSignalGrade;
  entryTarget: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  rrRatio2: number;
  autoTpEnabled: boolean;
  tp1Reached: boolean;
  loadedAtMs: number;
}

export type InstitutionalFlowAction =
  | 'Institutional Buy / Long'
  | 'Institutional Sell / Short';

export type InstitutionalFilter = 'all' | 'buy_long' | 'sell_short';

export interface InstitutionalAlertItem {
  id: string;
  pairId: PairId;
  category: MarketPairConfig['category'];
  action: InstitutionalFlowAction;
  zoneLabel: string;
  priceLevel: number;
  zoneLow: number;
  zoneHigh: number;
  estimatedNotionalLabel: string;
  volumeMultipleLabel: string;
  triggerCue: string;
  beginnerNote: string;
  dataSourceMode: DataFreshnessMode;
  sourceLabel: string;
  timestampMs: number;
}

export interface HighlightedChartLevel {
  pairId: PairId;
  price: number;
  low?: number;
  high?: number;
  label: string;
  tone: 'bull' | 'bear';
  timeMs?: number;
}

export type TrendBias = 'Bullish' | 'Bearish' | 'Range';

export interface HtfTimeframeSummary {
  timeframe: '1h' | '4h';
  bias: TrendBias;
  changePct: number;
  label: string;
}

export interface HtfBiasAnalysis {
  h1: HtfTimeframeSummary;
  h4: HtfTimeframeSummary;
  overallBias: TrendBias;
  alignment: 'Aligned with HTF' | 'Mixed HTF' | 'Counter-Trend Caution';
  summaryText: string;
}

export type RiskSizeMode = 'pct' | 'fixed';

export interface CustomRiskConfig {
  enabled: boolean;
  slPriceInput: string;
  tp1PriceInput: string;
  tp2PriceInput: string;
  riskMode: RiskSizeMode;
  riskPct: number;
  riskFixedCoins: number;
}

export interface RiskCalculationPreview {
  valid: boolean;
  errorMsg?: string;
  entryPrice: number;
  stopLossPrice: number;
  tp1Price: number;
  tp2Price: number;
  riskBudgetCoins: number;
  positionMarginCoins: number;
  positionNotionalCoins: number;
  estimatedUnits: number;
  slDistancePct: number;
  lossAtSlCoins: number;
  profitAtTp1Coins: number;
  profitAtTp2Coins: number;
  rrRatio1: number;
  rrRatio2: number;
}

export interface SessionVolatilityContext {
  sessionName: string;
  overlapNote: string;
  volatilityLevel: 'Normal' | 'Elevated' | 'High Volatility Spike';
  atrPct: number;
  latestBarMultiple: number;
  volatilityAdvice: string;
}

export type JournalExitReason =
  | 'Manual Close'
  | 'Partial TP 50%'
  | 'Take-Profit TP1'
  | 'Take-Profit TP2'
  | 'Safety Stop-Loss'
  | 'Custom Stop-Loss'
  | 'Breakeven / Trail SL'
  | 'Pair Switch Close';

export interface TradeJournalEntry {
  id: string;
  pairId: PairId;
  timeframe: Timeframe;
  direction: 'LONG';
  setupGrade: SetupSignalGrade | 'Unrated';
  entryPrice: number;
  exitPrice: number;
  rrRatioLabel: string;
  pnlCoins: number;
  pnlPct: number;
  leverage: LeverageLevel;
  exitReason: JournalExitReason;
  mistakes: string[];
  timestampMs: number;
}

export type ExperienceViewMode = 'beginner' | 'pro';

export type DrillScenarioId =
  | 'sweep_trap'
  | 'bull_ob_pullback'
  | 'funding_whale_confluence'
  | 'high_vol_spike';

export interface ScenarioDrillConfig {
  id: DrillScenarioId;
  title: string;
  badgeLabel: string;
  pairId: PairId;
  timeframe: Timeframe;
  difficulty: 'Beginner' | 'Intermediate' | 'Pro Discipline';
  goalSummary: string;
  beginnerRule: string;
  rewardMaxCoins: number;
}

export interface ScenarioDrillRuleResult {
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  detail: string;
}

export interface ScenarioDrillResult {
  scenarioId: DrillScenarioId;
  title: string;
  pairId: PairId;
  score: number;
  letterGrade: 'S' | 'A' | 'B' | 'C';
  earnedCoinsReward: number;
  pnlCoins: number;
  tradesExecuted: number;
  stopLossUsed: boolean;
  fomoPeak: number;
  boughtAtResistance: boolean;
  rules: ScenarioDrillRuleResult[];
  takeaway: string;
}

export interface TesterFeedbackNote {
  tags: string[];
  whatFeltEasy: string;
  whatFeltConfusing: string;
  updatedAtMs: number;
}

export type TraderStyleId =
  | 'beginner'
  | 'scalper'
  | 'day_trader'
  | 'swing_trader'
  | 'competition';

export interface TraderStyleProfile {
  id: TraderStyleId;
  name: string;
  shortLabel: string;
  tagline: string;
  recommendedTimeframes: Timeframe[];
  defaultTimeframe: Timeframe;
  slPresetPct: number;
  tp1PresetPct: number;
  tp2PresetPct: number;
  defaultDrawdownLimitPct: number;
  preferredViewMode: ExperienceViewMode;
  checklistFocus: string;
  mentorHint: string;
  highlights: string[];
}

export type CompetitionChallengeId =
  | 'consistency_low_dd'
  | 'vol_survival'
  | 'rr_discipline';

export interface CompetitionChallengeConfig {
  id: CompetitionChallengeId;
  title: string;
  badgeLabel: string;
  targetReturnPct: number;
  maxDrawdownPct: number;
  minTrades: number;
  minAvgRr: number;
  maxLeverage: LeverageLevel;
  description: string;
  ruleSummary: string;
  rewardCoins: number;
}

export interface CompetitionReadinessReport {
  overallScore: number;
  readinessTier: 'Challenge Ready' | 'Developing Consistency' | 'Needs Risk Guardrails';
  subScores: {
    stopLossDiscipline: number;
    drawdownControl: number;
    rrQuality: number;
    fomoControl: number;
  };
  avgPlannedRr: number;
  slUsagePct: number;
  tips: string[];
}

export interface CompetitionDebriefResult {
  challengeId: CompetitionChallengeId;
  title: string;
  passed: boolean;
  readinessScore: number;
  pnlCoins: number;
  pnlPct: number;
  maxDrawdownObservedPct: number;
  avgRrObserved: number;
  tradesCount: number;
  earnedCoinsAdded: number;
  topStrengths: string[];
  topMistakes: string[];
  nextRoundFocus: string;
}

export interface DailyDrawdownGuardState {
  limitPct: number;
  sessionPeakEquity: number;
  currentDrawdownPct: number;
  currentDrawdownCoins: number;
  status: 'safe' | 'warning' | 'breached';
}

export type IndicatorType =
  | 'ema'
  | 'sma'
  | 'rsi'
  | 'macd'
  | 'bollinger'
  | 'vwap'
  | 'supertrend'
  | 'volume';

export interface ChartIndicator {
  id: string;
  type: IndicatorType;
  visible: boolean;
  color: string;
  secondaryColor?: string;
  period?: number;
  stdDev?: number;
  fastPeriod?: number;
  slowPeriod?: number;
  signalPeriod?: number;
  multiplier?: number;
}

export type ChartLayoutMode = 1 | 2 | 4 | 8;

export interface ChartPaneConfig {
  id: string;
  pairId: PairId;
  timeframe: Timeframe;
  chartStyle: ChartStyle;
  indicators: ChartIndicator[];
}

