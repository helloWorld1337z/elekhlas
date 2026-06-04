import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { PurchaseOrdersList } from "./purchase-orders-list"

export default async function PurchasesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: orders } = await supabase.from("purchase_orders").select("*, suppliers(name)").order("order_date", { ascending: false })
  const { data: suppliers } = await supabase.from("suppliers").select("id, name").eq("active", true).order("name")
  const { data: inventoryItems } = await supabase.from("inventory_items").select("id, name, purchase_price, current_quantity").eq("active", true).order("name")

  const t = await getTranslations({ locale: lang, namespace: "purchase_orders" })

  return (
    <AppShell user={profile}>
      <PurchaseOrdersList
        orders={orders || []}
        suppliers={suppliers || []}
        inventoryItems={inventoryItems || []}
        translations={{
          title: t("title"), add_new: t("add_new"), order_number: t("order_number"),
          supplier: t("supplier"), order_date: t("order_date"), status: t("status"),
          total_cost: t("total_cost"), notes: t("notes"), items: t("items"),
          add_item: t("add_item"), item_name: t("item_name"), quantity: t("quantity"),
          unit_cost: t("unit_cost"), total: t("total"), received_quantity: t("received_quantity"),
          no_orders: t("no_orders"), no_items: t("no_items"),
          save_success: t("save_success"), save_error: t("save_error"),
          status_draft: t("status_draft"), status_ordered: t("status_ordered"),
          status_partial: t("status_partial"), status_received: t("status_received"),
          status_cancelled: t("status_cancelled"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"),
        }}
      />
    </AppShell>
  )
}
