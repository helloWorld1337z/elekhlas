import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { InspectionChecklist } from "./inspection-checklist"

export default async function InspectionPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("full_name, role, id, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: inspection } = await supabase
    .from("inspections")
    .select("*, job_cards!inner(job_number, customers(full_name), vehicles(make, model, plate_number))")
    .eq("id", id)
    .single()
  if (!inspection) redirect(`/${lang}/job-cards`)

  const { data: inspectionItems } = await supabase
    .from("inspection_items")
    .select("*")
    .eq("inspection_id", id)
    .order("created_at", { ascending: true })

  const itemIds = (inspectionItems || []).map((i: any) => i.id)
  const { data: mediaFiles } = itemIds.length > 0
    ? await supabase.from("media_files").select("*").eq("related_type", "inspection_item").in("related_id", itemIds)
    : { data: [] }

  const t = await getTranslations({ locale: lang, namespace: "inspections" })

  return (
    <AppShell user={profile}>
      <InspectionChecklist
        inspection={inspection}
        items={inspectionItems || []}
        mediaFiles={mediaFiles || []}
        lang={lang}
        currentUserProfile={profile}
        translations={{
          title: t("title"),
          start_inspection: t("start_inspection"),
          item_status_pass: t("item_status_pass"),
          item_status_fail: t("item_status_fail"),
          item_status_na: t("item_status_na"),
          item_status_not_checked: t("item_status_not_checked"),
          add_photo: t("add_photo"),
          photo_added: t("photo_added"),
          photo_error: t("photo_error"),
          complete_inspection: t("complete_inspection"),
          save_success: t("save_success"),
          save_error: t("save_error"),
          notes: t("notes"),
          note_placeholder: t("note_placeholder"),
          recommended_repair: t("recommended_repair"),
          estimated_cost: t("estimated_cost"),
          status_draft: t("status_draft"),
          status_completed: t("status_completed"),
          back_to_job_card: t("back_to_job_card"),
          inspection_for: t("inspection_for"),
          no_data: tc("no_data"),
          loading: tc("loading"),
          save: tc("save"),
          cancel: tc("cancel"),
        }}
      />
    </AppShell>
  )
}
