import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { WorkshopKanban } from "./workshop-kanban"

export default async function WorkshopPage({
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
    .select("id, full_name, role, active")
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

  const query = supabase
    .from("job_cards")
    .select("*, customers(full_name), vehicles(make, model, plate_number), profiles!job_cards_technician_id_fkey(full_name)")
    .in("status", ["new", "in_progress", "waiting_parts", "ready"])
    .order("created_at", { ascending: false })

  if (profile.role === "technician") {
    query.eq("technician_id", profile.id)
  }

  const { data: jobCards } = await query

  const { data: technicians } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("active", true)
    .in("role", ["admin", "technician"])
    .order("full_name")

  const t = await getTranslations({ locale: lang, namespace: "workshop" })
  const tJc = await getTranslations({ locale: lang, namespace: "job_cards" })

  return (
    <AppShell user={profile}>
      <WorkshopKanban
        jobCards={jobCards || []}
        technicians={technicians || []}
        currentUserProfile={profile}
        lang={lang}
        translations={{
          title: t("title"),
          new: t("new"),
          in_progress: t("in_progress"),
          waiting_parts: t("waiting_parts"),
          ready: t("ready"),
          no_cards: t("no_cards"),
          job_number: t("job_number"),
          customer: t("customer"),
          vehicle: t("vehicle"),
          technician: t("technician"),
          plate_number: t("plate_number"),
          no_technician: t("no_technician"),
          status_new: tJc("status_new"),
          status_in_progress: tJc("status_in_progress"),
          status_waiting_parts: tJc("status_waiting_parts"),
          status_ready: tJc("status_ready"),
          status_delivered: tJc("status_delivered"),
          status_cancelled: tJc("status_cancelled"),
          status_updated: tJc("status_updated"),
          status_error: tJc("status_error"),
          confirm_status_change: tJc("confirm_status_change"),
          confirm_status_message: tJc("confirm_status_message"),
          loading: tc("loading"),
          cancel: tc("cancel"),
        }}
      />
    </AppShell>
  )
}
