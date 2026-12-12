import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, MapPin, XCircle } from 'lucide-react';
import { api } from '../api/client';
import { classifyBooking, formatDisplayDate } from '../utils/dateUtils';
import './MyBookingsPage.css';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const counts = useMemo(() => {
    const summary = { all: bookings.length, current: 0, upcoming: 0, previous: 0 };
    bookings.forEach((b) => {
      summary[classifyBooking(b)] += 1;
    });
    return summary;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeTab === 'all') return bookings;
    return bookings.filter((b) => classifyBooking(b) === activeTab);
  }, [bookings, activeTab]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) return;
    try {
      setCancellingId(bookingId);
      setActionMsg('');
      const res = await api.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? res.booking : b))
      );
      setActionMsg('Reservation cancelled and dates released.');
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const getBadgeProps = (booking) => {
    if (booking.status === 'cancelled') return { cls: 'badge-danger', label: 'Cancelled' };
    if (booking.status === 'completed') return { cls: 'badge-neutral', label: 'Completed' };
    const bucket = classifyBooking(booking);
    if (bucket === 'current') return { cls: 'badge-success', label: 'Active Now' };
    if (bucket === 'previous') return { cls: 'badge-neutral', label: 'Previous' };
    return { cls: 'badge-blue', label: 'Upcoming' };
  };

  return (
    <div className="container bookings-page fade-in">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">My Bookings</h1>
          <p className="page-subtitle">
            Track your active rentals, upcoming reservations, and past trip history.
          </p>
        </div>
        <Link to="/vehicles" className="btn btn-primary btn-sm">
          Book Another Vehicle
        </Link>
      </div>

      {actionMsg && (
        <div className="alert alert-success" style={{ marginBottom: '16px' }}>
          {actionMsg}
        </div>
      )}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div className="bookings-tabs">
        {[
          { key: 'all', label: `All (${counts.all})` },
          { key: 'current', label: `Current (${counts.current})` },
          { key: 'upcoming', label: `Upcoming (${counts.upcoming})` },
          { key: 'previous', label: `Previous (${counts.previous})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`tab-pill ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-center">
          <div className="spinner spinner-lg" />
          <p>Loading your reservations...</p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="empty-state-box">
          <h3>No {activeTab === 'all' ? '' : activeTab} bookings found</h3>
          <p>Browse our fleet to reserve a car, motorcycle, or scooter for your next trip.</p>
          <Link to="/vehicles" className="btn btn-primary">
            Explore Vehicles
          </Link>
        </div>
      ) : (
        <div className="bookings-list">
          {filteredBookings.map((booking) => {
            const vehicle = booking.vehicle;
            const badge = getBadgeProps(booking);
            const bucket = classifyBooking(booking);
            const canCancel = booking.status === 'confirmed' && bucket !== 'previous';

            return (
              <article key={booking._id} className="surface-card booking-card">
                <div className="booking-thumb">
                  <img
                    src={vehicle?.image || '/images/vehicles/car-civic.jpg'}
                    alt={vehicle?.name || 'Vehicle'}
                    onError={(e) => {
                      e.currentTarget.src = '/images/vehicles/car-civic.jpg';
                    }}
                  />
                </div>

                <div>
                  <div className="booking-info-top">
                    {vehicle ? (
                      <Link to={`/vehicles/${vehicle._id}`} className="booking-vehicle-name">
                        {vehicle.name}
                      </Link>
                    ) : (
                      <span className="booking-vehicle-name">Vehicle Removed</span>
                    )}
                    <span className={`badge ${badge.cls}`}>{badge.label}</span>
                  </div>

                  {vehicle && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {vehicle.brand} &middot; {vehicle.category} &middot; Reg:{' '}
                      {vehicle.registrationNumber}
                    </div>
                  )}

                  <div className="booking-meta-grid tabular-nums">
                    <span className="booking-meta-item">
                      <CalendarDays size={15} />
                      {formatDisplayDate(booking.pickupDate)} &rarr;{' '}
                      {formatDisplayDate(booking.returnDate)}
                    </span>
                    <span className="booking-meta-item">
                      <Clock size={15} />
                      {booking.totalDays} {booking.totalDays === 1 ? 'day' : 'days'}
                    </span>
                    <span className="booking-meta-item">
                      <MapPin size={15} />
                      {booking.pickupLocation}
                    </span>
                  </div>

                  {booking.notes && <p className="booking-notes">Note: {booking.notes}</p>}
                </div>

                <div className="booking-actions-col">
                  <div style={{ textAlign: 'right' }}>
                    <div className="booking-total-amount tabular-nums">
                      ₹{Number(booking.totalPrice).toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      ₹{Number(booking.pricePerDay).toLocaleString('en-IN')} / day
                    </div>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={cancellingId === booking._id}
                      onClick={() => handleCancel(booking._id)}
                    >
                      <XCircle size={15} />
                      {cancellingId === booking._id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
