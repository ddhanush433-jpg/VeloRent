import { CarFront } from 'lucide-react';
import { Link } from 'react-router-dom';

const Logo = ({ dark = false }) => (
  <Link to="/" className={`brand ${dark ? 'brand-dark' : ''}`} aria-label="VeloRent home">
    <span className="brand-mark">
      <CarFront size={19} strokeWidth={2.2} />
    </span>
    <span className="brand-copy">
      <strong>VeloRent</strong>
      <small>Vehicles for every journey</small>
    </span>
  </Link>
);

export default Logo;
