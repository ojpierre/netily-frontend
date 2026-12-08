/*
 * Iterative Billing: single source of truth for every comparison that mentions it.
 *
 * Rules for editing this file:
 * - Only state what Iterative publishes. Anything we cannot verify stays out, or
 *   becomes a question the reader can ask Iterative (see `questions`).
 * - Update `checkedOn` whenever you re-verify. Re-check prices every quarter.
 * - Netily figures come from lib/sales-assistant-knowledge.ts (PRICING), so a
 *   price change there updates this comparison too.
 */
import { PRICING } from "@/lib/sales-assistant-knowledge"

export const ITERATIVE = {
  name: "Iterative Billing",
  site: "https://iterativebilling.com",
  pricingUrl: "https://iterativebilling.com/pricing",
  checkedOn: "2026-12-08",
  checkedOnLabel: "8 December 2026",
  /** Published Kenya pricing, effective 1 October 2026. */
  pricing: {
    perCustomer: 15, // KSh per active PPPoE or static-IP customer per month
    capUpTo500: 5_000, // monthly cap for up to 500 customers
    capUpTo1000: 10_000, // monthly cap for up to 1,000 customers
    monthlyMinimum: 1_000,
    hotspotPercent: 2, // of hotspot revenue collected
    hotspotCap: 3_000,
    accountFee: 1_000, // one-time, after the trial
    trialDays: 3,
  },
  /** What Iterative publicly offers, in their words where possible. */
  publishes: [
    "Operator app on iPhone and Android",
    "Subscriber self-care app on Google Play",
    "Billing for PPPoE, static IP and hotspot customers",
    "Routers and hotspot sites are not metered separately",
  ],
} as const

export const NETILY = {
  perCustomer: PRICING.perPppoe,
  monthlyMinimum: PRICING.monthlyMinimum,
  hotspotPercent: PRICING.hotspotPercent,
  activation: PRICING.activation,
  trialDays: PRICING.trialDays,
} as const

/** Iterative's monthly bill for N active PPPoE/static customers, before hotspot. Null above 1,000 (not published). */
export function iterativeMonthly(customers: number): number | null {
  const p = ITERATIVE.pricing
  const raw = customers * p.perCustomer
  let fee: number
  if (customers <= 500) fee = Math.min(raw, p.capUpTo500)
  else if (customers <= 1000) fee = Math.min(raw, p.capUpTo1000)
  else return null
  return Math.max(fee, p.monthlyMinimum)
}

/** Internetily's monthly bill for N billable PPPoE customers, before hotspot. */
export function netilyMonthly(customers: number): number {
  return Math.max(customers * NETILY.perCustomer, NETILY.monthlyMinimum)
}

/** Subscriber count where both cost the same (below it Internetily is cheaper). */
export const PRICE_CROSSOVER = Math.ceil(ITERATIVE.pricing.monthlyMinimum / NETILY.perCustomer)

export const COMPARISON_SIZES = [20, 40, 100, 250, 500, 1000] as const

/**
 * Questions worth asking any billing vendor before signing, with Internetily's
 * answer. Each answer must stay true: check the linked feature page if unsure.
 */
export const questions: { q: string; netily: string; href: string }[] = [
  {
    q: "Can customer payments settle straight into my own bank or SACCO account?",
    netily: "Yes. Internetily sends the STK push to your bank's own Paybill, so the money lands in your account. No API keys needed.",
    href: "/features/mpesa-billing",
  },
  {
    q: "Is a TR-069 server included for customer routers and ONTs?",
    netily: "Yes. A hosted TR-069 ACS comes with every workspace: change Wi-Fi, reboot or factory reset a customer's router from the dashboard.",
    href: "/features/tr069-device-management",
  },
  {
    q: "Can I design my own hotspot login page and sell plans to smart TVs?",
    netily: "Yes. The captive portal builder lets you brand the page, and TV customers pay from their phone.",
    href: "/features/hotspot-billing",
  },
  {
    q: "Does a full desktop dashboard come with it, or only a phone app?",
    netily: "You get both: the full web dashboard, which also installs on your phone's home screen without an app store.",
    href: "/demo",
  },
  {
    q: "Can I combine several internet links on one MikroTik?",
    netily: "Yes. Load balancing and failover across 2 to 6 links is free on every plan (RouterOS v7).",
    href: "/features/load-balancing-failover",
  },
  {
    q: "Can I see revenue per router and per hotspot site?",
    netily: "Yes. Collections reports break revenue down by router across PPPoE and hotspot.",
    href: "/features/hotspot-billing",
  },
]
