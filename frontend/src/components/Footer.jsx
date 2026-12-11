import { Link } from 'react-router-dom';
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

const Footer = () => {
  const { user, isAdmin } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>
            Premium self-drive cars, bikes and scooters with transparent daily pricing and a
            fleet that is inspected before every trip.
          </p>
          <div className="footer-trust">
            <span>Verified fleet</span>
            <span>Transparent pricing</span>
            <span>24/7 assistance</span>
          </div>
        </div>

        <div className="footer-col">
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/vehicles">All vehicles</Link>
          <Link to="/vehicles?type=car">Cars</Link>
          <Link to="/vehicles?type=bike">Bikes</Link>
          <Link to="/vehicles?type=scooter">Scooters</Link>
        </div>

        <div className="footer-col">
          <h4>Account</h4>
          {user ? (
            <>
              <Link to="/bookings">My bookings</Link>
              <Link to="/profile">My profile</Link>
              {isAdmin ? <Link to="/admin">Admin dashboard</Link> : null}
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create account</Link>
            </>
          )}
          <Link to="/#how-it-works">How it works</Link>
          <a href="mailto:support@velorent.in?subject=Rental%20enquiry">Rental enquiries</a>
        </div>

        <div className="footer-col footer-contact">
          <h4>Visit or call</h4>
          <a href="tel:+919845012001">
            <Phone size={15} /> +91 98450 12001
          </a>
          <a href="mailto:support@velorent.in">
            <Mail size={15} /> support@velorent.in
          </a>
          <p>
            <MapPin size={15} /> 100 Feet Road, Indiranagar
            <br />
            Bengaluru, Karnataka 560038
          </p>
          <span className="footer-hours">Open daily · 7:00 AM – 10:00 PM</span>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© {year} VeloRent Mobility. All rights reserved.</p>
        <div className="footer-bottom-right">
          <span>Bengaluru, India</span>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            Back to top <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
