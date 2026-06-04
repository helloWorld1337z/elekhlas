"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, X, Trash2, CheckCircle, AlertCircle } from "lucide-react"
import { createDirectInvoice } from "@/lib/supabase/actions"

interface Customer { id: string; full_name: string }
interface Vehicle { id: string; customer_id: string; make: string; model: string; plate_number: string }

interface InvoiceItem {
  item_type: string
  name: string
  description: string
  quantity: number
  unit_price: number
  total: number
}

interface Props {
  customers: Customer[]
  vehicles: Vehicle[]
  lang: string
  t: Record<string, string>
  tc: Record<string, string>
  onClose: () => void
}

export function DirectInvoiceForm({ customers, vehicles: allVehicles, lang, t, tc, onClose }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const [customerMode, setCustomerMode] = useState<"existing" | "walkin">("existing")
  const [customerId, setCustomerId] = useState("")
  const [vehicleId, setVehicleId] = useState("")
  const [walkInName, setWalkInName] = useState("")
  const [walkInPhone, setWalkInPhone] = useState("")
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0])
  const [dueDate, setDueDate] = useState("")
  const [discount, setDiscount] = useState("0")
  const [tax, setTax] = useState("0")
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<InvoiceItem[]>([
    { item_type: "service", name: "", description: "", quantity: 1, unit_price: 0, total: 0 },
  ])

  const vehicles = allVehicles.filter((v) => !customerId || v.customer_id === customerId)

  const calcTotal = (qty: number, price: number) => qty * price

  const updateItem = (idx: number, field: string, value: string | number) => {
    setItems((prev) => prev.map((item, i) => {
      if (i !== idx) return item
      const updated = { ...item, [field]: value }
      if (field === "quantity" || field === "unit_price") {
        updated.total = calcTotal(
          field === "quantity" ? Number(value) : item.quantity,
          field === "unit_price" ? Number(value) : item.unit_price
        )
      }
      return updated
    }))
  }

  const addItem = () => {
    setItems((prev) => [...prev, { item_type: "service", name: "", description: "", quantity: 1, unit_price: 0, total: 0 }])
  }

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const discVal = parseFloat(discount) || 0
  const taxVal = parseFloat(tax) || 0
  const grandTotal = subtotal + taxVal - discVal

  const handleSubmit = async () => {
    if (saving) return
    if (!customerId && !walkInName.trim()) {
      setStatus({ type: "error", message: t.customer_required })
      return
    }
    if (items.length === 0 || items.every((item) => !item.name.trim())) {
      setStatus({ type: "error", message: t.items_required })
      return
    }
    for (const item of items) {
      if (!item.name.trim()) {
        setStatus({ type: "error", message: t.item_name_required })
        return
      }
      if (item.quantity <= 0) {
        setStatus({ type: "error", message: t.quantity_positive })
        return
      }
      if (item.unit_price < 0) {
        setStatus({ type: "error", message: t.unit_price_non_negative })
        return
      }
    }

    setSaving(true); setStatus(null)
    try {
      const formData = new FormData()
      formData.set("customer_id", customerId)
      formData.set("vehicle_id", vehicleId)
      formData.set("walk_in_customer_name", walkInName.trim())
      formData.set("walk_in_customer_phone", walkInPhone.trim())
      formData.set("issue_date", issueDate)
      formData.set("due_date", dueDate)
      formData.set("discount", String(discVal))
      formData.set("tax", String(taxVal))
      formData.set("notes", notes)
      formData.set("items", JSON.stringify(items.map((item) => ({
        item_type: item.item_type,
        name: item.name,
        description: item.description || null,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.total,
      }))))

      await createDirectInvoice(formData)
      setStatus({ type: "success", message: t.save_success })
      router.refresh()
      onClose()
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-garage-text">{t.create_direct}</h3>
          <Button size="sm" variant="ghost" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>

        {status && (
          <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
            {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {status.message}
          </div>
        )}

        <div className="flex gap-2">
          <Button size="sm" variant={customerMode === "existing" ? "default" : "outline"} onClick={() => setCustomerMode("existing")}>{t.select_customer}</Button>
          <Button size="sm" variant={customerMode === "walkin" ? "default" : "outline"} onClick={() => setCustomerMode("walkin")}>{t.walk_in}</Button>
        </div>

        {customerMode === "existing" ? (
          <>
            <div className="space-y-2">
              <Label>{t.customer}</Label>
              <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={customerId} onChange={(e) => { setCustomerId(e.target.value); setVehicleId("") }}>
                <option value="">{t.select_customer}</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
            {customerId && (
              <div className="space-y-2">
                <Label>{t.vehicle}</Label>
                <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                  <option value="">{t.no_vehicle}</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.make} {v.model} ({v.plate_number})</option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="space-y-2">
              <Label>{t.walk_in_customer_name}</Label>
              <Input value={walkInName} onChange={(e) => setWalkInName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t.walk_in_customer_phone}</Label>
              <Input value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} />
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t.issue_date}</Label>
            <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{t.due_date}</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>

        <div className="border-t border-garage-border pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-garage-text">{t.items}</h3>
            <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-3 w-3 ml-1" />{t.add_item}</Button>
          </div>

          {items.map((item, idx) => (
            <Card key={idx} className="mb-3">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-garage-muted">{t.item_no} {idx + 1}</span>
                  <Button size="sm" variant="ghost" onClick={() => removeItem(idx)}><Trash2 className="h-3 w-3" /></Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">{t.item_type}</Label>
                    <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={item.item_type} onChange={(e) => updateItem(idx, "item_type", e.target.value)}>
                      <option value="service">{t.item_type_service}</option>
                      <option value="part">{t.item_type_part}</option>
                      <option value="labor">{t.item_type_labor}</option>
                      <option value="other">{t.item_type_other}</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-xs">{t.item_name}</Label>
                    <Input size={1} className="text-sm h-8" value={item.name} onChange={(e) => updateItem(idx, "name", e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">{t.item_description}</Label>
                  <Input size={1} className="text-sm h-8" value={item.description} onChange={(e) => updateItem(idx, "description", e.target.value)} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">{t.quantity}</Label>
                    <Input size={1} type="number" min="1" className="text-sm h-8" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", Math.max(1, parseInt(e.target.value) || 1))} />
                  </div>
                  <div>
                    <Label className="text-xs">{t.unit_price}</Label>
                    <Input size={1} type="number" min="0" step="0.01" className="text-sm h-8" value={item.unit_price} onChange={(e) => updateItem(idx, "unit_price", Math.max(0, parseFloat(e.target.value) || 0))} />
                  </div>
                  <div>
                    <Label className="text-xs">{t.item_total}</Label>
                    <div className="flex h-8 items-center text-sm font-medium text-garage-text">{item.total.toFixed(2)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t.discount}</Label>
            <Input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{t.tax}</Label>
            <Input type="number" min="0" step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <Label>{t.notes}</Label>
          <textarea className="flex min-h-[60px] w-full rounded-md border border-garage-border bg-white px-3 py-2 text-sm text-garage-text resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div className="border-t border-garage-border pt-3 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-garage-muted">{t.subtotal}:</span><span>{subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-garage-muted">{t.discount}:</span><span>-{discVal.toFixed(2)}</span></div>
          <div className="flex justify-between"><span className="text-garage-muted">{t.tax}:</span><span>+{taxVal.toFixed(2)}</span></div>
          <div className="flex justify-between font-semibold text-garage-text"><span>{t.total}:</span><span>{grandTotal.toFixed(2)}</span></div>
        </div>

        <div className="flex gap-2">
          <Button onClick={handleSubmit} disabled={saving}>{saving ? tc.loading : tc.save}</Button>
          <Button variant="outline" onClick={onClose}>{tc.cancel}</Button>
        </div>
      </CardContent>
    </Card>
  )
}
