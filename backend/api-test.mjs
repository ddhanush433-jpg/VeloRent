import mongoose from 'mongoose';

const BASE = 'http://localhost:5000/api';
let passed = 0;
let failed = 0;
const failures = [];

const check = (name, condition, detail = '') => {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`  FAIL  ${name}${detail ? ` -> ${detail}` : ''}`);
  }
};

const api = async (path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
};

const dayISO = (offset) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

const stamp = Date.now();
const testEmail = `qa.tester.${stamp}@velorent.in`;
const testPassword = 'Test@123';
const newPassword = 'Test@456';

console.log('\n== health ==');
const health = await api('/health');
check('health endpoint responds', health.status === 200, `status ${health.status}`);

console.log('\n== authentication ==');
const demoLogin = await api('/auth/login', {
  method: 'POST',
  body: { email: 'demo@velorent.in', password: 'Demo@123' },
});
check('demo login succeeds', demoLogin.status === 200 && demoLogin.data?.user?.role === 'user');
const demoToken = demoLogin.data?.token;

const adminLogin = await api('/auth/login', {
  method: 'POST',
  body: { email: 'admin@velorent.in', password: 'Admin@123' },
});
check('admin login succeeds', adminLogin.status === 200 && adminLogin.data?.user?.role === 'admin');
const adminToken = adminLogin.data?.token;

const badLogin = await api('/auth/login', {
  method: 'POST',
  body: { email: 'demo@velorent.in', password: 'wrong-password' },
});
check('wrong password is rejected', badLogin.status === 401, `status ${badLogin.status}`);

const me = await api('/auth/me', { token: demoToken });
check('auth/me returns current user', me.status === 200 && me.data?.user?.email === 'demo@velorent.in');

const unauthorized = await api('/admin/stats');
check('admin endpoint requires auth', unauthorized.status === 401, `status ${unauthorized.status}`);
const forbidden = await api('/admin/stats', { token: demoToken });
check('admin endpoint blocks normal users', forbidden.status === 403, `status ${forbidden.status}`);

console.log('\n== vehicles ==');
const allVehicles = await api('/vehicles?limit=24');
check('vehicle list returns the fleet', allVehicles.status === 200 && allVehicles.data?.vehicles?.length === 12, `count ${allVehicles.data?.vehicles?.length}`);
check('pagination metadata is present', allVehicles.data?.pagination?.total === 12);
const ktm = allVehicles.data.vehicles.find((v) => v.name === 'KTM 390 Duke');
check('seed has an unavailable vehicle', ktm && ktm.available === false);

const bikes = await api('/vehicles?type=bike');
check('type filter returns bikes only', bikes.status === 200 && bikes.data.vehicles.length === 3 && bikes.data.vehicles.every((v) => v.type === 'bike'), `count ${bikes.data?.vehicles?.length}`);
const availableBikes = await api('/vehicles?type=bike&availability=available');
check('availability filter hides offline vehicles', availableBikes.status === 200 && availableBikes.data.vehicles.every((v) => v.available));

const search = await api('/vehicles?q=fortuner');
check('text search works', search.status === 200 && search.data.vehicles.length === 1 && search.data.vehicles[0].name === 'Toyota Fortuner');

const priceSort = await api('/vehicles?sort=price-asc&limit=24');
const prices = priceSort.data?.vehicles?.map((v) => v.pricePerDay) || [];
check('price sorting is ascending', prices.every((price, i) => i === 0 || prices[i - 1] <= price));

const featured = await api('/vehicles/featured?limit=6');
check('featured endpoint returns featured vehicles', featured.status === 200 && featured.data.vehicles.length > 0 && featured.data.vehicles.every((v) => v.featured));

const cityId = allVehicles.data.vehicles.find((v) => v.name === 'Honda City')?._id;
const cityDetail = await api(`/vehicles/${cityId}`);
check('vehicle detail includes booked ranges', cityDetail.status === 200 && Array.isArray(cityDetail.data.bookedRanges) && cityDetail.data.vehicle.name === 'Honda City');

console.log('\n== registration & profile ==');
const register = await api('/auth/register', {
  method: 'POST',
  body: {
    name: 'QA Tester',
    email: testEmail,
    phone: '9876501234',
    college: 'Test Institute of Technology',
    usn: 'QA21CS001',
    password: testPassword,
    role: 'admin',
  },
});
check('registration succeeds', register.status === 201 && register.data?.user?.email === testEmail, `status ${register.status}`);
check('registration cannot self-assign admin', register.data?.user?.role === 'user');
const testUserId = register.data?.user?.id || register.data?.user?._id;
let testToken = register.data?.token;

const duplicate = await api('/auth/register', {
  method: 'POST',
  body: {
    name: 'QA Duplicate',
    email: testEmail,
    phone: '9876501235',
    college: 'Test Institute',
    usn: 'QA21CS002',
    password: testPassword,
  },
});
check('duplicate email is rejected', duplicate.status === 400, `status ${duplicate.status}`);

