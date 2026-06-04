# GarageFlow — Testing Checklist

## Auth

- [ ] Login page loads at `/[lang]/login`
- [ ] Login with valid credentials redirects to dashboard
- [ ] Login with invalid credentials shows error message
- [ ] Unauthenticated access redirects to login page
- [ ] Auth callback URL works after Supabase redirect

## Dashboard

- [ ] Dashboard loads with real data counts (customers, vehicles, appointments, active jobs)
- [ ] Quick action buttons link to correct pages
- [ ] Error state handled if data fetch fails

## Sidebar Navigation (18 items)

- [ ] Dashboard — `/dashboard`
- [ ] Customers — `/customers`
- [ ] Vehicles — `/vehicles`
- [ ] Service Types — `/service-types`
- [ ] Appointments — `/appointments`
- [ ] Job Cards — `/job-cards`
- [ ] Workshop — `/workshop`
- [ ] Inspection Templates — `/inspection-templates`
- [ ] Estimates — `/estimates`
- [ ] Invoices — `/invoices`
- [ ] Payments — `/payments`
- [ ] Inventory — `/inventory`
- [ ] Suppliers — `/suppliers`
- [ ] Purchases — `/purchases`
- [ ] Expenses — `/expenses`
- [ ] Reports — `/reports`
- [ ] Users — `/users` (admin only)
- [ ] Settings — `/settings` (admin only)

## Customers

- [ ] List page loads with customer data
- [ ] Search filters customers by name/phone
- [ ] Add customer form saves to Supabase
- [ ] Edit customer form populates existing data
- [ ] Deactivate/reactivate works
- [ ] Empty state shown when no customers
- [ ] Real error message on save failure

## Vehicles

- [ ] List page loads with vehicle + customer data
- [ ] Add vehicle form linked to customer
- [ ] Edit/deactivate/reactivate works
- [ ] Empty state shown

## Service Types

- [ ] List/create/edit with bilingual (ar/en) fields
- [ ] Deactivate/reactivate works
- [ ] Empty state shown

## Appointments

- [ ] List with search
- [ ] Create appointment with customer/vehicle/service type selection
- [ ] Cancel appointment works
- [ ] Convert to job card works (creates job card + status history)
- [ ] Empty state shown

## Job Cards

- [ ] List with search + status filter
- [ ] Detail page shows status history timeline
- [ ] Status update with confirmation dialog
- [ ] Add notes works
- [ ] Assign technician works
- [ ] Link to inspections, estimates works
- [ ] Empty state shown

## Workshop Kanban

- [ ] 4 columns: New, In Progress, Waiting Parts, Ready
- [ ] Cards show job number, customer, vehicle, technician
- [ ] Status update buttons work
- [ ] Empty state shown per column

## Inspection Templates

- [ ] List with helper description text
- [ ] Create template with bilingual items
- [ ] Edit template with item management
- [ ] Delete item from template works
- [ ] Empty state shown

## Inspections (Digital)

- [ ] Checklist page loads with inspection items
- [ ] Item status buttons (pass/fail/na) work
- [ ] Notes can be added per item
- [ ] Photo upload captures file, uploads to Supabase Storage, creates media_files row
- [ ] Photos display under correct item after refresh
- [ ] Complete inspection button works
- [ ] Error handling for upload failures

## Estimates

- [ ] List page with search
- [ ] Detail page shows items table
- [ ] Add item (type/name/qty/price/discount) works
- [ ] Edit item button populates form and saves via upsert
- [ ] Delete item removes it and recalculates totals
- [ ] Discount/tax fields editable, auto-calculates grand total
- [ ] Send to customer updates status to "sent"
- [ ] Copy approval link works
- [ ] Empty state explains estimates come from job cards

## Public Approval Portal (`/estimate/[token]`)

- [ ] Page loads without authentication
- [ ] Shows estimate items with pricing
- [ ] Discount/tax breakdown shown
- [ ] Approve all button approves all items
- [ ] Approve selected approves checked items, rejects rest
- [ ] Reject all rejects all items
- [ ] Already approved/rejected state shows correctly
- [ ] Error messages shown for server failures

## Invoices

