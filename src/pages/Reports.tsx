import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getMonthlyReport } from '../services/report.service';
import { formatMoney } from '../utils/money';

type MonthlyReportData = Awaited<ReturnType<typeof getMonthlyReport>>;

export default function Reports() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [report, setReport] = useState<MonthlyReportData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setError('');
        const result = await getMonthlyReport(year, month);
        if (active) setReport(result);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load report.');
      }
    }
    void load();
    return () => { active = false; };
  }, [year, month]);

  function exportPDF() {
    if (!report) return;
    const doc = new jsPDF();
    const monthName = new Date(year, month - 1, 1).toLocaleString('en', { month: 'long' });
    let y = 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('MR RISHBOY Finance', 15, y);
    y += 9;
    doc.setFontSize(13);
    doc.text(`${monthName} ${year} — Monthly Report`, 15, y);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const lines = [
      `Total Income: ${formatMoney(report.incomeMinor)}`,
      `Total Expenses: ${formatMoney(report.expenseMinor)}`,
      `Net Balance: ${formatMoney(report.netMinor)}`,
      `Transactions: ${report.transactionCount}`
    ];
    for (const line of lines) { doc.text(line, 15, y); y += 8; }
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text('Expenses by Category', 15, y);
    y += 9;
    doc.setFont('helvetica', 'normal');
    for (const item of report.categoryTotals) {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(item.name.slice(0, 35), 15, y);
      doc.text(formatMoney(item.totalMinor), 195, y, { align: 'right' });
      y += 8;
    }
    y = Math.min(y + 12, 285);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text('Created by MR RISHBOY', 105, y, { align: 'center' });
    doc.save(`mr-rishboy-finance-${year}-${String(month).padStart(2, '0')}.pdf`);
  }

  return (
    <section className="page-content">
      <div className="section-heading"><div><h1>Monthly Reports</h1><p className="muted">Income, expenses and category analysis.</p></div>
        <button className="submit-button" type="button" onClick={exportPDF} disabled={!report}><Download size={17} /> Export PDF</button>
      </div>
      <div className="finance-form">
        <label>Month
          <select value={month} onChange={e => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(value => (
              <option key={value} value={value}>{new Date(2000, value - 1, 1).toLocaleString('en', { month: 'long' })}</option>
            ))}
          </select>
        </label>
        <label>Year
          <input type="number" min="2000" max="2100" value={year} onChange={e => setYear(Number(e.target.value))} />
        </label>
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      {report && <>
        <div className="wallet-grid report-grid">
          <article className="finance-card"><h3>Total Income</h3><strong className="income-text">{formatMoney(report.incomeMinor)}</strong></article>
          <article className="finance-card"><h3>Total Expenses</h3><strong className="expense-text">{formatMoney(report.expenseMinor)}</strong></article>
          <article className="finance-card"><h3>Net Balance</h3><strong>{formatMoney(report.netMinor)}</strong></article>
          <article className="finance-card"><h3>Transactions</h3><strong>{report.transactionCount}</strong></article>
        </div>
        <article className="finance-card backup-panel">
          <h2>Expenses by Category</h2>
          {!report.categoryTotals.length && <p className="muted">No expenses for this month.</p>}
          {report.categoryTotals.map(item => (
            <div key={item.categoryId} className="report-row">
              <span>{item.name}</span><strong>{formatMoney(item.totalMinor)}</strong>
            </div>
          ))}
        </article>
      </>}
    </section>
  );
}
