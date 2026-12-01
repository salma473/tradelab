import React from 'react';
import { Award, ShieldCheck, Brain, AlertTriangle, Eye, Sparkles, Monitor, Laptop, Home, Cpu } from 'lucide-react';

export const BadgeEmblem: React.FC<{ badgeId: string }> = ({ badgeId }) => {
  const iconProps = { className: 'w-7 h-7', strokeWidth: 1.8 };

  let bgClass = 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300';
  let icon = <Award {...iconProps} />;

  switch (badgeId) {
    case 'cool_head':
      bgClass = 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300';
      icon = <Brain {...iconProps} />;
      break;
    case 'crash_survivor':
      bgClass = 'bg-amber-500/15 border-amber-500/40 text-amber-300';
      icon = <ShieldCheck {...iconProps} />;
      break;
    case 'trap_spotter':
    case 'liquidity_reader':
      bgClass = 'bg-sky-500/15 border-sky-500/35 text-sky-300';
      icon = <Eye {...iconProps} />;
      break;
    case 'patient_sniper':
      bgClass = 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300';
      icon = <ShieldCheck {...iconProps} />;
      break;
    case 'safety_first':
      bgClass = 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300';
      icon = <ShieldCheck {...iconProps} />;
      break;
    case 'fomo_chaser':
    case 'lesson_learned':
    case 'trap_spotted':
    case 'resistance_lesson':
      bgClass = 'bg-rose-500/15 border-rose-500/35 text-rose-300';
      icon = <AlertTriangle {...iconProps} />;
      break;
    default:
      bgClass = 'bg-slate-700/40 border-slate-600/60 text-slate-200';
      icon = <Sparkles {...iconProps} />;
      break;
  }

  return (
    <div
      className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border ${bgClass}`}
      aria-hidden="true"
    >
      {icon}
    </div>
  );
};

export const LabTierIcon: React.FC<{ level: number; className?: string }> = ({
  level,
  className = 'w-4 h-4',
}) => {
  if (level === 1) return <Home className={className} aria-hidden="true" />;
  if (level === 2) return <Laptop className={className} aria-hidden="true" />;
  if (level === 3) return <Monitor className={className} aria-hidden="true" />;
  return <Cpu className={className} aria-hidden="true" />;
};
