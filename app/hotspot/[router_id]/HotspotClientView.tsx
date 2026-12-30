"use client"

import { useEffect, useState, useMemo, useRef } from "react"
import { Wifi, Clock, Zap, Phone, Loader2, CheckCircle2, XCircle, RefreshCw, AlertCircle, Megaphone, Database, ArrowDown, ArrowUp, Users, Ticket, Monitor, Smartphone, Wrench, ReceiptText, Key } from "lucide-react"
import { getApiBaseUrl, getSubdomainInfo } from "@/lib/subdomain"
import dynamic from "next/dynamic"
import { FESTIVE_TEMPLATE_IDS, NEW_YEAR_TEMPLATE_IDS, getTheme, type ThemeStyles } from "./theme-engine"
import { fetchWithRetry } from "./fetchWithRetry"
import { getPaymentLocale, normalizePaymentPhone, isValidPaymentPhone, formatPaymentAmount, type PaymentLocale } from "@/lib/tenant-locale"
import TvPayGuide from "./TvPayGuide"
import AuroraBackdrop from "./AuroraBackdrop"
import SnowBackdrop from "./SnowBackdrop"
import AdventPlans from "./AdventPlans"
import NewYearBackdrop, { HeaderFireworks } from "./NewYearBackdrop"
import NewYearGreeting from "./NewYearGreeting"
import ResolutionPlans from "./ResolutionPlans"
import SpotlightPlans from "./SpotlightPlans"
import BoardingPassPlans from "./BoardingPassPlans"
import ChatPlans from "./ChatPlans"
import VendingPlans from "./VendingPlans"
import AdBanner from "./AdBanner"
import { bubblesSans } from "./bubbles-fonts"
import BubblePlans, { BUBBLE_GRID_CLASS } from "./BubblePlans"
import { PORTAL_PREVIEW_MESSAGE, PORTAL_PREVIEW_READY } from "./preview-protocol"

// Lazy-load modals with ssr: false
const PaymentModal = dynamic(() => import("./PaymentModal"), { ssr: false })
const AdVideoModal = dynamic(() => import("./AdVideoModal"), { ssr: false })
const LoyaltyRedeemModal = dynamic(() => import("./LoyaltyRedeemModal"), { ssr: false })
const PhoneReconnectModal = dynamic(() => import("./PhoneReconnectModal"), { ssr: false })
const ChatWidget = dynamic(() => import("./ChatWidget"), { ssr: false })
const PaymentWaitingPrinter = dynamic(() => import("./PaymentWaitingPrinter"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center p-8">
      <Loader2 className="w-10 h-10 animate-spin text-green-500" />
    </div>
  ),
})

// ==========================================
// TYPES - EXPORTED for use in modal components
// ==========================================

export interface HotspotPlan {
  id: string
  name: string
  description?: string
  price: number
  currency?: string
  // Validity
  validity_type: string
  validity_value: number
  duration_display: string
  // Speed
  download_speed: number
  upload_speed: number
  speed_unit: string
  speed_display: string
  // Data limits
  limitation_type: string
  data_limit_value: number | null
  data_limit_unit: string
  data_limit_display: string
  // Device limits
  simultaneous_devices?: number
  // Display
  is_popular?: boolean
  // NEW FREE TRIAL FIELDS
  is_free_trial?: boolean
  trial_duration_minutes?: number
  // NEW TV PLAN FIELD
  is_tv_plan?: boolean
}

export interface PortalConfig {
  country?: string
  currency?: string
  template_id: number
  hotspot_name: string
  support_phone: string
  announcement_text: string
  gateway_ip: string
  router_logo_url?: string | null
  hide_plan_speed?: boolean
  portal_font?: string
  maintenance_mode?: boolean
  maintenance_message?: string
}

export interface BrandingConfig {
  company_name?: string
  logo_url?: string | null
  background_image_url?: string | null
  primary_color?: string
  secondary_color?: string
  text_color?: string
  background_color?: string
  welcome_title?: string
  welcome_message?: string
  support_phone?: string
  support_email?: string
}

// ==========================================
// ADDED: CaptivePortalResponse interface (EXPORTED for server component)
// ==========================================
export interface CaptivePortalResponse {
  status: string
  suspended?: boolean
  portal_config: PortalConfig
  branding: BrandingConfig | null
  plans: HotspotPlan[]
}

interface PurchaseResponse {
  status: "pending" | "success" | "failed" | "activating"
  session_id: string
  checkout_request_id?: string
  message: string
  expires_in?: number
  access_code?: string
  password?: string
  expires_at?: string
  data_remaining_mb?: number
  speed?: string
  login_url?: string
}

/** Theme layouts that render their own plan component and ignore the Grid/List override */
const SIGNATURE_LAYOUTS = new Set<ThemeStyles["layoutType"]>(["bubbles", "spotlight", "pass", "chat", "vending", "advent", "resolutions"])

const PORTAL_FONT_FAMILIES: Record<string, string> = {
  outfit: 'var(--font-outfit), "Outfit", system-ui, sans-serif',
  montserrat: 'var(--font-montserrat), "Montserrat", system-ui, sans-serif',
  "space-grotesk": 'var(--font-space-grotesk), "Space Grotesk", system-ui, sans-serif',
  calibri: 'Calibri, "Segoe UI", Arial, system-ui, sans-serif',
  inter: 'var(--font-inter), "Inter", system-ui, sans-serif',
  roboto: 'var(--font-roboto), "Roboto", system-ui, sans-serif',
  lato: 'var(--font-lato), "Lato", system-ui, sans-serif',
  "open-sans": 'var(--font-open-sans), "Open Sans", system-ui, sans-serif',
  "source-sans-3": 'var(--font-source-sans-3), "Source Sans 3", system-ui, sans-serif',
  "ibm-plex-sans": 'var(--font-ibm-plex-sans), "IBM Plex Sans", system-ui, sans-serif',
  manrope: 'var(--font-manrope), "Manrope", system-ui, sans-serif',
  "dm-sans": 'var(--font-dm-sans), "DM Sans", system-ui, sans-serif',
  poppins: 'var(--font-poppins), "Poppins", system-ui, sans-serif',
  "plus-jakarta-sans": 'var(--font-plus-jakarta-sans), "Plus Jakarta Sans", system-ui, sans-serif',
  "work-sans": 'var(--font-work-sans), "Work Sans", system-ui, sans-serif',
  archivo: 'var(--font-archivo), "Archivo", system-ui, sans-serif',
}

function getPortalFontFamily(value?: string) {
  return PORTAL_FONT_FAMILIES[value || "outfit"] || PORTAL_FONT_FAMILIES.outfit
}

interface AutoLoginResponse {
  has_session: boolean
  session_id?: string
  access_code?: string
  plan_name?: string
  expires_at?: string
  remaining_minutes?: number
  credentials?: {
    username: string
    password: string
  }
}

export interface HotspotAd {
  id: number
  name: string
  media_url: string
  media_type: 'VIDEO' | 'IMAGE'
  target_url: string
  reward_enabled: boolean
  reward_minutes: number
}

export interface BannerSlide {
  id: string
  name: string
  media_url: string
  media_type: 'IMAGE' | 'VIDEO'
  target_url: string
}

interface AdGrantResponse {
  status: string
  access_code: string
  expires_at: string
  reward_minutes: number
  already_active?: boolean
  error?: string
}

type PaymentStatus = "idle" | "sending" | "waiting" | "success" | "failed" | "timeout"

// ─── Loyalty types ───────────────────────────────────────────────────────────

export interface LoyaltyRewardItem {
  id: number
  name: string
  description: string
  points_cost: number
  reward_minutes: number
  reward_speed_mbps: string
}

export interface HotspotLoyaltyData {
  program_active: boolean
  has_loyalty: boolean
  member_id?: number
  current_points: number
  lifetime_points?: number
  tier_name?: string
  tier_level?: string
  available_rewards: LoyaltyRewardItem[]
  all_hotspot_rewards: LoyaltyRewardItem[]
}

// ==========================================
// API FUNCTIONS (Public endpoints — no auth)
// ==========================================

/** Resolve the API base dynamically from subdomain or environment */
function getApiBase(): string {
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
  }
  
  const hostname = window.location.hostname
  const isDevelopment = hostname.includes("localhost") || hostname.startsWith("127.") || hostname.startsWith("192.168.")
  
  // For LAN IP access (e.g., 192.168.x.x:3000), use the same IP for backend
  if (hostname.startsWith("192.168.")) {
    return `http://${hostname.replace(":3000", "")}:8000/api/v1`
  }
  
  // For subdomain.localhost:3000, route to subdomain.localhost:8000
  if (hostname.includes("localhost")) {
    const parts = hostname.split(".")
    if (parts.length > 1) {
      const subdomain = parts[0]
      return `http://${subdomain}.localhost:8000/api/v1`
    }
    return "http://localhost:8000/api/v1"
  }
  
  // Production: use same origin API
  return `${window.location.origin}/api/v1`
}

/** Detect if we're likely inside Android/iOS's sandboxed captive-portal WebView. */
function isCaptivePortalContext(): boolean {
  if (typeof window === "undefined") return false
  const ua = navigator.userAgent || ""
  return /CaptivePortalLogin|CaptiveNetworkSupport|Android.*; wv\)/i.test(ua)
    || window.location.protocol === "http:"
}

// ============================================================
// FIX 1: Tighten fetchCaptivePortal (worst case ~8.7s, not 17.8s)
// ============================================================
async function fetchCaptivePortal(routerId: string): Promise<CaptivePortalResponse> {
  const tenant = getTenant()
  const captive = isCaptivePortalContext()
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/captive-portal/?router=${routerId}&tenant=${tenant}`,
    { cache: "no-store" },
    captive
      ? { timeoutMs: 2500, retries: 1, retryDelayMs: 200 }   // captive WebView: fail fast, don't hang
      : { timeoutMs: 4000, retries: 3, retryDelayMs: 300 }   // normal browser: keep current resilience
  )
  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.message || err.error || "Failed to load hotspot plans")
  }
  return response.json()
}

/** Resolve the current tenant from subdomain / query-string */
function getTenant(): string {
  if (typeof window === "undefined") return ""
  
  const info = getSubdomainInfo()
  // Priority: URL query param > subdomain from hostname
  const queryTenant = new URLSearchParams(window.location.search).get("tenant")
  if (queryTenant) return queryTenant
  
  // Get subdomain from hostname (e.g., "indigo3" from "indigo3.localhost")
  if (info.subdomain) return info.subdomain
  
  // Fallback: extract from hostname directly
  const hostname = window.location.hostname
  const parts = hostname.split(".")
  if (parts.length > 1 && !["www", "api", "app"].includes(parts[0])) {
    return parts[0]
  }
  
  return ""
}

async function initiatePurchase(data: {
  router_id: string
  plan_id: string
  phone_number: string
  mac_address: string
  tenant: string
  tv_code?: string
  target_device?: "this" | "tv"   // NEW
}): Promise<PurchaseResponse> {
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/purchase/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
    },
    // 🔥 FIX: No retries for mutating endpoints - prevent duplicate charges
    { timeoutMs: 20000, retries: 0, retryDelayMs: 0 }
  )
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Payment initiation failed" }))
    throw new Error(error.message || error.error || "Payment initiation failed")
  }
  return response.json()
}

async function pollPurchaseStatus(sessionId: string, loginUrl?: string, tenant?: string): Promise<PurchaseResponse> {
  const qp = new URLSearchParams()
  if (loginUrl) qp.append("login_url", loginUrl)
  qp.append("tenant", tenant || getTenant())
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/purchase/${sessionId}/status/?${qp.toString()}`,
    { cache: "no-store" },
    { timeoutMs: 3500, retries: 1, retryDelayMs: 250 }
  )
  // 404 means the session was never persisted (or was rolled back on the
  // server after a gateway failure). Return a definitive failure so the
  // caller stops polling and shows the failed state instead of looping.
  if (response.status === 404) {
    return {
      status: "failed",
      session_id: sessionId,
      message: "Session not found. Please try again.",
    }
  }
  if (!response.ok) throw new Error("Failed to check payment status")
  return response.json()
}

