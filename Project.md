# Project.md — GarageFlow / Auto Service Center Management System

## 1. Project Overview

Build a modern web application for managing one auto service center / car repair workshop.

This is NOT a SaaS platform.

The system should help a single service center manage the full workshop workflow:

Customer booking → vehicle check-in → job card → digital inspection → estimate → customer approval → repair workflow → parts usage → invoice → payment → delivery → service history.

Deployment target:

* Frontend/Backend: Vercel
* Database/Auth/Storage: Supabase

The app must be production-ready and usable in a real service center, not a demo dashboard.

---

## 2. Main Goal

Create a practical management system for one car service center that can be used daily by:

* Owner / Admin
* Reception / Service Advisor
* Technicians
* Inventory Manager
* Accountant / Cashier
* Customer through a simple approval portal

The app should feel like real workshop operations software, not a generic AI-generated dashboard.

---

## 3. Scope — Single Center Only

This project is for one service center only.

Do NOT build:

* Multi-tenant SaaS logic
* Multiple organizations
* Organization switching
* Subscription plans
* SaaS billing
* Tenant dashboards
* Tenant invitation systems
* `organization_id` everywhere
* Complex branch hierarchy unless explicitly requested later

Build it as a single-center internal system.

Use one main settings table called `center_settings`.

The app still needs roles and permissions, but it does not need tenant separation.

---

## 4. Languages & Localization

The application must support:

* Arabic
* English

Default language:

* Arabic

Important requirements:

* Arabic is the primary language.
* English is the secondary language.
* All UI text must be stored in translation files.
* Do not hardcode Arabic or English labels directly inside components.
* Arabic layout must be RTL.
* English layout must be LTR.
* Add a language switcher.
* Default route should redirect to Arabic.
* Dates, numbers, currency, and status labels should respect the selected language.
* Default currency: EGP.
* The app should be ready for future localization if needed.

Suggested implementation:

* Use `next-intl` or a similar i18n solution.
* Arabic routes: `/ar/...`
* English routes: `/en/...`
* Default redirect: `/ar/dashboard`

Example Arabic labels:

* لوحة التحكم
* العملاء
* السيارات
* المواعيد
* أوامر الشغل
* لوحة الورشة
* الفحص الرقمي
* عروض الأسعار
* الفواتير
* المدفوعات
* المخزون
* الموردين
* التقارير
* الإعدادات

Example English labels:

* Dashboard
* Customers
* Vehicles
* Appointments
* Job Cards
* Workshop Board
* Digital Inspection
* Estimates
* Invoices
* Payments
* Inventory
* Suppliers
* Reports
* Settings

---

## 5. Tech Stack

Use:

* Next.js App Router
* TypeScript
* Tailwind CSS
* shadcn/ui, but visually customized
* Supabase Auth
* Supabase Postgres
* Supabase Storage
* Supabase RLS
* React Hook Form
* Zod
* TanStack Table
* Recharts
* Vercel deployment

Important technical rules:

* Use real Supabase data.
* Do not build mock-only pages.
* Do not expose Supabase service role key on the client.
* Use environment variables properly.
* Use server actions or API routes where appropriate.
* Validate all mutations on the server.
* Use reusable components.
* Keep code typed and clean.
* Generate SQL/migration files for database changes.
* Do not rely on fake data in production pages.

---

## 6. UI/UX Direction — Very Important

The UI must NOT look like a generic AI-generated dashboard.

Avoid:

* Generic SaaS dashboard look
* Random gradients
* Glassmorphism everywhere
* Overused blue/purple AI style
* Too many identical cards
* Placeholder-looking layouts
* Empty pages with fake charts
* Repeated card grids on every page
* Useless icons
* Buttons that do nothing
* Demo-looking screens

The design should feel like:

Professional garage operations software + workshop control panel.

Visual direction:

* Practical
* Clean
* Slightly industrial
* Premium but not flashy
* Easy to use inside a real workshop
* Works well on desktop, tablet, and mobile

Suggested style:

* Background: off-white / warm gray
* Sidebar: charcoal / dark neutral
* Accent: garage orange, muted blue, or deep green
* Clear status badges
* License plate style badges
* Job status timeline
* Practical tables
* Compact but readable layouts
* Page-specific layouts, not repeated templates

Dashboard should not be only analytics cards.

Dashboard should include:

* Today’s vehicles
* Pending approvals
* Jobs in progress
* Delayed jobs
* Revenue snapshot
* Low stock warning
* Quick actions

Job Card page should look like a real operational file:

* Job number
* Vehicle status
* Customer details
* Vehicle details
* Odometer
* Plate number
* Assigned technician
* Status timeline
* Tabs for inspection, estimate, parts, tasks, invoice, notes, activity

Workshop board should feel like a real workshop board:

* Cards grouped by job status
* Vehicle plate
* Customer name
* Car make/model
* Assigned technician
* Time since check-in
* Priority badge
* Delay warning

Customer portal should be:

* Mobile-first
* Arabic by default
* Simple
* Clear
* No complex dashboard
* Easy for non-technical customers

---

## 7. Very Important — No UI-Only Features

Do not build screens that only look complete.

Every visible feature must be functional.

If there is a button, action, dropdown, menu item, form, upload area, filter, status change, or chart, it must either:

1. Be fully working, connected to the database, validated, and tested.

OR

2. Be hidden from the UI until implemented.

Do not leave fake buttons.

Do not leave placeholder actions.

Do not create edit/delete buttons unless edit/delete is implemented.

Do not create status dropdowns unless status updates are saved in Supabase.

Do not create upload areas unless file upload works.

Do not create filters unless they filter real data.

Do not create charts unless they use real database data.

Do not create print/PDF buttons unless print/PDF actually works.

Do not create menu items for unfinished pages.

---

## 8. Feature Completion Rule

A feature is not complete unless all of these are done:

