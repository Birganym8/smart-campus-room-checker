import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { explainAvailability, fallbackExplanation } from './explainAvailability';
import { createMockAdapter } from './mockAdapter';
import { buildPrompt, SYSTEM_INSTRUCTION, PROMPT_VARIANTS } from './prompt';
import { validateExplainInput } from './validateInput';
import { validateExplanation } from './validateOutput';
import type { ExplainInput } from './types';
import { checkAvailability } from '../bookingRules';
import type { Room, Booking } from '../../types';

const NOW = 480;

const openRoom: Room = { id: 'r1', name: 'Room A', building: 'B', capacity: 10, equipment: [], blocked: false, bookings: [] };
const bookings: Booking[] = [{ id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'A', purpose: 'Lecture' }];

const availableInput: ExplainInput = {
  roomLabel: 'Room A',
  start: '11:40',
  end: '12:40',
  isAvailable: true,
  reasonCodes: [],
};
const overlapInput: ExplainInput = {
  roomLabel: 'Room A',
  start: '10:30',
  end: '11:30',
  isAvailable: false,
  reasonCodes: ['OVERLAP'],
};
const blockedInput: ExplainInput = {
  roomLabel: 'Room B',
  start: '11:40',
  end: '12:40',
  isAvailable: false,
  reasonCodes: ['BLOCKED'],
};
const invalidTimeInput: ExplainInput = {
  roomLabel: 'Room A',
  start: '12:40',
  end: '11:40',
  isAvailable: false,
  reasonCodes: ['INVALID_TIME'],
};
const pastTimeInput: ExplainInput = {
  roomLabel: 'Room A',
  start: '06:40',
  end: '07:40',
  isAvailable: false,
  reasonCodes: ['PAST_TIME'],
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function run(input: ExplainInput, mode: Parameters<typeof createMockAdapter>[0], timeoutMs = 3000) {
  const p = explainAvailability(input, createMockAdapter(mode), { timeoutMs });
  return { promise: p, tick: async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); } };
}

describe('prompt', () => {
  it('exposes SYSTEM_INSTRUCTION', () => {
    expect(SYSTEM_INSTRUCTION.length).toBeGreaterThan(0);
  });

  it('has three variants with C in use', () => {
    expect(PROMPT_VARIANTS.length).toBe(3);
    const inUse = PROMPT_VARIANTS.filter((v) => v.inUse);
    expect(inUse.length).toBe(1);
    expect(inUse[0].id).toBe('C');
  });

  it('buildPrompt includes structured facts', () => {
    const prompt = buildPrompt(overlapInput);
    expect(prompt).toContain(overlapInput.roomLabel);
    expect(prompt).toContain(overlapInput.start);
    expect(prompt).toContain(overlapInput.end);
    expect(prompt).toContain('OVERLAP');
  });
});

describe('validateExplainInput', () => {
  it('accepts a valid available input', () => {
    expect(validateExplainInput(availableInput)).toBe(true);
  });
  it('rejects an empty room label', () => {
    expect(validateExplainInput({ ...availableInput, roomLabel: '   ' })).toBe(false);
  });
  it('rejects a room label longer than 60 chars', () => {
    expect(validateExplainInput({ ...availableInput, roomLabel: 'x'.repeat(61) })).toBe(false);
  });
  it('rejects a malformed time', () => {
    expect(validateExplainInput({ ...availableInput, start: '99:99' })).toBe(false);
    expect(validateExplainInput({ ...availableInput, end: '7:00' })).toBe(false);
  });
  it('rejects end <= start', () => {
    expect(validateExplainInput({ ...availableInput, start: '12:00', end: '12:00' })).toBe(false);
    expect(validateExplainInput({ ...availableInput, start: '12:30', end: '12:00' })).toBe(false);
  });
  it('rejects an unknown reason code', () => {
    expect(validateExplainInput({ ...availableInput, reasonCodes: ['NOPE'] as unknown as ExplainInput['reasonCodes'] })).toBe(false);
  });
  it('rejects duplicate reason codes', () => {
    expect(validateExplainInput({ ...availableInput, isAvailable: false, reasonCodes: ['OVERLAP', 'OVERLAP'] })).toBe(false);
  });
  it('rejects inconsistent isAvailable/reasonCodes', () => {
    expect(validateExplainInput({ ...availableInput, isAvailable: false, reasonCodes: [] })).toBe(false);
    expect(validateExplainInput({ ...availableInput, isAvailable: true, reasonCodes: ['OVERLAP'] })).toBe(false);
  });
});

describe('validateExplanation', () => {
  it('rejects non-string', () => {
    expect(validateExplanation({ explanation: 5 as unknown as string }, availableInput).ok).toBe(false);
  });
  it('rejects empty', () => {
    expect(validateExplanation({ explanation: '   ' }, availableInput).ok).toBe(false);
  });
  it('rejects more than 2 sentences', () => {
    expect(validateExplanation({ explanation: 'One. Two. Three.' }, availableInput).ok).toBe(false);
  });
  it('rejects more than 300 chars', () => {
    expect(validateExplanation({ explanation: 'x'.repeat(301) }, availableInput).ok).toBe(false);
  });
  it('rejects contradiction when unavailable says available', () => {
    const r = validateExplanation({ explanation: 'Room A is available from 10:30 to 11:30.' }, overlapInput);
    expect(r.ok).toBe(false);
  });
  it('rejects a mixed-claim output for an unavailable input (C1 regression)', () => {
    const r = validateExplanation(
      { explanation: 'Room A is not available from 10:30 to 11:30, but it is available later.' },
      overlapInput,
    );
    expect(r.ok).toBe(false);
    expect(r.ok === false && r.reason).toBe('contradicts-status');
  });
  it('accepts a clean unavailable explanation with the overlap reason (C1 regression)', () => {
    const r = validateExplanation(
      { explanation: 'Room A is not available from 10:30 to 11:30 because it overlaps with an existing booking.' },
      overlapInput,
    );
    expect(r.ok).toBe(true);
  });
  it('rejects contradiction when available says unavailable', () => {
    const r = validateExplanation({ explanation: 'Room A is not available from 11:40 to 12:40.' }, availableInput);
    expect(r.ok).toBe(false);
  });
  it('rejects invented times', () => {
    const r = validateExplanation({ explanation: 'Room A is available from 09:00 to 10:00.' }, availableInput);
    expect(r.ok).toBe(false);
  });
  it('accepts a clean explanation using supplied times', () => {
    const r = validateExplanation({ explanation: 'Room A is available from 11:40 to 12:40.' }, availableInput);
    expect(r.ok).toBe(true);
  });
});

