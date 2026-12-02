import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function getDb() {
  if (!getApps().length) {
    initializeApp({
      credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
    });
  }
  return getFirestore('stevenailx');
}

const timeToMinutes = (timeStr) => {
  const [h, m] = String(timeStr || '').split(':').map(Number);
  return h * 60 + (m || 0);
};

const minutesToTime = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();

  const { date } = req.query || {};
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Invalid or missing date (YYYY-MM-DD)' });
  }

  try {
    const db = getDb();
    const snapshot = await db
      .collection('bookings')
      .where('date', '==', date)
      .where('status', 'in', ['confirmed', 'pending', 'rescheduled', 'awaiting_payment'])
      .get();

    const booked = [];
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.status === 'awaiting_payment' && data.createdAt < oneHourAgo) return;
      if (!data.timeSlot) return;

      const startMinutes = timeToMinutes(data.timeSlot);
      if (Number.isNaN(startMinutes)) return;
      const duration = data.totalDuration || 60;
      for (let i = 0; i < duration; i += 60) {
        booked.push(minutesToTime(startMinutes + i));
      }
    });

    return res.status(200).json({ booked });
  } catch (err) {
    console.error('[booked-slots]', err);
    return res.status(500).json({ error: 'Failed to load booked slots' });
  }
}
