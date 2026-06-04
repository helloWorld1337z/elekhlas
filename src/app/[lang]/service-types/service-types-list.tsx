"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, Pencil, Ban, CheckCircle, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { ServiceType } from "@/lib/supabase/types"

type ViewMode = "list" | "create" | "edit"

interface Props {
  serviceTypes: ServiceType[]
  lang: string
  translations: Record<string, string>
}

const serviceTypeSchema = z.object({
  name_ar: z.string().min(1),
  name_en: z.string().min(1),
  description_ar: z.string().optional().default(""),
  description_en: z.string().optional().default(""),
})

type FormValues = z.input<typeof serviceTypeSchema>

export function ServiceTypesList({ serviceTypes: initial, translations: t }: Props) {
  const router = useRouter()
  const [mode, setMode] = useState<ViewMode>("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [items, setItems] = useState<ServiceType[]>(initial)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(serviceTypeSchema),
    defaultValues: { name_ar: "", name_en: "", description_ar: "", description_en: "" },
  })

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = form

  const startCreate = () => {
    reset({ name_ar: "", name_en: "", description_ar: "", description_en: "" })
    setMode("create")
    setEditingId(null)
    setStatus(null)
  }

  const startEdit = (item: ServiceType) => {
    reset({
      name_ar: item.name_ar,
      name_en: item.name_en,
      description_ar: item.description_ar || "",
      description_en: item.description_en || "",
    })
    setEditingId(item.id)
    setMode("edit")
    setStatus(null)
  }

  const cancelForm = () => {
    setMode("list")
    setEditingId(null)
    setStatus(null)
  }

  const onSubmit = async (data: FormValues) => {
    setStatus(null)
    const supabase = createClient()

    try {
      const payload = {
        name_ar: data.name_ar,
        name_en: data.name_en,
        description_ar: data.description_ar || null,
        description_en: data.description_en || null,
      }

      if (mode === "create") {
        const { error } = await supabase.from("service_types").insert(payload)
        if (error) throw new Error(error.message)
      } else if (editingId) {
        const { error } = await supabase.from("service_types").update(payload).eq("id", editingId)
        if (error) throw new Error(error.message)
      }
      setStatus({ type: "success", message: t.save_success })
      router.refresh()
      setMode("list")
      setEditingId(null)
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.save_error })
    }
  }

  const handleDeactivate = async (id: string) => {
    setConfirmId(null)
    const supabase = createClient()
    const { error } = await supabase.from("service_types").update({ active: false }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setItems((prev) => prev.map((s) => s.id === id ? { ...s, active: false } : s))
    setStatus({ type: "success", message: t.deactivate_success })
    router.refresh()
  }

  const handleReactivate = async (id: string) => {
    const supabase = createClient()
    const { error } = await supabase.from("service_types").update({ active: true }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setItems((prev) => prev.map((s) => s.id === id ? { ...s, active: true } : s))
    setStatus({ type: "success", message: t.reactivate_success })
    router.refresh()
  }

  if (mode === "create" || mode === "edit") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-garage-text">
            {mode === "create" ? t.add_new : t.edit}
          </h1>
        </div>
        {status && (
          <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${
            status.type === "success"
              ? "border-green-600/20 bg-green-600/5 text-green-700"
              : "border-red-600/20 bg-red-600/5 text-red-700"
          }`}>
            {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {status.message}
          </div>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-lg">
          <div className="space-y-2">
            <Label htmlFor="name_ar">{t.name_ar}</Label>
            <Input id="name_ar" {...register("name_ar")} />
            {errors.name_ar && <p className="text-xs text-red-600">{errors.name_ar.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name_en">{t.name_en}</Label>
            <Input id="name_en" dir="ltr" {...register("name_en")} />
            {errors.name_en && <p className="text-xs text-red-600">{errors.name_en.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="description_ar">{t.description_ar}</Label>
            <Input id="description_ar" {...register("description_ar")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description_en">{t.description_en}</Label>
            <Input id="description_en" dir="ltr" {...register("description_en")} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t.loading : t.save}
            </Button>
            <Button type="button" variant="outline" onClick={cancelForm}>
              {t.cancel}
            </Button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
        <Button onClick={startCreate}>
          <Plus className="h-4 w-4 ml-2" />
          {t.add_new}
        </Button>
      </div>

      {status && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${
          status.type === "success"
            ? "border-green-600/20 bg-green-600/5 text-green-700"
            : "border-red-600/20 bg-red-600/5 text-red-700"
        }`}>
          {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {status.message}
        </div>
      )}

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-sm text-garage-muted">{t.no_service_types}</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className={item.active ? "" : "opacity-60"}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-garage-text">{item.name_ar}</div>
                    <div className="text-sm text-garage-muted">{item.name_en}</div>
                    {(item.description_ar || item.description_en) && (
                      <div className="text-xs text-garage-muted mt-1">
                        {item.description_ar || item.description_en}
                      </div>
                    )}
                    <div className="flex gap-2 mt-2">
                      {!item.active && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-red-600 border-red-200 bg-red-50">
                          {t.deactivate}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {item.active ? (
                      confirmId === item.id ? (
                        <div className="flex gap-1">
                          <Button size="sm" variant="destructive" onClick={() => handleDeactivate(item.id)}>
                            {t.deactivate}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmId(null)}>
                            {t.cancel}
                          </Button>
                        </div>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setConfirmId(item.id)}>
                          <Ban className="h-3.5 w-3.5" />
                        </Button>
                      )
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => handleReactivate(item.id)}>
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
