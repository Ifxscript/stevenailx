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
      background: 'linear-gradient(145deg, #FAF4F5 0%, #FFFFFF 50%, #F7EAEF 100%)',
      color: '#4A0E17',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '24px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        maxWidth: '480px',
        width: '100%',
        backgroundColor: '#FFFFFF',
        border: '1px solid #ECD5DC',
        borderRadius: '20px',
        padding: '40px 32px',
        textAlign: 'center',
        boxShadow: '0 25px 50px -12px rgba(90, 16, 28, 0.12), 0 0 0 1px rgba(128, 0, 32, 0.04)'
      }}>
        {/* Burgundy Icon Badge */}
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          backgroundColor: '#6A101E',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px auto',
          boxShadow: '0 8px 16px -4px rgba(106, 16, 30, 0.35)'
        }}>
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h1 style={{
          fontSize: '1.65rem',
          fontWeight: '700',
          margin: '0 0 12px 0',
          letterSpacing: '-0.025em',
          color: '#520B16'
        }}>
          Service Unavailable
        </h1>

        <p style={{
          fontSize: '0.98rem',
          lineHeight: 1.65,
          color: '#6E5157',
          margin: '0 0 28px 0'
        }}>
          Access to this application is temporarily suspended pending administrative review and account reconciliation.
        </p>

        {/* Status Pill Box */}
        <div style={{
          padding: '12px 18px',
          backgroundColor: '#FBF2F4',
          borderRadius: '10px',
          border: '1px solid #E8CAD2',
          fontSize: '0.82rem',
          fontWeight: '600',
          color: '#6A101E',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          letterSpacing: '0.04em'
        }}>
          <span>STATUS: INACTIVE</span>
          <span>REF: ACC-503</span>
        </div>

        <p style={{
          fontSize: '0.82rem',
          color: '#8C6C73',
          marginTop: '24px',
          marginBottom: 0,
          lineHeight: 1.5
        }}>
          If you are the account owner, please contact your service administrator.
        </p>
      </div>
    </main>
  );
}
