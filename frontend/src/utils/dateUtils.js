const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function getTodayDateInput() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysDateInput(dateStr, days) {
  if (!dateStr) return getTodayDateInput();
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function toUtcMidnight(value) {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));
}

export function calculateRentalDays(pickupStr, returnStr) {
  const start = toUtcMidnight(pickupStr);
  const end = toUtcMidnight(returnStr);
  if (!start || !end || end <= start) return 0;
  return Math.round((end - start) / MS_PER_DAY);
}

export function formatDisplayDate(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function rangesOverlap(pickupStr, returnStr, bookedStartIso, bookedEndIso) {
  const s1 = toUtcMidnight(pickupStr);
  const e1 = toUtcMidnight(returnStr);
  const s2 = toUtcMidnight(bookedStartIso);
  const e2 = toUtcMidnight(bookedEndIso);
  if (!s1 || !e1 || !s2 || !e2) return false;
  return s1 < e2 && e1 > s2;
}

export function classifyBooking(booking) {
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const pickup = toUtcMidnight(booking.pickupDate);
  const ret = toUtcMidnight(booking.returnDate);

  if (booking.status === 'cancelled' || booking.status === 'completed' || (ret && ret < todayUtc)) {
    return 'previous';
  }
  if (pickup && ret && pickup <= todayUtc && ret >= todayUtc) {
    return 'current';
  }
  return 'upcoming';
}
