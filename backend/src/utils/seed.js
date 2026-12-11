require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { todayUTC } = require('./dates');

const dateOffset = (days) => {
  const date = todayUTC();
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

const vehicles = [
  {
    name: 'Toyota Fortuner',
    brand: 'Toyota',
    type: 'car',
    year: 2022,
    pricePerDay: 4500,
    description:
      'A full-size seven-seat SUV built for long highway stretches and weekend escapes. The Fortuner pairs a punchy 2.8L diesel engine with a smooth automatic gearbox, making it equally comfortable in city traffic and on rough terrain. Comes detailed, fuelled and ready for pickup.',
    images: [
      '/images/vehicles/toyota-fortuner-3.jpg',
      '/images/vehicles/toyota-fortuner-2.jpg',
      '/images/vehicles/toyota-fortuner-1.jpg',
    ],
    seats: 7,
    transmission: 'Automatic',
    fuelType: 'Diesel',
    engine: '2.8L Turbo Diesel',
    mileage: '14.4 km/l',
    luggage: '3 large bags',
    features: ['4x4 drive', 'Cruise control', 'Apple CarPlay', 'Rear camera', '7 airbags', 'Roof rails'],
    location: 'Indiranagar, Bengaluru',
    registrationNumber: 'KA01 MV 4521',
    rating: 4.9,
    reviewCount: 128,
    available: true,
    featured: true,
  },
  {
    name: 'Hyundai Creta',
    brand: 'Hyundai',
    type: 'car',
    year: 2023,
    pricePerDay: 3200,
    description:
      'The Creta is our most-booked city SUV. A panoramic sunroof, ventilated front seats and a quiet cabin make daily commutes and weekend drives effortless. Well maintained with comprehensive insurance and 24/7 roadside assistance.',
    images: [
      '/images/vehicles/hyundai-creta-1.jpg',
      '/images/vehicles/hyundai-creta-2.jpg',
      '/images/vehicles/hyundai-creta-3.jpg',
    ],
    seats: 5,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    engine: '1.5L MPi Petrol',
    mileage: '17.4 km/l',
    luggage: '2 large bags',
    features: ['Panoramic sunroof', 'Ventilated seats', 'Wireless charging', 'Rear camera', '6 airbags', 'Bose audio'],
    location: 'Koramangala, Bengaluru',
    registrationNumber: 'KA05 MN 8834',
    rating: 4.8,
    reviewCount: 96,
    available: true,
    featured: true,
  },
  {
    name: 'Honda City',
    brand: 'Honda',
    type: 'car',
    year: 2023,
    pricePerDay: 2800,
    description:
      'A refined sedan for business trips and family outings. The Honda City offers generous rear legroom, a smooth CVT gearbox and excellent fuel economy. Every rental includes a complimentary cleaning and basic roadside support.',
    images: [
      '/images/vehicles/honda-city-1.jpg',
      '/images/vehicles/honda-city-2.jpg',
      '/images/vehicles/honda-city-3.jpg',
    ],
    seats: 5,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    engine: '1.5L i-VTEC',
    mileage: '18.4 km/l',
    luggage: '2 large bags',
    features: ['Electric sunroof', 'LaneWatch camera', 'Cruise control', 'Paddle shifters', '6 airbags', 'Alexa remote'],
    location: 'MG Road, Bengaluru',
    registrationNumber: 'KA03 MC 1177',
    rating: 4.8,
    reviewCount: 84,
    available: true,
    featured: true,
  },
  {
    name: 'Mahindra Thar',
    brand: 'Mahindra',
    type: 'car',
    year: 2023,
    pricePerDay: 3800,
    description:
      'Built for weekend adventures, the Thar is a genuine 4x4 with a rugged diesel engine and an iconic silhouette. Removable roof panels and high ground clearance make it a favourite for hill trips. Off-road guidance is available on request.',
    images: [
      '/images/vehicles/mahindra-thar-1.jpg',
      '/images/vehicles/mahindra-thar-2.jpg',
      '/images/vehicles/mahindra-thar-3.jpg',
    ],
    seats: 4,
    transmission: 'Manual',
    fuelType: 'Diesel',
    engine: '2.2L mHawk Diesel',
    mileage: '15.2 km/l',
    luggage: '1 large bag',
    features: ['4x4 low range', 'Removable roof', 'Hill hold', 'Touchscreen', 'Washable interior', 'Snorkel ready'],
    location: 'Whitefield, Bengaluru',
    registrationNumber: 'KA51 MT 6612',
    rating: 4.7,
    reviewCount: 73,
    available: true,
    featured: true,
  },
  {
    name: 'Maruti Swift',
    brand: 'Maruti Suzuki',
    type: 'car',
    year: 2022,
    pricePerDay: 1800,
    description:
      'A light, efficient hatchback that is easy to park and economical on fuel. Perfect for city errands and short getaways, with Apple CarPlay, a rear camera and a boot that fits a weekend bag. Great value for students and first-time renters.',
    images: [
      '/images/vehicles/maruti-swift-1.jpg',
      '/images/vehicles/maruti-swift-2.jpg',
      '/images/vehicles/maruti-swift-3.jpg',
    ],
    seats: 5,
    transmission: 'Manual',
    fuelType: 'Petrol',
    engine: '1.2L Dualjet',
    mileage: '22.5 km/l',
    luggage: '1 large bag',
    features: ['Apple CarPlay', 'Rear camera', 'Hill hold', 'Keyless entry', 'Dual airbags', 'USB charging'],
    location: 'Jayanagar, Bengaluru',
    registrationNumber: 'KA05 SW 3092',
    rating: 4.7,
    reviewCount: 142,
    available: true,
    featured: true,
  },
  {
    name: 'Tata Nexon EV',
    brand: 'Tata',
    type: 'car',
    year: 2023,
    pricePerDay: 2500,
    description:
      'A practical electric SUV with a 40.5 kWh battery, quick charging support and a quiet cabin. Ideal for daily city use with zero tailpipe emissions. Charging cables and a charge-point guide are included with every booking.',
    images: [
      '/images/vehicles/tata-nexon-1.jpg',
      '/images/vehicles/tata-nexon-2.jpg',
      '/images/vehicles/tata-nexon-3.jpg',
    ],
    seats: 5,
    transmission: 'Automatic',
    fuelType: 'Electric',
    engine: '40.5 kWh battery',
    mileage: '465 km range',
    luggage: '2 large bags',
    features: ['Fast charging', 'Electric sunroof', 'Auto climate', 'Regen braking', 'Connected car app', '6 airbags'],
    location: 'Electronic City, Bengaluru',
    registrationNumber: 'KA01 EV 8801',
    rating: 4.8,
    reviewCount: 67,
    available: true,
    featured: true,
  },
  {
    name: 'Royal Enfield Classic 350',
    brand: 'Royal Enfield',
    type: 'bike',
    year: 2023,
    pricePerDay: 1100,
    description:
      'The definitive thumper. The Classic 350 combines retro styling with a modern, refined 349cc engine and dual-channel ABS. Popular for weekend rides on the Nandi Hills route. Two helmets are included with every booking.',
    images: [
      '/images/vehicles/royal-enfield-classic-1.jpg',
      '/images/vehicles/royal-enfield-classic-2.jpg',
      '/images/vehicles/royal-enfield-classic-3.jpg',
    ],
    seats: 2,
    transmission: 'Manual',
    fuelType: 'Petrol',
    engine: '349cc J-Series',
    mileage: '35 km/l',
    luggage: '1 saddle bag',
    features: ['Dual-channel ABS', 'Tripper navigation', 'USB charging', '2 helmets', 'Saree guard', 'Roadside assist'],
    location: 'Indiranagar, Bengaluru',
    registrationNumber: 'KA01 RE 2210',
    rating: 4.9,
    reviewCount: 211,
    available: true,
    featured: true,
  },
  {
    name: 'KTM 390 Duke',
    brand: 'KTM',
    type: 'bike',
    year: 2023,
    pricePerDay: 1400,
    description:
      'A sharp, lightweight street bike with a 398cc engine and track-tuned suspension. Built for experienced riders who want quick acceleration and confident cornering. A valid two-wheeler licence and riding gear are mandatory.',
    images: [
      '/images/vehicles/ktm-390-duke-1.jpg',
      '/images/vehicles/ktm-390-duke-2.jpg',
      '/images/vehicles/ktm-390-duke-3.jpg',
    ],
    seats: 2,
    transmission: 'Manual',
    fuelType: 'Petrol',
    engine: '398.6cc LC4',
    mileage: '28 km/l',
    luggage: 'Backpack only',
    features: ['Quickshifter+', 'Cornering ABS', 'TFT display', 'Supermoto mode', '2 helmets', 'Riding gear add-on'],
    location: 'Koramangala, Bengaluru',
    registrationNumber: 'KA05 KT 7714',
    rating: 4.8,
    reviewCount: 89,
    available: false,
    featured: false,
  },
  {
    name: 'Yamaha R15 V4',
    brand: 'Yamaha',
    type: 'bike',
    year: 2023,
    pricePerDay: 900,
    description:
      'A fully-faired sport bike with VVA technology and a slipper clutch. Light enough for daily rides, sporty enough for Sunday morning runs. Helmets are included, and we recommend riding gloves for longer trips.',
    images: [
      '/images/vehicles/yamaha-r15-1.jpg',
      '/images/vehicles/yamaha-r15-2.jpg',
      '/images/vehicles/yamaha-r15-3.jpg',
    ],
    seats: 2,
    transmission: 'Manual',
    fuelType: 'Petrol',
    engine: '155cc VVA',
    mileage: '45 km/l',
    luggage: 'Backpack only',
    features: ['Traction control', 'Quickshifter', 'Dual-channel ABS', 'USD forks', '2 helmets', 'Roadside assist'],
    location: 'HSR Layout, Bengaluru',
    registrationNumber: 'KA05 YM 5540',
    rating: 4.7,
    reviewCount: 156,
    available: true,
    featured: true,
  },
  {
    name: 'TVS Ntorq 125',
    brand: 'TVS',
    type: 'scooter',
    year: 2023,
    pricePerDay: 450,
    description:
      'A sporty 125cc scooter with a digital console, navigation and generous under-seat storage. The quickest way through Bengaluru traffic, and easy to park. Two helmets are included in the rental.',
    images: [
      '/images/vehicles/tvs-ntorq-1.jpg',
      '/images/vehicles/tvs-ntorq-2.jpg',
      '/images/vehicles/tvs-ntorq-3.jpg',
    ],
    seats: 2,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    engine: '124.8cc',
    mileage: '45 km/l',
    luggage: 'Under-seat storage',
    features: ['Turn-by-turn nav', 'Digital cluster', 'USB charger', 'External fuel lid', '2 helmets', 'Saree guard'],
    location: 'Jayanagar, Bengaluru',
    registrationNumber: 'KA05 TV 9931',
    rating: 4.6,
    reviewCount: 103,
    available: true,
    featured: false,
  },
  {
    name: 'Honda Activa 6G',
    brand: 'Honda',
    type: 'scooter',
    year: 2023,
    pricePerDay: 400,
    description:
      "India's most trusted automatic scooter, kept in meticulous condition. Smooth, quiet and simple to ride, with a large floorboard and reliable braking. Ideal for quick city commutes and campus runs.",
    images: [
      '/images/vehicles/honda-activa-2.jpg',
      '/images/vehicles/honda-activa-1.jpg',
      '/images/vehicles/honda-activa-3.jpg',
    ],
    seats: 2,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    engine: '109.5cc eSP',
    mileage: '50 km/l',
    luggage: 'Under-seat storage',
    features: ['Silent start', 'External fuel lid', 'LED headlamp', '2 helmets', 'Saree guard', 'Mobile holder'],
    location: 'MG Road, Bengaluru',
    registrationNumber: 'KA03 HA 4456',
    rating: 4.7,
    reviewCount: 189,
    available: true,
    featured: false,
  },
  {
    name: 'Ola S1 Pro',
    brand: 'Ola Electric',
    type: 'scooter',
    year: 2023,
    pricePerDay: 650,
    description:
      'A connected electric scooter with impressive acceleration and a 195 km claimed range. Three ride modes, reverse assist and a digital dashboard make city travel effortless. Charger included; pickup is from our HSR Layout hub.',
    images: [
      '/images/vehicles/ola-s1-1.jpg',
      '/images/vehicles/ola-s1-2.jpg',
      '/images/vehicles/ola-s1-3.jpg',
    ],
    seats: 2,
    transmission: 'Automatic',
    fuelType: 'Electric',
    engine: '4 kWh battery',
    mileage: '195 km range',
    luggage: 'Under-seat storage',
    features: ['3 ride modes', 'Reverse assist', 'Touchscreen dash', 'Fast charging', '2 helmets', 'Charger included'],
    location: 'HSR Layout, Bengaluru',
    registrationNumber: 'KA01 OL 2205',
    rating: 4.6,
    reviewCount: 74,
    available: true,
    featured: true,
  },
];

const run = async () => {
  await connectDB();

  console.log('Clearing existing users, vehicles and bookings...');
  await Promise.all([User.deleteMany({}), Vehicle.deleteMany({}), Booking.deleteMany({})]);

  const admin = await User.create({
    name: 'Arjun Mehta',
    email: 'admin@velorent.in',
    password: 'Admin@123',
    phone: '9845012001',
    college: 'VeloRent Operations',
    usn: 'ADMIN001',
    role: 'admin',
  });

  const demo = await User.create({
    name: 'Riya Sharma',
    email: 'demo@velorent.in',
    password: 'Demo@123',
    phone: '9845012002',
    college: 'RV College of Engineering',
    usn: '1RV21CS045',
    role: 'user',
  });

  const kabir = await User.create({
    name: 'Kabir Nair',
    email: 'kabir@example.com',
    password: 'User@123',
    phone: '9845012003',
    college: 'PES University',
    usn: '1PE21EE102',
    role: 'user',
  });

  await User.create({
    name: 'Ananya Rao',
    email: 'ananya@example.com',
    password: 'User@123',
    phone: '9845012004',
    college: 'BMS College of Engineering',
    usn: '1BM21IS078',
    role: 'user',
  });

  const createdVehicles = await Vehicle.create(vehicles);
  const byName = (name) => createdVehicles.find((vehicle) => vehicle.name === name);

  console.log(`Seeded ${createdVehicles.length} vehicles and 4 users.`);

  const makeBooking = async ({
    ref,
    user,
    vehicle,
    pickupOffset,
    returnOffset,
    pickupLocation,
    dropLocation,
    status,
    notes = '',
    cancelReason = '',
    createdAtOffset,
  }) => {
    const pickupDate = dateOffset(pickupOffset);
    const returnDate = dateOffset(returnOffset);
    const totalDays = Math.round((returnDate - pickupDate) / (24 * 60 * 60 * 1000));
    const booking = new Booking({
      bookingRef: ref,
      user: user._id,
      vehicle: vehicle._id,
      pickupDate,
      returnDate,
      pickupLocation,
      dropLocation,
      totalDays,
      pricePerDay: vehicle.pricePerDay,
      totalAmount: totalDays * vehicle.pricePerDay,
      status,
      notes,
      ...(status === 'cancelled' ? { cancelledAt: new Date(), cancelReason } : {}),
    });
    booking.createdAt = dateOffset(createdAtOffset);
    booking.updatedAt = dateOffset(createdAtOffset);
    await booking.save({ timestamps: false });
  };

  await makeBooking({
    ref: 'VR-8F2K1A-1042',
    user: demo,
    vehicle: byName('Toyota Fortuner'),
    pickupOffset: -18,
    returnOffset: -14,
    pickupLocation: 'Indiranagar, Bengaluru',
    dropLocation: 'Kempegowda Airport, Bengaluru',
    status: 'completed',
    notes: 'Airport drop requested for 6:00 AM.',
    createdAtOffset: -21,
  });

  await makeBooking({
    ref: 'VR-3M9X2B-2851',
    user: demo,
    vehicle: byName('Royal Enfield Classic 350'),
    pickupOffset: -1,
    returnOffset: 2,
    pickupLocation: 'Indiranagar, Bengaluru',
    dropLocation: 'Indiranagar, Bengaluru',
    status: 'active',
    notes: 'Two helmets requested.',
    createdAtOffset: -4,
  });

  await makeBooking({
    ref: 'VR-7Q4P5C-3364',
    user: demo,
    vehicle: byName('Tata Nexon EV'),
    pickupOffset: 6,
    returnOffset: 9,
    pickupLocation: 'Electronic City, Bengaluru',
    dropLocation: 'Electronic City, Bengaluru',
    status: 'confirmed',
    notes: 'Need the portable charger in the boot.',
    createdAtOffset: -2,
  });

  await makeBooking({
    ref: 'VR-1H8R3D-4710',
    user: demo,
    vehicle: byName('Honda Activa 6G'),
    pickupOffset: 10,
    returnOffset: 12,
    pickupLocation: 'MG Road, Bengaluru',
    dropLocation: 'MG Road, Bengaluru',
    status: 'cancelled',
    cancelReason: 'Travel plans changed.',
    createdAtOffset: -1,
  });

  await makeBooking({
    ref: 'VR-6T2N9E-5183',
    user: kabir,
    vehicle: byName('Mahindra Thar'),
    pickupOffset: 2,
    returnOffset: 5,
    pickupLocation: 'Whitefield, Bengaluru',
    dropLocation: 'Whitefield, Bengaluru',
    status: 'confirmed',
    notes: 'Weekend trip to Coorg.',
    createdAtOffset: -3,
  });

  await makeBooking({
    ref: 'VR-5C7V4F-6297',
    user: kabir,
    vehicle: byName('Maruti Swift'),
    pickupOffset: -40,
    returnOffset: -37,
    pickupLocation: 'Jayanagar, Bengaluru',
    dropLocation: 'Jayanagar, Bengaluru',
    status: 'completed',
    createdAtOffset: -43,
  });

  await makeBooking({
    ref: 'VR-9B1W6G-7405',
    user: demo,
    vehicle: byName('Ola S1 Pro'),
    pickupOffset: -70,
    returnOffset: -68,
    pickupLocation: 'HSR Layout, Bengaluru',
    dropLocation: 'HSR Layout, Bengaluru',
    status: 'completed',
    createdAtOffset: -72,
  });

  await makeBooking({
    ref: 'VR-4D6Y8J-8519',
    user: kabir,
    vehicle: byName('Hyundai Creta'),
    pickupOffset: 12,
    returnOffset: 15,
    pickupLocation: 'Koramangala, Bengaluru',
    dropLocation: 'Koramangala, Bengaluru',
    status: 'confirmed',
    createdAtOffset: -5,
  });

  console.log('Seeded 8 bookings.');

  console.log('\n----------------------------------------');
  console.log('Demo accounts');
  console.log('Admin : admin@velorent.in / Admin@123');
  console.log('User  : demo@velorent.in  / Demo@123');
  console.log('User  : kabir@example.com / User@123');
  console.log('----------------------------------------\n');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Seed failed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
