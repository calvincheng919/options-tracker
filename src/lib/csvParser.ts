import Papa from 'papaparse';
import { Trade, CsvRow, StrategyType, TradeStatus } from '@/types/trades';
import { computeDerivedFields } from './calculations';

function genId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function parseNum(val: string | undefined): number {
  if (!val || val.trim() === '' || val.trim() === '-' || val.trim() === '--------') return 0;
  return parseFloat(val.replace(/[$,%]/g, '').trim()) || 0;
}

function parseDate(val: string | undefined): string {
  if (!val || val.trim() === '') return '';
  const v = val.trim();
  const parts = v.split('/');
  if (parts.length === 3) {
    const [m, d, y] = parts;
    const year = y.length === 2 ? '20' + y : y;
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return v;
}

function parseStatus(val: string | undefined): TradeStatus {
  const v = (val ?? '').toLowerCase().trim();
  if (v.includes('assign')) return 'assigned';
  if (v.includes('expir')) return 'expired';
  if (v.includes('close') || v.includes('closed')) return 'closed';
  return 'open';
}

function get(row: CsvRow, ...keys: string[]): string {
  for (const k of keys) {
    const val = row[k];
    if (val !== undefined && val.trim() !== '') return val.trim();
  }
  return '';
}

function detectStrategy(row: CsvRow): StrategyType {
  const strat = get(row, 'Strategy', 'strategy').toLowerCase();
  if (strat.includes('iron') || strat.includes('condor')) return 'iron_condor';
  if (strat.includes('bull put') || strat.includes('bear call') || strat.includes('credit') || strat.includes('spread')) return 'credit_spread';
  if (strat.includes('covered') || strat.includes('cc')) return 'covered_call';

  const callOrPut = get(row, 'Call or Put', 'call_or_put', 'Type').toLowerCase();
  if (callOrPut === 'call') return 'covered_call';
  if (callOrPut === 'put') return 'cash_secured_put';

  if (strat.includes('put') || strat.includes('csp')) return 'cash_secured_put';
  if (row['Short Put Strike'] || row['Long Put Strike']) return 'iron_condor';
  if (row['Short Strike'] && row['Long Strike']) return 'credit_spread';
  if (row['Put Strike']) return 'cash_secured_put';
  return 'covered_call';
}

function rowToTrade(row: CsvRow): Trade | null {
  try {
    const strategy = detectStrategy(row);

    const symbol = get(row,
      'Stock Symbol', 'Symbol', 'symbol', 'Ticker', 'ticker', 'Underlying'
    ).toUpperCase().replace(/\s+/g, '');
    if (!symbol) return null;

    const account = get(row, 'Account', 'account', 'Brokerage', 'brokerage');

    const openDate = parseDate(get(row, 'Open Date', 'open_date', 'Trade date', 'Date Opened', 'Entry Date', 'Open'));
    const expirationDate = parseDate(get(row, 'Exp Date', 'Expiration', 'expiration', 'Exp Date', 'Expiry', 'Exp'));
    const closeDate = parseDate(get(row, 'Close Date', 'close_date', 'Date Closed', 'Exit Date', 'Close')) || undefined;
    if (!openDate || !expirationDate) return null;

    const contracts = Math.max(1, parseNum(get(row, 'C', 'Contracts', 'contracts', 'Qty', 'Quantity')));

    // Premium — handle spreadsheet "Premiu m" typo (gets split at space by papaparse into separate key)
    const premiumCollected = parseNum(get(row,
      'Premiu m', 'Premium', 'premium', 'Credit received', 'Credit Received',
      'Net Credit', 'Premium Collected', 'Net Premium', 'Credit', 'credit'
    ));

    const exitPrice = parseNum(get(row, 'Exit Price', 'exit_price')) || undefined;
    const debitToCloseRaw = parseNum(get(row, 'Debit to Close', 'debit_to_close', 'Close Price', 'Close Premium'));
    // exitPrice is per-share; premiumPaid is total dollars
    const premiumPaid = exitPrice
      ? exitPrice * 100 * contracts
      : (debitToCloseRaw || undefined);

    const commissions = parseNum(get(row, 'Fees', 'Commissions', 'commissions', 'Commission', 'fees'));
    const underlyingPriceOpen = parseNum(get(row,
      'Current Stock Price', 'Stock Price Open', 'Underlying Price Open',
      'Stock Price', 'Spot Price Open', 'Price at Open'
    ));
    const status = parseStatus(get(row, 'Status', 'status', 'Trade Status'));
    const dteAtOpenRaw = parseNum(get(row, 'Open DTE', 'DTE', 'dte'));
    const dteAtOpen = dteAtOpenRaw > 0 ? dteAtOpenRaw : undefined;
    const breakEvenPrice = parseNum(get(row, 'Break Even Price', 'Break Even', 'breakeven', 'Breakeven')) || undefined;

    const base = {
      id: genId(),
      strategy,
      account,
      symbol,
      status,
      openDate,
      closeDate,
      expirationDate,
      contracts,
      premiumCollected,
      exitPrice,
      premiumPaid,
      commissions,
      dteAtOpen,
      breakEvenPrice,
      underlyingPriceOpen,
      underlyingPriceClose: undefined,
      notes: get(row, 'Notes', 'notes', 'Comments', 'Note'),
    };

    let trade: Trade;

    switch (strategy) {
      case 'covered_call': {
        const callStrike = parseNum(get(row, 'Strike Price', 'Strike', 'Call Strike', 'call_strike', 'Short Strike', 'Short leg'));
        const capRate = callStrike > 0 ? premiumCollected / callStrike : undefined;
        trade = {
          ...base,
          strategy: 'covered_call',
          callStrike,
          sharesOwned: parseNum(get(row, 'Shares', 'Shares Owned', 'shares_owned')) || contracts * 100,
          stockCostBasis: parseNum(get(row, 'Cost Basis', 'cost_basis', 'Avg Cost', 'Stock Cost Basis')),
          assignmentRisk: get(row, 'Assignment Risk', 'assignment_risk').toLowerCase() === 'yes',
          capRate,
        };
        break;
      }

      case 'cash_secured_put': {
        const putStrike = parseNum(get(row, 'Strike Price', 'Strike', 'Put Strike', 'put_strike', 'Short Strike', 'Short leg'));
        const cashSecuredRaw = parseNum(get(row, '(Put) Cash Reserve', 'Cash Reserve', 'Cash Secured', 'cash_secured', 'Capital'));
        const cashSecured = cashSecuredRaw || putStrike * 100 * contracts;
        const capRate = putStrike > 0 ? premiumCollected / putStrike : undefined;
        trade = {
          ...base,
          strategy: 'cash_secured_put',
          putStrike,
          cashSecured,
          assignmentRisk: get(row, 'Assignment Risk', 'assignment_risk').toLowerCase() === 'yes',
          capRate,
        };
        break;
      }

      case 'credit_spread': {
        const shortStrike = parseNum(get(row, 'Short leg', 'Short Strike', 'short_strike'));
        const longStrike  = parseNum(get(row, 'Long leg',  'Long Strike',  'long_strike'));
        const spreadWidth = parseNum(get(row, 'Spread', 'spread_width')) || Math.abs(shortStrike - longStrike);
        const netCredit = premiumCollected;
        const maxProfitRaw = parseNum(get(row, 'Max Profit', 'max_profit'));
        const maxLossRaw   = parseNum(get(row, 'Max Loss',   'max_loss'));
        const maxProfit = maxProfitRaw || netCredit * 100 * contracts;
        const maxLoss   = maxLossRaw   || (spreadWidth - netCredit) * 100 * contracts;
        const direction = get(row, 'Direction', 'direction', 'Strategy').toLowerCase().includes('call') ? 'call' as const : 'put' as const;
        trade = {
          ...base,
          strategy: 'credit_spread',
          direction,
          shortStrike,
          longStrike,
          spreadWidth,
          maxProfit,
          maxLoss,
          breakeven: breakEvenPrice ?? (direction === 'put' ? shortStrike - netCredit : shortStrike + netCredit),
          capitalAtRisk: maxLoss,
        };
        break;
      }

      case 'iron_condor': {
        const longLegRaw  = get(row, 'Long leg',  'long_leg');
        const shortLegRaw = get(row, 'Short leg', 'short_leg');

        let longPut = 0, shortPut = 0, shortCall = 0, longCall = 0;
        if (longLegRaw.includes('/') && shortLegRaw.includes('/')) {
          // "120/150" format used in spreadsheet for iron condors
          const [lp, lc] = longLegRaw.split('/').map(Number);
          const [sp, sc] = shortLegRaw.split('/').map(Number);
          longPut = lp; longCall = lc; shortPut = sp; shortCall = sc;
        } else {
          longPut   = parseNum(get(row, 'Long Put Strike',  'long_put'));
          shortPut  = parseNum(get(row, 'Short Put Strike', 'short_put'));
          shortCall = parseNum(get(row, 'Short Call Strike','short_call'));
          longCall  = parseNum(get(row, 'Long Call Strike', 'long_call'));
        }

        const putWidth  = Math.abs(shortPut  - longPut);
        const callWidth = Math.abs(longCall  - shortCall);
        const netCredit = premiumCollected;
        const maxProfitRaw = parseNum(get(row, 'Max Profit', 'max_profit'));
        const maxLossRaw   = parseNum(get(row, 'Max Loss',   'max_loss'));
        const maxProfit = maxProfitRaw || netCredit * 100 * contracts;
        const maxLoss   = maxLossRaw   || (Math.max(putWidth, callWidth) - netCredit) * 100 * contracts;

        trade = {
          ...base,
          strategy: 'iron_condor',
          shortPutStrike:  shortPut,
          longPutStrike:   longPut,
          shortCallStrike: shortCall,
          longCallStrike:  longCall,
          putSpreadWidth:  putWidth,
          callSpreadWidth: callWidth,
          netCredit,
          maxProfit,
          maxLoss,
          lowerBreakeven: shortPut  - netCredit,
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
  // Normalize headers: trim whitespace, preserve "Premiu m" as-is (it's a typo in the source)
  const normalized = content.replace(/^[^\n\r]*/, (line) =>
    line.split(',').map((h) => h.trim()).join(',')
  );

  const result = Papa.parse<CsvRow>(normalized, {
    header: true,
    skipEmptyLines: true,
  });

  const trades: Trade[] = [];
  const errors: string[] = [];

  for (let i = 0; i < (result.data as CsvRow[]).length; i++) {
    const row = (result.data as CsvRow[])[i];
    // Skip criteria/header rows embedded in the spreadsheet
    const firstVal = Object.values(row)[0]?.trim() ?? '';
    if (firstVal === 'Strategy' || firstVal === 'Criteria 1' || firstVal === '') continue;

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

// Sample CSVs now match the spreadsheet's exact column format
export function generateSampleCsv(strategy: StrategyType): string {
  const headers: Record<StrategyType, string[]> = {
    covered_call: [
      'Account','Stock Symbol','Open Date','Exp Date','Call or Put','B/S','DTE',
      'Current Stock Price','Break Even Price','Strike Price','Premiu m','C',
      'Cap Rate %','Fees','Exit Price','Close Date','Profit/Loss','Days Held',
      'Annualized ROR for Options','Status'
    ],
    cash_secured_put: [
      'Account','Stock Symbol','Open Date','Exp Date','Call or Put','B/S','DTE',
      'Current Stock Price','Break Even Price','Strike Price','Premiu m','C',
      'Cap Rate %','(Put) Cash Reserve','Fees','Exit Price','Close Date',
      'Profit/Loss','Days Held','Annualized ROR for Options','Status'
    ],
    credit_spread: [
      'Account','Trade date','Symbol','Strategy','Type','Expiration','Open DTE','DTE',
      'Long leg','Short leg','Spread','Contracts','Credit received','Max Loss','Max Profit','Status'
    ],
    iron_condor: [
      'Account','Trade date','Symbol','Strategy','Type','Expiration','Open DTE','DTE',
      'Long leg','Short leg','Spread','Contracts','Credit received','Max Loss','Max Profit','Status'
    ],
  };

  const samples: Record<StrategyType, string[][]> = {
    covered_call: [
      ['Chase IRA Calvin','AAPL','1/5/25','1/17/25','Call','S','12','182.00','183.50','185','1.50','1','0.81%','1.30','0.10','1/17/25','140.00','12','42.60%','Closed'],
      ['Schwab IRA Sandee','SPY','2/1/25','2/21/25','Call','S','20','496.00','498.00','500','2.00','2','0.40%','','','','','','','Open'],
    ],
    cash_secured_put: [
      ['Chase IRA Calvin','TSLA','1/10/25','1/31/25','Put','S','21','210.00','196.50','200','3.50','1','1.75%','20000','1.30','0.05','1/31/25','344.70','21','59.97%','Closed'],
      ['Schwab Roth IRA Calvin','NVDA','2/3/25','2/21/25','Put','S','18','128.00','118.00','120','2.00','1','1.67%','12000','1.30','','','','','Open'],
    ],
    credit_spread: [
      ['Schwab Brokerage Sandee','1/13/25','SPY','Bull Put','New','2/28/25','46','0','562','568','6','1','1.53','447.00','153.00','Open'],
      ['Schwab Roth IRA Calvin','1/28/25','QQQ','Bull Put','New','3/21/25','52','0','490','500','10','1','1.85','815.00','185.00','Open'],
    ],
    iron_condor: [
      ['Schwab Brokerage Sandee','1/16/25','NVDA','Iron Condor','New','2/28/25','43','0','120/150','125/145','5','1','2.82','218.00','282.00','Open'],
      ['Schwab Roth IRA Calvin','2/3/25','SPX','Iron Condor','New','3/21/25','46','0','4690/4810','4700/4800','10','1','3.50','650.00','350.00','Open'],
    ],
  };

  const rows = [headers[strategy].join(','), ...samples[strategy].map((r) => r.join(','))];
  return rows.join('\n');
}
