import { toLocalISODate } from '../utils/localDate';

import { useEffect, useState } from 'react';
import { Plus, PiggyBank } from 'lucide-react';
import { savingsService } from '../services/savings.service';
import { formatMoney, toMinorUnits } from '../utils/money';

type SavingsItem = Awaited<
  ReturnType<typeof savingsService.getAll>
>[number];

export default function Savings() {
  const [items, setItems] = useState<SavingsItem[]>([]);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setItems(await savingsService.getAll());
  }

  useEffect(() => {
    load().catch(() => setError('Unable to load savings.'));
  }, []);

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      await savingsService.create({
        name,
        targetMinor: toMinorUnits(Number(target)),
        targetDate
      });

      setName('');
      setTarget('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save goal.');
    }
  }

  async function addMoney(
    goalId: string,
    type: 'deposit' | 'withdrawal'
  ) {
    const answer = window.prompt(
      type === 'deposit'
        ? 'Enter deposit amount (LKR)'
        : 'Enter withdrawal amount (LKR)'
    );

    if (answer === null) return;

    const amount = Number(answer);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid amount.');
      return;
    }

    try {
      await savingsService.addTransaction({
        goalId,
        type,
        amountMinor: toMinorUnits(amount),
        date: toLocalISODate()
      });

      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed.');
    }
  }

  return (
    <div className="page-content">
      <h1>Savings Goals</h1>
      <p className="muted">
        Build your savings one step at a time.
      </p>

      <form className="finance-form" onSubmit={createGoal}>
        <h3>Create Savings Goal</h3>

        <label>Goal Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          required
          maxLength={100}
          placeholder="Example: New Laptop"
        />

        <label>Target Amount (LKR)</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={target}
          onChange={e => setTarget(e.target.value)}
          required
        />

        <label>Target Date</label>
        <input
          type="date"
          value={targetDate}
          onChange={e => setTargetDate(e.target.value)}
          required
        />

        {error && <p className="form-error">{error}</p>}

        <button className="submit-button">
          <Plus size={18}/> Create Goal
        </button>
      </form>

      <section className="section">
        <h2>My Savings</h2>

        {items.map(item => (
          <div className="budget-card budget-entry" key={item.goal.id}>
            <div className="section-heading">
              <h3>{item.goal.name}</h3>
              <PiggyBank color="#34d399"/>
            </div>

            <h3>{formatMoney(item.savedMinor)}</h3>

            <p className="muted">
              Target: {formatMoney(item.goal.targetMinor)}
            </p>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${item.progress}%`,
                  background: '#34d399'
                }}
              />
            </div>

            <p className="muted">
              {item.progress.toFixed(1)}% completed
            </p>

            <p className="muted">
              Remaining: {formatMoney(item.remainingMinor)}
            </p>

            <div className="type-switch">
              <button
                type="button"
                className="selected-income"
                onClick={() => addMoney(item.goal.id, 'deposit')}
              >
                Add Savings
              </button>

              <button
                type="button"
                onClick={() => addMoney(item.goal.id, 'withdrawal')}
              >
                Withdraw
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
