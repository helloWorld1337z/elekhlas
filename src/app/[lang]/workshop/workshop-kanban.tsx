"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"

interface KanbanCard {
  id: string
  job_number: string
  status: string
  priority: string
  technician_id: string | null
  customers: { full_name: string } | null
  vehicles: { make: string; model: string; plate_number: string } | null
  profiles: { full_name: string } | null
}

interface Props {
  jobCards: KanbanCard[]
  technicians: { id: string; full_name: string }[]
  currentUserProfile: { id: string; full_name: string; role: string }
  lang: string
  translations: Record<string, string>
}

const columns = [
  { key: "new", color: "border-amber-300 bg-amber-50/30" },
  { key: "in_progress", color: "border-blue-300 bg-blue-50/30" },
  { key: "waiting_parts", color: "border-orange-300 bg-orange-50/30" },
  { key: "ready", color: "border-green-300 bg-green-50/30" },
]

const statusTransitions: Record<string, string[]> = {
  new: ["in_progress", "cancelled"],
  in_progress: ["waiting_parts", "ready", "cancelled"],
  waiting_parts: ["in_progress", "ready", "cancelled"],
  ready: ["delivered", "in_progress"],
}

const tStatus = (s: string, t: Record<string, string>) => {
  const map: Record<string, string> = {
    new: t.status_new,
    in_progress: t.status_in_progress,
    waiting_parts: t.status_waiting_parts,
    ready: t.status_ready,
    delivered: t.status_delivered,
    cancelled: t.status_cancelled,
  }
  return map[s] || s
}

export function WorkshopKanban({ jobCards, currentUserProfile, translations: t }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; status: string } | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)

  const canUpdate = currentUserProfile.role === "admin" || currentUserProfile.role === "reception" || currentUserProfile.role === "technician"

  const handleStatusUpdate = async (cardId: string, newStatus: string) => {
    setConfirmTarget(null)
    setStatusLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const card = jobCards.find((c) => c.id === cardId)
      if (!card) throw new Error("Card not found")

      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .single()
      if (!profile) throw new Error("Profile not found")

      const { error: updateError } = await supabase
        .from("job_cards")
        .update({ status: newStatus })
        .eq("id", cardId)
      if (updateError) throw new Error(updateError.message)

      const { error: historyError } = await supabase
        .from("job_card_status_history")
        .insert({
          job_card_id: cardId,
          old_status: card.status,
          new_status: newStatus,
          changed_by: profile.id,
        })
      if (historyError) throw new Error(historyError.message)

      router.refresh()
    } catch {
      // Status updates are visible via refresh
      router.refresh()
    } finally {
      setStatusLoading(false)
    }
  }

  const grouped = columns.map((col) => ({
    ...col,
    cards: jobCards.filter((jc) => jc.status === col.key),
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-garage-text">{t.title}</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {grouped.map((col) => (
          <div key={col.key} className={`rounded-lg border-2 ${col.color} p-3`}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-garage-text">
                {(t as any)[col.key] || col.key}
              </h2>
              <span className="inline-flex items-center justify-center rounded-full bg-garage-bg px-2 py-0.5 text-xs font-medium text-garage-muted">
                {col.cards.length}
              </span>
            </div>

            <div className="space-y-3 min-h-[200px]">
              {col.cards.length === 0 ? (
                <div className="text-center py-8 text-xs text-garage-muted">{t.no_cards}</div>
              ) : (
                col.cards.map((card) => (
                  <Card key={card.id} className="shadow-sm">
                    <CardContent className="p-3 space-y-2">
                      <div className="font-mono text-xs text-garage-muted">{card.job_number}</div>
                      <div className="text-sm font-medium text-garage-text">
                        {card.customers?.full_name || "—"}
                      </div>
                      <div className="text-xs text-garage-muted">
                        {card.vehicles
                          ? `${card.vehicles.make} ${card.vehicles.model}`
                          : "—"}
                        <span className="mr-1">{card.vehicles?.plate_number ? `(${card.vehicles.plate_number})` : ""}</span>
                      </div>
                      <div className="text-xs text-garage-muted">
                        {t.technician}: {card.profiles?.full_name || t.no_technician}
                      </div>
                      {card.priority === "urgent" && (
                        <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-600">
                          {t.status_delivered}
                        </span>
                      )}
                      {canUpdate && confirmTarget?.id === card.id ? (
                        <div className="flex gap-1 pt-1">
                          <Button
                            size="sm"
                            disabled={statusLoading}
                            onClick={() => handleStatusUpdate(card.id, confirmTarget.status)}
                          >
                            {t.confirm_status_change}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmTarget(null)}>
                            {t.cancel}
                          </Button>
                        </div>
                      ) : canUpdate && (statusTransitions[card.status]?.length > 0) && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {(statusTransitions[card.status] || []).map((ns) => (
                            <Button
                              key={ns}
                              size="sm"
                              variant="outline"
                              className="text-xs h-6 px-2"
                              onClick={() => setConfirmTarget({ id: card.id, status: ns })}
                            >
                              {tStatus(ns, t)}
                            </Button>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
