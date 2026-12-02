import { NextResponse } from 'next/server';
import { analyzeInput, type TestCase } from '@phishshield/analyzer';
import testCases from '../../../../../packages/analyzer/data/test_cases.json';

export async function GET() {
  const cases = testCases as TestCase[];
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  const evaluated = cases.map((tc) => {
    const res = analyzeInput(tc.input);
    const predictedPhish = res.riskBand === 'medium' || res.riskBand === 'high';
    const actualPhish = tc.label === 'phishing';
    if (actualPhish && predictedPhish) tp++;
    else if (!actualPhish && !predictedPhish) tn++;
    else if (!actualPhish && predictedPhish) fp++;
    else fn++;

    return {
      ...tc,
      defangedInput: res.redactedText,
      riskBand: res.riskBand,
      score: res.score,
      indicators: res.indicators.map((i) => ({ id: i.id, title: i.title, points: i.points })),
    };
  });

  return NextResponse.json({
    metrics: {
      total: cases.length,
      accuracy: Number((((tp + tn) / cases.length) * 100).toFixed(1)),
      tp,
      tn,
      fp,
      fn,
    },
    cases: evaluated,
  });
}
