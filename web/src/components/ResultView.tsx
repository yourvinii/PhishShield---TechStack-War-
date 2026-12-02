'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { animate, stagger } from 'animejs';
import { SAFE_NEXT_STEPS, type AnalysisResult, type LearnerGuess, type Outcome, type RiskBand } from '@phishshield/analyzer';
import { HighlightedMessage } from './HighlightedMessage';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  EyeOff,
  Info,
  Lock,
  ShieldAlert,
} from 'lucide-react';

interface ResultViewProps {
  id: string;
  analysis: AnalysisResult;
  learnerGuess: LearnerGuess | null;
  outcome: Outcome | null;
  createdAt: string;
}

const BAND_META: Record<
  RiskBand,
  {
    label: string;
    summary: string;
    badgeClass: string;
    barClass: string;
    Icon: typeof ShieldAlert;
  }
> = {
  low: {
    label: 'Low Risk Signals',
    summary: 'Few warning signs found. This does not guarantee the message is safe.',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    barClass: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  medium: {
    label: 'Medium Risk Signals',
    summary: 'Noticeable warning signs detected. Pause and verify through an official channel.',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    barClass: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  high: {
    label: 'High Risk Signals',
    summary: 'Multiple strong phishing indicators detected. Treat as suspicious and do not interact.',
    badgeClass: 'border-red-500/40 bg-red-500/15 text-red-300',
    barClass: 'bg-red-500',
    Icon: AlertOctagon,
  },
};

const SEVERITY_BADGE: Record<'low' | 'medium' | 'high', string> = {
  low: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  high: 'border-red-500/30 bg-red-500/10 text-red-300',
};

export function ResultView({ id, analysis, learnerGuess, outcome, createdAt }: ResultViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const meta = BAND_META[analysis.riskBand];
  const BandIcon = meta.Icon;
  const nextSteps = SAFE_NEXT_STEPS[analysis.riskBand];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (scoreRef.current) scoreRef.current.textContent = String(analysis.score);
      if (barRef.current) barRef.current.style.width = `${analysis.score}%`;
      return;
    }

    const counter = { val: 0 };
    animate(counter, {
      val: analysis.score,
      duration: 750,
      ease: 'outExpo',
      onUpdate: () => {
        if (scoreRef.current) scoreRef.current.textContent = String(Math.round(counter.val));
      },
    });

    if (barRef.current) {
      animate(barRef.current, {
        width: [`0%`, `${analysis.score}%`],
        duration: 750,
        ease: 'outExpo',
      });
    }

    if (rootRef.current) {
      const cards = rootRef.current.querySelectorAll('.reveal-card');
      animate(cards, {
        opacity: [0, 1],
        translateY: [12, 0],
        duration: 450,
        delay: stagger(55),
        ease: 'outQuad',
      });
    }
  }, [analysis.score]);

  async function copyReportSummary() {
    const lines = [
      `PhishShield Triage Report (${id})`,
      `Date: ${new Date(createdAt).toISOString()}`,
      `Risk Band: ${meta.label} (${analysis.score}/100)`,
      `Independent Warning Signs: ${analysis.signalsCount}`,
      `External Requests Made: 0 (static text-only analysis)`,
      ``,
      `Defanged Excerpt:`,
      analysis.excerpt,
      ``,
      `Triggered Indicators:`,
      ...(analysis.indicators.length > 0
        ? analysis.indicators.map((i) => `- [${i.severity.toUpperCase()}] ${i.title} (+${i.points})`)
        : ['- None detected']),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div ref={rootRef} className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Analyze another message
        </Link>
        <button
          type="button"
          onClick={copyReportSummary}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2536] bg-[#11151E] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-500/50"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied defanged report' : 'Copy report summary'}
        </button>
      </div>

      {/* Redaction Warning if secrets were stripped */}
      {analysis.hadRedactions && (
        <div className="reveal-card flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold">We removed what looked like a secret</span> ({analysis.redactionReasons.join(', ')}).
            Never paste real passwords, OTPs, or card numbers.
          </div>
        </div>
      )}

      {/* Top Score & Risk Band Card */}
      <section className="reveal-card rounded-2xl border border-[#1E2536] bg-[#11151E] p-6 space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}>
              <BandIcon className="h-4 w-4" />
              <span>{meta.label}</span>
            </div>
            <p className="text-sm text-slate-300">{meta.summary}</p>
          </div>

          <div className="flex items-baseline gap-2 rounded-xl border border-[#1E2536] bg-[#0D1017] px-5 py-3">
            <span ref={scoreRef} className="font-mono text-4xl font-bold text-[#F3F5F9]">
              {analysis.score}
            </span>
            <span className="font-mono text-sm text-slate-500">/ 100</span>
          </div>
        </div>

        {/* Score Bar */}
        <div className="space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D1017] border border-[#1E2536]">
            <div ref={barRef} className={`h-full rounded-full ${meta.barClass}`} style={{ width: `${analysis.score}%` }} />
          </div>
          <div className="flex justify-between text-xs text-slate-500">
            <span>
              <strong className="text-slate-300">{analysis.signalsCount}</strong> independent warning sign
              {analysis.signalsCount === 1 ? '' : 's'} found
            </span>
            <span>Heuristic score (not a probability or guarantee)</span>
          </div>
        </div>
      </section>

      {/* Safety Proof Box */}
      <section className="reveal-card flex flex-col gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div className="text-sm text-emerald-100">
            <div className="font-semibold">Safety Proof: 0 external requests were made.</div>
            <div className="text-xs text-emerald-200/80">
              Submitted links were analysed as text only inside a network-blocked guard and defanged for display.
            </div>
          </div>
        </div>
        <span className="self-start rounded-lg border border-emerald-500/40 bg-[#090B10]/60 px-3 py-1 font-mono text-xs text-emerald-300 sm:self-center">
          externalRequests: {analysis.externalRequests}
        </span>
      </section>

      {/* Pre-guess comparison */}
      {learnerGuess && (
        <section className="reveal-card rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Your Guess vs. Our Assessment
          </h2>
          <p className="text-sm text-slate-200">
            You guessed <span className="font-semibold capitalize text-sky-300">{learnerGuess}</span>, and static checks
            placed this in <span className="font-semibold">{meta.label}</span> (
            <span className="font-mono text-xs uppercase text-slate-300">outcome: {outcome}</span>).
          </p>
          <p className="text-xs text-slate-400">
            {outcome === 'match'
              ? 'Good catch—your intuition aligned with the static indicators.'
              : outcome === 'unsure'
                ? 'When unsure, pausing to inspect wording and URLs before clicking is the right habit.'
                : 'Review the highlighted indicators below to see which signals shifted the risk band.'}
          </p>
        </section>
      )}

      {/* Highlighted Defanged Message */}
      <section className="reveal-card rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#F3F5F9]">Escaped & Defanged Message</h2>
          <span className="font-mono text-xs text-slate-500">inputType: {analysis.inputType}</span>
        </div>
        <HighlightedMessage text={analysis.redactedText} indicators={analysis.indicators} />
      </section>

      {/* Score Breakdown */}
      <section className="reveal-card rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#F3F5F9]">Why This Score? (Rule Breakdown)</h2>
        {analysis.indicators.length === 0 ? (
          <p className="text-sm text-slate-400">
            No static phishing rules fired on this text. Still, static checks cannot inspect sender headers or live site content.
          </p>
        ) : (
          <div className="space-y-3">
            {analysis.indicators.map((ind) => (
              <div
                key={ind.id}
                className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${SEVERITY_BADGE[ind.severity]}`}>
                      {ind.severity}
                    </span>
                    <span className="text-sm font-semibold text-slate-100">{ind.title}</span>
                  </div>
                  <p className="text-xs text-slate-400">{ind.explanation}</p>
                  <div className="font-mono text-xs text-slate-300">
                    Evidence: <span className="rounded bg-[#11151E] px-1.5 py-0.5 text-sky-300">{ind.evidence}</span>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-sm font-semibold text-slate-200">+{ind.points} pts</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* What We Checked vs Could Not Check */}
      <section className="reveal-card grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> What we checked
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
            <li>We only analysed the text you pasted. We did not open any link.</li>
            <li>Social-engineering wording (urgency, threats, credential/payment/gift-card asks).</li>
            <li>URL structure via static parsing (IP hosts, punycode, lookalikes, shorteners, redirects).</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <Info className="h-4 w-4" /> What we could not check
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
            <li>Real email sender address, SPF/DKIM/DMARC headers, or reply-to mismatch.</li>
            <li>Live domain reputation, registration age, or WHOIS history.</li>
            <li>Webpage content behind any link or actual attachment binaries.</li>
          </ul>
        </div>
      </section>

      {/* Safe Next Steps */}
      <section className="reveal-card rounded-2xl border border-[#1E2536] bg-[#11151E] p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#F3F5F9]">Safe Next Steps</h2>
        <ul className="space-y-2 text-sm text-slate-300">
          {nextSteps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
