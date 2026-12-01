import { db } from '../database/database';
import type { BudgetRecord } from '../types/finance';
import { budgetSchema } from './validation';
import { v4 as uuidv4 } from 'uuid';
import { isValidISODate } from '../utils/localDate';

export const budgetService = {
  async create(input: {
    name: string;
    startDate: string;
    endDate: string;
    plannedMinor: number;
  }): Promise<BudgetRecord> {
    const validated = budgetSchema.parse(input);
    if (!isValidISODate(validated.startDate) || !isValidISODate(validated.endDate)) {
      throw new Error('Invalid budget dates');
    }

    const overlapping = await db.budgets
      .filter(b => b.startDate <= validated.endDate && b.endDate >= validated.startDate)
      .count();

    if (overlapping > 0) throw new Error('Budget dates overlap an existing budget');

    const now = new Date().toISOString();
    const record: BudgetRecord = {
      id: uuidv4(),
      ...validated,
      createdAt: now,
      updatedAt: now
    };
    await db.budgets.add(record);
    window.dispatchEvent(new Event('finance-data-changed'));
    return record;
  },

  async update(id: string, input: {
    name: string;
    startDate: string;
    endDate: string;
    plannedMinor: number;
  }) {
    const validated = budgetSchema.parse(input);
    if (!isValidISODate(validated.startDate) || !isValidISODate(validated.endDate)) {
      throw new Error('Invalid budget dates');
    }

    const existing = await db.budgets.get(id);
    if (!existing) throw new Error('Budget not found');

    const overlapping = await db.budgets
      .filter(b => b.id !== id &&
        b.startDate <= validated.endDate &&
        b.endDate >= validated.startDate)
      .count();

    if (overlapping > 0) throw new Error('Budget overlaps another budget');

    const updated: BudgetRecord = {
      id,
      ...validated,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString()
    };
    await db.budgets.put(updated);
    window.dispatchEvent(new Event('finance-data-changed'));
    return updated;
  },

  async delete(id: string) {
    await db.budgets.delete(id);
    window.dispatchEvent(new Event('finance-data-changed'));
  },

  async getAll() {
    return db.budgets.orderBy('startDate').reverse().toArray();
  },

  async getSummary(id: string) {
    const budget = await db.budgets.get(id);
    if (!budget) throw new Error('Budget not found');

    const transactions = await db.transactions
      .where('date')
      .between(budget.startDate, budget.endDate, true, true)
      .filter(t => t.type === 'expense')
      .toArray();

    const spentMinor = transactions.reduce((total, t) => total + t.amountMinor, 0);
    const remainingMinor = budget.plannedMinor - spentMinor;

    return {
      budget,
      plannedMinor: budget.plannedMinor,
      spentMinor,
      remainingMinor,
      overspentMinor: Math.max(0, -remainingMinor),
      percentageUsed: budget.plannedMinor > 0
        ? (spentMinor / budget.plannedMinor) * 100
        : 0,
      transactionCount: transactions.length
    };
  }
};