1. Database table/columns exist.
2. Supabase RLS/policies allow the correct users to use it.
3. Server action/API route exists.
4. Zod validation exists.
5. UI form is connected to the action.
6. Loading state exists.
7. Success message exists.
8. Error message exists.
9. Data refreshes after action.
10. Edit action works if edit button exists.
11. Delete/remove action works if delete button exists.
12. Empty state exists.
13. Manual testing was done.

Example:

If Customers page has:

* Add Customer
* Edit
* Delete
* Search

Then all of them must work with real Supabase data.

If Delete is not implemented safely, do not show the delete button.

---

## 9. No Placeholder Policy

Do not use:

* `console.log("TODO")`
* `alert("Coming soon")`
* Fake demo actions
* Static hardcoded cards
* Fake chart data
* Fake table rows in production pages
* Disabled buttons without explanation
* Buttons that do not call real actions
* Placeholder forms
* UI-only dropdowns
* UI-only tabs

If something is not ready, do not show it in the production UI.

---

## 10. User Roles

Create role-based access control.

Roles:

### Owner / Admin

Can access everything:

* Dashboard
* Users
* Customers
* Vehicles
* Appointments
* Job cards
* Inspections
* Estimates
* Invoices
* Payments
* Inventory
* Suppliers
* Reports
* Settings

### Reception / Service Advisor

Can:

* Create customers
* Create vehicles
* Create appointments
* Open job cards
* Add customer complaints
* Create estimates
* Send/share approval links
* Update customer communication status

Cannot:

* Access sensitive financial reports unless allowed
* Change system settings
* Change user roles

### Technician

Can:

* View assigned job cards
* View assigned tasks
* Update assigned task status
* Fill digital inspection checklist
* Upload inspection photos
* Add technical notes

Cannot:

* Edit invoices
* Edit payments
* Edit inventory prices
* Access owner reports
* Change settings

### Inventory Manager

Can:

* Manage parts
* Manage suppliers
* Update stock
* Create stock movements
* Link parts to job cards

### Accountant / Cashier

Can:

* Create invoices
* Record payments
* View payment status
* Add expenses
* Export/print invoices
* View financial reports

### Customer Portal User

No dashboard access.

Can only access:

* Public secure estimate/job link
* View limited job status
* View inspection summary
* View estimate
* Approve or reject estimate items
* View invoice/payment status if allowed

---

## 11. Core Modules

### 11.1 Authentication & Users

Features:

* Email/password login
* User profile
* Role assignment
* Active/inactive users
* Admin can invite/create users
* Admin can edit user role
* Admin can deactivate user

Required actions:

* Login
* Logout
* Create user/profile
* Edit profile
* Change role
* Deactivate user

Important:

* Use Supabase Auth.
* Use `profiles` table for app-specific user data.
* Never rely only on client-side role checks.
* Validate permissions server-side.

---

### 11.2 Center Settings

Arabic title:

الإعدادات

Center settings:

* Center name
* Logo
* Phone
* WhatsApp
* Address
* Tax number optional
* Currency
* Default language
* Working hours
* Invoice notes
* WhatsApp templates

Required actions:

* Edit center info
* Upload logo if logo UI exists
* Edit language settings
* Edit currency/tax settings
* Edit WhatsApp message templates

---

### 11.3 Dashboard

Arabic title:

لوحة التحكم

Dashboard should show real data:

* Number of vehicles today
* Active job cards
* Jobs waiting for customer approval
* Jobs in progress
* Jobs waiting for parts
* Jobs ready for delivery
* Today’s revenue
* Unpaid invoices
* Low stock parts
* Delayed jobs

Dashboard widgets:

* Today’s workshop timeline
* Job status summary
* Pending approvals list
* Low stock warning
* Quick actions:

  * إضافة عميل
  * إضافة سيارة
  * حجز ميعاد
  * فتح أمر شغل
  * إنشاء فاتورة

Important:

* No fake chart data.
* No hardcoded stats.
* All numbers must come from Supabase.

---

### 11.4 Customers

Arabic title:

العملاء

Customer fields:

* Full name
* Phone
* WhatsApp number
* Email optional
* Address optional
* Notes
* Customer type:

  * Individual
  * Company
  * Fleet
* Active
* Created by
* Created at
* Updated at

Required actions:

* Create customer
* View customer
* Edit customer
* Deactivate/delete customer safely
* Search by name
* Search by phone
* Search by vehicle plate
* View customer vehicles
* View customer job history
* View customer invoices
* View customer payments
* View customer notes

Safe delete rule:

* If customer has vehicles, job cards, or invoices, do not hard delete.
* Use `active = false`.

---

### 11.5 Vehicles

Arabic title:

السيارات

Vehicle fields:

* Customer
* Make
* Model
* Year
* Plate number
* VIN / chassis number optional
* Engine number optional
* Color optional
* Odometer
* Fuel level optional
* Notes
* Active
* Created at
* Updated at

Required actions:

* Create vehicle
* View vehicle
* Edit vehicle
* Deactivate/delete vehicle safely
* Link vehicle to customer
* Search by plate number
* Search by customer
* View service history
* View previous inspections
* View previous invoices

Important UI:

* Plate number should be visually clear.
* Use a license-plate-style badge component.

Safe delete rule:

* If vehicle has job cards or invoices, do not hard delete.
* Use `active = false`.

---

### 11.6 Appointments

Arabic title:

المواعيد

Appointment fields:

* Customer
* Vehicle
* Date and time
* Expected duration
* Service type
* Assigned advisor
* Assigned technician optional
* Status
* Notes
* Created at
* Updated at

Appointment statuses:

* Pending
* Confirmed
* Arrived
* No Show
* Cancelled
* Converted to Job Card

Arabic status labels:

* قيد الانتظار
* مؤكد
* وصل
* لم يحضر
* ملغي
* تم تحويله لأمر شغل

Required actions:

* Create appointment
* View appointment
* Edit appointment
* Cancel appointment
* Convert appointment to job card
* Calendar/list display with real data
* Search appointment
* Filter by date/status
* WhatsApp message button with real prefilled message

