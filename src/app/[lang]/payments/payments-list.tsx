"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface Payment { id: string; invoice_id: string; amount: number; payment_method: string; payment_date: string; reference_number: string | null; notes: string | null; invoices: { invoice_number: string; total: number; remaining_amount: number; customers: { full_name: string } | null } }
interface UnpaidInvoice { id: string; invoice_number: string; total: number; paid_amount: number; remaining_amount: number }
interface Props { payments: Payment[]; unpaidInvoices: UnpaidInvoice[]; translations: Record<string, string> }

const methods = ["cash", "card", "bank", "cheque", "wallet"]

export function PaymentsList({ payments: initial, unpaidInvoices, translations: t }: Props) {
  const [payments, setPayments] = useState(initial)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [form, setForm] = useState({ invoice_id: "", amount: "", payment_method: "cash", payment_date: new Date().toISOString().split("T")[0], reference_number: "", notes: "" })
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  const filtered = payments.filter((p) => !search || p.invoices?.invoice_number?.toLowerCase().includes(search) || p.invoices?.customers?.full_name?.toLowerCase().includes(search))

  const resetForm = () => { setForm({ invoice_id: "", amount: "", payment_method: "cash", payment_date: new Date().toISOString().split("T")[0], reference_number: "", notes: "" }); setShowForm(false) }

  const selectedInvoice = unpaidInvoices.find((i) => i.id === form.invoice_id)

  const handleSave = async () => {
    if (!form.invoice_id || !form.amount) return; setSaving(true); setStatus(null)
    try {
      const amount = parseFloat(form.amount) || 0
      if (amount <= 0) throw new Error("Payment amount must be greater than 0")

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const { data: payment, error: payError } = await supabase.from("payments").insert({
        invoice_id: form.invoice_id, amount, payment_method: form.payment_method,
        payment_date: form.payment_date, reference_number: form.reference_number || null,
        notes: form.notes || null, created_by: user.id,
      }).select("*, invoices!inner(invoice_number, total, remaining_amount, customers(full_name))").single()
      if (payError) throw new Error(payError.message)

      const { data: currentInvoice } = await supabase
        .from("invoices")
        .select("paid_amount, total")
        .eq("id", form.invoice_id)
        .single()
      if (!currentInvoice) throw new Error("Invoice not found")

      if (amount > (currentInvoice.total - (currentInvoice.paid_amount || 0))) {
        throw new Error("Payment exceeds remaining balance")
      }

      const newPaid = (currentInvoice.paid_amount || 0) + amount
      const newRemaining = (currentInvoice.total || 0) - newPaid
      const newStatus = newRemaining <= 0 ? "paid" : "partial"

      const { error: invError } = await supabase.from("invoices").update({
        paid_amount: newPaid, remaining_amount: Math.max(0, newRemaining), status: newStatus,
      }).eq("id", form.invoice_id)
      if (invError) throw new Error(invError.message)

      setPayments((prev) => [payment as Payment, ...prev])
      setStatus({ type: "success", message: t.save_success }); resetForm()
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
        <Button size="sm" onClick={() => { resetForm(); setShowForm(true) }}><Plus className="h-4 w-4 ml-1" />{t.add_new}</Button>
      </div>

      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}{status.message}
          <button onClick={() => setStatus(null)} className="mr-auto"><X className="h-4 w-4" /></button>
        </div>
      )}

      {showForm && (
        <Card><CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-garage-text">{t.add_new}</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">{t.invoice}</Label>
              <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={form.invoice_id} onChange={(e) => setForm({ ...form, invoice_id: e.target.value, amount: "" })}>
                <option value="">--</option>
                {unpaidInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>{inv.invoice_number} (Remaining: {inv.remaining_amount.toFixed(2)})</option>
                ))}
              </select>
              {selectedInvoice && <div className="text-xs text-garage-muted mt-1">Total: {selectedInvoice.total.toFixed(2)} | Remaining: {selectedInvoice.remaining_amount.toFixed(2)}</div>}
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.payment_method}</Label>
              <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                {methods.map((m) => <option key={m} value={m}>{(t as any)[`method_${m}`]}</option>)}
              </select>
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.amount}</Label>
              <Input type="number" className="text-sm h-8" dir="ltr" value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                max={selectedInvoice?.remaining_amount || 0} />
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.payment_date}</Label>
              <Input type="date" className="text-sm h-8" dir="ltr" value={form.payment_date}
                onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.reference_number}</Label>
              <Input className="text-sm h-8" dir="ltr" value={form.reference_number}
                onChange={(e) => setForm({ ...form, reference_number: e.target.value })} />
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.notes}</Label>
              <Input className="text-sm h-8" value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSave} disabled={saving || !form.invoice_id || !form.amount}>{saving ? t.loading : t.save}</Button>
            <Button size="sm" variant="outline" onClick={resetForm}>{t.cancel}</Button>
          </div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_payments}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.invoice}</div>
              <div className="col-span-2">{t.payment_method}</div>
              <div className="col-span-2 text-right">{t.amount}</div>
              <div className="col-span-2">{t.payment_date}</div>
              <div className="col-span-3">{t.reference_number}</div>
            </div>
            {filtered.map((p) => (
              <div key={p.id} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                <div className="col-span-3 font-medium text-garage-text font-mono text-xs">{p.invoices?.invoice_number || "—"}</div>
                <div className="col-span-2 text-garage-muted text-xs">{(t as any)[`method_${p.payment_method}`] || p.payment_method}</div>
                <div className="col-span-2 text-right text-garage-text font-medium">{p.amount.toFixed(2)}</div>
                <div className="col-span-2 text-garage-muted text-xs">{p.payment_date.split("T")[0]}</div>
                <div className="col-span-3 text-garage-muted text-xs">{p.reference_number || "—"}</div>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
