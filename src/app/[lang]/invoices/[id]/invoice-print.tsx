"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { ArrowLeft, Printer, Download, Pencil, Trash2, Ban, CheckCircle, AlertCircle, X, Plus } from "lucide-react"
import { updateInvoice, deleteInvoice, voidInvoice } from "@/lib/supabase/actions"

interface InvoiceData {
  id: string
  invoice_number: string
  status: string
  issue_date: string
  due_date: string | null
  subtotal: number
  discount: number
  tax: number
  total: number
  paid_amount: number
  remaining_amount: number
  notes: string | null
  source: string
  walk_in_customer_name: string | null
  walk_in_customer_phone: string | null
  customer_id: string | null
  vehicle_id: string | null
  job_cards?: {
    job_number: string
    customers: { full_name: string; phone: string | null } | null
    vehicles: { make: string; model: string; plate_number: string } | null
  } | null
}

interface InvoiceItemData {
  id: string
  item_type: string
  name: string
  description: string | null
  quantity: number
  unit_price: number
  total: number
}

interface CenterSettings {
  center_name: string
  logo_url: string | null
  phone: string | null
  whatsapp: string | null
  address: string | null
  tax_number: string | null
  currency: string
  invoice_notes: string | null
}

interface Props {
  invoice: InvoiceData
  items: InvoiceItemData[]
  settings: CenterSettings | null
  customerData: { full_name: string; phone: string | null } | null
  vehicleData: { make: string; model: string; plate_number: string } | null
  lang: string
  userRole: string
  allCustomers: { id: string; full_name: string }[]
  allVehicles: { id: string; customer_id: string; make: string; model: string; plate_number: string }[]
  t: Record<string, string>
}

const statusMap: Record<string, string> = {
  unpaid: "status_unpaid",
  partial: "status_partial",
  paid: "status_paid",
  cancelled: "status_cancelled",
  voided: "status_voided",
}

interface EditItem {
  tempId: string
  item_type: string
  name: string
  description: string
  quantity: number
  unit_price: number
  total: number
}

