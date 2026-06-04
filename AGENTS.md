<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# GarageFlow — Project Summary

## Goal
Production-ready single-center auto service management app (GarageFlow) with Arabic/English i18n, RTL/LTR, Supabase auth, and full workshop workflow.

## Constraints & Preferences
- Single center only, NOT SaaS. No multi-tenant logic, no organization_id, no subscriptions.
- Arabic is default language, English supported.
- Arabic layout = RTL, English layout = LTR.
- All UI text from translation files, zero hardcoded strings.
- Every visible button/form/action fully functional with real Supabase data. No placeholder pages, fake charts, or "coming soon" actions.
- If a feature is not implemented, hide it from the UI entirely.
- Migration SQL must be fully re-runnable without errors.
- Tailwind v4 `@theme` block used for custom colors.
- Use Zod validation on all forms; show real Supabase error messages in development.
- Use deactivate/archive instead of hard delete when records have history.
- Public customer approval links must be token-based and secure (no auth required).
- No raw translation keys in UI — every user-facing string comes from `t.*` translations object.
- Error messages show real Supabase error text via `e.message`, never generic catch-only.

## Done

### Phase 1: Foundation
- Next.js 16.2.7 + TypeScript + Tailwind v4 + App Router
- Custom shadcn-style UI components (Button, Input, Label, Card, Badge, Avatar, Select) with garage/industrial theme
- next-intl i18n with messages/ar.json + messages/en.json
- RTL/LTR layout handling
- Supabase client setup (client, server, admin)
- Auth: login page, auth callback, logout
- Server actions (login, logout, profiles, center settings)
- Migration SQL (29+ tables, 75+ RLS policies, GRANTs, triggers, seed data)
- AppShell with server-side user prop
- Dashboard with server-side auth + profile check
- Settings page (admin-only, CRUD center_settings)
- Sidebar: only Dashboard + Settings initially
- All non-functional UI hidden

### Phase 2: Core CRUD
- Full CRUD for Customers, Vehicles, Service Types, Appointments
- Appointment-to-job-card conversion
- Dashboard with real Supabase data counts
- Sidebar shows 6 items
- All list pages have search, add/edit forms, deactivate/reactivate, success/error/empty states

### Phase 3: Workshop
- Job Cards list page (search + status filter)
- Job Card detail page (status update with confirmation + history, note add/list, technician assignment)
- Workshop Kanban board
- Technician RLS policy for assigned job cards
- Sidebar shows 8 items

### Phase 4: Inspections & Estimates
- Inspection Templates CRUD with bilingual items
- Inspection checklist page (item status, notes, photo upload to Supabase Storage)
- Estimates list, detail page (add/remove items, send to customer, approval link)
- Estimate Builder (linked from job card)
- Public customer approval portal (`/estimate/[token]`)
- Sidebar shows 17 nav items
- Storage bucket `inspection-photos` with RLS
- Types for all Phase 4 entities
- Translation keys for Phase 4

### Phase 5: Billing & Operations
- Suppliers CRUD
- Inventory CRUD (quantity tracking, low-stock alerts)
- Expenses CRUD (categorized)
- Purchase Orders (create, status tracking, detail page, stock receiving)
- Invoices (list, create from estimates, direct invoices, print/PDF)
- Payments (record against unpaid invoices, race-condition-safe)
- Reports (date-range revenue/expense/profit dashboard)

### QA Fixes Implemented
- All CREATE POLICY/TRIGGER wrapped with DROP IF EXISTS
- Missing RLS policies added: `service_types` SELECT/INSERT/UPDATE, `inspection_template_items` DELETE, `invoice_items` UPDATE/DELETE, `purchase_order_items` UPDATE
- `createFromEstimate` copies estimate items into invoice_items with correct discount/tax/total calculation
- Payment race condition: re-reads invoice state from DB before computing
- Invoice print view: hardcoded strings replaced with translation keys
- Reports: added catch block and visible error banner
- Various unused imports removed
- `backup-client.tsx` deleted
- `nav.inspection_templates` translation key added
- `estimates-list.tsx` column header keys fixed
- `customer-approval.tsx`: dir/lang fix, write ops moved to server actions with admin client
- `reports-content.tsx`: catch block added
- `invoices-list.tsx`: unused imports removed, raw `<input>` replaced with `<Input>` component
- `payments-list.tsx`: raw `<input>` replaced
- `new-estimate/page.tsx` and `invoices/page.tsx`: TypeScript join typing fixed
- `invoices/page.tsx`: changed `job_cards!inner` to `job_cards` (left join) for direct invoices

