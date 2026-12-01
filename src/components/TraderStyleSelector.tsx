import React from 'react';
import { CheckCircle2, Compass, Gauge, ShieldCheck, Trophy, Zap } from 'lucide-react';
import { TRADER_STYLE_PROFILES } from '../gameEngine';
import { TraderStyleId } from '../types';

interface TraderStyleSelectorProps {
  selectedStyleId: TraderStyleId;
  onSelectStyle: (styleId: TraderStyleId) => void;
  compact?: boolean;
}

function StyleIcon({ id, className }: { id: TraderStyleId; className?: string }) {
  if (id === 'beginner') return <ShieldCheck className={className} aria-hidden="true" />;
  if (id === 'scalper') return <Zap className={className} aria-hidden="true" />;
  if (id === 'day_trader') return <Gauge className={className} aria-hidden="true" />;
  if (id === 'swing_trader') return <Compass className={className} aria-hidden="true" />;
  return <Trophy className={className} aria-hidden="true" />;
}

const COMPACT_STYLE_META: Record<TraderStyleId, { title: string; focus: string }> = {
  beginner: {
    title: 'Beginner',
    focus: 'Guided checklist & -5% Safety SL',
  },
  scalper: {
    title: 'Scalper',
    focus: '1m/5m Footprint & tight -0.8% SL',
  },
  day_trader: {
    title: 'Day Trader',
    focus: 'Intraday sessions & Drawdown Guard',
  },
  swing_trader: {
    title: 'Swing Trader',
    focus: '4H/1D structure & major liquidity',
  },
  competition: {
    title: 'Competition',
    focus: 'Low drawdown & ≥1:2 R:R discipline',
  },
};

export const TraderStyleSelector: React.FC<TraderStyleSelectorProps> = ({
  selectedStyleId,
  onSelectStyle,
  compact = false,
}) => {
  const activeProfile =
    TRADER_STYLE_PROFILES.find((p) => p.id === selectedStyleId) ?? TRADER_STYLE_PROFILES[0];

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-800/90 bg-[#121A2B] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-400 whitespace-nowrap">Trader Style:</span>
          <div
            role="group"
            aria-label="Select Trader Style"
            className="flex flex-wrap items-center rounded-lg border border-slate-800 bg-[#0B101B] p-0.5 gap-0.5"
          >
            {TRADER_STYLE_PROFILES.map((profile) => {
              const isSelected = profile.id === selectedStyleId;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => onSelectStyle(profile.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <StyleIcon id={profile.id} className="h-3 w-3 shrink-0" />
                  {profile.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-[11px] text-slate-300 truncate max-w-full sm:max-w-[440px]">
          <strong className="text-sky-300">Focus:</strong> {activeProfile.checklistFocus}
        </span>
      </div>
    );
  }

  return (
    <section
      aria-label="Pick Your Trader Style"
      className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Pick Your Trader Style
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Sets your default timeframes, Stop-Loss presets, and coach focus.
          </p>
        </div>
        <span className="text-xs font-medium text-emerald-400">
          Active: {COMPACT_STYLE_META[activeProfile.id].title}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {TRADER_STYLE_PROFILES.map((profile) => {
          const isSelected = profile.id === selectedStyleId;
          const meta = COMPACT_STYLE_META[profile.id];
          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelectStyle(profile.id)}
              aria-pressed={isSelected}
              title={profile.checklistFocus}
              className={`flex flex-col justify-between gap-1.5 rounded-xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-emerald-500/75 bg-emerald-500/10 text-white'
                  : 'border-slate-800 bg-[#0E1523] text-slate-300 hover:border-slate-700 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <StyleIcon
                    id={profile.id}
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  />
                  <span className="font-display text-sm font-semibold text-white truncate">
                    {meta.title}
                  </span>
                </div>
                {isSelected && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                )}
              </div>

              <p className="text-xs text-slate-400 truncate">
                {meta.focus}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
