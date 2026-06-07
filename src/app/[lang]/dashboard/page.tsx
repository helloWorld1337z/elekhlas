import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTranslations } from "next-intl/server"
import { AppShell } from "@/components/layout/app-shell"
import { Card, CardContent } from "@/components/ui/card"
import { Users, Car, CalendarDays, Wrench, PackageOpen, Receipt } from "lucide-react"

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()

  if (!authUser) {
    redirect(`/${lang}/login`)
  }
  const tc = await getTranslations({ locale: lang, namespace: "common" })

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, active")
    .eq("id", authUser.id)
    .single()

  if (profileError || !profile || !profile.active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-garage-bg p-4">
        <div className="w-full max-w-md text-center">
          <div className="mb-4 text-4xl">🔧</div>
          <h1 className="text-xl font-semibold text-garage-text mb-2">
            {tc(!profile ? "account_not_set_up" : "account_deactivated")}
          </h1>
          <p className="text-sm text-garage-muted mb-6">
            {tc(!profile ? "account_not_set_up" : "account_deactivated")}
          </p>
          <p className="text-xs text-garage-muted">
            Error: {profileError?.message || "Profile not found"}
          </p>
        </div>
      </div>
    )
  }

  const { count: totalCustomers } = await supabase
    .from("customers")
    .select("*", { count: "exact", head: true })

  const { count: totalVehicles } = await supabase
    .from("vehicles")
    .select("*", { count: "exact", head: true })

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  const { count: todayAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .gte("appointment_at", todayStart.toISOString())
    .lte("appointment_at", todayEnd.toISOString())
    .neq("status", "cancelled")

  const { count: activeJobs } = await supabase
    .from("job_cards")
    .select("*", { count: "exact", head: true })
    .in("status", ["new", "in_progress", "waiting_parts", "ready"])

  const { data: todayAppts } = await supabase
    .from("appointments")
    .select("id, appointment_at, status, customers(full_name), vehicles(make, model, plate_number)")
    .gte("appointment_at", todayStart.toISOString())
    .lte("appointment_at", todayEnd.toISOString())
    .order("appointment_at", { ascending: true })

  const t = await getTranslations({ locale: lang, namespace: "dashboard" })
  const tAppt = await getTranslations({ locale: lang, namespace: "appointments" })

  const statusLabel = (s: string) => {
    const map: Record<string, string> = {
      pending: tAppt("status_pending"),
      confirmed: tAppt("status_confirmed"),
      in_progress: tAppt("status_in_progress"),
      completed: tAppt("status_completed"),
      cancelled: tAppt("status_cancelled"),
    }
    return map[s] || s
  }

  const statusColors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    confirmed: "bg-blue-50 text-blue-700 border-blue-200",
    in_progress: "bg-purple-50 text-purple-700 border-purple-200",
    completed: "bg-green-50 text-green-700 border-green-200",
    cancelled: "bg-gray-50 text-gray-500 border-gray-200",
  }

  const stats = [
    { label: t("total_customers"), value: totalCustomers ?? 0, icon: Users, color: "text-blue-600" },
    { label: t("total_vehicles"), value: totalVehicles ?? 0, icon: Car, color: "text-green-600" },
    { label: t("today_appointments"), value: todayAppointments ?? 0, icon: CalendarDays, color: "text-amber-600" },
    { label: t("active_jobs"), value: activeJobs ?? 0, icon: Wrench, color: "text-purple-600" },
  ]

  return (
    <AppShell user={profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-garage-text">{t("title")}</h1>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <Card key={stat.label}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg border p-2 ${stat.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs text-garage-muted">{stat.label}</div>
                      <div className="text-xl font-semibold text-garage-text">
                        {stat.value}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card>
          <CardContent className="p-4">
            <h2 className="text-sm font-semibold text-garage-text mb-4">{t("today_appointments")}</h2>
            {!todayAppts || todayAppts.length === 0 ? (
              <div className="text-center py-8 text-sm text-garage-muted">{tc("no_data")}</div>
            ) : (
              <div className="space-y-3">
                {todayAppts.map((appt: Record<string, unknown>) => {
                  const cust = Array.isArray(appt.customers) ? appt.customers[0] : appt.customers
                  const veh = Array.isArray(appt.vehicles) ? appt.vehicles[0] : appt.vehicles
                  const custName = (cust as Record<string, string> | null)?.full_name
                  const vehMake = (veh as Record<string, string> | null)?.make
                  const vehModel = (veh as Record<string, string> | null)?.model
                  const vehPlate = (veh as Record<string, string> | null)?.plate_number
                  return (
                  <div key={appt.id as string} className="flex items-center justify-between border-b border-garage-border pb-2 last:border-0 last:pb-0">
                    <div>
                      <div className="text-sm font-medium text-garage-text">
                        {custName || "—"}
                      </div>
                      <div className="text-xs text-garage-muted">
                        {vehMake ? `${vehMake} ${vehModel} (${vehPlate})` : "—"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[appt.status as string] || "border-garage-border text-garage-muted"}`}>
                        {statusLabel(appt.status as string)}
                      </span>
                      <div className="text-xs text-garage-muted">
                        {new Date(appt.appointment_at as string).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}
                      </div>
                    </div>
                  </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
