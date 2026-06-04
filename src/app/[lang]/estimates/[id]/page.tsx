import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { EstimateDetail } from "./estimate-detail"

export default async function EstimateDetailPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: estimate } = await supabase
    .from("estimates")
    .select("*, estimate_items(*), job_cards!inner(job_number, customers(full_name, phone), vehicles(make, model, plate_number))")
    .eq("id", id)
    .single()
  if (!estimate) redirect(`/${lang}/estimates`)

  const t = await getTranslations({ locale: lang, namespace: "estimates" })

  return (
    <AppShell user={profile}>
      <EstimateDetail
        estimate={estimate}
        lang={lang}
        currentUserProfile={profile}
        translations={{
          title: t("title"), estimate_number: t("estimate_number"), add_item: t("add_item"),
          edit_item: t("edit_item"), item_type: t("item_type"), item_type_labor: t("item_type_labor"),
          item_type_part: t("item_type_part"), item_type_other: t("item_type_other"),
          item_name: t("item_name"), item_description: t("item_description"), quantity: t("quantity"),
          unit_price: t("unit_price"), discount: t("discount"), total: t("total"),
          subtotal: t("subtotal"), tax: t("tax"), grand_total: t("grand_total"),
          save_success: t("save_success"), save_error: t("save_error"),
          send_to_customer: t("send_to_customer"), approval_link: t("approval_link"),
          copy_link: t("copy_link"), link_copied: t("link_copied"),
          status_draft: t("status_draft"), status_sent: t("status_sent"),
          status_approved: t("status_approved"), status_rejected: t("status_rejected"),
          customer_name: t("customer_name"), vehicle_info: t("vehicle_info"),
          no_items: t("no_items"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"), back: tc("back"),
        }}
      />
    </AppShell>
  )
}