Important:

* If a “Convert to Job Card” button exists, it must create a real job card.
* After conversion, appointment status must become `converted`.
* The created job card must link to the appointment.

---

### 11.7 Job Cards / Repair Orders

Arabic title:

أوامر الشغل

This is the most important module.

Job card fields:

* Job card number
* Customer
* Vehicle
* Appointment optional
* Service advisor
* Assigned technician optional
* Odometer at check-in
* Fuel level optional
* Customer complaint
* Initial notes
* Priority
* Status
* Expected delivery date/time
* Delivered at
* Internal notes
* Created by
* Created at
* Updated at

Priority values:

* Low
* Normal
* High
* Urgent

Arabic priority labels:

* منخفض
* عادي
* عالي
* عاجل

Job card statuses:

* New
* Checked In
* Inspection
* Waiting Estimate
* Waiting Customer Approval
* Approved
* In Progress
* Waiting Parts
* Quality Check
* Ready
* Delivered
* Cancelled

Arabic status labels:

* جديد
* تم الاستقبال
* تحت الفحص
* في انتظار عرض السعر
* في انتظار موافقة العميل
* تمت الموافقة
* جاري العمل
* في انتظار قطع الغيار
* فحص الجودة
* جاهزة للتسليم
* تم التسليم
* ملغي

Required actions:

* Create job card
* View job card
* Edit job card
* Change status
* Assign technician
* Add notes
* Add tasks
* Add inspection
* Add estimate
* Add parts
* Convert approved estimate to invoice
* Upload check-in photos if upload UI exists
* View status history
* View activity log

Job card page layout:

* Header with job card number and status
* Customer summary
* Vehicle summary
* Odometer and plate
* Technician
* Expected delivery
* Timeline
* Tabs:

  * Overview
  * Inspection
  * Estimate
  * Tasks
  * Parts
  * Invoice
  * Notes
  * Activity

Important:

* Status changes must save to Supabase.
* Status history must be recorded.
* UI must refresh after status change.
* User must see success/error feedback.

---

### 11.8 Workshop Kanban

Arabic title:

لوحة الورشة

Kanban columns:

* تحت الفحص
* في انتظار موافقة العميل
* جاري العمل
* في انتظار قطع الغيار
* فحص الجودة
* جاهزة للتسليم

Each card should show:

* Plate number
* Customer name
* Car make/model
* Job card number
* Technician
* Priority
* Time since check-in
* Delay warning if expected delivery is overdue

Required actions:

* Load real job cards
* Filter by technician
* Filter by status
* Filter by priority
* Search by plate/customer/job number
* Update job status if drag/drop or status buttons are visible

Important:

* If drag/drop is implemented, it must update status in Supabase.
* If drag/drop is not implemented, do not fake it.
* Use status update buttons instead.

---

### 11.9 Digital Vehicle Inspection

Arabic title:

الفحص الرقمي

Inspection sections:

* Engine
* Brakes
* Suspension
* Electrical
* AC
* Tires
* Battery
* Fluids
* Body
* Interior
* Test drive notes

Arabic section labels:

* الموتور
* الفرامل
* العفشة
* الكهرباء
* التكييف
* الإطارات
* البطارية
* السوائل
* جسم السيارة
* الصالون
* ملاحظات تجربة القيادة

Inspection item status:

* Good
* Needs Attention
* Critical
* Not Checked

Arabic labels:

* جيد
* يحتاج متابعة
* خطر / يحتاج إصلاح
* لم يتم الفحص

Each inspection item can include:

* Notes
* Photos
* Recommended repair
* Estimated labor cost optional
* Estimated parts cost optional

Required actions:

* Create inspection from job card
* Use inspection template
* Fill checklist
* Edit item status
* Add notes
* Upload photos
* Save inspection
* Generate recommended estimate items from inspection if button exists
* Show inspection in customer portal

Important:

* If image upload exists, it must upload to Supabase Storage.
* Uploaded images must be linked to inspection item or job card.
* Do not show upload UI if upload is not implemented.

---

### 11.10 Estimates / Quotations

Arabic title:

عروض الأسعار

Estimate fields:

* Estimate number
* Job card
* Customer
* Vehicle
* Status
* Valid until
* Notes
* Subtotal
* Discount
* Tax
* Total
* Public token
* Customer note
* Approved at
* Rejected at
* Created by
* Created at
* Updated at

Estimate statuses:

* Draft
* Sent
* Viewed
* Approved
* Partially Approved
* Rejected
* Expired
* Converted to Invoice

Arabic status labels:

* مسودة
* تم الإرسال
* تمت المشاهدة
* تمت الموافقة
* موافقة جزئية
* مرفوض
* منتهي
* تم تحويله لفاتورة

Estimate item fields:

* Type:

  * Labor
  * Part
  * Service
  * Other
* Name
* Description
* Quantity
* Unit price
* Discount optional
* Total
* Is required
* Is recommended
* Customer approval status

Required actions:

* Create estimate
* Add estimate item
* Edit estimate item
* Remove estimate item
* Calculate subtotal/discount/tax/total correctly
* Send/share approval link
* Mark as sent
* Customer approve all
* Customer approve selected items
* Customer reject
* Store approval date/time
* Convert approved items to invoice

Important:

* Approval must be stored permanently.
* Use secure public token.
* Customer does not need login for approval link in MVP.
* Token must be hard to guess.
* Public route must only expose limited estimate data.

---

### 11.11 Customer Approval Portal

Arabic title:

متابعة الصيانة

Default language:

* Arabic

Customer can see:

* Service center name/logo
* Vehicle information
* Job card status
* Inspection summary
* Inspection photos
* Estimate items
* Required items
* Recommended items
* Total price
* Approve all button
* Approve selected button
* Reject button
* Add customer note

Required actions:

* Open portal using secure token
* Mark estimate as viewed
* Approve all items
* Approve selected items
* Reject estimate
* Save customer note
* Update estimate status
* Show success page/message after action

