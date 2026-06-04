"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Printer, Download } from "lucide-react"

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
  t: Record<string, string>
}

const statusMap: Record<string, string> = {
  unpaid: "status_unpaid",
  partial: "status_partial",
  paid: "status_paid",
  cancelled: "status_cancelled",
}

export function InvoicePrintView({ invoice, items, settings, customerData, vehicleData, lang, t }: Props) {
  const router = useRouter()
  const isRtl = lang === "ar"
  const cur = settings?.currency || "EGP"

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

  return (
    <div className={`min-h-screen bg-gray-100 ${isRtl ? "rtl" : "ltr"}`} dir={isRtl ? "rtl" : "ltr"}>
      {/* Toolbar - hidden when printing */}
      <div className="no-print sticky top-0 z-50 border-b border-gray-200 bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className={`h-4 w-4 ${isRtl ? "ml-2" : "mr-2"}`} />
            {t.back}
          </Button>
          <div className="flex gap-2">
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

      {/* Invoice content - printable area */}
      <div className="invoice-print-area mx-auto max-w-4xl p-4 sm:p-6">
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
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
