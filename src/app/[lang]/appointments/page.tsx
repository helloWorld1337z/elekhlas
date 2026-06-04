import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { AppointmentsList } from "./appointments-list"

export default async function AppointmentsPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()

  if (!authUser) redirect(`/${lang}/login`)
  const tc = await getTranslations({ locale: lang, namespace: "common" })

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, active")
    .eq("id", authUser.id)
    .single()

  if (!profile || !profile.active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-xl font-semibold text-garage-text mb-2">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</h1>
          <p className="text-sm text-garage-muted">{tc(!profile ? "account_not_set_up" : "account_deactivated")}</p>
        </div>
      </div>
    )
  }

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*, customers(full_name, phone), vehicles(make, model, plate_number), service_types(name_ar, name_en)")
    .order("appointment_at", { ascending: false })

  const { data: customers } = await supabase
    .from("customers")
    .select("id, full_name")
    .eq("active", true)
    .order("full_name")

  const { data: vehicles } = await supabase
    .from("vehicles")
    .select("id, make, model, plate_number, customer_id")
    .eq("active", true)
    .order("created_at", { ascending: false })

  const { data: serviceTypes } = await supabase
    .from("service_types")
    .select("id, name_ar, name_en")
    .eq("active", true)
    .order("created_at")

  const { data: technicians } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("active", true)
    .in("role", ["admin", "technician"])
    .order("full_name")

  const t = await getTranslations({ locale: lang, namespace: "appointments" })
  const tCustomer = await getTranslations({ locale: lang, namespace: "customers" })
  const tVehicle = await getTranslations({ locale: lang, namespace: "vehicles" })
  const tServiceType = await getTranslations({ locale: lang, namespace: "service_types" })

  return (
    <AppShell user={profile}>
      <AppointmentsList
        appointments={appointments || []}
        customers={customers || []}
        vehicles={vehicles || []}
        serviceTypes={serviceTypes || []}
        technicians={technicians || []}
        lang={lang}
        translations={{
          title: t("title"),
          add_new: t("add_new"),
          edit: t("edit"),
          cancel_confirm: t("cancel_confirm"),
          customer: t("customer"),
          vehicle: t("vehicle"),
          appointment_at: t("appointment_at"),
          expected_duration: t("expected_duration"),
          service_type: t("service_type"),
          status: t("status"),
          notes: t("notes"),
          minutes: t("minutes"),
          select_customer: t("select_customer"),
          select_vehicle: t("select_vehicle"),
          select_service_type: t("select_service_type"),
          no_appointments: t("no_appointments"),
          status_pending: t("status_pending"),
          status_confirmed: t("status_confirmed"),
          status_in_progress: t("status_in_progress"),
          status_completed: t("status_completed"),
          status_cancelled: t("status_cancelled"),
          save_success: t("save_success"),
          save_error: t("save_error"),
          cancel_success: t("cancel_success"),
          cancel_error: t("cancel_error"),
          convert_to_job_card: t("convert_to_job_card"),
          convert_success: t("convert_success"),
          convert_error: t("convert_error"),
          assigned_technician: t("assigned_technician"),
          customer_complaint: t("customer_complaint"),
          priority: t("priority"),
          priority_normal: t("priority_normal"),
          priority_urgent: t("priority_urgent"),
          full_name: tCustomer("full_name"),
          make: tVehicle("make"),
          model: tVehicle("model"),
          plate_number: tVehicle("plate_number"),
          name_ar: tServiceType("name_ar"),
          name_en: tServiceType("name_en"),
          save: tc("save"),
          cancel: tc("cancel"),
          deactivate: tc("deactivate"),
          deactivate_confirm: tc("deactivate"),
          loading: tc("loading"),
          no_data: tc("no_data"),
          close: tc("close"),
        }}
      />
    </AppShell>
  )
}
