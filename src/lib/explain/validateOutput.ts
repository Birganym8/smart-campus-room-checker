import type { ExplainInput, ExplainOutput } from './types';

const MAX_CHARS = 300;
const MAX_SENTENCES = 2;

const TIME_RE = /\b(\d{1,2}):(\d{2})\b/g;

function countSentences(text: string): number {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  return sentences.length;
}

function normalizeTime(h: number, m: number): string {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function extractTimes(text: string): Set<string> {
  const found = new Set<string>();
  for (const match of text.matchAll(TIME_RE)) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      found.add(normalizeTime(h, m));
    }
  }
  return found;
}

export type ValidationFailure =
  | 'not-string'
  | 'empty'
  | 'too-long'
  | 'too-many-sentences'
  | 'contradicts-status'
  | 'invented-time';

export function validateExplanation(output: ExplainOutput, input: ExplainInput): { ok: true } | { ok: false; reason: ValidationFailure } {
  if (typeof output.explanation !== 'string') return { ok: false, reason: 'not-string' };
  const text = output.explanation.trim();
  if (text === '') return { ok: false, reason: 'empty' };
  if (text.length > MAX_CHARS) return { ok: false, reason: 'too-long' };
  if (countSentences(text) > MAX_SENTENCES) return { ok: false, reason: 'too-many-sentences' };

  const lower = text.toLowerCase();
  if (input.isAvailable) {
    if (/\b(unavailable|not available|cannot|can't|denied|occupied|booked)\b/.test(lower)) {
      return { ok: false, reason: 'contradicts-status' };
    }
  } else {
    // For an unavailable result, strip negated phrases first, then reject any
    // positive availability claim that remains.
    const negationRe = /\b(not available|unavailable|not free)\b/g;
    const stripped = lower.replace(negationRe, ' ');
    const hasPositiveAvailable = /\bavailable\b/.test(stripped);
    const hasPositiveFree = /\b(is|are|was|were|'s)\s+free\b/.test(stripped) || /\bfree\s+(for|to)\b/.test(stripped);
    const hasPositiveAction = /\b(you may|you can book|go ahead)\b/.test(stripped);
    if (hasPositiveAvailable || hasPositiveFree || hasPositiveAction) {
      return { ok: false, reason: 'contradicts-status' };
    }
  }

  const allowedTimes = new Set<string>([input.start, input.end]);
  const present = extractTimes(text);
  for (const t of present) {
    if (!allowedTimes.has(t)) {
      return { ok: false, reason: 'invented-time' };
    }
  }

  return { ok: true };
}
