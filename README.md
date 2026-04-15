# Milk Delivery Manager
A responsive milk delivery management website for a small dairy business.

## Features
- Dashboard (today’s milk sold, today’s revenue, active customers, pending payments)
- Customer management (add/edit/delete)
- Daily milk tracking (auto quantity per customer + manual adjustments)
- Billing & payments
  - Monthly billing period
  - Auto-calculated invoices (to-date while month is open; final when closed)
  - Payment history (paid/partial/pending)
- Reports (daily, monthly, pending payments, customer summary)

## Tech stack
- Next.js (App Router) + TypeScript
- Tailwind CSS
- MongoDB + Mongoose

## 1) Prerequisites
- Node.js installed
- MongoDB connection string (local MongoDB or MongoDB Atlas)

## 2) Install
```bash
npm install
```

## 3) Configure environment
Create a `.env.local` file in the project root (copy from `.env.example`).

Required variables:
- `MONGODB_URI`

## 4) Seed dummy data (optional)
```bash
npm run seed
```
This will insert a few sample customers, a couple delivery overrides, and sample invoices/payments.

## 5) Run locally (hot reload)
```bash
npm run dev
```
Open `http://localhost:3000`.

## Folder structure (high level)
- `src/app` – Next.js pages + API routes
- `src/models` – Mongoose schemas
- `src/lib` – database + billing utilities
- `scripts` – seed scripts

## Notes
- Billing periods are monthly. The system maintains history (past invoices & payments remain in MongoDB).
- Deleting a customer is a soft-delete (`isDeleted=true`) so historical invoices/payments remain intact.
