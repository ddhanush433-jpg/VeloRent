export const FALLBACK_IMAGE = '/images/placeholder.svg';

export const formatINR = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatDate = (value, options = {}) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
};

export const formatDateLong = (value) =>
  formatDate(value, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const isoDate = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const todayISO = () => isoDate(new Date());

export const addDaysISO = (iso, days) => {
  if (!iso) return '';
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + Number(days));
  return isoDate(date);
};

export const daysBetween = (pickup, returnDate) => {
  if (!pickup || !returnDate) return 0;
  const start = Date.parse(`${pickup}T00:00:00Z`);
  const end = Date.parse(`${returnDate}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.round((end - start) / 86400000);
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export const statusMeta = (status) =>
  ({
    confirmed: { label: 'Confirmed', tone: 'info' },
    active: { label: 'Active', tone: 'success' },
    completed: { label: 'Completed', tone: 'neutral' },
    cancelled: { label: 'Cancelled', tone: 'danger' },
  })[status] || { label: status || 'Unknown', tone: 'neutral' };

export const bookingCategory = (booking) => {
  if (!booking) return 'past';
  if (booking.status === 'cancelled') return 'cancelled';
  const today = todayISO();
  const pickup = isoDate(booking.pickupDate);
  const returnDate = isoDate(booking.returnDate);
  if (booking.status === 'active' || (booking.status === 'confirmed' && pickup <= today && returnDate >= today)) {
    return 'current';
  }
  if (booking.status === 'confirmed' && pickup > today) return 'upcoming';
  return 'past';
};

export const canCancelBooking = (booking) => {
  if (!booking || booking.status !== 'confirmed') return false;
  return isoDate(booking.pickupDate) > todayISO();
};

export const handleImageError = (event) => {
  if (event.currentTarget.src.endsWith(FALLBACK_IMAGE)) return;
  event.currentTarget.src = FALLBACK_IMAGE;
};

export const rangesOverlap = (pickup, returnDate, range) => {
  if (!pickup || !returnDate) return false;
  const start = new Date(`${pickup}T00:00:00Z`).getTime();
  const end = new Date(`${returnDate}T00:00:00Z`).getTime();
  const rangeStart = new Date(range.pickupDate).getTime();
  const rangeEnd = new Date(range.returnDate).getTime();
  return start < rangeEnd && end > rangeStart;
};
