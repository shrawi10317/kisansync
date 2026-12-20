# KisanSync

**A Smart, Capacity-Aware Farmer Procurement Scheduling and Dynamic Queue Management System.**

*From token-based scheduling to intelligent procurement coordination.*

Problem statement: SIH26032, Farmer Procurement Scheduling and Status Tracking
(Ministry of Consumer Affairs, Food & Public Distribution).

This is an academic prototype. It is not integrated with any government system.
All sample data is demo data.

## Tech stack

- **Client:** React (Vite), JavaScript, Tailwind CSS v4, React Router, Axios, Lucide React
- **Server:** Node.js, Express (ES modules), Mongoose, JWT, bcryptjs, Zod, Socket.IO (Phase 5)
- **Database:** MongoDB Atlas (replica set, required for transactions)

## Folder structure

```text
kisansync/
├── client/   React app (src/pages, components, context, routes, services, utils)
├── server/   Express API (src/config, models, routes, controllers, middleware,
│             auth, utils, services, queue_engine, notifications, sockets)
│   ├── seed/    demo data scripts
│   └── tests/   test scripts
└── README.md
```

## Setup

Requires Node.js 20.19+ and a MongoDB Atlas cluster.

### Server

```powershell
cd server
npm install
copy .env.example .env
```

Edit `server/.env` and fill in your own values:

| Variable | Description |
|---|---|
| PORT | API port (default 5000) |
| MONGODB_URI | Atlas connection string, including the `/kisansync` database name |
| JWT_SECRET | Long random string |
| JWT_EXPIRES_IN | Token lifetime, e.g. `1d` |
| CLIENT_URL | Client origin, `http://localhost:5173` |

Never commit `.env`.

```powershell
npm run seed:users
npm run dev
```

### Client

```powershell
cd client
npm install
copy .env.example .env
npm run dev
```

`client/.env` needs `VITE_API_URL=http://localhost:5000/api`.

## Demo accounts (development only)

| Role | Login page | Login ID | Password |
|---|---|---|---|
| Admin | /admin/login | admin@kisansync.demo | Admin@12345 |
| Officer | /officer/login | officer@kisansync.demo | Officer@12345 |
| Farmer | /login | register at /register | |

Change or remove these accounts before any use outside local development.

## API (implemented)

| Method | Path | Access |
|---|---|---|
| GET | /api/health | public |
| POST | /api/auth/register | public (farmer) |
| POST | /api/auth/login | public (farmer) |
| POST | /api/auth/officer/login | public (officer) |
| POST | /api/auth/admin/login | public (admin) |
| GET | /api/auth/me | any logged-in user |
| POST | /api/auth/logout | any logged-in user |

## Status

**Phase 1 complete:** project setup, MongoDB connection, user models, JWT
authentication, role-based authorization (verified for all roles), and client
login/registration with protected routes.

**Pending:** centres and map (Phase 2), booking and tokens (3), officer
dashboard and queue engine (4), real-time, notifications, procurement and
payments (5), admin, reports and final testing (6). Dashboards are currently
placeholders. The landing page is minimal, and forgot-password is not implemented.

## Known limitations

- Logout discards the token on the client. Tokens are not revoked server-side.
- SMS will be simulated until a provider is configured.