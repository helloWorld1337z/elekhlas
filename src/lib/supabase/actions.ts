"use server"

import { z } from "zod"
import { createClient } from "./server"
import { createAdminClient } from "./admin"
import type { Profile } from "./types"

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export async function login(formData: FormData) {
  const validated = loginSchema.parse({
    email: formData.get("email"),
    password: formData.get("password"),
  })

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(validated)

  if (error) throw new Error(error.message)
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  return data as Profile | null
}

export async function createUser(inviteData: {
  email: string
  password: string
  full_name: string
  role: Profile["role"]
}) {
  const adminClient = createAdminClient()

  const { data: authUser, error: createError } = await adminClient.auth.admin.createUser({
    email: inviteData.email,
    password: inviteData.password,
    email_confirm: true,
  })

  if (createError) throw new Error(createError.message)
  if (!authUser.user) throw new Error("Failed to create user")

  const { error: profileError } = await adminClient.from("profiles").insert({
    id: authUser.user.id,
    full_name: inviteData.full_name,
    role: inviteData.role,
    active: true,
  })

  if (profileError) throw new Error(profileError.message)
}

export async function updateProfile(
  id: string,
  data: Partial<Pick<Profile, "full_name" | "role" | "phone" | "active">>
) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("profiles")
    .update(data)
    .eq("id", id)

  if (error) throw new Error(error.message)
}

// Center Settings

const centerSettingsSchema = z.object({
  center_name: z.string().min(1),
  phone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  address: z.string().nullable(),
  tax_number: z.string().nullable(),
  currency: z.string().default("EGP"),
  default_language: z.string().default("ar"),
  invoice_notes: z.string().nullable(),
})

export async function getCenterSettings() {
  const supabase = await createClient()
  const { data } = await supabase
    .from("center_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single()

  return data
}

export async function upsertCenterSettings(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => {
    raw[key] = value
  })

  const validated = centerSettingsSchema.parse(raw)

  const supabase = await createClient()
  const { data: existing } = await supabase
    .from("center_settings")
    .select("id")
    .limit(1)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from("center_settings")
      .update({ ...validated, updated_at: new Date().toISOString() })
      .eq("id", existing.id)

    if (error) throw new Error(error.message)
  } else {
    const { error } = await supabase
      .from("center_settings")
      .insert(validated)

    if (error) throw new Error(error.message)
  }
}

// ---- Customers ----

const customerSchema = z.object({
  full_name: z.string().min(1),
  phone: z.string().min(1),
  whatsapp: z.string().optional().default(""),
  email: z.string().optional().default(""),
  address: z.string().optional().default(""),
  customer_type: z.string().optional().default("individual"),
  notes: z.string().optional().default(""),
})

export async function createCustomer(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = customerSchema.parse(raw)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .single()

  const { error } = await supabase.from("customers").insert({
    full_name: validated.full_name,
    phone: validated.phone,
    whatsapp: validated.whatsapp || null,
    email: validated.email || null,
    address: validated.address || null,
    customer_type: validated.customer_type,
    notes: validated.notes || null,
    created_by: profile?.id || null,
  })
  if (error) throw new Error(error.message)
}

