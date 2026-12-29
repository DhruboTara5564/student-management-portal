import { describe, expect, it } from 'vitest';
import { toId } from '../../backend/src/util/id';

describe('toId', () => {
  it('turns a plain integer string into a number', () => {
    expect(toId('1')).toBe(1);
    expect(toId('42')).toBe(42);
  });

  it('ignores leading zeros', () => {
    expect(toId('007')).toBe(7);
    expect(toId('0')).toBe(0);
  });

  it('maps anything that is not a plain integer to 0', () => {
    expect(toId('')).toBe(0);
    expect(toId('abc')).toBe(0);
    expect(toId('-1')).toBe(0);
    expect(toId('1.5')).toBe(0);
    expect(toId('12abc')).toBe(0);
    expect(toId(' 5')).toBe(0);
    expect(toId('5 ')).toBe(0);
  });

  it('reads a single-item array as its only value', () => {
    expect(toId(['3'])).toBe(3);
  });

  it('maps an array with more than one item to 0', () => {
    expect(toId(['1', '2'])).toBe(0);
  });
});