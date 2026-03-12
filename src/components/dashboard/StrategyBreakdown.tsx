'use client';

import { StrategyMetrics } from '@/types/trades';
import { formatCurrency, formatPercent, strategyLabel } from '@/lib/format';
import { TrendingUp, TrendingDown } from 'lucide-react';
import clsx from 'clsx';

interface Props {
  byStrategy: StrategyMetrics[];
}

const strategyColors: Record<string, string> = {
  covered_call: 'bg-blue-500',
  cash_secured_put: 'bg-amber-500',
  credit_spread: 'bg-emerald-500',
  iron_condor: 'bg-purple-500',
};

export function StrategyBreakdown({ byStrategy }: Props) {
  const active = byStrategy.filter((s) => s.totalTrades > 0);
  if (!active.length) return null;

  return (
    <div className="space-y-4">
      {active.map((s) => (
        <div key={s.strategy} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={clsx('w-2.5 h-2.5 rounded-full shrink-0', strategyColors[s.strategy])} />
              <span className="text-sm font-medium text-gray-900 dark:text-white">{strategyLabel(s.strategy)}</span>
            </div>
            <div className="flex items-center gap-4 text-right">
              <span className="text-xs text-gray-500 hidden sm:block">{s.totalTrades} trades</span>
              <span className="text-xs text-gray-500 hidden sm:block">{formatPercent(s.winRate)} WR</span>
              <span
                className={clsx(
                  'text-sm font-semibold flex items-center gap-1',
                  s.totalRealizedPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                )}
              >
                {s.totalRealizedPnl >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {formatCurrency(s.totalRealizedPnl)}
              </span>
            </div>
          </div>
          {/* Win rate bar */}
          <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className={clsx('h-full rounded-full transition-all', strategyColors[s.strategy])}
              style={{ width: `${Math.max(0, Math.min(100, s.winRate * 100))}%`, opacity: 0.7 }}
            />
          </div>
          {/* Mini stats row */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400 dark:text-gray-500">
            <span>Avg Cap/Mo: {formatPercent(s.avgCapRateByMonth)}</span>
            <span>Ann. ROR: {formatPercent(s.avgAnnualizedRor)}</span>
            <span>Avg days: {s.avgDaysInTrade.toFixed(0)}</span>
            <span>Avg % max: {formatPercent(s.avgPctMaxProfit)}</span>
            {s.avgCapRate > 0 && <span>Avg cap rate: {formatPercent(s.avgCapRate)}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
