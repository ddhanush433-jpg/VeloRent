const { todayUTC } = require('./dates');

/**
 * Keeps stored booking status in sync with today's date.
 * confirmed -> active on the pickup day, active/confirmed -> completed after return.
 */
const normalizeStatuses = async (bookings) => {
  const today = todayUTC();
  const changed = [];

  for (const booking of bookings) {
    if (!['confirmed', 'active'].includes(booking.status)) continue;

    let nextStatus = booking.status;
    if (booking.returnDate < today) {
      nextStatus = 'completed';
    } else if (booking.pickupDate <= today && booking.returnDate >= today) {
      nextStatus = 'active';
    }

    if (nextStatus !== booking.status) {
      booking.status = nextStatus;
      await booking.save({ validateBeforeSave: false });
      changed.push(booking);
    }
  }

  return changed;
};

module.exports = normalizeStatuses;
