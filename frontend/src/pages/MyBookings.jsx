import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  ReceiptText,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { TYPE_LABELS } from '../data/site';
import {
  bookingCategory,
  canCancelBooking,
  formatDate,
  formatINR,
  handleImageError,
  statusMeta,
} from '../utils/format';

const TABS = [
  { key: 'all', label: 'All bookings' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'current', label: 'Current' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
];

const SkeletonBooking = () => (
  <div className="booking-card skeleton-card" aria-hidden="true">
    <div className="skeleton skeleton-line w-30" />
    <div className="skeleton skeleton-row" />
    <div className="skeleton skeleton-line w-80" />
  </div>
);

const MyBookings = () => {
  const { success, error: toastError } = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const counts = useMemo(() => {
    const next = { all: bookings.length, upcoming: 0, current: 0, past: 0, cancelled: 0 };
    bookings.forEach((booking) => {
      const category = bookingCategory(booking);
      next[category] += 1;
    });
    return next;
  }, [bookings]);

  const visibleBookings = tab === 'all' ? bookings : bookings.filter((booking) => bookingCategory(booking) === tab);

  const openCancel = (booking) => {
    setCancelTarget(booking);
    setCancelReason('');
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.patch(`/bookings/${cancelTarget._id}/cancel`, { reason: cancelReason });
      setBookings((current) =>
        current.map((booking) => (booking._id === cancelTarget._id ? { ...booking, ...data.booking } : booking))
      );
      success('Booking cancelled. Any eligible refund will be processed within 3–5 working days.');
      setCancelTarget(null);
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="bookings-page">
      <section className="page-head">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>My bookings</span>
          </nav>
          <div className="page-head-row">
            <div>
              <h1>My bookings</h1>
              <p>Every trip, from upcoming pickups to past favourites.</p>
            </div>
            <Link to="/vehicles" className="btn btn-primary btn-sm">
              Book another vehicle
            </Link>
          </div>
        </div>
      </section>

      <div className="container bookings-layout">
        <div className="bookings-tabs" role="tablist" aria-label="Booking filters">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={`bookings-tab ${tab === item.key ? 'active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
              <span>{counts[item.key]}</span>
            </button>
          ))}
          <button type="button" className="refresh-btn" onClick={loadBookings} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>

        {error ? (
          <div className="inline-error-panel">
            <p>
              <AlertCircle size={17} /> {error}
            </p>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadBookings}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="bookings-list">
            <SkeletonBooking />
            <SkeletonBooking />
          </div>
        ) : visibleBookings.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={tab === 'all' ? 'No bookings yet' : `No ${tab} bookings`}
            text={
              tab === 'all'
                ? 'Once you reserve a vehicle, your trip details and receipts will appear here.'
                : 'When you have bookings in this category, they will show up here.'
            }
            actionLabel="Browse vehicles"
            actionTo="/vehicles"
          />
        ) : (
          <div className="bookings-list">
            {visibleBookings.map((booking) => {
              const meta = statusMeta(booking.status);
              const vehicle = booking.vehicle;
              return (
                <article className="booking-card" key={booking._id}>
                  <div className="booking-card-head">
                    <div className="booking-vehicle">
                      <img
                        src={vehicle?.images?.[0] || '/images/placeholder.svg'}
                        alt={vehicle?.name || 'Vehicle'}
                        onError={handleImageError}
                      />
                      <div>
                        <span className="booking-type">{TYPE_LABELS[vehicle?.type] || 'Vehicle'}</span>
                        <h2>{vehicle?.name || 'Vehicle removed'}</h2>
                        <p>
                          {vehicle?.brand} · Booking {booking.bookingRef}
                        </p>
                      </div>
                    </div>
                    <span className={`status-pill status-${meta.tone}`}>
                      {booking.status === 'confirmed' && bookingCategory(booking) === 'upcoming'
                        ? 'Upcoming'
                        : meta.label}
                    </span>
                  </div>

                  <div className="booking-details">
                    <div>
                      <span>
                        <CalendarDays size={15} /> Pickup
                      </span>
                      <strong>{formatDate(booking.pickupDate)}</strong>
                      <small>
                        <MapPin size={13} /> {booking.pickupLocation}
                      </small>
                    </div>
                    <div>
                      <span>
                        <CalendarDays size={15} /> Return
                      </span>
                      <strong>{formatDate(booking.returnDate)}</strong>
                      <small>
                        <MapPin size={13} /> {booking.dropLocation}
                      </small>
                    </div>
                    <div>
                      <span>
                        <Clock3 size={15} /> Duration
                      </span>
                      <strong>
                        {booking.totalDays} {booking.totalDays === 1 ? 'day' : 'days'}
                      </strong>
                      <small>{formatINR(booking.pricePerDay)} per day</small>
                    </div>
                    <div>
                      <span>
                        <Wallet size={15} /> Total
                      </span>
                      <strong>{formatINR(booking.totalAmount)}</strong>
                      <small>Taxes included · pay at pickup</small>
                    </div>
                  </div>

                  {booking.notes ? (
                    <p className="booking-note">
                      <ReceiptText size={14} /> {booking.notes}
                    </p>
                  ) : null}

                  <div className="booking-actions">
                    <div className="booking-links">
                      {vehicle ? (
                        <Link to={`/vehicles/${vehicle._id}`} className="text-link">
                          View vehicle <ArrowRight size={15} />
                        </Link>
                      ) : null}
                      <Link to="/bookings" className="booking-ref-link">
                        Ref: {booking.bookingRef}
                      </Link>
                    </div>
                    <div className="booking-buttons">
                      {canCancelBooking(booking) ? (
                        <button type="button" className="btn btn-ghost btn-sm danger-text" onClick={() => openCancel(booking)}>
                          Cancel booking
                        </button>
                      ) : null}
                      {['past', 'cancelled'].includes(bookingCategory(booking)) && vehicle ? (
                        <Link to={`/vehicles/${vehicle._id}`} className="btn btn-outline btn-sm">
                          Book again
                        </Link>
                      ) : null}
                      {bookingCategory(booking) === 'upcoming' ? (
                        <span className="booking-hint">
                          <CheckCircle2 size={14} /> Free cancellation until 24h before pickup
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="bookings-help">
          <div>
            <strong>Need to change a trip or extend a rental?</strong>
            <p>Call our Bengaluru desk and we&apos;ll sort it out with you.</p>
          </div>
          <a href="tel:+919845012001" className="btn btn-outline btn-sm">
            +91 98450 12001
          </a>
        </div>
      </div>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => (cancelling ? null : setCancelTarget(null))}
        title="Cancel this booking?"
        subtitle={cancelTarget ? `${cancelTarget.vehicle?.name} · ${cancelTarget.bookingRef}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>
              Keep booking
            </button>
            <button type="button" className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? (
                <>
                  <Loader2 size={17} className="spin" /> Cancelling...
                </>
              ) : (
                'Yes, cancel booking'
              )}
            </button>
          </>
        }
      >
        {cancelTarget ? (
          <>
            <p className="modal-text">
              This will cancel your trip from <strong>{formatDate(cancelTarget.pickupDate)}</strong> to{' '}
              <strong>{formatDate(cancelTarget.returnDate)}</strong>. Cancellations made at least 24 hours
              before pickup are fully refundable.
            </p>
            <div className="form-field">
              <label htmlFor="cancel-reason">Reason for cancelling (optional)</label>
              <textarea
                id="cancel-reason"
                rows="3"
                maxLength="200"
                placeholder="Plans changed, found another vehicle..."
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
              />
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
};

export default MyBookings;
