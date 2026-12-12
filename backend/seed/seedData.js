const fs = require('fs');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { generateInvoiceNumber, generateInvoicePdf, INVOICES_DIR } = require('../utils/invoiceGenerator');

dotenv.config();

const addDaysUtc = (baseDate, days) => {
  const d = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const vehiclesTemplates = [
  {
    name: 'Honda Civic Touring',
    brand: 'Honda',
    modelYear: 2025,
    category: 'car',
    pricePerDay: 2400,
    image: '/images/vehicles/car-civic.jpg',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 5,
    engineSpec: '1.5L VTEC Turbo',
    mileage: '17 km/l',
    location: 'Indiranagar Central Hub',
    registrationNumber: 'KA01MD1042',
    description:
      'Refined compact executive sedan built for smooth highway cruising, campus events, and comfortable city commutes with adaptive cruise control and Apple CarPlay.',
    features: ['Apple CarPlay & Android Auto', 'Dual-Zone Climate Control', 'Rearview Camera', '6 Airbags', 'Cruise Control'],
    isAvailable: true,
    isFeatured: true,
    rating: 4.9,
    ownerIndex: 0,
  },
  {
    name: 'Hyundai Creta SX',
    brand: 'Hyundai',
    modelYear: 2025,
    category: 'car',
    pricePerDay: 2800,
    image: '/images/vehicles/car-creta.jpg',
    fuelType: 'Diesel',
    transmission: 'Automatic',
    seats: 5,
    engineSpec: '1.5L CRDi',
    mileage: '19 km/l',
    location: 'Koramangala Hub',
    registrationNumber: 'KA03MD2289',
    description:
      'Spacious urban SUV with panoramic sunroof, ventilated front seats, and generous luggage capacity ideal for weekend road trips and group travel.',
    features: ['Panoramic Sunroof', 'Ventilated Seats', '360° Camera', 'Wireless Charging', 'ABS + ESC'],
    isAvailable: true,
    isFeatured: true,
    rating: 4.8,
    ownerIndex: 0,
  },
  {
    name: 'Maruti Suzuki Swift RS',
    brand: 'Suzuki',
    modelYear: 2024,
    category: 'car',
    pricePerDay: 1650,
    image: '/images/vehicles/car-swift.jpg',
    fuelType: 'Petrol',
    transmission: 'Manual',
    seats: 5,
    engineSpec: '1.2L Z-Series',
    mileage: '23 km/l',
    location: 'RV Campus Gate Hub',
    registrationNumber: 'KA05MD4110',
    description:
      'Nimble, fuel-efficient hatchback perfect for tight city lanes, daily college runs, and budget-friendly weekend getaways.',
    features: ['Touchscreen Infotainment', 'Keyless Entry', 'Dual Airbags', 'High Fuel Efficiency', 'USB Fast Charge'],
    isAvailable: true,
    isFeatured: false,
    rating: 4.6,
    ownerIndex: 1,
  },
  {
    name: 'MG ZS EV Exclusive',
    brand: 'MG',
    modelYear: 2025,
    category: 'car',
    pricePerDay: 3100,
    image: '/images/vehicles/car-ev.jpg',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 5,
    engineSpec: '50.3 kWh Battery',
    mileage: '460 km / charge',
    location: 'Whitefield Tech Hub',
    registrationNumber: 'KA53MD9081',
    description:
      'Zero-emission electric crossover offering whisper-quiet cabin comfort, instant torque, and complimentary fast-charging access at partner stations.',
    features: ['Fast Charging Cable Included', 'Regenerative Braking', 'ADAS Level 2', 'Digital Cockpit', 'Air Purifier'],
    isAvailable: true,
    isFeatured: true,
    rating: 4.9,
    ownerIndex: 1,
  },
  {
    name: 'Royal Enfield Classic 350',
    brand: 'Royal Enfield',
    modelYear: 2024,
    category: 'bike',
    pricePerDay: 950,
    image: '/images/vehicles/bike-classic.jpg',
    fuelType: 'Petrol',
    transmission: 'Manual',
    seats: 2,
    engineSpec: '349cc J-Series',
    mileage: '35 km/l',
    location: 'Indiranagar Central Hub',
    registrationNumber: 'KA01MD7731',
    description:
      'Timeless cruiser motorcycle delivering iconic thump, relaxed ergonomics, and rock-solid stability for scenic highway rides.',
    features: ['Dual-Channel ABS', 'Tripper Navigation', '2 ISI Helmets Included', 'Phone Mount', 'USB Charging Port'],
    isAvailable: true,
    isFeatured: true,
    rating: 4.8,
    ownerIndex: 0,
  },
  {
    name: 'Yamaha MT-15 Streetfighter',
    brand: 'Yamaha',
    modelYear: 2025,
    category: 'bike',
    pricePerDay: 850,
    image: '/images/vehicles/bike-duke.jpg',
    fuelType: 'Petrol',
    transmission: 'Manual',
    seats: 2,
    engineSpec: '155cc Liquid-Cooled VVA',
    mileage: '45 km/l',
    location: 'Koramangala Hub',
    registrationNumber: 'KA03MD5542',
    description:
      'Lightweight streetfighter engineered with crisp handling, upside-down forks, and responsive mid-range punch for agile urban riding.',
    features: ['Traction Control', 'USD Front Forks', 'Slipper Clutch', 'LED Projector Headlamp', '1 Helmet Included'],
    isAvailable: true,
    isFeatured: false,
    rating: 4.7,
    ownerIndex: 0,
  },
  {
    name: 'Yamaha R15 V4 Sport',
    brand: 'Yamaha',
    modelYear: 2025,
    category: 'bike',
    pricePerDay: 1100,
    image: '/images/vehicles/bike-r15.jpg',
    fuelType: 'Petrol',
    transmission: 'Manual',
    seats: 2,
    engineSpec: '155cc VVA Track-Tuned',
    mileage: '42 km/l',
    location: 'RV Campus Gate Hub',
    registrationNumber: 'KA05MD8820',
    description:
      'Aerodynamic supersport motorcycle featuring quick-shifter, dual-channel ABS, and sculpted riding posture for enthusiasts.',
    features: ['Quick Shifter', 'Dual-Channel ABS', 'Track/Street Mode', 'Full Fairing Aero', 'Full-Face Helmet Included'],
    isAvailable: true,
    isFeatured: true,
    rating: 4.9,
    ownerIndex: 1,
  },
  {
    name: 'Honda Activa 6G Smart',
    brand: 'Honda',
    modelYear: 2025,
    category: 'scooter',
    pricePerDay: 450,
    image: '/images/vehicles/scooter-activa.jpg',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 2,
    engineSpec: '109.5cc eSP',
    mileage: '52 km/l',
    location: 'RV Campus Gate Hub',
    registrationNumber: 'KA05MD1190',
    description:
      'Dependable everyday automatic scooter with silent start, generous under-seat storage, and effortless maneuverability across campus and city streets.',
    features: ['Smart Key Ignition', 'Under-Seat Helmet Storage', 'Silent ACG Start', '1 Helmet Included', 'External Fuel Fill'],
    isAvailable: true,
    isFeatured: true,
    rating: 4.7,
    ownerIndex: 0,
  },
  {
    name: 'Ather 450X Electric',
    brand: 'Ather',
    modelYear: 2025,
    category: 'scooter',
    pricePerDay: 600,
    image: '/images/vehicles/scooter-ather.jpg',
    fuelType: 'Electric',
    transmission: 'Automatic',
    seats: 2,
    engineSpec: '3.7 kWh Li-Ion',
    mileage: '150 km / charge',
    location: 'Koramangala Hub',
    registrationNumber: 'KA03MD3309',
    description:
      'Smart performance electric scooter equipped with onboard Google Maps dashboard, reverse park assist, and brisk acceleration.',
    features: ['7-Inch Touchscreen Maps', 'Warp Riding Mode', 'Park Assist Reverse', 'Ather Grid Fast Charge', '1 Helmet Included'],
    isAvailable: true,
    isFeatured: false,
    rating: 4.9,
    ownerIndex: 1,
  },
  {
    name: 'Vespa Elegante 150',
    brand: 'Vespa',
    modelYear: 2024,
    category: 'scooter',
    pricePerDay: 650,
    image: '/images/vehicles/scooter-vespa.jpg',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seats: 2,
    engineSpec: '149.5cc 3V Tech',
    mileage: '44 km/l',
    location: 'Indiranagar Central Hub',
    registrationNumber: 'KA01MD6014',
    description:
      'Steel-monocoque urban cruiser pairing timeless Italian silhouette with refined 150cc smoothness for weekend cafe hops and city errands.',
    features: ['Monocoque Steel Body', 'Front Disc ABS', 'Chrome Trim Package', 'USB Charger', '1 Open-Face Helmet'],
    isAvailable: true,
    isFeatured: false,
    rating: 4.8,
    ownerIndex: 0,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    if (fs.existsSync(INVOICES_DIR)) {
      fs.rmSync(INVOICES_DIR, { recursive: true, force: true });
    }

    await Booking.deleteMany({});
    await Vehicle.deleteMany({});
    await User.deleteMany({});

    const adminUser = await User.create({
      name: 'Vikram Rao',
      email: 'admin@metrodrive.com',
      password: 'Password123!',
      phone: '+91 98450 11223',
      collegeName: 'MetroDrive Fleet HQ',
      usn: 'ADMIN001',
      city: 'Bengaluru',
      role: 'admin',
    });

    const ownerOne = await User.create({
      name: 'Karthik Gowda',
      email: 'karthik@owner.com',
      password: 'Password123!',
      phone: '+91 98802 33445',
      collegeName: 'Indiranagar Partner Fleet',
      licenseNumber: 'KA01-20210088421',
      city: 'Bengaluru',
      role: 'owner',
    });

    const ownerTwo = await User.create({
      name: 'Sneha Kulkarni',
      email: 'sneha@owner.com',
      password: 'Password123!',
      phone: '+91 99164 77889',
      collegeName: 'Whitefield EV & Campus Fleet',
      licenseNumber: 'KA03-20200044192',
      city: 'Bengaluru',
      role: 'owner',
    });

    const studentOne = await User.create({
      name: 'Arjun Mehta',
      email: 'arjun@student.edu',
      password: 'Password123!',
      phone: '+91 99001 44556',
      collegeName: 'RV College of Engineering',
      usn: '1RV22CS042',
      city: 'Bengaluru',
      role: 'customer',
    });

    const studentTwo = await User.create({
      name: 'Priya Nair',
      email: 'priya@student.edu',
      password: 'Password123!',
      phone: '+91 97312 88990',
      collegeName: 'PES University',
      usn: 'PES1UG22CS118',
      city: 'Bengaluru',
      role: 'customer',
    });

    const owners = [ownerOne, ownerTwo];
    const vehiclesPayload = vehiclesTemplates.map(({ ownerIndex, ...rest }) => ({
      ...rest,
      owner: owners[ownerIndex]._id,
    }));

    const createdVehicles = await Vehicle.insertMany(vehiclesPayload);
    const today = addDaysUtc(new Date(), 0);

    const swift = createdVehicles.find((v) => v.name.includes('Swift'));
    const civic = createdVehicles.find((v) => v.name.includes('Civic'));
    const activa = createdVehicles.find((v) => v.name.includes('Activa'));
    const ather = createdVehicles.find((v) => v.name.includes('Ather'));
    const vespa = createdVehicles.find((v) => v.name.includes('Vespa'));
    const classic = createdVehicles.find((v) => v.name.includes('Classic'));

    const bookings = await Booking.create([
      {
        user: studentOne._id,
        vehicle: swift._id,
        owner: swift.owner,
        pickupDate: addDaysUtc(today, -10),
        returnDate: addDaysUtc(today, -7),
        totalDays: 3,
        pricePerDay: swift.pricePerDay,
        totalPrice: 3 * swift.pricePerDay,
        pickupLocation: swift.location,
        notes: 'Weekend trip to Mysuru with classmates.',
        status: 'completed',
        confirmedAt: addDaysUtc(today, -11),
      },
      {
        user: studentOne._id,
        vehicle: vespa._id,
        owner: vespa.owner,
        pickupDate: addDaysUtc(today, -1),
        returnDate: addDaysUtc(today, 2),
        totalDays: 3,
        pricePerDay: vespa.pricePerDay,
        totalPrice: 3 * vespa.pricePerDay,
        pickupLocation: vespa.location,
        notes: 'Daily commute during tech fest week.',
        status: 'confirmed',
        confirmedAt: addDaysUtc(today, -2),
      },
      {
        user: studentOne._id,
        vehicle: civic._id,
        owner: civic.owner,
        pickupDate: addDaysUtc(today, 6),
        returnDate: addDaysUtc(today, 9),
        totalDays: 3,
        pricePerDay: civic.pricePerDay,
        totalPrice: 3 * civic.pricePerDay,
        pickupLocation: civic.location,
        notes: 'Family pickup from airport and city tour.',
        status: 'confirmed',
        confirmedAt: new Date(),
      },
      {
        user: studentOne._id,
        vehicle: classic._id,
        owner: classic.owner,
        pickupDate: addDaysUtc(today, 12),
        returnDate: addDaysUtc(today, 14),
        totalDays: 2,
        pricePerDay: classic.pricePerDay,
        totalPrice: 2 * classic.pricePerDay,
        pickupLocation: classic.location,
        notes: 'Morning ride to Nandi Hills — awaiting owner approval.',
        status: 'pending',
      },
      {
        user: studentTwo._id,
        vehicle: ather._id,
        owner: ather.owner,
        pickupDate: addDaysUtc(today, 3),
        returnDate: addDaysUtc(today, 5),
        totalDays: 2,
        pricePerDay: ather.pricePerDay,
        totalPrice: 2 * ather.pricePerDay,
        pickupLocation: ather.location,
        notes: 'Campus hackathon commute.',
        status: 'pending',
      },
      {
        user: studentOne._id,
        vehicle: activa._id,
        owner: activa.owner,
        pickupDate: addDaysUtc(today, 18),
        returnDate: addDaysUtc(today, 20),
        totalDays: 2,
        pricePerDay: activa.pricePerDay,
        totalPrice: 2 * activa.pricePerDay,
        pickupLocation: activa.location,
        notes: 'Cancelled due to schedule change.',
        status: 'cancelled',
      },
    ]);

    // Auto-generate PDF invoices for confirmed & completed seeded bookings
    for (const b of bookings) {
      if (['confirmed', 'completed'].includes(b.status)) {
        b.invoiceNumber = generateInvoiceNumber(b._id);
        const populated = await Booking.findById(b._id)
          .populate('vehicle')
          .populate('user')
          .populate('owner');
        const pdfRes = await generateInvoicePdf(populated);
        b.invoiceGenerated = true;
        b.invoicePath = pdfRes.filePath;
        await b.save();
      }
    }

    console.log('Seed completed successfully:');
    console.log(`- Admin:    ${adminUser.email} / Password123!`);
    console.log(`- Owner 1:  ${ownerOne.email} / Password123!`);
    console.log(`- Owner 2:  ${ownerTwo.email} / Password123!`);
    console.log(`- Customer: ${studentOne.email} / Password123!`);
    console.log(`- Vehicles seeded: ${createdVehicles.length}`);
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();
