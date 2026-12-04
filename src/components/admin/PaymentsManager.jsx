import { useState, useEffect, useMemo } from 'react';
import { Search, ReceiptText, TrendingUp, ChevronDown } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import './PaymentsManager.css';

const naira = (n) => `₦${Number(n || 0).toLocaleString()}`;

const fmtDate = (str) => {
  if (!str) return '—';
  try {
    return new Date(str).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return str; }
};

const fmtChannel = (ch) => {
  if (!ch) return '—';
  const map = { bank_transfer: 'Transfer', card: 'Card', ussd: 'USSD' };
  return map[ch] || ch;
};

function StatusBadge({ status }) {
  const map = {
    success: { cls: 'adm-badge-green', label: 'Paid' },
    confirmed: { cls: 'adm-badge-green', label: 'Confirmed' },
    completed: { cls: 'adm-badge-indigo', label: 'Completed' },
  };
  const c = map[status] || { cls: 'adm-badge-muted', label: status || 'Paid' };
  return <span className={`adm-badge ${c.cls}`}>{c.label}</span>;
}

function PaymentTypeBadge({ paymentType }) {
  if (paymentType === 'full') {
    return <span className="adm-badge adm-badge-green">Full Payment</span>;
  }
  if (paymentType === 'thirty') {
    return <span className="adm-badge adm-badge-accent">30% Deposit</span>;
  }
  return <span className="adm-badge adm-badge-muted">—</span>;
}

function resolvePaymentType(booking) {
  if (!booking) return '';
  if (booking.paymentStatus === 'full_paid' || booking.depositOption === 'full') return 'full';
  if (booking.paymentStatus === 'deposit_paid' || booking.depositOption === 'thirty') return 'thirty';
  const total = Number(booking.totalPrice || 0);
  const paid = Number(booking.amountPaid || booking.depositAmount || 0);
  if (total > 0 && paid > 0) {
    return paid >= total ? 'full' : 'thirty';
  }
  return '';
}

