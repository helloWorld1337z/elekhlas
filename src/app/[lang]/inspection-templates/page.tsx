import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { InspectionTemplatesList } from "./inspection-templates-list"

export default async function InspectionTemplatesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4"><div className="text-center"><h1 className="text-xl font-semibold text-garage-text mb-2">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</h1></div></div>

  const { data: templates } = await supabase.from("inspection_templates").select("*, inspection_template_items(*)").order("created_at", { ascending: false })

  const t = await getTranslations({ locale: lang, namespace: "inspection_templates" })

  return (
    <AppShell user={profile}>
      <InspectionTemplatesList
        templates={templates || []}
        lang={lang}
          translations={{
            description_helper: t("description_helper"),
            title: t("title"),
            add_new: t("add_new"),
          edit: t("edit"),
          name_ar: t("name_ar"),
          name_en: t("name_en"),
          description_ar: t("description_ar"),
          description_en: t("description_en"),
          items: t("items"),
          section_ar: t("section_ar"),
          section_en: t("section_en"),
          item_name_ar: t("item_name_ar"),
          item_name_en: t("item_name_en"),
          add_item: t("add_item"),
          no_templates: t("no_templates"),
          no_items: t("no_items"),
          save_success: t("save_success"),
          save_error: t("save_error"),
          delete_item: t("delete_item"),
          sort_order: t("sort_order"),
          save: tc("save"),
          cancel: tc("cancel"),
          loading: tc("loading"),
        }}
      />
    </AppShell>
  )
}
