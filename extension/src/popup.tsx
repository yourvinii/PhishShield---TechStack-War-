import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  DEMO_SAMPLES,
  SAFE_NEXT_STEPS,
  analyzeInput,
  type AnalysisResult,
  type LearnerGuess,
} from '@phishshield/analyzer';
import './styles.css';

const APP_ORIGIN = (import.meta.env.VITE_APP_URL as string | undefined) || 'http://localhost:3000';

function PopupApp() {
  const [input, setInput] = useState('');
  const [guess, setGuess] = useState<LearnerGuess | null>(null);
  const [shareOptIn, setShareOptIn] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setSyncStatus(null);
    const trimmed = input.trim();
    if (!trimmed) return;

    const analysis = analyzeInput(trimmed);
    setResult(analysis);

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({
        lastReport: {
          analysis,
          learnerGuess: guess,
          createdAt: new Date().toISOString(),
        },
      });
    }

    if (shareOptIn) {
      try {
        const res = await fetch(`${APP_ORIGIN.replace(/\/+$/, '')}/api/ingest`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inputType: analysis.inputType,
            excerpt: analysis.excerpt,
            riskBand: analysis.riskBand,
            score: analysis.score,
            signalsCount: analysis.signalsCount,
            indicators: analysis.indicators.map((i) => ({
              id: i.id,
              category: i.category,
              severity: i.severity,
              points: i.points,
              title: i.title,
              explanation: i.explanation,
              evidence: i.evidence,
            })),
            learnerGuess: guess,
          }),
        });
        setSyncStatus(res.ok ? 'Redacted summary shared with trainer.' : 'Trainer sync failed.');
      } catch {
        setSyncStatus('Offline: local analysis succeeded (trainer sync skipped).');
      }
    }
  }

  function openFullReport() {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: chrome.runtime.getURL('report.html') });
    }
  }

  return (
    <div className="popup-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <strong style={{ fontSize: 15 }}>PhishShield</strong>
        <span className="mono" style={{ fontSize: 10, color: '#34d399' }}>
          0 external requests • Local
        </span>
      </div>

      <form onSubmit={handleAnalyze} className="card">
        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setInput(DEMO_SAMPLES[0].input);
              setGuess(DEMO_SAMPLES[0].suggestedGuess);
            }}
          >
            Sample 1 (High)
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setInput(DEMO_SAMPLES[1].input);
              setGuess(DEMO_SAMPLES[1].suggestedGuess);
            }}
          >
            Sample 2 (Low)
          </button>
        </div>

        <textarea
          rows={4}
          maxLength={5000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste suspicious message or URL as text..."
        />

        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          {(['phishing', 'legitimate', 'unsure'] as const).map((g) => (
            <button
              key={g}
              type="button"
              className="btn"
              style={guess === g ? { borderColor: '#38bdf8', color: '#38bdf8' } : undefined}
              onClick={() => setGuess(guess === g ? null : g)}
            >
              {g}
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8', marginTop: 10 }}>
          <input type="checkbox" checked={shareOptIn} onChange={(e) => setShareOptIn(e.target.checked)} />
          Share redacted summary with my trainer (opt-in)
        </label>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }}>
          Analyze Locally
        </button>
      </form>

      {result && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className={`badge band-${result.riskBand}`}>{result.riskBand} risk signals</span>
            <span className="mono" style={{ fontSize: 14, fontWeight: 700 }}>
              {result.score} / 100
            </span>
          </div>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: '8px 0' }}>
            {result.signalsCount} independent warning sign(s). Links are analysed as text only.
          </p>

          {result.indicators.slice(0, 3).map((ind) => (
            <div key={ind.id} style={{ fontSize: 11, padding: '4px 0', borderTop: '1px solid #1e2536' }}>
              <strong>{ind.title}</strong> (+{ind.points})
            </div>
          ))}

          <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 8 }}>
            <strong>Next step:</strong> {SAFE_NEXT_STEPS[result.riskBand][0]}
          </div>

          {syncStatus && <div style={{ fontSize: 10, color: '#38bdf8', marginTop: 6 }}>{syncStatus}</div>}

          <button type="button" className="btn" style={{ width: '100%', marginTop: 10 }} onClick={openFullReport}>
            Open full report
          </button>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<PopupApp />);
