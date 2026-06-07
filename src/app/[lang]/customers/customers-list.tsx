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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Pencil, Ban, CheckCircle, AlertCircle, Search } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Customer } from "@/lib/supabase/types"

type ViewMode = "list" | "create" | "edit"

interface Props {
  customers: Customer[]
  lang: string
  userRole: string
  translations: Record<string, string>
}

const customerSchema = z.object({
  full_name: z.string().min(1),
  phone: z.string().min(1),
  whatsapp: z.string().optional().default(""),
  email: z.string().optional().default(""),
  address: z.string().optional().default(""),
  customer_type: z.string().optional().default("individual"),
  notes: z.string().optional().default(""),
})

type FormValues = z.input<typeof customerSchema>

export function CustomersList({ customers: initialCustomers, lang, userRole, translations: t }: Props) {
  const router = useRouter()
  const [mode, setMode] = useState<ViewMode>("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers)
  const [searchQuery, setSearchQuery] = useState("")
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: { full_name: "", phone: "", whatsapp: "", email: "", address: "", customer_type: "individual", notes: "" },
  })

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = form

  const filteredCustomers = customers.filter((c) =>
    c.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.includes(searchQuery)
  )

  const startCreate = () => {
    reset({ full_name: "", phone: "", whatsapp: "", email: "", address: "", customer_type: "individual", notes: "" })
    setMode("create")
    setEditingId(null)
    setStatus(null)
  }

  const startEdit = (customer: Customer) => {
    reset({
      full_name: customer.full_name,
      phone: customer.phone,
      whatsapp: customer.whatsapp || "",
      email: customer.email || "",
      address: customer.address || "",
      customer_type: customer.customer_type,
      notes: customer.notes || "",
    })
    setEditingId(customer.id)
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
    const formData = new FormData()
    Object.entries(data).forEach(([key, value]) => formData.append(key, value || ""))

    try {
      if (mode === "create") {
        const { error } = await supabase.from("customers").insert({
          full_name: data.full_name,
          phone: data.phone,
          whatsapp: data.whatsapp || null,
          email: data.email || null,
          address: data.address || null,
          customer_type: data.customer_type,
          notes: data.notes || null,
        })
        if (error) throw new Error(error.message)
      } else if (editingId) {
        const { error } = await supabase
          .from("customers")
          .update({
            full_name: data.full_name,
            phone: data.phone,
            whatsapp: data.whatsapp || null,
            email: data.email || null,
            address: data.address || null,
            customer_type: data.customer_type,
            notes: data.notes || null,
          })
          .eq("id", editingId)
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
    setStatus(null)
    const supabase = createClient()
    const { error } = await supabase.from("customers").update({ active: false }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setCustomers((prev) => prev.map((c) => c.id === id ? { ...c, active: false } : c))
    setStatus({ type: "success", message: t.deactivate_success })
    router.refresh()
  }

  const handleReactivate = async (id: string) => {
    setStatus(null)
    const supabase = createClient()
    const { error } = await supabase.from("customers").update({ active: true }).eq("id", id)
    if (error) { setStatus({ type: "error", message: error.message }); return }
    setCustomers((prev) => prev.map((c) => c.id === id ? { ...c, active: true } : c))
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
            <Label htmlFor="full_name">{t.full_name}</Label>
            <Input id="full_name" {...register("full_name")} />
            {errors.full_name && <p className="text-xs text-red-600">{errors.full_name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{t.phone}</Label>
            <Input id="phone" dir="ltr" {...register("phone")} />
            {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="whatsapp">{t.whatsapp}</Label>
            <Input id="whatsapp" dir="ltr" {...register("whatsapp")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{t.email}</Label>
            <Input id="email" type="email" dir="ltr" {...register("email")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">{t.address}</Label>
            <Input id="address" {...register("address")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="customer_type">{t.customer_type}</Label>
            <Select id="customer_type" {...register("customer_type")}>
              <option value="individual">{t.individual}</option>
              <option value="company">{t.company}</option>
            </Select>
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
          placeholder={`${t.full_name} / ${t.phone}`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pr-9"
        />
      </div>

      {filteredCustomers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-sm text-garage-muted">{t.no_customers}</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredCustomers.map((customer) => (
            <Card key={customer.id} className={customer.active ? "" : "opacity-60"}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-garage-text">{customer.full_name}</div>
                    <div className="text-sm text-garage-muted dir-ltr">{customer.phone}</div>
                    {customer.email && <div className="text-sm text-garage-muted">{customer.email}</div>}
                    <div className="flex gap-2 mt-2">
                      <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-garage-muted border-garage-border">
                        {customer.customer_type === "company" ? t.company : t.individual}
                      </span>
                      {!customer.active && (
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-red-600 border-red-200 bg-red-50">
                          {t.deactivate}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(customer)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {(userRole === "admin" || userRole === "reception") && (
                      customer.active ? (
                        confirmId === customer.id ? (
                          <div className="flex gap-1">
                            <Button size="sm" variant="destructive" onClick={() => handleDeactivate(customer.id)}>
                              {t.deactivate}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setConfirmId(null)}>
                              {t.cancel}
                            </Button>
                          </div>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => setConfirmId(customer.id)}>
                            <Ban className="h-3.5 w-3.5" />
                          </Button>
                        )
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => handleReactivate(customer.id)}>
                          <CheckCircle className="h-3.5 w-3.5" />
                        </Button>
                      )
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
