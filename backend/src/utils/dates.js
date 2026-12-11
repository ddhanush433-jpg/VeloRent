const DAY_MS = 24 * 60 * 60 * 1000;

/** Returns a Date at UTC midnight for a YYYY-MM-DD string. */
const parseDateOnly = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Today as a YYYY-MM-DD string (UTC). */
const todayString = () => new Date().toISOString().slice(0, 10);

/** UTC midnight for today. */
const todayUTC = () => parseDateOnly(todayString());

/** Whole rental days between two UTC-midnight dates. */
const rentalDays = (pickup, returnDate) => Math.round((returnDate - pickup) / DAY_MS);

/** Formats a Date as YYYY-MM-DD. */
const toDateString = (date) => new Date(date).toISOString().slice(0, 10);

module.exports = { DAY_MS, parseDateOnly, todayString, todayUTC, rentalDays, toDateString };
