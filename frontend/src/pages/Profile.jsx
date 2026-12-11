import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  CalendarCheck,
  CheckCircle2,
  GraduationCap,
  Hash,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PageLoader from '../components/PageLoader';
import {
  bookingCategory,
  formatDate,
  formatINR,
  handleImageError,
  initials,
  statusMeta,
} from '../utils/format';

const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const { success, error: toastError } = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    college: user?.college || '',
    usn: user?.usn || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name, phone: user.phone, college: user.college, usn: user.usn });
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    api
      .get('/bookings/my')
      .then(({ data }) => {
        if (active) setBookings(data.bookings);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setBookingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!user) return <PageLoader />;

  const totalBookings = bookings.length;
  const activeAndUpcoming = bookings.filter((booking) =>
    ['upcoming', 'current'].includes(bookingCategory(booking))
  ).length;
  const totalSpent = bookings
    .filter((booking) => booking.status !== 'cancelled')
    .reduce((sum, booking) => sum + booking.totalAmount, 0);

  const updateProfileField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: field === 'usn' ? value.toUpperCase() : value }));
    setProfileErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!profile.name.trim() || profile.name.trim().length < 2) errors.name = 'Enter your full name.';
    if (!/^[0-9]{10}$/.test(profile.phone.trim())) errors.phone = 'Enter a 10-digit phone number.';
    if (!profile.college.trim()) errors.college = 'Enter your college name.';
    if (!profile.usn.trim()) errors.usn = 'Enter your USN.';
    setProfileErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateUser(data.user);
      success(data.message || 'Profile updated.');
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePasswordField = (field, value) => {
    setPasswordForm((current) => ({ ...current, [field]: value }));
    setPasswordErrors((current) => ({ ...current, [field]: '' }));
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = 'Enter your current password.';
    if (passwordForm.newPassword.length < 6) errors.newPassword = 'Use at least 6 characters.';
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingPassword(true);
    try {
      const { data } = await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      success(data.message || 'Password changed.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const recentBookings = bookings.slice(0, 3);

  return (
    <div className="profile-page">
      <section className="page-head">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>My profile</span>
          </nav>
          <div className="page-head-row">
            <div>
              <h1>My profile</h1>
              <p>Manage your account details and keep your rental records handy.</p>
            </div>
            <Link to="/vehicles" className="btn btn-primary btn-sm">
              Book a vehicle
            </Link>
          </div>
        </div>
      </section>

      <div className="container profile-layout">
        <aside className="profile-aside">
          <div className="profile-card">
            <span className="avatar avatar-xl">{initials(user.name)}</span>
            <h2>{user.name}</h2>
            <p>{user.email}</p>
            <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
              {user.role === 'admin' ? 'Administrator' : 'VeloRent member'}
            </span>

            <div className="profile-meta">
              <span>
                <Mail size={15} /> {user.email}
              </span>
              <span>
                <Phone size={15} /> +91 {user.phone}
              </span>
              <span>
                <GraduationCap size={15} /> {user.college}
              </span>
              <span>
                <Hash size={15} /> {user.usn}
              </span>
              <span>
                <CalendarCheck size={15} /> Member since{' '}
                {formatDate(user.createdAt, { day: undefined, month: 'long', year: 'numeric' })}
              </span>
            </div>

            <div className="profile-stats">
              <div>
                <strong>{bookingsLoading ? '—' : totalBookings}</strong>
                <span>Total bookings</span>
              </div>
              <div>
                <strong>{bookingsLoading ? '—' : activeAndUpcoming}</strong>
                <span>Active & upcoming</span>
              </div>
              <div>
                <strong>{bookingsLoading ? '—' : formatINR(totalSpent)}</strong>
                <span>Total spent</span>
              </div>
            </div>

            <div className="profile-card-links">
              <Link to="/bookings">
                <CalendarCheck size={16} /> Booking history
              </Link>
              <button type="button" className="danger" onClick={logout}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </div>

          <div className="profile-trust">
            <ShieldCheck size={18} />
            <div>
              <strong>Your data stays private</strong>
              <span>Passwords are hashed with bcrypt and sessions use signed JWTs.</span>
            </div>
          </div>
        </aside>

        <div className="profile-main">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>
                  <UserRound size={19} /> Profile details
                </h2>
                <p>These details appear on your bookings and pickup records.</p>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit} className="form-grid" noValidate>
              <div className="form-field">
                <label htmlFor="profile-name">Full name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={profile.name}
                  onChange={(event) => updateProfileField('name', event.target.value)}
                />
                {profileErrors.name ? <small className="field-error">{profileErrors.name}</small> : null}
              </div>

              <div className="form-field">
                <label htmlFor="profile-email">Email address</label>
                <input id="profile-email" type="email" value={user.email} disabled />
                <small className="field-hint">Email is used to sign in and cannot be changed here.</small>
              </div>

              <div className="form-field">
                <label htmlFor="profile-phone">Phone number</label>
                <input
                  id="profile-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength="10"
                  value={profile.phone}
                  onChange={(event) => updateProfileField('phone', event.target.value.replace(/\D/g, '').slice(0, 10))}
                />
                {profileErrors.phone ? <small className="field-error">{profileErrors.phone}</small> : null}
              </div>

              <div className="form-field">
                <label htmlFor="profile-college">College name</label>
                <input
                  id="profile-college"
                  type="text"
                  value={profile.college}
                  onChange={(event) => updateProfileField('college', event.target.value)}
                />
                {profileErrors.college ? <small className="field-error">{profileErrors.college}</small> : null}
              </div>

              <div className="form-field">
                <label htmlFor="profile-usn">USN / Student ID</label>
                <input
                  id="profile-usn"
                  type="text"
                  value={profile.usn}
                  onChange={(event) => updateProfileField('usn', event.target.value)}
                />
                {profileErrors.usn ? <small className="field-error">{profileErrors.usn}</small> : null}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                  {savingProfile ? (
                    <>
                      <Loader2 size={17} className="spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} /> Save changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>
                  <Lock size={19} /> Security
                </h2>
                <p>Use a password you don&apos;t use on other websites.</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="form-grid" noValidate>
              <div className="form-field form-span-2">
                <label htmlFor="current-password">Current password</label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={passwordForm.currentPassword}
                  onChange={(event) => updatePasswordField('currentPassword', event.target.value)}
                />
                {passwordErrors.currentPassword ? (
                  <small className="field-error">{passwordErrors.currentPassword}</small>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={passwordForm.newPassword}
                  onChange={(event) => updatePasswordField('newPassword', event.target.value)}
                />
                {passwordErrors.newPassword ? (
                  <small className="field-error">{passwordErrors.newPassword}</small>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="confirm-password">Confirm new password</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={passwordForm.confirmPassword}
                  onChange={(event) => updatePasswordField('confirmPassword', event.target.value)}
                />
                {passwordErrors.confirmPassword ? (
                  <small className="field-error">{passwordErrors.confirmPassword}</small>
                ) : null}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-dark" disabled={savingPassword}>
                  {savingPassword ? (
                    <>
                      <Loader2 size={17} className="spin" /> Updating...
                    </>
                  ) : (
                    'Update password'
                  )}
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head panel-head-row">
              <div>
                <h2>
                  <Wallet size={19} /> Recent bookings
                </h2>
                <p>A quick look at your latest rental activity.</p>
              </div>
              <Link to="/bookings" className="text-link">
                View all
              </Link>
            </div>

            {bookingsLoading ? (
              <div className="mini-booking-list">
                <div className="skeleton skeleton-row" />
                <div className="skeleton skeleton-row" />
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="profile-empty">
                <Award size={22} />
                <p>No bookings yet. Your first trip is waiting.</p>
                <Link to="/vehicles" className="btn btn-outline btn-sm">
                  Browse vehicles
                </Link>
              </div>
            ) : (
              <div className="mini-booking-list">
                {recentBookings.map((booking) => {
                  const meta = statusMeta(booking.status);
                  return (
                    <Link to="/bookings" className="mini-booking" key={booking._id}>
                      <img
                        src={booking.vehicle?.images?.[0] || '/images/placeholder.svg'}
                        alt={booking.vehicle?.name || 'Vehicle'}
                        onError={handleImageError}
                      />
                      <div className="mini-booking-copy">
                        <strong>{booking.vehicle?.name || 'Vehicle'}</strong>
                        <span>
                          {formatDate(booking.pickupDate)} – {formatDate(booking.returnDate)}
                        </span>
                      </div>
                      <div className="mini-booking-side">
                        <span className={`status-pill status-${meta.tone}`}>{meta.label}</span>
                        <strong>{formatINR(booking.totalAmount)}</strong>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  );
};

export default Profile;
