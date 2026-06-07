import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { InvoicePrintView } from "./invoice-print"

export default async function InvoiceDetailPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4"><div className="text-center"><h1 className="text-xl font-semibold text-garage-text mb-2">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</h1></div></div>

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, job_cards(job_number, customers(full_name, phone), vehicles(make, model, plate_number))")
    .eq("id", id)
    .single()

  if (!invoice) return <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4"><div className="text-center"><h1 className="text-xl font-semibold text-garage-text mb-2">Invoice Not Found</h1></div></div>

  const { data: items } = await supabase
    .from("invoice_items")
    .select("*")
    .eq("invoice_id", id)
    .order("created_at", { ascending: true })

  const { data: settings } = await supabase
    .from("center_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single()

  let customerData: { full_name: string; phone: string | null } | null = null
  let vehicleData: { make: string; model: string; plate_number: string } | null = null

  if (invoice.customer_id) {
    const { data: cust } = await supabase
      .from("customers")
      .select("full_name, phone")
      .eq("id", invoice.customer_id)
      .single()
    customerData = cust
  }

  if (invoice.vehicle_id) {
    const { data: veh } = await supabase
      .from("vehicles")
      .select("make, model, plate_number")
      .eq("id", invoice.vehicle_id)
      .single()
    vehicleData = veh
  }

  // Fetch customers and vehicles for edit form (admin)
  const { data: allCustomers } = await supabase
    .from("customers")
    .select("id, full_name")
    .eq("active", true)
    .order("full_name", { ascending: true })

  const { data: allVehicles } = await supabase
    .from("vehicles")
    .select("id, customer_id, make, model, plate_number")
    .eq("active", true)
    .order("make", { ascending: true })

  const t = await getTranslations({ locale: lang, namespace: "invoices" })

  return (
    <InvoicePrintView
      invoice={invoice}
      items={items || []}
      settings={settings}
      customerData={customerData}
      vehicleData={vehicleData}
      lang={lang}
      userRole={profile.role}
      allCustomers={allCustomers || []}
      allVehicles={allVehicles || []}
      t={{
        invoice_number: t("invoice_number"),
        customer: t("customer"),
        vehicle: t("vehicle"),
        issue_date: t("issue_date"),
        due_date: t("due_date"),
        status: t("status"),
        subtotal: t("subtotal"),
        discount: t("discount"),
        tax: t("tax"),
        total: t("total"),
        paid_amount: t("paid_amount"),
        remaining: t("remaining"),
        notes: t("notes"),
        quantity: t("quantity"),
        unit_price: t("unit_price"),
        item_total: t("item_total"),
        item_name: t("item_name"),
        print_label: t("print_label"),
        download_pdf: t("download_pdf"),
        status_unpaid: t("status_unpaid"),
        status_partial: t("status_partial"),
        status_paid: t("status_paid"),
        status_cancelled: t("status_cancelled"),
        status_voided: t("status_voided"),
        invoice_label: t("invoice_label"),
        customer_phone: t("customer_phone"),
        walk_in_customer_name: t("walk_in_customer_name"),
        walk_in_customer_phone: t("walk_in_customer_phone"),
        tax_number_label: t("tax_number_label"),
        customer_information: t("customer_information"),
        no_items: t("no_items"),
        thank_you: t("thank_you"),
        edit_invoice: t("edit_invoice"),
        delete_invoice: t("delete_invoice"),
        void_invoice: t("void_invoice"),
        edit_title: t("edit_title"),
        edit_success: t("edit_success"),
        edit_error: t("edit_error"),
        delete_confirm: t("delete_confirm"),
        void_confirm: t("void_confirm"),
        delete_success: t("delete_success"),
        delete_error: t("delete_error"),
        void_success: t("void_success"),
        void_error: t("void_error"),
        payment_exceeds_total: t("payment_exceeds_total"),
        back: tc("back"),
        loading: tc("loading"),
        save: tc("save"),
        cancel: tc("cancel"),
        deactivate: tc("deactivate"),
      }}
    />
  )
}
