'use client';

import { createContext, useContext, useReducer, ReactNode, createElement } from 'react';
import { Trade, StrategyType, TradeStatus } from '@/types/trades';
import { computeDerivedFields } from '@/lib/calculations';

interface TradesState {
  trades: Trade[];
  filter: {
    strategy: StrategyType | 'all';
    status: TradeStatus | 'all';
    symbol: string;
    account: string;
  };
}

type TradesAction =
  | { type: 'ADD_TRADES'; trades: Trade[] }
  | { type: 'REPLACE_TRADES'; trades: Trade[] }
  | { type: 'UPDATE_TRADE'; trade: Trade }
  | { type: 'DELETE_TRADE'; id: string }
  | { type: 'SET_FILTER'; filter: Partial<TradesState['filter']> }
  | { type: 'CLEAR_ALL' };

const initialState: TradesState = {
  trades: [],
  filter: { strategy: 'all', status: 'all', symbol: '', account: '' },
};

function tradesReducer(state: TradesState, action: TradesAction): TradesState {
  switch (action.type) {
    case 'ADD_TRADES':
      return { ...state, trades: [...state.trades, ...action.trades] };
    case 'REPLACE_TRADES':
      return { ...state, trades: action.trades };
    case 'UPDATE_TRADE':
      return {
        ...state,
        trades: state.trades.map((t) =>
          t.id === action.trade.id ? computeDerivedFields(action.trade) : t
        ),
      };
    case 'DELETE_TRADE':
      return { ...state, trades: state.trades.filter((t) => t.id !== action.id) };
    case 'SET_FILTER':
      return { ...state, filter: { ...state.filter, ...action.filter } };
    case 'CLEAR_ALL':
      return { ...state, trades: [] };
    default:
      return state;
  }
}

interface TradesContextType {
  state: TradesState;
  dispatch: React.Dispatch<TradesAction>;
  filteredTrades: Trade[];
  accounts: string[];
}

const TradesContext = createContext<TradesContextType | null>(null);

export function TradesProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(tradesReducer, initialState);

  const filteredTrades = state.trades.filter((t) => {
    if (state.filter.strategy !== 'all' && t.strategy !== state.filter.strategy) return false;
    if (state.filter.status !== 'all' && t.status !== state.filter.status) return false;
    if (state.filter.symbol && !t.symbol.toLowerCase().includes(state.filter.symbol.toLowerCase())) return false;
    if (state.filter.account && !t.account.toLowerCase().includes(state.filter.account.toLowerCase())) return false;
    return true;
  });

  const accounts = Array.from(new Set(state.trades.map((t) => t.account).filter(Boolean))).sort();

  return createElement(TradesContext.Provider, { value: { state, dispatch, filteredTrades, accounts } }, children);
}

export function useTrades() {
  const ctx = useContext(TradesContext);
  if (!ctx) throw new Error('useTrades must be used within TradesProvider');
  return ctx;
}
