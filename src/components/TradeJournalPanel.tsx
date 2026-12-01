import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { formatPairPrice, MARKET_PAIRS } from '../marketFeed';
import { PairId, TradeJournalEntry } from '../types';

interface TradeJournalPanelProps {
  entries: TradeJournalEntry[];
  onClearJournal: () => void;
  onInspectPair: (pairId: PairId) => void;
}

type JournalFilter = 'all' | 'wins' | 'losses' | 'graded';

function parseRrValue(label: string): number | null {
  const match = /1\s*:\s*([0-9]+(?:\.[0-9]+)?)/i.exec(label);
  if (!match) return null;
  const val = parseFloat(match[1]);
  return Number.isFinite(val) && val > 0 ? val : null;
}

export const TradeJournalPanel: React.FC<TradeJournalPanelProps> = ({
  entries,
  onClearJournal,
  onInspectPair,
}) => {
  const [filter, setFilter] = useState<JournalFilter>('all');

  const stats = useMemo(() => {
    const total = entries.length;
    const wins = entries.filter((e) => e.pnlCoins > 0).length;
    const losses = entries.filter((e) => e.pnlCoins < 0).length;
    const netPnl = entries.reduce((acc, e) => acc + e.pnlCoins, 0);
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;

    const rrNums = entries
      .map((e) => parseRrValue(e.rrRatioLabel))
      .filter((v): v is number => v !== null);
    const avgRr =
      rrNums.length > 0
        ? Number((rrNums.reduce((a, b) => a + b, 0) / rrNums.length).toFixed(1))
        : null;

    const gradeBuckets: Array<{
      label: string;
      match: (g: TradeJournalEntry['setupGrade']) => boolean;
    }> = [
      { label: 'A+ Setup', match: (g) => g === 'A+ Setup' },
      { label: 'B+ Setup', match: (g) => g === 'B+ Setup' },
      { label: 'B / Wait', match: (g) => g === 'B Setup' || g === 'Wait / Choppy' },
      { label: 'Unrated', match: (g) => g === 'Unrated' },
    ];

    const byGrade = gradeBuckets.map((b) => {
      const list = entries.filter((e) => b.match(e.setupGrade));
      const gWins = list.filter((e) => e.pnlCoins > 0).length;
      const gPnl = list.reduce((acc, e) => acc + e.pnlCoins, 0);
      const gRrs = list
        .map((e) => parseRrValue(e.rrRatioLabel))
        .filter((v): v is number => v !== null);
      const gAvgRr =
        gRrs.length > 0
          ? Number((gRrs.reduce((a, c) => a + c, 0) / gRrs.length).toFixed(1))
          : null;
      return {
        label: b.label,
        count: list.length,
        winRate: list.length > 0 ? Math.round((gWins / list.length) * 100) : 0,
        avgRr: gAvgRr,
        netPnl: gPnl,
      };
    });

    const mistakeCounts = new Map<string, number>();
    for (const entry of entries) {
      for (const m of entry.mistakes) {
        mistakeCounts.set(m, (mistakeCounts.get(m) ?? 0) + 1);
      }
    }
    const topMistakes = [...mistakeCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { total, wins, losses, netPnl, winRate, avgRr, byGrade, topMistakes };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (filter === 'wins') return entries.filter((e) => e.pnlCoins > 0);
    if (filter === 'losses') return entries.filter((e) => e.pnlCoins < 0);
    if (filter === 'graded') {
      return entries.filter((e) => e.setupGrade === 'A+ Setup' || e.setupGrade === 'B+ Setup');
    }
    return entries;
  }, [entries, filter]);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3.5 mb-4">
        <div className="flex items-start gap-2.5">
          <BookOpen className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Virtual Trade Journal &amp; Setup Win-Rate Breakdown
            </h2>
            <p className="text-xs text-slate-400">
              Review closed virtual trades by Setup Grade, Avg Risk-to-Reward, and detected habits (100% risk-free practice)
            </p>
          </div>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearJournal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B101B] px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-400 hover:border-rose-500/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Journal
          </button>
        )}
      </div>

      {/* Top KPI Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4">
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
          <p className="text-[11px] text-slate-400">Closed Trades</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-white">{stats.total}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
          <p className="text-[11px] text-slate-400">Overall Win Rate</p>
          <p
            className={`mt-1 font-mono text-lg font-bold tabular-nums ${
              stats.winRate >= 50 ? 'text-emerald-400' : stats.total > 0 ? 'text-amber-300' : 'text-slate-300'
            }`}
          >
            {stats.total > 0 ? `${stats.winRate}%` : '—'}
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
          <p className="text-[11px] text-slate-400">Avg Planned R:R</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-300">
            {stats.avgRr !== null ? `1:${stats.avgRr.toFixed(1)}` : '—'}
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3">
          <p className="text-[11px] text-slate-400">Wins / Losses</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-100">
            <span className="text-emerald-400">{stats.wins}</span> /{' '}
            <span className="text-rose-400">{stats.losses}</span>
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3 col-span-2 sm:col-span-1">
          <p className="text-[11px] text-slate-400">Journal Net P&amp;L</p>
          <p
            className={`mt-1 font-mono text-lg font-bold tabular-nums ${
              stats.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {stats.netPnl >= 0 ? '+' : '-'}${Math.abs(stats.netPnl).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Setup Grade Win-Rate + Avg R:R + Detected Mistakes Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
          <p className="text-xs font-semibold text-slate-200 mb-2">
            Performance by Setup Grade (Win Rate · Avg R:R · P&amp;L)
          </p>
          <div className="space-y-1.5">
            {stats.byGrade.map((g) => (
              <div
                key={g.label}
                className="flex items-center justify-between text-xs border-b border-slate-800/60 pb-1 last:border-b-0 last:pb-0"
              >
                <span className="font-medium text-slate-300">
                  {g.label}{' '}
                  <span className="font-mono text-[11px] text-slate-500">({g.count})</span>
                </span>
                <span className="font-mono tabular-nums text-xs">
                  <span className={g.winRate >= 50 ? 'text-emerald-400' : 'text-slate-300'}>
                    {g.count > 0 ? `${g.winRate}% WR` : '—'}
                  </span>
                  <span className="text-slate-600 mx-1.5">·</span>
                  <span className="text-amber-300">
                    {g.avgRr !== null ? `1:${g.avgRr.toFixed(1)} R:R` : 'Std SL'}
                  </span>
                  <span className="text-slate-600 mx-1.5">·</span>
                  <span className={g.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {g.netPnl >= 0 ? '+' : '-'}${Math.abs(g.netPnl).toFixed(0)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0E1523] p-3.5">
          <p className="text-xs font-semibold text-slate-200 mb-2">
            Mistake &amp; Habit Patterns Detected
          </p>
          {stats.topMistakes.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-300/90 py-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                {entries.length === 0
                  ? 'Close a virtual trade on Chart & Trade to start tracking setup win rates & habits.'
                  : 'Clean execution so far—no repeated habit mistakes flagged!'}
              </span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {stats.topMistakes.map(([label, count]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 text-xs border-b border-slate-800/60 pb-1 last:border-b-0 last:pb-0"
                >
                  <span className="inline-flex items-center gap-1.5 text-amber-200 min-w-0 truncate">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-300 shrink-0">
                    {count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${entries.length})` },
              { id: 'wins', label: `Wins (${stats.wins})` },
              { id: 'losses', label: `Losses (${stats.losses})` },
              { id: 'graded', label: 'A+ / B+ Setups' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === opt.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'border border-slate-800 bg-[#0B101B] text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500">
          Saved locally in browser · Virtual Lab Coins only
        </span>
      </div>

      {/* Trade Journal Entries */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-lg border border-slate-800/80 bg-[#0E1523] p-5 text-center text-xs text-slate-400">
          No closed virtual trades match this filter yet. Practice entries with Stop-Loss &amp; Take-Profit in{' '}
          <strong className="text-slate-200">Chart &amp; Trade</strong> to populate your journal.
        </div>
      ) : (
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {filteredEntries.map((item) => {
            const pairCfg = MARKET_PAIRS[item.pairId];
            const isWin = item.pnlCoins >= 0;
            return (
              <div
                key={item.id}
                onClick={() => onInspectPair(item.pairId)}
                className="rounded-lg border border-slate-800/90 bg-[#0E1523] p-3 hover:border-slate-700 hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-display font-bold text-white">{item.pairId}</span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        item.setupGrade === 'A+ Setup'
                          ? 'text-emerald-400'
                          : item.setupGrade === 'B+ Setup'
                          ? 'text-sky-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {item.setupGrade}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-300">{item.exitReason}</span>
                    {item.leverage > 1 && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="font-mono text-amber-300">{item.leverage}x</span>
                      </>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                      isWin ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isWin ? (
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isWin ? '+' : '-'}${Math.abs(item.pnlCoins).toFixed(2)} (
                    {item.pnlPct >= 0 ? '+' : ''}
                    {item.pnlPct.toFixed(2)}%)
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-slate-400">
                  <span>
                    Entry {formatPairPrice(item.entryPrice, pairCfg)} → Exit{' '}
                    {formatPairPrice(item.exitPrice, pairCfg)} · Plan {item.rrRatioLabel}
                  </span>
                  <span>
                    {new Date(item.timestampMs).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {item.mistakes.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-amber-300/90">
                    Habits flagged: {item.mistakes.join(' · ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
