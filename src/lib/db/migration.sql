-- GarageFlow - Complete Database Schema
-- Run this in Supabase SQL Editor

-- 0. Extensions
create extension if not exists "pgcrypto";

-- 1. Tables

-- Center Settings (single row)
create table if not exists center_settings (
  id uuid primary key default gen_random_uuid(),
  center_name text not null,
  logo_url text,
  phone text,
  whatsapp text,
  address text,
  tax_number text,
  currency text default 'EGP',
  default_language text default 'ar',
  invoice_notes text,
  working_hours jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Profiles (extends auth.users)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin', 'reception', 'technician', 'inventory_manager', 'accountant')),
  phone text,
  avatar_url text,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Customers
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  whatsapp text,
  email text,
  address text,
  customer_type text default 'individual',
  notes text,
  active boolean default true,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Vehicles
create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  make text not null,
  model text not null,
  year integer,
  plate_number text not null,
  vin text,
  engine_number text,
  color text,
  odometer integer,
  fuel_level text,
  notes text,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Service Types
create table if not exists service_types (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  description_ar text,
  description_en text,
  active boolean default true,
  created_at timestamptz default now()
);

-- Appointments
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  vehicle_id uuid not null references vehicles(id),
  appointment_at timestamptz not null,
  expected_duration_minutes integer,
  service_type_id uuid references service_types(id),
  status text not null default 'pending',
  assigned_advisor_id uuid references profiles(id),
  assigned_technician_id uuid references profiles(id),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Job Cards
create table if not exists job_cards (
  id uuid primary key default gen_random_uuid(),
  job_number text unique not null,
  customer_id uuid not null references customers(id),
  vehicle_id uuid not null references vehicles(id),
  appointment_id uuid references appointments(id),
  advisor_id uuid references profiles(id),
  technician_id uuid references profiles(id),
  odometer integer,
  fuel_level text,
  customer_complaint text,
  priority text default 'normal',
  status text not null default 'new',
  expected_delivery_at timestamptz,
  delivered_at timestamptz,
  internal_notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Job Card Status History
create table if not exists job_card_status_history (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references job_cards(id) on delete cascade,
  old_status text,
  new_status text not null,
  changed_by uuid references profiles(id),
  note text,
  created_at timestamptz default now()
);

-- Job Card Notes
create table if not exists job_card_notes (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references job_cards(id) on delete cascade,
  note text not null,
  note_type text default 'internal',
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- Inspection Templates
create table if not exists inspection_templates (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  description_ar text,
  description_en text,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Inspection Template Items
create table if not exists inspection_template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references inspection_templates(id) on delete cascade,
  section_ar text not null,
  section_en text not null,
  item_name_ar text not null,
  item_name_en text not null,
  sort_order integer default 0
);

-- Inspections
create table if not exists inspections (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references job_cards(id) on delete cascade,
  template_id uuid references inspection_templates(id),
  status text not null default 'draft',
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Inspection Items
create table if not exists inspection_items (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references inspections(id) on delete cascade,
  section_ar text not null,
  section_en text not null,
  item_name_ar text not null,
  item_name_en text not null,
  status text not null default 'not_checked',
  notes text,
  recommended_repair text,
  estimated_labor_cost numeric default 0,
  estimated_parts_cost numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Media Files
create table if not exists media_files (
  id uuid primary key default gen_random_uuid(),
  related_type text not null,
  related_id uuid not null,
  file_url text not null,
  file_path text not null,
  file_type text,
  uploaded_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- Estimates
create table if not exists estimates (
  id uuid primary key default gen_random_uuid(),
  estimate_number text unique not null,
  job_card_id uuid not null references job_cards(id) on delete cascade,
  status text not null default 'draft',
  valid_until date,
  subtotal numeric default 0,
  discount numeric default 0,
  tax numeric default 0,
  total numeric default 0,
  public_token text unique not null,
  customer_note text,
  created_by uuid references profiles(id),
  viewed_at timestamptz,
  approved_at timestamptz,
  rejected_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Estimate Items
create table if not exists estimate_items (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid not null references estimates(id) on delete cascade,
  item_type text not null,
  name text not null,
  description text,
  quantity numeric default 1,
  unit_price numeric default 0,
  discount numeric default 0,
  total numeric default 0,
  is_required boolean default false,
  is_recommended boolean default false,
  approval_status text default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tasks
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references job_cards(id) on delete cascade,
  assigned_to uuid references profiles(id),
  title text not null,
  description text,
  status text not null default 'todo',
  started_at timestamptz,
  completed_at timestamptz,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Suppliers
create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  whatsapp text,
  email text,
  address text,
  notes text,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Inventory Items
create table if not exists inventory_items (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references suppliers(id),
  name text not null,
  sku text,
  category text,
  purchase_price numeric default 0,
  sale_price numeric default 0,
  current_quantity numeric default 0,
  reorder_level numeric default 0,
  storage_location text,
  compatible_vehicles text,
  active boolean default true,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Job Card Parts
create table if not exists job_card_parts (
  id uuid primary key default gen_random_uuid(),
  job_card_id uuid not null references job_cards(id) on delete cascade,
  inventory_item_id uuid not null references inventory_items(id),
  quantity numeric not null,
  unit_price numeric default 0,
  total numeric default 0,
  added_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- Stock Movements
create table if not exists stock_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references inventory_items(id),
  job_card_id uuid references job_cards(id),
  movement_type text not null,
  quantity numeric not null,
  unit_cost numeric,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- Purchase Orders
create table if not exists purchase_orders (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references suppliers(id),
  order_number text unique not null,
  order_date date not null,
  status text not null default 'draft',
  total_cost numeric default 0,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Purchase Order Items
create table if not exists purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references purchase_orders(id) on delete cascade,
  inventory_item_id uuid references inventory_items(id),
  item_name text not null,
  quantity numeric not null,
  unit_cost numeric default 0,
  total numeric default 0,
  received_quantity numeric default 0,
  created_at timestamptz default now()
);

-- Invoices
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique not null,
  job_card_id uuid references job_cards(id),
  customer_id uuid references customers(id),
  vehicle_id uuid references vehicles(id),
  source text not null default 'estimate',
  walk_in_customer_name text,
  walk_in_customer_phone text,
  status text not null default 'unpaid',
  issue_date date not null,
  due_date date,
  subtotal numeric default 0,
  discount numeric default 0,
  tax numeric default 0,
  total numeric default 0,
  paid_amount numeric default 0,
  remaining_amount numeric default 0,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Add new columns to existing invoices table (re-runnable)
alter table invoices add column if not exists source text not null default 'estimate';
alter table invoices add column if not exists walk_in_customer_name text;
alter table invoices add column if not exists walk_in_customer_phone text;
alter table invoices alter column source set default 'estimate';

-- Add status check constraint (re-runnable)
alter table invoices drop constraint if exists invoices_status_check;
alter table invoices add constraint invoices_status_check
  check (status in ('unpaid', 'partial', 'paid', 'cancelled', 'voided'));

-- Invoice Items
create table if not exists invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  item_type text not null,
  name text not null,
  description text,
  quantity numeric default 1,
  unit_price numeric default 0,
  total numeric default 0,
  created_at timestamptz default now()
);

-- Payments
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount numeric not null,
  payment_method text not null,
  payment_date timestamptz not null default now(),
  reference_number text,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- Expenses
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  amount numeric not null,
  expense_date date not null,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- WhatsApp Templates
create table if not exists whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  title_ar text not null,
  title_en text not null,
  body_ar text not null,
  body_en text not null,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Audit Logs
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb,
  created_at timestamptz default now()
);

-- 2. Indexes
create index if not exists idx_profiles_role on profiles(role);

-- 3. Grants for authenticated and service_role
-- Supabase does not auto-grant permissions when "Automatically expose new tables" is disabled.
-- These grants are required for authenticated users to access any table/function.
-- Service role also needs explicit grants for table operations via admin client.
-- RLS policies (section 4) provide row-level security on top of these base grants.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- Default privileges for future tables/functions created by the database owner
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to authenticated, service_role;
create index if not exists idx_customers_phone on customers(phone);
create index if not exists idx_customers_full_name on customers(full_name);
create index if not exists idx_vehicles_plate_number on vehicles(plate_number);
create index if not exists idx_appointments_appointment_at on appointments(appointment_at);
create index if not exists idx_appointments_status on appointments(status);
create index if not exists idx_job_cards_job_number on job_cards(job_number);
create index if not exists idx_job_cards_customer_id on job_cards(customer_id);
create index if not exists idx_job_cards_vehicle_id on job_cards(vehicle_id);
create index if not exists idx_job_cards_status on job_cards(status);
create index if not exists idx_job_cards_technician_id on job_cards(technician_id);
create index if not exists idx_job_cards_created_at on job_cards(created_at);
create index if not exists idx_estimates_public_token on estimates(public_token);
create index if not exists idx_estimates_status on estimates(status);
create index if not exists idx_invoices_invoice_number on invoices(invoice_number);
create index if not exists idx_invoices_status on invoices(status);
create index if not exists idx_invoices_source on invoices(source);
create index if not exists idx_payments_invoice_id on payments(invoice_id);
create index if not exists idx_inventory_items_name on inventory_items(name);
create index if not exists idx_inventory_items_sku on inventory_items(sku);
create index if not exists idx_inventory_items_current_quantity on inventory_items(current_quantity);
create index if not exists idx_stock_movements_inventory_item_id on stock_movements(inventory_item_id);
create index if not exists idx_audit_logs_created_at on audit_logs(created_at);

-- 4. Row Level Security

-- Helper function to get user role
create or replace function get_user_role()
returns text
language sql
stable
security definer
as $$
  select role from profiles where id = auth.uid()
$$;

-- Helper: check if user is admin
create or replace function is_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- Enable RLS on all tables
alter table center_settings enable row level security;
alter table profiles enable row level security;
alter table customers enable row level security;
alter table vehicles enable row level security;
alter table service_types enable row level security;
alter table appointments enable row level security;
alter table job_cards enable row level security;
alter table job_card_status_history enable row level security;
alter table job_card_notes enable row level security;
alter table inspection_templates enable row level security;
alter table inspection_template_items enable row level security;
alter table inspections enable row level security;
alter table inspection_items enable row level security;
alter table media_files enable row level security;
alter table estimates enable row level security;
alter table estimate_items enable row level security;
alter table tasks enable row level security;
alter table suppliers enable row level security;
alter table inventory_items enable row level security;
alter table job_card_parts enable row level security;
alter table stock_movements enable row level security;
alter table purchase_orders enable row level security;
alter table purchase_order_items enable row level security;
alter table invoices enable row level security;
alter table invoice_items enable row level security;
alter table payments enable row level security;
alter table expenses enable row level security;
alter table whatsapp_templates enable row level security;
alter table audit_logs enable row level security;

-- 5. RLS Policies

-- Center Settings: only authenticated users can read, only admins can write
drop policy if exists "Anyone authenticated can read center_settings" on center_settings;
create policy "Anyone authenticated can read center_settings"
  on center_settings for select
  using (auth.role() = 'authenticated');

drop policy if exists "Only admins can insert center_settings" on center_settings;
create policy "Only admins can insert center_settings"
  on center_settings for insert
  with check (is_admin());

drop policy if exists "Only admins can update center_settings" on center_settings;
create policy "Only admins can update center_settings"
  on center_settings for update
  using (is_admin());

-- Profiles: users can read all profiles, only admins can write roles
drop policy if exists "Anyone authenticated can read profiles" on profiles;
create policy "Anyone authenticated can read profiles"
  on profiles for select
  using (auth.role() = 'authenticated');

drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile"
  on profiles for update
  using (id = auth.uid() or is_admin());

drop policy if exists "Only admins can insert profiles" on profiles;
create policy "Only admins can insert profiles"
  on profiles for insert
  with check (is_admin());

-- Customers: all authenticated users can read
drop policy if exists "Authenticated users can read customers" on customers;
create policy "Authenticated users can read customers"
  on customers for select
  using (auth.role() = 'authenticated');

drop policy if exists "Reception, admin, and accountant can insert customers" on customers;
create policy "Reception, admin, and accountant can insert customers"
  on customers for insert
  with check (get_user_role() in ('admin', 'reception', 'accountant'));

drop policy if exists "Reception, admin, and accountant can update customers" on customers;
create policy "Reception, admin, and accountant can update customers"
  on customers for update
  using (get_user_role() in ('admin', 'reception', 'accountant'));

-- Vehicles
drop policy if exists "Authenticated users can read vehicles" on vehicles;
create policy "Authenticated users can read vehicles"
  on vehicles for select
  using (auth.role() = 'authenticated');

drop policy if exists "Reception and admin can insert vehicles" on vehicles;
create policy "Reception and admin can insert vehicles"
  on vehicles for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Reception and admin can update vehicles" on vehicles;
create policy "Reception and admin can update vehicles"
  on vehicles for update
  using (get_user_role() in ('admin', 'reception'));

-- Service Types
drop policy if exists "Authenticated users can read service_types" on service_types;
create policy "Authenticated users can read service_types"
  on service_types for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and reception can insert service_types" on service_types;
create policy "Admin and reception can insert service_types"
  on service_types for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Admin and reception can update service_types" on service_types;
create policy "Admin and reception can update service_types"
  on service_types for update
  using (get_user_role() in ('admin', 'reception'));

-- Appointments
drop policy if exists "Authenticated users can read appointments" on appointments;
create policy "Authenticated users can read appointments"
  on appointments for select
  using (auth.role() = 'authenticated');

drop policy if exists "Reception and admin can manage appointments" on appointments;
create policy "Reception and admin can manage appointments"
  on appointments for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Reception and admin can update appointments" on appointments;
create policy "Reception and admin can update appointments"
  on appointments for update
  using (get_user_role() in ('admin', 'reception'));

-- Job Cards
drop policy if exists "Authenticated users can read job_cards" on job_cards;
create policy "Authenticated users can read job_cards"
  on job_cards for select
  using (
    auth.role() = 'authenticated' and (
      is_admin() or
      get_user_role() = 'reception' or
      get_user_role() = 'accountant' or
      technician_id = auth.uid()
    )
  );

drop policy if exists "Admin and reception can insert job_cards" on job_cards;
create policy "Admin and reception can insert job_cards"
  on job_cards for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Admin and reception can update job_cards" on job_cards;
create policy "Admin and reception can update job_cards"
  on job_cards for update
  using (get_user_role() in ('admin', 'reception'));

drop policy if exists "Technicians can update assigned job cards" on job_cards;
create policy "Technicians can update assigned job cards"
  on job_cards for update
  using (technician_id = auth.uid());

-- Job Card Status History
drop policy if exists "Authenticated users can read status history" on job_card_status_history;
create policy "Authenticated users can read status history"
  on job_card_status_history for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert status history" on job_card_status_history;
create policy "Authenticated users can insert status history"
  on job_card_status_history for insert
  with check (auth.role() = 'authenticated');

-- Job Card Notes
drop policy if exists "Authenticated users can read notes" on job_card_notes;
create policy "Authenticated users can read notes"
  on job_card_notes for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert notes" on job_card_notes;
create policy "Authenticated users can insert notes"
  on job_card_notes for insert
  with check (auth.role() = 'authenticated');

-- Inspection Templates
drop policy if exists "Authenticated users can read inspection_templates" on inspection_templates;
create policy "Authenticated users can read inspection_templates"
  on inspection_templates for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin can manage inspection_templates" on inspection_templates;
create policy "Admin can manage inspection_templates"
  on inspection_templates for insert
  with check (is_admin());

drop policy if exists "Admin can update inspection_templates" on inspection_templates;
create policy "Admin can update inspection_templates"
  on inspection_templates for update
  using (is_admin());

-- Inspection Template Items
drop policy if exists "Authenticated users can read template items" on inspection_template_items;
create policy "Authenticated users can read template items"
  on inspection_template_items for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin can manage template items" on inspection_template_items;
create policy "Admin can manage template items"
  on inspection_template_items for insert
  with check (is_admin());

drop policy if exists "Admin can update template items" on inspection_template_items;
create policy "Admin can update template items"
  on inspection_template_items for update
  using (is_admin());

drop policy if exists "Admin can delete template items" on inspection_template_items;
create policy "Admin can delete template items"
  on inspection_template_items for delete
  using (is_admin());

-- Inspections
drop policy if exists "Authenticated users can read inspections" on inspections;
create policy "Authenticated users can read inspections"
  on inspections for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and technicians can manage inspections" on inspections;
create policy "Admin and technicians can manage inspections"
  on inspections for insert
  with check (get_user_role() in ('admin', 'technician'));

drop policy if exists "Admin and technicians can update inspections" on inspections;
create policy "Admin and technicians can update inspections"
  on inspections for update
  using (get_user_role() in ('admin', 'technician'));

-- Inspection Items
drop policy if exists "Authenticated users can read inspection_items" on inspection_items;
create policy "Authenticated users can read inspection_items"
  on inspection_items for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and technicians can manage inspection_items" on inspection_items;
create policy "Admin and technicians can manage inspection_items"
  on inspection_items for insert
  with check (get_user_role() in ('admin', 'technician'));

drop policy if exists "Admin and technicians can update inspection_items" on inspection_items;
create policy "Admin and technicians can update inspection_items"
  on inspection_items for update
  using (get_user_role() in ('admin', 'technician'));

-- Media Files
drop policy if exists "Authenticated users can read media_files" on media_files;
create policy "Authenticated users can read media_files"
  on media_files for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert media_files" on media_files;
create policy "Authenticated users can insert media_files"
  on media_files for insert
  with check (auth.role() = 'authenticated');

-- Estimates
drop policy if exists "Authenticated users can read estimates" on estimates;
create policy "Authenticated users can read estimates"
  on estimates for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and reception can manage estimates" on estimates;
create policy "Admin and reception can manage estimates"
  on estimates for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Admin and reception can update estimates" on estimates;
create policy "Admin and reception can update estimates"
  on estimates for update
  using (get_user_role() in ('admin', 'reception'));

-- Estimate Items
drop policy if exists "Authenticated users can read estimate_items" on estimate_items;
create policy "Authenticated users can read estimate_items"
  on estimate_items for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and reception can manage estimate_items" on estimate_items;
create policy "Admin and reception can manage estimate_items"
  on estimate_items for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Admin and reception can update estimate_items" on estimate_items;
create policy "Admin and reception can update estimate_items"
  on estimate_items for update
  using (get_user_role() in ('admin', 'reception'));

-- Tasks
drop policy if exists "Authenticated users can read tasks" on tasks;
create policy "Authenticated users can read tasks"
  on tasks for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and reception can manage tasks" on tasks;
create policy "Admin and reception can manage tasks"
  on tasks for insert
  with check (get_user_role() in ('admin', 'reception'));

drop policy if exists "Admin, reception, and technician can update tasks" on tasks;
create policy "Admin, reception, and technician can update tasks"
  on tasks for update
  using (get_user_role() in ('admin', 'reception', 'technician'));

-- Suppliers
drop policy if exists "Authenticated users can read suppliers" on suppliers;
create policy "Authenticated users can read suppliers"
  on suppliers for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and inventory_manager can manage suppliers" on suppliers;
create policy "Admin and inventory_manager can manage suppliers"
  on suppliers for insert
  with check (get_user_role() in ('admin', 'inventory_manager'));

drop policy if exists "Admin and inventory_manager can update suppliers" on suppliers;
create policy "Admin and inventory_manager can update suppliers"
  on suppliers for update
  using (get_user_role() in ('admin', 'inventory_manager'));

-- Inventory Items
drop policy if exists "Authenticated users can read inventory_items" on inventory_items;
create policy "Authenticated users can read inventory_items"
  on inventory_items for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and inventory_manager can manage inventory" on inventory_items;
create policy "Admin and inventory_manager can manage inventory"
  on inventory_items for insert
  with check (get_user_role() in ('admin', 'inventory_manager'));

drop policy if exists "Admin and inventory_manager can update inventory" on inventory_items;
create policy "Admin and inventory_manager can update inventory"
  on inventory_items for update
  using (get_user_role() in ('admin', 'inventory_manager'));

-- Job Card Parts
drop policy if exists "Authenticated users can read job_card_parts" on job_card_parts;
create policy "Authenticated users can read job_card_parts"
  on job_card_parts for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin, reception, inventory_manager can manage job_card_parts" on job_card_parts;
create policy "Admin, reception, inventory_manager can manage job_card_parts"
  on job_card_parts for insert
  with check (get_user_role() in ('admin', 'reception', 'inventory_manager'));

-- Stock Movements
drop policy if exists "Authenticated users can read stock_movements" on stock_movements;
create policy "Authenticated users can read stock_movements"
  on stock_movements for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and inventory_manager can manage stock_movements" on stock_movements;
create policy "Admin and inventory_manager can manage stock_movements"
  on stock_movements for insert
  with check (get_user_role() in ('admin', 'inventory_manager'));

-- Purchase Orders
drop policy if exists "Authenticated users can read purchase_orders" on purchase_orders;
create policy "Authenticated users can read purchase_orders"
  on purchase_orders for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and inventory_manager can manage purchase_orders" on purchase_orders;
create policy "Admin and inventory_manager can manage purchase_orders"
  on purchase_orders for insert
  with check (get_user_role() in ('admin', 'inventory_manager'));

drop policy if exists "Admin and inventory_manager can update purchase_orders" on purchase_orders;
create policy "Admin and inventory_manager can update purchase_orders"
  on purchase_orders for update
  using (get_user_role() in ('admin', 'inventory_manager'));

-- Purchase Order Items
drop policy if exists "Authenticated users can read purchase_order_items" on purchase_order_items;
create policy "Authenticated users can read purchase_order_items"
  on purchase_order_items for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and inventory_manager can manage purchase_order_items" on purchase_order_items;
create policy "Admin and inventory_manager can manage purchase_order_items"
  on purchase_order_items for insert
  with check (get_user_role() in ('admin', 'inventory_manager'));

drop policy if exists "Admin and inventory_manager can update purchase_order_items" on purchase_order_items;
create policy "Admin and inventory_manager can update purchase_order_items"
  on purchase_order_items for update
  using (get_user_role() in ('admin', 'inventory_manager'));

-- Invoices
drop policy if exists "Authenticated users can read invoices" on invoices;
create policy "Authenticated users can read invoices"
  on invoices for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and accountant can manage invoices" on invoices;
create policy "Admin and accountant can manage invoices"
  on invoices for insert
  with check (get_user_role() in ('admin', 'accountant'));

drop policy if exists "Admin and accountant can update invoices" on invoices;
drop policy if exists "Only admins can update invoices" on invoices;
create policy "Only admins can update invoices"
  on invoices for update
  using (is_admin());

drop policy if exists "Only admins can delete invoices" on invoices;
create policy "Only admins can delete invoices"
  on invoices for delete
  using (is_admin());

-- Invoice Items
drop policy if exists "Authenticated users can read invoice_items" on invoice_items;
create policy "Authenticated users can read invoice_items"
  on invoice_items for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and accountant can manage invoice_items" on invoice_items;
create policy "Admin and accountant can manage invoice_items"
  on invoice_items for insert
  with check (get_user_role() in ('admin', 'accountant'));

drop policy if exists "Admin and accountant can update invoice_items" on invoice_items;
drop policy if exists "Only admins can update invoice_items" on invoice_items;
create policy "Only admins can update invoice_items"
  on invoice_items for update
  using (is_admin());

drop policy if exists "Admin and accountant can delete invoice_items" on invoice_items;
drop policy if exists "Only admins can delete invoice_items" on invoice_items;
create policy "Only admins can delete invoice_items"
  on invoice_items for delete
  using (is_admin());

-- Payments
drop policy if exists "Authenticated users can read payments" on payments;
create policy "Authenticated users can read payments"
  on payments for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and accountant can manage payments" on payments;
create policy "Admin and accountant can manage payments"
  on payments for insert
  with check (get_user_role() in ('admin', 'accountant'));

-- Expenses
drop policy if exists "Authenticated users can read expenses" on expenses;
create policy "Authenticated users can read expenses"
  on expenses for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admin and accountant can manage expenses" on expenses;
create policy "Admin and accountant can manage expenses"
  on expenses for insert
  with check (get_user_role() in ('admin', 'accountant'));

drop policy if exists "Admin and accountant can update expenses" on expenses;
create policy "Admin and accountant can update expenses"
  on expenses for update
  using (get_user_role() in ('admin', 'accountant'));

-- WhatsApp Templates
drop policy if exists "Authenticated users can read whatsapp_templates" on whatsapp_templates;
create policy "Authenticated users can read whatsapp_templates"
  on whatsapp_templates for select
  using (auth.role() = 'authenticated');

drop policy if exists "Only admins can manage whatsapp_templates" on whatsapp_templates;
create policy "Only admins can manage whatsapp_templates"
  on whatsapp_templates for insert
  with check (is_admin());

drop policy if exists "Only admins can update whatsapp_templates" on whatsapp_templates;
create policy "Only admins can update whatsapp_templates"
  on whatsapp_templates for update
  using (is_admin());

-- Audit Logs
drop policy if exists "Authenticated users can read audit_logs" on audit_logs;
create policy "Authenticated users can read audit_logs"
  on audit_logs for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert audit_logs" on audit_logs;
create policy "Authenticated users can insert audit_logs"
  on audit_logs for insert
  with check (auth.role() = 'authenticated');

-- 6. Auto-update updated_at trigger
create or replace function update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at_profiles on profiles;
create trigger set_updated_at_profiles
  before update on profiles
  for each row execute function update_updated_at_column();

drop trigger if exists set_updated_at_customers on customers;
create trigger set_updated_at_customers
  before update on customers
  for each row execute function update_updated_at_column();

drop trigger if exists set_updated_at_vehicles on vehicles;
create trigger set_updated_at_vehicles
  before update on vehicles
  for each row execute function update_updated_at_column();

drop trigger if exists set_updated_at_job_cards on job_cards;
create trigger set_updated_at_job_cards
  before update on job_cards
  for each row execute function update_updated_at_column();

drop trigger if exists set_updated_at_invoices on invoices;
create trigger set_updated_at_invoices
  before update on invoices
  for each row execute function update_updated_at_column();

drop trigger if exists set_updated_at_center_settings on center_settings;
create trigger set_updated_at_center_settings
  before update on center_settings
  for each row execute function update_updated_at_column();

-- 8. Storage bucket for inspection photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inspection-photos', 'inspection-photos', true, 5242880, '{image/jpeg,image/png,image/webp}')
on conflict (id) do nothing;

-- Allow authenticated users to upload files to inspection-photos bucket
drop policy if exists "Authenticated users can upload inspection photos" on storage.objects;
create policy "Authenticated users can upload inspection photos"
  on storage.objects for insert
  with check (
    bucket_id = 'inspection-photos' and
    auth.role() = 'authenticated'
  );

-- Allow authenticated users to read files from inspection-photos bucket
drop policy if exists "Authenticated users can read inspection photos" on storage.objects;
create policy "Authenticated users can read inspection photos"
  on storage.objects for select
  using (
    bucket_id = 'inspection-photos' and
    auth.role() = 'authenticated'
  );

-- 7. Center Settings — singleton enforcement and seed
-- Deduplicate: keep only the most recently updated row
with keep as (
  select id from center_settings
  order by updated_at desc nulls last, created_at desc nulls last
  limit 1
)
delete from center_settings
where id not in (select id from keep)
and exists (select 1 from center_settings);

-- Add singleton index to prevent future duplicates
create unique index if not exists center_settings_singleton_idx
on center_settings ((true));

-- Seed only if the table is completely empty
insert into center_settings (center_name, phone, currency, default_language)
select 'GarageFlow Center', '+201234567890', 'EGP', 'ar'
where not exists (select 1 from center_settings);

-- Note: The first admin must be created via Supabase SQL Editor (runs as superuser, bypasses RLS):
-- After creating the auth user in Supabase Auth UI, run:
--   insert into profiles (id, full_name, role, active) values ('<auth_user_id>', 'Admin', 'admin', true);
-- After that, only existing admins can create additional users through the app.
