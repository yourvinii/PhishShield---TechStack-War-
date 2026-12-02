import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import testCases from '../data/test_cases.json' with { type: 'json' };
import {
  DEMO_SAMPLES,
  analyzeInput,
  computeOutcome,
  defangText,
  redactSecrets,
  scoreToRiskBand,
} from '../src/index.js';
import type { TestCase } from '../src/types.js';

describe('@phishshield/analyzer', () => {
  it('scores Demo Sample 1 as high risk and Demo Sample 2 as low risk', () => {
    const high = analyzeInput(DEMO_SAMPLES[0].input);
    const low = analyzeInput(DEMO_SAMPLES[1].input);

    expect(high.riskBand).toBe('high');
    expect(high.score).toBeGreaterThanOrEqual(60);
    expect(high.externalRequests).toBe(0);

    expect(low.riskBand).toBe('low');
    expect(low.score).toBeLessThan(30);
    expect(low.externalRequests).toBe(0);
  });

  it('redacts passwords, OTP/PIN codes, and Luhn-valid card numbers', () => {
    const raw = 'My password: MySecret99 and OTP 482910 and card 4111 1111 1111 1111';
    const res = redactSecrets(raw);

    expect(res.hadRedactions).toBe(true);
    expect(res.redacted).not.toContain('MySecret99');
    expect(res.redacted).not.toContain('482910');
    expect(res.redacted).not.toContain('4111 1111 1111 1111');
    expect(res.redacted).toContain('[REDACTED]');
    expect(res.redacted).toContain('[REDACTED_CARD]');
  });

  it('defangs http/https URLs and javascript:/data: schemes', () => {
    const defanged = defangText('Visit https://portal.example.test/login or javascript:alert(1)');
    expect(defanged).toContain('hxxps://portal[.]example[.]test/login');
    expect(defanged).toContain('javascript[:]alert(1)');
    expect(defanged).not.toContain('https://');
  });

  it('triggers wording and attachment rules accurately', () => {
    const res = analyzeInput(
      'HR Dept: Dear User, urgent! Keep this confidential. Buy gift cards, open invoice.pdf.exe and enable macros.'
    );
    const ids = res.indicators.map((i) => i.id);
    expect(ids).toContain('wording_authority');
    expect(ids).toContain('wording_generic_greeting');
    expect(ids).toContain('wording_urgency');
    expect(ids).toContain('wording_secrecy');
    expect(ids).toContain('wording_gift_card');
    expect(ids).toContain('attachment_risky_ext');
    expect(ids).toContain('wording_attachment_macro');
    expect(res.riskBand).toBe('high');
  });

  it('triggers URL rules for IP, punycode, @, shorteners, risky TLDs, lookalikes, and redirects', () => {
    expect(analyzeInput('http://192.168.1.50/login').indicators.map((i) => i.id)).toContain('url_ip_host');
    expect(analyzeInput('https://xn--pypal-4ve.example.test').indicators.map((i) => i.id)).toContain('url_punycode');
    expect(analyzeInput('https://user@portal.example.test').indicators.map((i) => i.id)).toContain('url_at_symbol');
    expect(analyzeInput('https://bit.ly/demo123').indicators.map((i) => i.id)).toContain('url_shortener');
    expect(analyzeInput('https://evil.example.xyz').indicators.map((i) => i.id)).toContain('url_risky_tld');
    expect(analyzeInput('https://paypa1.example.test').indicators.map((i) => i.id)).toContain('url_lookalike_brand');
    expect(
      analyzeInput('https://example.com/go?next=http://evil.example.test').indicators.map((i) => i.id)
    ).toContain('url_redirect_param');
  });

  it('maps score thresholds and learner outcomes correctly', () => {
    expect(scoreToRiskBand(0)).toBe('low');
    expect(scoreToRiskBand(29)).toBe('low');
    expect(scoreToRiskBand(30)).toBe('medium');
    expect(scoreToRiskBand(59)).toBe('medium');
    expect(scoreToRiskBand(60)).toBe('high');
    expect(scoreToRiskBand(100)).toBe('high');

    expect(computeOutcome('phishing', 'high')).toBe('match');
    expect(computeOutcome('phishing', 'low')).toBe('miss');
    expect(computeOutcome('legitimate', 'low')).toBe('match');
    expect(computeOutcome('unsure', 'medium')).toBe('unsure');
  });

  it('achieves >= 90% accuracy on the 30-case synthetic dataset with zero false positives', () => {
    const cases = testCases as TestCase[];
    expect(cases.length).toBeGreaterThanOrEqual(30);

    let correct = 0;
    let fp = 0;
    for (const tc of cases) {
      const res = analyzeInput(tc.input);
      const predictedPhish = res.riskBand === 'medium' || res.riskBand === 'high';
      const actualPhish = tc.label === 'phishing';
      if (predictedPhish === actualPhish) correct++;
      if (!actualPhish && predictedPhish) fp++;
    }

    expect(fp).toBe(0);
    expect(correct / cases.length).toBeGreaterThanOrEqual(0.9);
  });

  it('contains zero network imports or fetch calls in packages/analyzer/src', () => {
    const srcDir = path.resolve(import.meta.dirname, '../src');
    const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.ts'));
    const forbidden = /\b(node:http|node:https|node:net|node:dns|axios|node-fetch|undici|fetch\s*\(|XMLHttpRequest|WebSocket)\b/;

    for (const file of files) {
      const content = fs.readFileSync(path.join(srcDir, file), 'utf8');
      expect(content, `Forbidden network reference found in ${file}`).not.toMatch(forbidden);
    }
  });
});
