"use client"

import React from "react"
import { cn } from "@/lib/utils"

export interface InvoiceBranding {
  name?: string
  logo_url?: string | null
  base_currency?: string
}

const formatCurrency = (amount: string | number, currency = "KES") => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount
  try {
    return new Intl.NumberFormat("en-KE", { style: "currency", currency }).format(num || 0)
  } catch {
    return `${currency} ${(num || 0).toFixed(2)}`
  }
}

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" }) : "—"

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft", ISSUED: "Issued", SENT: "Sent", PARTIAL: "Part paid", OVERDUE: "Overdue",
  PAID: "Paid", VOIDED: "Voided", WRITTEN_OFF: "Written off",
}

/* Paper (preview) status colours: always on white, mirrors the PDF. */
const PAPER_STATUS: Record<string, string> = {
  PAID: "#15803d", PARTIAL: "#b45309", OVERDUE: "#b91c1c", ISSUED: "#1d4ed8", SENT: "#1d4ed8",
  DRAFT: "#475569", VOIDED: "#475569", WRITTEN_OFF: "#475569",
}


/*
 * A printed-document preview that mirrors the PDF. It is a light "paper" in every app
 * theme, so every colour here is fixed (not theme tokens): body #0f172a, secondary
 * #475569 and brand #1d4ed8 all exceed 4.5:1 on white, and the header/balance bars
 * use white text on #2563eb (5.2:1) or #15803d (5.0:1).
 */
export function InvoicePaper({ invoice, branding, currency }: { invoice: any; branding: InvoiceBranding; currency: string }) {
  const total = parseFloat(invoice.total_amount || "0")
  const paid = parseFloat(invoice.amount_paid || "0")
  const balance = Math.max(0, parseFloat(invoice.balance ?? String(total - paid)))
  const status = (invoice.status || "DRAFT").toUpperCase()
  const name = branding.name || "Your company"
  const money = (v: string | number) => formatCurrency(v, currency)

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-900 shadow-sm sm:p-8 [color-scheme:light]">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {branding.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.logo_url} alt="" className="h-14 w-14 rounded object-contain" />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded bg-[#2563eb] text-2xl font-bold text-white">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-lg font-bold leading-tight text-slate-900">{name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tracking-tight text-[#1d4ed8]">INVOICE</p>
          <p className="text-xs text-slate-600">No. {invoice.invoice_number || invoice.id}</p>
          <p className="text-xs text-slate-600">Issued {formatDate(invoice.billing_date || invoice.created_at)}</p>
        </div>
      </div>
      <div className="mt-4 h-0.5 bg-[#2563eb]" />

      {/* Bill to + meta */}
      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Bill to</p>
          <p className="mt-0.5 font-bold text-slate-900">{invoice.customer_name || "—"}</p>
          {invoice.customer_code && <p className="text-slate-700">Account: {invoice.customer_code}</p>}
          {invoice.customer_phone && <p className="text-slate-700">{invoice.customer_phone}</p>}
          {invoice.customer_email && <p className="text-slate-700">{invoice.customer_email}</p>}
        </div>
        <dl className="grid grid-cols-[auto_auto] gap-x-6 rounded border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:min-w-64">
          {[
            ["Issue date", formatDate(invoice.billing_date || invoice.created_at)],
            ["Due date", formatDate(invoice.due_date)],
            ...(invoice.service_period_start && invoice.service_period_end
              ? [["Service period", `${formatDate(invoice.service_period_start)} – ${formatDate(invoice.service_period_end)}`]]
              : []),
            ...(invoice.plan_name ? [["Plan", invoice.plan_name]] : []),
          ].map(([k, v]) => (
            <React.Fragment key={k}>
              <dt className="py-1 text-slate-600">{k}</dt>
              <dd className="py-1 text-right font-semibold text-slate-900">{v}</dd>
            </React.Fragment>
          ))}
          <dt className="py-1 text-slate-600">Status</dt>
          <dd className="py-1 text-right font-bold" style={{ color: PAPER_STATUS[status] || "#475569" }}>
            {(STATUS_LABEL[status] || status).toUpperCase()}
          </dd>
        </dl>
      </div>

      {/* Items */}
      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="bg-[#2563eb] text-left text-white">
            <th className="w-8 px-3 py-2 font-semibold">#</th>
            <th className="px-3 py-2 font-semibold">Description</th>
            <th className="px-3 py-2 text-right font-semibold">Qty</th>
            <th className="px-3 py-2 text-right font-semibold">Unit price</th>
            <th className="px-3 py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {(invoice.items?.length ? invoice.items : [{ description: invoice.plan_name || "Services", quantity: 1, unit_price: invoice.subtotal || total, total: invoice.subtotal || total }]).map((item: any, i: number) => (
            <tr key={i} className="border-b border-slate-200">
              <td className="px-3 py-2 text-slate-700">{i + 1}</td>
              <td className="px-3 py-2 text-slate-900">{item.description}</td>
              <td className="px-3 py-2 text-right tabular-nums text-slate-900">{Number(item.quantity)}</td>
              <td className="px-3 py-2 text-right tabular-nums text-slate-900">{money(item.unit_price)}</td>
              <td className="px-3 py-2 text-right tabular-nums text-slate-900">{money(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="mt-4 flex justify-end">
        <dl className="w-full max-w-72 text-sm">
          <div className="flex justify-between border-b border-slate-200 py-1.5"><dt className="text-slate-700">Subtotal</dt><dd className="tabular-nums">{money(invoice.subtotal || total)}</dd></div>
          {parseFloat(invoice.tax_amount || "0") > 0 && (
            <div className="flex justify-between border-b border-slate-200 py-1.5"><dt className="text-slate-700">Tax</dt><dd className="tabular-nums">{money(invoice.tax_amount)}</dd></div>
          )}
          {parseFloat(invoice.discount_amount || "0") > 0 && (
            <div className="flex justify-between border-b border-slate-200 py-1.5"><dt className="text-slate-700">Discount</dt><dd className="tabular-nums">−{money(invoice.discount_amount)}</dd></div>
          )}
          <div className="flex justify-between border-t-2 border-slate-900 py-1.5 font-bold"><dt>Total</dt><dd className="tabular-nums">{money(total)}</dd></div>
          {paid > 0 && (
            <div className="flex justify-between py-1.5"><dt className="text-slate-700">Amount paid</dt><dd className="tabular-nums">{money(paid)}</dd></div>
          )}
          <div className={cn("mt-1 flex justify-between rounded px-3 py-2 font-bold text-white", balance <= 0 ? "bg-[#15803d]" : "bg-[#2563eb]")}>
            <dt>Balance due</dt><dd className="tabular-nums">{money(balance)}</dd>
          </div>
        </dl>
      </div>

      {invoice.notes && (
        <div className="mt-6">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Notes</p>
          <p className="mt-1 whitespace-pre-line text-slate-800">{invoice.notes}</p>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-600">
        <span>{name}</span>
        <span className="inline-flex items-center gap-1.5">
          Powered by
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/internetily-lockup.png" alt="Netily" className="h-3.5 w-auto" />
        </span>
      </div>
    </div>
  )
}

