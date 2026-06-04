"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, X, CheckCircle, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { EstimateItem } from "@/lib/supabase/types"

interface EstimateData {
  id: string
  estimate_number: string
  subtotal: number
  discount: number
  tax: number
  total: number
  estimate_items: EstimateItem[]
}

interface Props {
  estimate: EstimateData
  jobCard: { job_number: string; customers: { full_name: string; phone: string } | null; vehicles: { make: string; model: string; plate_number: string } | null } | null
  lang: string
  translations: Record<string, string>
}

export function EstimateBuilder({ estimate, jobCard, translations: t }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [items, setItems] = useState<EstimateItem[]>(estimate.estimate_items || [])
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const [newItem, setNewItem] = useState({ item_type: "labor", name: "", description: "", quantity: "1", unit_price: "", discount: "0" })
  const [editingItemId, setEditingItemId] = useState<string | null>(null)

  const calcItemTotal = (qty: number, price: number, disc: number) => Math.max(0, qty * price - disc)
  const calcSubtotal = () => items.reduce((sum, item) => sum + Number(item.total), 0)
  const calcGrandTotal = () => calcSubtotal()

  const addItem = async () => {
    if (!newItem.name.trim() || !newItem.unit_price) return
    setSaving(true)
    try {
      const qty = parseFloat(newItem.quantity) || 1
      const price = parseFloat(newItem.unit_price) || 0
      const disc = parseFloat(newItem.discount) || 0
      const total = calcItemTotal(qty, price, disc)

      const { data: item, error } = await supabase.from("estimate_items").insert({
        estimate_id: estimate.id, item_type: newItem.item_type, name: newItem.name.trim(),
        description: newItem.description.trim() || null, quantity: qty, unit_price: price,
        discount: disc, total, is_required: false, is_recommended: false, approval_status: "pending",
      }).select().single()
      if (error) throw new Error(error.message)

      const newSubtotal = calcSubtotal() + total
      await supabase.from("estimates").update({ subtotal: newSubtotal, total: newSubtotal }).eq("id", estimate.id)

      setItems((prev) => [...prev, item as EstimateItem])
      setNewItem({ item_type: "labor", name: "", description: "", quantity: "1", unit_price: "", discount: "0" })
      setStatus({ type: "success", message: t.save_success })
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const deleteItem = async (itemId: string) => {
    try {
      const { error } = await supabase.from("estimate_items").delete().eq("id", itemId)
      if (error) throw new Error(error.message)
      setItems((prev) => prev.filter((i) => i.id !== itemId))
      const remaining = items.filter((i) => i.id !== itemId)
      const newSubtotal = remaining.reduce((sum, i) => sum + Number(i.total), 0)
      await supabase.from("estimates").update({ subtotal: newSubtotal, total: newSubtotal }).eq("id", estimate.id)
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error }) }
  }

  const subtotal = calcSubtotal()
  const grandTotal = calcGrandTotal()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
        <p className="text-sm text-garage-muted mt-1">
          {estimate.estimate_number} — {jobCard?.customers?.full_name || ""} {jobCard?.vehicles ? `(${jobCard.vehicles.make} ${jobCard.vehicles.model})` : ""}
        </p>
      </div>

      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {status.message}
        </div>
      )}

      <Card><CardContent className="p-4 space-y-3">
        <h3 className="text-sm font-semibold text-garage-text">{t.add_item}</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">{t.item_type}</Label>
            <Select value={newItem.item_type} onChange={(e) => setNewItem({ ...newItem, item_type: e.target.value })}>
              <option value="labor">{t.item_type_labor}</option>
              <option value="part">{t.item_type_part}</option>
              <option value="other">{t.item_type_other}</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t.item_name}</Label>
            <Input size={1} className="text-sm h-8" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{t.item_description}</Label>
          <Input size={1} className="text-sm h-8" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">{t.quantity}</Label>
            <Input type="number" size={1} className="text-sm h-8" dir="ltr" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t.unit_price}</Label>
            <Input type="number" size={1} className="text-sm h-8" dir="ltr" value={newItem.unit_price} onChange={(e) => setNewItem({ ...newItem, unit_price: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t.discount}</Label>
            <Input type="number" size={1} className="text-sm h-8" dir="ltr" value={newItem.discount} onChange={(e) => setNewItem({ ...newItem, discount: e.target.value })} />
          </div>
        </div>
        <Button size="sm" onClick={addItem} disabled={saving || !newItem.name.trim() || !newItem.unit_price}>
          {saving ? t.loading : t.add_item}
        </Button>
      </CardContent></Card>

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
            <div className="col-span-1"></div>
          </div>
          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 text-sm items-center py-1 border-b border-garage-border last:border-0">
              <div className="col-span-3 text-garage-text font-medium truncate">{item.name}</div>
              <div className="col-span-2 text-garage-muted text-xs">{(t as any)[`item_type_${item.item_type}`] || item.item_type}</div>
              <div className="col-span-1 text-center text-garage-text">{item.quantity}</div>
              <div className="col-span-2 text-right text-garage-text">{Number(item.unit_price).toFixed(2)}</div>
              <div className="col-span-2 text-right text-garage-muted">{Number(item.discount).toFixed(2)}</div>
              <div className="col-span-1 text-right font-medium text-garage-text">{Number(item.total).toFixed(2)}</div>
              <div className="col-span-1 text-left"><Button variant="ghost" size="sm" onClick={() => deleteItem(item.id)}><X className="h-3 w-3" /></Button></div>
            </div>
          ))}
          <div className="flex justify-end pt-2 border-t border-garage-border">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between gap-8"><span className="text-garage-muted">{t.subtotal}:</span><span className="font-medium text-garage-text">{subtotal.toFixed(2)} EGP</span></div>
              <div className="flex justify-between gap-8"><span className="text-garage-muted">{t.grand_total}:</span><span className="font-bold text-garage-text">{grandTotal.toFixed(2)} EGP</span></div>
            </div>
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
