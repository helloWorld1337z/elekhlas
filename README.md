# GarageFlow

Production-ready single-center auto service management application with Arabic/English i18n, RTL/LTR support, Supabase auth, and full workshop workflow.

## Features

### Phase 1 — Foundation
- Next.js 16 + TypeScript + Tailwind CSS v4 + App Router
- Arabic/English bilingual with RTL/LTR layout
- Supabase auth (email/password)
- AppShell layout with sidebar navigation (17 routes)
- Profile-based role system (admin, reception, technician, inventory_manager, accountant)

### Phase 2 — Core CRUD
- Customers (add/edit/deactivate)
- Vehicles (add/edit/deactivate per customer)
- Service Types (add/edit/deactivate)
- Appointments (create, cancel, convert to job card)
- Dashboard with real-time counts

### Phase 3 — Workshop
- Job Cards (list with search + status filter)
- Job Card detail (status timeline, notes, technician assignment)
- Workshop Kanban board (New → In Progress → Waiting Parts → Ready)

### Phase 4 — Inspections & Estimates
- Inspection Templates CRUD (bilingual items)
- Digital inspection checklist (status per item, notes, photo upload to Supabase Storage)
- Estimates (create from job card, add/remove items, send to customer)
- Public customer approval portal (token-based, no auth required)

### Phase 5 — Billing & Operations
- Suppliers CRUD
- Inventory tracking (quantity, low-stock alerts)
- Expenses CRUD (categorized)
- Purchase Orders (create, status tracking, stock receiving with inventory update)
- Invoices (create from estimates, direct invoices, print/PDF, walk-in support)
- Payments (record against invoices, race-condition-safe)
- Reports (revenue/expense/profit dashboard)

## Tech Stack

| Area | Choice |
|------|--------|
| Framework | Next.js 16.2.7 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| UI Components | Custom shadcn-style (Button, Input, Card, Badge, etc.) |
| i18n | next-intl (Arabic + English) |
| Auth | Supabase Auth (email/password) |
| Database | Supabase PostgreSQL (29+ tables, 75+ RLS policies) |
| Storage | Supabase Storage (inspection photos) |
| Validation | Zod |
| Hosting | Vercel-ready |

## Getting Started

```bash
npm install
cp .env.local.example .env.local  # Add Supabase credentials
npm run dev
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full setup instructions.

## Project Structure

```
src/
├── app/[lang]/           # Route pages (dashboard, customers, invoices, etc.)
├── components/
│   ├── layout/           # AppShell, Sidebar
│   ├── ui/               # Reusable UI components (Button, Input, Card, etc.)
│   └── locale-html-updater.tsx
├── lib/
│   ├── db/migration.sql  # Complete schema + RLS + seed data
│   ├── supabase/
│   │   ├── client.ts     # Browser Supabase client
│   │   ├── server.ts     # Server Supabase client
│   │   ├── admin.ts      # Admin (service_role) client
│   │   └── actions.ts    # Server actions (auth, public ops)
│   └── supabase/types.ts # TypeScript types for all DB entities
messages/
├── ar.json               # Arabic translations
└── en.json               # English translations
```

## Key Decisions

- **Single-center only**: No SaaS/multi-tenant logic. No `organization_id`.
- **RLS bypass for public portal**: Public estimate approval uses `createAdminClient()` (service_role key) since customers are unauthenticated.
- **No hard deletes**: Records with history use deactivate/archive.
- **Real error messages**: All Supabase errors shown via `e.message` in development.
- **Zero hardcoded strings**: All UI text from translation files via `t()`.
- **Default Arabic**: Root route `/` redirects to `/ar/dashboard`.

## Known Limitations

- **Hardcoded EGP**: Currency symbol is hardcoded as "EGP" in 18 locations across 9 components. The `center_settings.currency` field exists in the DB and is used only by the invoice print view. A future currency pass should fetch `settings.currency` in each server component and pass it as a prop.
- **Not production-tested**: This app has not been load-tested or security-audited for production use. Review RLS policies and rate limiting before deploying to production.
