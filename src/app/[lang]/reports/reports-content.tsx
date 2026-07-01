"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  Legend, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts"
import { Download, TrendingUp, TrendingDown, Receipt, DollarSign, CreditCard, Percent } from "lucide-react"

interface InvoiceData {
  id: string; total: number; paid_amount: number; status: string;
  tax: number; discount: number; issue_date: string
}
interface ExpenseData {
  id: string; amount: number; category: string | null;
  expense_date: string; title: string
}
interface Props { translations: Record<string, string> }

const PIE_COLORS = ["#22c55e", "#f59e0b", "#3b82f6", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"]

export function ReportsPage({ translations: t }: Props) {
  const today = new Date().toISOString().split("T")[0]
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0]
  const [startDate, setStartDate] = useState(firstOfMonth)
  const [endDate, setEndDate] = useState(today)
  const [invoices, setInvoices] = useState<InvoiceData[]>([])
  const [allOutstanding, setAllOutstanding] = useState<{ total: number; paid_amount: number }[]>([])
  const [expenses, setExpenses] = useState<ExpenseData[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true); setError(null)
      try {
        const supabase = createClient()
        const { data: invData, error: invErr } = await supabase
          .from("invoices")
          .select("id, total, paid_amount, status, tax, discount, issue_date")
          .gte("issue_date", startDate).lte("issue_date", endDate)
        if (invErr) throw new Error(invErr.message)
        setInvoices(invData || [])

        const { data: outData } = await supabase
          .from("invoices")
          .select("total, paid_amount")
          .in("status", ["unpaid", "partial"])
        setAllOutstanding(outData || [])

        const { data: expData, error: expErr } = await supabase
          .from("expenses")
          .select("id, amount, category, expense_date, title")
          .gte("expense_date", startDate).lte("expense_date", endDate)
        if (expErr) throw new Error(expErr.message)
        setExpenses(expData || [])
      } catch (e) { setError(e instanceof Error ? e.message : "Failed to load reports") }
      finally { setLoading(false) }
    }
    fetchData()
  }, [startDate, endDate])

  const activeInvoices = invoices.filter((i) => ["paid", "partial"].includes(i.status) && i.paid_amount > 0)
  const revenue = activeInvoices.reduce((s, i) => s + Number(i.paid_amount), 0)
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const netProfit = revenue - totalExpenses
  const accountsReceivable = allOutstanding.reduce((s, i) => s + (Number(i.total) - Number(i.paid_amount)), 0)
  const validInvoices = invoices.filter((i) => ["paid", "partial", "unpaid"].includes(i.status))
  const totalTaxes = validInvoices.reduce((s, i) => s + Number(i.tax), 0)
  const totalDiscounts = validInvoices.reduce((s, i) => s + Number(i.discount), 0)

  const dateRangeMs = new Date(endDate).getTime() - new Date(startDate).getTime()
  const groupByMonth = dateRangeMs > 30 * 86400000

  const revenueByPeriod = new Map<string, number>()
  activeInvoices.forEach((inv) => {
    const key = groupByMonth ? inv.issue_date.substring(0, 7) : inv.issue_date
    revenueByPeriod.set(key, (revenueByPeriod.get(key) || 0) + Number(inv.paid_amount))
  })
  const expensesByPeriod = new Map<string, number>()
  expenses.forEach((exp) => {
    const key = groupByMonth ? exp.expense_date.substring(0, 7) : exp.expense_date
    expensesByPeriod.set(key, (expensesByPeriod.get(key) || 0) + Number(exp.amount))
  })
  const allPeriods = new Set([...revenueByPeriod.keys(), ...expensesByPeriod.keys()])
  const cashFlowData = Array.from(allPeriods).sort().map((p) => ({
    period: p, revenue: revenueByPeriod.get(p) || 0, expenses: expensesByPeriod.get(p) || 0,
  }))

  const expenseByCategory = new Map<string, number>()
  expenses.forEach((e) => { const c = e.category || "Other"; expenseByCategory.set(c, (expenseByCategory.get(c) || 0) + Number(e.amount)) })
  const expenseDistribution = Array.from(expenseByCategory.entries()).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)

  const paidInv = invoices.filter((i) => i.status === "paid")
  const partialInv = invoices.filter((i) => i.status === "partial")
  const unpaidInv = invoices.filter((i) => i.status === "unpaid")
  const voidedInv = invoices.filter((i) => i.status === "voided")

  const handleExport = () => {
    const cur = "EGP"
    const lines: string[] = []
    lines.push("Financial Report Summary")
    lines.push(`Period,${startDate} to ${endDate}`)
    lines.push("")
    lines.push("KPI,Value")
    lines.push(`Revenue,${revenue.toFixed(2)} ${cur}`)
    lines.push(`Expenses,${totalExpenses.toFixed(2)} ${cur}`)
    lines.push(`Net Profit,${netProfit.toFixed(2)} ${cur}`)
    lines.push(`Accounts Receivable,${accountsReceivable.toFixed(2)} ${cur}`)
    lines.push(`Total Taxes,${totalTaxes.toFixed(2)} ${cur}`)
    lines.push(`Total Discounts,${totalDiscounts.toFixed(2)} ${cur}`)
    lines.push("")
    lines.push("Invoice Breakdown")
    lines.push("Status,Count,Total,Paid,Remaining")
    lines.push(`Paid,${paidInv.length},${paidInv.reduce((s, i) => s + Number(i.total), 0).toFixed(2)},${paidInv.reduce((s, i) => s + Number(i.paid_amount), 0).toFixed(2)},0`)
    lines.push(`Partial,${partialInv.length},${(partialInv.reduce((s, i) => s + Number(i.total), 0)).toFixed(2)},${partialInv.reduce((s, i) => s + Number(i.paid_amount), 0).toFixed(2)},${partialInv.reduce((s, i) => s + (Number(i.total) - Number(i.paid_amount)), 0).toFixed(2)}`)
    lines.push(`Unpaid,${unpaidInv.length},${unpaidInv.reduce((s, i) => s + Number(i.total), 0).toFixed(2)},0,${unpaidInv.reduce((s, i) => s + Number(i.total), 0).toFixed(2)}`)
    lines.push(`Voided,${voidedInv.length},0,0,0`)
    lines.push("")
    lines.push("Expenses Detail")
    lines.push("Title,Category,Amount,Date")
    expenses.forEach((e) => { lines.push(`"${e.title}","${e.category || ""}",${Number(e.amount).toFixed(2)},${e.expense_date}`) })
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = `report-${startDate}-to-${endDate}.csv`; link.click()
    URL.revokeObjectURL(url)
  }

  const kpis = [
    { label: t.revenue_report, value: revenue, color: "text-green-600", icon: TrendingUp, sub: `${activeInvoices.length} ${t.invoices_with_payments}` },
    { label: t.expense_report, value: totalExpenses, color: "text-red-600", icon: TrendingDown, sub: `${expenses.length} ${t.expenses}` },
    { label: t.net_profit, value: netProfit, color: netProfit >= 0 ? "text-green-600" : "text-red-600", icon: DollarSign, sub: netProfit >= 0 ? t.profit_positive : t.profit_negative },
    { label: t.accounts_receivable, value: accountsReceivable, color: "text-amber-600", icon: CreditCard, sub: `${allOutstanding.length} ${t.unpaid_invoices}` },
    { label: t.total_taxes, value: totalTaxes, color: "text-blue-600", icon: Receipt, sub: t.taxes_collected },
    { label: t.total_discounts, value: totalDiscounts, color: "text-purple-600", icon: Percent, sub: t.discounts_given },
  ]

  const fmt = (n: number) => `${n.toFixed(2)} EGP`

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
        <Button size="sm" onClick={handleExport} disabled={loading}>
          <Download className="h-4 w-4 ml-1" />{t.export_report}
        </Button>
      </div>

      {/* Date filters */}
      <Card><CardContent className="p-4">
        <div className="flex items-end gap-4">
          <div className="space-y-1">
            <Label className="text-xs">{t.start_date}</Label>
            <Input type="date" className="text-sm h-8" dir="ltr" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t.end_date}</Label>
            <Input type="date" className="text-sm h-8" dir="ltr" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </CardContent></Card>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-600/20 bg-red-600/5 p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="text-sm text-garage-muted text-center py-8">{t.loading}</div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon
              return (
                <Card key={kpi.label}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`rounded-lg p-1.5 ${kpi.color} bg-opacity-10`}><Icon className="h-4 w-4" /></div>
                      <div className="text-xs text-garage-muted">{kpi.label}</div>
                    </div>
                    <div className={`text-lg font-bold ${kpi.color}`}>{fmt(kpi.value)}</div>
                    <div className="text-[10px] text-garage-muted mt-0.5">{kpi.sub}</div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Cash Flow Chart */}
            <Card className="lg:col-span-2">
              <CardContent className="p-4">
                <div className="text-sm font-semibold text-garage-text mb-4">{t.cash_flow_trend}</div>
                {cashFlowData.length === 0 ? (
                  <div className="text-sm text-garage-muted text-center py-8">{t.no_data}</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={cashFlowData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                        <RechartsTooltip formatter={(v) => fmt(Number(v))} />
                      <Legend />
                      <Bar dataKey="revenue" name={t.revenue_report} fill="#22c55e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" name={t.expense_report} fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Expense Distribution */}
            <Card>
              <CardContent className="p-4">
                <div className="text-sm font-semibold text-garage-text mb-4">{t.expense_distribution}</div>
                {expenseDistribution.length === 0 ? (
                  <div className="text-sm text-garage-muted text-center py-8">{t.no_data}</div>
                ) : (
                  <div className="flex flex-col items-center">
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={expenseDistribution} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`} labelLine={false}>
                          {expenseDistribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                      <RechartsTooltip formatter={(v) => fmt(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="w-full space-y-1 mt-2">
                      {expenseDistribution.map((e, i) => (
                        <div key={e.category} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5">
                            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="text-garage-muted">{e.category}</span>
                          </div>
                          <span className="font-medium text-garage-text">{fmt(e.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Invoice Breakdown */}
          <Card>
            <CardContent className="p-4">
              <div className="text-sm font-semibold text-garage-text mb-4">{t.invoice_breakdown}</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-garage-border">
                      <th className="text-right py-2 px-3 text-xs font-semibold text-garage-muted">{t.status}</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-garage-muted">{t.count}</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-garage-muted">{t.total}</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-garage-muted">{t.paid_amount}</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-garage-muted">{t.remaining}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-garage-border/50">
                      <td className="py-2 px-3"><span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-50 text-green-700 border border-green-200">{t.status_paid}</span></td>
                      <td className="py-2 px-3 text-garage-text">{paidInv.length}</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(paidInv.reduce((s, i) => s + Number(i.total), 0))}</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(paidInv.reduce((s, i) => s + Number(i.paid_amount), 0))}</td>
                      <td className="py-2 px-3 text-garage-text">0.00 EGP</td>
                    </tr>
                    <tr className="border-b border-garage-border/50">
                      <td className="py-2 px-3"><span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">{t.status_partial}</span></td>
                      <td className="py-2 px-3 text-garage-text">{partialInv.length}</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(partialInv.reduce((s, i) => s + Number(i.total), 0))}</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(partialInv.reduce((s, i) => s + Number(i.paid_amount), 0))}</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(partialInv.reduce((s, i) => s + (Number(i.total) - Number(i.paid_amount)), 0))}</td>
                    </tr>
                    <tr className="border-b border-garage-border/50">
                      <td className="py-2 px-3"><span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">{t.status_unpaid}</span></td>
                      <td className="py-2 px-3 text-garage-text">{unpaidInv.length}</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(unpaidInv.reduce((s, i) => s + Number(i.total), 0))}</td>
                      <td className="py-2 px-3 text-garage-text">0.00 EGP</td>
                      <td className="py-2 px-3 text-garage-text">{fmt(unpaidInv.reduce((s, i) => s + Number(i.total), 0))}</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3"><span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-red-50 text-red-700 border border-red-200">{t.status_voided}</span></td>
                      <td className="py-2 px-3 text-garage-text">{voidedInv.length}</td>
                      <td className="py-2 px-3 text-garage-muted">—</td>
                      <td className="py-2 px-3 text-garage-muted">—</td>
                      <td className="py-2 px-3 text-garage-muted">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
