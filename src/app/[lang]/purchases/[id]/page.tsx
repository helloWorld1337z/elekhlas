import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { PurchaseOrderDetail } from "./purchase-order-detail"

export default async function PurchaseOrderDetailPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: order } = await supabase
    .from("purchase_orders")
    .select("*, purchase_order_items(*), suppliers(name, phone, email, address)")
    .eq("id", id)
    .single()
  if (!order) redirect(`/${lang}/purchases`)

  const t = await getTranslations({ locale: lang, namespace: "purchase_orders" })

  return (
    <AppShell user={profile}>
      <PurchaseOrderDetail
        order={order}
        lang={lang}
        translations={{
          order_number: t("order_number"), order_date: t("order_date"), status: t("status"),
          total_cost: t("total_cost"), notes: t("notes"), items: t("items"),
          item_name: t("item_name"), quantity: t("quantity"), unit_cost: t("unit_cost"),
          total: t("total"), received_quantity: t("received_quantity"),
          no_items: t("no_items"), supplier: t("supplier"),
          status_draft: t("status_draft"), status_ordered: t("status_ordered"),
          status_partial: t("status_partial"), status_received: t("status_received"),
          status_cancelled: t("status_cancelled"),
          back_to_list: t("back_to_list"), supplier_info: t("supplier_info"),
          order_info: t("order_info"), receive_items: t("receive_items"),
          mark_ordered: t("mark_ordered"), mark_received: t("mark_received"),
          cancel_order: t("cancel_order"), receive_modal_title: t("receive_modal_title"),
          remaining_to_receive: t("remaining_to_receive"),
          confirm_status: t("confirm_status"), confirm_status_message: t("confirm_status_message"),
          save_success: t("save_success"), save_error: t("save_error"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"), back: tc("back"),
        }}
      />
    </AppShell>
  )
}
