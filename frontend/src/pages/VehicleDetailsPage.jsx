import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  addDaysDateInput,
  calculateRentalDays,
  formatDisplayDate,
  getTodayDateInput,
  rangesOverlap,
} from '../utils/dateUtils';
import './VehicleDetailsPage.css';

export default function VehicleDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const today = getTodayDateInput();
  const [vehicle, setVehicle] = useState(null);
  const [bookedRanges, setBookedRanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pickupDate, setPickupDate] = useState(today);
  const [returnDate, setReturnDate] = useState(addDaysDateInput(today, 2));
  const [pickupLocation, setPickupLocation] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await api.getVehicleById(id);
        setVehicle(data.vehicle);
        setBookedRanges(data.bookedRanges || []);
        setPickupLocation(data.vehicle?.location || '');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicle();
  }, [id]);

  const totalDays = useMemo(
    () => calculateRentalDays(pickupDate, returnDate),
    [pickupDate, returnDate]
  );

  const hasOverlap = useMemo(() => {
    if (!pickupDate || !returnDate || totalDays <= 0) return false;
    return bookedRanges.some((range) =>
      rangesOverlap(pickupDate, returnDate, range.pickupDate, range.returnDate)
    );
  }, [bookedRanges, pickupDate, returnDate, totalDays]);

  const totalPrice = vehicle ? totalDays * vehicle.pricePerDay : 0;

  const handlePickupChange = (val) => {
    setPickupDate(val);
    setBookingError('');
    if (returnDate <= val) {
      setReturnDate(addDaysDateInput(val, 1));
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (totalDays <= 0) {
      setBookingError('Return date must be at least 1 day after pickup date.');
      return;
    }

    if (hasOverlap) {
      setBookingError('Selected dates overlap an existing reservation. Please pick free dates.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.createBooking({
        vehicleId: vehicle._id,
        pickupDate,
        returnDate,
        pickupLocation,
        notes,
      });
      setBookingSuccess(res.booking);
      setBookedRanges((prev) => [
        ...prev,
        {
          _id: res.booking._id,
          pickupDate: res.booking.pickupDate,
          returnDate: res.booking.returnDate,
          status: res.booking.status,
        },
      ]);
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner spinner-lg" />
        <p>Loading vehicle specifications...</p>
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="container details-page">
        <div className="alert alert-error">{error || 'Vehicle not found'}</div>
        <div style={{ marginTop: '16px' }}>
          <Link to="/vehicles" className="btn btn-outline">
            <ArrowLeft size={16} />
            Back to Fleet
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container details-page fade-in">
      <div className="breadcrumb-row">
        <Link to="/vehicles">Vehicles</Link>
        <span>/</span>
        <Link to={`/vehicles?category=${vehicle.category}`} style={{ textTransform: 'capitalize' }}>
          {vehicle.category}s
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{vehicle.name}</span>
      </div>

      <div className="details-layout">
        <div>
          <div className="details-hero-img">
            <img
              src={vehicle.image}
              alt={vehicle.name}
              onError={(e) => {
                e.currentTarget.src = '/images/vehicles/car-civic.jpg';
              }}
            />
          </div>

          <div className="surface-card details-header-card">
            <div className="details-title-row">
              <div>
                <div className="details-brand-line">
                  {vehicle.brand} &middot; {vehicle.category} &middot; {vehicle.modelYear}
                </div>
                <h1 className="details-title">{vehicle.name}</h1>
              </div>
              <span className={`badge ${vehicle.isAvailable ? 'badge-success' : 'badge-danger'}`}>
                {vehicle.isAvailable ? 'Available for Rent' : 'Currently Unavailable'}
              </span>
            </div>

            <div className="details-meta-strip">
              <span className="details-meta-item">
                <MapPin size={15} />
                {vehicle.location}
              </span>
              <span className="details-meta-item tabular-nums">
                <Star size={15} fill="#F59E0B" color="#F59E0B" />
                {Number(vehicle.rating || 4.7).toFixed(1)} rating
              </span>
              <span className="details-meta-item">
                <ShieldCheck size={15} />
                Reg: {vehicle.registrationNumber}
              </span>
            </div>

            <p className="details-description">{vehicle.description}</p>
          </div>

          <div className="surface-card specs-section">
            <h2>Technical Specifications</h2>
            <div className="specs-grid">
              <div className="spec-box">
                <div className="spec-box-label">Engine / Power</div>
                <div className="spec-box-val">{vehicle.engineSpec}</div>
              </div>
              <div className="spec-box">
                <div className="spec-box-label">Mileage / Range</div>
                <div className="spec-box-val">{vehicle.mileage}</div>
              </div>
              <div className="spec-box">
                <div className="spec-box-label">Fuel Type</div>
                <div className="spec-box-val">{vehicle.fuelType}</div>
              </div>
              <div className="spec-box">
                <div className="spec-box-label">Transmission</div>
                <div className="spec-box-val">{vehicle.transmission}</div>
              </div>
              <div className="spec-box">
                <div className="spec-box-label">Seating</div>
                <div className="spec-box-val">{vehicle.seats} Persons</div>
              </div>
              <div className="spec-box">
                <div className="spec-box-label">Model Year</div>
                <div className="spec-box-val tabular-nums">{vehicle.modelYear}</div>
              </div>
            </div>
          </div>

          {vehicle.features && vehicle.features.length > 0 && (
            <div className="surface-card specs-section">
              <h2>Included Features &amp; Gear</h2>
              <ul className="features-list">
                {vehicle.features.map((feat, idx) => (
                  <li key={idx} className="feature-item">
                    <CheckCircle2 size={16} color="var(--brand-blue)" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="surface-card specs-section">
            <h2>Upcoming Reserved Dates</h2>
            {bookedRanges.length === 0 ? (
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                No upcoming reservations — all future dates are currently open for booking.
              </p>
            ) : (
              <>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  To prevent double booking, the following date windows are already reserved:
                </p>
                <div className="booked-ranges-list">
                  {bookedRanges.map((range, i) => (
                    <span key={range._id || i} className="badge badge-warning tabular-nums">
                      <CalendarDays size={13} />
                      {formatDisplayDate(range.pickupDate)} &rarr; {formatDisplayDate(range.returnDate)}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <aside className="surface-card booking-panel">
          <div className="booking-price-header">
            <div>
              <span className="booking-price-big tabular-nums">
                ₹{Number(vehicle.pricePerDay).toLocaleString('en-IN')}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}> / day</span>
            </div>
            <span className="badge badge-blue">Instant Confirm</span>
          </div>

          {bookingSuccess ? (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="alert alert-success">
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Booking confirmed!</strong>
                  <div style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                    {formatDisplayDate(bookingSuccess.pickupDate)} to{' '}
                    {formatDisplayDate(bookingSuccess.returnDate)} ({bookingSuccess.totalDays} days)
                    &middot; Total ₹{Number(bookingSuccess.totalPrice).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <Link to="/my-bookings" className="btn btn-primary">
                View in My Bookings
              </Link>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setBookingSuccess(null)}
              >
                Book Another Date Range
              </button>
            </div>
          ) : (
            <form className="booking-form" onSubmit={handleBookingSubmit}>
              {!vehicle.isAvailable && (
                <div className="alert alert-warning">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>This vehicle is temporarily under fleet maintenance and cannot be booked.</span>
                </div>
              )}

              {hasOverlap && (
                <div className="alert alert-error">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    Selected dates overlap an existing booking. Choose different dates to proceed.
                  </span>
                </div>
              )}

              {bookingError && (
                <div className="alert alert-error">
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{bookingError}</span>
                </div>
              )}

              <div className="booking-date-grid">
                <div className="form-group">
                  <label htmlFor="bk-pickup" className="form-label">
                    Pickup Date
                  </label>
                  <input
                    id="bk-pickup"
                    type="date"
                    className="form-input"
                    min={today}
                    value={pickupDate}
                    onChange={(e) => handlePickupChange(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="bk-return" className="form-label">
                    Return Date
                  </label>
                  <input
                    id="bk-return"
                    type="date"
                    className="form-input"
                    min={addDaysDateInput(pickupDate, 1)}
                    value={returnDate}
                    onChange={(e) => {
                      setReturnDate(e.target.value);
                      setBookingError('');
                    }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="bk-location" className="form-label">
                  Pickup Hub Location
                </label>
                <input
                  id="bk-location"
                  type="text"
                  className="form-input"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="bk-notes" className="form-label">
                  Trip Notes (optional)
                </label>
                <textarea
                  id="bk-notes"
                  rows={2}
                  className="form-textarea"
                  placeholder="e.g. Need extra helmet, morning 9 AM pickup..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="price-breakdown tabular-nums">
                <div className="price-row">
                  <span>
                    ₹{Number(vehicle.pricePerDay).toLocaleString('en-IN')} &times; {totalDays}{' '}
                    {totalDays === 1 ? 'day' : 'days'}
                  </span>
                  <span>₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="price-row">
                  <span>Insurance &amp; Service Fee</span>
                  <span>Included</span>
                </div>
                <div className="price-total-row">
                  <span>Total Rental Price</span>
                  <span>₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting || !vehicle.isAvailable || hasOverlap || totalDays <= 0}
              >
                {submitting
                  ? 'Confirming Reservation...'
                  : isAuthenticated
                  ? 'Confirm Booking'
                  : 'Sign In to Confirm Booking'}
              </button>

              <p className="form-hint" style={{ textAlign: 'center' }}>
                Free cancellation anytime before pickup date from My Bookings.
              </p>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
