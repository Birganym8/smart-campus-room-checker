import type { ExplainInput, ExplainOutput, LlmAdapter, MockMode } from './types';
import type { ReasonCode } from '../../types';

const REASON_TEXT: Record<ReasonCode, string> = {
  INVALID_TIME: 'the requested time interval is invalid',
  PAST_TIME: 'the start time is in the past',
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

function parseFacts(prompt: string): ExplainInput | null {
  const start = prompt.indexOf('{');
  const end = prompt.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const obj = JSON.parse(prompt.slice(start, end + 1)) as Record<string, unknown>;
    if (
      typeof obj.roomLabel === 'string' &&
      typeof obj.start === 'string' &&
      typeof obj.end === 'string' &&
      typeof obj.isAvailable === 'boolean' &&
      Array.isArray(obj.reasonCodes)
    ) {
      return {
        roomLabel: obj.roomLabel,
        start: obj.start,
        end: obj.end,
        isAvailable: obj.isAvailable,
        reasonCodes: obj.reasonCodes as ReasonCode[],
      };
    }
  } catch {
    // ignore malformed JSON
  }
  return null;
}

const STATUS_WORD = (available: boolean) => (available ? 'available' : 'not available');

function okResponse(input: ExplainInput): ExplainOutput {
  if (input.isAvailable) {
    return {
      explanation: `${input.roomLabel} is ${STATUS_WORD(true)} from ${input.start} to ${input.end}, so you may request it within the allowed duration.`,
    };
  }
  return {
    explanation: `${input.roomLabel} is ${STATUS_WORD(false)} from ${input.start} to ${input.end} because ${joinReasons(input.reasonCodes)}.`,
  };
}

export function createMockAdapter(mode: MockMode): LlmAdapter {
  return {
    async explain(prompt: string): Promise<ExplainOutput> {
      switch (mode) {
        case 'ok': {
          const facts = parseFacts(prompt);
          if (!facts) {
            return { explanation: 'The room availability could not be summarized from the supplied facts.' };
          }
          return okResponse(facts);
        }
        case 'timeout':
          return new Promise<ExplainOutput>(() => {
            // never resolves
          });
        case 'error':
          throw new Error('Mock adapter: simulated backend error');
        case 'no-key':
          throw new Error('Mock adapter: no API key configured');
        case 'contradict': {
          const facts = parseFacts(prompt);
          const available = facts ? !facts.isAvailable : true;
          return {
            explanation: `${facts?.roomLabel ?? 'The room'} is ${STATUS_WORD(available)} from ${facts?.start ?? '00:00'} to ${facts?.end ?? '23:59'}, so you can book it now.`,
          };
        }
        case 'too-long': {
          const facts = parseFacts(prompt);
          const base = facts
            ? `${facts.roomLabel} is ${STATUS_WORD(facts.isAvailable)} from ${facts.start} to ${facts.end}`
            : 'The room is available';
          const padding = ' and this is a deliberately verbose explanation with a great deal of unnecessary filler text '.repeat(20);
          return { explanation: base + padding };
        }
        default:
          throw new Error(`Mock adapter: unknown mode ${mode as string}`);
      }
    },
  };
}
