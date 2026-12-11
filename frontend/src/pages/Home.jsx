import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  Headphones,
  KeyRound,
  MapPin,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import VehicleCard from '../components/VehicleCard';
import { useAuth } from '../context/AuthContext';
import { CATEGORY_CARDS, LOCATION_OPTIONS, VEHICLE_TYPES } from '../data/site';
import { addDaysISO, todayISO } from '../utils/format';

const SkeletonCard = () => (
  <div className="vehicle-card skeleton-card" aria-hidden="true">
    <div className="skeleton skeleton-media" />
    <div className="vehicle-card-body">
      <div className="skeleton skeleton-line w-70" />
      <div className="skeleton skeleton-line w-40" />
      <div className="skeleton skeleton-line w-90" />
      <div className="skeleton skeleton-line w-50" />
    </div>
  </div>
);

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [counts, setCounts] = useState({ car: 0, bike: 0, scooter: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState({
    location: '',
    type: 'all',
    pickup: addDaysISO(todayISO(), 1),
    returnDate: addDaysISO(todayISO(), 4),
  });
  const [searchError, setSearchError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [featuredRes, allRes] = await Promise.all([
        api.get('/vehicles/featured?limit=6'),
        api.get('/vehicles?limit=24'),
      ]);
      setFeatured(featuredRes.data.vehicles);
      const nextCounts = { car: 0, bike: 0, scooter: 0 };
      allRes.data.vehicles.forEach((vehicle) => {
        nextCounts[vehicle.type] = (nextCounts[vehicle.type] || 0) + 1;
      });
      setCounts(nextCounts);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome, reloadKey]);

  const update = (field, value) => {
    setSearch((current) => {
      const next = { ...current, [field]: value };
      if (field === 'pickup' && next.returnDate <= value) {
        next.returnDate = addDaysISO(value, 3);
      }
      return next;
    });
    setSearchError('');
  };

  const handleSearch = (event) => {
    event.preventDefault();
    if (!search.pickup || !search.returnDate) {
      setSearchError('Choose both a pickup and return date.');
      return;
    }
    if (search.returnDate <= search.pickup) {
      setSearchError('The return date must be after the pickup date.');
      return;
    }
    const params = new URLSearchParams();
    if (search.location) params.set('location', search.location);
    if (search.type !== 'all') params.set('type', search.type);
    params.set('pickup', search.pickup);
    params.set('return', search.returnDate);
    navigate(`/vehicles?${params.toString()}`);
  };

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" /> Bengaluru&apos;s self-drive fleet
            </span>
            <h1>
              The right ride for <span>every plan.</span>
            </h1>
            <p className="hero-lead">
              Cars, bikes and scooters from a fleet that is inspected, insured and ready to go.
              Transparent daily rates, flexible dates and pickup across the city.
            </p>
            <div className="hero-points">
              <span>
                <Check size={15} /> No hidden fees
              </span>
              <span>
                <Check size={15} /> Free cancellation
              </span>
              <span>
                <Check size={15} /> 24/7 roadside help
              </span>
            </div>
            <div className="hero-proof">
              <div className="avatar-stack" aria-hidden="true">
                <span>RS</span>
                <span>KN</span>
                <span>AR</span>
                <span>+</span>
              </div>
              <p>
                <strong>4.9 out of 5</strong>
                <span>across 2,400+ verified trips</span>
              </p>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image">
              <img src="/images/hero.jpg" alt="A premium car on an open road" />
              <div className="hero-image-tag">
                <Star size={14} fill="currentColor" /> Top-rated fleet
              </div>
            </div>
            <div className="hero-float-card">
              <span className="hero-float-icon">
                <KeyRound size={20} />
              </span>
              <div>
                <strong>Pickup in 30 minutes</strong>
                <span>7 hubs across Bengaluru</span>
              </div>
              <CheckCircle2 size={20} className="hero-float-check" />
            </div>
          </div>
        </div>

        <div className="container">
          <form className="quick-search" onSubmit={handleSearch}>
            <div className="quick-search-grid">
              <div className="qs-field">
                <label htmlFor="home-location">Pickup location</label>
                <div className="qs-input">
                  <MapPin size={17} />
                  <select
                    id="home-location"
                    value={search.location}
                    onChange={(event) => update('location', event.target.value)}
                  >
                    {LOCATION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="qs-field">
                <label htmlFor="home-pickup">Pickup date</label>
                <div className="qs-input">
                  <CalendarDays size={17} />
                  <input
                    id="home-pickup"
                    type="date"
                    min={todayISO()}
                    value={search.pickup}
                    onChange={(event) => update('pickup', event.target.value)}
                  />
                </div>
              </div>

              <div className="qs-field">
                <label htmlFor="home-return">Return date</label>
                <div className="qs-input">
                  <CalendarDays size={17} />
                  <input
                    id="home-return"
                    type="date"
                    min={addDaysISO(search.pickup, 1)}
                    value={search.returnDate}
                    onChange={(event) => update('returnDate', event.target.value)}
                  />
                </div>
              </div>

              <div className="qs-field">
                <label htmlFor="home-type">Vehicle type</label>
                <div className="qs-input">
                  <CarFront size={17} />
                  <select
                    id="home-type"
                    value={search.type}
                    onChange={(event) => update('type', event.target.value)}
                  >
                    {VEHICLE_TYPES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary quick-search-btn">
                <Search size={18} /> Search
              </button>
            </div>
            {searchError ? <p className="form-inline-error">{searchError}</p> : null}
          </form>
        </div>
      </section>

      <section className="stats-strip">
        <div className="container stats-grid">
          <div className="stat">
            <strong>12k+</strong>
            <span>Trips completed</span>
          </div>
          <div className="stat">
            <strong>4.9/5</strong>
            <span>Average rating</span>
          </div>
          <div className="stat">
            <strong>7</strong>
            <span>City pickup hubs</span>
          </div>
          <div className="stat">
            <strong>24/7</strong>
            <span>Customer support</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading split">
            <div>
              <span className="eyebrow">Browse the fleet</span>
              <h2>One city. Every kind of ride.</h2>
              <p>From airport runs to weekend escapes, pick the vehicle that fits the plan.</p>
            </div>
            <Link to="/vehicles" className="text-link">
              View all vehicles <ArrowRight size={16} />
            </Link>
          </div>

          <div className="category-grid">
            {CATEGORY_CARDS.map((category) => (
              <Link to={`/vehicles?type=${category.type}`} className="category-card" key={category.type}>
                <img src={category.image} alt={`${category.title} available for rent`} loading="lazy" />
                <div className="category-overlay">
                  <div>
                    <span>{counts[category.type] || 0} vehicles</span>
                    <h3>{category.title}</h3>
                    <p>{category.copy}</p>
                  </div>
                  <span className="category-arrow">
                    <ArrowRight size={18} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="section-heading split">
            <div>
              <span className="eyebrow">Most booked this month</span>
              <h2>Featured vehicles</h2>
              <p>Well-kept favourites, ready for your next trip.</p>
            </div>
            <Link to="/vehicles?sort=rating" className="text-link">
              Browse the full fleet <ArrowRight size={16} />
            </Link>
          </div>

          {error ? (
            <div className="inline-error-panel">
              <p>{error}</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </div>
          ) : (
            <div className="vehicle-grid featured-grid">
              {loading
                ? Array.from({ length: 6 }).map((_, index) => <SkeletonCard key={index} />)
                : featured.map((vehicle) => <VehicleCard vehicle={vehicle} key={vehicle._id} />)}
            </div>
          )}
        </div>
      </section>

      <section className="section value-section">
        <div className="container value-grid">
          <div className="value-media">
            <img src="/images/about.jpg" alt="Inside a well-maintained rental car" loading="lazy" />
            <div className="value-float">
              <span className="value-float-icon">
                <ShieldCheck size={22} />
              </span>
              <div>
                <strong>32-point inspection</strong>
                <span>Before every single trip</span>
              </div>
            </div>
          </div>

          <div className="value-copy">
            <span className="eyebrow">Why VeloRent</span>
            <h2>Rental without the runaround.</h2>
            <p>
              No counters, no queues and no surprise charges. Book online, collect from a nearby
              hub and get on with the day.
            </p>
            <ul className="value-list">
              <li>
                <span className="value-list-icon">
                  <Wallet size={19} />
                </span>
                <div>
                  <strong>Straightforward pricing</strong>
                  <p>The daily rate you see is the rate you pay. Taxes included, no hidden fees.</p>
                </div>
              </li>
              <li>
                <span className="value-list-icon">
                  <ShieldCheck size={19} />
                </span>
                <div>
                  <strong>Verified, insured fleet</strong>
                  <p>Every vehicle is registered, comprehensively insured and regularly serviced.</p>
                </div>
              </li>
              <li>
                <span className="value-list-icon">
                  <Headphones size={19} />
                </span>
                <div>
                  <strong>Help, whenever you need it</strong>
                  <p>Real humans on call 24/7, plus roadside assistance across the city.</p>
                </div>
              </li>
            </ul>
            <Link to="/vehicles" className="btn btn-dark">
              Explore the fleet <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-soft" id="how-it-works">
        <div className="container">
          <div className="section-heading centered">
            <span className="eyebrow">How it works</span>
            <h2>On the road in three steps.</h2>
            <p>Book in minutes and collect from the hub closest to you.</p>
          </div>

          <div className="steps-grid">
            <div className="step">
              <span className="step-number">01</span>
              <span className="step-icon">
                <CarFront size={22} />
              </span>
              <h3>Choose your ride</h3>
              <p>Browse cars, bikes and scooters with real specs, photos and daily pricing.</p>
            </div>
            <div className="step">
              <span className="step-number">02</span>
              <span className="step-icon">
                <CalendarDays size={22} />
              </span>
              <h3>Pick dates and book</h3>
              <p>Select your dates, check the total upfront and confirm in a few clicks.</p>
            </div>
            <div className="step">
              <span className="step-number">03</span>
              <span className="step-icon">
                <KeyRound size={22} />
              </span>
              <h3>Collect and drive</h3>
              <p>Show your booking reference at the hub, complete a quick check and go.</p>
            </div>
          </div>

          <p className="steps-note">
            <Sparkles size={16} /> First time renting? Our team walks you through the vehicle at pickup.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="quote-band">
            <Quote size={40} className="quote-mark" />
            <blockquote>
              &ldquo;Booked a Creta for a family trip to Coorg. The car was spotless, pickup took
              five minutes and the final bill matched the price shown online.&rdquo;
            </blockquote>
            <div className="quote-footer">
              <div className="quote-author">
                <span className="avatar">RS</span>
                <div>
                  <strong>Riya Sharma</strong>
                  <span>RV College of Engineering</span>
                </div>
              </div>
              <div className="quote-rating">
                <span>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} size={14} fill="currentColor" />
                  ))}
                </span>
                <p>4.9 average · 2,400+ verified reviews</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="container">
          <div className="cta-band">
            <div className="cta-copy">
              <span className="eyebrow eyebrow-light">Ready when you are</span>
              <h2>Your next trip starts here.</h2>
              <p>Pick a vehicle, choose your dates and hit the road. It really is that simple.</p>
              <div className="cta-actions">
                <Link to="/vehicles" className="btn btn-light">
                  Browse vehicles <ArrowRight size={17} />
                </Link>
                {user ? (
                  <Link to="/bookings" className="btn btn-ghost-light">
                    My bookings
                  </Link>
                ) : (
                  <Link to="/register" className="btn btn-ghost-light">
                    Create free account
                  </Link>
                )}
              </div>
            </div>
            <div className="cta-side" aria-hidden="true">
              <span className="cta-badge">
                <CheckCircle2 size={18} /> Instant confirmation
              </span>
              <span className="cta-badge">
                <CalendarDays size={18} /> Flexible dates
              </span>
              <span className="cta-badge">
                <ShieldCheck size={18} /> Insured vehicles
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="home-small-note">
          <span>
            <ChevronRight size={15} /> Looking for a long-term rental? Call us for weekly and monthly
            plans.
          </span>
          <a href="tel:+919845012001">Talk to the team</a>
        </div>
      </div>
    </div>
  );
};

export default Home;
