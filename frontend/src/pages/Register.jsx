import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import AuthVisual from '../components/AuthVisual';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  college: '',
  usn: '',
  password: '',
  confirmPassword: '',
};

const Register = () => {
  const { user, loading, register } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '';

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={redirect || '/'} replace />;
  }

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: field === 'usn' ? value.toUpperCase() : value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setServerError('');
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!/^[0-9]{10}$/.test(form.phone.trim())) next.phone = 'Enter a 10-digit phone number.';
    if (!form.college.trim()) next.college = 'Enter your college name.';
    if (!form.usn.trim()) next.usn = 'Enter your USN.';
    if (form.password.length < 6) next.password = 'Use at least 6 characters.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const newUser = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        college: form.college.trim(),
        usn: form.usn.trim().toUpperCase(),
        password: form.password,
      });
      success(`Account created. Welcome to VeloRent, ${newUser.name.split(' ')[0]}.`);
      navigate(redirect || '/', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-shell auth-shell-register">
          <AuthVisual
            eyebrow="Join VeloRent"
            title="Road trips, sorted."
            copy="Create a free account to book in seconds, manage trips and keep your rental history in one place."
            points={['No joining fee', 'Instant booking confirmation', 'Student-friendly pricing']}
          />

          <div className="auth-panel">
            <div className="auth-heading">
              <span className="eyebrow">Create account</span>
              <h1>Let&apos;s get you on the road.</h1>
              <p>
                Already have an account?{' '}
                <Link to={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}>Sign in</Link>
              </p>
            </div>

            {serverError ? (
              <div className="notice notice-error">
                <AlertCircle size={17} />
                <p>{serverError}</p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="register-name">Full name</label>
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Riya Sharma"
                    value={form.name}
                    onChange={(event) => update('name', event.target.value)}
                  />
                  {errors.name ? <small className="field-error">{errors.name}</small> : null}
                </div>

                <div className="form-field">
                  <label htmlFor="register-email">Email address</label>
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@college.edu"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                  />
                  {errors.email ? <small className="field-error">{errors.email}</small> : null}
                </div>

                <div className="form-field">
                  <label htmlFor="register-phone">Phone number</label>
                  <input
                    id="register-phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength="10"
                    placeholder="98450 12001"
                    value={form.phone}
                    onChange={(event) => update('phone', event.target.value.replace(/\D/g, '').slice(0, 10))}
                  />
                  {errors.phone ? <small className="field-error">{errors.phone}</small> : null}
                </div>

                <div className="form-field">
                  <label htmlFor="register-college">College name</label>
                  <input
                    id="register-college"
                    type="text"
                    placeholder="RV College of Engineering"
                    value={form.college}
                    onChange={(event) => update('college', event.target.value)}
                  />
                  {errors.college ? <small className="field-error">{errors.college}</small> : null}
                </div>

                <div className="form-field">
                  <label htmlFor="register-usn">USN / Student ID</label>
                  <input
                    id="register-usn"
                    type="text"
                    placeholder="1RV21CS045"
                    value={form.usn}
                    onChange={(event) => update('usn', event.target.value)}
                  />
                  {errors.usn ? <small className="field-error">{errors.usn}</small> : null}
                </div>

                <div className="form-field">
                  <label htmlFor="register-password">Password</label>
                  <div className="input-with-action">
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 6 characters"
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
                  {errors.password ? <small className="field-error">{errors.password}</small> : null}
                </div>

                <div className="form-field">
                  <label htmlFor="register-confirm">Confirm password</label>
                  <input
                    id="register-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={(event) => update('confirmPassword', event.target.value)}
                  />
                  {errors.confirmPassword ? <small className="field-error">{errors.confirmPassword}</small> : null}
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" /> Creating account...
                  </>
                ) : (
                  <>
                    Create account <ArrowRight size={17} />
                  </>
                )}
              </button>
              <p className="auth-fineprint">
                By creating an account you agree to carry a valid licence and photo ID at pickup.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Register;
