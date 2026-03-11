import clsx from 'clsx';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  trend?: 'up' | 'down' | 'neutral';
  highlight?: boolean;
}

export function StatCard({ label, value, sub, trend, highlight }: StatCardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl border p-5 flex flex-col gap-1',
        highlight
          ? 'bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800'
          : 'bg-white border-gray-200 dark:bg-gray-900 dark:border-gray-800'
      )}
    >
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{label}</p>
      <p
        className={clsx(
          'text-2xl font-bold tabular-nums',
          trend === 'up' && 'text-emerald-600 dark:text-emerald-400',
          trend === 'down' && 'text-red-600 dark:text-red-400',
          (!trend || trend === 'neutral') && 'text-gray-900 dark:text-white'
        )}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-gray-500 dark:text-gray-400">{sub}</p>}
    </div>
  );
}
