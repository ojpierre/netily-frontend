"use client"

import React, { useState, useEffect, useCallback } from "react"
import { usePathname } from "next/navigation"
import { useSubscriptionPaymentRecovery } from "@/hooks/use-subscription-payment-recovery"
import {
  ArrowRight,
  Loader2,
  LogOut,
  Phone,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Smartphone,
  ShieldAlert,
  RefreshCw,
  Clock,
  CreditCard,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { adminApi } from "@/lib/admin-api"
import { useAdminAuth } from "@/app/admin/admin-auth-context"
import { toast } from "sonner"
import type { NetilyPlan } from "@/lib/types"

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function checkDateExpired(targetDate: Date): boolean {
  if (Number.isNaN(targetDate.getTime())) return false
  return new Date() >= targetDate
}

function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "")
  if (cleaned.startsWith("0")) cleaned = "254" + cleaned.substring(1)
  else if (!cleaned.startsWith("254")) cleaned = "254" + cleaned
  return cleaned
}

function isValidKenyanPhone(phone: string): boolean {
  return /^254[17]\d{8}$/.test(formatPhoneNumber(phone))
}

function kes(amount: number | string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount
  return `KES ${(n || 0).toLocaleString()}`
}

function toMoneyNumber(value: unknown): number {
  const parsed = typeof value === "string" ? Number(value) : typeof value === "number" ? value : 0
  return Number.isFinite(parsed) ? parsed : 0
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

// ==========================================
// PAYMENT DIALOG — Hotspot-style real-time
// ==========================================

type PaymentStatus = "idle" | "sending" | "waiting" | "success" | "failed" | "timeout"
type DialogStep = "checkout" | "success" | "failed" | "timeout"

const POLL_INTERVAL_MS = 3000
const TIMEOUT_SECONDS  = 90

interface PaymentDialogProps {
  open: boolean
  isPaidSubscription: boolean
  plans: NetilyPlan[]
  plansLoading: boolean
  amountDue?: number | null
  invoiceNumber?: string | null
  billingBreakdown?: BillingBreakdown | null
  billingPeriod: "monthly" | "yearly"
  onActivated: () => void
}

interface BillingBreakdown {
  pppoeCount: number
  billablePppoe: number
  pppoeUnitPrice: number
  pppoeCharge: number
  hotspotRevenue: number
  hotspotSharePct: number
  hotspotShareAmount: number
  usageSubtotal: number
  minimumCharge: number
  minimumAdjustment: number
  invoiceAdjustmentAmount: number
  invoiceDiscountAmount: number
  totalEstimate: number
  invoiceNumber?: string | null
  billingCycleStart?: string | null
  billingCycleEnd?: string | null
}

type SubscriptionPaymentStatusResponse = Awaited<ReturnType<typeof adminApi.checkSubscriptionPaymentStatus>>

function PaymentDialog({
  open,
  isPaidSubscription,
  plans,
  plansLoading,
  amountDue,
  invoiceNumber,
  billingBreakdown,
  billingPeriod,
  onActivated,
}: PaymentDialogProps) {
  const { logout } = useAdminAuth()

  // Step / flow state
  const [step, setStep] = useState<DialogStep>("checkout")
  const [selectedPlan, setSelectedPlan] = useState<NetilyPlan | null>(null)

  // Phone input
  const [phoneNumber, setPhoneNumber] = useState(() =>
    typeof window !== "undefined" ? localStorage.getItem("mpesaPayPhone") || "" : ""
  )
  const [phoneError, setPhoneError] = useState<string | null>(null)

  // Payment state
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("idle")
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<"mpesa_stk" | "card">("mpesa_stk")
  const [cardCheckoutUrl, setCardCheckoutUrl] = useState<string | null>(null)

  useEffect(() => {
    if (step !== "success") return
    const timer = window.setTimeout(onActivated, 2200)
    return () => window.clearTimeout(timer)
  }, [step, onActivated])

  // Countdown (for the waiting state)
  const [countdown, setCountdown] = useState(TIMEOUT_SECONDS)

  useEffect(() => {
    if (!open || pendingPaymentId || paymentStatus !== "idle") return

    let cancelled = false
    const resumePendingPayment = async () => {
      try {
        const res = await adminApi.getLatestPendingSubscriptionPayment()
        if (cancelled || !res.payment?.id) return
        setPendingPaymentId(res.payment.id)
        setPaymentMethod(res.payment.payment_method === "card" ? "card" : "mpesa_stk")
        setCountdown(res.payment.payment_method === "card" ? 300 : TIMEOUT_SECONDS)
        setPaymentError(null)
        setPaymentFeedback("We found a recent payment and are checking its status.")
        setPaymentStatus("waiting")
        setStep("checkout")
      } catch {
        // No resume candidate or a transient network issue should not block checkout.
      }
    }

    resumePendingPayment()
    return () => { cancelled = true }
  }, [open, pendingPaymentId, paymentStatus])

  const refreshBillingCycleAfterPayment = useCallback(async (res?: SubscriptionPaymentStatusResponse) => {
    adminApi.invalidateSubscriptionCache()
    await Promise.allSettled([
      adminApi.getCurrentSubscription(),
      adminApi.getUsageStats(),
      res?.billing_cycle_id ? adminApi.getInvoices({ search: String(res.billing_cycle_id) }) : Promise.resolve(null),
    ])
  }, [])

  const completeSuccessfulPayment = useCallback(async (res: SubscriptionPaymentStatusResponse) => {
    adminApi.invalidateSubscriptionCache()
    if (res.subscription_activated !== true) {
      setPaymentStatus("timeout")
      setPaymentError(res.message || "Payment received. We are finishing your renewal. Check status shortly.")
      setPaymentFeedback(null)
      setStep("timeout")
      return
    }
    try { localStorage.setItem("mpesaPayPhone", phoneNumber) } catch { /* Storage may be disabled. */ }
    setPaymentStatus("success")
    setPaymentFeedback("Payment confirmed. Opening your dashboard.")
    setStep("success")
  }, [phoneNumber])

  const failPayment = useCallback((message?: string | null) => {
    setPaymentStatus("failed")
    setPaymentError(message || "Payment was not completed. Please try again.")
    setPaymentFeedback(null)
    setStep("failed")
  }, [])

  useSubscriptionPaymentRecovery(pendingPaymentId, paymentStatus === "timeout", completeSuccessfulPayment)

  const timeoutPayment = useCallback((message?: string | null) => {
    setPaymentStatus("timeout")
    setPaymentError(message || "Payment is taking longer than expected. Check its status again shortly.")
    setPaymentFeedback(null)
    setStep("timeout")
  }, [])

  // ─── Short polling window for both billing-cycle payments and trial activation ───
  useEffect(() => {
    if (paymentStatus !== "waiting" || !pendingPaymentId) return

    let settled = false
    let checking = false

    const pollPayment = async () => {
      if (settled || checking) return
      checking = true
      try {
        const res = await adminApi.checkSubscriptionPaymentStatus(pendingPaymentId)
        if (settled) return

        if (res.status === "completed") {
          settled = true
          await completeSuccessfulPayment(res)
          return
        }

        if (res.status === "failed" || res.status === "cancelled") {
          settled = true
          failPayment(res.message)
        }
      } catch {
        if (!settled) {
          setPaymentFeedback("Still checking payment status...")
        }
      } finally {
        checking = false
      }
    }

    pollPayment()
    const pollInterval = setInterval(pollPayment, POLL_INTERVAL_MS)
    const timeout = setTimeout(async () => {
      if (settled) return
      clearInterval(pollInterval)
      setPaymentFeedback("Doing one final payment check...")
      try {
        const res = await adminApi.checkSubscriptionPaymentStatus(pendingPaymentId)
        if (settled) return
        if (res.status === "completed") {
          settled = true
          await completeSuccessfulPayment(res)
          return
        }
        if (res.status === "failed" || res.status === "cancelled") {
          settled = true
          failPayment(res.message)
          return
        }
      } catch {
        /* timeout below gives the user a clear next step */
      }
      if (!settled) {
        settled = true
        timeoutPayment()
      }
    }, (paymentMethod === "card" ? 300 : TIMEOUT_SECONDS) * 1000)

    return () => {
      settled = true
      clearInterval(pollInterval)
      clearTimeout(timeout)
    }
  }, [paymentStatus, pendingPaymentId, paymentMethod, completeSuccessfulPayment, failPayment, timeoutPayment])

  // ─── Countdown timer ───
  useEffect(() => {
    if (paymentStatus !== "waiting") return

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [paymentStatus])

  // ─── Helpers ───
  const getPlanAmount = (plan: NetilyPlan | null): number => {
    if (!plan) return 0
    if (plan.is_metered) return Number(plan.base_license_fee) || Number(plan.price_monthly) || 0
    return Number(plan.price_monthly) || 0
  }

  const getPaymentAmount = (plan: NetilyPlan | null): number => {
    if (isPaidSubscription && amountDue && amountDue > 0) return amountDue
    if (isPaidSubscription) return 0
    return getPlanAmount(plan)
  }

  const isEnterprisePlan = (plan: NetilyPlan | null | undefined): boolean =>
    plan?.code === "enterprise" || plan?.name?.toLowerCase().includes("enterprise") === true

  const canPay = Boolean(
    selectedPlan &&
    (isPaidSubscription || !isEnterprisePlan(selectedPlan)) &&
    (!isPaidSubscription || getPaymentAmount(selectedPlan) > 0)
  )

  useEffect(() => {
    if (!open || plansLoading || plans.length === 0) return
    const starter = (isPaidSubscription ? plans[0] : null) || plans.find((plan) => plan.code === "starter") ||
      plans.find((plan) => !isEnterprisePlan(plan)) ||
      null
    setSelectedPlan(starter)
  }, [open, plans, plansLoading, isPaidSubscription])

  const BillingBreakdownPanel = () => {
    if (!isPaidSubscription) return null

    if (!billingBreakdown) {
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">We could not load the cycle breakdown yet.</p>
              <p className="mt-1 text-xs opacity-80">
                Please refresh once. If this remains, contact Netily Support so we can verify the invoice before payment.
              </p>
            </div>
          </div>
        </div>
      )
    }

    const cycleLabel = billingBreakdown.billingCycleStart && billingBreakdown.billingCycleEnd
      ? `${new Date(billingBreakdown.billingCycleStart).toLocaleDateString("en-KE", { day: "2-digit", month: "short" })} - ${new Date(billingBreakdown.billingCycleEnd).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" })}`
      : "Current billing cycle"

    const rows = [
      {
        label: "PPPoE footprint",
        value: kes(billingBreakdown.pppoeCharge),
        detail: `${billingBreakdown.billablePppoe || billingBreakdown.pppoeCount} users x ${kes(billingBreakdown.pppoeUnitPrice)}`,
      },
      {
        label: "Hotspot revenue share",
        value: kes(billingBreakdown.hotspotShareAmount),
        detail: `${billingBreakdown.hotspotSharePct}% of ${kes(billingBreakdown.hotspotRevenue)} collected`,
      },
      {
        label: "Usage subtotal",
        value: kes(billingBreakdown.usageSubtotal),
        detail: "PPPoE + hotspot share before minimum rule",
      },
      {
        label: "Monthly minimum adjustment",
        value: kes(billingBreakdown.minimumAdjustment),
        detail: billingBreakdown.minimumAdjustment > 0
          ? `Tops up to the ${kes(billingBreakdown.minimumCharge)} minimum`
          : `Usage surpassed the ${kes(billingBreakdown.minimumCharge)} minimum`,
      },
    ]

    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">How this bill was calculated</p>
            <p className="text-xs text-slate-500">{cycleLabel}</p>
          </div>
          <Badge variant="outline" className="w-fit max-w-full shrink-0 truncate text-[10px]">
            {invoiceNumber || billingBreakdown.invoiceNumber || "Estimate"}
          </Badge>
        </div>

        <div className="grid gap-2 md:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label} className="min-w-0 rounded-lg border border-white bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{row.label}</p>
                  <p className="mt-1 break-words text-xs text-slate-500">{row.detail}</p>
                </div>
                <p className="shrink-0 text-sm font-black text-slate-900 dark:text-white sm:text-right">{row.value}</p>
              </div>
            </div>
          ))}
        </div>

        {(billingBreakdown.invoiceAdjustmentAmount > 0 || billingBreakdown.invoiceDiscountAmount > 0) && (
          <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-100">
            {billingBreakdown.invoiceAdjustmentAmount > 0 && (
              <p>Custom support charge: <strong>{kes(billingBreakdown.invoiceAdjustmentAmount)}</strong></p>
            )}
            {billingBreakdown.invoiceDiscountAmount > 0 && (
              <p>Support-approved discount: <strong>-{kes(billingBreakdown.invoiceDiscountAmount)}</strong></p>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-col gap-1 rounded-lg bg-slate-900 px-3 py-2 text-white dark:bg-white dark:text-slate-950 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide">Total due</span>
          <span className="text-base font-black sm:text-right">{kes(amountDue || billingBreakdown.totalEstimate)}</span>
        </div>
      </div>
    )
  }

  const getFeatures = (plan: NetilyPlan): string[] => {
    if (Array.isArray(plan.features)) return plan.features as string[]
    if (typeof plan.features === "object" && plan.features !== null) {
      const f = plan.features as any
      const list: string[] = []
      if (f.sms_notifications)   list.push("SMS Notifications")
      if (f.email_notifications) list.push("Email Notifications")
      if (f.api_access)          list.push("API Access")
      if (f.custom_branding)     list.push("Custom Branding")
      if (f.white_label)         list.push("White Label")
      if (f.priority_support)    list.push("Priority Support")
      if (f.hotspot_portal)      list.push("Hotspot Portal")
      if (f.analytics_dashboard) list.push("Analytics Dashboard")
      if (f.multi_location)      list.push("Multi-Location")
      if (list.length > 0) return list
    }
    const fb: string[] = []
    if (plan.max_subscribers != null)
      fb.push(`${plan.max_subscribers === 0 ? "Unlimited" : plan.max_subscribers} subscribers`)
    if (plan.max_routers != null)
      fb.push(`${plan.max_routers === 0 ? "Unlimited" : plan.max_routers} routers`)
    fb.push(plan.is_metered ? "Metered billing" : "Fixed pricing")
    fb.push("M-Pesa Integration")
    return fb
  }

  // ─── Actions ───
  const handleSelectPlan = (plan: NetilyPlan) => {
    if (paymentStatus !== "idle") return
    setSelectedPlan(plan)
    setPaymentError(null)
    setPhoneError(null)
  }

  const handlePay = async () => {
    if (!selectedPlan || (!isPaidSubscription && isEnterprisePlan(selectedPlan))) return
    if (paymentMethod === "mpesa_stk" && !isValidKenyanPhone(phoneNumber)) {
      setPhoneError("Enter a valid Safaricom number (e.g. 0712345678)")
      return
    }
    setPhoneError(null)
    setPaymentError(null)
    setPaymentFeedback(null)
    setPaymentStatus("sending")
    const cardWindow = paymentMethod === "card" ? window.open("about:blank", "_blank") : null
    if (cardWindow) cardWindow.opener = null

    try {
      const res = await adminApi.initiateSubscriptionPayment({
        plan_id: selectedPlan.code,
        payment_method: paymentMethod,
        ...(paymentMethod === "mpesa_stk" ? { phone_number: formatPhoneNumber(phoneNumber) } : {}),
        billing_period: isPaidSubscription ? billingPeriod : "monthly",
        ...(isPaidSubscription && getPaymentAmount(selectedPlan) > 0
          ? { amount: getPaymentAmount(selectedPlan) }
          : {}),
      })
      if (paymentMethod === "card") {
        if (!res.authorization_url) throw new Error("Card checkout could not be opened.")
        setCardCheckoutUrl(res.authorization_url)
        if (cardWindow) cardWindow.location.href = res.authorization_url
      } else {
        toast.success("STK push sent. Check your phone.")
      }
      setPendingPaymentId(res.payment_id)
      setCountdown(paymentMethod === "card" ? 300 : TIMEOUT_SECONDS)
      setPaymentFeedback(paymentMethod === "card" ? "Complete your payment in the Paystack tab." : "STK sent. Enter your M-Pesa PIN to complete payment.")
      setPaymentStatus("waiting")
    } catch (err: any) {
      cardWindow?.close()
      setPaymentError(err.message || "We could not start the payment. Please try again.")
      setPaymentFeedback(null)
      setPaymentStatus("idle")
    }
  }

  const handleRetry = () => {
    setPendingPaymentId(null)
    setCardCheckoutUrl(null)
    setPaymentError(null)
    setPaymentFeedback(null)
    setPhoneError(null)
    setCountdown(TIMEOUT_SECONDS)
    setPaymentStatus("idle")
    setStep("checkout")
  }

  const handleCheckAndRefresh = async () => {
    setPaymentStatus("sending")
    setPaymentFeedback("Checking payment status...")
    try {
      if (pendingPaymentId) {
        const res = await adminApi.checkSubscriptionPaymentStatus(pendingPaymentId)
        if (res.status === "completed") {
          await completeSuccessfulPayment(res)
          return
        }
        if (res.status === "failed" || res.status === "cancelled") {
          failPayment(res.message)
          return
        }
        timeoutPayment("Payment is still processing. Check status again shortly.")
        return
      }

      await refreshBillingCycleAfterPayment()
      const subscription = await adminApi.getCurrentSubscription()

      const isNowActive =
        subscription?.status === "active" &&
        subscription?.is_trial === false &&
        subscription?.current_period_end &&
        !checkDateExpired(new Date(subscription.current_period_end))

      const trialStillValid =
        (subscription?.status === "active" || subscription?.status === "trial") &&
        subscription?.is_trial === true &&
        subscription?.trial_ends_at &&
        !checkDateExpired(new Date(subscription.trial_ends_at))

      if (isNowActive || trialStillValid) {
        onActivated()
      } else {
        toast.info(
          "Payment not confirmed yet. If you entered your PIN, please wait a moment and try again."
        )
        timeoutPayment("Payment is still pending. Please wait a moment or send a new STK push.")
      }
    } catch {
      timeoutPayment("We could not reach billing. Please check status again shortly.")
    }
  }

  const waitingSeconds = paymentMethod === "card" ? 300 : TIMEOUT_SECONDS
  const progressPct = Math.max(0, Math.min(100, ((waitingSeconds - countdown) / waitingSeconds) * 100))

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        showCloseButton={false}
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="fixed inset-x-auto bottom-auto left-1/2 right-auto top-1/2 -translate-x-1/2 -translate-y-1/2 flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-md flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-h-[92dvh] sm:max-w-md"
      >
        {step === "success" && <div aria-hidden="true" className="payment-wave" />}
        <style jsx>{`
          .payment-wave {
            position: absolute;
            z-index: 1;
            pointer-events: none;
            inset: 0;
            background: linear-gradient(135deg, #0d9488, #38bdf8 55%, #6366f1);
            animation: payment-wave-in 1.8s ease-out both;
          }
          @keyframes payment-wave-in {
            0% { clip-path: ellipse(0% 0% at 50% 100%); opacity: 1; }
            45% { clip-path: ellipse(140% 100% at 50% 100%); opacity: 1; }
            100% { clip-path: ellipse(160% 120% at 50% 100%); opacity: 0; }
          }
          @media (prefers-reduced-motion: reduce) {
            .payment-wave { animation: none; display: none; }
          }
        `}</style>
        {/* ── Header ── */}
        <div className="flex shrink-0 flex-col gap-3 border-b bg-background/95 px-4 pb-3 pt-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pt-5">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-destructive/15 dark:bg-red-950">
              <ShieldAlert className="w-5 h-5 text-destructive" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base leading-tight sm:text-lg">
                {isPaidSubscription ? "Payment Required" : "Trial Expired"}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-relaxed">
                {isPaidSubscription
                  ? "Your subscription has expired. Pay to restore access."
                  : "Your free trial has ended. Subscribe to continue."}
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="ghost" size="sm"
            onClick={() => logout()}
            className="h-8 w-fit shrink-0 px-2 text-slate-400 hover:text-destructive sm:self-center"
          >
            <LogOut className="w-4 h-4 mr-1" />
            <span className="text-xs">Logout</span>
          </Button>
        </div>

        {/* ── Body (scrollable) ── */}
        <ScrollArea className="min-h-0 flex-1 overflow-hidden overscroll-contain">
          <div className="px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5 lg:px-7">

            {/* ── UNIFIED PLAN + PAYMENT CHECKOUT ── */}
            {step === "checkout" && (
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-xs font-medium text-muted-foreground">
                    {isPaidSubscription ? "Subscription balance" : "Subscription checkout"}
                  </p>
                  <p className="mt-1 text-3xl font-bold tracking-tight">
                    {getPaymentAmount(selectedPlan) > 0 ? kes(getPaymentAmount(selectedPlan)) : "Amount unavailable"}
                  </p>
                  {invoiceNumber && <p className="mt-1 text-xs text-muted-foreground">Invoice {invoiceNumber}</p>}
                </div>

                {!isPaidSubscription && (
                  <div className="space-y-1.5">
                    <Label htmlFor="subscription-plan">Plan</Label>
                    <select id="subscription-plan" value={selectedPlan?.code || ""} disabled={plansLoading}
                      onChange={(event) => {
                        const plan = plans.find((item) => item.code === event.target.value)
                        if (plan) handleSelectPlan(plan)
                      }}
                      className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                      {!selectedPlan && <option value="">Loading plans</option>}
                      {plans.filter((plan) => !isEnterprisePlan(plan)).map((plan) => (
                        <option key={plan.id} value={plan.code}>{plan.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {paymentStatus === "idle" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2" aria-label="Payment method">
                      <Button type="button" variant={paymentMethod === "mpesa_stk" ? "default" : "outline"}
                        aria-pressed={paymentMethod === "mpesa_stk"} onClick={() => { setPaymentMethod("mpesa_stk"); setPaymentError(null) }}>
                        <Phone className="mr-2 h-4 w-4" /> M-Pesa
                      </Button>
                      <Button type="button" variant={paymentMethod === "card" ? "default" : "outline"}
                        aria-pressed={paymentMethod === "card"} onClick={() => { setPaymentMethod("card"); setPaymentError(null) }}>
                        <CreditCard className="mr-2 h-4 w-4" /> Card
                      </Button>
                    </div>
                    {paymentMethod === "mpesa_stk" ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="mpesa-phone">M-Pesa phone number</Label>
                        <Input id="mpesa-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712345678"
                          value={phoneNumber} onChange={(event) => { setPhoneNumber(event.target.value); setPhoneError(null); setPaymentError(null) }}
                          aria-invalid={Boolean(phoneError)} />
                        <p className={`text-xs ${phoneError ? "text-destructive" : "text-muted-foreground"}`}>
                          {phoneError || "You will receive an STK prompt on this phone."}
                        </p>
                      </div>
                    ) : <p className="text-sm text-muted-foreground">Complete your card payment on Paystack.</p>}
                    {paymentError && <p role="alert" className="text-sm text-destructive">{paymentError}</p>}
                    <Button className="h-11 w-full" onClick={handlePay}
                      disabled={!canPay || (paymentMethod === "mpesa_stk" && !phoneNumber.trim())}>
                      {canPay ? `Pay ${kes(getPaymentAmount(selectedPlan))}` : "Bill needs review"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                )}

                {isPaidSubscription && (
                  <details className="rounded-xl border px-3 py-2">
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground">View bill breakdown</summary>
                    <div className="mt-3"><BillingBreakdownPanel /></div>
                  </details>
                )}

                {paymentStatus === "sending" && (
                  <div className="flex items-center justify-center gap-2 rounded-xl border p-5 text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span className="text-sm">{paymentMethod === "card" ? "Opening Paystack..." : "Sending STK push..."}</span>
                  </div>
                )}

                {paymentStatus === "waiting" && (
                  <div className="space-y-3 rounded-xl border border-success/20 bg-success/10 p-5 text-center">
                    <Smartphone className="mx-auto h-8 w-8 animate-pulse text-success" />
                    <div>
                      <p className="font-semibold text-green-800 dark:text-green-200">{paymentMethod === "card" ? "Waiting for card payment" : "Approve on your phone"}</p>
                      <p className="text-xs text-success">{paymentFeedback || "Waiting for M-Pesa confirmation."}</p>
                    </div>
                    {paymentMethod === "card" && cardCheckoutUrl && (
                      <a href={cardCheckoutUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium underline">
                        Open Paystack checkout
                      </a>
                    )}
                    <div className="h-2 overflow-hidden rounded-full bg-green-200 dark:bg-success/15"><div className="h-2 rounded-full bg-success transition-all duration-1000" style={{ width: `${progressPct}%` }} /></div>
                    <p className="font-mono text-sm font-bold text-success">{formatCountdown(countdown)} remaining</p>
                  </div>
                )}
              </div>
            )}

            {/* ── STEP: SUCCESS ── */}
            {step === "success" && (
              <div className="relative z-10 text-center py-8 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-success/15 dark:bg-green-950 flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-success" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Payment confirmed</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Your subscription is active. Opening your dashboard.
                  </p>
                  {selectedPlan && (
                    <p className="text-xs text-slate-400 mt-1">
                      Plan: <span className="font-semibold">{selectedPlan.name}</span> —{" "}
                      {kes(getPaymentAmount(selectedPlan))}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Opening dashboard...
                </div>
                <Button className="bg-primary hover:bg-primary" onClick={onActivated}>
                  Continue to Dashboard
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}

            {/* ── STEP: TIMEOUT ── */}
            {step === "timeout" && (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-warning/15 dark:bg-amber-950 flex items-center justify-center">
                  <Clock className="w-10 h-10 text-warning" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Payment status</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {paymentError || "Payment is taking longer than expected."}
                    {" "}Check the status before starting another payment.
                  </p>
                </div>
                <div className="flex flex-col gap-2 max-w-xs mx-auto">
                  <Button className="bg-primary hover:bg-primary" disabled={paymentStatus === "sending"} onClick={handleCheckAndRefresh}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    {paymentStatus === "sending" ? "Checking..." : "Check Status"}
                  </Button>
                  <Button variant="outline" onClick={handleRetry}>
                    <Phone className="w-4 h-4 mr-2" />
                    {paymentMethod === "card" ? "Back to checkout" : "Send New STK"}
                  </Button>
                </div>
              </div>
            )}

            {/* ── STEP: FAILED ── */}
            {step === "failed" && (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-destructive/15 dark:bg-red-950 flex items-center justify-center">
                  <XCircle className="w-10 h-10 text-destructive" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Payment failed</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {paymentError || "Could not process payment. Please try again."}
                  </p>
                </div>
                <div className="flex flex-col gap-2 max-w-xs mx-auto">
                  <Button className="bg-success hover:bg-green-700 text-white" onClick={handleRetry}>
                    <Phone className="w-4 h-4 mr-2" />
                    Try Again
                  </Button>
                  <Button variant="outline" onClick={() => setStep("checkout")}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to checkout
                  </Button>
                </div>
              </div>
            )}

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

// ==========================================
// MAIN GUARD COMPONENT
// ==========================================

export function TrialGuard({ children, trialDays = 14 }: { children: React.ReactNode; trialDays?: number }) {
  const [isExpired, setIsExpired] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [subscriptionType, setSubscriptionType] = useState<"trial" | "active" | null>(null)
  const [realPlans, setRealPlans] = useState<NetilyPlan[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [cycleAmountDue, setCycleAmountDue] = useState<number | null>(null)
  const [cycleInvoiceNumber, setCycleInvoiceNumber] = useState<string | null>(null)
  const [billingBreakdown, setBillingBreakdown] = useState<BillingBreakdown | null>(null)
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly")
  const pathname = usePathname()

  const allowedPaths = [
    "/admin/login",
    "/admin/selfie",
  ]

  useEffect(() => {
    let active = true

    const checkTrial = async () => {
      if (typeof window === "undefined") return

      try {
        // Fetch plans and subscription in parallel for faster load
        const [plansData, subscription] = await Promise.all([
          adminApi.getNetilyPlans().catch(() => []),
          adminApi.getCurrentSubscription().catch(() => null),
        ])

        if (!active) return

        const plansArray = Array.isArray(plansData) ? plansData : ((plansData as any)?.results || [])
        setBillingPeriod(subscription?.billing_period === "yearly" ? "yearly" : "monthly")
        setPlansLoading(false)

        if (!subscription || !subscription.status) {
          // Unknown subscription state should not block an active tenant.
          // Transient request failures can happen during route transitions; only
          // show the wall when the API positively reports an expired subscription.
          setIsExpired(false)
          setSubscriptionType(null)
          setCycleAmountDue(null)
          setCycleInvoiceNumber(null)
          setBillingBreakdown(null)
          setIsChecking(false)
          return
        }

        // Perpetual workspaces (e.g. demo) never show the payment wall.
        if (subscription.never_expires) {
          setIsExpired(false)
          setSubscriptionType("active")
          setCycleAmountDue(null)
          setCycleInvoiceNumber(null)
          setBillingBreakdown(null)
          setIsChecking(false)
          return
        }

        // Store trial start for countdown display
        if (subscription.trial_ends_at) {
          const trialEndDate = new Date(subscription.trial_ends_at)
          const trialStartDate = new Date(trialEndDate.getTime() - (trialDays * 24 * 60 * 60 * 1000))
          localStorage.setItem("trialStartDate", trialStartDate.toISOString())
        } else if (subscription.current_period_start) {
          localStorage.setItem("trialStartDate", subscription.current_period_start)
        }

        const checkoutPlans = plansArray
          .filter((plan: NetilyPlan) => plan.is_active !== false)
          .filter((plan: NetilyPlan) => plan.code === "starter" || plan.code === "enterprise")
          .sort((a: NetilyPlan, b: NetilyPlan) => (a.code === "starter" ? -1 : b.code === "starter" ? 1 : 0))
        setRealPlans(subscription.is_trial === false && subscription.plan
          ? [subscription.plan]
          : (checkoutPlans.length ? checkoutPlans : plansArray).filter((plan: NetilyPlan) => plan.code !== "enterprise"))

        const buildBillingBreakdown = (usageData: any): BillingBreakdown | null => {
          if (!usageData) return null

          const usageSubtotal = toMoneyNumber(usageData.usage_subtotal)
          const totalEstimate = toMoneyNumber(usageData.invoice_total_estimate ?? usageData.total_estimate)
          const pppoeCount = toMoneyNumber(usageData.pppoe_count ?? usageData.current_subscribers)
          const billablePppoe = toMoneyNumber(usageData.billable_pppoe ?? usageData.pppoe_count ?? usageData.current_subscribers)
          const hotspotRevenue = toMoneyNumber(usageData.hotspot_revenue_accrued)
          const hasBillingSignal = Boolean(
            usageData.billing_cycle_id ||
            usageSubtotal > 0 ||
            pppoeCount > 0 ||
            hotspotRevenue > 0 ||
            usageData.invoice_number
          )

          if (!hasBillingSignal) return null

          return {
            pppoeCount,
            billablePppoe,
            pppoeUnitPrice: toMoneyNumber(usageData.pppoe_unit_price ?? (subscription.plan as any)?.pppoe_unit_price ?? 25),
            pppoeCharge: toMoneyNumber(usageData.pppoe_charge),
            hotspotRevenue,
            hotspotSharePct: toMoneyNumber(usageData.hotspot_revenue_share_pct ?? usageData.hotspot_share_pct ?? (subscription.plan as any)?.hotspot_revenue_share_pct ?? 3),
            hotspotShareAmount: toMoneyNumber(usageData.hotspot_revenue_share_amount ?? usageData.hotspot_share_amount),
            usageSubtotal,
            minimumCharge: toMoneyNumber(usageData.minimum_charge ?? (subscription.plan as any)?.base_license_fee ?? 500),
            minimumAdjustment: toMoneyNumber(
              usageData.minimum_adjustment ??
              Math.max(
                toMoneyNumber(usageData.minimum_charge ?? (subscription.plan as any)?.base_license_fee ?? 500) - usageSubtotal,
                0
              )
            ),
            invoiceAdjustmentAmount: toMoneyNumber(usageData.invoice_adjustment_amount),
            invoiceDiscountAmount: toMoneyNumber(usageData.invoice_discount_amount),
            totalEstimate: totalEstimate > 0
              ? totalEstimate
              : Math.max(
                usageSubtotal,
                toMoneyNumber(usageData.minimum_charge ?? (subscription.plan as any)?.base_license_fee ?? 500)
              ),
            invoiceNumber: usageData.invoice_number || null,
            billingCycleStart: usageData.billing_cycle_start || null,
            billingCycleEnd: usageData.billing_cycle_end || null,
          }
        }

        const buildBreakdownFromInvoice = (invoice: any, fallback: BillingBreakdown | null): BillingBreakdown | null => {
          if (!invoice) return fallback
          const items = Array.isArray(invoice.items) ? invoice.items : []
          const findItem = (matcher: RegExp) =>
            items.find((item: any) => matcher.test(String(item?.description || item?.service_type || "")))

          const pppoeItem = findItem(/pppoe/i)
          const hotspotItem = findItem(/hotspot/i)
          const minimumItem = findItem(/minimum/i)
          const adjustmentItem = findItem(/custom|manual|support|adjustment/i)

          const totalEstimate = toMoneyNumber(invoice.total_amount ?? invoice.amount ?? fallback?.totalEstimate)
          const pppoeCharge = toMoneyNumber(pppoeItem?.total ?? fallback?.pppoeCharge)
          const hotspotShareAmount = toMoneyNumber(hotspotItem?.total ?? fallback?.hotspotShareAmount)
          const minimumAdjustment = toMoneyNumber(minimumItem?.total ?? fallback?.minimumAdjustment)
          const usageSubtotal = pppoeCharge + hotspotShareAmount

          return {
            pppoeCount: toMoneyNumber(pppoeItem?.quantity ?? fallback?.pppoeCount),
            billablePppoe: toMoneyNumber(pppoeItem?.quantity ?? fallback?.billablePppoe),
            pppoeUnitPrice: toMoneyNumber(pppoeItem?.unit_price ?? fallback?.pppoeUnitPrice),
            pppoeCharge,
            hotspotRevenue: fallback?.hotspotRevenue ?? 0,
            hotspotSharePct: fallback?.hotspotSharePct ?? toMoneyNumber((subscription.plan as any)?.hotspot_revenue_share_pct ?? 3),
            hotspotShareAmount,
            usageSubtotal: usageSubtotal > 0 ? usageSubtotal : fallback?.usageSubtotal ?? 0,
            minimumCharge: fallback?.minimumCharge ?? toMoneyNumber((subscription.plan as any)?.base_license_fee ?? 500),
            minimumAdjustment,
            invoiceAdjustmentAmount: toMoneyNumber(adjustmentItem?.total ?? fallback?.invoiceAdjustmentAmount),
            invoiceDiscountAmount: toMoneyNumber(invoice.discount_amount ?? fallback?.invoiceDiscountAmount),
            totalEstimate,
            invoiceNumber: invoice.invoice_number || fallback?.invoiceNumber || null,
            billingCycleStart: invoice.service_period_start || invoice.period_start || fallback?.billingCycleStart || null,
            billingCycleEnd: invoice.service_period_end || invoice.period_end || fallback?.billingCycleEnd || null,
          }
        }

        const resolveCycleAmountDue = async () => {
          try {
            const [usageData, invoicesData] = await Promise.all([
              adminApi.getUsageStats().catch(() => null),
              adminApi.getInvoices({ search: "NET-BILL" }).catch(() => null),
            ])
            const breakdown = buildBillingBreakdown(usageData as any)
            setBillingBreakdown(breakdown)

            const invoices = Array.isArray((invoicesData as any)?.results)
              ? (invoicesData as any).results
              : []
            const payableInvoice = invoices.find((invoice: any) =>
              ["pending", "issued", "sent", "overdue", "partial", "draft"].includes(String(invoice?.status || "").toLowerCase())
            )

            if (payableInvoice) {
              const detailedInvoice = payableInvoice.id
                ? await adminApi.getInvoice(Number(payableInvoice.id)).catch(() => payableInvoice)
                : payableInvoice
              const invoiceBreakdown = buildBreakdownFromInvoice(detailedInvoice, breakdown)
              setBillingBreakdown(invoiceBreakdown)
              const balance = toMoneyNumber(
                detailedInvoice.balance_due ??
                detailedInvoice.balance ??
                detailedInvoice.total_amount ??
                detailedInvoice.amount
              )
              const paid = toMoneyNumber(detailedInvoice.amount_paid)
              const total = toMoneyNumber(detailedInvoice.total_amount ?? detailedInvoice.amount)
              const due = balance > 0 ? balance : Math.max(total - paid, 0)
              if (due > 0) {
                setCycleAmountDue(due)
                setCycleInvoiceNumber(detailedInvoice.invoice_number || null)
                return
              }
            }

            const usageEstimate = toMoneyNumber(
              (usageData as any)?.invoice_total_estimate ??
              (usageData as any)?.total_estimate
            )
            if (usageEstimate > 0 && breakdown) {
              setCycleAmountDue(usageEstimate)
              setCycleInvoiceNumber((usageData as any)?.invoice_number || null)
              return
            }

            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
          } catch {
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
          }
        }

        const s = subscription.status
        const paidPeriodActive = Boolean(
          subscription.current_period_end &&
          !checkDateExpired(new Date(subscription.current_period_end))
        )
        const convertedOrPaid = subscription.is_trial === false || paidPeriodActive

        // ── ACTIVE / PAID SUBSCRIPTION ──
        if (s === "active" || convertedOrPaid) {
          localStorage.setItem("subscriptionStatus", "active")
          setSubscriptionType(convertedOrPaid ? "active" : "trial")

          // FIX: For converted paid subscriptions (is_trial === false), ignore trial_ends_at
          // entirely — it will always be in the past and is irrelevant for paid accounts.
          // Only current_period_end determines if the paid period has expired.
          if (convertedOrPaid) {
            if (subscription.current_period_end) {
              const expired = checkDateExpired(new Date(subscription.current_period_end))
              setIsExpired(expired)
              if (expired) {
                await resolveCycleAmountDue()
              } else {
                setCycleAmountDue(null)
                setCycleInvoiceNumber(null)
                setBillingBreakdown(null)
              }
              if (!expired) {
                localStorage.setItem("subscriptionExpiry", subscription.current_period_end)
              }
            } else {
              setIsExpired(false)
            }
            setIsChecking(false)
            return
          }

          // Still on active trial (is_trial === true, status === "active")
          if (subscription.trial_expired === true) {
            setIsExpired(true)
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
            setIsChecking(false)
            return
          }

          if (subscription.trial_ends_at && checkDateExpired(new Date(subscription.trial_ends_at))) {
            setIsExpired(true)
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
            setIsChecking(false)
            return
          }

          if (subscription.current_period_end) {
            const expired = checkDateExpired(new Date(subscription.current_period_end))
            setIsExpired(expired)
            if (!expired) {
              localStorage.setItem("subscriptionExpiry", subscription.current_period_end)
              setCycleAmountDue(null)
              setCycleInvoiceNumber(null)
              setBillingBreakdown(null)
            }
          } else {
            setIsExpired(false)
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
          }

          setIsChecking(false)
          return
        }

        // ── TRIAL ──
        if (s === "trial" || s === "trialing") {
          localStorage.setItem("subscriptionStatus", "trial")
          setSubscriptionType("trial")

          if (subscription.trial_expired === true) {
            setIsExpired(true)
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
          } else if (subscription.trial_ends_at) {
            setIsExpired(checkDateExpired(new Date(subscription.trial_ends_at)))
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
          } else {
            setIsExpired(false)
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
          }

          setIsChecking(false)
          return
        }

        // ── EXPIRED / CANCELLED / PAST_DUE ──
        if (["expired", "cancelled", "past_due"].includes(s)) {
          setIsExpired(true)
          setSubscriptionType(subscription.is_trial === false ? "active" : "trial")
          if (subscription.is_trial === false) {
            await resolveCycleAmountDue()
          } else {
            setCycleAmountDue(null)
            setCycleInvoiceNumber(null)
            setBillingBreakdown(null)
          }
          setIsChecking(false)
          return
        }

        // Unknown status — allow through
        setIsExpired(false)
        setCycleAmountDue(null)
        setCycleInvoiceNumber(null)
        setBillingBreakdown(null)
        setIsChecking(false)
      } catch (error) {
        console.error("TrialGuard error:", error)
        if (!active) return
        setPlansLoading(false)
        setIsExpired(false)
        setSubscriptionType(null)
        setCycleAmountDue(null)
        setCycleInvoiceNumber(null)
        setBillingBreakdown(null)
        setIsChecking(false)
      }
    }

    checkTrial()
    const interval = setInterval(checkTrial, 5 * 60 * 1000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [trialDays])

  // ✅ FIXED: Replaced hardcoded bg-slate-50 with theme-aware bg-background
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (allowedPaths.some((path) => pathname?.startsWith(path))) {
    return <>{children}</>
  }

  if (isExpired) {
    return (
      <>
        {children}
        <PaymentDialog
          open={true}
          isPaidSubscription={subscriptionType === "active"}
          plans={realPlans}
          plansLoading={plansLoading}
          amountDue={cycleAmountDue}
          invoiceNumber={cycleInvoiceNumber}
          billingBreakdown={billingBreakdown}
          billingPeriod={billingPeriod}
          onActivated={() => setIsExpired(false)}
        />
      </>
    )
  }

  return <>{children}</>
}

export default TrialGuard
