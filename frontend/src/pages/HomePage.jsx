import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bike, Car, Search, ShieldCheck, Zap } from 'lucide-react';
import { api } from '../api/client';
import VehicleCard from '../components/VehicleCard';
import { addDaysDateInput, getTodayDateInput } from '../utils/dateUtils';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();
  const today = getTodayDateInput();

  const [featured, setFeatured] = useState([]);
  const [allVehicles, setAllVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [pickupDate, setPickupDate] = useState(today);
  const [returnDate, setReturnDate] = useState(addDaysDateInput(today, 2));

  useEffect(() => {
    const loadFleet = async () => {
      try {
        setLoading(true);
        const data = await api.getVehicles();
        setAllVehicles(data.vehicles || []);
        const featuredList = (data.vehicles || []).filter((v) => v.isFeatured);
        setFeatured(featuredList.slice(0, 6));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadFleet();
  }, []);

  const handlePickupChange = (val) => {
    setPickupDate(val);
    if (returnDate <= val) {
      setReturnDate(addDaysDateInput(val, 1));
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (searchTerm.trim()) params.set('search', searchTerm.trim());
    if (pickupDate) params.set('pickupDate', pickupDate);
    if (returnDate) params.set('returnDate', returnDate);
    navigate(`/vehicles?${params.toString()}`);
  };

  const getCategoryStats = (cat) => {
    const items = allVehicles.filter((v) => v.category === cat);
    const minPrice = items.length ? Math.min(...items.map((v) => v.pricePerDay)) : null;
    return { count: items.length, minPrice };
  };

  const carStats = getCategoryStats('car');
  const bikeStats = getCategoryStats('bike');
  const scooterStats = getCategoryStats('scooter');

  return (
    <div className="fade-in">
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <ShieldCheck size={15} />
              Campus &amp; City Verified Fleet
            </span>
            <h1 className="hero-title">Drive smart. Rent cars, bikes &amp; scooters in minutes.</h1>
            <p className="hero-subtitle">
              MetroDrive connects college students and city commuters with inspected, ready-to-ride
              vehicles across Bengaluru. Transparent daily pricing with real-time date protection.
            </p>
            <div className="hero-cta-row">
              <Link to="/vehicles" className="btn btn-primary btn-lg">
                Browse Fleet
                <ArrowRight size={17} />
              </Link>
              <Link to="/register" className="btn btn-outline btn-lg">
                Student Registration
              </Link>
            </div>

            <div className="hero-metrics">
              <div className="hero-metric-item">
                <span className="hero-metric-value tabular-nums">{allVehicles.length || 10}+</span>
                <span className="hero-metric-label">Active Vehicles</span>
              </div>
              <div className="hero-metric-item">
                <span className="hero-metric-value">4 Hubs</span>
                <span className="hero-metric-label">Campus &amp; City Pickup</span>
              </div>
              <div className="hero-metric-item">
                <span className="hero-metric-value tabular-nums">₹450/day</span>
                <span className="hero-metric-label">Starting Daily Rate</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <img src="/images/vehicles/hero-showcase.jpg" alt="MetroDrive executive fleet sedan" />
            <div className="hero-visual-caption">
              <span>Honda Civic Touring &middot; Instant Confirmation</span>
              <strong className="tabular-nums">From ₹2,400 / day</strong>
            </div>
          </div>
        </div>
      </section>

      <div className="container search-dock-wrapper">
        <form className="search-dock" onSubmit={handleSearchSubmit}>
          <div className="form-group">
            <label htmlFor="home-cat" className="form-label">
              Vehicle Type
            </label>
            <select
              id="home-cat"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="car">Cars &amp; SUVs</option>
              <option value="bike">Motorcycles</option>
              <option value="scooter">Scooters &amp; EVs</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="home-search" className="form-label">
              Model or Pickup Hub
            </label>
            <input
              id="home-search"
              type="text"
              className="form-input"
              placeholder="e.g. Civic, Indiranagar, EV..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="home-pickup" className="form-label">
              Pickup Date
            </label>
            <input
              id="home-pickup"
              type="date"
              className="form-input"
              min={today}
              value={pickupDate}
              onChange={(e) => handlePickupChange(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="home-return" className="form-label">
              Return Date
            </label>
            <input
              id="home-return"
              type="date"
              className="form-input"
              min={addDaysDateInput(pickupDate, 1)}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg search-dock-btn">
            <Search size={17} />
            Check Availability
          </button>
        </form>
      </div>

      <section className="home-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Choose your ride category</h2>
              <p className="section-subtitle">
                From daily campus scooters to weekend highway SUVs, every vehicle is serviced and insured.
              </p>
            </div>
          </div>

          <div className="category-grid">
            <Link to="/vehicles?category=car" className="category-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span className="category-icon-box">
                  <Car size={22} />
                </span>
                <div className="category-info">
                  <h3>Cars &amp; SUVs</h3>
                  <p className="tabular-nums">
                    {carStats.count} models &middot; From ₹{carStats.minPrice || 1650}/day
                  </p>
                </div>
              </div>
              <ArrowRight size={18} color="var(--text-muted)" />
            </Link>

            <Link to="/vehicles?category=bike" className="category-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span className="category-icon-box">
                  <Bike size={22} />
                </span>
                <div className="category-info">
                  <h3>Motorcycles</h3>
                  <p className="tabular-nums">
                    {bikeStats.count} models &middot; From ₹{bikeStats.minPrice || 850}/day
                  </p>
                </div>
              </div>
              <ArrowRight size={18} color="var(--text-muted)" />
            </Link>

            <Link to="/vehicles?category=scooter" className="category-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span className="category-icon-box">
                  <Zap size={22} />
                </span>
                <div className="category-info">
                  <h3>Scooters &amp; EVs</h3>
                  <p className="tabular-nums">
                    {scooterStats.count} models &middot; From ₹{scooterStats.minPrice || 450}/day
                  </p>
                </div>
              </div>
              <ArrowRight size={18} color="var(--text-muted)" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Featured vehicles</h2>
              <p className="section-subtitle">
                Top-rated vehicles ready for immediate booking across our pickup hubs.
              </p>
            </div>
            <Link to="/vehicles" className="btn btn-outline btn-sm">
              View All Vehicles
              <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="loading-center">
              <div className="spinner spinner-lg" />
              <p>Loading featured fleet...</p>
            </div>
          ) : error ? (
            <div className="alert alert-error">{error}</div>
          ) : (
            <div className="vehicles-grid">
              {featured.map((vehicle) => (
                <VehicleCard key={vehicle._id} vehicle={vehicle} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">How MetroDrive works</h2>
              <p className="section-subtitle">
                Three straightforward steps from browsing to key handoff.
              </p>
            </div>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <span className="step-number">01</span>
              <h3>Search &amp; check live dates</h3>
              <p>
                Filter by car, bike, or scooter and enter your pickup and return dates. Our system
                automatically hides already-reserved vehicles.
              </p>
            </div>
            <div className="step-card">
              <span className="step-number">02</span>
              <h3>Review transparent pricing</h3>
              <p>
                Inspect full engine specs, mileage, and hub location. Daily rates multiply cleanly by
                your exact trip duration with zero hidden fees.
              </p>
            </div>
            <div className="step-card">
              <span className="step-number">03</span>
              <h3>Confirm &amp; manage trips</h3>
              <p>
                Lock your reservation using your student or personal account and track current, upcoming,
                and completed trips inside My Bookings.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
