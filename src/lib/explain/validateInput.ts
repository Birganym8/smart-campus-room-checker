import type { ExplainInput } from './types';
import { KNOWN_REASON_CODES } from './types';
import type { ReasonCode } from '../../types';

const TIME_RE = /^(\d{2}):(\d{2})$/;

function parseTime(time: string): number | null {
  const match = TIME_RE.exec(time);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function validateExplainInput(input: unknown): input is ExplainInput {
  if (typeof input !== 'object' || input === null) return false;
  const obj = input as Record<string, unknown>;
  if (typeof obj.roomLabel !== 'string') return false;
  if (obj.roomLabel.trim() === '') return false;
  if (obj.roomLabel.length > 60) return false;
  if (typeof obj.start !== 'string' || typeof obj.end !== 'string') return false;
  const startM = parseTime(obj.start);
  const endM = parseTime(obj.end);
  if (startM === null || endM === null) return false;
  if (endM <= startM) return false;
  if (typeof obj.isAvailable !== 'boolean') return false;
  if (!Array.isArray(obj.reasonCodes)) return false;
  if (obj.reasonCodes.some((c) => typeof c !== 'string' || !KNOWN_REASON_CODES.has(c as ReasonCode))) return false;
  const codes = obj.reasonCodes as ReasonCode[];
  if (new Set(codes).size !== codes.length) return false;
  const available = codes.length === 0;
  if (obj.isAvailable !== available) return false;
  return true;
}

export const REASON_CODES_LIST = Array.from(KNOWN_REASON_CODES) as ReasonCode[];
