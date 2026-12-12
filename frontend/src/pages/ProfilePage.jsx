import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDisplayDate } from '../utils/dateUtils';
import './ProfilePage.css';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    collegeName: user?.collegeName || '',
    usn: user?.usn || '',
    currentPassword: '',
    newPassword: '',
  });

  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: user.name || '',
        phone: user.phone || '',
        collegeName: user.collegeName || '',
        usn: user.usn || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoadingBookings(true);
        const data = await api.getMyBookings();
        setBookings(data.bookings || []);
      } catch {
        setBookings([]);
      } finally {
        setLoadingBookings(false);
      }
    };
    fetchHistory();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword && form.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        collegeName: form.collegeName.trim(),
        usn: form.usn.trim().toUpperCase(),
      };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }

      const res = await api.updateProfile(payload);
      updateUserState(res.user);
      setSuccess('Your profile details have been saved.');
      setForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const totalSpent = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((acc, b) => acc + (b.totalPrice || 0), 0);

  return (
    <div className="container profile-page fade-in">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">User Profile</h1>
          <p className="page-subtitle">
            Manage your student verification details and inspect your rental history.
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="surface-card profile-card">
          <div className="profile-hero">
            <div className="profile-avatar-lg">{initials}</div>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{user?.name}</h2>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{user?.email}</div>
              <span
                className={`badge ${user?.role === 'admin' ? 'badge-blue' : 'badge-neutral'}`}
                style={{ marginTop: '6px' }}
              >
                {user?.role === 'admin' ? 'Administrator' : 'Verified Student'}
              </span>
            </div>
          </div>

          <div className="profile-info-list">
            <div className="profile-info-row">
              <span>Full Name</span>
              <strong>{user?.name}</strong>
            </div>
            <div className="profile-info-row">
              <span>Email Address</span>
              <strong>{user?.email}</strong>
            </div>
            <div className="profile-info-row">
              <span>Phone Number</span>
              <strong className="tabular-nums">{user?.phone}</strong>
            </div>
            <div className="profile-info-row">
              <span>College Name</span>
              <strong>{user?.collegeName}</strong>
            </div>
            <div className="profile-info-row">
              <span>USN</span>
              <strong className="tabular-nums">{user?.usn}</strong>
            </div>
            <div className="profile-info-row" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <span>Member Since</span>
              <strong>{formatDisplayDate(user?.createdAt)}</strong>
            </div>
          </div>

          <h3 style={{ fontSize: '1.04rem', fontWeight: 700, marginBottom: '12px' }}>
            Edit Profile Details
          </h3>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '14px' }}>
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success" style={{ marginBottom: '14px' }}>
              <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-group">
              <label htmlFor="prof-name" className="form-label">
                Full Name
              </label>
              <input
                id="prof-name"
                name="name"
                type="text"
                className="form-input"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-phone" className="form-label">
                Phone Number
              </label>
              <input
                id="prof-phone"
                name="phone"
                type="tel"
                className="form-input"
                value={form.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-college" className="form-label">
                College Name
              </label>
              <input
                id="prof-college"
                name="collegeName"
                type="text"
                className="form-input"
                value={form.collegeName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof-usn" className="form-label">
                USN
              </label>
              <input
                id="prof-usn"
                name="usn"
                type="text"
                className="form-input"
                value={form.usn}
                onChange={handleChange}
                required
              />
            </div>

            <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
              <div className="form-hint" style={{ marginBottom: '8px' }}>
                Leave password fields blank unless you want to change your password.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group">
                  <label htmlFor="prof-curr-pw" className="form-label">
                    Current Password
                  </label>
                  <input
                    id="prof-curr-pw"
                    name="currentPassword"
                    type="password"
                    className="form-input"
                    value={form.currentPassword}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-new-pw" className="form-label">
                    New Password
                  </label>
                  <input
                    id="prof-new-pw"
                    name="newPassword"
                    type="password"
                    className="form-input"
                    value={form.newPassword}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="surface-card profile-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Booking History</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                {bookings.length} total reservations &middot; Total spent{' '}
                <strong className="tabular-nums">₹{totalSpent.toLocaleString('en-IN')}</strong>
              </p>
            </div>
            <Link to="/my-bookings" className="btn btn-outline btn-sm">
              Manage Bookings
            </Link>
          </div>

          {loadingBookings ? (
            <div className="loading-center">
              <div className="spinner" />
              <p>Loading history...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="empty-state-box">
              <h3>No booking history yet</h3>
              <p>Your completed and upcoming vehicle rentals will appear here.</p>
              <Link to="/vehicles" className="btn btn-primary btn-sm">
                Browse Fleet
              </Link>
            </div>
          ) : (
            <div className="history-list">
              {bookings.map((b) => (
                <div key={b._id} className="history-item">
                  <div>
                    <div className="history-item-title">
                      {b.vehicle ? (
                        <Link to={`/vehicles/${b.vehicle._id}`}>{b.vehicle.name}</Link>
                      ) : (
                        'Vehicle Removed'
                      )}
                    </div>
                    <div className="history-item-sub tabular-nums">
                      {formatDisplayDate(b.pickupDate)} &rarr; {formatDisplayDate(b.returnDate)} (
                      {b.totalDays} {b.totalDays === 1 ? 'day' : 'days'})
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="tabular-nums" style={{ fontWeight: 700 }}>
                      ₹{Number(b.totalPrice).toLocaleString('en-IN')}
                    </div>
                    <span
                      className={`badge ${
                        b.status === 'cancelled'
                          ? 'badge-danger'
                          : b.status === 'completed'
                          ? 'badge-neutral'
                          : 'badge-blue'
                      }`}
                      style={{ marginTop: '4px' }}
                    >
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
