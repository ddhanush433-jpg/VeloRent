import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarCheck,
  CarFront,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { initials } from '../../utils/format';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/vehicles', label: 'Vehicles', icon: CarFront },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/admin/users', label: 'Users', icon: UsersRound },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { success } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const pageTitle =
    NAV.find((item) => item.to === location.pathname)?.label ||
    (location.pathname.includes('/vehicles') ? 'Vehicles' : 'Admin');

  const handleLogout = () => {
    logout();
    success('Signed out of the admin workspace.');
    navigate('/');
  };

  return (
    <div className="admin-shell">
      {sidebarOpen ? <div className="admin-scrim" onClick={() => setSidebarOpen(false)} aria-hidden="true" /> : null}

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-head">
          <Logo dark />
          <button type="button" className="admin-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X size={19} />
          </button>
        </div>

        <span className="admin-workspace-label">Operations workspace</span>

        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="admin-nav-link">
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-note">
          <ShieldCheck size={18} />
          <div>
            <strong>Admin access</strong>
            <span>Manage fleet, bookings and customer accounts.</span>
          </div>
        </div>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-site-link">
            View customer site <ArrowUpRight size={15} />
          </Link>
          <div className="admin-user">
            <span className="avatar avatar-sm">{initials(user?.name || 'A')}</span>
            <div>
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </div>
            <button type="button" onClick={handleLogout} aria-label="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu size={21} />
            </button>
            <div>
              <span>Admin</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-live-dot">
              <span /> Live
            </span>
            <Link to="/" className="btn btn-outline btn-sm">
              Customer site <ArrowUpRight size={15} />
            </Link>
            <span className="avatar avatar-sm">{initials(user?.name || 'A')}</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
