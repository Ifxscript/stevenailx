import { useState, useEffect, useMemo } from 'react';
import {
  collection, query, orderBy, limit, onSnapshot,
  addDoc, deleteDoc, doc
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import {
  Activity, MousePointerClick, Eye, Users, Search,
  Plus, Trash2, TrendingUp, Wallet, ReceiptText, Percent
} from 'lucide-react';
import { adminToast } from '../../lib/adminToast';
import './AuditManager.css';

const EXPENSE_CATEGORIES = ['Supplies', 'Rent', 'Staff', 'Marketing', 'Utilities', 'Equipment', 'Other'];

const naira = (n) => `₦${Number(n || 0).toLocaleString()}`;

function fmtTimestamp(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    const diffMs = Date.now() - d.getTime();
    if (diffMs < 60_000) return 'Just now';
    if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)}m ago`;
    if (diffMs < 86_400_000) {
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

function fmtShortDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

function monthKey(iso) {
  if (!iso) return '';
  return String(iso).slice(0, 7); // YYYY-MM
}

function fmtMonthLabel(ym) {
  if (!ym) return 'Unknown';
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

export default function AuditManager() {
  const [tab, setTab] = useState('activity'); // 'activity' | 'profit'

  // ── Activity state ──
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');
  const [actorFilter, setActorFilter] = useState('all'); // 'all' | 'known' | 'unknown'
  const [eventFilter, setEventFilter] = useState('all'); // 'all' | 'page_view' | 'click'
  const [search, setSearch] = useState('');

  // ── Profit state ──
  const [bookings, setBookings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [profitLoading, setProfitLoading] = useState(true);
  const [profitError, setProfitError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Supplies',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    note: '',
  });

  // Live audit logs stream
  useEffect(() => {
    const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(250));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLogsError('');
        setLogsLoading(false);
      },
      (err) => {
        console.error('[audit_logs]', err);
        setLogsError(err?.message || 'Could not load activity logs.');
        setLogsLoading(false);
      }
    );
    return unsub;
  }, []);

  // Live revenue (Paystack API on Vercel, Firestore bookings fallback locally) + expenses stream
  useEffect(() => {
    let active = true;
    let gotRevenue = false;
    let gotExpenses = false;
    const checkDone = () => {
      if (active && gotRevenue && gotExpenses) setProfitLoading(false);
    };

    let unsubBookings = null;

    const subscribeFirestoreBookings = () => {
      unsubBookings = onSnapshot(
        collection(db, 'bookings'),
        (snap) => {
          const list = [];
          snap.forEach((docSnap) => {
            const b = docSnap.data();
            if (b.isTest || b.paymentDomain === 'test' || b.status === 'cancelled') return;

            const isPaid =
              b.paymentStatus === 'deposit_paid' ||
              b.paymentStatus === 'full_paid' ||
              Number(b.amountPaid) > 0 ||
              b.status === 'confirmed' ||
              b.status === 'completed';
            if (!isPaid) return;

            const amount = Number(b.amountPaid || (b.status === 'completed' ? b.totalPrice : b.depositAmount) || b.totalPrice || 0);
            if (amount <= 0) return;

            const rawDate = b.paidAt || b.updatedAt || b.createdAt || b.date || '';
            const dateIso =
              typeof rawDate === 'string'
                ? rawDate
                : rawDate?.toDate
                  ? rawDate.toDate().toISOString()
                  : '';

            list.push({
              id: docSnap.id,
              amount,
              date: dateIso,
              month: monthKey(dateIso),
            });
          });
          if (active) {
            setBookings(list);
            gotRevenue = true;
            checkDone();
          }
        },
        (err) => {
          console.error('[audit bookings]', err);
          if (active) {
            setProfitError(err?.message || 'Could not load booking revenue.');
            gotRevenue = true;
            checkDone();
          }
        }
      );
    };

    // Try live Paystack API first; fall back to Firestore bookings in local dev
    (async () => {
      try {
        const r = await fetch('/api/payment-history', {
          headers: { 'x-internal-secret': import.meta.env.VITE_SEND_EMAIL_SECRET || '' },
        });
        const ct = r.headers.get('content-type') || '';
        if (r.ok && ct.includes('application/json')) {
          const data = await r.json();
          if (!data.error && Array.isArray(data.payments)) {
            const live = data.payments
              .filter((p) => !p.domain || p.domain === 'live')
              .map((p) => ({
                id: p.id,
                amount: Number(p.amountPaid || 0),
                date: p.paidAt || '',
                month: monthKey(p.paidAt || ''),
              }));
            if (active) {
              setBookings(live);
              gotRevenue = true;
              checkDone();
            }
            return;
          }
        }
      } catch {
        // Fall through to Firestore
      }
      if (active) subscribeFirestoreBookings();
    })();

    const unsubExpenses = onSnapshot(
      query(collection(db, 'expenses'), orderBy('date', 'desc')),
      (snap) => {
        if (active) {
          setExpenses(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          gotExpenses = true;
          checkDone();
        }
      },
      (err) => {
        console.error('[audit expenses]', err);
        if (active) {
          setProfitError((prev) => prev || err?.message || 'Could not load expenses.');
          gotExpenses = true;
          checkDone();
        }
      }
    );

    return () => {
      active = false;
      if (unsubBookings) unsubBookings();
      unsubExpenses();
    };
  }, []);

  // ── Activity metrics & filters ──
  const activityStats = useMemo(() => {
    const pageViews = logs.filter((l) => l.event === 'page_view').length;
    const clicks = logs.filter((l) => l.event === 'click').length;
    const knownSet = new Set(logs.filter((l) => l.actorType === 'known' && l.userEmail).map((l) => l.userEmail));
    const unknownSet = new Set(logs.filter((l) => l.actorType !== 'known' && l.visitorId).map((l) => l.visitorId));
    return {
      total: logs.length,
      pageViews,
      clicks,
      knownUsers: knownSet.size,
      unknownVisitors: unknownSet.size,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (actorFilter !== 'all' && (l.actorType || 'unknown') !== actorFilter) return false;
      if (eventFilter !== 'all' && l.event !== eventFilter) return false;
      if (q) {
        const hay = `${l.userName || ''} ${l.userEmail || ''} ${l.visitorId || ''} ${l.path || ''} ${l.label || ''} ${l.device || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, actorFilter, eventFilter, search]);

  // ── Profit metrics & monthly ledger ──
  const availableMonths = useMemo(() => {
    const set = new Set();
    bookings.forEach((b) => b.month && set.add(b.month));
    expenses.forEach((e) => {
      const mk = monthKey(e.date);
      if (mk) set.add(mk);
    });
    return Array.from(set).sort().reverse();
  }, [bookings, expenses]);

  const filteredBookings = useMemo(
    () => (selectedMonth === 'all' ? bookings : bookings.filter((b) => b.month === selectedMonth)),
    [bookings, selectedMonth]
  );

  const filteredExpenses = useMemo(
    () => (selectedMonth === 'all' ? expenses : expenses.filter((e) => monthKey(e.date) === selectedMonth)),
    [expenses, selectedMonth]
  );

  const grossRevenue = useMemo(
    () => filteredBookings.reduce((sum, b) => sum + (b.amount || 0), 0),
    [filteredBookings]
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const netProfit = grossRevenue - totalExpenses;
  const marginPct = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;

  const monthlySummary = useMemo(() => {
    return availableMonths.map((ym) => {
      const mBookings = bookings.filter((b) => b.month === ym);
      const mExpenses = expenses.filter((e) => monthKey(e.date) === ym);
      const rev = mBookings.reduce((s, b) => s + (b.amount || 0), 0);
      const exp = mExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
      const net = rev - exp;
      const margin = rev > 0 ? Math.round((net / rev) * 100) : 0;
      return { ym, count: mBookings.length, rev, exp, net, margin };
    });
  }, [availableMonths, bookings, expenses]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const numericAmount = Number(expForm.amount);
    if (!expForm.title.trim() || !numericAmount || numericAmount <= 0) return;

    setSavingExpense(true);
    try {
      await addDoc(collection(db, 'expenses'), {
        title: expForm.title.trim(),
        category: expForm.category,
        amount: numericAmount,
        date: expForm.date || new Date().toISOString().slice(0, 10),
        note: expForm.note.trim(),
        createdAt: new Date().toISOString(),
      });
      setExpForm({
        title: '',
        category: 'Supplies',
        amount: '',
        date: new Date().toISOString().slice(0, 10),
        note: '',
      });
      setShowExpenseForm(false);
      adminToast.success('Expense recorded');
    } catch (err) {
      console.error(err);
      adminToast.error('Failed to save expense');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await deleteDoc(doc(db, 'expenses', id));
      adminToast.success('Expense removed');
    } catch {
      adminToast.error('Failed to remove expense');
    }
  };

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-page-title">Audit &amp; Profit</h1>
      </div>

      {/* Top Tabs */}
      <div className="adm-tabs" role="tablist" aria-label="Audit sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'activity'}
          className={`adm-tab ${tab === 'activity' ? 'active' : ''}`}
          onClick={() => setTab('activity')}
        >
          <span>User Activity</span>
          <span className="adm-tab-count">{logs.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'profit'}
          className={`adm-tab ${tab === 'profit' ? 'active' : ''}`}
          onClick={() => setTab('profit')}
        >
          <span>Profit Audit</span>
        </button>
      </div>

      {/* ═══════════════════════════════════════════
          TAB 1: USER ACTIVITY AUDIT LOG
          ═══════════════════════════════════════════ */}
      {tab === 'activity' && (
        <>
          <div className="adm-kpi-grid">
            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Logged Actions</span>
                <Activity size={15} />
              </div>
              <div className="adm-kpi-value">{activityStats.total}</div>
              <div className="adm-kpi-sub">Latest 250 events</div>
            </div>

            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Page Views</span>
                <Eye size={15} />
              </div>
              <div className="adm-kpi-value">{activityStats.pageViews}</div>
              <div className="adm-kpi-sub">Route visits</div>
            </div>

            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Button Clicks</span>
                <MousePointerClick size={15} />
              </div>
              <div className="adm-kpi-value">{activityStats.clicks}</div>
              <div className="adm-kpi-sub">Interactive taps</div>
            </div>

            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Unique Visitors</span>
                <Users size={15} />
              </div>
              <div className="adm-kpi-value">
                {activityStats.knownUsers + activityStats.unknownVisitors}
              </div>
              <div className="adm-kpi-sub">
                {activityStats.knownUsers} known · {activityStats.unknownVisitors} unknown
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="adm-card aud-filter-bar">
            <div className="aud-search-wrap">
              <Search size={15} className="aud-search-icon" />
              <input
                type="text"
                className="adm-input"
                placeholder="Search user, visitor ID, page, or button…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="aud-pill-group" role="group" aria-label="Filter by identity">
              {[
                { id: 'all', label: 'All' },
                { id: 'known', label: 'Known' },
                { id: 'unknown', label: 'Unknown' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`aud-pill ${actorFilter === opt.id ? 'active' : ''}`}
                  onClick={() => setActorFilter(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="aud-pill-group" role="group" aria-label="Filter by event type">
              {[
                { id: 'all', label: 'All events' },
                { id: 'page_view', label: 'Page views' },
                { id: 'click', label: 'Clicks' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`aud-pill ${eventFilter === opt.id ? 'active' : ''}`}
                  onClick={() => setEventFilter(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {logsError && (
            <div style={{ background: 'var(--adm-accent-bg)', border: '1px solid var(--adm-accent-border)', borderRadius: 12, padding: '12px 16px', marginBottom: 16, fontSize: '0.84rem', color: 'var(--adm-accent)' }}>
              {logsError}
            </div>
          )}

          {logsLoading ? (
            <div className="adm-empty">Loading activity…</div>
          ) : filteredLogs.length === 0 ? (
            <div className="adm-empty">
              No activity recorded yet. Visits and clicks on the live site will appear here in real time.
            </div>
          ) : (
            <>
              {/* Desktop Activity Ledger */}
              <div className="adm-card aud-table-wrap">
                <table className="aud-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Visitor</th>
                      <th>Event</th>
                      <th>Action / Page</th>
                      <th>Device</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => {
                      const isKnown = log.actorType === 'known';
                      return (
                        <tr key={log.id}>
                          <td className="adm-tabular" style={{ whiteSpace: 'nowrap', color: 'var(--adm-muted)' }}>
                            {fmtTimestamp(log.createdAt)}
                          </td>
                          <td>
                            <div className="aud-actor-name">
                              {isKnown ? (log.userName || log.userEmail || 'Signed-in user') : `Visitor ${log.visitorId?.slice(-6) || ''}`}
                            </div>
                            <div className="aud-actor-sub">
                              {isKnown ? log.userEmail : 'Unknown · Anonymous'}
                            </div>
                          </td>
                          <td>
                            <span className={`aud-event-dot ${log.event}`}>
                              {log.event === 'click' ? 'Click' : 'Page view'}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 500, color: 'var(--adm-ink)', overflowWrap: 'anywhere' }}>
                              {log.event === 'click' ? (log.label || 'Button') : log.path}
                            </div>
                            {log.event === 'click' && (
                              <div className="aud-mono">{log.path}</div>
                            )}
                          </td>
                          <td style={{ color: 'var(--adm-muted)', whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                            {log.device || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Activity Cards */}
              <div className="aud-cards-mobile">
                {filteredLogs.map((log) => {
                  const isKnown = log.actorType === 'known';
                  return (
                    <div key={log.id} className="adm-card aud-mobile-card">
                      <div className="aud-mobile-top">
                        <span className={`aud-event-dot ${log.event}`}>
                          {log.event === 'click' ? 'Click' : 'Page view'}
                        </span>
                        <span className="adm-tabular" style={{ fontSize: '0.75rem', color: 'var(--adm-muted)' }}>
                          {fmtTimestamp(log.createdAt)}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', overflowWrap: 'anywhere' }}>
                        {log.event === 'click' ? (log.label || 'Button') : log.path}
                      </div>
                      <div className="aud-actor-sub">
                        {isKnown ? (log.userEmail || log.userName) : `Unknown (${log.visitorId})`} · {log.device || 'Unknown device'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* ═══════════════════════════════════════════
          TAB 2: PROFIT AUDIT (REVENUE vs EXPENSES)
          ═══════════════════════════════════════════ */}
      {tab === 'profit' && (
        <>
          <div className="adm-section-head" style={{ marginBottom: 18 }}>
            <select
              aria-label="Filter profit by month"
              className="adm-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              <option value="all">All Time</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>{fmtMonthLabel(ym)}</option>
              ))}
            </select>

            <button
              type="button"
              className="adm-btn adm-btn-primary"
              onClick={() => setShowExpenseForm((v) => !v)}
            >
              <Plus size={15} />
              <span>{showExpenseForm ? 'Close' : 'Add Expense'}</span>
            </button>
          </div>

          {showExpenseForm && (
            <form className="adm-card aud-expense-form" onSubmit={handleAddExpense}>
              <div className="aud-field aud-field-wide">
                <label htmlFor="exp-title">Expense Description</label>
                <input
                  id="exp-title"
                  className="adm-input"
                  placeholder="e.g. Gel polish restock, Studio rent"
                  value={expForm.title}
                  onChange={(e) => setExpForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div className="aud-field">
                <label htmlFor="exp-cat">Category</label>
                <select
                  id="exp-cat"
                  className="adm-select"
                  value={expForm.category}
                  onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))}
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="aud-field">
                <label htmlFor="exp-amount">Amount (₦)</label>
                <input
                  id="exp-amount"
                  type="number"
                  min="1"
                  className="adm-input adm-tabular"
                  placeholder="25000"
                  value={expForm.amount}
                  onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))}
                  required
                />
              </div>

              <div className="aud-field">
                <label htmlFor="exp-date">Date</label>
                <input
                  id="exp-date"
                  type="date"
                  className="adm-input adm-tabular"
                  value={expForm.date}
                  onChange={(e) => setExpForm((p) => ({ ...p, date: e.target.value }))}
                  required
                />
              </div>

              <div className="aud-field aud-field-wide">
                <label htmlFor="exp-note">Note (optional)</label>
                <input
                  id="exp-note"
                  className="adm-input"
                  placeholder="Vendor or receipt reference"
                  value={expForm.note}
                  onChange={(e) => setExpForm((p) => ({ ...p, note: e.target.value }))}
                />
              </div>

              <div className="aud-form-actions">
                <button type="button" className="adm-btn" onClick={() => setShowExpenseForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={savingExpense}>
                  {savingExpense ? 'Saving…' : 'Save Expense'}
                </button>
              </div>
            </form>
          )}

          {/* Profit KPIs */}
          <div className="adm-kpi-grid">
            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Gross Revenue</span>
                <ReceiptText size={15} />
              </div>
              <div className="adm-kpi-value">{naira(grossRevenue)}</div>
              <div className="adm-kpi-sub">
                {filteredBookings.length} paid {filteredBookings.length === 1 ? 'booking' : 'bookings'}
              </div>
            </div>

            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Expenses</span>
                <Wallet size={15} />
              </div>
              <div className="adm-kpi-value">{naira(totalExpenses)}</div>
              <div className="adm-kpi-sub">
                {filteredExpenses.length} {filteredExpenses.length === 1 ? 'entry' : 'entries'}
              </div>
            </div>

            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Net Profit</span>
                <TrendingUp size={15} />
              </div>
              <div className={`adm-kpi-value ${netProfit < 0 ? 'accent' : ''}`}>
                {netProfit < 0 ? `-${naira(Math.abs(netProfit))}` : naira(netProfit)}
              </div>
              <div className={`adm-kpi-sub ${netProfit >= 0 ? 'up' : 'down'}`}>
                Revenue minus expenses
              </div>
            </div>

            <div className="adm-kpi">
              <div className="adm-kpi-top">
                <span className="adm-kpi-label">Profit Margin</span>
                <Percent size={15} />
              </div>
              <div className="adm-kpi-value">{marginPct}%</div>
              <div className="adm-kpi-sub">Net / Gross</div>
            </div>
          </div>

          {profitError && (
            <div style={{ background: 'var(--adm-accent-bg)', border: '1px solid var(--adm-accent-border)', borderRadius: 12, padding: '12px 16px', marginBottom: 16, fontSize: '0.84rem', color: 'var(--adm-accent)' }}>
              {profitError}
            </div>
          )}

          {profitLoading ? (
            <div className="adm-empty">Loading financial records…</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
              {/* Monthly Breakdown */}
              {monthlySummary.length > 0 && (
                <div>
                  <div className="adm-section-head">
                    <h2 className="adm-section-title">Monthly Breakdown</h2>
                  </div>
                  <div className="adm-card aud-table-wrap">
                    <table className="aud-table">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th className="right">Paid Bookings</th>
                          <th className="right">Revenue</th>
                          <th className="right">Expenses</th>
                          <th className="right">Net Profit</th>
                          <th className="right">Margin</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthlySummary.map((row) => (
                          <tr key={row.ym}>
                            <td style={{ fontWeight: 600 }}>{fmtMonthLabel(row.ym)}</td>
                            <td className="right adm-tabular" style={{ color: 'var(--adm-sub)' }}>{row.count}</td>
                            <td className="right adm-tabular">{naira(row.rev)}</td>
                            <td className="right adm-tabular" style={{ color: 'var(--adm-sub)' }}>{naira(row.exp)}</td>
                            <td className={`right ${row.net >= 0 ? 'aud-profit-pos' : 'aud-profit-neg'}`}>
                              {row.net < 0 ? `-${naira(Math.abs(row.net))}` : naira(row.net)}
                            </td>
                            <td className="right adm-tabular" style={{ color: 'var(--adm-muted)' }}>{row.margin}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Expense Ledger */}
              <div>
                <div className="adm-section-head">
                  <h2 className="adm-section-title">
                    Expenses
                    <span className="adm-section-count">{filteredExpenses.length}</span>
                  </h2>
                </div>

                {filteredExpenses.length === 0 ? (
                  <div className="adm-empty">No expenses recorded for this period.</div>
                ) : (
                  <>
                    <div className="adm-card aud-table-wrap">
                      <table className="aud-table">
                        <thead>
                          <tr>
                            <th>Description</th>
                            <th>Category</th>
                            <th>Date</th>
                            <th className="right">Amount</th>
                            <th className="right" style={{ width: 48 }} />
                          </tr>
                        </thead>
                        <tbody>
                          {filteredExpenses.map((exp) => (
                            <tr key={exp.id}>
                              <td>
                                <div style={{ fontWeight: 600 }}>{exp.title}</div>
                                {exp.note && <div className="aud-actor-sub">{exp.note}</div>}
                              </td>
                              <td>
                                <span className="adm-badge adm-badge-muted">{exp.category || 'Other'}</span>
                              </td>
                              <td className="adm-tabular" style={{ whiteSpace: 'nowrap', color: 'var(--adm-sub)' }}>
                                {fmtShortDate(exp.date)}
                              </td>
                              <td className="right adm-tabular" style={{ fontWeight: 600 }}>
                                {naira(exp.amount)}
                              </td>
                              <td className="right">
                                <button
                                  type="button"
                                  className="aud-del-btn"
                                  aria-label={`Delete ${exp.title}`}
                                  onClick={() => handleDeleteExpense(exp.id)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="aud-cards-mobile">
                      {filteredExpenses.map((exp) => (
                        <div key={exp.id} className="adm-card aud-mobile-card">
                          <div className="aud-mobile-top">
                            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{exp.title}</span>
                            <button
                              type="button"
                              className="aud-del-btn"
                              aria-label={`Delete ${exp.title}`}
                              onClick={() => handleDeleteExpense(exp.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <div className="aud-mobile-top">
                            <span className="adm-badge adm-badge-muted">{exp.category || 'Other'}</span>
                            <span className="adm-tabular" style={{ fontWeight: 700 }}>{naira(exp.amount)}</span>
                          </div>
                          <div className="aud-actor-sub">
                            {fmtShortDate(exp.date)}{exp.note ? ` · ${exp.note}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
