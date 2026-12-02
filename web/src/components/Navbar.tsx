'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Lock, BarChart3, Sparkles, Database } from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Analyze', icon: ShieldCheck },
    { href: '/practice', label: 'Practice', icon: Sparkles },
    { href: '/dataset', label: 'Dataset', icon: Database },
    { href: '/admin', label: 'Trainer', icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E2536] bg-[#090B10]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400 transition group-hover:border-sky-400/60 group-hover:bg-sky-500/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-[#F3F5F9]">PhishShield</span>
            <span className="ml-2 hidden rounded-full border border-[#1E2536] bg-[#11151E] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400 sm:inline-block">
              Static Triage
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#11151E] text-sky-400 border border-[#1E2536]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-[#11151E]/60'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
          <div className="ml-2 hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300 md:flex">
            <Lock className="h-3 w-3" />
            <span>0 External Requests</span>
          </div>
        </nav>
      </div>
    </header>
  );
}
