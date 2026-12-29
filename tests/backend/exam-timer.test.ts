import { describe, expect, it } from 'vitest';
import { SUBMIT_GRACE_SECONDS, notOpenYet, remainingSeconds } from '../../backend/src/util/exam-timer';

const startsAt = '2026-12-20T10:00:00.000Z';
const endsAt = '2026-12-20T11:00:00.000Z';
const start = Date.parse(startsAt);
const end = Date.parse(endsAt);

describe('notOpenYet', () => {
  it('is false when there is no start time', () => {
    expect(notOpenYet(null, start - 60_000)).toBe(false);
  });

  it('is true 1ms before the start', () => {
    expect(notOpenYet(startsAt, start - 1)).toBe(true);
  });

  it('is false at the start and after it', () => {
    expect(notOpenYet(startsAt, start)).toBe(false);
    expect(notOpenYet(startsAt, start + 1)).toBe(false);
  });
});

describe('remainingSeconds', () => {
  it('returns null when there is no end time', () => {
    expect(remainingSeconds(null, start)).toBeNull();
  });

  it('floors to whole seconds', () => {
    expect(remainingSeconds(endsAt, end - 90_000)).toBe(90);
    expect(remainingSeconds(endsAt, end - 1_500)).toBe(1);
    expect(remainingSeconds(endsAt, end - 999)).toBe(0);
  });

  it('is 0 at the end', () => {
    expect(remainingSeconds(endsAt, end)).toBe(0);
  });

  it('goes negative after the end', () => {
    expect(remainingSeconds(endsAt, end + 1)).toBe(-1);
    expect(remainingSeconds(endsAt, end + 30_000)).toBe(-30);
  });
});

it('SUBMIT_GRACE_SECONDS is 60', () => {
  expect(SUBMIT_GRACE_SECONDS).toBe(60);
});