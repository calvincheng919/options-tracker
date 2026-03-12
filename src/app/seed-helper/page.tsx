'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const SHEET_ID = '1iKBe0ATrvRAotU8nQNS1XLMx0nj0xlHZD1mRCuOLKNk';
const SHEETS = [
  { name: 'ls 2025', filename: 'puts-calls-2025.csv' },
  { name: 'Puts/Calls 2024', filename: 'puts-calls-2024.csv' },
  { name: 'Spreads', filename: 'spreads.csv' },
];

type Status = 'idle' | 'loading' | 'done' | 'error';

interface SheetStatus {
  name: string;
  filename: string;
  status: Status;
  message?: string;
}

export default function SeedHelperPage() {
  const router = useRouter();
  const [sheets, setSheets] = useState<SheetStatus[]>(
    SHEETS.map((s) => ({ ...s, status: 'idle' }))
  );
  const [overall, setOverall] = useState<'idle' | 'running' | 'done' | 'error'>('idle');

  useEffect(() => {
    runImport();
  }, []);

  async function runImport() {
    setOverall('running');
    let hasError = false;

    for (let i = 0; i < SHEETS.length; i++) {
      const sheet = SHEETS[i];
      setSheets((prev) =>
        prev.map((s, idx) => (idx === i ? { ...s, status: 'loading' } : s))
      );

      try {
        const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheet.name)}`;
        const resp = await fetch(url, { credentials: 'include' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const csv = await resp.text();
        if (csv.startsWith('<!DOCTYPE')) throw new Error('Not authenticated — please sign in to Google');

        const writeResp = await fetch('/api/write-seed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: sheet.filename, content: csv }),
        });
        if (!writeResp.ok) throw new Error('Failed to write file');

        setSheets((prev) =>
          prev.map((s, idx) =>
            idx === i ? { ...s, status: 'done', message: `${csv.split('\n').length - 1} rows` } : s
          )
        );
      } catch (err) {
        hasError = true;
        setSheets((prev) =>
          prev.map((s, idx) =>
            idx === i
              ? { ...s, status: 'error', message: String(err) }
              : s
          )
        );
      }
    }

    setOverall(hasError ? 'error' : 'done');
    if (!hasError) {
      setTimeout(() => router.push('/'), 1500);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 w-full max-w-md space-y-6">
        <div>
          <h1 className="text-lg font-semibold text-white">Importing Spreadsheet Data</h1>
          <p className="text-sm text-gray-400 mt-1">Fetching your 2024 &amp; 2025 trade history…</p>
        </div>

        <div className="space-y-3">
          {sheets.map((s) => (
            <div key={s.filename} className="flex items-center gap-3">
              <span className="text-lg w-6 shrink-0">
                {s.status === 'idle' && '○'}
                {s.status === 'loading' && '⟳'}
                {s.status === 'done' && '✓'}
                {s.status === 'error' && '✗'}
              </span>
              <div className="min-w-0">
                <div className="text-sm text-white font-medium">{s.name}</div>
                {s.message && (
                  <div
                    className={`text-xs ${
                      s.status === 'error' ? 'text-red-400' : 'text-gray-400'
                    }`}
                  >
                    {s.message}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {overall === 'done' && (
          <p className="text-sm text-emerald-400">All files saved — redirecting to dashboard…</p>
        )}
        {overall === 'error' && (
          <div className="space-y-2">
            <p className="text-sm text-red-400">Some files failed. Make sure you&apos;re signed in to Google in this browser.</p>
            <button
              onClick={runImport}
              className="text-sm text-blue-400 underline"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
