import { Link } from 'react-router-dom';
import { ArrowUpRight, Cog, Fuel, Star, Users } from 'lucide-react';
import { TYPE_LABELS } from '../data/site';
import { FALLBACK_IMAGE, formatINR, handleImageError } from '../utils/format';

const VehicleCard = ({ vehicle, detailQuery = '' }) => {
  const image = vehicle.images?.[0] || FALLBACK_IMAGE;

  return (
    <article className={`vehicle-card ${vehicle.available ? '' : 'is-unavailable'}`}>
      <Link to={`/vehicles/${vehicle._id}${detailQuery}`} className="vehicle-card-media" aria-label={`View ${vehicle.name}`}>
        <img src={image} alt={`${vehicle.name} available for rent`} loading="lazy" onError={handleImageError} />
        <span className="badge badge-type">{TYPE_LABELS[vehicle.type] || vehicle.type}</span>
        <span className={`badge availability-badge ${vehicle.available ? 'available' : 'unavailable'}`}>
          <span className="dot" />
          {vehicle.available ? 'Available' : 'Unavailable'}
        </span>
      </Link>

      <div className="vehicle-card-body">
        <div className="vehicle-card-heading">
          <div>
            <h3>{vehicle.name}</h3>
            <p>
              {vehicle.brand} · {vehicle.year}
            </p>
          </div>
          <span className="rating">
            <Star size={14} fill="currentColor" />
            {Number(vehicle.rating).toFixed(1)}
          </span>
        </div>

        <div className="vehicle-specs">
          <span>
            <Users size={15} /> {vehicle.seats} {vehicle.type === 'car' ? 'seats' : 'riders'}
          </span>
          <span>
            <Cog size={15} /> {vehicle.transmission}
          </span>
          <span>
            <Fuel size={15} /> {vehicle.fuelType}
          </span>
        </div>

        <div className="vehicle-card-footer">
          <p className="price">
            {formatINR(vehicle.pricePerDay)}
            <span>/ day</span>
          </p>
          <Link to={`/vehicles/${vehicle._id}${detailQuery}`} className="text-link">
            View details <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default VehicleCard;
