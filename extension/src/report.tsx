import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SAFE_NEXT_STEPS, type AnalysisResult, type LearnerGuess } from '@phishshield/analyzer';
import './styles.css';

interface StoredReport {
  analysis: AnalysisResult;
  learnerGuess: LearnerGuess | null;
  createdAt: string;
}

function ReportApp() {
  const [report, setReport] = useState<StoredReport | null>(null);

  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.get('lastReport', (data) => {
        if (data.lastReport) setReport(data.lastReport as StoredReport);
      });
    }
  }, []);

  if (!report) {
    return (
      <div className="report-body">
        <div className="card">No local analysis report found yet. Open the PhishShield popup to analyze a message.</div>
      </div>
    );
  }

  const { analysis, learnerGuess, createdAt } = report;
  const steps = SAFE_NEXT_STEPS[analysis.riskBand];

  return (
    <div className="report-body">
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span className={`badge band-${analysis.riskBand}`}>{analysis.riskBand} risk signals</span>
          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6 }}>
            Analyzed locally at {new Date(createdAt).toLocaleString()} • {analysis.signalsCount} independent warning signs
          </div>
        </div>
        <div className="mono" style={{ fontSize: 28, fontWeight: 700 }}>
          {analysis.score} / 100
        </div>
      </div>

      <div className="card" style={{ borderColor: 'rgba(16,185,129,0.35)', background: 'rgba(16,185,129,0.08)' }}>
        <strong style={{ color: '#6ee7b7', fontSize: 13 }}>
          Safety Proof: 0 external requests were made. Submitted links were analysed as text only.
        </strong>
      </div>

      {learnerGuess && (
        <div className="card" style={{ fontSize: 13 }}>
          Your guess: <strong style={{ textTransform: 'capitalize' }}>{learnerGuess}</strong>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>Escaped & Defanged Text</h3>
        <pre className="mono" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12, color: '#e2e8f0' }}>
          {analysis.redactedText}
        </pre>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>Rule Breakdown</h3>
        {analysis.indicators.length === 0 ? (
          <p style={{ fontSize: 12, color: '#94a3b8' }}>No static phishing indicators triggered.</p>
        ) : (
          analysis.indicators.map((ind) => (
            <div key={ind.id} style={{ padding: '8px 0', borderTop: '1px solid #1e2536', fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{ind.title}</strong>
                <span className="mono">+{ind.points} pts</span>
              </div>
              <div style={{ color: '#94a3b8', marginTop: 3 }}>{ind.explanation}</div>
              <div className="mono" style={{ color: '#38bdf8', marginTop: 3 }}>
                Evidence: {ind.evidence}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>Safe Next Steps</h3>
        <ul style={{ paddingLeft: 18, fontSize: 12, color: '#cbd5e1' }}>
          {steps.map((s, idx) => (
            <li key={idx} style={{ marginBottom: 6 }}>
              {s}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<ReportApp />);
