import { Link } from 'react-router-dom';
import { ArrowLeft, CarFront, Search } from 'lucide-react';

const NotFound = () => (
  <section className="notfound-page">
    <div className="container notfound">
      <span className="notfound-code">404</span>
      <span className="notfound-icon">
        <CarFront size={34} />
      </span>
      <h1>This road leads nowhere.</h1>
      <p>The page you were looking for has moved, or never existed. Let&apos;s get you back on track.</p>
      <div className="notfound-actions">
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={17} /> Back home
        </Link>
        <Link to="/vehicles" className="btn btn-outline">
          <Search size={17} /> Browse vehicles
        </Link>
      </div>
    </div>
  </section>
);

export default NotFound;
