import { useState, useEffect, useRef } from 'react';
import { Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/firebase';
import { doc, getDoc, collection, query, onSnapshot } from 'firebase/firestore';
import { useMobile } from '../../hooks/useMobile';
import {
  BarChart3, Settings, Image as ImageIcon, LogOut,
  ChevronRight, CalendarCheck, ArrowUpRight,
  LayoutGrid, Zap, Wallet, Check, Star, Users, TrendingUp, Clock, Activity
} from 'lucide-react';
import StudioManagementPage from './StudioManagementPage';
import OperationsPage from './OperationsPage';
import PaymentsPage from './PaymentsPage';
import AuditPage from './AuditPage';
import SettingsPage from '../../components/admin/SettingsPage';
import { AdminToaster } from '../../components/admin/AdminToast';
import '../../styles/admin-tokens.css';
import './AdminDashboard.css';

function AdminDashboard() {
  const { logout, currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const switcherRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target)) {
        setIsSwitcherOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsSwitcherOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    try {
      setIsSwitcherOpen(false);
      await logout();
      navigate('/admin/login');
    } catch (err) {
      console.error('Failed to logout', err);
    }
  };

  const navItems = [
    { label: 'Overview',          desc: 'View dashboard insights',            path: '/admin',                   icon: <BarChart3 size={19} strokeWidth={1.8} /> },
    { label: 'Studio Management', desc: 'Manage your studio settings',        path: '/admin/studio-management', icon: <LayoutGrid size={19} strokeWidth={1.8} /> },
    { label: 'Operations',        desc: 'Control operations and workflows',   path: '/admin/operations',        icon: <Zap size={19} strokeWidth={1.8} /> },
    { label: 'Payments',          desc: 'Handle transactions and payouts',    path: '/admin/payments',          icon: <Wallet size={19} strokeWidth={1.8} /> },
    { label: 'Audit & Profit',    desc: 'Track site activity and profit',     path: '/admin/audit',             icon: <Activity size={19} strokeWidth={1.8} /> },
    { label: 'Settings',          desc: 'Configure your account preferences', path: '/admin/settings',          icon: <Settings size={19} strokeWidth={1.8} /> },
  ];

  const currentLabel = navItems.find(item => item.path === location.pathname)?.label || 'Dashboard';

  const userInitials = (currentUser?.displayName || currentUser?.email || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .map(p => p[0].toUpperCase())
    .join('')
    .slice(0, 2);

  return (
    <div className="admin-layout">
      {/* Main Content Area */}
      <main className="admin-main">
        <header className="admin-top-bar">
          {/* Desktop Admin Popover Switcher */}
          <div className="admin-switcher-wrap" ref={switcherRef}>
            <button
              type="button"
              className="admin-switcher-trigger"
              onClick={() => setIsSwitcherOpen(prev => !prev)}
              aria-expanded={isSwitcherOpen}
              aria-haspopup="menu"
            >
              <span className="admin-switcher-parent">
                Admin <ChevronRight size={14} className={isSwitcherOpen ? 'rotated' : ''} />
              </span>
              <span className="admin-switcher-pill">{currentLabel}</span>
            </button>

            {isSwitcherOpen && (
              <div className="admin-switcher-popover" role="menu">
                <div className="admin-switcher-list">
                  {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        role="menuitem"
                        className={`admin-switcher-item ${isActive ? 'active' : ''}`}
                        onClick={() => setIsSwitcherOpen(false)}
                      >
                        <span className="admin-switcher-icon">{item.icon}</span>
                        <span className="admin-switcher-text">
                          <span className="admin-switcher-label">{item.label}</span>
                          <span className="admin-switcher-desc">{item.desc}</span>
                        </span>
                        {isActive && <Check size={16} className="admin-switcher-check" />}
                      </Link>
                    );
                  })}
                </div>

                <div className="admin-switcher-divider" />

                <Link
                  to="/admin/settings"
                  role="menuitem"
                  className="admin-switcher-profile"
                  onClick={() => setIsSwitcherOpen(false)}
                >
                  <div className="admin-switcher-profile-avatar">
                    {currentUser?.photoURL ? (
                      <img src={currentUser.photoURL} alt="" />
                    ) : (
                      <span>{userInitials}</span>
                    )}
                  </div>
                  <div className="admin-switcher-text">
                    <span className="admin-switcher-label">{currentUser?.displayName || 'Admin'}</span>
                    <span className="admin-switcher-desc">{currentUser?.email || ''}</span>
                  </div>
                  <ChevronRight size={16} className="admin-switcher-chevron" />
                </Link>

                <div className="admin-switcher-divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="admin-switcher-logout"
                  onClick={handleLogout}
                >
                  <LogOut size={18} strokeWidth={1.8} />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>

          <div className="top-bar-actions">
            <a href="/" target="_blank" rel="noopener noreferrer" className="view-site-btn" aria-label="View Live Site">
              <span className="view-site-label">View Live Site</span>
              <ArrowUpRight size={15} />
            </a>
            <span className="top-bar-divider" aria-hidden="true" />
            <button
              type="button"
              className="top-bar-avatar"
              onClick={() => setIsSwitcherOpen(prev => !prev)}
              title={currentUser?.displayName || currentUser?.email || 'Admin'}
              aria-label="Open admin menu"
            >
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt="" />
              ) : (
                <span>{(currentUser?.displayName || currentUser?.email || 'A').charAt(0).toUpperCase()}</span>
              )}
            </button>
          </div>
        </header>

        <section className="admin-content-viewport">
          <Routes>
            <Route path="/" element={<DashboardOverview />} />
            <Route path="/studio-management" element={<StudioManagementPage />} />
            <Route path="/operations" element={<OperationsPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/content" element={<Navigate to="/admin/studio-management" replace />} />
            <Route path="/services" element={<Navigate to="/admin/studio-management" replace />} />
            <Route path="/portfolio" element={<Navigate to="/admin/studio-management" replace />} />
            <Route path="/team" element={<Navigate to="/admin/studio-management" replace />} />
            <Route path="/availability" element={<Navigate to="/admin/studio-management" replace />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/bookings" element={<Navigate to="/admin/operations" replace />} />
            <Route path="/users" element={<Navigate to="/admin/operations" replace />} />
            <Route path="/reviews" element={<Navigate to="/admin/operations" replace />} />
          </Routes>
        </section>
        <AdminToaster />
      </main>
    </div>
  );
}

