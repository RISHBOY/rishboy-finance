
import { db } from '../database/database';

export async function getMonthlyReport(year: number, month: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) ||
      month < 1 || month > 12) {
    throw new Error('Invalid month');
  }

  const startDate =
    `${year}-${String(month).padStart(2, '0')}-01`;

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const endDate =
    `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

  const transactions = await db.transactions
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();

  const incomeMinor = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amountMinor, 0);

  const expenseMinor = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amountMinor, 0);

  const categories = await db.categories.toArray();

  const categoryTotals = categories
    .filter(c => c.type === 'expense')
    .map(category => ({
      categoryId: category.id,
      name: category.name,
      color: category.color,
      totalMinor: transactions
        .filter(t =>
          t.type === 'expense' &&
          t.categoryId === category.id
        )
        .reduce((sum, t) => sum + t.amountMinor, 0)
    }))
    .filter(item => item.totalMinor > 0)
    .sort((a, b) => b.totalMinor - a.totalMinor);

  return {
    year,
    month,
    startDate,
    endDate,
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
    transactionCount: transactions.length,
    categoryTotals
  };
}
