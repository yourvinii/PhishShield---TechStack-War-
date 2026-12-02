'use client';

import { useEffect, useState } from 'react';
import { Database } from 'lucide-react';

interface DatasetResponse {
  metrics: { total: number; accuracy: number; tp: number; tn: number; fp: number; fn: number };
  cases: {
    id: string;
    label: string;
    type: string;
    defangedInput: string;
    riskBand: string;
    score: number;
    indicators: { id: string; title: string; points: number }[];
  }[];
}

export default function DatasetPage() {
  const [data, setData] = useState<DatasetResponse | null>(null);

  useEffect(() => {
    fetch('/api/dataset')
      .then((r) => r.json())
      .then(setData);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#F3F5F9]">
          <Database className="h-5 w-5 text-sky-400" />
          Dataset & Rule Transparency
        </h1>
        <p className="text-xs text-slate-400">
          All {data?.metrics.total ?? 30} synthetic test cases use reserved domains (example.com, *.test) and run locally with 0 network calls.
        </p>
      </div>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-4">
              <div className="text-xs text-slate-400">Accuracy</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">{data.metrics.accuracy}%</div>
            </div>
            <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-4">
              <div className="text-xs text-slate-400">True Positives / Negatives</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-100">
                {data.metrics.tp} / {data.metrics.tn}
              </div>
            </div>
            <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-4">
              <div className="text-xs text-slate-400">False Positives</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">{data.metrics.fp}</div>
            </div>
            <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-4">
              <div className="text-xs text-slate-400">False Negatives</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">{data.metrics.fn}</div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#1E2536] bg-[#11151E] p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1E2536] text-slate-400">
                <tr>
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Label</th>
                  <th className="py-2 pr-3">Band</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Defanged Input</th>
                  <th className="py-2">Fired Rules</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2536]/60">
                {data.cases.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 pr-3 font-mono text-slate-400">{c.id}</td>
                    <td className="py-2 pr-3 capitalize text-slate-200">{c.label}</td>
                    <td className="py-2 pr-3 font-mono uppercase text-sky-300">{c.riskBand}</td>
                    <td className="py-2 pr-3 font-mono text-slate-200">{c.score}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300 max-w-md truncate">{c.defangedInput}</td>
                    <td className="py-2 font-mono text-slate-400">
                      {c.indicators.map((i) => i.id).join(', ') || 'none'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
