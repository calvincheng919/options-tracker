'use client';

import { StrategyMetrics } from '@/types/trades';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { strategyLabel, formatCurrency } from '@/lib/format';

interface Props {
  byStrategy: StrategyMetrics[];
}

const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#a855f7'];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow p-3 text-sm">
      <p className="font-semibold text-gray-900 dark:text-white">{d.name}</p>
      <p className="text-gray-500">Premium: {formatCurrency(d.value)}</p>
      <p className="text-gray-500">Trades: {d.payload.totalTrades}</p>
    </div>
  );
}

export function PnlDonut({ byStrategy }: Props) {
  const data = byStrategy
    .filter((s) => s.totalPremiumCollected > 0)
    .map((s, i) => ({
      ...s,
      name: strategyLabel(s.strategy),
      value: s.totalPremiumCollected,
      color: COLORS[i % COLORS.length],
    }));

  if (!data.length) return null;

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            formatter={(value) => <span className="text-xs text-gray-600 dark:text-gray-400">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
