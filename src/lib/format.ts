export function formatCurrency(value: number, decimals = 2): string {
  const formatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y}`;
}

export function strategyLabel(strategy: string): string {
  const map: Record<string, string> = {
    covered_call: 'Covered Call',
    cash_secured_put: 'Cash-Secured Put',
    credit_spread: 'Credit Spread',
    iron_condor: 'Iron Condor',
  };
  return map[strategy] ?? strategy;
}

export function strategyColor(strategy: string): string {
  const map: Record<string, string> = {
    covered_call: 'info',
    cash_secured_put: 'warning',
    credit_spread: 'success',
    iron_condor: 'neutral',
  };
  return map[strategy] ?? 'default';
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    open: 'info',
    closed: 'neutral',
    expired: 'success',
    assigned: 'warning',
  };
  return map[status] ?? 'default';
}