### UI/UX Improvements
- Inspection templates page: helper description text, improved empty state
- Estimates list: empty state explains estimates come from job cards
- Invoices list: empty state explains invoices come from approved estimates or direct creation
- Invoice print: professional layout with Print/Download PDF, auto-print via URL params
- Direct invoice form: customer/vehicle/vendor selection, walk-in fields, dynamic line items, auto-calculated totals
- Root URL routing: root layout with html/body, locale layout without, LocaleHtmlUpdater client component

### Discount/Tax Fixes
- estimate-detail.tsx: added editable discount/tax fields, computed grandTotal = subtotal - discount + tax
- Added item edit: edit button per item, populates form, upsert on save
- customer-approval.tsx: shows discount/tax breakdown with correct grand_total
- createFromEstimate (invoices-list.tsx): computes total = itemsSubtotal - discount + tax
- estimate save: saves discount/tax/total, recalculates on item add/delete

### Purchase Order Detail Page
- New route: `purchases/[id]/` with server component fetching PO + items + supplier
- Client component with: order info, supplier info, items table with received quantities
- Status transitions: draft→ordered, ordered→partial/received, cancel
- Receive Items modal with per-item quantity input, auto-calculates partial/received status
- Inventory stock update on receive
- Stock movement recording on order and receive
- Confirmation dialog for status changes

### Hardcoded Strings Eliminated
- `account_not_set_up` key added to common translations (ar/en)
- All 22 instances of hardcoded "Account Not Set Up" across page.tsx files replaced with `{tc("account_not_set_up")}`
- Translation loading (`tc`) moved before profile check in all page.tsx files
- Duplicate `tc` declarations removed (was already defined later in 15 files)

### center_settings Singleton Fix
- Migration SQL deduplicates: keeps newest row via `order by updated_at desc nulls last, created_at desc nulls last limit 1`
- Unique singleton index: `create unique index center_settings_singleton_idx on center_settings ((true))`
- Seed only runs when table is empty: `where not exists (select 1 from center_settings)`
- All fetch calls order by `updated_at desc` before `.limit(1).single()`
- `upsertCenterSettings` already had correct update-existing logic

### Mobile Responsive Layout
- Desktop sidebar remains static/always visible (`hidden lg:flex`)
- Mobile sidebar becomes a drawer: `fixed inset-y-0`, translated off-screen when closed, slides in when open
- Overlay backdrop blocks page content when sidebar open; click closes sidebar
- Hamburger menu button in Topbar (`lg:hidden` toggles sidebarOpen)
- Nav items auto-close sidebar via `onClick={onClose}`
- RTL/LTR aware: uses `lang === "ar"` for slide direction

### Documentation Created
- README.md: full project overview, tech stack, features, setup, environment variables
- DEPLOYMENT.md: step-by-step Vercel deployment guide with Supabase and env config
- TESTING_CHECKLIST.md: comprehensive verification checklist for all 28 routes

### Users/Staff Management
- Admin-only route at `/users` with `UserCog` icon, `roles: ["admin"]` filter
- Server actions: `createStaffUser` (creates auth user + profile via admin client), `updateStaffUser` (updates profile with safety checks)
- Safety checks: no self-demotion, no deactivating last active admin
- Client component: search, add form (email/password/role selection), inline edit, deactivate/reactivate toggle
- Full Arabic/English translations with all form states

## Key Decisions
- Client-side auth/profile fetch removed from AppShell; user data passed as server-side prop
- Self-profile-insert removed from RLS; first admin created via SQL Editor
- All CREATE POLICY / CREATE TRIGGER wrapped with DROP IF EXISTS
- Button text colors use hardcoded hex values (`#ffffff`) for Tailwind v4 compatibility
- Phase 4 CRUD uses direct Supabase calls from browser; public approval portal uses `createAdminClient()`
- Photo upload: Supabase Storage bucket `inspection-photos` (public read, authenticated upload)
- Public approval writes moved to server actions using `createAdminClient()` to bypass RLS
- Root `<html>` has `lang="ar" dir="rtl"` default; LocaleHtmlUpdater corrects after hydration
- Invoice print uses `@media print` CSS; Download PDF calls `window.print()`
- estimate-detail.tsx: `itemsSubtotal` computed from current items; discount/tax/total stored in DB

## Build Status
- 28 routes, zero TypeScript errors
- Zero missing translation keys
- Zero hardcoded "Account Not Set Up"

## What's Intentionally Not Implemented (Phase 6+)
- Multi-center / SaaS features (out of scope)
- Email notifications for estimates/invoices
- SMS integration
- Customer portal (login-based)
- Advanced analytics / charts
- Barcode/QR scanning

## One-Time Migration Requirement
- Run migration SQL in Supabase Editor for new RLS policies
- Add `account_not_set_up` key is already in translation files
- Key paths: `common.account_not_set_up`