const profileUpdate = await api('/auth/profile', {
  method: 'PUT',
  token: testToken,
  body: { name: 'QA Tester Updated', phone: '9876509999', college: 'Updated Institute', usn: 'qa21cs009' },
});
check('profile update saves fields', profileUpdate.status === 200 && profileUpdate.data?.user?.name === 'QA Tester Updated' && profileUpdate.data?.user?.usn === 'QA21CS009');

const passwordChange = await api('/auth/password', {
  method: 'PUT',
  token: testToken,
  body: { currentPassword: testPassword, newPassword },
});
check('password change succeeds', passwordChange.status === 200, `status ${passwordChange.status}`);
const oldLogin = await api('/auth/login', { method: 'POST', body: { email: testEmail, password: testPassword } });
check('old password no longer works', oldLogin.status === 401, `status ${oldLogin.status}`);
const newLogin = await api('/auth/login', { method: 'POST', body: { email: testEmail, password: newPassword } });
check('new password signs in', newLogin.status === 200);
testToken = newLogin.data?.token;

console.log('\n== admin vehicle CRUD ==');
const createVehicle = await api('/vehicles', {
  method: 'POST',
  token: adminToken,
  body: {
    name: 'Test Scooter 125',
    brand: 'TestBrand',
    type: 'scooter',
    year: 2024,
    pricePerDay: 999,
    description: 'Automated test vehicle used to verify the rental workflow end to end.',
    images: ['/images/vehicles/honda-activa-2.jpg'],
    seats: 2,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    engine: '125cc',
    mileage: '45 km/l',
    luggage: '1 small bag',
    features: ['Test feature', 'USB charging'],
    location: 'Indiranagar, Bengaluru',
    registrationNumber: `KA01QA${String(stamp).slice(-4)}`,
    rating: 4.5,
    reviewCount: 3,
    available: true,
    featured: false,
  },
});
check('admin can create a vehicle', createVehicle.status === 201 && createVehicle.data?.vehicle?.name === 'Test Scooter 125', `status ${createVehicle.status}`);
const testVehicleId = createVehicle.data?.vehicle?._id;

const edited = await api(`/vehicles/${testVehicleId}`, {
  method: 'PUT',
  token: adminToken,
  body: { pricePerDay: 1099, available: false },
});
check('admin can edit a vehicle', edited.status === 200 && edited.data?.vehicle?.pricePerDay === 1099 && edited.data.vehicle.available === false);
await api(`/vehicles/${testVehicleId}`, { method: 'PUT', token: adminToken, body: { available: true } });

console.log('\n== booking flow ==');
const pickup = dayISO(45);
const returnDate = dayISO(48);
const createBooking = await api('/bookings', {
  method: 'POST',
  token: testToken,
  body: {
    vehicleId: testVehicleId,
    pickupDate: pickup,
    returnDate,
    pickupLocation: 'Indiranagar, Bengaluru',
    dropLocation: 'Koramangala, Bengaluru',
    notes: 'Automated test booking',
  },
});
check('booking is created', createBooking.status === 201, `status ${createBooking.status}`);
const firstBooking = createBooking.data?.booking;
check('server calculates day count', firstBooking?.totalDays === 3, `days ${firstBooking?.totalDays}`);
check('server calculates total amount', firstBooking?.totalAmount === 3 * 1099, `total ${firstBooking?.totalAmount}`);
check('booking gets a reference', /^VR/.test(firstBooking?.bookingRef || ''), firstBooking?.bookingRef);

const exactClash = await api('/bookings', {
  method: 'POST',
  token: testToken,
  body: { vehicleId: testVehicleId, pickupDate: pickup, returnDate, pickupLocation: 'Indiranagar, Bengaluru', dropLocation: 'Indiranagar, Bengaluru' },
});
check('exact double booking is rejected', exactClash.status === 409, `status ${exactClash.status}`);

const overlapClash = await api('/bookings', {
  method: 'POST',
  token: testToken,
  body: { vehicleId: testVehicleId, pickupDate: dayISO(46), returnDate: dayISO(47), pickupLocation: 'Indiranagar, Bengaluru', dropLocation: 'Indiranagar, Bengaluru' },
});
check('overlapping booking is rejected', overlapClash.status === 409, `status ${overlapClash.status}`);

const pastBooking = await api('/bookings', {
  method: 'POST',
  token: testToken,
  body: { vehicleId: testVehicleId, pickupDate: dayISO(-2), returnDate: dayISO(2), pickupLocation: 'Indiranagar, Bengaluru', dropLocation: 'Indiranagar, Bengaluru' },
});
check('past pickup is rejected', pastBooking.status === 400, `status ${pastBooking.status}`);

const myBookings = await api('/bookings/my', { token: testToken });
check('my bookings includes the new trip', myBookings.status === 200 && myBookings.data.bookings.some((b) => b._id === firstBooking?._id));

const protectedDelete = await api(`/vehicles/${testVehicleId}`, { method: 'DELETE', token: adminToken });
check('vehicle with upcoming booking cannot be deleted', protectedDelete.status === 400, `status ${protectedDelete.status}`);

