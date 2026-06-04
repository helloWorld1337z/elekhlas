"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface Supplier { id: string; name: string; phone: string | null; whatsapp: string | null; email: string | null; address: string | null; notes: string | null; active: boolean }
interface Props { suppliers: Supplier[]; translations: Record<string, string> }

export function SuppliersList({ suppliers: initial, translations: t }: Props) {
  const [suppliers, setSuppliers] = useState(initial)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [form, setForm] = useState({ name: "", phone: "", whatsapp: "", email: "", address: "", notes: "" })
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  const filtered = suppliers.filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.phone?.includes(search))

  const resetForm = () => { setForm({ name: "", phone: "", whatsapp: "", email: "", address: "", notes: "" }); setEditing(null); setShowForm(false) }

  const openEdit = (s: Supplier) => { setEditing(s); setForm({ name: s.name, phone: s.phone || "", whatsapp: s.whatsapp || "", email: s.email || "", address: s.address || "", notes: s.notes || "" }); setShowForm(true) }

  const handleSave = async () => {
    if (!form.name.trim()) return; setSaving(true); setStatus(null)
    try {
      if (editing) {
        const { error } = await supabase.from("suppliers").update({ name: form.name.trim(), phone: form.phone || null, whatsapp: form.whatsapp || null, email: form.email || null, address: form.address || null, notes: form.notes || null }).eq("id", editing.id)
        if (error) throw new Error(error.message)
        setSuppliers((prev) => prev.map((s) => s.id === editing.id ? { ...s, name: form.name.trim(), phone: form.phone || null, whatsapp: form.whatsapp || null, email: form.email || null, address: form.address || null, notes: form.notes || null } : s))
      } else {
        const { data, error } = await supabase.from("suppliers").insert({ name: form.name.trim(), phone: form.phone || null, whatsapp: form.whatsapp || null, email: form.email || null, address: form.address || null, notes: form.notes || null }).select().single()
        if (error) throw new Error(error.message)
        setSuppliers((prev) => [...prev, data as Supplier])
      }
      setStatus({ type: "success", message: t.save_success }); resetForm()
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const toggleActive = async (s: Supplier) => {
    setStatus(null)
    try {
      const { error } = await supabase.from("suppliers").update({ active: !s.active }).eq("id", s.id)
      if (error) throw new Error(error.message)
      setSuppliers((prev) => prev.map((x) => x.id === s.id ? { ...x, active: !s.active } : x))
      setStatus({ type: "success", message: s.active ? t.deactivate_success : t.reactivate_success })
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : (s.active ? t.deactivate_error : t.reactivate_error) }) }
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
            <div className="space-y-1"><Label className="text-xs">{t.phone}</Label><Input size={1} className="text-sm h-8" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.whatsapp}</Label><Input size={1} className="text-sm h-8" dir="ltr" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.email}</Label><Input size={1} className="text-sm h-8" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="space-y-1 col-span-2"><Label className="text-xs">{t.address}</Label><Input size={1} className="text-sm h-8" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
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
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_suppliers}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.name}</div>
              <div className="col-span-3">{t.phone}</div>
              <div className="col-span-2">{t.email}</div>
              <div className="col-span-2 text-center">{t.active}</div>
              <div className="col-span-2 text-left">{t.edit}</div>
            </div>
            {filtered.map((s) => (
              <div key={s.id} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                <div className="col-span-3 font-medium text-garage-text">{s.name}</div>
                <div className="col-span-3 text-garage-muted text-xs ltr">{s.phone || "—"}</div>
                <div className="col-span-2 text-garage-muted text-xs ltr">{s.email || "—"}</div>
                <div className="col-span-2 text-center"><span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${s.active ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-500 border-gray-200"}`}>{s.active ? t.active : t.inactive}</span></div>
                <div className="col-span-2 text-left flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>{t.edit}</Button>
                  <Button variant="ghost" size="sm" onClick={() => toggleActive(s)}>{s.active ? t.deactivate : t.reactivate}</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
