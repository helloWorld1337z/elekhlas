"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowRight, CheckCircle, AlertCircle, MessageSquare, ClipboardCheck, FileText } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface JobCardData {
  id: string; job_number: string; customer_id: string; vehicle_id: string
  appointment_id: string | null; advisor_id: string | null; technician_id: string | null
  odometer: number | null; fuel_level: string | null; customer_complaint: string | null
  priority: string; status: string; expected_delivery_at: string | null; created_at: string
  customers: { full_name: string; phone: string } | null
  vehicles: { make: string; model: string; plate_number: string; year: number | null; vin: string | null; color: string | null } | null
  advisor: { full_name: string } | null; technician: { full_name: string } | null
}

interface HistoryRow {
  id: string; old_status: string | null; new_status: string; changed_by: string | null
  note: string | null; created_at: string; profiles: { full_name: string } | null
}

interface NoteRow {
  id: string; note: string; note_type: string; created_by: string | null
  created_at: string; profiles: { full_name: string } | null
}

interface InspectionRow { id: string; status: string; created_at: string; created_by: string | null }
interface InspectionTemplateRow { id: string; name_ar: string; name_en: string }
interface EstimateRow { id: string; estimate_number: string; status: string; total: number; public_token: string; created_at: string }

interface Props {
  jobCard: JobCardData; statusHistory: HistoryRow[]; notes: NoteRow[]
  technicians: { id: string; full_name: string }[]; lang: string
  currentUserProfile: { id: string; full_name: string; role: string }
  inspections: InspectionRow[]; inspectionTemplates: InspectionTemplateRow[]; estimates: EstimateRow[]
  translations: Record<string, string>
}

const statusColors: Record<string, string> = {
  new: "bg-amber-50 text-amber-700 border-amber-200", in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  waiting_parts: "bg-orange-50 text-orange-700 border-orange-200", ready: "bg-green-50 text-green-700 border-green-200",
  delivered: "bg-gray-50 text-gray-500 border-gray-200", cancelled: "bg-red-50 text-red-500 border-red-200",
}

const statusTransitions: Record<string, string[]> = {
  new: ["in_progress", "cancelled"], in_progress: ["waiting_parts", "ready", "cancelled"],
  waiting_parts: ["in_progress", "ready", "cancelled"], ready: ["delivered", "in_progress"],
  delivered: [], cancelled: [],
}

const tStatus = (s: string, t: Record<string, string>) => {
  const map: Record<string, string> = {
    new: t.status_new, in_progress: t.status_in_progress, waiting_parts: t.status_waiting_parts,
    ready: t.status_ready, delivered: t.status_delivered, cancelled: t.status_cancelled,
  }
  return map[s] || s
}

