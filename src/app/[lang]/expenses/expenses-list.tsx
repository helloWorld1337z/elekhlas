"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface Expense { id: string; title: string; category: string | null; amount: number; expense_date: string; notes: string | null; created_at: string }
interface Props { expenses: Expense[]; translations: Record<string, string> }

export function ExpensesList({ expenses: initial, translations: t }: Props) {
  const [expenses, setExpenses] = useState(initial)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [form, setForm] = useState({ title: "", category: "other", amount: "", expense_date: new Date().toISOString().split("T")[0], notes: "" })
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  const categories = ["rent", "utilities", "salary", "maintenance", "tools", "other"]
  const filtered = expenses.filter((e) => !search || e.title.toLowerCase().includes(search.toLowerCase()) || e.category?.toLowerCase().includes(search))

  const resetForm = () => { setForm({ title: "", category: "other", amount: "", expense_date: new Date().toISOString().split("T")[0], notes: "" }); setEditing(null); setShowForm(false) }

  const openEdit = (e: Expense) => { setEditing(e); setForm({ title: e.title, category: e.category || "other", amount: String(e.amount), expense_date: e.expense_date, notes: e.notes || "" }); setShowForm(true) }

  const handleSave = async () => {
    if (!form.title.trim() || !form.amount) return; setSaving(true); setStatus(null)
    try {
      const data = { title: form.title.trim(), category: form.category || null, amount: parseFloat(form.amount) || 0, expense_date: form.expense_date, notes: form.notes || null }
      if (editing) {
        const { error } = await supabase.from("expenses").update(data).eq("id", editing.id)
        if (error) throw new Error(error.message)
        setExpenses((prev) => prev.map((e) => e.id === editing.id ? { ...e, ...data } : e))
      } else {
        const { data: newExpense, error } = await supabase.from("expenses").insert(data).select().single()
        if (error) throw new Error(error.message)
        setExpenses((prev) => [newExpense as Expense, ...prev])
      }
      setStatus({ type: "success", message: t.save_success }); resetForm()
    } catch (e) { setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const catLabel = (c: string | null) => { const map: Record<string, string> = { rent: t.category_rent, utilities: t.category_utilities, salary: t.category_salary, maintenance: t.category_maintenance, tools: t.category_tools, other: t.category_other }; return map[c || "other"] || c }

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
            <div className="space-y-1"><Label className="text-xs">{t.title_field}</Label><Input size={1} className="text-sm h-8" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.category}</Label>
              <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
              </select>
            </div>
            <div className="space-y-1"><Label className="text-xs">{t.amount}</Label><Input type="number" size={1} className="text-sm h-8" dir="ltr" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.expense_date}</Label><Input type="date" size={1} className="text-sm h-8" dir="ltr" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} /></div>
            <div className="space-y-1 col-span-2"><Label className="text-xs">{t.notes}</Label><Input size={1} className="text-sm h-8" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <div className="flex gap-2"><Button size="sm" onClick={handleSave} disabled={saving || !form.title.trim() || !form.amount}>{saving ? t.loading : t.save}</Button><Button size="sm" variant="outline" onClick={resetForm}>{t.cancel}</Button></div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_expenses}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.title_field}</div>
              <div className="col-span-2">{t.category}</div>
              <div className="col-span-2">{t.amount}</div>
              <div className="col-span-2">{t.expense_date}</div>
              <div className="col-span-3 text-left">{t.edit}</div>
            </div>
            {filtered.map((e) => (
              <div key={e.id} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                <div className="col-span-3 font-medium text-garage-text">{e.title}</div>
                <div className="col-span-2 text-garage-muted text-xs">{catLabel(e.category)}</div>
                <div className="col-span-2 text-garage-text font-medium">{e.amount.toFixed(2)} EGP</div>
                <div className="col-span-2 text-garage-muted text-xs">{e.expense_date}</div>
                <div className="col-span-3 text-left"><Button variant="ghost" size="sm" onClick={() => openEdit(e)}>{t.edit}</Button></div>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
