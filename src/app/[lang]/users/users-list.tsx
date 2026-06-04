"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Search, Plus, CheckCircle, AlertCircle, X } from "lucide-react"
import { createStaffUser, updateStaffUser } from "@/lib/supabase/actions"
import type { Profile } from "@/lib/supabase/types"

interface Props {
  users: Profile[]
  currentUserId: string
  translations: Record<string, string>
}

const roleOptions = [
  { value: "admin", key: "admin" },
  { value: "reception", key: "reception" },
  { value: "technician", key: "technician" },
  { value: "inventory_manager", key: "inventory" },
  { value: "accountant", key: "accountant" },
]

export function UsersList({ users: initial, currentUserId, translations: t }: Props) {
  const [users, setUsers] = useState(initial)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    full_name: "", email: "", password: "", phone: "",
    role: "reception" as Profile["role"],
  })

  const filtered = users.filter((u) =>
    !search || u.full_name.toLowerCase().includes(search) || (u.phone || "").includes(search)
  )

  const resetForm = () => {
    setForm({ full_name: "", email: "", password: "", phone: "", role: "reception" })
    setEditingId(null)
    setShowForm(false)
  }

  const handleCreate = async () => {
    if (!form.full_name || !form.email || !form.password) return
    setSaving(true); setStatus(null)
    try {
      const fd = new FormData()
      fd.set("full_name", form.full_name)
      fd.set("email", form.email)
      fd.set("password", form.password)
      fd.set("phone", form.phone)
      fd.set("role", form.role)
      await createStaffUser(fd)
      setStatus({ type: "success", message: t.save_success })
      resetForm()
      const resp = await fetch(window.location.href)
      if (resp.ok) window.location.reload()
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const handleUpdate = async (userId: string) => {
    setSaving(true); setStatus(null)
    try {
      const target = users.find((u) => u.id === userId)
      if (!target) return
      const fd = new FormData()
      fd.set("id", userId)
      fd.set("full_name", target.full_name)
      fd.set("phone", target.phone || "")
      fd.set("role", target.role)
      fd.set("active", target.active ? "true" : "false")
      await updateStaffUser(fd)
      setStatus({ type: "success", message: t.save_success })
      setEditingId(null)
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally { setSaving(false) }
  }

  const toggleActive = async (user: Profile) => {
    setSaving(true); setStatus(null)
    try {
      const newActive = !user.active
      if (!newActive && user.id === currentUserId) {
        const adminCount = users.filter((u) => u.role === "admin" && u.active).length
        if (adminCount <= 1) throw new Error(t.cannot_deactivate_last_admin)
      }
      const fd = new FormData()
      fd.set("id", user.id)
      fd.set("full_name", user.full_name)
      fd.set("phone", user.phone || "")
      fd.set("role", user.role)
      fd.set("active", newActive ? "true" : "false")
      await updateStaffUser(fd)
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, active: newActive } : u))
      setStatus({ type: "success", message: newActive ? t.reactivate_success : t.deactivate_success })
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">{t.full_name}</Label><Input size={1} className="text-sm h-8" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.email}</Label><Input size={1} className="text-sm h-8" dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.password}</Label><Input size={1} className="text-sm h-8" dir="ltr" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.phone}</Label><Input size={1} className="text-sm h-8" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label className="text-xs">{t.role}</Label>
              <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Profile["role"] })}>
                {roleOptions.map((opt) => <option key={opt.value} value={opt.value}>{(t as any)[opt.key]}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2"><Button size="sm" onClick={handleCreate} disabled={saving || !form.full_name || !form.email || !form.password}>{saving ? t.loading : t.save}</Button><Button size="sm" variant="outline" onClick={resetForm}>{t.cancel}</Button></div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)} className="pr-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_users}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0 overflow-x-auto">
          <div className="min-w-[600px] divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.full_name}</div>
              <div className="col-span-3">{t.role}</div>
              <div className="col-span-2">{t.phone}</div>
              <div className="col-span-2 text-center">{t.active}</div>
              <div className="col-span-2 text-center">{t.edit}</div>
            </div>
            {filtered.map((user) => (
              <div key={user.id} className="divide-y divide-garage-border">
                {editingId === user.id ? (
                  <div className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                    <div className="col-span-3"><Input size={1} className="text-sm h-8" value={user.full_name} onChange={(e) => setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, full_name: e.target.value } : u))} /></div>
                    <div className="col-span-3">
                      <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={user.role} onChange={(e) => setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, role: e.target.value as Profile["role"] } : u))}>
                        {roleOptions.map((opt) => <option key={opt.value} value={opt.value}>{(t as any)[opt.key]}</option>)}
                      </select>
                    </div>
                    <div className="col-span-2"><Input size={1} className="text-sm h-8" dir="ltr" value={user.phone || ""} onChange={(e) => setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, phone: e.target.value } : u))} /></div>
                    <div className="col-span-2 text-center">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${user.active ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-500"}`}>
                        {user.active ? t.active_label : t.inactive_label}
                      </span>
                    </div>
                    <div className="col-span-2 text-center flex gap-1 justify-center">
                      <Button size="sm" onClick={() => handleUpdate(user.id)} disabled={saving}>{saving ? t.loading : t.save}</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>{t.cancel}</Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-12 gap-2 px-4 py-3 text-sm items-center">
                    <div className="col-span-3 font-medium text-garage-text">{user.full_name}{user.id === currentUserId ? <span className="text-garage-muted text-xs mr-1">({t.edit})</span> : null}</div>
                    <div className="col-span-3 text-garage-muted">{(t as any)[user.role === "inventory_manager" ? "inventory" : user.role] || user.role}</div>
                    <div className="col-span-2 text-garage-muted text-xs" dir="ltr">{user.phone || "—"}</div>
                    <div className="col-span-2 text-center">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${user.active ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-500"}`}>
                        {user.active ? t.active_label : t.inactive_label}
                      </span>
                    </div>
                    <div className="col-span-2 text-center flex gap-1 justify-center">
                      <Button variant="ghost" size="sm" onClick={() => setEditingId(user.id)}>{t.edit}</Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleActive(user)} disabled={saving}>{user.active ? t.deactivate : t.reactivate}</Button>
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
