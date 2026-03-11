'use client';

import { useMemo } from 'react';
import { useTrades } from '@/store/tradesStore';
import { computePortfolioMetrics } from '@/lib/calculations';
import { Sidebar } from '@/components/ui/Sidebar';
import { MetricsBar } from '@/components/dashboard/MetricsBar';
import { MonthlyPnlChart } from '@/components/dashboard/MonthlyPnlChart';
import { StrategyBreakdown } from '@/components/dashboard/StrategyBreakdown';
import { PnlDonut } from '@/components/dashboard/PnlDonut';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { TradesTable } from '@/components/trades/TradesTable';
import { TradesFilter } from '@/components/trades/TradesFilter';
import { Upload, TrendingUp } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { state } = useTrades();
  const metrics = useMemo(() => computePortfolioMetrics(state.trades), [state.trades]);

  if (state.trades.length === 0) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="mx-auto mb-6 w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-10 h-10 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Options Tracker</h1>
            <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
              Track your options trading performance across covered calls, cash-secured puts, credit spreads, and iron condors.
            </p>
            <Link
              href="/upload"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors shadow-sm"
            >
              <Upload className="w-5 h-5" />
              Import CSV to get started
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 space-y-8 max-w-screen-2xl">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Portfolio performance overview
            </p>
          </div>

          {/* Top metrics */}
          <MetricsBar metrics={metrics} />

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Monthly P&L</h2>
              </CardHeader>
              <CardBody>
                {metrics.monthlyPnl.length > 0 ? (
                  <MonthlyPnlChart data={metrics.monthlyPnl} />
                ) : (
                  <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
                    Close some trades to see monthly P&L
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Premium by Strategy</h2>
              </CardHeader>
              <CardBody>
                <PnlDonut byStrategy={metrics.byStrategy} />
              </CardBody>
            </Card>
          </div>

          {/* Strategy breakdown */}
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Strategy Breakdown</h2>
            </CardHeader>
            <CardBody>
              <StrategyBreakdown byStrategy={metrics.byStrategy} />
            </CardBody>
          </Card>

          {/* Recent trades */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Recent Trades</h2>
              <Link href="/trades" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
                View all →
              </Link>
            </div>
            <TradesTable />
          </div>
        </div>
      </main>
    </div>
  );
}
