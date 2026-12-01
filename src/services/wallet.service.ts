import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/database';
import type { Wallet, WalletType } from '../types/wallet';
import { toMinorUnits } from '../utils/money';

export interface WalletInput {
  name: string;
  type: WalletType;
  openingBalance: number;
}

export const walletService = {
  async create(input: WalletInput) {
    const name = input.name.trim();
    if (!name || name.length > 60) {
      throw new Error('Wallet name must be 1–60 characters.');
    }
    const openingBalanceMinor = toMinorUnits(input.openingBalance);
    if (!Number.isSafeInteger(openingBalanceMinor)) {
      throw new Error('Invalid opening balance.');
    }

    const now = new Date().toISOString();
    const wallet: Wallet = {
      id: uuidv4(),
      name,
      type: input.type,
      openingBalanceMinor,
      createdAt: now,
      updatedAt: now
    };

    await db.wallets.add(wallet);
    window.dispatchEvent(new Event('finance-data-changed'));
    return wallet;
  },

  async getAll() {
    return db.wallets.orderBy('name').toArray();
  },

  async getBalance(walletId: string) {
    const wallet = await db.wallets.get(walletId);
    if (!wallet) throw new Error('Wallet not found.');

    const [transactions, transfersOut, transfersIn] = await Promise.all([
      db.transactions.where('walletId').equals(walletId).toArray(),
      db.walletTransfers.where('fromWalletId').equals(walletId).toArray(),
      db.walletTransfers.where('toWalletId').equals(walletId).toArray()
    ]);

    const income = transactions
      .filter(item => item.type === 'income')
      .reduce((sum, item) => sum + item.amountMinor, 0);
    const expenses = transactions
      .filter(item => item.type === 'expense')
      .reduce((sum, item) => sum + item.amountMinor, 0);
    const sent = transfersOut.reduce((sum, item) => sum + item.amountMinor, 0);
    const received = transfersIn.reduce((sum, item) => sum + item.amountMinor, 0);

    const balance = wallet.openingBalanceMinor + income - expenses - sent + received;
    if (!Number.isSafeInteger(balance)) throw new Error('Wallet balance calculation overflow.');
    return balance;
  },

  async delete(walletId: string) {
    const [transactionCount, sentCount, receivedCount] = await Promise.all([
      db.transactions.where('walletId').equals(walletId).count(),
      db.walletTransfers.where('fromWalletId').equals(walletId).count(),
      db.walletTransfers.where('toWalletId').equals(walletId).count()
    ]);

    if (transactionCount || sentCount || receivedCount) {
      throw new Error('This wallet contains financial records. Remove or move them before deleting it.');
    }
    await db.wallets.delete(walletId);
    window.dispatchEvent(new Event('finance-data-changed'));
  }
};
