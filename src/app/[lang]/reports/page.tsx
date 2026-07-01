import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { ReportsPage as ReportsContent } from "./reports-content"

export default async function ReportsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const t = await getTranslations({ locale: lang, namespace: "reports" })

  return (
    <AppShell user={profile}>
      <ReportsContent
        translations={{
          title: t("title"),
          revenue_report: t("revenue_report"),
          expense_report: t("expense_report"),
          profit_report: t("profit_report"),
          inventory_report: t("inventory_report"),
          period: t("period"),
          start_date: t("start_date"),
          end_date: t("end_date"),
          total_revenue: t("total_revenue"),
          total_expenses: t("total_expenses"),
          net_profit: t("net_profit"),
          no_data: t("no_data"),
          invoices_with_payments: t("invoices_with_payments"),
          accounts_receivable: t("accounts_receivable"),
          unpaid_invoices: t("unpaid_invoices"),
          total_taxes: t("total_taxes"),
          total_discounts: t("total_discounts"),
          taxes_collected: t("taxes_collected"),
          discounts_given: t("discounts_given"),
          export_report: t("export_report"),
          cash_flow_trend: t("cash_flow_trend"),
          expense_distribution: t("expense_distribution"),
          invoice_breakdown: t("invoice_breakdown"),
          status: t("status"),
          count: t("count"),
          total: t("total"),
          remaining: t("remaining"),
          profit_positive: t("profit_positive"),
          profit_negative: t("profit_negative"),
          expenses: t("expenses"),
          status_paid: t("status_paid"),
          status_partial: t("status_partial"),
          status_unpaid: t("status_unpaid"),
          status_voided: t("status_voided"),
          loading: tc("loading"),
        }}
      />
    </AppShell>
  )
}
