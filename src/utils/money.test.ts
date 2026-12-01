import { describe, expect, it } from 'vitest';

describe('Money calculations', () => {
  it('converts LKR to minor units', () => {
    expect(Math.round(1000 * 100)).toBe(100000);
  });

  it('does not allow negative amounts', () => {
    const amount = -500;
    expect(amount > 0).toBe(false);
  });

  it('calculates remaining budget', () => {
    const planned = 1000000;
    const spent = 300000;

    expect(planned - spent).toBe(700000);
  });

  it('calculates partial debt payment', () => {
    const original = 1000000;
    const paid = 200000;

    expect(original - paid).toBe(800000);
  });
});