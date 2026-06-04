import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { EstimatesList } from "./estimates-list"

export default async function EstimatesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: estimates } = await supabase
    .from("estimates")
    .select("*, job_cards!inner(job_number, customers(full_name), vehicles(make, model, plate_number))")
    .order("created_at", { ascending: false })

  const t = await getTranslations({ locale: lang, namespace: "estimates" })

  return (
    <AppShell user={profile}>
      <EstimatesList
        estimates={estimates || []}
        lang={lang}
        translations={{
          title: t("title"), estimate_number: t("estimate_number"), status_draft: t("status_draft"),
          status_sent: t("status_sent"), status_approved: t("status_approved"), status_rejected: t("status_rejected"),
          no_items: t("no_items"), no_estimates: t("no_estimates"), loading: tc("loading"), customer_name: t("customer_name"),
          status: t("status"), created_at: t("created_at"), search_placeholder: t("search_placeholder"),
        }}
      />
    </AppShell>
  )
}
