import { z } from 'zod';
import { db } from '../database/database';

const BACKUP_VERSION = 3;
const ITERATIONS = 310000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

const transactionRow = z.object({
  id: z.string().min(1),
  type: z.enum(['income', 'expense']),
  amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  description: z.string().min(1).max(120),
  categoryId: z.string().min(1),
  walletId: z.string().min(1),
  paymentMethod: z.enum(['cash', 'bank', 'card', 'ewallet', 'other']),
  date: isoDate,
  notes: z.string().max(1000),
  createdAt: z.string(),
  updatedAt: z.string()
});

const budgetRow = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  startDate: isoDate,
  endDate: isoDate,
  plannedMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  createdAt: z.string(),
  updatedAt: z.string()
}).refine(row => row.startDate <= row.endDate);

const categoryRow = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  type: z.enum(['income', 'expense']),
  color: z.string(),
  icon: z.string(),
  isDefault: z.boolean()
});

const walletRow = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(60),
  type: z.enum(['cash', 'bank', 'ewallet', 'other']),
  openingBalanceMinor: money,
  createdAt: z.string(),
  updatedAt: z.string().optional()
});

const settingsRow = z.object({
  id: z.literal('main'),
  currency: z.literal('LKR'),
  weekStartsOn: z.number().int().min(0).max(6),
  language: z.enum(['en', 'si']),
  theme: z.enum(['dark', 'light', 'system'])
});

const debtRow = z.object({
  id: z.string().min(1),
  personName: z.string().min(1).max(100),
  direction: z.enum(['receivable', 'payable']),
  originalAmountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  dueDate: isoDate,
  dateCreated: isoDate,
  notes: z.string().max(1000),
  createdAt: z.string(),
  updatedAt: z.string()
});

const debtPaymentRow = z.object({
  id: z.string().min(1),
  debtId: z.string().min(1),
  amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  paymentDate: isoDate,
  notes: z.string().max(1000),
  createdAt: z.string()
});

const savingsGoalRow = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  targetMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  targetDate: isoDate,
  notes: z.string().max(1000),
  createdAt: z.string()
});

const savingsTransactionRow = z.object({
  id: z.string().min(1),
  goalId: z.string().min(1),
  type: z.enum(['deposit', 'withdrawal']),
  amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  date: isoDate,
  notes: z.string().max(1000).default('')
});

const transferRow = z.object({
  id: z.string().min(1),
  fromWalletId: z.string().min(1),
  toWalletId: z.string().min(1),
  amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  date: isoDate,
  note: z.string().max(500).optional(),
  createdAt: z.string()
}).refine(row => row.fromWalletId !== row.toWalletId);

const recurringRow = z.object({
  id: z.string().min(1),
  type: z.enum(['income', 'expense']),
  amountMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  description: z.string().min(1).max(120),
  categoryId: z.string().min(1),
  walletId: z.string().min(1),
  paymentMethod: z.enum(['cash', 'bank', 'card', 'ewallet', 'other']),
  interval: z.enum(['weekly', 'monthly']),
  nextRunDate: isoDate,
  active: z.boolean(),
  notes: z.string().max(1000),
  createdAt: z.string(),
  updatedAt: z.string()
});

const dataSchema = z.object({
  transactions: z.array(transactionRow).max(100000),
  budgets: z.array(budgetRow).max(10000),
  categories: z.array(categoryRow).max(10000),
  wallets: z.array(walletRow).max(10000),
  settings: z.array(settingsRow).max(1),
  debts: z.array(debtRow).max(100000),
  debtPayments: z.array(debtPaymentRow).max(100000),
  savingsGoals: z.array(savingsGoalRow).max(10000),
  savingsTransactions: z.array(savingsTransactionRow).max(100000),
  walletTransfers: z.array(transferRow).max(100000),
  recurringTransactions: z.array(recurringRow).max(10000)
});

