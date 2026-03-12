import { Trade, BaseTrade, CreditSpread, IronCondor, CashSecuredPut, CoveredCall, PortfolioMetrics, StrategyMetrics, MonthlyPnl, StrategyType, AccountMetrics } from '@/types/trades';
import { differenceInCalendarDays, parseISO, format } from 'date-fns';

export function computeDerivedFields(trade: Trade): Trade {
  const base = trade as BaseTrade;

  const openDate = parseISO(base.openDate);
  const today = new Date();
  const closeDate = base.closeDate ? parseISO(base.closeDate) : null;
  const expDate = parseISO(base.expirationDate);

  base.daysInTrade = closeDate
    ? differenceInCalendarDays(closeDate, openDate)
    : differenceInCalendarDays(today, openDate);

  base.daysToExpiration = differenceInCalendarDays(expDate, today);

  // P&L calculation per strategy
  const contracts = base.contracts;
  const multiplier = 100; // standard options multiplier

  if (base.status !== 'open') {
    switch (trade.strategy) {
      case 'covered_call': {
        const t = trade as CoveredCall;
        const creditReceived = t.premiumCollected * multiplier * contracts;
        const debitToClose = (t.premiumPaid ?? 0) * multiplier * contracts;
        t.realizedPnl = creditReceived - debitToClose - t.commissions;
        const capitalAtRisk = t.stockCostBasis * t.sharesOwned;
        t.returnOnCapital = capitalAtRisk > 0 ? t.realizedPnl / capitalAtRisk : 0;
        t.percentOfMaxProfit = creditReceived > 0 ? (creditReceived - debitToClose) / creditReceived : 0;
        break;
      }
      case 'cash_secured_put': {
        const t = trade as CashSecuredPut;
        const creditReceived = t.premiumCollected * multiplier * contracts;
        const debitToClose = (t.premiumPaid ?? 0) * multiplier * contracts;
        t.realizedPnl = creditReceived - debitToClose - t.commissions;
        t.returnOnCapital = t.cashSecured > 0 ? t.realizedPnl / t.cashSecured : 0;
        t.percentOfMaxProfit = creditReceived > 0 ? (creditReceived - debitToClose) / creditReceived : 0;
        break;
      }
      case 'credit_spread': {
        const t = trade as CreditSpread;
        const creditReceived = t.premiumCollected * multiplier * contracts;
        const debitToClose = (t.premiumPaid ?? 0) * multiplier * contracts;
        t.realizedPnl = creditReceived - debitToClose - t.commissions;
        t.returnOnCapital = t.capitalAtRisk > 0 ? t.realizedPnl / t.capitalAtRisk : 0;
        t.percentOfMaxProfit = t.maxProfit > 0 ? (creditReceived - debitToClose) / t.maxProfit : 0;
        break;
      }
      case 'iron_condor': {
        const t = trade as IronCondor;
        const creditReceived = t.premiumCollected * multiplier * contracts;
        const debitToClose = (t.premiumPaid ?? 0) * multiplier * contracts;
        t.realizedPnl = creditReceived - debitToClose - t.commissions;
        t.returnOnCapital = t.capitalAtRisk > 0 ? t.realizedPnl / t.capitalAtRisk : 0;
        t.percentOfMaxProfit = t.maxProfit > 0 ? (creditReceived - debitToClose) / t.maxProfit : 0;
        break;
      }
    }
    base.isWinner = (base.realizedPnl ?? 0) > 0;

    // Annualized ROR: (RoC / daysInTrade) * 365
    if (base.returnOnCapital !== undefined && base.daysInTrade && base.daysInTrade > 0) {
      base.annualizedRor = (base.returnOnCapital / base.daysInTrade) * 365;
    }
  }

  return trade;
}

export function computeStrategyMetrics(trades: Trade[], strategy: StrategyType): StrategyMetrics {
  const filtered = trades.filter((t) => t.strategy === strategy);
  const closed = filtered.filter((t) => t.status !== 'open');
  const winners = closed.filter((t) => t.isWinner);

  const totalPremium = filtered.reduce((s, t) => s + t.premiumCollected * 100 * t.contracts, 0);
  const totalPnl = closed.reduce((s, t) => s + (t.realizedPnl ?? 0), 0);
  const avgRoC = closed.length > 0
    ? closed.reduce((s, t) => s + (t.returnOnCapital ?? 0), 0) / closed.length
    : 0;
  const closedWithRor = closed.filter((t) => t.annualizedRor !== undefined);
  const avgAnnualizedRor = closedWithRor.length > 0
    ? closedWithRor.reduce((s, t) => s + (t.annualizedRor ?? 0), 0) / closedWithRor.length
    : 0;
  const avgDays = closed.length > 0
    ? closed.reduce((s, t) => s + (t.daysInTrade ?? 0), 0) / closed.length
    : 0;
  const avgPctMax = closed.length > 0
    ? closed.reduce((s, t) => s + (t.percentOfMaxProfit ?? 0), 0) / closed.length
    : 0;
  const pnls = closed.map((t) => t.realizedPnl ?? 0);
  const largestWin = pnls.length > 0 ? Math.max(...pnls) : 0;
  const largestLoss = pnls.length > 0 ? Math.min(...pnls) : 0;
  const withCapRate = filtered.filter((t) => t.capRate !== undefined);
  const avgCapRate = withCapRate.length > 0
    ? withCapRate.reduce((s, t) => s + (t.capRate ?? 0), 0) / withCapRate.length
    : 0;

  return {
    strategy,
    totalTrades: filtered.length,
    openTrades: filtered.filter((t) => t.status === 'open').length,
    closedTrades: closed.length,
    winCount: winners.length,
    lossCount: closed.length - winners.length,
    winRate: closed.length > 0 ? winners.length / closed.length : 0,
    totalPremiumCollected: totalPremium,
    totalRealizedPnl: totalPnl,
    avgReturnOnCapital: avgRoC,
    avgAnnualizedRor,
    avgDaysInTrade: avgDays,
    avgPctMaxProfit: avgPctMax,
    largestWin,
    largestLoss,
    avgCapRate,
  };
}

