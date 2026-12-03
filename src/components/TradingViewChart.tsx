import React from 'react';
import { Timeframe } from '../types';

interface TradingViewChartProps {
  tvSymbol: string;
  pairLabel: string;
  timeframe: Timeframe;
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  tvSymbol,
  pairLabel,
  timeframe,
}) => {
  const tvIntervalMap: Record<Timeframe, string> = {
    '5s': '1',
    '15s': '1',
    '30s': '1',
    '1m': '1',
    '5m': '5',
    '15m': '15',
    '1h': '60',
    '4h': '240',
    '1d': 'D',
  };
  const tvInterval = tvIntervalMap[timeframe] ?? '15';
  const src = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(
    tvSymbol
  )}&interval=${tvInterval}&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=1&hide_side_toolbar=0&allow_symbol_change=0&save_image=0&locale=en`;

  return (
    <div className="relative h-full w-full min-h-[420px] lg:min-h-[490px] overflow-hidden rounded-lg bg-[#0B101B]">
      <iframe
        key={`${tvSymbol}-${tvInterval}`}
        title={`TradingView Chart for ${pairLabel}`}
        src={src}
        className="h-full w-full min-h-[420px] lg:min-h-[490px] border-0"
        allowFullScreen
      />
    </div>
  );
};
