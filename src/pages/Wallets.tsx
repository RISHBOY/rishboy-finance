import { useEffect, useState } from 'react';
import { ArrowLeftRight, Plus, Wallet as WalletIcon } from 'lucide-react';
import { walletService } from '../services/wallet.service';
import { transferService } from '../services/transfer.service';
import { db } from '../database/database';
import { formatMoney } from '../utils/money';
import { toLocalISODate, formatDate } from '../utils/localDate';
import type { Wallet } from '../types/wallet';
import type { WalletRecord } from '../types/finance';
import type { WalletTransfer } from '../types/wallet';

type WalletItem = Wallet | WalletRecord;

export default function Wallets() {
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [transfers, setTransfers] = useState<WalletTransfer[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState<'cash' | 'bank' | 'ewallet' | 'other'>('cash');
  const [opening, setOpening] = useState('0');
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(toLocalISODate());
  const [transferNote, setTransferNote] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const [all, transferRows] = await Promise.all([
      walletService.getAll(),
      db.walletTransfers.orderBy('date').reverse().limit(10).toArray()
    ]);
    setWallets(all);
    setTransfers(transferRows);
    const result: Record<string, number> = {};
    for (const wallet of all) result[wallet.id] = await walletService.getBalance(wallet.id);
    setBalances(result);
    if (all.length && !all.some(wallet => wallet.id === fromWalletId)) {
      setFromWalletId(all[0].id);
    }
    if (all.length > 1 && (!all.some(wallet => wallet.id === toWalletId) || toWalletId === fromWalletId)) {
      setToWalletId(all.find(wallet => wallet.id !== (fromWalletId || all[0].id))?.id ?? all[1].id);
    }
  }

  useEffect(() => {
    void load().catch(err => setError(err instanceof Error ? err.message : 'Unable to load wallets.'));
  }, []);

  async function addWallet(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await walletService.create({ name, type, openingBalance: Number(opening) });
      setName('');
      setOpening('0');
      await load();
      setMessage('Wallet created.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add wallet.');
    }
  }

  async function makeTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await transferService.create({
        fromWalletId,
        toWalletId,
        amount: Number(transferAmount),
        date: transferDate,
        note: transferNote
      });
      setTransferAmount('');
      setTransferNote('');
      await load();
      setMessage('Wallet transfer recorded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed.');
    }
  }

  async function removeWallet(id: string) {
    if (!window.confirm('Delete this wallet? Wallets with linked records cannot be deleted.')) return;
    try {
      await walletService.delete(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete wallet.');
    }
  }

  return (
    <section className="page-content">
      <h1>Wallets</h1>
      <p className="muted">Manage cash, bank accounts, e-wallets and transfers.</p>

      <form onSubmit={addWallet} className="finance-form">
        <h2><Plus size={18} /> Add Wallet</h2>
        <label>Wallet name
          <input value={name} onChange={e => setName(e.target.value)} maxLength={60} required placeholder="e.g. Cash, BOC Savings" />
        </label>
        <label>Wallet type
          <select value={type} onChange={e => setType(e.target.value as typeof type)}>
            <option value="cash">Cash</option>
            <option value="bank">Bank account</option>
            <option value="ewallet">E-wallet</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label>Opening balance (LKR)
          <input type="number" min="0" step="0.01" value={opening} onChange={e => setOpening(e.target.value)} required />
        </label>
        <button type="submit" className="submit-button">Add Wallet</button>
      </form>

      <section className="section">
        <h2>Your Wallets</h2>
        <div className="wallet-grid">
          {wallets.map(wallet => (
            <article className="finance-card" key={wallet.id}>
              <div className="section-heading"><h3>{wallet.name}</h3><WalletIcon size={20} /></div>
              <p className="muted">{wallet.type.toUpperCase()}</p>
              <strong className="wallet-balance">{formatMoney(balances[wallet.id] ?? 0)}</strong>
              <button type="button" onClick={() => void removeWallet(wallet.id)}>Delete wallet</button>
            </article>
          ))}
        </div>
      </section>

      <form onSubmit={makeTransfer} className="finance-form">
        <h2><ArrowLeftRight size={18} /> Transfer Between Wallets</h2>
        {wallets.length < 2 ? <p className="muted">Create at least two wallets to make a transfer.</p> : <>
          <label>From wallet
            <select value={fromWalletId} onChange={e => { const next = e.target.value; setFromWalletId(next); if (next === toWalletId) setToWalletId(wallets.find(wallet => wallet.id !== next)?.id ?? ''); }} required>
              {wallets.map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.name} · {formatMoney(balances[wallet.id] ?? 0)}</option>)}
            </select>
          </label>
          <label>To wallet
            <select value={toWalletId} onChange={e => setToWalletId(e.target.value)} required>
              {wallets.filter(wallet => wallet.id !== fromWalletId).map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.name}</option>)}
            </select>
          </label>
          <label>Amount (LKR)
            <input type="number" min="0.01" step="0.01" value={transferAmount} onChange={e => setTransferAmount(e.target.value)} required />
          </label>
          <label>Date
            <input type="date" value={transferDate} onChange={e => setTransferDate(e.target.value)} required />
          </label>
          <label>Note (optional)
            <input value={transferNote} onChange={e => setTransferNote(e.target.value)} maxLength={500} />
          </label>
          <button type="submit" className="submit-button">Transfer Money</button>
        </>}
      </form>

      {transfers.length > 0 && <section className="section">
        <h2>Recent Transfers</h2>
        <div className="recent-list">
          {transfers.map(transfer => {
            const from = wallets.find(wallet => wallet.id === transfer.fromWalletId)?.name ?? 'Unknown wallet';
            const to = wallets.find(wallet => wallet.id === transfer.toWalletId)?.name ?? 'Unknown wallet';
            return <div className="recent-row" key={transfer.id}>
              <div className="recent-icon income"><ArrowLeftRight size={18} /></div>
              <div className="recent-description"><strong>{from} → {to}</strong><span>{formatDate(transfer.date)}{transfer.note ? ` · ${transfer.note}` : ''}</span></div>
              <strong>{formatMoney(transfer.amountMinor)}</strong>
            </div>;
          })}
        </div>
      </section>}

      {message && <p className="success-message">{message}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </section>
  );
}