- [ ] List with search
- [ ] Create from estimate — selects approved estimate, copies items
- [ ] Direct invoice creation — customer/vehicle selection or walk-in
- [ ] Dynamic line items with auto-calculated totals
- [ ] Discount/tax/total shown correctly
- [ ] Print view shows professional layout with all details
- [ ] Download PDF (window.print → Save as PDF)
- [ ] View invoice button from list
- [ ] Empty state explains creation options
- [ ] Invoice from estimate uses correct total = subtotal - discount + tax

## Invoice Print

- [ ] Print button shows print dialog
- [ ] Download PDF button triggers save-as-PDF
- [ ] Center settings (name, logo, tax number) displayed
- [ ] Customer/vehicle info shown
- [ ] Items table with correct pricing
- [ ] Subtotal, discount, tax, total displayed
- [ ] Paid amount and remaining shown
- [ ] Status badge shown
- [ ] Currency from center_settings used (falls back to "EGP")

## Payments

- [ ] List with search
- [ ] Record payment against unpaid invoice
- [ ] Payment method selection (cash, card, bank, cheque, wallet)
- [ ] Invoice status updates unpaid → partial → paid
- [ ] Race condition handled (re-reads invoice state before update)
- [ ] Amount validation (must be > 0 and ≤ remaining)
- [ ] Empty state shown

## Inventory

- [ ] List with search
- [ ] Add/edit inventory item
- [ ] Low-stock alert when qty ≤ reorder_level
- [ ] Deactivate/reactivate works
- [ ] Empty state shown

## Suppliers

- [ ] List with search
- [ ] Add/edit supplier
- [ ] Deactivate/reactivate works
- [ ] Empty state shown

## Purchase Orders

- [ ] List with search
- [ ] Create PO with supplier + line items from inventory
- [ ] Detail page with order info, supplier info, items table
- [ ] Status transitions: draft → ordered, ordered → partial/received, cancel
- [ ] Receive Items modal with per-item quantity input
- [ ] Stock update on receive (inventory_items.current_quantity)
- [ ] Stock movement recording
- [ ] Confirmation dialog for status changes
- [ ] Empty state shown

## Expenses

- [ ] List with search
- [ ] Add/edit expense (categorized: rent, utilities, salary, etc.)
- [ ] Empty state shown

## Reports

- [ ] Date range selector (start/end date)
- [ ] Revenue chart/count from paid invoices
- [ ] Expenses total from expense records
- [ ] Net profit = revenue - expenses
- [ ] Error banner if data fetch fails
- [ ] Empty state for no data in range

## Users / Staff (admin only)

- [ ] Users page only accessible to admin role
- [ ] Non-admin users redirected or menu item hidden
- [ ] List shows all staff with name, role, phone, status
- [ ] Add user form creates auth user + profile
- [ ] Form validates email, password min 6 chars, role required
- [ ] Edit user inline with role and phone fields
- [ ] Deactivate/reactivate toggle works
- [ ] Cannot deactivate the last active admin
- [ ] Cannot demote own role
- [ ] Error messages shown on failure
- [ ] Search filters by name/phone
- [ ] Empty state when no users

## Settings

- [ ] Admin-only access (hide from non-admin roles)
- [ ] Center name, logo, phone, whatsapp, address, tax number
- [ ] Currency selector (EGP default)
- [ ] Default language selector
- [ ] Invoice notes field
- [ ] Working hours configuration
- [ ] Save updates center_settings in Supabase
- [ ] Real error messages on save failure

## Cross-cutting

- [ ] All pages load without TypeScript errors
- [ ] Arabic pages have RTL layout (dir="rtl")
- [ ] English pages have LTR layout (dir="ltr")
- [ ] No hardcoded "Account Not Set Up" in UI
- [ ] All user-facing text from translation files
- [ ] No "coming soon" or placeholder pages
- [ ] Every visible button triggers a real action
- [ ] Error states show real Supabase error messages
- [ ] Build passes with zero TypeScript errors
- [ ] Mobile responsive layout works on small screens
- [ ] Mobile: sidebar becomes off-canvas drawer with overlay backdrop
- [ ] Mobile: hamburger menu button opens/closes sidebar
- [ ] Mobile: clicking overlay closes sidebar
- [ ] Mobile: clicking nav link closes sidebar
- [ ] Mobile: main content is full width when sidebar is closed
- [ ] RTL mobile: sidebar slides from the right
- [ ] LTR mobile: sidebar slides from the left
