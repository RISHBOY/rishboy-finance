
export type TransactionType = 'income' | 'expense';

export type PaymentMethod =
  | 'cash'
  | 'bank'
  | 'card'
  | 'ewallet'
  | 'other';

export type TransactionRecord = {
  id: string;
  type: TransactionType;
  amountMinor: number;
  description: string;
  categoryId: string;
  walletId: string;
  paymentMethod: PaymentMethod;
  date: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type BudgetRecord = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  plannedMinor: number;
  createdAt: string;
  updatedAt: string;
};

export type CategoryRecord = {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  isDefault: boolean;
};

export type WalletRecord = {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'ewallet' | 'other';
  openingBalanceMinor: number;
  createdAt: string;
};

export type FinanceSettings = {
  id: 'main';
  currency: 'LKR';
  weekStartsOn: number;
  language: 'en' | 'si';
  theme: 'dark' | 'light' | 'system';
};

export type RecurringInterval = 'weekly' | 'monthly';

export type RecurringTransactionRecord = {
  id: string;
  type: TransactionType;
  amountMinor: number;
  description: string;
  categoryId: string;
  walletId: string;
  paymentMethod: PaymentMethod;
  interval: RecurringInterval;
  nextRunDate: string;
  active: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
};
