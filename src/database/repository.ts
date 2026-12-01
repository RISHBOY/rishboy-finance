
import { db } from './database';

import type {
  TransactionRecord,
  BudgetRecord,
  CategoryRecord,
  WalletRecord
} from '../types/finance';

export const repository = {
  transactions: {
    async getAll() {
      return db.transactions.orderBy('date').reverse().toArray();
    },

    async getById(id: string) {
      return db.transactions.get(id);
    },

    async add(record: TransactionRecord) {
      await db.transactions.add(record);
    },

    async update(record: TransactionRecord) {
      await db.transactions.put(record);
    },

    async remove(id: string) {
      await db.transactions.delete(id);
    },

    async getBetween(start: string, end: string) {
      return db.transactions
        .where('date')
        .between(start, end, true, true)
        .toArray();
    }
  },

  budgets: {
    async getAll() {
      return db.budgets.orderBy('startDate').reverse().toArray();
    },

    async add(record: BudgetRecord) {
      await db.budgets.add(record);
    },

    async update(record: BudgetRecord) {
      await db.budgets.put(record);
    },

    async getById(id: string) {
      return db.budgets.get(id);
    },

    async remove(id: string) {
      await db.budgets.delete(id);
    }
  },

  categories: {
    async getAll() {
      return db.categories.toArray();
    },

    async getById(id: string) {
      return db.categories.get(id);
    },

    async add(record: CategoryRecord) {
      await db.categories.add(record);
    }
  },

  wallets: {
    async getAll() {
      return db.wallets.toArray();
    },

    async getById(id: string) {
      return db.wallets.get(id);
    },

    async add(record: WalletRecord) {
      await db.wallets.add(record);
    }
  }
};
