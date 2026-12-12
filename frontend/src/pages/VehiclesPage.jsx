import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { api } from '../api/client';
import VehicleCard from '../components/VehicleCard';
import { addDaysDateInput, getTodayDateInput } from '../utils/dateUtils';
import './VehiclesPage.css';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Vehicles' },
  { value: 'car', label: 'Cars & SUVs' },
  { value: 'bike', label: 'Motorcycles' },
  { value: 'scooter', label: 'Scooters & EVs' },
];

export default function VehiclesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayDateInput();

  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [transmission, setTransmission] = useState(searchParams.get('transmission') || 'all');
  const [fuelType, setFuelType] = useState(searchParams.get('fuelType') || 'all');
  const [pickupDate, setPickupDate] = useState(searchParams.get('pickupDate') || '');
  const [returnDate, setReturnDate] = useState(searchParams.get('returnDate') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const urlCat = searchParams.get('category') || 'all';
    setCategory(urlCat);
  }, [searchParams]);

  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        setLoading(true);
        setError('');
        const params = {
          category,
          search,
          transmission,
          fuelType,
          sort: sort === 'featured' ? '' : sort,
        };

        if (pickupDate && returnDate && returnDate > pickupDate) {
          params.pickupDate = pickupDate;
          params.returnDate = returnDate;
        }

        const data = await api.getVehicles(params);
        setVehicles(data.vehicles || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchVehicles, 150);
    return () => clearTimeout(timer);
  }, [category, search, transmission, fuelType, pickupDate, returnDate, sort]);

  const handleCategoryChange = (val) => {
    setCategory(val);
    const next = new URLSearchParams(searchParams);
    if (val === 'all') next.delete('category');
    else next.set('category', val);
    setSearchParams(next, { replace: true });
  };

  const handlePickupChange = (val) => {
    setPickupDate(val);
    if (val && (!returnDate || returnDate <= val)) {
      setReturnDate(addDaysDateInput(val, 1));
    }
  };

  const resetFilters = () => {
    setCategory('all');
    setSearch('');
    setTransmission('all');
    setFuelType('all');
    setPickupDate('');
    setReturnDate('');
    setSort('featured');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    category !== 'all' ||
    search.trim() !== '' ||
    transmission !== 'all' ||
    fuelType !== 'all' ||
    pickupDate !== '' ||
    sort !== 'featured';

  return (
    <div className="container vehicles-page fade-in">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Explore our fleet</h1>
          <p className="page-subtitle">
            {pickupDate && returnDate
              ? `Showing vehicles available from ${pickupDate} to ${returnDate}`
              : 'Browse all cars, motorcycles, and scooters available across our hubs.'}
          </p>
        </div>
        <div className="badge badge-neutral tabular-nums">
          <SlidersHorizontal size={13} />
          {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'} found
        </div>
      </div>

      <div className="category-tabs" role="tablist" aria-label="Vehicle category filter">
        {CATEGORY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`tab-pill ${category === opt.value ? 'active' : ''}`}
            onClick={() => handleCategoryChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="filters-panel">
        <div className="form-group">
          <label htmlFor="flt-search" className="form-label">
            Search
          </label>
          <input
            id="flt-search"
            type="text"
            className="form-input"
            placeholder="Name, brand, or hub..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="flt-pickup" className="form-label">
            Pickup Date
          </label>
          <input
            id="flt-pickup"
            type="date"
            className="form-input"
            min={today}
            value={pickupDate}
            onChange={(e) => handlePickupChange(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="flt-return" className="form-label">
            Return Date
          </label>
          <input
            id="flt-return"
            type="date"
            className="form-input"
            min={pickupDate ? addDaysDateInput(pickupDate, 1) : addDaysDateInput(today, 1)}
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="flt-trans" className="form-label">
            Transmission
          </label>
          <select
            id="flt-trans"
            className="form-select"
            value={transmission}
            onChange={(e) => setTransmission(e.target.value)}
          >
            <option value="all">All</option>
            <option value="Automatic">Automatic</option>
            <option value="Manual">Manual</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="flt-fuel" className="form-label">
            Fuel Type
          </label>
          <select
            id="flt-fuel"
            className="form-select"
            value={fuelType}
            onChange={(e) => setFuelType(e.target.value)}
          >
            <option value="all">All</option>
            <option value="Petrol">Petrol</option>
            <option value="Diesel">Diesel</option>
            <option value="Electric">Electric</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="flt-sort" className="form-label">
            Sort By
          </label>
          <select
            id="flt-sort"
            className="form-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="featured">Recommended</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Year</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={resetFilters}
          disabled={!hasActiveFilters}
          title="Clear all filters"
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      {loading ? (
        <div className="loading-center">
          <div className="spinner spinner-lg" />
          <p>Searching fleet availability...</p>
        </div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : vehicles.length === 0 ? (
        <div className="empty-state-box">
          <h3>No matching vehicles found</h3>
          <p>
            Try adjusting your date range, category, or search keywords to view more options.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetFilters}>
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="vehicles-grid">
          {vehicles.map((vehicle) => (
            <VehicleCard key={vehicle._id} vehicle={vehicle} />
          ))}
        </div>
      )}
    </div>
  );
}
