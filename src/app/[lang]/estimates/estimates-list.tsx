"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"

interface EstimateRow {
  id: string; estimate_number: string; status: string; total: number; created_at: string
  job_cards: { job_number: string; customers: { full_name: string } | null; vehicles: { make: string; model: string; plate_number: string } | null }
}

interface Props {
  estimates: EstimateRow[]
  lang: string
  translations: Record<string, string>
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-50 text-gray-500 border-gray-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-red-50 text-red-500 border-red-200",
}

const statusMap = (s: string, t: Record<string, string>) => {
  const map: Record<string, string> = { draft: t.status_draft, sent: t.status_sent, approved: t.status_approved, rejected: t.status_rejected }
  return map[s] || s
}

export function EstimatesList({ estimates, lang, translations: t }: Props) {
  const [search, setSearch] = useState("")

  const filtered = estimates.filter((est) => {
    if (!search) return true
    const q = search.toLowerCase()
    return est.estimate_number.toLowerCase().includes(q) ||
      est.job_cards?.customers?.full_name?.toLowerCase().includes(q) ||
      est.job_cards?.vehicles?.plate_number?.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-garage-muted" />
        <Input
          placeholder={t.search_placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pr-9"
        />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-12"><div className="text-sm text-garage-muted">{t.no_estimates}</div></CardContent></Card>
      ) : (
        <Card><CardContent className="p-0">
          <div className="divide-y divide-garage-border">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 text-xs font-semibold text-garage-muted">
              <div className="col-span-3">{t.estimate_number}</div>
              <div className="col-span-3">{t.customer_name}</div>
              <div className="col-span-2">{t.status}</div>
              <div className="col-span-2 text-right">{t.total}</div>
              <div className="col-span-2 text-left">{t.created_at}</div>
            </div>
            {filtered.map((est) => (
              <Link key={est.id} href={`/${lang}/estimates/${est.id}`} className="grid grid-cols-12 gap-2 px-4 py-3 text-sm hover:bg-garage-bg transition-colors items-center">
                <div className="col-span-3 font-medium text-garage-text">{est.estimate_number}</div>
                <div className="col-span-3 text-garage-muted truncate">{est.job_cards?.customers?.full_name || "—"}</div>
                <div className="col-span-2">
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[est.status] || ""}`}>{statusMap(est.status, t)}</span>
                </div>
                <div className="col-span-2 text-right text-garage-text">{Number(est.total).toFixed(2)} EGP</div>
                <div className="col-span-2 text-left text-xs text-garage-muted">{new Date(est.created_at).toLocaleDateString("en-CA")}</div>
              </Link>
            ))}
          </div>
        </CardContent></Card>
      )}
    </div>
  )
}
