"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, Pencil, X, CheckCircle, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { InspectionTemplate, InspectionTemplateItem } from "@/lib/supabase/types"

type ViewMode = "list" | "create" | "edit"

interface TemplateRow extends InspectionTemplate {
  inspection_template_items: InspectionTemplateItem[]
}

interface Props {
  templates: TemplateRow[]
  lang: string
  translations: Record<string, string>
}

export function InspectionTemplatesList({ templates: initial, translations: t }: Props) {
  const router = useRouter()
  const [mode, setMode] = useState<ViewMode>("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)

  const [nameAr, setNameAr] = useState("")
  const [nameEn, setNameEn] = useState("")
  const [descAr, setDescAr] = useState("")
  const [descEn, setDescEn] = useState("")
  const [items, setItems] = useState<Array<{ section_ar: string; section_en: string; item_name_ar: string; item_name_en: string }>>([])
  const [saving, setSaving] = useState(false)

  const resetForm = () => {
    setNameAr(""); setNameEn(""); setDescAr(""); setDescEn(""); setItems([])
  }

  const startCreate = () => { resetForm(); setMode("create"); setEditingId(null); setStatus(null) }

  const startEdit = (tmpl: TemplateRow) => {
    setNameAr(tmpl.name_ar); setNameEn(tmpl.name_en); setDescAr(tmpl.description_ar || ""); setDescEn(tmpl.description_en || "")
    setItems(tmpl.inspection_template_items.map((i) => ({ section_ar: i.section_ar, section_en: i.section_en, item_name_ar: i.item_name_ar, item_name_en: i.item_name_en })))
    setEditingId(tmpl.id); setMode("edit"); setStatus(null)
  }

  const cancelForm = () => { setMode("list"); setEditingId(null); setStatus(null) }

  const addItem = () => {
    setItems((prev) => [...prev, { section_ar: "", section_en: "", item_name_ar: "", item_name_en: "" }])
  }

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  const updateItem = (idx: number, field: string, value: string) => {
    setItems((prev) => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item))
  }

  const handleSave = async () => {
    if (!nameAr.trim() || !nameEn.trim()) return
    setSaving(true); setStatus(null)
    const supabase = createClient()

    try {
      const validItems = items.filter((i) => i.section_ar.trim() && i.item_name_ar.trim())

      if (mode === "create") {
        const { data: tmpl, error: tmplErr } = await supabase.from("inspection_templates").insert({
          name_ar: nameAr.trim(), name_en: nameEn.trim(),
          description_ar: descAr.trim() || null, description_en: descEn.trim() || null,
        }).select("id").single()
        if (tmplErr) throw new Error(tmplErr.message)

        if (validItems.length > 0) {
          const { error: itemsErr } = await supabase.from("inspection_template_items").insert(
            validItems.map((item, idx) => ({
              template_id: tmpl.id,
              section_ar: item.section_ar.trim(),
              section_en: item.section_en.trim(),
              item_name_ar: item.item_name_ar.trim(),
              item_name_en: item.item_name_en.trim(),
              sort_order: idx,
            }))
          )
          if (itemsErr) throw new Error(itemsErr.message)
        }
      } else if (editingId) {
        const { error: tmplErr } = await supabase.from("inspection_templates").update({
          name_ar: nameAr.trim(), name_en: nameEn.trim(),
          description_ar: descAr.trim() || null, description_en: descEn.trim() || null,
        }).eq("id", editingId)
        if (tmplErr) throw new Error(tmplErr.message)

        const { error: delErr } = await supabase.from("inspection_template_items").delete().eq("template_id", editingId)
        if (delErr) throw new Error(delErr.message)

        if (validItems.length > 0) {
          const { error: itemsErr } = await supabase.from("inspection_template_items").insert(
            validItems.map((item, idx) => ({
              template_id: editingId,
              section_ar: item.section_ar.trim(),
              section_en: item.section_en.trim(),
              item_name_ar: item.item_name_ar.trim(),
              item_name_en: item.item_name_en.trim(),
              sort_order: idx,
            }))
          )
          if (itemsErr) throw new Error(itemsErr.message)
        }
      }

      setStatus({ type: "success", message: t.save_success })
      router.refresh()
      setMode("list"); setEditingId(null)
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally {
      setSaving(false)
    }
  }

  if (mode === "create" || mode === "edit") {
    return (
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold text-garage-text">{mode === "create" ? t.add_new : t.edit}</h1></div>
        {status && (
          <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
            {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {status.message}
          </div>
        )}
        <div className="space-y-4 max-w-2xl">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name_ar">{t.name_ar}</Label>
              <Input id="name_ar" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name_en">{t.name_en}</Label>
              <Input id="name_en" dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="desc_ar">{t.description_ar}</Label>
              <Input id="desc_ar" value={descAr} onChange={(e) => setDescAr(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc_en">{t.description_en}</Label>
              <Input id="desc_en" dir="ltr" value={descEn} onChange={(e) => setDescEn(e.target.value)} />
            </div>
          </div>

          <div className="border-t border-garage-border pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-garage-text">{t.items}</h3>
              <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-3 w-3 ml-1" />{t.add_item}</Button>
            </div>
            {items.length === 0 ? (
              <div className="text-sm text-garage-muted text-center py-4">{t.no_items}</div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <Card key={idx}>
                    <CardContent className="p-3 space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-garage-muted">{t.sort_order}: {idx + 1}</span>
                        <Button size="sm" variant="ghost" onClick={() => removeItem(idx)}><X className="h-3 w-3" /></Button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">{t.section_ar}</Label>
                          <Input size={1} className="text-sm h-8" value={item.section_ar} onChange={(e) => updateItem(idx, "section_ar", e.target.value)} />
                        </div>
                        <div>
                          <Label className="text-xs">{t.section_en}</Label>
                          <Input size={1} className="text-sm h-8" dir="ltr" value={item.section_en} onChange={(e) => updateItem(idx, "section_en", e.target.value)} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">{t.item_name_ar}</Label>
                          <Input size={1} className="text-sm h-8" value={item.item_name_ar} onChange={(e) => updateItem(idx, "item_name_ar", e.target.value)} />
                        </div>
                        <div>
                          <Label className="text-xs">{t.item_name_en}</Label>
                          <Input size={1} className="text-sm h-8" dir="ltr" value={item.item_name_en} onChange={(e) => updateItem(idx, "item_name_en", e.target.value)} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving || !nameAr.trim() || !nameEn.trim()}>
              {saving ? t.loading : t.save}
            </Button>
            <Button variant="outline" onClick={cancelForm}>{t.cancel}</Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
        <Button onClick={startCreate}><Plus className="h-4 w-4 ml-2" />{t.add_new}</Button>
      </div>
      <p className="text-sm text-garage-muted">{t.description_helper}</p>
      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {status.message}
        </div>
      )}
      {initial.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_templates}</div></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {initial.map((tmpl) => (
            <Card key={tmpl.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-garage-text">{tmpl.name_ar}</div>
                    <div className="text-sm text-garage-muted">{tmpl.name_en}</div>
                    {(tmpl.description_ar || tmpl.description_en) && (
                      <div className="text-xs text-garage-muted mt-1">{tmpl.description_ar || tmpl.description_en}</div>
                    )}
                    <div className="text-xs text-garage-muted mt-1">
                      {tmpl.inspection_template_items?.length || 0} {t.items}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => startEdit(tmpl)}><Pencil className="h-3.5 w-3.5" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
