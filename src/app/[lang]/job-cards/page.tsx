import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { JobCardsList } from "./job-cards-list"

export default async function JobCardsPage({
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

  const { data: jobCards } = await supabase
    .from("job_cards")
    .select("*, customers(full_name), vehicles(make, model, plate_number), profiles!job_cards_technician_id_fkey(full_name)")
    .order("created_at", { ascending: false })

  const { data: technicians } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("active", true)
    .in("role", ["admin", "technician"])
    .order("full_name")

  const t = await getTranslations({ locale: lang, namespace: "job_cards" })

  return (
    <AppShell user={profile}>
      <JobCardsList
        jobCards={jobCards || []}
        technicians={technicians || []}
        lang={lang}
        translations={{
          title: t("title"),
          add_new: t("add_new"),
          job_number: t("job_number"),
          customer: t("customer"),
          vehicle: t("vehicle"),
          status: t("status"),
          assigned_technician: t("assigned_technician"),
          priority: t("priority"),
          created_at: t("created_at"),
          no_job_cards: t("no_job_cards"),
          status_new: t("status_new"),
          status_in_progress: t("status_in_progress"),
          status_waiting_parts: t("status_waiting_parts"),
          status_ready: t("status_ready"),
          status_delivered: t("status_delivered"),
          status_cancelled: t("status_cancelled"),
          priority_normal: t("priority_normal"),
          priority_urgent: t("priority_urgent"),
          filter_status: t("filter_status"),
          search_job_number: t("search_job_number"),
          details: t("details"),
          no_data: tc("no_data"),
        }}
      />
    </AppShell>
  )
}