export async function updateCustomer(id: string, formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = customerSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase
    .from("customers")
    .update({
      full_name: validated.full_name,
      phone: validated.phone,
      whatsapp: validated.whatsapp || null,
      email: validated.email || null,
      address: validated.address || null,
      customer_type: validated.customer_type,
      notes: validated.notes || null,
    })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function deactivateCustomer(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("customers")
    .update({ active: false })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function reactivateCustomer(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("customers")
    .update({ active: true })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

// ---- Vehicles ----

const vehicleSchema = z.object({
  customer_id: z.string().min(1),
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.string().optional().default(""),
  plate_number: z.string().min(1),
  vin: z.string().optional().default(""),
  engine_number: z.string().optional().default(""),
  color: z.string().optional().default(""),
  odometer: z.string().optional().default(""),
  fuel_level: z.string().optional().default(""),
  notes: z.string().optional().default(""),
})

export async function createVehicle(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = vehicleSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase.from("vehicles").insert({
    customer_id: validated.customer_id,
    make: validated.make,
    model: validated.model,
    year: validated.year ? parseInt(validated.year) : null,
    plate_number: validated.plate_number,
    vin: validated.vin || null,
    engine_number: validated.engine_number || null,
    color: validated.color || null,
    odometer: validated.odometer ? parseInt(validated.odometer) : null,
    fuel_level: validated.fuel_level || null,
    notes: validated.notes || null,
  })
  if (error) throw new Error(error.message)
}

export async function updateVehicle(id: string, formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = vehicleSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase
    .from("vehicles")
    .update({
      customer_id: validated.customer_id,
      make: validated.make,
      model: validated.model,
      year: validated.year ? parseInt(validated.year) : null,
      plate_number: validated.plate_number,
      vin: validated.vin || null,
      engine_number: validated.engine_number || null,
      color: validated.color || null,
      odometer: validated.odometer ? parseInt(validated.odometer) : null,
      fuel_level: validated.fuel_level || null,
      notes: validated.notes || null,
    })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function deactivateVehicle(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("vehicles")
    .update({ active: false })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function reactivateVehicle(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("vehicles")
    .update({ active: true })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

// ---- Service Types ----

const serviceTypeSchema = z.object({
  name_ar: z.string().min(1),
  name_en: z.string().min(1),
  description_ar: z.string().optional().default(""),
  description_en: z.string().optional().default(""),
})

export async function createServiceType(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = serviceTypeSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase.from("service_types").insert({
    name_ar: validated.name_ar,
    name_en: validated.name_en,
    description_ar: validated.description_ar || null,
    description_en: validated.description_en || null,
  })
  if (error) throw new Error(error.message)
}

export async function updateServiceType(id: string, formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = serviceTypeSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase
    .from("service_types")
    .update({
      name_ar: validated.name_ar,
      name_en: validated.name_en,
      description_ar: validated.description_ar || null,
      description_en: validated.description_en || null,
    })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function deactivateServiceType(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("service_types")
    .update({ active: false })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function reactivateServiceType(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("service_types")
    .update({ active: true })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

// ---- Appointments ----

const appointmentSchema = z.object({
  customer_id: z.string().min(1),
  vehicle_id: z.string().min(1),
  appointment_at: z.string().min(1),
  expected_duration_minutes: z.string().optional().default(""),
  service_type_id: z.string().optional().default(""),
  notes: z.string().optional().default(""),
})

export async function createAppointment(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = appointmentSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase.from("appointments").insert({
    customer_id: validated.customer_id,
    vehicle_id: validated.vehicle_id,
    appointment_at: validated.appointment_at,
    expected_duration_minutes: validated.expected_duration_minutes ? parseInt(validated.expected_duration_minutes) : null,
    service_type_id: validated.service_type_id || null,
    notes: validated.notes || null,
    status: "pending",
  })
  if (error) throw new Error(error.message)
}

export async function updateAppointment(id: string, formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = appointmentSchema.parse(raw)
  const supabase = await createClient()
  const { error } = await supabase
    .from("appointments")
    .update({
      customer_id: validated.customer_id,
      vehicle_id: validated.vehicle_id,
      appointment_at: validated.appointment_at,
      expected_duration_minutes: validated.expected_duration_minutes ? parseInt(validated.expected_duration_minutes) : null,
      service_type_id: validated.service_type_id || null,
      notes: validated.notes || null,
    })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function cancelAppointment(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", id)
  if (error) throw new Error(error.message)
}

export async function convertAppointmentToJobCard(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const appointmentId = raw.appointment_id as string
  const customerId = raw.customer_id as string
  const vehicleId = raw.vehicle_id as string
  const customerComplaint = (raw.customer_complaint as string) || ""
  const assignedTechnicianId = (raw.assigned_technician_id as string) || ""
  const priority = (raw.priority as string) || "normal"
  const odometer = raw.odometer ? parseInt(raw.odometer as string) : null
  const fuelLevel = (raw.fuel_level as string) || ""

  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .single()
  if (!profile) throw new Error("Profile not found")

  const jobNumber = `JOB-${Date.now().toString(36).toUpperCase()}`

  const { data: jobCard, error: jobError } = await supabase
    .from("job_cards")
    .insert({
      job_number: jobNumber,
      customer_id: customerId,
      vehicle_id: vehicleId,
      appointment_id: appointmentId,
      advisor_id: profile.id,
      technician_id: assignedTechnicianId || null,
      odometer,
      fuel_level: fuelLevel || null,
      customer_complaint: customerComplaint || null,
      priority,
      status: "new",
      created_by: profile.id,
    })
    .select("id")
    .single()
  if (jobError) throw new Error(jobError.message)

  const { error: updateError } = await supabase
    .from("appointments")
    .update({ status: "converted_to_job_card" })
    .eq("id", appointmentId)
  if (updateError) throw new Error(updateError.message)

  const { error: historyError } = await supabase.from("job_card_status_history").insert({
    job_card_id: jobCard.id,
    old_status: null,
    new_status: "new",
    changed_by: profile.id,
    note: "Created from appointment conversion",
  })
  if (historyError) throw new Error(historyError.message)
}

// ---- Public Estimate Approval (uses admin client to bypass RLS) ----

export async function approveAllEstimateItems(estimateId: string) {
  const admin = createAdminClient()
  const { error: itemsError } = await admin
    .from("estimate_items")
    .update({ approval_status: "approved" })
    .eq("estimate_id", estimateId)
  if (itemsError) throw new Error(itemsError.message)

  const { error: estError } = await admin
    .from("estimates")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("id", estimateId)
  if (estError) throw new Error(estError.message)
}

export async function approveSelectedEstimateItems(estimateId: string, selectedIds: string[]) {
  const admin = createAdminClient()
  const { error: approveError } = await admin
    .from("estimate_items")
    .update({ approval_status: "approved" })
    .in("id", selectedIds)
  if (approveError) throw new Error(approveError.message)

  const { error: rejectError } = await admin
    .from("estimate_items")
    .update({ approval_status: "rejected" })
    .eq("estimate_id", estimateId)
    .not("id", "in", `(${selectedIds.map((id) => `"${id}"`).join(",")})`)
  if (rejectError) throw new Error(rejectError.message)

  const { error: estError } = await admin
    .from("estimates")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("id", estimateId)
  if (estError) throw new Error(estError.message)
}

export async function rejectAllEstimateItems(estimateId: string) {
  const admin = createAdminClient()
  const { error: itemsError } = await admin
    .from("estimate_items")
    .update({ approval_status: "rejected" })
    .eq("estimate_id", estimateId)
  if (itemsError) throw new Error(itemsError.message)

  const { error: estError } = await admin
    .from("estimates")
    .update({ status: "rejected", rejected_at: new Date().toISOString() })
    .eq("id", estimateId)
  if (estError) throw new Error(estError.message)
}

// ---- Direct Invoices ----

const directInvoiceSchema = z.object({
  customer_id: z.string().optional().default(""),
  vehicle_id: z.string().optional().default(""),
  walk_in_customer_name: z.string().optional().default(""),
  walk_in_customer_phone: z.string().optional().default(""),
  issue_date: z.string().min(1),
  due_date: z.string().optional().default(""),
  discount: z.string().optional().default("0"),
  tax: z.string().optional().default("0"),
  notes: z.string().optional().default(""),
  items: z.string().min(1, "At least one item is required"),
})

export async function createDirectInvoice(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = directInvoiceSchema.parse(raw)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  // Parse items JSON
  let items: Array<{ item_type: string; name: string; description: string; quantity: number; unit_price: number; total: number }>
  try { items = JSON.parse(validated.items) } catch { throw new Error("Invalid items data") }
  if (items.length === 0) throw new Error("At least one item is required")

  // Validate all items
  for (const item of items) {
    if (item.quantity <= 0) throw new Error("Quantity must be greater than 0")
    if (item.unit_price < 0) throw new Error("Unit price must be 0 or greater")
  }

  const customerId = validated.customer_id || null
  const walkInName = validated.walk_in_customer_name || null
  if (!customerId && !walkInName) throw new Error("Either select a customer or enter walk-in customer name")

  const discount = parseFloat(validated.discount) || 0
  const tax = parseFloat(validated.tax) || 0
  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const total = subtotal + tax - discount

  const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`

  const { data: invoice, error: invError } = await supabase
    .from("invoices")
    .insert({
      invoice_number: invoiceNumber,
      customer_id: customerId,
      vehicle_id: validated.vehicle_id || null,
      source: "direct",
      walk_in_customer_name: walkInName,
      walk_in_customer_phone: validated.walk_in_customer_phone || null,
      issue_date: validated.issue_date,
      due_date: validated.due_date || null,
      subtotal,
      discount,
      tax,
      total,
      paid_amount: 0,
      remaining_amount: total,
      notes: validated.notes || null,
      created_by: user.id,
    })
    .select("id")
    .single()
  if (invError) throw new Error(invError.message)

  const { error: itemsError } = await supabase
    .from("invoice_items")
    .insert(
      items.map((item) => ({
        invoice_id: invoice.id,
        item_type: item.item_type,
        name: item.name,
        description: item.description || null,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.total,
      }))
    )
  if (itemsError) throw new Error(itemsError.message)
}

// ---- Invoice Admin Actions ----

const updateInvoiceSchema = z.object({
  invoice_id: z.string().min(1),
  customer_id: z.string().optional().default(""),
  vehicle_id: z.string().optional().default(""),
  walk_in_customer_name: z.string().optional().default(""),
  walk_in_customer_phone: z.string().optional().default(""),
  discount: z.string().optional().default("0"),
  tax: z.string().optional().default("0"),
  notes: z.string().optional().default(""),
  items: z.string().min(1, "At least one item is required"),
})

export async function updateInvoice(formData: FormData): Promise<{ error?: string; paymentExceedsTotal?: { paid: number; newTotal: number } }> {
  try {
    const raw: Record<string, unknown> = {}
    formData.forEach((value, key) => { raw[key] = value })
    const validated = updateInvoiceSchema.parse(raw)

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Not authenticated" }
    const { data: caller } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!caller || caller.role !== "admin") return { error: "Only admins can edit invoices" }

    let items: Array<{ id?: string; item_type: string; name: string; description: string; quantity: number; unit_price: number; total: number }>
    try { items = JSON.parse(validated.items) } catch { return { error: "Invalid items data" } }
    if (items.length === 0) return { error: "At least one item is required" }

    const discount = parseFloat(validated.discount) || 0
    const tax = parseFloat(validated.tax) || 0
    const subtotal = items.reduce((sum, item) => sum + item.total, 0)
    const total = Math.max(0, subtotal - discount + tax)

    const admin = createAdminClient()

    const { data: currentInvoice, error: readError } = await admin
      .from("invoices")
      .select("paid_amount, remaining_amount, status")
      .eq("id", validated.invoice_id)
      .single()
    if (readError || !currentInvoice) return { error: "Invoice not found" }

    if (currentInvoice.paid_amount > total) {
      return {
        error: `PAYMENT_EXCEEDS_TOTAL:${currentInvoice.paid_amount}:${total}`,
        paymentExceedsTotal: { paid: currentInvoice.paid_amount, newTotal: total },
      }
    }

    const newRemaining = Math.max(0, total - currentInvoice.paid_amount)
    const newStatus = currentInvoice.paid_amount >= total ? "paid" : currentInvoice.paid_amount > 0 ? "partial" : "unpaid"

    const customerId = validated.customer_id || null
    const walkInName = validated.walk_in_customer_name || null

    const { error: invError } = await admin
      .from("invoices")
      .update({
        customer_id: customerId,
        vehicle_id: validated.vehicle_id || null,
        walk_in_customer_name: walkInName,
        walk_in_customer_phone: validated.walk_in_customer_phone || null,
        subtotal,
        discount,
        tax,
        total,
        remaining_amount: newRemaining,
        status: newStatus,
        notes: validated.notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", validated.invoice_id)
    if (invError) return { error: invError.message }

    const { error: delItemsError } = await admin.from("invoice_items").delete().eq("invoice_id", validated.invoice_id)
    if (delItemsError) return { error: delItemsError.message }

    if (items.length > 0) {
      const { error: insItemsError } = await admin.from("invoice_items").insert(
        items.map((item) => ({
          invoice_id: validated.invoice_id,
          item_type: item.item_type,
          name: item.name,
          description: item.description || null,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total: item.total,
        }))
      )
      if (insItemsError) return { error: insItemsError.message }
    }

    return {}
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update invoice" }
  }
}

export async function deleteInvoice(invoiceId: string): Promise<{ error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Not authenticated" }
    const { data: caller } = await supabase.from("profiles").select("role").eq("id", user.id).single()
    if (!caller || caller.role !== "admin") return { error: "Only admins can delete invoices" }

    const admin = createAdminClient()

    const { count: paymentCount } = await admin
      .from("payments")
      .select("*", { count: "exact", head: true })
      .eq("invoice_id", invoiceId)
    if (paymentCount && paymentCount > 0) {
      return { error: "Cannot delete invoice with existing payments. Use void instead." }
    }

    const { error: delItems } = await admin.from("invoice_items").delete().eq("invoice_id", invoiceId)
    if (delItems) return { error: delItems.message }

    const { error: delInv } = await admin.from("invoices").delete().eq("id", invoiceId)
    if (delInv) return { error: delInv.message }

    return {}
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete invoice" }
  }
}

export async function voidInvoice(invoiceId: string): Promise<{ error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: "Not authenticated" }
    const { data: caller } = await supabase.from("profiles").select("role, active").eq("id", user.id).single()
    if (!caller) return { error: "Profile not found" }
    if (caller.role !== "admin") return { error: "Only admins can void invoices" }
    if (!caller.active) return { error: "Account is deactivated" }

    // Use regular server client — user is confirmed admin, RLS policy allows admin invoice updates
    const { error } = await supabase
      .from("invoices")
      .update({ status: "voided", updated_at: new Date().toISOString() })
      .eq("id", invoiceId)
    if (error) return { error: error.message }

    return {}
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to void invoice" }
  }
}

// ---- Payment Recording (uses admin client so invoices RLS stays admin-only) ----

const recordPaymentSchema = z.object({
  invoice_id: z.string().min(1),
  amount: z.string().min(1),
  payment_method: z.string().min(1),
  payment_date: z.string().min(1),
  reference_number: z.string().optional().default(""),
  notes: z.string().optional().default(""),
})

export async function recordPayment(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = recordPaymentSchema.parse(raw)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const amount = parseFloat(validated.amount)
  if (amount <= 0) throw new Error("Payment amount must be greater than 0")

  const admin = createAdminClient()

  // Re-read invoice to prevent race conditions
  const { data: currentInvoice, error: readError } = await admin
    .from("invoices")
    .select("paid_amount, total")
    .eq("id", validated.invoice_id)
    .single()
  if (readError || !currentInvoice) throw new Error("Invoice not found")

  if (amount > (currentInvoice.total - (currentInvoice.paid_amount || 0))) {
    throw new Error("Payment exceeds remaining balance")
  }

  const newPaid = (currentInvoice.paid_amount || 0) + amount
  const newRemaining = Math.max(0, (currentInvoice.total || 0) - newPaid)
  const newStatus = newRemaining <= 0 ? "paid" : "partial"

  // Insert payment via admin client
  const { data: payment, error: payError } = await admin
    .from("payments")
    .insert({
      invoice_id: validated.invoice_id,
      amount,
      payment_method: validated.payment_method,
      payment_date: validated.payment_date,
      reference_number: validated.reference_number || null,
      notes: validated.notes || null,
      created_by: user.id,
    })
    .select("*, invoices!inner(invoice_number, total, remaining_amount, customers(full_name))")
    .single()
  if (payError) throw new Error(payError.message)

  // Update invoice via admin client
  const { error: invError } = await admin
    .from("invoices")
    .update({
      paid_amount: newPaid,
      remaining_amount: newRemaining,
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", validated.invoice_id)
  if (invError) throw new Error(invError.message)

  return payment
}

// ---- User / Staff Management ----

export async function getUsers() {
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) throw new Error("Not authenticated")

  const { data: caller } = await supabase.from("profiles").select("role").eq("id", authUser.id).single()
  if (!caller || caller.role !== "admin") throw new Error("Only admins can manage users")

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("full_name", { ascending: true })
  if (error) throw new Error(error.message)
  return data
}

const createStaffUserSchema = z.object({
  full_name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().nullable().optional(),
  role: z.enum(["admin", "reception", "technician", "inventory_manager", "accountant"]),
})

export async function createStaffUser(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = createStaffUserSchema.parse(raw)

  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) throw new Error("Not authenticated")

  const { data: caller } = await supabase.from("profiles").select("role").eq("id", authUser.id).single()
  if (!caller || caller.role !== "admin") throw new Error("Only admins can create users")

  const adminClient = await createAdminClient()

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email: validated.email,
    password: validated.password,
    email_confirm: true,
  })
  if (authError) throw new Error(authError.message)
  if (!authData.user) throw new Error("Failed to create auth user")

  const { error: profileError } = await supabase.from("profiles").insert({
    id: authData.user.id,
    full_name: validated.full_name,
    role: validated.role,
    phone: validated.phone || null,
    active: true,
  })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    throw new Error(profileError.message)
  }
}

const updateStaffUserSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().min(1),
  phone: z.string().nullable().optional(),
  role: z.enum(["admin", "reception", "technician", "inventory_manager", "accountant"]),
  active: z.string().optional(),
})

export async function updateStaffUser(formData: FormData) {
  const raw: Record<string, unknown> = {}
  formData.forEach((value, key) => { raw[key] = value })
  const validated = updateStaffUserSchema.parse(raw)

  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) throw new Error("Not authenticated")

  const { data: caller } = await supabase.from("profiles").select("role").eq("id", authUser.id).single()
  if (!caller || caller.role !== "admin") throw new Error("Only admins can update users")

  if (validated.id === authUser.id && validated.role !== (await supabase.from("profiles").select("role").eq("id", authUser.id).single()).data?.role) {
    throw new Error("Cannot demote yourself")
  }

  if (validated.active === "false") {
    const { count } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("active", true)
    if (count !== null && count <= 1 && validated.id === authUser.id) {
      throw new Error("Cannot deactivate the last active admin")
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: validated.full_name,
      phone: validated.phone || null,
      role: validated.role,
      active: validated.active === "false" ? false : true,
    })
    .eq("id", validated.id)
  if (error) throw new Error(error.message)
}
