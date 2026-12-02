import type { Severity, TriggeredRule } from './types.js';

interface WordingRuleDef {
  id: string;
  category: 'wording' | 'attachment';
  severity: Severity;
  points: number;
  title: string;
  explanation: string;
  pattern: RegExp;
}

const WORDING_RULES: WordingRuleDef[] = [
  {
    id: 'wording_urgency',
    category: 'wording',
    severity: 'high',
    points: 20,
    title: 'Urgency or artificial deadline',
    explanation: 'Phishing messages often pressure you to act immediately so you do not stop to verify.',
    pattern: /\b(immediately|within\s+\d+\s*(hours?|hrs?|minutes?)|urgent|action required|final warning|right away|expires today|act now)\b/i,
  },
  {
    id: 'wording_credentials',
    category: 'wording',
    severity: 'high',
    points: 25,
    title: 'Request for credentials or OTP',
    explanation: 'Legitimate services do not ask you to paste or send your password, PIN, or one-time code.',
    pattern: /\b(password|otp|one[- ]time\s*(code|password)|pin\s*code|ssn|social security|verify your (account|identity|login|credentials)|confirm your (password|pin|otp))\b/i,
  },
  {
    id: 'wording_payment',
    category: 'wording',
    severity: 'high',
    points: 25,
    title: 'Payment, bank, or wire request',
    explanation: 'Requests to update billing, share bank routing numbers, or send wire transfers are a common fraud signal.',
    pattern: /\b(wire transfer|bank account|routing number|credit card|update (your )?(billing|payment)|payment failed|invoice attached)\b/i,
  },
  {
    id: 'wording_gift_card',
    category: 'wording',
    severity: 'high',
    points: 35,
    title: 'Gift card or voucher request',
    explanation: 'Requests to buy gift cards and send the codes are almost always impersonation scams.',
    pattern: /\b(gift\s*cards?|prepaid\s*cards?|itunes\s*card|google\s*play\s*card|send (the )?codes?)\b/i,
  },
  {
    id: 'wording_threat',
    category: 'wording',
    severity: 'high',
    points: 25,
    title: 'Threat of suspension or penalty',
    explanation: 'Threats of account suspension, termination, or legal action are used to trigger panic.',
    pattern: /\b(will be suspended|account\s*(suspension|terminated|termination|locked)|lose access|legal action|unauthorized (transfer|login) detected)\b/i,
  },
  {
    id: 'wording_reward',
    category: 'wording',
    severity: 'medium',
    points: 20,
    title: 'Too-good-to-be-true reward',
    explanation: 'Unexpected prizes, grants, or free high-value items are commonly used as bait.',
    pattern: /\b(congratulations|you (have )?won|free iphone|claim your (reward|prize)|selected for a \$?\d+[\d,]*\s*(grant|prize))\b/i,
  },
  {
    id: 'wording_authority',
    category: 'wording',
    severity: 'medium',
    points: 15,
    title: 'Authority or institution impersonation',
    explanation: 'Attackers often pose as IT Help Desk, HR, Finance, a Bank, or a Scholarship/Principal Office.',
    pattern: /\b(it\s*help\s*desk|helpdesk|it\s*security|hr\s*dept|principal\s*office|scholarship\s*office|bank\s*alert|security\s*team)\b/i,
  },
  {
    id: 'wording_generic_greeting',
    category: 'wording',
    severity: 'low',
    points: 10,
    title: 'Generic greeting',
    explanation: 'Bulk phishing messages often use generic greetings instead of your real name.',
    pattern: /\b(dear (user|customer|student|member|valued customer)|hello user)\b/i,
  },
  {
    id: 'wording_attachment_macro',
    category: 'attachment',
    severity: 'high',
    points: 30,
    title: 'Prompt to open attachment or enable macros',
    explanation: 'Instructions to enable macros or run an attached installer are a common malware delivery tactic.',
    pattern: /\b(enable\s*(macros|content)|open the attached|download (the )?.*(patch|invoice|document)|run\s+setup)\b/i,
  },
  {
    id: 'attachment_risky_ext',
    category: 'attachment',
    severity: 'high',
    points: 35,
    title: 'Risky attachment or double file extension',
    explanation: 'Executable or archive extensions (.exe, .scr, .iso, .zip, .html, or .pdf.exe) can execute code or hide malware.',
    pattern: /\b[\w-]+\.(?:pdf|docx?|xlsx?)\.(?:exe|scr|bat|js|vbs|zip)\b|\b[\w-]+\.(?:exe|scr|iso|zip|html|bat|vbs)\b/i,
  },
  {
    id: 'wording_secrecy',
    category: 'wording',
    severity: 'medium',
    points: 20,
    title: 'Request for secrecy',
    explanation: 'Asking you not to discuss a request with colleagues or finance is a classic social-engineering red flag.',
    pattern: /\b(keep this (confidential|between us)|do not discuss|don't tell anyone|strictly confidential)\b/i,
  },
];

export function runWordingRules(displayText: string): TriggeredRule[] {
  const triggered: TriggeredRule[] = [];

  for (const rule of WORDING_RULES) {
    const match = rule.pattern.exec(displayText);
    if (match && match.index !== undefined) {
      triggered.push({
        id: rule.id,
        category: rule.category,
        severity: rule.severity,
        points: rule.points,
        title: rule.title,
        explanation: rule.explanation,
        evidence: match[0],
        span: {
          start: match.index,
          end: match.index + match[0].length,
        },
      });
    }
  }

  return triggered;
}
