import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { PaymentsList } from "./payments-list"

export default async function PaymentsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role, active").eq("id", authUser.id).single()
  if (!profile || !profile.active) return <div>{tc(!profile ? "account_not_set_up" : "account_deactivated")}</div>

  const { data: payments } = await supabase
    .from("payments")
    .select("*, invoices!inner(invoice_number, total, remaining_amount, customers(full_name))")
    .order("payment_date", { ascending: false })

  const { data: unpaidInvoices } = await supabase
    .from("invoices")
    .select("id, invoice_number, total, paid_amount, remaining_amount")
    .not("status", "in", "('paid','cancelled')")
    .order("invoice_number")

  const t = await getTranslations({ locale: lang, namespace: "payments" })

  return (
    <AppShell user={profile}>
      <PaymentsList
        payments={payments || []}
        unpaidInvoices={unpaidInvoices || []}
        translations={{
          title: t("title"), add_new: t("add_new"), invoice: t("invoice"),
          amount: t("amount"), payment_method: t("payment_method"),
          payment_date: t("payment_date"), reference_number: t("reference_number"),
          notes: t("notes"), no_payments: t("no_payments"),
          save_success: t("save_success"), save_error: t("save_error"),
          method_cash: t("method_cash"), method_card: t("method_card"),
          method_bank: t("method_bank"), method_cheque: t("method_cheque"),
          method_wallet: t("method_wallet"),
          loading: tc("loading"), save: tc("save"), cancel: tc("cancel"),
          search: tc("search"),
        }}
      />
    </AppShell>
  )
}
