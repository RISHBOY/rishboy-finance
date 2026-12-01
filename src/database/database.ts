import Dexie, { type Table } from 'dexie';
import type {
  DebtRecord,
  DebtPayment,
  SavingsGoal,
  SavingsTransaction
} from '../types/debt';

import type {
  TransactionRecord,
  BudgetRecord,
  CategoryRecord,
  WalletRecord,
  FinanceSettings,
  RecurringTransactionRecord
} from '../types/finance';

import type {
  Wallet,
  WalletTransfer
} from '../types/wallet';

export class FinanceDatabase extends Dexie {
  transactions!: Table<TransactionRecord, string>;
  budgets!: Table<BudgetRecord, string>;
  categories!: Table<CategoryRecord, string>;
  wallets!: Table<WalletRecord | Wallet, string>;
  settings!: Table<FinanceSettings, string>;

  debts!: Table<DebtRecord, string>;
  debtPayments!: Table<DebtPayment, string>;
  savingsGoals!: Table<SavingsGoal, string>;
  savingsTransactions!: Table<SavingsTransaction, string>;

  walletTransfers!: Table<WalletTransfer, string>;
  recurringTransactions!: Table<RecurringTransactionRecord, string>;

  constructor() {
    super('MyFinanceDB');

    this.version(1).stores({
      transactions:
        'id, type, date, categoryId, walletId, createdAt',

      budgets:
        'id, startDate, endDate',

      categories:
        'id, type, name',

      wallets:
        'id, name, type',

      settings:
        'id'
    });

    this.version(2).stores({
      transactions: 'id, type, date, categoryId, walletId, createdAt',
      budgets: 'id, startDate, endDate',
      categories: 'id, type, name',
      wallets: 'id, name, type',
      settings: 'id',

      debts: 'id, direction, personName, dueDate, dateCreated',
      debtPayments: 'id, debtId, paymentDate',
      savingsGoals: 'id, name, targetDate',
      savingsTransactions: 'id, goalId, date'
    });

    this.version(3).stores({
      transactions: 'id, type, date, categoryId, walletId, createdAt',
      budgets: 'id, startDate, endDate',
      categories: 'id, type, name',
      wallets: 'id, name, type',
      settings: 'id',

      debts: 'id, direction, personName, dueDate, dateCreated',
      debtPayments: 'id, debtId, paymentDate',
      savingsGoals: 'id, name, targetDate',
      savingsTransactions: 'id, goalId, date',

      walletTransfers:
        'id, fromWalletId, toWalletId, date, createdAt'
    });

    this.version(4).stores({
      transactions: 'id, type, date, categoryId, walletId, createdAt',
      budgets: 'id, startDate, endDate',
      categories: 'id, type, name',
      wallets: 'id, name, type',
      settings: 'id',
      debts: 'id, direction, personName, dueDate, dateCreated',
      debtPayments: 'id, debtId, paymentDate',
      savingsGoals: 'id, name, targetDate',
      savingsTransactions: 'id, goalId, date',
      walletTransfers: 'id, fromWalletId, toWalletId, date, createdAt',
      recurringTransactions: 'id, type, nextRunDate, interval, active, createdAt'
    });
  }
}

export const db = new FinanceDatabase();