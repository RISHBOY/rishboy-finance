export function splitAmountEqually(totalMinor: number, count: number): number[] {
  if (!Number.isSafeInteger(totalMinor) || totalMinor <= 0) {
    throw new Error('Enter a valid amount greater than zero.');
  }
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error('Select between 1 and 100 people.');
  }
  if (totalMinor < count) {
    throw new Error('The total amount is too small to give every selected person at least LKR 0.01.');
  }
  const base = Math.floor(totalMinor / count);
  const remainder = totalMinor % count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}
