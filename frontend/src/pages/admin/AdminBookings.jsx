import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  ChevronDown,
  Loader2,
  RefreshCw,
  Search,
  Settings2,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatINR, handleImageError, statusMeta } from '../../utils/format';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const STATUS_OPTIONS = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const AdminBookings = () => {
  const { success, error: toastError } = useToast();
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [manageTarget, setManageTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('confirmed');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/bookings', { params: { status: 'all' } });
      setBookings(data.bookings);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const next = { all: bookings.length, confirmed: 0, active: 0, completed: 0, cancelled: 0 };
    bookings.forEach((booking) => {
      next[booking.status] = (next[booking.status] || 0) + 1;
    });
    return next;
  }, [bookings]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      const matchesStatus = status === 'all' || booking.status === status;
      const matchesQuery =
        !term ||
        [booking.bookingRef, booking.user?.name, booking.user?.email, booking.vehicle?.name]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      return matchesStatus && matchesQuery;
    });
  }, [bookings, status, query]);

  const revenue = useMemo(
    () =>
      bookings
        .filter((booking) => booking.status !== 'cancelled')
        .reduce((sum, booking) => sum + booking.totalAmount, 0),
    [bookings]
  );

  const openManage = (booking) => {
    setManageTarget(booking);
    setNextStatus(booking.status);
    setReason('');
  };

  const applyStatus = async (booking, target) => {
    if (target === booking.status) return;
    setUpdatingId(booking._id);
    try {
      const { data } = await api.patch(`/admin/bookings/${booking._id}`, { status: target });
      setBookings((current) =>
        current.map((item) => (item._id === booking._id ? { ...item, ...data.booking } : item))
      );
      success(data.message || 'Booking updated.');
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setUpdatingId('');
    }
  };

  const handleSave = async () => {
    if (!manageTarget) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/admin/bookings/${manageTarget._id}`, {
        status: nextStatus,
        reason,
      });
      setBookings((current) =>
        current.map((item) => (item._id === manageTarget._id ? { ...item, ...data.booking } : item))
      );
      success(data.message || 'Booking updated.');
      setManageTarget(null);
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="admin-date">Reservations</span>
          <h1>Bookings</h1>
          <p>Review every reservation, update statuses and handle cancellations.</p>
        </div>
        <div className="admin-page-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={load} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      <div className="admin-summary-row">
        <span>
          <CalendarCheck size={16} /> {bookings.length} total bookings
        </span>
        <span>
          <span className="legend-dot available" /> {counts.active} active now
        </span>
        <span>
          <span className="legend-dot neutral" /> {counts.confirmed} confirmed
        </span>
        <span className="admin-summary-revenue">{formatINR(revenue)} lifetime revenue</span>
      </div>

      <section className="admin-card">
        <div className="admin-toolbar admin-toolbar-wrap">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search bookings"
              placeholder="Search reference, customer or vehicle..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="admin-tab-group" role="tablist" aria-label="Filter bookings by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={status === tab.key}
                className={`admin-tab ${status === tab.key ? 'active' : ''}`}
                onClick={() => setStatus(tab.key)}
              >
                {tab.label}
                <span>{counts[tab.key] || 0}</span>
              </button>
            ))}
          </div>
          <span className="admin-toolbar-count">{filtered.length} shown</span>
        </div>

        {error ? (
          <div className="admin-error inline">
            <p>{error}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={load}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="admin-loading">
            <Loader2 className="spin" size={24} />
            <p>Loading reservations...</p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No bookings in this view"
            text="Try a different status filter or clear the search to see all reservations."
            actionLabel="Clear filters"
            onAction={() => {
              setStatus('all');
              setQuery('');
            }}
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table booking-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Dates</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th className="align-right">Manage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((booking) => {
                  const meta = statusMeta(booking.status);
                  return (
                    <tr key={booking._id}>
                      <td>
                        <strong className="mono">{booking.bookingRef}</strong>
                        <span className="cell-sub">Booked {formatDate(booking.createdAt)}</span>
                      </td>
                      <td>
                        <strong>{booking.user?.name || 'Deleted user'}</strong>
                        <span className="cell-sub">{booking.user?.email}</span>
                        <span className="cell-sub">{booking.user?.phone}</span>
                      </td>
                      <td>
                        <div className="table-vehicle compact">
                          <img
                            src={booking.vehicle?.images?.[0] || '/images/placeholder.svg'}
                            alt={booking.vehicle?.name || 'Vehicle'}
                            onError={handleImageError}
                          />
                          <div>
                            <strong>{booking.vehicle?.name || 'Vehicle removed'}</strong>
                            <span className="cell-sub">{booking.vehicle?.brand}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="cell-strong">{formatDate(booking.pickupDate)}</span>
                        <span className="cell-sub">to {formatDate(booking.returnDate)}</span>
                        <span className="cell-sub">
                          {booking.totalDays} {booking.totalDays === 1 ? 'day' : 'days'} ·{' '}
                          {booking.pickupLocation?.split(',')[0]}
                        </span>
                      </td>
                      <td>
                        <strong>{formatINR(booking.totalAmount)}</strong>
                      </td>
                      <td>
                        <div className="status-cell">
                          <span className={`status-pill status-${meta.tone}`}>{meta.label}</span>
                          {booking.status === 'cancelled' && booking.cancelReason ? (
                            <span className="cell-sub cell-truncate" title={booking.cancelReason}>
                              {booking.cancelReason}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <div className="table-actions">
                          <div className="inline-select">
                            <select
                              aria-label={`Change status for ${booking.bookingRef}`}
                              value={booking.status}
                              disabled={updatingId === booking._id}
                              onChange={(event) => applyStatus(booking, event.target.value)}
                            >
                              {STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <ChevronDown size={14} />
                          </div>
                          <button
                            type="button"
                            className="table-action"
                            onClick={() => openManage(booking)}
                            aria-label={`Open booking ${booking.bookingRef}`}
                          >
                            <Settings2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(manageTarget)}
        onClose={() => (saving ? null : setManageTarget(null))}
        title="Manage booking"
        subtitle={manageTarget ? `${manageTarget.bookingRef} · ${manageTarget.user?.name || 'Customer'}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setManageTarget(null)} disabled={saving}>
              Close
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={17} className="spin" /> Saving...
                </>
              ) : (
                'Save changes'
              )}
            </button>
          </>
        }
      >
        {manageTarget ? (
          <div className="manage-booking">
            <div className="manage-booking-summary">
              <img
                src={manageTarget.vehicle?.images?.[0] || '/images/placeholder.svg'}
                alt={manageTarget.vehicle?.name || 'Vehicle'}
                onError={handleImageError}
              />
              <div>
                <strong>{manageTarget.vehicle?.name || 'Vehicle removed'}</strong>
                <span>
                  {formatDate(manageTarget.pickupDate)} – {formatDate(manageTarget.returnDate)} ·{' '}
                  {manageTarget.totalDays} {manageTarget.totalDays === 1 ? 'day' : 'days'}
                </span>
                <span>{formatINR(manageTarget.totalAmount)} total</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="admin-booking-status">Booking status</label>
              <select
                id="admin-booking-status"
                value={nextStatus}
                onChange={(event) => setNextStatus(event.target.value)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <small className="field-hint">
                Marking a booking as completed records it in revenue. Cancelling frees the dates and
                keeps the record for history.
              </small>
            </div>

            {nextStatus === 'cancelled' ? (
              <>
                <div className="notice notice-warning">
                  <AlertCircle size={17} />
                  <p>This will release the vehicle dates back to the available pool.</p>
                </div>
                <div className="form-field">
                  <label htmlFor="admin-cancel-reason">Cancellation reason</label>
                  <textarea
                    id="admin-cancel-reason"
                    rows="3"
                    maxLength="200"
                    placeholder="Customer request, vehicle service, payment issue..."
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </div>
              </>
            ) : null}

            <dl className="manage-booking-meta">
              <div>
                <dt>Pickup hub</dt>
                <dd>{manageTarget.pickupLocation}</dd>
              </div>
              <div>
                <dt>Drop hub</dt>
                <dd>{manageTarget.dropLocation}</dd>
              </div>
              <div>
                <dt>Customer</dt>
                <dd>{manageTarget.user?.email || '—'}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{manageTarget.user?.phone || '—'}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default AdminBookings;
