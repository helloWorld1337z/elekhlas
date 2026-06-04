export type Profile = {
  id: string
  full_name: string
  role: "admin" | "reception" | "technician" | "inventory_manager" | "accountant"
  phone: string | null
  avatar_url: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export type CenterSettings = {
  id: string
  center_name: string
  logo_url: string | null
  phone: string | null
  whatsapp: string | null
  address: string | null
  tax_number: string | null
  currency: string
  default_language: string
  invoice_notes: string | null
  working_hours: Record<string, { open: string; close: string }> | null
  created_at: string
  updated_at: string
}

export type Customer = {
  id: string
  full_name: string
  phone: string
  whatsapp: string | null
  email: string | null
  address: string | null
  customer_type: string
  notes: string | null
  active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type Vehicle = {
  id: string
  customer_id: string
  make: string
  model: string
  year: number | null
  plate_number: string
  vin: string | null
  engine_number: string | null
  color: string | null
  odometer: number | null
  fuel_level: string | null
  notes: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export type ServiceType = {
  id: string
  name_ar: string
  name_en: string
  description_ar: string | null
  description_en: string | null
  active: boolean
  created_at: string
}

export type Appointment = {
  id: string
  customer_id: string
  vehicle_id: string
  appointment_at: string
  expected_duration_minutes: number | null
  service_type_id: string | null
  status: string
  assigned_advisor_id: string | null
  assigned_technician_id: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type InspectionTemplate = {
  id: string
  name_ar: string
  name_en: string
  description_ar: string | null
  description_en: string | null
  active: boolean
  created_at: string
}

export type InspectionTemplateItem = {
  id: string
  template_id: string
  section_ar: string
  section_en: string
  item_name_ar: string
  item_name_en: string
  sort_order: number
}

export type Inspection = {
  id: string
  job_card_id: string
  template_id: string | null
  status: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export type InspectionItem = {
  id: string
  inspection_id: string
  section_ar: string
  section_en: string
  item_name_ar: string
  item_name_en: string
  status: string
  notes: string | null
  recommended_repair: string | null
  estimated_labor_cost: number
  estimated_parts_cost: number
  created_at: string
  updated_at: string
}

export type MediaFile = {
  id: string
  related_type: string
  related_id: string
  file_url: string
  file_path: string
  file_type: string | null
  uploaded_by: string | null
  created_at: string
}

export type Estimate = {
  id: string
  estimate_number: string
  job_card_id: string
  status: string
  valid_until: string | null
  subtotal: number
  discount: number
  tax: number
  total: number
  public_token: string
  customer_note: string | null
  created_by: string | null
  viewed_at: string | null
  approved_at: string | null
  rejected_at: string | null
  created_at: string
  updated_at: string
}

export type EstimateItem = {
  id: string
  estimate_id: string
  item_type: string
  name: string
  description: string | null
  quantity: number
  unit_price: number
  discount: number
  total: number
  is_required: boolean
  is_recommended: boolean
  approval_status: string
  created_at: string
  updated_at: string
}

export type Invoice = {
  id: string
  invoice_number: string
  job_card_id: string | null
  customer_id: string | null
  vehicle_id: string | null
  source: string
  walk_in_customer_name: string | null
  walk_in_customer_phone: string | null
  status: string
  issue_date: string
  due_date: string | null
  subtotal: number
  discount: number
  tax: number
  total: number
  paid_amount: number
  remaining_amount: number
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type InvoiceItem = {
  id: string
  invoice_id: string
  item_type: string
  name: string
  description: string | null
  quantity: number
  unit_price: number
  total: number
  created_at: string
}

export type JobCard = {
  id: string
  job_number: string
  customer_id: string
  vehicle_id: string
  appointment_id: string | null
  advisor_id: string | null
  technician_id: string | null
  odometer: number | null
  fuel_level: string | null
  customer_complaint: string | null
  priority: string
  status: string
  expected_delivery_at: string | null
  delivered_at: string | null
  internal_notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}