Important UX:

* Mobile-first
* Very clear buttons
* No dashboard/sidebar
* Simple Arabic language
* No confusing technical terms

Example Arabic copy:

* حالة السيارة
* تقرير الفحص
* الإصلاحات المطلوبة
* إصلاحات مقترحة
* الموافقة على عرض السعر
* أوافق على البنود المحددة
* رفض عرض السعر
* أضف ملاحظة للمركز

---

### 11.12 Tasks & Technician Work

Arabic title:

مهام الفنيين

Task fields:

* Job card
* Assigned technician
* Task title
* Description
* Status
* Started at
* Completed at
* Notes
* Created at
* Updated at

Task statuses:

* Todo
* In Progress
* Blocked
* Done
* Cancelled

Arabic labels:

* مطلوب التنفيذ
* جاري التنفيذ
* متوقف
* تم
* ملغي

Required actions:

* Add task to job card
* Edit task
* Remove/cancel task
* Assign technician
* Technician can update status
* Technician can add notes
* Show technician workload
* Show unfinished tasks

---

### 11.13 Inventory / Parts

Arabic title:

المخزون

Inventory item fields:

* Part name
* SKU / part code
* Category
* Supplier
* Purchase price
* Sale price
* Current quantity
* Reorder level
* Storage location
* Compatible vehicles optional
* Notes
* Active
* Created at
* Updated at

Required actions:

* Create part
* View part
* Edit part
* Deactivate/delete part safely
* Search parts
* Filter by category/supplier
* Update stock
* Use part in job card
* Automatically create stock movement
* Low stock warning

Stock movement types:

* Purchase
* Used in Job
* Return
* Adjustment
* Damaged

Arabic labels:

* شراء
* مستخدم في أمر شغل
* مرتجع
* تعديل
* تالف

Important:

* When a part is used in a job card, inventory quantity must decrease.
* A stock movement record must be created.
* If a part is removed from a job card, stock reversal logic must exist.
* Do not create “Remove Part” button unless stock reversal is implemented.

---

### 11.14 Suppliers & Purchase Orders

Arabic title:

الموردين والمشتريات

Supplier fields:

* Name
* Phone
* WhatsApp
* Email optional
* Address optional
* Notes
* Active
* Created at
* Updated at

Required supplier actions:

* Create supplier
* View supplier
* Edit supplier
* Deactivate supplier
* Search suppliers

Purchase order fields:

* Supplier
* Order date
* Status
* Items
* Total cost
* Notes

Purchase order statuses:

* Draft
* Ordered
* Partially Received
* Received
* Cancelled

Required purchase order actions:

* Create purchase order
* Add items
* Edit order if not received
* Mark as ordered
* Mark items as received
* Increase inventory quantity when received
* Cancel order if allowed

MVP can keep purchase orders simple, but any visible action must work.

---

### 11.15 Invoices & Payments

Arabic title:

الفواتير والمدفوعات

Invoice fields:

* Invoice number
* Job card
* Customer
* Vehicle
* Status
* Issue date
* Due date optional
* Subtotal
* Discount
* Tax
* Total
* Paid amount
* Remaining amount
* Notes
* Created by
* Created at
* Updated at

Invoice statuses:

* Unpaid
* Partially Paid
* Paid
* Cancelled
* Refunded

Arabic labels:

* غير مدفوعة
* مدفوعة جزئياً
* مدفوعة
* ملغية
* مستردة

Payment fields:

* Invoice
* Amount
* Payment method
* Payment date
* Reference number optional
* Notes
* Created by
* Created at

Payment methods:

* Cash
* Card
* Bank Transfer
* Mobile Wallet
* Other

Arabic labels:

* نقدي
* بطاقة
* تحويل بنكي
* محفظة إلكترونية
* أخرى

Required actions:

* Create invoice
* Create invoice from approved estimate
* View invoice
* Edit invoice if not paid
* Add payment
* Calculate remaining amount
* Mark as paid when fully paid
* Print invoice if print button exists
* View payment history

Important:

* Payment amount cannot exceed remaining amount.
* Invoice totals must be calculated correctly.
* Invoice status must update after payment.
* Do not show PDF/export button unless implemented.

---

### 11.16 Expenses

Arabic title:

المصروفات

Expense fields:

* Title
* Category
* Amount
* Expense date
* Notes
* Created by
* Created at

Required actions:

* Create expense
* Edit expense
* Delete expense if allowed
* Filter by date/category
* Include expenses in reports if report exists

---

### 11.17 Reports

Arabic title:

التقارير

Reports for Owner/Admin:

* Revenue by date range
* Paid amount
* Unpaid amount
* Number of job cards
* Jobs by status
* Average invoice value
* Top services
* Top parts used
* Low stock parts
* Technician productivity
* Delayed jobs
* Expenses by date range

Required filters:

* Date range
* Technician
* Status
* Payment status

Important:

* Use real data only.
* No fake charts.
* If a chart exists, it must query real Supabase data.
* If there is not enough data, show a proper empty state.

---

### 11.18 WhatsApp Integration — MVP

For MVP, do not integrate paid WhatsApp API unless requested.

Use WhatsApp deep links only.

Required message templates:

* Appointment confirmation
* Estimate approval link
* Vehicle ready message
* Payment reminder

Templates should be editable from settings.

Arabic example:

أهلاً {customer_name}، تم تجهيز عرض سعر لصيانة سيارتك {vehicle_model}. يمكنك مراجعة التفاصيل والموافقة من الرابط التالي: {approval_link}

English example:

Hello {customer_name}, your vehicle service estimate for {vehicle_model} is ready. You can review and approve it here: {approval_link}

Important:

* If WhatsApp button exists, it must open a real WhatsApp link with real customer phone and message.
* Do not show WhatsApp button if phone number is missing unless showing a clear error.

---

## 12. Database Schema — Supabase Postgres

Use Supabase Postgres.