export default function PaymentsManager() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sourceNote, setSourceNote] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'full' | 'thirty'
  const [channelFilter, setChannelFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    let active = true;

    const fetchBookingsMap = async () => {
      const snap = await getDocs(collection(db, 'bookings'));
      const byRef = new Map();
      const byOrder = new Map();
      const fallbackList = [];

      snap.forEach((docSnap) => {
        const b = docSnap.data();
        if (b.paystackReference) byRef.set(b.paystackReference, b);
        if (b.orderId) byOrder.set(b.orderId, b);

        const isPaid =
          b.paymentStatus === 'deposit_paid' ||
          b.paymentStatus === 'full_paid' ||
          Number(b.amountPaid) > 0;
        if (!isPaid) return;

        // Exclude test transactions and bookings without a real Paystack reference
        if (b.isTest || b.paymentDomain === 'test') return;
        if (!b.paystackReference || /^test/i.test(String(b.paystackReference))) return;
        if (b.status === 'cancelled') return;

        const rawDate = b.paidAt || b.updatedAt || b.createdAt || '';
        const paidAt =
          typeof rawDate === 'string'
            ? rawDate
            : rawDate?.toDate
              ? rawDate.toDate().toISOString()
              : '';

        fallbackList.push({
          id: b.paystackReference || docSnap.id,
          orderId: b.orderId || docSnap.id,
          clientName: b.clientName || b.name || '',
          clientEmail: b.clientEmail || b.email || '',
          amountPaid: Number(b.amountPaid || b.depositAmount || 0),
          totalPrice: Number(b.totalPrice || 0),
          paystackReference: b.paystackReference,
          status: b.status || 'confirmed',
          paidAt,
          channel: b.paymentChannel || '',
          domain: b.paymentDomain || 'live',
          paymentType: resolvePaymentType(b),
        });
      });

      return { byRef, byOrder, fallbackList };
    };

    (async () => {
      try {
        const [apiRes, fsData] = await Promise.allSettled([
          fetch('/api/payment-history', {
            headers: { 'x-internal-secret': import.meta.env.VITE_SEND_EMAIL_SECRET || '' },
          }),
          fetchBookingsMap(),
        ]);

        const bookings = fsData.status === 'fulfilled'
          ? fsData.value
          : { byRef: new Map(), byOrder: new Map(), fallbackList: [] };

        if (apiRes.status === 'fulfilled') {
          const r = apiRes.value;
          const contentType = r.headers.get('content-type') || '';
          if (r.ok && contentType.includes('application/json')) {
            const data = await r.json();
            if (!data.error) {
              const liveOnly = (data.payments || [])
                .filter(p => !p.domain || p.domain === 'live')
                .map(p => {
                  const matched = bookings.byRef.get(p.paystackReference) || bookings.byOrder.get(p.orderId);
                  return {
                    ...p,
                    paymentType: p.paymentType || resolvePaymentType(matched),
                    totalPrice: Number(matched?.totalPrice || 0),
                  };
                });
              if (active) setPayments(liveOnly);
              return;
            }
          }
        }

        if (fsData.status === 'fulfilled') {
          if (active) {
            setPayments(bookings.fallbackList);
            setSourceNote('Showing paid bookings from Firestore (live Paystack sync runs on Vercel).');
          }
        } else {
          throw fsData.reason || new Error('Failed to load payment history.');
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load payment history.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, []);

  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const totalRevenue = payments.reduce((s, p) => s + (p.amountPaid || 0), 0);
  const thisMonthPayments = payments.filter(p => {
    const d = new Date(p.paidAt);
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
  });
  const thisMonthRevenue = thisMonthPayments.reduce((s, p) => s + (p.amountPaid || 0), 0);

  const fullCount = payments.filter(p => p.paymentType === 'full').length;
  const thirtyCount = payments.filter(p => p.paymentType === 'thirty').length;

  const filtered = useMemo(() => {
    return payments
      .filter(p => {
        if (typeFilter !== 'all' && p.paymentType !== typeFilter) return false;
        if (channelFilter !== 'all' && p.channel !== channelFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const hit = p.orderId?.toLowerCase().includes(q)
            || p.clientName?.toLowerCase().includes(q)
            || p.paystackReference?.toLowerCase().includes(q)
            || p.clientEmail?.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (fromDate && p.paidAt && p.paidAt.slice(0, 10) < fromDate) return false;
        if (toDate && p.paidAt && p.paidAt.slice(0, 10) > toDate) return false;
        return true;
      })
      .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt));
  }, [payments, search, typeFilter, channelFilter, fromDate, toDate]);

  const filteredTotal = filtered.reduce((s, p) => s + (p.amountPaid || 0), 0);

  if (loading) {
    return (
      <div className="adm-page" style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: 'var(--adm-muted)', fontSize: '0.88rem' }}>Loading payments…</span>
      </div>
    );
  }

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <h1 className="adm-page-title">Payment History</h1>
      </div>

      {error && (
        <div
          style={{
            background: 'var(--adm-accent-bg)',
            border: '1px solid var(--adm-accent-border)',
            borderRadius: 'var(--adm-radius-md)',
            padding: '12px 16px',
            marginBottom: 18,
            fontSize: '0.84rem',
            color: 'var(--adm-accent)',
          }}
        >
          {error}
        </div>
      )}

      {!error && sourceNote && (
        <div
          style={{
            background: 'var(--adm-surface-muted)',
            border: '1px solid var(--adm-border)',
            borderRadius: 'var(--adm-radius-md)',
            padding: '10px 14px',
            marginBottom: 18,
            fontSize: '0.78rem',
            color: 'var(--adm-sub)',
          }}
        >
          {sourceNote}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="adm-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Total Collected</span>
            <ReceiptText size={15} />
          </div>
          <div className="adm-kpi-value">{naira(totalRevenue)}</div>
          <div className="adm-kpi-sub">
            {payments.length} {payments.length === 1 ? 'transaction' : 'transactions'}
          </div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">This Month</span>
            <TrendingUp size={15} style={{ color: 'var(--adm-accent)' }} />
          </div>
          <div className="adm-kpi-value accent">{naira(thisMonthRevenue)}</div>
          <div className="adm-kpi-sub">
            {thisMonthPayments.length} {thisMonthPayments.length === 1 ? 'payment' : 'payments'}
          </div>
        </div>
      </div>

      {/* Payment Type Tabs */}
      <div className="adm-tabs" role="tablist" aria-label="Filter by payment type">
        {[
          { id: 'all', label: 'All', count: payments.length },
          { id: 'full', label: 'Full Payment', count: fullCount },
          { id: 'thirty', label: '30% Deposit', count: thirtyCount },
        ].map(tab => {
          const active = typeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTypeFilter(tab.id)}
              className={`adm-tab ${active ? 'active' : ''}`}
            >
              <span>{tab.label}</span>
              <span className="adm-tab-count">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="adm-card pay-filter-bar">
        <div className="pay-search-wrap">
          <Search size={15} className="pay-search-icon" />
          <input
            type="text"
            className="adm-input"
            placeholder="Search by order ID, name, or email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="pay-dates">
          <input
            type="date"
            aria-label="From date"
            className="adm-input adm-tabular"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
          />
          <span style={{ fontSize: '0.78rem', color: 'var(--adm-muted)' }}>to</span>
          <input
            type="date"
            aria-label="To date"
            className="adm-input adm-tabular"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
          />
        </div>

        <div className="pay-select-wrap">
          <select
            aria-label="Payment channel"
            className="adm-select"
            value={channelFilter}
            onChange={e => setChannelFilter(e.target.value)}
          >
            <option value="all">All channels</option>
            <option value="bank_transfer">Transfer</option>
            <option value="card">Card</option>
            <option value="ussd">USSD</option>
          </select>
          <ChevronDown size={13} className="pay-select-chevron" />
        </div>

        {(search || typeFilter !== 'all' || channelFilter !== 'all' || fromDate || toDate) && (
          <button
            type="button"
            className="adm-btn adm-btn-sm"
            onClick={() => { setSearch(''); setTypeFilter('all'); setChannelFilter('all'); setFromDate(''); setToDate(''); }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Results count + filtered total */}
      <div className="pay-meta-row">
        <span className="adm-tabular">
          {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
        </span>
        {filtered.length > 0 && (
          <span className="pay-meta-total">
            Total: {naira(filteredTotal)}
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="adm-empty">
          No payments match your filters
        </div>
      ) : (
        <>
          {/* Desktop Ledger Table */}
          <div className="adm-card pay-table-wrap">
            <table className="pay-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Channel</th>
                  <th>Status</th>
                  <th className="right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="pay-client-name">{p.clientName || '—'}</div>
                      {p.clientEmail && <div className="pay-client-email">{p.clientEmail}</div>}
                    </td>
                    <td>
                      <span className="pay-ref">{p.paystackReference}</span>
                    </td>
                    <td className="adm-tabular" style={{ whiteSpace: 'nowrap', color: 'var(--adm-sub)' }}>
                      {fmtDate(p.paidAt)}
                    </td>
                    <td>
                      <PaymentTypeBadge paymentType={p.paymentType} />
                    </td>
                    <td style={{ color: 'var(--adm-sub)', whiteSpace: 'nowrap' }}>
                      {fmtChannel(p.channel)}
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="right">
                      <span className="pay-amount">{naira(p.amountPaid)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="pay-cards-mobile">
            {filtered.map((p) => (
              <div key={p.id} className="adm-card pay-mobile-card">
                <div className="pay-client-name">{p.clientName || '—'}</div>
                {p.clientEmail && <div className="pay-client-email">{p.clientEmail}</div>}

                <div className="pay-mobile-details">
                  <span className="pay-ref">{p.paystackReference}</span>
                  <span className="adm-tabular">{fmtDate(p.paidAt)}</span>
                  {p.channel && <span>{fmtChannel(p.channel)}</span>}
                </div>

                <div className="pay-mobile-footer">
                  <span className="pay-amount" style={{ fontSize: '1.05rem' }}>{naira(p.amountPaid)}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <PaymentTypeBadge paymentType={p.paymentType} />
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
