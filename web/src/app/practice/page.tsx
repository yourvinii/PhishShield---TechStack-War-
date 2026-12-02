'use client';

import { useState } from 'react';
import { analyzeInput, defangText, type LearnerGuess } from '@phishshield/analyzer';
import { Sparkles, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';

const PRACTICE_ITEMS = [
  {
    id: 'tc-01',
    actual: 'phishing' as const,
    text: 'URGENT: IT Help Desk notice — your university portal account will be suspended within 24 hours. Verify your password and OTP immediately at http://secure-login.univ-portal.example.test/verify?user=student',
  },
  {
    id: 'tc-24',
    actual: 'legitimate' as const,
    text: 'Please review the Q3 budget notes before Friday. No action needed if you already signed off.',
  },
  {
    id: 'tc-06',
    actual: 'phishing' as const,
    text: 'https://login.microsoft.com.verify-session.example.test/auth',
  },
  {
    id: 'tc-26',
    actual: 'legitimate' as const,
    text: 'Your tuition receipt is ready on the official portal: https://bursar.example.com/receipts',
  },
  {
    id: 'tc-15',
    actual: 'phishing' as const,
    text: 'Principal Office: Keep this confidential. Buy 3 gift cards for our guest speaker and send the codes right away.',
  },
];

export default function PracticePage() {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState<LearnerGuess | null>(null);
  const [score, setScore] = useState(0);

  const item = PRACTICE_ITEMS[index];
  const analysis = guess ? analyzeInput(item.text) : null;
  const isCorrect = guess === item.actual;

  async function submitGuess(choice: LearnerGuess) {
    setGuess(choice);
    const correct = choice === item.actual;
    if (correct) setScore((s) => s + 1);
    await fetch('/api/practice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: item.id, learnerLabel: choice, correct }),
    }).catch(() => {});
  }

  function next() {
    if (index + 1 < PRACTICE_ITEMS.length) {
      setIndex((i) => i + 1);
      setGuess(null);
    }
  }

  function reset() {
    setIndex(0);
    setGuess(null);
    setScore(0);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#F3F5F9]">
            <Sparkles className="h-5 w-5 text-sky-400" />
            Spot the Phish (Practice Mode)
          </h1>
          <p className="text-xs text-slate-400">
            Item {index + 1} of {PRACTICE_ITEMS.length} • Score: {score}/{PRACTICE_ITEMS.length}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2536] bg-[#11151E] px-3 py-1.5 text-xs text-slate-300 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restart
        </button>
      </div>

      <div className="rounded-2xl border border-[#1E2536] bg-[#11151E] p-6 space-y-5">
        <div className="rounded-xl border border-[#1E2536] bg-[#0D1017] p-4 font-mono text-sm text-slate-200 break-words">
          {defangText(item.text)}
        </div>

        {!guess ? (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => submitGuess('phishing')}
              className="rounded-xl border border-red-500/40 bg-red-500/15 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-500/25"
            >
              Phishing
            </button>
            <button
              type="button"
              onClick={() => submitGuess('legitimate')}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              Looks Legitimate
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
              }`}
            >
              {isCorrect ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
              <span>
                {isCorrect ? 'Correct!' : `Not quite — this synthetic case is labeled "${item.actual}".`} Analyzer band:{' '}
                <strong className="uppercase">{analysis?.riskBand}</strong> ({analysis?.score}/100).
              </span>
            </div>

            {analysis && analysis.indicators.length > 0 && (
              <ul className="space-y-1.5 text-xs text-slate-300">
                {analysis.indicators.map((ind) => (
                  <li key={ind.id} className="rounded-lg border border-[#1E2536] bg-[#0D1017] px-3 py-2">
                    <strong className="text-sky-300">{ind.title}</strong> (+{ind.points}) — {ind.explanation}
                  </li>
                ))}
              </ul>
            )}

            {index + 1 < PRACTICE_ITEMS.length ? (
              <button
                type="button"
                onClick={next}
                className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
              >
                Next Item
              </button>
            ) : (
              <div className="text-sm font-semibold text-sky-300">
                Practice complete! Final score: {score}/{PRACTICE_ITEMS.length}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
