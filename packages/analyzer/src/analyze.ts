import { runUrlRules } from './rules-url.js';
import { runWordingRules } from './rules-wording.js';
import { defangText, makeExcerpt, redactSecrets, stripControlChars } from './sanitize.js';
import type { AnalysisResult, InputType, RiskBand, TriggeredRule } from './types.js';

export function detectInputType(text: string): InputType {
  const trimmed = text.trim();
  if (/^(https?|javascript|data):[^\s]+$/i.test(trimmed)) {
    return 'url';
  }
  return 'text';
}

export function scoreToRiskBand(score: number): RiskBand {
  if (score >= 60) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
}

export function analyzeInput(rawInput: string): AnalysisResult {
  const cleaned = stripControlChars(rawInput).trim();
  const inputType = detectInputType(cleaned);

  const redaction = redactSecrets(cleaned);
  const displayText = defangText(redaction.redacted);
  const excerpt = makeExcerpt(displayText, 200);

  const wordingRules = runWordingRules(displayText);
  const urlRules = runUrlRules(redaction.redacted, displayText);

  const indicators: TriggeredRule[] = [...wordingRules, ...urlRules];

  // Combination boost: multiple independent signals reinforce each other
  const hasUrgency = indicators.some((r) => r.id === 'wording_urgency' || r.id === 'wording_threat');
  const hasCredentialOrPayment = indicators.some(
    (r) => r.id === 'wording_credentials' || r.id === 'wording_payment' || r.id === 'wording_gift_card'
  );
  const hasSuspiciousUrl = urlRules.length > 0;

  if (hasUrgency && hasCredentialOrPayment && hasSuspiciousUrl) {
    indicators.push({
      id: 'combo_urgency_creds_link',
      category: 'combination',
      severity: 'high',
      points: 15,
      title: 'High-risk combination: urgency + sensitive request + link',
      explanation: 'Combining time pressure, a request for credentials or payment, and a suspicious link strongly indicates phishing.',
      evidence: 'Multiple independent signal categories',
    });
  } else if (indicators.length >= 4) {
    indicators.push({
      id: 'combo_multi_signal',
      category: 'combination',
      severity: 'medium',
      points: 10,
      title: 'Multiple independent warning signs',
      explanation: 'Several separate phishing indicators appeared together in the same message.',
      evidence: `${indicators.length} independent rules triggered`,
    });
  }

  const rawScore = indicators.reduce((sum, rule) => sum + rule.points, 0);
  const score = Math.min(100, Math.max(0, rawScore));
  const riskBand = scoreToRiskBand(score);

  return {
    inputType,
    score,
    riskBand,
    signalsCount: indicators.length,
    indicators,
    redactedText: displayText,
    excerpt,
    hadRedactions: redaction.hadRedactions,
    redactionReasons: redaction.reasons,
    externalRequests: 0,
  };
}
