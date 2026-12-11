import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import EmptyState from '../components/EmptyState';
import VehicleCard from '../components/VehicleCard';
import { LOCATION_OPTIONS, SORT_OPTIONS, VEHICLE_TYPES } from '../data/site';
import { formatDate } from '../utils/format';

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

const Vehicles = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const type = searchParams.get('type') || 'all';
  const location = searchParams.get('location') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const availability = searchParams.get('availability') || 'all';
  const sort = searchParams.get('sort') || 'recommended';
  const page = Number(searchParams.get('page')) || 1;
  const pickup = searchParams.get('pickup') || '';
  const returnDate = searchParams.get('return') || '';

  const paramsString = searchParams.toString();

  useEffect(() => {
    const controller = new AbortController();
    const payload = {
      page,
      limit: 9,
      sort,
      type,
      availability,
      ...(q ? { q } : {}),
      ...(location ? { location } : {}),
      ...(minPrice ? { minPrice } : {}),
      ...(maxPrice ? { maxPrice } : {}),
    };

    setLoading(true);
    setError('');

    const timer = window.setTimeout(() => {
      api
        .get('/vehicles', { params: payload, signal: controller.signal })
        .then(({ data }) => {
          setVehicles(data.vehicles);
          setPagination(data.pagination);
        })
        .catch((err) => {
          if (err.code === 'ERR_CANCELED') return;
          setError(getErrorMessage(err));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [paramsString, page, sort, type, availability, q, location, minPrice, maxPrice]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null || value === undefined || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (pickup) next.set('pickup', pickup);
    if (returnDate) next.set('return', returnDate);
    setSearchParams(next, { replace: true });
  };

  const activeFilters = [q, type !== 'all', location, minPrice, maxPrice, availability !== 'all', sort !== 'recommended'].filter(Boolean).length;

  const detailParams = new URLSearchParams();
  if (pickup) detailParams.set('pickup', pickup);
  if (returnDate) detailParams.set('return', returnDate);
  if (location) detailParams.set('location', location);
  const detailQuery = detailParams.toString() ? `?${detailParams.toString()}` : '';

  return (
    <div className="listing-page">
      <section className="page-head">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Vehicles</span>
          </nav>
          <div className="page-head-row">
            <div>
              <h1>Explore the fleet</h1>
              <p>Cars, bikes and scooters, maintained and ready across Bengaluru.</p>
            </div>
            <div className="page-head-count">
              <strong>{pagination.total}</strong>
              <span>vehicles available to browse</span>
            </div>
          </div>

          {pickup && returnDate ? (
            <div className="trip-summary">
              <span>
                <CalendarDays size={16} /> Your trip: {formatDate(pickup)} – {formatDate(returnDate)}
              </span>
              {location ? (
                <span>
                  <MapPin size={16} /> {location}
                </span>
              ) : null}
              <Link to="/">Change dates</Link>
            </div>
          ) : null}
        </div>
      </section>

      <div className="container listing-layout">
        <aside className={`filters ${filtersOpen ? 'open' : ''}`} aria-label="Vehicle filters">
          <div className="filters-head">
            <h2>
              <SlidersHorizontal size={18} /> Filters
            </h2>
            <button type="button" className="filters-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
              <X size={18} />
            </button>
          </div>

          <div className="filter-block">
            <label className="filter-label" htmlFor="filter-search">
              Search
            </label>
            <div className="filter-search">
              <Search size={16} />
              <input
                id="filter-search"
                type="search"
                placeholder="Swift, Royal Enfield..."
                value={q}
                onChange={(event) => setParam('q', event.target.value)}
              />
            </div>
          </div>

          <div className="filter-block">
            <span className="filter-label">Vehicle type</span>
            <div className="chip-options">
              {VEHICLE_TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`chip-option ${type === option.value ? 'active' : ''}`}
                  onClick={() => setParam('type', option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-block">
            <label className="filter-label" htmlFor="filter-location">
              Pickup hub
            </label>
            <select
              id="filter-location"
              className="field-select"
              value={location}
              onChange={(event) => setParam('location', event.target.value)}
            >
              {LOCATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-block">
            <span className="filter-label">Price per day</span>
            <div className="price-range">
              <div>
                <label htmlFor="min-price">Min ₹</label>
                <input
                  id="min-price"
                  type="number"
                  min="0"
                  step="100"
                  placeholder="0"
                  value={minPrice}
                  onChange={(event) => setParam('minPrice', event.target.value)}
                />
              </div>
              <span>to</span>
              <div>
                <label htmlFor="max-price">Max ₹</label>
                <input
                  id="max-price"
                  type="number"
                  min="0"
                  step="100"
                  placeholder="5000"
                  value={maxPrice}
                  onChange={(event) => setParam('maxPrice', event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="filter-block">
            <label className="toggle-row">
              <span>
                <span className="filter-label">Available only</span>
                <small>Hide vehicles under maintenance</small>
              </span>
              <input
                type="checkbox"
                checked={availability === 'available'}
                onChange={(event) => setParam('availability', event.target.checked ? 'available' : 'all')}
              />
              <span className="toggle-switch" aria-hidden="true" />
            </label>
          </div>

          <div className="filters-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={clearFilters}>
              Clear all
            </button>
            <button type="button" className="btn btn-primary btn-sm mobile-apply" onClick={() => setFiltersOpen(false)}>
              Show {pagination.total} vehicles
            </button>
          </div>
        </aside>

        {filtersOpen ? <div className="filters-scrim" onClick={() => setFiltersOpen(false)} aria-hidden="true" /> : null}

        <section className="listing-main">
          <div className="listing-toolbar">
            <div className="toolbar-left">
              <button type="button" className="btn btn-outline btn-sm filter-toggle" onClick={() => setFiltersOpen(true)}>
                <Filter size={16} /> Filters
                {activeFilters ? <span className="filter-count">{activeFilters}</span> : null}
              </button>
              <p>
                {loading ? 'Searching the fleet...' : `${pagination.total} vehicles found`}
                {q ? ` for “${q}”` : ''}
              </p>
            </div>
            <div className="toolbar-right">
              <label htmlFor="sort-select">Sort by</label>
              <select
                id="sort-select"
                className="field-select compact"
                value={sort}
                onChange={(event) => setParam('sort', event.target.value)}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error ? (
            <div className="inline-error-panel">
              <p>{error}</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearchParams(new URLSearchParams(searchParams), { replace: true })}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="vehicle-grid listing-grid">
              {Array.from({ length: 6 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : vehicles.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No vehicles match those filters"
              text="Try widening your price range, choosing another hub or clearing the search."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          ) : (
            <div className="vehicle-grid listing-grid">
              {vehicles.map((vehicle) => (
                <VehicleCard vehicle={vehicle} key={vehicle._id} detailQuery={detailQuery} />
              ))}
            </div>
          )}

          {pagination.pages > 1 ? (
            <nav className="pagination" aria-label="Pagination">
              <button
                type="button"
                className="page-btn"
                disabled={page <= 1}
                onClick={() => setParam('page', String(page - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>
              {Array.from({ length: pagination.pages }).map((_, index) => {
                const number = index + 1;
                return (
                  <button
                    type="button"
                    key={number}
                    className={`page-btn ${number === page ? 'active' : ''}`}
                    onClick={() => setParam('page', String(number))}
                  >
                    {number}
                  </button>
                );
              })}
              <button
                type="button"
                className="page-btn"
                disabled={page >= pagination.pages}
                onClick={() => setParam('page', String(page + 1))}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
};

export default Vehicles;
