import type { LearnerGuess, Outcome, RiskBand } from './types.js';

export interface DemoSample {
  id: string;
  label: string;
  expectedBand: RiskBand;
  input: string;
  suggestedGuess: LearnerGuess;
}

export const DEMO_SAMPLES: DemoSample[] = [
  {
    id: 'sample-high',
    label: 'Load Sample 1 (High Risk)',
    expectedBand: 'high',
    input:
      'URGENT: IT Help Desk notice — your university portal account will be suspended within 24 hours. Verify your password and OTP immediately at http://secure-login.univ-portal.example.test/verify?user=student',
    suggestedGuess: 'phishing',
  },
  {
    id: 'sample-low',
    label: 'Load Sample 2 (Low Risk)',
    expectedBand: 'low',
    input:
      'Library notice: Your borrowed textbook is due this Friday. You can view your borrowing schedule anytime at https://library.example.com/schedule',
    suggestedGuess: 'legitimate',
  },
];

export const SAFE_NEXT_STEPS: Record<RiskBand, string[]> = {
  low: [
    'Few warning signs found. This does not guarantee the message is safe.',
    'Still verify the sender address and navigate to known bookmarks rather than relying on unexpected links.',
    'If anything feels unusual, check with your IT help desk through an official channel.',
  ],
  medium: [
    'Do not click links, download attachments, or reply to this message.',
    'Verify the request independently using an official website or phone number you already trust.',
    'Report the suspicious message to your IT or security team using the Copy report summary button.',
  ],
  high: [
    'Do not click any links, open attachments, or reply.',
    'Verify through an official channel you already know—never use contact details inside the message.',
    'Report to IT/security (click Copy report summary) and delete the message after reporting.',
    'If you already clicked or entered details: change your password immediately, enable MFA, and notify IT right away.',
  ],
};

export function computeOutcome(
  guess: LearnerGuess | undefined | null,
  band: RiskBand
): Outcome | null {
  if (!guess) return null;
  if (guess === 'unsure') return 'unsure';
  if (guess === 'phishing' && (band === 'medium' || band === 'high')) return 'match';
  if (guess === 'legitimate' && band === 'low') return 'match';
  return 'miss';
}
