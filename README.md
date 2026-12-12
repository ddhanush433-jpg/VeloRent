# MetroDrive — Full-Stack Vehicle Rental System

A full-stack **Vehicle Rental System** built for a React JS lab project using **React.js**, **Node.js**, **Express.js**, **MongoDB**, **JWT**, and **bcryptjs**. Users can browse cars, motorcycles, and scooters, filter by live date availability, inspect technical specifications, reserve vehicles with automatic price calculation and double-booking prevention, manage their profile & bookings, and administer the fleet from an Admin Dashboard.

---

## Project Structure

```text
React lab Part B/
├── .env.example                 # Reference environment variables for backend & frontend
├── README.md                    # Setup, API docs, and run instructions
├── backend/
│   ├── .env.example
│   ├── config/db.js             # MongoDB connection setup
│   ├── controllers/             # Auth, Vehicle, Booking, and Admin User controllers
│   ├── middleware/              # JWT protect, adminOnly, and error handlers
│   ├── models/                  # Mongoose schemas (User, Vehicle, Booking)
│   ├── routes/                  # Express REST API routes
│   ├── seed/seedData.js         # Database seeder (users, 10 vehicles, sample bookings)
│   └── server.js                # Express app entry point
└── frontend/
    ├── .env.example
    ├── public/images/vehicles/  # Real local vehicle photography assets
    └── src/
        ├── api/client.js        # Fetch wrapper with JWT header & error handling
        ├── components/          # Navbar, Footer, VehicleCard, ProtectedRoute
        ├── context/             # AuthContext for JWT session & role state
        ├── pages/               # Home, Vehicles, VehicleDetails, Login, Register,
        │                        # MyBookings, Profile, AdminDashboard
        └── utils/dateUtils.js   # UTC-safe date math & booking overlap helpers
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node.js v26.15.0)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

---

## Installation & Setup

### 1. Configure Environment Variables

Copy the example env files into `.env` in both `backend/` and `frontend/`:

**`backend/.env`**
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/metrodrive_rentals
JWT_SECRET=metrodrive_super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**`frontend/.env`**
```env
VITE_API_URL=http://localhost:5001/api
```

### 2. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Seed the MongoDB Database

Populate MongoDB with 10 vehicles (cars, bikes, scooters), sample student & admin accounts, and sample current/upcoming/previous bookings:

```bash
cd backend
npm run seed
```

### 4. Run the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5001`)**
```bash
cd backend
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`)**
```bash
cd frontend
npm run dev
```

*(Note on Windows PowerShell: if execution policy blocks `npm`, use `npm.cmd run dev`.)*

---

## Demo Accounts

After running `npm run seed`, you can sign in using the quick demo buttons on `/login` or with these credentials:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student User** | `arjun@student.edu` | `Password123!` |
| **Administrator** | `admin@metrodrive.com` | `Password123!` |

---

## Key Features Implemented

1. **Home Page (`/`)**: Sticky responsive navigation, editorial hero showcase, live date-range search dock, dynamic category cards (Cars, Bikes, Scooters), featured vehicles grid, and footer.
2. **Vehicle Listings (`/vehicles`)**: Real-time filtering by category, keyword/hub, transmission, fuel type, sort order, and **date-range availability** (excludes vehicles already reserved during selected dates).
3. **Vehicle Details (`/vehicles/:id`)**: High-resolution photography, technical specs, included features, upcoming reserved date notices, and an interactive **Booking Panel** with real-time overlap warnings and exact daily rental price calculation.
4. **Authentication (`/login`, `/register`)**: Registration with Name, Email, Phone Number, College Name, USN, and password hashing (`bcryptjs`), JWT login, logout, and protected routes (`ProtectedRoute`).
5. **User Profile (`/profile`)**: Displays and updates Name, Phone Number, College Name, USN, optional password change, and shows full Booking History with total spend.
6. **My Bookings (`/my-bookings`)**: Separates reservations into **All**, **Current**, **Upcoming**, and **Previous** tabs, with live **Cancel Booking** support that frees reserved dates immediately.
7. **Admin Dashboard (`/admin`)**: KPI overview plus three full management tabs:
   - **Vehicles**: Add, Edit, Delete, and Toggle Availability.
   - **Bookings**: View all bookings with student details and update status (`confirmed`, `completed`, `cancelled`) with overlap safety.
   - **Users**: Inspect registered users, booking counts, update roles (`user`/`admin`), and activate/suspend accounts.

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register student account & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate & return JWT |
| `GET` | `/api/auth/me` | Private | Fetch current logged-in user |
| `PUT` | `/api/auth/profile` | Private | Update profile fields / password |
| `GET` | `/api/vehicles` | Public | List vehicles with filters & date availability |
| `GET` | `/api/vehicles/:id` | Public | Get vehicle details & upcoming booked ranges |
| `POST` | `/api/vehicles` | Admin | Add new vehicle |
| `PUT` | `/api/vehicles/:id` | Admin | Update vehicle details or availability |
| `DELETE` | `/api/vehicles/:id` | Admin | Delete vehicle (blocked if active bookings exist) |
| `POST` | `/api/bookings` | Private | Create booking with server-side price & overlap check |
| `GET` | `/api/bookings/my` | Private | Fetch current user's bookings |
| `PATCH` | `/api/bookings/:id/cancel` | Private | Cancel reservation & release dates |
| `GET` | `/api/bookings` | Admin | List all bookings |
| `PATCH` | `/api/bookings/:id/status` | Admin | Update booking status |
| `GET` | `/api/users` | Admin | List all users with booking counts |
| `PATCH` | `/api/users/:id` | Admin | Update user role or active status |
