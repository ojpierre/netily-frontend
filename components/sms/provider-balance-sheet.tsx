"use client"

// Balance drawer for tenants who send SMS through their own provider account
// (Africa's Talking, Twilio and so on). They top up with the provider, so this
// shows the live balance, a refresh, and the way to the provider's top-up page.
import Link from "next/link"
import { ArrowUpRight, RefreshCw, Server } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { SMSBalance } from "@/lib/types"

/** What the balance endpoint returns beyond the typed fields. */
export type ProviderBalance = SMSBalance & { units_remaining?: number; unit_cost?: number | string; last_updated?: string }

const PROVIDERS: Record<string, { name: string; topUpUrl?: string }> = {
  africastalking: { name: "Africa's Talking", topUpUrl: "https://account.africastalking.com" },
  twilio: { name: "Twilio", topUpUrl: "https://console.twilio.com" },
  vonage: { name: "Vonage", topUpUrl: "https://dashboard.nexmo.com" },
  infobip: { name: "Infobip", topUpUrl: "https://portal.infobip.com" },
  beem: { name: "Beem" },
  advanta: { name: "Advanta" },
  hubtel: { name: "Hubtel" },
  bytewave: { name: "Bytewave" },
  blessedtexts: { name: "BlessedTexts" },
  texin: { name: "Texin" },
  celcom: { name: "Celcom Africa" },
  talksasa: { name: "TalkSasa" },
}

/** Providers the header treats as "no own provider". */
const NOT_A_PROVIDER = new Set(["", "none", "unknown", "netily default"])

export function isOwnProviderBalance(b: ProviderBalance | null | undefined): b is ProviderBalance {
  return !!b && !NOT_A_PROVIDER.has(String(b.provider || "").toLowerCase())
}

export function providerInfo(code: string) {
  const key = code.toLowerCase()
  const known = PROVIDERS[key]
  const name = known?.name || code.charAt(0).toUpperCase() + code.slice(1)
  // "Africa's Talking" -> "AT", "TalkSasa" -> "TA".
  const words = name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean)
  const monogram = (words.length > 1 ? words.map((w) => w[0]).join("") : words[0] || "SMS").slice(0, 2).toUpperCase()
  return { name, monogram, topUpUrl: known?.topUpUrl }
}

/** null when the provider could not be reached. */
export function providerBalanceAmount(b: ProviderBalance): number | null {
  if (String(b.currency || "").toLowerCase() === "unknown") return null
  const n = Number(b.balance)
  return Number.isFinite(n) ? n : null
}

export function formatProviderMoney(amount: number, currency: string) {
  const code = /^[A-Z]{3}$/.test(currency) ? currency : "KES"
  return `${code} ${amount.toLocaleString(undefined, { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
}

interface ProviderBalanceSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  balance: ProviderBalance
  refreshing: boolean
  onRefresh: () => void
}

export function ProviderBalanceSheet({ open, onOpenChange, balance, refreshing, onRefresh }: ProviderBalanceSheetProps) {
  const info = providerInfo(String(balance.provider))
  const amount = providerBalanceAmount(balance)
  const checked = balance.last_updated ? new Date(balance.last_updated) : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-2">
            <Server className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            SMS provider balance
          </SheetTitle>
          <SheetDescription>Your messages go out through your own {info.name} account, so you top up with {info.name}.</SheetDescription>
        </SheetHeader>

        <div className="mt-6 rounded-2xl border border-dashed bg-muted/30 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-foreground text-xs font-bold text-background" aria-hidden="true">
              {info.monogram}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{info.name}</p>
              <p className="text-xs text-muted-foreground">
                {checked ? `Checked ${checked.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}` : "Live balance from your provider"}
              </p>
            </div>
          </div>

          {amount != null ? (
            <>
              <p className="mt-5 text-3xl font-extrabold tabular-nums" aria-live="polite">{formatProviderMoney(amount, String(balance.currency))}</p>
              {typeof balance.units_remaining === "number" && balance.units_remaining > 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  About <span className="font-medium text-foreground tabular-nums">{balance.units_remaining.toLocaleString()}</span> messages, estimated
                </p>
              )}
            </>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">
              We could not reach {info.name} just now. Check your API key in SMS settings, or try again.
            </p>
          )}
        </div>

        <div className="mt-4 grid gap-2">
          {info.topUpUrl ? (
            <Button asChild className="h-11">
              <a href={info.topUpUrl} target="_blank" rel="noopener noreferrer">
                Top up at {info.name}
                <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          ) : (
            <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">Top up from your {info.name} account dashboard.</p>
          )}
          <Button variant="outline" className="h-11" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            {refreshing ? "Checking balance…" : "Refresh balance"}
          </Button>
        </div>

        <div className="mt-auto border-t pt-4 text-sm text-muted-foreground">
          <p>
            Prefer prepaid units paid by M-Pesa?{" "}
            <Link href="/admin/sms?tab=notifications" className="font-medium text-primary hover:underline" onClick={() => onOpenChange(false)}>
              Switch to Netily SMS
            </Link>
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
