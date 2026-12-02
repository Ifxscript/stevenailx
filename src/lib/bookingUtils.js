import { db } from './firebase';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { CONFIG } from '../config';

const STEVE_PHONE = CONFIG.phone;

/**
 * Parse a 12-hour or 24-hour time string like "9:00 am", "7:30 pm", "19:00" into "HH:MM".
 */
const parseTimeTo24h = (raw) => {
  const match = String(raw || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2] || '0', 10);
  const meridiem = match[3]?.toLowerCase();

  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Convert website `about.hours` array into `workingHours` map so the booking calendar
 * always matches the displayed opening times.
 */
export const buildWorkingHoursFromAbout = (aboutHours = [], fallbackWorkingHours = {}) => {
  const result = { ...fallbackWorkingHours };
  if (!Array.isArray(aboutHours)) return result;

  aboutHours.forEach((entry) => {
    const key = entry?.name?.toLowerCase();
    if (!key) return;

    if (!entry.isOpen || /closed/i.test(entry.hours || '')) {
      result[key] = { ...(result[key] || {}), isOpen: false };
      return;
    }

    const parts = String(entry.hours || '').split(/\s*[-–—]\s*/);
    if (parts.length === 2) {
      let open = parseTimeTo24h(parts[0]);
      const close = parseTimeTo24h(parts[1]);
      if (open && close) {
        // Guard against "12:00 am - 5:30 pm" typo where 12:00 am was meant as 12:00 pm (noon)
        if (open.startsWith('00:') && Number(close.split(':')[0]) >= 12) {
          open = `12:${open.split(':')[1]}`;
        }
        result[key] = { open, close, isOpen: true };
      }
    }
  });

  return result;
};

/**
 * Generate time slots for a given day based on working hours.
 */
export const generateTimeSlots = (workingHours, dayName) => {
  const day = workingHours[dayName.toLowerCase()];
  if (!day || !day.isOpen) return [];

  const slots = [];
  const [openH, openM] = day.open.split(':').map(Number);
  const [closeH, closeM] = day.close.split(':').map(Number);

  let h = openH, m = openM;
  while (h < closeH || (h === closeH && m < closeM)) {
    slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    m += 60;
    if (m >= 60) { h += Math.floor(m / 60); m = m % 60; }
  }
  return slots;
};

/**
 * Parse a YYYY-MM-DD string as a local Date (avoids UTC midnight off-by-one shifts).
 */
