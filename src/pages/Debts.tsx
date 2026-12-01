import { toLocalISODate } from '../utils/localDate';

import { useEffect, useState } from 'react';
import { Plus, HandCoins } from 'lucide-react';
import { debtService } from '../services/debt.service';
import { toMinorUnits, formatMoney } from '../utils/money';

type DebtSummary = Awaited<
  ReturnType<typeof debtService.getAll>
>[number];

export default function Debts() {
  const [items, setItems] = useState<DebtSummary[]>([]);
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState<
    'receivable' | 'payable'
  >('receivable');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setItems(await debtService.getAll());
  }

  useEffect(() => {
    load().catch(() => setError('Unable to load debts.'));
  }, []);

  async function createDebt(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      await debtService.create({
        personName: person,
        direction,
        originalAmountMinor: toMinorUnits(Number(amount)),
        dueDate,
        notes
      });

      setPerson('');
      setAmount('');
      setNotes('');

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save debt.'
      );
    }
  }

  async function payDebt(id: string, remaining: number) {
    const value = window.prompt(
      `Enter payment amount. Remaining: ${formatMoney(remaining)}`
    );

    if (value === null) return;

    const amountValue = Number(value);

    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setError('Enter a valid payment amount.');
      return;
    }

    try {
      await debtService.addPayment({
        debtId: id,
        amountMinor: toMinorUnits(amountValue),
        paymentDate: toLocalISODate(),
        notes: 'Manual repayment'
      });

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Payment failed.'
      );
    }
  }

  async function removeDebt(id: string) {
    if (!window.confirm(
      'Delete this debt and its payment history?'
    )) return;

    await debtService.delete(id);
    await load();
  }

  const receivable = items
    .filter(x => x.debt.direction === 'receivable')
    .reduce((sum, x) => sum + x.remainingMinor, 0);

  const payable = items
    .filter(x => x.debt.direction === 'payable')
    .reduce((sum, x) => sum + x.remainingMinor, 0);

  return (
    <div className="page-content">
      <h1>Debts & Receivables</h1>
      <p className="muted">
        Track money you owe and money you expect to receive.
      </p>

      <div className="stats-grid">
        <div className="stat-card">
          <p>Money to Receive</p>
          <h3 className="income-text">
            {formatMoney(receivable)}
          </h3>
        </div>

        <div className="stat-card">
          <p>Money to Pay</p>
          <h3 className="expense-text">
            {formatMoney(payable)}
          </h3>
        </div>
      </div>

      <form className="finance-form" onSubmit={createDebt}>
        <h3>Add Debt Record</h3>

        <label>Person / Entity Name</label>
        <input
          value={person}
          onChange={e => setPerson(e.target.value)}
          required
          maxLength={100}
          placeholder="Enter person's name"
        />

        <label>Debt Direction</label>
        <select
          value={direction}
          onChange={e => setDirection(
            e.target.value as typeof direction
          )}
        >
          <option value="receivable">
            Money I Lent / To Receive
          </option>
          <option value="payable">
            Money I Borrowed / To Pay
          </option>
        </select>

        <label>Original Amount (LKR)</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          required
        />

        <label>Due Date</label>
        <input
          type="date"
          value={dueDate}
          onChange={e => setDueDate(e.target.value)}
          required
        />

        <label>Notes</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          maxLength={1000}
        />

        {error && <p className="form-error">{error}</p>}

        <button className="submit-button">
          <Plus size={18}/> Add Debt
        </button>
      </form>

      <section className="section">
        <h2>Debt History</h2>

        {items.map(item => (
          <div className="budget-card budget-entry" key={item.debt.id}>
            <div className="section-heading">
              <div>
                <h3>{item.debt.personName}</h3>
                <p className="muted">
                  {item.debt.direction === 'receivable'
                    ? 'Money to receive'
                    : 'Money to pay'}
                </p>
              </div>

              <span className={
                item.status === 'settled'
                  ? 'income-text'
                  : item.status === 'overdue'
                    ? 'expense-text'
                    : 'muted'
              }>
                {item.status.toUpperCase()}
              </span>
            </div>

            <p className="muted">
              Original: {formatMoney(item.debt.originalAmountMinor)}
            </p>

            <h3>
              Remaining: {formatMoney(item.remainingMinor)}
            </h3>

            <p className="muted">
              Paid: {formatMoney(item.paidMinor)}
            </p>

            <p className="muted">
              Due: {item.debt.dueDate}
            </p>

            <p className="muted">
              {item.payments.length} payment(s)
            </p>

            {item.remainingMinor > 0 && (
              <button
                className="submit-button"
                onClick={() => payDebt(
                  item.debt.id,
                  item.remainingMinor
                )}
              >
                <HandCoins size={17}/> Add Payment
              </button>
            )}

            <button
              className="delete-budget"
              onClick={() => removeDebt(item.debt.id)}
            >
              Delete Record
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
