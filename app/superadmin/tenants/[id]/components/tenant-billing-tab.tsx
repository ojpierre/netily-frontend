"use client"

import React from "react"
import { AlertOctagon, Calculator, CalendarClock, Info, ReceiptText, Users, Wifi } from "lucide-react"
import type { Tenant } from "@/lib/superadmin-api"
import { cx, fdate, Panel, Pill, StatTile, type Tone } from "./kit"

/** Metered billing cycle as returned on the tenant detail endpoint. */
type BillingCycle = {
  cycle_id: string
  status: "active" | "invoiced" | "paid" | string
  start_date: string
  end_date: string
  raw_pppoe_count: number
  snapshot_pppoe_price: string | number
  snapshot_base_fee: string | number
  snapshot_hotspot_share_pct: string | number
  hotspot_revenue_accumulated: string | number
  hotspot_share: string | number
  pppoe_charge: string | number
  total_charge: string | number
  invoice_reference?: string | null
}

const kes = (amount: string | number | null | undefined) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 2 }).format(Number(amount) || 0)

const CYCLE: Record<string, [string, Tone]> = {
  active: ["Running", "info"],
  invoiced: ["Invoiced", "warn"],
  paid: ["Paid", "good"],
}

export function TenantBillingTab({ tenant }: { tenant: Tenant & { billing_cycle_details?: BillingCycle | null } }) {
  const cycle = tenant.billing_cycle_details
  const lockedOut = tenant.status === "past_due" || tenant.status === "suspended"

  return (
    <div className="space-y-4">
      {lockedOut && (
        <div role="alert" className="flex gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4">
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold text-red-200">Dashboard access is blocked</p>
            <p className="mt-1 text-red-200/80">
              This tenant is {tenant.status === "past_due" ? "past due" : "suspended"}, so their staff cannot sign in.
              {cycle?.invoice_reference
                ? <> Access returns once invoice <span className="font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] font-semibold text-red-100">{cycle.invoice_reference}</span> is paid.</>
                : " Access returns once the outstanding balance is paid or the tenant is reactivated."}
            </p>
          </div>
        </div>
      )}

      {!cycle ? (
        <div className="flex gap-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold text-sky-100">No metered billing cycle yet</p>
            <p className="mt-1 text-sky-100/80">
              The tenant is on a trial or a fixed plan, or has not started their first metered cycle. Subscription payments are on the Overview tab.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Current cycle"
              icon={CalendarClock}
              value={<span className="text-lg">{fdate(cycle.start_date, { day: "numeric", month: "short" })} – {fdate(cycle.end_date)}</span>}
              foot={<><Pill tone={(CYCLE[cycle.status] ?? [cycle.status, "neutral"])[1]} dot>{(CYCLE[cycle.status] ?? [cycle.status])[0]}</Pill><span className="font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace]">#{cycle.cycle_id.split("-")[0]}</span></>}
            />
            <StatTile
              label="PPPoE clients billed"
              icon={Users}
              value={Number(cycle.raw_pppoe_count).toLocaleString("en-KE")}
              foot={`${kes(cycle.snapshot_pppoe_price)} per active client`}
            />
            <StatTile
              label="Hotspot revenue share"
              icon={Wifi}
              value={kes(cycle.hotspot_share)}
              foot={`${cycle.snapshot_hotspot_share_pct}% of ${kes(cycle.hotspot_revenue_accumulated)} collected`}
            />
            <StatTile
              featured
              label={cycle.status === "active" ? "Estimated total so far" : "Invoiced total"}
              icon={Calculator}
              value={kes(cycle.total_charge)}
              foot={cycle.invoice_reference
                ? <span className="flex items-center gap-1"><ReceiptText className="h-3 w-3" aria-hidden />Invoice {cycle.invoice_reference}</span>
                : "Invoice is raised when the cycle ends"}
            />
          </div>

          <Panel title="How this cycle is charged" icon={Calculator} description="The exact formula behind the invoice, so any figure can be checked.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-slate-800 bg-slate-950/40 text-left">
                    {["Component", "Rule", "Amount"].map((h, i) => (
                      <th key={h} scope="col" className={cx("px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500", i === 2 && "text-right")}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  <tr>
                    <th scope="row" className="px-5 py-3 text-left font-medium text-white">Platform base licence</th>
                    <td className="px-5 py-3 text-slate-400">Fixed monthly fee</td>
                    <td className="px-5 py-3 text-right font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] tabular-nums">{kes(cycle.snapshot_base_fee)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 text-left font-medium text-white">Active PPPoE clients</th>
                    <td className="px-5 py-3 text-slate-400">{Number(cycle.raw_pppoe_count).toLocaleString("en-KE")} clients × {kes(cycle.snapshot_pppoe_price)}</td>
                    <td className="px-5 py-3 text-right font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] tabular-nums">{kes(cycle.pppoe_charge)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-5 py-3 text-left font-medium text-white">Hotspot revenue share</th>
                    <td className="px-5 py-3 text-slate-400">{cycle.snapshot_hotspot_share_pct}% of {kes(cycle.hotspot_revenue_accumulated)}</td>
                    <td className="px-5 py-3 text-right font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] tabular-nums">{kes(cycle.hotspot_share)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-700 bg-slate-950/40">
                    <th scope="row" colSpan={2} className="px-5 py-3.5 text-left text-base font-semibold text-white">
                      {cycle.status === "active" ? "Estimated total due" : "Total due"}
                    </th>
                    <td className="px-5 py-3.5 text-right font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-base font-bold tabular-nums text-white">{kes(cycle.total_charge)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}
