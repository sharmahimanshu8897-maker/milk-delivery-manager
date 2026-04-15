# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Common commands

### Install
- `npm install`

### Run the app (dev)
- `npm run dev`
- App runs at `http://localhost:3000`

### Production build / run
- `npm run build`
- `npm run start`

### Lint
- `npm run lint`

### Seed local data (optional)
- `npm run seed`

### Tests
- No test runner is currently configured in `package.json`.

## High-level architecture

### Framework / routing
- Next.js (App Router) project.
- `src/app/page.tsx` redirects `/` → `/dashboard`.
- The main app shell layout is implemented via the route group `src/app/(app)/layout.tsx`, which wraps pages with `src/components/AppShell.tsx`.
- Primary pages live in `src/app/(app)/*/page.tsx` (dashboard, customers, deliveries, billing, reports).

### UI ↔ API data flow
- Most UI pages are client components that fetch JSON from Next.js Route Handlers under `src/app/api/**`.
- API handlers generally follow this pattern:
  - `await connectToDb()` (from `src/lib/db.ts`)
  - validate inputs with `zod` when needed
  - read/write MongoDB via Mongoose models in `src/models/*`
  - return JSON via `NextResponse.json(...)` and errors via `src/lib/http.ts` (`jsonError`)

### Data model (MongoDB / Mongoose)
- Mongoose schemas live in `src/models/*` and are re-exported from `src/models/index.ts`.
- Key collections:
  - `Customer` (`src/models/Customer.ts`): includes daily quantity/price, `startDate`, `status`, and soft-delete via `isDeleted`.
  - `DeliveryOverride` (`src/models/DeliveryOverride.ts`): per-customer per-day quantity overrides.
  - `BillingPeriod` (`src/models/BillingPeriod.ts`): monthly periods keyed by `startYmd`/`endYmd` and `isClosed`.
  - `Invoice` (`src/models/Invoice.ts`): unique per `(billingPeriodId, customerId)`; tracks `totalAmount`, `amountPaid`, `status`.
  - `Payment` (`src/models/Payment.ts`): payment history for invoices.

### Billing logic
- Date handling utilities are in `src/lib/dates.ts` (YYYY-MM-DD helpers; comparisons are kept in string form to reduce timezone surprises).
- Core billing computation lives in `src/lib/billing.ts`, which computes delivered quantity for a period by combining:
  - customer default `milkQuantityPerDay`
  - `DeliveryOverride` adjustments for specific days
  - customer `startDate` (no delivery before start)
- Monthly billing lifecycle is orchestrated primarily by the route handler(s) under `src/app/api/billing/period/**`:
  - “current period” logic ensures a period exists for the current month and upserts invoices to-date while the period is open.

### Environment configuration
- The database connection string is required via `MONGODB_URI` (see `.env.example`).