// ============================================================
// FIX 1: Tighten checkAutoLogin (worst case reduced)
// ============================================================
async function checkAutoLogin(routerId: string, macAddress: string): Promise<AutoLoginResponse> {
  const tenant = getTenant()
  const captive = isCaptivePortalContext()
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/auto-login/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ router_id: routerId, mac_address: macAddress, tenant }),
      cache: "no-store",
    },
    captive
      ? { timeoutMs: 2000, retries: 0, retryDelayMs: 0 }   // never let this hold up first paint
      : { timeoutMs: 3000, retries: 1, retryDelayMs: 300 }
  )
  if (!response.ok) throw new Error("Auto-login check failed")
  return response.json()
}

// ── NEW: verifyMikrotikAuth – checks if the router actually has a session ──
async function verifyMikrotikAuth(routerId: string, mac: string): Promise<boolean> {
  try {
    const result = await checkAutoLogin(routerId, mac)
    return !!result.has_session
  } catch {
    return false
  }
}

interface VoucherRedeemResponse {
  status: string
  message: string
  session_id: string
  access_code: string
  password?: string
  expires_at: string
  plan_name: string
  voucher_remaining_value: number
}

async function redeemVoucher(data: {
  code: string
  router_id: string
  plan_id?: string
  mac_address: string
  tenant: string
  target_device?: "this" | "tv"   // NEW
}): Promise<VoucherRedeemResponse> {
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/voucher-redeem/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
    },
    // 🔥 FIX: No retries for mutating endpoints - prevent false "already used" errors
    { timeoutMs: 8000, retries: 0, retryDelayMs: 0 }
  )
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Voucher redemption failed" }))
    throw new Error(error.message || error.error || "Voucher redemption failed")
  }
  return response.json()
}

// ==========================================
// FREE TRIAL API FUNCTION
// ==========================================
async function claimFreeTrial(data: {
  router_id: string
  plan_id: string
  mac_address: string
  tenant: string
}): Promise<{
  status: string
  access_code: string
  password?: string
  expires_at: string
  duration_display: string
  plan_name: string
  message: string
}> {
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/free-trial/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
    },
    // 🔥 FIX: No retries for mutating endpoints - prevent duplicate free trial claims
    { timeoutMs: 8000, retries: 0, retryDelayMs: 0 }
  )
  const json = await response.json()
  if (!response.ok) throw new Error(json.error || 'Failed to claim free trial')
  return json
}

// ==========================================
// Phone reconnect API
// ==========================================
async function phoneReconnect(data: {
  phone_number: string
  router_id: string
  mac_address: string
  tenant: string
  target_device?: "this" | "tv"       // NEW
}): Promise<{
  status: string
  message: string
  access_code: string
  expires_at: string | null
  remaining_minutes: number
  plan_name: string
  device_slot: number | string
  device_limit?: number
  credentials: { username: string; password: string }
}> {
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/phone-reconnect/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
    },
    // 🔥 FIX: No retries for mutating endpoints - prevent duplicate reconnects
    { timeoutMs: 12000, retries: 0, retryDelayMs: 0 }
  )
  const json = await response.json()
  if (!response.ok) throw new Error(json.error || 'Could not connect')
  return json
}

// ==========================================
// Credential reconnect API (username + password)
// ==========================================
type ReconnectResult = Awaited<ReturnType<typeof phoneReconnect>>

async function credentialReconnect(data: {
  username: string
  password: string
  router_id: string
  mac_address: string
  tenant: string
  target_device?: "this" | "tv"       // NEW
}): Promise<ReconnectResult> {
  const response = await fetchWithRetry(
    `${getApiBase()}/hotspot/credentials-reconnect/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
    },
    // No retries: mutating endpoint, and retries would burn the throttle budget
    { timeoutMs: 12000, retries: 0, retryDelayMs: 0 }
  )
  const json = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(json.error || 'Could not connect')
  return json
}

// === NEW MAC-based TV API FUNCTIONS ===
// scanNetworkDevices - calls backend to scan for devices on the network
// Updated to include mac_masked field
async function scanNetworkDevices(routerId: string, tenant: string): Promise<{ip: string; mac: string; mac_masked: string; label: string}[]> {
  try {
    const res = await fetchWithRetry(
      `${getApiBase()}/hotspot/scan-devices/?router_id=${encodeURIComponent(routerId)}&tenant=${encodeURIComponent(tenant)}`,
      { cache: 'no-store' },
      { timeoutMs: 4000, retries: 1, retryDelayMs: 300 }
    )
    if (!res.ok) return []
    const data = await res.json()
    return data.devices || []
  } catch {
    return []
  }
}

// === AD API FUNCTIONS ===
async function fetchServableAd(routerId: string, tenant: string, mac: string): Promise<{ ad: HotspotAd | null }> {
  try {
    const res = await fetchWithRetry(
      `${getApiBase()}/hotspot/ads/serve/?router_id=${routerId}&tenant=${encodeURIComponent(tenant)}&mac=${encodeURIComponent(mac)}`,
      { cache: 'no-store' },
      { timeoutMs: 4000, retries: 1, retryDelayMs: 300 }
    )
    if (!res.ok) return { ad: null }
    return res.json()
  } catch {
    return { ad: null }
  }
}

async function fetchBannerSlides(routerId: string, tenant: string): Promise<BannerSlide[]> {
  try {
    const res = await fetchWithRetry(
      `${getApiBase()}/hotspot/ads/banners/?router_id=${encodeURIComponent(routerId)}&tenant=${encodeURIComponent(tenant)}`,
      { cache: 'no-store' }, { timeoutMs: 4000, retries: 1, retryDelayMs: 300 }
    )
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.slides) ? data.slides : []
  } catch { return [] }
}

async function grantAdAccess(data: {
  ad_id: number
  mac_address: string
  router_id: string
  tenant: string
}): Promise<AdGrantResponse> {
  const res = await fetchWithRetry(
    `${getApiBase()}/hotspot/ads/grant-access/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
    },
    // 🔥 FIX: No retries for mutating endpoints
    { timeoutMs: 8000, retries: 0, retryDelayMs: 0 }
  )
  const json = await res.json()
  if (!res.ok && res.status !== 409) throw new Error(json.error || 'Failed to grant access')
  if (res.status === 409 && !json.access_code) throw new Error(json.error || 'Reward already claimed')
  return json
}

// ─── Loyalty API functions ──────────────────────────────────────────────────

