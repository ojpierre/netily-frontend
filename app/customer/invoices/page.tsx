"use client"

import { Suspense, useCallback, useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Receipt,
  Smartphone,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MpesaPaymentModal } from "@/components/mpesa-payment-modal"
import { InvoiceStatusChip } from "@/components/customer-portal/invoice-status"
import { customerApi, type PortalInvoice, type PortalInvoiceDetail, type PortalInvoiceList } from "@/lib/customer-api"
import { useCustomerPaymentLocale } from "@/hooks/use-customer-payment-locale"
import { formatPaymentAmount } from "@/lib/tenant-locale"
import { cn } from "@/lib/utils"

type Filter = "all" | "open" | "paid"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Unpaid" },
  { value: "paid", label: "Paid" },
]

function fmtDate(value?: string | null) {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })
}

export default function CustomerInvoicesPage() {
  return (
    <Suspense fallback={<InvoicesSkeleton />}>
      <InvoicesView />
    </Suspense>
  )
}

function InvoicesView() {
  const { locale } = useCustomerPaymentLocale()
  const money = (v: string | number) => formatPaymentAmount(v, locale.currency)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [filter, setFilter] = useState<Filter>("all")
  const [data, setData] = useState<PortalInvoiceList | null>(null)
  const [rows, setRows] = useState<PortalInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const [openId, setOpenId] = useState<number | null>(null)
  const [payTarget, setPayTarget] = useState<{ id: number; number: string; balance: string } | null>(null)

  const load = useCallback(async (f: Filter, page = 1) => {
    const res = await customerApi.getInvoices(page, f === "all" ? undefined : f)
    setData(res)
    setRows((prev) => (page === 1 ? res.results : [...prev, ...res.results]))
  }, [])

  useEffect(() => {
    if (!localStorage.getItem("customerToken")) {
      router.push("/customer/login")
      return
    }
    setLoading(true)
    load(filter)
      .catch((err: Error) => {
        if (err.message?.includes("401") || /credentials|token/i.test(err.message || "")) router.push("/customer/login")
        else toast.error(err.message || "Could not load your invoices")
      })
      .finally(() => setLoading(false))
  }, [filter, load, router])

  // Deep link from SMS / email / notifications: /customer/invoices?invoice=42
  useEffect(() => {
    const id = Number(searchParams.get("invoice"))
    if (Number.isInteger(id) && id > 0) setOpenId(id)
  }, [searchParams])

  const openInvoice = (id: number) => {
    setOpenId(id)
    router.replace(`${pathname}?invoice=${id}`, { scroll: false })
  }
  const closeInvoice = () => {
    setOpenId(null)
    router.replace(pathname, { scroll: false })
  }

  const refresh = async () => {
    await load(filter)
  }

  const summary = data?.summary
  const outstanding = Number(summary?.outstanding || 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your bills, what&apos;s due and everything you&apos;ve paid.</p>
      </div>

      {/* Summary */}
      {loading && !data ? (
        <Skeleton className="h-36 w-full rounded-2xl" />
      ) : summary && outstanding > 0 ? (
        <Card className="overflow-hidden rounded-2xl p-0">
          <div className="grid gap-0 sm:grid-cols-[1.2fr_1fr]">
            <div className="p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Amount due</p>
              <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{money(summary.outstanding)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {summary.open_count} unpaid invoice{summary.open_count === 1 ? "" : "s"}
                {summary.overdue_count > 0 && (
                  <span className="font-semibold text-foreground">
                    {" "}· <span className="inline-flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />{summary.overdue_count} overdue</span>
                  </span>
                )}
              </p>
            </div>
            {summary.next_due && (
              <div className="flex flex-col justify-between gap-4 border-t border-border bg-muted/40 p-5 sm:border-l sm:border-t-0 sm:p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {summary.next_due.status === "OVERDUE" ? "Pay first" : "Next due"}
                  </p>
                  <p className="mt-1 font-semibold">{summary.next_due.invoice_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {money(summary.next_due.balance)} · due {fmtDate(summary.next_due.due_date)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => setPayTarget({ id: summary.next_due!.id, number: summary.next_due!.invoice_number, balance: summary.next_due!.balance })}
                  >
                    <Smartphone className="mr-2 h-4 w-4" /> Pay now
                  </Button>
                  <Button variant="outline" onClick={() => openInvoice(summary.next_due!.id)}>
                    View
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      ) : data ? (
        <Card className="flex items-center gap-4 rounded-2xl p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/15">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">You&apos;re all paid up</p>
            <p className="text-sm text-muted-foreground">
              {Number(summary?.paid_total || 0) > 0 ? `${money(summary!.paid_total)} paid so far. Thank you!` : "New invoices will show up here."}
            </p>
          </div>
        </Card>
      ) : null}

      {/* Filters */}
      <div role="tablist" aria-label="Filter invoices" className="inline-flex rounded-xl border border-border bg-muted/50 p-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              filter === f.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <InvoicesSkeleton rowsOnly />
      ) : rows.length === 0 ? (
        <Card className="rounded-2xl p-10 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="font-semibold">{filter === "all" ? "No invoices yet" : filter === "open" ? "Nothing to pay" : "No paid invoices yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Invoices from your provider will appear here.</p>
        </Card>
      ) : (
        <Card className="divide-y divide-border overflow-hidden rounded-2xl p-0">
          {rows.map((inv) => (
            <button
              key={inv.id}
              onClick={() => openInvoice(inv.id)}
              className={cn(
                "group flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-muted/50 focus:outline-none focus-visible:bg-muted/60 sm:px-5",
                inv.status === "OVERDUE" && "border-l-4 border-l-destructive",
              )}
            >
              <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:flex">
                <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{inv.invoice_number}</span>
                  {inv.is_new && (
                    <span className="rounded-full bg-primary px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-primary-foreground">New</span>
                  )}
                </span>
                <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                  {inv.plan_name ? `${inv.plan_name} · ` : ""}
                  {inv.status === "PAID" ? `Paid ${fmtDate(inv.paid_at)}` : `Due ${fmtDate(inv.due_date)}`}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="font-semibold tabular-nums">{money(inv.is_payable ? inv.balance : inv.total_amount)}</span>
                <InvoiceStatusChip status={inv.status} />
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          ))}
        </Card>
      )}

      {data && data.current_page < data.total_pages && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={loadingMore}
            onClick={async () => {
              setLoadingMore(true)
              try {
                await load(filter, data.current_page + 1)
              } finally {
                setLoadingMore(false)
              }
            }}
          >
            {loadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Show older invoices
          </Button>
        </div>
      )}

      <InvoiceSheet
        invoiceId={openId}
        onClose={closeInvoice}
        onPay={(inv) => setPayTarget({ id: inv.id, number: inv.invoice_number, balance: inv.balance })}
        money={money}
      />

      {payTarget && (
        <MpesaPaymentModal
          open={!!payTarget}
          onClose={() => setPayTarget(null)}
          planId={0}
          planName={`invoice ${payTarget.number}`}
          amount={payTarget.balance}
          billingPeriod="once"
          invoiceId={payTarget.id}
          onSuccess={() => {
            toast.success("Payment received. Thank you!")
            refresh()
          }}
        />
      )}
    </div>
  )
}

function InvoiceSheet({
  invoiceId,
  onClose,
  onPay,
  money,
}: {
  invoiceId: number | null
  onClose: () => void
  onPay: (inv: PortalInvoiceDetail) => void
  money: (v: string | number) => string
}) {
  const [inv, setInv] = useState<PortalInvoiceDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!invoiceId) return
    setInv(null)
    setError(null)
    customerApi
      .getInvoice(invoiceId)
      .then(setInv)
      .catch((e: Error) => setError(e.message || "Could not open this invoice"))
  }, [invoiceId])

  const download = async () => {
    if (!inv) return
    setDownloading(true)
    try {
      await customerApi.downloadInvoicePdf(inv.id, inv.invoice_number)
    } catch (e: any) {
      toast.error(e.message || "Download failed")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Sheet open={!!invoiceId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border p-5 text-left">
          <SheetTitle className="flex flex-wrap items-center gap-2">
            {inv?.invoice_number ?? "Invoice"}
            {inv && <InvoiceStatusChip status={inv.status} />}
          </SheetTitle>
          <SheetDescription>{inv ? `Issued ${fmtDate(inv.billing_date)}` : "Loading…"}</SheetDescription>
        </SheetHeader>

        {error ? (
          <div className="p-5 text-sm text-destructive">{error}</div>
        ) : !inv ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <div className="space-y-6 p-5">
            {/* Amount + actions */}
            <div className="rounded-2xl border border-border bg-muted/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {inv.is_payable ? "Balance due" : inv.status === "PAID" ? "Paid in full" : "Total"}
              </p>
              <p className="mt-1 text-3xl font-bold tabular-nums">{money(inv.is_payable ? inv.balance : inv.total_amount)}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                {inv.status === "PAID" ? (
                  <><CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> Paid {fmtDate(inv.paid_at)}</>
                ) : (
                  <><CalendarClock className="h-4 w-4" aria-hidden="true" />
                    {inv.status === "OVERDUE" ? <span className="font-semibold text-foreground">{inv.overdue_days} days overdue · was due {fmtDate(inv.due_date)}</span> : `Due ${fmtDate(inv.due_date)}`}
                  </>
                )}
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {inv.is_payable && (
                  <Button className="flex-1" onClick={() => onPay(inv)}>
                    <Smartphone className="mr-2 h-4 w-4" /> Pay {money(inv.balance)}
                  </Button>
                )}
                <Button variant="outline" className={inv.is_payable ? "" : "flex-1"} onClick={download} disabled={downloading}>
                  {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}PDF
                </Button>
              </div>
            </div>

            {/* Items */}
            <section aria-labelledby="inv-items">
              <h3 id="inv-items" className="mb-2 text-sm font-semibold">What you&apos;re paying for</h3>
              <div className="divide-y divide-border rounded-xl border border-border">
                {inv.items.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">{inv.plan_name || "Internet service"}</p>
                ) : (
                  inv.items.map((it, i) => (
                    <div key={i} className="flex items-start justify-between gap-3 p-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium">{it.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {it.quantity !== 1 ? `${it.quantity} × ${money(it.unit_price)}` : ""}
                          {it.service_period_start && it.service_period_end ? `${it.quantity !== 1 ? " · " : ""}${fmtDate(it.service_period_start)} – ${fmtDate(it.service_period_end)}` : ""}
                        </p>
                      </div>
                      <p className="shrink-0 font-medium tabular-nums">{money(it.total)}</p>
                    </div>
                  ))
                )}
              </div>
              <dl className="mt-3 space-y-1.5 text-sm">
                {Number(inv.discount_amount) > 0 && (
                  <Row label="Discount" value={`− ${money(inv.discount_amount)}`} />
                )}
                {Number(inv.tax_amount) > 0 && <Row label="Tax" value={money(inv.tax_amount)} />}
                <Row label="Total" value={money(inv.total_amount)} strong />
                {Number(inv.amount_paid) > 0 && <Row label="Paid" value={`− ${money(inv.amount_paid)}`} />}
                {inv.is_payable && <Row label="Balance due" value={money(inv.balance)} strong />}
              </dl>
            </section>

            {/* How to pay */}
            {inv.is_payable && inv.pay_instructions.length > 0 && (
              <section aria-labelledby="inv-pay">
                <h3 id="inv-pay" className="mb-2 text-sm font-semibold">Other ways to pay</h3>
                <dl className="space-y-1.5 rounded-xl border border-border p-3 text-sm">
                  {inv.pay_instructions.map((p) => (
                    <Row key={p.label} label={p.label} value={p.value} mono />
                  ))}
                </dl>
              </section>
            )}

            {/* Payments */}
            {inv.payments.length > 0 && (
              <section aria-labelledby="inv-payments">
                <h3 id="inv-payments" className="mb-2 text-sm font-semibold">Payments</h3>
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {inv.payments.map((p, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <Receipt className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block font-medium">{fmtDate(p.date)}</span>
                          <span className="block truncate text-xs text-muted-foreground">{[p.method, p.reference].filter(Boolean).join(" · ")}</span>
                        </span>
                      </span>
                      <span className="shrink-0 font-medium tabular-nums">{money(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {inv.notes && (
              <section>
                <h3 className="mb-1 text-sm font-semibold">Notes</h3>
                <p className="whitespace-pre-line text-sm text-muted-foreground">{inv.notes}</p>
              </section>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, value, strong, mono }: { label: string; value: string; strong?: boolean; mono?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong && "border-t border-border pt-1.5 font-semibold")}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className={cn("text-right tabular-nums", mono && "break-all font-semibold")}>{value}</dd>
    </div>
  )
}

function InvoicesSkeleton({ rowsOnly }: { rowsOnly?: boolean }) {
  return (
    <div className="space-y-3">
      {!rowsOnly && <Skeleton className="h-8 w-40" />}
      {!rowsOnly && <Skeleton className="h-36 w-full rounded-2xl" />}
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  )
}
