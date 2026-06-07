"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X, Printer, Download, ExternalLink } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { DirectInvoiceForm } from "./direct-invoice-form"

interface Customer { id: string; full_name: string }
interface Vehicle { id: string; customer_id: string; make: string; model: string; plate_number: string }

interface Invoice { id: string; invoice_number: string; status: string; issue_date: string; due_date: string | null; subtotal: number; discount: number; tax: number; total: number; paid_amount: number; remaining_amount: number; notes: string | null; source: string; walk_in_customer_name: string | null; walk_in_customer_phone: string | null; customers?: { full_name: string; phone: string | null } | null; vehicles?: { make: string; model: string; plate_number: string } | null; job_cards?: { job_number: string; customers: { full_name: string } | null; vehicles: { make: string; model: string; plate_number: string } | null } | null }
interface PendingEstimate { id: string; estimate_number: string; job_card_id: string; total: number; job_cards: { customer_id: string; customers: { full_name: string } | null } }
interface Props { invoices: Invoice[]; pendingEstimates: PendingEstimate[]; customers: Customer[]; vehicles: Vehicle[]; lang: string; translations: Record<string, string>; commonTranslations: Record<string, string> }

const statusColors: Record<string, string> = {
  unpaid: "bg-amber-50 text-amber-700 border-amber-200",
  partial: "bg-blue-50 text-blue-700 border-blue-200",
  paid: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-500 border-red-200",
  voided: "bg-red-50 text-red-700 border-red-200",
}

