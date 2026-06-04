"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"
import { AlertCircle, CheckCircle2 } from "lucide-react"

const settingsSchema = z.object({
  center_name: z.string().min(1, "Center name is required"),
  phone: z.string().optional().default(""),
  whatsapp: z.string().optional().default(""),
  address: z.string().optional().default(""),
  tax_number: z.string().optional().default(""),
  currency: z.string().optional().default("EGP"),
  default_language: z.string().optional().default("ar"),
  invoice_notes: z.string().optional().default(""),
})

type SettingsFormValues = z.input<typeof settingsSchema>

interface SettingsFormProps {
  settings: Record<string, unknown> | null
  lang: string
}

export function SettingsForm({ settings, lang }: SettingsFormProps) {
  const t = useTranslations("settings")
  const router = useRouter()
  const [status, setStatus] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      center_name: (settings?.center_name as string) || "",
      phone: (settings?.phone as string) || "",
      whatsapp: (settings?.whatsapp as string) || "",
      address: (settings?.address as string) || "",
      tax_number: (settings?.tax_number as string) || "",
      currency: (settings?.currency as string) || "EGP",
      default_language: (settings?.default_language as string) || "ar",
      invoice_notes: (settings?.invoice_notes as string) || "",
    },
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form

  const onSubmit = async (data: SettingsFormValues) => {
    setStatus(null)
    const supabase = createClient()

    const payload = {
      ...data,
      updated_at: new Date().toISOString(),
    }

    if (settings?.id) {
      const { error } = await supabase
        .from("center_settings")
        .update(payload)
        .eq("id", settings.id as string)

      if (error) {
        setStatus({ type: "error", message: t("save_error") })
        return
      }
    } else {
      const { error } = await supabase.from("center_settings").insert(payload)

      if (error) {
        setStatus({ type: "error", message: t("save_error") })
        return
      }
    }

    setStatus({ type: "success", message: t("save_success") })
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {status && (
        <div
          className={`flex items-center gap-2 rounded-md border p-3 text-sm ${
            status.type === "success"
              ? "border-garage-success/20 bg-garage-success/5 text-garage-success"
              : "border-garage-danger/20 bg-garage-danger/5 text-garage-danger"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          {status.message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="center_name">{t("center_name")}</Label>
          <Input id="center_name" {...register("center_name")} />
          {errors.center_name && (
            <p className="text-xs text-garage-danger">{errors.center_name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">{t("phone")}</Label>
          <Input id="phone" dir="ltr" {...register("phone")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="whatsapp">{t("whatsapp")}</Label>
          <Input id="whatsapp" dir="ltr" {...register("whatsapp")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tax_number">{t("tax_number")}</Label>
          <Input id="tax_number" {...register("tax_number")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="currency">{t("currency")}</Label>
          <Select id="currency" {...register("currency")}>
            <option value="EGP">EGP</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="SAR">SAR</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="default_language">{t("default_language")}</Label>
          <Select id="default_language" {...register("default_language")}>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">{t("address")}</Label>
        <Input id="address" {...register("address")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="invoice_notes">{t("invoice_notes")}</Label>
        <Input id="invoice_notes" {...register("invoice_notes")} />
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "..." : t("save")}
      </Button>
    </form>
  )
}
