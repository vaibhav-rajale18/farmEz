<div align="center">
 
<img src="./assets/banner.svg" alt="FarmEZ banner" width="100%" />
 
Buy farm inputs, sell harvests directly, track mandi prices, plan around the weather, and manage farm profits in one place.
 
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express.js-REST_API-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-UI-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
 
[Features](#-features) • [Tech Stack](#-tech-stack) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [API](#-api-reference) • [Security](#-security)
 
</div>
 
---
 
## 📖 Overview
 
**FarmEZ** is a modular MERN monorepo that brings the everyday needs of farming into a single platform. It serves three roles (**farmers**, **buyers**, and **admins**) with strict role-based access control, atomic inventory and deal transitions, MongoDB aggregation pipelines, and adapter-backed integrations for AI chat, weather, and mandi pricing.
 
---
 
## ✨ Features
 
<table>
<tr>
<td width="33%" align="center">
<h3>🛒</h3>
<b>Marketplace</b><br/>
<sub>Search inputs, manage a cart, check out and review</sub>
</td>
<td width="33%" align="center">
<h3>🤝</h3>
<b>Harvest Exchange</b><br/>
<sub>List produce, negotiate offers and close deals</sub>
</td>
<td width="33%" align="center">
<h3>🤖</h3>
<b>AI Krishi Assistant</b><br/>
<sub>Crop-aware chat in English, Hindi and Marathi</sub>
</td>
</tr>
<tr>
<td width="33%" align="center">
<h3>📈</h3>
<b>Mandi Analytics</b><br/>
<sub>Price trends, comparisons and spread tables</sub>
</td>
<td width="33%" align="center">
<h3>🌦️</h3>
<b>Weather Advisories</b><br/>
<sub>District forecasts with farming advice</sub>
</td>
<td width="33%" align="center">
<h3>💰</h3>
<b>Farm P&amp;L</b><br/>
<sub>Expenses, revenue and crop-wise profit</sub>
</td>
</tr>
</table>
 
<details>
<summary><b>🛒 Agri-Inputs Marketplace</b></summary>
<br>
 
- Paginated catalog with category, crop, and price filters plus sorting
- Server-backed cart with stock limits and a slide-over drawer
- Atomic stock decrements at checkout (`409 CONFLICT` on insufficient inventory)
- Product reviews with aggregated ratings
- Order history and admin status controls
 
</details>
 
<details>
<summary><b>🤝 Direct Harvest Exchange</b></summary>
<br>
 
- Harvest listings with variety, grade, district, harvest window, and expected price
- Buyer offers with inline farmer and buyer negotiation
- Atomic quantity updates, automatic `sold` status, and deal creation on acceptance
 
</details>
 
<details>
<summary><b>🤖 AI Krishi Assistant</b></summary>
<br>
 
- Multiple chat sessions with rename, delete confirmation, and feedback
- Support for English (`en`), Hindi (`hi`), and Marathi (`mr`)
- Pluggable AI provider with a deterministic fallback in `auto` and `mock` modes
- Safe Markdown rendering without `dangerouslySetInnerHTML`
 
</details>
 
<details>
<summary><b>📈 Mandi Prices and 🌦️ Weather</b></summary>
<br>
 
- 490 seeded Maharashtra price records covering 35 days
- **Markets:** Lasalgaon, Pune, Nashik, Akola, Latur, Kolhapur
- **Crops:** Onion, Soybean, Wheat, Cotton, Grapes, Sugarcane
- Interactive 7-day, 30-day, and 90-day trend charts
- Open-Meteo forecasts with 30-minute caching and Maharashtra fallbacks
 
</details>
 
<details>
<summary><b>💰 Farm P&L Dashboard</b></summary>
<br>
 
- Season-wise expense and revenue ledgers with ownership checks
- One-click revenue sync from confirmed deals, protected against duplicates
- Monthly cashflow chart, category breakdown, and crop-wise P&L
- Formula-safe CSV export
 
</details>
 
---
 
## 🧰 Tech Stack
 
| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS, Zustand, Recharts |
| **Backend** | Node.js, Express, Zod |
| **Database** | MongoDB (Atlas or local), Mongoose |
| **Authentication** | JWT access tokens, rotating `HttpOnly` refresh cookies |
| **Integrations** | Open-Meteo, pluggable AI chat API |
 
---
 
## 🏗 Architecture
 
```mermaid
flowchart LR
    A[React Client] -->|REST API| B[Express Server]
    B --> C[(MongoDB)]
    B --> D[AI Chat API]
    B --> E[Open-Meteo]
    classDef app fill:#166534,stroke:#84cc16,color:#fff
    classDef ext fill:#365314,stroke:#a3e635,color:#fff
    class A,B app
    class C,D,E ext
```
 
```text
farmEz/
├── client/                 # React + Vite frontend
│   └── src/
│       ├── components/     # AppShell, WeatherWidget, SafeMarkdown, UI kit
│       ├── lib/            # API client with silent token refresh
│       ├── pages/          # Application screens
│       └── services/       # Frontend API modules
├── server/                 # Express backend
│   └── src/
│       ├── config/         # Environment validation and database connection
│       ├── controllers/    # Request handlers
│       ├── middleware/     # Auth, roles, validation, error handling
│       ├── models/         # Mongoose schemas and indexes
│       ├── routes/         # Routers under /api/*
│       ├── schemas/        # Zod schemas
│       ├── scripts/        # Database seeding
│       ├── services/       # AI, mandi, and weather services
│       └── utils/          # Cookie, JWT, and regex helpers
├── package.json
└── README.md
```
 
---
 
## 🚀 Getting Started
 
### Prerequisites
 
- Node.js `v18` or higher
- A MongoDB Atlas cluster or local MongoDB instance
 
### 1. Clone and install
 
```bash
git clone https://github.com/vaibhav-rajale18/farmEz.git
cd farmEz
npm --prefix server install
npm --prefix client install
```
 
### 2. Configure environment variables
 
```bash
cp -n server/.env.example server/.env
```
 
Then set `MONGO_URI`, both JWT secrets and `SEED_ADMIN_PASSWORD` in `server/.env`.
 
### 3. Seed the database
 
```bash
npm --prefix server run seed
```
 
### 4. Run the app
 
```bash
# Terminal 1: Backend (http://localhost:5000)
npm --prefix server run dev
 
# Terminal 2: Frontend (http://localhost:5173)
npm --prefix client run dev
```
 
---
 
## 🔌 API Reference
 
| Module | Base Route | Highlights |
| :--- | :--- | :--- |
| Auth | `/api/auth` | Register, login, token refresh, logout |
| Marketplace | `/api/products`, `/api/categories` | Search, pagination, reviews |
| Cart and Orders | `/api/cart`, `/api/orders` | Stock checks, checkout, order lifecycle |
| Harvest Exchange | `/api/produce`, `/api/offers`, `/api/deals` | Listings, negotiation, deals |
| AI Assistant | `/api/ai` | Sessions, replies, feedback, status |
| Mandi Analytics | `/api/mandi` | `/prices`, `/trends`, `/compare`, `/crops` |
| Weather | `/api/weather` | District forecast and advisory |
| Finances | `/api/finances` | Expense and revenue CRUD, summary, deal sync |
 
Errors follow a consistent format:
 
```json
{ "success": false, "message": "Description of the error", "code": "ERROR_CODE" }
```
 
---
 
## 🔒 Security
 
- **Sessions:** Short-lived access tokens held in memory, with `HttpOnly`, `SameSite` refresh cookies (`Secure` in production)
- **HTTP hardening:** Helmet, CORS allowlist, rate limiting, and a `1mb` JSON body limit
- **Injection defense:** Zod validation, MongoDB query sanitization, and escaped regular expressions
- **Privacy:** Farmer phone numbers are removed from public produce endpoints
- **Safe redirects and exports:** Relative-only login redirects and CSV formula neutralization
- **Secrets:** `.env` files are excluded from version control
 
---
 
<div align="center">
 
**Built by [Vaibhav Rajale](https://github.com/vaibhav-rajale18)**
 
 
</div>
 
<img src="./assets/footer.svg" alt="" width="100%" />
 
