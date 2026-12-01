import { useEffect, useState } from 'react';
import { CalendarClock, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { db } from '../database/database';
import { recurringService } from '../services/recurring.service';
import { toMinorUnits, formatMoney } from '../utils/money';
import { toLocalISODate, formatDate } from '../utils/localDate';
import type { CategoryRecord, WalletRecord } from '../types/finance';
import type { Wallet } from '../types/wallet';
import type { RecurringTransactionRecord } from '../types/finance';

export default function Recurring() {
  const [items, setItems] = useState<RecurringTransactionRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [wallets, setWallets] = useState<(Wallet | WalletRecord)[]>([]);
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('wallet-cash');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank' | 'card' | 'ewallet' | 'other'>('cash');
  const [interval, setInterval] = useState<'weekly' | 'monthly'>('monthly');
  const [nextRunDate, setNextRunDate] = useState(toLocalISODate());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const filteredCategories = categories.filter(category => category.type === type);

  async function load() {
    const [records, categoryRows, walletRows] = await Promise.all([
      recurringService.getAll(), db.categories.toArray(), db.wallets.toArray()
    ]);
    setItems(records);
    setCategories(categoryRows);
    setWallets(walletRows);
    if (!categoryRows.some(category => category.id === categoryId && category.type === type)) {
      setCategoryId(categoryRows.find(category => category.type === type)?.id ?? '');
    }
    if (!walletRows.some(wallet => wallet.id === walletId)) setWalletId(walletRows[0]?.id ?? '');
  }

  useEffect(() => { void load().catch(err => setError(err instanceof Error ? err.message : 'Unable to load schedules.')); }, []);
  useEffect(() => {
    const first = categories.find(category => category.type === type);
    if (first && !categories.some(category => category.id === categoryId && category.type === type)) {
      setCategoryId(first.id);
    }
  }, [type, categories, categoryId]);

  async function createSchedule(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await recurringService.create({
        type,
        amountMinor: toMinorUnits(Number(amount)),
        description,
        categoryId,
        walletId,
        paymentMethod,
        interval,
        nextRunDate,
        notes
      });
      setAmount(''); setDescription(''); setNotes('');
      await load();
      setMessage('Recurring schedule saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save schedule.');
    }
  }

  async function toggle(item: RecurringTransactionRecord) {
    try { await recurringService.setActive(item.id, !item.active); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to update schedule.'); }
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this recurring schedule? Already-created transactions will remain.')) return;
    try { await recurringService.delete(id); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to delete schedule.'); }
  }

  return (
    <section className="page-content">
      <h1>Recurring Transactions</h1>
      <p className="muted">Automatically record scheduled income and expenses when you open the app.</p>

      <form className="finance-form" onSubmit={createSchedule}>
        <h2><CalendarClock size={19} /> Create Schedule</h2>
        <div className="type-switch">
          <button type="button" className={type === 'expense' ? 'selected-expense' : ''} onClick={() => setType('expense')}>Expense</button>
          <button type="button" className={type === 'income' ? 'selected-income' : ''} onClick={() => setType('income')}>Income</button>
        </div>
        <label>Description<input value={description} onChange={e => setDescription(e.target.value)} maxLength={120} required placeholder="e.g. Monthly internet bill" /></label>
        <label>Amount (LKR)<input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required /></label>
        <label>Category<select value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
          {filteredCategories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select></label>
        <label>Wallet<select value={walletId} onChange={e => setWalletId(e.target.value)} required>
          {wallets.map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.name}</option>)}
        </select></label>
        <label>Payment method<select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as typeof paymentMethod)}>
          <option value="cash">Cash</option><option value="bank">Bank</option><option value="card">Card</option><option value="ewallet">E-wallet</option><option value="other">Other</option>
        </select></label>
        <label>Repeat<select value={interval} onChange={e => setInterval(e.target.value as typeof interval)}>
          <option value="weekly">Every week</option><option value="monthly">Every month</option>
        </select></label>
        <label>First run date<input type="date" value={nextRunDate} onChange={e => setNextRunDate(e.target.value)} required /></label>
        <label>Notes (optional)<input value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000} /></label>
        <button type="submit" className="submit-button"><Plus size={18} /> Save Schedule</button>
      </form>

      <section className="section">
        <h2>Your Schedules</h2>
        {!items.length && <div className="empty-state"><CalendarClock size={26} /><p>No recurring transactions yet.</p><span>Set up rent, bills, salary or other regular entries.</span></div>}
        <div className="recurring-list">
          {items.map(item => (
            <article className="finance-card recurring-card" key={item.id}>
              <div className="section-heading"><div><h3>{item.description}</h3><p className="muted">{item.interval === 'weekly' ? 'Weekly' : 'Monthly'} · Next: {formatDate(item.nextRunDate)}</p></div>
                <strong className={item.type === 'income' ? 'income-text' : 'expense-text'}>{formatMoney(item.amountMinor)}</strong>
              </div>
              <div className="button-row">
                <button type="button" onClick={() => void toggle(item)}>{item.active ? <><Pause size={15} /> Pause</> : <><Play size={15} /> Resume</>}</button>
                <button type="button" onClick={() => void remove(item.id)}><Trash2 size={15} /> Delete</button>
                <span className={item.active ? 'income-text' : 'muted'}>{item.active ? 'Active' : 'Paused'}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
      {message && <p className="success-message">{message}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </section>
  );
}
