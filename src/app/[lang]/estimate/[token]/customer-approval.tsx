"use client"

import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CheckCircle, AlertCircle, Check, X } from "lucide-react"
import { approveAllEstimateItems, approveSelectedEstimateItems, rejectAllEstimateItems } from "@/lib/supabase/actions"
import type { EstimateItem } from "@/lib/supabase/types"

interface EstimateData {
  id: string; estimate_number: string; status: string; subtotal: number; discount: number; tax: number; total: number
  customer_note: string | null; valid_until: string | null; approved_at: string | null; rejected_at: string | null
  estimate_items: EstimateItem[]
  job_cards: { job_number: string; customers: { full_name: string; phone: string } | null; vehicles: { make: string; model: string; plate_number: string; year: number | null } | null }
}

interface Props {
  estimate: EstimateData; centerName: string; lang: string
  translations: Record<string, string>
}

export function CustomerApproval({ estimate, centerName, lang, translations: t }: Props) {
  const [items, setItems] = useState<EstimateItem[]>(estimate.estimate_items || [])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const isResolved = estimate.status === "approved" || estimate.status === "rejected"
  const isSent = estimate.status === "sent"

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id])
  }

  const approveAll = () => {
    startTransition(async () => {
      setStatus(null)
      try {
        await approveAllEstimateItems(estimate.id)
        setItems((prev) => prev.map((i) => ({ ...i, approval_status: "approved" })))
        setStatus({ type: "success", message: t.approval_success })
      } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.approval_error }) }
    })
  }

  const approveSelected = () => {
    if (selectedIds.length === 0) return
    startTransition(async () => {
      setStatus(null)
      try {
        await approveSelectedEstimateItems(estimate.id, selectedIds)
        setItems((prev) => prev.map((i) => ({ ...i, approval_status: selectedIds.includes(i.id) ? "approved" : "rejected" })))
        setStatus({ type: "success", message: t.approval_success })
      } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.approval_error }) }
    })
  }

  const rejectAll = () => {
    startTransition(async () => {
      setStatus(null)
      try {
        await rejectAllEstimateItems(estimate.id)
        setItems((prev) => prev.map((i) => ({ ...i, approval_status: "rejected" })))
        setStatus({ type: "success", message: t.approval_success })
      } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.approval_error }) }
    })
  }

  const subtotal = items.reduce((sum, i) => sum + Number(i.total), 0)

  return (
    <div className="min-h-screen bg-gray-50" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">{t.customer_approval_title}</h1>
          <p className="text-sm text-gray-500 mt-1">{centerName}</p>
          <p className="text-sm text-gray-500 mt-1">{t.customer_approval_subtitle}</p>
        </div>

        {status && (
          <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
            {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {status.message}
          </div>
        )}

        <Card><CardContent className="p-4 space-y-2">
          <div className="text-sm space-y-1">
            <div><span className="text-gray-500">{t.estimate_number}: </span><span className="font-medium">{estimate.estimate_number}</span></div>
            <div><span className="text-gray-500">{t.customer_name}: </span><span className="font-medium">{estimate.job_cards?.customers?.full_name || "—"}</span></div>
            <div><span className="text-gray-500">{t.vehicle_info}: </span><span className="font-medium">
              {estimate.job_cards?.vehicles ? `${estimate.job_cards.vehicles.make} ${estimate.job_cards.vehicles.model} (${estimate.job_cards.vehicles.plate_number})` : "—"}
            </span></div>
          </div>
        </CardContent></Card>

        {isResolved && (
          <div className={`rounded-md border p-4 text-center ${estimate.status === "approved" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
            {estimate.status === "approved" ? (
              <div className="flex items-center justify-center gap-2 text-green-700"><CheckCircle className="h-5 w-5" /><span className="font-medium">{t.approved_items}</span></div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-red-600"><X className="h-5 w-5" /><span className="font-medium">{t.rejected_item}</span></div>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-gray-500">{t.no_items}</div></CardContent></Card>
        ) : (
          <Card><CardContent className="p-4 space-y-2">
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 pb-2 border-b border-gray-200">
              <div className="col-span-1"></div>
              <div className="col-span-3">{t.item_name}</div>
              <div className="col-span-2">{t.item_type}</div>
              <div className="col-span-1 text-center">{t.quantity}</div>
              <div className="col-span-2 text-right">{t.unit_price}</div>
              <div className="col-span-2 text-right">{t.discount}</div>
              <div className="col-span-1 text-right">{t.total}</div>
            </div>
            {items.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 text-sm items-center py-2 border-b border-gray-100 last:border-0">
                <div className="col-span-1">
                  {isSent && !isResolved && (
                    <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelect(item.id)} className="h-4 w-4 accent-amber-600" />
                  )}
                  {item.approval_status === "approved" && <Check className="h-4 w-4 text-green-600" />}
                  {item.approval_status === "rejected" && <X className="h-4 w-4 text-red-500" />}
                </div>
                <div className="col-span-3 text-gray-900 font-medium truncate">{item.name}</div>
                <div className="col-span-2 text-gray-500 text-xs">{(t as any)[`item_type_${item.item_type}`] || item.item_type}</div>
                <div className="col-span-1 text-center text-gray-700">{item.quantity}</div>
                <div className="col-span-2 text-right text-gray-700">{Number(item.unit_price).toFixed(2)} EGP</div>
                <div className="col-span-2 text-right text-gray-500">{Number(item.discount).toFixed(2)}</div>
                <div className="col-span-1 text-right font-medium text-gray-900">{Number(item.total).toFixed(2)}</div>
              </div>
            ))}
            <div className="flex justify-end pt-2 border-t border-gray-200">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between gap-8"><span className="text-gray-500">{t.subtotal}:</span><span className="font-medium text-gray-900">{subtotal.toFixed(2)} EGP</span></div>
                <div className="flex justify-between gap-8"><span className="text-gray-500">{t.discount}:</span><span className="text-gray-900">{Number(estimate.discount || 0).toFixed(2)}</span></div>
                <div className="flex justify-between gap-8"><span className="text-gray-500">{t.tax}:</span><span className="text-gray-900">{Number(estimate.tax || 0).toFixed(2)}</span></div>
                <div className="flex justify-between gap-8"><span className="text-gray-500">{t.grand_total}:</span><span className="font-bold text-gray-900">{Math.max(0, subtotal - (estimate.discount || 0) + (estimate.tax || 0)).toFixed(2)} EGP</span></div>
              </div>
            </div>
          </CardContent></Card>
        )}

        {estimate.customer_note && (
          <Card><CardContent className="p-4 text-sm"><span className="font-medium text-gray-700">{t.customer_note}:</span><p className="text-gray-500 mt-1">{estimate.customer_note}</p></CardContent></Card>
        )}

        {isSent && !isResolved && items.length > 0 && (
          <div className="flex flex-wrap gap-3 justify-center">
            <Button onClick={approveAll} disabled={isPending} className="bg-green-600 hover:bg-green-700 text-white">{isPending ? t.loading : t.approve_all}</Button>
            <Button onClick={approveSelected} disabled={isPending || selectedIds.length === 0} variant="outline">{t.approve_selected} ({selectedIds.length})</Button>
            <Button onClick={rejectAll} disabled={isPending} variant="outline" className="border-red-200 text-red-600 hover:bg-red-50">{t.reject}</Button>
          </div>
        )}
      </div>
    </div>
  )
}
