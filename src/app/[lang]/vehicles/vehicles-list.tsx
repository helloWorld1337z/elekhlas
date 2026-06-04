"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, Pencil, Ban, CheckCircle, AlertCircle, Search } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type ViewMode = "list" | "create" | "edit"

interface VehicleRow {
  id: string
  customer_id: string
  make: string
  model: string
  year: number | null
  plate_number: string
  vin: string | null
  engine_number: string | null
  color: string | null
  odometer: number | null
  fuel_level: string | null
  notes: string | null
  active: boolean
  customers: { full_name: string } | null
}

interface CustomerOption {
  id: string
  full_name: string
}

interface Props {
  vehicles: VehicleRow[]
  customers: CustomerOption[]
  lang: string
  translations: Record<string, string>
}

const vehicleSchema = z.object({
  customer_id: z.string().min(1),
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.string().optional().default(""),
  plate_number: z.string().min(1),
  vin: z.string().optional().default(""),
  engine_number: z.string().optional().default(""),
  color: z.string().optional().default(""),
  odometer: z.string().optional().default(""),
  fuel_level: z.string().optional().default(""),
  notes: z.string().optional().default(""),
})

type FormValues = z.input<typeof vehicleSchema>

export function VehiclesList({ vehicles: initialVehicles, customers, translations: t }: Props) {
  const router = useRouter()
  const [mode, setMode] = useState<ViewMode>("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [vehicles, setVehicles] = useState<VehicleRow[]>(initialVehicles)
  const [searchQuery, setSearchQuery] = useState("")
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: { customer_id: "", make: "", model: "", year: "", plate_number: "", vin: "", engine_number: "", color: "", odometer: "", fuel_level: "", notes: "" },
  })

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = form

  const filteredVehicles = vehicles.filter((v) =>
    v.plate_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (v.customers?.full_name || "").toLowerCase().includes(searchQuery.toLowerCase())
  )

  const startCreate = () => {
    reset({ customer_id: "", make: "", model: "", year: "", plate_number: "", vin: "", engine_number: "", color: "", odometer: "", fuel_level: "", notes: "" })
    setMode("create")
    setEditingId(null)
    setStatus(null)
  }

  const startEdit = (vehicle: VehicleRow) => {
    reset({
      customer_id: vehicle.customer_id,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year?.toString() || "",
      plate_number: vehicle.plate_number,
      vin: vehicle.vin || "",
      engine_number: vehicle.engine_number || "",
      color: vehicle.color || "",
      odometer: vehicle.odometer?.toString() || "",
      fuel_level: vehicle.fuel_level || "",
      notes: vehicle.notes || "",
    })
    setEditingId(vehicle.id)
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
        customer_id: data.customer_id,
        make: data.make,
        model: data.model,
        year: data.year ? parseInt(data.year) : null,
        plate_number: data.plate_number,
        vin: data.vin || null,
        engine_number: data.engine_number || null,
        color: data.color || null,
        odometer: data.odometer ? parseInt(data.odometer) : null,
        fuel_level: data.fuel_level || null,
        notes: data.notes || null,
      }

      if (mode === "create") {
        const { error } = await supabase.from("vehicles").insert(payload)
        if (error) throw new Error(error.message)
      } else if (editingId) {
        const { error } = await supabase.from("vehicles").update(payload).eq("id", editingId)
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
    const { error } = await supabase.from("vehicles").update({ active: false }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setVehicles((prev) => prev.map((v) => v.id === id ? { ...v, active: false } : v))
    setStatus({ type: "success", message: t.deactivate_success })
    router.refresh()
  }

  const handleReactivate = async (id: string) => {
    const supabase = createClient()
    const { error } = await supabase.from("vehicles").update({ active: true }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setVehicles((prev) => prev.map((v) => v.id === id ? { ...v, active: true } : v))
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
            <Label htmlFor="customer_id">{t.customer}</Label>
            <Select id="customer_id" {...register("customer_id")}>
              <option value="">{t.select_customer}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name}</option>
              ))}
            </Select>
            {errors.customer_id && <p className="text-xs text-red-600">{errors.customer_id.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="make">{t.make}</Label>
              <Input id="make" {...register("make")} />
              {errors.make && <p className="text-xs text-red-600">{errors.make.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">{t.model}</Label>
              <Input id="model" {...register("model")} />
              {errors.model && <p className="text-xs text-red-600">{errors.model.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="year">{t.year}</Label>
              <Input id="year" type="number" dir="ltr" {...register("year")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plate_number">{t.plate_number}</Label>
              <Input id="plate_number" dir="ltr" {...register("plate_number")} />
              {errors.plate_number && <p className="text-xs text-red-600">{errors.plate_number.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="vin">{t.vin}</Label>
            <Input id="vin" dir="ltr" {...register("vin")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="engine_number">{t.engine_number}</Label>
              <Input id="engine_number" dir="ltr" {...register("engine_number")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">{t.color}</Label>
              <Input id="color" {...register("color")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="odometer">{t.odometer}</Label>
              <Input id="odometer" type="number" dir="ltr" {...register("odometer")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fuel_level">{t.fuel_level}</Label>
              <Input id="fuel_level" {...register("fuel_level")} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">{t.notes}</Label>
            <Input id="notes" {...register("notes")} />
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

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input
          placeholder={`${t.make} / ${t.model} / ${t.plate_number}`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pr-9"
        />
      </div>

      {filteredVehicles.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-sm text-garage-muted">{t.no_vehicles}</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredVehicles.map((vehicle) => (
            <Card key={vehicle.id} className={vehicle.active ? "" : "opacity-60"}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-garage-text">
                      {vehicle.make} {vehicle.model} <span className="text-garage-muted">({vehicle.plate_number})</span>
                    </div>
                    <div className="text-sm text-garage-muted">
                      {vehicle.customers?.full_name || t.customer}
                    </div>
                    {vehicle.vin && <div className="text-sm text-garage-muted">VIN: {vehicle.vin}</div>}
                    <div className="flex gap-2 mt-2">
                      {vehicle.year && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-garage-muted border-garage-border">
                          {vehicle.year}
                        </span>
                      )}
                      {vehicle.color && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-garage-muted border-garage-border">
                          {vehicle.color}
                        </span>
                      )}
                      {!vehicle.active && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-red-600 border-red-200 bg-red-50">
                          {t.deactivate}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(vehicle)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {vehicle.active ? (
                      confirmId === vehicle.id ? (
                        <div className="flex gap-1">
                          <Button size="sm" variant="destructive" onClick={() => handleDeactivate(vehicle.id)}>
                            {t.deactivate}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmId(null)}>
                            {t.cancel}
                          </Button>
                        </div>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setConfirmId(vehicle.id)}>
                          <Ban className="h-3.5 w-3.5" />
                        </Button>
                      )
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => handleReactivate(vehicle.id)}>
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
