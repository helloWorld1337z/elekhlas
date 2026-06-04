import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { UsersList } from "./users-list"

export default async function UsersPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>
  if (profile.role !== "admin") redirect(`/${lang}/dashboard`)

  const { data: users } = await supabase.from("profiles").select("*").order("full_name", { ascending: true })

  const t = await getTranslations({ locale: lang, namespace: "users" })

  return (
    <AppShell user={profile}>
      <UsersList
        users={users || []}
        currentUserId={authUser.id}
        translations={{
          title: t("title"), add_new: t("add_new"), edit: t("edit"),
          full_name: t("full_name"), email: t("email"), password: t("password"),
          phone: t("phone"), role: t("role"), active: t("active"),
          admin: t("admin"), reception: t("reception"), technician: t("technician"),
          inventory: t("inventory"), accountant: t("accountant"),
          no_users: t("no_users"),
          save_success: t("save_success"), save_error: t("save_error"),
          deactivate_confirm: t("deactivate_confirm"),
          deactivate_success: t("deactivate_success"), deactivate_error: t("deactivate_error"),
          reactivate_success: t("reactivate_success"), reactivate_error: t("reactivate_error"),
          cannot_demote_self: t("cannot_demote_self"),
          cannot_deactivate_last_admin: t("cannot_deactivate_last_admin"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"), no_data: tc("no_data"), deactivate: tc("deactivate"),
          reactivate: tc("reactivate"), active_label: tc("active"), inactive_label: tc("inactive"),
        }}
      />
    </AppShell>
  )
}
