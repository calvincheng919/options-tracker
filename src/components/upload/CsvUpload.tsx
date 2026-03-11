'use client';

import { useCallback, useState } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { parseCsv, generateSampleCsv } from '@/lib/csvParser';
import { useTrades } from '@/store/tradesStore';
import { StrategyType } from '@/types/trades';
import { strategyLabel } from '@/lib/format';
import clsx from 'clsx';

export function CsvUpload() {
  const { dispatch } = useTrades();
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<{ imported: number; errors: string[]; total: number } | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const processFile = useCallback(
    (file: File) => {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        const parsed = parseCsv(content);
        setResult({ imported: parsed.imported, errors: parsed.errors, total: parsed.total });
        if (parsed.trades.length > 0) {
          dispatch({ type: 'ADD_TRADES', trades: parsed.trades });
        }
      };
      reader.readAsText(file);
    },
    [dispatch]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file?.name.endsWith('.csv')) processFile(file);
    },
    [processFile]
  );

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const downloadSample = (strategy: StrategyType) => {
    const csv = generateSampleCsv(strategy);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sample_${strategy}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const strategies: StrategyType[] = ['covered_call', 'cash_secured_put', 'credit_spread', 'iron_condor'];

  return (
    <div className="space-y-6">
      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={clsx(
          'border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer',
          isDragging
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
            : 'border-gray-300 dark:border-gray-700 hover:border-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
        )}
      >
        <label className="cursor-pointer block">
          <input type="file" accept=".csv" className="hidden" onChange={onFileChange} />
          <div className="flex flex-col items-center gap-3">
            <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-base font-semibold text-gray-900 dark:text-white">
                Drop your CSV file here
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                or <span className="text-blue-600 dark:text-blue-400 underline">browse to upload</span>
              </p>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Supports all strategy types — covered calls, CSPs, credit spreads, iron condors
            </p>
          </div>
        </label>
      </div>

      {/* Result feedback */}
      {result && (
        <div
          className={clsx(
            'rounded-xl border p-4 flex items-start gap-3',
            result.errors.length === 0 || result.imported > 0
              ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800'
              : 'bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800'
          )}
        >
          {result.imported > 0 ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {fileName} — {result.imported} of {result.total} trades imported
              </p>
              <button onClick={() => setResult(null)} className="shrink-0 text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            {result.errors.length > 0 && (
              <ul className="mt-2 space-y-1">
                {result.errors.slice(0, 5).map((e, i) => (
                  <li key={i} className="text-xs text-red-600 dark:text-red-400 flex items-start gap-1">
                    <span>•</span> {e}
                  </li>
                ))}
                {result.errors.length > 5 && (
                  <li className="text-xs text-gray-500">…and {result.errors.length - 5} more</li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Sample CSV downloads */}
      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Download sample CSV templates:</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {strategies.map((s) => (
            <button
              key={s}
              onClick={() => downloadSample(s)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="truncate">{strategyLabel(s)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* CSV format guide */}
      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 p-5">
        <div className="flex items-center gap-2 mb-3">
          <FileText className="w-4 h-4 text-gray-500" />
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">CSV Column Reference</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {[
            { title: 'Required (all strategies)', cols: ['Symbol', 'Strategy', 'Status', 'Open Date', 'Expiration', 'Contracts', 'Premium / Net Credit'] },
            { title: 'Covered Call extras', cols: ['Call Strike', 'Cost Basis', 'Shares'] },
            { title: 'Cash-Secured Put extras', cols: ['Put Strike', 'Cash Secured'] },
            { title: 'Credit Spread extras', cols: ['Direction (put/call)', 'Short Strike', 'Long Strike'] },
            { title: 'Iron Condor extras', cols: ['Short Put Strike', 'Long Put Strike', 'Short Call Strike', 'Long Call Strike'] },
            { title: 'Optional (all)', cols: ['Close Date', 'Debit to Close', 'Stock Price Open', 'Stock Price Close', 'Commissions', 'Notes'] },
          ].map(({ title, cols }) => (
            <div key={title}>
              <p className="font-semibold text-gray-600 dark:text-gray-400 mb-1">{title}</p>
              <ul className="space-y-0.5">
                {cols.map((c) => (
                  <li key={c} className="text-gray-500 dark:text-gray-500 font-mono">{c}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