export function InvoicesList({ invoices: initial, pendingEstimates, customers, vehicles, lang, translations: t, commonTranslations: tc }: Props) {
  const [invoices, setInvoices] = useState(initial)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [selectedEstimate, setSelectedEstimate] = useState("")
  const [showCreateFromEstimate, setShowCreateFromEstimate] = useState(false)
  const [showCreateDirect, setShowCreateDirect] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const supabase = createClient()

  const getCustomerDisplay = (inv: Invoice): string => {
    if (inv.walk_in_customer_name) return inv.walk_in_customer_name
    if (inv.customers?.full_name) return inv.customers.full_name
    if (inv.job_cards?.customers?.full_name) return inv.job_cards.customers.full_name
    return "—"
  }

  const getVehicleDisplay = (inv: Invoice): string => {
    if (inv.vehicles) {
      const v = inv.vehicles
      return `${v.make} ${v.model} (${v.plate_number})`
    }
    if (inv.job_cards?.vehicles) {
      const v = inv.job_cards.vehicles
      return `${v.make} ${v.model} (${v.plate_number})`
    }
    return "—"
  }

  const filtered = invoices.filter((inv) => {
    if (!search) return true
    const q = search.toLowerCase()
    return inv.invoice_number.toLowerCase().includes(q) ||
      getCustomerDisplay(inv).toLowerCase().includes(q)
  })

  const createFromEstimate = async () => {
    if (!selectedEstimate) return; setSaving(true); setStatus(null)
    try {
      const { data: fullEst } = await supabase
        .from("estimates")
        .select("*, job_cards!inner(customer_id, vehicle_id), estimate_items(*)")
        .eq("id", selectedEstimate)
        .single()
      if (!fullEst) throw new Error("Estimate not found")

      const estItems: Array<{ item_type: string; name: string; description: string | null; quantity: number; unit_price: number; discount: number; total: number; approval_status: string }> = (fullEst as any).estimate_items || []
      const approvedItems = estItems.filter((item) => item.approval_status !== "rejected")
      const itemsSubtotal = approvedItems.reduce((sum, item) => sum + item.total, 0)
      const invDisc = fullEst.discount || 0
      const invTax = fullEst.tax || 0
      const invTotal = Math.max(0, itemsSubtotal - invDisc + invTax)

      const jc = (fullEst as any).job_cards as { customer_id: string; vehicle_id: string } | null
      const invNumber = `INV-${Date.now().toString(36).toUpperCase()}`
      const { data: invoice, error: invError } = await supabase.from("invoices").insert({
        invoice_number: invNumber, job_card_id: fullEst.job_card_id,
        customer_id: jc?.customer_id || null, vehicle_id: jc?.vehicle_id || null,
        source: "estimate",
        status: "unpaid", issue_date: new Date().toISOString().split("T")[0],
        subtotal: fullEst.subtotal, discount: invDisc, tax: invTax,
        total: invTotal, paid_amount: 0, remaining_amount: invTotal,
      }).select("id").single()
      if (invError) throw new Error(invError.message)

      if (approvedItems.length > 0) {
        const { error: itemsErr } = await supabase.from("invoice_items").insert(
          approvedItems.map((item) => ({
            invoice_id: invoice.id,
            item_type: item.item_type,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total: item.total,
          }))
        )
        if (itemsErr) throw new Error(itemsErr.message)
      }

      const { data: newInvoice } = await supabase
        .from("invoices")
        .select("*, customers!left(full_name, phone), vehicles!left(make, model, plate_number), job_cards!left(job_number, customers!left(full_name, phone), vehicles!left(make, model, plate_number))")
        .eq("id", invoice.id)
        .single()

      if (newInvoice) setInvoices((prev) => [newInvoice as Invoice, ...prev])
      setSelectedEstimate(""); setShowCreateFromEstimate(false)
      setStatus({ type: "success", message: t.save_success })
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { setShowCreateDirect(!showCreateDirect); setShowCreateFromEstimate(false) }}>
            <Plus className="h-4 w-4 ml-1" />{t.create_direct}
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setShowCreateFromEstimate(!showCreateFromEstimate); setShowCreateDirect(false) }}>
            <Plus className="h-4 w-4 ml-1" />{t.create_from_estimate}
          </Button>
        </div>
      </div>

      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}{status.message}
          <button onClick={() => setStatus(null)} className="mr-auto"><X className="h-4 w-4" /></button>
        </div>
      )}

      {showCreateDirect && (
        <DirectInvoiceForm customers={customers} vehicles={vehicles} lang={lang} t={t} tc={tc} onClose={() => setShowCreateDirect(false)} />
      )}

      {showCreateFromEstimate && (
        <Card><CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-garage-text">{t.create_from_estimate}</h3>
          <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text ltr" value={selectedEstimate} onChange={(e) => setSelectedEstimate(e.target.value)}>
            <option value="">{t.select_estimate}</option>
            {pendingEstimates.map((est) => (
              <option key={est.id} value={est.id}>{est.estimate_number} — {est.job_cards?.customers?.full_name} ({est.total} EGP)</option>
            ))}
          </select>
          <div className="flex gap-2"><Button size="sm" onClick={createFromEstimate} disabled={saving || !selectedEstimate}>{saving ? tc.loading : tc.save}</Button><Button size="sm" variant="outline" onClick={() => setShowCreateFromEstimate(false)}>{tc.cancel}</Button></div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input placeholder={tc.search} value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_invoices}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-2">{t.invoice_number}</div>
              <div className="col-span-3">{t.customer}</div>
              <div className="col-span-1 text-center">{t.status}</div>
              <div className="col-span-2 text-right">{t.total}</div>
              <div className="col-span-2 text-right">{t.paid_amount}</div>
              <div className="col-span-2 text-right">{t.remaining}</div>
            </div>
            {filtered.map((inv) => (
              <div key={inv.id}>
                <div className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center cursor-pointer hover:bg-garage-bg" onClick={() => setExpandedId(expandedId === inv.id ? null : inv.id)}>
                  <div className="col-span-2 font-medium text-garage-text font-mono text-xs">{inv.invoice_number}</div>
                  <div className="col-span-3 text-garage-muted truncate">{getCustomerDisplay(inv)}</div>
                  <div className="col-span-1 text-center">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[inv.status] || ""}`}>
                      {(t as any)[`status_${inv.status}`] || inv.status}
                    </span>
                  </div>
                  <div className="col-span-2 text-right text-garage-text">{inv.total.toFixed(2)}</div>
                  <div className="col-span-2 text-right text-garage-text">{inv.paid_amount.toFixed(2)}</div>
                  <div className="col-span-2 text-right font-medium">{inv.remaining_amount.toFixed(2)}</div>
                </div>
                {expandedId === inv.id && (
                  <div className="px-4 pb-3 bg-garage-bg/50">
                    <div className="text-xs text-garage-muted space-y-1 p-2">
                      <div><span className="font-medium">{t.issue_date}:</span> {inv.issue_date}</div>
                      <div><span className="font-medium">{t.subtotal}:</span> {inv.subtotal.toFixed(2)} | <span className="font-medium">{t.discount}:</span> {inv.discount.toFixed(2)} | <span className="font-medium">{t.tax}:</span> {inv.tax.toFixed(2)}</div>
                      <div><span className="font-medium">{t.vehicle}:</span> {getVehicleDisplay(inv)}</div>
                      {inv.notes && <div><span className="font-medium">{t.notes}:</span> {inv.notes}</div>}
                    </div>
                    <div className="flex gap-2 px-2 pt-2 border-t border-garage-border/50">
                      <Link href={`/${lang}/invoices/${inv.id}`}>
                        <Button size="sm" variant="outline">
                          <ExternalLink className={`h-3 w-3 ${lang === "ar" ? "ml-1" : "mr-1"}`} />
                          {t.view_invoice}
                        </Button>
                      </Link>
                      <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); window.open(`/${lang}/invoices/${inv.id}?action=print`, "_blank") }}>
                        <Printer className={`h-3 w-3 ${lang === "ar" ? "ml-1" : "mr-1"}`} />
                        {t.print_label}
                      </Button>
                      <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); window.open(`/${lang}/invoices/${inv.id}?action=pdf`, "_blank") }}>
                        <Download className={`h-3 w-3 ${lang === "ar" ? "ml-1" : "mr-1"}`} />
                        {t.download_pdf}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
