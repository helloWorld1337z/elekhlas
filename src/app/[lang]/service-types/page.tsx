import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { ServiceTypesList } from "./service-types-list"

export default async function ServiceTypesPage({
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

  const { data: serviceTypes } = await supabase
    .from("service_types")
    .select("*")
    .order("created_at", { ascending: false })

  const t = await getTranslations({ locale: lang, namespace: "service_types" })

  return (
    <AppShell user={profile}>
      <ServiceTypesList
        serviceTypes={serviceTypes || []}
        lang={lang}
        translations={{
          title: t("title"),
          add_new: t("add_new"),
          edit: t("edit"),
          deactivate_confirm: t("deactivate_confirm"),
          name_ar: t("name_ar"),
          name_en: t("name_en"),
          description_ar: t("description_ar"),
          description_en: t("description_en"),
          no_service_types: t("no_service_types"),
          save_success: t("save_success"),
          save_error: t("save_error"),
          deactivate_success: t("deactivate_success"),
          deactivate_error: t("deactivate_error"),
          reactivate_success: t("reactivate_success"),
          reactivate_error: t("reactivate_error"),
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
