export type Severity = 'low' | 'medium' | 'high';
export type RiskBand = 'low' | 'medium' | 'high';
export type InputType = 'text' | 'url';
export type LearnerGuess = 'phishing' | 'legitimate' | 'unsure';
export type Outcome = 'match' | 'miss' | 'unsure';

export interface RuleSpan {
  start: number;
  end: number;
}

export interface TriggeredRule {
  id: string;
  category: 'wording' | 'url' | 'attachment' | 'combination';
  severity: Severity;
  points: number;
  title: string;
  explanation: string;
  evidence: string;
  span?: RuleSpan;
}

export interface RedactionResult {
  redacted: string;
  hadRedactions: boolean;
  reasons: string[];
}

export interface AnalysisResult {
  inputType: InputType;
  score: number;
  riskBand: RiskBand;
  signalsCount: number;
  indicators: TriggeredRule[];
  redactedText: string;
  excerpt: string;
  hadRedactions: boolean;
  redactionReasons: string[];
  externalRequests: 0;
}

export interface TestCase {
  id: string;
  label: 'phishing' | 'legitimate';
  type: InputType;
  input: string;
  notes: string;
}