Do not use `organization_id`.

This is a single-center system.

### center_settings

* id uuid primary key
* center_name text not null
* logo_url text nullable
* phone text nullable
* whatsapp text nullable
* address text nullable
* tax_number text nullable
* currency text default 'EGP'
* default_language text default 'ar'
* invoice_notes text nullable
* working_hours jsonb nullable
* created_at timestamptz default now()
* updated_at timestamptz default now()

### profiles

* id uuid primary key references auth.users(id)
* full_name text not null
* role text not null
* phone text nullable
* avatar_url text nullable
* active boolean default true
* created_at timestamptz default now()
* updated_at timestamptz default now()

### customers

* id uuid primary key default gen_random_uuid()
* full_name text not null
* phone text not null
* whatsapp text nullable
* email text nullable
* address text nullable
* customer_type text default 'individual'
* notes text nullable
* active boolean default true
* created_by uuid references profiles(id)
* created_at timestamptz default now()
* updated_at timestamptz default now()

### vehicles

* id uuid primary key default gen_random_uuid()
* customer_id uuid not null references customers(id)
* make text not null
* model text not null
* year integer nullable
* plate_number text not null
* vin text nullable
* engine_number text nullable
* color text nullable
* odometer integer nullable
* fuel_level text nullable
* notes text nullable
* active boolean default true
* created_at timestamptz default now()
* updated_at timestamptz default now()

### service_types

* id uuid primary key default gen_random_uuid()
* name_ar text not null
* name_en text not null
* description_ar text nullable
* description_en text nullable
* active boolean default true
* created_at timestamptz default now()

### appointments

* id uuid primary key default gen_random_uuid()
* customer_id uuid not null references customers(id)
* vehicle_id uuid not null references vehicles(id)
* appointment_at timestamptz not null
* expected_duration_minutes integer nullable
* service_type_id uuid references service_types(id) nullable
* status text not null default 'pending'
* assigned_advisor_id uuid references profiles(id) nullable
* assigned_technician_id uuid references profiles(id) nullable
* notes text nullable
* created_at timestamptz default now()
* updated_at timestamptz default now()

### job_cards

* id uuid primary key default gen_random_uuid()
* job_number text unique not null
* customer_id uuid not null references customers(id)
* vehicle_id uuid not null references vehicles(id)
* appointment_id uuid references appointments(id) nullable
* advisor_id uuid references profiles(id) nullable
* technician_id uuid references profiles(id) nullable
* odometer integer nullable
* fuel_level text nullable
* customer_complaint text nullable
* priority text default 'normal'
* status text not null default 'new'
* expected_delivery_at timestamptz nullable
* delivered_at timestamptz nullable
* internal_notes text nullable
* created_by uuid references profiles(id)
* created_at timestamptz default now()
* updated_at timestamptz default now()

### job_card_status_history

* id uuid primary key default gen_random_uuid()
* job_card_id uuid not null references job_cards(id) on delete cascade
* old_status text nullable
* new_status text not null
* changed_by uuid references profiles(id)
* note text nullable
* created_at timestamptz default now()

### job_card_notes

* id uuid primary key default gen_random_uuid()
* job_card_id uuid not null references job_cards(id) on delete cascade
* note text not null
* note_type text default 'internal'
* created_by uuid references profiles(id)
* created_at timestamptz default now()

### inspection_templates

* id uuid primary key default gen_random_uuid()
* name_ar text not null
* name_en text not null
* description_ar text nullable
* description_en text nullable
* active boolean default true
* created_at timestamptz default now()
* updated_at timestamptz default now()

### inspection_template_items

* id uuid primary key default gen_random_uuid()
* template_id uuid not null references inspection_templates(id) on delete cascade
* section_ar text not null
* section_en text not null
* item_name_ar text not null
* item_name_en text not null
* sort_order integer default 0

### inspections

* id uuid primary key default gen_random_uuid()
* job_card_id uuid not null references job_cards(id) on delete cascade
* template_id uuid references inspection_templates(id) nullable
* status text not null default 'draft'
* created_by uuid references profiles(id)
* created_at timestamptz default now()
* updated_at timestamptz default now()

### inspection_items

* id uuid primary key default gen_random_uuid()
* inspection_id uuid not null references inspections(id) on delete cascade
* section_ar text not null
* section_en text not null
* item_name_ar text not null
* item_name_en text not null
* status text not null default 'not_checked'
* notes text nullable
* recommended_repair text nullable
* estimated_labor_cost numeric default 0
* estimated_parts_cost numeric default 0
* created_at timestamptz default now()
* updated_at timestamptz default now()

### media_files

* id uuid primary key default gen_random_uuid()
* related_type text not null
* related_id uuid not null
* file_url text not null
* file_path text not null
* file_type text nullable
* uploaded_by uuid references profiles(id) nullable
* created_at timestamptz default now()

### estimates

* id uuid primary key default gen_random_uuid()
* estimate_number text unique not null
* job_card_id uuid not null references job_cards(id) on delete cascade
* status text not null default 'draft'
* valid_until date nullable
* subtotal numeric default 0
* discount numeric default 0
* tax numeric default 0
* total numeric default 0
* public_token text unique not null
* customer_note text nullable
* created_by uuid references profiles(id)
* viewed_at timestamptz nullable
* approved_at timestamptz nullable
* rejected_at timestamptz nullable
* created_at timestamptz default now()
* updated_at timestamptz default now()

### estimate_items

* id uuid primary key default gen_random_uuid()
* estimate_id uuid not null references estimates(id) on delete cascade
* item_type text not null
* name text not null
* description text nullable
* quantity numeric default 1
* unit_price numeric default 0
* discount numeric default 0
* total numeric default 0
* is_required boolean default false
* is_recommended boolean default false
* approval_status text default 'pending'
* created_at timestamptz default now()
* updated_at timestamptz default now()

### tasks

