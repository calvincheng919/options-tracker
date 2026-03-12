'use client';

import { useMemo } from 'react';
import { useTrades } from '@/store/tradesStore';
import { computeAccountMetrics } from '@/lib/calculations';
import { formatCurrency, formatPercent, strategyLabel } from '@/lib/format';
import { Sidebar } from '@/components/ui/Sidebar';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { TrendingUp, TrendingDown } from 'lucide-react';
import clsx from 'clsx';
import Link from 'next/link';
import { Upload } from 'lucide-react';

const STRATEGY_COLORS: Record<string, string> = {
  covered_call: 'bg-blue-500',
  cash_secured_put: 'bg-amber-500',
  credit_spread: 'bg-emerald-500',
  iron_condor: 'bg-purple-500',
};

export default function AccountsPage() {
  const { state } = useTrades();
  const accounts = useMemo(() => computeAccountMetrics(state.trades), [state.trades]);

  if (state.trades.length === 0) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <p className="text-gray-400 mb-4">No trades loaded yet.</p>
            <Link href="/upload" className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors">
              <Upload className="w-4 h-4" /> Import CSV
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
        <div className="p-8 space-y-6 max-w-screen-xl">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Accounts</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Performance by brokerage account</p>
          </div>

          {/* Summary table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  {['Account', 'Trades', 'Open', 'Win Rate', 'Premium', 'Net P&L', 'Avg Cap/Mo', 'Ann. ROR'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {accounts.map((a) => (
                  <tr key={a.account} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white max-w-[180px] truncate" title={a.account}>
                      {a.account}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{a.totalTrades}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{a.openTrades}</td>
                    <td className="px-4 py-3 font-mono">
                      {a.closedTrades > 0 ? (
                        <span className={a.winRate >= 0.5 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                          {formatPercent(a.winRate)}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(a.totalPremiumCollected)}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      <span className={clsx('flex items-center gap-1', a.netPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
                        {a.netPnl >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        {formatCurrency(a.netPnl)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {a.avgCapRateByMonth > 0 ? (
                        <span className={a.avgCapRateByMonth >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {formatPercent(a.avgCapRateByMonth)}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {a.avgAnnualizedRor !== 0 ? (
                        <span className={a.avgAnnualizedRor >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {formatPercent(a.avgAnnualizedRor)}
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Per-account cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {accounts.map((a) => (
              <Card key={a.account}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-white truncate" title={a.account}>
                      {a.account}
                    </h2>
                    <span className={clsx(
                      'text-sm font-semibold flex items-center gap-1',
                      a.netPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    )}>
                      {a.netPnl >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      {formatCurrency(a.netPnl)}
                    </span>
                  </div>
                </CardHeader>
                <CardBody>
                  {/* Stats grid */}
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    {[
                      { label: 'Trades', value: String(a.totalTrades) },
                      { label: 'Win Rate', value: a.closedTrades > 0 ? formatPercent(a.winRate) : '—' },
                      { label: 'Premium', value: formatCurrency(a.totalPremiumCollected) },
                      { label: 'Avg Cap/Mo', value: a.avgCapRateByMonth > 0 ? formatPercent(a.avgCapRateByMonth) : '—' },
                      { label: 'Ann. ROR', value: a.avgAnnualizedRor !== 0 ? formatPercent(a.avgAnnualizedRor) : '—' },
                      { label: 'Commissions', value: formatCurrency(a.totalCommissions) },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                  {/* Strategy breakdown dots */}
                  <div className="flex flex-wrap gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                    {Object.entries(a.byStrategy).map(([strategy, count]) => (
                      <div key={strategy} className="flex items-center gap-1.5">
                        <span className={clsx('w-2 h-2 rounded-full shrink-0', STRATEGY_COLORS[strategy] ?? 'bg-gray-400')} />
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {strategyLabel(strategy)} <span className="font-medium text-gray-700 dark:text-gray-300">×{count}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
