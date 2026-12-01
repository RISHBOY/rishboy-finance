import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/database';
import { transactionSchema } from './validation';
import { isValidISODate, toLocalISODate } from '../utils/localDate';
import type { RecurringTransactionRecord } from '../types/finance';

const recurringSchema = z.object({
  type: z.enum(['income', 'expense']),
  amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  description: z.string().trim().min(1).max(120),
  categoryId: z.string().min(1),
  walletId: z.string().min(1),
  paymentMethod: z.enum(['cash', 'bank', 'card', 'ewallet', 'other']),
  interval: z.enum(['weekly', 'monthly']),
  nextRunDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  active: z.boolean().default(true),
  notes: z.string().max(1000).default('')
});

function nextDate(value: string, interval: 'weekly' | 'monthly') {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (interval === 'weekly') {
    date.setDate(date.getDate() + 7);
  } else {
    const targetMonth = date.getMonth() + 1;
    const lastDay = new Date(date.getFullYear(), targetMonth + 1, 0).getDate();
    date.setDate(1);
    date.setMonth(targetMonth);
    date.setDate(Math.min(day, lastDay));
  }
  return toLocalISODate(date);
}

export const recurringService = {
  async create(input: {
    type: 'income' | 'expense';
    amountMinor: number;
    description: string;
    categoryId: string;
    walletId: string;
    paymentMethod: 'cash' | 'bank' | 'card' | 'ewallet' | 'other';
    interval: 'weekly' | 'monthly';
    nextRunDate: string;
    notes?: string;
  }) {
    const data = recurringSchema.parse({ ...input, active: true, notes: input.notes ?? '' });
    if (!isValidISODate(data.nextRunDate)) throw new Error('Invalid first run date.');
    const [category, wallet] = await Promise.all([
      db.categories.get(data.categoryId),
      db.wallets.get(data.walletId)
    ]);
    if (!category || category.type !== data.type) throw new Error('Select a category that matches the transaction type.');
    if (!wallet) throw new Error('Wallet not found.');

    const now = new Date().toISOString();
    const record: RecurringTransactionRecord = {
      id: uuidv4(), ...data, createdAt: now, updatedAt: now
    };
    await db.recurringTransactions.add(record);
    return record;
  },

  async getAll() {
    return db.recurringTransactions.orderBy('nextRunDate').toArray();
  },

  async setActive(id: string, active: boolean) {
    const item = await db.recurringTransactions.get(id);
    if (!item) throw new Error('Recurring transaction not found.');
    await db.recurringTransactions.update(id, { active, updatedAt: new Date().toISOString() });
  },

  async delete(id: string) {
    await db.recurringTransactions.delete(id);
  },

  async processDue() {
    const today = toLocalISODate();
    return db.transaction('rw', db.recurringTransactions, db.transactions, db.categories, db.wallets, async () => {
      const dueItems = await db.recurringTransactions
        .filter(item => item.active && item.nextRunDate <= today)
        .toArray();
      let createdCount = 0;
      const now = new Date().toISOString();

      for (const item of dueItems) {
        const [category, wallet] = await Promise.all([
          db.categories.get(item.categoryId),
          db.wallets.get(item.walletId)
        ]);
        if (!category || category.type !== item.type || !wallet) {
          // Keep invalid schedules paused so startup is not blocked or data silently lost.
          await db.recurringTransactions.update(item.id, { active: false, updatedAt: now });
          continue;
        }

        let runDate = item.nextRunDate;
        let count = 0;
        while (runDate <= today && count < 120) {
          const validated = transactionSchema.parse({
            type: item.type,
            amountMinor: item.amountMinor,
            description: item.description,
            categoryId: item.categoryId,
            walletId: item.walletId,
            paymentMethod: item.paymentMethod,
            date: runDate,
            notes: item.notes
          });
          await db.transactions.add({
            id: uuidv4(),
            ...validated,
            createdAt: now,
            updatedAt: now
          });
          createdCount += 1;
          count += 1;
          runDate = nextDate(runDate, item.interval);
        }
        await db.recurringTransactions.update(item.id, {
          nextRunDate: runDate,
          updatedAt: now
        });
      }
      return createdCount;
    });
  }
};