* id uuid primary key default gen_random_uuid()
* job_card_id uuid not null references job_cards(id) on delete cascade
* assigned_to uuid references profiles(id) nullable
* title text not null
* description text nullable
* status text not null default 'todo'
* started_at timestamptz nullable
* completed_at timestamptz nullable
* notes text nullable
* created_at timestamptz default now()
* updated_at timestamptz default now()

### suppliers

* id uuid primary key default gen_random_uuid()
* name text not null
* phone text nullable
* whatsapp text nullable
* email text nullable
* address text nullable
* notes text nullable
* active boolean default true
* created_at timestamptz default now()
* updated_at timestamptz default now()

### inventory_items

* id uuid primary key default gen_random_uuid()
* supplier_id uuid references suppliers(id) nullable
* name text not null
* sku text nullable
* category text nullable
* purchase_price numeric default 0
* sale_price numeric default 0
* current_quantity numeric default 0
* reorder_level numeric default 0
* storage_location text nullable
* compatible_vehicles text nullable
* active boolean default true
* notes text nullable
* created_at timestamptz default now()
* updated_at timestamptz default now()

### job_card_parts

* id uuid primary key default gen_random_uuid()
* job_card_id uuid not null references job_cards(id) on delete cascade
* inventory_item_id uuid not null references inventory_items(id)
* quantity numeric not null
* unit_price numeric default 0
* total numeric default 0
* added_by uuid references profiles(id)
* created_at timestamptz default now()

### stock_movements

* id uuid primary key default gen_random_uuid()
* inventory_item_id uuid not null references inventory_items(id)
* job_card_id uuid references job_cards(id) nullable
* movement_type text not null
* quantity numeric not null
* unit_cost numeric nullable
* notes text nullable
* created_by uuid references profiles(id)
* created_at timestamptz default now()

### purchase_orders

* id uuid primary key default gen_random_uuid()
* supplier_id uuid references suppliers(id) nullable
* order_number text unique not null
* order_date date not null
* status text not null default 'draft'
* total_cost numeric default 0
* notes text nullable
* created_by uuid references profiles(id)
* created_at timestamptz default now()
* updated_at timestamptz default now()

### purchase_order_items

* id uuid primary key default gen_random_uuid()
* purchase_order_id uuid not null references purchase_orders(id) on delete cascade
* inventory_item_id uuid references inventory_items(id) nullable
* item_name text not null
* quantity numeric not null
* unit_cost numeric default 0
* total numeric default 0
* received_quantity numeric default 0
* created_at timestamptz default now()

### invoices

* id uuid primary key default gen_random_uuid()
* invoice_number text unique not null
* job_card_id uuid references job_cards(id) nullable
* status text not null default 'unpaid'
* issue_date date not null
* due_date date nullable
* subtotal numeric default 0
* discount numeric default 0
* tax numeric default 0
* total numeric default 0
* paid_amount numeric default 0
* remaining_amount numeric default 0
* notes text nullable
* created_by uuid references profiles(id)
* created_at timestamptz default now()
* updated_at timestamptz default now()

### invoice_items

* id uuid primary key default gen_random_uuid()
* invoice_id uuid not null references invoices(id) on delete cascade
* item_type text not null
* name text not null
* description text nullable
* quantity numeric default 1
* unit_price numeric default 0
* total numeric default 0
* created_at timestamptz default now()

### payments

* id uuid primary key default gen_random_uuid()
* invoice_id uuid not null references invoices(id) on delete cascade
* amount numeric not null
* payment_method text not null
* payment_date timestamptz not null default now()
* reference_number text nullable
* notes text nullable
* created_by uuid references profiles(id)
* created_at timestamptz default now()

### expenses

* id uuid primary key default gen_random_uuid()
* title text not null
* category text nullable
* amount numeric not null
* expense_date date not null
* notes text nullable
* created_by uuid references profiles(id)
* created_at timestamptz default now()
* updated_at timestamptz default now()

### whatsapp_templates

* id uuid primary key default gen_random_uuid()
* key text unique not null
* title_ar text not null
* title_en text not null
* body_ar text not null
* body_en text not null
* active boolean default true
* created_at timestamptz default now()
* updated_at timestamptz default now()

### audit_logs

* id uuid primary key default gen_random_uuid()
* user_id uuid references profiles(id) nullable
* action text not null
* entity_type text not null
* entity_id uuid nullable
* metadata jsonb nullable
* created_at timestamptz default now()

---

## 13. Required Indexes

Create useful indexes for performance:

* profiles.role
* customers.phone
* customers.full_name
* vehicles.plate_number
* appointments.appointment_at
* appointments.status
* job_cards.job_number
* job_cards.customer_id
* job_cards.vehicle_id
* job_cards.status
* job_cards.technician_id
* job_cards.created_at
* estimates.public_token
* estimates.status
* invoices.invoice_number
* invoices.status
* payments.invoice_id
* inventory_items.name
* inventory_items.sku
* inventory_items.current_quantity
* stock_movements.inventory_item_id
* audit_logs.created_at

---

## 14. Supabase RLS Requirements

Enable RLS on all important tables.

Even though this is a single-center app, still use RLS for security.

General role rules:

### Admin / Owner

Can manage everything.

### Reception / Service Advisor

Can manage:

* Customers
* Vehicles
* Appointments
* Job cards
* Estimates
* Customer communication

### Technician

Can view only assigned job cards.

Can update:

* Assigned tasks
* Inspection items
* Technical notes
* Task statuses

Cannot update:

* Invoices
* Payments
* Financial reports
* Settings
* Inventory prices

### Inventory Manager

Can manage:

* Inventory items
* Stock movements
* Suppliers
* Purchase orders

### Accountant / Cashier

Can manage:

* Invoices
* Payments
* Expenses
* Financial reports

### Customer Portal

Can only access limited data through secure public token.

Important:

* Do not expose all data to anonymous users.
* Public customer approval route must validate token server-side.
* Store public approval tokens securely.
* Service role key must only be used server-side.
* Client-side role checks are not enough.

