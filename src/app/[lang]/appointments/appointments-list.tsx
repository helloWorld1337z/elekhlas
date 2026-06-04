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
import { Plus, Pencil, XCircle, FileText, CheckCircle, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type ViewMode = "list" | "create" | "edit" | "convert"

interface AppointmentRow {
  id: string
  customer_id: string
  vehicle_id: string
  appointment_at: string
  expected_duration_minutes: number | null
  service_type_id: string | null
  status: string
  assigned_advisor_id: string | null
  assigned_technician_id: string | null
  notes: string | null
  customers: { full_name: string; phone: string } | null
  vehicles: { make: string; model: string; plate_number: string } | null
  service_types: { name_ar: string; name_en: string } | null
}

interface CustomerOption { id: string; full_name: string }
interface VehicleOption { id: string; make: string; model: string; plate_number: string; customer_id: string }
interface ServiceTypeOption { id: string; name_ar: string; name_en: string }
interface TechnicianOption { id: string; full_name: string }

interface Props {
  appointments: AppointmentRow[]
  customers: CustomerOption[]
  vehicles: VehicleOption[]
  serviceTypes: ServiceTypeOption[]
  technicians: TechnicianOption[]
  lang: string
  translations: Record<string, string>
}

const appointmentSchema = z.object({
  customer_id: z.string().min(1),
  vehicle_id: z.string().min(1),
  appointment_at: z.string().min(1),
  expected_duration_minutes: z.string().optional().default(""),
  service_type_id: z.string().optional().default(""),
  notes: z.string().optional().default(""),
})

type AppointmentFormValues = z.input<typeof appointmentSchema>

const convertSchema = z.object({
  customer_complaint: z.string().optional().default(""),
  assigned_technician_id: z.string().optional().default(""),
  priority: z.string().optional().default("normal"),
  odometer: z.string().optional().default(""),
  fuel_level: z.string().optional().default(""),
})

type ConvertFormValues = z.input<typeof convertSchema>

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  in_progress: "bg-purple-50 text-purple-700 border-purple-200",
  completed: "bg-green-50 text-green-700 border-green-200",
  cancelled: "bg-gray-50 text-gray-500 border-gray-200",
  converted_to_job_card: "bg-teal-50 text-teal-700 border-teal-200",
}

