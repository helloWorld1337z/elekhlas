"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CheckCircle, AlertCircle, ArrowLeft, X, ShoppingCart, Package, Ban, Truck } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface POItem { id: string; inventory_item_id: string | null; item_name: string; quantity: number; unit_cost: number; total: number; received_quantity: number }
interface Props { order: any; lang: string; translations: Record<string, string> }

const statusColors: Record<string, string> = {
  draft: "bg-gray-50 text-gray-500 border-gray-200",
  ordered: "bg-blue-50 text-blue-700 border-blue-200",
  partial: "bg-amber-50 text-amber-700 border-amber-200",
  received: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-red-50 text-red-500 border-red-200",
}

export function PurchaseOrderDetail({ order: initial, lang, translations: t }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [order, setOrder] = useState(initial)
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [showReceive, setShowReceive] = useState(false)
  const [receiveQty, setReceiveQty] = useState<Record<string, string>>({})
  const [confirmAction, setConfirmAction] = useState<string | null>(null)

  const items: POItem[] = order.purchase_order_items || []
  const supplier = order.suppliers || null
  const isDraft = order.status === "draft"
  const isOrdered = order.status === "ordered"
  const isPartial = order.status === "partial"
  const isReceived = order.status === "received"
  const isCancelled = order.status === "cancelled"
  const isActive = !isReceived && !isCancelled

  const updateStatus = async (newStatus: string) => {
    setLoading(true); setStatusMsg(null); setConfirmAction(null)
    try {
      const { error } = await supabase.from("purchase_orders").update({ status: newStatus }).eq("id", order.id)
      if (error) throw new Error(error.message)

      if (newStatus === "ordered" && items.length > 0) {
        const { error: itemError } = await supabase.from("stock_movements").insert(
          items.map((item) => ({
            inventory_item_id: item.inventory_item_id,
            quantity: 0,
            movement_type: "ordered",
            reference_type: "purchase_order",
            reference_id: order.id,
            notes: `Ordered via ${order.order_number}`,
          }))
        )
        if (itemError) console.error("stock_movement insert error:", itemError.message)
      }

      if (newStatus === "cancelled" && items.length > 0) {
        const { error: itemError } = await supabase.from("stock_movements").insert(
          items.map((item) => ({
            inventory_item_id: item.inventory_item_id,
            quantity: 0,
            movement_type: "cancelled",
            reference_type: "purchase_order",
            reference_id: order.id,
            notes: `Cancelled ${order.order_number}`,
          }))
        )
        if (itemError) console.error("stock_movement insert error:", itemError.message)
      }

      setOrder((prev: any) => ({ ...prev, status: newStatus }))
      setStatusMsg({ type: "success", message: t.save_success })
    } catch (e) { setStatusMsg({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setLoading(false) }
  }

  const handleReceive = async () => {
    setLoading(true); setStatusMsg(null)
    try {
      const updates: { id: string; received_quantity: number }[] = []
      const stockIns: { inventory_item_id: string | null; quantity: number; movement_type: string; reference_type: string; reference_id: string; notes: string }[] = []

      let allReceived = true
      for (const item of items) {
        const qty = parseFloat(receiveQty[item.id]) || 0
        if (qty > 0) {
          updates.push({ id: item.id, received_quantity: (item.received_quantity || 0) + qty })
          const newTotal = (item.received_quantity || 0) + qty
          if (newTotal < item.quantity) allReceived = false
          if (item.inventory_item_id) {
            const { data: invItem } = await supabase.from("inventory_items").select("current_quantity").eq("id", item.inventory_item_id).single()
            const newQty = (invItem?.current_quantity || 0) + qty
            await supabase.from("inventory_items").update({ current_quantity: newQty }).eq("id", item.inventory_item_id)
          }
          stockIns.push({
            inventory_item_id: item.inventory_item_id,
            quantity: qty,
            movement_type: "in",
            reference_type: "purchase_order",
            reference_id: order.id,
            notes: `Received via ${order.order_number}`,
          })
        }
      }

      if (updates.length > 0) {
        for (const u of updates) {
          const { error } = await supabase.from("purchase_order_items").update({ received_quantity: u.received_quantity }).eq("id", u.id)
          if (error) throw new Error(error.message)
        }
      }

      if (stockIns.length > 0) {
        const { error: stockError } = await supabase.from("stock_movements").insert(stockIns)
        if (stockError) console.error("stock_movement insert error:", stockError.message)
      }

      const newStatus = allReceived ? "received" : "partial"
      await supabase.from("purchase_orders").update({ status: newStatus }).eq("id", order.id)

      const { data: refreshed } = await supabase
        .from("purchase_orders")
        .select("*, purchase_order_items(*), suppliers(name, phone, email, address)")
        .eq("id", order.id)
        .single()
      if (refreshed) setOrder(refreshed)

      setShowReceive(false); setReceiveQty({})
      setStatusMsg({ type: "success", message: t.save_success })
    } catch (e) { setStatusMsg({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setLoading(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.push(`/${lang}/purchases`)}><ArrowLeft className="h-4 w-4" /></Button>
        <h1 className="text-2xl font-bold text-garage-text font-mono text-xs">{order.order_number}</h1>
        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[order.status] || ""}`}>
          {(t as any)[`status_${order.status}`] || order.status}
        </span>
      </div>

      {statusMsg && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${statusMsg.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {statusMsg.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}{statusMsg.message}
          <button onClick={() => setStatusMsg(null)} className="mr-auto"><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardContent className="p-4 space-y-2">
          <h3 className="text-sm font-semibold text-garage-text">{t.order_info}</h3>
          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span className="text-garage-muted">{t.order_number}:</span><span className="font-mono text-xs text-garage-text">{order.order_number}</span></div>
            <div className="flex justify-between"><span className="text-garage-muted">{t.order_date}:</span><span className="text-garage-text">{order.order_date}</span></div>
            <div className="flex justify-between"><span className="text-garage-muted">{t.total_cost}:</span><span className="font-bold text-garage-text">{order.total_cost.toFixed(2)}</span></div>
            {order.notes && <div className="flex justify-between"><span className="text-garage-muted">{t.notes}:</span><span className="text-garage-text text-right max-w-[200px]">{order.notes}</span></div>}
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-4 space-y-2">
          <h3 className="text-sm font-semibold text-garage-text">{t.supplier_info}</h3>
          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span className="text-garage-muted">{t.supplier}:</span><span className="text-garage-text">{supplier?.name || "—"}</span></div>
            {supplier?.phone && <div className="flex justify-between"><span className="text-garage-muted">{t.supplier}:</span><span className="text-garage-text" dir="ltr">{supplier.phone}</span></div>}
            {supplier?.email && <div className="flex justify-between"><span className="text-garage-muted">{t.supplier}:</span><span className="text-garage-text text-xs">{supplier.email}</span></div>}
            {supplier?.address && <div className="flex justify-between"><span className="text-garage-muted">{t.supplier}:</span><span className="text-garage-text text-right max-w-[200px] text-xs">{supplier.address}</span></div>}
          </div>
        </CardContent></Card>
      </div>

      {isActive && (
        <div className="flex flex-wrap gap-2">
          {isDraft && (
            <>
              <Button size="sm" onClick={() => setConfirmAction("ordered")} disabled={loading}><ShoppingCart className="h-4 w-4 ml-1" />{t.mark_ordered}</Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmAction("cancelled")} disabled={loading} className="border-red-200 text-red-600"><Ban className="h-4 w-4 ml-1" />{t.cancel_order}</Button>
            </>
          )}
          {(isOrdered || isPartial) && (
            <>
              <Button size="sm" onClick={() => { setReceiveQty(Object.fromEntries(items.map((i) => [i.id, String(Math.max(0, i.quantity - (i.received_quantity || 0)))]))); setShowReceive(true) }} disabled={loading}><Truck className="h-4 w-4 ml-1" />{t.receive_items}</Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmAction("received")} disabled={loading}><Package className="h-4 w-4 ml-1" />{t.mark_received}</Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmAction("cancelled")} disabled={loading} className="border-red-200 text-red-600"><Ban className="h-4 w-4 ml-1" />{t.cancel_order}</Button>
            </>
          )}
        </div>
      )}

      {confirmAction && (
        <Card><CardContent className="p-4 space-y-3">
          <p className="text-sm text-garage-text">{t.confirm_status_message} {(t as any)[`status_${confirmAction}`] || confirmAction}؟</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => updateStatus(confirmAction)} disabled={loading}>{loading ? t.loading : t.confirm_status}</Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmAction(null)}>{t.cancel}</Button>
          </div>
        </CardContent></Card>
      )}

      {showReceive && (
        <Card><CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-garage-text">{t.receive_modal_title}</h3>
          {items.map((item) => {
            const remaining = item.quantity - (item.received_quantity || 0)
            return (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center text-sm">
                <div className="col-span-4 text-garage-text truncate">{item.item_name}</div>
                <div className="col-span-2 text-garage-muted text-xs">{t.quantity}: {item.quantity}</div>
                <div className="col-span-2 text-garage-muted text-xs">{t.received_quantity}: {item.received_quantity || 0}</div>
                <div className="col-span-2 text-garage-muted text-xs">{t.remaining_to_receive}: {remaining}</div>
                <div className="col-span-2"><Input type="number" className="text-sm h-8" dir="ltr" min="0" max={remaining} value={receiveQty[item.id] || "0"} onChange={(e) => setReceiveQty({ ...receiveQty, [item.id]: e.target.value })} /></div>
              </div>
            )
          })}
          <div className="flex gap-2"><Button size="sm" onClick={handleReceive} disabled={loading}>{loading ? t.loading : t.save}</Button><Button size="sm" variant="outline" onClick={() => setShowReceive(false)}>{t.cancel}</Button></div>
        </CardContent></Card>
      )}

      <Card><CardContent className="p-0">
        <div className="divide-y divide-garage-border">
          <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
            <div className="col-span-3">{t.item_name}</div>
            <div className="col-span-2 text-center">{t.quantity}</div>
            <div className="col-span-2 text-right">{t.unit_cost}</div>
            <div className="col-span-2 text-right">{t.total}</div>
            <div className="col-span-3 text-center">{t.received_quantity}</div>
          </div>
          {items.length === 0 ? (
            <div className="px-4 py-8 text-sm text-garage-muted text-center">{t.no_items}</div>
          ) : items.map((item) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
              <div className="col-span-3 text-garage-text truncate">{item.item_name}</div>
              <div className="col-span-2 text-center text-garage-text">{item.quantity}</div>
              <div className="col-span-2 text-right text-garage-text">{item.unit_cost.toFixed(2)}</div>
              <div className="col-span-2 text-right text-garage-text font-medium">{item.total.toFixed(2)}</div>
              <div className="col-span-3 text-center">
                <span className={`inline-flex items-center gap-1 text-xs ${(item.received_quantity || 0) >= item.quantity ? "text-green-600" : "text-amber-600"}`}>
                  <Package className="h-3 w-3" />{item.received_quantity || 0}/{item.quantity}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent></Card>
    </div>
  )
}
