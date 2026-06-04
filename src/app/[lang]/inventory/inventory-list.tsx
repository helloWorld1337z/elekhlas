"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface InventoryItem { id: string; supplier_id: string | null; name: string; sku: string | null; category: string | null; purchase_price: number; sale_price: number; current_quantity: number; reorder_level: number; storage_location: string | null; active: boolean; notes: string | null; suppliers: { name: string } | null }
interface Props { items: InventoryItem[]; translations: Record<string, string> }

export function InventoryList({ items: initial, translations: t }: Props) {
  const [items, setItems] = useState(initial)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<InventoryItem | null>(null)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [form, setForm] = useState({ name: "", sku: "", category: "", purchase_price: "", sale_price: "", current_quantity: "0", reorder_level: "0", storage_location: "", notes: "" })
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  const filtered = items.filter((i) => !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.sku?.toLowerCase().includes(search) || i.category?.toLowerCase().includes(search))

  const resetForm = () => { setForm({ name: "", sku: "", category: "", purchase_price: "", sale_price: "", current_quantity: "0", reorder_level: "0", storage_location: "", notes: "" }); setEditing(null); setShowForm(false) }

  const openEdit = (i: InventoryItem) => { setEditing(i); setForm({ name: i.name, sku: i.sku || "", category: i.category || "", purchase_price: String(i.purchase_price), sale_price: String(i.sale_price), current_quantity: String(i.current_quantity), reorder_level: String(i.reorder_level), storage_location: i.storage_location || "", notes: i.notes || "" }); setShowForm(true) }

  const handleSave = async () => {
    if (!form.name.trim()) return; setSaving(true); setStatus(null)
    try {
      const data = { name: form.name.trim(), sku: form.sku || null, category: form.category || null, purchase_price: parseFloat(form.purchase_price) || 0, sale_price: parseFloat(form.sale_price) || 0, current_quantity: parseFloat(form.current_quantity) || 0, reorder_level: parseFloat(form.reorder_level) || 0, storage_location: form.storage_location || null, notes: form.notes || null }
      if (editing) {
        const { error } = await supabase.from("inventory_items").update(data).eq("id", editing.id)
        if (error) throw new Error(error.message)
        setItems((prev) => prev.map((i) => i.id === editing.id ? { ...i, ...data } : i))
      } else {
        const { data: newItem, error } = await supabase.from("inventory_items").insert(data).select("*, suppliers(name)").single()
        if (error) throw new Error(error.message)
        setItems((prev) => [...prev, newItem as InventoryItem])
      }
      setStatus({ type: "success", message: t.save_success }); resetForm()
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const toggleActive = async (item: InventoryItem) => {
    setStatus(null)
    try {
      const { error } = await supabase.from("inventory_items").update({ active: !item.active }).eq("id", item.id)
      if (error) throw new Error(error.message)
      setItems((prev) => prev.map((x) => x.id === item.id ? { ...x, active: !item.active } : x))
      setStatus({ type: "success", message: item.active ? t.deactivate_success : t.reactivate_success })
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : (item.active ? t.deactivate_error : t.reactivate_error) }) }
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
          <h3 className="text-sm font-semibold text-garage-text">{editing ? t.edit : t.add_new}</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">{t.name}</Label><Input size={1} className="text-sm h-8" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.sku}</Label><Input size={1} className="text-sm h-8" dir="ltr" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.category}</Label><Input size={1} className="text-sm h-8" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.storage_location}</Label><Input size={1} className="text-sm h-8" value={form.storage_location} onChange={(e) => setForm({ ...form, storage_location: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.purchase_price}</Label><Input type="number" size={1} className="text-sm h-8" dir="ltr" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.sale_price}</Label><Input type="number" size={1} className="text-sm h-8" dir="ltr" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.current_quantity}</Label><Input type="number" size={1} className="text-sm h-8" dir="ltr" value={form.current_quantity} onChange={(e) => setForm({ ...form, current_quantity: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.reorder_level}</Label><Input type="number" size={1} className="text-sm h-8" dir="ltr" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} /></div>
            <div className="space-y-1 col-span-2"><Label className="text-xs">{t.notes}</Label><Input size={1} className="text-sm h-8" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <div className="flex gap-2"><Button size="sm" onClick={handleSave} disabled={saving || !form.name.trim()}>{saving ? t.loading : t.save}</Button><Button size="sm" variant="outline" onClick={resetForm}>{t.cancel}</Button></div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_items}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.name}</div>
              <div className="col-span-2">{t.sku}</div>
              <div className="col-span-2">{t.category}</div>
              <div className="col-span-1 text-right">{t.current_quantity}</div>
              <div className="col-span-2 text-right">{t.sale_price}</div>
              <div className="col-span-2 text-left">{t.edit}</div>
            </div>
            {filtered.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                <div className="col-span-3 font-medium text-garage-text">{item.name}</div>
                <div className="col-span-2 text-garage-muted text-xs">{item.sku || "—"}</div>
                <div className="col-span-2 text-garage-muted text-xs">{item.category || "—"}</div>
                <div className="col-span-1 text-right">
                  <span className={`font-medium ${item.current_quantity <= item.reorder_level ? "text-red-600" : "text-garage-text"}`}>{item.current_quantity}</span>
                  {item.current_quantity <= item.reorder_level && <span className="text-xs text-red-500 block">{t.low_stock}</span>}
                </div>
                <div className="col-span-2 text-right text-garage-text">{item.sale_price.toFixed(2)}</div>
                <div className="col-span-2 text-left flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>{t.edit}</Button>
                  <Button variant="ghost" size="sm" onClick={() => toggleActive(item)}>{item.active ? t.deactivate : t.reactivate}</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
