"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Search } from "lucide-react"

interface JobCardRow {
  id: string
  job_number: string
  customer_id: string
  vehicle_id: string
  status: string
  priority: string
  technician_id: string | null
  created_at: string
  customers: { full_name: string } | null
  vehicles: { make: string; model: string; plate_number: string } | null
  profiles: { full_name: string } | null
}

interface Props {
  jobCards: JobCardRow[]
  technicians: { id: string; full_name: string }[]
  lang: string
  translations: Record<string, string>
}

const statusColors: Record<string, string> = {
  new: "bg-amber-50 text-amber-700 border-amber-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  waiting_parts: "bg-orange-50 text-orange-700 border-orange-200",
  ready: "bg-green-50 text-green-700 border-green-200",
  delivered: "bg-gray-50 text-gray-500 border-gray-200",
  cancelled: "bg-red-50 text-red-500 border-red-200",
}

const statusLabels: Record<string, string> = {
  new: "status_new",
  in_progress: "status_in_progress",
  waiting_parts: "status_waiting_parts",
  ready: "status_ready",
  delivered: "status_delivered",
  cancelled: "status_cancelled",
}

export function JobCardsList({ jobCards: initial, translations: t }: Props) {
  const params = useParams()
  const lang = params.lang as string
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  const filtered = initial.filter((jc) => {
    if (statusFilter && jc.status !== statusFilter) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      const matchesJobNum = jc.job_number.toLowerCase().includes(q)
      const matchesCustomer = (jc.customers?.full_name || "").toLowerCase().includes(q)
      const matchesPlate = (jc.vehicles?.plate_number || "").toLowerCase().includes(q)
      if (!matchesJobNum && !matchesCustomer && !matchesPlate) return false
    }
    return true
  })

  const tStatus = (s: string) => {
    const key = statusLabels[s]
    return key ? (t as any)[key] || s : s
  }

  const statuses = ["new", "in_progress", "waiting_parts", "ready", "delivered", "cancelled"]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
          <Input
            placeholder={t.search_job_number}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-9"
          />
        </div>
        <div className="w-44">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">{t.filter_status}</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{tStatus(s)}</option>
            ))}
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-sm text-garage-muted">{t.no_job_cards}</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((jc) => (
            <Link key={jc.id} href={`/${lang}/job-cards/${jc.id}`}>
              <Card className="cursor-pointer hover:border-garage-accent/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-garage-muted">{jc.job_number}</span>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[jc.status] || "border-garage-border text-garage-muted"}`}>
                          {tStatus(jc.status)}
                        </span>
                        {jc.priority === "urgent" && (
                          <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                            {t.priority_urgent}
                          </span>
                        )}
                      </div>
                      <div className="font-medium text-garage-text">
                        {jc.customers?.full_name || "—"}
                      </div>
                      <div className="text-sm text-garage-muted">
                        {jc.vehicles ? `${jc.vehicles.make} ${jc.vehicles.model} (${jc.vehicles.plate_number})` : "—"}
                      </div>
                      {jc.profiles && (
                        <div className="text-xs text-garage-muted">
                          {t.assigned_technician}: {jc.profiles.full_name}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-garage-muted">
                      {new Date(jc.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
