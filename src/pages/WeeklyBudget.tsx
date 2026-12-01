import { useEffect, useState } from 'react';
import { Plus, Wallet, AlertTriangle } from 'lucide-react';
import { budgetService } from '../services/budget.service';
import { alertService } from '../services/alert.service';
import { formatMoney } from '../utils/money';

export default function WeeklyBudget() {
  const [name, setName] = useState('Weekly Budget');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [amount, setAmount] = useState('');
  const [summaries, setSummaries] = useState<
    Awaited<ReturnType<typeof budgetService.getSummary>>[]
  >([]);
  const [error, setError] = useState('');

  async function loadBudgets() {
    const records = await budgetService.getAll();

    const results = await Promise.all(
      records.map(record => budgetService.getSummary(record.id))
    );

    await Promise.all(
      results.map(summary =>
        alertService.checkBudget(
          summary.budget.id,
          summary.spentMinor,
          summary.plannedMinor
        )
      )
    );

    setSummaries(results);
  }

  useEffect(() => {
    loadBudgets().catch(() => setError('Unable to load budgets.'));

    const refresh = () => {
      loadBudgets().catch(() => setError('Unable to refresh budgets.'));
    };

    window.addEventListener('focus', refresh);

    return () => window.removeEventListener('focus', refresh);
  }, []);

  async function createBudget(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      await budgetService.create({
        name,
        startDate,
        endDate,
        plannedMinor: Math.round(Number(amount) * 100)
      });

      setAmount('');
      await loadBudgets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create budget.'
      );
    }
  }

  async function deleteBudget(id: string) {
    if (!window.confirm('Delete this budget?')) return;

    try {
      await budgetService.delete(id);
      await loadBudgets();
    } catch {
      setError('Unable to delete budget.');
    }
  }

  return (
    <div className="page-content">
      <h1>Weekly Budgets</h1>
      <p className="muted">
        Plan your spending and monitor your remaining balance.
      </p>

      <form className="finance-form" onSubmit={createBudget}>
        <h3>Create Budget</h3>

        <label>Budget Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          required
          maxLength={100}
        />

        <label>Start Date</label>
        <input
          type="date"
          value={startDate}
          onChange={e => setStartDate(e.target.value)}
          required
        />

        <label>End Date</label>
        <input
          type="date"
          value={endDate}
          onChange={e => setEndDate(e.target.value)}
          required
        />

        <label>Planned Amount (LKR)</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          required
        />

        {error && <p className="form-error">{error}</p>}

        <button className="submit-button">
          <Plus size={18} /> Create Budget
        </button>
      </form>

      <section className="section">
        <h2>Your Budgets</h2>

        {summaries.length === 0 && (
          <div className="empty-state">
            <Wallet size={28} />
            <p>No budgets created yet.</p>
          </div>
        )}

        {summaries.map(summary => {
          const percentage = summary.percentageUsed;
          const exceeded = summary.remainingMinor < 0;

          return (
            <div className="budget-card budget-entry" key={summary.budget.id}>
              <div className="section-heading">
                <h3>{summary.budget.name}</h3>
                <button
                  className="delete-budget"
                  onClick={() => deleteBudget(summary.budget.id)}
                >
                  Delete
                </button>
              </div>

              <p className="muted">
                {summary.budget.startDate} – {summary.budget.endDate}
              </p>

              <div className="budget-numbers">
                <div>
                  <p className="muted">Planned</p>
                  <h3>{formatMoney(summary.plannedMinor)}</h3>
                </div>

                <div>
                  <p className="muted">Spent</p>
                  <h3>{formatMoney(summary.spentMinor)}</h3>
                </div>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(percentage, 100)}%`,
                    background: exceeded ? '#fb7185' : '#38bdf8'
                  }}
                />
              </div>

              <div className="budget-numbers">
                <span className={exceeded ? 'expense-text' : 'income-text'}>
                  {exceeded ? 'Overspent' : 'Remaining'}
                </span>

                <strong className={exceeded ? 'expense-text' : 'income-text'}>
                  {formatMoney(Math.abs(summary.remainingMinor))}
                </strong>
              </div>

              {exceeded && (
                <p className="form-error">
                  <AlertTriangle size={15} />
                  Budget limit exceeded.
                </p>
              )}

              <p className="muted">
                {percentage.toFixed(1)}% of planned budget used
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}