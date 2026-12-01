
export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Invalid money amount');
  }

  return Math.round((amount + Number.EPSILON) * 100);
}

export function fromMinorUnits(amount: number): number {
  if (!Number.isSafeInteger(amount)) {
    throw new Error('Invalid minor unit amount');
  }

  return amount / 100;
}

export function formatMoney(amountMinor: number): string {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new Error('Invalid amount');
  }

  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amountMinor / 100);
}

export function addMoney(a: number, b: number): number {
  const result = a + b;

  if (!Number.isSafeInteger(result)) {
    throw new Error('Money calculation overflow');
  }

  return result;
}
