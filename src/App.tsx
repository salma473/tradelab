// TradeLab Practice Workspace — deployment sync trigger
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowRightToLine,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  CandlestickChart,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Crosshair,
  Eye,
  Flame,
  Gauge,
  Globe,
  HelpCircle,
  Home,
  Layers,
  LayoutGrid,
  Newspaper,
  Pause,
  Play,
  Radar,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  SlidersHorizontal,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BadgeEmblem, LabTierIcon } from './components/BadgeEmblem';
import { DrillsAndCompeteView } from './components/DrillsAndCompeteView';
import { IndicatorManagerModal } from './components/IndicatorManagerModal';
import { InstitutionalFlowPanel } from './components/InstitutionalFlowPanel';
import { LightweightCandlestickChart } from './components/LightweightCandlestickChart';
import { LiveSetupFeedPanel } from './components/LiveSetupFeedPanel';
import { MultiChartPane } from './components/MultiChartPane';
import { PriceChart } from './components/PriceChart';
import { TesterFeedbackCard } from './components/TesterFeedbackCard';
import { TradeJournalPanel } from './components/TradeJournalPanel';
import { TraderStyleSelector } from './components/TraderStyleSelector';
import { TradingViewChart } from './components/TradingViewChart';
import tradeLabLogoUrl from './assets/images/tradelab_shield_logo_1796031292655.jpg';
import {
  analyzeHtfBias,
  analyzeLiveMarketStructure,
  analyzeOrderflowSuite,
  buildCompetitionDebrief,
  buildMentorChatReply,
  buildRoundSummary,
  buildSetupTradePlan,
  calculateRiskPlanMetrics,
  COMPETITION_CHALLENGES,
  computeCompetitionReadiness,
  detectInstitutionalFlowAlerts,
  evaluateLiveSetupSignal,
  evaluateScenarioDrillScore,
  evaluateSetupConfluence,
  generateNewsPromptsForSession,
  generateScenarioReplayCandles,
  getMarketSessionContext,
  LAB_TIERS,
  MODE_CONFIGS,
  SCENARIO_DRILLS,
  STOP_LOSS_PCT,
  TRADE_ALLOCATION,
  TRADER_STYLE_PROFILES,
} from './gameEngine';
import {
  computeSimulatedFundingRate,
  fetchLiveFundingRates,
  fetchLiveMarketNews,
  fetchLiveWatchlistTickers,
  fetchRealHistoricalCandles,
  formatAgeCompact,
  formatFreshnessLabel,
  formatPairPrice,
  MARKET_PAIRS,
  PAIR_LIST,
  subscribeLiveMarketStream,
  TIMEFRAME_OPTIONS,
} from './marketFeed';
import { soundFX } from './sound';
import {
  AppViewTab,
  Candle,
  ChartIndicator,
  ChartLayoutMode,
  ChartPaneConfig,
  ChartStyle,
  ChartViewTab,
  CompetitionChallengeId,
  CompetitionDebriefResult,
  CustomRiskConfig,
  DailyDrawdownGuardState,
  DataFreshnessMode,
  DrillScenarioId,
  ExperienceViewMode,
  FeedStatus,
  FundingRateSnapshot,
  GameMode,
  HighlightedChartLevel,
  InstitutionalAlertItem,
  InstitutionalFilter,
  JournalExitReason,
  LeverageLevel,
  LoadedSetupTicket,
  MarketNewsItem,
  MentorChatMessage,
  MentorChatPromptId,
  NewsEvent,
  PairId,
  PendingLimitOrder,
  PriceMarkerPoint,
  RiskSizeMode,
  RoundSummaryData,
  ScenarioDrillResult,
  SetupAlertItem,
  SetupFeedFilter,
  SetupSignalGrade,
  SetupTradePlan,
  Timeframe,
  TradeJournalEntry,
  TradeRecord,
  TraderStyleId,
  WatchlistFilter,
  WatchlistTicker,
  WhaleActivityEvent,
} from './types';

interface SavedProgress {
  labCoins: number;
  earnedCoins: number;
  labLevel: number;
  roundsPlayed: number;
  earnedBadges: Array<{ id: string; title: string; count: number }>;
}

const STORAGE_KEY = 'tradelab_progress_v1';
const JOURNAL_STORAGE_KEY = 'tradelab_journal_v1';
const VIEW_MODE_STORAGE_KEY = 'tradelab_view_mode_v1';
const TRADER_STYLE_STORAGE_KEY = 'tradelab_trader_style_v1';

function loadViewMode(): ExperienceViewMode {
  try {
    const raw = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return raw === 'pro' ? 'pro' : 'beginner';
  } catch {
    return 'beginner';
  }
}

function loadTraderStyle(): TraderStyleId {
  try {
    const raw = localStorage.getItem(TRADER_STYLE_STORAGE_KEY);
    if (
      raw === 'beginner' ||
      raw === 'scalper' ||
      raw === 'day_trader' ||
      raw === 'swing_trader' ||
      raw === 'competition'
    ) {
      return raw;
    }
    return 'beginner';
  } catch {
    return 'beginner';
  }
}

const DEFAULT_PROGRESS: SavedProgress = {
  labCoins: 10000,
  earnedCoins: 0,
  labLevel: 1,
  roundsPlayed: 0,
  earnedBadges: [],
};

