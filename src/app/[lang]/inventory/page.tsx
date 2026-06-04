import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { InventoryList } from "./inventory-list"

export default async function InventoryPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: items } = await supabase.from("inventory_items").select("*, suppliers(name)").order("name")

  const t = await getTranslations({ locale: lang, namespace: "inventory" })

  return (
    <AppShell user={profile}>
      <InventoryList
        items={items || []}
        translations={{
          title: t("title"), add_new: t("add_new"), edit: t("edit"), name: t("name"),
          sku: t("sku"), category: t("category"), purchase_price: t("purchase_price"),
          sale_price: t("sale_price"), current_quantity: t("current_quantity"),
          reorder_level: t("reorder_level"), storage_location: t("storage_location"),
          supplier: t("supplier"), notes: t("notes"), no_items: t("no_items"),
          save_success: t("save_success"), save_error: t("save_error"),
          deactivate_confirm: t("deactivate_confirm"), deactivate_success: t("deactivate_success"),
          deactivate_error: t("deactivate_error"), reactivate_success: t("reactivate_success"),
          reactivate_error: t("reactivate_error"), low_stock: t("low_stock"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"), no_data: tc("no_data"), deactivate: tc("deactivate"),
          reactivate: tc("reactivate"), active: tc("active"), inactive: tc("inactive"),
        }}
      />
    </AppShell>
  )
}
