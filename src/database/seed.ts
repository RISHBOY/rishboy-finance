
import { db } from './database';
import type { CategoryRecord, FinanceSettings, WalletRecord } from '../types/finance';

const categories: CategoryRecord[] = [
  { id: 'expense-food', name: 'Food', type: 'expense', color: '#F59E0B', icon: 'utensils', isDefault: true },
  { id: 'expense-transport', name: 'Transport', type: 'expense', color: '#3B82F6', icon: 'car', isDefault: true },
  { id: 'expense-education', name: 'Education', type: 'expense', color: '#8B5CF6', icon: 'book', isDefault: true },
  { id: 'expense-shopping', name: 'Shopping', type: 'expense', color: '#EC4899', icon: 'shopping-bag', isDefault: true },
  { id: 'expense-bills', name: 'Bills', type: 'expense', color: '#EF4444', icon: 'receipt', isDefault: true },
  { id: 'expense-entertainment', name: 'Entertainment', type: 'expense', color: '#06B6D4', icon: 'gamepad', isDefault: true },
  { id: 'expense-health', name: 'Health', type: 'expense', color: '#10B981', icon: 'heart-pulse', isDefault: true },
  { id: 'expense-internet', name: 'Internet', type: 'expense', color: '#6366F1', icon: 'wifi', isDefault: true },
  { id: 'expense-other', name: 'Other', type: 'expense', color: '#64748B', icon: 'circle-help', isDefault: true },

  { id: 'income-salary', name: 'Salary', type: 'income', color: '#10B981', icon: 'briefcase', isDefault: true },
  { id: 'income-freelance', name: 'Freelance', type: 'income', color: '#3B82F6', icon: 'laptop', isDefault: true },
  { id: 'income-gift', name: 'Gift', type: 'income', color: '#EC4899', icon: 'gift', isDefault: true },
  { id: 'income-other', name: 'Other Income', type: 'income', color: '#64748B', icon: 'wallet', isDefault: true }
];

const defaultWallet: WalletRecord = {
  id: 'wallet-cash',
  name: 'Cash',
  type: 'cash',
  openingBalanceMinor: 0,
  createdAt: new Date().toISOString()
};

const defaultSettings: FinanceSettings = {
  id: 'main',
  currency: 'LKR',
  weekStartsOn: 1,
  language: 'en',
  theme: 'dark'
};

export async function initializeDatabase(): Promise<void> {
  await db.transaction(
    'rw',
    db.categories,
    db.wallets,
    db.settings,
    async () => {
      const existingCategories = await db.categories.count();

      if (existingCategories === 0) {
        await db.categories.bulkAdd(categories);
      }

      if (!(await db.wallets.get(defaultWallet.id))) {
        await db.wallets.add(defaultWallet);
      }

      if (!(await db.settings.get('main'))) {
        await db.settings.add(defaultSettings);
      }
    }
  );
}
