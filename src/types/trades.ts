export type StrategyType =
  | 'covered_call'
  | 'cash_secured_put'
  | 'credit_spread'
  | 'iron_condor';

export type TradeStatus = 'open' | 'closed' | 'expired' | 'assigned';

export type SpreadDirection = 'call' | 'put';

// Base fields shared by all strategies
export interface BaseTrade {
  id: string;
  strategy: StrategyType;
  status: TradeStatus;
  symbol: string;
  underlyingPriceOpen: number;
  underlyingPriceClose?: number;
  openDate: string;       // ISO date string
  closeDate?: string;
  expirationDate: string;
  contracts: number;
  premiumCollected: number;   // per-share credit received (positive = credit)
  premiumPaid?: number;        // total debit to close
  commissions: number;
  notes?: string;
  // Computed fields (derived)
  daysInTrade?: number;
  daysToExpiration?: number;
  realizedPnl?: number;
  returnOnCapital?: number;
  percentOfMaxProfit?: number;
  isWinner?: boolean;
}

// Covered Call
export interface CoveredCall extends BaseTrade {
  strategy: 'covered_call';
  callStrike: number;
  sharesOwned: number;         // typically contracts * 100
  stockCostBasis: number;      // avg cost per share of owned stock
  assignmentRisk: boolean;
}

// Cash-Secured Put
export interface CashSecuredPut extends BaseTrade {
  strategy: 'cash_secured_put';
  putStrike: number;
  cashSecured: number;         // capital set aside (strike * 100 * contracts)
  assignmentRisk: boolean;
}

// Credit Spread (Bull Put or Bear Call)
export interface CreditSpread extends BaseTrade {
  strategy: 'credit_spread';
  direction: SpreadDirection;  // 'put' = bull put, 'call' = bear call
  shortStrike: number;
  longStrike: number;
  spreadWidth: number;         // |shortStrike - longStrike|
  maxProfit: number;           // net credit * 100 * contracts
  maxLoss: number;             // (spreadWidth - netCredit) * 100 * contracts
  breakeven: number;
  capitalAtRisk: number;       // = maxLoss
}

// Iron Condor
export interface IronCondor extends BaseTrade {
  strategy: 'iron_condor';
  // Put spread (lower)
  shortPutStrike: number;
  longPutStrike: number;
  // Call spread (upper)
  shortCallStrike: number;
  longCallStrike: number;
  putSpreadWidth: number;
  callSpreadWidth: number;
  netCredit: number;           // total credit per share
  maxProfit: number;
  maxLoss: number;
  lowerBreakeven: number;
  upperBreakeven: number;
  capitalAtRisk: number;
}

export type Trade = CoveredCall | CashSecuredPut | CreditSpread | IronCondor;

// Dashboard / summary metrics
export interface StrategyMetrics {
  strategy: StrategyType;
  totalTrades: number;
  openTrades: number;
  closedTrades: number;
  winCount: number;
  lossCount: number;
  winRate: number;             // 0–1
  totalPremiumCollected: number;
  totalRealizedPnl: number;
  avgReturnOnCapital: number;
  avgDaysInTrade: number;
  avgPctMaxProfit: number;
  largestWin: number;
  largestLoss: number;
}

export interface PortfolioMetrics {
  totalTrades: number;
  openTrades: number;
  closedTrades: number;
  winRate: number;
  totalPremiumCollected: number;
  totalRealizedPnl: number;
  totalCommissions: number;
  netPnl: number;              // realizedPnl - commissions
  avgReturnOnCapital: number;
  byStrategy: StrategyMetrics[];
  monthlyPnl: MonthlyPnl[];
}

export interface MonthlyPnl {
  month: string;               // "YYYY-MM"
  pnl: number;
  trades: number;
  winRate: number;
}

// CSV import row shape (flexible — maps to Trade after parsing)
export interface CsvRow {
  [key: string]: string;
}
