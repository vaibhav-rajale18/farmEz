# FarmEZ — Pure MERN Stack AgriTech Platform

Production-grade foundation built strictly with **MongoDB, Express.js, React 19, Vite, Tailwind CSS, and Node.js**.

## Structure

```
farmez/
├── .env.example
├── package.json
├── server/
│   ├── .env.example
│   └── src/
│       ├── config/       (Zod-validated env, MongoDB connect with retry & graceful close)
│       ├── constants/    (Error codes, roles, languages)
│       ├── controllers/  (auth, health, user)
│       ├── middleware/   (auth, errorHandler, rateLimiter, validate)
│       ├── models/       (User with unique email/phone indexes & bcryptjs)
│       ├── routes/       (/api/health, /api/auth, /api/users)
│       ├── schemas/      (Zod validation schemas)
│       ├── scripts/      (seed.js)
│       ├── utils/        (tokens, cookies, asyncHandler)
│       ├── app.js
│       └── server.js
└── client/
    ├── .env.example
    ├── vite.config.js    (Proxies /api -> http://localhost:5000)
    └── src/
        ├── components/
        │   ├── layout/   (AppShell, AuthLayout, Logo)
        │   ├── routing/  (ProtectedRoute, RoleRoute)
        │   └── ui/       (Button, Input, Select, Card, Badge, Modal, Skeleton, EmptyState, ErrorBoundary)
        ├── lib/          (api.js with single-flight silent refresh, constants)
        ├── pages/        (Dashboard, Login, Register, Profile, Market, Admin, Unauthorized, NotFound)
        ├── schemas/      (Client Zod schemas)
        └── store/        (Zustand authStore)
```

## Quick Start

1. Copy environment templates:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Set strong values for `JWT_SECRET` and `JWT_REFRESH_SECRET` in `server/.env`.

2. Install dependencies:
   ```bash
   npm run install:all
   ```

3. Seed demo accounts (`farmer`, `buyer`, `admin`):
   ```bash
   npm run seed
   ```

   | Role   | Email                | Password      |
   | ------ | -------------------- | ------------- |
   | Farmer | `farmer@farmez.demo` | `Farmer@1234` |
   | Buyer  | `buyer@farmez.demo`  | `Buyer@1234`  |
   | Admin  | `admin@farmez.demo`  | Set via `SEED_ADMIN_PASSWORD` in `server/.env` |

4. Run development servers (separate terminals):
   ```bash
   npm run dev:server   # http://localhost:5000
   npm run dev:client   # http://localhost:5173 (proxies /api -> :5000)
   ```

5. Production client build:
   ```bash
   npm run build:client
   ```

## Unified API Error Contract

All API errors return:
```json
{
  "success": false,
  "message": "Human-readable description",
  "code": "MACHINE_READABLE_CODE"
}
```

## Endpoints

| Method | Path                 | Auth              | Description                                   |
| ------ | -------------------- | ----------------- | --------------------------------------------- |
| GET    | `/api/health`        | Public            | Service, DB status, uptime, AI config status  |
| POST   | `/api/auth/register` | Public            | Register farmer/buyer + set HTTP-only cookie  |
| POST   | `/api/auth/login`    | Public (limited)  | Authenticate + issue access & refresh tokens  |
| POST   | `/api/auth/refresh`  | Refresh Cookie    | Rotate refresh cookie + issue new access JWT  |
| POST   | `/api/auth/logout`   | Public            | Revoke current session + clear refresh cookie |
| GET    | `/api/auth/me`       | `requireAuth`     | Current authenticated user profile            |
| PATCH  | `/api/users/me`      | `requireAuth`     | Update name, phone, location, acreage, lang   |
| GET    | `/api/users/stats`   | `requireRole(admin)` | Role breakdown counts for Admin Console    |
