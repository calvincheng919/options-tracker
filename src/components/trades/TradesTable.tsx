'use client';

import { Trade, StrategyType, TradeStatus } from '@/types/trades';
import { useTrades } from '@/store/tradesStore';
import { formatCurrency, formatPercent, formatDate, strategyLabel, statusColor, strategyColor } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

type SortKey = 'account' | 'symbol' | 'strategy' | 'openDate' | 'expirationDate' | 'premiumCollected' | 'realizedPnl' | 'capRateByMonth' | 'annualizedRor' | 'daysInTrade' | 'status';
type SortDir = 'asc' | 'desc';

function StrikeDisplay({ trade }: { trade: Trade }) {
  switch (trade.strategy) {
    case 'covered_call':
      return <span className="font-mono text-xs">{trade.callStrike}</span>;
    case 'cash_secured_put':
      return <span className="font-mono text-xs">{trade.putStrike}</span>;
    case 'credit_spread':
      return <span className="font-mono text-xs">{trade.shortStrike}/{trade.longStrike}</span>;
    case 'iron_condor':
      return (
        <span className="font-mono text-xs">
          {trade.longPutStrike}/{trade.shortPutStrike}–{trade.shortCallStrike}/{trade.longCallStrike}
        </span>
      );
  }
}

function SortHeader({ label, sortKey, currentSort, dir, onSort }: {
  label: string; sortKey: SortKey;
  currentSort: SortKey; dir: SortDir;
  onSort: (k: SortKey) => void;
}) {
  const active = currentSort === sortKey;
  return (
    <th
      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none whitespace-nowrap"
      onClick={() => onSort(sortKey)}
    >
      <span className="flex items-center gap-1">
        {label}
        {active ? (
          dir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
        ) : (
          <ChevronDown className="w-3 h-3 opacity-30" />
        )}
      </span>
    </th>
  );
}