type BackupData = z.infer<typeof dataSchema>;

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function deriveKey(passphrase: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: new Uint8Array(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function collectData(): Promise<BackupData> {
  const tables = [
    db.transactions, db.budgets, db.categories, db.wallets, db.settings,
    db.debts, db.debtPayments, db.savingsGoals, db.savingsTransactions,
    db.walletTransfers, db.recurringTransactions
  ];

  return db.transaction('r', tables, async () => ({
    transactions: await db.transactions.toArray(),
    budgets: await db.budgets.toArray(),
    categories: await db.categories.toArray(),
    wallets: await db.wallets.toArray(),
    settings: await db.settings.toArray(),
    debts: await db.debts.toArray(),
    debtPayments: await db.debtPayments.toArray(),
    savingsGoals: await db.savingsGoals.toArray(),
    savingsTransactions: await db.savingsTransactions.toArray(),
    walletTransfers: await db.walletTransfers.toArray(),
    recurringTransactions: await db.recurringTransactions.toArray()
  })) as Promise<BackupData>;
}

function validateRelations(data: BackupData) {
  const collections = Object.values(data) as Array<Array<{ id: string }>>;
  for (const rows of collections) {
    const ids = rows.map(row => row.id);
    if (new Set(ids).size !== ids.length) throw new Error('Backup contains duplicate record IDs.');
  }

  const walletIds = new Set(data.wallets.map(item => item.id));
  const categoryMap = new Map(data.categories.map(item => [item.id, item.type]));
  const debtIds = new Set(data.debts.map(item => item.id));
  const goalIds = new Set(data.savingsGoals.map(item => item.id));
  const recurringCategoryMap = new Map(data.categories.map(item => [item.id, item.type]));
  const debtTotals = new Map<string, number>();
  const savingsTotals = new Map<string, number>();

  for (const item of data.transactions) {
    if (!walletIds.has(item.walletId)) throw new Error('Backup has a transaction with an unknown wallet.');
    if (categoryMap.get(item.categoryId) !== item.type) throw new Error('Backup has a transaction with an invalid category.');
  }
  for (const item of data.debtPayments) {
    if (!debtIds.has(item.debtId)) throw new Error('Backup has a payment linked to a missing debt.');
    debtTotals.set(item.debtId, (debtTotals.get(item.debtId) ?? 0) + item.amountMinor);
  }
  const debtAmounts = new Map(data.debts.map(item => [item.id, item.originalAmountMinor]));
  for (const [id, paid] of debtTotals) {
    if (paid > (debtAmounts.get(id) ?? 0)) throw new Error('Backup has repayments exceeding the original debt.');
  }
  for (const item of data.savingsTransactions) {
    if (!goalIds.has(item.goalId)) throw new Error('Backup has a savings entry linked to a missing goal.');
    const delta = item.type === 'deposit' ? item.amountMinor : -item.amountMinor;
    savingsTotals.set(item.goalId, (savingsTotals.get(item.goalId) ?? 0) + delta);
  }
  for (const [, balance] of savingsTotals) {
    if (balance < 0) throw new Error('Backup contains a negative savings balance.');
  }
  for (const item of data.recurringTransactions) {
    if (!walletIds.has(item.walletId)) throw new Error('Backup has a recurring entry with an unknown wallet.');
    if (recurringCategoryMap.get(item.categoryId) !== item.type) throw new Error('Backup has a recurring entry with an invalid category.');
  }
  for (const item of data.walletTransfers) {
    if (!walletIds.has(item.fromWalletId) || !walletIds.has(item.toWalletId)) {
      throw new Error('Backup has a transfer linked to a missing wallet.');
    }
  }
}

async function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export const backupService = {
  async exportJSON(passphrase: string) {
    if (passphrase.length < 10) {
      throw new Error('Backup password must be at least 10 characters.');
    }

    const data = await collectData();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);

    const plaintext = new TextEncoder().encode(JSON.stringify({
      app: 'MR RISHBOY Finance',
      data
    }));

    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      plaintext
    );

    const file = {
      app: 'MR RISHBOY Finance',
      format: 'mr-rishboy-finance-encrypted',
      version: BACKUP_VERSION,
      encryption: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA-256',
      iterations: ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(encrypted)),
      exportedAt: new Date().toISOString()
    };

    await downloadBlob(
      new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }),
      `mr-rishboy-finance-backup-${new Date().toISOString().slice(0, 10)}.json`
    );
  },

  async importJSON(file: File, passphrase = '') {
    if (file.size > MAX_FILE_BYTES) {
      throw new Error('Backup file is too large. Maximum size is 25 MB.');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new Error('This is not a valid JSON backup file.');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid backup file.');
    }

    const outer = parsed as Record<string, unknown>;
    let backupData: unknown;

    if (outer.format === 'mr-rishboy-finance-encrypted') {
      if (
        ![2, BACKUP_VERSION].includes(Number(outer.version)) ||
        outer.kdf !== 'PBKDF2-SHA-256' ||
        outer.encryption !== 'AES-256-GCM' ||
        typeof outer.salt !== 'string' ||
        typeof outer.iv !== 'string' ||
        typeof outer.ciphertext !== 'string'
      ) {
        throw new Error('Unsupported encrypted backup format.');
      }
      if (passphrase.length < 10) throw new Error('Enter the backup password (at least 10 characters).');
      try {
        const key = await deriveKey(passphrase, base64ToBytes(outer.salt));
        const plaintext = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: base64ToBytes(outer.iv) },
          key,
          base64ToBytes(outer.ciphertext)
        );
        const payload: unknown = JSON.parse(new TextDecoder().decode(plaintext));
        if (!payload || typeof payload !== 'object' || !('data' in payload)) {
          throw new Error('Backup data structure is invalid.');
        }
        backupData = (payload as { data: unknown }).data;
        if (outer.version === 2 && backupData && typeof backupData === 'object' && !('recurringTransactions' in backupData)) {
          backupData = { ...(backupData as Record<string, unknown>), recurringTransactions: [] };
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'Backup data structure is invalid.') throw err;
        throw new Error('Wrong backup password or damaged backup file.');
      }
    } else if (outer.version === 1 && outer.app === 'Personal Finance Tracker' && 'data' in outer) {
      // Compatibility path for older Phase-J plaintext backups. The user must still confirm restore.
      backupData = { ...(outer.data as Record<string, unknown>), recurringTransactions: [] };
    } else if (outer.version === 2 && outer.app === 'MR RISHBOY Finance' && 'data' in outer) {
      backupData = { ...(outer.data as Record<string, unknown>), recurringTransactions: [] };
    } else {
      throw new Error('Unsupported backup format. Select an MR RISHBOY Finance backup.');
    }

    const validated = dataSchema.safeParse(backupData);
    if (!validated.success) {
      throw new Error(`Backup validation failed: ${validated.error.issues[0]?.path.join('.') || 'invalid data'}`);
    }

    const data = validated.data;
    validateRelations(data);

    await db.transaction('rw', [
      db.transactions, db.budgets, db.categories, db.wallets, db.settings,
      db.debts, db.debtPayments, db.savingsGoals, db.savingsTransactions,
      db.walletTransfers, db.recurringTransactions
    ], async () => {
      await Promise.all([
        db.transactions.clear(), db.budgets.clear(), db.categories.clear(),
        db.wallets.clear(), db.settings.clear(), db.debts.clear(),
        db.debtPayments.clear(), db.savingsGoals.clear(),
        db.savingsTransactions.clear(), db.walletTransfers.clear(), db.recurringTransactions.clear()
      ]);

      await Promise.all([
        db.transactions.bulkAdd(data.transactions),
        db.budgets.bulkAdd(data.budgets),
        db.categories.bulkAdd(data.categories),
        db.wallets.bulkAdd(data.wallets),
        db.settings.bulkAdd(data.settings),
        db.debts.bulkAdd(data.debts),
        db.debtPayments.bulkAdd(data.debtPayments),
        db.savingsGoals.bulkAdd(data.savingsGoals),
        db.savingsTransactions.bulkAdd(data.savingsTransactions),
        db.walletTransfers.bulkAdd(data.walletTransfers),
        db.recurringTransactions.bulkAdd(data.recurringTransactions)
      ]);
    });
  }
};
