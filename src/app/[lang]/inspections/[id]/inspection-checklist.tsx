"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, CheckCircle, AlertCircle, Check, X, Minus, Camera } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { InspectionItem, MediaFile } from "@/lib/supabase/types"

interface InspectionData {
  id: string
  job_card_id: string
  status: string
  job_cards: {
    job_number: string
    customers: { full_name: string }
    vehicles: { make: string; model: string; plate_number: string }
  }
}

interface Props {
  inspection: InspectionData
  items: InspectionItem[]
  mediaFiles: MediaFile[]
  lang: string
  currentUserProfile: { id: string; full_name: string; role: string }
  translations: Record<string, string>
}

const statusOptions = ["pass", "fail", "na"]
const statusIcons: Record<string, React.ReactNode> = {
  pass: <Check className="h-4 w-4" />,
  fail: <X className="h-4 w-4" />,
  na: <Minus className="h-4 w-4" />,
}
const statusColors: Record<string, string> = {
  pass: "bg-green-100 text-green-700 border-green-300",
  fail: "bg-red-100 text-red-700 border-red-300",
  na: "bg-gray-100 text-gray-500 border-gray-200",
  not_checked: "bg-white text-garage-muted border-garage-border",
}

export function InspectionChecklist({ inspection, items: initialItems, mediaFiles: initialMedia, lang, translations: t }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [items, setItems] = useState<InspectionItem[]>(initialItems)
  const [mediaFiles] = useState<MediaFile[]>(initialMedia)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const updateItemStatus = async (itemId: string, newStatus: string) => {
    setStatus(null)
    try {
      const { error } = await supabase.from("inspection_items").update({ status: newStatus }).eq("id", itemId)
      if (error) throw new Error(error.message)
      setItems((prev) => prev.map((item) => item.id === itemId ? { ...item, status: newStatus } : item))
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    }
  }

  const updateItemNote = async (itemId: string, notes: string) => {
    setStatus(null)
    try {
      const { error } = await supabase.from("inspection_items").update({ notes }).eq("id", itemId)
      if (error) throw new Error(error.message)
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    }
  }

  const handleComplete = async () => {
    setSaving(true)
    setStatus(null)
    try {
      const { error } = await supabase.from("inspections").update({ status: "completed" }).eq("id", inspection.id)
      if (error) throw new Error(error.message)
      setStatus({ type: "success", message: t.save_success })
      router.refresh()
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoUpload = async (itemId: string) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/jpeg,image/png,image/webp"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      setUploading(true)
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Not authenticated")

        const path = `inspections/${inspection.id}/${itemId}/${Date.now()}-${file.name}`
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("inspection-photos")
          .upload(path, file)
        if (uploadError) throw new Error(uploadError.message)

        const { data: { publicUrl } } = supabase.storage
          .from("inspection-photos")
          .getPublicUrl(path)

        const { error: mediaError } = await supabase.from("media_files").insert({
          related_type: "inspection_item",
          related_id: itemId,
          file_url: publicUrl,
          file_path: path,
          file_type: file.type,
          uploaded_by: user.id,
        })
        if (mediaError) throw new Error(mediaError.message)

        setStatus({ type: "success", message: t.photo_added })
        router.refresh()
      } catch (e) {
        setStatus({ type: "error", message: e instanceof Error ? e.message : t.photo_error })
      } finally {
        setUploading(false)
      }
    }
    input.click()
  }

  const groupedBySection = items.reduce<Record<string, InspectionItem[]>>((acc, item) => {
    const section = item.section_ar || "General"
    if (!acc[section]) acc[section] = []
    acc[section].push(item)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-garage-muted">
        <Link href={`/${lang}/job-cards/${inspection.job_card_id}`} className="hover:text-garage-text">{t.inspection_for}</Link>
        <ArrowRight className="h-3 w-3" />
        <span className="text-garage-text">{inspection.job_cards.job_number}</span>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
          <p className="text-sm text-garage-muted">
            {inspection.job_cards.customers.full_name} — {inspection.job_cards.vehicles.make} {inspection.job_cards.vehicles.model} ({inspection.job_cards.vehicles.plate_number})
          </p>
        </div>
        {inspection.status === "draft" && (
          <Button onClick={handleComplete} disabled={saving}>
            {saving ? t.loading : t.complete_inspection}
          </Button>
        )}
      </div>

      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {status.message}
        </div>
      )}

      {items.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_data}</div></CardContent></Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedBySection).map(([section, sectionItems]) => (
            <Card key={section}>
              <CardContent className="p-4 space-y-3">
                <h3 className="text-sm font-semibold text-garage-text border-b border-garage-border pb-2">{section}</h3>
                {sectionItems.map((item) => {
                  const itemMedia = mediaFiles.filter((m) => m.related_id === item.id)
                  return (
                    <div key={item.id} className="border border-garage-border rounded-md p-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="text-sm font-medium text-garage-text">
                            {item.item_name_ar} <span className="text-garage-muted">/ {item.item_name_en}</span>
                          </div>
                          {inspection.status === "draft" && (
                            <div className="flex gap-1 mt-1">
                              {statusOptions.map((s) => (
                                <button
                                  key={s}
                                  onClick={() => updateItemStatus(item.id, s)}
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                                    item.status === s ? statusColors[s] : "bg-white text-garage-muted border-garage-border hover:border-garage-accent"
                                  }`}
                                >
                                  {statusIcons[s]}
                                  {(t as any)[`item_status_${s}`] || s}
                                </button>
                              ))}
                            </div>
                          )}
                          {item.status !== "not_checked" && (
                            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[item.status] || ""}`}>
                              {(t as any)[`item_status_${item.status}`] || item.status}
                            </span>
                          )}
                        </div>
                        {inspection.status === "draft" && (
                          <Button variant="ghost" size="sm" onClick={() => handlePhotoUpload(item.id)} disabled={uploading}>
                            <Camera className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                      {itemMedia.length > 0 && (
                        <div className="flex gap-2 mt-2">
                          {itemMedia.map((m) => (
                            <a key={m.id} href={m.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">
                              {t.photo_added}
                            </a>
                          ))}
                        </div>
                      )}
                      {inspection.status === "draft" && (
                        <Input
                          className="mt-2 text-sm"
                          placeholder={t.note_placeholder}
                          defaultValue={item.notes || ""}
                          onBlur={(e) => updateItemNote(item.id, e.target.value)}
                        />
                      )}
                      {item.notes && inspection.status !== "draft" && (
                        <div className="text-xs text-garage-muted mt-1">{item.notes}</div>
                      )}
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
