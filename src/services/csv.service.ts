import { db } from '../database/database';

function escapeCSV(value: unknown) {
  let text = String(value ?? '');
  // Prevent spreadsheet formula injection for user-controlled text fields.
  if (/^[\s]*[=+@]/.test(text) || /^[\s]*-[^0-9]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export const csvService = {
  async exportTransactions() {
    const transactions = await db.transactions.orderBy('date').toArray();
    const categories = await db.categories.toArray();
    const wallets = await db.wallets.toArray();
    const categoryNames = new Map(categories.map(item => [item.id, item.name]));
    const walletNames = new Map(wallets.map(item => [item.id, item.name]));

    const header = [
      'Date', 'Type', 'Description', 'Amount (LKR)',
      'Category', 'Wallet', 'Payment Method', 'Notes'
    ];
    const rows = transactions.map(item => [
      item.date,
      item.type,
      item.description,
      (item.amountMinor / 100).toFixed(2),
      categoryNames.get(item.categoryId) ?? item.categoryId,
      walletNames.get(item.walletId) ?? item.walletId,
      item.paymentMethod,
      item.notes ?? ''
    ]);

    const csv = [
      header.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');

    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mr-rishboy-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
};
