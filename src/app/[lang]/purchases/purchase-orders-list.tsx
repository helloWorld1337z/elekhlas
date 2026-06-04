"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface PurchaseOrder { id: string; order_number: string; supplier_id: string | null; order_date: string; status: string; total_cost: number; notes: string | null; suppliers: { name: string } | null }
interface Supplier { id: string; name: string }
interface InventoryItem { id: string; name: string; purchase_price: number; current_quantity: number }
interface Props { orders: PurchaseOrder[]; suppliers: Supplier[]; inventoryItems: InventoryItem[]; translations: Record<string, string> }

const statusColors: Record<string, string> = {
  draft: "bg-gray-50 text-gray-500 border-gray-200",
  ordered: "bg-blue-50 text-blue-700 border-blue-200",
  partial: "bg-amber-50 text-amber-700 border-amber-200",
  received: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-500 border-red-200",
}

export function PurchaseOrdersList({ orders: initial, suppliers, inventoryItems, translations: t }: Props) {
  const [orders, setOrders] = useState(initial)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [form, setForm] = useState({ supplier_id: "", order_date: new Date().toISOString().split("T")[0], notes: "" })
  const [orderItems, setOrderItems] = useState<{ inventory_item_id: string; item_name: string; quantity: string; unit_cost: string; total: string }[]>([])
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  const filtered = orders.filter((o) => !search || o.order_number.toLowerCase().includes(search) || o.suppliers?.name?.toLowerCase().includes(search))

  const resetForm = () => { setForm({ supplier_id: "", order_date: new Date().toISOString().split("T")[0], notes: "" }); setOrderItems([]); setShowForm(false) }

  const addOrderItem = () => {
    setOrderItems([...orderItems, { inventory_item_id: "", item_name: "", quantity: "1", unit_cost: "0", total: "0" }])
  }

  const updateOrderItem = (index: number, field: string, value: string) => {
    const updated = [...orderItems]
    const item = { ...updated[index], [field]: value }

    if (field === "inventory_item_id") {
      const invItem = inventoryItems.find((i) => i.id === value)
      if (invItem) {
        item.item_name = invItem.name
        item.unit_cost = String(invItem.purchase_price)
      }
    }

    if (field === "quantity" || field === "unit_cost") {
      const qty = parseFloat(item.quantity) || 0
      const cost = parseFloat(item.unit_cost) || 0
      item.total = (qty * cost).toFixed(2)
    }

    updated[index] = item
    setOrderItems(updated)
  }

  const removeOrderItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    if (!form.supplier_id || orderItems.length === 0) return; setSaving(true); setStatus(null)
    try {
      const orderNumber = `PO-${Date.now().toString(36).toUpperCase()}`
      const totalCost = orderItems.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0)

      const { data: order, error: orderError } = await supabase.from("purchase_orders").insert({
        order_number: orderNumber, supplier_id: form.supplier_id, order_date: form.order_date,
        status: "draft", total_cost: totalCost, notes: form.notes || null,
      }).select("*, suppliers(name)").single()
      if (orderError) throw new Error(orderError.message)

      const { error: itemsError } = await supabase.from("purchase_order_items").insert(
        orderItems.map((item) => ({
          purchase_order_id: order.id,
          inventory_item_id: item.inventory_item_id || null,
          item_name: item.item_name || "Item",
          quantity: parseFloat(item.quantity) || 0,
          unit_cost: parseFloat(item.unit_cost) || 0,
          total: parseFloat(item.total) || 0,
          received_quantity: 0,
        }))
      )
      if (itemsError) throw new Error(itemsError.message)

      setOrders((prev) => [order as PurchaseOrder, ...prev])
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
            <div className="space-y-1"><Label className="text-xs">{t.supplier}</Label>
              <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
                <option value="">--</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.order_date}</Label><Input type="date" className="text-sm h-8" dir="ltr" value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} /></div>
            <div className="space-y-1 col-span-2"><Label className="text-xs">{t.notes}</Label><Input size={1} className="text-sm h-8" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>

          <div className="border-t border-garage-border pt-3">
            <div className="flex items-center justify-between mb-2"><span className="text-sm font-semibold text-garage-text">{t.items}</span><Button size="sm" variant="outline" onClick={addOrderItem}><Plus className="h-3 w-3 ml-1" />{t.add_item}</Button></div>
            {orderItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-end mb-2">
                <div className="col-span-4 space-y-1"><Label className="text-xs">{t.item_name}</Label>
                  <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={item.inventory_item_id} onChange={(e) => updateOrderItem(idx, "inventory_item_id", e.target.value)}>
                    <option value="">{t.item_name}</option>
                    {inventoryItems.map((inv) => <option key={inv.id} value={inv.id}>{inv.name}</option>)}
                  </select>
                </div>
                <div className="col-span-2 space-y-1"><Label className="text-xs">{t.quantity}</Label><Input type="number" className="text-sm h-8" dir="ltr" value={item.quantity} onChange={(e) => updateOrderItem(idx, "quantity", e.target.value)} /></div>
                <div className="col-span-2 space-y-1"><Label className="text-xs">{t.unit_cost}</Label><Input type="number" className="text-sm h-8" dir="ltr" value={item.unit_cost} onChange={(e) => updateOrderItem(idx, "unit_cost", e.target.value)} /></div>
                <div className="col-span-2 text-sm text-garage-text pt-5">{parseFloat(item.total || "0").toFixed(2)}</div>
                <div className="col-span-2 pt-5"><Button variant="ghost" size="sm" onClick={() => removeOrderItem(idx)}><X className="h-3 w-3" /></Button></div>
              </div>
            ))}
          </div>

          <div className="flex gap-2"><Button size="sm" onClick={handleSave} disabled={saving || !form.supplier_id || orderItems.length === 0}>{saving ? t.loading : t.save}</Button><Button size="sm" variant="outline" onClick={resetForm}>{t.cancel}</Button></div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_orders}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.order_number}</div>
              <div className="col-span-3">{t.supplier}</div>
              <div className="col-span-2">{t.order_date}</div>
              <div className="col-span-2 text-right">{t.total_cost}</div>
              <div className="col-span-2 text-center">{t.status}</div>
            </div>
            {filtered.map((o) => (
              <div key={o.id} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                <div className="col-span-3 font-medium text-garage-text font-mono text-xs">{o.order_number}</div>
                <div className="col-span-3 text-garage-muted">{o.suppliers?.name || "—"}</div>
                <div className="col-span-2 text-garage-muted text-xs">{o.order_date}</div>
                <div className="col-span-2 text-right text-garage-text">{o.total_cost.toFixed(2)}</div>
                <div className="col-span-2 text-center">
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[o.status] || ""}`}>
                    {(t as any)[`status_${o.status}`] || o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
