'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { animate, stagger } from 'animejs';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { AdminSummary, SubmissionRecord } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { KeyMetricCard } from '@/components/watermelon/bionis-dashboard/components/bionis/shared';
import '@/components/watermelon/bionis-dashboard/dashboard.css';
import { Download, LogOut, ShieldCheck, Filter, ChevronDown } from 'lucide-react';

const BAND_COLORS = {
  low: '#10B981',
  medium: '#F59E0B',
  high: '#EF4444',
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [bandFilter, setBandFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selected, setSelected] = useState<SubmissionRecord | null>(null);

  async function loadDashboard() {
    setLoading(true);
    const params = new URLSearchParams();
    if (bandFilter) params.set('band', bandFilter);
    if (sourceFilter) params.set('source', sourceFilter);
    if (typeFilter) params.set('inputType', typeFilter);

    const [sumRes, subRes] = await Promise.all([
      fetch('/api/admin/summary'),
      fetch(`/api/admin/submissions?${params.toString()}`),
    ]);

    if (sumRes.status === 401 || subRes.status === 401) {
      router.push('/login');
      return;
    }

    const sumData = await sumRes.json();
    const subData = await subRes.json();
    setSummary(sumData);
    setSubmissions(subData.submissions ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bandFilter, sourceFilter, typeFilter]);

  useEffect(() => {
    if (loading || !rootRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(rootRef.current.querySelectorAll('.dash-reveal'), {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 420,
      delay: stagger(55),
      ease: 'outQuad',
    });
  }, [loading]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const dailySeries = useMemo(() => {
    if (!summary) return [];
    const byDay = new Map<string, { day: string; low: number; medium: number; high: number }>();
    for (const row of summary.dailyCounts) {
      const existing = byDay.get(row.day) ?? { day: row.day, low: 0, medium: 0, high: 0 };
      existing[row.risk_band] = row.n;
      byDay.set(row.day, existing);
    }
    return Array.from(byDay.values());
  }, [summary]);

  const accuracyPct = useMemo(() => {
    if (!summary) return 0;
    const match = summary.outcomes.find((o) => o.outcome === 'match')?.n ?? 0;
    const miss = summary.outcomes.find((o) => o.outcome === 'miss')?.n ?? 0;
    const denom = match + miss;
    return denom === 0 ? 0 : Math.round((match / denom) * 100);
  }, [summary]);

  const bandPct = (band: 'low' | 'medium' | 'high') => {
    if (!summary || summary.totalSubmissions === 0) return 0;
    const count = summary.bandCounts.find((b) => b.risk_band === band)?.n ?? 0;
    return Math.round((count / summary.totalSubmissions) * 100);
  };

  return (
    <div ref={rootRef} className="bionis-dashboard mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F3F5F9]">Trainer Triage Dashboard</h1>
          <p className="text-xs text-slate-400">
            Dashboard shows aggregates and redacted content only.{' '}
            {summary && (
              <span className="font-mono text-sky-400">
                [{summary.usingSupabase ? 'Supabase Postgres' : 'Local Demo Store'}]
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild className="border-[#1E2536] bg-[#11151E] text-slate-200 hover:bg-[#1A202E]">
            <a href="/api/admin/export.csv">
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="border-[#1E2536] bg-[#11151E] text-slate-300 hover:border-red-500/40 hover:text-red-300"
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </div>

      {/* Bionis KeyMetricCard KPI Tiles */}
      {loading && !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl bg-[#11151E]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KeyMetricCard
            className="dash-reveal border-[#1E2536] bg-[#11151E] text-[#F3F5F9]"
            metric={{
              id: 'total-subs',
              label: 'Total Submissions',
              icon: 'heartbeat',
              value: String(summary?.totalSubmissions ?? 0),
              unit: 'total',
              trend: { direction: 'up', emphasis: `${bandPct('high')}% high`, label: 'triaged safely' },
            }}
          />
          <KeyMetricCard
            className="dash-reveal border-[#1E2536] bg-[#11151E] text-[#F3F5F9]"
            metric={{
              id: 'high-risk',
              label: 'High Risk Rate',
              icon: 'heart',
              value: `${bandPct('high')}%`,
              unit: `(${bandPct('medium')}% med)`,
              trend: { direction: 'up', emphasis: `${bandPct('low')}% low`, label: 'band split' },
            }}
          />
          <KeyMetricCard
            className="dash-reveal border-[#1E2536] bg-[#11151E] text-[#F3F5F9]"
            metric={{
              id: 'text-url',
              label: 'Text vs URL',
              icon: 'walk',
              value: `${summary?.textVsUrl.text ?? 0} / ${summary?.textVsUrl.url ?? 0}`,
              unit: 'items',
              trend: { direction: 'up', emphasis: '0 fetches', label: 'static only' },
            }}
          />
          <KeyMetricCard
            className="dash-reveal border-[#1E2536] bg-[#11151E] text-[#F3F5F9]"
            metric={{
              id: 'accuracy',
              label: 'Learner Accuracy',
              icon: 'battery',
              value: `${accuracyPct}%`,
              unit: 'accuracy',
              trend: { direction: 'up', emphasis: 'Pre-guess', label: 'match rate' },
            }}
          />
        </div>
      )}

      {/* Charts */}
      {summary && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="dash-reveal rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">Submissions Over Time</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0D1017', borderColor: '#1E2536', fontSize: 12 }} />
                  <Bar dataKey="high" stackId="a" fill={BAND_COLORS.high} />
                  <Bar dataKey="medium" stackId="a" fill={BAND_COLORS.medium} />
                  <Bar dataKey="low" stackId="a" fill={BAND_COLORS.low} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="dash-reveal rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">Top Triggered Indicators</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.topIndicators} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" stroke="#64748B" fontSize={11} allowDecimals={false} />
                  <YAxis type="category" dataKey="rule_id" stroke="#94A3B8" fontSize={10} width={140} />
                  <Tooltip contentStyle={{ backgroundColor: '#0D1017', borderColor: '#1E2536', fontSize: 12 }} />
                  <Bar dataKey="n" fill="#38BDF8" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="dash-reveal rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">Risk Band Distribution</h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.bandCounts}
                    dataKey="n"
                    nameKey="risk_band"
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    label
                  >
                    {summary.bandCounts.map((entry) => (
                      <Cell key={entry.risk_band} fill={BAND_COLORS[entry.risk_band]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0D1017', borderColor: '#1E2536', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="dash-reveal rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200">Learner Outcomes (Match / Miss / Unsure)</h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.outcomes}>
                  <XAxis dataKey="outcome" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0D1017', borderColor: '#1E2536', fontSize: 12 }} />
                  <Bar dataKey="n" fill="#6366F1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Submissions Table + Watermelon DropdownMenu Filters */}
      <section className="dash-reveal rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#F3F5F9]">
            <Filter className="h-4 w-4 text-sky-400" />
            Recent Redacted Submissions
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="border-[#1E2536] bg-[#0D1017] text-slate-200">
                  Band: {bandFilter || 'All'}
                  <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="border-[#1E2536] bg-[#11151E] text-slate-200">
                <DropdownMenuRadioGroup value={bandFilter} onValueChange={setBandFilter}>
                  <DropdownMenuRadioItem value="">All bands</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="high">High</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="medium">Medium</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="low">Low</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="border-[#1E2536] bg-[#0D1017] text-slate-200">
                  Source: {sourceFilter || 'All'}
                  <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="border-[#1E2536] bg-[#11151E] text-slate-200">
                <DropdownMenuRadioGroup value={sourceFilter} onValueChange={setSourceFilter}>
                  <DropdownMenuRadioItem value="">All sources</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="web">Web</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="extension">Extension</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="border-[#1E2536] bg-[#0D1017] text-slate-200">
                  Type: {typeFilter || 'All'}
                  <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="border-[#1E2536] bg-[#11151E] text-slate-200">
                <DropdownMenuRadioGroup value={typeFilter} onValueChange={setTypeFilter}>
                  <DropdownMenuRadioItem value="">All types</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="text">Text</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="url">URL</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2536] text-slate-400">
              <tr>
                <th className="py-2.5 pr-4">Time</th>
                <th className="py-2.5 pr-4">Source</th>
                <th className="py-2.5 pr-4">Band</th>
                <th className="py-2.5 pr-4">Score</th>
                <th className="py-2.5 pr-4">Outcome</th>
                <th className="py-2.5">Redacted & Defanged Excerpt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2536]/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Loading submissions…
                  </td>
                </tr>
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No submissions match the selected filters.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr
                    key={sub.id}
                    onClick={() => setSelected(sub)}
                    className="cursor-pointer transition hover:bg-[#0D1017]"
                  >
                    <td className="py-2.5 pr-4 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(sub.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 capitalize text-slate-300">{sub.source}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono uppercase ${
                          sub.risk_band === 'high'
                            ? 'bg-red-500/15 text-red-300'
                            : sub.risk_band === 'medium'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {sub.risk_band}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-200">{sub.score}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">{sub.outcome ?? '—'}</td>
                    <td className="py-2.5 font-mono text-slate-300 max-w-md truncate">{sub.excerpt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bionis / shadcn Sheet Detail Drawer */}
      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="border-[#1E2536] bg-[#11151E] text-[#F3F5F9] overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 text-[#F3F5F9]">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              Submission Detail
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-400">
              Redacted and defanged excerpt with triggered static indicators.
            </SheetDescription>
          </SheetHeader>

          {selected && (
            <div className="mt-5 space-y-5 px-4 pb-6">
              <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-3.5 font-mono text-xs text-slate-200 break-words">
                {selected.excerpt}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-[#1E2536] bg-[#0D1017] p-3">
                  <div className="text-slate-400">Risk Band / Score</div>
                  <div className="mt-1 font-mono font-semibold uppercase text-slate-100">
                    {selected.risk_band} ({selected.score}/100)
                  </div>
                </div>
                <div className="rounded-lg border border-[#1E2536] bg-[#0D1017] p-3">
                  <div className="text-slate-400">Learner Guess / Outcome</div>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {selected.learner_guess ?? 'none'} / {selected.outcome ?? '—'}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Triggered Indicators ({selected.indicators?.length ?? 0})
                </h3>
                {(selected.indicators ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500">No indicators triggered.</p>
                ) : (
                  selected.indicators.map((ind, idx) => (
                    <div key={idx} className="rounded-lg border border-[#1E2536] bg-[#0D1017] p-3 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-slate-200">
                        <span>{ind.title ?? ind.id}</span>
                        <span className="font-mono text-sky-300">+{ind.points}</span>
                      </div>
                      {ind.explanation && <p className="text-slate-400">{ind.explanation}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
