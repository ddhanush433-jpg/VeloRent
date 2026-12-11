import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CarFront,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import { TYPE_LABELS } from '../../data/site';
import { formatINR, handleImageError } from '../../utils/format';
import VehicleFormModal from './VehicleFormModal';

const AdminVehicles = () => {
  const { success, error: toastError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/vehicles', { params: { limit: 24, sort: 'newest' } });
      setVehicles(data.vehicles);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      setEditing(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(
    () =>
      vehicles.filter((vehicle) => {
        const matchesType = type === 'all' || vehicle.type === type;
        const term = query.trim().toLowerCase();
        const matchesQuery =
          !term ||
          [vehicle.name, vehicle.brand, vehicle.registrationNumber, vehicle.location]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(term));
        return matchesType && matchesQuery;
      }),
    [vehicles, query, type]
  );

  const availableCount = vehicles.filter((vehicle) => vehicle.available).length;

  const handleSaved = (message) => {
    success(message || 'Vehicle saved.');
    load();
  };

  const toggleAvailability = async (vehicle) => {
    setTogglingId(vehicle._id);
    try {
      const { data } = await api.put(`/vehicles/${vehicle._id}`, { available: !vehicle.available });
      setVehicles((current) => current.map((item) => (item._id === vehicle._id ? data.vehicle : item)));
      success(`${vehicle.name} is now ${data.vehicle.available ? 'available' : 'unavailable'} for booking.`);
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setTogglingId('');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/vehicles/${deleteTarget._id}`);
      setVehicles((current) => current.filter((vehicle) => vehicle._id !== deleteTarget._id));
      success(data.message || 'Vehicle deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toastError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="admin-date">Fleet catalogue</span>
          <h1>Vehicles</h1>
          <p>Add, update and manage every vehicle available for rent.</p>
        </div>
        <div className="admin-page-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={16} /> Add vehicle
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="admin-summary-row">
        <span>
          <CarFront size={16} /> {vehicles.length} vehicles
        </span>
        <span>
          <span className="legend-dot available" /> {availableCount} available
        </span>
        <span>
          <span className="legend-dot unavailable" /> {vehicles.length - availableCount} offline
        </span>
      </div>

      <section className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search vehicles"
              placeholder="Search name, brand or registration..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select className="field-select compact" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="all">All types</option>
            <option value="car">Cars</option>
            <option value="bike">Bikes</option>
            <option value="scooter">Scooters</option>
          </select>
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
            <p>Loading the fleet...</p>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CarFront}
            title="No vehicles found"
            text="Try another search or add a new vehicle to the fleet."
            actionLabel="Add vehicle"
            onAction={() => { setEditing(null); setFormOpen(true); }}
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table vehicle-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Type</th>
                  <th>Price / day</th>
                  <th>Hub</th>
                  <th>Availability</th>
                  <th>Featured</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((vehicle) => (
                  <tr key={vehicle._id}>
                    <td>
                      <div className="table-vehicle">
                        <img src={vehicle.images?.[0]} alt={vehicle.name} onError={handleImageError} />
                        <div>
                          <strong>{vehicle.name}</strong>
                          <span className="cell-sub">
                            {vehicle.brand} · {vehicle.year} · {vehicle.registrationNumber}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`type-chip type-${vehicle.type}`}>{TYPE_LABELS[vehicle.type]}</span>
                    </td>
                    <td>
                      <strong>{formatINR(vehicle.pricePerDay)}</strong>
                    </td>
                    <td>{vehicle.location}</td>
                    <td>
                      <button
                        type="button"
                        className={`availability-toggle ${vehicle.available ? 'on' : 'off'}`}
                        onClick={() => toggleAvailability(vehicle)}
                        disabled={togglingId === vehicle._id}
                      >
                        {vehicle.available ? <Eye size={14} /> : <EyeOff size={14} />}
                        {togglingId === vehicle._id ? 'Saving...' : vehicle.available ? 'Available' : 'Offline'}
                      </button>
                    </td>
                    <td>{vehicle.featured ? <span className="badge badge-featured">Featured</span> : <span className="cell-muted">—</span>}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="table-action" onClick={() => { setEditing(vehicle); setFormOpen(true); }} aria-label={`Edit ${vehicle.name}`}>
                          <Pencil size={16} />
                        </button>
                        <button type="button" className="table-action danger" onClick={() => setDeleteTarget(vehicle)} aria-label={`Delete ${vehicle.name}`}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <VehicleFormModal open={formOpen} onClose={() => setFormOpen(false)} vehicle={editing} onSaved={handleSaved} />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        title="Delete this vehicle?"
        subtitle={deleteTarget ? `${deleteTarget.name} · ${deleteTarget.registrationNumber}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Keep vehicle
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 size={17} className="spin" /> Deleting...
                </>
              ) : (
                'Delete permanently'
              )}
            </button>
          </>
        }
      >
        <div className="notice notice-warning">
          <AlertCircle size={17} />
          <p>
            This removes the listing from the catalogue. Vehicles with active or upcoming bookings
            are protected and cannot be deleted until those trips are cancelled.
          </p>
        </div>
        {deleteTarget ? (
          <div className="delete-vehicle-preview">
            <img src={deleteTarget.images?.[0]} alt={deleteTarget.name} onError={handleImageError} />
            <div>
              <strong>{deleteTarget.name}</strong>
              <span>
                {deleteTarget.brand} · {formatINR(deleteTarget.pricePerDay)} per day
              </span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default AdminVehicles;
