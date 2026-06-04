import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { SuppliersList } from "./suppliers-list"

export default async function SuppliersPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: suppliers } = await supabase.from("suppliers").select("*").order("name")

  const t = await getTranslations({ locale: lang, namespace: "suppliers" })

  return (
    <AppShell user={profile}>
      <SuppliersList
        suppliers={suppliers || []}
        translations={{
          title: t("title"), add_new: t("add_new"), edit: t("edit"), name: t("name"),
          phone: t("phone"), whatsapp: t("whatsapp"), email: t("email"), address: t("address"),
          notes: t("notes"), no_suppliers: t("no_suppliers"),
          save_success: t("save_success"), save_error: t("save_error"),
          deactivate_confirm: t("deactivate_confirm"), deactivate_success: t("deactivate_success"),
          deactivate_error: t("deactivate_error"), reactivate_success: t("reactivate_success"),
          reactivate_error: t("reactivate_error"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"), no_data: tc("no_data"), deactivate: tc("deactivate"),
          reactivate: tc("reactivate"), active: tc("active"), inactive: tc("inactive"),
        }}
      />
    </AppShell>
  )
}
