import { notFound } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { getTranslations } from "next-intl/server"
import { CustomerApproval } from "./customer-approval"

export default async function EstimatePublicPage({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await params
  const adminClient = createAdminClient()

  const { data: estimate } = await adminClient
    .from("estimates")
    .select("*, estimate_items(*), job_cards!inner(job_number, customers(full_name, phone), vehicles(make, model, plate_number, year))")
    .eq("public_token", token)
    .single()

  if (!estimate) notFound()

  const { data: center } = await adminClient.from("center_settings").select("center_name, logo_url").order("updated_at", { ascending: false }).limit(1).single()

  const t = await getTranslations({ locale: lang, namespace: "estimates" })
  const tc = await getTranslations({ locale: lang, namespace: "common" })

  return (
    <CustomerApproval
      estimate={estimate}
      centerName={center?.center_name || "GarageFlow"}
      lang={lang}
      translations={{
        customer_approval_title: t("customer_approval_title"),
        customer_approval_subtitle: t("customer_approval_subtitle"),
        approved_items: t("approved_items"),
        rejected_item: t("rejected_item"),
        pending_items: t("pending_items"),
        estimate_number: t("estimate_number"),
        customer_name: t("customer_name"),
        vehicle_info: t("vehicle_info"),
        item_name: t("item_name"),
        item_type: t("item_type"),
        item_type_labor: t("item_type_labor"),
        item_type_part: t("item_type_part"),
        item_type_other: t("item_type_other"),
        quantity: t("quantity"),
        unit_price: t("unit_price"),
        discount: t("discount"),
        total: t("total"),
        subtotal: t("subtotal"),
        grand_total: t("grand_total"),
        approve_all: t("approve_all"),
        approve_selected: t("approve_selected"),
        reject: t("reject"),
        approval_success: t("approval_success"),
        approval_error: t("approval_error"),
        select_items_to_approve: t("select_items_to_approve"),
        item_required: t("item_required"),
        item_recommended: t("item_recommended"),
        customer_note: t("customer_note"),
        valid_until: t("valid_until"),
        status_draft: t("status_draft"),
        status_sent: t("status_sent"),
        status_approved: t("status_approved"),
        status_rejected: t("status_rejected"),
        no_items: t("no_items"),
        loading: tc("loading"),
        save: tc("save"),
        cancel: tc("cancel"),
      }}
    />
  )
}
