import { useEffect } from 'react';

export default function MaintenancePage() {
  useEffect(() => {
    // Remove the HTML initial preloader if present
    const loader = document.getElementById('app-loader');
    if (loader) {
      loader.remove();
    }
  }, []);

  return (
    <main style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0c0c0e',
      color: '#f4f4f5',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '24px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        maxWidth: '480px',
        width: '100%',
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        borderRadius: '16px',
        padding: '36px 32px',
        textAlign: 'center',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: '#27272a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px auto'
        }}>
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h1 style={{
          fontSize: '1.5rem',
          fontWeight: '600',
          margin: '0 0 12px 0',
          letterSpacing: '-0.025em',
          color: '#ffffff'
        }}>
          Service Temporarily Unavailable
        </h1>

        <p style={{
          fontSize: '0.95rem',
          lineHeight: 1.6,
          color: '#a1a1aa',
          margin: '0 0 24px 0'
        }}>
          Access to this application has been temporarily suspended pending administrative review and account reconciliation.
        </p>

        <div style={{
          padding: '12px 16px',
          backgroundColor: '#09090b',
          borderRadius: '8px',
          border: '1px solid #27272a',
          fontSize: '0.8rem',
          color: '#71717a',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>STATUS: SUSPENDED</span>
          <span>REF: ACC-503</span>
        </div>

        <p style={{
          fontSize: '0.8rem',
          color: '#71717a',
          marginTop: '20px',
          marginBottom: 0
        }}>
          If you are the site owner, please contact your service administrator.
        </p>
      </div>
    </main>
  );
}
