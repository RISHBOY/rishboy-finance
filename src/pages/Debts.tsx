import { useEffect, useMemo, useState } from 'react';
import { Plus, HandCoins, Users, UserPlus, Search, Trash2, ChevronDown, ChevronUp, Split, CheckCircle2 } from 'lucide-react';
import { debtService } from '../services/debt.service';
import { toMinorUnits, formatMoney } from '../utils/money';
import { toLocalISODate } from '../utils/localDate';

type DebtSummary = Awaited<ReturnType<typeof debtService.getAll>>[number];

type PersonGroup = {
  name: string;
  key: string;
  debts: DebtSummary[];
  receivableMinor: number;
  payableMinor: number;
};

export default function Debts() {
  const [items, setItems] = useState<DebtSummary[]>([]);
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);
  const [newPerson, setNewPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState<'receivable' | 'payable'>('receivable');
  const [dueDate, setDueDate] = useState(toLocalISODate());
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [expandedPeople, setExpandedPeople] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setItems(await debtService.getAll());
  }

  useEffect(() => {
    load().catch(() => setError('Unable to load debts. Please try again.'));
    const refresh = () => { load().catch(() => setError('Unable to refresh debts.')); };
    window.addEventListener('finance-data-changed', refresh);
    return () => window.removeEventListener('finance-data-changed', refresh);
  }, []);

  const people = useMemo<PersonGroup[]>(() => {
    const groups = new Map<string, PersonGroup>();
    for (const item of items) {
      const name = item.debt.personName.trim().replace(/\s+/g, ' ');
      const key = name.toLocaleLowerCase();
      const group = groups.get(key) ?? {
        name, key, debts: [], receivableMinor: 0, payableMinor: 0
      };
      group.debts.push(item);
      if (item.debt.direction === 'receivable') group.receivableMinor += item.remainingMinor;
      else group.payableMinor += item.remainingMinor;
      groups.set(key, group);
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [items]);

  const filteredPeople = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return term ? people.filter(person =>
      person.name.toLocaleLowerCase().includes(term) ||
      person.debts.some(debt => debt.debt.notes.toLocaleLowerCase().includes(term))
    ) : people;
  }, [people, search]);

  const receivable = items.filter(x => x.debt.direction === 'receivable')
    .reduce((sum, x) => sum + x.remainingMinor, 0);
  const payable = items.filter(x => x.debt.direction === 'payable')
    .reduce((sum, x) => sum + x.remainingMinor, 0);

  function togglePerson(name: string) {
    setSelectedPeople(current =>
      current.some(x => x.toLocaleLowerCase() === name.toLocaleLowerCase())
        ? current.filter(x => x.toLocaleLowerCase() !== name.toLocaleLowerCase())
        : [...current, name]
    );
  }

  function addNewPerson() {
    const name = newPerson.trim().replace(/\s+/g, ' ');
    if (!name) return;
    const duplicate = [...people.map(p => p.name), ...selectedPeople]
      .some(x => x.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (duplicate) {
      setError('This person is already in the list. Select their existing profile instead.');
      return;
    }
    setSelectedPeople(current => [...current, name]);
    setNewPerson('');
    setError('');
  }

  async function createDebt(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!selectedPeople.length) {
      setError('Select at least one person. You can select multiple people to split the amount equally.');
      return;
    }
    const amountValue = Number(amount);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setError('Enter a valid total amount greater than zero.');
      return;
    }
    setBusy(true);
    try {
      const records = await debtService.createForPeople({
        personNames: selectedPeople,
        direction,
        totalAmountMinor: toMinorUnits(amountValue),
        dueDate,
        notes
      });
      const count = records.length;
      setSuccess(count === 1
        ? `Debt record added to ${selectedPeople[0]}'s profile.`
        : `Debt split equally among ${count} people. Each person has an individual record.`);
      setSelectedPeople([]);
      setAmount('');
      setNotes('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save debt records.');
    } finally {
      setBusy(false);
    }
  }

  async function payDebt(id: string, remaining: number, personName: string) {
    const value = window.prompt(
      `Enter amount received/paid for ${personName}. Remaining: ${formatMoney(remaining)}`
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
        notes: 'Manual repayment / collection'
      });
      setError('');
      setSuccess('Payment or collection recorded successfully.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    }
  }

  async function removeDebt(id: string) {
    if (!window.confirm('Delete this debt record and its payment history? This cannot be undone.')) return;
    try {
      await debtService.delete(id);
      setSuccess('Debt record deleted.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete debt record.');
    }
  }

  function toggleExpanded(key: string) {
    setExpandedPeople(current => current.includes(key)
      ? current.filter(x => x !== key)
      : [...current, key]);
  }

  return (
    <div className="page-content debts-page">
      <div className="welcome">
        <div>
          <h1>Debts & Receivables</h1>
          <p className="muted">Person profiles, multiple loans and shared debt splits.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <p>Money to Receive</p>
          <h3 className="income-text">{formatMoney(receivable)}</h3>
        </div>
        <div className="stat-card">
          <p>Money to Pay</p>
          <h3 className="expense-text">{formatMoney(payable)}</h3>
        </div>
      </div>

      <form className="finance-form debt-create-form" onSubmit={createDebt}>
        <div className="debt-form-title">
          <div className="debt-title-icon"><HandCoins size={21}/></div>
          <div>
            <h2>Add Debt / Loan</h2>
            <p className="muted">Add another loan to an existing person or split one total across multiple people.</p>
          </div>
        </div>

        <label>Debt Direction</label>
        <select value={direction} onChange={e => setDirection(e.target.value as typeof direction)}>
          <option value="receivable">I lent money — To receive</option>
          <option value="payable">I borrowed money — To pay</option>
        </select>

        <div className="debt-participant-heading">
          <label>Select people</label>
          <span>{selectedPeople.length} selected</span>
        </div>
        {people.length > 0 ? (
          <div className="debt-person-picker">
            {people.map(person => (
              <label className="debt-person-option" key={person.key}>
                <input
                  type="checkbox"
                  checked={selectedPeople.some(x => x.toLocaleLowerCase() === person.name.toLocaleLowerCase())}
                  onChange={() => togglePerson(person.name)}
                />
                <span>{person.name}</span>
                <small>{person.debts.length} record(s)</small>
              </label>
            ))}
          </div>
        ) : (
          <p className="muted">No saved people yet. Add a person below to create the first profile.</p>
        )}

        <div className="debt-add-person-row">
          <input
            value={newPerson}
            onChange={e => setNewPerson(e.target.value)}
            maxLength={100}
            placeholder="New person's name"
            aria-label="New person's name"
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addNewPerson(); } }}
          />
          <button type="button" className="secondary-action" onClick={addNewPerson} disabled={!newPerson.trim()}>
            <UserPlus size={17}/> Add person
          </button>
        </div>

        {selectedPeople.length > 0 && (
          <div className="selected-person-list">
            <span className="muted">Selected:</span>
            {selectedPeople.map(name => (
              <button type="button" className="person-chip" key={name} onClick={() => togglePerson(name)} title="Remove person">
                {name} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}

        <label>Total Amount (LKR)</label>
        <input type="number" min="0.01" step="0.01" inputMode="decimal"
          value={amount} onChange={e => setAmount(e.target.value)} required placeholder="e.g. 10000.00"/>

        {selectedPeople.length > 1 && Number(amount) > 0 && (
          <div className="debt-split-preview">
            <Split size={18}/>
            <div>
              <strong>Equal split among {selectedPeople.length} people</strong>
              <span>Approximately {formatMoney(Math.floor(toMinorUnits(Number(amount)) / selectedPeople.length))} per person. Any leftover cents are distributed fairly.</span>
            </div>
          </div>
        )}

        <label>Due Date</label>
        <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} required/>

        <label>Notes (optional)</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000}
          placeholder="Purpose, agreement or other details…"/>

        {error && <p className="form-error" role="alert">{error}</p>}
        {success && <p className="success-message" role="status">{success}</p>}

        <button className="submit-button" disabled={busy || !selectedPeople.length || !amount}>
          <Plus size={18}/> {busy ? 'Saving…' : selectedPeople.length > 1 ? `Split & Add for ${selectedPeople.length} People` : 'Add Debt Record'}
        </button>
      </form>

      <section className="section debt-people-section">
        <div className="section-heading">
          <div>
            <h2><Users size={19}/> People & Debt Profiles</h2>
            <p className="muted">{people.length} person profile(s) · Each profile can contain multiple loans.</p>
          </div>
        </div>
        <div className="debt-search">
          <Search size={17}/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search people or notes…"/>
        </div>

        {filteredPeople.length === 0 ? (
          <div className="empty-state">
            <Users size={28}/>
            <p>{people.length ? 'No matching people found.' : 'No debt profiles yet.'}</p>
            <span>Add a debt above to create a person profile.</span>
          </div>
        ) : filteredPeople.map(person => {
          const expanded = expandedPeople.includes(person.key);
          const openBalance = person.receivableMinor + person.payableMinor;
          return (
            <article className="debt-person-card" key={person.key}>
              <button type="button" className="debt-person-card-head" onClick={() => toggleExpanded(person.key)} aria-expanded={expanded}>
                <span className="debt-avatar">{person.name.slice(0, 1).toUpperCase()}</span>
                <span className="debt-person-main">
                  <strong>{person.name}</strong>
                  <small>{person.debts.length} loan / debt record(s)</small>
                </span>
                <span className="debt-person-totals">
                  <strong>{formatMoney(openBalance)}</strong>
                  <small>Outstanding</small>
                </span>
                {expanded ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}
              </button>
              <div className="debt-person-summary">
                <span className="income-text">To receive: {formatMoney(person.receivableMinor)}</span>
                <span className="expense-text">To pay: {formatMoney(person.payableMinor)}</span>
              </div>
              {expanded && (
                <div className="debt-record-list">
                  {person.debts.map(item => (
                    <div className="debt-record" key={item.debt.id}>
                      <div className="debt-record-top">
                        <span className={item.debt.direction === 'receivable' ? 'income-text' : 'expense-text'}>
                          {item.debt.direction === 'receivable' ? 'Money lent / to receive' : 'Money borrowed / to pay'}
                        </span>
                        <span className={`debt-status status-${item.status}`}>{item.status}</span>
                      </div>
                      <div className="debt-record-amounts">
                        <div><small>Original</small><strong>{formatMoney(item.debt.originalAmountMinor)}</strong></div>
                        <div><small>Paid / received</small><strong>{formatMoney(item.paidMinor)}</strong></div>
                        <div><small>Remaining</small><strong>{formatMoney(item.remainingMinor)}</strong></div>
                      </div>
                      <div className="debt-record-meta">
                        <span>Due: {item.debt.dueDate}</span>
                        <span>{item.payments.length} payment(s)</span>
                      </div>
                      {item.debt.notes && <p className="muted debt-notes">{item.debt.notes}</p>}
                      {item.payments.length > 0 && (
                        <details className="debt-payment-history">
                          <summary>View payment history</summary>
                          {item.payments.map(payment => (
                            <div key={payment.id}>
                              <span>{payment.paymentDate}</span>
                              <strong>{formatMoney(payment.amountMinor)}</strong>
                            </div>
                          ))}
                        </details>
                      )}
                      <div className="debt-record-actions">
                        {item.remainingMinor > 0 && (
                          <button type="button" className="submit-button" onClick={() => payDebt(item.debt.id, item.remainingMinor, person.name)}>
                            <CheckCircle2 size={16}/> Record payment / collection
                          </button>
                        )}
                        <button type="button" className="delete-budget" onClick={() => removeDebt(item.debt.id)}>
                          <Trash2 size={15}/> Delete record
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
