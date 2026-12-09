"use client"

// The one "Buy SMS units" drawer, opened from the dashboard header and the SMS
// page. Keep pricing and the M-Pesa flow here so both entry points match.
import { useEffect, useId, useState } from "react"
import { CheckCircle2, RefreshCw, Smartphone, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { adminApi } from "@/lib/admin-api"

export const SMS_TOPUP_PACKAGES = [
  { units: 25, label: "25 units", price: 10, pricePerUnit: 0.4 },
  { units: 500, label: "500 units", price: 175, pricePerUnit: 0.35 },
  { units: 1000, label: "1,000 units", price: 300, pricePerUnit: 0.3, badge: "Popular" },
  { units: 5000, label: "5,000 units", price: 1500, pricePerUnit: 0.3, badge: "Best value" },
] as const

const CUSTOM_RATE = 0.4
const CUSTOM_MIN = 10
const PHONE_KEY = "netily.sms.topupPhone"

/** 07XXXXXXXX, 01XXXXXXXX, 7XXXXXXXX or 2547/2541XXXXXXXX. Returns 2547... or null. */
function normaliseKenyanPhone(value: string): string | null {
  const d = value.replace(/\D/g, "")
  if (/^0[17]\d{8}$/.test(d)) return `254${d.slice(1)}`
  if (/^[17]\d{8}$/.test(d)) return `254${d}`
  if (/^254[17]\d{8}$/.test(d)) return d
  return null
}

const kes = (n: number) => `KES ${n.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`

interface BuySmsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Current balance, shown at the top of the drawer. */
  balance?: number | null
  /** Called after the M-Pesa prompt is sent, so callers can refresh the balance. */
  onPurchased?: () => void
}

export function BuySmsSheet({ open, onOpenChange, balance, onPurchased }: BuySmsSheetProps) {
  const [pkgUnits, setPkgUnits] = useState<number | null>(1000)
  const [customAmount, setCustomAmount] = useState("")
  const [phone, setPhone] = useState("")
  const [touchedPhone, setTouchedPhone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState<{ units: number; phone: string } | null>(null)
  const ids = { pkg: useId(), custom: useId(), phone: useId(), phoneErr: useId() }

  // Fresh form each time it opens; remember the last M-Pesa number.
  useEffect(() => {
    if (!open) return
    setPkgUnits(1000)
    setCustomAmount("")
    setTouchedPhone(false)
    setSent(null)
    try {
      setPhone(window.localStorage.getItem(PHONE_KEY) || "")
    } catch {
      /* storage unavailable */
    }
  }, [open])

  const custom = Number(customAmount)
  const usingCustom = customAmount.trim() !== ""
  const customValid = usingCustom && Number.isFinite(custom) && custom >= CUSTOM_MIN
  const pkg = SMS_TOPUP_PACKAGES.find((p) => p.units === pkgUnits) ?? null
  const units = usingCustom ? (customValid ? Math.floor(custom / CUSTOM_RATE) : 0) : pkg?.units ?? 0
  const price = usingCustom ? (customValid ? custom : 0) : pkg?.price ?? 0
  const msisdn = normaliseKenyanPhone(phone)
  const phoneError = touchedPhone && !msisdn ? "Enter a Safaricom number, for example 0712 345 678." : ""
  // Enabled once a number is typed; validation shows on submit or blur instead of a silent disabled button.
  const canPay = units > 0 && phone.trim() !== "" && !loading

  async function pay() {
    setTouchedPhone(true)
    if (!canPay || !msisdn) return
    setLoading(true)
    try {
      await adminApi.initiateSMSTopup(units, msisdn)
      try {
        window.localStorage.setItem(PHONE_KEY, phone.trim())
      } catch {
        /* storage unavailable */
      }
      setSent({ units, phone: phone.trim() })
      onPurchased?.()
    } catch (e: any) {
      toast.error(e?.message ?? "We could not start the M-Pesa payment. Try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" aria-hidden="true" />
            Buy SMS units
          </SheetTitle>
          <SheetDescription>One unit sends one SMS page. Pay by M-Pesa and units arrive once the payment clears.</SheetDescription>
        </SheetHeader>

        {balance != null && (
          <div className="mt-5 flex items-center justify-between rounded-xl border bg-muted/40 px-4 py-3 text-sm">
            <span className="text-muted-foreground">Current balance</span>
            <span className="font-semibold tabular-nums">{Math.max(0, Math.floor(balance)).toLocaleString()} units</span>
          </div>
        )}

        {sent ? (
          <div className="mt-6 space-y-4" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-6 py-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                <Smartphone className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-base font-semibold">Check your phone</p>
              <p className="text-sm text-muted-foreground">
                We sent an M-Pesa prompt to <span className="font-medium text-foreground">{sent.phone}</span> for{" "}
                <span className="font-medium text-foreground tabular-nums">{sent.units.toLocaleString()} units</span>. Enter your PIN to pay.
                Your balance updates within a minute of payment.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => setSent(null)}>Buy more</Button>
              <Button onClick={() => onOpenChange(false)}>
                <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="mt-6 flex flex-1 flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              void pay()
            }}
          >
            <fieldset>
              <legend id={ids.pkg} className="mb-2 text-sm font-medium">Choose a bundle</legend>
              <div role="radiogroup" aria-labelledby={ids.pkg} className="grid grid-cols-2 gap-3">
                {SMS_TOPUP_PACKAGES.map((p) => {
                  const checked = !usingCustom && pkgUnits === p.units
                  return (
                    <button
                      key={p.units}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => {
                        setPkgUnits(p.units)
                        setCustomAmount("")
                      }}
                      className={`relative rounded-xl border-2 p-3.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                        checked ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
                      }`}
                    >
                      {"badge" in p && p.badge && (
                        <span className="absolute -right-2 -top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">{p.badge}</span>
                      )}
                      <span className="block text-sm font-semibold">{p.label}</span>
                      <span className="mt-1 block text-xl font-extrabold tabular-nums">{kes(p.price)}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">{p.pricePerUnit.toFixed(2)} per unit</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor={ids.custom} className="text-sm text-muted-foreground">Or enter an amount (minimum {kes(CUSTOM_MIN)})</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">KES</span>
                <Input
                  id={ids.custom}
                  type="number"
                  inputMode="decimal"
                  min={CUSTOM_MIN}
                  step="1"
                  placeholder="e.g. 50"
                  className="pl-12"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value)
                    if (e.target.value) setPkgUnits(null)
                  }}
                />
              </div>
              {usingCustom && (
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {customValid ? `${units.toLocaleString()} units at ${CUSTOM_RATE.toFixed(2)} per unit` : `The minimum is ${kes(CUSTOM_MIN)}.`}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={ids.phone}>M-Pesa phone number</Label>
              <Input
                id={ids.phone}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setTouchedPhone(true)}
                aria-invalid={!!phoneError}
                aria-describedby={phoneError ? ids.phoneErr : undefined}
              />
              {phoneError && <p id={ids.phoneErr} className="text-xs text-destructive">{phoneError}</p>}
            </div>

            <div className="mt-auto space-y-3 border-t pt-4">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">{units > 0 ? `${units.toLocaleString()} units` : "Choose a bundle"}</span>
                <span className="text-lg font-bold tabular-nums">{kes(price)}</span>
              </div>
              <Button type="submit" className="h-11 w-full" disabled={!canPay}>
                {loading ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Smartphone className="mr-2 h-4 w-4" aria-hidden="true" />}
                {loading ? "Sending prompt…" : `Pay ${kes(price)} with M-Pesa`}
              </Button>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  )
}
