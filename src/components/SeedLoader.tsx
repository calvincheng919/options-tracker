'use client';

import { useEffect } from 'react';
import { useTrades } from '@/store/tradesStore';
import { parseCsv } from '@/lib/csvParser';

const SEED_FILES = [
  '/seeds/puts-calls-2025.csv',
  '/seeds/puts-calls-2024.csv',
  '/seeds/spreads.csv',
];

const SESSION_KEY = 'seeds_loaded';

export function SeedLoader() {
  const { state, dispatch } = useTrades();

  useEffect(() => {
    // Only load seeds if no trades are present and we haven't loaded this session
    if (state.trades.length > 0) return;
    if (sessionStorage.getItem(SESSION_KEY)) return;

    (async () => {
      const allTrades: ReturnType<typeof parseCsv>['trades'] = [];

      for (const path of SEED_FILES) {
        try {
          const resp = await fetch(path, { cache: 'no-store' });
          if (!resp.ok) continue;
          const text = await resp.text();
          if (!text.trim() || text.startsWith('<!DOCTYPE')) continue;
          const { trades } = parseCsv(text);
          allTrades.push(...trades);
        } catch {
          // file doesn't exist or can't be parsed — skip
        }
      }

      if (allTrades.length > 0) {
        dispatch({ type: 'ADD_TRADES', trades: allTrades });
        sessionStorage.setItem(SESSION_KEY, '1');
      }
    })();
  }, []); // run once on mount

  return null;
}
