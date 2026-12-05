import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, UserRound, CalendarHeart, LogOut, ChevronRight,
  Check, Clock, MessageCircle, Loader2,
  Settings, ShieldCheck, Plus,
  CreditCard, Home
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import { useLandingPage } from '../context/LandingPageContext';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';
import ReviewSubmissionModal from './ReviewSubmissionModal';
import UserAvatar from './UserAvatar';
import { CONFIG } from '../config';
import { calculateChargeAmount, parseLocalDate } from '../lib/bookingUtils';
import './UserDashboardModal.css';

// Map of page titles for the modal header
const TAB_TITLES = {
  appointments: 'Appointments',
  settings: 'Account Settings'
};

// Reusable Booking Row inside the dashboard
const DashboardBookingRow = ({ booking, onReview, onResumePayment }) => {
  const { reviews } = useLandingPage();
  const allReviews = reviews?.items || [];

  const isReviewed = allReviews?.some(r => r.bookingId === (booking.id || booking.docId));

  const [year, month, day] = booking.date.split('-');
  const d = new Date(year, month - 1, day);
  const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
  const dayNumber = d.toLocaleDateString('en-US', { day: 'numeric' });

  const isUpcoming = new Date(`${booking.date}T${booking.timeSlot.split(' - ')[0]}`) > new Date();
  const isCancelled = booking.status === 'cancelled';
  const isAwaitingPayment = booking.status === 'awaiting_payment';
  const isCompleted = booking.status === 'completed';

  const totalPrice = booking.totalPrice || booking.services?.reduce((sum, s) => sum + parseInt(s.price || 0), 0) || 0;
  const displayOrderId = booking.orderId && !String(booking.orderId).startsWith('bk') ? booking.orderId : null;

  const handleContactSteve = () => {
    const orderId = booking.orderId || booking.id || booking.docId;
    const msg = `Hi Steve, I'd like to discuss my appointment.\n\nOrder ID: ${orderId}\nDate: ${booking.date} at ${booking.timeSlot}`;
    const whatsappUrl = `${CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
    window.location.href = whatsappUrl;
  };

  const statusLabel = isAwaitingPayment
    ? 'Payment pending'
    : isCompleted
      ? 'Completed'
      : isCancelled
        ? 'Cancelled'
        : booking.status === 'confirmed'
          ? 'Confirmed'
          : 'Pending';

  return (
    <article className={`ud-card ${isCancelled ? 'is-cancelled' : ''}`}>
      <div className="ud-card-top">
        <div className="ud-card-when">
          <span className="ud-card-date">{dayName}, {dayNumber}</span>
          <span className="ud-card-dot" aria-hidden="true">·</span>
          <span className="ud-card-time">
            <Clock size={12} />
            <span>{booking.timeSlot}</span>
          </span>
        </div>
        <span className={`ud-status ${isAwaitingPayment ? 'awaiting' : (booking.status || 'pending')}`}>
          {statusLabel}
        </span>
      </div>

      <div className="ud-card-body">
        <h4 className="ud-card-title">
          {booking.services?.map(s => s.name).join(', ') || 'Nail Service'}
        </h4>

        {(booking.serviceType === 'home' || displayOrderId) && (
          <div className="ud-card-meta">
            {booking.serviceType === 'home' && (
              <span className="ud-home-pill">
                <Home size={11} /> Home Service
              </span>
            )}
            {displayOrderId && (
              <span className="ud-order-id">{displayOrderId}</span>
            )}
          </div>
        )}

        {booking.serviceType === 'home' && booking.homeAddress && (
          <p className="ud-home-address">{booking.homeAddress}</p>
        )}
      </div>

      <div className="ud-card-footer">
        <span className="ud-card-price">₦{Number(totalPrice).toLocaleString()}</span>

        <div className="ud-card-actions">
          {isUpcoming && !isCancelled && !isAwaitingPayment && (
            <button type="button" className="ud-action-btn" onClick={handleContactSteve}>
              <MessageCircle size={13} />
              <span>Contact Steve</span>
            </button>
          )}

          {isCompleted && !isReviewed && !isCancelled && (
            <button type="button" className="ud-action-btn review" onClick={() => onReview(booking)}>
              <span>Leave a review</span>
            </button>
          )}
        </div>
      </div>

      {isAwaitingPayment && (
        <button
          type="button"
          className="ud-pay-cta"
          onClick={() => onResumePayment(booking)}
        >
          <CreditCard size={15} />
          <span>Complete payment — ₦{calculateChargeAmount(booking.depositAmount || 0).toLocaleString()}</span>
          <ChevronRight size={15} />
        </button>
      )}
    </article>
  );
};

const UserDashboardModal = ({ isOpen, onClose }) => {
  const { currentUser, logout, loginAsClient, dashboardTab, openDashboard } = useAuth();
  const { openBookingDrawer } = useBooking();

  // Normalize tab state
  const activeTab = useMemo(() => {
    if (dashboardTab === 'settings') return 'settings';
    return 'appointments';
  }, [dashboardTab]);

  const [subTab, setSubTab] = useState(dashboardTab === 'history' ? 'history' : 'upcoming');

  const setActiveTab = (tab) => openDashboard(tab);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [reviewingBooking, setReviewingBooking] = useState(null);

  // Resume payment state
  const [resumePhase, setResumePhase] = useState(null); // null | 'initiating' | 'waiting' | 'error'
  const [resumeBooking, setResumeBooking] = useState(null);
  const [resumeError, setResumeError] = useState('');
  const resumePollingRef = useRef(null);
  const resumePollCount = useRef(0);

  // Profile state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [phoneSaved, setPhoneSaved] = useState(false);

  const fetchUserData = useCallback(async () => {
    if (!currentUser) return;
    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid));
      if (snap.exists()) setPhoneNumber(snap.data().phone || '');
    } catch (err) { console.error(err); }
  }, [currentUser]);

  const fetchBookings = useCallback(async () => {
    if (!currentUser) return;
    setLoadingBookings(true);
    try {
      const q = query(collection(db, 'bookings'), where('clientId', '==', currentUser.uid));
      const snapshot = await getDocs(q);
      const items = snapshot.docs.map(d => ({ ...d.data(), docId: d.id, id: d.id }));

      // Mark stale (>1hr) awaiting_payment bookings as cancelled in local view
      // (Firestore rules restrict booking updates to admin/server)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      items.forEach(b => {
        if (b.status === 'awaiting_payment' && b.createdAt < oneHourAgo) {
          b.status = 'cancelled';
        }
      });

      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setBookings(items);
    } catch (err) { console.error(err); }
    finally { setLoadingBookings(false); }
  }, [currentUser]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (currentUser) {
        fetchBookings();
        fetchUserData();
      }
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [isOpen, currentUser, fetchBookings, fetchUserData]);

  // Load Paystack script for resume payment
  useEffect(() => {
    if (!document.querySelector('script[src*="js.paystack.co"]')) {
      const s = document.createElement('script');
      s.src = 'https://js.paystack.co/v2/inline.js';
      s.async = true;
      document.head.appendChild(s);
    }
    return () => { if (resumePollingRef.current) clearInterval(resumePollingRef.current); };
  }, []);

  const waitForPaystack = () => new Promise((resolve, reject) => {
    if (window.PaystackPop) return resolve();
    let tries = 0;
    const iv = setInterval(() => {
      if (window.PaystackPop) { clearInterval(iv); resolve(); }
      else if (++tries > 30) { clearInterval(iv); reject(new Error('Paystack failed to load')); }
    }, 200);
  });

  const confirmResumedViaServer = async (reference, booking) => {
    const id = booking.id || booking.docId;
    const r = await fetch('/api/confirm-booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, bookingId: id }),
    });
    const data = await r.json();
    if (data.confirmed) {
      const paymentStatus = data.paymentStatus || (booking.depositOption === 'full' ? 'full_paid' : 'deposit_paid');
      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': import.meta.env.VITE_SEND_EMAIL_SECRET || '' },
        body: JSON.stringify({ type: 'booking_paid', booking: { ...booking, status: 'confirmed', paymentStatus } }),
      }).catch(() => {});
      setResumePhase(null);
      setResumeBooking(null);
      fetchBookings();
      return true;
    }
    return false;
  };

  const startResumePolling = (reference, booking) => {
    resumePollCount.current = 0;
    resumePollingRef.current = setInterval(async () => {
      resumePollCount.current += 1;
      if (resumePollCount.current > 72) {
        clearInterval(resumePollingRef.current);
        setResumeError("Payment not detected yet. If you've already transferred, contact Steve on WhatsApp.");
        setResumePhase('error');
        return;
      }
      try {
        const done = await confirmResumedViaServer(reference, booking);
        if (done) clearInterval(resumePollingRef.current);
      } catch { /* keep polling */ }
    }, 5000);
  };

  const handleResumePayment = async (booking) => {
    if (resumePollingRef.current) clearInterval(resumePollingRef.current);
    setResumeBooking(booking);
    setResumePhase('initiating');
    setResumeError('');
    try {
      await waitForPaystack();
      const bookingId = booking.id || booking.docId;
      const newRef = `snx-bk${Date.now()}`;
      const popup = new window.PaystackPop();
      popup.newTransaction({
        key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,
        email: currentUser.email,
        amount: calculateChargeAmount(booking.depositAmount || 5000) * 100,
        reference: newRef,
        metadata: {
          bookingId,
          orderId: booking.orderId || '',
          depositOption: booking.depositOption || '',
        },
        onSuccess: (txn) => {
          setResumePhase('waiting');
          confirmResumedViaServer(txn.reference, booking)
            .then(done => { if (!done) startResumePolling(txn.reference, booking); })
            .catch(() => startResumePolling(txn.reference, booking));
        },
        onCancel: () => {
          setResumePhase('waiting');
          startResumePolling(newRef, booking);
        },
      });
    } catch (err) {
      setResumeError(err.message || 'Something went wrong. Please try again.');
      setResumePhase('error');
    }
  };

  const handleSavePhone = async () => {
    if (!currentUser || !phoneNumber.trim()) return;
    setIsSavingPhone(true);
    try {
      await setDoc(doc(db, 'users', currentUser.uid), { phone: phoneNumber.trim() }, { merge: true });
      setPhoneSaved(true);
      setTimeout(() => { setIsEditingPhone(false); setPhoneSaved(false); }, 1500);
    } catch (err) { console.error(err); }
    finally { setIsSavingPhone(false); }
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const isCancelled = b.status === 'cancelled';
      const isCompleted = b.status === 'completed';

      if (activeTab === 'appointments') {
        if (subTab === 'upcoming') return !isCancelled && !isCompleted;
        if (subTab === 'history') return isCancelled || isCompleted;
      }
      return false;
    });
  }, [bookings, activeTab, subTab]);

  // Group by month
  const groupedBookings = useMemo(() => {
    const groups = {};
    filteredBookings.forEach(b => {
      const date = parseLocalDate(b.date);
      const monthName = date.toLocaleDateString('en-US', { month: 'long' });
      if (!groups[monthName]) groups[monthName] = [];
      groups[monthName].push(b);
    });
    return groups;
  }, [filteredBookings]);

  if (!isOpen) return null;

  const renderNavItem = (id, IconComponent, label) => (
    <button
      className={`sidebar-nav-item ${activeTab === id ? 'active' : ''}`}
      onClick={() => setActiveTab(id)}
    >
      <IconComponent size={18} />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="dashboard-overlay">
      <motion.div 
        className="dashboard-backdrop" 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      
      <motion.div 
        className="dashboard-sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }} 
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      >
        {/* Mobile Drag Handle */}
        <div className="mobile-sheet-handle-wrapper">
          <div className="mobile-sheet-handle"></div>
        </div>
        {!currentUser ? (
          <div className="dashboard-auth-prompt">
            <UserRound size={48} color="#ccc" />
            <h2>Sign in to continue</h2>
            <p>View your bookings and manage your profile.</p>
            <button className="google-login-btn-v2" onClick={loginAsClient}>
              Continue with Google
            </button>
            <button className="btn-close-prompt" onClick={onClose}>Close</button>
          </div>
        ) : (
          <>
            {/* Sidebar (Desktop Only) */}
            <aside className="dashboard-sidebar">
              <div className="sidebar-user-section">
                <UserAvatar 
                  user={currentUser} 
                  className="sidebar-avatar" 
                />
                <div className="sidebar-user-info">
                  <span className="sidebar-user-name">{currentUser.displayName}</span>
                  <span className="sidebar-user-email">{currentUser.email}</span>
                </div>
              </div>

              <nav className="sidebar-nav">
                {renderNavItem('appointments', CalendarHeart, 'Appointments')}
                {renderNavItem('settings', Settings, 'Account Settings')}
                <button className="sidebar-nav-item sidebar-booking-cta" onClick={() => { onClose(); openBookingDrawer(); }}>
                  <Plus size={18} />
                  <span>New Booking</span>
                </button>
              </nav>

              <div className="sidebar-logout">
                <button className="btn-logout-sidebar" onClick={() => { logout(); onClose(); }}>
                  <LogOut size={18} /> <span>Log Out</span>
                </button>
              </div>
            </aside>

            {/* Main Center Area */}
            <main className="dashboard-main">
              <header className="dashboard-header">
                <div className="dashboard-header-left">
                  <h2>{TAB_TITLES[activeTab] || 'Appointments'}</h2>
                  {activeTab === 'appointments' && (
                    <div className="ud-desktop-subtabs" role="tablist" aria-label="Appointment filter">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={subTab === 'upcoming'}
                        className={`ud-subtab ${subTab === 'upcoming' ? 'active' : ''}`}
                        onClick={() => setSubTab('upcoming')}
                      >
                        Upcoming
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={subTab === 'history'}
                        className={`ud-subtab ${subTab === 'history' ? 'active' : ''}`}
                        onClick={() => setSubTab('history')}
                      >
                        History
                      </button>
                    </div>
                  )}
                </div>

                <div className="dashboard-header-right">
                  <button
                    type="button"
                    className="ud-header-book-btn"
                    onClick={() => { onClose(); openBookingDrawer(); }}
                  >
                    <Plus size={15} />
                    <span>Book</span>
                  </button>
                  <button type="button" className="dashboard-close-btn" onClick={onClose} aria-label="Close">
                    <X size={20} />
                  </button>
                </div>
              </header>

              {/* Single clean mobile tab bar (Upcoming · History · Settings) */}
              <div className="ud-mobile-tabs" role="tablist" aria-label="Account sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'appointments' && subTab === 'upcoming'}
                  className={`ud-mobile-tab ${activeTab === 'appointments' && subTab === 'upcoming' ? 'active' : ''}`}
                  onClick={() => { setActiveTab('appointments'); setSubTab('upcoming'); }}
                >
                  Upcoming
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'appointments' && subTab === 'history'}
                  className={`ud-mobile-tab ${activeTab === 'appointments' && subTab === 'history' ? 'active' : ''}`}
                  onClick={() => { setActiveTab('appointments'); setSubTab('history'); }}
                >
                  History
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'settings'}
                  className={`ud-mobile-tab ${activeTab === 'settings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('settings')}
                >
                  Settings
                </button>
              </div>

              <div className="dashboard-content-scroll">
                {activeTab === 'settings' ? (
                  <div className="settings-view">
                    <div className="settings-group">
                      <div className="settings-field">
                        <label>Phone Number</label>
                        {isEditingPhone ? (
                          <div className="phone-edit-inline-v2">
                            <input
                              type="tel"
                              value={phoneNumber}
                              onChange={e => setPhoneNumber(e.target.value)}
                              placeholder="080 0000 0000"
                              autoFocus
                            />
                            <div className="edit-actions-v2">
                              <button type="button" className="btn-save-v2" onClick={handleSavePhone} disabled={isSavingPhone}>
                                {phoneSaved ? <Check size={16} /> : 'Save'}
                              </button>
                              <button type="button" className="btn-cancel-v2" onClick={() => setIsEditingPhone(false)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <div className="phone-view-mode">
                            <span className="phone-number-val">{phoneNumber || 'Not provided'}</span>
                            <button type="button" className="btn-edit-inline" onClick={() => setIsEditingPhone(true)}>Edit</button>
                          </div>
                        )}
                      </div>

                      <div className="settings-field">
                        <label>Email</label>
                        <div className="phone-view-mode">
                          <span className="phone-number-val">{currentUser.email}</span>
                          <ShieldCheck size={16} color="#18794E" style={{ flexShrink: 0 }} />
                        </div>
                      </div>

                      <div className="ud-mobile-logout-wrap">
                        <button type="button" className="btn-logout-sidebar" onClick={() => { logout(); onClose(); }}>
                          <LogOut size={16} /> <span>Log out</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bookings-view">
                    {loadingBookings ? (
                      <div className="loading-state-box">
                        <Loader2 size={22} className="animate-spin" />
                        <span>Loading appointments…</span>
                      </div>
                    ) : Object.keys(groupedBookings).length === 0 ? (
                      <div className="ud-empty-state">
                        <div className="ud-empty-icon">
                          <CalendarHeart size={26} />
                        </div>
                        <h3>
                          {subTab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}
                        </h3>
                        <p>
                          {subTab === 'upcoming'
                            ? 'Book a session and your appointment will appear here.'
                            : 'Completed appointments will appear here.'}
                        </p>
                        <button
                          type="button"
                          className="book-first-cta"
                          onClick={() => { onClose(); openBookingDrawer(); }}
                        >
                          Book Appointment
                        </button>
                      </div>
                    ) : (
                      <div className="ref-booking-groups">
                        {Object.entries(groupedBookings).map(([month, items]) => (
                          <section key={month} className="ref-month-group">
                            <h3 className="ref-month-label">{month}</h3>
                            <div className="ud-cards-grid">
                              {items.map(b => (
                                <DashboardBookingRow
                                  key={b.id}
                                  booking={b}
                                  onReview={setReviewingBooking}
                                  onResumePayment={handleResumePayment}
                                />
                              ))}
                            </div>
                          </section>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </main>
          </>
        )}
      </motion.div>

      {/* Resume payment overlay */}
      {resumePhase && resumeBooking && (
        <div className="resume-payment-overlay">
          {resumePhase === 'initiating' && (
            <div className="resume-payment-card">
              <Loader2 size={32} className="animate-spin" style={{ color: '#8B3A4A' }} />
              <p>Opening payment…</p>
            </div>
          )}
          {resumePhase === 'waiting' && (
            <div className="resume-payment-card">
              <Loader2 size={32} className="animate-spin" style={{ color: '#8B3A4A' }} />
              <h4>Waiting for your transfer…</h4>
              <p>We check every 5 seconds. Bank transfers usually land within 2 minutes.</p>
              <div className="resume-amount-chip">
                Amount due: <strong>₦{calculateChargeAmount(resumeBooking.depositAmount || 0).toLocaleString()}</strong>
              </div>
            </div>
          )}
          {resumePhase === 'error' && (
            <div className="resume-payment-card">
              <p style={{ color: '#8B3A4A', marginBottom: 16 }}>{resumeError}</p>
              <button
                type="button"
                className="book-first-cta"
                onClick={() => { setResumePhase(null); setResumeBooking(null); setResumeError(''); }}
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}

      {/* Legacy Review Modal integration */}
      <AnimatePresence>
        {reviewingBooking && (
          <ReviewSubmissionModal
            isOpen={!!reviewingBooking}
            onClose={() => setReviewingBooking(null)}
            booking={reviewingBooking}
            onSuccess={() => fetchBookings()}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserDashboardModal;
