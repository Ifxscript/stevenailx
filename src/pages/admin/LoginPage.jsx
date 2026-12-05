import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import logo from '../../assets/IMG_8009-removebg-preview.png';
import './LoginPage.css';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const { sendMagicLink, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    try {
      setError('');
      setGoogleLoading(true);
      const result = await loginWithGoogle();
      if (result.role === 'marketer' && !result.isAdminUser) {
        navigate('/blog-editor');
      } else {
        navigate('/admin');
      }
    } catch (err) {
      setError(err.message || 'Unauthorized access.');
      console.error(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleMagicLinkSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      await sendMagicLink(email);
      setSent(true);
    } catch (err) {
      setError('Check your email address and try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page" style={{ '--login-logo-url': `url(${logo})` }}>
      <div className="login-shell">
        <div className="login-brand">
          <span className="login-brand-mark" aria-hidden="true" />
          <span className="login-brand-name">SteveNailX</span>
        </div>

        <div className="login-card">
          {!sent ? (
            <>
              <div className="login-head">
                <h1>Admin sign in</h1>
                <p>Use an authorized studio account to continue.</p>
              </div>

              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              <button
                type="button"
                className="login-google-btn"
                onClick={handleGoogleLogin}
                disabled={googleLoading || loading}
              >
                {googleLoading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <img
                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                    alt=""
                    width="18"
                    height="18"
                  />
                )}
                <span>Continue with Google</span>
              </button>

              <div className="login-divider">
                <span>or</span>
              </div>

              <form onSubmit={handleMagicLinkSubmit} className="login-form">
                <div className="login-field">
                  <label htmlFor="admin-email">Email</label>
                  <input
                    type="email"
                    id="admin-email"
                    autoComplete="email"
                    placeholder="name@stevenailx.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="login-submit-btn"
                  disabled={loading || googleLoading || !email.trim()}
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <span>Send sign-in link</span>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="login-sent">
              <div className="login-sent-icon">
                <CheckCircle2 size={24} />
              </div>
              <h2>Check your inbox</h2>
              <p>
                We sent a sign-in link to <strong>{email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="login-resend-btn"
              >
                Use a different email
              </button>
            </div>
          )}
        </div>

        <Link to="/" className="login-back-link">
          <ArrowLeft size={14} />
          <span>Back to stevenailx.com</span>
        </Link>
      </div>
    </div>
  );
}

export default LoginPage;