export function computePortfolioMetrics(trades: Trade[]): PortfolioMetrics {
  const strategies: StrategyType[] = ['covered_call', 'cash_secured_put', 'credit_spread', 'iron_condor'];
  const byStrategy = strategies.map((s) => computeStrategyMetrics(trades, s));

  const closed = trades.filter((t) => t.status !== 'open');
  const winners = closed.filter((t) => t.isWinner);
  const totalPremium = trades.reduce((s, t) => s + t.premiumCollected * 100 * t.contracts, 0);
  const totalPnl = closed.reduce((s, t) => s + (t.realizedPnl ?? 0), 0);
  const totalComm = trades.reduce((s, t) => s + t.commissions, 0);
  const avgRoC = closed.length > 0
    ? closed.reduce((s, t) => s + (t.returnOnCapital ?? 0), 0) / closed.length
    : 0;
  const closedWithRorPortfolio = closed.filter((t) => t.annualizedRor !== undefined);
  const avgAnnualizedRor = closedWithRorPortfolio.length > 0
    ? closedWithRorPortfolio.reduce((s, t) => s + (t.annualizedRor ?? 0), 0) / closedWithRorPortfolio.length
    : 0;

  // Monthly P&L
  const monthMap: Record<string, { pnl: number; trades: number; wins: number }> = {};
  for (const t of closed) {
    const month = format(parseISO(t.closeDate!), 'yyyy-MM');
    if (!monthMap[month]) monthMap[month] = { pnl: 0, trades: 0, wins: 0 };
    monthMap[month].pnl += t.realizedPnl ?? 0;
    monthMap[month].trades += 1;
    if (t.isWinner) monthMap[month].wins += 1;
  }
  const monthlyPnl: MonthlyPnl[] = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, { pnl, trades, wins }]) => ({
      month,
      pnl,
      trades,
      winRate: trades > 0 ? wins / trades : 0,
    }));

  return {
    totalTrades: trades.length,
    openTrades: trades.filter((t) => t.status === 'open').length,
    closedTrades: closed.length,
    winRate: closed.length > 0 ? winners.length / closed.length : 0,
    totalPremiumCollected: totalPremium,
    totalRealizedPnl: totalPnl,
    totalCommissions: totalComm,
    netPnl: totalPnl - totalComm,
    avgReturnOnCapital: avgRoC,
    avgAnnualizedRor,
    byStrategy,
    monthlyPnl,
  };
}

export function computeAccountMetrics(trades: Trade[]): AccountMetrics[] {
  const accountNames = Array.from(new Set(trades.map((t) => t.account).filter(Boolean))).sort();
  return accountNames.map((account): AccountMetrics => {
    const at = trades.filter((t) => t.account === account);
    const closed = at.filter((t) => t.status !== 'open');
    const winners = closed.filter((t) => t.isWinner);
    const totalPnl = closed.reduce((s, t) => s + (t.realizedPnl ?? 0), 0);
    const totalComm = at.reduce((s, t) => s + t.commissions, 0);
    const totalPremium = at.reduce((s, t) => s + t.premiumCollected * 100 * t.contracts, 0);
    const avgRoC = closed.length > 0
      ? closed.reduce((s, t) => s + (t.returnOnCapital ?? 0), 0) / closed.length : 0;
    const closedWithRor = closed.filter((t) => t.annualizedRor !== undefined);
    const avgAnnualizedRor = closedWithRor.length > 0
      ? closedWithRor.reduce((s, t) => s + (t.annualizedRor ?? 0), 0) / closedWithRor.length : 0;
    const byStrategy: Partial<Record<StrategyType, number>> = {};
    for (const t of at) {
      byStrategy[t.strategy] = (byStrategy[t.strategy] ?? 0) + 1;
    }
    return {
      account,
      totalTrades: at.length,
      openTrades: at.filter((t) => t.status === 'open').length,
      closedTrades: closed.length,
      winRate: closed.length > 0 ? winners.length / closed.length : 0,
      totalPremiumCollected: totalPremium,
      totalRealizedPnl: totalPnl,
      totalCommissions: totalComm,
      netPnl: totalPnl - totalComm,
      avgReturnOnCapital: avgRoC,
      avgAnnualizedRor,
      byStrategy,
    };
  });
}
