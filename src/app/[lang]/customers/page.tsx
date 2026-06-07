import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { CustomersList } from "./customers-list"

export default async function CustomersPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()

  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, active")
    .eq("id", authUser.id)
    .single()

  if (!profile || !profile.active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-xl font-semibold text-garage-text mb-2">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</h1>
          <p className="text-sm text-garage-muted">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</p>
        </div>
      </div>
    )
  }

  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false })

  const t = await getTranslations({ locale: lang, namespace: "customers" })

  return (
    <AppShell user={profile}>
      <CustomersList
        customers={customers || []}
        lang={lang}
        userRole={profile.role}
        translations={{
          title: t("title"),
          add_new: t("add_new"),
          edit: t("edit"),
          deactivate_confirm: t("deactivate_confirm"),
          full_name: t("full_name"),
          phone: t("phone"),
          whatsapp: t("whatsapp"),
          email: t("email"),
          address: t("address"),
          notes: t("notes"),
          customer_type: t("customer_type"),
          individual: t("individual"),
          company: t("company"),
          no_customers: t("no_customers"),
          save_success: t("save_success"),
          save_error: t("save_error"),
          deactivate_success: t("deactivate_success"),
          deactivate_error: t("deactivate_error"),
          reactivate_success: t("reactivate_success"),
          reactivate_error: t("reactivate_error"),
          total_vehicles: t("total_vehicles"),
          deactivate: tc("deactivate"),
          reactivate: tc("reactivate"),
          cancel: tc("cancel"),
          save: tc("save"),
          loading: tc("loading"),
        }}
      />
    </AppShell>
  )
}
