import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { initials } from '../utils/format';
import Logo from './Logo';

const Navbar = () => {
  const { user, isAdmin, logout } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setUserMenu(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setUserMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setUserMenu(false);
    setMenuOpen(false);
    success('You have been signed out.');
    navigate('/');
  };

  return (
    <>
      <div className="top-strip">
        <div className="container top-strip-inner">
          <p>
            <ShieldCheck size={14} /> Free cancellation up to 24 hours before pickup
          </p>
          <a href="tel:+919845012001">
            <Phone size={13} /> +91 98450 12001
          </a>
        </div>
      </div>

      <header className="site-header">
        <div className="container nav-shell">
          <Logo />

          <nav className="desktop-nav" aria-label="Main navigation">
            <NavLink to="/" end className="nav-link">
              Home
            </NavLink>
            <NavLink to="/vehicles" className="nav-link">
              Vehicles
            </NavLink>
            <Link to="/#how-it-works" className="nav-link">
              How it works
            </Link>
            {user ? (
              <NavLink to="/bookings" className="nav-link">
                My bookings
              </NavLink>
            ) : null}
            {isAdmin ? (
              <NavLink to="/admin" className="nav-link">
                Dashboard
              </NavLink>
            ) : null}
          </nav>

          <div className="nav-actions">
            {user ? (
              <div className="nav-account" ref={accountRef}>
                <button
                  type="button"
                  className="account-trigger"
                  onClick={() => setUserMenu((open) => !open)}
                  aria-expanded={userMenu}
                  aria-haspopup="menu"
                >
                  <span className="avatar avatar-sm">{initials(user.name)}</span>
                  <span className="account-name">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={15} className={userMenu ? 'rotate' : ''} />
                </button>
                {userMenu ? (
                  <div className="account-menu" role="menu">
                    <div className="account-menu-head">
                      <span className="avatar">{initials(user.name)}</span>
                      <div>
                        <strong>{user.name}</strong>
                        <small>{user.email}</small>
                      </div>
                    </div>
                    <Link to="/profile" className="account-menu-item" role="menuitem">
                      <UserRound size={16} /> My profile
                    </Link>
                    <Link to="/bookings" className="account-menu-item" role="menuitem">
                      <CalendarCheck size={16} /> My bookings
                    </Link>
                    {isAdmin ? (
                      <Link to="/admin" className="account-menu-item" role="menuitem">
                        <LayoutDashboard size={16} /> Admin dashboard
                      </Link>
                    ) : null}
                    <button type="button" className="account-menu-item danger" onClick={handleLogout} role="menuitem">
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="guest-actions">
                <Link to="/login" className="nav-login">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Create account
                </Link>
              </div>
            )}

            <button
              type="button"
              className="mobile-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        <div className={`mobile-panel ${menuOpen ? 'open' : ''}`}>
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <NavLink to="/" end className="mobile-link">
              Home
            </NavLink>
            <NavLink to="/vehicles" className="mobile-link">
              Browse vehicles
            </NavLink>
            <Link to="/#how-it-works" className="mobile-link">
              How it works
            </Link>
            {user ? (
              <>
                <NavLink to="/bookings" className="mobile-link">
                  My bookings
                </NavLink>
                <NavLink to="/profile" className="mobile-link">
                  My profile
                </NavLink>
              </>
            ) : null}
            {isAdmin ? (
              <NavLink to="/admin" className="mobile-link">
                Admin dashboard
              </NavLink>
            ) : null}
          </nav>
          {user ? (
            <div className="mobile-account">
              <div className="mobile-user">
                <span className="avatar avatar-sm">{initials(user.name)}</span>
                <div>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
              </div>
              <button type="button" className="btn btn-outline btn-block" onClick={handleLogout}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          ) : (
            <div className="mobile-auth">
              <Link to="/login" className="btn btn-outline btn-block">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-block">
                Create account
              </Link>
            </div>
          )}
        </div>
      </header>
    </>
  );
};

export default Navbar;
