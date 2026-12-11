import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Cog,
  Fuel,
  Info,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import EmptyState from '../components/EmptyState';
import PageLoader from '../components/PageLoader';
import VehicleCard from '../components/VehicleCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HUB_LOCATIONS, TYPE_LABELS } from '../data/site';
import {
  addDaysISO,
  daysBetween,
  formatDate,
  formatINR,
  handleImageError,
  rangesOverlap,
  todayISO,
} from '../utils/format';

const VehicleDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const queryPickup = searchParams.get('pickup');
  const queryReturn = searchParams.get('return');
  const queryLocation = searchParams.get('location');
  const initialPickup = queryPickup && queryPickup >= todayISO() ? queryPickup : addDaysISO(todayISO(), 1);
  const initialReturn = queryReturn && queryReturn > initialPickup ? queryReturn : addDaysISO(initialPickup, 3);
  const matchedHub = queryLocation
    ? HUB_LOCATIONS.find((hub) => hub.startsWith(queryLocation)) || ''
    : '';

  const [vehicle, setVehicle] = useState(null);
  const [bookedRanges, setBookedRanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [similar, setSimilar] = useState([]);

  const [booking, setBooking] = useState({
    pickup: initialPickup,
    returnDate: initialReturn,
    pickupLocation: matchedHub,
    dropLocation: matchedHub,
    notes: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successBooking, setSuccessBooking] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setGalleryIndex(0);
    setSuccessBooking(null);

    api
      .get(`/vehicles/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setVehicle(data.vehicle);
        setBookedRanges(data.bookedRanges || []);
        setBooking((current) => ({
          ...current,
          pickupLocation: current.pickupLocation || data.vehicle.location,
          dropLocation: current.dropLocation || data.vehicle.location,
        }));
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (!vehicle) return undefined;
    const controller = new AbortController();
    api
      .get('/vehicles', {
        params: { type: vehicle.type, limit: 4, availability: 'available', sort: 'rating' },
        signal: controller.signal,
      })
      .then(({ data }) => setSimilar(data.vehicles.filter((item) => item._id !== vehicle._id).slice(0, 3)))
      .catch(() => {});

    return () => controller.abort();
  }, [vehicle]);

  if (loading) return <PageLoader label="Loading vehicle details" />;

  if (error || !vehicle) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            icon={AlertCircle}
            title="We couldn't load this vehicle"
            text={error || 'This vehicle may have been removed from the fleet.'}
            actionLabel="Back to all vehicles"
            actionTo="/vehicles"
          />
          <div className="center-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </button>
          </div>
        </div>
      </section>
    );
  }

  const days = Math.max(daysBetween(booking.pickup, booking.returnDate), 0);
  const total = days * vehicle.pricePerDay;
  const conflictRange =
    booking.pickup && booking.returnDate
      ? bookedRanges.find((range) => rangesOverlap(booking.pickup, booking.returnDate, range))
      : null;

  const updateBooking = (field, value) => {
    setBooking((current) => {
      const next = { ...current, [field]: value };
      if (field === 'pickup') {
        if (!next.returnDate || next.returnDate <= value) next.returnDate = addDaysISO(value, 3);
      }
      if (field === 'pickupLocation' && !current.dropLocation) next.dropLocation = value;
      return next;
    });
    setFieldErrors((current) => ({ ...current, [field]: '', dates: '' }));
    setBookingError('');
  };

  const validateBooking = () => {
    const errors = {};
    if (!booking.pickup) errors.pickup = 'Choose a pickup date.';
    if (!booking.returnDate) errors.returnDate = 'Choose a return date.';
    if (booking.pickup && booking.pickup < todayISO()) errors.pickup = 'Pickup cannot be in the past.';
    if (booking.pickup && booking.returnDate && booking.returnDate <= booking.pickup) {
      errors.returnDate = 'Return must be after pickup.';
    }
    if (!booking.pickupLocation) errors.pickupLocation = 'Select a pickup hub.';
    if (!booking.dropLocation) errors.dropLocation = 'Select a drop hub.';
    if (conflictRange) {
      errors.dates = `Already reserved from ${formatDate(conflictRange.pickupDate)} to ${formatDate(conflictRange.returnDate)}. Choose different dates.`;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleReserve = async (event) => {
    event.preventDefault();
    setBookingError('');

    if (!vehicle.available) {
      setBookingError('This vehicle is currently unavailable. Please check back soon.');
      return;
    }
    if (!validateBooking()) return;

    if (!user) {
      const params = new URLSearchParams({
        pickup: booking.pickup,
        return: booking.returnDate,
        pickupLocation: booking.pickupLocation,
        dropLocation: booking.dropLocation,
      });
      const redirect = `/vehicles/${vehicle._id}?${params.toString()}`;
      navigate(`/login?redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        vehicleId: vehicle._id,
        pickupDate: booking.pickup,
        returnDate: booking.returnDate,
        pickupLocation: booking.pickupLocation,
        dropLocation: booking.dropLocation,
        notes: booking.notes,
      });
      setSuccessBooking(data.booking);
      setBookedRanges((current) => [
        ...current,
        { pickupDate: data.booking.pickupDate, returnDate: data.booking.returnDate },
      ]);
      success(data.message || 'Booking confirmed.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message = getErrorMessage(err);
      setBookingError(message);
      toastError(message);
      if (err.response?.status === 409) {
        api.get(`/vehicles/${id}`).then(({ data }) => setBookedRanges(data.bookedRanges || []));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const images = vehicle.images?.length ? vehicle.images : ['/images/placeholder.svg'];
  const activeImage = images[galleryIndex] || images[0];

  return (
    <div className="detail-page">
      <section className="detail-topbar">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to={`/vehicles?type=${vehicle.type}`}>{TYPE_LABELS[vehicle.type]}s</Link>
            <span>/</span>
            <span>{vehicle.name}</span>
          </nav>
        </div>
      </section>

      <div className="container detail-layout">
        <div className="detail-main">
          <div className="gallery">
            <div className="gallery-main">
              <img src={activeImage} alt={`${vehicle.name} — photo ${galleryIndex + 1}`} onError={handleImageError} />
              <div className="gallery-badges">
                <span className="badge badge-type">{TYPE_LABELS[vehicle.type]}</span>
                {vehicle.featured ? <span className="badge badge-featured">Featured</span> : null}
              </div>
              <span className={`badge gallery-availability ${vehicle.available ? 'available' : 'unavailable'}`}>
                <span className="dot" />
                {vehicle.available ? 'Available to book' : 'Currently unavailable'}
              </span>
            </div>
            {images.length > 1 ? (
              <div className="gallery-thumbs">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={`${image}-${index}`}
                    className={`gallery-thumb ${index === galleryIndex ? 'active' : ''}`}
                    onClick={() => setGalleryIndex(index)}
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={index === galleryIndex}
                  >
                    <img src={image} alt="" onError={handleImageError} />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="detail-heading">
            <div className="detail-heading-top">
              <span className="detail-rating">
                <Star size={15} fill="currentColor" /> {Number(vehicle.rating).toFixed(1)}
                <span>({vehicle.reviewCount} reviews)</span>
              </span>
              <span className="detail-location">
                <MapPin size={15} /> {vehicle.location}
              </span>
            </div>
            <h1>{vehicle.name}</h1>
            <p className="detail-subtitle">
              {vehicle.brand} · {vehicle.year} model · {vehicle.registrationNumber}
            </p>
            <div className="detail-heading-actions">
              <span className="detail-highlight">
                <ShieldCheck size={16} /> Free cancellation up to 24h
              </span>
              <a href="#book" className="btn btn-primary btn-sm book-jump">
                Check availability <ArrowRight size={16} />
              </a>
            </div>
          </div>

          <div className="spec-strip">
            <div>
              <span className="spec-icon">
                <Users size={19} />
              </span>
              <div>
                <small>Capacity</small>
                <strong>
                  {vehicle.seats} {vehicle.type === 'car' ? 'seats' : 'riders'}
                </strong>
              </div>
            </div>
            <div>
              <span className="spec-icon">
                <Cog size={19} />
              </span>
              <div>
                <small>Transmission</small>
                <strong>{vehicle.transmission}</strong>
              </div>
            </div>
            <div>
              <span className="spec-icon">
                <Fuel size={19} />
              </span>
              <div>
                <small>Fuel</small>
                <strong>{vehicle.fuelType}</strong>
              </div>
            </div>
            <div>
              <span className="spec-icon">
                <Briefcase size={19} />
              </span>
              <div>
                <small>Luggage</small>
                <strong>{vehicle.luggage}</strong>
              </div>
            </div>
          </div>

          <section className="detail-section">
            <h2>About this vehicle</h2>
            <p className="detail-description">{vehicle.description}</p>
            <div className="detail-facts">
              <div>
                <span>Engine</span>
                <strong>{vehicle.engine}</strong>
              </div>
              <div>
                <span>Efficiency</span>
                <strong>{vehicle.mileage}</strong>
              </div>
              <div>
                <span>Model year</span>
                <strong>{vehicle.year}</strong>
              </div>
            </div>
          </section>

          <section className="detail-section">
            <h2>What&apos;s included</h2>
            <div className="feature-grid">
              {vehicle.features.map((feature) => (
                <span key={feature} className="feature-item">
                  <Check size={16} /> {feature}
                </span>
              ))}
            </div>
          </section>

          <section className="detail-section">
            <h2>Pickup & rental policy</h2>
            <div className="policy-grid">
              <div className="policy-card">
                <span className="policy-icon">
                  <MapPin size={19} />
                </span>
                <div>
                  <strong>Pickup hub</strong>
                  <p>{vehicle.location}</p>
                  <span className="policy-muted">
                    <Clock3 size={14} /> Open daily, 7:00 AM – 10:00 PM
                  </span>
                </div>
              </div>
              <div className="policy-card">
                <span className="policy-icon">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <strong>Cancellation</strong>
                  <p>Free cancellation up to 24 hours before pickup.</p>
                  <span className="policy-muted">Full refund to the original payment method.</span>
                </div>
              </div>
              <div className="policy-card">
                <span className="policy-icon">
                  <Info size={19} />
                </span>
                <div>
                  <strong>At pickup</strong>
                  <p>Carry a valid driving licence and a government photo ID.</p>
                  <span className="policy-muted">Fuel level is recorded before handover.</span>
                </div>
              </div>
              <div className="policy-card">
                <span className="policy-icon">
                  <CalendarDays size={19} />
                </span>
                <div>
                  <strong>Dates & timing</strong>
                  <p>Pickup and return are counted in 24-hour rental days.</p>
                  <span className="policy-muted">Late returns may attract an extra day charge.</span>
                </div>
              </div>
            </div>
          </section>

          <div className="detail-help">
            <span className="detail-help-icon">
              <Phone size={18} />
            </span>
            <div>
              <strong>Questions about this vehicle?</strong>
              <p>Our Bengaluru team is on call every day, 7 AM to 10 PM.</p>
            </div>
            <a href="tel:+919845012001" className="btn btn-outline btn-sm">
              Call the team
            </a>
          </div>
        </div>

        <aside className="booking-aside" id="book">
          <div className="booking-card">
            {successBooking ? (
              <div className="booking-success">
                <span className="success-icon">
                  <CheckCircle2 size={30} />
                </span>
                <h2>Booking confirmed</h2>
                <p>Your {vehicle.name} is reserved. Show this reference at pickup.</p>
                <div className="success-ref">
                  <span>Booking reference</span>
                  <strong>{successBooking.bookingRef}</strong>
                </div>
                <div className="success-details">
                  <div>
                    <span>Pickup</span>
                    <strong>{formatDate(successBooking.pickupDate)}</strong>
                  </div>
                  <div>
                    <span>Return</span>
                    <strong>{formatDate(successBooking.returnDate)}</strong>
                  </div>
                  <div>
                    <span>Total</span>
                    <strong>{formatINR(successBooking.totalAmount)}</strong>
                  </div>
                </div>
                <Link to="/bookings" className="btn btn-primary btn-block">
                  View my bookings
                </Link>
                <button
                  type="button"
                  className="btn btn-outline btn-block"
                  onClick={() => {
                    setSuccessBooking(null);
                    setBooking((current) => ({ ...current, notes: '' }));
                  }}
                >
                  Book another trip
                </button>
              </div>
            ) : (
              <form onSubmit={handleReserve} noValidate>
                <div className="booking-price">
                  <div>
                    <strong>{formatINR(vehicle.pricePerDay)}</strong>
                    <span>/ day</span>
                  </div>
                  <span className="rating">
                    <Star size={14} fill="currentColor" /> {Number(vehicle.rating).toFixed(1)}
                  </span>
                </div>

                {!vehicle.available ? (
                  <div className="notice notice-warning">
                    <AlertCircle size={17} />
                    <p>This vehicle is under maintenance and cannot be booked right now.</p>
                  </div>
                ) : null}

                <div className="booking-field">
                  <label htmlFor="detail-pickup">Pickup date</label>
                  <input
                    id="detail-pickup"
                    type="date"
                    min={todayISO()}
                    value={booking.pickup}
                    onChange={(event) => updateBooking('pickup', event.target.value)}
                  />
                  {fieldErrors.pickup ? <small className="field-error">{fieldErrors.pickup}</small> : null}
                </div>

                <div className="booking-field">
                  <label htmlFor="detail-return">Return date</label>
                  <input
                    id="detail-return"
                    type="date"
                    min={addDaysISO(booking.pickup, 1)}
                    value={booking.returnDate}
                    onChange={(event) => updateBooking('returnDate', event.target.value)}
                  />
                  {fieldErrors.returnDate ? <small className="field-error">{fieldErrors.returnDate}</small> : null}
                </div>

                <div className="booking-row">
                  <div className="booking-field">
                    <label htmlFor="detail-pickup-location">Pickup hub</label>
                    <select
                      id="detail-pickup-location"
                      value={booking.pickupLocation}
                      onChange={(event) => updateBooking('pickupLocation', event.target.value)}
                    >
                      <option value="">Select hub</option>
                      {HUB_LOCATIONS.map((hub) => (
                        <option key={hub} value={hub}>
                          {hub}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.pickupLocation ? (
                      <small className="field-error">{fieldErrors.pickupLocation}</small>
                    ) : null}
                  </div>
                  <div className="booking-field">
                    <label htmlFor="detail-drop-location">Drop hub</label>
                    <select
                      id="detail-drop-location"
                      value={booking.dropLocation}
                      onChange={(event) => updateBooking('dropLocation', event.target.value)}
                    >
                      <option value="">Select hub</option>
                      {HUB_LOCATIONS.map((hub) => (
                        <option key={hub} value={hub}>
                          {hub}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.dropLocation ? (
                      <small className="field-error">{fieldErrors.dropLocation}</small>
                    ) : null}
                  </div>
                </div>

                <div className="booking-field">
                  <label htmlFor="detail-notes">Special requests (optional)</label>
                  <textarea
                    id="detail-notes"
                    rows="2"
                    maxLength="400"
                    placeholder="Child seat, helmets, airport pickup..."
                    value={booking.notes}
                    onChange={(event) => updateBooking('notes', event.target.value)}
                  />
                </div>

                {conflictRange ? (
                  <div className="notice notice-warning">
                    <AlertCircle size={17} />
                    <p>
                      Reserved {formatDate(conflictRange.pickupDate)} – {formatDate(conflictRange.returnDate)}. Try
                      different dates.
                    </p>
                  </div>
                ) : null}
                {fieldErrors.dates ? (
                  <p className="field-error field-error-block">{fieldErrors.dates}</p>
                ) : null}
                {bookingError ? (
                  <div className="notice notice-error">
                    <AlertCircle size={17} />
                    <p>{bookingError}</p>
                  </div>
                ) : null}

                {bookedRanges.length ? (
                  <div className="reserved-strip">
                    <span>Already reserved</span>
                    <div>
                      {bookedRanges.slice(0, 2).map((range) => (
                        <em key={`${range.pickupDate}-${range.returnDate}`}>
                          {formatDate(range.pickupDate, { year: undefined })} –{' '}
                          {formatDate(range.returnDate, { year: undefined })}
                        </em>
                      ))}
                      {bookedRanges.length > 2 ? <em>+{bookedRanges.length - 2} more</em> : null}
                    </div>
                  </div>
                ) : null}

                <div className="price-breakdown">
                  <div>
                    <span>
                      {formatINR(vehicle.pricePerDay)} × {days || 0} {days === 1 ? 'day' : 'days'}
                    </span>
                    <strong>{formatINR(total)}</strong>
                  </div>
                  <div className="breakdown-total">
                    <span>Total (taxes included)</span>
                    <strong>{formatINR(total)}</strong>
                  </div>
                  <p>No payment is taken now. Pay at pickup.</p>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block btn-lg"
                  disabled={submitting || !vehicle.available || Boolean(conflictRange) || days < 1}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="spin" /> Confirming...
                    </>
                  ) : !vehicle.available ? (
                    'Currently unavailable'
                  ) : user ? (
                    <>
                      Reserve now <ArrowRight size={17} />
                    </>
                  ) : (
                    'Log in to reserve'
                  )}
                </button>

                <p className="booking-footnote">
                  <ShieldCheck size={14} /> Free cancellation up to 24 hours before pickup
                </p>
              </form>
            )}
          </div>

          <div className="booking-support">
            <div>
              <strong>Need a hand?</strong>
              <span>We usually answer in under a minute.</span>
            </div>
            <a href="tel:+919845012001" aria-label="Call VeloRent support">
              <Phone size={17} />
            </a>
          </div>
        </aside>
      </div>

      {similar.length ? (
        <section className="section similar-section">
          <div className="container">
            <div className="section-heading split">
              <div>
                <span className="eyebrow">You may also like</span>
                <h2>Similar vehicles</h2>
              </div>
              <Link to={`/vehicles?type=${vehicle.type}`} className="text-link">
                Browse all {TYPE_LABELS[vehicle.type].toLowerCase()}s <ChevronRight size={16} />
              </Link>
            </div>
            <div className="vehicle-grid">
              {similar.map((item) => (
                <VehicleCard vehicle={item} key={item._id} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <div className="container detail-back">
        <Link to="/vehicles" className="text-link">
          <ArrowLeft size={16} /> Back to all vehicles
        </Link>
      </div>
    </div>
  );
};

export default VehicleDetails;