function loadJournal(): TradeJournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TradeJournalEntry[]).slice(0, 120) : [];
  } catch {
    return [];
  }
}

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      labCoins: typeof parsed.labCoins === 'number' && parsed.labCoins >= 1000 ? parsed.labCoins : 10000,
      earnedCoins: typeof parsed.earnedCoins === 'number' && parsed.earnedCoins >= 0 ? parsed.earnedCoins : 0,
      labLevel: typeof parsed.labLevel === 'number' && parsed.labLevel >= 1 && parsed.labLevel <= 4 ? parsed.labLevel : 1,
      roundsPlayed: typeof parsed.roundsPlayed === 'number' ? parsed.roundsPlayed : 0,
      earnedBadges: Array.isArray(parsed.earnedBadges) ? parsed.earnedBadges : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function formatMoney(val: number): string {
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatLiveDateTime(now: Date): string {
  const datePart = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export default function App() {
  const initialProgress = useMemo(() => loadProgress(), []);
  const defaultPairId: PairId = 'BTC/USDT';

  // Persistent progression
  const [labCoins, setLabCoins] = useState<number>(initialProgress.labCoins);
  const [earnedCoins, setEarnedCoins] = useState<number>(initialProgress.earnedCoins);
  const [labLevel, setLabLevel] = useState<number>(initialProgress.labLevel);
  const [roundsPlayed, setRoundsPlayed] = useState<number>(initialProgress.roundsPlayed);
  const [earnedBadges, setEarnedBadges] = useState<Array<{ id: string; title: string; count: number }>>(
    initialProgress.earnedBadges
  );

  // Live clock for "LIVE MARKET • [Current Date & Time]"
  const [nowClock, setNowClock] = useState<Date>(() => new Date());

  // Pair, Timeframe, View Tab & Live Feed state
  const [selectedPairId, setSelectedPairId] = useState<PairId>(defaultPairId);
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [chartViewTab, setChartViewTab] = useState<ChartViewTab>('tradecharts');
  const [feedStatus, setFeedStatus] = useState<FeedStatus>('connecting');
  const [feedFreshness, setFeedFreshness] = useState<DataFreshnessMode>('snapshot_poll');
  const [feedLastUpdatedMs, setFeedLastUpdatedMs] = useState<number>(() => Date.now());
  const [feedSourceName, setFeedSourceName] = useState<string>('Connecting to Binance Live...');
  const [feedError, setFeedError] = useState<string | null>(null);
  const [watchlistTickers, setWatchlistTickers] = useState<Partial<Record<PairId, WatchlistTicker>>>({});
  const [watchlistFilter, setWatchlistFilter] = useState<WatchlistFilter>('all');
  const [watchlistQuery, setWatchlistQuery] = useState<string>('');
  const [marketNews, setMarketNews] = useState<MarketNewsItem[]>([]);
  const [fundingRates, setFundingRates] = useState<Partial<Record<PairId, FundingRateSnapshot>>>({});
  const [newsFilter, setNewsFilter] = useState<'all' | 'relevant'>('all');
  const [setupFeedFilter, setSetupFeedFilter] = useState<SetupFeedFilter>('all');
  const [setupAlerts, setSetupAlerts] = useState<SetupAlertItem[]>([]);
  const [liveFlowAlerts, setLiveFlowAlerts] = useState<WhaleActivityEvent[]>([]);
  const [institutionalFilter, setInstitutionalFilter] = useState<InstitutionalFilter>('all');
  const [institutionalAlerts, setInstitutionalAlerts] = useState<InstitutionalAlertItem[]>([]);
  const [signalsSubTab, setSignalsSubTab] = useState<
    'all' | 'setups' | 'whales' | 'institutions' | 'funding'
  >('all');
  const [highlightedLevel, setHighlightedLevel] = useState<HighlightedChartLevel | null>(null);
  const [scannedPairCount, setScannedPairCount] = useState<number>(0);
  const [mentorMessages, setMentorMessages] = useState<MentorChatMessage[]>([
    {
      id: 'mentor-welcome',
      sender: 'mentor',
      title: 'Live Setup Feed & Practice Guide',
      text: `Scanning all ${PAIR_LIST.length} markets (Crypto, NSE/BSE, MCX, Forex & Indices) for Structure, Funding Rates, and Large-Flow volume cues. Every card clearly shows whether its feed is Live Stream, Snapshot / Delayed, or Simulated.`,
      timestampMs: Date.now(),
      tone: 'info',
    },
  ]);

  const pairCandlesCacheRef = useRef<Partial<Record<PairId, Candle[]>>>({});
  const pairSourceMetaRef = useRef<
    Partial<Record<PairId, { freshness: DataFreshnessMode; sourceName: string; updatedAtMs: number }>>
  >({});
  const fundingRatesRef = useRef<Partial<Record<PairId, FundingRateSnapshot>>>({});
  const setupSignalsMapRef = useRef<Partial<Record<PairId, SetupAlertItem>>>({});
  const liveFlowMapRef = useRef<Partial<Record<PairId, WhaleActivityEvent[]>>>({});
  const institutionalMapRef = useRef<Partial<Record<PairId, InstitutionalAlertItem[]>>>({});
  const seenWhaleIdsRef = useRef<Set<string>>(new Set());
  const seenFundingAlertKeysRef = useRef<Set<string>>(new Set());

  const selectedPair = MARKET_PAIRS[selectedPairId];

  // UI, App Navigation & Chart Pan/Zoom state
  const [activeTab, setActiveTab] = useState<AppViewTab>('home');
  const [mode, setMode] = useState<GameMode>('academy');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('candles');
  const [chartLayout, setChartLayout] = useState<ChartLayoutMode>(1);
  const [primaryIndicators, setPrimaryIndicators] = useState<ChartIndicator[]>([]);
  const [multiPanes, setMultiPanes] = useState<ChartPaneConfig[]>([
    { id: 'pane-1', pairId: 'BTC/USDT', timeframe: '15m', chartStyle: 'candles', indicators: [] },
    { id: 'pane-2', pairId: 'ETH/USDT', timeframe: '5m', chartStyle: 'candles', indicators: [] },
    { id: 'pane-3', pairId: 'SOL/USDT', timeframe: '5s', chartStyle: 'candles', indicators: [] },
    { id: 'pane-4', pairId: 'NIFTY 50', timeframe: '5m', chartStyle: 'candles', indicators: [] },
    { id: 'pane-5', pairId: 'BANKNIFTY', timeframe: '15s', chartStyle: 'candles', indicators: [] },
    { id: 'pane-6', pairId: 'SENSEX', timeframe: '15m', chartStyle: 'candles', indicators: [] },
    { id: 'pane-7', pairId: 'MCX GOLD', timeframe: '15m', chartStyle: 'candles', indicators: [] },
    { id: 'pane-8', pairId: 'MCX CRUDEOIL', timeframe: '5m', chartStyle: 'candles', indicators: [] },
  ]);
  const [focusedPaneId, setFocusedPaneId] = useState<string>('pane-1');
  const [indicatorModalTarget, setIndicatorModalTarget] = useState<'primary' | string | null>(null);
  const [showOverlays, setShowOverlays] = useState<boolean>(true);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [showFootprint, setShowFootprint] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showBadgesModal, setShowBadgesModal] = useState<boolean>(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);
  const [logoImgFailed, setLogoImgFailed] = useState<boolean>(false);
  const [splashPhase, setSplashPhase] = useState<'visible' | 'fading' | 'done'>(() => {
    try {
      return sessionStorage.getItem('tradelab_splash_seen_v1') === '1' ? 'done' : 'visible';
    } catch {
      return 'visible';
    }
  });
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(64);
  const [panOffset, setPanOffset] = useState<number>(0);

  // Real Live Candles & Markers
  const [candles, setCandles] = useState<Candle[]>([]);
  const candlesRef = useRef<Candle[]>([]);
  const selectedPairIdRef = useRef<PairId>(defaultPairId);
  const [h1Candles, setH1Candles] = useState<Candle[]>([]);
  const [h4Candles, setH4Candles] = useState<Candle[]>([]);
  const [tradeMarkers, setTradeMarkers] = useState<PriceMarkerPoint[]>([]);
  const [currentPrice, setCurrentPrice] = useState<number>(0);

  // Live Virtual Trading state (with 1x / 3x / 5x Futures Leverage Practice + Loaded Setup Ticket + Advanced Risk Controls)
  const [sessionStartCoins, setSessionStartCoins] = useState<number>(initialProgress.labCoins);
  const [sessionElapsedSec, setSessionElapsedSec] = useState<number>(0);
  const [cashBalance, setCashBalance] = useState<number>(initialProgress.labCoins);
  const [leverage, setLeverage] = useState<LeverageLevel>(1);
  const [marginUsed, setMarginUsed] = useState<number>(0);
  const [sharesHeld, setSharesHeld] = useState<number>(0);
  const [entryPrice, setEntryPrice] = useState<number | null>(null);
  const [stopLossEnabled, setStopLossEnabled] = useState<boolean>(false);
  const [stopLossPrice, setStopLossPrice] = useState<number | null>(null);
  const [limitTargetInput, setLimitTargetInput] = useState<number>(0);
  const [pendingLimit, setPendingLimit] = useState<PendingLimitOrder | null>(null);
  const [loadedSetupTicket, setLoadedSetupTicket] = useState<LoadedSetupTicket | null>(null);
  const [inspectedAlertSignal, setInspectedAlertSignal] = useState<SetupAlertItem | null>(null);
  const [advancedRiskOpen, setAdvancedRiskOpen] = useState<boolean>(false);
  const [customRisk, setCustomRisk] = useState<CustomRiskConfig>({
    enabled: false,
    slPriceInput: '',
    tp1PriceInput: '',
    tp2PriceInput: '',
    riskMode: 'pct',
    riskPct: 2,
    riskFixedCoins: 100,
  });
  const [journalEntries, setJournalEntries] = useState<TradeJournalEntry[]>(() => loadJournal());
  const [newsSubTab, setNewsSubTab] = useState<'lab' | 'journal'>('lab');
  const [viewMode, setViewMode] = useState<ExperienceViewMode>(() => loadViewMode());
  const [traderStyleId, setTraderStyleId] = useState<TraderStyleId>(() => loadTraderStyle());
  const [dailyDrawdownLimitPct, setDailyDrawdownLimitPct] = useState<number>(() => {
    const style = loadTraderStyle();
    return (
      TRADER_STYLE_PROFILES.find((p) => p.id === style)?.defaultDrawdownLimitPct ?? 5
    );
  });
  const [sessionPeakEquity, setSessionPeakEquity] = useState<number>(initialProgress.labCoins);
  const [activeChallengeId, setActiveChallengeId] = useState<CompetitionChallengeId | null>(null);
  const [challengeStartMs, setChallengeStartMs] = useState<number>(0);
  const [challengePeakEquity, setChallengePeakEquity] = useState<number>(10000);
  const [challengeMaxDrawdownPct, setChallengeMaxDrawdownPct] = useState<number>(0);
  const [challengeTradesCount, setChallengeTradesCount] = useState<number>(0);
  const [challengeMaxLevUsed, setChallengeMaxLevUsed] = useState<LeverageLevel>(1);
  const [challengeStopLossMissingCount, setChallengeStopLossMissingCount] = useState<number>(0);
  const [challengeHistory, setChallengeHistory] = useState<CompetitionDebriefResult[]>([]);
  const [challengeDebrief, setChallengeDebrief] = useState<CompetitionDebriefResult | null>(null);
  const activeChallengeIdRef = useRef<CompetitionChallengeId | null>(null);
  const [activeDrillId, setActiveDrillId] = useState<DrillScenarioId | null>(null);
  const [drillAllCandles, setDrillAllCandles] = useState<Candle[]>([]);
  const [drillCursor, setDrillCursor] = useState<number>(24);
  const [drillPlaying, setDrillPlaying] = useState<boolean>(false);
  const [drillSpeed, setDrillSpeed] = useState<1 | 2>(1);
  const [drillFundingOverride, setDrillFundingOverride] = useState<FundingRateSnapshot | null>(null);
  const [drillResult, setDrillResult] = useState<ScenarioDrillResult | null>(null);
  const [showDrillMenu, setShowDrillMenu] = useState<boolean>(false);
  const activeDrillIdRef = useRef<DrillScenarioId | null>(null);
  const liveSnapshotRef = useRef<{
    pairId: PairId;
    timeframe: Timeframe;
    cashBalance: number;
    startingCoins: number;
    leverage: LeverageLevel;
    marginUsed: number;
    sharesHeld: number;
    entryPrice: number | null;
    stopLossEnabled: boolean;
    stopLossPrice: number | null;
    stopLossUsed: boolean;
    stopLossSaved: boolean;
    pendingLimit: PendingLimitOrder | null;
    loadedSetupTicket: LoadedSetupTicket | null;
    trades: TradeRecord[];
    fomoMeter: number;
    peakFomo: number;
    boughtAtResistance: boolean;
    limitBuysFilled: number;
  } | null>(null);

  // FOMO, Alerts & Summary
  const [fomoMeter, setFomoMeter] = useState<number>(10);
  const [fomoTip, setFomoTip] = useState<string>('');
  const [activeBanner, setActiveBanner] = useState<{
    kind: 'news' | 'safety' | 'sweep' | 'bos' | 'ob' | 'limit' | 'resistance' | 'info';
    title: string;
    subtitle: string;
  } | null>(null);
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [summary, setSummary] = useState<RoundSummaryData | null>(null);

  // Mutable refs for live WebSocket callbacks without stale closures
  const sessionRef = useRef({
    pair: MARKET_PAIRS[defaultPairId],
    timeframe: '15m' as Timeframe,
    mode: 'academy' as GameMode,
    labLevel: initialProgress.labLevel,
    startingCoins: initialProgress.labCoins,
    cashBalance: initialProgress.labCoins,
    leverage: 1 as LeverageLevel,
    marginUsed: 0,
    sharesHeld: 0,
    entryPrice: null as number | null,
    currentPrice: 0,
    stopLossEnabled: false,
    stopLossPrice: null as number | null,
    stopLossUsed: false,
    stopLossSaved: false,
    slProtectionKind: 'safety' as 'safety' | 'custom' | 'breakeven' | 'trail',
    customTp1: null as number | null,
    customTp2: null as number | null,
    customTp1Hit: false,
    activeEntrySetupGrade: 'Unrated' as SetupSignalGrade | 'Unrated',
    activeEntryRrLabel: 'Default (-5% SL)',
    activeEntryMistakes: [] as string[],
    pendingLimit: null as PendingLimitOrder | null,
    loadedSetupTicket: null as LoadedSetupTicket | null,
    limitBuysFilled: 0,
    fomoMeter: 10,
    peakFomo: 10,
    lastTradeMs: 0,
    fellForTrap: false,
    boughtAtResistance: false,
    activeTrapWindowUntilMs: 0,
    resistanceWarnedAtMs: 0,
    lastSweepMsg: null as string | null,
    lastBosMsg: null as string | null,
    trades: [] as TradeRecord[],
    newsPrompts: [] as NewsEvent[],
    sessionStartMs: Date.now(),
  });

  // Once-per-session 1.5–1.85s launch splash fade transition
  useEffect(() => {
    if (splashPhase !== 'visible') return;
    const fadeTimer = window.setTimeout(() => {
      setSplashPhase('fading');
      try {
        sessionStorage.setItem('tradelab_splash_seen_v1', '1');
      } catch {
        // Ignore restricted storage
      }
    }, 1500);
    const doneTimer = window.setTimeout(() => {
      setSplashPhase('done');
    }, 1850);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [splashPhase]);

  // Live 1-second clock + FOMO cooldown + News & Rumor prompt ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setNowClock(now);
      const s = sessionRef.current;
      const elapsed = Math.floor((now.getTime() - s.sessionStartMs) / 1000);
      setSessionElapsedSec(elapsed);

      // FOMO steady cooldown
      const cooldown = s.labLevel >= 4 ? 7 : s.labLevel >= 3 ? 6 : 5;
      s.fomoMeter = Math.max(0, s.fomoMeter - cooldown);
      if (s.fomoMeter < 55) setFomoTip('');
      setFomoMeter(Math.round(s.fomoMeter));

      // News & Rumor prompt check
      if (s.mode === 'news') {
        for (const ev of s.newsPrompts) {
          if (!ev.triggered && elapsed >= ev.timeSec) {
            ev.triggered = true;
            soundFX.news();
            if (ev.isTrap) {
              s.activeTrapWindowUntilMs = Date.now() + 8000;
            }
            setActiveBanner({
              kind: 'news',
              title: ev.headline,
              subtitle: ev.sourceLabel,
            });
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Live Market Watchlist 24h Ticker + FX/Gold Reference Polling
  const refreshWatchlist = useCallback(() => {
    fetchLiveWatchlistTickers()
      .then((tickers) => {
        setWatchlistTickers(tickers);
      })
      .catch(() => {
        // Ignore transient poll errors
      });
  }, []);

  useEffect(() => {
    refreshWatchlist();
    const id = window.setInterval(refreshWatchlist, 12_000);
    return () => window.clearInterval(id);
  }, [refreshWatchlist]);

  // Latest Market News & Sentiment Feed polling
  const refreshNews = useCallback(() => {
    fetchLiveMarketNews()
      .then((items) => setMarketNews(items))
      .catch(() => {
        // Ignore transient news error
      });
  }, []);

  useEffect(() => {
    refreshNews();
    const id = window.setInterval(refreshNews, 60_000);
    return () => window.clearInterval(id);
  }, [refreshNews]);

  // Perpetual Funding Rates polling (Binance Futures live + safe simulated fallback)
  const refreshFundingRates = useCallback(() => {
    fetchLiveFundingRates()
      .then((rates) => {
        fundingRatesRef.current = rates;
        setFundingRates(rates);
      })
      .catch(() => {
        // Keep cached/fallback rates
      });
  }, []);

  useEffect(() => {
    refreshFundingRates();
    const id = window.setInterval(refreshFundingRates, 30_000);
    return () => window.clearInterval(id);
  }, [refreshFundingRates]);

  // Persist Lab progression
  useEffect(() => {
    try {
      const payload: SavedProgress = {
        labCoins,
        earnedCoins,
        labLevel,
        roundsPlayed,
        earnedBadges,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [labCoins, earnedCoins, labLevel, roundsPlayed, earnedBadges]);

  // Persist Trade Journal entries
  useEffect(() => {
    try {
      localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(journalEntries.slice(0, 120)));
    } catch {
      // Ignore storage errors
    }
  }, [journalEntries]);

  // Persist View Mode (Beginner vs Pro)
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // Ignore storage errors
    }
  }, [viewMode]);

  // Persist Trader Style Profile
  useEffect(() => {
    try {
      localStorage.setItem(TRADER_STYLE_STORAGE_KEY, traderStyleId);
    } catch {
      // Ignore storage errors
    }
  }, [traderStyleId]);

  useEffect(() => {
    activeDrillIdRef.current = activeDrillId;
  }, [activeDrillId]);

  useEffect(() => {
    activeChallengeIdRef.current = activeChallengeId;
  }, [activeChallengeId]);

  useEffect(() => {
    candlesRef.current = candles;
  }, [candles]);

  useEffect(() => {
    selectedPairIdRef.current = selectedPairId;
  }, [selectedPairId]);

  // Fetch Higher-Timeframe (1H & 4H) candles for Multi-Timeframe Bias Badge
  useEffect(() => {
    if (activeDrillId !== null) return;
    let active = true;
    const pairId = selectedPairId;

    const loadHtf = async () => {
      try {
        const [r1, r4] = await Promise.all([
          timeframe === '1h' && candles.length >= 14
            ? Promise.resolve({ candles })
            : fetchRealHistoricalCandles(pairId, '1h'),
          timeframe === '4h' && candles.length >= 14
            ? Promise.resolve({ candles })
            : fetchRealHistoricalCandles(pairId, '4h'),
        ]);
        if (!active) return;
        setH1Candles(r1.candles);
        setH4Candles(r4.candles);
      } catch {
        // Keep prior HTF data cleanly
      }
    };

    void loadHtf();
    const id = window.setInterval(() => void loadHtf(), 90_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [selectedPairId, timeframe, candles.length, activeDrillId]);

  const appendJournalEntry = useCallback(
    (params: {
      pairId: PairId;
      timeframe: Timeframe;
      setupGrade: SetupSignalGrade | 'Unrated';
      entryPrice: number;
      exitPrice: number;
      rrRatioLabel: string;
      pnlCoins: number;
      marginBase: number;
      leverage: LeverageLevel;
      exitReason: JournalExitReason;
      mistakes: string[];
    }) => {
      if (activeDrillIdRef.current !== null) return;
      const pnlPct =
        params.marginBase > 0 ? Number(((params.pnlCoins / params.marginBase) * 100).toFixed(2)) : 0;
      const entry: TradeJournalEntry = {
        id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pairId: params.pairId,
        timeframe: params.timeframe,
        direction: 'LONG',
        setupGrade: params.setupGrade,
        entryPrice: params.entryPrice,
        exitPrice: params.exitPrice,
        rrRatioLabel: params.rrRatioLabel,
        pnlCoins: Number(params.pnlCoins.toFixed(2)),
        pnlPct,
        leverage: params.leverage,
        exitReason: params.exitReason,
        mistakes: params.mistakes,
        timestampMs: Date.now(),
      };
      setJournalEntries((prev) => [entry, ...prev].slice(0, 120));
    },
    []
  );

  const currentTier = useMemo(
    () => LAB_TIERS.find((t) => t.level === labLevel) ?? LAB_TIERS[0],
    [labLevel]
  );

  const nextTier = useMemo(
    () => LAB_TIERS.find((t) => t.level === labLevel + 1) ?? null,
    [labLevel]
  );

  const triggerScreenShake = useCallback(() => {
    setIsShaking(true);
    window.setTimeout(() => setIsShaking(false), 380);
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundFX.enabled = next;
  };

  // Real-time Smart Money & Orderflow Analysis directly on the live candles!
  const structure = useMemo(
    () => analyzeLiveMarketStructure(selectedPair, candles),
    [selectedPair, candles]
  );

  const orderflow = useMemo(
    () =>
      analyzeOrderflowSuite(selectedPair, candles, structure, {
        dataSourceMode: activeDrillId !== null ? 'simulated' : feedFreshness,
        sourceLabel:
          activeDrillId !== null
            ? 'Scenario Replay Flow'
            : feedFreshness === 'live_stream'
            ? 'Live Exchange Volume'
            : feedFreshness === 'snapshot_poll'
            ? 'Snapshot Volume/Price'
            : 'Simulated Flow Cue',
      }),
    [selectedPair, candles, structure, activeDrillId, feedFreshness]
  );

  const activeFunding = useMemo<FundingRateSnapshot | null>(() => {
    if (activeDrillId !== null && drillFundingOverride) {
      return drillFundingOverride;
    }
    if (selectedPair.category !== 'crypto' && selectedPair.category !== 'futures') {
      return null;
    }
    const fetched = fundingRates[selectedPairId];
    if (fetched && fetched.status === 'live') return fetched;
    if (candles.length >= 12) {
      return computeSimulatedFundingRate(selectedPairId, candles);
    }
    return fetched ?? computeSimulatedFundingRate(selectedPairId);
  }, [activeDrillId, drillFundingOverride, selectedPair.category, selectedPairId, fundingRates, candles]);

  // Post newly detected Whale Entry/Exit or Large-Flow volume spike alerts into Signal Chat automatically
  useEffect(() => {
    const latestWhale = orderflow.latestWhaleAlert;
    if (!latestWhale || seenWhaleIdsRef.current.has(latestWhale.id)) return;
    seenWhaleIdsRef.current.add(latestWhale.id);

    const isPositive =
      latestWhale.actionTag === 'Whale Entry' ||
      latestWhale.kind === 'whale_buy_absorption' ||
      latestWhale.kind === 'whale_buy_wall';

    setMentorMessages((prev) => [
      ...prev.slice(-22),
      {
        id: `whale-chat-${latestWhale.id}`,
        sender: 'mentor',
        title: `${latestWhale.actionTag} (${latestWhale.pairId}) · ${latestWhale.strengthLabel} · ${latestWhale.sourceLabel}`,
        text: `${latestWhale.headline}. ${latestWhale.detail}`,
        timestampMs: Date.now(),
        tone: isPositive ? 'positive' : 'warning',
      },
    ]);
  }, [orderflow.latestWhaleAlert]);

  // Alert beginner when Funding Rate enters Extreme High or Negative/Below-Zero territory
  useEffect(() => {
    if (!activeFunding || activeFunding.status === 'na') return;
    if (activeFunding.regime !== 'extreme_high' && activeFunding.regime !== 'negative') return;
    const alertKey = `${activeFunding.pairId}-${activeFunding.regime}`;
    if (seenFundingAlertKeysRef.current.has(alertKey)) return;
    seenFundingAlertKeysRef.current.add(alertKey);

    setMentorMessages((prev) => [
      ...prev.slice(-22),
      {
        id: `funding-alert-${alertKey}-${Date.now()}`,
        sender: 'mentor',
        title: `Funding Alert · ${activeFunding.pairId}`,
        text: `${activeFunding.headline}. ${activeFunding.beginnerExplanation}`,
        timestampMs: Date.now(),
        tone: activeFunding.regime === 'extreme_high' ? 'warning' : 'positive',
      },
    ]);
  }, [activeFunding]);

  const syncSetupAlertsFromMap = useCallback(() => {
    const gradeRank: Record<SetupAlertItem['grade'], number> = {
      'A+ Setup': 0,
      'B+ Setup': 1,
      'B Setup': 2,
      'Wait / Choppy': 3,
    };
    const items = Object.values(setupSignalsMapRef.current).filter(
      (item): item is SetupAlertItem => Boolean(item)
    );
    items.sort((a, b) => {
      const confDiff = (b.fundingWhaleConfluence ? 1 : 0) - (a.fundingWhaleConfluence ? 1 : 0);
      const rankDiff = gradeRank[a.grade] - gradeRank[b.grade];
      if (rankDiff !== 0) return rankDiff;
      if (confDiff !== 0) return confDiff;
      if (b.score !== a.score) return b.score - a.score;
      return b.refreshedAtMs - a.refreshedAtMs;
    });
    setSetupAlerts(items);
    setScannedPairCount(items.length);
  }, []);

  const syncLiveFlowAlertsFromMap = useCallback(() => {
    const merged: WhaleActivityEvent[] = [];
    const seenIds = new Set<string>();
    for (const list of Object.values(liveFlowMapRef.current)) {
      if (!list) continue;
      for (const ev of list) {
        if (seenIds.has(ev.id)) continue;
        seenIds.add(ev.id);
        merged.push(ev);
      }
    }
    merged.sort((a, b) => {
      const aAction = a.actionTag === 'Defense Wall' ? 1 : 0;
      const bAction = b.actionTag === 'Defense Wall' ? 1 : 0;
      if (aAction !== bAction) return aAction - bAction;
      const aLive = a.dataSourceMode === 'live_stream' ? 0 : a.dataSourceMode === 'snapshot_poll' ? 1 : 2;
      const bLive = b.dataSourceMode === 'live_stream' ? 0 : b.dataSourceMode === 'snapshot_poll' ? 1 : 2;
      if (b.timeMs !== a.timeMs) return b.timeMs - a.timeMs;
      return aLive - bLive;
    });
    setLiveFlowAlerts(merged.slice(0, 28));
  }, []);

  const syncInstitutionalAlertsFromMap = useCallback(() => {
    const merged: InstitutionalAlertItem[] = [];
    const seenIds = new Set<string>();
    for (const list of Object.values(institutionalMapRef.current)) {
      if (!list) continue;
      for (const item of list) {
        if (seenIds.has(item.id)) continue;
        seenIds.add(item.id);
        merged.push(item);
      }
    }
    merged.sort((a, b) => {
      if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
      return parseFloat(b.volumeMultipleLabel) - parseFloat(a.volumeMultipleLabel);
    });
    setInstitutionalAlerts(merged.slice(0, 40));
  }, []);

  // Immediately keep the active pair's setup alert, live flow & institutional cues synced with live candles
  useEffect(() => {
    if (activeDrillId !== null || candles.length < 10) return;
    const nowMs = Date.now();
    pairCandlesCacheRef.current[selectedPairId] = candles;
    pairSourceMetaRef.current[selectedPairId] = {
      freshness: feedFreshness,
      sourceName: feedSourceName,
      updatedAtMs: nowMs,
    };
    const prev = setupSignalsMapRef.current[selectedPairId];
    const nextSig = evaluateLiveSetupSignal({
      pair: selectedPair,
      candles,
      structure,
      orderflow,
      fundingSnapshot: activeFunding,
      dataSourceMode: feedFreshness,
      sourceLabel: feedSourceName,
      timestampMs: nowMs,
    });
    if (
      prev &&
      prev.grade === nextSig.grade &&
      prev.direction === nextSig.direction &&
      prev.score === nextSig.score
    ) {
      nextSig.detectedAtMs = prev.detectedAtMs;
    }
    setupSignalsMapRef.current[selectedPairId] = nextSig;
    liveFlowMapRef.current[selectedPairId] = orderflow.whaleEvents;
    institutionalMapRef.current[selectedPairId] = detectInstitutionalFlowAlerts({
      pair: selectedPair,
      candles,
      structure,
      orderflow,
      dataSourceMode: feedFreshness,
    });
    syncSetupAlertsFromMap();
    syncLiveFlowAlertsFromMap();
    syncInstitutionalAlertsFromMap();
  }, [
    activeDrillId,
    candles,
    selectedPair,
    selectedPairId,
    structure,
    orderflow,
    activeFunding,
    feedFreshness,
    feedSourceName,
    syncSetupAlertsFromMap,
    syncLiveFlowAlertsFromMap,
    syncInstitutionalAlertsFromMap,
  ]);

  // Throttled background scanner across all 28 watchlist markets
  useEffect(() => {
    let active = true;
    let cursor = 0;

    const scanBatch = async (batchSize: number) => {
      const batch: PairId[] = [];
      for (let i = 0; i < batchSize; i++) {
        const pairCfg = PAIR_LIST[cursor % PAIR_LIST.length];
        cursor = (cursor + 1) % PAIR_LIST.length;
        if (pairCfg) batch.push(pairCfg.id);
      }

      await Promise.all(
        batch.map(async (pairId) => {
          if (!active) return;
          try {
            // Never clobber the active pair's selected timeframe / live WebSocket stream with a background 15m poll
            if (
              pairId === selectedPairIdRef.current &&
              activeDrillIdRef.current === null &&
              candlesRef.current.length >= 10
            ) {
              return;
            }
            const pairCfg = MARKET_PAIRS[pairId];
            const res = await fetchRealHistoricalCandles(pairId, '15m');
            if (!active || res.candles.length < 10) return;
            const nowMs = Date.now();
            pairCandlesCacheRef.current[pairId] = res.candles;
            pairSourceMetaRef.current[pairId] = {
              freshness: res.freshness,
              sourceName: res.sourceName,
              updatedAtMs: nowMs,
            };
            const snap = analyzeLiveMarketStructure(pairCfg, res.candles);
            const flow = analyzeOrderflowSuite(pairCfg, res.candles, snap, {
              dataSourceMode: res.freshness,
              sourceLabel:
                res.freshness === 'live_stream'
                  ? 'Live Exchange Volume'
                  : res.freshness === 'snapshot_poll'
                  ? 'Snapshot Volume/Price'
                  : 'Simulated Flow Cue',
            });
            const rateSnap =
              fundingRatesRef.current[pairId] ??
              (pairCfg.category === 'crypto' || pairCfg.category === 'futures'
                ? computeSimulatedFundingRate(pairId, res.candles)
                : null);

            const prev = setupSignalsMapRef.current[pairId];
            const nextSig = evaluateLiveSetupSignal({
              pair: pairCfg,
              candles: res.candles,
              structure: snap,
              orderflow: flow,
              fundingSnapshot: rateSnap,
              dataSourceMode: res.freshness,
              sourceLabel: res.sourceName,
              timestampMs: nowMs,
            });
            if (
              prev &&
              prev.grade === nextSig.grade &&
              prev.direction === nextSig.direction &&
              prev.score === nextSig.score
            ) {
              nextSig.detectedAtMs = prev.detectedAtMs;
            }
            setupSignalsMapRef.current[pairId] = nextSig;
            liveFlowMapRef.current[pairId] = flow.whaleEvents;
            institutionalMapRef.current[pairId] = detectInstitutionalFlowAlerts({
              pair: pairCfg,
              candles: res.candles,
              structure: snap,
              orderflow: flow,
              dataSourceMode: res.freshness,
            });
          } catch {
            // Skip failed transient scan silently
          }
        })
      );

      if (active) {
        syncSetupAlertsFromMap();
        syncLiveFlowAlertsFromMap();
        syncInstitutionalAlertsFromMap();
      }
    };

    // Initial seeded scan (4 pairs immediately, then throttled 4 pairs every 2.8s)
    void scanBatch(4);
    const id = window.setInterval(() => {
      const uncachedRemain = PAIR_LIST.some((p) => !pairCandlesCacheRef.current[p.id]);
      void scanBatch(uncachedRemain ? 4 : 3);
    }, 2800);

    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [syncSetupAlertsFromMap, syncLiveFlowAlertsFromMap, syncInstitutionalAlertsFromMap]);

  // Execute a virtual Buy (Market or Limit Fill) against real live price with optional leverage & custom risk
  const executeBuyInternal = useCallback(
    (
      execPrice: number,
      kind: 'BUY' | 'LIMIT_BUY',
      spendAmount: number,
      overrides?: {
        customSl?: number | null;
        customTp1?: number | null;
        customTp2?: number | null;
        setupGrade?: SetupSignalGrade | 'Unrated';
        rrLabel?: string;
        mistakes?: string[];
      }
    ) => {
      const s = sessionRef.current;
      if (execPrice <= 0) return false;
      const actualSpend = Math.min(spendAmount, s.cashBalance);
      if (actualSpend < 100) return false;

      const notionalSpend = actualSpend * s.leverage;
      const boughtShares = notionalSpend / execPrice;
      const totalShares = s.sharesHeld + boughtShares;
      const prevNotional = s.sharesHeld * (s.entryPrice ?? execPrice);
      const avgEntry = Number(
        ((prevNotional + notionalSpend) / totalShares).toFixed(s.pair.decimals)
      );

      s.cashBalance = Number((s.cashBalance - actualSpend).toFixed(2));
      s.marginUsed = Number((s.marginUsed + actualSpend).toFixed(2));
      s.sharesHeld = totalShares;
      s.entryPrice = avgEntry;

      if (overrides?.setupGrade) {
        s.activeEntrySetupGrade = overrides.setupGrade;
      }
      if (overrides?.rrLabel) {
        s.activeEntryRrLabel = overrides.rrLabel;
      }
      if (overrides?.mistakes) {
        const mergedMistakes = Array.from(
          new Set([...s.activeEntryMistakes, ...overrides.mistakes])
        );
        s.activeEntryMistakes = mergedMistakes;
      }

      if (overrides?.customSl && overrides.customSl > 0 && overrides.customSl < avgEntry) {
        s.stopLossEnabled = true;
        s.stopLossUsed = true;
        s.slProtectionKind = 'custom';
        s.stopLossPrice = Number(overrides.customSl.toFixed(s.pair.decimals));
        setStopLossEnabled(true);
      } else if (s.stopLossEnabled) {
        s.stopLossUsed = true;
        s.slProtectionKind = 'safety';
        const defaultFloor = Math.min(avgEntry, execPrice) * (1 - STOP_LOSS_PCT);
        const ticketSl =
          s.loadedSetupTicket &&
          s.loadedSetupTicket.pairId === s.pair.id &&
          s.loadedSetupTicket.direction === 'LONG / BULLISH'
            ? s.loadedSetupTicket.stopLoss
            : null;
        const safeSl =
          ticketSl !== null && ticketSl < Math.min(avgEntry, execPrice)
            ? Math.max(defaultFloor, ticketSl)
            : defaultFloor;
        s.stopLossPrice = Number(safeSl.toFixed(s.pair.decimals));
      }

      if (overrides?.customTp1 && overrides.customTp1 > avgEntry) {
        s.customTp1 = Number(overrides.customTp1.toFixed(s.pair.decimals));
        s.customTp1Hit = false;
      }
      if (overrides?.customTp2 && overrides.customTp2 > avgEntry) {
        s.customTp2 = Number(overrides.customTp2.toFixed(s.pair.decimals));
      }

      const record: TradeRecord = {
        id: `${kind.toLowerCase()}-${Date.now()}`,
        type: kind,
        price: execPrice,
        shares: boughtShares,
        amount: actualSpend,
        timeMs: Date.now(),
      };
      s.trades = [record, ...s.trades];

      setTradeMarkers((prev) => [
        ...prev,
        {
          timeMs: Date.now(),
          price: execPrice,
          marker: {
            type: kind === 'LIMIT_BUY' ? 'limit_buy' : 'buy',
            label: `${kind === 'LIMIT_BUY' ? 'Limit Buy' : 'Buy'} ${s.leverage}x ${formatPairPrice(execPrice, s.pair)}`,
          },
        },
      ]);

      setCashBalance(s.cashBalance);
      setMarginUsed(s.marginUsed);
      setSharesHeld(s.sharesHeld);
      setEntryPrice(s.entryPrice);
      setStopLossPrice(s.stopLossPrice);
      setTrades([...s.trades]);
      return true;
    },
    []
  );

  // Handle every incoming live WebSocket / REST candle tick
  const handleLiveCandleTick = useCallback(
    (incoming: {
      timeMs: number;
      closeTimeMs: number;
      open: number;
      high: number;
      low: number;
      close: number;
      isClosed: boolean;
      volume?: number;
      buyVolume?: number;
    }) => {
      const s = sessionRef.current;
      const livePrice = incoming.close;
      const tickNowMs = Date.now();
      s.currentPrice = livePrice;
      setCurrentPrice(livePrice);
      setFeedLastUpdatedMs(tickNowMs);

      // Keep active pair synced live inside Watchlist immediately on WebSocket/tick updates
      const activeId = s.pair.id;
      setWatchlistTickers((prev) => {
        const existing = prev[activeId];
        if (!existing) return prev;
        return {
          ...prev,
          [activeId]: {
            ...existing,
            price: livePrice,
            updatedAtMs: tickNowMs,
          },
        };
      });

      setCandles((prev) => {
        if (prev.length === 0) {
          return [{ ...incoming, index: 0 }];
        }
        const last = prev[prev.length - 1];
        if (last.timeMs === incoming.timeMs) {
          const updated: Candle = {
            ...last,
            open: incoming.open,
            high: Math.max(last.high, incoming.high),
            low: Math.min(last.low, incoming.low),
            close: incoming.close,
            closeTimeMs: incoming.closeTimeMs,
            isClosed: incoming.isClosed,
            volume: incoming.volume ?? last.volume,
            buyVolume: incoming.buyVolume ?? last.buyVolume,
          };
          return [...prev.slice(0, -1), updated];
        }
        if (incoming.timeMs > last.timeMs) {
          const closedPrev = { ...last, isClosed: true };
          const next = [
            ...prev.slice(0, -1),
            closedPrev,
            { ...incoming, index: prev.length },
          ];
          return next.slice(-350).map((c, idx) => ({ ...c, index: idx }));
        }
        return prev;
      });

      // Check Pending Limit Buy Trigger against real live price!
      if (s.pendingLimit && livePrice <= s.pendingLimit.targetPrice) {
        const limitPrice = s.pendingLimit.targetPrice;
        const amount = s.pendingLimit.amount;
        s.pendingLimit = null;
        setPendingLimit(null);

        const filled = executeBuyInternal(limitPrice, 'LIMIT_BUY', amount);
        if (filled) {
          s.limitBuysFilled += 1;
          soundFX.limitFill();
          setActiveBanner({
            kind: 'limit',
            title: `Limit Buy Filled Automatically at ${formatPairPrice(limitPrice, s.pair)}!`,
            subtitle:
              'Unlike an instant Market Buy, your Limit Order waited patiently for the live price to dip to your target.',
          });
        }
      }

      // Check Safety / Custom / Breakeven / Trailing Stop-Loss Trigger against real live price!
      if (
        s.sharesHeld > 0 &&
        s.stopLossEnabled &&
        s.stopLossPrice !== null &&
        livePrice <= s.stopLossPrice
      ) {
        const execPrice = s.stopLossPrice;
        const entryAtClose = s.entryPrice ?? execPrice;
        const marginAtClose = s.marginUsed;
        const pnl = Number(((execPrice - entryAtClose) * s.sharesHeld).toFixed(2));
        const proceeds = Number(Math.max(0, s.marginUsed + pnl).toFixed(2));
        const closedShares = s.sharesHeld;
        const exitReason: JournalExitReason =
          s.slProtectionKind === 'breakeven' || s.slProtectionKind === 'trail'
            ? 'Breakeven / Trail SL'
            : s.slProtectionKind === 'custom'
            ? 'Custom Stop-Loss'
            : 'Safety Stop-Loss';

        appendJournalEntry({
          pairId: s.pair.id,
          timeframe: s.timeframe,
          setupGrade: s.activeEntrySetupGrade,
          entryPrice: entryAtClose,
          exitPrice: execPrice,
          rrRatioLabel: s.activeEntryRrLabel,
          pnlCoins: pnl,
          marginBase: marginAtClose,
          leverage: s.leverage,
          exitReason,
          mistakes: s.activeEntryMistakes,
        });

        s.cashBalance = Number((s.cashBalance + proceeds).toFixed(2));
        s.marginUsed = 0;
        s.sharesHeld = 0;
        s.entryPrice = null;
        s.stopLossPrice = null;
        s.customTp1 = null;
        s.customTp2 = null;
        s.customTp1Hit = false;
        s.activeEntrySetupGrade = 'Unrated';
        s.activeEntryRrLabel = 'Default (-5% SL)';
        s.activeEntryMistakes = [];
        s.slProtectionKind = 'safety';
        s.stopLossSaved = true;

        const slRecord: TradeRecord = {
          id: `sl-${Date.now()}`,
          type: 'STOP_LOSS',
          price: execPrice,
          shares: closedShares,
          amount: proceeds,
          timeMs: Date.now(),
          pnl,
        };
        s.trades = [slRecord, ...s.trades];
        soundFX.stopLoss();

        setTradeMarkers((prev) => [
          ...prev,
          {
            timeMs: Date.now(),
            price: execPrice,
            marker: {
              type: 'stoploss',
              label: `${exitReason} ${formatPairPrice(execPrice, s.pair)}`,
            },
          },
        ]);

        setMarginUsed(0);
        setSharesHeld(0);
        setEntryPrice(null);
        setStopLossPrice(null);
        setCashBalance(s.cashBalance);
        setTrades([...s.trades]);
        setActiveBanner({
          kind: 'safety',
          title: `${exitReason} Triggered at ${formatPairPrice(execPrice, s.pair)}`,
          subtitle:
            exitReason === 'Breakeven / Trail SL'
              ? `Your protected Stop-Loss closed the trade (${pnl >= 0 ? '+' : '-'}$${Math.abs(pnl).toFixed(2)}) and saved your gains.`
              : s.leverage > 1
              ? `Closed your ${s.leverage}x leveraged position (${pnl >= 0 ? '+' : '-'}$${Math.abs(pnl).toFixed(2)}) before deeper losses occurred.`
              : 'Stop-Loss closed your virtual position automatically to cap downside risk.',
        });
      }

      // Check Custom Risk TP1 & TP2 Targets
      if (s.sharesHeld > 0 && s.customTp1 !== null && !s.customTp1Hit && livePrice >= s.customTp1) {
        s.customTp1Hit = true;
        soundFX.limitFill();
        setActiveBanner({
          kind: 'bos',
          title: `Custom TP1 Reached on ${s.pair.id} (${formatPairPrice(s.customTp1, s.pair)})!`,
          subtitle:
            'You can click "Close 50% (Partial TP)" to lock half your virtual profit or "SL → Breakeven" to protect the trade.',
        });
      }
      if (s.sharesHeld > 0 && s.customTp2 !== null && livePrice >= s.customTp2) {
        const tpExec = s.customTp2;
        const entryAtClose = s.entryPrice ?? tpExec;
        const marginAtClose = s.marginUsed;
        const pnl = Number(((tpExec - entryAtClose) * s.sharesHeld).toFixed(2));
        const proceeds = Number(Math.max(0, s.marginUsed + pnl).toFixed(2));
        const closedShares = s.sharesHeld;

        appendJournalEntry({
          pairId: s.pair.id,
          timeframe: s.timeframe,
          setupGrade: s.activeEntrySetupGrade,
          entryPrice: entryAtClose,
          exitPrice: tpExec,
          rrRatioLabel: s.activeEntryRrLabel,
          pnlCoins: pnl,
          marginBase: marginAtClose,
          leverage: s.leverage,
          exitReason: 'Take-Profit TP2',
          mistakes: s.activeEntryMistakes,
        });

        s.cashBalance = Number((s.cashBalance + proceeds).toFixed(2));
        s.marginUsed = 0;
        s.sharesHeld = 0;
        s.entryPrice = null;
        s.stopLossPrice = null;
        s.customTp1 = null;
        s.customTp2 = null;
        s.customTp1Hit = false;
        s.activeEntrySetupGrade = 'Unrated';
        s.activeEntryRrLabel = 'Default (-5% SL)';
        s.activeEntryMistakes = [];
        s.slProtectionKind = 'safety';

        const tpRecord: TradeRecord = {
          id: `custom-tp2-${Date.now()}`,
          type: 'SELL',
          price: tpExec,
          shares: closedShares,
          amount: proceeds,
          timeMs: Date.now(),
          pnl,
        };
        s.trades = [tpRecord, ...s.trades];
        soundFX.sell(true);

        setTradeMarkers((prev) => [
          ...prev,
          {
            timeMs: Date.now(),
            price: tpExec,
            marker: { type: 'sell', label: `Custom TP2 ${formatPairPrice(tpExec, s.pair)}` },
          },
        ]);

        setMarginUsed(0);
        setSharesHeld(0);
        setEntryPrice(null);
        setStopLossPrice(null);
        setCashBalance(s.cashBalance);
        setTrades([...s.trades]);
        setActiveBanner({
          kind: 'bos',
          title: `Custom Take-Profit 2 Filled at ${formatPairPrice(tpExec, s.pair)} (+$${Math.max(0, pnl).toFixed(2)})!`,
          subtitle:
            'Your planned virtual Take-Profit target hit and logged to your Trade Journal.',
        });
      }

      // Check Loaded Setup Take-Profit Targets (TP1 milestone + Auto-TP2 exit)
      if (
        s.sharesHeld > 0 &&
        s.loadedSetupTicket &&
        s.loadedSetupTicket.pairId === s.pair.id &&
        s.loadedSetupTicket.direction === 'LONG / BULLISH'
      ) {
        if (!s.loadedSetupTicket.tp1Reached && livePrice >= s.loadedSetupTicket.tp1) {
          s.loadedSetupTicket = { ...s.loadedSetupTicket, tp1Reached: true };
          setLoadedSetupTicket(s.loadedSetupTicket);
          soundFX.limitFill();
          setActiveBanner({
            kind: 'bos',
            title: `TP1 Target Reached on ${s.pair.id} (${formatPairPrice(s.loadedSetupTicket.tp1, s.pair)})!`,
            subtitle: s.loadedSetupTicket.autoTpEnabled
              ? `Auto-TP2 is watching ${formatPairPrice(s.loadedSetupTicket.tp2, s.pair)}, or click Close 50% (Partial TP) / Move SL to Breakeven.`
              : 'Great trade! You can lock in partial profit now or trail up toward TP2.',
          });
        }
        if (s.loadedSetupTicket.autoTpEnabled && livePrice >= s.loadedSetupTicket.tp2) {
          const tpExec = s.loadedSetupTicket.tp2;
          const entryAtClose = s.entryPrice ?? tpExec;
          const marginAtClose = s.marginUsed;
          const pnl = Number(((tpExec - entryAtClose) * s.sharesHeld).toFixed(2));
          const proceeds = Number(Math.max(0, s.marginUsed + pnl).toFixed(2));
          const closedShares = s.sharesHeld;

          appendJournalEntry({
            pairId: s.pair.id,
            timeframe: s.timeframe,
            setupGrade: s.loadedSetupTicket.grade,
            entryPrice: entryAtClose,
            exitPrice: tpExec,
            rrRatioLabel: `1:${s.loadedSetupTicket.rrRatio2.toFixed(1)} R:R`,
            pnlCoins: pnl,
            marginBase: marginAtClose,
            leverage: s.leverage,
            exitReason: 'Take-Profit TP2',
            mistakes: s.activeEntryMistakes,
          });

          s.cashBalance = Number((s.cashBalance + proceeds).toFixed(2));
          s.marginUsed = 0;
          s.sharesHeld = 0;
          s.entryPrice = null;
          s.stopLossPrice = null;
          s.loadedSetupTicket = null;
          s.customTp1 = null;
          s.customTp2 = null;
          s.customTp1Hit = false;
          s.activeEntrySetupGrade = 'Unrated';
          s.activeEntryRrLabel = 'Default (-5% SL)';
          s.activeEntryMistakes = [];
          s.slProtectionKind = 'safety';

          const tpRecord: TradeRecord = {
            id: `tp2-${Date.now()}`,
            type: 'SELL',
            price: tpExec,
            shares: closedShares,
            amount: proceeds,
            timeMs: Date.now(),
            pnl,
          };
          s.trades = [tpRecord, ...s.trades];
          soundFX.sell(true);

          setTradeMarkers((prev) => [
            ...prev,
            {
              timeMs: Date.now(),
              price: tpExec,
              marker: { type: 'sell', label: `TP2 ${formatPairPrice(tpExec, s.pair)}` },
            },
          ]);

          setMarginUsed(0);
          setSharesHeld(0);
          setEntryPrice(null);
          setStopLossPrice(null);
          setLoadedSetupTicket(null);
          setCashBalance(s.cashBalance);
          setTrades([...s.trades]);
          setActiveBanner({
            kind: 'bos',
            title: `Take-Profit 2 (TP2) Filled at ${formatPairPrice(tpExec, s.pair)} (+$${Math.max(0, pnl).toFixed(2)})!`,
            subtitle:
              'Your loaded setup plan reached the Liquidity Heatmap target ahead and locked in your virtual profit.',
          });
        }
      }
    },
    [executeBuyInternal, appendJournalEntry]
  );

  // Connect / reconnect real-time Binance WebSocket + Historical REST (with clean fallback) whenever pair or timeframe changes
  const connectPairLiveFeed = useCallback(
    (pairId: PairId, tf: Timeframe) => {
      let active = true;
      const pairCfg = MARKET_PAIRS[pairId];

      setFeedStatus('connecting');
      setFeedError(null);
      setFeedSourceName(`Connecting to ${pairCfg.id}...`);

      let unsubscribe: (() => void) | null = null;

      fetchRealHistoricalCandles(pairId, tf)
        .then((res) => {
          if (!active) return;
          setCandles(res.candles);
          const latest = res.candles[res.candles.length - 1];
          const liveP = latest ? latest.close : 0;
          sessionRef.current.currentPrice = liveP;
          setCurrentPrice(liveP);
          setFeedSourceName(res.sourceName);
          setFeedFreshness(res.freshness);
          setFeedLastUpdatedMs(Date.now());
          setFeedStatus('live');

          if (liveP > 0) {
            setLimitTargetInput(
              Number(Math.max(liveP * 0.5, liveP - pairCfg.priceStep * 2).toFixed(pairCfg.decimals))
            );
            setCustomRisk((prev) => ({
              ...prev,
              slPriceInput: (liveP * 0.975).toFixed(pairCfg.decimals),
              tp1PriceInput: (liveP * 1.03).toFixed(pairCfg.decimals),
              tp2PriceInput: (liveP * 1.055).toFixed(pairCfg.decimals),
            }));
          }

          unsubscribe = subscribeLiveMarketStream(
            pairId,
            tf,
            {
              onCandleTick: (candle) => {
                if (!active) return;
                handleLiveCandleTick(candle);
              },
              onStatusChange: (nextStatus, label, nextFreshness) => {
                if (!active) return;
                setFeedStatus(nextStatus);
                if (label) setFeedSourceName(label);
                if (nextFreshness) setFeedFreshness(nextFreshness);
                setFeedLastUpdatedMs(Date.now());
              },
            },
            latest
          );
        })
        .catch(() => {
          if (!active) return;
          setFeedStatus('error');
          setFeedSourceName('Live Feed Unavailable');
          setFeedError(
            `Could not reach live market API for ${pairId}. Click Retry or switch to TradingView.`
          );
        });

      return () => {
        active = false;
        if (unsubscribe) unsubscribe();
      };
    },
    [handleLiveCandleTick]
  );

  useEffect(() => {
    if (activeDrillId !== null) return;
    const cleanup = connectPairLiveFeed(selectedPairId, timeframe);
    return cleanup;
  }, [selectedPairId, timeframe, activeDrillId, connectPairLiveFeed]);

  // Surface live Sweep / BOS alerts from real candles
  useEffect(() => {
    const s = sessionRef.current;
    if (structure.latestSweepExplanation && structure.latestSweepExplanation !== s.lastSweepMsg) {
      s.lastSweepMsg = structure.latestSweepExplanation;
      soundFX.sweep();
      setActiveBanner({
        kind: 'sweep',
        title: `Live Liquidity Sweep on ${selectedPairId}`,
        subtitle: structure.latestSweepExplanation,
      });
    } else if (structure.latestBosExplanation && structure.latestBosExplanation !== s.lastBosMsg) {
      s.lastBosMsg = structure.latestBosExplanation;
      setActiveBanner({
        kind: 'bos',
        title: `Live Break of Structure (BOS) on ${selectedPairId}`,
        subtitle: structure.latestBosExplanation,
      });
    }
  }, [structure.latestSweepExplanation, structure.latestBosExplanation, selectedPairId]);

  // Resistance warning when live price enters Resistance Ceiling
  useEffect(() => {
    if (!structure.resistanceZone || currentPrice <= 0) return;
    const nowMs = Date.now();
    const s = sessionRef.current;
    if (
      currentPrice >= structure.resistanceZone.low &&
      currentPrice <= structure.resistanceZone.high &&
      nowMs - s.resistanceWarnedAtMs > 20000
    ) {
      s.resistanceWarnedAtMs = nowMs;
      setActiveBanner({
        kind: 'resistance',
        title: `Live Price Inside Resistance (${formatPairPrice(structure.resistanceZone.low, selectedPair)}–${formatPairPrice(structure.resistanceZone.high, selectedPair)})`,
        subtitle:
          'Price is pressing into a known ceiling where sellers often pause rallies. Avoid chasing blindly!',
      });
    }
  }, [currentPrice, structure.resistanceZone, selectedPair]);

  const exitDrillToLiveMarket = useCallback(() => {
    setDrillPlaying(false);
    setActiveDrillId(null);
    activeDrillIdRef.current = null;
    setDrillAllCandles([]);
    setDrillFundingOverride(null);
    setDrillResult(null);

    const snap = liveSnapshotRef.current;
    if (snap) {
      liveSnapshotRef.current = null;
      const s = sessionRef.current;
      s.pair = MARKET_PAIRS[snap.pairId];
      s.timeframe = snap.timeframe;
      s.startingCoins = snap.startingCoins;
      s.cashBalance = snap.cashBalance;
      s.leverage = snap.leverage;
      s.marginUsed = snap.marginUsed;
      s.sharesHeld = snap.sharesHeld;
      s.entryPrice = snap.entryPrice;
      s.stopLossEnabled = snap.stopLossEnabled;
      s.stopLossPrice = snap.stopLossPrice;
      s.stopLossUsed = snap.stopLossUsed;
      s.stopLossSaved = snap.stopLossSaved;
      s.pendingLimit = snap.pendingLimit;
      s.loadedSetupTicket = snap.loadedSetupTicket;
      s.trades = snap.trades;
      s.fomoMeter = snap.fomoMeter;
      s.peakFomo = snap.peakFomo;
      s.boughtAtResistance = snap.boughtAtResistance;
      s.limitBuysFilled = snap.limitBuysFilled;
      s.lastSweepMsg = null;
      s.lastBosMsg = null;

      setSelectedPairId(snap.pairId);
      setTimeframe(snap.timeframe);
      setSessionStartCoins(snap.startingCoins);
      setCashBalance(snap.cashBalance);
      setLeverage(snap.leverage);
      setMarginUsed(snap.marginUsed);
      setSharesHeld(snap.sharesHeld);
      setEntryPrice(snap.entryPrice);
      setStopLossEnabled(snap.stopLossEnabled);
      setStopLossPrice(snap.stopLossPrice);
      setPendingLimit(snap.pendingLimit);
      setLoadedSetupTicket(snap.loadedSetupTicket);
      setTrades(snap.trades);
      setFomoMeter(Math.round(snap.fomoMeter));
    }

    setTradeMarkers([]);
    setHighlightedLevel(null);
    setActiveBanner({
      kind: 'info',
      title: 'Returned to Live Market Practice',
      subtitle: 'Your virtual Lab Coins workspace and live streaming market charts have been restored.',
    });
  }, []);

  const finishScenarioDrill = useCallback(() => {
    const drillId = activeDrillIdRef.current;
    if (!drillId) return;
    const scenario = SCENARIO_DRILLS.find((d) => d.id === drillId);
    if (!scenario) return;

    setDrillPlaying(false);
    const s = sessionRef.current;
    let endingEquity = s.cashBalance;
    if (s.sharesHeld > 0 && s.currentPrice > 0) {
      const pnl = (s.currentPrice - (s.entryPrice ?? s.currentPrice)) * s.sharesHeld;
      endingEquity = Number(Math.max(0, s.cashBalance + s.marginUsed + pnl).toFixed(2));
      s.marginUsed = 0;
      s.sharesHeld = 0;
      s.cashBalance = endingEquity;
      setMarginUsed(0);
      setSharesHeld(0);
      setEntryPrice(null);
      setStopLossPrice(null);
      setCashBalance(endingEquity);
    }

    const result = evaluateScenarioDrillScore({
      scenario,
      startingCash: 10000,
      endingEquity,
      trades: s.trades,
      stopLossUsed: s.stopLossUsed,
      stopLossEnabled: s.stopLossEnabled,
      peakFomo: s.peakFomo,
      boughtAtResistance: s.boughtAtResistance,
      limitBuysFilled: s.limitBuysFilled,
      leverageUsed: s.leverage,
    });

    soundFX.roundEnd();
    setEarnedCoins((prev) => prev + result.earnedCoinsReward);
    setDrillResult(result);
  }, []);

  const stepDrillForward = useCallback(() => {
    setDrillCursor((prevCursor) => {
      if (prevCursor >= drillAllCandles.length) {
        return prevCursor;
      }
      const nextBar = drillAllCandles[prevCursor];
      if (nextBar) {
        handleLiveCandleTick(nextBar);
      }
      const nextCursor = prevCursor + 1;
      if (nextCursor >= drillAllCandles.length) {
        window.setTimeout(() => finishScenarioDrill(), 260);
      }
      return nextCursor;
    });
  }, [drillAllCandles, handleLiveCandleTick, finishScenarioDrill]);

  useEffect(() => {
    if (activeDrillId === null || !drillPlaying) return;
    const intervalMs = drillSpeed === 2 ? 650 : 1250;
    const id = window.setInterval(() => {
      stepDrillForward();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [activeDrillId, drillPlaying, drillSpeed, stepDrillForward]);

  const startScenarioDrill = useCallback(
    (scenarioId: DrillScenarioId) => {
      const scenario = SCENARIO_DRILLS.find((d) => d.id === scenarioId);
      if (!scenario) return;

      const s = sessionRef.current;
      // Save live market state once before entering drill replay
      if (activeDrillIdRef.current === null) {
        liveSnapshotRef.current = {
          pairId: s.pair.id,
          timeframe: s.timeframe,
          cashBalance: s.cashBalance,
          startingCoins: s.startingCoins,
          leverage: s.leverage,
          marginUsed: s.marginUsed,
          sharesHeld: s.sharesHeld,
          entryPrice: s.entryPrice,
          stopLossEnabled: s.stopLossEnabled,
          stopLossPrice: s.stopLossPrice,
          stopLossUsed: s.stopLossUsed,
          stopLossSaved: s.stopLossSaved,
          pendingLimit: s.pendingLimit,
          loadedSetupTicket: s.loadedSetupTicket,
          trades: [...s.trades],
          fomoMeter: s.fomoMeter,
          peakFomo: s.peakFomo,
          boughtAtResistance: s.boughtAtResistance,
          limitBuysFilled: s.limitBuysFilled,
        };
      }

      const pairCfg = MARKET_PAIRS[scenario.pairId];
      const generated = generateScenarioReplayCandles(scenarioId, pairCfg);
      const initialCandles = generated.candles.slice(0, generated.initialVisible);
      const latestClose = initialCandles[initialCandles.length - 1]?.close ?? pairCfg.fallbackRefPrice;

      activeDrillIdRef.current = scenarioId;
      setActiveDrillId(scenarioId);
      setDrillAllCandles(generated.candles);
      setDrillCursor(generated.initialVisible);
      setDrillFundingOverride(generated.fundingOverride);
      setDrillResult(null);
      setDrillPlaying(true);
      setShowDrillMenu(false);

      // Reset virtual drill desk to clean $10,000 practice cash
      s.pair = pairCfg;
      s.timeframe = scenario.timeframe;
      s.startingCoins = 10000;
      s.cashBalance = 10000;
      s.leverage = 1;
      s.marginUsed = 0;
      s.sharesHeld = 0;
      s.entryPrice = null;
      s.stopLossPrice = null;
      s.stopLossUsed = s.stopLossEnabled;
      s.stopLossSaved = false;
      s.customTp1 = null;
      s.customTp2 = null;
      s.customTp1Hit = false;
      s.pendingLimit = null;
      s.loadedSetupTicket = null;
      s.trades = [];
      s.fomoMeter = 10;
      s.peakFomo = 10;
      s.boughtAtResistance = false;
      s.limitBuysFilled = 0;
      s.currentPrice = latestClose;
      s.lastSweepMsg = null;
      s.lastBosMsg = null;

      setSelectedPairId(scenario.pairId);
      setTimeframe(scenario.timeframe);
      setSessionStartCoins(10000);
      setCashBalance(10000);
      setLeverage(1);
      setMarginUsed(0);
      setSharesHeld(0);
      setEntryPrice(null);
      setStopLossPrice(null);
      setPendingLimit(null);
      setLoadedSetupTicket(null);
      setInspectedAlertSignal(null);
      setHighlightedLevel(null);
      setTrades([]);
      setTradeMarkers([]);
      setFomoMeter(10);
      setFomoTip('');
      setH1Candles([]);
      setH4Candles([]);

      setCandles(initialCandles);
      setCurrentPrice(latestClose);
      setFeedStatus('live');
      setFeedFreshness('simulated');
      setFeedLastUpdatedMs(Date.now());
      setFeedError(null);
      setFeedSourceName(`Scenario Replay · ${scenario.badgeLabel}`);
      setLimitTargetInput(
        Number(Math.max(latestClose * 0.5, latestClose - pairCfg.priceStep * 2).toFixed(pairCfg.decimals))
      );
      setCustomRisk((prev) => ({
        ...prev,
        slPriceInput: (latestClose * 0.975).toFixed(pairCfg.decimals),
        tp1PriceInput: (latestClose * 1.025).toFixed(pairCfg.decimals),
        tp2PriceInput: (latestClose * 1.045).toFixed(pairCfg.decimals),
      }));

      setShowOverlays(true);
      if (scenarioId === 'funding_whale_confluence' || viewMode === 'pro') {
        setShowHeatmap(true);
      }
      setVisibleCount(48);
      setPanOffset(0);
      setChartViewTab('smart');
      setActiveTab('chart');
      setActiveBanner({
        kind: 'info',
        title: `Scenario Drill Started: ${scenario.title}`,
        subtitle: `${scenario.goalSummary} Remember: arm Stop-Loss before entering!`,
      });
    },
    [viewMode]
  );

  const handleSelectPair = (newPairId: PairId) => {
    if (activeDrillIdRef.current !== null) {
      exitDrillToLiveMarket();
    }
    const s = sessionRef.current;
    // Close any open position cleanly before switching instruments
    if (s.sharesHeld > 0 && s.currentPrice > 0) {
      const entryAtClose = s.entryPrice ?? s.currentPrice;
      const marginAtClose = s.marginUsed;
      const pnl = Number(((s.currentPrice - entryAtClose) * s.sharesHeld).toFixed(2));
      const proceeds = Number(Math.max(0, s.marginUsed + pnl).toFixed(2));
      appendJournalEntry({
        pairId: s.pair.id,
        timeframe: s.timeframe,
        setupGrade: s.activeEntrySetupGrade,
        entryPrice: entryAtClose,
        exitPrice: s.currentPrice,
        rrRatioLabel: s.activeEntryRrLabel,
        pnlCoins: pnl,
        marginBase: marginAtClose,
        leverage: s.leverage,
        exitReason: 'Pair Switch Close',
        mistakes: s.activeEntryMistakes,
      });
      s.cashBalance = Number((s.cashBalance + proceeds).toFixed(2));
      s.marginUsed = 0;
      s.sharesHeld = 0;
      s.entryPrice = null;
      s.stopLossPrice = null;
      s.customTp1 = null;
      s.customTp2 = null;
      s.customTp1Hit = false;
      s.activeEntrySetupGrade = 'Unrated';
      s.activeEntryRrLabel = 'Default (-5% SL)';
      s.activeEntryMistakes = [];
      s.slProtectionKind = 'safety';
      setCashBalance(s.cashBalance);
      setMarginUsed(0);
      setSharesHeld(0);
      setEntryPrice(null);
      setStopLossPrice(null);
    }
    s.pendingLimit = null;
    s.loadedSetupTicket = null;
    s.pair = MARKET_PAIRS[newPairId];
    s.lastSweepMsg = null;
    s.lastBosMsg = null;
    setPendingLimit(null);
    setLoadedSetupTicket(null);
    setInspectedAlertSignal(null);
    setHighlightedLevel(null);
    setTradeMarkers([]);
    const cachedPairCandles = pairCandlesCacheRef.current[newPairId];
    if (cachedPairCandles && cachedPairCandles.length > 0) {
      setCandles(cachedPairCandles);
      setCurrentPrice(cachedPairCandles[cachedPairCandles.length - 1].close);
    } else {
      setCandles([]);
      setCurrentPrice(0);
    }
    setH1Candles([]);
    setH4Candles([]);
    setPanOffset(0);
    setSelectedPairId(newPairId);

    // Auto-notify when switching to FX, Commodities, or Indices multi-day feed
    if (
      (MARKET_PAIRS[newPairId].category === 'forex' ||
        MARKET_PAIRS[newPairId].category === 'index' ||
        newPairId === 'WTI/USD' ||
        newPairId === 'XAG/USD') &&
      !MARKET_PAIRS[newPairId].binanceSymbol
    ) {
      setActiveBanner({
        kind: 'info',
        title: `Switched to ${newPairId} Practice Feed`,
        subtitle:
          'All timeframes (5s–1D) and virtual Lab Coins Entry/SL/TP lines stay synced directly on your Lightweight & Smart charts.',
      });
    }
  };

  const handleInspectSetupAlert = (alert: SetupAlertItem) => {
    const pairCfg = MARKET_PAIRS[alert.pairId];
    if (alert.pairId !== selectedPairId) {
      handleSelectPair(alert.pairId);
    }
    setInspectedAlertSignal(alert);
    setShowOverlays(true);
    setShowHeatmap(true);
    setPanOffset(0);
    setActiveTab('chart');

    const entryText = `${formatPairPrice(alert.entryZoneLow, pairCfg)}–${formatPairPrice(alert.entryZoneHigh, pairCfg)}`;
    const slText = formatPairPrice(alert.stopLossLevel, pairCfg);
    setActiveBanner({
      kind: alert.grade === 'A+ Setup' ? 'bos' : 'info',
      title: `Inspecting ${alert.pairId} · ${alert.grade} (${alert.direction})`,
      subtitle: `Practice Entry Zone: ${entryText} · Suggested Safety Stop-Loss: ${slText}. ${alert.rationale}`,
    });

    setMentorMessages((prev) => [
      ...prev.slice(-22),
      {
        id: `inspect-${Date.now()}`,
        sender: 'mentor',
        title: `Chart Loaded: ${alert.pairId} (${alert.grade})`,
        text: `${alert.rationale} Suggested practice zone is ${entryText} with Safety Stop-Loss near ${slText}. Remember: educational practice only, never guaranteed profit.`,
        timestampMs: Date.now(),
        tone: alert.grade === 'A+ Setup' ? 'positive' : 'info',
      },
    ]);
  };

  const handleAskMentor = (promptId: MentorChatPromptId, promptLabel: string) => {
    const activeSignal =
      activePairSignal ??
      evaluateLiveSetupSignal({
        pair: selectedPair,
        candles,
        structure,
        orderflow,
        fundingSnapshot: activeFunding,
        dataSourceMode: activeDrillId !== null ? 'simulated' : feedFreshness,
        sourceLabel: feedSourceName,
      });

    const reply = buildMentorChatReply(promptId, {
      pair: selectedPair,
      signal: activeSignal,
      stopLossEnabled,
      activeStopLossPrice: stopLossPrice,
      leverage,
      fomoMeter,
      mode,
      marketNews,
      fundingSnapshot: activeFunding,
      orderflow,
    });

    const nowMs = Date.now();
    setMentorMessages((prev) => [
      ...prev.slice(-20),
      {
        id: `q-${nowMs}`,
        sender: 'learner',
        text: promptLabel,
        timestampMs: nowMs,
      },
      {
        id: `a-${nowMs + 1}`,
        sender: 'mentor',
        title: reply.title,
        text: reply.text,
        timestampMs: nowMs + 1,
        tone: reply.tone,
      },
    ]);
  };

  const handleInspectWhaleEvent = (ev: WhaleActivityEvent) => {
    if (ev.pairId !== selectedPairId) {
      handleSelectPair(ev.pairId);
    }
    setShowOverlays(true);
    setShowHeatmap(true);
    setShowFootprint(true);
    setVisibleCount((v) => (v > 42 ? 36 : v));
    setPanOffset(0);
    setChartViewTab('smart');
    setActiveTab('chart');
    const isEntry =
      ev.actionTag === 'Whale Entry' ||
      ev.kind === 'whale_entry' ||
      ev.kind === 'whale_buy_wall' ||
      ev.kind === 'whale_buy_absorption';
    setActiveBanner({
      kind: isEntry ? 'ob' : 'resistance',
      title: `${ev.actionTag} · ${ev.pairId} · ${ev.headline}`,
      subtitle: ev.detail,
    });
  };

  const handleInspectInstitutionalAlert = (alert: InstitutionalAlertItem) => {
    const pairCfg = MARKET_PAIRS[alert.pairId];
    if (alert.pairId !== selectedPairId) {
      handleSelectPair(alert.pairId);
    }
    const targetCandles = pairCandlesCacheRef.current[alert.pairId] ?? candles;
    const matchIdx = targetCandles.findIndex((c) => c.timeMs >= alert.timestampMs);
    if (matchIdx >= 0 && targetCandles.length - matchIdx > visibleCount - 4) {
      const needed = Math.min(targetCandles.length, targetCandles.length - matchIdx + 8);
      setVisibleCount(Math.max(48, needed));
    }
    const isBuy = alert.action === 'Institutional Buy / Long';
    setHighlightedLevel({
      pairId: alert.pairId,
      price: alert.priceLevel,
      low: alert.zoneLow,
      high: alert.zoneHigh,
      label: `${isBuy ? 'Inst Buy/Long (Sim)' : 'Inst Sell/Short (Sim)'} · ${alert.estimatedNotionalLabel}`,
      tone: isBuy ? 'bull' : 'bear',
      timeMs: alert.timestampMs,
    });
    setShowOverlays(true);
    setShowHeatmap(true);
    setPanOffset(0);
    setChartViewTab('smart');
    setActiveTab('chart');
    setActiveBanner({
      kind: isBuy ? 'ob' : 'resistance',
      title: `Institutional Sim · ${alert.pairId} · ${alert.action} (${alert.estimatedNotionalLabel})`,
      subtitle: `${alert.zoneLabel} at ${formatPairPrice(alert.priceLevel, pairCfg)} (${alert.volumeMultipleLabel}). Educational simulation from live volume & structure — real hedge fund trades are private or delayed.`,
    });
  };

  const handleLoadSetupIntoTicket = (plan: SetupTradePlan) => {
    const s = sessionRef.current;
    const pairCfg = MARKET_PAIRS[plan.pairId];

    // Arm Safety Stop-Loss automatically
    setStopLossEnabled(true);
    s.stopLossEnabled = true;
    s.stopLossUsed = true;

    const ticket: LoadedSetupTicket = {
      pairId: plan.pairId,
      direction: plan.direction,
      grade: plan.grade,
      entryTarget: plan.entryMid,
      stopLoss: plan.stopLoss,
      tp1: plan.tp1,
      tp2: plan.tp2,
      rrRatio2: plan.rrRatio2,
      autoTpEnabled: plan.direction === 'LONG / BULLISH',
      tp1Reached: false,
      loadedAtMs: Date.now(),
    };
    setLoadedSetupTicket(ticket);
    s.loadedSetupTicket = ticket;

    setCustomRisk((prev) => ({
      ...prev,
      slPriceInput: plan.stopLoss.toFixed(pairCfg.decimals),
      tp1PriceInput: plan.tp1.toFixed(pairCfg.decimals),
      tp2PriceInput: plan.tp2.toFixed(pairCfg.decimals),
    }));

    if (plan.direction === 'LONG / BULLISH') {
      const safeLimit =
        currentPrice > 0 && plan.entryMid >= currentPrice
          ? Number(Math.max(currentPrice * 0.5, currentPrice - pairCfg.priceStep * 0.5).toFixed(pairCfg.decimals))
          : plan.entryMid;
      setLimitTargetInput(safeLimit);

      if (s.sharesHeld > 0 && s.entryPrice !== null) {
        const cappedSl = Number(
          Math.max(s.entryPrice * (1 - STOP_LOSS_PCT), Math.min(currentPrice * 0.996, plan.stopLoss)).toFixed(
            pairCfg.decimals
          )
        );
        s.stopLossPrice = cappedSl;
        setStopLossPrice(cappedSl);
      }

      setActiveBanner({
        kind: 'limit',
        title: `Setup Loaded into Virtual Order Ticket (${plan.pairId} · 1:${plan.rrRatio2.toFixed(1)} R:R)`,
        subtitle: `Limit target prefilled near ${formatPairPrice(safeLimit, pairCfg)}, Safety SL armed at ${formatPairPrice(plan.stopLoss, pairCfg)}, TP1 ${formatPairPrice(plan.tp1, pairCfg)} & Auto-TP2 ${formatPairPrice(plan.tp2, pairCfg)}. Click "Set Limit Buy" or "Buy" to practice!`,
      });
    } else {
      setActiveBanner({
        kind: 'info',
        title: `Bearish Study Plan Loaded (${plan.pairId} · 1:${plan.rrRatio2.toFixed(1)} R:R)`,
        subtitle: `TradeLab's beginner order ticket practices Long dips safely with Stop-Loss armed (${formatPairPrice(plan.stopLoss, pairCfg)}). Use TP1 ${formatPairPrice(plan.tp1, pairCfg)} & TP2 ${formatPairPrice(plan.tp2, pairCfg)} to watch Bearish OB rejection.`,
      });
    }

    setMentorMessages((prev) => [
      ...prev.slice(-22),
      {
        id: `loaded-${Date.now()}`,
        sender: 'mentor',
        title: `Order Ticket Loaded: ${plan.pairId} (${plan.grade})`,
        text: plan.explanation,
        timestampMs: Date.now(),
        tone: 'positive',
      },
    ]);
  };

  const handleSelectLeverage = (nextLev: LeverageLevel) => {
    if (sessionRef.current.sharesHeld > 0) return;
    setLeverage(nextLev);
    sessionRef.current.leverage = nextLev;
  };

  const handleSelectTimeframe = (newTf: Timeframe) => {
    if (activeDrillIdRef.current !== null) {
      exitDrillToLiveMarket();
    }
    if ((newTf === '5s' || newTf === '15s' || newTf === '30s') && chartViewTab === 'tradingview') {
      setChartViewTab('tradecharts');
    }
    sessionRef.current.timeframe = newTf;
    sessionRef.current.lastSweepMsg = null;
    sessionRef.current.lastBosMsg = null;
    setInspectedAlertSignal(null);
    setCandles([]);
    setPanOffset(0);
    setTimeframe(newTf);
  };

  const handleSelectMode = (newMode: GameMode) => {
    setMode(newMode);
    sessionRef.current.mode = newMode;
    sessionRef.current.newsPrompts =
      newMode === 'news' ? generateNewsPromptsForSession(selectedPairId) : [];
    setActiveBanner({
      kind: 'info',
      title: `${MODE_CONFIGS[newMode].title} Active on Live ${selectedPairId}`,
      subtitle: MODE_CONFIGS[newMode].beginnerRule,
    });
  };

  const applyStyleRiskPreset = useCallback(
    (profileId: TraderStyleId, enableCustom = true) => {
      const profile =
        TRADER_STYLE_PROFILES.find((p) => p.id === profileId) ?? TRADER_STYLE_PROFILES[0];
      if (sessionRef.current.currentPrice <= 0) return;
      const p = sessionRef.current.currentPrice;
      const dec = sessionRef.current.pair.decimals;
      setCustomRisk((prev) => ({
        ...prev,
        enabled: enableCustom ? profile.id !== 'beginner' : prev.enabled,
        slPriceInput: (p * (1 - profile.slPresetPct / 100)).toFixed(dec),
        tp1PriceInput: (p * (1 + profile.tp1PresetPct / 100)).toFixed(dec),
        tp2PriceInput: (p * (1 + profile.tp2PresetPct / 100)).toFixed(dec),
      }));
    },
    []
  );

  const handleSelectTraderStyle = useCallback(
    (nextStyleId: TraderStyleId) => {
      const profile =
        TRADER_STYLE_PROFILES.find((p) => p.id === nextStyleId) ?? TRADER_STYLE_PROFILES[0];
      setTraderStyleId(nextStyleId);
      setViewMode(profile.preferredViewMode);
      setDailyDrawdownLimitPct(profile.defaultDrawdownLimitPct);

      if (nextStyleId === 'scalper') {
        setShowHeatmap(true);
        setShowFootprint(true);
        setChartStyle('candles');
        setVisibleCount((v) => (v > 42 ? 36 : v));
        setAdvancedRiskOpen(true);
      } else if (nextStyleId === 'beginner') {
        setShowFootprint(false);
        setAdvancedRiskOpen(false);
      } else {
        setShowHeatmap(true);
        if (nextStyleId === 'day_trader' || nextStyleId === 'competition') {
          setAdvancedRiskOpen(true);
        }
      }

      if (
        activeDrillIdRef.current === null &&
        !profile.recommendedTimeframes.includes(sessionRef.current.timeframe)
      ) {
        sessionRef.current.timeframe = profile.defaultTimeframe;
        sessionRef.current.lastSweepMsg = null;
        sessionRef.current.lastBosMsg = null;
        setCandles([]);
        setPanOffset(0);
        setTimeframe(profile.defaultTimeframe);
      }

      applyStyleRiskPreset(nextStyleId, nextStyleId !== 'beginner');

      setActiveBanner({
        kind: 'info',
        title: `Trader Style Switched: ${profile.name}`,
        subtitle: profile.mentorHint,
      });
    },
    [applyStyleRiskPreset]
  );

  const exitChallengeToLiveMarket = useCallback(() => {
    setActiveChallengeId(null);
    activeChallengeIdRef.current = null;

    const snap = liveSnapshotRef.current;
    if (snap) {
      liveSnapshotRef.current = null;
      const s = sessionRef.current;
      s.pair = MARKET_PAIRS[snap.pairId];
      s.timeframe = snap.timeframe;
      s.startingCoins = snap.startingCoins;
      s.cashBalance = snap.cashBalance;
      s.leverage = snap.leverage;
      s.marginUsed = snap.marginUsed;
      s.sharesHeld = snap.sharesHeld;
      s.entryPrice = snap.entryPrice;
      s.stopLossEnabled = snap.stopLossEnabled;
      s.stopLossPrice = snap.stopLossPrice;
      s.stopLossUsed = snap.stopLossUsed;
      s.stopLossSaved = snap.stopLossSaved;
      s.pendingLimit = snap.pendingLimit;
      s.loadedSetupTicket = snap.loadedSetupTicket;
      s.trades = snap.trades;
      s.fomoMeter = snap.fomoMeter;
      s.peakFomo = snap.peakFomo;
      s.boughtAtResistance = snap.boughtAtResistance;
      s.limitBuysFilled = snap.limitBuysFilled;

      setSelectedPairId(snap.pairId);
      setTimeframe(snap.timeframe);
      setSessionStartCoins(snap.startingCoins);
      setSessionPeakEquity(snap.startingCoins);
      setCashBalance(snap.cashBalance);
      setLeverage(snap.leverage);
      setMarginUsed(snap.marginUsed);
      setSharesHeld(snap.sharesHeld);
      setEntryPrice(snap.entryPrice);
      setStopLossEnabled(snap.stopLossEnabled);
      setStopLossPrice(snap.stopLossPrice);
      setPendingLimit(snap.pendingLimit);
      setLoadedSetupTicket(snap.loadedSetupTicket);
      setTrades(snap.trades);
      setFomoMeter(Math.round(snap.fomoMeter));
    }

    setActiveBanner({
      kind: 'info',
      title: 'Challenge Round Ended — Normal Lab Restored',
      subtitle: 'Returned safely to your regular virtual Lab Coins balance.',
    });
  }, []);

  const startCompetitionChallenge = useCallback(
    (challengeId: CompetitionChallengeId) => {
      const challenge = COMPETITION_CHALLENGES.find((c) => c.id === challengeId);
      if (!challenge) return;

      if (activeDrillIdRef.current !== null) {
        exitDrillToLiveMarket();
      }

      const s = sessionRef.current;
      if (activeChallengeIdRef.current === null && liveSnapshotRef.current === null) {
        liveSnapshotRef.current = {
          pairId: s.pair.id,
          timeframe: s.timeframe,
          cashBalance: s.cashBalance,
          startingCoins: s.startingCoins,
          leverage: s.leverage,
          marginUsed: s.marginUsed,
          sharesHeld: s.sharesHeld,
          entryPrice: s.entryPrice,
          stopLossEnabled: s.stopLossEnabled,
          stopLossPrice: s.stopLossPrice,
          stopLossUsed: s.stopLossUsed,
          stopLossSaved: s.stopLossSaved,
          pendingLimit: s.pendingLimit,
          loadedSetupTicket: s.loadedSetupTicket,
          trades: [...s.trades],
          fomoMeter: s.fomoMeter,
          peakFomo: s.peakFomo,
          boughtAtResistance: s.boughtAtResistance,
          limitBuysFilled: s.limitBuysFilled,
        };
      }

      const nowMs = Date.now();
      activeChallengeIdRef.current = challengeId;
      setActiveChallengeId(challengeId);
      setChallengeStartMs(nowMs);
      setChallengePeakEquity(10000);
      setChallengeMaxDrawdownPct(0);
      setChallengeTradesCount(0);
      setChallengeMaxLevUsed(1);
      setChallengeStopLossMissingCount(0);
      setChallengeDebrief(null);

      setTraderStyleId('competition');
      setViewMode('pro');
      setShowHeatmap(true);
      setAdvancedRiskOpen(true);
      setDailyDrawdownLimitPct(challenge.maxDrawdownPct);

      s.startingCoins = 10000;
      s.cashBalance = 10000;
      s.leverage = 1;
      s.marginUsed = 0;
      s.sharesHeld = 0;
      s.entryPrice = null;
      s.stopLossEnabled = true;
      s.stopLossPrice = null;
      s.stopLossUsed = true;
      s.stopLossSaved = false;
      s.customTp1 = null;
      s.customTp2 = null;
      s.customTp1Hit = false;
      s.pendingLimit = null;
      s.loadedSetupTicket = null;
      s.trades = [];
      s.fomoMeter = 10;
      s.peakFomo = 10;
      s.fellForTrap = false;
      s.boughtAtResistance = false;
      s.limitBuysFilled = 0;
      s.sessionStartMs = nowMs;

      setSessionStartCoins(10000);
      setSessionPeakEquity(10000);
      setCashBalance(10000);
      setLeverage(1);
      setMarginUsed(0);
      setSharesHeld(0);
      setEntryPrice(null);
      setStopLossEnabled(true);
      setStopLossPrice(null);
      setPendingLimit(null);
      setLoadedSetupTicket(null);
      setTrades([]);
      setTradeMarkers([]);
      setFomoMeter(10);
      setFomoTip('');
      setActiveTab('chart');
      setActiveBanner({
        kind: 'info',
        title: `Challenge Started: ${challenge.title}`,
        subtitle: `${challenge.ruleSummary}. Virtual $10,000 challenge slate active!`,
      });
    },
    [exitDrillToLiveMarket]
  );

  // Instant Market Buy at real live price (supports Custom SL/TP sizing when enabled)
  const handleBuy = () => {
    const s = sessionRef.current;
    if (s.currentPrice <= 0) return;

    const useCustom = customRisk.enabled && riskPreview.valid;
    const spend = useCustom
      ? Math.min(riskPreview.positionMarginCoins, s.cashBalance)
      : Math.min(TRADE_ALLOCATION, s.cashBalance);

    if (spend < 100) {
      setFomoTip('All available Lab Coins are already invested—click Sell / Close first.');
      return;
    }

    const nowMs = Date.now();
    const secSinceLast = s.lastTradeMs ? (nowMs - s.lastTradeMs) / 1000 : 99;
    s.lastTradeMs = nowMs;

    const entryMistakes: string[] = [];
    let addedStress = 6;
    let tip = '';
    if (secSinceLast < 2.8) {
      addedStress += 32;
      entryMistakes.push('Rapid FOMO Click');
      tip = 'Slow down! Clicking Buy/Sell rapidly is FOMO talking—wait for structure or a Limit level.';
    }

    if (
      structure.resistanceZone &&
      s.currentPrice >= structure.resistanceZone.low &&
      s.currentPrice <= structure.resistanceZone.high * 1.003
    ) {
      s.boughtAtResistance = true;
      addedStress += 12;
      entryMistakes.push('Bought Inside Resistance');
      if (!tip) tip = 'You bought right inside Resistance—price often pauses or pulls back from ceilings!';
    }

    if (nowMs < s.activeTrapWindowUntilMs) {
      s.fellForTrap = true;
      addedStress += 16;
      entryMistakes.push('Chased Unverified Rumor');
      if (!tip) tip = 'Careful—that headline was an unverified rumor! Always verify the source label.';
    }

    if (htfBias.alignment === 'Counter-Trend Caution') {
      entryMistakes.push('Counter-HTF Entry');
    }

    if (!stopLossEnabled && !useCustom) {
      entryMistakes.push('No Stop-Loss Armed');
    }

    s.fomoMeter = Math.min(100, s.fomoMeter + addedStress);
    s.peakFomo = Math.max(s.peakFomo, s.fomoMeter);
    if (s.fomoMeter >= 70) {
      triggerScreenShake();
      setFomoTip(
        tip || 'High FOMO alert! Rapid emotional trades hurt accuracy—wait a few seconds before clicking.'
      );
    } else if (tip) {
      setFomoTip(tip);
    }

    const setupGradeForTrade: SetupSignalGrade | 'Unrated' =
      loadedSetupTicket && loadedSetupTicket.pairId === selectedPairId
        ? loadedSetupTicket.grade
        : activePairSignal.grade === 'A+ Setup' ||
          activePairSignal.grade === 'B+ Setup' ||
          activePairSignal.grade === 'B Setup'
        ? activePairSignal.grade
        : 'Unrated';

    const rrLabel = useCustom
      ? `1:${riskPreview.rrRatio2.toFixed(1)} R:R`
      : loadedSetupTicket && loadedSetupTicket.pairId === selectedPairId
      ? `1:${loadedSetupTicket.rrRatio2.toFixed(1)} R:R`
      : stopLossEnabled
      ? 'Default (-5% SL)'
      : 'Unprotected';

    executeBuyInternal(s.currentPrice, 'BUY', spend, {
      customSl: useCustom ? riskPreview.stopLossPrice : null,
      customTp1: useCustom ? riskPreview.tp1Price : null,
      customTp2: useCustom ? riskPreview.tp2Price : null,
      setupGrade: setupGradeForTrade,
      rrLabel,
      mistakes: entryMistakes,
    });
    if (activeChallengeIdRef.current !== null) {
      setChallengeTradesCount((c) => c + 1);
      setChallengeMaxLevUsed((prev) => (s.leverage > prev ? s.leverage : prev));
      if (!stopLossEnabled && !useCustom) {
        setChallengeStopLossMissingCount((c) => c + 1);
      }
    }
    soundFX.buy();
    setFomoMeter(Math.round(s.fomoMeter));
  };

  // Place / Cancel Pending Limit Buy Order
  const handleSetLimitBuy = () => {
    const s = sessionRef.current;
    if (s.currentPrice <= 0) return;

    if (s.pendingLimit) {
      s.pendingLimit = null;
      setPendingLimit(null);
      return;
    }

    if (s.cashBalance < 100) {
      setFomoTip('Not enough cash for a Limit Buy—close your open position first.');
      return;
    }

    const minOffset = s.pair.priceStep * 0.25;
    const safeTarget = Math.min(
      Number((s.currentPrice - minOffset).toFixed(s.pair.decimals)),
      Math.max(Number((s.currentPrice * 0.5).toFixed(s.pair.decimals)), Number(limitTargetInput.toFixed(s.pair.decimals)))
    );

    const useCustom = customRisk.enabled && riskPreview.valid;
    const order: PendingLimitOrder = {
      id: `lim-${Date.now()}`,
      targetPrice: safeTarget,
      amount: useCustom
        ? Math.min(riskPreview.positionMarginCoins, s.cashBalance)
        : Math.min(TRADE_ALLOCATION, s.cashBalance),
      createdAtMs: Date.now(),
    };
    s.pendingLimit = order;
    setPendingLimit(order);
    setLimitTargetInput(safeTarget);
    setActiveBanner({
      kind: 'limit',
      title: `Limit Buy Set at ${formatPairPrice(safeTarget, s.pair)}`,
      subtitle:
        'Your order is waiting below the live price and will fill automatically if the market dips to this level.',
    });
  };

  const handleSnapLimitToOb = () => {
    if (currentPrice <= 0) return;
    const bullOb = [...structure.orderBlocks]
      .reverse()
      .find((ob) => ob.kind === 'bullish' && ob.high < currentPrice - selectedPair.priceStep * 0.1);
    if (bullOb) {
      setLimitTargetInput(Number(bullOb.high.toFixed(selectedPair.decimals)));
    } else {
      setLimitTargetInput(
        Number(Math.max(currentPrice * 0.5, currentPrice - selectedPair.priceStep * 2).toFixed(selectedPair.decimals))
      );
    }
  };

  // Sell / Close Position at real live price
  const handleSellClose = () => {
    const s = sessionRef.current;
    if (s.sharesHeld <= 0 || s.currentPrice <= 0) return;

    const nowMs = Date.now();
    const secSinceLast = s.lastTradeMs ? (nowMs - s.lastTradeMs) / 1000 : 99;
    s.lastTradeMs = nowMs;

    if (secSinceLast < 2.2) {
      s.fomoMeter = Math.min(100, s.fomoMeter + 28);
      s.peakFomo = Math.max(s.peakFomo, s.fomoMeter);
      if (s.fomoMeter >= 70) {
        triggerScreenShake();
        setFomoTip('Easy there! Flip-flopping in and out within seconds builds stress.');
      }
    }

    const entryAtClose = s.entryPrice ?? s.currentPrice;
    const marginAtClose = s.marginUsed;
    const pnl = Number(((s.currentPrice - entryAtClose) * s.sharesHeld).toFixed(2));
    const proceeds = Number(Math.max(0, s.marginUsed + pnl).toFixed(2));
    const soldShares = s.sharesHeld;

    appendJournalEntry({
      pairId: s.pair.id,
      timeframe: s.timeframe,
      setupGrade: s.activeEntrySetupGrade,
      entryPrice: entryAtClose,
      exitPrice: s.currentPrice,
      rrRatioLabel: s.activeEntryRrLabel,
      pnlCoins: pnl,
      marginBase: marginAtClose,
      leverage: s.leverage,
      exitReason: 'Manual Close',
      mistakes: s.activeEntryMistakes,
    });

    s.cashBalance = Number((s.cashBalance + proceeds).toFixed(2));
    s.marginUsed = 0;
    s.sharesHeld = 0;
    s.entryPrice = null;
    s.stopLossPrice = null;
    s.customTp1 = null;
    s.customTp2 = null;
    s.customTp1Hit = false;
    s.activeEntrySetupGrade = 'Unrated';
    s.activeEntryRrLabel = 'Default (-5% SL)';
    s.activeEntryMistakes = [];
    s.slProtectionKind = 'safety';

    const record: TradeRecord = {
      id: `sell-${nowMs}`,
      type: 'SELL',
      price: s.currentPrice,
      shares: soldShares,
      amount: proceeds,
      timeMs: nowMs,
      pnl,
    };
    s.trades = [record, ...s.trades];

    setTradeMarkers((prev) => [
      ...prev,
      {
        timeMs: nowMs,
        price: s.currentPrice,
        marker: { type: 'sell', label: `Sell ${formatPairPrice(s.currentPrice, s.pair)}` },
      },
    ]);

    soundFX.sell(pnl >= 0);
    setCashBalance(s.cashBalance);
    setMarginUsed(0);
    setSharesHeld(0);
    setEntryPrice(null);
    setStopLossPrice(null);
    setFomoMeter(Math.round(s.fomoMeter));
    setTrades([...s.trades]);
  };

  // Partial Take-Profit: Close 50% of Open Virtual Position
  const handlePartialClose50 = () => {
    const s = sessionRef.current;
    if (s.sharesHeld <= 0 || s.currentPrice <= 0 || s.entryPrice === null) return;
    if (s.marginUsed < 200) {
      handleSellClose();
      return;
    }

    const nowMs = Date.now();
    const halfShares = s.sharesHeld / 2;
    const halfMargin = Number((s.marginUsed / 2).toFixed(2));
    const pnl = Number(((s.currentPrice - s.entryPrice) * halfShares).toFixed(2));
    const proceeds = Number(Math.max(0, halfMargin + pnl).toFixed(2));

    appendJournalEntry({
      pairId: s.pair.id,
      timeframe: s.timeframe,
      setupGrade: s.activeEntrySetupGrade,
      entryPrice: s.entryPrice,
      exitPrice: s.currentPrice,
      rrRatioLabel: s.activeEntryRrLabel,
      pnlCoins: pnl,
      marginBase: halfMargin,
      leverage: s.leverage,
      exitReason: 'Partial TP 50%',
      mistakes: s.activeEntryMistakes,
    });

    s.cashBalance = Number((s.cashBalance + proceeds).toFixed(2));
    s.marginUsed = Number((s.marginUsed - halfMargin).toFixed(2));
    s.sharesHeld = s.sharesHeld - halfShares;

    const record: TradeRecord = {
      id: `ptp-${nowMs}`,
      type: 'SELL',
      price: s.currentPrice,
      shares: halfShares,
      amount: proceeds,
      timeMs: nowMs,
      pnl,
    };
    s.trades = [record, ...s.trades];

    setTradeMarkers((prev) => [
      ...prev,
      {
        timeMs: nowMs,
        price: s.currentPrice,
        marker: { type: 'sell', label: `Partial 50% @ ${formatPairPrice(s.currentPrice, s.pair)}` },
      },
    ]);

    soundFX.sell(pnl >= 0);
    setCashBalance(s.cashBalance);
    setMarginUsed(s.marginUsed);
    setSharesHeld(s.sharesHeld);
    setTrades([...s.trades]);

    setActiveBanner({
      kind: 'bos',
      title: `Closed 50% (Partial TP) at ${formatPairPrice(s.currentPrice, s.pair)} (${pnl >= 0 ? '+' : '-'}$${Math.abs(pnl).toFixed(2)})`,
      subtitle:
        'Locking half your virtual gains reduces emotional pressure and lets your remaining 50% run with less stress. Consider moving SL to Breakeven next!',
    });
  };

  // Move Stop-Loss to Breakeven (when price is above entry)
  const handleMoveSlToBreakeven = () => {
    const s = sessionRef.current;
    if (s.sharesHeld <= 0 || s.entryPrice === null || s.currentPrice <= s.entryPrice * 1.0004) return;
    const bePrice = Number((s.entryPrice * 1.0003).toFixed(s.pair.decimals));
    s.stopLossEnabled = true;
    s.stopLossUsed = true;
    s.slProtectionKind = 'breakeven';
    s.stopLossPrice = bePrice;
    setStopLossEnabled(true);
    setStopLossPrice(bePrice);
    soundFX.limitFill();
    setActiveBanner({
      kind: 'safety',
      title: `Stop-Loss Moved to Breakeven (${formatPairPrice(bePrice, s.pair)})`,
      subtitle:
        'Capital protection locked in: even if the market reverses now, your virtual Stop-Loss prevents a winning trade from turning red.',
    });
  };

  // Trail Stop-Loss upward below recent HL swing or live price buffer
  const handleTrailStopLoss = () => {
    const s = sessionRef.current;
    if (s.sharesHeld <= 0 || s.entryPrice === null || s.currentPrice <= 0) return;
    const recentLowSwing = [...structure.swings]
      .reverse()
      .find((sw) => sw.kind === 'low' && sw.price < s.currentPrice * 0.997);
    const bufferCandidate = s.currentPrice * 0.988;
    const candidate =
      recentLowSwing && recentLowSwing.price > bufferCandidate * 0.98
        ? Math.max(bufferCandidate, recentLowSwing.price)
        : bufferCandidate;
    const nextSl = Number(
      Math.max(s.stopLossPrice ?? 0, Math.min(s.currentPrice * 0.996, candidate)).toFixed(
        s.pair.decimals
      )
    );
    s.stopLossEnabled = true;
    s.stopLossUsed = true;
    s.slProtectionKind = 'trail';
    s.stopLossPrice = nextSl;
    setStopLossEnabled(true);
    setStopLossPrice(nextSl);
    soundFX.limitFill();
    setActiveBanner({
      kind: 'safety',
      title: `Trailing Stop-Loss Raised to ${formatPairPrice(nextSl, s.pair)}`,
      subtitle:
        nextSl >= s.entryPrice
          ? 'Your trailing Stop-Loss is now above entry, locking in guaranteed virtual profit while leaving room to trend.'
          : 'Your Stop-Loss tightened beneath recent structure, shrinking downside risk as price advances.',
    });
  };

  const handleToggleStopLoss = () => {
    const next = !stopLossEnabled;
    setStopLossEnabled(next);
    const s = sessionRef.current;
    s.stopLossEnabled = next;
    if (next) {
      s.stopLossUsed = true;
      s.slProtectionKind = 'safety';
      if (s.sharesHeld > 0 && s.entryPrice !== null && s.currentPrice > 0) {
        const floor = Number(
          (Math.min(s.entryPrice, s.currentPrice) * (1 - STOP_LOSS_PCT)).toFixed(s.pair.decimals)
        );
        s.stopLossPrice = floor;
        setStopLossPrice(floor);
      }
    } else {
      s.stopLossPrice = null;
      setStopLossPrice(null);
    }
  };

  // Finish Live Session & Run Mistake Detective
  const handleFinishAndReview = () => {
    const s = sessionRef.current;
    let endingCash = s.cashBalance;
    if (s.sharesHeld > 0 && s.currentPrice > 0) {
      const pnl = (s.currentPrice - (s.entryPrice ?? s.currentPrice)) * s.sharesHeld;
      endingCash = Number(Math.max(0, endingCash + s.marginUsed + pnl).toFixed(2));
      s.marginUsed = 0;
      s.sharesHeld = 0;
      s.cashBalance = endingCash;
    }

    const report = buildRoundSummary({
      mode: s.mode,
      pairId: s.pair.id,
      timeframe: s.timeframe,
      startingCoins: s.startingCoins,
      endingCoins: endingCash,
      peakFomo: s.peakFomo,
      stopLossUsed: s.stopLossUsed,
      stopLossSaved: s.stopLossSaved,
      trades: s.trades,
      fellForTrap: s.fellForTrap,
      labLevel: s.labLevel,
      limitBuysFilled: s.limitBuysFilled,
      sweepsObserved: structure.sweepMarkers.length,
      bosObserved: structure.bosEvents.length,
      obTestedCount: structure.orderBlocks.filter((o) => o.tested).length,
      boughtAtResistance: s.boughtAtResistance,
    });

    soundFX.roundEnd();

    setMarginUsed(0);
    setSharesHeld(0);
    setEntryPrice(null);
    setStopLossPrice(null);
    setPendingLimit(null);
    setLoadedSetupTicket(null);
    setCashBalance(report.finalCoins);
    setLabCoins(report.finalCoins);
    setSessionStartCoins(report.finalCoins);
    setEarnedCoins((prev) => prev + report.earnedCoinsAdded);
    setRoundsPlayed((prev) => prev + 1);
    setEarnedBadges((prev) => {
      const existing = prev.find((b) => b.id === report.badgeId);
      if (existing) {
        return prev.map((b) => (b.id === report.badgeId ? { ...b, count: b.count + 1 } : b));
      }
      return [{ id: report.badgeId, title: report.badgeTitle, count: 1 }, ...prev];
    });

    // Reset session trackers for next round
    s.startingCoins = report.finalCoins;
    s.cashBalance = report.finalCoins;
    s.pendingLimit = null;
    s.loadedSetupTicket = null;
    s.limitBuysFilled = 0;
    s.stopLossUsed = s.stopLossEnabled;
    s.stopLossSaved = false;
    s.peakFomo = s.fomoMeter;
    s.fellForTrap = false;
    s.boughtAtResistance = false;
    s.trades = [];
    s.sessionStartMs = Date.now();
    setTrades([]);
    setTradeMarkers([]);
    setSummary(report);
  };

  const handleUpgradeLab = (targetLevel: number) => {
    const tier = LAB_TIERS.find((t) => t.level === targetLevel);
    if (!tier || targetLevel !== labLevel + 1) return;
    if (earnedCoins < tier.cost) return;

    soundFX.upgrade();
    setEarnedCoins((prev) => prev - tier.cost);
    const updatedCoins = Math.max(5000, Number((labCoins - tier.cost).toFixed(2)));
    setLabCoins(updatedCoins);
    if (sharesHeld === 0) {
      setCashBalance(updatedCoins);
      sessionRef.current.cashBalance = updatedCoins;
    }
    setLabLevel(tier.level);
    sessionRef.current.labLevel = tier.level;
  };

  const handleResetLab = () => {
    setLabCoins(10000);
    setSessionStartCoins(10000);
    setEarnedCoins(0);
    setLabLevel(1);
    setRoundsPlayed(0);
    setEarnedBadges([]);
    setCashBalance(10000);
    setMarginUsed(0);
    setSharesHeld(0);
    setEntryPrice(null);
    setStopLossPrice(null);
    setPendingLimit(null);
    setLoadedSetupTicket(null);
    setInspectedAlertSignal(null);
    setTrades([]);
    setTradeMarkers([]);
    setSummary(null);
    setActiveDrillId(null);
    setActiveChallengeId(null);
    setShowResetConfirmModal(false);
    setActiveBanner({
      kind: 'safety',
      title: 'Virtual Lab Reset to $10,000',
      subtitle: 'Fresh virtual Lab Coins balance ready. Zero real money involved.',
    });

    sessionRef.current.startingCoins = 10000;
    sessionRef.current.cashBalance = 10000;
    sessionRef.current.marginUsed = 0;
    sessionRef.current.sharesHeld = 0;
    sessionRef.current.entryPrice = null;
    sessionRef.current.stopLossPrice = null;
    sessionRef.current.pendingLimit = null;
    sessionRef.current.loadedSetupTicket = null;
    sessionRef.current.trades = [];
    sessionRef.current.sessionStartMs = Date.now();

    localStorage.removeItem(STORAGE_KEY);
  };

  // Computed live equity, Daily Drawdown Guard, Readiness & Pre-Entry Checklist statuses
  const activeTraderProfile = useMemo(
    () => TRADER_STYLE_PROFILES.find((p) => p.id === traderStyleId) ?? TRADER_STYLE_PROFILES[0],
    [traderStyleId]
  );

  const unrealizedPnl =
    sharesHeld > 0 && entryPrice !== null ? (currentPrice - entryPrice) * sharesHeld : 0;
  const positionValue = sharesHeld > 0 ? Math.max(0, marginUsed + unrealizedPnl) : 0;
  const totalEquity = cashBalance + positionValue;
  const liveSessionPnl = totalEquity - sessionStartCoins;
  const unrealizedPct =
    sharesHeld > 0 && marginUsed > 0 ? (unrealizedPnl / marginUsed) * 100 : 0;

  useEffect(() => {
    setSessionPeakEquity((prev) => (totalEquity > prev ? totalEquity : prev));
    if (activeChallengeId !== null) {
      const nextPeak = Math.max(challengePeakEquity, totalEquity);
      if (nextPeak > challengePeakEquity) {
        setChallengePeakEquity(nextPeak);
      }
      const ddPct = nextPeak > 0 ? ((nextPeak - totalEquity) / nextPeak) * 100 : 0;
      setChallengeMaxDrawdownPct((prev) => (ddPct > prev ? ddPct : prev));
    }
  }, [totalEquity, activeChallengeId, challengePeakEquity]);

  const drawdownGuard = useMemo<DailyDrawdownGuardState>(() => {
    const peak = Math.max(sessionPeakEquity, sessionStartCoins, totalEquity);
    const ddCoins = Math.max(0, Number((peak - totalEquity).toFixed(2)));
    const ddPct = peak > 0 ? Number(((ddCoins / peak) * 100).toFixed(2)) : 0;
    const status: DailyDrawdownGuardState['status'] =
      ddPct >= dailyDrawdownLimitPct
        ? 'breached'
        : ddPct >= dailyDrawdownLimitPct * 0.7
        ? 'warning'
        : 'safe';
    return {
      limitPct: dailyDrawdownLimitPct,
      sessionPeakEquity: peak,
      currentDrawdownPct: ddPct,
      currentDrawdownCoins: ddCoins,
      status,
    };
  }, [sessionPeakEquity, sessionStartCoins, totalEquity, dailyDrawdownLimitPct]);

  const competitionReadiness = useMemo(
    () =>
      computeCompetitionReadiness({
        journalEntries,
        currentDrawdownPct: drawdownGuard.currentDrawdownPct,
        dailyLimitPct: drawdownGuard.limitPct,
        peakFomo: sessionRef.current.peakFomo,
        stopLossEnabled,
        roundsPlayed: roundsPlayed + challengeHistory.length,
      }),
    [
      journalEntries,
      drawdownGuard.currentDrawdownPct,
      drawdownGuard.limitPct,
      stopLossEnabled,
      roundsPlayed,
      challengeHistory.length,
    ]
  );

  const finishCompetitionChallenge = useCallback(() => {
    const chId = activeChallengeIdRef.current;
    if (!chId) return;
    const challenge = COMPETITION_CHALLENGES.find((c) => c.id === chId);
    if (!challenge) return;

    const s = sessionRef.current;
    let endingEquity = s.cashBalance;
    if (s.sharesHeld > 0 && s.currentPrice > 0) {
      const pnl = (s.currentPrice - (s.entryPrice ?? s.currentPrice)) * s.sharesHeld;
      endingEquity = Number(Math.max(0, s.cashBalance + s.marginUsed + pnl).toFixed(2));
      s.marginUsed = 0;
      s.sharesHeld = 0;
      s.cashBalance = endingEquity;
    }

    const roundJournal = journalEntries.filter((j) => j.timestampMs >= challengeStartMs);
    const debrief = buildCompetitionDebrief({
      challenge,
      startingEquity: 10000,
      endingEquity,
      maxDrawdownObservedPct: challengeMaxDrawdownPct,
      tradesCount: Math.max(challengeTradesCount, roundJournal.length),
      journalInRound: roundJournal,
      peakFomo: s.peakFomo,
      maxLeverageUsed: challengeMaxLevUsed,
      stopLossMissingCount: challengeStopLossMissingCount,
      boughtAtResistance: s.boughtAtResistance,
      fellForTrap: s.fellForTrap,
      readinessScore: competitionReadiness.overallScore,
    });

    soundFX.roundEnd();
    setEarnedCoins((prev) => prev + debrief.earnedCoinsAdded);
    setChallengeHistory((prev) => [debrief, ...prev].slice(0, 10));
    setChallengeDebrief(debrief);
    exitChallengeToLiveMarket();
  }, [
    journalEntries,
    challengeStartMs,
    challengeMaxDrawdownPct,
    challengeTradesCount,
    challengeMaxLevUsed,
    challengeStopLossMissingCount,
    competitionReadiness.overallScore,
    exitChallengeToLiveMarket,
  ]);

  const activePairSignal = useMemo(() => {
    const existingFeed = setupAlerts.find((a) => a.pairId === selectedPairId);
    if (candles.length >= 10) {
      const liveEval = evaluateLiveSetupSignal({
        pair: selectedPair,
        candles,
        structure,
        orderflow,
        fundingSnapshot: activeFunding,
        dataSourceMode: activeDrillId !== null ? 'simulated' : feedFreshness,
        sourceLabel: feedSourceName,
        timestampMs: feedLastUpdatedMs,
      });
      if (
        existingFeed &&
        existingFeed.grade === liveEval.grade &&
        existingFeed.direction === liveEval.direction &&
        existingFeed.score === liveEval.score
      ) {
        liveEval.detectedAtMs = existingFeed.detectedAtMs;
      }
      return liveEval;
    }
    if (existingFeed) return existingFeed;
    if (inspectedAlertSignal && inspectedAlertSignal.pairId === selectedPairId) {
      return inspectedAlertSignal;
    }
    return evaluateLiveSetupSignal({
      pair: selectedPair,
      candles,
      structure,
      orderflow,
      fundingSnapshot: activeFunding,
      dataSourceMode: activeDrillId !== null ? 'simulated' : feedFreshness,
      sourceLabel: feedSourceName,
      timestampMs: feedLastUpdatedMs,
    });
  }, [
    setupAlerts,
    selectedPairId,
    inspectedAlertSignal,
    selectedPair,
    candles,
    structure,
    orderflow,
    activeFunding,
    activeDrillId,
    feedFreshness,
    feedSourceName,
    feedLastUpdatedMs,
  ]);

  const activeTradePlan = useMemo(
    () =>
      buildSetupTradePlan({
        pair: selectedPair,
        signal: activePairSignal,
        structure,
        orderflow,
        currentPrice,
        fundingSnapshot: activeFunding,
      }),
    [selectedPair, activePairSignal, structure, orderflow, currentPrice, activeFunding]
  );

  const confluenceScan = useMemo(
    () =>
      evaluateSetupConfluence({
        pair: selectedPair,
        currentPrice,
        structure,
        stopLossEnabled,
        candles,
        fundingSnapshot: activeFunding,
        orderflow,
      }),
    [selectedPair, currentPrice, structure, stopLossEnabled, candles, activeFunding, orderflow]
  );

  const isNearResistance =
    structure.resistanceZone !== null &&
    currentPrice > 0 &&
    currentPrice >= structure.resistanceZone.low &&
    currentPrice <= structure.resistanceZone.high * 1.004;

  const activeBullOb = useMemo(
    () => [...structure.orderBlocks].reverse().find((ob) => ob.kind === 'bullish') ?? null,
    [structure.orderBlocks]
  );

  const isInsideBullOb =
    activeBullOb !== null &&
    currentPrice > 0 &&
    currentPrice >= activeBullOb.low * 0.998 &&
    currentPrice <= activeBullOb.high * 1.002;

  const structureRhythm = useMemo(() => {
    const recentHigh = [...structure.swings].reverse().find((s) => s.kind === 'high');
    const recentLow = [...structure.swings].reverse().find((s) => s.kind === 'low');
    if (recentHigh?.label === 'HH' && recentLow?.label === 'HL') {
      return { label: 'Uptrend (HH + HL)', tone: 'bull' as const };
    }
    if (recentHigh?.label === 'LH' && recentLow?.label === 'LL') {
      return { label: 'Downtrend (LH + LL)', tone: 'bear' as const };
    }
    if (recentHigh?.label === 'HH' || recentLow?.label === 'HL') {
      return { label: `Higher Rhythm (${recentHigh?.label ?? recentLow?.label})`, tone: 'bull' as const };
    }
    if (recentHigh?.label === 'LH' || recentLow?.label === 'LL') {
      return { label: `Lower Rhythm (${recentHigh?.label ?? recentLow?.label})`, tone: 'bear' as const };
    }
    return { label: 'Forming H / L Structure', tone: 'neutral' as const };
  }, [structure.swings]);

  const htfBias = useMemo(
    () =>
      analyzeHtfBias({
        pair: selectedPair,
        h1Candles,
        h4Candles,
        ltfDirection: activePairSignal.direction,
        ltfRhythmTone: structureRhythm.tone,
      }),
    [selectedPair, h1Candles, h4Candles, activePairSignal.direction, structureRhythm.tone]
  );

  const sessionContext = useMemo(
    () => getMarketSessionContext(nowClock, candles, selectedPair),
    [nowClock, candles, selectedPair]
  );

  const riskPreview = useMemo(
    () =>
      calculateRiskPlanMetrics({
        entryPrice: pendingLimit ? limitTargetInput : currentPrice,
        stopLossPrice: Number(customRisk.slPriceInput),
        tp1Price: Number(customRisk.tp1PriceInput),
        tp2Price: Number(customRisk.tp2PriceInput),
        availableCash: cashBalance,
        leverage,
        riskMode: customRisk.riskMode,
        riskPct: customRisk.riskPct,
        riskFixedCoins: customRisk.riskFixedCoins,
        decimals: selectedPair.decimals,
      }),
    [
      pendingLimit,
      limitTargetInput,
      currentPrice,
      customRisk,
      cashBalance,
      leverage,
      selectedPair.decimals,
    ]
  );

  const chartTradePlan = useMemo<SetupTradePlan | null>(() => {
    if (customRisk.enabled && riskPreview.valid) {
      return {
        pairId: selectedPairId,
        grade: activePairSignal.grade,
        direction: 'LONG / BULLISH',
        entryLow: riskPreview.entryPrice,
        entryHigh: riskPreview.entryPrice,
        entryMid: riskPreview.entryPrice,
        stopLoss: riskPreview.stopLossPrice,
        tp1: riskPreview.tp1Price,
        tp2: riskPreview.tp2Price,
        rrRatio1: riskPreview.rrRatio1,
        rrRatio2: riskPreview.rrRatio2,
        whaleContext: 'Custom Risk Calculator Levels Active',
        explanation: `Custom risk plan risking $${riskPreview.lossAtSlCoins.toFixed(2)} at SL for +$${riskPreview.profitAtTp2Coins.toFixed(2)} at TP2.`,
      };
    }
    return activeTradePlan;
  }, [customRisk.enabled, riskPreview, selectedPairId, activePairSignal.grade, activeTradePlan]);

  const latestBos = structure.bosEvents[structure.bosEvents.length - 1] ?? null;

  const coachTip = useMemo(() => {
    if (currentPrice <= 0) {
      return `Connecting to real-time ${selectedPairId} market data...`;
    }
    if (drawdownGuard.status === 'breached') {
      return `Daily Drawdown Limit (${drawdownGuard.limitPct}%) reached—practice stopping or shrinking size until the next session.`;
    }
    if (fomoMeter >= 70 && fomoTip) return fomoTip;
    if (isNearResistance && sharesHeld === 0) {
      return `${selectedPairId} is inside its live Resistance Ceiling—wait for a pullback or set a Limit Buy below instead of chasing.`;
    }
    if (isInsideBullOb && sharesHeld === 0) {
      return `${selectedPairId} is testing a Bullish Order Block! Watch live candle reaction here before entering.`;
    }
    if (pendingLimit) {
      return `Limit Buy waiting at ${formatPairPrice(pendingLimit.targetPrice, selectedPair)}. It fills automatically if the live price dips there.`;
    }
    if (sharesHeld === 0) {
      return `${activeTraderProfile.shortLabel} Focus: ${activeTraderProfile.mentorHint}`;
    }
    if (!stopLossEnabled) {
      return 'Turn ON Safety Stop-Loss (-5%) so a sudden live drop cannot wipe out your Virtual Lab Coins.';
    }
    if (unrealizedPnl > 20) {
      return 'Nice green move on the live chart! Try Close 50% (Partial TP) or move SL → Breakeven to lock virtual gains.';
    }
    return latestBos
      ? `Live ${latestBos.direction === 'bullish' ? 'Bullish' : 'Bearish'} BOS detected. Stay calm with Stop-Loss armed.`
      : 'Stop-Loss is guarding your floor. Watch live candlesticks and Highs/Lows.';
  }, [
    currentPrice,
    selectedPairId,
    selectedPair,
    drawdownGuard.status,
    drawdownGuard.limitPct,
    fomoMeter,
    fomoTip,
    isNearResistance,
    sharesHeld,
    isInsideBullOb,
    pendingLimit,
    activeTraderProfile.shortLabel,
    activeTraderProfile.mentorHint,
    stopLossEnabled,
    unrealizedPnl,
    latestBos,
  ]);

  const fomoStateLabel =
    fomoMeter >= 70
      ? 'High FOMO · Slow Down'
      : fomoMeter >= 40
      ? 'Getting Anxious'
      : 'Calm & Patient';

  const firstOpen = candles.length > 0 ? candles[0].open : currentPrice;
  const sessionWindowDeltaPct =
    firstOpen > 0 && currentPrice > 0 ? ((currentPrice - firstOpen) / firstOpen) * 100 : 0;

  return (
    <div
      className={`min-h-screen overflow-x-clip bg-[#0B101B] text-slate-100 flex flex-col ${
        isShaking ? 'animate-fomo-shake' : ''
      }`}
    >
      {/* Launch Splash Screen (Once per session, ~1.7s smooth fade into Home) */}
      {splashPhase !== 'done' && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading TradeLab"
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0B101B] px-6 transition-opacity duration-300 ${
            splashPhase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#0D1321] shadow-[0_0_40px_rgba(34,211,238,0.16)]">
            {!logoImgFailed ? (
              <img
                src={tradeLabLogoUrl}
                alt="TradeLab logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 32 32" className="h-12 w-12" aria-hidden="true">
                <path
                  d="M16 3L5 7.2V15.4C5 22.1 9.7 27.6 16 29.5C22.3 27.6 27 22.1 27 15.4V7.2L16 3Z"
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <line x1="11" y1="11" x2="11" y2="22" stroke="#22D3EE" strokeWidth="1.4" />
                <rect x="9.5" y="13.5" width="3" height="5.5" rx="0.6" fill="#22D3EE" />
                <line x1="16" y1="9" x2="16" y2="23.5" stroke="#14B8A6" strokeWidth="1.4" />
                <rect x="14.5" y="11.5" width="3" height="7" rx="0.6" fill="#14B8A6" />
                <line x1="21" y1="10.5" x2="21" y2="21" stroke="#22D3EE" strokeWidth="1.4" />
                <rect x="19.5" y="13" width="3" height="5" rx="0.6" fill="#22D3EE" />
              </svg>
            )}
          </div>
          <h1 className="mt-5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            TradeLab
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
            Virtual Trading Lab · Practice Edition
          </p>
          <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-slate-800/90">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-cyan-400 to-teal-400 animate-splash-progress" />
          </div>
        </div>
      )}
      {/* Top Bar Contract (Desktop & Mobile Header) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0D1321]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-3 lg:gap-5 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3 lg:gap-6 min-w-0 flex-1">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('home');
              }}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-cyan-400/35 bg-[#0D1321] shadow-sm">
                {!logoImgFailed ? (
                  <img
                    src={tradeLabLogoUrl}
                    alt="TradeLab logo"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <svg
                    viewBox="0 0 32 32"
                    className="h-6 w-6"
                    aria-hidden="true"
                  >
                    <path
                      d="M16 3L5 7.2V15.4C5 22.1 9.7 27.6 16 29.5C22.3 27.6 27 22.1 27 15.4V7.2L16 3Z"
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <line x1="11" y1="11" x2="11" y2="22" stroke="#22D3EE" strokeWidth="1.4" />
                    <rect x="9.5" y="13.5" width="3" height="5.5" rx="0.6" fill="#22D3EE" />
                    <line x1="16" y1="9" x2="16" y2="23.5" stroke="#14B8A6" strokeWidth="1.4" />
                    <rect x="14.5" y="11.5" width="3" height="7" rx="0.6" fill="#14B8A6" />
                    <line x1="21" y1="10.5" x2="21" y2="21" stroke="#22D3EE" strokeWidth="1.4" />
                    <rect x="19.5" y="13" width="3" height="5" rx="0.6" fill="#22D3EE" />
                  </svg>
                )}
              </span>
              <span className="font-display text-xl font-bold tracking-tight text-white group-hover:text-cyan-200 transition-colors">
                TradeLab
              </span>
            </a>

            <nav
              aria-label="Primary sections"
              className="hidden md:flex items-center gap-3 lg:gap-5 text-xs lg:text-sm font-medium min-w-0 overflow-x-auto"
            >
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'markets', label: 'Markets' },
                  { id: 'chart', label: 'Chart & Trade' },
                  { id: 'signals', label: 'Signals & Whales' },
                  { id: 'compete', label: 'Drills & Compete' },
                  { id: 'news', label: 'News & Lab' },
                ] as const
              ).map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-0.5 py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-emerald-400 text-white font-semibold'
                        : 'border-transparent text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <div className="hidden lg:flex items-center gap-3 rounded-lg border border-slate-800/90 bg-[#0B101B] px-3 py-1.5 font-mono text-xs tabular-nums whitespace-nowrap shrink-0">
              <span className="text-slate-400 whitespace-nowrap shrink-0">
                Lab:{' '}
                <strong className="text-white">${formatMoney(totalEquity)}</strong>
              </span>
              <span className="text-slate-700 shrink-0" aria-hidden="true">|</span>
              <span className="text-slate-400 whitespace-nowrap shrink-0">
                Earned:{' '}
                <strong className="text-emerald-400">${earnedCoins.toLocaleString('en-US')}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={handleFinishAndReview}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-3 sm:px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Finish &amp; Mistake Detective</span>
              <span className="sm:hidden">Detective</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Multi-View Workspace */}
      <main id="top" className="mx-auto w-full max-w-[1520px] min-w-0 flex-1 px-4 sm:px-6 pt-5 pb-24 md:pb-8">
        {/* VIEW 1: HOME (Focused 3-Section Overview) */}
        {activeTab === 'home' && (() => {
          const nextMilestone = (() => {
            if (totalEquity < 1500) {
              return {
                title: 'Fresh Start Available',
                subtitle: `Balance is $${formatMoney(totalEquity)}. Reset to $10,000 anytime in News & Lab.`,
                cta: 'Reset Virtual Lab →',
                onAction: () => {
                  setNewsSubTab('lab');
                  setActiveTab('news');
                },
              };
            }
            if (nextTier && earnedCoins >= nextTier.cost) {
              return {
                title: `Upgrade Ready: ${nextTier.name}`,
                subtitle: `You have ${earnedCoins.toLocaleString('en-US')} Earned Coins to unlock Level ${nextTier.level}.`,
                cta: `Unlock ${nextTier.name} →`,
                onAction: () => {
                  setNewsSubTab('lab');
                  setActiveTab('news');
                },
              };
            }
            if (nextTier) {
              const remaining = Math.max(0, nextTier.cost - earnedCoins);
              if (sharesHeld > 0) {
                return {
                  title: `Next Milestone: ${nextTier.name}`,
                  subtitle: `Manage ${selectedPairId} or review to earn +${remaining.toLocaleString('en-US')} Coins.`,
                  cta: `Manage ${selectedPairId} →`,
                  onAction: () => setActiveTab('chart'),
                };
              }
              return {
                title: `Next Milestone: ${nextTier.name}`,
                subtitle:
                  trades.length === 0 && roundsPlayed === 0
                    ? `Take 1 practice trade or Scenario Drill toward ${nextTier.cost.toLocaleString('en-US')} Coins.`
                    : `Earn +${remaining.toLocaleString('en-US')} more Coins via Chart & Trade or Drills.`,
                cta: trades.length === 0 ? `Practice ${selectedPairId} →` : 'Try a Scenario Drill →',
                onAction: () => setActiveTab(trades.length === 0 ? 'chart' : 'compete'),
              };
            }
            return {
              title: 'Top Desk Unlocked',
              subtitle: 'All upgrades unlocked. Sharpen consistency in Competition Prep.',
              cta: 'Open Drills & Compete →',
              onAction: () => setActiveTab('compete'),
            };
          })();

          return (
          <div className="space-y-6">
            {/* Section 1 — Status & Coins */}
            <section
              aria-label="Status and Lab Coins"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-xl border border-slate-800/90 bg-[#121A2B] px-5 py-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800/90 border border-slate-700/80 text-amber-400">
                  <Coins className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Virtual Lab Coins</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-white">
                    ${formatMoney(totalEquity)}
                  </p>
                  <p className="text-[11px] text-slate-500">Practice only</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Earned Coins</p>
                  <p className="font-mono text-lg font-semibold tabular-nums text-emerald-400">
                    ${earnedCoins.toLocaleString('en-US')} Coins
                  </p>
                  {nextTier && earnedCoins >= nextTier.cost ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('news')}
                      className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      Upgrade Ready →
                    </button>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      {nextTier ? `${nextTier.cost - earnedCoins} more to Level ${nextTier.level}` : 'All tiers unlocked'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800/90 border border-slate-700/80 text-emerald-400">
                  <LabTierIcon level={currentTier.level} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Current Lab</p>
                  <p className="truncate font-display text-sm font-semibold text-slate-100">
                    {currentTier.name} · Level {currentTier.level}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{currentTier.perk}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        activeDrillId !== null
                          ? 'bg-amber-400 animate-pulse'
                          : feedStatus === 'error'
                          ? 'bg-rose-400'
                          : feedStatus === 'connecting'
                          ? 'bg-amber-400 animate-pulse'
                          : feedFreshness === 'live_stream'
                          ? 'bg-emerald-400 animate-pulse'
                          : feedFreshness === 'snapshot_poll'
                          ? 'bg-sky-400 animate-pulse'
                          : 'bg-amber-400'
                      }`}
                    />
                    <span
                      className={`font-semibold ${
                        activeDrillId !== null
                          ? 'text-amber-300'
                          : feedStatus === 'error'
                          ? 'text-rose-400'
                          : feedStatus === 'connecting'
                          ? 'text-amber-300'
                          : feedFreshness === 'live_stream'
                          ? 'text-emerald-400'
                          : feedFreshness === 'snapshot_poll'
                          ? 'text-sky-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {activeDrillId !== null
                        ? 'SIMULATED REPLAY'
                        : feedStatus === 'error'
                        ? 'FEED OFFLINE'
                        : feedStatus === 'connecting'
                        ? 'CONNECTING'
                        : feedFreshness === 'live_stream'
                        ? 'LIVE STREAM'
                        : feedFreshness === 'snapshot_poll'
                        ? 'SNAPSHOT / DELAYED'
                        : 'SIMULATED FEED'}
                    </span>
                  </div>
                  <p className="truncate font-mono text-xs tabular-nums text-slate-200 mt-0.5">
                    {selectedPairId} · {currentPrice > 0 ? formatPairPrice(currentPrice, selectedPair) : 'Loading'}
                  </p>
                  <p className="truncate font-mono text-[11px] tabular-nums text-slate-500">
                    Updated {formatAgeCompact(feedLastUpdatedMs, nowClock.getTime())} · {sessionContext.sessionName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  title={soundEnabled ? 'Sound On' : 'Sound Off'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
              </div>
            </section>

            {/* Section 2 — Pick Your Trader Style */}
            <TraderStyleSelector
              selectedStyleId={traderStyleId}
              onSelectStyle={handleSelectTraderStyle}
            />

            {/* Section 3 — Pick Your Next Step (Single Compact Milestone Card) */}
            <section
              aria-label="Pick Your Next Step"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-emerald-500/35 bg-[#121A2B] p-5"
            >
              <div className="flex items-start gap-3 w-full sm:w-auto min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-400 mt-0.5">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-emerald-400">
                    Pick Your Next Step
                  </p>
                  <h2 className="font-display text-base font-bold text-white leading-snug mt-0.5">
                    {nextMilestone.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 leading-snug">
                    {nextMilestone.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={nextMilestone.onAction}
                className="w-full sm:w-auto rounded-lg bg-emerald-500 px-4 py-2.5 sm:py-2 text-center text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {nextMilestone.cta}
              </button>
            </section>

            {/* Clean Home Bottom Area: How TradeLab Works + Compact Safe-Practice Note */}
            <div className="flex flex-col items-center gap-2 pt-2 pb-1 text-center">
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#121A2B] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                How TradeLab Works
              </button>
              <p className="text-[11px] text-slate-500">
                100% risk-free virtual practice companion · Zero real money
              </p>
            </div>
          </div>
          );
        })()}

        {/* VIEW 2: MARKETS (Dedicated Full-Width Watchlist) */}
        {activeTab === 'markets' && (
          <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-[#121A2B] px-5 py-4">
              <div>
                <h1 className="font-display text-xl font-bold text-white">
                  Global Markets Watchlist
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Binance Spot &amp; Futures (Live/Snapshot), World Forex &amp; Metals (Snapshot/Delayed), Indices &amp; Oil (Simulated Backup) ·{' '}
                  <strong className="text-emerald-300">{activeTraderProfile.shortLabel}</strong> · {sessionContext.sessionName}
                </p>
                {(() => {
                  const loadedTickers = Object.values(watchlistTickers).filter(
                    (t): t is WatchlistTicker => Boolean(t)
                  );
                  const liveOrSnapCount = loadedTickers.filter(
                    (t) => t.freshness === 'live_stream' || t.freshness === 'snapshot_poll'
                  ).length;
                  const simCount = loadedTickers.filter((t) => t.freshness === 'simulated').length;
                  return (
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                      Feed Transparency: <span className="text-emerald-400">{liveOrSnapCount} Live/Snapshot</span> ·{' '}
                      <span className="text-amber-300">{simCount} Simulated</span>
                    </p>
                  );
                })()}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right">
                  <p className="text-[11px] text-slate-400">Active Pair</p>
                  <p className="font-mono text-sm font-bold tabular-nums text-white">
                    {selectedPairId} · {currentPrice > 0 ? formatPairPrice(currentPrice, selectedPair) : 'Loading'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('chart')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                >
                  <CandlestickChart className="h-3.5 w-3.5" aria-hidden="true" />
                  Open Chart &amp; Trade
                </button>
              </div>
            </section>

            <section
              aria-label="Live Market Watchlist"
              className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1 text-xs">
                  {(
                    [
                      { id: 'all', label: `All (${PAIR_LIST.length})` },
                      {
                        id: 'crypto',
                        label: `Crypto (${PAIR_LIST.filter((p) => p.category === 'crypto').length})`,
                      },
                      {
                        id: 'futures',
                        label: `Futures (${PAIR_LIST.filter((p) => p.category === 'futures').length})`,
                      },
                      {
                        id: 'nse_bse',
                        label: `NSE & BSE (${PAIR_LIST.filter((p) => p.category === 'nse' || p.category === 'bse').length})`,
                      },
                      {
                        id: 'mcx',
                        label: `MCX (${PAIR_LIST.filter((p) => p.category === 'mcx').length})`,
                      },
                      {
                        id: 'forex',
                        label: `Forex (${PAIR_LIST.filter((p) => p.category === 'forex').length})`,
                      },
                      {
                        id: 'commodities',
                        label: `Commodities (${PAIR_LIST.filter((p) => p.category === 'commodity').length})`,
                      },
                      {
                        id: 'indices',
                        label: `Indices (${PAIR_LIST.filter((p) => p.category === 'index').length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setWatchlistFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        watchlistFilter === tab.id
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={watchlistQuery}
                      onChange={(e) => setWatchlistQuery(e.target.value)}
                      placeholder="Search pair or coin..."
                      aria-label="Search market pairs"
                      className="w-48 sm:w-60 rounded-lg border border-slate-800 bg-[#0B101B] py-1.5 pl-8 pr-7 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500/70 focus:outline-none"
                    />
                    {watchlistQuery && (
                      <button
                        type="button"
                        onClick={() => setWatchlistQuery('')}
                        aria-label="Clear pair search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={refreshWatchlist}
                    title="Refresh watchlist prices"
                    aria-label="Refresh watchlist prices"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B101B] px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Refresh
                  </button>
                </div>
              </div>

              {(() => {
                const q = watchlistQuery.trim().toLowerCase();
                const visiblePairs = PAIR_LIST.filter((p) => {
                  const matchesCat =
                    watchlistFilter === 'all'
                      ? true
                      : watchlistFilter === 'crypto'
                      ? p.category === 'crypto'
                      : watchlistFilter === 'futures'
                      ? p.category === 'futures'
                      : watchlistFilter === 'nse_bse'
                      ? p.category === 'nse' || p.category === 'bse'
                      : watchlistFilter === 'mcx'
                      ? p.category === 'mcx'
                      : watchlistFilter === 'forex'
                      ? p.category === 'forex'
                      : watchlistFilter === 'commodities'
                      ? p.category === 'commodity'
                      : p.category === 'index';
                  if (!matchesCat) return false;
                  if (!q) return true;
                  return (
                    p.id.toLowerCase().includes(q) ||
                    p.label.toLowerCase().includes(q) ||
                    p.shortName.toLowerCase().includes(q)
                  );
                });

                if (visiblePairs.length === 0) {
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0E1523] px-4 py-4 text-xs text-slate-400">
                      <span>No pairs matched &ldquo;{watchlistQuery.trim()}&rdquo;.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setWatchlistQuery('');
                          setWatchlistFilter('all');
                        }}
                        className="font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                      >
                        Reset filter
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {visiblePairs.map((pairItem) => {
                      const ticker = watchlistTickers[pairItem.id];
                      const isSelected = selectedPairId === pairItem.id;
                      const priceVal =
                        isSelected && currentPrice > 0
                          ? currentPrice
                          : ticker?.price ?? pairItem.fallbackRefPrice;
                      const pct = ticker?.change24hPct;
                      const pairFreshness: DataFreshnessMode = isSelected
                        ? activeDrillId !== null
                          ? 'simulated'
                          : feedFreshness
                        : ticker?.freshness ??
                          (pairItem.binanceSymbol || pairItem.binanceFuturesSymbol || pairItem.fxBase
                            ? 'snapshot_poll'
                            : 'simulated');
                      const statusLabel =
                        !ticker && !isSelected
                          ? 'Loading'
                          : formatFreshnessLabel(pairFreshness);
                      const statusColor =
                        pairFreshness === 'live_stream'
                          ? 'text-emerald-400'
                          : pairFreshness === 'snapshot_poll'
                          ? 'text-sky-300'
                          : 'text-amber-300';
                      const pairFunding = fundingRates[pairItem.id];
                      const pairUpdatedMs = isSelected
                        ? feedLastUpdatedMs
                        : ticker?.updatedAtMs ?? 0;

                      return (
                        <button
                          key={pairItem.id}
                          type="button"
                          onClick={() => {
                            handleSelectPair(pairItem.id);
                            setActiveTab('chart');
                          }}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500/80 bg-emerald-500/12 text-white'
                              : 'border-slate-800 bg-[#0E1523] text-slate-200 hover:border-slate-700 hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-display text-sm font-bold tracking-tight text-white block truncate">
                                {pairItem.id}
                              </span>
                              <span className="text-[11px] text-slate-400 block truncate">
                                {pairItem.label}
                              </span>
                            </div>
                            <span className={`text-[10px] font-semibold whitespace-nowrap ${statusColor}`}>
                              {statusLabel}
                            </span>
                          </div>

                          <div className="mt-3 flex items-baseline justify-between gap-2">
                            <p className="font-mono text-base font-bold tabular-nums text-white">
                              {formatPairPrice(priceVal, pairItem)}
                            </p>
                            {pct !== null && pct !== undefined && (
                              <span
                                className={`font-mono text-xs font-semibold tabular-nums ${
                                  pct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {pct >= 0 ? '+' : ''}
                                {pct.toFixed(2)}%
                              </span>
                            )}
                          </div>

                          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                            {pairFunding && pairFunding.status !== 'na' ? (
                              <span
                                className={
                                  pairFunding.regime === 'negative'
                                    ? 'text-teal-300'
                                    : pairFunding.regime === 'extreme_high'
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                                }
                              >
                                Funding {pairFunding.ratePct >= 0 ? '+' : ''}
                                {pairFunding.ratePct.toFixed(3)}%
                              </span>
                            ) : (
                              <span className="font-sans text-slate-500 truncate">
                                {ticker?.source ?? 'Simulated Feed'}
                              </span>
                            )}
                            <span className="font-sans font-semibold text-emerald-400">
                              Trade →
                            </span>
                          </div>

                          <p className="mt-1 truncate font-mono text-[10px] tabular-nums text-slate-500">
                            {pairUpdatedMs > 0 ? `${formatAgeCompact(pairUpdatedMs, nowClock.getTime())}` : 'Syncing'}
                            {ticker && ticker.high24h !== null && ticker.low24h !== null
                              ? ` · H ${formatPairPrice(ticker.high24h, pairItem)} · L ${formatPairPrice(ticker.low24h, pairItem)}`
                              : ''}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </section>
          </div>
        )}

        {/* VIEW 3: CHART & TRADE (Focused Trading Workspace) */}
        {activeTab === 'chart' && (
          <div className="space-y-4 min-w-0">
            {/* Screen Context + Compact Workspace Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 min-w-0">
              <span className="min-w-0">
                100% risk-free virtual Lab Coins trade planning · {activeTraderProfile.tagline}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                Daily Guard: {drawdownGuard.limitPct}% max · Session: {sessionContext.sessionName}
              </span>
            </div>

            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#121A2B] px-4 py-2.5 text-xs min-w-0">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      activeDrillId !== null
                        ? 'bg-amber-400 animate-pulse'
                        : activeChallengeId !== null
                        ? 'bg-sky-400 animate-pulse'
                        : feedStatus === 'error'
                        ? 'bg-rose-400'
                        : feedStatus === 'connecting'
                        ? 'bg-amber-400 animate-pulse'
                        : feedFreshness === 'live_stream'
                        ? 'bg-emerald-400 animate-pulse'
                        : feedFreshness === 'snapshot_poll'
                        ? 'bg-sky-400 animate-pulse'
                        : 'bg-amber-400'
                    }`}
                  />
                  <span
                    className={`font-semibold ${
                      activeDrillId !== null || feedFreshness === 'simulated'
                        ? 'text-amber-300'
                        : feedStatus === 'error'
                        ? 'text-rose-400'
                        : feedFreshness === 'live_stream'
                        ? 'text-emerald-400'
                        : 'text-sky-300'
                    }`}
                  >
                    {activeDrillId !== null
                      ? 'SCENARIO REPLAY DRILL (SIM)'
                      : activeChallengeId !== null
                      ? `COMPETITION ROUND · ${formatFreshnessLabel(feedFreshness).toUpperCase()}`
                      : feedStatus === 'error'
                      ? 'FEED OFFLINE'
                      : feedStatus === 'connecting'
                      ? 'CONNECTING'
                      : feedFreshness === 'live_stream'
                      ? 'LIVE STREAMING'
                      : feedFreshness === 'snapshot_poll'
                      ? 'SNAPSHOT / DELAYED'
                      : 'SIMULATED FEED'}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums hidden sm:inline">
                    · {activeDrillId !== null
                      ? `Bar ${drillCursor} of ${drillAllCandles.length}`
                      : `Updated ${formatAgeCompact(feedLastUpdatedMs, nowClock.getTime())} · ${formatLiveDateTime(nowClock)}`}
                  </span>
                </div>
                <span className="text-slate-600" aria-hidden="true">|</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {activeDrillId !== null
                    ? 'Drill Cash:'
                    : activeChallengeId !== null
                    ? 'Round Equity:'
                    : 'Lab Equity:'}{' '}
                  <strong className="text-white">${formatMoney(totalEquity)}</strong>
                </span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    drawdownGuard.status === 'breached'
                      ? 'text-rose-400 font-bold'
                      : drawdownGuard.status === 'warning'
                      ? 'text-amber-300 font-semibold'
                      : 'text-slate-400'
                  }`}
                >
                  DD {drawdownGuard.currentDrawdownPct.toFixed(1)}% / {drawdownGuard.limitPct}%
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeDrillId === null ? (
                  <button
                    type="button"
                    onClick={() => setShowDrillMenu((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/12 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    Practice Drills
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={exitDrillToLiveMarket}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/45 bg-rose-500/12 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Exit Replay
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('compete')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/12 px-2.5 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                >
                  <Trophy className="h-3 w-3" aria-hidden="true" />
                  Readiness {competitionReadiness.overallScore}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('signals')}
                  className="rounded-lg border border-slate-700 bg-[#0E1523] px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Signals ({setupAlerts.length})
                </button>
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  title={soundEnabled ? 'Sound On' : 'Sound Off'}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:text-white cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
              </div>
            </section>

            {/* Compact Trader Style Switcher inside Chart & Trade */}
            <TraderStyleSelector
              compact
              selectedStyleId={traderStyleId}
              onSelectStyle={handleSelectTraderStyle}
            />

            {/* Quick Drill Picker Drawer inside Chart & Trade */}
            {showDrillMenu && activeDrillId === null && (
              <section className="rounded-xl border border-amber-500/40 bg-[#121A2B] p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="font-display text-sm font-bold text-white">
                      Launch a Repeatable Scenario Replay Drill
                    </h2>
                    <p className="text-xs text-slate-400">
                      Your open live positions stay safely paused while you drill with $10,000 virtual drill cash.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDrillMenu(false)}
                    className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {SCENARIO_DRILLS.map((drill) => (
                    <button
                      key={drill.id}
                      type="button"
                      onClick={() => startScenarioDrill(drill.id)}
                      className="rounded-lg border border-slate-800 bg-[#0E1523] p-3 text-left hover:border-amber-400/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                        <span className="font-mono text-sky-300">{drill.pairId}</span>
                        <span className="text-amber-300">{drill.difficulty}</span>
                      </div>
                      <p className="font-display text-xs font-bold text-white">{drill.title}</p>
                      <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{drill.beginnerRule}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Active Scenario Replay Controls Bar */}
            {activeDrillId !== null && (() => {
              const activeScenario = SCENARIO_DRILLS.find((d) => d.id === activeDrillId);
              if (!activeScenario) return null;
              const pctDone =
                drillAllCandles.length > 0
                  ? Math.min(100, Math.round((drillCursor / drillAllCandles.length) * 100))
                  : 0;
              return (
                <section className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-amber-300">REPLAY DRILL:</span>
                        <span className="font-display font-bold text-white">
                          {activeScenario.title} ({activeScenario.pairId})
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-amber-200">
                          Bar {drillCursor}/{drillAllCandles.length}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-200">{activeScenario.beginnerRule}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDrillPlaying((p) => !p)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                      >
                        {drillPlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            Play
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDrillSpeed((sp) => (sp === 1 ? 2 : 1))}
                        className="rounded-lg border border-amber-400/50 bg-[#0B101B] px-2.5 py-1.5 font-mono text-xs font-bold text-amber-200 hover:bg-slate-800 cursor-pointer"
                      >
                        {drillSpeed}x Speed
                      </button>

                      <button
                        type="button"
                        disabled={drillCursor >= drillAllCandles.length}
                        onClick={stepDrillForward}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B101B] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                        Step +1
                      </button>

                      <button
                        type="button"
                        onClick={finishScenarioDrill}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Score Drill
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{ width: `${pctDone}%` }}
                    />
                  </div>
                </section>
              );
            })()}

            {/* Active Competition Challenge Round Banner */}
            {activeChallengeId !== null && (() => {
              const activeChallengeCfg = COMPETITION_CHALLENGES.find(
                (c) => c.id === activeChallengeId
              );
              if (!activeChallengeCfg) return null;
              const challengeReturnPct = ((totalEquity - 10000) / 10000) * 100;
              return (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/50 bg-sky-500/10 px-4 py-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-sky-300">
                        ACTIVE CHALLENGE · {activeChallengeCfg.badgeLabel}
                      </span>
                      <span className="font-display font-bold text-white">
                        {activeChallengeCfg.title}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs tabular-nums text-slate-200">
                      Return:{' '}
                      <span className={challengeReturnPct >= 0 ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                        {challengeReturnPct >= 0 ? '+' : ''}
                        {challengeReturnPct.toFixed(2)}%
                      </span>{' '}
                      (Goal +{activeChallengeCfg.targetReturnPct.toFixed(1)}%) · Drawdown:{' '}
                      <span
                        className={
                          challengeMaxDrawdownPct > activeChallengeCfg.maxDrawdownPct
                            ? 'text-rose-400 font-bold'
                            : 'text-emerald-300'
                        }
                      >
                        {challengeMaxDrawdownPct.toFixed(2)}% / {activeChallengeCfg.maxDrawdownPct.toFixed(1)}% max
                      </span>{' '}
                      · Trades: {challengeTradesCount}/{activeChallengeCfg.minTrades}+ · Max Lev: {activeChallengeCfg.maxLeverage}x
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={finishCompetitionChallenge}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Finish &amp; Debrief Round
                    </button>
                    <button
                      type="button"
                      onClick={exitChallengeToLiveMarket}
                      className="rounded-lg border border-slate-700 bg-[#0B101B] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Exit
                    </button>
                  </div>
                </section>
              );
            })()}

            {/* Focused 2-Column Trading Grid (plus Full-Width Multi-Chart Grid when layout > 1) */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start min-w-0">
              {chartLayout > 1 && (() => {
                const visiblePanes = multiPanes.slice(0, chartLayout);
                const focusedPane =
                  visiblePanes.find((p) => p.id === focusedPaneId) ?? visiblePanes[0];

                return (
                  <div className="lg:col-span-12 min-w-0 flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#121A2B] p-3.5 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-300">
                          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-display text-sm sm:text-base font-bold text-white">
                            TradeCharts Pro · {chartLayout === 8 ? '8 Charts (4×2 Grid)' : `${chartLayout} Charts`}
                          </h2>
                          <p className="text-[11px] text-slate-400">
                            Independent live symbols, 5s–1D sub-minute candles &amp; unlimited indicators · Active Lab Coins lines stay synced below
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {focusedPane && focusedPane.pairId !== selectedPairId && (
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectPair(focusedPane.pairId);
                              handleSelectTimeframe(focusedPane.timeframe);
                            }}
                            className="rounded-lg border border-emerald-500/45 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                          >
                            Load {focusedPane.pairId} into Order Ticket →
                          </button>
                        )}
                        <div
                          role="group"
                          aria-label="Chart grid layout switcher"
                          className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1"
                        >
                          <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Charts
                          </span>
                          {([1, 2, 4, 8] as const).map((cnt) => (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() => setChartLayout(cnt)}
                              className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold transition-colors cursor-pointer ${
                                chartLayout === cnt
                                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/45'
                                  : 'text-slate-400 hover:text-white border border-transparent'
                              }`}
                            >
                              {cnt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`grid gap-3 ${
                        chartLayout === 2
                          ? 'grid-cols-1 lg:grid-cols-2'
                          : chartLayout === 4
                          ? 'grid-cols-1 md:grid-cols-2'
                          : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
                      }`}
                    >
                      {visiblePanes.map((pane, idx) => (
                        <MultiChartPane
                          key={pane.id}
                          pane={pane}
                          paneNumber={idx + 1}
                          layoutMode={chartLayout}
                          isFocused={focusedPane?.id === pane.id}
                          activeTradePairId={selectedPairId}
                          activeEntryPrice={entryPrice}
                          activeStopLossEnabled={stopLossEnabled}
                          activeStopLossPrice={stopLossPrice}
                          activePendingLimit={pendingLimit}
                          activeTradePlan={chartTradePlan}
                          onFocusPane={(id) => setFocusedPaneId(id)}
                          onChangePair={(id, pairId) =>
                            setMultiPanes((prev) =>
                              prev.map((p) => (p.id === id ? { ...p, pairId } : p))
                            )
                          }
                          onChangeTimeframe={(id, tf) =>
                            setMultiPanes((prev) =>
                              prev.map((p) => (p.id === id ? { ...p, timeframe: tf } : p))
                            )
                          }
                          onToggleStyle={(id) =>
                            setMultiPanes((prev) =>
                              prev.map((p) =>
                                p.id === id
                                  ? {
                                      ...p,
                                      chartStyle: p.chartStyle === 'candles' ? 'line' : 'candles',
                                    }
                                  : p
                              )
                            )
                          }
                          onOpenIndicators={(id) => setIndicatorModalTarget(id)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Left 8 Columns: Real-Time Chart, Visual Trade Plan & Confluence Scanner */}
              <div className="lg:col-span-8 min-w-0 flex flex-col rounded-xl border border-slate-800/90 bg-[#121A2B] p-3.5 sm:p-5">
                {/* Pair Selector + Timeframe + Live Feed Source */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3 mb-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0 w-full xl:w-auto">
                    <label htmlFor="pair-selector" className="sr-only">
                      Select Market Pair
                    </label>
                    <select
                      id="pair-selector"
                      value={selectedPairId}
                      onChange={(e) => handleSelectPair(e.target.value as PairId)}
                      className="w-full sm:w-auto max-w-full min-w-0 truncate rounded-lg border border-slate-700 bg-[#0B101B] px-3 py-1.5 font-display text-sm font-bold text-white focus:border-emerald-500 focus:outline-none cursor-pointer"
                    >
                      <optgroup label="Crypto Spot · Live Binance WebSocket">
                        {PAIR_LIST.filter((p) => p.category === 'crypto').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Crypto Futures (.P) · Perpetuals">
                        {PAIR_LIST.filter((p) => p.category === 'futures').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="NSE India · Equities &amp; Indices (Sim)">
                        {PAIR_LIST.filter((p) => p.category === 'nse').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="BSE India · Sensex (Sim)">
                        {PAIR_LIST.filter((p) => p.category === 'bse').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="MCX · Gold, Silver, Crude &amp; Gas (Sim)">
                        {PAIR_LIST.filter((p) => p.category === 'mcx').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Forex · Majors &amp; Crosses">
                        {PAIR_LIST.filter((p) => p.category === 'forex').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Commodities · Gold, Silver &amp; Crude Oil">
                        {PAIR_LIST.filter((p) => p.category === 'commodity').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Indices · US30, NAS100 &amp; SPX500">
                        {PAIR_LIST.filter((p) => p.category === 'index').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    {/* Sub-Minute & Multi-Day Timeframe Selector (5s, 15s, 30s, 1m, 5m, 15m, 1H, 4H, 1D) */}
                    <div className="flex flex-wrap items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1 max-w-full">
                      {TIMEFRAME_OPTIONS.map((tfOpt) => (
                        <button
                          key={tfOpt.id}
                          type="button"
                          title={`Load ${tfOpt.hint} history`}
                          onClick={() => handleSelectTimeframe(tfOpt.id)}
                          className={`px-2 sm:px-2.5 py-1 font-mono text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            timeframe === tfOpt.id
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'text-slate-400 hover:text-slate-200 border border-transparent'
                          }`}
                        >
                          {tfOpt.label}
                        </button>
                      ))}
                    </div>

                    {/* Compact Higher-Timeframe (1H / 4H) Bias Badge (Pro View) */}
                    {viewMode === 'pro' && (
                      <div
                        title={htfBias.summaryText}
                        className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold max-w-full ${
                          htfBias.alignment === 'Aligned with HTF'
                            ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                            : htfBias.alignment === 'Counter-Trend Caution'
                            ? 'border-amber-500/45 bg-amber-500/12 text-amber-200'
                            : 'border-slate-700 bg-[#0B101B] text-slate-300'
                        }`}
                      >
                        <span>
                          HTF 1H:{' '}
                          <strong
                            className={
                              htfBias.h1.bias === 'Bullish'
                                ? 'text-emerald-300'
                                : htfBias.h1.bias === 'Bearish'
                                ? 'text-rose-300'
                                : 'text-slate-200'
                            }
                          >
                            {htfBias.h1.bias}
                          </strong>
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span>
                          4H:{' '}
                          <strong
                            className={
                              htfBias.h4.bias === 'Bullish'
                                ? 'text-emerald-300'
                                : htfBias.h4.bias === 'Bearish'
                                ? 'text-rose-300'
                                : 'text-slate-200'
                            }
                          >
                            {htfBias.h4.bias}
                          </strong>
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span>{htfBias.alignment}</span>
                      </div>
                    )}

                    {/* Live Feed Source & Freshness Mode */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs min-w-0 max-w-full">
                      <span
                        className={`font-semibold ${
                          activeDrillId !== null || feedFreshness === 'simulated'
                            ? 'text-amber-300'
                            : feedFreshness === 'live_stream'
                            ? 'text-emerald-400'
                            : 'text-sky-300'
                        }`}
                      >
                        {formatFreshnessLabel(activeDrillId !== null ? 'simulated' : feedFreshness)}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-slate-400 truncate max-w-[200px] sm:max-w-none">{feedSourceName}</span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500">
                        ({formatAgeCompact(feedLastUpdatedMs, nowClock.getTime())})
                      </span>
                      <button
                        type="button"
                        onClick={() => connectPairLiveFeed(selectedPairId, timeframe)}
                        title="Reconnect live stream"
                        aria-label="Reconnect live stream"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${feedStatus === 'connecting' ? 'animate-spin' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Live Price, Funding Rate & Window Change */}
                  <div className="flex flex-wrap items-baseline justify-between sm:justify-end gap-3 sm:gap-4 w-full sm:w-auto min-w-0">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-slate-400">Live Price ({selectedPairId})</p>
                      <p className="font-mono text-xl font-bold tabular-nums text-white">
                        {currentPrice > 0 ? formatPairPrice(currentPrice, selectedPair) : 'Loading...'}
                      </p>
                    </div>
                    {activeFunding && activeFunding.status !== 'na' && (
                      <div className="text-left sm:text-right" title={activeFunding.beginnerExplanation}>
                        <p className="text-[11px] text-slate-400">
                          Funding Rate ({activeFunding.status === 'live' ? 'Live' : 'Sim'})
                        </p>
                        <p
                          className={`font-mono text-sm font-bold tabular-nums ${
                            activeFunding.regime === 'negative'
                              ? 'text-teal-300'
                              : activeFunding.regime === 'extreme_high'
                              ? 'text-amber-300'
                              : activeFunding.regime === 'elevated'
                              ? 'text-sky-300'
                              : 'text-slate-200'
                          }`}
                        >
                          {activeFunding.ratePct >= 0 ? '+' : ''}
                          {activeFunding.ratePct.toFixed(4)}%
                        </p>
                      </div>
                    )}
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-slate-400">Window ({candles.length} bars)</p>
                      <p
                        className={`inline-flex items-center gap-0.5 font-mono text-xs font-semibold tabular-nums ${
                          sessionWindowDeltaPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {sessionWindowDeltaPct >= 0 ? (
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {sessionWindowDeltaPct >= 0 ? '+' : ''}
                        {sessionWindowDeltaPct.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Trading Session & Volatility Awareness Strip (Full in Pro, Spike-only alert in Beginner) */}
                {(viewMode === 'pro' || sessionContext.volatilityLevel === 'High Volatility Spike') && (
                  <div
                    className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs min-w-0 ${
                      sessionContext.volatilityLevel === 'High Volatility Spike'
                        ? 'border-rose-500/45 bg-rose-500/10 text-rose-100'
                        : sessionContext.volatilityLevel === 'Elevated'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
                        : 'border-slate-800/90 bg-[#0E1523] text-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                      <span className="font-semibold text-white">
                        {sessionContext.sessionName}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">·</span>
                      <span className="text-slate-300">{sessionContext.overlapNote}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums min-w-0">
                      <span
                        className={`font-bold ${
                          sessionContext.volatilityLevel === 'High Volatility Spike'
                            ? 'text-rose-300'
                            : sessionContext.volatilityLevel === 'Elevated'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {sessionContext.volatilityLevel} ({sessionContext.latestBarMultiple.toFixed(1)}x bar · ATR {sessionContext.atrPct.toFixed(2)}%)
                      </span>
                    </div>
                  </div>
                )}
                {sessionContext.volatilityLevel === 'High Volatility Spike' && (
                  <p className="mb-3 -mt-1.5 text-[11px] text-amber-200/95 px-1">
                    Volatility Alert: {sessionContext.volatilityAdvice}
                  </p>
                )}

                {/* Funding Rate Beginner Positioning Strip (Crypto & Futures) */}
                {activeFunding && activeFunding.status !== 'na' && (
                  <div
                    className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      activeFunding.regime === 'extreme_high'
                        ? 'border-amber-500/45 bg-amber-500/10 text-amber-100'
                        : activeFunding.regime === 'negative'
                        ? 'border-teal-500/45 bg-teal-500/10 text-teal-100'
                        : 'border-slate-800/90 bg-[#0E1523] text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-semibold ${
                          activeFunding.regime === 'extreme_high'
                            ? 'text-amber-300'
                            : activeFunding.regime === 'negative'
                            ? 'text-teal-300'
                            : 'text-slate-100'
                        }`}
                      >
                        {activeFunding.headline}:{' '}
                      </span>
                      <span className="text-slate-300">{activeFunding.beginnerExplanation}</span>
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                      {activeFunding.sourceLabel}
                    </span>
                  </div>
                )}

                {/* View Tabs & Chart Overlays */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                    <div
                      role="group"
                      aria-label="Dual Chart Engine Switcher"
                      className="flex flex-wrap items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1 max-w-full"
                    >
                      <button
                        type="button"
                        onClick={() => setChartViewTab('tradingview')}
                        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          chartViewTab === 'tradingview'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        TradingView
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartViewTab('tradecharts')}
                        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          chartViewTab === 'tradecharts'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <CandlestickChart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        TradeCharts Pro
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartViewTab('smart')}
                        className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          chartViewTab === 'smart'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Smart Money
                      </button>
                    </div>

                    <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1">
                      <button
                        type="button"
                        onClick={() => setChartStyle('candles')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          chartStyle === 'candles'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Candles
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartStyle('line')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          chartStyle === 'line'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Line
                      </button>
                    </div>

                    {chartViewTab === 'smart' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowOverlays((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            showOverlays
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          {showOverlays ? 'Smart Guides On' : 'Smart Guides Off'}
                        </button>

                        <div
                          role="group"
                          aria-label="Chart workspace view mode"
                          className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-0.5 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('beginner');
                              setShowFootprint(false);
                              setAdvancedRiskOpen(false);
                            }}
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              viewMode === 'beginner'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'text-slate-400 hover:text-white border border-transparent'
                            }`}
                          >
                            Beginner
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('pro');
                              setShowHeatmap(true);
                            }}
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              viewMode === 'pro'
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                : 'text-slate-400 hover:text-white border border-transparent'
                            }`}
                          >
                            Pro
                          </button>
                        </div>

                        {viewMode === 'pro' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setShowHeatmap((v) => !v)}
                              title="Show glowing horizontal liquidity pools & Whale Defense Walls"
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                showHeatmap
                                  ? 'border-amber-500/45 bg-amber-500/12 text-amber-300'
                                  : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                              {showHeatmap ? 'Heatmap On' : 'Heatmap Off'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const next = !showFootprint;
                                setShowFootprint(next);
                                if (next) {
                                  setChartStyle('candles');
                                  setVisibleCount((v) => (v > 42 ? 36 : v));
                                }
                              }}
                              title="Show internal candle buy/sell Footprint pressure & Net Delta"
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                showFootprint
                                  ? 'border-sky-500/45 bg-sky-500/12 text-sky-300'
                                  : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                              {showFootprint ? 'Footprint On' : 'Footprint Off'}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('pro');
                              setShowHeatmap(true);
                            }}
                            title="Switch to Pro view to unlock Liquidity Heatmap & Candle Footprint Net Delta"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                            Pro Orderflow Tools
                          </button>
                        )}

                        <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-0.5">
                          <button
                            type="button"
                            title="Zoom out (show more days)"
                            aria-label="Zoom out"
                            onClick={() => {
                              const maxC = Math.max(24, candles.length);
                              const next = Math.min(maxC, Math.round(visibleCount * 1.35));
                              setVisibleCount(next);
                              setPanOffset((p) => Math.min(p, Math.max(0, candles.length - next)));
                            }}
                            className="rounded p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <ZoomOut className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Zoom in"
                            aria-label="Zoom in"
                            onClick={() => setVisibleCount((v) => Math.max(18, Math.round(v * 0.72)))}
                            className="rounded p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                          </button>
                          {panOffset > 0 && (
                            <button
                              type="button"
                              onClick={() => setPanOffset(0)}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowRightToLine className="h-3 w-3" aria-hidden="true" />
                              Latest
                            </button>
                          )}
                        </div>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (chartViewTab === 'tradingview') {
                          setChartViewTab('tradecharts');
                        }
                        setIndicatorModalTarget('primary');
                      }}
                      title="Add unlimited EMA, SMA, RSI, MACD, Bollinger Bands, VWAP, Supertrend & Volume"
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        primaryIndicators.length > 0
                          ? 'border-cyan-500/45 bg-cyan-500/12 text-cyan-300'
                          : 'border-slate-800 bg-[#0B101B] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      Indicators ({primaryIndicators.length})
                    </button>

                    <div
                      role="group"
                      aria-label="Chart grid layout switcher"
                      className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-0.5"
                    >
                      <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Grid
                      </span>
                      {([1, 2, 4, 8] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          title={`Switch to ${cnt}-chart layout`}
                          onClick={() => {
                            if (cnt > 1 && chartViewTab === 'tradingview') {
                              setChartViewTab('tradecharts');
                            }
                            setChartLayout(cnt);
                          }}
                          className={`rounded-md px-2 py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                            chartLayout === cnt
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                              : 'text-slate-400 hover:text-white border border-transparent'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {highlightedLevel && highlightedLevel.pairId === selectedPairId && (
                      <button
                        type="button"
                        onClick={() => setHighlightedLevel(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/45 bg-teal-500/12 px-2.5 py-1 text-[11px] font-semibold text-teal-200 hover:bg-teal-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        Clear Highlighted Level
                      </button>
                    )}
                    <span className="text-xs text-slate-400">
                      Rhythm: <span className="text-slate-200 font-medium">{structureRhythm.label}</span>
                    </span>
                  </div>
                </div>

                {/* Event / Smart Money Alert Banner */}
                {activeBanner && (
                  <div
                    className={`mb-3 flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm ${
                      activeBanner.kind === 'resistance'
                        ? 'border-rose-500/50 bg-rose-500/12 text-rose-100'
                        : activeBanner.kind === 'safety' || activeBanner.kind === 'bos'
                        ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-100'
                        : activeBanner.kind === 'limit'
                        ? 'border-sky-500/50 bg-sky-500/12 text-sky-100'
                        : activeBanner.kind === 'ob'
                        ? 'border-teal-500/45 bg-teal-500/12 text-teal-100'
                        : activeBanner.kind === 'news' || activeBanner.kind === 'sweep'
                        ? 'border-amber-500/45 bg-amber-500/12 text-amber-100'
                        : 'border-slate-700 bg-slate-800/70 text-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {activeBanner.kind === 'resistance' ? (
                        <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
                      ) : activeBanner.kind === 'safety' ? (
                        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                      ) : activeBanner.kind === 'news' ? (
                        <Newspaper className="h-5 w-5 shrink-0 text-amber-300 mt-0.5" aria-hidden="true" />
                      ) : activeBanner.kind === 'sweep' ? (
                        <Eye className="h-5 w-5 shrink-0 text-amber-300 mt-0.5" aria-hidden="true" />
                      ) : activeBanner.kind === 'limit' ? (
                        <Crosshair className="h-5 w-5 shrink-0 text-sky-400 mt-0.5" aria-hidden="true" />
                      ) : (
                        <TrendingUp className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <p className="font-semibold leading-snug">{activeBanner.title}</p>
                        <p className="text-xs opacity-90 mt-0.5">{activeBanner.subtitle}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Highlighted Institutional / Hedge Fund Price Level Strip */}
                {highlightedLevel && highlightedLevel.pairId === selectedPairId && (
                  <div
                    className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs ${
                      highlightedLevel.tone === 'bull'
                        ? 'border-teal-400/50 bg-teal-500/12 text-teal-100'
                        : 'border-rose-400/50 bg-rose-500/12 text-rose-100'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <Building2
                        className={`h-4 w-4 shrink-0 ${
                          highlightedLevel.tone === 'bull' ? 'text-teal-300' : 'text-rose-300'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-white">
                        Highlighted Institutional Level (Sim):
                      </span>
                      <span className="font-mono font-bold tabular-nums text-white">
                        {formatPairPrice(highlightedLevel.price, selectedPair)}
                      </span>
                      <span className="text-slate-300 truncate">
                        · {highlightedLevel.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHighlightedLevel(null)}
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B101B] px-2 py-0.5 text-[11px] font-semibold text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      Clear Level
                    </button>
                  </div>
                )}

                {/* Spacious Chart Viewport (shown inline when Grid = 1; hidden when Multi-Chart Grid > 1 is active above) */}
                {chartLayout === 1 && (
                  <>
                    <div className="relative min-h-[440px] lg:min-h-[500px] rounded-lg border border-slate-800/80 bg-[#0B101B] p-2">
                      {chartViewTab === 'tradingview' ? (
                        <TradingViewChart
                          tvSymbol={selectedPair.tvSymbol}
                          pairLabel={selectedPairId}
                          timeframe={timeframe}
                        />
                      ) : feedError ? (
                        <div className="flex h-full min-h-[420px] flex-col items-center justify-center p-6 text-center">
                          <AlertTriangle className="h-8 w-8 text-amber-400 mb-3" aria-hidden="true" />
                          <p className="font-display text-base font-bold text-white">{feedError}</p>
                          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => connectPairLiveFeed(selectedPairId, timeframe)}
                              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                            >
                              Retry Live Feed
                            </button>
                            <button
                              type="button"
                              onClick={() => setChartViewTab('tradingview')}
                              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
                            >
                              Open TradingView Chart
                            </button>
                          </div>
                        </div>
                      ) : chartViewTab === 'tradecharts' ? (
                        <LightweightCandlestickChart
                          pair={selectedPair}
                          timeframe={timeframe}
                          chartStyle={chartStyle}
                          candles={candles}
                          markers={[...tradeMarkers, ...structure.sweepMarkers]}
                          currentPrice={currentPrice}
                          entryPrice={entryPrice}
                          stopLossEnabled={stopLossEnabled}
                          stopLossPrice={stopLossPrice}
                          pendingLimit={pendingLimit}
                          activeTradePlan={chartTradePlan}
                          highlightedLevel={highlightedLevel}
                          indicators={primaryIndicators}
                          feedFreshness={activeDrillId !== null ? 'simulated' : feedFreshness}
                          feedSourceName={activeDrillId !== null ? 'Scenario Drill Replay' : feedSourceName}
                        />
                      ) : (
                        <PriceChart
                          pair={selectedPair}
                          timeframe={timeframe}
                          chartStyle={chartStyle}
                          candles={candles}
                          markers={[...tradeMarkers, ...structure.sweepMarkers]}
                          swings={structure.swings}
                          resistanceZone={structure.resistanceZone}
                          liquidityZones={structure.liquidityZones}
                          bosEvents={structure.bosEvents}
                          orderBlocks={structure.orderBlocks}
                          pendingLimit={pendingLimit}
                          currentPrice={currentPrice}
                          entryPrice={entryPrice}
                          stopLossEnabled={stopLossEnabled}
                          stopLossPrice={stopLossPrice}
                          isLiveConnected={feedStatus === 'live'}
                          showOverlays={showOverlays}
                          showHeatmap={showHeatmap}
                          showFootprint={showFootprint}
                          heatmapBands={orderflow.heatmapBands}
                          footprints={orderflow.footprints}
                          whaleEvents={orderflow.whaleEvents}
                          activeTradePlan={chartTradePlan}
                          highlightedLevel={highlightedLevel}
                          indicators={primaryIndicators}
                          visibleCount={visibleCount}
                          panOffset={panOffset}
                          onViewChange={(nextVis, nextPan) => {
                            setVisibleCount(nextVis);
                            setPanOffset(nextPan);
                          }}
                        />
                      )}
                    </div>

                    {chartViewTab !== 'tradingview' && candles.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          {chartViewTab === 'tradecharts'
                            ? `Drag to pan · Scroll to zoom · TradeCharts Pro ${timeframe} live candles synced with Binance WS & virtual Lab Coins (${candles.length} bars)`
                            : `Drag left/right on chart to inspect past bars · Scroll wheel to zoom (${visibleCount} of ${candles.length} candles visible)`}
                        </span>
                        {showFootprint ? (
                          <span className="font-mono tabular-nums text-slate-300">
                            Candle Δ:{' '}
                            <span className={orderflow.latestDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {orderflow.latestDelta >= 0 ? '+' : ''}
                              {Math.round(orderflow.latestDelta)}
                            </span>
                            {' · '}40-Bar Δ:{' '}
                            <span className={orderflow.cumulativeDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              {orderflow.cumulativeDelta >= 0 ? '+' : ''}
                              {Math.round(orderflow.cumulativeDelta)}
                            </span>
                          </span>
                        ) : (
                          <span>Hover candles for OHLC &amp; exact timestamp</span>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Visual Entry, Safety SL, TP1 & TP2 Setup Plan */}
                {activeTradePlan && (
                  <div className="mt-4 rounded-xl border border-sky-500/35 bg-[#0E1523] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <Target className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                          <span className="font-display font-bold text-white">
                            {activeTradePlan.pairId} Visual Trade Plan
                          </span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-400">{activeTradePlan.grade}</span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              activeTradePlan.direction === 'LONG / BULLISH'
                                ? 'text-emerald-300'
                                : 'text-rose-300'
                            }`}
                          >
                            {activeTradePlan.direction}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-400">
                          Live Recalculated · {formatFreshnessLabel(activePairSignal.dataSourceMode)} · Refreshed{' '}
                          {formatAgeCompact(activePairSignal.refreshedAtMs, nowClock.getTime())} · Educational practice levels only
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 max-w-full">
                        <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                          1:{activeTradePlan.rrRatio2.toFixed(1)} R:R
                        </span>
                        <button
                          type="button"
                          onClick={() => handleLoadSetupIntoTicket(activeTradePlan)}
                          className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors max-w-full text-center sm:whitespace-nowrap cursor-pointer"
                        >
                          Load Setup into Virtual Order Ticket
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-slate-800/80 bg-[#0B101B] p-3 font-mono text-xs tabular-nums">
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Entry Zone (OB / Delta)</p>
                        <p className="font-bold text-sky-300">
                          {formatPairPrice(activeTradePlan.entryLow, selectedPair)}–
                          {formatPairPrice(activeTradePlan.entryHigh, selectedPair)}
                        </p>
                      </div>
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Safety Stop-Loss (SL)</p>
                        <p className="font-bold text-rose-400">
                          {formatPairPrice(activeTradePlan.stopLoss, selectedPair)}
                        </p>
                      </div>
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Take-Profit 1 (TP1)</p>
                        <p className="font-bold text-emerald-400">
                          {formatPairPrice(activeTradePlan.tp1, selectedPair)} · 1:{activeTradePlan.rrRatio1.toFixed(1)}
                        </p>
                      </div>
                      <div>
                        <p className="font-sans text-[10px] text-slate-400">Take-Profit 2 (TP2)</p>
                        <p className="font-bold text-teal-300">
                          {formatPairPrice(activeTradePlan.tp2, selectedPair)} · 1:{activeTradePlan.rrRatio2.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {activeTradePlan.explanation}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Flow Context: {activeTradePlan.whaleContext}
                      {activeTradePlan.fundingContext ? ` · ${activeTradePlan.fundingContext}` : ''}
                    </p>
                  </div>
                )}

                {/* Setup Confluence Scanner */}
                <div className="mt-4 rounded-xl border border-slate-800 bg-[#0E1523] p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <p className="text-xs text-slate-400">
                        Setup Confluence Scanner · {selectedPairId}
                      </p>
                      <h3
                        className={`font-display text-lg font-bold tracking-tight ${
                          confluenceScan.grade === 'A+ Setup'
                            ? 'text-emerald-400'
                            : confluenceScan.grade === 'B Setup'
                            ? 'text-amber-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {confluenceScan.grade}
                      </h3>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span className="text-sm font-bold text-white">
                        {confluenceScan.score}/{confluenceScan.maxScore}
                      </span>
                      <p className="text-[11px] text-slate-400">Confluence</p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300 mb-3">
                    {confluenceScan.summaryLine}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-slate-800/80 pt-3">
                    {confluenceScan.checks.map((item) => (
                      <div key={item.id} className="flex items-start gap-2 text-xs">
                        {item.passed ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-200">{item.label}: </span>
                          <span className="text-slate-400">{item.detail}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="mt-3 border-t border-slate-800/80 pt-2.5 text-[11px] leading-relaxed text-slate-500">
                    Educational note: Even an A+ Setup is probability-based practice on live candles, never a guarantee of profit.
                  </p>
                </div>
              </div>

              {/* Right 4 Columns: Virtual Order Ticket, Risk, Stop-Loss & FOMO Controls */}
              <div className="lg:col-span-4 min-w-0 flex flex-col gap-3.5 rounded-xl border border-slate-800/90 bg-[#121A2B] p-3.5 sm:p-5">
                {loadedSetupTicket && loadedSetupTicket.pairId === selectedPairId && (() => {
                  const ticketNeedsSync =
                    activeTradePlan !== null &&
                    activeTradePlan.pairId === loadedSetupTicket.pairId &&
                    (Math.abs(activeTradePlan.stopLoss - loadedSetupTicket.stopLoss) >=
                      selectedPair.priceStep * 0.25 ||
                      Math.abs(activeTradePlan.tp1 - loadedSetupTicket.tp1) >=
                        selectedPair.priceStep * 0.25);

                  return (
                    <div className="rounded-lg border border-sky-500/45 bg-sky-500/10 p-3">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-sky-200">
                          Loaded Setup · {loadedSetupTicket.grade} (1:{loadedSetupTicket.rrRatio2.toFixed(1)} R:R)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setLoadedSetupTicket(null);
                            sessionRef.current.loadedSetupTicket = null;
                          }}
                          className="text-[11px] font-medium text-slate-400 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
                        <span className="text-slate-300">
                          Entry: <strong className="text-sky-300">{formatPairPrice(loadedSetupTicket.entryTarget, selectedPair)}</strong>
                        </span>
                        <span className="text-slate-300 text-right">
                          SL: <strong className="text-rose-300">{formatPairPrice(loadedSetupTicket.stopLoss, selectedPair)}</strong>
                        </span>
                        <span className="text-slate-300">
                          TP1: <strong className="text-emerald-300">{formatPairPrice(loadedSetupTicket.tp1, selectedPair)}</strong>
                        </span>
                        <span className="text-slate-300 text-right">
                          TP2: <strong className="text-teal-300">{formatPairPrice(loadedSetupTicket.tp2, selectedPair)}</strong>
                        </span>
                      </div>
                      {ticketNeedsSync && activeTradePlan && (
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-sky-500/30 pt-2 text-[11px]">
                          <span className="text-amber-200">Live structure shifted SL/TP levels.</span>
                          <button
                            type="button"
                            onClick={() => handleLoadSetupIntoTicket(activeTradePlan)}
                            className="font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Sync Ticket to Updated Plan
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Active Position Card */}
                <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-400">
                      Live Position ({selectedPairId} · {leverage}x)
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      Cash: ${formatMoney(cashBalance)}
                    </span>
                  </div>

                  {sharesHeld > 0 && entryPrice !== null ? (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-sm font-bold tabular-nums text-white">
                          {sharesHeld.toFixed(sharesHeld >= 100 ? 1 : 4)} units ({leverage}x)
                        </span>
                        <span
                          className={`font-mono text-base font-bold tabular-nums ${
                            unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {unrealizedPnl >= 0 ? '+' : '-'}${Math.abs(unrealizedPnl).toFixed(2)} (
                          {unrealizedPct >= 0 ? '+' : ''}
                          {unrealizedPct.toFixed(2)}%)
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-mono tabular-nums">
                        Margin: ${formatMoney(marginUsed)} · Exposure: ${formatMoney(marginUsed * leverage)} · Avg: {formatPairPrice(entryPrice, selectedPair)}
                      </p>

                      {/* Partial Take-Profit & Breakeven / Trailing Stop Practice Actions */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={handlePartialClose50}
                          title="Close half of your open position to lock in partial gains"
                          className="rounded-md border border-emerald-500/40 bg-emerald-500/12 px-2 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                        >
                          Close 50% (TP)
                        </button>
                        <button
                          type="button"
                          disabled={currentPrice <= entryPrice * 1.0004}
                          onClick={handleMoveSlToBreakeven}
                          title={
                            currentPrice <= entryPrice * 1.0004
                              ? 'Available once live price moves above your Entry'
                              : 'Move Stop-Loss up to your Entry price so this trade cannot lose'
                          }
                          className="rounded-md border border-sky-500/40 bg-sky-500/12 px-2 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          SL → Breakeven
                        </button>
                        <button
                          type="button"
                          onClick={handleTrailStopLoss}
                          title="Raise Stop-Loss below recent swing low or current price buffer"
                          className="rounded-md border border-amber-500/40 bg-amber-500/12 px-2 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                        >
                          Trail SL
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-slate-200">No position open right now</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {customRisk.enabled && riskPreview.valid
                          ? `Custom sizing active: $${formatMoney(riskPreview.positionMarginCoins)} margin (1:${riskPreview.rrRatio2.toFixed(1)} R:R).`
                          : 'Click Buy ($2,500) at live price or Set Limit Buy below price.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Virtual Futures Leverage Practice Toggle (1x, 3x, 5x max) */}
                <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Gauge className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-white">
                        Virtual Leverage Practice (Max 5x)
                      </span>
                    </div>
                    <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-0.5">
                      {([1, 3, 5] as LeverageLevel[]).map((lev) => (
                        <button
                          key={lev}
                          type="button"
                          disabled={sharesHeld > 0}
                          title={
                            sharesHeld > 0
                              ? 'Close open position before changing leverage'
                              : `Practice at ${lev}x virtual leverage`
                          }
                          onClick={() => handleSelectLeverage(lev)}
                          className={`px-2.5 py-1 font-mono text-xs font-bold rounded transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            leverage === lev
                              ? lev === 1
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-amber-400 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {lev}x
                        </button>
                      ))}
                    </div>
                  </div>
                  <p
                    className={`text-[11px] leading-relaxed ${
                      leverage > 1 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {leverage === 1
                      ? '1x Spot Pace (Recommended): A -5% Stop-Loss risks -$125 (-5% of a $2,500 ticket).'
                      : `${leverage}x Leverage Warning: Both virtual gains and losses multiply ${leverage}x. A -5% Stop-Loss move risks -${leverage * 5}% of margin (-$${(2500 * STOP_LOSS_PCT * leverage).toFixed(0)} on $2,500)!`}
                  </p>
                </div>

                {/* Daily Virtual Drawdown Guard (Day Trader & Challenge Guardrail) */}
                <div
                  className={`rounded-lg border p-3.5 ${
                    drawdownGuard.status === 'breached'
                      ? 'border-rose-500/70 bg-rose-500/12'
                      : drawdownGuard.status === 'warning'
                      ? 'border-amber-400/60 bg-amber-500/10'
                      : 'border-slate-800 bg-[#0E1523]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      {drawdownGuard.status === 'breached' ? (
                        <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-xs font-semibold text-white">
                        Daily Virtual Drawdown Guard
                      </span>
                    </div>
                    <div className="flex items-center rounded-md border border-slate-800 bg-[#0B101B] p-0.5 text-[11px] font-mono">
                      {[3, 5, 8].map((limitOpt) => (
                        <button
                          key={limitOpt}
                          type="button"
                          onClick={() => setDailyDrawdownLimitPct(limitOpt)}
                          className={`rounded px-1.5 py-0.5 font-semibold cursor-pointer ${
                            dailyDrawdownLimitPct === limitOpt
                              ? 'bg-slate-700 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {limitOpt}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between text-xs font-mono tabular-nums mb-1.5">
                    <span className="text-slate-300">
                      Session Drawdown:{' '}
                      <strong
                        className={
                          drawdownGuard.status === 'breached'
                            ? 'text-rose-400'
                            : drawdownGuard.status === 'warning'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }
                      >
                        -{drawdownGuard.currentDrawdownPct.toFixed(2)}% (-${drawdownGuard.currentDrawdownCoins.toFixed(0)})
                      </strong>
                    </span>
                    <span className="text-slate-400">Limit {drawdownGuard.limitPct}%</span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        drawdownGuard.status === 'breached'
                          ? 'bg-rose-500'
                          : drawdownGuard.status === 'warning'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((drawdownGuard.currentDrawdownPct / Math.max(0.5, drawdownGuard.limitPct)) * 100)
                        )}%`,
                      }}
                    />
                  </div>

                  {drawdownGuard.status === 'breached' ? (
                    <p className="mt-2 text-[11px] font-semibold text-rose-200 leading-relaxed">
                      Daily Drawdown Limit Reached — Practice Stopping or Reduce Size before taking another trade.
                    </p>
                  ) : drawdownGuard.status === 'warning' ? (
                    <p className="mt-2 text-[11px] text-amber-200 leading-relaxed">
                      Caution: You are past 70% of your daily drawdown limit. Shrink position size or wait for A+ setups only.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Peak session equity ${formatMoney(drawdownGuard.sessionPeakEquity)} · Protect capital first.
                    </p>
                  )}
                </div>

                {/* Pre-Entry Checklist ('Why Enter Here?') */}
                <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-200">
                      Pre-Entry Checklist · {activeTraderProfile.shortLabel}
                    </span>
                    <span className="text-[11px] text-slate-400">Live scan</span>
                  </div>
                  <p className="mb-2 text-[11px] text-sky-300">
                    Focus: {activeTraderProfile.checklistFocus}
                  </p>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">HTF Bias (1H / 4H)</span>
                      <span
                        className={`font-medium ${
                          htfBias.alignment === 'Aligned with HTF'
                            ? 'text-emerald-400'
                            : htfBias.alignment === 'Counter-Trend Caution'
                            ? 'text-amber-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {htfBias.overallBias} · {htfBias.alignment}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Structure Rhythm</span>
                      <span
                        className={`font-medium ${
                          structureRhythm.tone === 'bull'
                            ? 'text-emerald-400'
                            : structureRhythm.tone === 'bear'
                            ? 'text-rose-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {structureRhythm.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Ceiling Check</span>
                      <span className={`font-medium ${isNearResistance ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {isNearResistance ? 'Warning: Near Resistance' : 'Clear of Resistance'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Order Block Zone</span>
                      <span className={`font-medium ${isInsideBullOb ? 'text-teal-300' : 'text-slate-300'}`}>
                        {isInsideBullOb
                          ? 'Testing Bullish OB · Watch!'
                          : activeBullOb
                          ? `OB @ ${formatPairPrice(activeBullOb.low, selectedPair)}–${formatPairPrice(activeBullOb.high, selectedPair)}`
                          : 'Scanning live candles'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Protection</span>
                      <span className={`font-medium ${stopLossEnabled || (customRisk.enabled && riskPreview.valid) ? 'text-amber-300' : 'text-slate-400'}`}>
                        {customRisk.enabled && riskPreview.valid
                          ? `Custom SL (1:${riskPreview.rrRatio2.toFixed(1)} R:R)`
                          : stopLossEnabled
                          ? 'Safety Stop-Loss Armed'
                          : 'Stop-Loss Off'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Instant Market Buy & Sell/Close */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={currentPrice <= 0 || cashBalance < 100}
                    onClick={handleBuy}
                    className="flex min-h-[52px] flex-col items-center justify-center rounded-lg bg-emerald-500 px-3 py-2 text-slate-950 font-bold hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="text-sm leading-tight">
                      {sharesHeld > 0
                        ? 'Buy More'
                        : customRisk.enabled && riskPreview.valid
                        ? `Buy ($${Math.round(riskPreview.positionMarginCoins).toLocaleString()}${leverage > 1 ? ` · ${leverage}x` : ''})`
                        : `Buy ($2,500${leverage > 1 ? ` · ${leverage}x` : ''})`}
                    </span>
                    <span className="text-[11px] font-medium opacity-80">
                      {customRisk.enabled && riskPreview.valid
                        ? `Risk ~$${riskPreview.lossAtSlCoins.toFixed(0)} · 1:${riskPreview.rrRatio2.toFixed(1)} R:R`
                        : leverage > 1
                        ? `$${(2500 * leverage).toLocaleString()} Exposure`
                        : 'Live Market'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={currentPrice <= 0 || sharesHeld <= 0}
                    onClick={handleSellClose}
                    className="flex min-h-[52px] flex-col items-center justify-center rounded-lg bg-rose-500 px-3 py-2 text-white font-bold hover:bg-rose-400 disabled:bg-slate-800 disabled:text-slate-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="text-sm leading-tight">Sell / Close</span>
                    <span className="text-[11px] font-medium opacity-90">
                      Lock in {unrealizedPnl >= 0 ? 'profit' : 'exit'}
                    </span>
                  </button>
                </div>

                {/* Limit Buy Order */}
                <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Crosshair className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-semibold text-white">Limit Buy Order</span>
                    </div>
                    <button
                      type="button"
                      disabled={currentPrice <= 0 || pendingLimit !== null}
                      onClick={handleSnapLimitToOb}
                      className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Snap to OB / Dip
                    </button>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                    <div className="flex items-center rounded-lg border border-slate-700 bg-[#0B101B]">
                      <button
                        type="button"
                        disabled={currentPrice <= 0 || pendingLimit !== null}
                        onClick={() =>
                          setLimitTargetInput((p) =>
                            Number(
                              Math.max(currentPrice * 0.4, p - selectedPair.priceStep).toFixed(
                                selectedPair.decimals
                              )
                            )
                          )
                        }
                        className="px-2.5 py-1.5 font-mono text-sm font-bold text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 font-mono text-xs font-bold tabular-nums text-sky-300">
                        {limitTargetInput > 0 ? formatPairPrice(limitTargetInput, selectedPair) : '—'}
                      </span>
                      <button
                        type="button"
                        disabled={currentPrice <= 0 || pendingLimit !== null}
                        onClick={() =>
                          setLimitTargetInput((p) =>
                            Number(
                              Math.min(
                                currentPrice - selectedPair.priceStep * 0.25,
                                p + selectedPair.priceStep
                              ).toFixed(selectedPair.decimals)
                            )
                          )
                        }
                        className="px-2.5 py-1.5 font-mono text-sm font-bold text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={currentPrice <= 0 || (!pendingLimit && cashBalance < 100)}
                      onClick={handleSetLimitBuy}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        pendingLimit
                          ? 'border border-sky-400/60 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {pendingLimit
                        ? `Cancel @ ${formatPairPrice(pendingLimit.targetPrice, selectedPair)}`
                        : 'Set Limit Buy'}
                    </button>
                  </div>

                  <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                    Market Buy enters now. Limit Buy waits automatically until live {selectedPairId} dips to your level.
                  </p>
                </div>

                {/* Safety Stop-Loss Toggle (-5% Beginner Guard) */}
                <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck
                        className={`h-5 w-5 shrink-0 ${
                          stopLossEnabled ? 'text-amber-400' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">Safety Stop-Loss (-5%)</p>
                        <p className="text-xs text-slate-400">
                          {stopLossEnabled
                            ? stopLossPrice !== null
                              ? `Active · Auto-sells at ${formatPairPrice(stopLossPrice, selectedPair)}`
                              : 'Armed · Guards 5% below your buy'
                            : 'Off · No crash protection'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={stopLossEnabled}
                      aria-label="Toggle Safety Stop-Loss"
                      onClick={handleToggleStopLoss}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                        stopLossEnabled
                          ? 'border-amber-400/60 bg-amber-500'
                          : 'border-slate-700 bg-slate-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-slate-950 transition-transform ${
                          stopLossEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Collapsible Advanced Risk, R:R & Position Size Calculator (Pro View or 1-click unlock) */}
                {viewMode === 'beginner' ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0E1523] px-3.5 py-2.5 text-xs">
                    <span className="text-slate-400">
                      Beginner View: Fixed $2,500 size + Safety SL (-5%)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('pro');
                        setAdvancedRiskOpen(true);
                      }}
                      className="font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Pro R:R Calc →
                    </button>
                  </div>
                ) : (
                <div className="rounded-lg border border-slate-800 bg-[#0E1523]">
                  <button
                    type="button"
                    onClick={() => setAdvancedRiskOpen((o) => !o)}
                    aria-expanded={advancedRiskOpen}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Calculator className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white">
                          Advanced Risk Controls &amp; R:R Calculator
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                          {customRisk.enabled && riskPreview.valid
                            ? `Active · 1:${riskPreview.rrRatio2.toFixed(1)} R:R · Size $${Math.round(riskPreview.positionMarginCoins)}`
                            : 'Custom SL, TP1/TP2 & Position Sizing (Optional)'}
                        </p>
                      </div>
                    </div>
                    {advancedRiskOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {advancedRiskOpen && (
                    <div className="border-t border-slate-800/80 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-200">
                          Use Custom Sizing &amp; SL/TP on Buy
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={customRisk.enabled}
                          onClick={() =>
                            setCustomRisk((prev) => ({ ...prev, enabled: !prev.enabled }))
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                            customRisk.enabled
                              ? 'border-sky-400/60 bg-sky-500'
                              : 'border-slate-700 bg-slate-800'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full bg-slate-950 transition-transform ${
                              customRisk.enabled ? 'translate-x-5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => applyStyleRiskPreset(traderStyleId, true)}
                          className="font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
                        >
                          Apply {activeTraderProfile.shortLabel} Preset (-{activeTraderProfile.slPresetPct}% SL / +{activeTraderProfile.tp2PresetPct}% TP2)
                        </button>
                        {activeTradePlan && (
                          <button
                            type="button"
                            onClick={() =>
                              setCustomRisk((prev) => ({
                                ...prev,
                                enabled: true,
                                slPriceInput: activeTradePlan.stopLoss.toFixed(selectedPair.decimals),
                                tp1PriceInput: activeTradePlan.tp1.toFixed(selectedPair.decimals),
                                tp2PriceInput: activeTradePlan.tp2.toFixed(selectedPair.decimals),
                              }))
                            }
                            className="font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                          >
                            Apply Setup SL &amp; TP1/TP2
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor="custom-sl-input"
                            className="block text-[10px] font-medium text-rose-300 mb-1"
                          >
                            Custom SL
                          </label>
                          <input
                            id="custom-sl-input"
                            type="number"
                            step={selectedPair.priceStep}
                            value={customRisk.slPriceInput}
                            onChange={(e) =>
                              setCustomRisk((prev) => ({ ...prev, slPriceInput: e.target.value }))
                            }
                            className="w-full rounded border border-slate-700 bg-[#0B101B] px-2 py-1.5 font-mono text-xs tabular-nums text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="custom-tp1-input"
                            className="block text-[10px] font-medium text-emerald-300 mb-1"
                          >
                            TP1 Price
                          </label>
                          <input
                            id="custom-tp1-input"
                            type="number"
                            step={selectedPair.priceStep}
                            value={customRisk.tp1PriceInput}
                            onChange={(e) =>
                              setCustomRisk((prev) => ({ ...prev, tp1PriceInput: e.target.value }))
                            }
                            className="w-full rounded border border-slate-700 bg-[#0B101B] px-2 py-1.5 font-mono text-xs tabular-nums text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="custom-tp2-input"
                            className="block text-[10px] font-medium text-teal-300 mb-1"
                          >
                            TP2 Price
                          </label>
                          <input
                            id="custom-tp2-input"
                            type="number"
                            step={selectedPair.priceStep}
                            value={customRisk.tp2PriceInput}
                            onChange={(e) =>
                              setCustomRisk((prev) => ({ ...prev, tp2PriceInput: e.target.value }))
                            }
                            className="w-full rounded border border-slate-700 bg-[#0B101B] px-2 py-1.5 font-mono text-xs tabular-nums text-white focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] text-slate-400">Risk Budget Per Trade</span>
                          <div className="flex items-center rounded border border-slate-800 bg-[#0B101B] p-0.5 text-[11px]">
                            {(
                              [
                                { id: 'pct', label: '% Cash' },
                                { id: 'fixed', label: 'Fixed $' },
                              ] as Array<{ id: RiskSizeMode; label: string }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  setCustomRisk((prev) => ({ ...prev, riskMode: opt.id }))
                                }
                                className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                                  customRisk.riskMode === opt.id
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {customRisk.riskMode === 'pct' ? (
                          <div className="grid grid-cols-4 gap-1.5">
                            {[1, 2, 3, 5].map((pctVal) => (
                              <button
                                key={pctVal}
                                type="button"
                                onClick={() =>
                                  setCustomRisk((prev) => ({ ...prev, riskPct: pctVal }))
                                }
                                className={`rounded border py-1 font-mono text-xs font-semibold tabular-nums cursor-pointer ${
                                  customRisk.riskPct === pctVal
                                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                                    : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-white'
                                }`}
                              >
                                {pctVal}%
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 gap-1.5">
                            {[50, 100, 250, 500].map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() =>
                                  setCustomRisk((prev) => ({ ...prev, riskFixedCoins: amt }))
                                }
                                className={`rounded border py-1 font-mono text-xs font-semibold tabular-nums cursor-pointer ${
                                  customRisk.riskFixedCoins === amt
                                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                                    : 'border-slate-800 bg-[#0B101B] text-slate-400 hover:text-white'
                                }`}
                              >
                                ${amt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Live Risk-to-Reward & Dollar Impact Preview */}
                      {riskPreview.valid ? (
                        <div className="rounded-md border border-slate-800 bg-[#0B101B] p-2.5 font-mono text-[11px] tabular-nums space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-slate-400">Position Size ({leverage}x):</span>
                            <span className="font-bold text-white">
                              ${formatMoney(riskPreview.positionMarginCoins)} (${Math.round(riskPreview.positionNotionalCoins).toLocaleString()} exp)
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-slate-400">Risk-to-Reward (TP1 / TP2):</span>
                            <span className="font-bold text-amber-300">
                              1:{riskPreview.rrRatio1.toFixed(1)} / 1:{riskPreview.rrRatio2.toFixed(1)} R:R
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-slate-400">Loss @ SL (-{riskPreview.slDistancePct}%):</span>
                            <span className="font-bold text-rose-400">
                              -${riskPreview.lossAtSlCoins.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-sans text-slate-400">Profit @ TP1 / TP2:</span>
                            <span className="font-bold text-emerald-400">
                              +${riskPreview.profitAtTp1Coins.toFixed(2)} / +${riskPreview.profitAtTp2Coins.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-amber-300">
                          {riskPreview.errorMsg}
                        </p>
                      )}

                      <p className="text-[10px] leading-relaxed text-slate-500">
                        Educational calculator only — virtual Lab Coins practice with zero real money.
                      </p>
                    </div>
                  )}
                </div>
                )}

                {/* Live FOMO / Stress Meter */}
                <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold text-white">FOMO / Stress Meter</span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        fomoMeter >= 70
                          ? 'text-rose-400'
                          : fomoMeter >= 40
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {fomoMeter}% · {fomoStateLabel}
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-200 ${
                        fomoMeter >= 70
                          ? 'bg-rose-500'
                          : fomoMeter >= 40
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${fomoMeter}%` }}
                    />
                  </div>

                  <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                    {fomoMeter >= 70
                      ? fomoTip || 'Easy there! Rapid clicks or chasing spikes triggers emotional FOMO.'
                      : 'Rises if you click rapidly or chase Resistance. Cools down when you wait calmly.'}
                  </p>
                </div>

                {/* Beginner Coach Tip & Session Summary */}
                <div className="rounded-lg border border-slate-800/90 bg-[#0E1523] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                    <div className="text-xs leading-relaxed text-slate-300">
                      <span className="font-semibold text-white">Coach Tip: </span>
                      {coachTip}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs text-slate-400 font-mono tabular-nums">
                    <span>
                      Trades: {trades.length} · {sessionElapsedSec}s
                    </span>
                    <span className={liveSessionPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      Session P&amp;L: {liveSessionPnl >= 0 ? '+' : '-'}${Math.abs(liveSessionPnl).toFixed(2)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewsSubTab('journal');
                      setActiveTab('news');
                    }}
                    className="mt-2 w-full rounded-md border border-slate-800 bg-[#0B101B] py-1.5 text-[11px] font-semibold text-sky-300 hover:border-sky-500/40 hover:text-sky-200 transition-colors cursor-pointer"
                  >
                    Open Trade Journal &amp; Setup Win-Rate ({journalEntries.length}) →
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 4: SIGNALS & WHALES (Dedicated Feed, Hedge Funds & Institutions Tracker, Whale Tracker, Funding Alerts & Mentor Chat) */}
        {activeTab === 'signals' && (
          <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-[#121A2B] px-5 py-4">
              <div>
                <h1 className="font-display text-xl font-bold text-white">
                  Signals, Whales &amp; Hedge Fund Flow Radar
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live A+/B+ setup scanner, simulated Hedge Funds &amp; Institutions tracker, Whale Entry/Exit flow &amp; Funding alerts · Active Style:{' '}
                  <strong className="text-emerald-300">{activeTraderProfile.shortLabel}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1 gap-1">
                  {(
                    [
                      { id: 'all', label: 'All Radar', tone: 'emerald' },
                      { id: 'setups', label: `A+ / B+ Setups (${setupAlerts.length})`, tone: 'amber' },
                      { id: 'whales', label: `Live Volume & Whale Flow (${Math.max(orderflow.whaleEvents.length, liveFlowAlerts.length)})`, tone: 'teal' },
                      { id: 'institutions', label: `Hedge Fund Flow (Sim) (${institutionalAlerts.length})`, tone: 'teal' },
                      { id: 'funding', label: 'Funding Rates', tone: 'sky' },
                    ] as const
                  ).map((sub) => {
                    const active = signalsSubTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setSignalsSubTab(sub.id);
                          if (sub.id === 'setups') setSetupFeedFilter('b_plus_up');
                          else if (sub.id === 'whales' || sub.id === 'funding') setSetupFeedFilter('funding_whale');
                          else if (sub.id === 'all') setSetupFeedFilter('all');
                        }}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? sub.tone === 'amber'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : sub.tone === 'sky'
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                              : sub.tone === 'teal'
                              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        {sub.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('chart')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E1523] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CandlestickChart className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Back to {selectedPairId} Chart
                </button>
              </div>
            </section>

            {signalsSubTab === 'institutions' ? (
              <InstitutionalFlowPanel
                alerts={institutionalAlerts}
                filter={institutionalFilter}
                onChangeFilter={setInstitutionalFilter}
                onInspectAlert={handleInspectInstitutionalAlert}
                selectedPairId={selectedPairId}
              />
            ) : (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left 5 Columns: Filtered Contextual Radar Cards */}
                <div className="lg:col-span-5 space-y-5">
                  {signalsSubTab === 'all' && (
                    <InstitutionalFlowPanel
                      alerts={institutionalAlerts}
                      filter={institutionalFilter}
                      onChangeFilter={setInstitutionalFilter}
                      onInspectAlert={handleInspectInstitutionalAlert}
                      selectedPairId={selectedPairId}
                      compact
                      onViewAll={() => setSignalsSubTab('institutions')}
                    />
                  )}

                  {/* Multi-Market Live Volume Spikes & Whale Entry / Exit Tracker */}
                  {(signalsSubTab === 'all' || signalsSubTab === 'whales' || signalsSubTab === 'setups') && (() => {
                    const combinedFlow: WhaleActivityEvent[] = [];
                    const seenFlowIds = new Set<string>();
                    for (const ev of [...orderflow.whaleEvents, ...liveFlowAlerts]) {
                      if (seenFlowIds.has(ev.id)) continue;
                      seenFlowIds.add(ev.id);
                      combinedFlow.push(ev);
                    }
                    return (
                  <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-teal-300 shrink-0" aria-hidden="true" />
                        <h2 className="font-display text-sm font-bold text-white">
                          Live Volume &amp; Large-Flow Cues (All Markets)
                        </h2>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        {combinedFlow.length} detected
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mb-3">
                      Flags real-time volume spikes and delta shifts across active feeds, clearly labeled by feed freshness.
                    </p>

                    {combinedFlow.length === 0 ? (
                      <p className="rounded-lg border border-slate-800 bg-[#0E1523] p-4 text-xs text-slate-400">
                        Monitoring live candle volume spikes and delta shifts across markets. Click any pair in Markets to inspect its flow.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                        {combinedFlow.slice(0, 14).map((ev) => {
                          const evPairCfg = MARKET_PAIRS[ev.pairId];
                          const isEntry =
                            ev.actionTag === 'Whale Entry' ||
                            ev.kind === 'whale_entry' ||
                            ev.kind === 'whale_buy_wall' ||
                            ev.kind === 'whale_buy_absorption';
                          const sourceTone =
                            ev.dataSourceMode === 'live_stream'
                              ? 'text-emerald-400'
                              : ev.dataSourceMode === 'snapshot_poll'
                              ? 'text-sky-300'
                              : 'text-amber-300';
                          return (
                            <div
                              key={ev.id}
                              className={`rounded-lg border p-3 ${
                                isEntry
                                  ? 'border-teal-500/35 bg-teal-500/8'
                                  : 'border-rose-500/35 bg-rose-500/8'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-bold ${
                                    isEntry ? 'text-teal-300' : 'text-rose-300'
                                  }`}
                                >
                                  {ev.pairId} · {ev.actionTag} ({ev.strengthLabel})
                                </span>
                                <span className="font-mono text-xs font-semibold tabular-nums text-white whitespace-nowrap shrink-0">
                                  {formatPairPrice(ev.price, evPairCfg)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-white">
                                {ev.headline}
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                                {ev.detail}
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-mono text-slate-400 truncate">
                                  <span className={`font-sans font-semibold ${sourceTone}`}>
                                    {formatFreshnessLabel(ev.dataSourceMode)}
                                  </span>
                                  {' · '}
                                  <span className="font-sans text-slate-400">{ev.sourceLabel}</span>
                                  {' · '}
                                  {formatAgeCompact(ev.timeMs, nowClock.getTime())}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleInspectWhaleEvent(ev)}
                                  className="font-semibold text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Inspect on Chart →
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                    );
                  })()}

                  {(signalsSubTab === 'all' || signalsSubTab === 'funding' || signalsSubTab === 'setups') && (
                  <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h2 className="font-display text-sm font-bold text-white">
                        Funding Rate Monitor &amp; Crowding Alerts
                      </h2>
                      <button
                        type="button"
                        onClick={refreshFundingRates}
                        title="Refresh funding rates"
                        className="rounded-lg border border-slate-800 bg-[#0B101B] p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-400 mb-3">
                      Positive funding means long traders pay shorts; extreme readings (&ge; +0.030%) warn of crowded chasing, while negative (&lt; 0%) shows heavy shorts that can fuel a squeeze.
                    </p>

                    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                      {PAIR_LIST.filter((p) => p.category === 'crypto' || p.category === 'futures')
                        .map((p) => {
                          const snap =
                            fundingRates[p.id] ?? computeSimulatedFundingRate(p.id);
                          return { pair: p, snap };
                        })
                        .sort((a, b) => Math.abs(b.snap.ratePct) - Math.abs(a.snap.ratePct))
                        .slice(0, 10)
                        .map(({ pair, snap }) => (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => {
                              handleSelectPair(pair.id);
                              setActiveTab('chart');
                            }}
                            className="w-full rounded-lg border border-slate-800 bg-[#0E1523] p-3 text-left hover:border-slate-700 hover:bg-slate-800/40 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs font-bold text-white">
                                {pair.id}
                                <span className="ml-1.5 font-sans font-normal text-[11px] text-slate-400">
                                  ({snap.status === 'live' ? 'Live' : 'Sim'})
                                </span>
                              </span>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums ${
                                  snap.regime === 'negative'
                                    ? 'text-teal-300'
                                    : snap.regime === 'extreme_high'
                                    ? 'text-amber-300'
                                    : snap.regime === 'elevated'
                                    ? 'text-sky-300'
                                    : 'text-slate-200'
                                }`}
                              >
                                {snap.ratePct >= 0 ? '+' : ''}
                                {snap.ratePct.toFixed(4)}%
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-300">
                              <span className="font-semibold">{snap.headline}:</span>{' '}
                              {snap.beginnerExplanation}
                            </p>
                          </button>
                        ))}
                    </div>
                  </div>
                  )}
                </div>

                {/* Right 7 Columns: Dedicated Live Setup Feed & Mentor Chat */}
                <div className="lg:col-span-7 flex flex-col">
                  <LiveSetupFeedPanel
                    alerts={setupAlerts}
                    scannedCount={scannedPairCount}
                    totalMarkets={PAIR_LIST.length}
                    selectedPairId={selectedPairId}
                    activeFunding={activeFunding}
                    feedFreshness={activeDrillId !== null ? 'simulated' : feedFreshness}
                    feedSourceName={feedSourceName}
                    activeFilter={setupFeedFilter}
                    onChangeFilter={setSetupFeedFilter}
                    onInspectSetup={handleInspectSetupAlert}
                    whaleEvents={orderflow.whaleEvents}
                    liveFlowAlerts={liveFlowAlerts}
                    onInspectWhaleEvent={handleInspectWhaleEvent}
                    institutionalAlerts={institutionalAlerts}
                    onInspectInstitutionalAlert={handleInspectInstitutionalAlert}
                    fomoMeter={fomoMeter}
                    mode={mode}
                    marketNews={marketNews}
                    messages={mentorMessages}
                    onAskMentor={handleAskMentor}
                  />
                </div>
              </section>
            )}
          </div>
        )}

        {/* VIEW 5: DRILLS & COMPETE (Scenario Replay Drills + Competition Readiness & Challenge Rounds) */}
        {activeTab === 'compete' && (
          <DrillsAndCompeteView
            activeStyle={activeTraderProfile}
            readiness={competitionReadiness}
            activeChallengeId={activeChallengeId}
            challengePnlPct={((totalEquity - 10000) / 10000) * 100}
            challengeDrawdownPct={challengeMaxDrawdownPct}
            challengeTradesCount={challengeTradesCount}
            challengeHistory={challengeHistory}
            onStartDrill={startScenarioDrill}
            onStartChallenge={startCompetitionChallenge}
            onFinishChallenge={finishCompetitionChallenge}
            onGoToChart={() => setActiveTab('chart')}
          />
        )}

        {/* VIEW 6: NEWS & LAB (Market News, Trade Journal, Smart Money Guides, Desk Upgrades, Badges & Mistake Detective) */}
        {activeTab === 'news' && (
          <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#121A2B] px-5 py-3.5">
              <div>
                <h1 className="font-display text-lg font-bold text-white">
                  {newsSubTab === 'journal'
                    ? 'Virtual Trade Journal & Performance Lab'
                    : 'Market News, Lab Upgrades & Mistake Detective'}
                </h1>
                <p className="text-xs text-slate-400">
                  100% risk-free virtual Lab Coins practice · Active Style:{' '}
                  <strong className="text-emerald-300">{activeTraderProfile.shortLabel}</strong>
                </p>
              </div>
              <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setNewsSubTab('lab')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    newsSubTab === 'lab'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  News, Guides &amp; Detective
                </button>
                <button
                  type="button"
                  onClick={() => setNewsSubTab('journal')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    newsSubTab === 'journal'
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Trade Journal ({journalEntries.length})
                </button>
              </div>
            </section>

            {newsSubTab === 'journal' ? (
              <TradeJournalPanel
                entries={journalEntries}
                onClearJournal={() => {
                  setJournalEntries([]);
                  localStorage.removeItem(JOURNAL_STORAGE_KEY);
                }}
                onInspectPair={(pairId) => {
                  handleSelectPair(pairId);
                  setActiveTab('chart');
                }}
              />
            ) : (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 7 Columns: Market News Feed + Beginner Smart Money & Orderflow Guides */}
              <div className="lg:col-span-7 space-y-5">
                {/* Latest Market News & Sentiment */}
                <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <Newspaper className="h-5 w-5 text-sky-400 shrink-0" aria-hidden="true" />
                      <div>
                        <h1 className="font-display text-lg font-bold text-white">
                          Latest Market News &amp; Sentiment
                        </h1>
                        <p className="text-xs text-slate-400">
                          Real-world headlines paired with plain-English risk tips
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B101B] p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setNewsFilter('all')}
                          className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                            newsFilter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          All Markets
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewsFilter('relevant')}
                          className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                            newsFilter === 'relevant' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Focus ({selectedPairId})
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={refreshNews}
                        title="Refresh headlines"
                        aria-label="Refresh headlines"
                        className="rounded-lg border border-slate-800 bg-[#0B101B] p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(() => {
                      const focusCat: MarketNewsItem['category'] =
                        selectedPair.category === 'crypto' || selectedPair.category === 'futures'
                          ? 'Crypto'
                          : selectedPair.category === 'forex'
                          ? 'Forex'
                          : selectedPair.category === 'index' ||
                            selectedPair.category === 'nse' ||
                            selectedPair.category === 'bse'
                          ? 'Indices'
                          : 'Gold';
                      const filteredNews =
                        newsFilter === 'relevant'
                          ? marketNews.filter(
                              (n) => n.category === focusCat || n.category === 'Macro'
                            )
                          : marketNews;
                      const list = filteredNews.length > 0 ? filteredNews : marketNews;

                      return list.slice(0, 8).map((item) => (
                        <article
                          key={item.id}
                          className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span
                              className={
                                item.impact === 'High Impact'
                                  ? 'font-semibold text-amber-300'
                                  : 'font-medium text-slate-300'
                              }
                            >
                              {item.impact}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                item.sentiment === 'Bullish'
                                  ? 'text-emerald-400'
                                  : item.sentiment === 'Bearish'
                                  ? 'text-rose-400'
                                  : 'text-slate-300'
                              }`}
                            >
                              {item.sentiment === 'Bullish' && (
                                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {item.sentiment === 'Bearish' && (
                                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {item.sentiment}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.publishedLabel}</span>
                          </div>
                          <h2 className="mt-1.5 text-sm font-semibold leading-snug text-slate-100">
                            {item.title}
                          </h2>
                          <p className="mt-1.5 text-xs leading-relaxed text-sky-300/90">
                            Beginner Tip: {item.beginnerTip}
                          </p>
                        </article>
                      ));
                    })()}
                  </div>
                </div>

                {/* Plain-Language Smart Money & Orderflow Field Guide */}
                <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5">
                  <h2 className="font-display text-base font-bold text-white mb-3">
                    Plain-Language Smart Money &amp; Orderflow Guide
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-3.5">
                      <p className="font-semibold text-emerald-300">Highs &amp; Lows (HH / HL / LH / LL)</p>
                      <p className="mt-1 text-slate-400 leading-relaxed">
                        High-to-High &amp; Low-to-High = uptrend. High-to-Low &amp; Low-to-Low = downtrend.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-3.5">
                      <p className="font-semibold text-amber-300">Liquidity Sweep (SW)</p>
                      <p className="mt-1 text-slate-400 leading-relaxed">
                        Price pokes past an obvious swing high or low to trigger clustered stops, then snaps back.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-3.5">
                      <p className="font-semibold text-sky-300">Break of Structure (BOS)</p>
                      <p className="mt-1 text-slate-400 leading-relaxed">
                        A clean candle close past a prior swing high or low—signals the market rhythm shifted.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-3.5">
                      <p className="font-semibold text-teal-300">Order Block (OB) &amp; Resistance</p>
                      <p className="mt-1 text-slate-400 leading-relaxed">
                        OB = last opposite candle before a strong push. Wait for reactions there; avoid Resistance chases!
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-3.5">
                      <p className="font-semibold text-amber-200">Heatmap &amp; Candle Footprint</p>
                      <p className="mt-1 text-slate-400 leading-relaxed">
                        Heatmap highlights Liquidity Pools &amp; Whale Defense Walls; Footprint reveals Net Delta buying vs. selling inside candles.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-3.5">
                      <p className="font-semibold text-sky-200">Funding Rates &amp; Whale Flow</p>
                      <p className="mt-1 text-slate-400 leading-relaxed">
                        Extreme positive funding signals crowded buyers; negative funding + Whale Entry can trigger a sharp short squeeze.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 5 Columns: Lab Progression, Practice Modes, Badges & Mistake Detective */}
              <div className="lg:col-span-5 space-y-5">
                {/* Upgrade Lab Progression */}
                <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="font-display text-base font-bold text-white">
                        Upgrade Lab Progression
                      </h2>
                      <p className="text-xs text-slate-400">
                        {nextTier
                          ? `Next: ${nextTier.name} (${nextTier.cost} Earned Coins)`
                          : 'Max Lab Tier Reached'}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                      ${earnedCoins.toLocaleString('en-US')} Coins
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {LAB_TIERS.map((tier) => {
                      const owned = labLevel >= tier.level;
                      const isNext = labLevel + 1 === tier.level;
                      const canAfford = isNext && earnedCoins >= tier.cost;
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleUpgradeLab(tier.level)}
                          title={`${tier.badgeTitle} — ${tier.perk}`}
                          className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-colors ${
                            owned
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                              : canAfford
                              ? 'border-amber-400/80 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25 cursor-pointer'
                              : 'border-slate-800 bg-[#0E1523] text-slate-500 cursor-default'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1 mb-1.5">
                            <LabTierIcon
                              level={tier.level}
                              className={`h-4 w-4 shrink-0 ${
                                owned ? 'text-emerald-400' : canAfford ? 'text-amber-300' : 'text-slate-600'
                              }`}
                            />
                            <span className="font-mono text-[11px] font-semibold">L{tier.level}</span>
                          </div>
                          <p className="text-xs font-semibold leading-tight">{tier.name}</p>
                          <p className="mt-1 text-[11px] opacity-80 leading-snug">{tier.perk}</p>
                          <p className="mt-2 font-mono text-[11px] font-semibold tabular-nums">
                            {owned ? 'Unlocked' : canAfford ? `Unlock · ${tier.cost}` : `${tier.cost} Coins`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Practice Modes Switcher */}
                <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5">
                  <h2 className="font-display text-sm font-bold text-white mb-3">
                    Live Practice Mode
                  </h2>
                  <div className="space-y-2">
                    {(Object.keys(MODE_CONFIGS) as GameMode[]).map((modeKey) => {
                      const cfg = MODE_CONFIGS[modeKey];
                      const isSelected = mode === modeKey;
                      return (
                        <button
                          key={modeKey}
                          type="button"
                          onClick={() => handleSelectMode(modeKey)}
                          className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500/70 bg-emerald-500/10 text-white'
                              : 'border-slate-800 bg-[#0E1523] text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <p className="font-display text-xs font-bold">{cfg.title}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{cfg.shortDesc}</p>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Badges, Controls & Mistake Detective Review */}
                <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
                      <h2 className="font-display text-sm font-bold text-white">
                        Earned Badges ({earnedBadges.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBadgesModal(true)}
                      className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  {earnedBadges.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Complete a practice session and run Mistake Detective to earn your first badge!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {earnedBadges.slice(0, 4).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0E1523] px-2.5 py-2"
                        >
                          <BadgeEmblem badgeId={b.id} />
                          <div>
                            <p className="text-xs font-semibold text-white">{b.title}</p>
                            <p className="text-[10px] text-slate-400">x{b.count}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-slate-800 pt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleFinishAndReview}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Run Mistake Detective Review
                    </button>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setShowHelpModal(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0E1523] px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        <HelpCircle className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        How to Play
                      </button>
                      <button
                        type="button"
                        onClick={toggleSound}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0E1523] px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        {soundEnabled ? (
                          <Volume2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        )}
                        {soundEnabled ? 'Sound On' : 'Muted'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowResetConfirmModal(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0E1523] px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reset Virtual Lab
                      </button>
                    </div>
                  </div>
                </div>

                {/* Safe Virtual Practice & Fresh Reset Note */}
                <div className="rounded-xl border border-emerald-500/25 bg-[#121A2B] p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                    <div className="text-xs leading-relaxed text-slate-300">
                      <p className="font-semibold text-white">100% Risk-Free Virtual Practice</p>
                      <p className="mt-1 text-slate-400">
                        TradeLab uses virtual Lab Coins only—never real money. Running low on virtual coins or want a clean slate? Reset back to $10,000 anytime.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirmModal(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0E1523] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-rose-500/50 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Virtual Lab to $10,000
                  </button>
                </div>

                {/* Tester Feedback & Notes Helper */}
                <TesterFeedbackCard viewMode={viewMode} activePairId={selectedPairId} />
              </div>
            </section>
            )}
          </div>
        )}

        {activeTab !== 'home' && (
          <footer className="mt-8 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
            100% risk-free virtual practice &amp; trade-planning companion (not a real brokerage) · Zero real money
          </footer>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800/90 bg-[#0D1321]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-6">
          {(
            [
              { id: 'home', label: 'Home', Icon: Home },
              { id: 'markets', label: 'Markets', Icon: LayoutGrid },
              { id: 'chart', label: 'Chart', Icon: CandlestickChart },
              { id: 'signals', label: 'Signals', Icon: Radar },
              { id: 'compete', label: 'Drills', Icon: Trophy },
              { id: 'news', label: 'Lab', Icon: Newspaper },
            ] as const
          ).map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* End-of-Session 'Mistake Detective' Summary Modal */}
      {summary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mistake-detective-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#121A2B] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <BadgeEmblem badgeId={summary.badgeId} />
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Mistake Detective · {summary.pairId} ({summary.timeframe}) · {MODE_CONFIGS[summary.mode].title}
                  </p>
                  <h2 id="mistake-detective-title" className="font-display text-2xl font-bold text-white">
                    Badge: {summary.badgeTitle}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close summary"
                onClick={() => setSummary(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-slate-800 bg-[#0B101B] p-3">
                <p className="text-xs text-slate-400">Final Lab Coins</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-white">
                  ${formatMoney(summary.finalCoins)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B101B] p-3">
                <p className="text-xs text-slate-400">Trade Profit / Loss</p>
                <p
                  className={`mt-1 font-mono text-base font-bold tabular-nums ${
                    summary.roundPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {summary.roundPnl >= 0 ? '+' : '-'}${Math.abs(summary.roundPnl).toFixed(2)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B101B] p-3">
                <p className="text-xs text-slate-400">Earned to Spend</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-amber-300">
                  +{summary.earnedCoinsAdded} Coins
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 text-center font-mono text-[11px] tabular-nums">
              <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] py-2 px-1">
                <p className="text-slate-400 font-sans">Stop-Loss</p>
                <p className="mt-0.5 font-semibold text-slate-100">
                  {summary.stopLossSaved ? 'Saved You' : summary.stopLossUsed ? 'Armed' : 'Off'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] py-2 px-1">
                <p className="text-slate-400 font-sans">Sweeps</p>
                <p className="mt-0.5 font-semibold text-amber-300">{summary.sweepsObserved}</p>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] py-2 px-1">
                <p className="text-slate-400 font-sans">BOS Shifts</p>
                <p className="mt-0.5 font-semibold text-emerald-300">{summary.bosObserved}</p>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] py-2 px-1">
                <p className="text-slate-400 font-sans">Limit Fills</p>
                <p className="mt-0.5 font-semibold text-sky-300">{summary.limitBuysFilled}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-[#0E1523] p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-400">
                Mistake Detective · What you did right &amp; what to try next
              </p>
              <p className="text-sm leading-relaxed text-slate-100">{summary.line1}</p>
              <p className="text-sm leading-relaxed text-emerald-300">{summary.line2}</p>
            </div>

            {nextTier && earnedCoins >= nextTier.cost && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-amber-400/50 bg-amber-500/10 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-amber-200">
                    Lab Upgrade Ready: {nextTier.name}
                  </p>
                  <p className="text-xs text-amber-200/80">
                    Spend {nextTier.cost} Earned Coins for {nextTier.perk}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpgradeLab(nextTier.level)}
                  className="shrink-0 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  Upgrade Now
                </button>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSummary(null)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Play Next Round
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Beginner How-To-Play Modal */}
      {showHelpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#121A2B] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <h2 id="how-to-play-title" className="font-display text-xl font-bold text-white">
                  How TradeLab Works
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close help"
                onClick={() => setShowHelpModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm leading-relaxed text-slate-300">
              <p>
                <strong className="text-white">1. 100% Real Markets, Zero Real Money:</strong>{' '}
                Charts stream live from Binance WebSocket and World FX feeds with exact current
                date &amp; time, while all trades use $10,000 Virtual Lab Coins.
              </p>
              <p>
                <strong className="text-white">2. Read Structure &amp; Ceilings:</strong> Watch
                High-to-High (HH) and Low-to-High (HL) for uptrends, and check the Pre-Entry
                Checklist so you do not buy blindly into a red Resistance Ceiling.
              </p>
              <p>
                <strong className="text-white">3. Spot Sweeps, BOS &amp; Order Blocks:</strong> A
                Liquidity Sweep shakes out stops before snapping back. A Break of Structure (BOS)
                signals a rhythm shift, and an Order Block (OB) is a zone where price may revisit.
              </p>
              <p>
                <strong className="text-white">4. TradingView, TradeCharts Pro &amp; Stop-Loss:</strong>{' '}
                Switch cleanly between TradingView and TradeCharts Pro (with live 5s, 15s, 30s intervals,
                8-chart grids, and unlimited indicators), use Limit Buy to enter on dips, and keep Safety Stop-Loss (-5%) ON!
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowHelpModal(false);
                  setShowResetConfirmModal(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-rose-400 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Progress to $10,000
              </button>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Virtual Lab Modal */}
      {showResetConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#121A2B] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <RotateCcw className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
                <h2 id="reset-confirm-title" className="font-display text-lg font-bold text-white">
                  Reset Virtual Lab?
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close reset dialog"
                onClick={() => setShowResetConfirmModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              This will restore your Virtual Lab Coins to <strong className="font-mono text-white">$10,000.00</strong> and clear your open position, earned Lab tier, and current session trades so you can start fresh.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              100% virtual practice only — no real money is ever involved.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="rounded-lg border border-slate-700 bg-[#0E1523] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetLab}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Confirm Reset ($10,000)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Earned Badges Modal */}
      {showBadgesModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="badges-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#121A2B] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Award className="h-5 w-5 text-amber-400" aria-hidden="true" />
                <h2 id="badges-modal-title" className="font-display text-xl font-bold text-white">
                  Earned Badges ({earnedBadges.length})
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close badges"
                onClick={() => setShowBadgesModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {earnedBadges.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#0E1523] p-5 text-center">
                <AlertTriangle className="mx-auto h-6 w-6 text-slate-500 mb-2" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-200">No badges earned yet</p>
                <p className="mt-1 text-xs text-slate-400">
                  Practice a live trade and click Finish &amp; Mistake Detective to unlock badges!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {earnedBadges.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0E1523] p-3"
                  >
                    <div className="flex items-center gap-3">
                      <BadgeEmblem badgeId={b.id} />
                      <div>
                        <p className="text-sm font-semibold text-white">{b.title}</p>
                        <p className="text-xs text-slate-400">
                          Earned {b.count} time{b.count > 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
              <span>Sessions reviewed: {roundsPlayed}</span>
              <button
                type="button"
                onClick={() => setShowBadgesModal(false)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scenario Replay Drill Discipline Scorecard Modal */}
      {drillResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drill-scorecard-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-amber-400/50 bg-[#121A2B] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-amber-300">
                  Scenario Replay Drill Completed · {drillResult.pairId}
                </p>
                <h2 id="drill-scorecard-title" className="font-display text-2xl font-bold text-white mt-0.5">
                  {drillResult.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-center">
                  <p className="text-[10px] text-emerald-300 font-semibold">GRADE</p>
                  <p className="font-display text-xl font-bold text-white leading-tight">
                    {drillResult.letterGrade}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close drill scorecard"
                  onClick={() => setDrillResult(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-slate-800 bg-[#0B101B] p-3">
                <p className="text-xs text-slate-400">Discipline Score</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-white">
                  {drillResult.score}/100
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B101B] p-3">
                <p className="text-xs text-slate-400">Drill Virtual P&amp;L</p>
                <p
                  className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                    drillResult.pnlCoins >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {drillResult.pnlCoins >= 0 ? '+' : '-'}${Math.abs(drillResult.pnlCoins).toFixed(2)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B101B] p-3">
                <p className="text-xs text-slate-400">Earned Coins</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-300">
                  +{drillResult.earnedCoinsReward} Coins
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {drillResult.rules.map((rule) => (
                <div
                  key={rule.label}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-[#0E1523] p-3 text-xs"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {rule.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-white">{rule.label}</p>
                      <p className="text-slate-400 mt-0.5 leading-snug">{rule.detail}</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-slate-200 shrink-0">
                    {rule.points}/{rule.maxPoints}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-3 rounded-lg border border-slate-800/80 bg-[#0B101B] px-3.5 py-2.5 text-xs leading-relaxed text-emerald-300">
              {drillResult.takeaway}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={exitDrillToLiveMarket}
                className="rounded-lg border border-slate-700 bg-[#0E1523] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Exit to Live Market
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startScenarioDrill(drillResult.scenarioId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Replay Drill
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = SCENARIO_DRILLS.findIndex((d) => d.id === drillResult.scenarioId);
                    const nextDrill = SCENARIO_DRILLS[(idx + 1) % SCENARIO_DRILLS.length];
                    if (nextDrill) startScenarioDrill(nextDrill.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Next Drill
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post-Round Competition Debrief Modal */}
      {challengeDebrief && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="challenge-debrief-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-[#121A2B] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={`text-xs font-bold tracking-wide ${
                    challengeDebrief.passed ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {challengeDebrief.passed
                    ? 'CHALLENGE ROUND PASSED'
                    : 'ROUND COMPLETE · NEEDS MORE DISCIPLINE'}
                </p>
                <h2
                  id="challenge-debrief-title"
                  className="font-display text-xl font-bold text-white mt-0.5"
                >
                  {challengeDebrief.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setChallengeDebrief(null)}
                aria-label="Close challenge debrief"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
                <p className="text-[11px] text-slate-400">Readiness Score</p>
                <p className="font-mono text-lg font-bold tabular-nums text-sky-300">
                  {challengeDebrief.readinessScore}/100
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
                <p className="text-[11px] text-slate-400">Virtual Return</p>
                <p
                  className={`font-mono text-lg font-bold tabular-nums ${
                    challengeDebrief.pnlPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {challengeDebrief.pnlPct >= 0 ? '+' : ''}
                  {challengeDebrief.pnlPct.toFixed(2)}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
                <p className="text-[11px] text-slate-400">Max Drawdown</p>
                <p className="font-mono text-lg font-bold tabular-nums text-white">
                  {challengeDebrief.maxDrawdownObservedPct.toFixed(2)}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
                <p className="text-[11px] text-slate-400">Earned Coins</p>
                <p className="font-mono text-lg font-bold tabular-nums text-amber-300">
                  +{challengeDebrief.earnedCoinsAdded}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 p-3.5">
                <p className="text-xs font-bold text-emerald-300 mb-2">Top Strengths</p>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {challengeDebrief.topStrengths.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/8 p-3.5">
                <p className="text-xs font-bold text-amber-300 mb-2">Mistakes to Fix</p>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {challengeDebrief.topMistakes.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-sky-500/35 bg-sky-500/10 p-3.5">
              <p className="text-xs font-bold text-sky-300">One Focus for Next Round</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-100">
                {challengeDebrief.nextRoundFocus}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = challengeDebrief.challengeId;
                  setChallengeDebrief(null);
                  startCompetitionChallenge(id);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay Challenge
              </button>
              <button
                type="button"
                onClick={() => {
                  setChallengeDebrief(null);
                  setActiveTab('compete');
                }}
                className="rounded-lg border border-slate-700 bg-[#0E1523] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                View Drills &amp; Compete
              </button>
              <button
                type="button"
                onClick={() => setChallengeDebrief(null)}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                Continue Trading
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlimited Technical Indicators Modal (Primary Chart or any Multi-Chart Pane) */}
      {(() => {
        if (indicatorModalTarget === null) return null;
        const isPrimary = indicatorModalTarget === 'primary';
        const paneIdx = isPrimary
          ? -1
          : multiPanes.findIndex((p) => p.id === indicatorModalTarget);
        const targetPane = paneIdx >= 0 ? multiPanes[paneIdx] : null;
        if (!isPrimary && !targetPane) return null;

        const title = isPrimary
          ? `${selectedPairId} (${timeframe})`
          : `#${paneIdx + 1} ${targetPane!.pairId} (${targetPane!.timeframe})`;
        const activeList = isPrimary ? primaryIndicators : targetPane!.indicators;

        return (
          <IndicatorManagerModal
            isOpen={true}
            chartTitle={title}
            indicators={activeList}
            onChangeIndicators={(next) => {
              if (isPrimary) {
                setPrimaryIndicators(next);
              } else if (targetPane) {
                setMultiPanes((prev) =>
                  prev.map((p) =>
                    p.id === targetPane.id ? { ...p, indicators: next } : p
                  )
                );
              }
            }}
            onClose={() => setIndicatorModalTarget(null)}
          />
        );
      })()}
    </div>
  );
}