describe('explainAvailability', () => {
  it('returns an AI explanation for an available room', async () => {
    const { promise, tick } = run(availableInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('ai');
    expect(r.text.length).toBeGreaterThan(0);
  });

  it('returns an AI explanation for an overlap', async () => {
    const { promise, tick } = run(overlapInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('ai');
    expect(r.text).toContain('overlap');
  });

  it('returns an AI explanation for a blocked room', async () => {
    const { promise, tick } = run(blockedInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('ai');
    expect(r.text.toLowerCase()).toContain('blocked');
  });

  it('invalid time (end before start) -> fallback', async () => {
    const { promise, tick } = run(invalidTimeInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('past time (valid times, PAST_TIME code) -> ai', async () => {
    const { promise, tick } = run(pastTimeInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('ai');
    expect(r.text.toLowerCase()).toContain('past');
  });

  it('empty room label -> fallback', async () => {
    const { promise, tick } = run({ ...availableInput, roomLabel: '   ' } as ExplainInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('overly long room label -> fallback', async () => {
    const { promise, tick } = run({ ...availableInput, roomLabel: 'x'.repeat(61) } as ExplainInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('malformed time -> fallback', async () => {
    const { promise, tick } = run({ ...availableInput, start: '99:99' } as ExplainInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('timeout -> fallback', async () => {
    const { promise, tick } = run(availableInput, 'timeout', 100);
    await tick(150);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('adapter error -> fallback', async () => {
    const { promise, tick } = run(availableInput, 'error');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('no key -> fallback', async () => {
    const { promise, tick } = run(availableInput, 'no-key');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('contradicting output rejected -> fallback', async () => {
    const { promise, tick } = run(availableInput, 'contradict');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('too-long output rejected -> fallback', async () => {
    const { promise, tick } = run(availableInput, 'too-long');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('fallback');
  });

  it('invented time rejected -> fallback', async () => {
    const adapter = {
      async explain(): Promise<{ explanation: string }> {
        return { explanation: 'Room A is available from 09:00 to 09:30.' };
      },
    };
    const p = explainAvailability(availableInput, adapter, { timeoutMs: 3000 });
    await vi.advanceTimersByTimeAsync(50);
    const r = await p;
    expect(r.source).toBe('fallback');
  });

  it('does not mutate the input', async () => {
    const snapshot = JSON.stringify(availableInput);
    const { promise, tick } = run(availableInput, 'ok');
    await tick(50);
    await promise;
    expect(JSON.stringify(availableInput)).toBe(snapshot);
  });

  it('checkAvailability result is identical before and after explaining', async () => {
    const before = checkAvailability(openRoom, bookings, 700, 760, NOW);
    const { promise, tick } = run(availableInput, 'ok');
    await tick(50);
    await promise;
    const after = checkAvailability(openRoom, bookings, 700, 760, NOW);
    expect(after).toEqual(before);
  });

  it('fallbackExplanation is deterministic and reflects the reason code', () => {
    const a = fallbackExplanation(availableInput);
    const b = fallbackExplanation(availableInput);
    expect(a).toBe(b);
    expect(a).toContain(availableInput.roomLabel);
    const o = fallbackExplanation(overlapInput);
    expect(o.toLowerCase()).toContain('overlap');
  });

  it('C2 regression: blocked room with 130-min slot yields both codes and both are explained (mock)', async () => {
    const blockedRoom130: Room = {
      id: 'r2', name: 'Room B', building: 'B', capacity: 10, equipment: [],
      blocked: true, blockedReason: 'Maintenance', bookings: [],
    };
    const res = checkAvailability(blockedRoom130, [], 700, 830, NOW);
    expect(res.reasonCodes).toEqual(['TOO_LONG', 'BLOCKED']);
    const multiInput: ExplainInput = {
      roomLabel: 'Room B',
      start: '11:40',
      end: '13:50',
      isAvailable: false,
      reasonCodes: res.reasonCodes,
    };
    expect(validateExplainInput(multiInput)).toBe(true);
    const { promise, tick } = run(multiInput, 'ok');
    await tick(50);
    const r = await promise;
    expect(r.source).toBe('ai');
    const lower = r.text.toLowerCase();
    expect(lower).toContain('duration');
    expect(lower).toContain('blocked');
    expect(validateExplanation({ explanation: r.text }, multiInput).ok).toBe(true);
  });

  it('C2 regression: fallback mentions both reasons for multiple codes', () => {
    const multiInput: ExplainInput = {
      roomLabel: 'Room B',
      start: '11:40',
      end: '13:50',
      isAvailable: false,
      reasonCodes: ['TOO_LONG', 'BLOCKED'],
    };
    const text = fallbackExplanation(multiInput);
    const lower = text.toLowerCase();
    expect(lower).toContain('duration');
    expect(lower).toContain('blocked');
    expect(validateExplanation({ explanation: text }, multiInput).ok).toBe(true);
  });
});