const cancel = await api(`/bookings/${firstBooking?._id}/cancel`, {
  method: 'PATCH',
  token: testToken,
  body: { reason: 'Automated test cleanup' },
});
check('customer can cancel a future booking', cancel.status === 200 && cancel.data?.booking?.status === 'cancelled', `status ${cancel.status}`);
const rebook = await api('/bookings', {
  method: 'POST',
  token: testToken,
  body: { vehicleId: testVehicleId, pickupDate: pickup, returnDate, pickupLocation: 'Indiranagar, Bengaluru', dropLocation: 'Indiranagar, Bengaluru' },
});
check('cancelled dates can be rebooked', rebook.status === 201, `status ${rebook.status}`);
const secondBooking = rebook.data?.booking;

console.log('\n== admin bookings ==');
const adminBookings = await api(`/admin/bookings?q=${secondBooking?.bookingRef}`, { token: adminToken });
check('admin booking search works', adminBookings.status === 200 && adminBookings.data.bookings.length === 1);
const statusPatch = await api(`/admin/bookings/${secondBooking?._id}`, {
  method: 'PATCH',
  token: adminToken,
  body: { status: 'cancelled', reason: 'Automated cleanup' },
});
check('admin can change booking status', statusPatch.status === 200 && statusPatch.data?.booking?.status === 'cancelled');
const badStatus = await api(`/admin/bookings/${secondBooking?._id}`, {
  method: 'PATCH',
  token: adminToken,
  body: { status: 'flying' },
});
check('invalid booking status is rejected', badStatus.status === 400);

console.log('\n== admin stats & users ==');
const stats = await api('/admin/stats', { token: adminToken });
check('stats endpoint responds', stats.status === 200 && typeof stats.data?.stats?.revenue === 'number');
check('stats includes 7-day trend', Array.isArray(stats.data?.weeklyBookings) && stats.data.weeklyBookings.length === 7);
check('stats lists top vehicles', Array.isArray(stats.data?.topVehicles));

const usersSearch = await api(`/admin/users?q=${encodeURIComponent(testEmail)}`, { token: adminToken });
check('admin can search users', usersSearch.status === 200 && usersSearch.data.users.length === 1);
const roleChange = await api(`/admin/users/${testUserId}`, { method: 'PATCH', token: adminToken, body: { role: 'admin' } });
check('admin can promote a user', roleChange.status === 200 && roleChange.data?.user?.role === 'admin');
await api(`/admin/users/${testUserId}`, { method: 'PATCH', token: adminToken, body: { role: 'user' } });
const deactivate = await api(`/admin/users/${testUserId}`, { method: 'PATCH', token: adminToken, body: { isActive: false } });
check('admin can deactivate a user', deactivate.status === 200 && deactivate.data?.user?.isActive === false);
const deactivatedLogin = await api('/auth/login', { method: 'POST', body: { email: testEmail, password: newPassword } });
check('deactivated user cannot sign in', deactivatedLogin.status === 403, `status ${deactivatedLogin.status}`);
await api(`/admin/users/${testUserId}`, { method: 'PATCH', token: adminToken, body: { isActive: true } });

const selfDeactivate = await api(`/admin/users/${adminLogin.data.user.id || adminLogin.data.user._id}`, {
  method: 'PATCH',
  token: adminToken,
  body: { isActive: false },
});
check('admin cannot deactivate their own account', selfDeactivate.status === 400, `status ${selfDeactivate.status}`);
const selfDemote = await api(`/admin/users/${adminLogin.data.user.id || adminLogin.data.user._id}`, {
  method: 'PATCH',
  token: adminToken,
  body: { role: 'user' },
});
check('admin cannot remove their own access', selfDemote.status === 400, `status ${selfDemote.status}`);

const blockedFleetDelete = await api(`/admin/users/${testUserId}`, { method: 'DELETE', token: adminToken });
check('users with bookings cannot be deleted', blockedFleetDelete.status === 400, `status ${blockedFleetDelete.status}`);

console.log('\n== vehicle deletion after cancellation ==');
const cancelledVehicleDelete = await api(`/vehicles/${testVehicleId}`, { method: 'DELETE', token: adminToken });
check('vehicle can be deleted once bookings are cancelled', cancelledVehicleDelete.status === 200, `status ${cancelledVehicleDelete.status}`);

console.log('\n== cleanup ==');
await mongoose.connect('mongodb://127.0.0.1:27017/velorent');
const { deletedCount: removedBookings } = await mongoose.connection.collection('bookings').deleteMany({
  user: new mongoose.Types.ObjectId(testUserId),
});
const { deletedCount: removedUsers } = await mongoose.connection.collection('users').deleteMany({
  _id: new mongoose.Types.ObjectId(testUserId),
});
await mongoose.connection.collection('vehicles').deleteMany({ _id: new mongoose.Types.ObjectId(testVehicleId) });
await mongoose.disconnect();
console.log(`  cleanup removed ${removedBookings} bookings and ${removedUsers} test user(s)`);

console.log(`\n========== RESULT: ${passed} passed, ${failed} failed ==========`);
if (failures.length) {
  console.log('Failed checks:');
  failures.forEach((f) => console.log(` - ${f}`));
  process.exit(1);
}
