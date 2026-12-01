import { useEffect, useState } from 'react';
import { initializeDatabase } from './database/seed';
import { useTheme } from './hooks/useTheme';
import PinLock from './components/PinLock';
import { securityService } from './services/security.service';
import { recurringService } from './services/recurring.service';
import Transactions from './pages/Transactions';
import WeeklyBudget from './pages/WeeklyBudget';
import Debts from './pages/Debts';
import Savings from './pages/Savings';
import Wallets from './pages/Wallets';
import Settings from './pages/Settings';
import Reports from './pages/Reports';
import Backup from './pages/Backup';
import Recurring from './pages/Recurring';
import Dashboard from './pages/Dashboard';
import Updates from './pages/Updates';
import WhatsNew from './components/WhatsNew';
import PwaUpdateNotice from './components/PwaUpdateNotice';
import RemoteUpdateNotice from './components/RemoteUpdateNotice';
import { APP_VERSION } from './config/appVersion';
import {
  LayoutDashboard, ArrowLeftRight, Wallet, HandCoins, CalendarClock,
  ChartNoAxesCombined, Settings as SettingsIcon, Plus,
  Search, PiggyBank, Menu, X, Database, LockKeyhole, Download
} from 'lucide-react';

export type Page =
  | 'dashboard' | 'transactions' | 'budget' | 'debts'
  | 'savings' | 'wallets' | 'recurring' | 'reports' | 'backup' | 'updates' | 'settings';

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budget', label: 'Weekly Budget', icon: Wallet },
  { id: 'debts', label: 'Debts & Receivables', icon: HandCoins },
  { id: 'savings', label: 'Savings Goals', icon: PiggyBank },
  { id: 'wallets', label: 'Wallets', icon: Wallet },
  { id: 'recurring', label: 'Recurring', icon: CalendarClock },
  { id: 'reports', label: 'Reports', icon: ChartNoAxesCombined },
  { id: 'backup', label: 'Backup & Restore', icon: Database },
  { id: 'updates', label: 'Updates', icon: Download },
  { id: 'settings', label: 'Settings', icon: SettingsIcon }
] as const;

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const { theme, toggleTheme } = useTheme();
  const [unlocked, setUnlocked] = useState(() => !securityService.isEnabled());
  const [lastActivity, setLastActivity] = useState(Date.now());

  useEffect(() => {
    initializeDatabase()
      .then(async () => {
        try { await recurringService.processDue(); }
        catch (err) { console.error('Recurring transactions could not be processed', err); }
        setDatabaseReady(true);
      })
      .catch(err => {
        console.error('Database initialization failed', err);
        setDatabaseError('Database initialization failed. Please close and reopen the app. Your saved records have not been intentionally deleted.');
      });
  }, []);

  useEffect(() => {
    const onSecurityChange = () => {
      setUnlocked(!securityService.isEnabled());
    };
    window.addEventListener('finance-security-change', onSecurityChange);
    return () => window.removeEventListener('finance-security-change', onSecurityChange);
  }, []);

  useEffect(() => {
    if (!securityService.isEnabled() || !unlocked) return;

    const events = ['pointerdown', 'keydown', 'touchstart'];
    const updateActivity = () => setLastActivity(Date.now());
    events.forEach(event => window.addEventListener(event, updateActivity));

    const interval = window.setInterval(() => {
      if (Date.now() - lastActivity >= 5 * 60 * 1000) {
        setUnlocked(false);
      }
    }, 5000);

    return () => {
      events.forEach(event => window.removeEventListener(event, updateActivity));
      window.clearInterval(interval);
    };
  }, [lastActivity, unlocked]);

  if (databaseError) {
    return <div className="startup-message" role="alert">{databaseError}</div>;
  }

  if (!databaseReady) {
    return <div className="startup-message">Loading MR RISHBOY Finance…</div>;
  }

  if (securityService.isEnabled() && !unlocked) {
    return <PinLock onUnlock={() => {
      setLastActivity(Date.now());
      setUnlocked(true);
    }} />;
  }

  const navigate = (nextPage: Page) => {
    setPage(nextPage);
    setMenuOpen(false);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">R</div>
          <div className="brand-copy">
            <strong>MR RISHBOY</strong>
            <small>PERSONAL FINANCE</small>
          </div>
          <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav>
          {navigation.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? 'active' : ''}`}
                onClick={() => navigate(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <strong className="sidebar-watermark">MR RISHBOY</strong>
          <small>Created by the developer</small>
          <small>Offline-first · v{APP_VERSION}</small>
        </div>
      </aside>

      {menuOpen && (
        <button className="menu-overlay" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />
      )}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>

          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search transactions…"
              aria-label="Search transactions"
              value={searchTerm}
              onFocus={() => setPage('transactions')}
              onChange={e => {
                setSearchTerm(e.target.value);
                setPage('transactions');
              }}
            />
          </div>

          <button type="button" className="theme-button" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          {securityService.isEnabled() && (
            <button type="button" className="lock-button" onClick={() => setUnlocked(false)} title="Lock app">
              <LockKeyhole size={18} />
            </button>
          )}

          <button className="add-button" onClick={() => navigate('transactions')}>
            <Plus size={18} />
            <span>Add Transaction</span>
          </button>
        </header>

        <WhatsNew />
        <PwaUpdateNotice />
        <RemoteUpdateNotice onOpenUpdateCenter={() => navigate('updates')} />

        {page === 'dashboard' ? (
          <Dashboard onNavigate={navigate} />
        ) : page === 'transactions' ? (
          <Transactions initialSearch={searchTerm} />
        ) : page === 'budget' ? (
          <WeeklyBudget />
        ) : page === 'debts' ? (
          <Debts />
        ) : page === 'savings' ? (
          <Savings />
        ) : page === 'wallets' ? (
          <Wallets />
        ) : page === 'recurring' ? (
          <Recurring />
        ) : page === 'reports' ? (
          <Reports />
        ) : page === 'backup' ? (
          <Backup />
        ) : page === 'updates' ? (
          <Updates />
        ) : (
          <Settings />
        )}
        <footer className="global-creator-watermark">
          <strong>MR RISHBOY</strong>
          <span>Created by MR RISHBOY · Personal Finance Management</span>
        </footer>
      </main>

      <nav className="mobile-navigation">
        {navigation.slice(0, 5).map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={page === item.id ? 'mobile-active' : ''}
              onClick={() => navigate(item.id)}
              aria-label={item.label}
            >
              <Icon size={20} />
              <small>{item.id === 'transactions' ? 'Activity' : item.id === 'budget' ? 'Budget' : item.label}</small>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