---

## 15. Storage Requirements

Use Supabase Storage for:

* Center logo
* Vehicle photos
* Check-in photos
* Inspection photos
* Invoice files if generated later

Suggested buckets:

* center-assets
* vehicle-photos
* job-card-media
* inspection-media
* invoice-files

Important:

* Use storage access policies.
* Do not make private operational images publicly browsable.
* Customer portal should only show media related to the token-approved estimate/job card.

---

## 16. Main Pages / Routes

Use localized routes.

Arabic:

* `/ar/login`
* `/ar/dashboard`
* `/ar/customers`
* `/ar/customers/[id]`
* `/ar/vehicles`
* `/ar/vehicles/[id]`
* `/ar/appointments`
* `/ar/job-cards`
* `/ar/job-cards/[id]`
* `/ar/workshop`
* `/ar/inspections/[id]`
* `/ar/estimates`
* `/ar/estimates/[id]`
* `/ar/invoices`
* `/ar/invoices/[id]`
* `/ar/payments`
* `/ar/inventory`
* `/ar/suppliers`
* `/ar/purchase-orders`
* `/ar/expenses`
* `/ar/reports`
* `/ar/settings`
* `/ar/portal/estimate/[token]`

English equivalent routes should work under `/en`.

Important:

* Do not show routes/pages in sidebar if they are not implemented.
* Do not create empty placeholder pages.

---

## 17. Core Components Needed

Components:

* AppShell
* Sidebar
* Topbar
* LanguageSwitcher
* RoleGuard
* StatCard
* StatusBadge
* PriorityBadge
* LicensePlateBadge
* CustomerSearchCombobox
* VehicleSearchCombobox
* JobCardHeader
* JobStatusTimeline
* JobKanbanBoard
* InspectionChecklist
* ImageUploader
* EstimateBuilder
* InvoiceBuilder
* PaymentForm
* EmptyState
* ConfirmDialog
* DataTable
* DateRangePicker
* WhatsAppButton
* PrintLayout

Important:

* Components must support RTL and LTR.
* Use translation keys.
* Do not hardcode text inside reusable components.
* Every component action must be connected if visible.

---

## 18. Forms & Validation

Use:

* React Hook Form
* Zod

Validation examples:

* Customer phone is required.
* Vehicle plate number is required.
* Job card must have customer and vehicle.
* Estimate item quantity must be greater than 0.
* Payment amount must be greater than 0.
* Payment cannot exceed remaining invoice amount.
* Inventory quantity cannot become invalid unless admin adjustment.
* Appointment date must be valid.
* Invoice total must be calculated correctly.

Show validation messages in selected language.

---

## 19. Workflow Requirements

### Workflow 1 — New Walk-in Customer

1. Reception creates customer.
2. Reception creates vehicle.
3. Reception opens job card.
4. Reception adds complaint and odometer.
5. Technician performs inspection.
6. Service advisor creates estimate.
7. Customer approves estimate from portal.
8. Technician starts work.
9. Parts are added if needed.
10. Job moves to quality check.
11. Invoice is created.
12. Payment is recorded.
13. Vehicle is delivered.

All steps must use real database records.

### Workflow 2 — Appointment to Job Card

1. Reception creates appointment.
2. Customer arrives.
3. Appointment status becomes Arrived.
4. Appointment is converted to job card.
5. Continue normal job card workflow.

### Workflow 3 — Inspection to Estimate

1. Technician fills inspection checklist.
2. Critical/recommended items are reviewed.
3. Service advisor adds selected items to estimate.
4. Estimate is sent to customer.
5. Customer approves all or selected items.

### Workflow 4 — Parts Usage

1. Inventory manager adds parts to stock.
2. Service advisor/technician adds part to job card.
3. Stock quantity decreases.
4. Stock movement is recorded.
5. Low stock warning appears if below reorder level.

### Workflow 5 — Invoice & Payment

1. Approved estimate is converted to invoice.
2. Invoice items are created.
3. Customer pays full or partial amount.
4. Payment is recorded.
5. Invoice status updates automatically.
6. Remaining amount is recalculated.

---

## 20. Database-First Development Rule

Before building a screen, confirm the database supports it.

For every page:

1. Define needed tables.
2. Define relationships.
3. Define validation rules.
4. Define actions.
5. Then build the UI.

Never build UI first and then discover there is no table/action for it.

Example:

Do not build “Remove Part from Job Card” button unless there is:

* A table storing job card parts
* A remove action
* A stock reversal rule
* UI refresh after removal
* Success/error feedback

---

## 21. Required Functional Testing Checklist

Before saying a module is complete, manually test:

### Forms

* Submit valid data
* Submit invalid data
* Required fields show errors
* Data saves to Supabase
* User sees success message
* User sees error message if save fails
* Data refreshes after save

### Tables

* Data loads from Supabase
* Search works
* Filters work if visible
* Pagination works if visible
* Empty state appears if no data

### Buttons

Every visible button must be clicked and verified.

Check:

* Add
* Edit
* Delete
* Save
* Cancel
* Upload
* Print
* Convert
* Approve
* Reject
* Status update
* Assign technician
* Add payment
* Add part
* Remove part
* Send WhatsApp link

If a button is not working, hide it or finish it.

### Status Updates

When status changes:

* New status saves in Supabase
* UI updates
* Status history is recorded
* User sees success/error feedback

### Delete / Remove Actions

Delete should not break related data.

Use safe delete rules:

* If record has history, use archive/deactivate instead of hard delete.
* Do not hard-delete customers with invoices.
* Do not hard-delete vehicles with job cards.
* Do not hard-delete paid invoices.
* Use `active = false` where needed.

---

## 22. Print / PDF Requirements

MVP should support clean print layouts for:

* Estimate
* Invoice
* Job card summary

Important:

* Print layouts must support Arabic RTL.
* If PDF generation is added, keep it server-side.
* Do not show PDF button unless it works.

---

## 23. Reports Requirements