export function AppointmentsList({ appointments: initial, customers, vehicles: allVehicles, serviceTypes, technicians, translations: t }: Props) {
  const router = useRouter()
  const [mode, setMode] = useState<ViewMode>("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [convertId, setConvertId] = useState<string | null>(null)
  const [items, setItems] = useState<AppointmentRow[]>(initial)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null)

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { customer_id: "", vehicle_id: "", appointment_at: "", expected_duration_minutes: "", service_type_id: "", notes: "" },
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = form

  const convertForm = useForm<ConvertFormValues>({
    resolver: zodResolver(convertSchema),
    defaultValues: { customer_complaint: "", assigned_technician_id: "", priority: "normal", odometer: "", fuel_level: "" },
  })

  const {
    register: registerConvert,
    handleSubmit: handleSubmitConvert,
    formState: { isSubmitting: isConverting },
    reset: resetConvert,
  } = convertForm

  const selectedCustomerId = watch("customer_id")
  const filteredVehicles = allVehicles.filter((v) => v.customer_id === selectedCustomerId)

  const statusLabel = (s: string) => {
    const map: Record<string, string> = {
      pending: t.status_pending,
      confirmed: t.status_confirmed,
      in_progress: t.status_in_progress,
      completed: t.status_completed,
      cancelled: t.status_cancelled,
      converted_to_job_card: t.status_converted || "Converted",
    }
    return map[s] || s
  }

  const formatDateTime = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }) + " " +
      d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
  }

  const startCreate = () => {
    reset({ customer_id: "", vehicle_id: "", appointment_at: "", expected_duration_minutes: "", service_type_id: "", notes: "" })
    setMode("create")
    setEditingId(null)
    setStatus(null)
  }

  const startEdit = (item: AppointmentRow) => {
    const dt = item.appointment_at ? item.appointment_at.slice(0, 16) : ""
    reset({
      customer_id: item.customer_id,
      vehicle_id: item.vehicle_id,
      appointment_at: dt,
      expected_duration_minutes: item.expected_duration_minutes?.toString() || "",
      service_type_id: item.service_type_id || "",
      notes: item.notes || "",
    })
    setEditingId(item.id)
    setMode("edit")
    setStatus(null)
  }

  const startConvert = (item: AppointmentRow) => {
    setConvertId(item.id)
    setMode("convert")
    setStatus(null)
    resetConvert({ customer_complaint: "", assigned_technician_id: "", priority: "normal", odometer: "", fuel_level: "" })
  }

  const cancelForm = () => {
    setMode("list")
    setEditingId(null)
    setConvertId(null)
    setStatus(null)
  }

  const onSubmit = async (data: AppointmentFormValues) => {
    setStatus(null)
    const supabase = createClient()

    try {
      const payload: Record<string, unknown> = {
        customer_id: data.customer_id,
        vehicle_id: data.vehicle_id,
        appointment_at: data.appointment_at,
        expected_duration_minutes: data.expected_duration_minutes ? parseInt(data.expected_duration_minutes) : null,
        service_type_id: data.service_type_id || null,
        notes: data.notes || null,
      }

      if (mode === "create") {
        const { error } = await supabase.from("appointments").insert({ ...payload, status: "pending" })
        if (error) throw new Error(error.message)
      } else if (editingId) {
        const { error } = await supabase.from("appointments").update(payload).eq("id", editingId)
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

  const handleCancel = async (id: string) => {
    setConfirmCancelId(null)
    setStatus(null)
    const supabase = createClient()
    const { error } = await supabase.from("appointments").update({ status: "cancelled" }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setItems((prev) => prev.map((a) => a.id === id ? { ...a, status: "cancelled" } : a))
    setStatus({ type: "success", message: t.cancel_success })
    router.refresh()
  }

  const onConvert = async (data: ConvertFormValues) => {
    if (!convertId) return
    setStatus(null)
    const supabase = createClient()

    const appointment = items.find((a) => a.id === convertId)
    if (!appointment) { setStatus({ type: "error", message: t.convert_error }); return }

    try {
      const jobNumber = `JOB-${Date.now().toString(36).toUpperCase()}`

      const { error: jobError } = await supabase.from("job_cards").insert({
        job_number: jobNumber,
        customer_id: appointment.customer_id,
        vehicle_id: appointment.vehicle_id,
        appointment_id: appointment.id,
        customer_complaint: data.customer_complaint || null,
        technician_id: data.assigned_technician_id || null,
        priority: data.priority,
        odometer: data.odometer ? parseInt(data.odometer) : null,
        fuel_level: data.fuel_level || null,
        status: "new",
      })
      if (jobError) throw new Error(jobError.message)

      const { error: updateError } = await supabase
        .from("appointments")
        .update({ status: "completed" })
        .eq("id", convertId)
      if (updateError) throw new Error(updateError.message)

      setStatus({ type: "success", message: t.convert_success })
      router.refresh()
      setMode("list")
      setConvertId(null)
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.convert_error })
    }
  }

  if (mode === "convert" && convertId) {
    const appointment = items.find((a) => a.id === convertId)
    if (!appointment) return null

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-garage-text">{t.convert_to_job_card}</h1>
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
        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="text-sm text-garage-muted">
              {appointment.customers?.full_name} - {appointment.vehicles?.make} {appointment.vehicles?.model} ({appointment.vehicles?.plate_number})
            </div>
            <div className="text-sm text-garage-muted">{formatDateTime(appointment.appointment_at)}</div>
          </CardContent>
        </Card>
        <form onSubmit={handleSubmitConvert(onConvert)} className="space-y-4 max-w-lg">
          <div className="space-y-2">
            <Label htmlFor="customer_complaint">{t.customer_complaint}</Label>
            <Input id="customer_complaint" {...registerConvert("customer_complaint")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="assigned_technician_id">{t.assigned_technician}</Label>
            <Select id="assigned_technician_id" {...registerConvert("assigned_technician_id")}>
              <option value="">--</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>{tech.full_name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">{t.priority}</Label>
              <Select id="priority" {...registerConvert("priority")}>
                <option value="normal">{t.priority_normal}</option>
                <option value="urgent">{t.priority_urgent}</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="odometer">{t.customer}</Label>
              <Input id="odometer" type="number" dir="ltr" {...registerConvert("odometer")} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fuel_level">Fuel Level</Label>
            <Input id="fuel_level" {...registerConvert("fuel_level")} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={isConverting}>
              {isConverting ? t.loading : t.convert_to_job_card}
            </Button>
            <Button type="button" variant="outline" onClick={cancelForm}>
              {t.cancel}
            </Button>
          </div>
        </form>
      </div>
    )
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
          <div className="space-y-2">
            <Label htmlFor="vehicle_id">{t.vehicle}</Label>
            <Select id="vehicle_id" {...register("vehicle_id")}>
              <option value="">{t.select_vehicle}</option>
              {(mode === "edit" ? allVehicles : filteredVehicles).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} ({v.plate_number})
                </option>
              ))}
            </Select>
            {errors.vehicle_id && <p className="text-xs text-red-600">{errors.vehicle_id.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="appointment_at">{t.appointment_at}</Label>
            <Input id="appointment_at" type="datetime-local" dir="ltr" {...register("appointment_at")} />
            {errors.appointment_at && <p className="text-xs text-red-600">{errors.appointment_at.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expected_duration_minutes">{t.expected_duration}</Label>
              <Input id="expected_duration_minutes" type="number" dir="ltr" {...register("expected_duration_minutes")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="service_type_id">{t.service_type}</Label>
              <Select id="service_type_id" {...register("service_type_id")}>
                <option value="">{t.select_service_type}</option>
                {serviceTypes.map((st) => (
                  <option key={st.id} value={st.id}>{st.name_ar} / {st.name_en}</option>
                ))}
              </Select>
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

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-sm text-garage-muted">{t.no_appointments}</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-garage-text">
                      {item.customers?.full_name || "—"}
                    </div>
                    <div className="text-sm text-garage-muted">
                      {item.vehicles ? `${item.vehicles.make} ${item.vehicles.model} (${item.vehicles.plate_number})` : "—"}
                    </div>
                    <div className="text-sm text-garage-muted">{formatDateTime(item.appointment_at)}</div>
                    <div className="flex gap-2 mt-2">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[item.status] || "border-garage-border text-garage-muted"}`}>
                        {statusLabel(item.status)}
                      </span>
                      {item.service_types && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-garage-muted border-garage-border">
                          {item.service_types.name_ar}
                        </span>
                      )}
                      {item.expected_duration_minutes && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-garage-muted border-garage-border">
                          {item.expected_duration_minutes} {t.minutes}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {item.status !== "cancelled" && item.status !== "completed" && item.status !== "converted_to_job_card" && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => startEdit(item)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {item.status === "pending" && (
                          <Button variant="ghost" size="sm" onClick={() => startConvert(item)}>
                            <FileText className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {confirmCancelId === item.id ? (
                          <div className="flex gap-1">
                            <Button size="sm" variant="destructive" onClick={() => handleCancel(item.id)}>
                              {t.deactivate}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setConfirmCancelId(null)}>
                              {t.cancel}
                            </Button>
                          </div>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => setConfirmCancelId(item.id)}>
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </>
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
