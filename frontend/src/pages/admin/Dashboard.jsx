import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CarFront,
  IndianRupee,
  Loader2,
  RefreshCw,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatINR, handleImageError, statusMeta } from '../../utils/format';

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/stats');
      setData(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  if (loading) {
    return (
      <div className="admin-loading">
        <Loader2 className="spin" size={26} />
        <p>Loading the operations dashboard...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="admin-error">
        <h2>Dashboard unavailable</h2>
        <p>{error || 'Could not load dashboard data.'}</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={load}>
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    );
  }

  const { stats, weeklyBookings, recentBookings, topVehicles } = data;
  const maxWeekly = Math.max(...weeklyBookings.map((day) => day.count), 1);
  const availabilityRate = stats.vehicleCount ? Math.round((stats.availableVehicles / stats.vehicleCount) * 100) : 0;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="admin-date">{today}</span>
          <h1>
            {greeting}, {user?.name?.split(' ')[0]}.
          </h1>
          <p>Here&apos;s how VeloRent is performing today.</p>
        </div>
        <div className="admin-page-actions">
          <Link to="/admin/vehicles?add=1" className="btn btn-primary btn-sm">
            <CarFront size={16} /> Add vehicle
          </Link>
          <button type="button" className="btn btn-outline btn-sm" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="admin-kpis">
        <div className="kpi-card">
          <span className="kpi-icon kpi-blue">
            <IndianRupee size={20} />
          </span>
          <span className="kpi-label">Total revenue</span>
          <strong>{formatINR(stats.revenue)}</strong>
          <p>
            <TrendingUp size={14} /> Lifetime rental revenue
          </p>
        </div>
        <div className="kpi-card">
          <span className="kpi-icon kpi-charcoal">
            <CalendarCheck size={20} />
          </span>
          <span className="kpi-label">Total bookings</span>
          <strong>{stats.totalBookings}</strong>
          <p>All-time reservations</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-icon kpi-green">
            <CarFront size={20} />
          </span>
          <span className="kpi-label">Active rentals</span>
          <strong>{stats.activeRentals}</strong>
          <p>{stats.availableVehicles} vehicles currently available</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-icon kpi-amber">
            <UsersRound size={20} />
          </span>
          <span className="kpi-label">Customers</span>
          <strong>{stats.userCount}</strong>
          <p>Registered user accounts</p>
        </div>
      </div>

      <div className="admin-chart-grid">
        <section className="admin-card chart-card">
          <div className="admin-card-head">
            <div>
              <h2>Bookings this week</h2>
              <p>New reservations over the last seven days</p>
            </div>
            <span className="admin-pill">7-day view</span>
          </div>
          <div className="bar-chart">
            {weeklyBookings.map((day) => {
              const height = day.count ? Math.max((day.count / maxWeekly) * 100, 10) : 2;
              return (
                <div className="bar-col" key={day.date} title={`${day.count} bookings on ${day.date}`}>
                  <span className="bar-value">{day.count}</span>
                  <div className="bar-track">
                    <div className={`bar-fill ${day.count ? '' : 'empty'}`} style={{ height: `${height}%` }} />
                  </div>
                  <span className="bar-label">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="admin-card fleet-status-card">
          <div className="admin-card-head">
            <div>
              <h2>Fleet status</h2>
              <p>Availability across the catalogue</p>
            </div>
            <Link to="/admin/vehicles" className="text-link">
              Manage
            </Link>
          </div>
          <div className="fleet-ring-wrap">
            <div className="fleet-ring" style={{ '--pct': `${availabilityRate}%` }}>
              <span>
                <strong>{availabilityRate}%</strong>
                <small>available</small>
              </span>
            </div>
            <div className="fleet-legend">
              <p>
                <span className="legend-dot available" /> Available{' '}
                <strong>{stats.availableVehicles}</strong>
              </p>
              <p>
                <span className="legend-dot unavailable" /> Offline / on rent{' '}
                <strong>{stats.vehicleCount - stats.availableVehicles}</strong>
              </p>
              <p>
                <span className="legend-dot neutral" /> Total fleet <strong>{stats.vehicleCount}</strong>
              </p>
            </div>
          </div>

          <div className="top-vehicles">
            <h3>Top performers</h3>
            {topVehicles.length === 0 ? (
              <p className="admin-muted">No bookings yet.</p>
            ) : (
              topVehicles.map((vehicle) => (
                <div className="top-vehicle-row" key={vehicle.id}>
                  <img src={vehicle.images?.[0]} alt={vehicle.name} onError={handleImageError} />
                  <div>
                    <strong>{vehicle.name}</strong>
                    <span>{vehicle.bookings} bookings</span>
                  </div>
                  <strong className="top-vehicle-revenue">{formatINR(vehicle.revenue)}</strong>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>Recent bookings</h2>
            <p>The latest reservations across the fleet</p>
          </div>
          <Link to="/admin/bookings" className="text-link">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className="admin-muted">No bookings yet. Share the fleet and the first one won&apos;t be far away.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Pickup</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => {
                  const meta = statusMeta(booking.status);
                  return (
                    <tr key={booking._id}>
                      <td>
                        <strong className="mono">{booking.bookingRef}</strong>
                        <span className="cell-sub">{formatDate(booking.createdAt)}</span>
                      </td>
                      <td>
                        <strong>{booking.user?.name || 'Deleted user'}</strong>
                        <span className="cell-sub">{booking.user?.email}</span>
                      </td>
                      <td>{booking.vehicle?.name || 'Vehicle removed'}</td>
                      <td>{formatDate(booking.pickupDate)}</td>
                      <td>
                        <strong>{formatINR(booking.totalAmount)}</strong>
                      </td>
                      <td>
                        <span className={`status-pill status-${meta.tone}`}>{meta.label}</span>
                      </td>
                      <td>
                        <Link to="/admin/bookings" className="table-action" aria-label="Manage booking">
                          <ArrowUpRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
