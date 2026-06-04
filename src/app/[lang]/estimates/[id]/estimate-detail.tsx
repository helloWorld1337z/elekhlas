"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, CheckCircle, AlertCircle, Plus, X, Trash2, Send, Copy, Check } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { EstimateItem } from "@/lib/supabase/types"

interface EstimateData {
  id: string; estimate_number: string; status: string; subtotal: number; discount: number; tax: number; total: number
  public_token: string; customer_note: string | null; created_at: string
  estimate_items: EstimateItem[]
  job_cards: { job_number: string; customers: { full_name: string; phone: string } | null; vehicles: { make: string; model: string; plate_number: string } | null }
}

interface Props {
  estimate: EstimateData; lang: string
  currentUserProfile: { id: string; full_name: string; role: string }
  translations: Record<string, string>
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-50 text-gray-500 border-gray-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-500 border-red-200",
}

export function EstimateDetail({ estimate: initial, lang, currentUserProfile, translations: t }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [estimate, setEstimate] = useState(initial)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const [newItem, setNewItem] = useState({ item_type: "labor", name: "", description: "", quantity: "1", unit_price: "", discount: "0" })
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [discount, setDiscount] = useState(String(estimate.discount || 0))
  const [tax, setTax] = useState(String(estimate.tax || 0))

  const canEdit = estimate.status === "draft" && (currentUserProfile.role === "admin" || currentUserProfile.role === "reception")

  const calcItemTotal = (qty: number, price: number, disc: number) => Math.max(0, qty * price - disc)
  const items = estimate.estimate_items || []
  const itemsSubtotal = items.reduce((sum, item) => sum + Number(item.total), 0)
  const discVal = parseFloat(discount) || 0
  const taxVal = parseFloat(tax) || 0
  const grandTotal = Math.max(0, itemsSubtotal - discVal + taxVal)

  const resetNewItem = () => { setNewItem({ item_type: "labor", name: "", description: "", quantity: "1", unit_price: "", discount: "0" }); setEditingItemId(null) }

  const populateEditItem = (item: EstimateItem) => {
    setNewItem({ item_type: item.item_type, name: item.name, description: item.description || "", quantity: String(item.quantity), unit_price: String(item.unit_price), discount: String(item.discount) })
    setEditingItemId(item.id)
  }

  const saveItem = async () => {
    if (!newItem.name.trim() || !newItem.unit_price) return
    setSaving(true)
    try {
      const qty = parseFloat(newItem.quantity) || 1
      const price = parseFloat(newItem.unit_price) || 0
      const disc = parseFloat(newItem.discount) || 0
      const total = calcItemTotal(qty, price, disc)
      const { error } = await supabase.from("estimate_items").upsert({
        id: editingItemId || undefined,
        estimate_id: estimate.id, item_type: newItem.item_type, name: newItem.name.trim(),
        description: newItem.description.trim() || null, quantity: qty, unit_price: price,
        discount: disc, total, is_required: false, is_recommended: false, approval_status: "pending",
      }).select().single()
      if (error) throw new Error(error.message)

      const { data: refreshed } = await supabase.from("estimate_items").select("*").eq("estimate_id", estimate.id)
      const newSubtotal = (refreshed || []).reduce((sum: number, i: EstimateItem) => sum + Number(i.total), 0)
      const newGrandTotal = Math.max(0, newSubtotal - discVal + taxVal)
      await supabase.from("estimates").update({ subtotal: newSubtotal, discount: discVal, tax: taxVal, total: newGrandTotal }).eq("id", estimate.id)
      setEstimate((prev) => ({ ...prev, estimate_items: (refreshed || []) as EstimateItem[], subtotal: newSubtotal, discount: discVal, tax: taxVal, total: newGrandTotal }))
      resetNewItem()
      setStatus({ type: "success", message: t.save_success })
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const deleteItem = async (itemId: string) => {
    try {
      const { error } = await supabase.from("estimate_items").delete().eq("id", itemId)
      if (error) throw new Error(error.message)
      const remaining = items.filter((i) => i.id !== itemId)
      const newSubtotal = remaining.reduce((sum, i) => sum + Number(i.total), 0)
      const newGrandTotal = Math.max(0, newSubtotal - discVal + taxVal)
      await supabase.from("estimates").update({ subtotal: newSubtotal, discount: discVal, tax: taxVal, total: newGrandTotal }).eq("id", estimate.id)
      setEstimate((prev) => ({ ...prev, estimate_items: remaining, subtotal: newSubtotal, discount: discVal, tax: taxVal, total: newGrandTotal }))
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error }) }
  }

  const saveDiscountTax = async () => {
    setSaving(true)
    try {
      const newGrandTotal = Math.max(0, itemsSubtotal - discVal + taxVal)
      const { error } = await supabase.from("estimates").update({ discount: discVal, tax: taxVal, total: newGrandTotal }).eq("id", estimate.id)
      if (error) throw new Error(error.message)
      setEstimate((prev) => ({ ...prev, discount: discVal, tax: taxVal, total: newGrandTotal }))
      setStatus({ type: "success", message: t.save_success })
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const sendToCustomer = async () => {
    setSaving(true)
    try {
      const { error } = await supabase.from("estimates").update({ status: "sent" }).eq("id", estimate.id)
      if (error) throw new Error(error.message)
      setEstimate((prev) => ({ ...prev, status: "sent" }))
      setStatus({ type: "success", message: t.send_to_customer }); router.refresh()
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/${lang}/estimate/${estimate.public_token}`)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-garage-muted">
        <Link href={`/${lang}/estimates`} className="hover:text-garage-text">{t.title}</Link>
        <ArrowRight className="h-3 w-3" /><span className="text-garage-text">{estimate.estimate_number}</span>
      </div>

      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {status.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card><CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-garage-muted">{estimate.estimate_number}</div>
                <h2 className="text-xl font-bold text-garage-text mt-1">{estimate.job_cards?.customers?.full_name || "—"}</h2>
                <p className="text-sm text-garage-muted">{estimate.job_cards?.vehicles?.make} {estimate.job_cards?.vehicles?.model} ({estimate.job_cards?.vehicles?.plate_number})</p>
              </div>
              <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${statusColors[estimate.status] || ""}`}>
                {(t as any)[`status_${estimate.status}`] || estimate.status}
              </span>
            </div>
            <div className="flex gap-2">
              {estimate.status === "draft" && <Button size="sm" onClick={sendToCustomer} disabled={saving || items.length === 0}><Send className="h-3.5 w-3.5 ml-1" />{t.send_to_customer}</Button>}
              {(estimate.status === "sent" || estimate.status === "draft") && (
                <Button size="sm" variant="outline" onClick={copyLink}>
                  {copied ? <Check className="h-3.5 w-3.5 ml-1" /> : <Copy className="h-3.5 w-3.5 ml-1" />}
                  {copied ? t.link_copied : t.copy_link}
                </Button>
              )}
            </div>
          </CardContent></Card>

          {canEdit && (
            <Card><CardContent className="p-4 space-y-3">
              <h3 className="text-sm font-semibold text-garage-text"><Plus className="h-4 w-4 inline ml-1" />{editingItemId ? t.edit_item : t.add_item}</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">{t.item_type}</Label>
                  <Select value={newItem.item_type} onChange={(e) => setNewItem({ ...newItem, item_type: e.target.value })}>
                    <option value="labor">{t.item_type_labor}</option><option value="part">{t.item_type_part}</option><option value="other">{t.item_type_other}</option>
                  </Select></div>
                <div className="space-y-1"><Label className="text-xs">{t.item_name}</Label>
                  <Input size={1} className="text-sm h-8" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><Label className="text-xs">{t.item_description}</Label>
                <Input size={1} className="text-sm h-8" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1"><Label className="text-xs">{t.quantity}</Label>
                  <Input type="number" size={1} className="text-sm h-8" dir="ltr" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">{t.unit_price}</Label>
                  <Input type="number" size={1} className="text-sm h-8" dir="ltr" value={newItem.unit_price} onChange={(e) => setNewItem({ ...newItem, unit_price: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">{t.discount}</Label>
                  <Input type="number" size={1} className="text-sm h-8" dir="ltr" value={newItem.discount} onChange={(e) => setNewItem({ ...newItem, discount: e.target.value })} /></div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveItem} disabled={saving || !newItem.name.trim() || !newItem.unit_price}>{saving ? t.loading : editingItemId ? t.edit_item : t.add_item}</Button>
                {editingItemId && <Button size="sm" variant="outline" onClick={resetNewItem}>{t.cancel}</Button>}
              </div>
            </CardContent></Card>
          )}

          {items.length === 0 ? (
            <Card><CardContent className="flex flex-col items-center justify-center py-8"><div className="text-sm text-garage-muted">{t.no_items}</div></CardContent></Card>
          ) : (
            <Card><CardContent className="p-4 space-y-2">
              <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-garage-muted pb-2 border-b border-garage-border">
                <div className="col-span-3">{t.item_name}</div>
                <div className="col-span-2">{t.item_type}</div>
                <div className="col-span-1 text-center">{t.quantity}</div>
                <div className="col-span-2 text-right">{t.unit_price}</div>
                <div className="col-span-2 text-right">{t.discount}</div>
                <div className="col-span-1 text-right">{t.total}</div>
                  {canEdit && <div className="col-span-2"></div>}
                </div>
                {items.map((item) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 text-sm items-center py-1 border-b border-garage-border last:border-0">
                    <div className="col-span-3 text-garage-text font-medium truncate">{item.name}</div>
                    <div className="col-span-2 text-garage-muted text-xs">{(t as any)[`item_type_${item.item_type}`] || item.item_type}</div>
                    <div className="col-span-1 text-center text-garage-text">{item.quantity}</div>
                    <div className="col-span-2 text-right text-garage-text">{Number(item.unit_price).toFixed(2)}</div>
                    <div className="col-span-2 text-right text-garage-muted">{Number(item.discount).toFixed(2)}</div>
                    <div className="col-span-1 text-right font-medium text-garage-text">{Number(item.total).toFixed(2)}</div>
                    {canEdit && <div className="col-span-1 text-left flex gap-1"><Button variant="ghost" size="sm" onClick={() => populateEditItem(item)}><svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></Button><Button variant="ghost" size="sm" onClick={() => deleteItem(item.id)}><Trash2 className="h-3 w-3" /></Button></div>}
                  </div>
                ))}
              <div className="flex justify-end pt-2 border-t border-garage-border">
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between gap-8"><span className="text-garage-muted">{t.subtotal}:</span><span className="font-medium text-garage-text">{itemsSubtotal.toFixed(2)} EGP</span></div>
                  {canEdit ? (
                    <div className="flex justify-between gap-8 items-center"><span className="text-garage-muted">{t.discount}:</span><input type="number" className="h-7 w-24 rounded-md border border-garage-border bg-white px-2 text-sm text-right text-garage-text" dir="ltr" value={discount} onChange={(e) => setDiscount(e.target.value)} onBlur={saveDiscountTax} /></div>
                  ) : (
                    <div className="flex justify-between gap-8"><span className="text-garage-muted">{t.discount}:</span><span className="text-garage-text">{discVal.toFixed(2)}</span></div>
                  )}
                  {canEdit ? (
                    <div className="flex justify-between gap-8 items-center"><span className="text-garage-muted">{t.tax}:</span><input type="number" className="h-7 w-24 rounded-md border border-garage-border bg-white px-2 text-sm text-right text-garage-text" dir="ltr" value={tax} onChange={(e) => setTax(e.target.value)} onBlur={saveDiscountTax} /></div>
                  ) : (
                    <div className="flex justify-between gap-8"><span className="text-garage-muted">{t.tax}:</span><span className="text-garage-text">{taxVal.toFixed(2)}</span></div>
                  )}
                  <div className="flex justify-between gap-8"><span className="text-garage-muted">{t.grand_total}:</span><span className="font-bold text-garage-text">{grandTotal.toFixed(2)} EGP</span></div>
                </div>
              </div>
            </CardContent></Card>
          )}
        </div>

        <div className="space-y-6">
          <Card><CardContent className="p-4">
            <h3 className="text-sm font-semibold text-garage-text mb-3">{t.estimate_number}</h3>
            <div className="text-sm space-y-2">
              <div><span className="text-garage-muted">{t.estimate_number}: </span><span className="text-garage-text font-mono">{estimate.estimate_number}</span></div>
              <div><span className="text-garage-muted">{t.status_draft}: </span><span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[estimate.status] || ""}`}>{(t as any)[`status_${estimate.status}`] || estimate.status}</span></div>
              <div><span className="text-garage-muted">{t.grand_total}: </span><span className="text-garage-text font-bold">{grandTotal.toFixed(2)} EGP</span></div>
            </div>
          </CardContent></Card>
        </div>
      </div>
    </div>
  )
}
