import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import AuthVisual from '../components/AuthVisual';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

const Login = () => {
  const { user, loading, login } = useAuth();
  const { success, info } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={redirect || (user.role === 'admin' ? '/admin' : '/')} replace />;
  }

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const fillDemo = (type) => {
    if (type === 'admin') {
      setForm({ email: 'admin@velorent.in', password: 'Admin@123' });
    } else {
      setForm({ email: 'demo@velorent.in', password: 'Demo@123' });
    }
    setError('');
    info('Demo credentials filled. Press sign in to continue.');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login(form.email.trim(), form.password);
      success(`Welcome back, ${loggedIn.name.split(' ')[0]}.`);
      const target = redirect || (loggedIn.role === 'admin' ? '/admin' : '/');
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-shell">
          <AuthVisual
            eyebrow="Welcome back"
            title="Pick up where you left off."
            copy="Your bookings, saved details and the city's best-maintained fleet are all waiting."
            points={['Real-time availability', 'Free cancellation on most bookings', '24/7 roadside assistance']}
          />

          <div className="auth-panel">
            <div className="auth-heading">
              <span className="eyebrow">Sign in</span>
              <h1>Welcome back.</h1>
              <p>New to VeloRent? <Link to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}>Create an account</Link></p>
            </div>

            {error ? (
              <div className="notice notice-error">
                <AlertCircle size={17} />
                <p>{error}</p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="form-field">
                <label htmlFor="login-email">Email address</label>
                <div className="input-with-icon">
                  <Mail size={17} />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@college.edu"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="login-password">Password</label>
                <div className="input-with-icon has-action">
                  <Lock size={17} />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(event) => update('password', event.target.value)}
                  />
                  <button
                    type="button"
                    className="input-action"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" /> Signing in...
                  </>
                ) : (
                  <>
                    Sign in <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className="demo-box">
              <div className="demo-box-head">
                <strong>Just here to explore?</strong>
                <span>Use a seeded account</span>
              </div>
              <div className="demo-buttons">
                <button type="button" onClick={() => fillDemo('user')}>
                  <strong>Demo user</strong>
                  <span>demo@velorent.in · Demo@123</span>
                </button>
                <button type="button" onClick={() => fillDemo('admin')}>
                  <strong>Admin</strong>
                  <span>admin@velorent.in · Admin@123</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Login;
