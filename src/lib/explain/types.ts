import type { ReasonCode } from '../../types';

export interface ExplainInput {
  roomLabel: string;
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  isAvailable: boolean;
  reasonCodes: ReasonCode[]; // empty array means available
}

export interface ExplainOutput {
  explanation: string;
}

export interface ExplainResult {
  source: 'ai' | 'fallback';
  text: string;
}

export type MockMode = 'ok' | 'timeout' | 'error' | 'no-key' | 'contradict' | 'too-long';

export const KNOWN_REASON_CODES: ReadonlySet<ReasonCode> = new Set<ReasonCode>([
  'INVALID_TIME',
  'PAST_TIME',
  'TOO_LONG',
  'BLOCKED',
  'OVERLAP',
]);

export interface LlmAdapter {
  explain(prompt: string): Promise<ExplainOutput>;
}
