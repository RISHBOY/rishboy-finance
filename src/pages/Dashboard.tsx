import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight, ArrowUpRight, Wallet, PiggyBank, HandCoins,
  CalendarDays, Plus, RefreshCw, ArrowLeftRight
} from 'lucide-react';
import { db } from '../database/database';
import { budgetService } from '../services/budget.service';
import { debtService } from '../services/debt.service';
import { savingsService } from '../services/savings.service';
import { walletService } from '../services/wallet.service';
import { formatMoney, toMinorUnits } from '../utils/money';
import { getWeekRange } from '../utils/week';
import { toLocalISODate, formatDate } from '../utils/localDate';
import type { BudgetRecord, TransactionRecord } from '../types/finance';

type BudgetSummary = Awaited<ReturnType<typeof budgetService.getSummary>>;
type DebtSummary = Awaited<ReturnType<typeof debtService.getAll>>[number];
type SavingsSummary = Awaited<ReturnType<typeof savingsService.getAll>>[number];

export default function Dashboard({ onNavigate }: { onNavigate: (page: 'transactions' | 'budget') => void }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [week, setWeek] = useState(() => getWeekRange(toLocalISODate(), 1));
  const [budget, setBudget] = useState<BudgetSummary | null>(null);
  const [income, setIncome] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [receivable, setReceivable] = useState(0);
  const [payable, setPayable] = useState(0);
  const [savings, setSavings] = useState(0);
  const [recent, setRecent] = useState<TransactionRecord[]>([]);
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [newBudgetAmount, setNewBudgetAmount] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const currentDate = toLocalISODate();
      const currentWeek = getWeekRange(currentDate, 1);
      setWeek(currentWeek);

      const [transactions, budgets, debts, goals, wallets, categories] = await Promise.all([
        db.transactions.toArray(),
        db.budgets.toArray(),
        debtService.getAll(),
        savingsService.getAll(),
        walletService.getAll(),
        db.categories.toArray()
      ]);

      const weekTransactions = transactions.filter(t =>
        t.date >= currentWeek.startDate && t.date <= currentWeek.endDate
      );

      setIncome(weekTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amountMinor, 0));

      setExpenses(weekTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amountMinor, 0));

      const activeBudgets = budgets
        .filter((b: BudgetRecord) =>
          b.startDate <= currentDate && b.endDate >= currentDate
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      if (activeBudgets[0]) {
        setBudget(await budgetService.getSummary(activeBudgets[0].id));
      } else {
        setBudget(null);
      }

      const balances = await Promise.all(
        wallets.map(wallet => walletService.getBalance(wallet.id))
      );
      setWalletBalance(balances.reduce((sum, value) => sum + value, 0));

      setReceivable(debts
        .filter((item: DebtSummary) => item.debt.direction === 'receivable')
        .reduce((sum: number, item: DebtSummary) => sum + item.remainingMinor, 0));

      setPayable(debts
        .filter((item: DebtSummary) => item.debt.direction === 'payable')
        .reduce((sum: number, item: DebtSummary) => sum + item.remainingMinor, 0));

      setSavings(goals.reduce(
        (sum: number, item: SavingsSummary) => sum + item.savedMinor, 0
      ));

      setRecent([...transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6));

      setCategoryNames(Object.fromEntries(categories.map(c => [c.id, c.name])));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener('focus', refresh);
    window.addEventListener('finance-data-changed', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('finance-data-changed', refresh);
    };
  }, [load]);

  async function createCurrentWeekBudget(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const amount = Number(newBudgetAmount);
      await budgetService.create({
        name: 'Weekly Budget',
        startDate: week.startDate,
        endDate: week.endDate,
        plannedMinor: toMinorUnits(amount)
      });
      setNewBudgetAmount('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create weekly budget.');
    }
  }

  const spentPercent = budget && budget.plannedMinor > 0
    ? Math.min(100, Math.max(0, budget.spentMinor / budget.plannedMinor * 100))
    : 0;

  if (loading) {
    return <div className="page-content"><p className="muted">Loading your financial overview…</p></div>;
  }

  return (
    <div className="page-content dashboard-page">
      <div className="welcome">
        <div>
          <p className="muted"><CalendarDays size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {formatDate(toLocalISODate())}</p>
          <h1>Dashboard</h1>
          <p className="muted">Your personal financial overview for this week.</p>
        </div>
        <button className="notification-button" onClick={() => void load()} aria-label="Refresh dashboard">
          <RefreshCw size={18} />
        </button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="weekly-hero">
        <div className="weekly-hero-top">
          <div>
            <p className="eyebrow">YOUR MAIN WEEKLY BUDGET</p>
            <h2>{budget ? formatMoney(budget.plannedMinor) : 'No weekly budget set'}</h2>
            <p className="weekly-dates">{formatDate(week.startDate)} – {formatDate(week.endDate)}</p>
          </div>
          <div className="weekly-hero-icon"><Wallet size={25} /></div>
        </div>

        {budget ? (
          <>
            <div className="weekly-stats">
              <div><span>Spent</span><strong>{formatMoney(budget.spentMinor)}</strong></div>
              <div><span>Remaining</span><strong className={budget.remainingMinor < 0 ? 'negative' : ''}>{formatMoney(budget.remainingMinor)}</strong></div>
            </div>
            <div className="progress-track weekly-progress">
              <div className="progress-fill" style={{ width: `${spentPercent}%` }} />
            </div>
            <div className="weekly-bottom">
              <span>{budget.percentageUsed.toFixed(1)}% used</span>
              {budget.remainingMinor < 0
                ? <strong className="negative">Over budget by {formatMoney(budget.overspentMinor)}</strong>
                : <span>Stay within your plan</span>}
            </div>
            <button className="hero-link-button" onClick={() => onNavigate('budget')}>Manage weekly budget</button>
          </>
        ) : (
          <form className="quick-budget-form" onSubmit={createCurrentWeekBudget}>
            <p>Set a planned amount for this Monday–Sunday week. Your expenses will be counted automatically.</p>
            <label htmlFor="weekly-budget-amount">Weekly budget (LKR)</label>
            <div className="quick-budget-controls">
              <input
                id="weekly-budget-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={newBudgetAmount}
                onChange={e => setNewBudgetAmount(e.target.value)}
                placeholder="e.g. 15000"
                required
              />
              <button type="submit"><Plus size={17} /> Set budget</button>
            </div>
          </form>
        )}
      </section>

      <section className="stats-grid dashboard-stat-grid">
        <article className="stat-card">
          <div className="stat-icon income-icon"><ArrowUpRight size={20} /></div>
          <p>This Week's Income</p>
          <h3>{formatMoney(income)}</h3>
        </article>
        <article className="stat-card">
          <div className="stat-icon expense-icon"><ArrowDownRight size={20} /></div>
          <p>This Week's Expenses</p>
          <h3>{formatMoney(expenses)}</h3>
        </article>
        <article className="stat-card">
          <div className="stat-icon"><Wallet size={20} /></div>
          <p>Total Wallet Balance</p>
          <h3>{formatMoney(walletBalance)}</h3>
        </article>
        <article className="stat-card">
          <div className="stat-icon savings-icon"><PiggyBank size={20} /></div>
          <p>Total Savings</p>
          <h3>{formatMoney(savings)}</h3>
        </article>
      </section>

      <section className="stats-grid dashboard-stat-grid secondary-stats">
        <article className="stat-card">
          <div className="stat-icon savings-icon"><HandCoins size={20} /></div>
          <p>Money to Receive</p>
          <h3>{formatMoney(receivable)}</h3>
        </article>
        <article className="stat-card">
          <div className="stat-icon expense-icon"><HandCoins size={20} /></div>
          <p>Money to Pay</p>
          <h3>{formatMoney(payable)}</h3>
        </article>
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>Recent Transactions</h2>
          <button className="text-action" onClick={() => onNavigate('transactions')}>View all</button>
        </div>
        {recent.length ? (
          <div className="recent-list">
            {recent.map(item => (
              <div className="recent-row" key={item.id}>
                <div className={`recent-icon ${item.type}`}>
                  {item.type === 'income' ? <ArrowDownRight size={18} /> : <ArrowUpRight size={18} />}
                </div>
                <div className="recent-description">
                  <strong>{item.description}</strong>
                  <span>{categoryNames[item.categoryId] ?? 'Uncategorized'} · {formatDate(item.date)}</span>
                </div>
                <strong className={item.type === 'income' ? 'income-text' : 'expense-text'}>
                  {item.type === 'income' ? '+' : '−'}{formatMoney(item.amountMinor)}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <ArrowLeftRight size={28} />
            <p>No transactions yet.</p>
            <span>Add your first income or expense to see it here.</span>
            <button className="submit-button compact-button" onClick={() => onNavigate('transactions')}>Add transaction</button>
          </div>
        )}
      </section>

    </div>
  );
}
