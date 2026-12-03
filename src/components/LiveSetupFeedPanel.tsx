import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Compass,
  MessageSquare,
  Minus,
  Newspaper,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { formatAgeCompact, formatFreshnessLabel, formatPairPrice, MARKET_PAIRS } from '../marketFeed';
import {
  DataFreshnessMode,
  FundingRateSnapshot,
  GameMode,
  InstitutionalAlertItem,
  MarketNewsItem,
  MentorChatMessage,
  MentorChatPromptId,
  PairId,
  SetupAlertItem,
  SetupFeedFilter,
  WhaleActivityEvent,
} from '../types';

interface LiveSetupFeedPanelProps {
  alerts: SetupAlertItem[];
  scannedCount: number;
  totalMarkets: number;
  selectedPairId: PairId;
  activeFunding: FundingRateSnapshot | null;
  feedFreshness?: DataFreshnessMode;
  feedSourceName?: string;
  activeFilter: SetupFeedFilter;
  onChangeFilter: (filter: SetupFeedFilter) => void;
  onInspectSetup: (alert: SetupAlertItem) => void;
  whaleEvents: WhaleActivityEvent[];
  liveFlowAlerts?: WhaleActivityEvent[];
  onInspectWhaleEvent: (ev: WhaleActivityEvent) => void;
  institutionalAlerts: InstitutionalAlertItem[];
  onInspectInstitutionalAlert: (alert: InstitutionalAlertItem) => void;
  fomoMeter: number;
  mode: GameMode;
  marketNews: MarketNewsItem[];
  messages: MentorChatMessage[];
  onAskMentor: (promptId: MentorChatPromptId, label: string) => void;
}

const FILTER_OPTIONS: Array<{ id: SetupFeedFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'institutional', label: 'Institutions (Sim)' },
  { id: 'funding_whale', label: 'Funding + Whale' },
  { id: 'a_plus', label: 'A+ Only' },
  { id: 'b_plus_up', label: 'B+ & A+' },
  { id: 'crypto_futures', label: 'Crypto & Futures' },
  { id: 'forex_gold', label: 'Forex & Gold' },
];

const QUICK_PROMPTS: Array<{ id: MentorChatPromptId; label: string }> = [
  { id: 'funding_whale', label: 'What do Funding + Whales say?' },
  { id: 'why_grade', label: 'Why is this A+?' },
  { id: 'stop_loss', label: 'Where is my Stop-Loss?' },
  { id: 'news_risk', label: 'Is news risky right now?' },
  { id: 'safe_entry', label: 'How do I enter safely?' },
];

function formatClockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getCategoryShortLabel(category: SetupAlertItem['category']): string {
  if (category === 'crypto') return 'Spot';
  if (category === 'futures') return 'Futures .P';
  if (category === 'forex') return 'Forex';
  if (category === 'nse') return 'NSE';
  if (category === 'bse') return 'BSE';
  if (category === 'mcx') return 'MCX';
  if (category === 'commodity') return 'Commodity';
  return 'Index';
}

