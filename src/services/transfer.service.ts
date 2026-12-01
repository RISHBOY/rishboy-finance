import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/database';
import type { WalletTransfer } from '../types/wallet';
import { toMinorUnits } from '../utils/money';
import { isValidISODate } from '../utils/localDate';

export const transferService = {
  async create(input: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    date: string;
    note?: string;
  }) {
    if (input.fromWalletId === input.toWalletId) {
      throw new Error('Choose two different wallets.');
    }
    if (!isValidISODate(input.date)) {
      throw new Error('Invalid transfer date.');
    }
    const amountMinor = toMinorUnits(input.amount);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new Error('Transfer amount must be a valid positive amount.');

    return db.transaction(
      'rw',
      db.wallets,
      db.transactions,
      db.walletTransfers,
      async () => {
        const from = await db.wallets.get(input.fromWalletId);
        const to = await db.wallets.get(input.toWalletId);
        if (!from || !to) throw new Error('Wallet not found.');

        const [transactions, outgoing, incoming] = await Promise.all([
          db.transactions.where('walletId').equals(from.id).toArray(),
          db.walletTransfers.where('fromWalletId').equals(from.id).toArray(),
          db.walletTransfers.where('toWalletId').equals(from.id).toArray()
        ]);

        const income = transactions
          .filter(item => item.type === 'income')
          .reduce((sum, item) => sum + item.amountMinor, 0);
        const expenses = transactions
          .filter(item => item.type === 'expense')
          .reduce((sum, item) => sum + item.amountMinor, 0);
        const sent = outgoing.reduce((sum, item) => sum + item.amountMinor, 0);
        const received = incoming.reduce((sum, item) => sum + item.amountMinor, 0);
        const balance = from.openingBalanceMinor + income - expenses - sent + received;

        if (amountMinor > balance) throw new Error('Insufficient wallet balance.');

        const transfer: WalletTransfer = {
          id: uuidv4(),
          fromWalletId: from.id,
          toWalletId: to.id,
          amountMinor,
          date: input.date,
          note: input.note?.trim().slice(0, 500),
          createdAt: new Date().toISOString()
        };

        await db.walletTransfers.add(transfer);
        return transfer;
      }
    ).then(result => {
      window.dispatchEvent(new Event('finance-data-changed'));
      return result;
    });
  }
};
