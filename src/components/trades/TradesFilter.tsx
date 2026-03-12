'use client';

import { useTrades } from '@/store/tradesStore';
import { StrategyType, TradeStatus } from '@/types/trades';
import { strategyLabel } from '@/lib/format';
import { Search, X } from 'lucide-react';

const strategies: { value: StrategyType | 'all'; label: string }[] = [
  { value: 'all', label: 'All Strategies' },
  { value: 'covered_call', label: 'Covered Calls' },
  { value: 'cash_secured_put', label: 'Cash-Secured Puts' },
  { value: 'credit_spread', label: 'Credit Spreads' },
  { value: 'iron_condor', label: 'Iron Condors' },
];

const statuses: { value: TradeStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'expired', label: 'Expired' },
  { value: 'assigned', label: 'Assigned' },
];

export function TradesFilter() {
  const { state, dispatch, filteredTrades, accounts } = useTrades();
  const { filter } = state;

  const setFilter = (update: Partial<typeof filter>) => {
    dispatch({ type: 'SET_FILTER', filter: update });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Symbol search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search symbol…"
          value={filter.symbol}
          onChange={(e) => setFilter({ symbol: e.target.value })}
          className="pl-9 pr-8 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-36"
        />
        {filter.symbol && (
          <button
            onClick={() => setFilter({ symbol: '' })}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Account — only shown when multiple accounts present */}
      {accounts.length > 1 && (
        <select
          value={filter.account}
          onChange={(e) => setFilter({ account: e.target.value })}
          className="py-2 pl-3 pr-8 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[200px]"
        >
          <option value="">All Accounts</option>
          {accounts.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      )}

      {/* Strategy */}
      <select
        value={filter.strategy}
        onChange={(e) => setFilter({ strategy: e.target.value as StrategyType | 'all' })}
        className="py-2 pl-3 pr-8 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {strategies.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>

      {/* Status */}
      <select
        value={filter.status}
        onChange={(e) => setFilter({ status: e.target.value as TradeStatus | 'all' })}
        className="py-2 pl-3 pr-8 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {statuses.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>

      <span className="text-sm text-gray-400 dark:text-gray-500 ml-auto">
        {filteredTrades.length} trade{filteredTrades.length !== 1 ? 's' : ''}
      </span>
    </div>
  );
}
