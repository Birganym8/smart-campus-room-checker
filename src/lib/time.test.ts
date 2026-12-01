import { describe, it, expect } from 'vitest';
import { nextCurrentTime } from './time';

describe('nextCurrentTime', () => {
  it('returns the parsed value for a valid time string', () => {
    expect(nextCurrentTime('09:30', 480)).toBe(570);
  });

  it('keeps the previous value when the input is invalid', () => {
    expect(nextCurrentTime('', 600)).toBe(600);
    expect(nextCurrentTime('25:00', 600)).toBe(600);
    expect(nextCurrentTime('12:99', 600)).toBe(600);
    expect(nextCurrentTime('abc', 600)).toBe(600);
  });

  it('does not fall back to 0 when the field is cleared', () => {
    expect(nextCurrentTime('', 750)).toBe(750);
  });
});