// ── Live Overview Dashboard ──
function DashboardOverview() {
  useMobile();
  const [stats, setStats] = useState(null);
  const [bookingsStats, setBookingsStats] = useState({
    upcomingWeek: 0,
    thisMonth: 0,
    lastMonth: 0,
    pending: 0,
    topService: '—'
  });
  const [recentReviews, setRecentReviews] = useState([]);
  const [recentPhotos, setRecentPhotos] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const { currentUser } = useAuth();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'site_content', 'landing_page'));
        if (docSnap.exists()) {
          const d = docSnap.data();
          const allReviews = d.reviews?.items || [];
          const approvedReviews = allReviews.filter(r => r.status === 'approved');
          const avgRating = approvedReviews.length > 0
            ? (approvedReviews.reduce((sum, r) => sum + (r.rating || 0), 0) / approvedReviews.length).toFixed(1)
            : '0.0';

          setStats(prev => ({
            ...prev,
            services: (d.services?.items?.length || 0) + (d.services?.otherItems?.length || 0),
            portfolio: d.gallery?.items?.length || 0,
            reviews: allReviews.length,
            team: d.team?.members?.length || 0,
            avgRating,
          }));

          setRecentReviews([...allReviews].reverse().slice(0, 3));
          setRecentPhotos((d.gallery?.items || []).slice(0, 4));
        }
      } catch (err) {
        console.error("Stats fetch error:", err);
      }
    };

    fetchStats();

    let bookingsData = [];
    let usersData = [];

    const processCombinedData = () => {
      // Update Recent Users List
      const usersList = usersData.map(u => {
        const userBookings = bookingsData.filter(b => b.clientId === u.id);
        return {
          ...u,
          bookingCount: userBookings.length,
          signupDate: u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt || Date.now())
        };
      });
      usersList.sort((a, b) => b.signupDate - a.signupDate);
      setRecentUsers(usersList.slice(0, 5));

      // Update Booking Stats
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      const dayOfWeek = now.getDay() || 7;
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - dayOfWeek + 1);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let upcomingWeekCount = 0;
      let thisMonthCount = 0;
      let lastMonthCount = 0;
      let pendingCount = 0;
      const serviceCounts = {};

      bookingsData.forEach(b => {
        if (!b.date) return;
        const bDate = new Date(b.date);
        bDate.setHours(0, 0, 0, 0);
        if (b.status === 'pending') pendingCount++;
        if (bDate >= today && bDate <= weekEnd && b.status !== 'cancelled' && b.status !== 'completed') {
          upcomingWeekCount++;
        }
        if (bDate.getFullYear() === currentYear && bDate.getMonth() === currentMonth) {
          thisMonthCount++;
          if (b.services) {
            b.services.forEach(s => {
              serviceCounts[s.name] = (serviceCounts[s.name] || 0) + 1;
            });
          }
        } else if (bDate.getFullYear() === currentYear && bDate.getMonth() === currentMonth - 1) {
          lastMonthCount++;
        } else if (currentMonth === 0 && bDate.getFullYear() === currentYear - 1 && bDate.getMonth() === 11) {
          lastMonthCount++;
        }
      });

      let topService = '—';
      let maxCount = 0;
      for (const [sName, count] of Object.entries(serviceCounts)) {
        if (count > maxCount) {
          maxCount = count;
          topService = sName;
        }
      }

      setBookingsStats({
        upcomingWeek: upcomingWeekCount,
        thisMonth: thisMonthCount,
        lastMonth: lastMonthCount,
        pending: pendingCount,
        topService: topService
      });

      setStats(prev => ({ ...prev, totalUsers: usersData.length }));
    };

    const unsubBookings = onSnapshot(query(collection(db, 'bookings')), (snap) => {
      bookingsData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      processCombinedData();
    });

    const unsubUsers = onSnapshot(query(collection(db, 'users')), (snap) => {
      usersData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      processCombinedData();
    });

    return () => {
      unsubBookings();
      unsubUsers();
    };
  }, []);

  const trend = () => {
    if (bookingsStats.lastMonth === 0) return { val: bookingsStats.thisMonth > 0 ? 100 : 0, up: true };
    const diff = bookingsStats.thisMonth - bookingsStats.lastMonth;
    const perc = (diff / bookingsStats.lastMonth) * 100;
    return { val: Math.abs(Math.round(perc)), up: diff >= 0 };
  };
  const t = trend();

  const firstName = (currentUser?.displayName || 'Steve').split(/\s+/)[0];
  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const pluralize = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

  return (
    <div className="adm-page">
      {/* Page Head */}
      <div className="adm-page-head">
        <h1 className="adm-page-title">Welcome back, {firstName}</h1>
        <span className="adm-tabular" style={{ fontSize: '0.82rem', color: 'var(--adm-muted)', fontWeight: 500 }}>
          {todayLabel}
        </span>
      </div>

      {/* Pending requests banner */}
      {bookingsStats.pending > 0 && (
        <Link
          to="/admin/operations"
          style={{
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 20,
            padding: '13px 18px',
            borderRadius: 'var(--adm-radius-md)',
            background: 'var(--adm-accent-bg)',
            border: '1px solid var(--adm-accent-border)',
            color: 'var(--adm-accent)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <CalendarCheck size={17} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
              {pluralize(bookingsStats.pending, 'booking request', 'booking requests')} awaiting review
            </span>
          </div>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, flexShrink: 0 }}>Review →</span>
        </Link>
      )}

      {/* KPI Strip */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">This Week</span>
            <CalendarCheck size={15} />
          </div>
          <div className="adm-kpi-value">{bookingsStats.upcomingWeek}</div>
          <div className="adm-kpi-sub">Upcoming bookings</div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">This Month</span>
            <TrendingUp size={15} />
          </div>
          <div className="adm-kpi-value">{bookingsStats.thisMonth}</div>
          <div className={`adm-kpi-sub ${t.up ? 'up' : 'down'}`}>
            {t.up ? '↑' : '↓'} {t.val}% vs last month
          </div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Pending</span>
            <Clock size={15} />
          </div>
          <div className={`adm-kpi-value ${bookingsStats.pending > 0 ? 'accent' : ''}`}>
            {bookingsStats.pending}
          </div>
          <div className="adm-kpi-sub">Requests</div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Clients</span>
            <Users size={15} />
          </div>
          <div className="adm-kpi-value">{stats?.totalUsers ?? '—'}</div>
          <div className="adm-kpi-sub">Registered</div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Portfolio</span>
            <ImageIcon size={15} />
          </div>
          <div className="adm-kpi-value">{stats?.portfolio ?? '—'}</div>
          <div className="adm-kpi-sub">Published pieces</div>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi-top">
            <span className="adm-kpi-label">Rating</span>
            <Star size={15} />
          </div>
          <div className="adm-kpi-value">{stats?.avgRating ?? '—'}</div>
          <div className="adm-kpi-sub">
            {stats?.reviews != null ? pluralize(stats.reviews, 'review', 'reviews') : 'Average score'}
          </div>
        </div>
      </div>

      {/* 2-Column Split: Recent Signups + Recent Reviews */}
      <div className="adm-two-col" style={{ marginBottom: 28 }}>
        {/* Recent Signups */}
        <div>
          <div className="adm-section-head">
            <h2 className="adm-section-title">
              Recent Signups
              <span className="adm-section-count">{recentUsers.length}</span>
            </h2>
            <Link to="/admin/operations" className="adm-link">See all →</Link>
          </div>
          {recentUsers.length === 0 ? (
            <div className="adm-empty">No signups yet</div>
          ) : (
            <div className="adm-card" style={{ overflow: 'hidden' }}>
              {recentUsers.map((user, idx) => (
                <div
                  key={user.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '13px 16px',
                    borderBottom: idx < recentUsers.length - 1 ? '1px solid var(--adm-border)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: 'var(--adm-surface-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: 'var(--adm-ink)',
                    }}
                  >
                    {(user.displayName || user.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      title={user.displayName || user.name || 'Unknown'}
                      style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--adm-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {user.displayName || user.name || 'Unknown'}
                    </div>
                    <div
                      title={user.email}
                      style={{ fontSize: '0.76rem', color: 'var(--adm-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {user.email}
                    </div>
                  </div>
                  <span className="adm-badge adm-badge-muted adm-tabular">
                    {pluralize(user.bookingCount, 'booking', 'bookings')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Reviews */}
        <div>
          <div className="adm-section-head">
            <h2 className="adm-section-title">
              Recent Reviews
              <span className="adm-section-count">{recentReviews.length}</span>
            </h2>
            <Link to="/admin/operations" className="adm-link">See all →</Link>
          </div>
          {recentReviews.length === 0 ? (
            <div className="adm-empty">No reviews yet</div>
          ) : (
            <div className="adm-card" style={{ overflow: 'hidden' }}>
              {recentReviews.filter(Boolean).map((rev, idx) => (
                <div
                  key={rev.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: '13px 16px',
                    borderBottom: idx < recentReviews.length - 1 ? '1px solid var(--adm-border)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: 'var(--adm-surface-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: 'var(--adm-ink)',
                    }}
                  >
                    {(rev.name || 'C').charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--adm-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {rev.name || 'Guest'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.76rem', fontWeight: 700, color: 'var(--adm-amber)', flexShrink: 0 }} className="adm-tabular">
                        <Star size={12} fill="currentColor" strokeWidth={1.8} />
                        {Number(rev.rating || 5).toFixed(1)}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--adm-sub)',
                        margin: 0,
                        lineHeight: 1.45,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {rev.comment || 'No comment left.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Gallery Snapshot */}
      {recentPhotos.filter(p => p?.image).length > 0 && (
        <div>
          <div className="adm-section-head">
            <h2 className="adm-section-title">Gallery Snapshot</h2>
            <Link to="/admin/studio-management" className="adm-link">Manage →</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
            {recentPhotos.filter(p => p?.image).map((p, idx) => (
              <Link
                key={idx}
                to="/admin/studio-management"
                style={{
                  aspectRatio: '1',
                  borderRadius: 'var(--adm-radius-md)',
                  overflow: 'hidden',
                  background: 'var(--adm-surface-muted)',
                  border: '1px solid var(--adm-border)',
                  display: 'block',
                }}
              >
                <img src={p.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
