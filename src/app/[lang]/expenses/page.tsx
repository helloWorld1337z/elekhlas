import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { ExpensesList } from "./expenses-list"

export default async function ExpensesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: expenses } = await supabase.from("expenses").select("*").order("expense_date", { ascending: false })

  const t = await getTranslations({ locale: lang, namespace: "expenses" })

  return (
    <AppShell user={profile}>
      <ExpensesList
        expenses={expenses || []}
        translations={{
          title: t("title"), add_new: t("add_new"), edit: t("edit"), title_field: t("title_field"),
          category: t("category"), amount: t("amount"), expense_date: t("expense_date"),
          notes: t("notes"), no_expenses: t("no_expenses"),
          save_success: t("save_success"), save_error: t("save_error"),
          category_rent: t("category_rent"), category_utilities: t("category_utilities"),
          category_salary: t("category_salary"), category_maintenance: t("category_maintenance"),
          category_tools: t("category_tools"), category_other: t("category_other"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"), no_data: tc("no_data"),
        }}
      />
    </AppShell>
  )
}
