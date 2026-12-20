# Fit Station — Premium 3D Healthy Food E-Commerce & Subscription Platform

A full-stack healthy food ordering and flexible 30-day meal credit subscription platform built for **Fit Station Kitchen (Egypt)**.

## Tech Stack

- **Frontend:** React (JSX), Vite, Three.js, React Three Fiber (R3F), Drei, GSAP + ScrollTrigger, Framer Motion, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express.js, Prisma ORM, PostgreSQL (Neon-ready), JWT (separate Customer & Admin auth), bcryptjs, Zod, Multer
- **Languages:** Arabic (default, full RTL) + English toggle (full LTR) persisted across navigation

## Key Features

1. **Signature 3D Layered Burger Hero** — Interactive React Three Fiber + Drei + GSAP ScrollTrigger scroll-exploded healthy whole-grain oat burger with adaptive WebGL/mobile static commercial photography fallback.
2. **Authentic Fit Station Catalog (29 Real Meals)** — Cropped directly from the official Fit Station menus across Chicken Meals (10), Beef Meals (9), Healthy Pasta (5), and Fresh Salads (5) with database-backed nutrition and standard portion weights.
3. **Interactive Portion Customization** — `+` / `-` 100g controls for Rice (+30 EGP), Chicken (+60 EGP), Beef (+80 EGP), and Vegetables (+25 EGP). Reducing below standard portion never reduces base meal price; server re-validates all prices.
4. **Guest Checkout + Subscription Credit Redemption** — Individual orders require no account. Subscribers can redeem active 30-day meal credits across multiple orders while paying cash only for extra customizations.
5. **Manual InstaPay Verification (`01147179049`)** — Customers upload payment screenshots (`PENDING_VERIFICATION`). Subscriptions never auto-activate; only authorized admins can inspect receipts and confirm/reject payments.
6. **Separate Admin Console & Immutable Audit Logs** — KPI overview, InstaPay queue with protected receipt viewer, customer search, products/orders/plans management, and **password-reverified manual credit adjustments** logged to an immutable `AuditLog` table inside atomic PostgreSQL transactions.

## Quick Start

### 1. Configure Environment Variables

Copy `.env.example` to `server/.env` and set your **Neon PostgreSQL** `DATABASE_URL` and strong JWT secrets:

```bash
cp .env.example server/.env
```

Optional: copy `client/.env.example` to `client/.env` if hosting API on a different origin.

### 2. Install Dependencies

```bash
npm run install:all
```

*(On Windows networks with corporate TLS certificates, set `NODE_OPTIONS=--use-system-ca` before running `npm install`.)*

### 3. Generate Prisma Client, Push Schema & Seed Authentic Menu

```bash
npm run db:generate
npm --prefix server run db:push
npm run db:seed
```

Default seeded admin credentials come from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `server/.env`.

### 4. Run Development Servers

```bash
# Terminal 1 — Backend API (http://localhost:4000)
npm run dev:server

# Terminal 2 — Frontend Storefront (http://localhost:5173)
npm run dev:client
```

### 5. Build & Test

```bash
npm run test:server
npm run build
```

## External Credentials Required for Production

- **`DATABASE_URL`**: Neon PostgreSQL connection string (`postgresql://...?sslmode=require`)
- **`CUSTOMER_JWT_SECRET` / `ADMIN_JWT_SECRET`**: Independent 32+ character secrets
- **`CLOUDINARY_*` (optional)**: Configure to store payment proofs and product images in Cloudinary; defaults safely to private local `server/uploads/` when unset.
