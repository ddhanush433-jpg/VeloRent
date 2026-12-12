import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { formatDisplayDate } from '../utils/dateUtils';
import './AdminDashboardPage.css';

const IMAGE_PRESETS = [
  { label: 'Honda Civic Sedan', value: '/images/vehicles/car-civic.jpg' },
  { label: 'Hyundai Creta SUV', value: '/images/vehicles/car-creta.jpg' },
  { label: 'Suzuki Swift Hatchback', value: '/images/vehicles/car-swift.jpg' },
  { label: 'MG ZS Electric SUV', value: '/images/vehicles/car-ev.jpg' },
  { label: 'Royal Enfield Classic 350', value: '/images/vehicles/bike-classic.jpg' },
  { label: 'Yamaha MT-15 Streetfighter', value: '/images/vehicles/bike-duke.jpg' },
  { label: 'Yamaha R15 Sport', value: '/images/vehicles/bike-r15.jpg' },
  { label: 'Honda Activa Scooter', value: '/images/vehicles/scooter-activa.jpg' },
  { label: 'Electric Smart Scooter', value: '/images/vehicles/scooter-ather.jpg' },
  { label: 'Vespa Retro Scooter', value: '/images/vehicles/scooter-vespa.jpg' },
];

const EMPTY_VEHICLE = {
  name: '',
  brand: '',
  modelYear: new Date().getFullYear(),
  category: 'car',
  pricePerDay: 1500,
  image: '/images/vehicles/car-civic.jpg',
  fuelType: 'Petrol',
  transmission: 'Automatic',
  seats: 5,
  engineSpec: '',
  mileage: '',
  location: 'Indiranagar Central Hub',
  registrationNumber: '',
  description: '',
  featuresText: '',
  isAvailable: true,
  isFeatured: false,
};

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('vehicles');
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [vehicleForm, setVehicleForm] = useState(EMPTY_VEHICLE);
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const [vRes, bRes, uRes] = await Promise.all([
        api.getVehicles(),
        api.getAllBookings(),
        api.getAllUsers(),
      ]);
      setVehicles(vRes.vehicles || []);
      setBookings(bRes.bookings || []);
      setUsers(uRes.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const stats = useMemo(() => {
    const activeBookings = bookings.filter((b) => b.status === 'confirmed').length;
    const totalRevenue = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0);
    return {
      totalVehicles: vehicles.length,
      availableVehicles: vehicles.filter((v) => v.isAvailable).length,
      activeBookings,
      totalUsers: users.length,
      totalRevenue,
    };
  }, [vehicles, bookings, users]);

  const openAddModal = () => {
    setEditingVehicleId(null);
    setVehicleForm(EMPTY_VEHICLE);
    setModalError('');
    setModalOpen(true);
  };

  const openEditModal = (v) => {
    setEditingVehicleId(v._id);
    setVehicleForm({
      name: v.name || '',
      brand: v.brand || '',
      modelYear: v.modelYear || 2025,
      category: v.category || 'car',
      pricePerDay: v.pricePerDay || 1000,
      image: v.image || '/images/vehicles/car-civic.jpg',
      fuelType: v.fuelType || 'Petrol',
      transmission: v.transmission || 'Automatic',
      seats: v.seats || 5,
      engineSpec: v.engineSpec || '',
      mileage: v.mileage || '',
      location: v.location || '',
      registrationNumber: v.registrationNumber || '',
      description: v.description || '',
      featuresText: (v.features || []).join(', '),
      isAvailable: Boolean(v.isAvailable),
      isFeatured: Boolean(v.isFeatured),
    });
    setModalError('');
    setModalOpen(true);
  };

  const handleVehicleFormSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setFeedback('');

    const payload = {
      name: vehicleForm.name.trim(),
      brand: vehicleForm.brand.trim(),
      modelYear: Number(vehicleForm.modelYear),
      category: vehicleForm.category,
      pricePerDay: Number(vehicleForm.pricePerDay),
      image: vehicleForm.image.trim(),
      fuelType: vehicleForm.fuelType,
      transmission: vehicleForm.transmission,
      seats: Number(vehicleForm.seats),
      engineSpec: vehicleForm.engineSpec.trim(),
      mileage: vehicleForm.mileage.trim(),
      location: vehicleForm.location.trim(),
      registrationNumber: vehicleForm.registrationNumber.trim().toUpperCase(),
      description: vehicleForm.description.trim(),
      features: vehicleForm.featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isAvailable: vehicleForm.isAvailable,
      isFeatured: vehicleForm.isFeatured,
    };

    try {
      setSavingVehicle(true);
      if (editingVehicleId) {
        const res = await api.updateVehicle(editingVehicleId, payload);
        setVehicles((prev) =>
          prev.map((v) => (v._id === editingVehicleId ? res.vehicle : v))
        );
        setFeedback(`Updated "${res.vehicle.name}".`);
      } else {
        const res = await api.createVehicle(payload);
        setVehicles((prev) => [res.vehicle, ...prev]);
        setFeedback(`Added "${res.vehicle.name}" to fleet.`);
      }
      setModalOpen(false);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleDeleteVehicle = async (vehicle) => {
    if (!window.confirm(`Delete "${vehicle.name}" from the fleet?`)) return;
    setError('');
    setFeedback('');
    try {
      await api.deleteVehicle(vehicle._id);
      setVehicles((prev) => prev.filter((v) => v._id !== vehicle._id));
      setFeedback(`Removed "${vehicle.name}" from fleet.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleAvailability = async (vehicle) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.updateVehicle(vehicle._id, {
        isAvailable: !vehicle.isAvailable,
      });
      setVehicles((prev) =>
        prev.map((v) => (v._id === vehicle._id ? res.vehicle : v))
      );
      setFeedback(
        `"${vehicle.name}" marked as ${res.vehicle.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBookingStatusChange = async (bookingId, status) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.updateBookingStatus(bookingId, status);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? res.booking : b))
      );
      setFeedback(`Booking status updated to ${status}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUserUpdate = async (userId, updates) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.updateUserByAdmin(userId, updates);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, ...res.user } : u))
      );
      setFeedback(`Updated user ${res.user.name}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container admin-page fade-in">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage fleet inventory, review customer reservations, and administer user accounts.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={17} />
          Add Vehicle
        </button>
      </div>

      <div className="kpi-grid">
        <div className="surface-card kpi-card">
          <div className="kpi-label">Total Fleet</div>
          <div className="kpi-value tabular-nums">
            {stats.totalVehicles}{' '}
            <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>
              ({stats.availableVehicles} available)
            </span>
          </div>
        </div>
        <div className="surface-card kpi-card">
          <div className="kpi-label">Active Bookings</div>
          <div className="kpi-value tabular-nums">{stats.activeBookings}</div>
        </div>
        <div className="surface-card kpi-card">
          <div className="kpi-label">Registered Users</div>
          <div className="kpi-value tabular-nums">{stats.totalUsers}</div>
        </div>
        <div className="surface-card kpi-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value tabular-nums">
            ₹{stats.totalRevenue.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success" style={{ marginBottom: '16px' }}>
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: '16px' }}>
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="admin-toolbar">
        <div className="category-tabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`tab-pill ${tab === 'vehicles' ? 'active' : ''}`}
            onClick={() => setTab('vehicles')}
          >
            Vehicles ({vehicles.length})
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'bookings' ? 'active' : ''}`}
            onClick={() => setTab('bookings')}
          >
            Bookings ({bookings.length})
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            Users ({users.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-center">
          <div className="spinner spinner-lg" />
          <p>Loading dashboard data...</p>
        </div>
      ) : tab === 'vehicles' ? (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Category</th>
                <th>Rate / Day</th>
                <th>Hub</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v._id}>
                  <td>
                    <div className="table-vehicle-cell">
                      <img
                        src={v.image}
                        alt={v.name}
                        className="table-vehicle-thumb"
                        onError={(e) => {
                          e.currentTarget.src = '/images/vehicles/car-civic.jpg';
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 700 }}>{v.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {v.brand} &middot; {v.modelYear} &middot; {v.registrationNumber}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{v.category}</td>
                  <td className="tabular-nums" style={{ fontWeight: 600 }}>
                    ₹{Number(v.pricePerDay).toLocaleString('en-IN')}
                  </td>
                  <td>{v.location}</td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${v.isAvailable ? 'badge-success' : 'badge-danger'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleToggleAvailability(v)}
                      title="Click to toggle availability"
                    >
                      {v.isAvailable ? 'Available' : 'Unavailable'}
                    </button>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditModal(v)}
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteVehicle(v)}
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'bookings' ? (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Vehicle</th>
                <th>Dates</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{b.user?.name || 'Deleted User'}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {b.user?.usn} &middot; {b.user?.phone}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.vehicle?.name || 'Removed Vehicle'}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {b.pickupLocation}
                    </div>
                  </td>
                  <td className="tabular-nums">
                    <div>
                      {formatDisplayDate(b.pickupDate)} &rarr; {formatDisplayDate(b.returnDate)}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {b.totalDays} days
                    </div>
                  </td>
                  <td className="tabular-nums" style={{ fontWeight: 700 }}>
                    ₹{Number(b.totalPrice).toLocaleString('en-IN')}
                  </td>
                  <td>
                    <select
                      className="form-select"
                      style={{ minWidth: '130px', padding: '6px 10px', fontSize: '0.84rem' }}
                      value={b.status}
                      onChange={(e) => handleBookingStatusChange(b._id, e.target.value)}
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Student / User</th>
                <th>College &amp; USN</th>
                <th>Phone</th>
                <th>Bookings</th>
                <th>Role</th>
                <th>Account Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{u.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                  </td>
                  <td>
                    <div>{u.collegeName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.usn}</div>
                  </td>
                  <td className="tabular-nums">{u.phone}</td>
                  <td className="tabular-nums">{u.bookingCount || 0}</td>
                  <td>
                    <select
                      className="form-select"
                      style={{ minWidth: '105px', padding: '6px 10px', fontSize: '0.84rem' }}
                      value={u.role}
                      onChange={(e) => handleUserUpdate(u._id, { role: e.target.value })}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleUserUpdate(u._id, { isActive: !u.isActive })}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                {editingVehicleId ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h2>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="alert alert-error" style={{ marginBottom: '14px' }}>
                <AlertCircle size={17} style={{ flexShrink: 0 }} />
                <span>{modalError}</span>
              </div>
            )}

            <form
              onSubmit={handleVehicleFormSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Vehicle Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Honda Civic Touring"
                    value={vehicleForm.name}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Honda"
                    value={vehicleForm.brand}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, brand: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={vehicleForm.category}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, category: e.target.value })}
                  >
                    <option value="car">Car</option>
                    <option value="bike">Bike</option>
                    <option value="scooter">Scooter</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Model Year</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1995"
                    max="2030"
                    value={vehicleForm.modelYear}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, modelYear: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Price Per Day (₹)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="50"
                    value={vehicleForm.pricePerDay}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, pricePerDay: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Registration Number</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="KA01MD9999"
                    value={vehicleForm.registrationNumber}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, registrationNumber: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Fuel Type</label>
                  <select
                    className="form-select"
                    value={vehicleForm.fuelType}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, fuelType: e.target.value })}
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Transmission</label>
                  <select
                    className="form-select"
                    value={vehicleForm.transmission}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, transmission: e.target.value })
                    }
                  >
                    <option value="Automatic">Automatic</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
              </div>

              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Seats</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="12"
                    value={vehicleForm.seats}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, seats: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Hub Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={vehicleForm.location}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, location: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Engine / Battery Spec</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 1.5L Turbo / 349cc"
                    value={vehicleForm.engineSpec}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, engineSpec: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mileage / Range</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 18 km/l or 150 km/charge"
                    value={vehicleForm.mileage}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, mileage: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="vehicle-form-grid">
                <div className="form-group">
                  <label className="form-label">Select Fleet Photo Preset</label>
                  <select
                    className="form-select"
                    value={
                      IMAGE_PRESETS.some((p) => p.value === vehicleForm.image)
                        ? vehicleForm.image
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) setVehicleForm({ ...vehicleForm, image: e.target.value });
                    }}
                  >
                    <option value="">Custom Image URL</option>
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Image URL / Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={vehicleForm.image}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, image: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={vehicleForm.description}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, description: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Features (comma-separated)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="ABS, Rearview Camera, Helmet Included"
                  value={vehicleForm.featuresText}
                  onChange={(e) =>
                    setVehicleForm({ ...vehicleForm, featuresText: e.target.value })
                  }
                />
              </div>

              <div className="checkbox-row">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={vehicleForm.isAvailable}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, isAvailable: e.target.checked })
                    }
                  />
                  Available for booking
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={vehicleForm.isFeatured}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, isFeatured: e.target.checked })
                    }
                  />
                  Feature on Home Page
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingVehicle}>
                  {savingVehicle
                    ? 'Saving...'
                    : editingVehicleId
                    ? 'Update Vehicle'
                    : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
