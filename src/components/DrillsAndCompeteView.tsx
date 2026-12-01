import React from 'react';
import {
  Award,
  CheckCircle2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { COMPETITION_CHALLENGES, SCENARIO_DRILLS } from '../gameEngine';
import {
  CompetitionChallengeId,
  CompetitionDebriefResult,
  CompetitionReadinessReport,
  DrillScenarioId,
  TraderStyleProfile,
} from '../types';

interface DrillsAndCompeteViewProps {
  activeStyle: TraderStyleProfile;
  readiness: CompetitionReadinessReport;
  activeChallengeId: CompetitionChallengeId | null;
  challengePnlPct: number;
  challengeDrawdownPct: number;
  challengeTradesCount: number;
  challengeHistory: CompetitionDebriefResult[];
  onStartDrill: (drillId: DrillScenarioId) => void;
  onStartChallenge: (challengeId: CompetitionChallengeId) => void;
  onFinishChallenge: () => void;
  onGoToChart: () => void;
}

export const DrillsAndCompeteView: React.FC<DrillsAndCompeteViewProps> = ({
  activeStyle,
  readiness,
  activeChallengeId,
  challengePnlPct,
  challengeDrawdownPct,
  challengeTradesCount,
  challengeHistory,
  onStartDrill,
  onStartChallenge,
  onFinishChallenge,
  onGoToChart,
}) => {
  const tierColor =
    readiness.readinessTier === 'Challenge Ready'
      ? 'text-emerald-400'
      : readiness.readinessTier === 'Developing Consistency'
      ? 'text-sky-300'
      : 'text-amber-300';

  const activeChallengeCfg = activeChallengeId
    ? COMPETITION_CHALLENGES.find((c) => c.id === activeChallengeId) ?? null
    : null;

  return (
    <div className="space-y-5">
      {/* Screen Header + Active Style Context */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#121A2B] px-5 py-4">
        <div>
          <h1 className="font-display text-xl font-bold text-white">
            Scenario Drills &amp; Competition Prep
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Practice repeatable chart setups at 1x/2x replay speed or test low-drawdown discipline in structured virtual Challenge Rounds · Active Style:{' '}
            <strong className="text-emerald-300">{activeStyle.name}</strong>
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400 whitespace-nowrap">
          100% Virtual Lab Coins · Zero Real Money
        </span>
      </section>

      {/* Active Challenge Live Banner (if a round is currently running) */}
      {activeChallengeCfg && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/50 bg-sky-500/10 px-5 py-3.5">
          <div>
            <p className="text-xs font-bold text-sky-300">
              ACTIVE COMPETITION ROUND · {activeChallengeCfg.badgeLabel}
            </p>
            <p className="font-display text-base font-bold text-white">
              {activeChallengeCfg.title}
            </p>
            <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-200">
              Return: {challengePnlPct >= 0 ? '+' : ''}
              {challengePnlPct.toFixed(2)}% (Goal +{activeChallengeCfg.targetReturnPct.toFixed(1)}%) · Drawdown:{' '}
              <span
                className={
                  challengeDrawdownPct > activeChallengeCfg.maxDrawdownPct
                    ? 'text-rose-400 font-bold'
                    : 'text-emerald-300'
                }
              >
                {challengeDrawdownPct.toFixed(2)}% / {activeChallengeCfg.maxDrawdownPct.toFixed(1)}% max
              </span>{' '}
              · Trades: {challengeTradesCount}/{activeChallengeCfg.minTrades}+
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToChart}
              className="rounded-lg border border-sky-400/50 bg-[#0E1523] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Trade Active Round →
            </button>
            <button
              type="button"
              onClick={onFinishChallenge}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Finish &amp; Debrief Round
            </button>
          </div>
        </section>
      )}

      {/* Main 2-Column Split: Left = Scenario Replay Drills, Right = Competition Challenge Prep */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Scenario Replay & Practice Drills */}
        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#121A2B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Play className="h-4 w-4 text-amber-400 fill-current shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Scenario Replay Drills
                </h2>
                <p className="text-xs text-slate-400">
                  Repeatable 48-bar training drills with instant Discipline Scorecard &amp; Earned Coins
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-amber-300 whitespace-nowrap">
              +140–160 Coins
            </span>
          </div>

          <div className="space-y-3">
            {SCENARIO_DRILLS.map((drill) => (
              <div
                key={drill.id}
                className="rounded-xl border border-slate-800 bg-[#0E1523] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-sky-300">
                      {drill.pairId} · {drill.timeframe}
                    </span>
                    <span className="font-semibold text-amber-300">{drill.difficulty}</span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-white">
                    {drill.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {drill.goalSummary}
                  </p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    <strong className="text-slate-200">Rule:</strong> {drill.beginnerRule}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                  <span className="font-mono text-xs font-semibold text-emerald-400">
                    Up to +{drill.rewardMaxCoins} Earned Coins
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartDrill(drill.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    Start Replay
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Trading Competition / Challenge Prep Mode */}
        <div className="lg:col-span-6 space-y-5">
          {/* Competition Readiness Score Card */}
          <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Competition Readiness Score
                  </h2>
                  <p className="text-xs text-slate-400">
                    Measures risk discipline &amp; drawdown control—not reckless leverage
                  </p>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className="text-2xl font-bold text-white leading-none">
                  {readiness.overallScore}
                  <span className="text-sm text-slate-400">/100</span>
                </p>
                <p className={`text-[11px] font-sans font-semibold mt-1 ${tierColor}`}>
                  {readiness.readinessTier}
                </p>
              </div>
            </div>

            {/* 4 Discipline Sub-Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  {
                    label: 'Stop-Loss Discipline',
                    val: readiness.subScores.stopLossDiscipline,
                    note: `${readiness.slUsagePct}% SL armed`,
                  },
                  {
                    label: 'Drawdown Control',
                    val: readiness.subScores.drawdownControl,
                    note: 'Max DD vs guard limit',
                  },
                  {
                    label: 'Planned R:R Quality',
                    val: readiness.subScores.rrQuality,
                    note: `Avg 1:${readiness.avgPlannedRr.toFixed(1)} R:R`,
                  },
                  {
                    label: 'FOMO & Pace Control',
                    val: readiness.subScores.fomoControl,
                    note: 'Calm entries, no chasing',
                  },
                ] as const
              ).map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-lg border border-slate-800 bg-[#0E1523] p-3"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-semibold text-slate-200">{metric.label}</span>
                    <span className="font-mono font-bold tabular-nums text-white">
                      {metric.val}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        metric.val >= 75
                          ? 'bg-emerald-500'
                          : metric.val >= 55
                          ? 'bg-sky-400'
                          : 'bg-amber-400'
                      }`}
                      style={{ width: `${metric.val}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums">
                    {metric.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-800/90 bg-[#0B101B] p-3 space-y-1 text-xs">
              <p className="font-semibold text-slate-200">Readiness Focus Tips:</p>
              {readiness.tips.map((t) => (
                <p key={t} className="text-slate-400 leading-relaxed">
                  · {t}
                </p>
              ))}
            </div>
          </div>

          {/* Structured Competition / Challenge Practice Rounds */}
          <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  Challenge Prep Practice Rounds
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">Live markets · $10,000 virtual</span>
            </div>

            <div className="space-y-3">
              {COMPETITION_CHALLENGES.map((ch) => {
                const isRunning = activeChallengeId === ch.id;
                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      isRunning
                        ? 'border-sky-400/70 bg-sky-500/10'
                        : 'border-slate-800 bg-[#0E1523]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-sky-300">{ch.badgeLabel}</span>
                      <span className="font-mono font-bold text-emerald-400">
                        +{ch.rewardCoins} Earned Coins
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-sm font-bold text-white">
                      {ch.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {ch.description}
                    </p>
                    <p className="mt-2 font-mono text-[11px] tabular-nums text-amber-300">
                      {ch.ruleSummary}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      {isRunning ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Round Running
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={onGoToChart}
                              className="rounded-lg border border-slate-700 bg-[#0B101B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                            >
                              Open Chart
                            </button>
                            <button
                              type="button"
                              onClick={onFinishChallenge}
                              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                            >
                              Finish &amp; Debrief
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] text-slate-400">
                            Starts clean $10,000 challenge slate
                          </span>
                          <button
                            type="button"
                            onClick={() => onStartChallenge(ch.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                          >
                            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                            Start Challenge Round
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Challenge Debrief History */}
          {challengeHistory.length > 0 && (
            <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  Recent Challenge Results ({challengeHistory.length})
                </h3>
              </div>
              <div className="space-y-2">
                {challengeHistory.slice(0, 4).map((res, idx) => (
                  <div
                    key={`${res.challengeId}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0E1523] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {res.title}{' '}
                        <span className={res.passed ? 'text-emerald-400' : 'text-amber-300'}>
                          · {res.passed ? 'PASSED' : 'NEEDS WORK'}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-400">{res.nextRoundFocus}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className={res.pnlPct >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        {res.pnlPct >= 0 ? '+' : ''}
                        {res.pnlPct.toFixed(2)}%
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Max DD {res.maxDrawdownObservedPct.toFixed(2)}% · Score {res.readinessScore}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
