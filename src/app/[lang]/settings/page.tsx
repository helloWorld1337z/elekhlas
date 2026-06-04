import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { SettingsForm } from "./settings-form"

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()

  if (!authUser) {
    redirect(`/${lang}/login`)
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, active")
    .eq("id", authUser.id)
    .single()

  if (!profile || !profile.active) {
    redirect(`/${lang}/login`)
  }

  if (profile.role !== "admin") {
    redirect(`/${lang}/dashboard`)
  }

  const { data: settings } = await supabase
    .from("center_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single()

  const t = await getTranslations({ locale: lang, namespace: "settings" })

  return (
    <AppShell user={profile}>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-garage-text">{t("title")}</h1>
          <p className="text-sm text-garage-muted mt-1">{t("center_info")}</p>
        </div>

        <Card>
          <CardContent className="p-6">
            <SettingsForm settings={settings} lang={lang} />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
