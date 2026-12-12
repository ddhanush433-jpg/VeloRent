import { Link } from 'react-router-dom';
import { Fuel, MapPin, Settings2, Star, Users } from 'lucide-react';
import './VehicleCard.css';

export default function VehicleCard({ vehicle }) {
  const fallbackImage = '/images/vehicles/car-civic.jpg';

  return (
    <article className="vehicle-card">
      <Link to={`/vehicles/${vehicle._id}`} className="vehicle-card-media">
        <img
          src={vehicle.image || fallbackImage}
          alt={vehicle.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = fallbackImage;
          }}
        />
        <div className="vehicle-card-badges">
          <span className="vehicle-cat-pill">{vehicle.category}</span>
          <span className={`vehicle-avail-pill ${vehicle.isAvailable ? 'available' : 'unavailable'}`}>
            {vehicle.isAvailable ? 'Available' : 'Unavailable'}
          </span>
        </div>
      </Link>

      <div className="vehicle-card-body">
        <div className="vehicle-card-top">
          <div>
            <div className="vehicle-card-brand">
              {vehicle.brand} &middot; {vehicle.modelYear}
            </div>
            <h3 className="vehicle-card-title">
              <Link to={`/vehicles/${vehicle._id}`}>{vehicle.name}</Link>
            </h3>
          </div>
          <span className="vehicle-rating tabular-nums">
            <Star size={13} fill="#F59E0B" color="#F59E0B" />
            {Number(vehicle.rating || 4.7).toFixed(1)}
          </span>
        </div>

        <div className="vehicle-specs-row">
          <div className="vehicle-spec-item" title="Fuel type">
            <Fuel size={14} />
            <span>{vehicle.fuelType}</span>
          </div>
          <div className="vehicle-spec-item" title="Transmission">
            <Settings2 size={14} />
            <span>{vehicle.transmission}</span>
          </div>
          <div className="vehicle-spec-item" title="Seating capacity">
            <Users size={14} />
            <span>{vehicle.seats} Seats</span>
          </div>
        </div>

        <div className="vehicle-location">
          <MapPin size={14} />
          <span>{vehicle.location}</span>
        </div>

        <div className="vehicle-card-footer">
          <div>
            <span className="vehicle-price-value tabular-nums">
              ₹{Number(vehicle.pricePerDay).toLocaleString('en-IN')}
            </span>
            <span className="vehicle-price-unit"> / day</span>
          </div>

          <Link to={`/vehicles/${vehicle._id}`} className="btn btn-primary btn-sm">
            View &amp; Book
          </Link>
        </div>
      </div>
    </article>
  );
}
