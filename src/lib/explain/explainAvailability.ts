import type { ExplainInput, ExplainResult, LlmAdapter } from './types';
import type { ReasonCode } from '../../types';
import { validateExplainInput } from './validateInput';
import { validateExplanation } from './validateOutput';
import { buildPrompt } from './prompt';

export interface ExplainOptions {
  timeoutMs?: number;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const REASON_TEXT: Record<ReasonCode, string> = {
  INVALID_TIME: 'the requested time interval is invalid',
  PAST_TIME: 'the start time is not after the current time',
  TOO_LONG: 'the requested duration exceeds the maximum allowed',
  BLOCKED: 'the room is currently blocked',
  OVERLAP: 'the requested time overlaps with an existing booking',
};

function joinReasons(codes: ReasonCode[]): string {
  if (codes.length === 0) return '';
  if (codes.length === 1) return REASON_TEXT[codes[0]];
  if (codes.length === 2) return `${REASON_TEXT[codes[0]]} and ${REASON_TEXT[codes[1]]}`;
  return `${codes.slice(0, -1).map((c) => REASON_TEXT[c]).join(', ')}, and ${REASON_TEXT[codes[codes.length - 1]]}`;
}

export function fallbackExplanation(input: ExplainInput): string {
  if (input.isAvailable) {
    return `${input.roomLabel} is available from ${input.start} to ${input.end} and meets all booking rules.`;
  }
  return `${input.roomLabel} is not available from ${input.start} to ${input.end} because ${joinReasons(input.reasonCodes)}.`;
}

export async function explainAvailability(
  input: ExplainInput,
  adapter: LlmAdapter,
  options: ExplainOptions = {},
): Promise<ExplainResult> {
  const { timeoutMs = 3000 } = options;

  const inputSnapshot = JSON.stringify(input);

  if (!validateExplainInput(input)) {
    return { source: 'fallback', text: fallbackExplanation(input) };
  }

  let adapterOutput;
  try {
    const result = await Promise.race([
      adapter.explain(buildPrompt(input)),
      delay(timeoutMs).then(() => {
        const err = new Error('Explain timeout');
        (err as Error & { code?: string }).code = 'TIMEOUT';
        throw err;
      }),
    ]);
    adapterOutput = result;
  } catch {
    return { source: 'fallback', text: fallbackExplanation(input) };
  }

  const validation = validateExplanation(adapterOutput, input);
  if (!validation.ok) {
    return { source: 'fallback', text: fallbackExplanation(input) };
  }

  if (JSON.stringify(input) !== inputSnapshot) {
    return { source: 'fallback', text: fallbackExplanation(input) };
  }

  return { source: 'ai', text: adapterOutput.explanation };
}
