
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/database';
import { transactionSchema } from './validation';
import { toMinorUnits } from '../utils/money';
import type {
  TransactionRecord,
  TransactionType,
  PaymentMethod
} from '../types/finance';

type TransactionInput = {
  type: TransactionType;
  amount: number;
  description: string;
  categoryId: string;
  walletId: string;
  paymentMethod: PaymentMethod;
  date: string;
  notes?: string;
};

function validateCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

export const transactionService = {
  async create(input: TransactionInput): Promise<TransactionRecord> {
    if (!validateCalendarDate(input.date)) {
      throw new Error('Invalid transaction date');
    }

    const amountMinor = toMinorUnits(input.amount);

    const validated = transactionSchema.parse({
      type: input.type,
      amountMinor,
      description: input.description,
      categoryId: input.categoryId,
      walletId: input.walletId,
      paymentMethod: input.paymentMethod,
      date: input.date,
      notes: input.notes ?? ''
    });

    const [category, wallet] = await Promise.all([
      db.categories.get(validated.categoryId),
      db.wallets.get(validated.walletId)
    ]);

    if (!category || category.type !== validated.type) {
      throw new Error('Invalid category for transaction type');
    }

    if (!wallet) {
      throw new Error('Wallet not found');
    }

    const now = new Date().toISOString();

    const record: TransactionRecord = {
      id: uuidv4(),
      ...validated,
      createdAt: now,
      updatedAt: now
    };

    await db.transactions.add(record);
    window.dispatchEvent(new Event('finance-data-changed'));
    return record;
  },

  async update(
    id: string,
    input: TransactionInput
  ): Promise<TransactionRecord> {
    if (!validateCalendarDate(input.date)) {
      throw new Error('Invalid transaction date');
    }

    const amountMinor = toMinorUnits(input.amount);

    const validated = transactionSchema.parse({
      ...input,
      amountMinor,
      notes: input.notes ?? ''
    });

    const existing = await db.transactions.get(id);

    if (!existing) {
      throw new Error('Transaction not found');
    }

    const [category, wallet] = await Promise.all([
      db.categories.get(validated.categoryId),
      db.wallets.get(validated.walletId)
    ]);

    if (!category || category.type !== validated.type) {
      throw new Error('Invalid category');
    }

    if (!wallet) {
      throw new Error('Wallet not found');
    }

    const updated: TransactionRecord = {
      id,
      ...validated,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString()
    };

    await db.transactions.put(updated);
    window.dispatchEvent(new Event('finance-data-changed'));
    return updated;
  },

  async delete(id: string): Promise<void> {
    const existing = await db.transactions.get(id);

    if (!existing) {
      throw new Error('Transaction not found');
    }

    await db.transactions.delete(id);
    window.dispatchEvent(new Event('finance-data-changed'));
  },

  async getAll() {
    return db.transactions.orderBy('date').reverse().toArray();
  },

  async getById(id: string) {
    return db.transactions.get(id);
  }
};
