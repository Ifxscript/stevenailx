import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { logAuditEvent } from '../lib/auditLogger';

function getReadableLabel(el) {
  if (!el) return '';
  const explicit = el.getAttribute('data-audit-label') || el.getAttribute('aria-label') || el.getAttribute('title');
  if (explicit) return explicit.trim();

  const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  return text.slice(0, 80);
}

function AuditTracker() {
  const location = useLocation();
  const lastClickRef = useRef({ key: '', ts: 0 });
  const lastPathRef = useRef('');

  // Track page views on route change
  useEffect(() => {
    const fullPath = `${location.pathname}${location.search || ''}`;
    if (location.pathname.startsWith('/admin')) return;
    if (lastPathRef.current === fullPath) return;
    lastPathRef.current = fullPath;

    logAuditEvent({
      event: 'page_view',
      path: fullPath,
      label: document.title || location.pathname,
    });
  }, [location.pathname, location.search]);

  // Track meaningful button & link clicks site-wide (outside /admin)
  useEffect(() => {
    const handleClick = (e) => {
      if (window.location.pathname.startsWith('/admin')) return;
      const targetEl = e.target?.closest?.('button, a, [role="button"], [data-audit-label]');
      if (!targetEl) return;

      const label = getReadableLabel(targetEl);
      const href = targetEl.tagName === 'A' ? targetEl.getAttribute('href') || '' : '';
      if (!label && !href) return;

      const now = Date.now();
      const dedupeKey = `${window.location.pathname}|${label}|${href}`;
      if (lastClickRef.current.key === dedupeKey && now - lastClickRef.current.ts < 400) {
        return;
      }
      lastClickRef.current = { key: dedupeKey, ts: now };

      logAuditEvent({
        event: 'click',
        path: window.location.pathname,
        label: label || href,
        target: href,
      });
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  return null;
}

export default AuditTracker;
