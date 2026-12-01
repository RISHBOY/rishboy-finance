import { toLocalISODate } from '../utils/localDate';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/database';
import { debtSchema, paymentSchema } from './debt.validation';
import { splitAmountEqually } from '../utils/debtSplit';

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function normalizePersonName(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export const debtService = {
  async create(input: {
    personName: string;
    direction: 'receivable' | 'payable';
    originalAmountMinor: number;
    dueDate: string;
    notes?: string;
  }) {
    const data = debtSchema.parse(input);
    if (!validDate(data.dueDate)) throw new Error('Invalid due date');
    const now = new Date().toISOString();
    const record = {
      id: uuidv4(),
      ...data,
      dateCreated: toLocalISODate(),
      createdAt: now,
      updatedAt: now
    };
    await db.debts.add(record);
    window.dispatchEvent(new Event('finance-data-changed'));
    return record;
  },

  // Creates one linked debt record per person in a single IndexedDB transaction.
  // Any leftover cents are assigned one-by-one so the allocations always add up exactly.
  async createForPeople(input: {
    personNames: string[];
    direction: 'receivable' | 'payable';
    totalAmountMinor: number;
    dueDate: string;
    notes?: string;
  }) {
    const names = input.personNames
      .map(name => name.trim().replace(/\s+/g, ' '))
      .filter(Boolean);
    const unique = new Map<string, string>();
    for (const name of names) {
      const key = normalizePersonName(name);
      if (key && !unique.has(key)) unique.set(key, name);
    }
    const people = [...unique.values()];
    if (!people.length) throw new Error('Select or add at least one person.');
    if (people.length !== names.length) {
      throw new Error('A person has been selected more than once.');
    }
    if (!validDate(input.dueDate)) throw new Error('Enter a valid due date.');

    const shares = splitAmountEqually(input.totalAmountMinor, people.length);
    const now = new Date().toISOString();
    const dateCreated = toLocalISODate();
    const records = people.map((personName, index) => debtSchema.parse({
      personName,
      direction: input.direction,
      originalAmountMinor: shares[index],
      dueDate: input.dueDate,
      notes: input.notes ?? ''
    })).map(data => ({
      id: uuidv4(),
      ...data,
      dateCreated,
      createdAt: now,
      updatedAt: now
    }));

    await db.transaction('rw', db.debts, async () => {
      await db.debts.bulkAdd(records);
    });
    window.dispatchEvent(new Event('finance-data-changed'));
    return records;
  },

  async addPayment(input: {
    debtId: string;
    amountMinor: number;
    paymentDate: string;
    notes?: string;
  }) {
    const data = paymentSchema.parse(input);
    if (!validDate(data.paymentDate)) throw new Error('Invalid payment date');

    const paymentResult = await db.transaction(
      'rw',
      db.debts,
      db.debtPayments,
      async () => {
        const debt = await db.debts.get(data.debtId);
        if (!debt) throw new Error('Debt not found');
        const payments = await db.debtPayments.where('debtId').equals(data.debtId).toArray();
        const paid = payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
        const remaining = debt.originalAmountMinor - paid;
        if (data.amountMinor > remaining) throw new Error('Payment exceeds remaining debt');
        const payment = { id: uuidv4(), ...data, createdAt: new Date().toISOString() };
        await db.debtPayments.add(payment);
        return payment;
      }
    );
    window.dispatchEvent(new Event('finance-data-changed'));
    return paymentResult;
  },

  async getSummary(id: string) {
    const debt = await db.debts.get(id);
    if (!debt) throw new Error('Debt not found');
    const payments = await db.debtPayments.where('debtId').equals(id).toArray();
    const paidMinor = payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
    const remainingMinor = debt.originalAmountMinor - paidMinor;
    const today = toLocalISODate();
    let status: 'pending' | 'partial' | 'overdue' | 'settled';
    if (remainingMinor === 0) status = 'settled';
    else if (debt.dueDate < today) status = 'overdue';
    else if (paidMinor > 0) status = 'partial';
    else status = 'pending';
    return { debt, payments, paidMinor, remainingMinor, status };
  },

  async getAll() {
    const debts = await db.debts.toArray();
    const summaries = await Promise.all(debts.map(debt => this.getSummary(debt.id)));
    return summaries.sort((a, b) =>
      b.debt.dateCreated.localeCompare(a.debt.dateCreated) ||
      b.debt.createdAt.localeCompare(a.debt.createdAt)
    );
  },

  async delete(id: string) {
    await db.transaction('rw', db.debts, db.debtPayments, async () => {
      await db.debtPayments.where('debtId').equals(id).delete();
      await db.debts.delete(id);
    });
    window.dispatchEvent(new Event('finance-data-changed'));
  }
};