async function fetchHotspotLoyalty(
  mac: string,
  tenant: string,
  canonicalUsername?: string
): Promise<HotspotLoyaltyData | null> {
  try {
    const params = new URLSearchParams({ mac, tenant })
    if (canonicalUsername) params.append('canonical_username', canonicalUsername)
    const res = await fetchWithRetry(
      `${getApiBase()}/hotspot/loyalty-info/?${params.toString()}`,
      { cache: 'no-store' },
      { timeoutMs: 4000, retries: 1, retryDelayMs: 300 }
    )
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

async function redeemHotspotLoyaltyPoints(data: {
  canonical_username: string
  reward_id: number
  router_id: string
  mac_address: string
  tenant: string
}): Promise<{
  status: string
  access_code: string
  password?: string
  expires_at: string
  reward_minutes: number
  points_used: number
  points_remaining: number
  message: string
  error?: string
}> {
  const res = await fetchWithRetry(
    `${getApiBase()}/hotspot/loyalty-redeem/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      cache: 'no-store',
    },
    // 🔥 FIX: No retries for mutating endpoints
    { timeoutMs: 8000, retries: 0, retryDelayMs: 0 }
  )
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Redemption failed')
  return json
}

function submitRouterLogin(loginUrl: string, username: string, password: string) {
  if (!loginUrl) {
    console.error("[hotspot] Missing login_url — cannot authenticate with MikroTik")
    return false
  }
  try {
    const url = new URL(loginUrl)
    url.searchParams.set("username", username)
    url.searchParams.set("password", password)
    url.searchParams.set("dst", "")
    url.searchParams.set("popup", "true")

    window.location.replace(url.toString())
    return true
  } catch (e) {
    console.error("[hotspot] Invalid login_url:", loginUrl, e)
    return false
  }
}

// ═══════════════════════════════════════════════════════════════
// 🔥 NEW: submitRouterLoginConfirmed - verifies and retries once
// ═══════════════════════════════════════════════════════════════
async function submitRouterLoginConfirmed(
  routerId: string,
  loginUrl: string,
  username: string,
  password: string,
) {
  if (!loginUrl) return
  // First attempt
  submitRouterLogin(loginUrl, username, password)

  const attempts = [2500, 5000]
  for (const delay of attempts) {
    await new Promise((r) => setTimeout(r, delay))
    const mac = getMacAddress()
    const confirmed = await verifyMikrotikAuth(routerId, mac)
    if (confirmed) return
    submitRouterLogin(loginUrl, username, password)
  }
}

// ==========================================
// HELPERS
// ==========================================

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  if (minutes < 1440) return `${Math.round(minutes / 60)} hour${minutes >= 120 ? "s" : ""}`
  return `${Math.round(minutes / 1440)} day${minutes >= 2880 ? "s" : ""}`
}

function formatData(mb: number | null): string {
  if (!mb) return "Unlimited"
  if (mb < 1000) return `${mb} MB`
  return `${(mb / 1000).toFixed(1)} GB`
}

function getMacAddress(): string {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search)
    const mac = params.get("mac")
    if (mac) return mac
  }
  return "00:00:00:00:00:00"
}

function getLoginUrl(): string {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search)
    return params.get("login_url") || ""
  }
  return ""
}

// ==========================================
// BUG 2 FIX: Effective login URL fallback helper
// ==========================================
function getEffectiveLoginUrl(loginUrl: string, portalConfig: PortalConfig | null): string {
  if (loginUrl) return loginUrl
  const gw = portalConfig?.gateway_ip?.trim()
  return gw ? `http://${gw}/login` : ""
}

// ==========================================
// PHONE INPUT COMPONENT (DRY helper) - EXPORTED
// ==========================================

export function PhoneInput({
  phoneNumber,
  phoneError,
  onPhoneChange,
  theme,
  locale,
}: {
  phoneNumber: string
  phoneError: string | null
  onPhoneChange: (v: string) => void
  theme: ThemeStyles
  locale: PaymentLocale
}) {
  return (
    <div className="mb-6">
      <label className={`block text-sm font-medium mb-2 ${theme.planTitle}`}>
        {locale.paymentNumberLabel}
      </label>
      <div className="relative">
        <Phone className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme.mutedText}`} />
        <input
          type="tel"
          placeholder={locale.phonePlaceholder}
          value={phoneNumber}
          onChange={(e) => onPhoneChange(e.target.value)}
          className={`w-full pl-10 pr-4 py-3 border ${theme.cardShape} focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${theme.inputBorder} ${theme.inputBg} ${theme.inputText} ${theme.inputPlaceholder} ${
            phoneError ? "!border-red-400 !ring-red-500" : ""
          }`}
        />
      </div>
      {phoneError && (
        <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
          <AlertCircle className="w-4 h-4" />
          {phoneError}
        </p>
      )}
    </div>
  )
}

// ==========================================
// MAIN COMPONENT - CHANGED SIGNATURE
// ==========================================

// ==========================================
// ADDED: HotspotClientViewProps interface
// ==========================================
// Bubbles stacks the portal sections in its own order (plans right under the links) via CSS order.
const BUBBLE_ORDER = ["", "order-1", "order-2", "order-3", "order-4", "order-5", "order-6", "order-7", "order-8", "order-9", "order-10", "order-11", "order-12"]

interface HotspotClientViewProps {
  routerId: string
  initialTenant: string
  initialPlans: HotspotPlan[]
  initialPortalConfig: PortalConfig | null
  initialBranding: BrandingConfig | null
  initialRouterError: string | null
  initialLoginUrl: string
  initialSuspended?: boolean
  /** ?preview_template=N: show this theme instead of the saved one (visual only, nothing is saved). */
  previewTemplateId?: number | null
  /** ?embed=preview: shown inside the admin Live Preview; takes unsaved settings via postMessage and never charges */
  embedPreview?: boolean
}

/** Portal settings the admin Live Preview may override (cosmetic only, never saved). */
const PREVIEW_KEYS = ["template_id", "hotspot_name", "support_phone", "announcement_text", "router_logo_url", "hide_plan_speed", "portal_font"] as const

// ==========================================
// CHANGED: Component signature - now accepts props, not params
// ==========================================
export default function HotspotClientView({
  routerId,
  initialTenant,
  initialPlans,
  initialPortalConfig,
  initialBranding,
  initialRouterError,
  initialLoginUrl,
  initialSuspended = false,
  previewTemplateId = null,
  embedPreview = false,
}: HotspotClientViewProps) {

  // ==========================================
  // CHANGED: State seeded from props instead of empty defaults
  // ==========================================
  const [plans, setPlans] = useState<HotspotPlan[]>(initialPlans)
  const [savedPortalConfig, setPortalConfig] = useState<PortalConfig | null>(initialPortalConfig)
  // Unsaved settings sent by the admin Live Preview (embed mode only)
  const [previewOverrides, setPreviewOverrides] = useState<Partial<PortalConfig> | null>(null)
  const portalConfig = useMemo<PortalConfig | null>(() => {
    if (!previewOverrides) return savedPortalConfig
    const fallback: PortalConfig = { template_id: 1, hotspot_name: "", support_phone: "", announcement_text: "", gateway_ip: "" }
    return { ...(savedPortalConfig ?? fallback), ...previewOverrides }
  }, [savedPortalConfig, previewOverrides])

  useEffect(() => {
    if (!embedPreview || window.parent === window) return
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      const data = event.data as { type?: string; config?: Record<string, unknown> } | null
      if (!data || data.type !== PORTAL_PREVIEW_MESSAGE || !data.config) return
      const next: Record<string, unknown> = {}
      for (const key of PREVIEW_KEYS) if (key in data.config) next[key] = data.config[key]
      setPreviewOverrides(next as Partial<PortalConfig>)
    }
    window.addEventListener("message", onMessage)
    // Ask the admin page for the current (unsaved) settings
    window.parent.postMessage({ type: PORTAL_PREVIEW_READY }, window.location.origin)
    return () => window.removeEventListener("message", onMessage)
  }, [embedPreview])
  const paymentLocale = getPaymentLocale(portalConfig?.country, portalConfig?.currency)
  const [branding, setBranding] = useState<BrandingConfig | null>(initialBranding)
  const [loading, setLoading] = useState(initialPlans.length === 0)
  const [error, setError] = useState<string | null>(initialRouterError)
  const [suspended, setSuspended] = useState(initialSuspended)

  // ============================================================
  // FIX 2: Progressive reassurance - never let spinner look stuck
  // ============================================================
  const [slowNetwork, setSlowNetwork] = useState(false)

  useEffect(() => {
    if (!loading) {
      setSlowNetwork(false)
      return
    }
    const t = setTimeout(() => setSlowNetwork(true), 2000)
    return () => clearTimeout(t)
  }, [loading])

  // Selection & payment
  const [selectedPlan, setSelectedPlan] = useState<HotspotPlan | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("idle")
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(120)
  const [accessCode, setAccessCode] = useState<string | null>(null)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [phoneError, setPhoneError] = useState<string | null>(null)

  // Cloud Controller
  const [loginUrl, setLoginUrl] = useState<string>(initialLoginUrl)
  const [autoLoginChecked, setAutoLoginChecked] = useState(false)
  const [returningToRouter, setReturningToRouter] = useState(false)

  // Voucher state (now on main page)
  const [voucherCode, setVoucherCode] = useState("")
  const [voucherRedeeming, setVoucherRedeeming] = useState(false)
  const [voucherError, setVoucherError] = useState<string | null>(null)

  // FREE TRIAL STATE
  const [freeTrialClaiming, setFreeTrialClaiming] = useState(false)
  const [freeTrialError, setFreeTrialError] = useState<string | null>(null)
  const [freeTrialAlreadyClaimed, setFreeTrialAlreadyClaimed] = useState(false)

  // Ad state
  const [availableAd, setAvailableAd] = useState<HotspotAd | null>(null)
  const [bannerSlides, setBannerSlides] = useState<BannerSlide[]>([])
  useEffect(() => {
    const tenant = initialTenant || getTenant()
    if (!tenant) return
    let cancelled = false
    fetchBannerSlides(routerId, tenant).then((slides) => { if (!cancelled) setBannerSlides(slides) })
    return () => { cancelled = true }
  }, [routerId, initialTenant])
  const [showAdModal, setShowAdModal] = useState(false)
  const [adVideoCountdown, setAdVideoCountdown] = useState(0)
  const [adCompleted, setAdCompleted] = useState(false)
  const [adGranting, setAdGranting] = useState(false)
  const [adError, setAdError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const tvGuideRef = useRef<HTMLDivElement>(null)
  const preloadVideoRef = useRef<HTMLVideoElement | null>(null)

  // ── Loyalty state ──────────────────────────────────────────────────────────
  const [loyaltyData, setLoyaltyData] = useState<HotspotLoyaltyData | null>(null)
  const [showRedeemModal, setShowRedeemModal] = useState(false)
  const [redeemLoading, setRedeemLoading] = useState(false)
  const [redeemError, setRedeemError] = useState<string | null>(null)
  const [canonicalUsername, setCanonicalUsername] = useState<string>('')

  // ── Phone reconnect state ──────────────────────────────────────────────────
  const [showPhoneModal, setShowPhoneModal] = useState(false)
  // Bubbles theme: top links toggle the voucher box / open the reconnect modal in a given tab
  const [showVoucherBox, setShowVoucherBox] = useState(false)
  const [reconnectMode, setReconnectMode] = useState<"phone" | "credentials">("phone")
  const [reconnectPhone, setReconnectPhone] = useState('')
  const [reconnectPhoneError, setReconnectPhoneError] = useState<string | null>(null)
  const [reconnectPhoneLoading, setReconnectPhoneLoading] = useState(false)

  // ── Logo error state (FIX #1) ─────────────────────────────────────────────
  const [logoError, setLogoError] = useState(false)

  // ══════════════════════════════════════════════════════════════════════════
  // BUG 2 FIX: New state holding auto-login credentials until loginUrl ready
  // ══════════════════════════════════════════════════════════════════════════
  const [autoLoginCreds, setAutoLoginCreds] = useState<{ username: string; password: string } | null>(null)

  // Auto-open one no-reward ad per page load, after auto-reconnect resolves.
  const autoAdShownRef = useRef(false)
  useEffect(() => {
    if (autoAdShownRef.current || embedPreview || !availableAd) return
    if (availableAd.reward_enabled && availableAd.reward_minutes > 0) return
    if (!autoLoginChecked || autoLoginCreds || returningToRouter) return
    if (paymentStatus !== "idle" || showPaymentModal || showPhoneModal || showRedeemModal) return
    autoAdShownRef.current = true
    setAdCompleted(false)
    setAdError(null)
    setShowAdModal(true)
  }, [availableAd, embedPreview, autoLoginChecked, autoLoginCreds, returningToRouter,
    paymentStatus, showPaymentModal, showPhoneModal, showRedeemModal])

  // 🔥 FIX 2: preconnect on mount — place as the FIRST effect in the component
  useEffect(() => {
    const origin = window.location.origin
    const addHint = (rel: string) => {
      if (document.querySelector(`link[rel="${rel}"][href="${origin}"]`)) return
      const link = document.createElement("link")
      link.rel = rel
      link.href = origin
      document.head.appendChild(link)
    }
    addHint("dns-prefetch")
    addHint("preconnect")
  }, [])

  // Preload video into browser cache as soon as ad data arrives
  useEffect(() => {
    if (!availableAd?.media_url || availableAd.media_type !== 'VIDEO') return

    const video = document.createElement('video')
    video.preload = 'auto'
    video.muted = true
    video.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none'
    video.src = availableAd.media_url
    video.load()
    document.body.appendChild(video)
    preloadVideoRef.current = video

    return () => {
      video.src = ''
      video.remove()
      preloadVideoRef.current = null
    }
  }, [availableAd?.media_url])

  // === TV MODE STATES (MAC-based system - phone only) ===
  const [tvMacInput, setTvMacInput] = useState("")
  const [tvMacLastDigits, setTvMacLastDigits] = useState("")
  const [tvScannedDevices, setTvScannedDevices] = useState<{ip: string; mac: string; mac_masked: string; label: string}[]>([])
  const [tvScanLoading, setTvScanLoading] = useState(false)
  const [tvSelectedDevice, setTvSelectedDevice] = useState<{ip: string; mac: string; mac_masked: string; label: string} | null>(null)
  const [tvMacVerified, setTvMacVerified] = useState(false)
  const [tvMacError, setTvMacError] = useState<string | null>(null)
  const [tvPayMode, setTvPayMode] = useState<"scan" | "manual">("scan")

  // Phone paying for TV
  const [targetDevice, setTargetDevice] = useState<"this" | "tv">("this")

  const rawTemplateId = previewTemplateId ?? portalConfig?.template_id ?? 1
  const isListOverride = rawTemplateId > 100 && rawTemplateId <= 200
  const isGridOverride = rawTemplateId > 200
  const templateId = isGridOverride ? rawTemplateId - 200 : isListOverride ? rawTemplateId - 100 : rawTemplateId
  const theme = useMemo(() => {
    const base = getTheme(templateId)
    // Signature themes (Bubbles, Spotlight, Boarding Pass, Chat, Vending) draw their own
    // plans. A Grid/List choice saved earlier must not replace that layout — otherwise only
    // the header picks up the theme and the plans fall back to plain cards.
    if (SIGNATURE_LAYOUTS.has(base.layoutType)) return base
    if (isListOverride) {
      return { ...base, layoutType: "list" as const }
    }
    if (isGridOverride) {
      return { ...base, layoutType: "grid" as const }
    }
    return base
  }, [templateId, isListOverride, isGridOverride])
  const isBubbles = theme.layoutType === "bubbles"
  const bo = (n: number) => (isBubbles ? BUBBLE_ORDER[n] : "")
  const isSpotlight = theme.layoutType === "spotlight"
  const isPass = theme.layoutType === "pass"
  const isChat = theme.layoutType === "chat"
  const isVending = theme.layoutType === "vending"
  const isAdvent = theme.layoutType === "advent"
  const isResolutions = theme.layoutType === "resolutions"
  // Plans sit straight on the page (no card) for these layouts
  const isOpenLayout = isBubbles || isSpotlight || isPass || isChat || isVending || isAdvent || isResolutions
  // These draw their own header (chat bar / machine marquee) or none at all (Bubbles)
  const ownHeader = isBubbles || isChat || isVending
  const isAurora = templateId === 19
  // Christmas themes (23 Advent Calendar, 24 Silent Night): falling snow and a festive greeting
  const isFestive = FESTIVE_TEMPLATE_IDS.includes(templateId)
  // New Year themes (25 Midnight Countdown, 26 Resolutions): fireworks or confetti, and a countdown line
  const isNewYear = NEW_YEAR_TEMPLATE_IDS.includes(templateId)
  const isCountdown = templateId === 25
  // Holiday themes on a dark page share the light-on-dark controls
  const isDarkHoliday = isFestive || isCountdown
  const hasBackdrop = isAurora || isFestive || isNewYear
  // Visible keyboard focus for the plan cards of the newer themes (older themes keep browser defaults)
  const planFocusClass = isAurora
    ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
    : isFestive
    ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a1430]"
    : isCountdown
    ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c66a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0f33]"
    : ""
  // Device toggle colours for the holiday themes
  const toggleTrack = isBubbles ? "bg-white/60" : isSpotlight || isDarkHoliday ? "bg-white/10" : isResolutions ? "bg-white/70 ring-1 ring-[#f0dcc8]" : "bg-gray-100"
  const toggleOnInk = isFestive ? "text-[#7a0f21]" : isCountdown ? "text-[#2a2470]" : isResolutions ? "text-[#c2410c]" : "text-blue-600"
  const toggleIdleInk = isDarkHoliday ? "text-white/75 hover:text-white" : isResolutions ? "text-[#5b6478] hover:text-[#1f2a44]" : "text-gray-500 hover:text-gray-700"
  const displayName = branding?.company_name || portalConfig?.hotspot_name || "WiFi Hotspot"
  const welcomeTitle = branding?.welcome_title || ""
  const welcomeMessage = branding?.welcome_message || ""
  const supportPhone = branding?.support_phone || portalConfig?.support_phone || ""
  const announcement = portalConfig?.announcement_text || ""
  const portalFontFamily = getPortalFontFamily(portalConfig?.portal_font)

  const apiBaseUrl = getApiBase().replace('/api/v1', '')
  const logoUrl = (() => {
    const raw = branding?.logo_url || portalConfig?.router_logo_url || null
    if (!raw) return null
    return /^(https?:|blob:|data:)/.test(raw) ? raw : `${apiBaseUrl}${raw}`
  })()

  // Reset logo error when logo URL changes
  useEffect(() => {
    setLogoError(false)
  }, [logoUrl])

  const brandingHeaderStyle: React.CSSProperties | undefined = branding?.primary_color
    ? { backgroundColor: branding.primary_color }
    : undefined
  const brandingCtaStyle: React.CSSProperties | undefined = branding?.primary_color
    ? { backgroundColor: branding.primary_color, borderColor: branding.primary_color }
    : undefined
  const brandingSelectedBorderStyle: React.CSSProperties | undefined = branding?.primary_color
    ? { borderColor: branding.primary_color }
    : undefined
  const brandingPriceStyle: React.CSSProperties | undefined = branding?.primary_color
    ? { color: branding.primary_color }
    : undefined

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const url = params.get("login_url")
    if (url && url !== loginUrl) setLoginUrl(url)
  }, [routerId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loginUrl || !portalConfig?.gateway_ip) return
    const gw = portalConfig.gateway_ip.trim()
    if (!gw) return
    setLoginUrl(`http://${gw}/login`)
  }, [portalConfig, loginUrl])

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    if (searchParams.get("error")) return

    const mac = getMacAddress()
    if (mac === "00:00:00:00:00:00" || autoLoginChecked) return
    
    checkAutoLogin(routerId, mac)
      .then((result) => {
        if (result.has_session && result.credentials) {
          setCanonicalUsername(result.credentials.username)
          setAutoLoginCreds(result.credentials)
        }
        setAutoLoginChecked(true)
      })
      .catch(() => {
        setAutoLoginChecked(true)
        setLoading(false)
      })
  }, [routerId, autoLoginChecked])

  useEffect(() => {
    if (!autoLoginCreds) return
    const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
    if (!effectiveLoginUrl) return
    setReturningToRouter(true)
    submitRouterLoginConfirmed(routerId, effectiveLoginUrl, autoLoginCreds.username, autoLoginCreds.password)
  }, [autoLoginCreds, loginUrl, portalConfig, routerId])

  useEffect(() => {
    const tenant = initialTenant || getTenant()
    if (!tenant) return

    fetchCaptivePortal(routerId)
      .then((data) => {
        if ((data as any).status === "suspended") {
          setSuspended(true)
          setPortalConfig(data.portal_config || null)
          setLoading(false)
          return
        }
        setSuspended(false)
        setPlans(data.plans)
        setPortalConfig(data.portal_config || null)
        setBranding(data.branding || null)
        setLoading(false)
      })
      .catch((err) => {
        if (plans.length === 0) {
          setError(err.message || "Failed to load plans")
          setLoading(false)
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routerId])

  useEffect(() => {
    if (plans.length > 0) return
    const deadman = setTimeout(() => {
      setLoading((isLoading) => {
        if (isLoading) setError("Taking longer than expected. Tap to retry.")
        return false
      })
    }, 8000)
    return () => clearTimeout(deadman)
  }, [plans.length])

  useEffect(() => {
    const tenant = getTenant()
    if (!tenant) return

    const runSecondaryFetches = () => {
      fetchServableAd(routerId, tenant, getMacAddress()).then(({ ad }) => setAvailableAd(ad))

      const mac = getMacAddress()
      if (mac !== '00:00:00:00:00:00') {
        fetchHotspotLoyalty(mac, tenant, canonicalUsername || undefined).then(data => {
          if (data?.program_active) setLoyaltyData(data)
        })
      }
    }

    if (isCaptivePortalContext()) {
      const t = setTimeout(runSecondaryFetches, 600)
      return () => clearTimeout(t)
    }

    runSecondaryFetches()
  }, [routerId, canonicalUsername])

  useEffect(() => {
    if (loading) return
    const warm = () => {
      import("./PaymentModal")
      import("./AdVideoModal")
      import("./LoyaltyRedeemModal")
      import("./PhoneReconnectModal")
      import("./PaymentWaitingPrinter")
    }
    if ("requestIdleCallback" in window) {
      ;(window as any).requestIdleCallback(warm, { timeout: 2000 })
    } else {
      setTimeout(warm, 300)
    }
  }, [loading])

  useEffect(() => {
    if (paymentStatus !== "waiting" || !sessionId) return

    let attempt = 0
    let timer: ReturnType<typeof setTimeout>

    const tick = async () => {
      try {
        const result = await pollPurchaseStatus(sessionId, loginUrl, getTenant())
        
        if (result.status === "success") {
          setPaymentStatus("success")
          setAccessCode(result.access_code || null)
          setExpiresAt(result.expires_at || null)
          if (result.access_code) setCanonicalUsername(result.access_code)
          
          const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
          if (effectiveLoginUrl && result.access_code && targetDevice !== "tv") {
            setReturningToRouter(true)
            submitRouterLoginConfirmed(routerId, effectiveLoginUrl, result.access_code, result.password || result.access_code)
          }
          return
        }

        if (result.status === "failed") {
          setPaymentStatus("failed")
          setError(result.message || "Payment failed")
          return
        }
      } catch {
        /* retry on next tick */
      }

      attempt++
      timer = setTimeout(tick, attempt < 10 ? 1200 : 3000)
    }

    timer = setTimeout(tick, 1200)
    return () => clearTimeout(timer)
  }, [paymentStatus, sessionId, loginUrl, portalConfig, targetDevice, routerId])

  useEffect(() => {
    if (paymentStatus !== "waiting") return
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setPaymentStatus("timeout")
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [paymentStatus])

  const handlePhoneChange = (value: string) => {
    setPhoneNumber(value)
    setPhoneError(value && !isValidPaymentPhone(value, paymentLocale) ? "Enter a valid phone number" : null)
  }

  const handleScanDevices = async () => {
    setTvScanLoading(true)
    setTvMacError(null)
    const devices = await scanNetworkDevices(routerId, getTenant())
    if (devices.length === 0) {
      setTvMacError("No devices found on this network. Try entering the MAC address manually.")
    }
    setTvScannedDevices(devices)
    setTvScanLoading(false)
  }

  const handleSelectScannedDevice = (device: {ip: string; mac: string; mac_masked: string; label: string}) => {
    setTvSelectedDevice(device)
    setTvMacLastDigits("")
    setTvMacVerified(false)
    setTvMacError(null)
  }

  const normalizeMac = (raw: string): string | null => {
    const s = raw.replace(/[^a-fA-F0-9]/g, "").toUpperCase()
    return s.length === 12 ? s.match(/.{2}/g)!.join(":") : null
  }

  const handleConfirmManualMac = () => {
    const mac = normalizeMac(tvMacInput)
    if (!mac) {
      setTvMacError("The MAC address needs 12 letters/numbers, like AA:BB:CC:DD:EE:FF. Check your TV's Settings → Network.")
      return
    }
    setTvMacInput(mac)
    setTvMacVerified(true)
    setTvMacError(null)
  }

  const handleVerifyMacDigits = () => {
    if (!tvSelectedDevice) {
      setTvMacError("Tap your TV in the list first.")
      return
    }
    const full = tvSelectedDevice.mac.replace(/[^a-fA-F0-9]/g, "").toUpperCase()
    const input = tvMacLastDigits.replace(/[^a-fA-F0-9]/g, "").toUpperCase()
    if (input.length < 3) {
      setTvMacError("Type the hidden characters shown on your TV (at least 3).")
      return
    }
    if (!full.endsWith(input)) {
      setTvMacError("That doesn't match this TV. Check the Wi-Fi MAC address on your TV (not Ethernet), or pick a different TV in the list.")
      return
    }
    setTvMacVerified(true)
    setTvMacError(null)
  }

  const handleClaimFreeTrial = async (plan: HotspotPlan) => {
    setFreeTrialClaiming(true)
    setFreeTrialError(null)
    setFreeTrialAlreadyClaimed(false)
    
    let finalMac = getMacAddress()
    let finalRouter = routerId

    if (targetDevice === "tv" && tvMacVerified) {
      const rawMac = tvSelectedDevice ? tvSelectedDevice.mac : tvMacInput.trim()
      const stripped = rawMac.replace(/[^a-fA-F0-9]/g, '').toUpperCase()
      if (stripped.length === 12) {
        finalMac = stripped.match(/.{2}/g)!.join(':')
      } else {
        finalMac = rawMac.toUpperCase()
      }
    }

    try {
      const result = await claimFreeTrial({
        router_id: finalRouter,
        plan_id: plan.id,
        mac_address: finalMac,
        tenant: getTenant(),
      })
      setAccessCode(result.access_code)
      setExpiresAt(result.expires_at)
      setSelectedPlan(plan)
      setPaymentStatus('success')
      
      const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
      if (effectiveLoginUrl && result.access_code && targetDevice !== "tv") {
        setReturningToRouter(true)
        submitRouterLoginConfirmed(routerId, effectiveLoginUrl, result.access_code, result.password || result.access_code)
      }
    } catch (err: any) {
      if (err.message?.includes('already used') || err.message?.includes('already claimed')) {
        setFreeTrialAlreadyClaimed(true)
      }
      setFreeTrialError(err.message || 'Could not claim free trial')
    } finally {
      setFreeTrialClaiming(false)
    }
  }

  // Opens the reconnect modal on a given tab (same TV guard as the "Already paid?" button)
  const openReconnectModal = (mode: "phone" | "credentials") => {
    if (targetDevice === "tv" && !tvMacVerified) {
      setTvMacError("Verify your TV below first, then tap Reconnect")
      return
    }
    setReconnectMode(mode)
    setShowPhoneModal(true)
    setReconnectPhoneError(null)
    setReconnectPhone('')
  }

  const selectPlanAndPay = (plan: HotspotPlan) => {
    // Admin Live Preview: show the selection, never open payment
    if (embedPreview) {
      setSelectedPlan(plan)
      return
    }
    if (targetDevice === "tv" && !tvMacVerified) {
      setTvMacError("First confirm your TV above, then choose a plan.")
      tvGuideRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }
    if (plan.is_free_trial) {
      handleClaimFreeTrial(plan)
      return
    }
    setSelectedPlan(plan)
    setShowPaymentModal(true)
    setPhoneError(null)
    setError(null)
  }

  const handlePay = async () => {
    if (!selectedPlan) return
    if (!phoneNumber) { setPhoneError("Phone number is required"); return }
    if (!isValidPaymentPhone(phoneNumber, paymentLocale)) { setPhoneError("Enter a valid phone number"); return }
    
    if (targetDevice === "tv" && !tvMacVerified) { setTvMacError("Please verify the TV device first"); return }

    setPaymentStatus("sending")
    setError(null)
    setCountdown(120)

    let finalMac = getMacAddress()
    let finalRouter = routerId

    if (targetDevice === "tv" && tvMacVerified) {
      const rawMac = tvSelectedDevice ? tvSelectedDevice.mac : tvMacInput.trim()
      const stripped = rawMac.replace(/[^a-fA-F0-9]/g, '').toUpperCase()
      if (stripped.length === 12) {
        finalMac = stripped.match(/.{2}/g)!.join(':')
      } else {
        finalMac = rawMac.toUpperCase()
      }
    }

    try {
      const result = await initiatePurchase({
        router_id: finalRouter,
        plan_id: selectedPlan.id,
        phone_number: normalizePaymentPhone(phoneNumber, paymentLocale),
        mac_address: finalMac,
        tenant: getTenant(),
        tv_code: undefined,
        target_device: targetDevice,
      })
      setSessionId(result.session_id)
      setPaymentStatus("waiting")
    } catch (err: unknown) {
      setPaymentStatus("failed")
      setError(err instanceof Error ? `${err.message} If a prompt reached your phone, approve it and use Already paid? Reconnect before trying again.` : "Could not confirm the request. Check your phone before trying again.")
    }
  }

  const handleRetry = () => {
    setPaymentStatus("idle")
    setError(null)
    setSessionId(null)
    setCountdown(120)
  }

  const handleVoucherRedeem = async () => {
    if (embedPreview) return
    if (!voucherCode.trim()) {
      setVoucherError("Enter your voucher code")
      return
    }
    
    if (targetDevice === "tv" && !tvMacVerified) { 
      setTvMacError("Please verify the TV device first"); 
      return 
    }

    setVoucherRedeeming(true)
    setVoucherError(null)
    setError(null)

    let finalMac = getMacAddress()
    let finalRouter = routerId

    if (targetDevice === "tv" && tvMacVerified) {
      const rawMac = tvSelectedDevice ? tvSelectedDevice.mac : tvMacInput.trim()
      const stripped = rawMac.replace(/[^a-fA-F0-9]/g, '').toUpperCase()
      finalMac = stripped.length === 12 ? stripped.match(/.{2}/g)!.join(':') : rawMac.toUpperCase()
    }

    setShowPaymentModal(false)

    try {
      const result = await redeemVoucher({
        code: voucherCode.trim(),
        router_id: finalRouter,
        mac_address: finalMac,
        tenant: getTenant(),
        target_device: targetDevice,
      })

      setAccessCode(result.access_code)
      setExpiresAt(result.expires_at)
      setPaymentStatus("success")

      const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
      if (effectiveLoginUrl && result.access_code && targetDevice !== "tv") {
        setReturningToRouter(true)
        submitRouterLoginConfirmed(routerId, effectiveLoginUrl, result.access_code, result.password || result.access_code)
      }
    } catch (err: unknown) {
      setVoucherError(err instanceof Error ? err.message : "Voucher redemption failed")
    } finally {
      setVoucherRedeeming(false)
    }
  }

  const getReconnectTarget = () => {
    if (targetDevice !== "tv") return { forTv: false, mac: getMacAddress() }
    const raw = tvSelectedDevice ? tvSelectedDevice.mac : tvMacInput.trim()
    const hex = raw.replace(/[^a-fA-F0-9]/g, "").toUpperCase()
    return { forTv: true, mac: hex.length === 12 ? hex.match(/.{2}/g)!.join(":") : raw.toUpperCase() }
  }

  const applyReconnectResult = (result: ReconnectResult, forTv: boolean) => {
    setAccessCode(result.access_code)
    setExpiresAt(result.expires_at)
    setSelectedPlan({
      id: 'phone-reconnect',
      name: result.plan_name || 'Active Plan',
      duration_display: `${result.remaining_minutes} min remaining`,
      speed_display: '',
      price: 0,
      currency: paymentLocale.currency,
      validity_type: 'MINUTES',
      validity_value: result.remaining_minutes,
      download_speed: 0,
      upload_speed: 0,
      speed_unit: 'MBPS',
      limitation_type: 'UNLIMITED',
      data_limit_value: null,
      data_limit_unit: 'MB',
      data_limit_display: 'Unlimited',
    })
    setShowPhoneModal(false)
    setPaymentStatus('success')

    if (forTv) return

    const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
    if (effectiveLoginUrl && result.credentials) {
      const { username, password } = result.credentials
      setReturningToRouter(true)
      submitRouterLoginConfirmed(routerId, effectiveLoginUrl, username, password)
    }
  }

  const handlePhoneReconnect = async () => {
    const phone = reconnectPhone.trim()
    if (!phone || !isValidPaymentPhone(phone, paymentLocale)) {
      setReconnectPhoneError('Enter a valid phone number')
      return
    }
    const { forTv, mac } = getReconnectTarget()
    if (forTv && !tvMacVerified) {
      setReconnectPhoneError('Verify your TV first, then try again')
      return
    }
    setReconnectPhoneLoading(true)
    setReconnectPhoneError(null)
    try {
      const result = await phoneReconnect({
        phone_number: normalizePaymentPhone(phone, paymentLocale),
        router_id: routerId,
        mac_address: mac,
        tenant: getTenant(),
        target_device: forTv ? "tv" : "this",
      })
      applyReconnectResult(result, forTv)
    } catch (err: any) {
      setReconnectPhoneError(err.message || 'Could not connect. Please try again.')
    } finally {
      setReconnectPhoneLoading(false)
    }
  }

  const handleCredentialReconnect = async (username: string, password: string) => {
    const u = username.trim().toUpperCase()
    const p = password.trim()
    if (!/^[A-Z0-9-]{4,25}$/.test(u) || !p) {
      setReconnectPhoneError('Enter your username and password from the SMS')
      return
    }
    const { forTv, mac } = getReconnectTarget()
    if (forTv && !tvMacVerified) {
      setReconnectPhoneError('Verify your TV first, then try again')
      return
    }
    setReconnectPhoneLoading(true)
    setReconnectPhoneError(null)
    try {
      const result = await credentialReconnect({
        username: u,
        password: p,
        router_id: routerId,
        mac_address: mac,
        tenant: getTenant(),
        target_device: forTv ? "tv" : "this",
      })
      applyReconnectResult(result, forTv)
    } catch (err: any) {
      setReconnectPhoneError(err.message || 'Could not connect. Please try again.')
    } finally {
      setReconnectPhoneLoading(false)
    }
  }

  const handleAdVideoTimeUpdate = () => {
    if (!videoRef.current) return
    const remaining = Math.ceil(videoRef.current.duration - videoRef.current.currentTime)
    setAdVideoCountdown(Math.max(0, remaining))
  }

  const handleAdVideoLoaded = () => {
    if (!videoRef.current) return
    setAdVideoCountdown(Math.ceil(videoRef.current.duration || 15))
  }

  const handleAdComplete = async () => {
    if (!availableAd || adGranting) return
    // No-reward ad: nothing to grant, just close the player
    if (!(availableAd.reward_enabled && availableAd.reward_minutes > 0)) {
      setShowAdModal(false)
      return
    }
    setAdCompleted(true)
    setAdGranting(true)
    setAdError(null)
    try {
      const result = await grantAdAccess({
        ad_id: availableAd.id,
        mac_address: getMacAddress(),
        router_id: routerId,
        tenant: getTenant(),
      })
      setAccessCode(result.access_code)
      setExpiresAt(result.expires_at)
      setSelectedPlan({
        id: 'ad-sponsored',
        name: `Ad-Sponsored (${result.reward_minutes} min free)`,
        duration_display: `${result.reward_minutes} minutes`,
        speed_display: '5 Mbps',
        price: 0,
        currency: paymentLocale.currency,
        validity_type: 'MINUTES',
        validity_value: result.reward_minutes,
        download_speed: 5,
        upload_speed: 5,
        speed_unit: 'MBPS',
        limitation_type: 'UNLIMITED',
        data_limit_value: null,
        data_limit_unit: 'MB',
        data_limit_display: 'Unlimited',
      })
      setShowAdModal(false)
      setAvailableAd(null)
      setPaymentStatus('success')
      const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
      if (effectiveLoginUrl && result.access_code) {
        setReturningToRouter(true)
        submitRouterLoginConfirmed(routerId, effectiveLoginUrl, result.access_code, result.access_code)
      }
    } catch (err: any) {
      if (/already claimed/i.test(err.message || '')) {
        setShowAdModal(false)
        setAvailableAd(null)
      }
      setAdError(err.message || 'Could not grant access. Please try again.')
      setAdGranting(false)
      setAdCompleted(false)
    }
  }

  const handleLoyaltyRedeem = async (reward: LoyaltyRewardItem) => {
    setRedeemLoading(true)
    setRedeemError(null)
    try {
      const mac = getMacAddress()
      const username = canonicalUsername || ''
      const result = await redeemHotspotLoyaltyPoints({
        canonical_username: username,
        reward_id: reward.id,
        router_id: routerId,
        mac_address: mac,
        tenant: getTenant(),
      })
      setShowRedeemModal(false)
      setAccessCode(result.access_code)
      setExpiresAt(result.expires_at)
      setSelectedPlan({
        id: 'loyalty-reward',
        name: reward.name,
        duration_display: `${reward.reward_minutes} minutes (reward)`,
        speed_display: `${reward.reward_speed_mbps} Mbps`,
        price: 0,
        currency: paymentLocale.currency,
        validity_type: 'MINUTES',
        validity_value: reward.reward_minutes,
        download_speed: Number(reward.reward_speed_mbps),
        upload_speed: Number(reward.reward_speed_mbps),
        speed_unit: 'MBPS',
        limitation_type: 'UNLIMITED',
        data_limit_value: null,
        data_limit_unit: 'MB',
        data_limit_display: 'Unlimited',
      })
      setPaymentStatus('success')
      setLoyaltyData(prev => prev ? {
        ...prev,
        current_points: result.points_remaining,
        available_rewards: prev.available_rewards.filter(
          r => r.points_cost <= result.points_remaining
        ),
      } : null)
      const effectiveLoginUrl = getEffectiveLoginUrl(loginUrl, portalConfig)
      if (effectiveLoginUrl && result.access_code) {
        setReturningToRouter(true)
        submitRouterLoginConfirmed(routerId, effectiveLoginUrl, result.access_code, result.password || result.access_code)
      }
    } catch (err: any) {
      setRedeemError(err.message || 'Redemption failed. Try again.')
    } finally {
      setRedeemLoading(false)
    }
  }

  // ==========================================
  // RENDER: Suspended
  // ==========================================
  if (suspended) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200 flex items-center justify-center p-4" style={{ fontFamily: portalFontFamily }}>
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full text-center">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="text-lg font-bold text-gray-900 mb-2">Service Temporarily Unavailable</h1>
          <p className="text-sm text-gray-500 mb-6">
            Internet purchases are currently unavailable. Please contact your internet provider for assistance.
          </p>
          {supportPhone ? (
            <a
              href={`tel:${supportPhone}`}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call {supportPhone}
            </a>
          ) : (
            <p className="text-xs text-gray-400">Please contact the hotspot owner.</p>
          )}
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: Router under maintenance
  // ==========================================
  if (portalConfig?.maintenance_mode && paymentStatus === "idle") {
    return (
      <div className={`${theme.pageBg} flex items-center justify-center p-4`} style={{ fontFamily: portalFontFamily }}>
        <div className={`${theme.cardClass} p-8 max-w-sm w-full text-center`}>
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wrench className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className={`text-lg font-bold mb-2 ${theme.planTitle}`}>Under Maintenance</h1>
          <p className={`text-sm mb-6 ${theme.mutedText}`}>
            {portalConfig.maintenance_message ||
              `${displayName} is currently doing maintenance. Purchases are temporarily unavailable. Please try again later.`}
          </p>
          {supportPhone ? (
            <>
              <p className={`text-xs mb-3 ${theme.mutedText}`}>Need help? Reach us on</p>
              <a
                href={`tel:${supportPhone}`}
                className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold ${theme.ctaBg} ${theme.ctaText}`}
                style={brandingCtaStyle}
              >
                <Phone className="w-4 h-4" />
                {supportPhone}
              </a>
            </>
          ) : null}
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: Loading
  // ==========================================
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading hotspot plans...</p>
          {slowNetwork && (
            <p className="text-gray-400 text-sm mt-2">
              Your connection looks slow — still trying, hang tight…
            </p>
          )}
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: Fatal Error
  // ==========================================
  if (error && plans.length === 0) {
    return (
      <div className={`${theme.pageBg} flex items-center justify-center p-4`}>
        <div className={`${theme.cardClass} p-8 max-w-md w-full text-center`}>
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className={`text-2xl font-bold mb-2 ${theme.planTitle}`}>Connection Error</h1>
          <p className={`mb-6 ${theme.mutedText}`}>{error}</p>
          <button
            onClick={() => window.location.reload()}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${theme.ctaBg} ${theme.ctaText}`}
          >
            <RefreshCw className="w-5 h-5" />
            Try Again
          </button>
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: Success
  // ==========================================
  if (paymentStatus === "success") {
    return (
      <div className={`${theme.successPageBg || theme.pageBg} flex items-center justify-center p-4`}>
        <div className={`${theme.cardClass} p-8 max-w-md w-full text-center`}>
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-12 h-12 text-green-600" />
          </div>
          <h1 className={`text-2xl font-bold mb-2 ${theme.planTitle}`}>You&apos;re Connected!</h1>
          <p className={`mb-6 ${theme.mutedText}`}>Payment successful. Enjoy your internet access.</p>

          {returningToRouter && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600 inline mr-2" />
              <span className="text-sm text-blue-700">Connecting you to the internet...</span>
            </div>
          )}

          {targetDevice === "tv" && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <span className="text-sm text-blue-700">
                Your TV will connect automatically within a few seconds.
              </span>
            </div>
          )}

          {accessCode && (
            <div className={`${theme.successBg} rounded-xl p-4 mb-6`}>
              <p className={`text-sm mb-1 ${theme.mutedText}`}>Your Access Code</p>
              <p className={`text-3xl font-mono font-bold ${theme.planTitle}`}>{accessCode}</p>
            </div>
          )}

          <div className={`${theme.planBg} rounded-xl p-4 text-left space-y-2 border ${theme.planBorder}`}>
            <div className="flex justify-between">
              <span className={theme.mutedText}>Plan</span>
              <span className={`font-semibold ${theme.planTitle}`}>{selectedPlan?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className={theme.mutedText}>Duration</span>
              <span className={`font-semibold ${theme.planTitle}`}>
                {selectedPlan?.duration_display || "-"}
              </span>
            </div>
            {!portalConfig?.hide_plan_speed && (
              <div className="flex justify-between">
                <span className={theme.mutedText}>Speed</span>
                <span className={`font-semibold ${theme.planTitle}`}>{selectedPlan?.speed_display || "-"}</span>
              </div>
            )}
            {selectedPlan && selectedPlan.limitation_type !== "UNLIMITED" && (
              <div className="flex justify-between">
                <span className={theme.mutedText}>Data</span>
                <span className={`font-semibold ${theme.planTitle}`}>{selectedPlan.data_limit_display}</span>
              </div>
            )}
            {expiresAt && (
              <div className="flex justify-between">
                <span className={theme.mutedText}>Expires</span>
                <span className={`font-semibold ${theme.planTitle}`}>{new Date(expiresAt).toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: Payment Processing (receipt printer)
  // ==========================================
  if (paymentStatus === "sending" || paymentStatus === "waiting") {
    const isUg = paymentLocale.country === "UG" || paymentLocale.country === "TZ"
    return (
      <div className={`${theme.pageBg} flex items-center justify-center p-4`} style={{ fontFamily: portalFontFamily }}>
        <PaymentWaitingPrinter
          status={paymentStatus}
          planName={selectedPlan?.name || "Plan"}
          durationDisplay={selectedPlan?.duration_display || ""}
          amountText={selectedPlan ? formatPaymentAmount(selectedPlan.price, (paymentLocale.country === "TZ" ? "TZS" : selectedPlan.currency || paymentLocale.currency)) : ""}
          countdown={countdown}
          totalSeconds={120}
          providerLabel={paymentLocale.provider}
          reference={sessionId ? sessionId.slice(0, 8).toUpperCase() : null}
          sendingTitle={isUg ? "Sending payment request..." : "Sending STK Push..."}
          waitingTitle="Check your phone"
          waitingHint={isUg
            ? "Approve the payment on your phone and enter your Mobile Money PIN."
            : "Enter your M-Pesa PIN on your phone to complete the payment."}
          showCancellationWarning={!!paymentLocale.showCancellationWarning}
        />
      </div>
    )
  }

  // ==========================================
  // RENDER: Failed / Timeout
  // ==========================================
  if (paymentStatus === "failed" || paymentStatus === "timeout") {
    return (
      <div className={`${theme.pageBg} flex items-center justify-center p-4`}>
        <div className={`${theme.cardClass} p-8 max-w-md w-full text-center`}>
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-12 h-12 text-red-600" />
          </div>
          <h1 className={`text-2xl font-bold mb-2 ${theme.planTitle}`}>
            {paymentStatus === "timeout" ? "Payment Timed Out" : "Payment Failed"}
          </h1>
          <p className={`mb-6 ${theme.mutedText}`}>
            {paymentStatus === "timeout"
              ? "The request timed out here. If you approved it, reconnect to restore your connection."
              : error || "Something went wrong. Please try again."}
          </p>
          <button
            onClick={handleRetry}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${theme.ctaBg} ${theme.ctaText}`}
          >
            <RefreshCw className="w-5 h-5" />
            Try Again
          </button>
          {paymentStatus === "timeout" && <button onClick={() => { handleRetry(); setShowPhoneModal(true) }} className={`block mx-auto mt-3 px-5 py-3 font-semibold ${theme.bodyText}`}>Already paid? Reconnect</button>}
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: Main Plan Selection
  // ==========================================

  const freeTrialPlans = plans.filter(p => p.is_free_trial)
  const nonTrialPlans = plans.filter(p => !p.is_free_trial)

  const paidPlans = targetDevice === 'tv'
    ? nonTrialPlans.filter(p => p.is_tv_plan)
    : nonTrialPlans.filter(p => !p.is_tv_plan)
  const hasBanner = bannerSlides.length > 0

  return (
    <div className={isBubbles ? `${theme.pageBg} ${bubblesSans.className}` : `${theme.pageBg} flex items-center justify-center p-4`} style={isBubbles ? undefined : { fontFamily: portalFontFamily }}>
      {isAurora && <AuroraBackdrop />}
      {isFestive && <SnowBackdrop scenery={isAdvent ? "pine" : "night"} />}
      {isNewYear && <NewYearBackdrop scene={isResolutions ? "confetti" : "fireworks"} />}
      <div className={isBubbles ? "mx-auto w-full max-w-[420px] px-[18px] pb-10" : isOpenLayout ? `relative z-10 w-full max-w-md ${isPass ? "py-2" : ""}` : `${theme.cardClass} ${hasBackdrop ? "relative z-10" : ""} max-w-md w-full overflow-hidden`}>
        {hasBanner && <AdBanner slides={bannerSlides} className={isOpenLayout ? "mb-3 rounded-2xl" : ""} />}
        {/* ── Header — adapts to headerStyle (Bubbles shows the name in its footer instead) ── */}
        {!ownHeader && hasBanner && (
          <div className={`${theme.headerBg} flex items-center gap-3 px-4 py-2.5`} style={brandingHeaderStyle}>
            {logoUrl && !logoError ? <img src={logoUrl} alt={displayName} className="h-8 max-w-[96px] shrink-0 object-contain" style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.2))", mixBlendMode: "luminosity" as const }} onError={() => setLogoError(true)} /> : theme.showWifiIcon || logoError ? <Wifi className={`h-6 w-6 shrink-0 ${theme.headerText}`} /> : null}
            <div className="min-w-0 flex-1">
              <h1 className={`truncate text-base font-bold ${theme.headerText}`}>{displayName}</h1>
              {supportPhone && <p className={`flex items-center gap-1 text-[11px] ${theme.headerSub}`}><Phone className="h-3 w-3" />{supportPhone}</p>}
            </div>
          </div>
        )}
        {!ownHeader && !hasBanner && (
        <div
          className={`${theme.headerBg} ${
            theme.headerStyle === "large-hero" ? "p-8" :
            theme.headerStyle === "minimal" ? "p-4" :
            "p-6"
          } ${theme.headerStyle === "left-aligned" ? "text-left" : "text-center"} ${isCountdown ? "relative overflow-hidden" : ""}`}
          style={brandingHeaderStyle}
        >
          {isCountdown && <HeaderFireworks />}
          {logoUrl && !logoError ? (
            <div className={`flex ${theme.headerStyle === "left-aligned" ? "justify-start" : "justify-center"} mb-3`}>
              <img
                src={logoUrl}
                alt={displayName}
                className={`object-contain ${theme.headerStyle === "large-hero" ? "h-16 max-w-[180px]" : "h-12 max-w-[140px]"}`}
                style={{
                  filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.2))",
                  mixBlendMode: "luminosity" as const,
                }}
                onError={() => setLogoError(true)}
              />
            </div>
          ) : theme.showWifiIcon || logoError ? (
            <Wifi
              className={`${theme.headerStyle === "large-hero" ? "w-16 h-16" : "w-12 h-12"} ${
                theme.headerStyle === "left-aligned" ? "" : "mx-auto"
              } mb-3 ${theme.headerText}`}
            />
          ) : null}
          {isFestive && (
            <p className={`mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-200/90 ${theme.headerStyle === "left-aligned" ? "" : "justify-center"}`}>
              <span aria-hidden="true" className="text-amber-300">✦</span>
              Merry Christmas
              <span aria-hidden="true" className="text-amber-300">✦</span>
            </p>
          )}
          {isNewYear && <NewYearGreeting tone={isResolutions ? "dawn" : "night"} align={theme.headerStyle === "left-aligned" ? "left" : "center"} />}
          {isPass && (
            <p className="mb-1 flex items-center gap-2 font-[ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation_Mono',monospace] text-[10px] font-bold uppercase tracking-[0.3em] text-slate-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300 motion-reduce:animate-none" aria-hidden="true" />
              Departures · Wi-Fi
            </p>
          )}
          <h1 className={`${theme.headerStyle === "large-hero" ? "text-3xl" : theme.headerStyle === "minimal" ? "text-lg" : "text-2xl"} font-bold ${theme.headerText}`}>{displayName}</h1>
          {welcomeTitle && (
            <p className={`text-sm mt-1 ${theme.headerSub}`}>{welcomeTitle}</p>
          )}
          {supportPhone && (
            <p className={`text-xs mt-2 flex items-center gap-1 ${theme.headerSub} ${theme.headerStyle === "left-aligned" ? "" : "justify-center"}`}>
              <Phone className="w-3 h-3" />
              {supportPhone}
            </p>
          )}
        </div>

        )}

        {/* ── Content ── */}
        <div className={isBubbles ? "flex flex-col pt-1" : isOpenLayout ? "px-1 py-5" : "p-6"}>
          {/* Bubbles: plain text links replace the voucher box + reconnect button */}
          {isBubbles && (
            <div className="order-1 flex flex-wrap items-center justify-center gap-x-[18px]">
              {[
                { key: "voucher", label: "Have a voucher?", Icon: Ticket, onClick: () => setShowVoucherBox((v) => !v), expanded: showVoucherBox },
                { key: "receipt", label: "Have a receipt?", Icon: ReceiptText, onClick: () => openReconnectModal("phone"), expanded: undefined },
                { key: "login", label: "Login", Icon: Key, onClick: () => openReconnectModal("credentials"), expanded: undefined },
              ].map(({ key, label, Icon, onClick, expanded }) => (
                <button
                  key={key}
                  type="button"
                  onClick={onClick}
                  aria-expanded={expanded}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-[12px] text-[#725a67] hover:text-[#4a1538] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f5c]"
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Announcement Banner */}
          {announcement && !isChat && (
            <div className={`mb-5 px-4 py-3 rounded-lg ${theme.annBg} flex items-start gap-2 ${bo(2)} ${isBubbles ? "mt-3" : ""}`}>
              <Megaphone className={`w-4 h-4 mt-0.5 flex-shrink-0 ${theme.annIcon}`} />
              <p className={`text-sm ${theme.annText}`}>{announcement}</p>
            </div>
          )}

          {/* ── Loyalty Points Banner ── */}
          {loyaltyData?.program_active && (
            <div className={`mb-5 ${bo(10)}`}>
              {loyaltyData.has_loyalty ? (
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🏆</span>
                    <div>
                      <p className="text-sm font-semibold text-violet-800">
                        {loyaltyData.current_points.toLocaleString()} points
                      </p>
                      <p className="text-xs text-violet-500">
                        {loyaltyData.tier_name} tier
                      </p>
                    </div>
                  </div>
                  {loyaltyData.available_rewards.length > 0 ? (
                    <button
                      onClick={() => { setShowRedeemModal(true); setRedeemError(null) }}
                      className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      🎁 Redeem
                    </button>
                  ) : loyaltyData.all_hotspot_rewards.length > 0 ? (
                    <button
                      onClick={() => { setShowRedeemModal(true); setRedeemError(null) }}
                      className="px-3 py-1.5 bg-slate-100 text-slate-500 text-xs font-medium rounded-lg"
                    >
                      View Rewards
                    </button>
                  ) : null}
                </div>
              ) : loyaltyData.all_hotspot_rewards.length > 0 ? (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-50 border border-violet-100">
                  <span className="text-base">⭐</span>
                  <p className="text-xs text-violet-600">
                    Earn loyalty points with every purchase! Redeem for free internet.
                  </p>
                </div>
              ) : null}
            </div>
          )}

          {/* ── Voucher Redemption — top level, always visible ── */}
          {(!isBubbles || showVoucherBox) && (
          <div className={`mb-5 ${bo(3)} ${isBubbles ? "mt-3" : ""}`}>
            <div className={`flex rounded-xl border ${theme.inputBorder} overflow-hidden`}>
              <div className="relative flex-1">
                <Ticket className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${theme.mutedText}`} />
                <input
                  type="text"
                  placeholder="Have a voucher code? Enter here"
                  value={voucherCode}
                  autoFocus={isBubbles}
                  onChange={(e) => { setVoucherCode(e.target.value.toUpperCase()); setVoucherError(null) }}
                  className={`w-full pl-9 pr-3 py-3 text-sm border-0 outline-none ${theme.inputBg} ${theme.inputText} ${theme.inputPlaceholder}`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!voucherCode.trim()) { setVoucherError("Enter your voucher code"); return }
                  setShowPaymentModal(false)
                  handleVoucherRedeem()
                }}
                disabled={!voucherCode.trim() || voucherRedeeming}
                className={`px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${theme.ctaBg} ${theme.ctaText}`}
                style={brandingCtaStyle}
              >
                {voucherRedeeming ? <Loader2 className="w-4 h-4 animate-spin" /> : "Redeem"}
              </button>
            </div>
            {voucherError && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />{voucherError}
              </p>
            )}
          </div>
          )}

          {/* ── Phone reconnect button ── */}
          {!isBubbles && (
          <button
            type="button"
            onClick={() => {
              if (targetDevice === "tv" && !tvMacVerified) {
                setTvMacError("Verify your TV below first, then tap Reconnect")
                return
              }
              setShowPhoneModal(true)
              setReconnectPhoneError(null)
              setReconnectPhone('')
            }}
            className={`w-full mb-5 py-2.5 text-sm font-medium border rounded-xl transition-colors ${theme.planBorder} ${theme.mutedText} hover:opacity-70`}
          >
            {targetDevice === "tv"
              ? "Already paid? Reconnect your TV"
              : "Already paid? Reconnect or add a device"}
          </button>
          )}

          {/* Ad: rewarded (free WiFi) or plain sponsored (no reward) */}
          {availableAd && (
            availableAd.reward_enabled && availableAd.reward_minutes > 0 ? (
              <button
                type="button"
                onClick={() => { setShowAdModal(true); setAdCompleted(false); setAdError(null) }}
                className={`w-full mb-4 flex items-center justify-between px-4 py-3.5 rounded-xl border-2 border-dashed border-green-400 bg-green-50 hover:bg-green-100 transition-all group ${bo(9)}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-green-800">Watch a short Ad — Get {availableAd.reward_minutes} Min FREE</p>
                    <p className="text-xs text-green-600">No payment needed. Just watch the short ad.</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-green-500 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/>
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { setShowAdModal(true); setAdCompleted(false); setAdError(null) }}
                className={`w-full mb-4 flex items-center justify-between px-4 py-3 rounded-xl border ${theme.planBorder} ${theme.planBg} hover:opacity-90 transition-all group ${bo(9)}`}
              >
                <div className="flex items-center gap-3 text-left">
                  <Megaphone className={`w-5 h-5 flex-shrink-0 ${theme.annIcon}`} />
                  <div>
                    <p className={`text-sm font-semibold ${theme.planTitle}`}>{availableAd.name}</p>
                    <p className={`text-xs ${theme.mutedText}`}>Sponsored · Tap to view</p>
                  </div>
                </div>
              </button>
            )
          )}

          {/* ── FREE TRIAL SECTION ── */}
          {freeTrialPlans.length > 0 && (
            <div className={`mb-5 ${bo(4)} ${isBubbles ? "mt-3" : ""}`}>
              {freeTrialPlans.map(plan => (
                <div key={plan.id} className="relative overflow-hidden rounded-2xl border-2 border-dashed border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 p-5 mb-3">
                  <div className="absolute top-3 right-3">
                    <span className="bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide">
                      FREE
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">{plan.name}</h3>
                      <p className="text-sm text-green-700">{plan.duration_display} · No payment needed</p>
                    </div>
                  </div>

                  {plan.description && (
                    <p className="text-sm text-gray-600 mb-3">{plan.description}</p>
                  )}

                  {freeTrialAlreadyClaimed && (
                    <div className="mb-3 flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      This device has already used the free trial.
                    </div>
                  )}

                  {freeTrialError && !freeTrialAlreadyClaimed && (
                    <div className="mb-3 flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      {freeTrialError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleClaimFreeTrial(plan)}
                    disabled={freeTrialClaiming || freeTrialAlreadyClaimed || (targetDevice === "tv" && !tvMacVerified)}
                    className="w-full py-3 bg-green-500 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    {freeTrialClaiming ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Activating...</>
                    ) : freeTrialAlreadyClaimed ? (
                      'Trial already used on this device'
                    ) : (
                      <><Zap className="w-5 h-5" /> Get Free {plan.duration_display}</>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* DEVICE TARGET TOGGLE */}
          <div className={`mb-2 p-1.5 rounded-xl flex items-center ${toggleTrack} ${bo(11)}`}>
            <button
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${targetDevice === 'this' ? `bg-white shadow-sm ${toggleOnInk}` : toggleIdleInk}`}
              onClick={() => setTargetDevice('this')}
            >
              <Smartphone className="w-4 h-4" /> This Device
            </button>
            <button
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${targetDevice === 'tv' ? `bg-white shadow-sm ${toggleOnInk}` : toggleIdleInk}`}
              onClick={() => {
                setTargetDevice('tv')
                // Bubbles puts the TV steps above the plans, so bring them into view
                if (isBubbles) window.setTimeout(() => tvGuideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50)
              }}
            >
              <Monitor className="w-4 h-4" /> Pay for my TV
            </button>
          </div>
          <p className={`mb-5 text-center text-xs ${theme.mutedText} ${bo(11)}`}>
            {targetDevice === 'this'
              ? "Want internet on your Smart TV? Tap “Pay for my TV”."
              : "You pay from your phone and your TV gets the internet. Follow the steps below."}
          </p>

          {/* TV GUIDED VERIFICATION */}
          {targetDevice === 'tv' && (
            <div ref={tvGuideRef} className={`${bo(5)} ${isBubbles ? "mt-3" : ""}`}>
              <TvPayGuide
                verified={tvMacVerified}
                mode={tvPayMode}
                onModeChange={(m) => {
                  setTvPayMode(m)
                  setTvSelectedDevice(null)
                  setTvMacVerified(false)
                  setTvMacError(null)
                }}
                scanLoading={tvScanLoading}
                devices={tvScannedDevices}
                selected={tvSelectedDevice}
                onScan={handleScanDevices}
                onSelect={handleSelectScannedDevice}
                macInput={tvMacInput}
                onMacInputChange={(v) => { setTvMacInput(v); setTvMacError(null) }}
                onConfirmManual={handleConfirmManualMac}
                lastDigits={tvMacLastDigits}
                onLastDigitsChange={(v) => {
                  setTvMacLastDigits(v.toUpperCase().replace(/[^A-F0-9:\-]/g, ""))
                  setTvMacError(null)
                }}
                onVerifyDigits={handleVerifyMacDigits}
                error={tvMacError}
                onReset={() => {
                  setTvMacVerified(false)
                  setTvSelectedDevice(null)
                  setTvMacLastDigits("")
                  setTvMacInput("")
                  setTvMacError(null)
                }}
                supportPhone={supportPhone}
                swahili={/^(KE|KEN|KENYA)$/i.test(String(paymentLocale.country || ""))}
              />
            </div>
          )}

          <p className={isChat ? "hidden" : isBubbles ? "order-8 mt-2 mb-4 text-center text-xs text-[#725a67]" : `${theme.headerStyle === "left-aligned" ? "text-left" : "text-center"} mb-6 ${theme.bodyText}`}>
            {welcomeMessage || `Select a plan and pay with ${paymentLocale.provider} to get connected`}
          </p>

          {/* Confirm-TV reminder */}
          {targetDevice === 'tv' && !tvMacVerified && (
            <p className={`mb-3 text-center text-xs font-semibold text-amber-600 ${bo(6)}`}>
              Confirm your TV above first, then choose a plan.
            </p>
          )}

          {/* Plan Cards - Layout varies by theme */}
          {targetDevice === 'tv' && paidPlans.length === 0 ? (
            <div className={`mb-6 rounded-xl border-2 border-dashed p-6 text-center ${theme.planBorder} ${theme.planBg} ${bo(7)}`}>
              <Monitor className={`w-8 h-8 mx-auto mb-2 ${theme.mutedText}`} />
              <p className={`text-sm font-medium ${theme.planTitle}`}>No TV plans available</p>
              <p className={`text-xs mt-1 ${theme.mutedText}`}>
                Ask the ISP to add a TV plan, or switch to &quot;This Device&quot; to buy a regular plan.
              </p>
            </div>
          ) : (
          <div className={`mb-6 ${bo(7)} ${
            theme.layoutType === "grid" 
              ? "grid grid-cols-2 gap-3" 
              : theme.layoutType === "compact"
              ? "flex flex-wrap gap-2"
              : theme.layoutType === "bubbles"
              ? `mt-4 ${BUBBLE_GRID_CLASS}`
              : isOpenLayout
              ? ""
              : "space-y-3"
          }`}>
            {isBubbles && (
              <BubblePlans
                plans={paidPlans}
                selectedId={selectedPlan?.id}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                onPick={selectPlanAndPay}
              />
            )}
            {isSpotlight && (
              <SpotlightPlans
                plans={paidPlans}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                hideSpeed={portalConfig?.hide_plan_speed}
                onPay={selectPlanAndPay}
              />
            )}
            {isChat && (
              <ChatPlans
                plans={paidPlans}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                hideSpeed={portalConfig?.hide_plan_speed}
                displayName={displayName}
                logoUrl={logoError ? null : logoUrl}
                supportPhone={supportPhone}
                greeting={welcomeTitle || welcomeMessage}
                announcement={announcement}
                provider={paymentLocale.provider}
                onPay={selectPlanAndPay}
              />
            )}
            {isVending && (
              <VendingPlans
                plans={paidPlans}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                hideSpeed={portalConfig?.hide_plan_speed}
                displayName={displayName}
                logoUrl={logoError ? null : logoUrl}
                onPay={selectPlanAndPay}
              />
            )}
            {isAdvent && (
              <AdventPlans
                plans={paidPlans}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                hideSpeed={portalConfig?.hide_plan_speed}
                onPay={selectPlanAndPay}
              />
            )}
            {isResolutions && (
              <ResolutionPlans
                plans={paidPlans}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                hideSpeed={portalConfig?.hide_plan_speed}
                onPay={selectPlanAndPay}
              />
            )}
            {isPass && (
              <BoardingPassPlans
                plans={paidPlans}
                formatPrice={(p) => formatPaymentAmount(p.price, (paymentLocale.country === "TZ" ? "TZS" : p.currency || paymentLocale.currency))}
                hideSpeed={portalConfig?.hide_plan_speed}
                carrier={displayName}
                onPay={selectPlanAndPay}
              />
            )}
            {theme.layoutType === "featured" && paidPlans.some(p => p.is_popular) && (
              <div className="mb-3">
                {paidPlans.filter(p => p.is_popular).map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => selectPlanAndPay(plan)}
                    className={`w-full text-left border-2 rounded-2xl p-5 transition-all ${
                      selectedPlan?.id === plan.id
                        ? `${theme.planSelectedBorder} ${theme.planSelectedBg} shadow-lg ring-2 ring-opacity-50`
                        : `${theme.planBorder} ${theme.planBg} hover:shadow-md`
                    }`}
                    style={selectedPlan?.id === plan.id ? brandingSelectedBorderStyle : undefined}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`text-xs font-bold px-2 py-1 rounded-full ${theme.planPopularBg} ${theme.planPopularText}`}
                        style={branding?.primary_color ? { backgroundColor: branding.primary_color } : undefined}
                      >
                        ★ POPULAR
                      </span>
                      {selectedPlan?.id === plan.id && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                    </div>
                    <div className="flex justify-between items-center">
                      <div>
                        <span className={`text-lg font-bold ${theme.planTitle}`}>{plan.name}</span>
                        <div className={`flex items-center gap-3 mt-1 text-sm ${theme.planSub}`}>
                          <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{plan.duration_display}</span>
                          {!portalConfig?.hide_plan_speed && (
                            plan.download_speed ? (
                              <>
                                <span className="flex items-center gap-1 text-green-600"><ArrowDown className="w-3.5 h-3.5" />{plan.download_speed} {plan.speed_unit || 'Mbps'}</span>
                                <span className="flex items-center gap-1 text-blue-600"><ArrowUp className="w-3.5 h-3.5" />{plan.upload_speed} {plan.speed_unit || 'Mbps'}</span>
                              </>
                            ) : <span className="flex items-center gap-1"><Zap className="w-4 h-4" />{plan.speed_display}</span>
                          )}
                        </div>
                      </div>
                      <span className={`text-2xl font-bold ${theme.planPrice}`} style={brandingPriceStyle}>
                        {formatPaymentAmount(plan.price, (paymentLocale.country === "TZ" ? "TZS" : plan.currency || paymentLocale.currency))}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {(isOpenLayout ? [] : theme.layoutType === "featured" ? paidPlans.filter(p => !p.is_popular) : paidPlans).map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => selectPlanAndPay(plan)}
                className={`text-left border-2 transition-all ${planFocusClass} ${
                  theme.layoutType === "grid" 
                    ? "rounded-xl p-3 flex flex-col" 
                    : theme.layoutType === "compact"
                    ? "rounded-lg p-2 flex-1 min-w-[140px]"
                    : "w-full rounded-xl p-4"
                } ${
                  selectedPlan?.id === plan.id
                    ? `${theme.planSelectedBorder} ${theme.planSelectedBg} shadow-md`
                    : `${theme.planBorder} ${theme.planBg} hover:shadow-sm`
                }`}
                style={selectedPlan?.id === plan.id ? brandingSelectedBorderStyle : undefined}
              >
                {theme.layoutType === "grid" ? (
                  <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-semibold text-sm ${theme.planTitle}`}>{plan.name}</span>
                      {selectedPlan?.id === plan.id && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                    </div>
                    {plan.is_popular && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full w-fit mb-2 ${theme.planPopularBg} ${theme.planPopularText}`}
                        style={branding?.primary_color ? { backgroundColor: branding.primary_color } : undefined}>POPULAR</span>
                    )}
                    <div className={`text-xs space-y-1 ${theme.planSub} flex-1`}>
                      <div className="flex items-center gap-1"><Clock className="w-3 h-3" />{plan.duration_display}</div>
                      {!portalConfig?.hide_plan_speed && (
                        <div className="flex items-center gap-1"><Zap className="w-3 h-3" />{plan.speed_display}</div>
                      )}
                      {plan.simultaneous_devices && plan.simultaneous_devices > 0 && (
                        <div className="flex items-center gap-1"><Users className="w-3 h-3" />{plan.simultaneous_devices} devices</div>
                      )}
                    </div>
                    <div className={`text-lg font-bold mt-2 ${theme.planPrice}`} style={brandingPriceStyle}>
                      {formatPaymentAmount(plan.price, (paymentLocale.country === "TZ" ? "TZS" : plan.currency || paymentLocale.currency))}
                    </div>
                  </div>
                ) : theme.layoutType === "compact" ? (
                  <div className="text-center">
                    <span className={`font-semibold text-sm block ${theme.planTitle}`}>{plan.name}</span>
                    <span className={`text-xs ${theme.planSub}`}>{plan.duration_display}</span>
                    <div className={`text-lg font-bold ${theme.planPrice}`} style={brandingPriceStyle}>
                      {formatPaymentAmount(plan.price, (paymentLocale.country === "TZ" ? "TZS" : plan.currency || paymentLocale.currency))}
                    </div>
                    {selectedPlan?.id === plan.id && <CheckCircle2 className="w-4 h-4 text-green-500 mx-auto mt-1" />}
                  </div>
                ) : (
                  <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${theme.planTitle}`}>{plan.name}</span>
                      {plan.is_popular && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${theme.planPopularBg} ${theme.planPopularText}`}
                          style={branding?.primary_color ? { backgroundColor: branding.primary_color } : undefined}
                        >
                          POPULAR
                        </span>
                      )}
                      {selectedPlan?.id === plan.id && (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      )}
                    </div>
                    <div className={`flex flex-wrap items-center gap-3 mt-2 text-sm ${theme.planSub}`}>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {plan.duration_display}
                      </span>
                      {!portalConfig?.hide_plan_speed && (
                        plan.download_speed || plan.upload_speed ? (
                          <>
                            <span className="flex items-center gap-1 text-green-600">
                              <ArrowDown className="w-3.5 h-3.5" />
                              {plan.download_speed} {plan.speed_unit || 'Mbps'}
                            </span>
                            <span className="flex items-center gap-1 text-blue-600">
                              <ArrowUp className="w-3.5 h-3.5" />
                              {plan.upload_speed} {plan.speed_unit || 'Mbps'}
                            </span>
                          </>
                        ) : plan.speed_display ? (
                          <span className="flex items-center gap-1">
                            <Zap className="w-4 h-4" />
                            {plan.speed_display}
                          </span>
                        ) : null
                      )}
                    </div>
                    <div className={`flex flex-wrap items-center gap-3 mt-1 text-xs ${theme.planSub}`}>
                      {plan.limitation_type !== "UNLIMITED" && plan.data_limit_value ? (
                        <span className="flex items-center gap-1">
                          <Database className="w-3 h-3" />
                          {plan.data_limit_display}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-green-600">
                          <Zap className="w-3 h-3" />
                          Unlimited Data
                        </span>
                      )}
                      {plan.simultaneous_devices && plan.simultaneous_devices > 0 && (
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {plan.simultaneous_devices} {plan.simultaneous_devices === 1 ? 'device' : 'devices'}
                        </span>
                      )}
                    </div>
                    {plan.description && (
                      <p className={`text-xs mt-1 ${theme.planSub}`}>{plan.description}</p>
                    )}
                  </div>
                <div className="text-right ml-3">
                  <span className={`text-xl font-bold ${theme.planPrice}`} style={brandingPriceStyle}>
                    {formatPaymentAmount(plan.price, (paymentLocale.country === "TZ" ? "TZS" : plan.currency || paymentLocale.currency))}
                  </span>
                </div>
                </div>
                )}
              </button>
            ))}
          </div>
          )}

          {/* Bubbles footer: the ISP logo and name (the other themes show these in the header) */}
          {isBubbles && (
            <div className="order-12 mt-4 flex flex-col items-center gap-1.5 text-center">
              {logoUrl && !logoError && (
                <img src={logoUrl} alt="" className="h-8 max-w-[120px] object-contain" onError={() => setLogoError(true)} />
              )}
              <p className="text-[13px] font-semibold text-[#4a1538]">{displayName}</p>
              {welcomeTitle && <p className="text-xs text-[#725a67]">{welcomeTitle}</p>}
            </div>
          )}

          {/* Support footer */}
          {supportPhone && (
            <p className={`text-center text-xs mt-4 ${theme.footerText} ${bo(12)}`}>
              Need help? Call{" "}
              <a href={`tel:${supportPhone}`} className="underline">
                {supportPhone}
              </a>
            </p>
          )}
        </div>
      </div>

      {previewTemplateId !== null && !embedPreview && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-4">
          <span className="rounded-full bg-black/75 px-3 py-1.5 text-[11px] font-medium text-white shadow-lg backdrop-blur">
            Previewing theme {previewTemplateId} · not saved
          </span>
        </div>
      )}

      {/* ━━━ PAYMENT MODAL (M-Pesa only) ━━━ */}
      {showPaymentModal && selectedPlan && (
        <PaymentModal
          selectedPlan={selectedPlan}
          phoneNumber={phoneNumber}
          phoneError={phoneError}
          error={error}
          theme={theme}
          branding={branding}
          portalConfig={portalConfig}
          locale={paymentLocale}
          targetDevice={targetDevice}
          tvMacVerified={tvMacVerified}
          onPhoneChange={handlePhoneChange}
          onPay={handlePay}
          onClose={() => setShowPaymentModal(false)}
        />
      )}

      {/* ━━━ AD VIDEO MODAL ━━━ */}
      {showAdModal && availableAd && (
        <AdVideoModal
          availableAd={availableAd}
          hasReward={availableAd.reward_enabled && availableAd.reward_minutes > 0}
          adVideoCountdown={adVideoCountdown}
          adCompleted={adCompleted}
          adGranting={adGranting}
          adError={adError}
          videoRef={videoRef}
          onVideoLoaded={handleAdVideoLoaded}
          onVideoTimeUpdate={handleAdVideoTimeUpdate}
          onComplete={handleAdComplete}
          onClose={() => setShowAdModal(false)}
        />
      )}

      {/* ━━━ LOYALTY REDEEM MODAL ━━━ */}
      {showRedeemModal && loyaltyData && (
        <LoyaltyRedeemModal
          loyaltyData={loyaltyData}
          redeemLoading={redeemLoading}
          redeemError={redeemError}
          canonicalUsername={canonicalUsername}
          routerId={routerId}
          loginUrl={loginUrl}
          onRedeem={handleLoyaltyRedeem}
          onClose={() => setShowRedeemModal(false)}
        />
      )}

      {/* ━━━ PHONE RECONNECT / MULTI-DEVICE MODAL ━━━ */}
      {showPhoneModal && (
        <PhoneReconnectModal
          reconnectPhone={reconnectPhone}
          reconnectPhoneError={reconnectPhoneError}
          reconnectPhoneLoading={reconnectPhoneLoading}
          theme={theme}
          locale={paymentLocale}
          forTv={targetDevice === "tv"}
          initialMode={reconnectMode}
          onPhoneChange={(value) => {
            setReconnectPhone(value)
            setReconnectPhoneError(null)
          }}
          onReconnect={handlePhoneReconnect}
          onCredentialReconnect={handleCredentialReconnect}
          onClearError={() => setReconnectPhoneError(null)}
          onClose={() => setShowPhoneModal(false)}
        />
      )}

      {/* ━━━ HOTSPOT SUPPORT CHAT WIDGET ━━━ */}
      <ChatWidget routerId={routerId} tenant={getTenant()} theme={theme} locale={paymentLocale} />
    </div>
  )
}
