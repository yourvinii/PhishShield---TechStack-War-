'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { animate, createTimeline, stagger } from 'animejs';
import { DEMO_SAMPLES, type LearnerGuess } from '@phishshield/analyzer';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Sparkles,
  Download,
  Terminal,
  ArrowRight,
  AlertTriangle,
  Cpu,
  EyeOff,
  Link2Off,
} from 'lucide-react';

const PIPELINE_STEPS = [
  { label: 'Sanitize', sub: 'Strip control chars' },
  { label: 'Redact', sub: 'Mask OTP & cards' },
  { label: 'Defang', sub: 'hxxp:// & [.]' },
  { label: 'Heuristics', sub: '27 static rules' },
  { label: '0 Requests', sub: 'Network blocked' },
];

export default function AnalyzerPage() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [input, setInput] = useState('');
  const [learnerGuess, setLearnerGuess] = useState<LearnerGuess | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!containerRef.current) return;

    const tl = createTimeline({
      defaults: { ease: 'outExpo', duration: 600 },
    });

    tl.add(containerRef.current.querySelectorAll('.hero-reveal'), {
      opacity: [0, 1],
      translateY: [18, 0],
      delay: stagger(75),
    }).add(
      containerRef.current.querySelectorAll('.studio-reveal'),
      {
        opacity: [0, 1],
        translateY: [22, 0],
        scale: [0.985, 1],
        delay: stagger(80),
      },
      '-=320'
    );

    // Looping Anime.js v4 kinetic dot matrix (inspired by animejs.com & animos.app)
    const dots = containerRef.current.querySelectorAll('.kinetic-dot');
    if (dots.length > 0) {
      animate(dots, {
        scale: [
          { to: 1.45, duration: 450, ease: 'outSine' },
          { to: 0.75, duration: 650, ease: 'inOutQuad' },
        ],
        opacity: [
          { to: 0.95, duration: 450 },
          { to: 0.25, duration: 650 },
        ],
        delay: stagger(90, { grid: [6, 3], from: 'center' }),
        loop: true,
        alternate: true,
      });
    }

    // Looping pipeline node highlight
    const pipeNodes = containerRef.current.querySelectorAll('.pipe-node');
    if (pipeNodes.length > 0) {
      animate(pipeNodes, {
        borderColor: [
          { to: 'rgba(56, 189, 248, 0.7)', duration: 350 },
          { to: 'rgba(30, 37, 54, 1)', duration: 650 },
        ],
        delay: stagger(260),
        loop: true,
        loopDelay: 900,
      });
    }
  }, []);

  async function submitAnalysis() {
    setError(null);
    const trimmed = input.trim();
    if (!trimmed) {
      setError('Paste a suspicious message or URL first, or load one of the demo samples.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: trimmed,
          learnerGuess,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Analysis failed.');
        setLoading(false);
        return;
      }
      router.push(`/result/${data.id}`);
    } catch {
      setError('Could not reach the local analyzer API.');
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitAnalysis();
  }

  function loadSample(idx: number) {
    const sample = DEMO_SAMPLES[idx];
    if (!sample) return;
    setInput(sample.input);
    setLearnerGuess(sample.suggestedGuess);
    setError(null);

    if (textareaRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animate(textareaRef.current, {
        scale: [0.99, 1],
        duration: 280,
        ease: 'outBack',
      });
    }
  }

  return (
    <div className="studio-grid-bg relative overflow-hidden">
      {/* Subtle Animos-style ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl"
      />

      <div ref={containerRef} className="relative mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 space-y-8">
        {/* Persistent Safety Banner */}
        <div className="hero-reveal flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 backdrop-blur-xs">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <p>
            <span className="font-semibold text-emerald-100">Zero-fetch guarantee:</span>{' '}
            Nothing you paste is opened, visited, or run. Never paste real passwords, OTPs, or payment card numbers.
          </p>
        </div>

        {/* Hero Header + Kinetic Signal Matrix */}
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div className="space-y-3">
            <div className="hero-reveal inline-flex items-center gap-2 rounded-full border border-[#1E2536] bg-[#11151E] px-3 py-1 text-xs font-medium text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Explainable Static Phishing Triage</span>
            </div>
            <h1 className="hero-reveal text-3xl font-bold tracking-tight text-[#F3F5F9] sm:text-5xl sm:leading-[1.1]">
              Inspect suspicious messages{' '}
              <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
                without clicking.
              </span>
            </h1>
            <p className="hero-reveal max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Paste an email, SMS, or URL as plain text. PhishShield runs local wording and URL-structure heuristics,
              redacts secrets, defangs links, and explains every warning sign.
            </p>
          </div>

          {/* Kinetic Dot Matrix Showcase (animejs.com inspired) */}
          <div className="hero-reveal hidden md:flex flex-col items-center gap-2 rounded-2xl border border-[#1E2536] bg-[#11151E]/80 p-4">
            <div className="grid grid-cols-6 gap-2.5">
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="kinetic-dot h-2.5 w-2.5 rounded-full bg-sky-400/70"
                />
              ))}
            </div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
              Static Engine Active
            </span>
          </div>
        </div>

        {/* Live Looping Pipeline Strip (animos.app / ui.watermelon.sh inspired) */}
        <div className="studio-reveal grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PIPELINE_STEPS.map((step, i) => (
            <div
              key={step.label}
              className="pipe-node rounded-xl border border-[#1E2536] bg-[#11151E]/90 px-3 py-2.5 transition"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-500">0{i + 1}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400/60" />
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-100">{step.label}</div>
              <div className="text-[11px] text-slate-400">{step.sub}</div>
            </div>
          ))}
        </div>

        {/* Main Analyzer Studio Card */}
        <form
          onSubmit={handleSubmit}
          className="studio-reveal studio-card rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="phish-input" className="text-sm font-medium text-slate-200">
              Paste the suspicious message or URL as text
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => loadSample(0)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 active:scale-95"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Load Sample 1 (High Risk)
              </button>
              <button
                type="button"
                onClick={() => loadSample(1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 active:scale-95"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Load Sample 2 (Low Risk)
              </button>
            </div>
          </div>

          <div className="relative">
            <textarea
              ref={textareaRef}
              id="phish-input"
              rows={6}
              maxLength={5000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void submitAnalysis();
                }
              }}
              placeholder="Example: URGENT: Your account will be suspended within 24 hours. Verify at http://..."
              className="w-full rounded-xl border border-[#1E2536] bg-[#0D1017] p-4 font-mono text-sm text-slate-100 placeholder-slate-600 transition focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>Plain text only • URLs are never fetched • Ctrl/⌘ + Enter to analyze</span>
              <span className="font-mono">{input.length} / 5000</span>
            </div>
          </div>

          {/* Optional Pre-Guess + Submit */}
          <div className="flex flex-col gap-4 border-t border-[#1E2536] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Optional: What is your guess?
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'phishing', label: 'Phishing' },
                    { id: 'legitimate', label: 'Looks legitimate' },
                    { id: 'unsure', label: 'Not sure' },
                  ] as const
                ).map((opt) => {
                  const selected = learnerGuess === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLearnerGuess(selected ? null : opt.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 ${
                        selected
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200 shadow-sm shadow-sky-500/20'
                          : 'border-[#1E2536] bg-[#0D1017] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <span>Running static checks…</span>
              ) : (
                <>
                  <span>Analyze Safely</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* Watermelon-style Composable Safety Feature Bento */}
        <div className="studio-reveal grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#1E2536] bg-[#11151E] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Cpu className="h-4 w-4" /> Pure Static Engine
            </div>
            <p className="text-xs text-slate-400">
              Runs synchronously inside a network-blocked guard. Zero outbound DNS, HTTP, or fetch calls.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2536] bg-[#11151E] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <EyeOff className="h-4 w-4" /> Secret Redaction
            </div>
            <p className="text-xs text-slate-400">
              Automatically masks passwords, OTPs, and Luhn-valid card numbers before storage or display.
            </p>
          </div>
          <div className="rounded-xl border border-[#1E2536] bg-[#11151E] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Link2Off className="h-4 w-4" /> Defanged Output
            </div>
            <p className="text-xs text-slate-400">
              Converts links to <code className="text-slate-300">hxxp://</code> and <code className="text-slate-300">[.]</code> so nothing is ever clickable.
            </p>
          </div>
        </div>

        {/* Chrome Extension Download & Load-Unpacked Steps */}
        <section className="studio-reveal studio-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#F3F5F9]">Get the Chrome Extension (MV3)</h2>
              <p className="text-sm text-slate-400">
                Runs the exact same <code className="text-sky-300">@phishshield/analyzer</code> engine 100% locally in your browser popup—even offline.
              </p>
            </div>
            <a
              href="/phishshield-extension.zip"
              download
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E2536] bg-[#0D1017] px-4 py-2.5 text-sm font-medium text-sky-300 transition hover:border-sky-500/50 hover:bg-sky-500/10"
            >
              <Download className="h-4 w-4" />
              Download Extension (.zip)
            </a>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-xs text-slate-300">
            <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-3.5">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-100">
                <Terminal className="h-3.5 w-3.5 text-sky-400" /> 1. Unzip & Open Extensions
              </div>
              Unzip <code className="text-slate-300">phishshield-extension.zip</code> and open{' '}
              <code className="text-sky-300">chrome://extensions</code> in Chrome.
            </div>
            <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-3.5">
              <div className="mb-1 font-semibold text-slate-100">2. Enable Developer Mode</div>
              Toggle <strong>Developer mode</strong> ON in the top-right corner of the Extensions page.
            </div>
            <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-3.5">
              <div className="mb-1 font-semibold text-slate-100">3. Load Unpacked</div>
              Click <strong>Load unpacked</strong> and select the unzipped <code className="text-sky-300">dist/</code> folder.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
