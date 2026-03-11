import Papa from 'papaparse';
import { Trade, CsvRow, StrategyType, TradeStatus } from '@/types/trades';
import { computeDerivedFields } from './calculations';

// Helper: generate id without uuid dep
function genId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function parseNum(val: string | undefined): number {
  if (!val || val.trim() === '' || val.trim() === '-') return 0;
  return parseFloat(val.replace(/[$,%]/g, '').trim()) || 0;
}

function parseDate(val: string | undefined): string {
  if (!val) return new Date().toISOString().slice(0, 10);
  // Handle MM/DD/YYYY
  const parts = val.trim().split('/');
  if (parts.length === 3) {
    const [m, d, y] = parts;
    return `${y.length === 2 ? '20' + y : y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return val.trim();
}

function parseStatus(val: string | undefined): TradeStatus {
  const v = (val ?? '').toLowerCase().trim();
  if (v.includes('assign')) return 'assigned';
  if (v.includes('expir')) return 'expired';
  if (v.includes('close') || v.includes('closed')) return 'closed';
  return 'open';
}

function detectStrategy(row: CsvRow): StrategyType {
  const strat = (row['Strategy'] ?? row['strategy'] ?? row['Type'] ?? row['type'] ?? '').toLowerCase();
  if (strat.includes('iron') || strat.includes('condor')) return 'iron_condor';
  if (strat.includes('credit') || strat.includes('spread')) return 'credit_spread';
  if (strat.includes('covered') || strat.includes('cc')) return 'covered_call';
  if (strat.includes('put') || strat.includes('csp')) return 'cash_secured_put';
  // Fallback: check for iron condor columns
  if (row['Short Put Strike'] || row['Long Put Strike']) return 'iron_condor';
  if (row['Short Strike'] && row['Long Strike']) return 'credit_spread';
  if (row['Put Strike']) return 'cash_secured_put';
  return 'covered_call';
}

function get(row: CsvRow, ...keys: string[]): string {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== '') return row[k];
  }
  return '';
}

function rowToTrade(row: CsvRow): Trade | null {
  try {
    const strategy = detectStrategy(row);
    const symbol = get(row, 'Symbol', 'symbol', 'Ticker', 'ticker', 'Underlying').toUpperCase();
    if (!symbol) return null;

    const base = {
      id: genId(),
      strategy,
      symbol,
      status: parseStatus(get(row, 'Status', 'status', 'Trade Status')),
      openDate: parseDate(get(row, 'Open Date', 'open_date', 'Date Opened', 'Entry Date', 'Open')),
      closeDate: parseDate(get(row, 'Close Date', 'close_date', 'Date Closed', 'Exit Date', 'Close')) || undefined,
      expirationDate: parseDate(get(row, 'Expiration', 'expiration', 'Exp Date', 'Expiry', 'Exp')),
      contracts: Math.max(1, parseNum(get(row, 'Contracts', 'contracts', 'Qty', 'Quantity'))),
      premiumCollected: parseNum(get(row, 'Premium', 'premium', 'Credit', 'credit', 'Net Credit', 'Premium Collected', 'Net Premium')),
      premiumPaid: parseNum(get(row, 'Debit to Close', 'debit_to_close', 'Close Price', 'Close Premium', 'Exit Price')) || undefined,
      commissions: parseNum(get(row, 'Commissions', 'commissions', 'Fees', 'Commission')),
      underlyingPriceOpen: parseNum(get(row, 'Stock Price Open', 'Underlying Price Open', 'Stock Price', 'Spot Price Open', 'Price at Open')),
      underlyingPriceClose: parseNum(get(row, 'Stock Price Close', 'Underlying Price Close', 'Spot Price Close', 'Price at Close')) || undefined,
      notes: get(row, 'Notes', 'notes', 'Comments', 'Note'),
    };

    let trade: Trade;

    switch (strategy) {
      case 'covered_call':
        trade = {
          ...base,
          strategy: 'covered_call',
          callStrike: parseNum(get(row, 'Strike', 'Call Strike', 'call_strike', 'Short Strike')),
          sharesOwned: parseNum(get(row, 'Shares', 'Shares Owned', 'shares_owned')) || base.contracts * 100,
          stockCostBasis: parseNum(get(row, 'Cost Basis', 'cost_basis', 'Avg Cost', 'Stock Cost Basis')),
          assignmentRisk: get(row, 'Assignment Risk', 'assignment_risk').toLowerCase() === 'yes',
        };
        break;

      case 'cash_secured_put':
        trade = {
          ...base,
          strategy: 'cash_secured_put',
          putStrike: parseNum(get(row, 'Strike', 'Put Strike', 'put_strike', 'Short Strike')),
          cashSecured: parseNum(get(row, 'Cash Secured', 'cash_secured', 'Capital')) ||
            parseNum(get(row, 'Strike', 'Put Strike', 'put_strike', 'Short Strike')) * 100 * base.contracts,
          assignmentRisk: get(row, 'Assignment Risk', 'assignment_risk').toLowerCase() === 'yes',
        };
        break;

      case 'credit_spread': {
        const shortStrike = parseNum(get(row, 'Short Strike', 'short_strike'));
        const longStrike = parseNum(get(row, 'Long Strike', 'long_strike'));
        const spreadWidth = Math.abs(shortStrike - longStrike);
        const netCredit = base.premiumCollected;
        const maxProfit = netCredit * 100 * base.contracts;
        const maxLoss = (spreadWidth - netCredit) * 100 * base.contracts;
        const direction = (get(row, 'Direction', 'direction', 'Spread Type').toLowerCase().includes('call')) ? 'call' as const : 'put' as const;
        trade = {
          ...base,
          strategy: 'credit_spread',
          direction,
          shortStrike,
          longStrike,
          spreadWidth,
          maxProfit,
          maxLoss,
          breakeven: direction === 'put' ? shortStrike - netCredit : shortStrike + netCredit,
          capitalAtRisk: maxLoss,
        };
        break;
      }

      case 'iron_condor': {
        const shortPut = parseNum(get(row, 'Short Put Strike', 'short_put', 'Short Put'));
        const longPut = parseNum(get(row, 'Long Put Strike', 'long_put', 'Long Put'));
        const shortCall = parseNum(get(row, 'Short Call Strike', 'short_call', 'Short Call'));
        const longCall = parseNum(get(row, 'Long Call Strike', 'long_call', 'Long Call'));
        const putWidth = Math.abs(shortPut - longPut);
        const callWidth = Math.abs(shortCall - longCall);
        const netCredit = base.premiumCollected;
        const maxProfit = netCredit * 100 * base.contracts;
        const maxLoss = (Math.max(putWidth, callWidth) - netCredit) * 100 * base.contracts;
        trade = {
          ...base,
          strategy: 'iron_condor',
          shortPutStrike: shortPut,
          longPutStrike: longPut,
          shortCallStrike: shortCall,
          longCallStrike: longCall,
          putSpreadWidth: putWidth,
          callSpreadWidth: callWidth,
          netCredit,
          maxProfit,
          maxLoss,
          lowerBreakeven: shortPut - netCredit,
          upperBreakeven: shortCall + netCredit,
          capitalAtRisk: maxLoss,
        };
        break;
      }
    }

    return computeDerivedFields(trade);
  } catch {
    return null;
  }
}

export interface ParseResult {
  trades: Trade[];
  errors: string[];
  total: number;
  imported: number;
}

export function parseCsv(content: string): ParseResult {
  // Trim header whitespace manually before parsing
  const trimmed = content.replace(/^[^\n]*/, (line) =>
    line.split(',').map((h) => h.trim()).join(',')
  );

  const result = Papa.parse<CsvRow>(trimmed, {
    header: true,
    skipEmptyLines: true,
  });

  const trades: Trade[] = [];
  const errors: string[] = [];

  for (let i = 0; i < (result.data as CsvRow[]).length; i++) {
    const row = (result.data as CsvRow[])[i];
    const trade = rowToTrade(row);
    if (trade) {
      trades.push(trade);
    } else {
      errors.push(`Row ${i + 2}: Could not parse trade (missing symbol or invalid data)`);
    }
  }

  if ((result.errors as Papa.ParseError[]).length > 0) {
    errors.push(...(result.errors as Papa.ParseError[]).map((e: Papa.ParseError) => `CSV parse error: ${e.message}`));
  }

  return {
    trades,
    errors,
    total: (result.data as CsvRow[]).length,
    imported: trades.length,
  };
}

// Generate a sample CSV for each strategy
export function generateSampleCsv(strategy: StrategyType): string {
  const headers: Record<StrategyType, string[]> = {
    covered_call: ['Symbol', 'Strategy', 'Status', 'Open Date', 'Close Date', 'Expiration', 'Contracts', 'Call Strike', 'Premium', 'Debit to Close', 'Stock Price Open', 'Stock Price Close', 'Cost Basis', 'Shares', 'Commissions', 'Notes'],
    cash_secured_put: ['Symbol', 'Strategy', 'Status', 'Open Date', 'Close Date', 'Expiration', 'Contracts', 'Put Strike', 'Premium', 'Debit to Close', 'Stock Price Open', 'Stock Price Close', 'Cash Secured', 'Commissions', 'Notes'],
    credit_spread: ['Symbol', 'Strategy', 'Status', 'Open Date', 'Close Date', 'Expiration', 'Contracts', 'Direction', 'Short Strike', 'Long Strike', 'Net Credit', 'Debit to Close', 'Stock Price Open', 'Stock Price Close', 'Commissions', 'Notes'],
    iron_condor: ['Symbol', 'Strategy', 'Status', 'Open Date', 'Close Date', 'Expiration', 'Contracts', 'Short Put Strike', 'Long Put Strike', 'Short Call Strike', 'Long Call Strike', 'Net Credit', 'Debit to Close', 'Stock Price Open', 'Stock Price Close', 'Commissions', 'Notes'],
  };

  const samples: Record<StrategyType, string[][]> = {
    covered_call: [
      ['AAPL', 'covered_call', 'closed', '01/05/2025', '01/17/2025', '01/17/2025', '1', '185', '1.50', '0.10', '182.00', '181.00', '175.00', '100', '1.30', 'Monthly income'],
      ['SPY', 'covered_call', 'open', '02/01/2025', '', '02/21/2025', '2', '500', '2.00', '', '496.00', '', '480.00', '200', '2.60', ''],
    ],
    cash_secured_put: [
      ['TSLA', 'cash_secured_put', 'closed', '01/10/2025', '01/31/2025', '01/31/2025', '1', '200', '3.50', '0.05', '210.00', '215.00', '20000', '1.30', 'Wheel strategy'],
      ['NVDA', 'cash_secured_put', 'open', '02/03/2025', '', '02/21/2025', '1', '120', '2.00', '', '128.00', '', '12000', '1.30', ''],
    ],
    credit_spread: [
      ['SPY', 'credit_spread', 'closed', '01/06/2025', '01/17/2025', '01/17/2025', '5', 'put', '470', '465', '1.20', '0.10', '475.00', '476.00', '3.25', 'Bull put spread'],
      ['QQQ', 'credit_spread', 'open', '02/03/2025', '', '02/21/2025', '3', 'call', '440', '445', '0.90', '', '435.00', '', '1.95', ''],
    ],
    iron_condor: [
      ['SPX', 'iron_condor', 'closed', '01/02/2025', '01/17/2025', '01/17/2025', '1', '4700', '4690', '4800', '4810', '3.50', '0.50', '4755.00', '4750.00', '5.20', 'Weekly IC'],
      ['RUT', 'iron_condor', 'open', '02/03/2025', '', '02/21/2025', '1', '2050', '2040', '2150', '2160', '4.00', '', '2100.00', '', '5.20', ''],
    ],
  };

  const rows = [headers[strategy].join(','), ...samples[strategy].map((r) => r.join(','))];
  return rows.join('\n');
}
