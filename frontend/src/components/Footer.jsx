import { Link } from 'react-router-dom';
import { CarFront, Mail, MapPin, Phone } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="footer-brand">
              <span className="brand-mark">
                <CarFront size={18} strokeWidth={2.2} />
              </span>
              <span>MetroDrive</span>
            </Link>
            <p className="footer-desc">
              Reliable campus and city mobility across Bengaluru. Transparent daily rates, verified
              vehicles, and instant date-locked reservations.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Explore Fleet</h4>
            <ul className="footer-list">
              <li>
                <Link to="/vehicles">All Vehicles</Link>
              </li>
              <li>
                <Link to="/vehicles?category=car">Cars &amp; SUVs</Link>
              </li>
              <li>
                <Link to="/vehicles?category=bike">Motorcycles</Link>
              </li>
              <li>
                <Link to="/vehicles?category=scooter">Scooters &amp; EVs</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Account</h4>
            <ul className="footer-list">
              <li>
                <Link to="/my-bookings">My Bookings</Link>
              </li>
              <li>
                <Link to="/profile">User Profile</Link>
              </li>
              <li>
                <Link to="/login">Sign In</Link>
              </li>
              <li>
                <Link to="/register">Register</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Pickup Hubs</h4>
            <div className="footer-list">
              <div className="footer-contact-item">
                <MapPin size={15} />
                <span>Indiranagar, Koramangala &amp; RV Gate</span>
              </div>
              <div className="footer-contact-item">
                <Phone size={15} />
                <span>+91 80 4123 7890</span>
              </div>
              <div className="footer-contact-item">
                <Mail size={15} />
                <span>support@metrodrive.com</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} MetroDrive Rentals. Built for React JS Lab Project.</span>
          <span>Zero hidden charges &middot; Verified fleet</span>
        </div>
      </div>
    </footer>
  );
}
