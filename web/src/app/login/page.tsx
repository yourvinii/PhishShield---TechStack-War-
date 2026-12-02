'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, AlertTriangle, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('trainer@demo.test');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Login failed.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Could not reach auth server.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-6 sm:p-8 space-y-6 shadow-xl shadow-black/30">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-[#F3F5F9]">Trainer Dashboard Login</h1>
          <p className="text-xs text-slate-400">
            Protected by httpOnly JWT cookie auth. Trainer role required.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-medium text-slate-300">
              Trainer Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#1E2536] bg-[#0D1017] px-3.5 py-2.5 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-medium text-slate-300">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter trainer password"
              className="w-full rounded-xl border border-[#1E2536] bg-[#0D1017] px-3.5 py-2.5 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign in to Dashboard'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-3 text-xs text-slate-400">
          Demo account: <code className="text-sky-300">trainer@demo.test</code> (password documented in README /{' '}
          <code className="text-slate-300">TRAINER_SEED_PASSWORD</code>).
        </div>
      </div>
    </div>
  );
}