export function JobCardDetail({ jobCard, statusHistory, notes: initialNotes, technicians, inspections, inspectionTemplates, estimates, lang, currentUserProfile, translations: t }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [notes, setNotes] = useState<NoteRow[]>(initialNotes)
  const [status, setStatus] = useState(jobCard.status)
  const [technicianId, setTechnicianId] = useState(jobCard.technician_id || "")
  const [statusBanner, setStatusBanner] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [confirmTargetStatus, setConfirmTargetStatus] = useState<string | null>(null)
  const [noteText, setNoteText] = useState("")
  const [noteLoading, setNoteLoading] = useState(false)
  const [statusLoading, setStatusLoading] = useState(false)
  const [techLoading, setTechLoading] = useState(false)
  const [creatingInspection, setCreatingInspection] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState("")
  const [inspectionLoading, setInspectionLoading] = useState(false)
  const [createEstimateLoading, setCreateEstimateLoading] = useState(false)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)

  const canUpdateStatus = currentUserProfile.role === "admin" || currentUserProfile.role === "reception" || (currentUserProfile.role === "technician" && jobCard.technician_id !== null)

  const handleStatusUpdate = async (newStatus: string) => {
    setConfirmTargetStatus(null); setStatusLoading(true); setStatusBanner(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")
      const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).single()
      if (!profile) throw new Error("Profile not found")
      const { error: updateError } = await supabase.from("job_cards").update({ status: newStatus }).eq("id", jobCard.id)
      if (updateError) throw new Error(updateError.message)
      const { error: historyError } = await supabase.from("job_card_status_history").insert({ job_card_id: jobCard.id, old_status: status, new_status: newStatus, changed_by: profile.id })
      if (historyError) throw new Error(historyError.message)
      setStatus(newStatus); setStatusBanner({ type: "success", message: t.status_updated }); router.refresh()
    } catch (e) { setStatusBanner({ type: "error", message: e instanceof Error ? e.message : t.status_error })
    } finally { setStatusLoading(false) }
  }

  const handleAddNote = async () => {
    if (!noteText.trim()) return; setNoteLoading(true); setStatusBanner(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")
      const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).single()
      if (!profile) throw new Error("Profile not found")
      const { data: newNote, error } = await supabase.from("job_card_notes").insert({ job_card_id: jobCard.id, note: noteText.trim(), note_type: "internal", created_by: profile.id }).select("*, profiles(full_name)").single()
      if (error) throw new Error(error.message)
      setNotes((prev) => [newNote as NoteRow, ...prev]); setNoteText(""); setStatusBanner({ type: "success", message: t.note_added })
    } catch (e) { setStatusBanner({ type: "error", message: e instanceof Error ? e.message : t.note_error })
    } finally { setNoteLoading(false) }
  }

  const handleTechnicianChange = async (newTechId: string) => {
    setTechLoading(true); setStatusBanner(null)
    try {
      const { error } = await supabase.from("job_cards").update({ technician_id: newTechId || null }).eq("id", jobCard.id)
      if (error) throw new Error(error.message)
      setTechnicianId(newTechId); setStatusBanner({ type: "success", message: t.technician_assigned }); router.refresh()
    } catch (e) { setStatusBanner({ type: "error", message: e instanceof Error ? e.message : t.technician_error })
    } finally { setTechLoading(false) }
  }

  const handleCreateInspection = async () => {
    setInspectionLoading(true); setStatusBanner(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")
      const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).single()
      if (!profile) throw new Error("Profile not found")

      const { data: inspection, error: inspError } = await supabase
        .from("inspections").insert({ job_card_id: jobCard.id, template_id: selectedTemplate || null, status: "draft", created_by: profile.id })
        .select("id").single()
      if (inspError) throw new Error(inspError.message)

      if (selectedTemplate) {
        const { data: templateItems } = await supabase.from("inspection_template_items").select("*").eq("template_id", selectedTemplate).order("sort_order")
        if (templateItems && templateItems.length > 0) {
          const { error: itemsError } = await supabase.from("inspection_items").insert(
            templateItems.map((item) => ({
              inspection_id: inspection.id, section_ar: item.section_ar, section_en: item.section_en,
              item_name_ar: item.item_name_ar, item_name_en: item.item_name_en, status: "not_checked",
            }))
          )
          if (itemsError) throw new Error(itemsError.message)
        }
      }

      router.push(`/${lang}/inspections/${inspection.id}`)
    } catch (e) { setStatusBanner({ type: "error", message: e instanceof Error ? e.message : t.status_error })
    } finally { setInspectionLoading(false); setCreatingInspection(false) }
  }

  const handleCreateEstimate = async () => {
    setCreateEstimateLoading(true); setStatusBanner(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")
      const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).single()
      if (!profile) throw new Error("Profile not found")

      const estNumber = `EST-${Date.now().toString(36).toUpperCase()}`
      const publicToken = crypto.randomUUID()

      const { data: estimate, error: estError } = await supabase
        .from("estimates").insert({
          estimate_number: estNumber, job_card_id: jobCard.id, status: "draft",
          subtotal: 0, discount: 0, tax: 0, total: 0,
          public_token: publicToken, created_by: profile.id,
        })
        .select("id").single()
      if (estError) throw new Error(estError.message)

      router.push(`/${lang}/estimates/${estimate.id}`)
    } catch (e) { setStatusBanner({ type: "error", message: e instanceof Error ? e.message : t.status_error })
    } finally { setCreateEstimateLoading(false) }
  }

  const handleSendEstimate = async (estimateId: string) => {
    try {
      const { error } = await supabase.from("estimates").update({ status: "sent" }).eq("id", estimateId)
      if (error) throw new Error(error.message)
      setStatusBanner({ type: "success", message: t.send_to_customer }); router.refresh()
    } catch (e) { setStatusBanner({ type: "error", message: e instanceof Error ? e.message : t.loading }) }
  }

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/${lang}/estimate/${token}`)
    setCopiedToken(token); setTimeout(() => setCopiedToken(null), 2000)
  }

  const nextStatuses = statusTransitions[status] || []
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }) + " " + new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-garage-muted">
        <Link href={`/${lang}/job-cards`} className="hover:text-garage-text">{t.job_number}</Link>
        <ArrowRight className="h-3 w-3" /><span className="text-garage-text">{jobCard.job_number}</span>
      </div>

      {statusBanner && (
        <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${statusBanner.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"}`}>
          {statusBanner.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {statusBanner.message}
        </div>
      )}

      {creatingInspection && (
        <Card><CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-garage-text">{t.select_template}</h3>
          <Select value={selectedTemplate} onChange={(e) => setSelectedTemplate(e.target.value)}>
            <option value="">{t.no_template}</option>
            {inspectionTemplates.map((tmpl) => (
              <option key={tmpl.id} value={tmpl.id}>{tmpl.name_ar} / {tmpl.name_en}</option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleCreateInspection} disabled={inspectionLoading}>
              {inspectionLoading ? t.loading : t.start_inspection}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCreatingInspection(false)}>{t.cancel}</Button>
          </div>
        </CardContent></Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card><CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-sm text-garage-muted">{jobCard.job_number}</div>
                <h2 className="text-xl font-bold text-garage-text mt-1">{jobCard.customers?.full_name || "—"}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${statusColors[status] || "border-garage-border text-garage-muted"}`}>{tStatus(status, t)}</span>
                {jobCard.priority === "urgent" && <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-sm font-medium text-red-600">{t.priority_urgent}</span>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-garage-muted">{t.vehicle}: </span><span className="text-garage-text">{jobCard.vehicles ? `${jobCard.vehicles.make} ${jobCard.vehicles.model} (${jobCard.vehicles.plate_number})` : "—"}</span></div>
              <div><span className="text-garage-muted">{t.advisor}: </span><span className="text-garage-text">{jobCard.advisor?.full_name || "—"}</span></div>
              <div><span className="text-garage-muted">{t.customer_complaint}: </span><span className="text-garage-text">{jobCard.customer_complaint || "—"}</span></div>
              <div><span className="text-garage-muted">{t.odometer}: </span><span className="text-garage-text">{jobCard.odometer ?? "—"}</span></div>
              <div><span className="text-garage-muted">{t.fuel_level}: </span><span className="text-garage-text">{jobCard.fuel_level || "—"}</span></div>
              <div><span className="text-garage-muted">{t.created_at}: </span><span className="text-garage-text">{formatDate(jobCard.created_at)}</span></div>
            </div>
          </CardContent></Card>

          {canUpdateStatus && nextStatuses.length > 0 && (
            <Card><CardContent className="p-4">
              <h3 className="text-sm font-semibold text-garage-text mb-3">{t.update_status}</h3>
              {confirmTargetStatus ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-garage-muted">{t.confirm_status_message}</span>
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${statusColors[confirmTargetStatus]}`}>{tStatus(confirmTargetStatus, t)}</span>
                  <Button size="sm" disabled={statusLoading} onClick={() => handleStatusUpdate(confirmTargetStatus)}>{statusLoading ? t.loading : t.confirm_status_change}</Button>
                  <Button size="sm" variant="outline" onClick={() => setConfirmTargetStatus(null)}>{t.cancel}</Button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">{nextStatuses.map((ns) => (<Button key={ns} size="sm" variant="outline" onClick={() => setConfirmTargetStatus(ns)}>{tStatus(ns, t)}</Button>))}</div>
              )}
            </CardContent></Card>
          )}

          <Card><CardContent className="p-4">
            <h3 className="text-sm font-semibold text-garage-text mb-3">{t.notes}</h3>
            <div className="flex gap-2 mb-4">
              <Input placeholder={t.note_placeholder} value={noteText} onChange={(e) => setNoteText(e.target.value)} className="flex-1" />
              <Button size="sm" onClick={handleAddNote} disabled={noteLoading || !noteText.trim()}>{noteLoading ? t.loading : t.add_note}</Button>
            </div>
            {notes.length === 0 ? <div className="text-sm text-garage-muted text-center py-4">{t.no_notes}</div> : (
              <div className="space-y-2">{notes.map((note) => (
                <div key={note.id} className="rounded-md border border-garage-border p-3 text-sm">
                  <div className="flex items-start gap-2"><MessageSquare className="h-4 w-4 shrink-0 mt-0.5 text-garage-muted" /><div><div className="text-garage-text">{note.note}</div><div className="text-xs text-garage-muted mt-1">{note.profiles?.full_name || "—"} &middot; {formatDate(note.created_at)}</div></div></div>
                </div>
              ))}</div>
            )}
          </CardContent></Card>

          <Card><CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-garage-text">
                <ClipboardCheck className="h-4 w-4 inline ml-1" />{t.inspection_for}
              </h3>
              {!creatingInspection && (currentUserProfile.role === "admin" || currentUserProfile.role === "technician") && (
                <Button size="sm" variant="outline" onClick={() => setCreatingInspection(true)}>
                  <ClipboardCheck className="h-3.5 w-3.5 ml-1" />{t.start_inspection}
                </Button>
              )}
            </div>
            {inspections.length === 0 ? (
              <div className="text-sm text-garage-muted text-center py-4">{t.no_inspections}</div>
            ) : (
              <div className="space-y-2">{inspections.map((insp) => (
                <Link key={insp.id} href={`/${lang}/inspections/${insp.id}`}>
                  <div className="flex items-center justify-between rounded-md border border-garage-border p-3 text-sm hover:border-garage-accent/30 transition-colors">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="h-4 w-4 text-garage-muted" />
                      <span className="text-garage-text">{t.inspection_for}</span>
                    </div>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${insp.status === "completed" ? "bg-green-50 text-green-700 border-green-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                      {insp.status === "completed" ? t.status_completed : t.status_draft}
                    </span>
                  </div>
                </Link>
              ))}</div>
            )}
          </CardContent></Card>

          <Card><CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-garage-text">
                <FileText className="h-4 w-4 inline ml-1" />{t.estimate_number}
              </h3>
              {(currentUserProfile.role === "admin" || currentUserProfile.role === "reception") && (
                <Button size="sm" variant="outline" onClick={handleCreateEstimate} disabled={createEstimateLoading}>
                  <FileText className="h-3.5 w-3.5 ml-1" />{createEstimateLoading ? t.loading : t.create_estimate}
                </Button>
              )}
            </div>
            {estimates.length === 0 ? (
              <div className="text-sm text-garage-muted text-center py-4">{t.no_items}</div>
            ) : (
              <div className="space-y-2">{estimates.map((est) => {
                const estStatusMap: Record<string, string> = { draft: t.status_draft_est, sent: t.status_sent, approved: t.status_approved, rejected: t.status_rejected }
                const estColorMap: Record<string, string> = { draft: "bg-gray-50 text-gray-500 border-gray-200", sent: "bg-blue-50 text-blue-700 border-blue-200", approved: "bg-green-50 text-green-700 border-green-200", rejected: "bg-red-50 text-red-500 border-red-200" }
                return (
                <div key={est.id} className="flex items-center justify-between rounded-md border border-garage-border p-3 text-sm">
                  <div className="space-y-1">
                    <Link href={`/${lang}/estimates/${est.id}`} className="font-medium text-garage-text hover:text-garage-accent">{est.estimate_number}</Link>
                    <div className="text-xs text-garage-muted">{est.total} EGP</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${estColorMap[est.status] || ""}`}>{estStatusMap[est.status] || est.status}</span>
                    {est.status === "draft" && <Button size="sm" variant="ghost" onClick={() => handleSendEstimate(est.id)}>{t.send_to_customer}</Button>}
                    {est.status === "sent" && (
                      <Button size="sm" variant="ghost" onClick={() => copyLink(est.public_token)}>
                        {copiedToken === est.public_token ? t.status_sent : t.copy_link}
                      </Button>
                    )}
                  </div>
                </div>
              )})}</div>
            )}
          </CardContent></Card>
        </div>

        <div className="space-y-6">
          <Card><CardContent className="p-4">
            <h3 className="text-sm font-semibold text-garage-text mb-3">{t.assign_technician}</h3>
            <Select value={technicianId} onChange={(e) => handleTechnicianChange(e.target.value)} disabled={techLoading}>
              <option value="">--</option>
              {technicians.map((tech) => (<option key={tech.id} value={tech.id}>{tech.full_name}</option>))}
            </Select>
            {techLoading && <div className="text-xs text-garage-muted mt-1">{t.loading}</div>}
          </CardContent></Card>

          <Card><CardContent className="p-4">
            <h3 className="text-sm font-semibold text-garage-text mb-3">{t.status_history}</h3>
            {statusHistory.length === 0 ? <div className="text-sm text-garage-muted text-center py-4">{t.no_history}</div> : (
              <div className="space-y-3">{statusHistory.map((h) => (
                <div key={h.id} className="border-r-2 border-garage-border pr-3">
                  <div className="flex items-center gap-2 text-sm">
                    {h.old_status && <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-xs ${statusColors[h.old_status] || ""}`}>{tStatus(h.old_status, t)}</span>}
                    <ArrowRight className="h-3 w-3 text-garage-muted" />
                    <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-xs ${statusColors[h.new_status] || ""}`}>{tStatus(h.new_status, t)}</span>
                  </div>
                  <div className="text-xs text-garage-muted mt-1">{h.profiles?.full_name || "—"} &middot; {formatDate(h.created_at)}</div>
                </div>
              ))}</div>
            )}
          </CardContent></Card>
        </div>
      </div>
    </div>
  )
}
