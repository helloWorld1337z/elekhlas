import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AppShell } from "@/components/layout/app-shell"
import { EstimateBuilder } from "./estimate-builder"
import { getTranslations } from "next-intl/server"

export default async function NewEstimatePage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: estRaw } = await supabase.from("estimates").select("*, estimate_items(*)").eq("job_card_id", id).eq("status", "draft").order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!estRaw) redirect(`/${lang}/job-cards/${id}`)

  const estimate = {
    id: estRaw.id as string, estimate_number: estRaw.estimate_number as string, subtotal: estRaw.subtotal as number,
    discount: estRaw.discount as number, tax: estRaw.tax as number, total: estRaw.total as number,
    estimate_items: (estRaw.estimate_items as Array<Record<string, unknown>> || []).map((item: Record<string, unknown>) => ({
      id: item.id as string, estimate_id: item.estimate_id as string, item_type: item.item_type as string,
      name: item.name as string, description: item.description as string | null,
      quantity: item.quantity as number, unit_price: item.unit_price as number,
      discount: item.discount as number, total: item.total as number,
      is_required: !!item.is_required, is_recommended: !!item.is_recommended,
      approval_status: item.approval_status as string, created_at: item.created_at as string, updated_at: item.updated_at as string,
    })),
  }

  const { data: jcRaw } = await supabase.from("job_cards").select("job_number, customers(full_name, phone), vehicles(make, model, plate_number)").eq("id", id).single()
  const jobCard = jcRaw ? {
    job_number: jcRaw.job_number as string,
    customers: Array.isArray(jcRaw.customers) ? (jcRaw.customers[0] as { full_name: string; phone: string } | null) : (jcRaw.customers as { full_name: string; phone: string } | null),
    vehicles: Array.isArray(jcRaw.vehicles) ? (jcRaw.vehicles[0] as { make: string; model: string; plate_number: string } | null) : (jcRaw.vehicles as { make: string; model: string; plate_number: string } | null),
  } : null

  const t = await getTranslations({ locale: lang, namespace: "estimates" })

  return (
    <AppShell user={profile}>
      <EstimateBuilder
        estimate={estimate}
        jobCard={jobCard}
        lang={lang}
        translations={{
          title: t("title"), estimate_number: t("estimate_number"), add_item: t("add_item"),
          edit_item: t("edit_item"), item_type: t("item_type"), item_type_labor: t("item_type_labor"),
          item_type_part: t("item_type_part"), item_type_other: t("item_type_other"),
          item_name: t("item_name"), item_description: t("item_description"), quantity: t("quantity"),
          unit_price: t("unit_price"), discount: t("discount"), total: t("total"),
          subtotal: t("subtotal"), tax: t("tax"), grand_total: t("grand_total"),
          save_success: t("save_success"), save_error: t("save_error"),
          no_items: t("no_items"), customer_name: t("customer_name"), vehicle_info: t("vehicle_info"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
        }}
      />
    </AppShell>
  )
}