Reports should include filters:

* Date range
* Technician
* Status
* Payment status

Important report cards:

* Total revenue
* Paid amount
* Unpaid amount
* Number of job cards
* Average invoice value
* Delayed jobs
* Low stock items
* Expenses
* Net amount estimate: revenue minus expenses

Use real data only.

---

## 24. Seed Data

Add optional seed data for development only:

* Demo center settings
* Demo users
* Demo customers
* Demo vehicles
* Demo job cards
* Demo inventory items
* Demo invoices

Important:

* Do not mix seed data with production.
* Production pages must not depend on seed data.
* If no data exists, show proper empty states.

---

## 25. Security Requirements

* Use Supabase Auth.
* Enable RLS.
* Validate all server actions.
* Never trust client-side role checks only.
* Do not expose private customer data through public routes.
* Public portal must use secure token access.
* Add audit logs for important actions.

Audit log actions:

* Status change
* Estimate approval
* Estimate rejection
* Invoice creation
* Payment creation
* Inventory adjustment
* User role change
* Settings update

---

## 26. Performance Requirements

* Use pagination for tables.
* Use search filters.
* Avoid loading all rows at once.
* Optimize dashboard queries.
* Add database indexes.
* Avoid unnecessary client-side fetching.
* Use server components where useful.
* Use loading states.

---

## 27. MVP Implementation Phases

### Phase 1 — Foundation

* Next.js setup
* Tailwind/shadcn setup
* Custom UI direction
* i18n setup Arabic/English
* RTL/LTR support
* Supabase connection
* Auth
* Profiles and roles
* Center settings
* App shell
* Sidebar/topbar

Phase 1 is not complete unless login, language switching, RTL/LTR, and role-based navigation work.

### Phase 2 — Core Data

* Customers
* Vehicles
* Service types
* Appointments
* Basic dashboard

Phase 2 is not complete unless CRUD works with real Supabase data.

### Phase 3 — Job Operations

* Job cards
* Status history
* Technician assignment
* Workshop Kanban
* Notes
* Check-in photos if upload is implemented

Phase 3 is not complete unless job cards can move through statuses and history is recorded.

### Phase 4 — Inspection & Estimates

* Inspection templates
* Digital inspection checklist
* Inspection photos
* Estimate builder
* Public customer approval portal

Phase 4 is not complete unless customer approval/rejection works from public token link.

### Phase 5 — Inventory & Invoices

* Inventory items
* Stock movements
* Suppliers
* Job card parts
* Invoice builder
* Payments

Phase 5 is not complete unless stock decreases when parts are used and invoices update after payments.

### Phase 6 — Reports & Polish

* Owner reports
* Print layouts
* Settings
* UI polish
* Mobile responsiveness
* Empty states
* Error states
* Loading states

Phase 6 is not complete unless reports use real data.

---

## 28. Acceptance Criteria

The project is considered successful when:

* Arabic UI works as the default language.
* English UI can be switched on.
* RTL and LTR layouts work correctly.
* Users can log in.
* Roles affect access.
* Customers can be created, edited, searched, and safely deactivated.
* Vehicles can be linked to customers.
* Appointments can be created, edited, cancelled, and converted to job cards.
* Job cards can be created and tracked.
* Job statuses can be updated.
* Status history is recorded.
* Technicians can see assigned tasks.
* Digital inspection can be completed.
* Inspection photos work if upload UI exists.
* Estimate can be created from job card.
* Estimate items can be added, edited, and removed.
* Customer can approve/reject from public link.
* Approved estimate can be converted to invoice.
* Payments can be recorded.
* Invoice remaining amount updates correctly.
* Inventory quantity changes when parts are used.
* Stock movement is recorded.
* Dashboard shows real operational data.
* Reports show real data.
* UI does not look like a generic AI dashboard.
* App can be deployed on Vercel.
* Supabase RLS protects data and roles.
* No visible button is fake.
* No visible page is placeholder-only.

---

## 29. Final Development Rules for the Agent

Follow these rules strictly:

1. This is a single-center system, not SaaS.
2. Do not build multi-tenant organization logic.
3. Arabic is the default language.
4. English is supported as a secondary language.
5. Use translation files for all UI text.
6. Support RTL for Arabic and LTR for English.
7. Do not create generic AI-looking dashboard screens.
8. Use realistic workshop language and workflows.
9. Build real CRUD connected to Supabase.
10. Create database schema/migrations before UI.
11. Enable RLS on all important tables.
12. Keep service role key server-side only.
13. Do not use fake data in production pages.
14. Use reusable components.
15. Keep code clean and typed.
16. Use Zod for validation.
17. Use proper loading, empty, and error states.
18. Make the app responsive for desktop, tablet, and mobile.
19. Keep MVP focused.
20. Do not add unnecessary AI features.
21. Ask before adding paid third-party integrations.
22. Do not skip security for public approval links.
23. Do not show buttons that do not work.
24. Do not show edit/delete unless implemented.
25. Do not show filters unless they work.
26. Do not show charts unless they use real data.
27. Do not claim a phase is complete without manual testing.
28. If a feature is not working, hide it until finished.
29. Make every page feel purpose-built, not copied.
30. The final product must be usable by a real service center.

---

## 30. Suggested App Name

Use `GarageFlow` as the temporary project name unless changed later.

Possible names:

* GarageFlow
* AutoCare Pro
* WrenchOps
* مركز برو
* ورشة برو

---

## 31. Final Product Vision

The final product should feel like a real operating system for a professional auto service center.

It should help the workshop answer these questions quickly:

* Which cars are in the workshop now?
* Which jobs are waiting for approval?
* Which technician is working on what?
* Which cars are delayed?
* Which parts are low in stock?
* Which invoices are unpaid?
* What did we repair for this customer before?
* What did the customer approve exactly?
* How much money came in today?
* Which jobs are ready for delivery?

This is not just an invoice app.

It is a full workshop workflow management system for one real service center.
