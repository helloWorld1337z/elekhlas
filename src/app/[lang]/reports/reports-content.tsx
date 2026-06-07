"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"

interface Props { translations: Record<string, string> }

export function ReportsPage({ translations: t }: Props) {
  const supabase = createClient()
  const today = new Date().toISOString().split("T")[0]
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0]
  const [startDate, setStartDate] = useState(firstOfMonth)
  const [endDate, setEndDate] = useState(today)
  const [revenue, setRevenue] = useState<number | null>(null)
  const [expenses, setExpenses] = useState<number | null>(null)
  const [invoiceCount, setInvoiceCount] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true); setError(null)
      try {
        const { data: invData } = await supabase.from("invoices").select("total, paid_amount, status").gte("issue_date", startDate).lte("issue_date", endDate).in("status", ["paid", "partial"]).gt("paid_amount", 0)
        const collectedRevenue = (invData || []).reduce((sum, inv) => sum + Number(inv.paid_amount), 0)
        setRevenue(collectedRevenue)
        setInvoiceCount(invData?.length || 0)

        const { data: expData } = await supabase.from("expenses").select("amount").gte("expense_date", startDate).lte("expense_date", endDate)
        setExpenses((expData || []).reduce((sum, exp) => sum + Number(exp.amount), 0))
      } catch (e) { setError(e instanceof Error ? e.message : "Failed to load reports") }
      finally { setLoading(false) }
    }
    fetchData()
  }, [startDate, endDate])

  const profit = revenue !== null && expenses !== null ? revenue - expenses : null

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-garage-muted mb-1">{t.revenue_report}</div>
              <div className="text-2xl font-bold text-green-600">{revenue !== null ? `${revenue.toFixed(2)} EGP` : "0.00 EGP"}</div>
              <div className="text-xs text-garage-muted mt-1">{invoiceCount} {t.invoices_with_payments}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-garage-muted mb-1">{t.expense_report}</div>
              <div className="text-2xl font-bold text-red-600">{expenses !== null ? `${expenses.toFixed(2)} EGP` : "0.00 EGP"}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-garage-muted mb-1">{t.profit_report}</div>
              <div className={`text-2xl font-bold ${profit !== null && profit >= 0 ? "text-green-600" : "text-red-600"}`}>
                {profit !== null ? `${profit.toFixed(2)} EGP` : "0.00 EGP"}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