export const LiveSetupFeedPanel: React.FC<LiveSetupFeedPanelProps> = ({
  alerts,
  scannedCount,
  totalMarkets,
  selectedPairId,
  activeFunding,
  feedFreshness,
  feedSourceName,
  activeFilter,
  onChangeFilter,
  onInspectSetup,
  whaleEvents,
  liveFlowAlerts = [],
  onInspectWhaleEvent,
  institutionalAlerts,
  onInspectInstitutionalAlert,
  fomoMeter,
  mode,
  marketNews,
  messages,
  onAskMentor,
}) => {
  const filteredAlerts = alerts.filter((item) => {
    if (activeFilter === 'funding_whale') {
      return Boolean(item.fundingWhaleConfluence || item.whaleAction);
    }
    if (activeFilter === 'a_plus') return item.grade === 'A+ Setup';
    if (activeFilter === 'b_plus_up') {
      return item.grade === 'A+ Setup' || item.grade === 'B+ Setup';
    }
    if (activeFilter === 'crypto_futures') {
      return item.category === 'crypto' || item.category === 'futures';
    }
    if (activeFilter === 'forex_gold') {
      return (
        item.category === 'forex' ||
        item.category === 'commodity' ||
        item.category === 'index' ||
        item.category === 'nse' ||
        item.category === 'bse' ||
        item.category === 'mcx'
      );
    }
    return true;
  });

  const aPlusCount = alerts.filter((a) => a.grade === 'A+ Setup').length;
  const bPlusCount = alerts.filter((a) => a.grade === 'B+ Setup').length;

  const selectedPair = MARKET_PAIRS[selectedPairId];
  const relNewsCat: MarketNewsItem['category'] =
    selectedPair.category === 'crypto' || selectedPair.category === 'futures'
      ? 'Crypto'
      : selectedPair.category === 'forex'
      ? 'Forex'
      : selectedPair.category === 'index' ||
        selectedPair.category === 'nse' ||
        selectedPair.category === 'bse'
      ? 'Indices'
      : 'Gold';

  const highImpactHeadline = marketNews.find(
    (n) =>
      n.impact === 'High Impact' &&
      (n.category === relNewsCat || n.category === 'Macro')
  );

  const highFomoWarning = fomoMeter >= 65;
  const newsRiskWarning = mode === 'news' || Boolean(highImpactHeadline);

  return (
    <aside
      aria-label="Live Setup Feed and Mentor Chat"
      className="flex flex-col rounded-xl border border-slate-800/90 bg-[#121A2B] p-4 sm:p-5 h-full min-h-[600px]"
    >
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-3 mb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold text-white truncate">
              Live Setup Feed &amp; Mentor Chat
            </h2>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-slate-400 whitespace-nowrap shrink-0">
            {scannedCount}/{totalMarkets} scanned
          </span>
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-400">
            Educational practice signals ·{' '}
            {feedFreshness ? `${formatFreshnessLabel(feedFreshness)}${feedSourceName ? ` (${feedSourceName})` : ''}` : 'Mixed live & snapshot feeds'}
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            <span className="text-emerald-400 font-semibold">{aPlusCount} A+</span>
            <span className="text-slate-600 mx-1">·</span>
            <span className="text-sky-300 font-semibold">{bPlusCount} B+</span>
          </span>
        </div>
      </div>

      {/* Dynamic Safety Guardrails */}
      {(highFomoWarning || newsRiskWarning) && (
        <div className="mb-2.5 space-y-1.5">
          {highFomoWarning && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/45 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold text-rose-300">High FOMO Guardrail ({fomoMeter}%): </span>
                Pause before acting on setup alerts—rapid clicks turn good setups into chases.
              </div>
            </div>
          )}
          {newsRiskWarning && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-100">
              <Newspaper className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold text-amber-200">News Volatility Active: </span>
                {highImpactHeadline
                  ? `${highImpactHeadline.title} — expect sudden Liquidity Sweeps.`
                  : 'News & Rumor Mode active—verify sources and keep Safety Stop-Loss ON.'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter setup signals"
        className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0B101B] p-1 mb-2.5"
      >
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activeFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeFilter(opt.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Extreme / Below-Zero Funding Rate Alert */}
      {activeFunding &&
        activeFunding.status !== 'na' &&
        (activeFunding.regime === 'extreme_high' || activeFunding.regime === 'negative') && (
          <div
            className={`mb-2.5 rounded-lg border px-2.5 py-2 text-[11px] ${
              activeFunding.regime === 'extreme_high'
                ? 'border-amber-500/45 bg-amber-500/10 text-amber-100'
                : 'border-teal-500/45 bg-teal-500/10 text-teal-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span
                className={
                  activeFunding.regime === 'extreme_high' ? 'text-amber-300' : 'text-teal-300'
                }
              >
                {activeFunding.headline}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-slate-400">
                {activeFunding.sourceLabel}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
              {activeFunding.beginnerExplanation}
            </p>
          </div>
        )}

      {/* Whale Entry & Exit / Multi-Market Large-Flow Strip */}
      {(whaleEvents.length > 0 || liveFlowAlerts.length > 0) && (
        <div className="mb-2.5 space-y-1.5">
          {(whaleEvents.length > 0 ? whaleEvents : liveFlowAlerts).slice(0, 2).map((ev) => {
            const isEntry =
              ev.actionTag === 'Whale Entry' ||
              ev.kind === 'whale_entry' ||
              ev.kind === 'whale_buy_wall' ||
              ev.kind === 'whale_buy_absorption';
            const freshnessTone =
              ev.dataSourceMode === 'live_stream'
                ? 'text-emerald-300'
                : ev.dataSourceMode === 'snapshot_poll'
                ? 'text-sky-300'
                : 'text-amber-300';
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onInspectWhaleEvent(ev)}
                className={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                  isEntry
                    ? 'border-teal-500/45 bg-teal-500/10 hover:bg-teal-500/15'
                    : 'border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isEntry ? 'text-teal-300' : 'text-rose-300'
                    }`}
                  >
                    <Activity className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {ev.actionTag} · {ev.pairId} · {ev.strengthLabel}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                    <span className={`font-sans font-semibold ${freshnessTone}`}>
                      {ev.sourceLabel}
                    </span>
                    <span className="mx-1 text-slate-600">·</span>
                    {formatClockTime(ev.timeMs)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold leading-snug text-white">
                  {ev.headline}
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                  {ev.detail}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Latest Simulated Institutional Move Strip (visible in All filter) */}
      {activeFilter !== 'institutional' && institutionalAlerts.length > 0 && (
        <div className="mb-2.5">
          {institutionalAlerts.slice(0, 1).map((inst) => {
            const pairCfg = MARKET_PAIRS[inst.pairId];
            const isBuy = inst.action === 'Institutional Buy / Long';
            return (
              <button
                key={inst.id}
                type="button"
                onClick={() => onInspectInstitutionalAlert(inst)}
                className={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                  isBuy
                    ? 'border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/15'
                    : 'border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isBuy ? 'text-sky-300' : 'text-rose-300'
                    }`}
                  >
                    <Building2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {inst.action} · {inst.pairId}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                    <span className="font-sans text-amber-300">{inst.sourceLabel}</span>
                    <span className="mx-1 text-slate-600">·</span>
                    {formatClockTime(inst.timestampMs)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-white">
                  {inst.zoneLabel} @ {formatPairPrice(inst.priceLevel, pairCfg)} ({inst.estimatedNotionalLabel} · {inst.volumeMultipleLabel})
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                  {inst.beginnerNote}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Live Multi-Market Setup & Institutional Alert Stream */}
      <div className="flex-1 min-h-[260px] max-h-[460px] overflow-y-auto space-y-2 pr-1">
        {activeFilter === 'institutional' ? (
          institutionalAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-800 bg-[#0E1523] p-5 text-center">
              <Building2 className="h-5 w-5 text-sky-400 mb-2" aria-hidden="true" />
              <p className="text-xs font-semibold text-slate-200">
                Scanning live volume &amp; structure for simulated institutional moves...
              </p>
            </div>
          ) : (
            institutionalAlerts.map((inst) => {
              const pairCfg = MARKET_PAIRS[inst.pairId];
              const isBuy = inst.action === 'Institutional Buy / Long';
              return (
                <button
                  key={inst.id}
                  type="button"
                  onClick={() => onInspectInstitutionalAlert(inst)}
                  className={`w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                    isBuy
                      ? 'border-teal-500/35 bg-[#0E1523] hover:border-teal-400/65 hover:bg-slate-800/40'
                      : 'border-rose-500/35 bg-[#0E1523] hover:border-rose-400/65 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className={`font-bold ${isBuy ? 'text-teal-300' : 'text-rose-300'}`}>
                      {inst.action}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      <span className="font-sans text-amber-300">{inst.sourceLabel}</span> · {formatClockTime(inst.timestampMs)}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-xs font-bold text-white">
                    {inst.pairId} <span className="font-sans font-normal text-slate-300">· {inst.zoneLabel}</span>
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums text-slate-300 border-t border-slate-800/80 pt-1.5">
                    <span>Level: <strong className="text-white">{formatPairPrice(inst.priceLevel, pairCfg)}</strong></span>
                    <span className="text-sky-300">{inst.estimatedNotionalLabel}</span>
                    <span className="text-amber-300">{inst.volumeMultipleLabel}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">{inst.beginnerNote}</p>
                </button>
              );
            })
          )
        ) : filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-slate-800 bg-[#0E1523] p-5 text-center">
            <AlertTriangle className="h-5 w-5 text-amber-300 mb-2" aria-hidden="true" />
            <p className="text-xs font-semibold text-slate-200">
              No {activeFilter === 'a_plus' ? 'A+' : 'matching'} setups detected right this moment
            </p>
            <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
              Live markets rotate naturally. Switch to &ldquo;B+ &amp; A+&rdquo; or &ldquo;All&rdquo; to inspect developing structures.
            </p>
            <button
              type="button"
              onClick={() => onChangeFilter('all')}
              className="mt-2.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1 text-[11px] font-semibold text-white hover:bg-slate-700 cursor-pointer"
            >
              Show All Markets
            </button>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const pairCfg = MARKET_PAIRS[alert.pairId];
            const isSelected = alert.pairId === selectedPairId;
            const gradeColor =
              alert.grade === 'A+ Setup'
                ? 'text-emerald-400'
                : alert.grade === 'B+ Setup'
                ? 'text-sky-300'
                : alert.grade === 'B Setup'
                ? 'text-amber-300'
                : 'text-slate-400';

            const dirColor =
              alert.direction === 'LONG / BULLISH'
                ? 'text-emerald-300'
                : alert.direction === 'SHORT / BEARISH'
                ? 'text-rose-300'
                : 'text-slate-400';

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onInspectSetup(alert)}
                className={`w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500/75 bg-emerald-500/10'
                    : alert.grade === 'A+ Setup'
                    ? 'border-emerald-500/30 bg-[#0E1523] hover:border-emerald-500/60 hover:bg-slate-800/50'
                    : 'border-slate-800 bg-[#0E1523] hover:border-slate-700 hover:bg-slate-800/50'
                }`}
              >
                {/* Row 1: Pair + Category + Data Source Freshness & Refresh Age */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display text-xs font-bold text-white truncate">
                      {alert.pairId}
                    </span>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap">
                      {getCategoryShortLabel(alert.category)}
                    </span>
                    <span className="text-slate-600 text-[10px]" aria-hidden="true">·</span>
                    <span
                      className={`text-[10px] font-semibold whitespace-nowrap ${
                        alert.dataSourceMode === 'live_stream'
                          ? 'text-emerald-400'
                          : alert.dataSourceMode === 'snapshot_poll'
                          ? 'text-sky-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {formatFreshnessLabel(alert.dataSourceMode)}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                    Refreshed {formatAgeCompact(alert.refreshedAtMs)}
                  </span>
                </div>

                {/* Row 2: Direction + Grade (Unboxed typography, zero-pill discipline) */}
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                  <span className={`inline-flex items-center gap-1 font-semibold ${dirColor}`}>
                    {alert.direction === 'LONG / BULLISH' && (
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {alert.direction === 'SHORT / BEARISH' && (
                      <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {alert.direction === 'NEUTRAL / WAIT' && (
                      <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {alert.direction}
                  </span>
                  <span className={`font-mono font-bold tabular-nums whitespace-nowrap ${gradeColor}`}>
                    {alert.grade} ({alert.score}/{alert.maxScore})
                  </span>
                </div>

                {/* Row 3: Entry Zone, Safety SL & TP1 */}
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 border-t border-slate-800/80 pt-1.5 font-mono text-[10px] tabular-nums">
                  <div className="min-w-0">
                    <span className="font-sans text-slate-500 block">Entry Zone</span>
                    <span className="text-sky-300 font-semibold truncate block">
                      {formatPairPrice(alert.entryZoneLow, pairCfg)}–
                      {formatPairPrice(alert.entryZoneHigh, pairCfg)}
                    </span>
                  </div>
                  <div className="min-w-0 text-center">
                    <span className="font-sans text-slate-500 block">Safety SL</span>
                    <span className="text-amber-300 font-semibold">
                      {formatPairPrice(alert.stopLossLevel, pairCfg)}
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="font-sans text-slate-500 block">Target TP1</span>
                    <span className="text-emerald-300 font-semibold">
                      {alert.tp1Level ? formatPairPrice(alert.tp1Level, pairCfg) : '—'}
                    </span>
                  </div>
                </div>

                {/* Row 3.5: Funding Rate + Whale Entry/Exit Context */}
                {(alert.fundingRatePct !== null && alert.fundingRatePct !== undefined) ||
                alert.whaleAction ||
                alert.fundingWhaleConfluence ? (
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                    <span
                      className={
                        alert.fundingWhaleConfluence
                          ? 'font-sans font-semibold text-teal-300'
                          : alert.whaleAction === 'Whale Entry'
                          ? 'font-sans font-semibold text-emerald-300'
                          : alert.whaleAction === 'Whale Exit'
                          ? 'font-sans font-semibold text-rose-300'
                          : 'font-sans text-slate-400'
                      }
                    >
                      {alert.fundingWhaleConfluence
                        ? 'Funding + Whale Confluence'
                        : alert.whaleAction ?? 'Structure Setup'}
                    </span>
                    {alert.fundingRatePct !== null && alert.fundingRatePct !== undefined && (
                      <span
                        className={
                          alert.fundingRegime === 'negative'
                            ? 'text-teal-300'
                            : alert.fundingRegime === 'extreme_high'
                            ? 'text-amber-300'
                            : 'text-slate-400'
                        }
                      >
                        Funding {alert.fundingRatePct >= 0 ? '+' : ''}
                        {alert.fundingRatePct.toFixed(4)}%
                      </span>
                    )}
                  </div>
                ) : null}

                {/* Row 4: 1-line plain-English rationale + Inspect hint */}
                <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                  {alert.rationale}
                </p>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold">
                  <span className="text-slate-500 font-mono tabular-nums truncate">
                    {formatPairPrice(alert.currentPrice, pairCfg)} · {alert.sourceLabel} · Practice only
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-400 whitespace-nowrap shrink-0">
                    <Compass className="h-3 w-3" aria-hidden="true" />
                    {isSelected ? 'Open in Chart & Trade' : 'Load into Chart & Trade'}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Interactive Learning Mentor Chat Section */}
      <div className="mt-3 border-t border-slate-800/90 pt-3 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-xs font-semibold text-white">
              Mentor Q&amp;A · {selectedPairId}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Practice Guide
          </span>
        </div>

        {/* Scrollable Chat History */}
        <div className="max-h-[165px] overflow-y-auto space-y-2 rounded-lg border border-slate-800/80 bg-[#0B101B] p-2.5 mb-2">
          {messages.map((msg) => {
            if (msg.sender === 'learner') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[88%] rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1.5 text-[11px] text-emerald-100">
                    <p className="font-medium">{msg.text}</p>
                  </div>
                </div>
              );
            }
            const toneStyle =
              msg.tone === 'warning'
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-100'
                : msg.tone === 'positive'
                ? 'border-emerald-500/30 bg-[#0E1523] text-slate-200'
                : 'border-slate-800 bg-[#0E1523] text-slate-200';
            return (
              <div key={msg.id} className={`rounded-lg border px-2.5 py-2 text-[11px] ${toneStyle}`}>
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="font-semibold text-white truncate">
                    {msg.title ?? 'TradeLab Mentor'}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-slate-500 shrink-0">
                    {formatClockTime(msg.timestampMs)}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-300">{msg.text}</p>
              </div>
            );
          })}
        </div>

        {/* Quick-Tap Beginner Questions */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onAskMentor(q.id, q.label)}
              className="rounded-md border border-slate-700/80 bg-[#0E1523] px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400/60 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
