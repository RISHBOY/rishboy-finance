import { useEffect, useState } from 'react';
import { Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { db } from '../database/database';
import { transactionService } from '../services/transaction.service';
import { formatMoney } from '../utils/money';
import { toLocalISODate } from '../utils/localDate';
import type {
  CategoryRecord,
  TransactionRecord,
  WalletRecord
} from '../types/finance';

export default function Transactions({ initialSearch = '' }: { initialSearch?: string }) {
  const [items, setItems] = useState<TransactionRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('wallet-cash');
  const [paymentMethod, setPaymentMethod] = useState<
    'cash' | 'bank' | 'card' | 'ewallet' | 'other'
  >('cash');
  const [date, setDate] = useState(
    toLocalISODate()
  );
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState(initialSearch);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { setSearch(initialSearch); }, [initialSearch]);

  async function loadData() {
    const [transactions, categoryList, walletList] = await Promise.all([
      transactionService.getAll(),
      db.categories.toArray(),
      db.wallets.toArray()
    ]);

    setItems(transactions);
    setCategories(categoryList);
    setWallets(walletList);

    setCategoryId(current => {
      if (categoryList.some(c => c.id === current && c.type === type)) {
        return current;
      }

      return categoryList.find(c => c.type === type)?.id ?? '';
    });
  }

  useEffect(() => {
    loadData().catch(() => setError('Unable to load transactions.'));
  }, []);

  useEffect(() => {
    setCategoryId(
      categories.find(c => c.type === type)?.id ?? ''
    );
  }, [type, categories]);

  async function addTransaction(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!amount || !description.trim() || !categoryId || !walletId) {
      setError('Please complete all required fields.');
      return;
    }

    setLoading(true);

    try {
      await transactionService.create({
        type,
        amount: Number(amount),
        description,
        categoryId,
        walletId,
        paymentMethod,
        date,
        notes
      });

      setAmount('');
      setDescription('');
      setNotes('');

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save transaction.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteTransaction(id: string) {
    if (!window.confirm('Delete this transaction?')) return;

    try {
      await transactionService.delete(id);
      await loadData();
    } catch {
      setError('Unable to delete transaction.');
    }
  }

  const filteredCategories = categories.filter(c => c.type === type);

  const filteredTransactions = items.filter(item => {
    const matchesSearch =
      item.description.toLowerCase().includes(search.toLowerCase());

    const matchesType =
      filterType === 'all' || item.type === filterType;

    return matchesSearch && matchesType;
  });

  return (
    <div className="page-content">
      <h1>Transactions</h1>
      <p className="muted">Manage your income and expenses.</p>

      <form className="finance-form" onSubmit={addTransaction}>
        <div className="type-switch">
          <button
            type="button"
            className={type === 'expense' ? 'selected-expense' : ''}
            onClick={() => setType('expense')}
          >
            <TrendingDown size={17} /> Expense
          </button>

          <button
            type="button"
            className={type === 'income' ? 'selected-income' : ''}
            onClick={() => setType('income')}
          >
            <TrendingUp size={17} /> Income
          </button>
        </div>

        <label>Amount (LKR)</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          placeholder="Enter amount"
          required
        />

        <label>Description</label>
        <input
          value={description}
          onChange={e => setDescription(e.target.value)}
          maxLength={120}
          placeholder="Example: Lunch"
          required
        />

        <label>Category</label>
        <select
          value={categoryId}
          onChange={e => setCategoryId(e.target.value)}
          required
        >
          {filteredCategories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <label>Wallet</label>
        <select
          value={walletId}
          onChange={e => setWalletId(e.target.value)}
          required
        >
          {wallets.map(w => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>

        <label>Payment Method</label>
        <select
          value={paymentMethod}
          onChange={e => setPaymentMethod(e.target.value as typeof paymentMethod)}
        >
          <option value="cash">Cash</option>
          <option value="bank">Bank</option>
          <option value="card">Card</option>
          <option value="ewallet">E-Wallet</option>
          <option value="other">Other</option>
        </select>

        <label>Date</label>
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          required
        />

        <label>Notes</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          maxLength={1000}
          placeholder="Optional notes"
        />

        {error && <p className="form-error">{error}</p>}

        <button className="submit-button" disabled={loading}>
          <Plus size={18} />
          {loading ? 'Saving...' : `Save ${type}`}
        </button>
      </form>

      <section className="section">
        <h2>Transaction History</h2>

        <div className="finance-form">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search transactions..."
            aria-label="Search transactions"
          />

          <select
            value={filterType}
            onChange={e =>
              setFilterType(e.target.value as typeof filterType)
            }
            aria-label="Filter transaction type"
          >
            <option value="all">All transactions</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="empty-state">
            <p>No transactions found.</p>
          </div>
        ) : (
          <div className="transaction-list">
            {filteredTransactions.map(item => (
              <div className="transaction-row" key={item.id}>
                <div>
                  <strong>{item.description}</strong>
                  <small>{item.date}</small>
                </div>

                <div className="transaction-value">
                  <strong className={item.type === 'income' ? 'income-text' : 'expense-text'}>
                    {item.type === 'income' ? '+' : '-'}
                    {formatMoney(item.amountMinor)}
                  </strong>

                  <button
                    onClick={() => deleteTransaction(item.id)}
                    aria-label="Delete transaction"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}