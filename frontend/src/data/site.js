export const LOCATION_OPTIONS = [
  { value: '', label: 'All pickup hubs' },
  { value: 'Indiranagar', label: 'Indiranagar' },
  { value: 'Koramangala', label: 'Koramangala' },
  { value: 'MG Road', label: 'MG Road' },
  { value: 'Whitefield', label: 'Whitefield' },
  { value: 'Electronic City', label: 'Electronic City' },
  { value: 'Jayanagar', label: 'Jayanagar' },
  { value: 'HSR Layout', label: 'HSR Layout' },
];

export const HUB_LOCATIONS = [
  'Indiranagar, Bengaluru',
  'Koramangala, Bengaluru',
  'MG Road, Bengaluru',
  'Whitefield, Bengaluru',
  'Electronic City, Bengaluru',
  'Jayanagar, Bengaluru',
  'HSR Layout, Bengaluru',
  'Kempegowda Airport, Bengaluru',
];

export const VEHICLE_TYPES = [
  { value: 'all', label: 'All vehicles' },
  { value: 'car', label: 'Cars' },
  { value: 'bike', label: 'Bikes' },
  { value: 'scooter', label: 'Scooters' },
];

export const CATEGORY_CARDS = [
  {
    type: 'car',
    title: 'Cars',
    copy: 'Sedans, SUVs and electric cars for city days and long drives.',
    image: '/images/vehicles/toyota-fortuner-3.jpg',
  },
  {
    type: 'bike',
    title: 'Bikes',
    copy: 'Royal Enfields, sport bikes and commuters for the open road.',
    image: '/images/vehicles/royal-enfield-classic-1.jpg',
  },
  {
    type: 'scooter',
    title: 'Scooters',
    copy: 'Light, easy rides for quick errands and campus commutes.',
    image: '/images/vehicles/honda-activa-2.jpg',
  },
];

export const TYPE_LABELS = { car: 'Car', bike: 'Bike', scooter: 'Scooter' };

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'newest', label: 'Newest arrivals' },
];
