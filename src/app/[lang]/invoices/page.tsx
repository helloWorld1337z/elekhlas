import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { InvoicesList } from "./invoices-list"

export default async function InvoicesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, customers!left(full_name, phone), vehicles!left(make, model, plate_number), job_cards!left(job_number, customers!left(full_name, phone), vehicles!left(make, model, plate_number))")
    .order("issue_date", { ascending: false })

  const { data: rawEstimates } = await supabase
    .from("estimates")
    .select("id, estimate_number, job_card_id, total, job_cards!inner(customer_id, customers(full_name))")
    .eq("status", "approved")
    .order("created_at", { ascending: false })

  const pendingEstimates: Array<{ id: string; estimate_number: string; job_card_id: string; total: number; job_cards: { customer_id: string; customers: { full_name: string } | null } }> = (rawEstimates || []) as any

  const { data: customers } = await supabase
    .from("customers")
    .select("id, full_name")
    .eq("active", true)
    .order("full_name", { ascending: true })

  const { data: vehicles } = await supabase
    .from("vehicles")
    .select("id, customer_id, make, model, plate_number")
    .eq("active", true)
    .order("make", { ascending: true })

  const t = await getTranslations({ locale: lang, namespace: "invoices" })

  return (
    <AppShell user={profile}>
      <InvoicesList
        invoices={invoices || []}
        pendingEstimates={pendingEstimates || []}
        customers={customers || []}
        vehicles={vehicles || []}
        lang={lang}
        translations={{
          title: t("title"), add_new: t("add_new"), invoice_number: t("invoice_number"),
          customer: t("customer"), vehicle: t("vehicle"), issue_date: t("issue_date"),
          due_date: t("due_date"), status: t("status"), subtotal: t("subtotal"),
          discount: t("discount"), tax: t("tax"), total: t("total"),
          paid_amount: t("paid_amount"), remaining: t("remaining"), notes: t("notes"),
          no_invoices: t("no_invoices"), save_success: t("save_success"), save_error: t("save_error"),
          status_unpaid: t("status_unpaid"), status_partial: t("status_partial"),
          status_paid: t("status_paid"), status_cancelled: t("status_cancelled"), status_voided: t("status_voided"),
          create_from_estimate: t("create_from_estimate"), select_estimate: t("select_estimate"),
          create_direct: t("create_direct"), select_customer: t("select_customer"),
          walk_in: t("walk_in"), walk_in_customer_name: t("walk_in_customer_name"),
          walk_in_customer_phone: t("walk_in_customer_phone"), no_vehicle: t("no_vehicle"),
          add_item: t("add_item"), item_type: t("item_type"),
          item_type_service: t("item_type_service"), item_type_part: t("item_type_part"),
          item_type_labor: t("item_type_labor"), item_type_other: t("item_type_other"),
          item_name: t("item_name"), item_description: t("item_description"),
          quantity: t("quantity"), unit_price: t("unit_price"), item_total: t("item_total"),
          item_no: t("item_no"), items: t("items"), items_required: t("items_required"),
          item_name_required: t("item_name_required"), quantity_positive: t("quantity_positive"),
          unit_price_non_negative: t("unit_price_non_negative"),
          customer_required: t("customer_required"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"),
        }}
        commonTranslations={{
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"),
        }}
      />
    </AppShell>
  )
}