export function InvoicePrintView({ invoice, items, settings, customerData, vehicleData, lang, userRole, allCustomers, allVehicles, t }: Props) {
  const router = useRouter()
  const isRtl = lang === "ar"
  const cur = settings?.currency || "EGP"
  const isAdmin = userRole === "admin"

  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showVoidConfirm, setShowVoidConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const [editCustomers, ] = useState(allCustomers)
  const [editVehicles, ] = useState(allVehicles)

  // Edit form state
  const [editCustomerId, setEditCustomerId] = useState(invoice.customer_id || "")
  const [editVehicleId, setEditVehicleId] = useState(invoice.vehicle_id || "")
  const [editWalkInName, setEditWalkInName] = useState(invoice.walk_in_customer_name || "")
  const [editWalkInPhone, setEditWalkInPhone] = useState(invoice.walk_in_customer_phone || "")
  const [editDiscount, setEditDiscount] = useState(String(invoice.discount || "0"))
  const [editTax, setEditTax] = useState(String(invoice.tax || "0"))
  const [editNotes, setEditNotes] = useState(invoice.notes || "")
  const [editItems, setEditItems] = useState<EditItem[]>(
    items.map((item) => ({
      tempId: `item-${Math.random().toString(36).substr(2, 9)}`,
      item_type: item.item_type,
      name: item.name,
      description: item.description || "",
      quantity: item.quantity,
      unit_price: item.unit_price,
      total: item.total,
    }))
  )

  const customerName = invoice.walk_in_customer_name ||
    customerData?.full_name ||
    invoice.job_cards?.customers?.full_name ||
    "—"

  const customerPhone = invoice.walk_in_customer_phone ||
    customerData?.phone ||
    invoice.job_cards?.customers?.phone ||
    null

  const vehicleDisplay = vehicleData
    ? `${vehicleData.make} ${vehicleData.model} (${vehicleData.plate_number})`
    : invoice.job_cards?.vehicles
      ? `${invoice.job_cards.vehicles.make} ${invoice.job_cards.vehicles.model} (${invoice.job_cards.vehicles.plate_number})`
      : null

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const action = params.get("action")
    if (action === "print" || action === "pdf") {
      const timer = setTimeout(() => { window.print() }, 500)
      return () => clearTimeout(timer)
    }
  }, [])

  const handlePrint = () => { window.print() }
  const handleDownloadPdf = () => { window.print() }

  const openEdit = useCallback(() => {
    setEditCustomerId(invoice.customer_id || "")
    setEditVehicleId(invoice.vehicle_id || "")
    setEditWalkInName(invoice.walk_in_customer_name || "")
    setEditWalkInPhone(invoice.walk_in_customer_phone || "")
    setEditDiscount(String(invoice.discount || "0"))
    setEditTax(String(invoice.tax || "0"))
    setEditNotes(invoice.notes || "")
    setEditItems(
      items.map((item) => ({
        tempId: `item-${Math.random().toString(36).substr(2, 9)}`,
        item_type: item.item_type,
        name: item.name,
        description: item.description || "",
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.total,
      }))
    )
    setStatus(null)
    setShowEditModal(true)
  }, [invoice, items])

  const addEditItem = () => {
    setEditItems((prev) => [...prev, { tempId: `item-${Math.random().toString(36).substr(2, 9)}`, item_type: "service", name: "", description: "", quantity: 1, unit_price: 0, total: 0 }])
  }

  const removeEditItem = (tempId: string) => {
    setEditItems((prev) => prev.filter((i) => i.tempId !== tempId))
  }

  const updateEditItem = (tempId: string, field: keyof EditItem, value: string | number) => {
    setEditItems((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item
        const updated = { ...item, [field]: value }
        if (field === "quantity" || field === "unit_price") {
          updated.total = updated.quantity * updated.unit_price
        }
        return updated
      })
    )
  }

  const computeEditSubtotal = () => editItems.reduce((sum, item) => sum + item.total, 0)
  const computeEditTotal = () => {
    const subtotal = computeEditSubtotal()
    const disc = parseFloat(editDiscount) || 0
    const tx = parseFloat(editTax) || 0
    return Math.max(0, subtotal - disc + tx)
  }

  const handleEditSave = async () => {
    if (editItems.length === 0) { setStatus({ type: "error", message: t.items_required }); return }
    for (const item of editItems) {
      if (!item.name.trim()) { setStatus({ type: "error", message: t.item_name_required }); return }
      if (item.quantity <= 0) { setStatus({ type: "error", message: t.quantity_positive }); return }
      if (item.unit_price < 0) { setStatus({ type: "error", message: t.unit_price_non_negative }); return }
    }
    const hasCustomer = editCustomerId || editWalkInName.trim()
    if (!hasCustomer) { setStatus({ type: "error", message: t.customer_required }); return }

    setSaving(true); setStatus(null)
    try {
      const formData = new FormData()
      formData.append("invoice_id", invoice.id)
      formData.append("customer_id", editCustomerId)
      formData.append("vehicle_id", editVehicleId)
      formData.append("walk_in_customer_name", editWalkInName)
      formData.append("walk_in_customer_phone", editWalkInPhone)
      formData.append("discount", editDiscount)
      formData.append("tax", editTax)
      formData.append("notes", editNotes)
      formData.append("items", JSON.stringify(editItems.map((item) => ({
        item_type: item.item_type,
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.total,
      }))))

      const result = await updateInvoice(formData)
      if (result.error) {
        if (result.paymentExceedsTotal) {
          setStatus({ type: "error", message: `${t.payment_exceeds_total} (Paid: ${result.paymentExceedsTotal.paid}, New Total: ${result.paymentExceedsTotal.newTotal})` })
        } else {
          setStatus({ type: "error", message: result.error })
        }
      } else {
        setStatus({ type: "success", message: t.edit_success })
        setShowEditModal(false)
        router.refresh()
      }
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.edit_error })
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true); setStatus(null)
    try {
      const result = await deleteInvoice(invoice.id)
      if (result.error) {
        setStatus({ type: "error", message: result.error })
      } else {
        setStatus({ type: "success", message: t.delete_success })
        setShowDeleteConfirm(false)
        setTimeout(() => router.push(`/${lang}/invoices`), 1000)
        return
      }
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.delete_error })
    } finally { setSaving(false) }
  }

  const handleVoid = async () => {
    setSaving(true); setStatus(null)
    try {
      const result = await voidInvoice(invoice.id)
      if (result.error) {
        setStatus({ type: "error", message: result.error })
      } else {
        setStatus({ type: "success", message: t.void_success })
        setShowVoidConfirm(false)
        router.refresh()
      }
    } catch (e) {
      setStatus({ type: "error", message: e instanceof Error ? e.message : t.void_error })
    } finally { setSaving(false) }
  }

  const filteredVehicles = editVehicles.filter((v) => !editCustomerId || v.customer_id === editCustomerId)

  return (
    <div className={`min-h-screen bg-gray-100 ${isRtl ? "rtl" : "ltr"}`} dir={isRtl ? "rtl" : "ltr"}>
      {/* Toolbar - hidden when printing */}
      <div className="no-print sticky top-0 z-50 border-b border-gray-200 bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
            {t.back}
          </Button>
          <div className="flex gap-2 flex-wrap">
            {isAdmin && invoice.status !== "voided" && (
              <>
                <Button size="sm" variant="outline" onClick={openEdit}>
                  <Pencil className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
                  {t.edit_invoice}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setShowVoidConfirm(true)}>
                  <Ban className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
                  {t.void_invoice}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
                  <Trash2 className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
                  {t.delete_invoice}
                </Button>
              </>
            )}
            <Button size="sm" variant="outline" onClick={handlePrint}>
              <Printer className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
              {t.print_label}
            </Button>
            <Button size="sm" onClick={handleDownloadPdf}>
              <Download className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
              {t.download_pdf}
            </Button>
          </div>
        </div>
      </div>

      {/* Status banner */}
      {status && (
        <div className="no-print mx-auto max-w-4xl p-4">
          <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${
            status.type === "success" ? "border-green-600/20 bg-green-600/5 text-green-700" : "border-red-600/20 bg-red-600/5 text-red-700"
          }`}>
            {status.type === "success" ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {status.message}
            <button onClick={() => setStatus(null)} className="mr-auto"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* Invoice content - printable area */}
      <div className="invoice-print-area mx-auto max-w-4xl p-4 sm:p-6">
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          {invoice.status === "voided" && (
            <div className="bg-red-50 border-b border-red-200 px-6 py-3">
              <div className="flex items-center gap-2 text-red-700 font-semibold text-lg">
                <Ban className="h-5 w-5" />
                {t.status_voided}
              </div>
            </div>
          )}
          <div className="p-6 sm:p-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b border-gray-200 pb-6 mb-6">
              <div>
                {settings?.logo_url && (
                  <img
                    src={settings.logo_url}
                    alt={settings.center_name}
                    className="mb-3 h-16 w-auto object-contain"
                  />
                )}
                <h1 className="text-xl font-bold text-gray-900">{settings?.center_name || "GarageFlow"}</h1>
                {settings?.phone && <p className="text-sm text-gray-600 mt-1">{settings.phone}</p>}
                {settings?.whatsapp && <p className="text-sm text-gray-600">{settings.whatsapp}</p>}
                {settings?.address && <p className="text-sm text-gray-600">{settings.address}</p>}
                {settings?.tax_number && (
                  <p className="text-sm text-gray-600 mt-1">
                    {t.tax_number_label}: {settings.tax_number}
                  </p>
                )}
              </div>
              <div className="text-right sm:text-left" style={{ textAlign: isRtl ? "left" : "right" }}>
                <h2 className="text-2xl font-bold text-gray-900">{t.invoice_label}</h2>
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-medium">{t.invoice_number}:</span> {invoice.invoice_number}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">{t.issue_date}:</span> {invoice.issue_date}
                </p>
                {invoice.due_date && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">{t.due_date}:</span> {invoice.due_date}
                  </p>
                )}
              </div>
            </div>

            {/* Customer info */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">
                {t.customer_information}
              </h3>
              <div className="rounded-md bg-gray-50 p-4">
                <p className="font-medium text-gray-900">{customerName}</p>
                {customerPhone && <p className="text-sm text-gray-600 mt-0.5">{customerPhone}</p>}
                {vehicleDisplay && (
                  <p className="text-sm text-gray-600 mt-0.5">
                    <span className="font-medium">{t.vehicle}:</span> {vehicleDisplay}
                  </p>
                )}
              </div>
            </div>

            {/* Invoice items table */}
            <div className="mb-6">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className={`py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider ${isRtl ? "text-right" : "text-left"}`}>{t.item_name}</th>
                    <th className={`py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center`}>{t.quantity}</th>
                    <th className={`py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider ${isRtl ? "text-left" : "text-right"}`}>{t.unit_price}</th>
                    <th className={`py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider ${isRtl ? "text-left" : "text-right"}`}>{t.item_total}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-sm text-gray-400">
                        {t.no_items}
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.id} className="border-b border-gray-100">
                        <td className="py-3 text-sm text-gray-900">
                          <div>{item.name}</div>
                          {item.description && <div className="text-xs text-gray-500 mt-0.5">{item.description}</div>}
                        </td>
                        <td className="py-3 text-sm text-gray-700 text-center">{item.quantity}</td>
                        <td className={`py-3 text-sm text-gray-700 ${isRtl ? "text-left" : "text-right"}`}>
                          {Number(item.unit_price).toFixed(2)} {cur}
                        </td>
                        <td className={`py-3 text-sm font-medium text-gray-900 ${isRtl ? "text-left" : "text-right"}`}>
                          {Number(item.total).toFixed(2)} {cur}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end mb-6">
              <div className="w-64 space-y-1.5">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{t.subtotal}:</span>
                  <span>{Number(invoice.subtotal).toFixed(2)} {cur}</span>
                </div>
                {Number(invoice.discount) > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{t.discount}:</span>
                    <span>-{Number(invoice.discount).toFixed(2)} {cur}</span>
                  </div>
                )}
                {Number(invoice.tax) > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{t.tax}:</span>
                    <span>+{Number(invoice.tax).toFixed(2)} {cur}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-1.5">
                  <span>{t.total}:</span>
                  <span>{Number(invoice.total).toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{t.paid_amount}:</span>
                  <span>{Number(invoice.paid_amount).toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-gray-800">
                  <span>{t.remaining}:</span>
                  <span>{Number(invoice.remaining_amount).toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-xs text-gray-500 font-medium">{t.status}:</span>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    invoice.status === "paid" ? "bg-green-50 text-green-700" :
                    invoice.status === "partial" ? "bg-blue-50 text-blue-700" :
                    invoice.status === "unpaid" ? "bg-amber-50 text-amber-700" :
                    invoice.status === "voided" ? "bg-red-50 text-red-700" :
                    "bg-red-50 text-red-500"
                  }`}>
                    {(t as any)[statusMap[invoice.status]] || invoice.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
              <div className="mb-6 border-t border-gray-200 pt-4">
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                  {t.notes}
                </h4>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{invoice.notes}</p>
              </div>
            )}

            {/* Footer */}
            {(settings?.invoice_notes || settings?.tax_number) && (
              <div className="border-t border-gray-200 pt-4 text-center">
                {settings?.invoice_notes && (
                  <p className="text-xs text-gray-500">{settings.invoice_notes}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  {t.thank_you}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="no-print fixed inset-0 z-[100] flex items-start justify-center bg-black/50 overflow-y-auto p-4" onClick={() => setShowEditModal(false)}>
          <div className="relative mt-8 mb-8 w-full max-w-3xl rounded-lg bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">{t.edit_title}</h2>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Customer selection */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">{t.customer}</Label>
                  <Select value={editCustomerId} onChange={(e) => { setEditCustomerId(e.target.value); setEditVehicleId("") }}>
                    <option value="">{t.walk_in}</option>
                    {editCustomers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t.vehicle}</Label>
                  <Select value={editVehicleId} onChange={(e) => setEditVehicleId(e.target.value)}>
                    <option value="">{t.no_vehicle}</option>
                    {filteredVehicles.map((v) => <option key={v.id} value={v.id}>{v.make} {v.model} ({v.plate_number})</option>)}
                  </Select>
                </div>
              </div>

              {/* Walk-in fields (shown when no customer selected) */}
              {!editCustomerId && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs">{t.walk_in_customer_name}</Label>
                    <Input value={editWalkInName} onChange={(e) => setEditWalkInName(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t.walk_in_customer_phone}</Label>
                    <Input value={editWalkInPhone} onChange={(e) => setEditWalkInPhone(e.target.value)} dir="ltr" />
                  </div>
                </div>
              )}

              {/* Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">{t.items}</Label>
                  <Button size="sm" variant="outline" onClick={addEditItem}><Plus className="h-3 w-3 ml-1" />{t.add_item}</Button>
                </div>
                {editItems.length === 0 ? (
                  <div className="text-sm text-gray-400 py-4 text-center">{t.no_items}</div>
                ) : (
                  <div className="space-y-2 divide-y divide-gray-100">
                    {editItems.map((item) => (
                      <div key={item.tempId} className="pt-2 grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs">{t.item_type}</Label>
                          <select className="flex h-8 w-full rounded-md border border-garage-border bg-white px-2 text-sm text-garage-text" value={item.item_type} onChange={(e) => updateEditItem(item.tempId, "item_type", e.target.value)}>
                            <option value="service">{t.item_type_service}</option>
                            <option value="part">{t.item_type_part}</option>
                            <option value="labor">{t.item_type_labor}</option>
                            <option value="other">{t.item_type_other}</option>
                          </select>
                        </div>
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs">{t.item_name}</Label>
                          <Input value={item.name} onChange={(e) => updateEditItem(item.tempId, "name", e.target.value)} />
                        </div>
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs">{t.item_description}</Label>
                          <Input value={item.description} onChange={(e) => updateEditItem(item.tempId, "description", e.target.value)} />
                        </div>
                        <div className="col-span-1 space-y-1">
                          <Label className="text-xs">{t.quantity}</Label>
                          <Input type="number" min="1" value={item.quantity} onChange={(e) => updateEditItem(item.tempId, "quantity", parseInt(e.target.value) || 0)} dir="ltr" />
                        </div>
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs">{t.unit_price}</Label>
                          <Input type="number" min="0" step="0.01" value={item.unit_price} onChange={(e) => updateEditItem(item.tempId, "unit_price", parseFloat(e.target.value) || 0)} dir="ltr" />
                        </div>
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs">{t.item_total}</Label>
                          <div className="text-sm font-medium text-gray-900 pt-1">{item.total.toFixed(2)}</div>
                        </div>
                        <div className="col-span-1 flex items-end pb-1">
                          <button onClick={() => removeEditItem(item.tempId)} className="text-red-500 hover:text-red-700"><X className="h-4 w-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Discount, Tax, Notes */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">{t.discount}</Label>
                  <Input type="number" min="0" step="0.01" value={editDiscount} onChange={(e) => setEditDiscount(e.target.value)} dir="ltr" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t.tax}</Label>
                  <Input type="number" min="0" step="0.01" value={editTax} onChange={(e) => setEditTax(e.target.value)} dir="ltr" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t.notes}</Label>
                <Input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
              </div>

              {/* Computed totals */}
              <div className="rounded-md bg-gray-50 p-4 space-y-1">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{t.subtotal}:</span>
                  <span>{computeEditSubtotal().toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{t.discount}:</span>
                  <span>-{(parseFloat(editDiscount) || 0).toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{t.tax}:</span>
                  <span>+{(parseFloat(editTax) || 0).toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-1">
                  <span>{t.total}:</span>
                  <span>{computeEditTotal().toFixed(2)} {cur}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2 justify-end border-t border-gray-200 px-6 py-4">
              <Button size="sm" variant="outline" onClick={() => setShowEditModal(false)}>{t.cancel}</Button>
              <Button size="sm" onClick={handleEditSave} disabled={saving}>{saving ? t.loading : t.save}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowDeleteConfirm(false)}>
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{t.delete_invoice}</h3>
            <p className="text-sm text-gray-600 mb-4">{t.delete_confirm}</p>
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(false)}>{t.cancel}</Button>
              <Button size="sm" variant="destructive" onClick={handleDelete} disabled={saving}>{saving ? t.loading : t.deactivate}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Void Confirmation */}
      {showVoidConfirm && (
        <div className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowVoidConfirm(false)}>
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{t.void_invoice}</h3>
            <p className="text-sm text-gray-600 mb-4">{t.void_confirm}</p>
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="outline" onClick={() => setShowVoidConfirm(false)}>{t.cancel}</Button>
              <Button size="sm" variant="destructive" onClick={handleVoid} disabled={saving}>{saving ? t.loading : t.deactivate}</Button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          body { background: white; margin: 0; padding: 0; }
          .no-print { display: none !important; }
          .invoice-print-area { padding: 0 !important; max-width: 100% !important; }
          .invoice-print-area > div { border: none !important; box-shadow: none !important; border-radius: 0 !important; }
          @page { margin: 1.5cm; }
          img { max-height: 80px; }
        }
      `}</style>
    </div>
  )
}
