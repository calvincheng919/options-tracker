'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, List, Upload, TrendingUp, Users } from 'lucide-react';
import clsx from 'clsx';
import { useTrades } from '@/store/tradesStore';

const nav = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/trades', label: 'Trades', icon: List },
  { href: '/accounts', label: 'Accounts', icon: Users },
  { href: '/upload', label: 'Import CSV', icon: Upload },
];

export function Sidebar() {
  const pathname = usePathname();
  const { state } = useTrades();
  const openCount = state.trades.filter((t) => t.status === 'open').length;

  return (
    <aside className="w-60 shrink-0 h-screen sticky top-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-900 dark:text-white text-sm leading-tight">
            Options<br />Tracker
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
              pathname === href
                ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
            {label === 'Trades' && openCount > 0 && (
              <span className="ml-auto text-xs bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full font-semibold">
                {openCount}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {/* Footer stats */}
      <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-800">
        <p className="text-xs text-gray-400 dark:text-gray-500">
          {state.trades.length} total trades
        </p>
      </div>
    </aside>
  );
}