export const parseLocalDate = (dateStr) => {
  if (!dateStr) return new Date(NaN);
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length === 3 && parts.every(n => !Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(dateStr);
};

/**
 * Get already-booked slots for a specific date.
 * Calls the server endpoint first (since Firestore rules restrict direct reads of other users' bookings),
 * with a Firestore fallback for local dev where /api may not be running.
 */
export const getBookedSlots = async (dateStr) => {
  try {
    const res = await fetch(`/api/booked-slots?date=${encodeURIComponent(dateStr)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.booked)) return data.booked;
    }
  } catch {
    // Fall back to direct Firestore query (e.g. local Vite dev without API server)
  }

  try {
    const q = query(
      collection(db, 'bookings'),
      where('date', '==', dateStr),
      where('status', 'in', ['confirmed', 'pending', 'rescheduled', 'awaiting_payment'])
    );
    const snapshot = await getDocs(q);
    const booked = [];
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      // Don't block slots held by awaiting_payment bookings older than 1 hour
      if (data.status === 'awaiting_payment' && data.createdAt < oneHourAgo) return;
      if (!data.timeSlot) return;
      const startMinutes = timeToMinutes(data.timeSlot);
      const duration = data.totalDuration || 60;
      for (let i = 0; i < duration; i += 60) {
        booked.push(minutesToTime(startMinutes + i));
      }
    });
    return booked;
  } catch (err) {
    console.error('Error fetching booked slots:', err);
    return [];
  }
};

/**
 * Get available slots for a date (all slots minus booked).
 */
export const getAvailableSlots = async (dateStr, workingHours) => {
  const date = parseLocalDate(dateStr);
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = dayNames[date.getDay()];

  const allSlots = generateTimeSlots(workingHours, dayName);
  const bookedSlots = await getBookedSlots(dateStr);

  return allSlots.filter(slot => !bookedSlots.includes(slot));
};

/**
 * Fetch availability config from Firestore.
 */
export const getAvailability = async () => {
  try {
    const docSnap = await getDoc(doc(db, 'site_content', 'landing_page'));
    if (docSnap.exists()) {
      const data = docSnap.data();
      const availability = data.availability || {};
      const workingHours = buildWorkingHoursFromAbout(
        data.about?.hours,
        availability.workingHours || {}
      );
      return { ...availability, workingHours };
    }
    return null;
  } catch (err) {
    console.error('Error fetching availability:', err);
    return null;
  }
};

/**
 * Check if a date is blocked.
 */
export const isDateBlocked = (dateStr, blockedDates = []) => {
  return blockedDates.includes(dateStr);
};

/**
 * Check if a day is a working day.
 */
export const isWorkingDay = (date, workingHours) => {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = dayNames[date.getDay()];
  return workingHours[dayName]?.isOpen || false;
};

// ── Time helpers ──
const timeToMinutes = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const minutesToTime = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Format booking into a WhatsApp message for Steve.
 */
export const formatWhatsAppForSteve = (booking) => {
  const services = booking.services.map(s => `  • ${s.name} — ₦${Number(s.price).toLocaleString()}`).join('\n');
  const guestLines = booking.guests?.filter(g => g.name && g.services.length > 0).map(g => {
    const gServices = g.services.map(s => `    - ${s.name} — ₦${Number(s.price).toLocaleString()}`).join('\n');
    return `  ${g.name}\n${gServices}`;
  }).join('\n') || '';

  const depositLine = booking.depositOption === 'full'
    ? `Paid: ₦${Number(booking.depositAmount).toLocaleString()} (full payment)`
    : `Paid: ₦${Number(booking.depositAmount).toLocaleString()} (30% deposit) — ₦${Number(booking.totalPrice - booking.depositAmount).toLocaleString()} balance due on the day`;

  const isHome = booking.serviceType === 'home';
  const locationLine = isHome
    ? `Type: HOME SERVICE (2×)\nAddress: ${booking.homeAddress || 'Not provided'}`
    : `Type: In-Studio`;

  const msg = `NEW BOOKING${isHome ? ' (HOME SERVICE)' : ''}

Order ID: ${booking.orderId || booking.id}
Client: ${booking.clientName}
${locationLine}
Date: ${booking.date} | ${booking.timeSlot}
Services:
${services}${guestLines ? `\nGuests:\n${guestLines}` : ''}
Total: ₦${Number(booking.totalPrice).toLocaleString()}
${depositLine}
Phone: ${booking.clientPhone || booking.clientEmail}
${booking.notes ? `Notes: ${booking.notes}` : ''}`;

  return `https://wa.me/${STEVE_PHONE}?text=${encodeURIComponent(msg)}`;
};

/**
 * Format booking into a WhatsApp save for the client.
 */
export const formatWhatsAppForClient = (booking) => {
  const services = booking.services.map(s => `• ${s.name}`).join('\n');

  const locationLine = booking.serviceType === 'home'
    ? `Home Service Address: ${booking.homeAddress || 'Your provided address'}`
    : 'Location: Saham Plaza, behind New Banex, Shop A20, Abuja';

  const msg = `BOOKING CONFIRMED — SteveNailX${booking.serviceType === 'home' ? ' (Home Service)' : ''}

Date: ${booking.date} | ${booking.timeSlot}
Services: ${services}
Total: ₦${Number(booking.totalPrice).toLocaleString()}
${locationLine}

To cancel or reschedule, visit your bookings at stevenailx.com/bookings`;

  return `https://wa.me/${STEVE_PHONE}?text=${encodeURIComponent(msg)}`;
};

/**
 * Gross up an amount so the merchant receives it in full after Paystack deducts their fee.
 * Paystack Nigeria: 1.5% + ₦100 (amounts > ₦2,500), fee capped at ₦2,000.
 */
export const calculateChargeAmount = (amount) => {
  const flat = amount > 2500 ? 100 : 0;
  const grossed = Math.ceil((amount + flat) / 0.985);
  const fee = grossed - amount;
  return fee > 2000 ? amount + 2000 : grossed;
};

/**
 * Format date for display: "Tue, Apr 22"
 */
export const formatDisplayDate = (dateStr) => {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

/**
 * Format time for display: "10:00 AM"
 */
export const formatDisplayTime = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};
