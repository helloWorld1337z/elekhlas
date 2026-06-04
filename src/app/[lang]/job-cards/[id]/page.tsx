import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { JobCardDetail } from "./job-card-detail"

export default async function JobCardDetailPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) {
    return <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4"><div className="text-center"><h1 className="text-xl font-semibold text-garage-text mb-2">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</h1></div></div>
  }

  const { data: jobCard } = await supabase
    .from("job_cards")
    .select("*, customers(full_name, phone), vehicles(make, model, plate_number, year, vin, color), advisor:profiles!job_cards_advisor_id_fkey(full_name), technician:profiles!job_cards_technician_id_fkey(full_name)")
    .eq("id", id)
    .single()
  if (!jobCard) redirect(`/${lang}/job-cards`)

  const { data: statusHistory } = await supabase
    .from("job_card_status_history")
    .select("*, profiles(full_name)")
    .eq("job_card_id", id)
    .order("created_at", { ascending: false })

  const { data: notes } = await supabase
    .from("job_card_notes")
    .select("*, profiles(full_name)")
    .eq("job_card_id", id)
    .order("created_at", { ascending: false })

  const { data: technicians } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("active", true)
    .in("role", ["admin", "technician"])
    .order("full_name")

  const { data: inspections } = await supabase
    .from("inspections")
    .select("id, status, created_at, created_by")
    .eq("job_card_id", id)
    .order("created_at", { ascending: false })

  const { data: inspectionTemplates } = await supabase
    .from("inspection_templates")
    .select("id, name_ar, name_en")
    .eq("active", true)
    .order("created_at")

  const { data: estimates } = await supabase
    .from("estimates")
    .select("id, estimate_number, status, total, public_token, created_at")
    .eq("job_card_id", id)
    .order("created_at", { ascending: false })

  const t = await getTranslations({ locale: lang, namespace: "job_cards" })
  const tInsp = await getTranslations({ locale: lang, namespace: "inspections" })
  const tEst = await getTranslations({ locale: lang, namespace: "estimates" })

  return (
    <AppShell user={profile}>
      <JobCardDetail
        jobCard={jobCard}
        statusHistory={statusHistory || []}
        notes={notes || []}
        technicians={technicians || []}
        inspections={inspections || []}
        inspectionTemplates={inspectionTemplates || []}
        estimates={estimates || []}
        lang={lang}
        currentUserProfile={profile}
        translations={{
          title: t("title"), job_number: t("job_number"), customer: t("customer"), vehicle: t("vehicle"), status: t("status"),
          assigned_technician: t("assigned_technician"), advisor: t("advisor"), priority: t("priority"), created_at: t("created_at"),
          status_new: t("status_new"), status_in_progress: t("status_in_progress"), status_waiting_parts: t("status_waiting_parts"),
          status_ready: t("status_ready"), status_delivered: t("status_delivered"), status_cancelled: t("status_cancelled"),
          priority_normal: t("priority_normal"), priority_urgent: t("priority_urgent"),
          notes: t("notes"), add_note: t("add_note"), note_label: t("note_label"), status_history: t("status_history"),
          update_status: t("update_status"), assign_technician: t("assign_technician"), details: t("details"),
          customer_complaint: t("customer_complaint"), odometer: t("odometer"), fuel_level: t("fuel_level"),
          expected_delivery: t("expected_delivery"),
          note_added: t("note_added"), note_error: t("note_error"), status_updated: t("status_updated"),
          status_error: t("status_error"), technician_assigned: t("technician_assigned"), technician_error: t("technician_error"),
          note_placeholder: t("note_placeholder"), no_notes: t("no_notes"), no_history: t("no_history"),
          back_to_list: t("back_to_list"), confirm_status_change: t("confirm_status_change"),
          confirm_status_message: t("confirm_status_message"),
          start_inspection: tInsp("start_inspection"), no_inspections: tInsp("no_inspections"),
          status_draft: tInsp("status_draft"), status_completed: tInsp("status_completed"),
          inspection_for: tInsp("inspection_for"), select_template: tInsp("select_template"),
          no_template: tInsp("no_template"), skip_template: tInsp("skip_template"),
          create_estimate: tEst("create_estimate"), no_items: tEst("no_items"),
          status_sent: tEst("status_sent"), status_approved: tEst("status_approved"),
          status_rejected: tEst("status_rejected"), status_draft_est: tEst("status_draft"),
          estimate_number: tEst("estimate_number"), send_to_customer: tEst("send_to_customer"),
          copy_link: tEst("copy_link"),
          loading: tc("loading"), no_data: tc("no_data"), save: tc("save"), cancel: tc("cancel"),
        }}
      />
    </AppShell>
  )
}
