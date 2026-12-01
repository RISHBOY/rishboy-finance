import { describe, expect, it } from 'vitest';
import { splitAmountEqually } from './debtSplit';

describe('splitAmountEqually', () => {
  it('splits evenly across two people', () => {
    expect(splitAmountEqually(100000, 2)).toEqual([50000, 50000]);
  });

  it('splits evenly across five people', () => {
    expect(splitAmountEqually(100000, 5)).toEqual([20000, 20000, 20000, 20000, 20000]);
  });

  it('distributes leftover cents without losing money', () => {
    const shares = splitAmountEqually(10001, 3);
    expect(shares).toEqual([3334, 3334, 3333]);
    expect(shares.reduce((sum, share) => sum + share, 0)).toBe(10001);
  });

  it('rejects invalid amounts and participant counts', () => {
    expect(() => splitAmountEqually(0, 2)).toThrow();
    expect(() => splitAmountEqually(100, 0)).toThrow();
    expect(() => splitAmountEqually(1, 2)).toThrow();
    expect(() => splitAmountEqually(100, 101)).toThrow();
  });
});
