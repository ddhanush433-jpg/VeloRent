import { useEffect, useState } from 'react';
import { AlertCircle, ImageIcon, Loader2, Save } from 'lucide-react';
import Modal from '../../components/Modal';
import api, { getErrorMessage } from '../../api/client';
import { HUB_LOCATIONS, VEHICLE_TYPES } from '../../data/site';
import { FALLBACK_IMAGE, handleImageError } from '../../utils/format';

const blankVehicle = () => ({
  name: '',
  brand: '',
  type: 'car',
  year: new Date().getFullYear(),
  pricePerDay: '',
  description: '',
  images: FALLBACK_IMAGE,
  seats: 5,
  transmission: 'Automatic',
  fuelType: 'Petrol',
  engine: '',
  mileage: '',
  luggage: '1 large bag',
  features: '',
  location: HUB_LOCATIONS[0],
  registrationNumber: '',
  rating: 4.8,
  reviewCount: 0,
  available: true,
  featured: false,
});

const VehicleFormModal = ({ open, onClose, vehicle, onSaved }) => {
  const [form, setForm] = useState(blankVehicle);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (vehicle) {
      setForm({
        name: vehicle.name || '',
        brand: vehicle.brand || '',
        type: vehicle.type || 'car',
        year: vehicle.year || new Date().getFullYear(),
        pricePerDay: vehicle.pricePerDay ?? '',
        description: vehicle.description || '',
        images: (vehicle.images || []).join('\n'),
        seats: vehicle.seats ?? 5,
        transmission: vehicle.transmission || 'Automatic',
        fuelType: vehicle.fuelType || 'Petrol',
        engine: vehicle.engine || '',
        mileage: vehicle.mileage || '',
        luggage: vehicle.luggage || '1 large bag',
        features: (vehicle.features || []).join(', '),
        location: vehicle.location || HUB_LOCATIONS[0],
        registrationNumber: vehicle.registrationNumber || '',
        rating: vehicle.rating ?? 4.8,
        reviewCount: vehicle.reviewCount ?? 0,
        available: vehicle.available !== false,
        featured: Boolean(vehicle.featured),
      });
    } else {
      setForm(blankVehicle());
    }
    setErrors({});
    setServerError('');
  }, [open, vehicle]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setServerError('');
  };

  const imagePreview = form.images.split('\n').map((line) => line.trim()).filter(Boolean)[0] || FALLBACK_IMAGE;

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Vehicle name is required.';
    if (!form.brand.trim()) next.brand = 'Brand is required.';
    if (!form.pricePerDay || Number(form.pricePerDay) <= 0) next.pricePerDay = 'Enter a daily price.';
    if (form.description.trim().length < 20) next.description = 'Add at least 20 characters of description.';
    if (!form.engine.trim()) next.engine = 'Engine detail is required.';
    if (!form.mileage.trim()) next.mileage = 'Mileage or range is required.';
    if (!form.registrationNumber.trim()) next.registrationNumber = 'Registration number is required.';
    if (!form.images.trim()) next.images = 'Add at least one image URL.';
    if (Number(form.seats) < 1 || Number(form.seats) > 12) next.seats = 'Seats must be between 1 and 12.';
    if (Number(form.year) < 2000 || Number(form.year) > new Date().getFullYear() + 1) {
      next.year = 'Enter a valid model year.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      type: form.type,
      year: Number(form.year),
      pricePerDay: Number(form.pricePerDay),
      description: form.description.trim(),
      images: form.images.split('\n').map((line) => line.trim()).filter(Boolean),
      seats: Number(form.seats),
      transmission: form.transmission,
      fuelType: form.fuelType,
      engine: form.engine.trim(),
      mileage: form.mileage.trim(),
      luggage: form.luggage.trim(),
      features: form.features.split(',').map((feature) => feature.trim()).filter(Boolean),
      location: form.location,
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      rating: Number(form.rating) || 0,
      reviewCount: Number(form.reviewCount) || 0,
      available: form.available,
      featured: form.featured,
    };

    setSaving(true);
    try {
      const { data } = vehicle
        ? await api.put(`/vehicles/${vehicle._id}`, payload)
        : await api.post('/vehicles', payload);
      onSaved(data.message, data.vehicle, Boolean(vehicle));
      onClose();
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => {} : onClose}
      title={vehicle ? `Edit ${vehicle.name}` : 'Add a vehicle'}
      subtitle={
        vehicle
          ? 'Update the listing details shown to customers.'
          : 'Add a new car, bike or scooter to the rental fleet.'
      }
      size="lg"
    >
      {serverError ? (
        <div className="notice notice-error">
          <AlertCircle size={17} />
          <p>{serverError}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="form-grid" noValidate>
        <div className="form-field">
          <label htmlFor="v-name">Vehicle name</label>
          <input id="v-name" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Hyundai Creta" />
          {errors.name ? <small className="field-error">{errors.name}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-brand">Brand</label>
          <input id="v-brand" value={form.brand} onChange={(event) => update('brand', event.target.value)} placeholder="Hyundai" />
          {errors.brand ? <small className="field-error">{errors.brand}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-type">Vehicle type</label>
          <select id="v-type" value={form.type} onChange={(event) => update('type', event.target.value)}>
            {VEHICLE_TYPES.filter((item) => item.value !== 'all').map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="v-year">Model year</label>
          <input
            id="v-year"
            type="number"
            min="2000"
            max={new Date().getFullYear() + 1}
            value={form.year}
            onChange={(event) => update('year', event.target.value)}
          />
          {errors.year ? <small className="field-error">{errors.year}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-price">Price per day (₹)</label>
          <input
            id="v-price"
            type="number"
            min="1"
            value={form.pricePerDay}
            onChange={(event) => update('pricePerDay', event.target.value)}
            placeholder="3200"
          />
          {errors.pricePerDay ? <small className="field-error">{errors.pricePerDay}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-seats">Seats / riders</label>
          <input
            id="v-seats"
            type="number"
            min="1"
            max="12"
            value={form.seats}
            onChange={(event) => update('seats', event.target.value)}
          />
          {errors.seats ? <small className="field-error">{errors.seats}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-transmission">Transmission</label>
          <select id="v-transmission" value={form.transmission} onChange={(event) => update('transmission', event.target.value)}>
            <option value="Automatic">Automatic</option>
            <option value="Manual">Manual</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="v-fuel">Fuel type</label>
          <select id="v-fuel" value={form.fuelType} onChange={(event) => update('fuelType', event.target.value)}>
            <option value="Petrol">Petrol</option>
            <option value="Diesel">Diesel</option>
            <option value="Electric">Electric</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="v-engine">Engine / battery</label>
          <input id="v-engine" value={form.engine} onChange={(event) => update('engine', event.target.value)} placeholder="1.5L MPi Petrol" />
          {errors.engine ? <small className="field-error">{errors.engine}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-mileage">Mileage / range</label>
          <input id="v-mileage" value={form.mileage} onChange={(event) => update('mileage', event.target.value)} placeholder="17.4 km/l" />
          {errors.mileage ? <small className="field-error">{errors.mileage}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-luggage">Luggage</label>
          <input id="v-luggage" value={form.luggage} onChange={(event) => update('luggage', event.target.value)} placeholder="2 large bags" />
        </div>

        <div className="form-field">
          <label htmlFor="v-location">Pickup hub</label>
          <select id="v-location" value={form.location} onChange={(event) => update('location', event.target.value)}>
            {HUB_LOCATIONS.map((hub) => (
              <option key={hub} value={hub}>
                {hub}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="v-registration">Registration number</label>
          <input
            id="v-registration"
            value={form.registrationNumber}
            onChange={(event) => update('registrationNumber', event.target.value.toUpperCase())}
            placeholder="KA05 MN 8834"
          />
          {errors.registrationNumber ? <small className="field-error">{errors.registrationNumber}</small> : null}
        </div>

        <div className="form-field">
          <label htmlFor="v-rating">Rating</label>
          <input
            id="v-rating"
            type="number"
            min="0"
            max="5"
            step="0.1"
            value={form.rating}
            onChange={(event) => update('rating', event.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="v-reviews">Review count</label>
          <input
            id="v-reviews"
            type="number"
            min="0"
            value={form.reviewCount}
            onChange={(event) => update('reviewCount', event.target.value)}
          />
        </div>

        <div className="form-field form-span-2">
          <label htmlFor="v-description">Description</label>
          <textarea
            id="v-description"
            rows="3"
            maxLength="1200"
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            placeholder="What makes this vehicle a good rental? Include comfort, fuel economy and pickup notes."
          />
          {errors.description ? <small className="field-error">{errors.description}</small> : null}
        </div>

        <div className="form-field form-span-2">
          <label htmlFor="v-features">Features (comma separated)</label>
          <input
            id="v-features"
            value={form.features}
            onChange={(event) => update('features', event.target.value)}
            placeholder="Panoramic sunroof, Rear camera, 6 airbags"
          />
        </div>

        <div className="form-field form-span-2">
          <label htmlFor="v-images">Image URLs (one per line)</label>
          <div className="image-url-field">
            <textarea
              id="v-images"
              rows="3"
              value={form.images}
              onChange={(event) => update('images', event.target.value)}
              placeholder="/images/vehicles/hyundai-creta-1.jpg"
            />
            <div className="image-preview">
              {imagePreview ? (
                <img src={imagePreview} alt="Vehicle preview" onError={handleImageError} />
              ) : (
                <span>
                  <ImageIcon size={20} /> Preview
                </span>
              )}
            </div>
          </div>
          <small className="field-hint">Use a local path such as /images/vehicles/file.jpg or a public image URL.</small>
          {errors.images ? <small className="field-error">{errors.images}</small> : null}
        </div>

        <div className="form-span-2 switch-grid">
          <label className="toggle-row">
            <span>
              <span className="filter-label">Available for booking</span>
              <small>Turn off while the vehicle is under maintenance.</small>
            </span>
            <input
              type="checkbox"
              checked={form.available}
              onChange={(event) => update('available', event.target.checked)}
            />
            <span className="toggle-switch" aria-hidden="true" />
          </label>

          <label className="toggle-row">
            <span>
              <span className="filter-label">Featured on home page</span>
              <small>Show this vehicle in the featured collection.</small>
            </span>
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(event) => update('featured', event.target.checked)}
            />
            <span className="toggle-switch" aria-hidden="true" />
          </label>
        </div>

        <div className="form-actions form-span-2 modal-form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={17} className="spin" /> Saving...
              </>
            ) : (
              <>
                <Save size={17} /> {vehicle ? 'Save changes' : 'Add vehicle'}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default VehicleFormModal;
