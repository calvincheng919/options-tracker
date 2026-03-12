'use client';

import { PortfolioMetrics } from '@/types/trades';
import { formatCurrency, formatPercent } from '@/lib/format';
import { StatCard } from '@/components/ui/StatCard';

interface MetricsBarProps {
  metrics: PortfolioMetrics;
}

export function MetricsBar({ metrics }: MetricsBarProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <StatCard
        label="Net P&L"
        value={formatCurrency(metrics.netPnl)}
        trend={metrics.netPnl >= 0 ? 'up' : 'down'}
        sub="after commissions"
        highlight
      />
      <StatCard
        label="Total Trades"
        value={metrics.totalTrades}
        sub={`${metrics.openTrades} open · ${metrics.closedTrades} closed`}
      />
      <StatCard
        label="Win Rate"
        value={formatPercent(metrics.winRate)}
        trend={metrics.winRate >= 0.6 ? 'up' : metrics.winRate < 0.4 ? 'down' : 'neutral'}
        sub={`${Math.round(metrics.winRate * metrics.closedTrades)}W / ${metrics.closedTrades - Math.round(metrics.winRate * metrics.closedTrades)}L`}
      />
      <StatCard
        label="Premium Collected"
        value={formatCurrency(metrics.totalPremiumCollected)}
        trend="up"
      />
      <StatCard
        label="Avg Cap Rate/Mo"
        value={formatPercent(metrics.avgCapRateByMonth)}
        trend={metrics.avgCapRateByMonth >= 0 ? 'up' : 'down'}
        sub="per trade"
      />
      <StatCard
        label="Commissions"
        value={formatCurrency(metrics.totalCommissions)}
        trend="down"
      />
    </div>
  );
}
