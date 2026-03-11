'use client';

import { useMemo } from 'react';
import { useTrades } from '@/store/tradesStore';
import { computePortfolioMetrics } from '@/lib/calculations';
import { Sidebar } from '@/components/ui/Sidebar';
import { TradesTable } from '@/components/trades/TradesTable';
import { TradesFilter } from '@/components/trades/TradesFilter';
import { MetricsBar } from '@/components/dashboard/MetricsBar';
import { Trash2 } from 'lucide-react';

export default function TradesPage() {
  const { state, dispatch } = useTrades();
  const metrics = useMemo(() => computePortfolioMetrics(state.trades), [state.trades]);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 space-y-6 max-w-screen-2xl">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Trades</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                All options positions
              </p>
            </div>
            {state.trades.length > 0 && (
              <button
                onClick={() => {
                  if (confirm('Clear all trades? This cannot be undone.')) {
                    dispatch({ type: 'CLEAR_ALL' });
                  }
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Clear all
              </button>
            )}
          </div>

          {/* Metrics */}
          {state.trades.length > 0 && <MetricsBar metrics={metrics} />}

          {/* Filters + table */}
          <div className="space-y-4">
            <TradesFilter />
            <TradesTable />
          </div>
        </div>
      </main>
    </div>
  );
}
