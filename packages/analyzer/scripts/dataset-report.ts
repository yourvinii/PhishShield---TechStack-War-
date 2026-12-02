import testCases from '../data/test_cases.json' with { type: 'json' };
import { analyzeInput } from '../src/analyze.js';
import type { TestCase } from '../src/types.js';

const cases = testCases as TestCase[];

let tp = 0;
let tn = 0;
let fp = 0;
let fn = 0;

console.log('PhishShield Safe Dataset Evaluation Report');
console.log('==========================================');
console.log(`Total synthetic cases: ${cases.length}\n`);

for (const tc of cases) {
  const result = analyzeInput(tc.input);
  const predictedPhish = result.riskBand === 'medium' || result.riskBand === 'high';
  const actualPhish = tc.label === 'phishing';

  let status = 'OK';
  if (actualPhish && predictedPhish) tp++;
  else if (!actualPhish && !predictedPhish) tn++;
  else if (!actualPhish && predictedPhish) {
    fp++;
    status = 'FP';
  } else {
    fn++;
    status = 'FN';
  }

  console.log(
    `[${status}] ${tc.id} | actual=${tc.label.padEnd(10)} | band=${result.riskBand.padEnd(6)} | score=${String(result.score).padStart(3)} | rules=${result.indicators.map((i) => i.id).join(', ') || 'none'}`
  );
}

const accuracy = ((tp + tn) / cases.length) * 100;
console.log('\nSummary Metrics');
console.log('---------------');
console.log(`Accuracy:        ${accuracy.toFixed(1)}% (${tp + tn}/${cases.length})`);
console.log(`True Positives:  ${tp}`);
console.log(`True Negatives:  ${tn}`);
console.log(`False Positives: ${fp}`);
console.log(`False Negatives: ${fn}`);

if (accuracy < 90) {
  process.exitCode = 1;
}
