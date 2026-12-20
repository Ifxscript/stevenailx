import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from './firebase';

const VISITOR_KEY = 'snx_vid';
const SESSION_KEY = 'snx_sid';

function randomId(prefix) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${rand}`;
}

export function getVisitorId() {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = randomId('vis');
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return randomId('vis');
  }
}

export function getSessionId() {
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = randomId('ses');
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return randomId('ses');
  }
}

export function getDeviceSummary() {
  const ua = navigator.userAgent || '';
  const isMobile = /iPhone|Android.+Mobile|Windows Phone/i.test(ua);
  const isTablet = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua);
  const form = isMobile ? 'Mobile' : isTablet ? 'Tablet' : 'Desktop';

  let os = 'Other';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';

  return `${form} · ${os} · ${browser}`;
}

export async function logAuditEvent({ event, path, label = '', target = '' }) {
  try {
    const safePath = String(path || window.location.pathname || '/').slice(0, 300);
    // Do not track admin portal browsing inside public visitor logs
    if (safePath.startsWith('/admin')) return;

    const user = auth.currentUser;
    const payload = {
      event: String(event || 'page_view').slice(0, 40),
      path: safePath,
      label: String(label || '').trim().slice(0, 120),
      target: String(target || '').trim().slice(0, 200),
      actorType: user ? 'known' : 'unknown',
      userId: user?.uid || '',
      userName: user?.displayName || '',
      userEmail: user?.email || '',
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      device: getDeviceSummary(),
      referrer: (document.referrer || '').slice(0, 200),
      createdAt: new Date().toISOString(),
    };

    await addDoc(collection(db, 'audit_logs'), payload);
  } catch (err) {
    console.warn('[auditLogger] Failed to write audit log:', err?.code || err?.message || err);
  }
}