export function TradesTable() {
  const { filteredTrades, dispatch } = useTrades();
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'openDate', dir: 'desc' });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleSort = (key: SortKey) => {
    setSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' });
  };

  const sorted = [...filteredTrades].sort((a, b) => {
    let av: string | number = a[sort.key as keyof Trade] as string | number ?? '';
    let bv: string | number = b[sort.key as keyof Trade] as string | number ?? '';
    if (typeof av === 'string') return sort.dir === 'asc' ? av.localeCompare(bv as string) : (bv as string).localeCompare(av);
    return sort.dir === 'asc' ? av - (bv as number) : (bv as number) - av;
  });

  if (!sorted.length) {
    return (
      <div className="text-center py-20 text-gray-400 dark:text-gray-500">
        <p className="text-lg font-medium">No trades found</p>
        <p className="text-sm mt-1">Upload a CSV or adjust your filters</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-800/50">
          <tr>
            <SortHeader label="Account" sortKey="account" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Symbol" sortKey="symbol" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Strategy" sortKey="strategy" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Status" sortKey="status" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Strike(s)</th>
            <SortHeader label="Open" sortKey="openDate" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Exp" sortKey="expirationDate" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Days" sortKey="daysInTrade" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Premium" sortKey="premiumCollected" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="P&L" sortKey="realizedPnl" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Cap/Mo" sortKey="capRateByMonth" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <SortHeader label="Ann. ROR" sortKey="annualizedRor" currentSort={sort.key} dir={sort.dir} onSort={handleSort} />
            <th className="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {sorted.map((trade) => (
            <>
              <tr
                key={trade.id}
                className={clsx(
                  'hover:bg-gray-50 dark:hover:bg-gray-800/30 cursor-pointer transition-colors',
                  expandedId === trade.id && 'bg-blue-50/50 dark:bg-blue-950/10'
                )}
                onClick={() => setExpandedId(expandedId === trade.id ? null : trade.id)}
              >
                <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400 max-w-[140px] truncate" title={trade.account}>{trade.account || '—'}</td>
                <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">{trade.symbol}</td>
                <td className="px-4 py-3">
                  <Badge variant={strategyColor(trade.strategy) as any}>
                    {strategyLabel(trade.strategy)}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={statusColor(trade.status) as any}>
                    {trade.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                  <StrikeDisplay trade={trade} />
                </td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">{formatDate(trade.openDate)}</td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">{formatDate(trade.expirationDate)}</td>
                <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{trade.daysInTrade ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(trade.premiumCollected * 100 * trade.contracts)}
                </td>
                <td className="px-4 py-3 font-mono font-semibold">
                  {trade.realizedPnl !== undefined ? (
                    <span className={trade.realizedPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      {formatCurrency(trade.realizedPnl)}
                    </span>
                  ) : <span className="text-gray-400">open</span>}
                </td>
                <td className="px-4 py-3 font-mono">
                  {trade.capRateByMonth !== undefined ? (
                    <span className={trade.capRateByMonth >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      {formatPercent(trade.capRateByMonth)}
                    </span>
                  ) : '—'}
                </td>
                <td className="px-4 py-3 font-mono">
                  {trade.annualizedRor !== undefined ? (
                    <span className={trade.annualizedRor >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      {formatPercent(trade.annualizedRor)}
                    </span>
                  ) : '—'}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); dispatch({ type: 'DELETE_TRADE', id: trade.id }); }}
                    className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="Delete trade"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
              {/* Expanded detail row */}
              {expandedId === trade.id && (
                <tr key={trade.id + '-detail'} className="bg-blue-50/30 dark:bg-blue-950/10">
                  <td colSpan={13} className="px-6 py-4">
                    <TradeDetail trade={trade} />
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TradeDetail({ trade }: { trade: Trade }) {
  const fields: { label: string; value: string }[] = [
    { label: 'Account', value: trade.account || '—' },
    { label: 'Contracts', value: String(trade.contracts) },
    { label: 'Premium/share', value: formatCurrency(trade.premiumCollected) },
    { label: 'Total premium', value: formatCurrency(trade.premiumCollected * 100 * trade.contracts) },
    { label: 'Debit to close', value: trade.premiumPaid ? formatCurrency(trade.premiumPaid * 100 * trade.contracts) : '—' },
    { label: 'Commissions', value: formatCurrency(trade.commissions) },
    { label: 'Underlying @ open', value: trade.underlyingPriceOpen ? formatCurrency(trade.underlyingPriceOpen) : '—' },
    { label: 'Underlying @ close', value: trade.underlyingPriceClose ? formatCurrency(trade.underlyingPriceClose) : '—' },
    { label: '% of max profit', value: trade.percentOfMaxProfit !== undefined ? formatPercent(trade.percentOfMaxProfit) : '—' },
    { label: 'Ann. ROR', value: trade.annualizedRor !== undefined ? formatPercent(trade.annualizedRor) : '—' },
    ...(trade.capRate !== undefined ? [{ label: 'Cap Rate', value: formatPercent(trade.capRate) }] : []),
    ...(trade.capRateByMonth !== undefined ? [{ label: 'Cap Rate/Mo', value: formatPercent(trade.capRateByMonth) }] : []),
    ...(trade.breakEvenPrice !== undefined ? [{ label: 'Break Even', value: formatCurrency(trade.breakEvenPrice) }] : []),
    ...(trade.dteAtOpen !== undefined ? [{ label: 'DTE at Open', value: String(trade.dteAtOpen) }] : []),
    ...(trade.strategy === 'covered_call' ? [
      { label: 'Call strike', value: String(trade.callStrike) },
      { label: 'Cost basis', value: formatCurrency(trade.stockCostBasis) },
      { label: 'Shares', value: String(trade.sharesOwned) },
    ] : []),
    ...(trade.strategy === 'cash_secured_put' ? [
      { label: 'Put strike', value: String(trade.putStrike) },
      { label: 'Cash secured', value: formatCurrency(trade.cashSecured) },
    ] : []),
    ...(trade.strategy === 'credit_spread' ? [
      { label: 'Direction', value: trade.direction === 'put' ? 'Bull Put' : 'Bear Call' },
      { label: 'Short strike', value: String(trade.shortStrike) },
      { label: 'Long strike', value: String(trade.longStrike) },
      { label: 'Width', value: `$${trade.spreadWidth}` },
      { label: 'Max profit', value: formatCurrency(trade.maxProfit) },
      { label: 'Max loss', value: formatCurrency(trade.maxLoss) },
      { label: 'Breakeven', value: String(trade.breakeven) },
    ] : []),
    ...(trade.strategy === 'iron_condor' ? [
      { label: 'Put spread', value: `${trade.longPutStrike}/${trade.shortPutStrike}` },
      { label: 'Call spread', value: `${trade.shortCallStrike}/${trade.longCallStrike}` },
      { label: 'Net credit', value: formatCurrency(trade.netCredit) },
      { label: 'Max profit', value: formatCurrency(trade.maxProfit) },
      { label: 'Max loss', value: formatCurrency(trade.maxLoss) },
      { label: 'Lower BE', value: String(trade.lowerBreakeven.toFixed(2)) },
      { label: 'Upper BE', value: String(trade.upperBreakeven.toFixed(2)) },
    ] : []),
    ...(trade.notes ? [{ label: 'Notes', value: trade.notes }] : []),
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-6 gap-y-2">
      {fields.map(({ label, value }) => (
        <div key={label}>
          <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{value}</p>
        </div>
      ))}
    </div>
  );
}
