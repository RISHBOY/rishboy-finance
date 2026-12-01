
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/database';
import type {
  SavingsGoal,
  SavingsTransaction
} from '../types/debt';

export const savingsService = {
  async create(input: {
    name: string;
    targetMinor: number;
    targetDate: string;
    notes?: string;
  }): Promise<SavingsGoal> {
    if (!input.name.trim() || input.name.length > 100) {
      throw new Error('Invalid savings goal name');
    }

    if (!Number.isSafeInteger(input.targetMinor) ||
        input.targetMinor <= 0) {
      throw new Error('Invalid target amount');
    }

    const date = new Date(`${input.targetDate}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== input.targetDate) {
      throw new Error('Invalid target date');
    }

    const goal: SavingsGoal = {
      id: uuidv4(),
      name: input.name.trim(),
      targetMinor: input.targetMinor,
      targetDate: input.targetDate,
      notes: input.notes ?? '',
      createdAt: new Date().toISOString()
    };

    await db.savingsGoals.add(goal);
    window.dispatchEvent(new Event('finance-data-changed'));
    return goal;
  },

  async addTransaction(input: {
    goalId: string;
    type: 'deposit' | 'withdrawal';
    amountMinor: number;
    date: string;
    notes?: string;
  }): Promise<SavingsTransaction> {
    if (!Number.isSafeInteger(input.amountMinor) ||
        input.amountMinor <= 0) {
      throw new Error('Invalid savings amount');
    }

    const date = new Date(`${input.date}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== input.date) {
      throw new Error('Invalid transaction date');
    }

    const savedTransaction = await db.transaction(
      'rw',
      db.savingsGoals,
      db.savingsTransactions,
      async () => {
        const goal = await db.savingsGoals.get(input.goalId);

        if (!goal) {
          throw new Error('Savings goal not found');
        }

        const previous = await db.savingsTransactions
          .where('goalId')
          .equals(input.goalId)
          .toArray();

        const balance = previous.reduce(
          (sum, item) =>
            sum + (item.type === 'deposit'
              ? item.amountMinor
              : -item.amountMinor),
          0
        );

        if (
          input.type === 'withdrawal' &&
          input.amountMinor > balance
        ) {
          throw new Error('Withdrawal exceeds saved amount');
        }

        const record: SavingsTransaction = {
          id: uuidv4(),
          ...input,
          notes: input.notes ?? ''
        };

        await db.savingsTransactions.add(record);
        return record;
      }
    );
    window.dispatchEvent(new Event('finance-data-changed'));
    return savedTransaction;
  },

  async getAll() {
    const goals = await db.savingsGoals.toArray();

    return Promise.all(
      goals.map(async goal => {
        const transactions = await db.savingsTransactions
          .where('goalId')
          .equals(goal.id)
          .toArray();

        const savedMinor = transactions.reduce(
          (sum, item) =>
            sum + (item.type === 'deposit'
              ? item.amountMinor
              : -item.amountMinor),
          0
        );

        return {
          goal,
          transactions,
          savedMinor,
          remainingMinor: Math.max(
            0,
            goal.targetMinor - savedMinor
          ),
          progress: Math.min(
            100,
            savedMinor / goal.targetMinor * 100
          )
        };
      })
    );
  },

  async delete(id: string) {
    await db.transaction(
      'rw',
      db.savingsGoals,
      db.savingsTransactions,
      async () => {
        await db.savingsTransactions
          .where('goalId')
          .equals(id)
          .delete();

        await db.savingsGoals.delete(id);
      }
    );
    window.dispatchEvent(new Event('finance-data-changed'));
  }
};
