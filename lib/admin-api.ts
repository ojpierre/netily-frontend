/**
 * Admin API Service for ISP Management System
 * Aligned with Django Backend Swagger API
 * Supports multi-tenant subdomains
 */

import type {
  LoginResponse,
  User,
  Customer,
  CustomerService,
  PaginatedResponse,
  DashboardStats,
  AuditLog,
  OLT,
  PONPort,
  ONU,
  Subnet,
  IPAddress,
  DHCPLease,
  CPEDevice,
  CPETask,
  Invoice,
  InvoiceItem,
  Payment,
  MpesaConfiguration,
  IotecConfiguration,
  IotecConfigurationInput,
  MpesaTransaction,
  Technician,
  DispatchJob,
  EquipmentItem,
  EquipmentType,
  EquipmentCondition,
  EquipmentAssignment,
  Supplier,
  StockAlert,
  Alert,
  AlertRule,
  Plan,
  PlanDashboardStats,
  BillingCycle,
  BillingCycleSummary,
  PaymentMethod,
  Receipt,
  VoucherBatch,
  Voucher,
  VoucherUsage,
  VoucherBatchStats,
  InvoiceDashboardStats,
  PaymentDashboardStats,
  CustomerOutstanding,
  Router,
  AccessPoint,
  AccessPointPositionUpdate,
  AccessPointStatusMap,
  RouterMetrics,
  RouterEvent,
  RouterReachabilityResponse,
  RouterDashboardStats,
  RouterVPNStatus,
  // Load Balancing
  LoadBalanceMode,
  LoadBalanceUplink,
  LoadBalanceState,
  // Router Live Management types
  RouterLiveStatus,
  RouterSystemHealth,
  HotspotUser,
  ActiveHotspotUser,
  HotspotUserStats,
  CreateHotspotUserRequest,
  PPPoEUser,
  ActivePPPoESession,
  PPPoEUserStats,
  CreatePPPoEUserRequest,
  FirewallRule,
  CreateFirewallRuleRequest,
  SimpleQueue,
  CreateQueueRequest,
  RouterInterface,
  InterfaceTraffic,
  RouterLogEntry,
  WirelessInterface,
  WirelessRegistration,
  RouterActionResponse,
  PingResult,
  // Analytics types
  AnalyticsDashboard,
  AnalyticsKPIs,
  RevenueData,
  UserGrowthData,
  PlanPerformance,
  LocationAnalytics,
  RouterAnalytics,
  PaymentMethodAnalytics,
  PaymentStats,
  UserTypeDistribution,
  RevenueByType,
  RevenueForecast,
  RevenueTargetProgress,
  NetworkStats,
  // Support Ticket types
  SupportTicket,
  SupportTicketMessage,
  SupportTicketStats,
  CreateTicketRequest,
  TicketReplyRequest,
  // SMS types
  SMSMessage,
  SMSTemplate,
  SMSEventTemplate,
  SMSCampaign,
  SMSStats,
  SendSMSRequest,
  SendBulkSMSRequest,
  SMSBalance,
  SMSNotificationSettings,
  SMSWallet,
  SMSUnitTopup,
  SMSGatewayConfig,        
  SMSGatewayConfigWrite,
  SupportChatConversation,
  SupportChatMessage,
  TenantSupportChatCurrent,
  // Staff types
  CreateStaffUserRequest,
  CreateStaffUserResponse,
  StaffRole,
  // Subscription & Payout types
  NetilyPlan,
  CompanySubscription,
  SubscriptionPayment,
  ISPPayoutConfig,
  ISPSettlement,
  UsageStats,
  SettlementSummary,
  // Hotspot types
  HotspotPlan,
  HotspotSession,
  HotspotBranding,
  HotspotPruneSettings,
  // VPN types
  VPNServer,
  VPNCertificate,
  VPNConnection,
  VPNDashboardStats,
  CreateVPNCertificateRequest,
  VPNCertificateWithConfig,
  // IP Pool types
  IPPool,
  IPPoolsByRouter,
  IPPoolStatistics,
  IPPoolType,
  AvailableIPsResponse,
  SubnetPrefixOptionsResponse,
  // RADIUS types
  RADIUSUser,
  RADIUSProfile,
  RADIUSNAS,
  RADIUSAccountingSession,
  RADIUSDashboardStats,
  CreateRADIUSUserRequest,
  UpdateRADIUSUserRequest,
  CreateRADIUSProfileRequest,
  CreateRADIUSNASRequest,
  // NEW: RADIUS Multi-Tenant types
  RADIUSTenantConfig,
  CustomerRADIUSCredentials,
  // Online session type
  OnlineSession,
  // Platform Changelog types
  PlatformChangelog,
  // Feature Request types
  FeatureRequest,
   // Voucher types
  VoucherGeneratePayload,
  VoucherGenerateResponse,
  VoucherListResponse,
  ActiveSubscriptionsResponse,
  CustomerAvailablePlansResponse,
  CustomerPlanChangeResponse,
  // Loyalty types
  LoyaltySettings,
  LoyaltyTier,
  LoyaltyMember,
  LoyaltyReward,
  PointsTransaction,
  PointsRule,
  LoyaltyStats,
  LoyaltySearchResult,
  // Hotspot Client Detail types
  HotspotClientDetailResponse,
  // Hotspot Chat types
  HotspotChatThread,
  HotspotChatMessage,
  // Network Map types
  NetworkMapElement,
  // IP Binding types
  IPBinding,
  KnownHost,
  // Expenses & Inventory types
  Expense,
  ExpenseSummary,
} from './types'

import { getApiBaseUrl } from './subdomain'
import type { NotificationContact, NotificationContactInput, NotificationContactsResponse } from './notification-contacts'

// Re-export for backward compatibility
export type { Customer }

export interface AdminLoginResponse extends LoginResponse {
  user: User
}
export interface AdminLoginChallengeResponse {
  requires_otp: true
  challenge_id: string
  email: string
  message: string
  expires_in: number
  resend_available_in: number
  max_resends: number
}
export interface AdminLoginOtpResendResponse {
  requires_otp: true
  challenge_id: string
  email: string
  message: string
  expires_in: number
  resend_available_in: number
  resend_count: number
  max_resends: number
}

export interface AdminUser extends User {}

export interface PaymentMethodPinStatus {
  configured: boolean
  unlocked: boolean
  bypass: boolean
  can_setup: boolean
  locked_seconds: number
  unlock_seconds: number
  updated_at?: string | null
  unlock_token?: string | null
}

export interface AdminStats extends DashboardStats {}

const ADMIN_ALLOWED_ROLES = ['admin', 'staff', 'technician', 'accountant', 'support', 'superadmin', 'super_admin']

const getPlatformAdminEmails = (): string[] =>
  String(process.env.NEXT_PUBLIC_PLATFORM_ADMIN_EMAILS || '')
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)

// ==========================================
// CONFIGURATION
// ==========================================

// Get environment variable (inlined at build time for client)
const ENV_API_URL = process.env.NEXT_PUBLIC_API_URL
const ENV_API_PORT = process.env.NEXT_PUBLIC_API_PORT || '8000'
const debugAdminApi = (...args: unknown[]) => {
  if (process.env.NODE_ENV !== 'production') console.log(...args)
}

// Smart API URL detection
const getBaseUrl = (): string => {
  // During SSR, use environment variable or default
  if (typeof window === 'undefined') {
    return ENV_API_URL || 'http://127.0.0.1:8000/api/v1'
  }
  
  const hostname = window.location.hostname
  const protocol = window.location.protocol
  
  debugAdminApi('[AdminAPI] Detecting URL for hostname:', hostname)
  
  // Case 1: Local development with subdomains (e.g., yellow2.localhost)
  // Use same hostname with different port for API
  if (hostname.endsWith('.localhost') || hostname === 'localhost') {
    const url = `${protocol}//${hostname}:${ENV_API_PORT}/api/v1`
    debugAdminApi('[AdminAPI] Local subdomain mode:', url)
    return url
  }
  
  // Case 2: IP-based local development (127.0.0.1, 192.168.x.x)
  if (hostname.startsWith('127.') || hostname.startsWith('192.168.')) {
    const url = `${protocol}//${hostname}:${ENV_API_PORT}/api/v1`
    debugAdminApi('[AdminAPI] IP-based local mode:', url)
    return url
  }
  
  // Case 3: ngrok/pinggy/tunnels - MUST use ENV_API_URL
  // These are public URLs that can't reach localhost
  if (hostname.includes('ngrok') || hostname.includes('pinggy') || 
      hostname.includes('loca.lt') || hostname.includes('localhost.run')) {
    if (ENV_API_URL && ENV_API_URL.trim() !== '') {
      debugAdminApi('[AdminAPI] Tunnel mode, using ENV_API_URL:', ENV_API_URL)
      return ENV_API_URL
    }
    console.warn('[AdminAPI] WARNING: Using tunnel but NEXT_PUBLIC_API_URL not set!')
    // Fallback to dynamic detection (may not work)
    return getApiBaseUrl()
  }
  
  // Case 4: Production domains (e.g. pink4.netily.co.ke, netily.co.ke, bentrextechnologies.com)
  // For tenant subdomains and custom domains, use same-origin /api/v1 so:
  //   - No CORS needed (request stays on same domain)
  //   - nginx routes /api/ to Django, which reads the Host header for tenant detection
  //   - Only use ENV_API_URL for the bare domain (netily.co.ke / www.netily.co.ke)
  const KNOWN_DOMAINS = ['netily.co.ke', 'bentrextechnologies.com']
  const isKnownDomain = KNOWN_DOMAINS.some(d => hostname === d || hostname === `www.${d}`)
  
  // This detects if we are on a known tenant domain (subdomain OR custom root)
  const isTenantSubdomain = KNOWN_DOMAINS.some(d => hostname.endsWith(`.${d}`) && hostname !== `www.${d}` && hostname !== `api.${d}`)
  const isCustomDomain = KNOWN_DOMAINS.some(d => hostname === d || hostname === `www.${d}`)

  if (isTenantSubdomain || isCustomDomain) {
    // Same-origin: pink4.netily.co.ke/api/v1/... → nginx → Django
    // OR: bentrextechnologies.com/api/v1/... → nginx → Django
    const url = `${protocol}//${hostname}/api/v1`
    debugAdminApi('[AdminAPI] Tenant domain (same-origin):', url)
    return url
  }

  if (ENV_API_URL && ENV_API_URL.trim() !== '') {
    debugAdminApi('[AdminAPI] Production mode, using ENV_API_URL:', ENV_API_URL)
    return ENV_API_URL
  }
  
  // Fallback: Use subdomain detection from subdomain.ts
  const dynamicUrl = getApiBaseUrl()
  debugAdminApi('[AdminAPI] Fallback to dynamic URL:', dynamicUrl)
  return dynamicUrl
}

// ==========================================
// ADMIN API SERVICE CLASS
// ==========================================

export interface CustomerPortalThemeSetting {
  customer_portal_theme: string
  /** Holiday theme booked for a date window (empty = none). */
  customer_portal_holiday_theme: string
  customer_portal_holiday_start: string | null
  customer_portal_holiday_end: string | null
  customer_portal_holiday_preset: string
}

function toPortalThemeSetting(data: any, fallback: Partial<CustomerPortalThemeSetting> = {}): CustomerPortalThemeSetting {
  return {
    customer_portal_theme: data?.customer_portal_theme || fallback.customer_portal_theme || 'classic',
    customer_portal_holiday_theme: data?.customer_portal_holiday_theme ?? fallback.customer_portal_holiday_theme ?? '',
    customer_portal_holiday_start: data?.customer_portal_holiday_start ?? fallback.customer_portal_holiday_start ?? null,
    customer_portal_holiday_end: data?.customer_portal_holiday_end ?? fallback.customer_portal_holiday_end ?? null,
    customer_portal_holiday_preset: data?.customer_portal_holiday_preset ?? fallback.customer_portal_holiday_preset ?? '',
  }
}

class AdminApiService {
  private get baseUrl(): string {
    return getBaseUrl()
  }

  // ------------------------------------------
  // UTILITY METHODS
  // ------------------------------------------

  private getAuthHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    const token = this.getAdminToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    if (typeof window !== 'undefined') {
      const unlock = sessionStorage.getItem(this.hostScopedKey('paymentMethodsUnlock'))
      if (unlock) headers['X-Payment-Methods-Unlock'] = unlock
    }
    
    return headers
  }

  private hostScopedKey(base: string): string {
    if (typeof window === 'undefined') return base
    return `${base}:${window.location.hostname}`
  }

  private getAdminToken(): string | null {
    if (typeof window !== 'undefined') {
      const storage = this.pickTokenStorage()
      return storage?.getItem(this.hostScopedKey('adminToken')) || storage?.getItem('adminToken') || null
    }
    return null
  }

  private isPlatformAdminEmail(email?: string | null): boolean {
    if (!email) return false
    return getPlatformAdminEmails().includes(String(email).toLowerCase())
  }

  private isAdminLikeUser(user: any): boolean {
    const role = String(user?.role || '').toLowerCase()
    const hasAdminRole = ADMIN_ALLOWED_ROLES.includes(role)
    const isStaffOrSuper = !!user?.is_staff || !!user?.is_superuser
    return hasAdminRole || isStaffOrSuper || this.isPlatformAdminEmail(user?.email)
  }

  private tokenLooksAdmin(token: string | null): boolean {
    if (!token) return false
    try {
      const payload = JSON.parse(atob(token.split('.')[1] || ''))
      return this.isAdminLikeUser(payload)
    } catch {
      return false
    }
  }

  private getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      const storage = this.pickTokenStorage()
      return storage?.getItem(this.hostScopedKey('adminRefreshToken')) || storage?.getItem('adminRefreshToken') || null
    }
    return null
  }

  // ============================================================
  // FIX 2: handleResponse - Show real error message instead of "Session expired"
  // For login/auth endpoints, a 401 means "bad credentials", not "expired session".
  // Never attempt a token refresh here — there's no valid session to refresh yet.
  // ============================================================
  private async handleResponse<T>(response: Response, opts?: { isAuthEndpoint?: boolean }): Promise<T> {
    if (!response.ok) {
      // For login/auth endpoints, a 401 means "bad credentials", not "expired session".
      // Never attempt a token refresh here — there's no valid session to refresh yet,
      // and doing so previously caused the real error message to be swallowed and
      // replaced with a misleading "Session expired" string.
      if (response.status === 401 && !opts?.isAuthEndpoint) {
        const refreshed = await this.tryRefreshToken()
        if (refreshed) {
          throw new Error('TOKEN_REFRESHED')
        }
        throw new Error('Session expired. Please login again.')
      }

      // Parse error response - preserve field-specific errors for 400 responses
      const error = await response.json().catch(() => ({ 
        detail: `Server error: ${response.status}` 
      }))

      if (response.status === 403 && (error.demo_mode || error.code === 'DEMO_MODE_READ_ONLY')) {
        const message = error.detail || error.message || 'You are in demo mode. Changes are disabled for this workspace.'
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('netily-demo-mode-blocked', {
            detail: { message },
          }))
        }
        const demoError = new Error(message) as Error & { status?: number; code?: string; data?: unknown }
        demoError.status = 403
        demoError.code = error.code || 'DEMO_MODE_READ_ONLY'
        demoError.data = error
        throw demoError
      }

      if (response.status === 403 && String(error.detail || '').includes('Payment Methods PIN')) {
        const message = error.detail || 'Verify the Payment Methods PIN before continuing.'
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('netily-payment-pin-required', { detail: { message } }))
        }
        const pinError = new Error(message) as Error & { status?: number; code?: string; data?: unknown }
        pinError.status = 403
        pinError.code = 'PAYMENT_METHOD_PIN_REQUIRED'
        pinError.data = error
        throw pinError
      }

      if (response.status === 403) {
        const message = error.detail || error.message || 'Your staff role is not allowed to perform this action.'
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('netily-staff-access-blocked', {
            detail: { message },
          }))
        }
        const accessError = new Error(message) as Error & { status?: number; code?: string; data?: unknown }
        accessError.status = 403
        accessError.code = error.code || 'RBAC_ACCESS_DENIED'
        accessError.data = error
        throw accessError
      }

      // Auth endpoint 401 — surface the backend's actual message
      if (response.status === 401) {
        throw new Error(error.detail || error.message || 'Invalid email or password.')
      }

      // Handle 404 Not Found
      if (response.status === 404) {
        throw new Error(error.detail || error.message || 'Not found.')
      }

      // Handle 402 Payment Required - don't block login flow, let TrialGuard handle it
      if (response.status === 402) {
        const paymentError = new Error(error.message || 'Payment required') as any
        paymentError.status = 402
        paymentError.code = error.code || 'SUBSCRIPTION_EXPIRED'
        paymentError.isPaymentRequired = true
        throw paymentError
      }

      // Handle 409 Conflict - preserve full response data (e.g. payment_count)
      if (response.status === 409) {
        const conflictError = new Error(error.detail || 'Conflict') as any
        conflictError.status = 409
        conflictError.data = error
        throw conflictError
      }

      if (response.status === 423) {
        const lockedError = new Error(error.detail || 'This security check is temporarily locked.') as Error & { status?: number; data?: unknown }
        lockedError.status = 423
        lockedError.data = error
        throw lockedError
      }
      
      // For 400 Bad Request, extract the specific backend message
      if (response.status === 400) {
        console.error('API 400 Error:', error)
        let errorMessage = 'Invalid request'

        // Format A: DRF ValidationError as top-level array – ["Cannot delete Plan ..."]
        if (Array.isArray(error)) {
          errorMessage = error.join(', ')
        }
        // Standard DRF "detail" key
        else if (error.detail) {
          if (Array.isArray(error.detail)) {
            errorMessage = error.detail.join(', ')
          } else if (typeof error.detail === 'string') {
            errorMessage = error.detail
          } else if (typeof error.detail === 'object') {
            errorMessage = JSON.stringify(error.detail)
          }
        }
        // "non_field_errors" key
        else if (error.non_field_errors) {
          errorMessage = Array.isArray(error.non_field_errors) 
            ? error.non_field_errors.join(', ') 
            : error.non_field_errors
        }
        // Format B: field-keyed object – {"ip_address": ["The IP ... is already assigned"]}
        else if (typeof error === 'object' && error !== null) {
          const messages: string[] = []
          for (const key of Object.keys(error)) {
            const val = error[key]
            if (Array.isArray(val)) {
              messages.push(...val)
            } else if (typeof val === 'string') {
              messages.push(val)
            }
          }
          if (messages.length > 0) {
            errorMessage = messages.join(', ')
          }
        }

        console.error('API 400 Error Message:', errorMessage)
        const validationError = new Error(errorMessage) as Error & { status?: number; data?: unknown }
        validationError.status = 400
        validationError.data = error
        throw validationError
      }
      
      throw new Error(error.detail || error.message || `Request failed with status ${response.status}`)
    }

    // Handle 204 No Content (e.g. successful DELETE)
    if (response.status === 204) return undefined as unknown as T
    return response.json()
  }

  private async tryRefreshToken(): Promise<boolean> {
    const refresh = this.getRefreshToken()
    if (!refresh) return false
    
    try {
      const response = await fetch(`${this.baseUrl}/core/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      })
      
      if (!response.ok) {
        // Token refresh failed - clear tokens and redirect to login
        this.clearTokensAndRedirect()
        return false
      }
      
      const data = await response.json()
      const refreshKey = this.hostScopedKey('adminRefreshToken')
      const storage = localStorage.getItem(refreshKey) ? localStorage : sessionStorage
      storage.setItem(this.hostScopedKey('adminToken'), data.access)
      document.cookie = `adminToken=${data.access}; path=/; max-age=3600; SameSite=Lax`
      
      return true
    } catch {
      // Network error or server error (500) - clear tokens and redirect
      this.clearTokensAndRedirect()
      return false
    }
  }

  private clearTokensAndRedirect(): void {
    if (typeof window !== 'undefined') {
      const clearAuthCookies = () => {
        const host = window.location.hostname
        const hostParts = host.split('.')
        const baseDomain = hostParts.length >= 2 ? `.${hostParts.slice(-2).join('.')}` : ''
        const expire = (name: string, domain?: string) => {
          document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax${domain ? `; domain=${domain}` : ''}`
        }
        expire('adminToken')
        expire('adminRefreshToken')
        if (baseDomain) {
          expire('adminToken', baseDomain)
          expire('adminRefreshToken', baseDomain)
        }
      }

      // Clear all auth tokens
      localStorage.removeItem(this.hostScopedKey('adminToken'))
      localStorage.removeItem(this.hostScopedKey('adminRefreshToken'))
      localStorage.removeItem(this.hostScopedKey('adminUser'))
      sessionStorage.removeItem(this.hostScopedKey('adminToken'))
      sessionStorage.removeItem(this.hostScopedKey('adminRefreshToken'))
      sessionStorage.removeItem(this.hostScopedKey('adminUser'))
      localStorage.removeItem('adminToken')
      localStorage.removeItem('adminRefreshToken')
      sessionStorage.removeItem('adminToken')
      sessionStorage.removeItem('adminRefreshToken')
      
      clearAuthCookies()
      
      // Redirect to login page
      window.location.href = '/admin/login'
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    
    const config: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
    }

    const response = await fetch(url, config)
    
    try {
      return await this.handleResponse<T>(response)
    } catch (error: any) {
      // If token was refreshed, retry the request once
      if (error.message === 'TOKEN_REFRESHED') {
        const retryResponse = await fetch(url, {
          ...config,
          headers: {
            ...this.getAuthHeaders(), // Get new token
            ...options.headers,
          },
        })
        return this.handleResponse<T>(retryResponse)
      }
      throw error
    }
  }

  // Public escape hatch for one-off requests (e.g., PATCH/DELETE for vouchers)
  async rawRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    return this.request<T>(endpoint, options)
  }

  /**
   * Authenticated fetch that returns the raw Response (no error translation, no global
   * access-blocked events). Retries once after a token refresh on 401. Used by the AI
   * assistant client, which needs the backend's `code` / `retry_after` error fields.
   */
  async authorizedFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const send = () =>
      fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers: { ...this.getAuthHeaders(), ...(options.headers || {}) },
      })
    let response = await send()
    if (response.status === 401 && (await this.tryRefreshToken())) {
      response = await send()
    }
    return response
  }

  /** Authenticated binary download (PDF etc.). Retries once after a token refresh. */
  async downloadFile(endpoint: string, fallbackName: string): Promise<void> {
    const send = () => {
      const token = this.getAdminToken()
      return fetch(`${this.baseUrl}${endpoint}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
    }
    let response = await send()
    if (response.status === 401 && (await this.tryRefreshToken())) {
      response = await send()
    }
    if (!response.ok) {
      const err = await response.json().catch(() => ({} as any))
      throw new Error(err.detail || err.error || err.message || `Download failed (${response.status})`)
    }
    const blob = await response.blob()
    const match = /filename="?([^";]+)"?/i.exec(response.headers.get('Content-Disposition') || '')
    const filename = match?.[1] || fallbackName
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => window.URL.revokeObjectURL(url), 1000)
  }

  // ------------------------------------------
  // AUTHENTICATION - /core/auth/
  // ------------------------------------------

  private getSessionId(): string {
    if (typeof window === 'undefined') return 'server'
    const key = 'adminSessionId'
    let id = sessionStorage.getItem(key)
    if (!id) {
      id = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`
      sessionStorage.setItem(key, id)
    }
    return id
  }

  // ============================================================
  // FIX 2: login() - Pass isAuthEndpoint flag so 401 here is 
  // treated as "bad credentials", not "expired session"
  // ============================================================
  async login(
    email: string,
    password: string,
    otp?: { challenge_id: string; otp_code: string }
  ): Promise<AdminLoginResponse | AdminLoginChallengeResponse> {
    const loginUrl = `${this.baseUrl}/core/auth/login/`
    debugAdminApi('AdminAPI login: Attempting to fetch:', loginUrl)
    
    const response = await fetch(loginUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-ID': this.getSessionId(),
      },
      body: JSON.stringify({
        email,
        password,
        ...(otp ? { challenge_id: otp.challenge_id, otp_code: otp.otp_code } : {}),
      }),
      credentials: 'include',
    })
    
    // Pass isAuthEndpoint so 401 here is treated as "bad credentials", not "expired session"
    const data = await this.handleResponse<AdminLoginResponse | AdminLoginChallengeResponse>(response, { isAuthEndpoint: true })
    if ((data as AdminLoginChallengeResponse).requires_otp) {
      return data as AdminLoginChallengeResponse
    }
    
    // Debug: log the user data to see what fields are returned
    debugAdminApi('Login response user:', (data as AdminLoginResponse).user)
    
    // Check for admin privileges - support multiple field formats
    // Backend may use role field or is_staff/is_superuser
    const user = (data as AdminLoginResponse).user as any
    if (!this.isAdminLikeUser(user)) {
      debugAdminApi('Access check failed:', { role: user?.role, is_staff: user?.is_staff, is_superuser: user?.is_superuser })
      throw new Error('Access denied. Admin privileges required.')
    }
    
    return data as AdminLoginResponse
  }

  async resendLoginOtp(
    email: string,
    password: string,
    challenge_id: string
  ): Promise<AdminLoginOtpResendResponse> {
    return this.request<AdminLoginOtpResendResponse>('/core/auth/login/otp/resend/', {
      method: 'POST',
      headers: {
        'X-Session-ID': this.getSessionId(),
      },
      body: JSON.stringify({ email, password, challenge_id }),
    })
  }

  async refreshToken(refresh: string): Promise<{ access: string }> {
    return this.request<{ access: string }>('/core/auth/token/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh }),
    })
  }

  async sendOTP(): Promise<{ message: string; email: string; verified?: boolean; bypass?: boolean; otp_id?: string; purpose?: string }> {
    return this.request<{ message: string; email: string; verified?: boolean; bypass?: boolean; otp_id?: string; purpose?: string }>('/core/auth/otp/send/', {
      method: 'POST',
    })
  }

  async verifyOTP(otp: string, otpId?: string): Promise<{ message: string; verified: boolean; bypass?: boolean }> {
    return this.request<{ message: string; verified: boolean; bypass?: boolean }>('/core/auth/otp/verify/', {
      method: 'POST',
      body: JSON.stringify({ otp, ...(otpId ? { otp_id: otpId } : {}) }),
    })
  }

  async getPaymentMethodPinStatus(): Promise<PaymentMethodPinStatus> {
    // A cache-busting query keeps tenant security changes visible immediately
    // without adding Cache-Control request headers that trigger CORS preflights.
    return this.request<PaymentMethodPinStatus>(`/core/auth/payment-method-pin/status/?fresh=${Date.now()}`)
  }

  async setupPaymentMethodPin(pin: string, pinConfirm: string): Promise<PaymentMethodPinStatus> {
    const status = await this.request<PaymentMethodPinStatus>('/core/auth/payment-method-pin/setup/', {
      method: 'POST',
      body: JSON.stringify({ pin, pin_confirm: pinConfirm }),
    })
    // Saving a PIN never unlocks Payment Methods; the page asks for it.
    this.clearPaymentMethodsUnlock()
    return status
  }

  clearPaymentMethodsUnlock(): void {
    if (typeof window === 'undefined') return
    sessionStorage.removeItem(this.hostScopedKey('paymentMethodsUnlock'))
  }

  async verifyPaymentMethodPin(pin: string): Promise<PaymentMethodPinStatus> {
    const status = await this.request<PaymentMethodPinStatus>('/core/auth/payment-method-pin/verify/', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    })
    if (status.unlock_token) sessionStorage.setItem(this.hostScopedKey('paymentMethodsUnlock'), status.unlock_token)
    return status
  }

  async changePaymentMethodPin(currentPin: string, pin: string, pinConfirm: string): Promise<PaymentMethodPinStatus> {
    const status = await this.request<PaymentMethodPinStatus>('/core/auth/payment-method-pin/change/', {
      method: 'POST',
      body: JSON.stringify({ current_pin: currentPin, pin, pin_confirm: pinConfirm }),
    })
    // The new PIN invalidates every earlier unlock, including this session's.
    this.clearPaymentMethodsUnlock()
    return status
  }

  async logout(): Promise<void> {
    await this.request('/core/auth/logout/', {
      method: 'POST',
    })
  }

  async getCurrentAdmin(): Promise<AdminUser> {
    return this.request<AdminUser>('/core/users/me/')
  }

  // Alias for compatibility
  async getCurrentUser(): Promise<AdminUser> {
    return this.getCurrentAdmin()
  }

  async recordOnboardingEvent(event: 'started' | 'dismissed' | 'completed' | 'video_viewed'): Promise<AdminUser> {
    return this.request<AdminUser>('/core/users/onboarding/', {
      method: 'POST',
      body: JSON.stringify({ event }),
    })
  }

  async updateProfile(data: { first_name?: string; last_name?: string; email?: string; phone_number?: string }): Promise<AdminUser> {
    return this.request<AdminUser>('/core/users/me/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/core/auth/change-password/', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    })
  }

  // ------------------------------------------
  // DASHBOARD - /core/dashboard/
  // ------------------------------------------

  async getStats(): Promise<AdminStats> {
    return this.request<AdminStats>('/core/dashboard/')
  }

  async getDashboard(): Promise<DashboardStats> {
    return this.request<DashboardStats>('/core/dashboard/')
  }

  // FAST PATH: single parallelized endpoint for top dashboard cards
  // Uses ThreadPoolExecutor internally to run all 4 queries concurrently
  async getUnifiedDashboard(): Promise<{
    total_customers: number
    active_subscriptions: { pppoe: number; hotspot: number; total: number }
    expired_customers: number
    online_count: number
  }> {
    return this.request<any>('/core/dashboard/unified/')
  }

  // ============================================================
  // NEW: Recent Payments Ticker for Dashboard Greeting Card
  // ============================================================
  
  /**
   * Get the 5 most recent completed payments for the dashboard ticker
   * @returns Array of payment items with label, amount, and time
   */
  async getRecentPaymentsTicker(): Promise<{ label: string; amount: number; time: string }[]> {
    return this.request<{ label: string; amount: number; time: string }[]>('/analytics/payments-ticker/')
  }

  // ------------------------------------------
  // USERS/STAFF - /core/users/
  // ------------------------------------------

  async getStaffUsers(params?: Record<string, string>): Promise<PaginatedResponse<User>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<User>>(`/core/users/${queryString}`)
  }

  async getStaffUser(id: number): Promise<User> {
    return this.request<User>(`/core/users/${id}/`)
  }

  async createStaffUser(data: CreateStaffUserRequest): Promise<CreateStaffUserResponse> {
    return this.request<CreateStaffUserResponse>('/core/users/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateStaffUser(id: number, data: Partial<User>): Promise<User> {
    return this.request<User>(`/core/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteStaffUser(id: number): Promise<void> {
    await this.request(`/core/users/${id}/`, {
      method: 'DELETE',
    })
  }

  async getRoleAccessPolicies(): Promise<Array<{ id: number; role: string; allowed_paths: string[] }>> {
    const response = await this.request<any>('/core/role-access/')
    return response.results || response
  }

  async getMyRoleAccessPolicy(): Promise<{ role: string; allowed_paths: string[]; is_unrestricted: boolean; source: 'admin' | 'role' | 'user' }> {
    return this.request<{ role: string; allowed_paths: string[]; is_unrestricted: boolean; source: 'admin' | 'role' | 'user' }>('/core/role-access/me/')
  }

  async updateRoleAccessPolicy(role: string, allowedPaths: string[]): Promise<{ id: number; role: string; allowed_paths: string[] }> {
    return this.request<{ id: number; role: string; allowed_paths: string[] }>(`/core/role-access/${role}/`, {
      method: 'PATCH',
      body: JSON.stringify({ role, allowed_paths: allowedPaths }),
    })
  }

  // ------------------------------------------
  // CUSTOMERS - /customers/
  // ------------------------------------------

  async getCustomers(params?: Record<string, string>): Promise<PaginatedResponse<Customer>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Customer>>(`/customers/${queryString}`)
  }

  async getCustomer(id: number): Promise<Customer> {
    return this.request<Customer>(`/customers/${id}/`)
  }

  async createCustomer(data: Partial<Customer> & { phone_number?: string; password?: string; status?: string }): Promise<Customer> {
    // Map frontend 'phone' field to backend 'phone_number'
    const payload: any = { ...data }
    if (payload.phone && !payload.phone_number) {
      payload.phone_number = payload.phone
      delete payload.phone
    }
    return this.request<Customer>('/customers/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async updateCustomer(id: number, data: Partial<Customer>): Promise<Customer> {
    const payload: any = { ...data }
    if (payload.phone && !payload.phone_number) {
      payload.phone_number = payload.phone
      delete payload.phone
    }
    return this.request<Customer>(`/customers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  async deleteCustomer(id: number): Promise<void> {
    await this.request(`/customers/${id}/`, {
      method: 'DELETE',
    })
  }

  async changeCustomerStatus(id: number, status: string): Promise<Customer> {
    return this.request<Customer>(`/customers/${id}/change_status/`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    })
  }

  async getCustomerDashboard(id: number): Promise<any> {
    return this.request(`/customers/${id}/dashboard/`)
  }

  // Aliases for backward compatibility
  async getUsers(params?: Record<string, string>): Promise<PaginatedResponse<Customer>> {
    return this.getCustomers(params)
  }

  async getUser(id: number): Promise<Customer> {
    return this.getCustomer(id)
  }

  async updateUser(id: number, data: Partial<Customer>): Promise<Customer> {
    return this.updateCustomer(id, data)
  }

  async deleteUser(id: number): Promise<void> {
    return this.deleteCustomer(id)
  }

  async activateUser(id: number): Promise<Customer> {
    return this.changeCustomerStatus(id, 'active')
  }

  async deactivateUser(id: number): Promise<Customer> {
    return this.changeCustomerStatus(id, 'inactive')
  }

  // ------------------------------------------
  // CUSTOMER SERVICES
  // ------------------------------------------

async getCustomerServices(customerId: number): Promise<CustomerService[]> {
  const response = await this.request<CustomerService[] | { results: CustomerService[] }>(
    `/customers/${customerId}/services/`
  )
  // Handle both paginated and non-paginated responses
  if (Array.isArray(response)) return response
  return (response as any).results || []
}

async createCustomerService(customerId: number, data: Partial<CustomerService>): Promise<CustomerService> {
  return this.request<CustomerService>(`/customers/${customerId}/services/`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

async updateCustomerService(customerId: number, serviceId: number, data: Record<string, any>): Promise<any> {
  return this.request(`/customers/${customerId}/services/${serviceId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

async getCustomerAvailablePlans(customerId: number, serviceId?: number | null): Promise<CustomerAvailablePlansResponse> {
  const query = serviceId ? `?service_id=${serviceId}` : ''
  return this.request<CustomerAvailablePlansResponse>(`/customers/${customerId}/available_plans/${query}`)
}

async changeCustomerPlan(
  customerId: number,
  planId: number,
  serviceId?: number | null
): Promise<CustomerPlanChangeResponse> {
  const body: Record<string, any> = { plan_id: planId }
  if (serviceId) {
    body.service_id = serviceId
  }
  return this.request<CustomerPlanChangeResponse>(`/customers/${customerId}/change_plan/`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

async activateService(
  customerId: number, 
  serviceId: number, 
  paymentData?: {
    record_payment?: boolean
    payment_amount?: number
    payment_method_id?: number
    payment_reference?: string
    payment_notes?: string
  }
): Promise<any> {
  return this.request(`/customers/${customerId}/services/${serviceId}/activate/`, {
    method: 'POST',
    body: JSON.stringify(paymentData || {}),
  })
}

  async suspendService(customerId: number, serviceId: number, reason?: string): Promise<void> {
    await this.request(`/customers/${customerId}/services/${serviceId}/suspend/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  }

  async terminateService(customerId: number, serviceId: number): Promise<void> {
    await this.request(`/customers/${customerId}/services/${serviceId}/terminate/`, {
      method: 'POST',
    })
  }

  /** P3: Extend a service subscription by adding time OR set exact expiry date */
  async extendService(
    customerId: number,
    serviceId: number,
    durationAmount: number,
    durationUnit: 'MINUTES' | 'HOURS' | 'DAYS',
    planId?: number,
    expiryDate?: string          // ← ADD this parameter
  ): Promise<any> {
    const body: Record<string, any> = {
      duration_amount: durationAmount,
      duration_unit: durationUnit,
    }
    if (planId) {
      body.plan_id = planId
    }
    if (expiryDate) {            // ← ADD this block
      body.expiry_date = expiryDate
    }
    return this.request(`/customers/${customerId}/services/${serviceId}/extend/`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  // ADD THIS METHOD RIGHT HERE ↓↓↓
  async changeServiceIP(
    customerId: number,
    serviceId: number,
    assignedIpId: number
  ): Promise<{ status: string; old_ip: string | null; new_ip: string; message: string }> {
    return this.request(`/customers/${customerId}/services/${serviceId}/change_ip/`, {
      method: 'POST',
      body: JSON.stringify({ assigned_ip_id: assignedIpId }),
    })
  }

  /** P5: Toggle RADIUS access (disable/enable) without deleting the customer */
  async toggleRadius(
    customerId: number,
    enabled: boolean,
    reason?: string
  ): Promise<any> {
    return this.request(`/customers/${customerId}/toggle_radius/`, {
      method: 'POST',
      body: JSON.stringify({ enabled, reason }),
    })
  }

  /** Manually renew a PPPoE/Static subscription — behaves like a completed payment. */
  async renewCustomerSubscription(
    customerId: number,
    data: {
      record_payment?: boolean
      amount?: number
      payment_reference?: string
      notes?: string
      send_sms?: boolean
    } = {}
  ): Promise<{
    status: string
    message: string
    username: string
    plan_name: string
    previous_expiration: string | null
    new_expiration: string | null
    payment: { id: number; payment_number: string; amount: number } | null
  }> {
    return this.request(`/customers/${customerId}/renew/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async addChildAccount(customerId: number, data: { label?: string }): Promise<{
    id: number
    customer_code: string
    parent_id: number
    account_suffix: string
    account_label: string
    radius_username: string
    radius_password: string
    billing_account_number: string
  }> {
    return this.request(`/customers/${customerId}/add_child_account/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getPendingActivations(): Promise<CustomerService[]> {
    return this.request<CustomerService[]>('/customers/services/pending-activations/')
  }

  // ------------------------------------------
  // CUSTOMER ONBOARDING
  // ------------------------------------------

  async onboardCustomer(data: any): Promise<Customer> {
    return this.request<Customer>('/customers/onboarding/wizard/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // AUDIT LOGS - /core/audit-logs/
  // ------------------------------------------

  async getAuditLogs(params?: Record<string, string>): Promise<PaginatedResponse<AuditLog>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<AuditLog>>(`/core/audit-logs/${queryString}`)
  }

  async getAuditLog(id: number): Promise<AuditLog> {
    return this.request<AuditLog>(`/core/audit-logs/${id}/`)
  }

  // Alias for backward compatibility
  async getLogs(params?: Record<string, string>): Promise<PaginatedResponse<AuditLog>> {
    return this.getAuditLogs(params)
  }

  // ------------------------------------------
  // SETTINGS - /core/settings/
  // ------------------------------------------

  /** Customer (PPPoE) portal theme preset for this tenant. */
  async getCustomerPortalTheme(): Promise<CustomerPortalThemeSetting> {
    const data = await this.request<any>('/core/settings/')
    return toPortalThemeSetting(data)
  }

  /** Save the regular theme and/or the holiday booking (only the fields passed). */
  async updateCustomerPortalTheme(patch: Partial<CustomerPortalThemeSetting>): Promise<CustomerPortalThemeSetting> {
    const data = await this.request<any>('/core/settings/', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    return toPortalThemeSetting(data, patch)
  }

  async getSettings(): Promise<any[]> {
    return this.request<any[]>('/core/settings/')
  }

  async getSetting(id: number): Promise<any> {
    return this.request(`/core/settings/${id}/`)
  }

  async updateSetting(id: number, data: any): Promise<any> {
    return this.request(`/core/settings/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // COMPANIES - /core/companies/
  // ------------------------------------------

  async getCompanies(): Promise<any[]> {
    return this.request<any[]>('/core/companies/')
  }

  async getCompany(id: number): Promise<any> {
    return this.request(`/core/companies/${id}/`)
  }

  async updateCompany(id: number, data: any): Promise<any> {
    return this.request(`/core/companies/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // Netily Wrapped (owner)
  async getWrappedStatus(): Promise<import('@/lib/wrapped/types').WrappedStatus> {
    return this.request('/analytics/wrapped/status/')
  }

  async getWrapped(year: number): Promise<import('@/lib/wrapped/types').WrappedPayload> {
    return this.request(`/analytics/wrapped/${year}/`)
  }

  async postWrappedEvent(year: number, event: import('@/lib/wrapped/types').WrappedEvent): Promise<void> {
    await this.request(`/analytics/wrapped/${year}/events/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    })
  }

  // Notification contacts (extra renewal-reminder / product-update recipients)
  async getNotificationContacts(): Promise<NotificationContactsResponse> {
    return this.request('/core/notification-contacts/')
  }

  async createNotificationContact(data: NotificationContactInput): Promise<NotificationContact> {
    return this.request('/core/notification-contacts/', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateNotificationContact(id: string, data: Partial<NotificationContactInput>): Promise<NotificationContact> {
    return this.request(`/core/notification-contacts/${id}/`, { method: 'PATCH', body: JSON.stringify(data) })
  }

  async deleteNotificationContact(id: string): Promise<void> {
    await this.request(`/core/notification-contacts/${id}/`, { method: 'DELETE' })
  }

  async getTenantBranding(): Promise<{ id: number; name: string; logo?: string; logo_url?: string | null; country?: string; base_currency?: string }> {
    return this.request('/core/branding/')
  }

  async updateTenantBranding(formData: FormData): Promise<{ id: number; name: string; logo?: string; logo_url?: string | null }> {
    const token = this.getAdminToken()
    const response = await fetch(`${this.baseUrl}/core/branding/`, {
      method: 'PATCH',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.detail || error.error || `Branding update failed (${response.status})`)
    }
    return response.json()
  }

  // ------------------------------------------
  // TENANTS - /core/tenants/
  // ------------------------------------------

  async getTenants(): Promise<any[]> {
    return this.request<any[]>('/core/tenants/')
  }

  async activateTenant(id: number): Promise<void> {
    await this.request(`/core/tenants/${id}/activate/`, {
      method: 'POST',
    })
  }

  async deactivateTenant(id: number): Promise<void> {
    await this.request(`/core/tenants/${id}/deactivate/`, {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // HEALTH CHECK
  // ------------------------------------------

  async healthCheck(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/core/health/')
  }

  // ------------------------------------------
  // NETWORK MAP - /network-map/elements/
  // ------------------------------------------

  async getNetworkMapElements(params?: { element_type?: string; status?: string }): Promise<NetworkMapElement[]> {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    const res = await this.request<any>(`/network-map/elements/${qs}`)
    return Array.isArray(res) ? res : (res.results || [])
  }

  async createNetworkMapElement(data: Partial<NetworkMapElement>): Promise<NetworkMapElement> {
    return this.request<NetworkMapElement>('/network-map/elements/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateNetworkMapElement(id: string, data: Partial<NetworkMapElement>): Promise<NetworkMapElement> {
    return this.request<NetworkMapElement>(`/network-map/elements/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteNetworkMapElement(id: string): Promise<void> {
    await this.request(`/network-map/elements/${id}/`, { method: 'DELETE' })
  }

  async reportNetworkMapFault(id: string, data: { severity?: string; note?: string }): Promise<NetworkMapElement> {
    return this.request<NetworkMapElement>(`/network-map/elements/${id}/report_fault/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async resolveNetworkMapFault(id: string): Promise<NetworkMapElement> {
    return this.request<NetworkMapElement>(`/network-map/elements/${id}/mark_resolved/`, {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // ROUTER MANAGEMENT - /network/routers/
  // ------------------------------------------

  async getRouters(params?: Record<string, string>): Promise<PaginatedResponse<Router>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Router>>(`/network/routers/${queryString}`)
  }

  async getRouter(id: number): Promise<Router> {
    return this.request<Router>(`/network/routers/${id}/`)
  }

  async createRouter(data: Partial<Router>): Promise<Router> {
    return this.request<Router>('/network/routers/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRouter(id: number, data: Partial<Router>): Promise<Router> {
    return this.request<Router>(`/network/routers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async updateRouterWithFormData(id: number, formData: FormData): Promise<Router> {
    const token = this.getAdminToken()
    const response = await fetch(`${this.baseUrl}/network/routers/${id}/`, {
      method: 'PATCH',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // No Content-Type — let browser set multipart boundary automatically
      },
      body: formData,
    })
    return this.handleResponse<Router>(response)
  }

  async deleteRouter(id: number): Promise<void> {
    await this.request(`/network/routers/${id}/`, {
      method: 'DELETE',
    })
  }

  async testRouterConnection(id: number): Promise<{ success: boolean; message: string; latency?: number }> {
    return this.request<{ success: boolean; message: string; latency?: number }>(`/network/routers/${id}/test_connection/`, {
      method: 'POST',
    })
  }

  async rebootRouter(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/routers/${id}/reboot/`, {
      method: 'POST',
    })
  }

  async getRouterMetrics(id: number): Promise<RouterMetrics> {
    return this.request<RouterMetrics>(`/network/routers/${id}/metrics/`)
  }

  async getRouterEvents(id: number, params?: Record<string, string>): Promise<PaginatedResponse<RouterEvent>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<RouterEvent>>(`/network/routers/${id}/events/${queryString}`)
  }
 
    // ────────────────────────────────────────────────────────────────
  // ROUTER REACHABILITY HISTORY (Heatmap / Uptime Chart)
  // ────────────────────────────────────────────────────────────────
  async getRouterReachability(id: number, days: number = 90): Promise<{
    router_id: number
    days: Array<{
      date: string
      uptime_pct: number
      incident_count: number
      incidents: Array<{
        start: string
        end: string
        duration_minutes: number
      }>
    }>
    summary: {
      total_incidents: number
      total_downtime_minutes: number
      overall_uptime_pct: number
      period_days: number
    }
  }> {
    return this.request(`/network/routers/${id}/reachability/?days=${Math.min(days, 365)}`)
  }

  // ------------------------------------------
  // ROUTER DIAGNOSTICS
  // ------------------------------------------

  async diagnoseRouter(id: number): Promise<{
    router_id: number
    error?: string
    message?: string
    results: Array<{
      id: string
      label: string
      category: string
      severity: 'critical' | 'warning'
      status: 'pass' | 'fail'
      fixable: boolean
    }>
    summary: { total: number; passed: number; issues: number }
  }> {
    return this.request(`/network/routers/${id}/diagnose/`)
  }

  async fixRouterDiagnostic(id: number, checkId: string): Promise<{
    success: boolean
    check_id?: string
    label?: string
    message?: string
    error?: string
  }> {
    return this.request(`/network/routers/${id}/diagnose/fix/`, {
      method: 'POST',
      body: JSON.stringify({ check_id: checkId }),
    })
  }

  async fixAllRouterDiagnostics(id: number): Promise<{
    success: boolean
    applied: string[]
    failed: Array<{ id: string; error: string }>
    error?: string
  }> {
    return this.request(`/network/routers/${id}/diagnose/fix/`, {
      method: 'POST',
      body: JSON.stringify({ fix_all: true }),
    })
  }
  async getRouterUsers(id: number): Promise<{ hotspot_users: number; pppoe_users: number; total: number }> {
    return this.request<{ hotspot_users: number; pppoe_users: number; total: number }>(`/network/routers/${id}/users/`)
  }

  async syncRouterUsers(id: number): Promise<{ message: string; synced_count: number }> {
    return this.request<{ message: string; synced_count: number }>(`/network/routers/${id}/sync_users/`, {
      method: 'POST',
    })
  }

  async getRouterDashboardStats(): Promise<RouterDashboardStats> {
    return this.request<RouterDashboardStats>('/network/routers/dashboard_stats/')
  }

  async setRouterMaintenance(id: number, enabled: boolean, reason?: string): Promise<Router> {
    return this.request<Router>(`/network/routers/${id}/maintenance/`, {
      method: 'POST',
      body: JSON.stringify({ enabled, reason }),
    })
  }

  async backupRouterConfig(id: number): Promise<{ message: string; backup_id: number }> {
    return this.request<{ message: string; backup_id: number }>(`/network/routers/${id}/backup/`, {
      method: 'POST',
    })
  }

  async restoreRouterConfig(id: number, backupId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/routers/${id}/restore/`, {
      method: 'POST',
      body: JSON.stringify({ backup_id: backupId }),
    })
  }

  async getRouterAuthKey(id: number): Promise<{ auth_key: string; one_liner: string; is_authenticated: boolean; authenticated_at: string | null }> {
    return this.request<{ auth_key: string; one_liner: string; is_authenticated: boolean; authenticated_at: string | null }>(`/network/routers/${id}/auth-key/`)
  }

  async regenerateRouterAuthKey(id: number): Promise<{ status: string; new_auth_key: string }> {
    return this.request<{ status: string; new_auth_key: string }>(`/network/routers/${id}/regenerate_auth_key/`, {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // ROUTER VPN / CLOUD CONTROLLER
  // ------------------------------------------

  async getRouterVPNStatus(id: number): Promise<RouterVPNStatus> {
    return this.request<RouterVPNStatus>(`/network/routers/${id}/vpn_status/`)
  }

  async reprovisionRouterVPN(id: number): Promise<{ status: string; vpn_ip: string }> {
    return this.request<{ status: string; vpn_ip: string }>(`/network/routers/${id}/reprovision_vpn/`, {
      method: 'POST',
    })
  }

  async downloadRouterScript(id: number, version: number = 7): Promise<string> {
    return this.request<string>(`/network/routers/${id}/script/?version=${version}`)
  }

  async revokeRouterVPN(id: number): Promise<{ status: string }> {
    return this.request<{ status: string }>(`/network/routers/${id}/revoke_vpn/`, {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // ROUTER LIVE MONITORING - /routers/{id}/
  // ------------------------------------------

  async getRouterLiveStatus(id: number): Promise<RouterLiveStatus> {
    return this.request<RouterLiveStatus>(`/network/routers/${id}/live_status/`)
  }

  async getRouterSystemHealth(id: number): Promise<RouterSystemHealth> {
    return this.request<RouterSystemHealth>(`/network/routers/${id}/system_health/`)
  }

  async syncRouterDeviceInfo(id: number): Promise<RouterLiveStatus> {
    return this.request<RouterLiveStatus>(`/network/routers/${id}/sync_device_info/`)
  }

  // ------------------------------------------
  // ROUTER HOTSPOT MANAGEMENT
  // ------------------------------------------

  async getActiveHotspotUsers(id: number): Promise<ActiveHotspotUser[]> {
    return this.request<ActiveHotspotUser[]>(`/network/routers/${id}/active_hotspot_users/`)
  }

  async getHotspotUsers(id: number): Promise<HotspotUser[]> {
    return this.request<HotspotUser[]>(`/network/routers/${id}/hotspot_users/`)
  }

  async getHotspotUserStats(id: number, username: string): Promise<HotspotUserStats | null> {
    return this.request<HotspotUserStats | null>(`/network/routers/${id}/hotspot_user_stats/?username=${encodeURIComponent(username)}`)
  }

  async createHotspotUser(id: number, data: CreateHotspotUserRequest): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/create_hotspot_user/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async enableHotspotUser(id: number, username: string): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/enable_hotspot_user/`, {
      method: 'POST',
      body: JSON.stringify({ username }),
    })
  }

  async disableHotspotUser(id: number, username: string): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/disable_hotspot_user/`, {
      method: 'POST',
      body: JSON.stringify({ username }),
    })
  }

  // ------------------------------------------
  // ROUTER PPPOE MANAGEMENT
  // ------------------------------------------

  async getActivePPPoESessions(id: number): Promise<ActivePPPoESession[]> {
    return this.request<ActivePPPoESession[]>(`/network/routers/${id}/active_pppoe_sessions/`)
  }

  async getPPPoEUsers(id: number): Promise<PPPoEUser[]> {
    return this.request<PPPoEUser[]>(`/network/routers/${id}/pppoe_users/`)
  }

  async getPPPoEUserStats(id: number, username: string): Promise<PPPoEUserStats | null> {
    return this.request<PPPoEUserStats | null>(`/network/routers/${id}/pppoe_user_stats/?username=${encodeURIComponent(username)}`)
  }

  async createPPPoEUser(id: number, data: CreatePPPoEUserRequest): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/create_pppoe_user/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // ROUTER FIREWALL MANAGEMENT
  // ------------------------------------------

  async getFirewallRules(id: number): Promise<FirewallRule[]> {
    return this.request<FirewallRule[]>(`/network/routers/${id}/firewall_filter_rules/`)
  }

  async addFirewallRule(id: number, data: CreateFirewallRuleRequest): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/add_firewall_rule/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // ROUTER QUEUE MANAGEMENT
  // ------------------------------------------

  async getQueues(id: number): Promise<SimpleQueue[]> {
    return this.request<SimpleQueue[]>(`/network/routers/${id}/queues/`)
  }

  async addSimpleQueue(id: number, data: { name: string; target: string; max_limit: string }): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/add_simple_queue/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async createQueue(id: number, data: CreateQueueRequest): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/create_queue/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async enableQueue(id: number, queueName: string): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/enable_queue/`, {
      method: 'POST',
      body: JSON.stringify({ queue_name: queueName }),
    })
  }

  async disableQueue(id: number, queueName: string): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/disable_queue/`, {
      method: 'POST',
      body: JSON.stringify({ queue_name: queueName }),
    })
  }

  // ------------------------------------------
  // ROUTER INTERFACE MANAGEMENT
  // ------------------------------------------

  async getRouterInterfaces(id: number): Promise<RouterInterface[]> {
    return this.request<RouterInterface[]>(`/network/routers/${id}/interfaces/`)
  }

  async getInterfaceTraffic(id: number, interfaceName: string): Promise<InterfaceTraffic> {
    return this.request<InterfaceTraffic>(`/network/routers/${id}/interface_traffic/?interface_name=${encodeURIComponent(interfaceName)}`)
  }

  async enableInterface(id: number, interfaceName: string): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/enable_interface/`, {
      method: 'POST',
      body: JSON.stringify({ interface_name: interfaceName }),
    })
  }

  async disableInterface(id: number, interfaceName: string): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/disable_interface/`, {
      method: 'POST',
      body: JSON.stringify({ interface_name: interfaceName }),
    })
  }

  // ------------------------------------------
  // ROUTER DHCP MANAGEMENT
  // ------------------------------------------

  async getDHCPLeases(id: number): Promise<DHCPLease[]>
  async getDHCPLeases(params?: Record<string, string>): Promise<PaginatedResponse<DHCPLease>>
  async getDHCPLeases(idOrParams?: number | Record<string, string>): Promise<DHCPLease[] | PaginatedResponse<DHCPLease>> {
    if (typeof idOrParams === 'number') {
      return this.request<DHCPLease[]>(`/network/routers/${idOrParams}/dhcp_leases/`)
    }
    const queryString = idOrParams ? '?' + new URLSearchParams(idOrParams).toString() : ''
    return this.request<PaginatedResponse<DHCPLease>>(`/network/dhcp-ranges/${queryString}`)
  }

  // ------------------------------------------
  // ROUTER LOGS
  // ------------------------------------------

  async getRouterLogs(id: number, lines: number = 50): Promise<RouterLogEntry[]> {
    return this.request<RouterLogEntry[]>(`/network/routers/${id}/system_logs/?lines=${lines}`)
  }

  // ------------------------------------------
  // ROUTER WIRELESS MANAGEMENT
  // ------------------------------------------

  async getWirelessInterfaces(id: number): Promise<WirelessInterface[]> {
    return this.request<WirelessInterface[]>(`/network/routers/${id}/wireless_interfaces/`)
  }

  async getWirelessRegistrations(id: number): Promise<WirelessRegistration[]> {
    return this.request<WirelessRegistration[]>(`/network/routers/${id}/wireless_registrations/`)
  }

  // ------------------------------------------
  // ROUTER PORT SCAN
  // ------------------------------------------

  async scanRouterPorts(id: number): Promise<{
    router_id: number
    router_name: string
    router_status: string
    target_ip: string | null
    results: Array<{
      port: number
      service: string
      description: string
      status: 'open' | 'closed' | 'filtered' | 'error'
      latency_ms: number | null
    }>
    api_reachable: boolean
    winbox_reachable: boolean
    web_reachable: boolean
    open_count: number
    total_scanned: number
    error?: string
  }> {
    return this.request(`/network/routers/${id}/scan/`)
  }

  // ------------------------------------------
  // ROUTER PORT MANAGER
  // ------------------------------------------

  async getPortManager(id: number): Promise<{
    router_id: number
    wan_interface: string
    ports: Array<{
      name: string
      type: 'ethernet' | 'wireless'
      running: boolean
      is_selected: boolean
      is_wan: boolean
      disabled: boolean
    }>
  }> {
    return this.request(`/network/routers/${id}/port-manager/`)
  }

  async savePortManager(id: number, ports: string[]): Promise<{
    success?: boolean
    message: string
    added?: string[]
    removed?: string[]
    applied?: boolean
    error?: string
  }> {
    return this.request(`/network/routers/${id}/port-manager/`, {
      method: 'POST',
      body: JSON.stringify({ ports }),
    })
  }

  // ------------------------------------------
  // ROUTER HOTSPOT CONFIGURATION
  // ------------------------------------------

  async getRouterPorts(id: number): Promise<{ ports: any[] }> {
    return this.request<{ ports: any[] }>(`/network/routers/${id}/ports/`)
  }

  async getRouterHotspotConfig(id: number): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/config/`)
  }

  async configureRouterHotspot(id: number, config: {
    interface: string
    network: {
      network_address: string
      network_mask: string
      pool_name: string
      pool_range: string
      dns_server: string
    }
    server: {
      name: string
      idle_timeout: string
      keepalive_timeout: string
      login_by: string[]
    }
    branding: {
      company_name: string
      logo_url: string
      primary_color: string
      welcome_message: string
      terms_url: string
    }
  }): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/configure/`, {
      method: 'POST',
      body: JSON.stringify(config),
    })
  }

  async disableRouterHotspot(id: number): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/disable/`, {
      method: 'POST',
    })
  }

  async enableRouterHotspot(id: number, serverName?: string): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/enable/`, {
      method: 'POST',
      body: JSON.stringify({ server_name: serverName || 'netily-hotspot' }),
    })
  }

  async updateRouterHotspot(id: number, config: { dns_name?: string; pool_range?: string }): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/update/`, {
      method: 'PATCH',
      body: JSON.stringify(config),
    })
  }

  async addPortToBridge(id: number, interfaceName: string, bridgeName?: string): Promise<any> {
    return this.request<any>(`/network/routers/${id}/bridge/port/`, {
      method: 'POST',
      body: JSON.stringify({
        interface: interfaceName,
        action: 'add',
        bridge: bridgeName || 'netily-bridge',
      }),
    })
  }

  async removePortFromBridge(id: number, interfaceName: string): Promise<any> {
    return this.request<any>(`/network/routers/${id}/bridge/port/`, {
      method: 'POST',
      body: JSON.stringify({
        interface: interfaceName,
        action: 'remove',
      }),
    })
  }

  // ------------------------------------------
  // HOTSPOT IPAM (IP Address + Subnet Config)
  // ------------------------------------------

  async getRouterHotspotIPAM(id: number): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/ipam/`)
  }

  async previewRouterHotspotIPAM(id: number, base_ip: string, subnet_cidr: number): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/ipam/`, {
      method: 'POST',
      body: JSON.stringify({ base_ip, subnet_cidr }),
    })
  }

  async applyRouterHotspotIPAM(id: number, base_ip: string, subnet_cidr: number): Promise<any> {
    return this.request<any>(`/network/routers/${id}/hotspot/ipam/apply/`, {
      method: 'POST',
      body: JSON.stringify({ base_ip, subnet_cidr }),
    })
  }

  // ────────────────────────────────────────────────────────────────
  // IP BINDING MANAGEMENT - /network/ip-bindings/
  // ────────────────────────────────────────────────────────────────

  async getIPBindings(params?: Record<string, string>): Promise<PaginatedResponse<IPBinding>> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<IPBinding>>(`/network/ip-bindings/${qs}`)
  }

  async createIPBinding(data: {
    router: number
    plan: string
    name: string
    mac_address: string
    ip_address?: string
    notes?: string
  }): Promise<IPBinding> {
    return this.request<IPBinding>('/network/ip-bindings/', { 
      method: 'POST', 
      body: JSON.stringify(data) 
    })
  }

  async deleteIPBinding(id: string): Promise<void> {
    await this.request(`/network/ip-bindings/${id}/`, { method: 'DELETE' })
  }

  async extendIPBinding(id: string, minutes: number): Promise<IPBinding> {
    return this.request<IPBinding>(`/network/ip-bindings/${id}/extend/`, {
      method: 'POST',
      body: JSON.stringify({ minutes }),
    })
  }

  async disableIPBinding(id: string): Promise<IPBinding> {
    return this.request<IPBinding>(`/network/ip-bindings/${id}/disable/`, { method: 'POST' })
  }

  async getRouterKnownHosts(routerId: number): Promise<{ hosts: KnownHost[] }> {
    return this.request(`/network/routers/${routerId}/known-hosts/`)
  }

  // ------------------------------------------
  // ACCESS POINT TOPOLOGY - /network/access-points/
  // ------------------------------------------

  async getAccessPoints(params?: { router_id?: number | string }): Promise<PaginatedResponse<AccessPoint> | AccessPoint[]> {
    const qs = params ? '?' + new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)])).toString() : ''
    return this.request<PaginatedResponse<AccessPoint> | AccessPoint[]>(`/network/access-points/${qs}`)
  }

  async createAccessPoint(data: Partial<AccessPoint>): Promise<AccessPoint> {
    return this.request<AccessPoint>('/network/access-points/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateAccessPoint(id: string, data: Partial<AccessPoint>): Promise<AccessPoint> {
    return this.request<AccessPoint>(`/network/access-points/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteAccessPoint(id: string): Promise<void> {
    await this.request(`/network/access-points/${id}/`, { method: 'DELETE' })
  }

  async bulkUpdateAccessPointPositions(updates: AccessPointPositionUpdate[]): Promise<{ updated: number }> {
    return this.request<{ updated: number }>('/network/access-points/bulk-position/', {
      method: 'POST',
      body: JSON.stringify(updates),
    })
  }

  async getAccessPointStatusMap(routerId: number | string): Promise<AccessPointStatusMap> {
    return this.request<AccessPointStatusMap>(`/network/access-points/status-map/?router_id=${routerId}`)
  }

  async checkAccessPointNow(id: string): Promise<AccessPoint> {
    return this.request<AccessPoint>(`/network/access-points/${id}/check-now/`, { method: 'POST' })
  }

  // ------------------------------------------
  // ROUTER ACTIONS
  // ------------------------------------------

  async pingFromRouter(id: number, target: string, count: number = 5): Promise<PingResult> {
    return this.request<PingResult>(`/network/routers/${id}/ping/`, {
      method: 'POST',
      body: JSON.stringify({ target, count }),
    })
  }

  async rebootRouterConfirm(id: number, confirm: boolean = true): Promise<RouterActionResponse> {
    return this.request<RouterActionResponse>(`/network/routers/${id}/reboot/`, {
      method: 'POST',
      body: JSON.stringify({ confirm }),
    })
  }

  // ------------------------------------------
  // OLT MANAGEMENT - /network/olt/
  // ------------------------------------------

  async getOLTs(params?: Record<string, string>): Promise<PaginatedResponse<OLT>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<OLT>>(`/network/olt/${queryString}`)
  }

  async getOLT(id: number): Promise<OLT> {
    return this.request<OLT>(`/network/olt/${id}/`)
  }

  async createOLT(data: Partial<OLT>): Promise<OLT> {
    return this.request<OLT>('/network/olt/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateOLT(id: number, data: Partial<OLT>): Promise<OLT> {
    return this.request<OLT>(`/network/olt/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteOLT(id: number): Promise<void> {
    await this.request(`/network/olt/${id}/`, {
      method: 'DELETE',
    })
  }

  async rebootOLT(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/olt/${id}/reboot/`, {
      method: 'POST',
    })
  }

  async getOLTStats(id: number): Promise<any> {
    return this.request(`/network/olt/${id}/stats/`)
  }

  async getOLTPONPorts(oltId: number): Promise<PONPort[]> {
    return this.request<PONPort[]>(`/network/olt/${oltId}/ports/`)
  }

  // ------------------------------------------
  // ONU MANAGEMENT - /network/onu/
  // ------------------------------------------

  async getONUs(params?: Record<string, string>): Promise<PaginatedResponse<ONU>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<ONU>>(`/network/onu/${queryString}`)
  }

  async getONU(id: number): Promise<ONU> {
    return this.request<ONU>(`/network/onu/${id}/`)
  }

  async createONU(data: Partial<ONU>): Promise<ONU> {
    return this.request<ONU>('/network/onu/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateONU(id: number, data: Partial<ONU>): Promise<ONU> {
    return this.request<ONU>(`/network/onu/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteONU(id: number): Promise<void> {
    await this.request(`/network/onu/${id}/`, {
      method: 'DELETE',
    })
  }

  async provisionONU(id: number, data?: any): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/onu/${id}/provision/`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    })
  }

  async getONUOpticalPower(id: number): Promise<any> {
    return this.request(`/network/onu/${id}/optical-power/`)
  }

  async getUnregisteredONUs(): Promise<ONU[]> {
    return this.request<ONU[]>('/network/onu/unregistered/')
  }

  // ------------------------------------------
  // IPAM - /network/ (Subnets, IP Addresses, DHCP, IP Pools)
  // ------------------------------------------

  async getSubnets(params?: Record<string, string>): Promise<PaginatedResponse<Subnet>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Subnet>>(`/network/subnets/${queryString}`)
  }

  async getSubnet(id: number): Promise<Subnet> {
    return this.request<Subnet>(`/network/subnets/${id}/`)
  }

  async createSubnet(data: Partial<Subnet>): Promise<Subnet> {
    return this.request<Subnet>('/network/subnets/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateSubnet(id: number, data: Partial<Subnet>): Promise<Subnet> {
    return this.request<Subnet>(`/network/subnets/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteSubnet(id: number): Promise<void> {
    await this.request(`/network/subnets/${id}/`, {
      method: 'DELETE',
    })
  }

  async getIPAddresses(params?: Record<string, string>): Promise<PaginatedResponse<IPAddress>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<IPAddress>>(`/network/ip-addresses/${queryString}`)
  }

  async assignIPAddress(id: number, customerId: number): Promise<IPAddress> {
    return this.request<IPAddress>(`/network/ip-addresses/${id}/assign/`, {
      method: 'POST',
      body: JSON.stringify({ customer_id: customerId }),
    })
  }

  async releaseIPAddress(id: number): Promise<IPAddress> {
    return this.request<IPAddress>(`/network/ip-addresses/${id}/release/`, {
      method: 'POST',
    })
  }

  

  // ------------------------------------------
  // IP Pools - /network/ip-pools/
  // ------------------------------------------

  async getIPPools(params?: Record<string, string>): Promise<PaginatedResponse<IPPool>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<IPPool>>(`/network/ip-pools/${queryString}`)
  }

  async getIPPool(id: number): Promise<IPPool> {
    return this.request<IPPool>(`/network/ip-pools/${id}/`)
  }

  async createIPPool(data: Partial<IPPool>): Promise<IPPool> {
    return this.request<IPPool>('/network/ip-pools/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateIPPool(id: number, data: Partial<IPPool>): Promise<IPPool> {
    return this.request<IPPool>(`/network/ip-pools/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteIPPool(id: number): Promise<void> {
    await this.request(`/network/ip-pools/${id}/`, {
      method: 'DELETE',
    })
  }

  async getIPPoolsByRouter(): Promise<IPPoolsByRouter[]> {
    return this.request<IPPoolsByRouter[]>('/network/ip-pools/by_router/')
  }

  async getIPPoolStatistics(id: number): Promise<IPPoolStatistics> {
    return this.request<IPPoolStatistics>(`/network/ip-pools/${id}/statistics/`)
  }

  async getIPPoolAvailableIPs(poolId: number, search?: string): Promise<AvailableIPsResponse> {
    const params = search ? `?search=${encodeURIComponent(search)}` : ''
    return this.request<AvailableIPsResponse>(`/network/ip-pools/${poolId}/available-ips/${params}`)
  }

  async getSubnetPrefixOptions(): Promise<SubnetPrefixOptionsResponse> {
    return this.request<SubnetPrefixOptionsResponse>('/network/ip-pools/subnet-prefix-options/')
  }

  // ------------------------------------------
  // CPE/TR-069 - /tr069/
  // ------------------------------------------

  async getTR069Devices(params?: Record<string, string | number | boolean | undefined>): Promise<PaginatedResponse<any>> {
    const queryString = params ? '?' + new URLSearchParams(params as any).toString() : ''
    return this.request<PaginatedResponse<any>>(`/tr069/devices/${queryString}`)
  }

  async getTR069Summary(): Promise<any> {
    return this.request<any>('/tr069/devices/summary/')
  }

  async createTR069Device(data: Record<string, any>): Promise<any> {
    return this.request<any>('/tr069/devices/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getTR069Device(id: number | string): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/`)
  }

  async updateTR069Device(id: number | string, data: Record<string, any>): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteTR069Device(id: number | string): Promise<void> {
    await this.request(`/tr069/devices/${id}/`, {
      method: 'DELETE',
    })
  }

  async getTR069Credentials(id: number | string): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/credentials/`)
  }

  async rotateTR069Credentials(id: number | string): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/rotate_credentials/`, {
      method: 'POST',
    })
  }

  async getTR069Tasks(id: number | string): Promise<any[]> {
    return this.request<any[]>(`/tr069/devices/${id}/tasks/`)
  }

  async refreshTR069Device(id: number | string): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/refresh/`, {
      method: 'POST',
    })
  }

  async rebootTR069Device(id: number | string): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/reboot/`, {
      method: 'POST',
    })
  }

  async factoryResetTR069Device(id: number | string): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/factory_reset/`, {
      method: 'POST',
      body: JSON.stringify({ confirm: true }),
    })
  }

  async setTR069Wifi(id: number | string, networks: Array<Record<string, any>>): Promise<any> {
    return this.request<any>(`/tr069/devices/${id}/set_wifi/`, {
      method: 'POST',
      body: JSON.stringify({ networks }),
    })
  }

  async getTR069Subscribers(search?: string): Promise<any[]> {
    const queryString = search ? `?search=${encodeURIComponent(search)}` : ''
    return this.request<any[]>(`/tr069/pppoe-subscribers/${queryString}`)
  }

  async getCPEDevices(params?: Record<string, string>): Promise<PaginatedResponse<CPEDevice>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<CPEDevice>>(`/network/cpe/${queryString}`)
  }

  async getCPEDevice(id: number): Promise<CPEDevice> {
    return this.request<CPEDevice>(`/network/cpe/${id}/`)
  }

  async rebootCPE(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/cpe/${id}/reboot/`, {
      method: 'POST',
    })
  }

  async factoryResetCPE(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/cpe/${id}/factory-reset/`, {
      method: 'POST',
    })
  }

  async getCPEDiagnostics(id: number): Promise<any> {
    return this.request(`/network/cpe/${id}/diagnostics/`)
  }

  async pushCPEConfig(id: number, config: Record<string, any>): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/network/cpe/${id}/config/`, {
      method: 'POST',
      body: JSON.stringify(config),
    })
  }

  // ------------------------------------------
  // INVOICES - /billing/invoices/
  // ------------------------------------------

  async getInvoices(params?: Record<string, string | number>): Promise<PaginatedResponse<Invoice>> {
    // Convert params to URL query string
    const queryString = params ? '?' + new URLSearchParams(params as any).toString() : ''
    return this.request<PaginatedResponse<Invoice>>(`/billing/invoices/${queryString}`)
  }

  async getInvoice(id: number): Promise<Invoice> {
    return this.request<Invoice>(`/billing/invoices/${id}/`)
  }

  async createInvoice(data: Partial<Invoice>): Promise<Invoice> {
    return this.request<Invoice>('/billing/invoices/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateInvoice(id: number, data: Partial<Invoice>): Promise<Invoice> {
    return this.request<Invoice>(`/billing/invoices/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteInvoice(id: number): Promise<void> {
    await this.request(`/billing/invoices/${id}/`, {
      method: 'DELETE',
    })
  }

  async generateInvoice(customerId: number): Promise<Invoice> {
    return this.request<Invoice>('/billing/invoices/generate/', {
      method: 'POST',
      body: JSON.stringify({ customer_id: customerId }),
    })
  }

  async sendInvoice(id: number, method: 'email' | 'sms' | 'both'): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/billing/invoices/${id}/send/`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    })
  }

  async markInvoicePaid(id: number, paymentData?: any): Promise<Invoice> {
    return this.request<Invoice>(`/billing/invoices/${id}/mark-paid/`, {
      method: 'POST',
      body: JSON.stringify(paymentData || {}),
    })
  }

  async downloadInvoicePDF(id: number): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/billing/invoices/${id}/pdf/`, {
      headers: this.getAuthHeaders(),
    })
    if (!response.ok) throw new Error('Failed to download invoice')
    return response.blob()
  }

  // ------------------------------------------
  // PAYMENTS - /billing/payments/
  // ------------------------------------------

  async getPayments(params?: Record<string, string>): Promise<PaginatedResponse<Payment>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Payment>>(`/billing/payments/${queryString}`)
  }

  async getPayment(id: number): Promise<Payment> {
    return this.request<Payment>(`/billing/payments/${id}/`)
  }

  async createPayment(data: Partial<Payment>): Promise<Payment> {
    return this.request<Payment>('/billing/payments/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async initiateMpesaSTKPush(phone: string, amount: number, customerId?: number): Promise<MpesaTransaction> {
    return this.request<MpesaTransaction>('/payments/mpesa/stk-push/', {
      method: 'POST',
      body: JSON.stringify({ phone_number: phone, amount, customer_id: customerId }),
    })
  }

  async getMpesaTransactions(params?: Record<string, string>): Promise<PaginatedResponse<MpesaTransaction>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<MpesaTransaction>>(`/payments/mpesa/transactions/${queryString}`)
  }

  // ------------------------------------------
  // TECHNICIANS & DISPATCH - /staff/
  // ------------------------------------------

  async getTechnicians(params?: Record<string, string>): Promise<PaginatedResponse<Technician>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Technician>>(`/staff/technicians/${queryString}`)
  }

  async getTechnician(id: number): Promise<Technician> {
    return this.request<Technician>(`/staff/technicians/${id}/`)
  }

  async createTechnician(data: Record<string, unknown>): Promise<Technician> {
    return this.request<Technician>('/staff/technicians/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateTechnician(id: number, data: Partial<Technician>): Promise<Technician> {
    return this.request<Technician>(`/staff/technicians/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteTechnician(id: number): Promise<void> {
    return this.request<void>(`/staff/technicians/${id}/`, {
      method: 'DELETE',
    })
  }

  async getDispatchJobs(params?: Record<string, string>): Promise<PaginatedResponse<DispatchJob>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<DispatchJob>>(`/staff/dispatch/jobs/${queryString}`)
  }

  async getDispatchJob(id: number): Promise<DispatchJob> {
    return this.request<DispatchJob>(`/staff/dispatch/jobs/${id}/`)
  }

  async createDispatchJob(data: Partial<DispatchJob>): Promise<DispatchJob> {
    return this.request<DispatchJob>('/staff/dispatch/jobs/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateDispatchJob(id: number, data: Partial<DispatchJob>): Promise<DispatchJob> {
    return this.request<DispatchJob>(`/staff/dispatch/jobs/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async assignDispatchJob(jobId: number, technicianId: number): Promise<DispatchJob> {
    return this.request<DispatchJob>(`/staff/dispatch/jobs/${jobId}/assign/`, {
      method: 'POST',
      body: JSON.stringify({ technician_id: technicianId }),
    })
  }

  async updateJobStatus(jobId: number, status: string, notes?: string): Promise<DispatchJob> {
    return this.request<DispatchJob>(`/staff/dispatch/jobs/${jobId}/status/`, {
      method: 'POST',
      body: JSON.stringify({ status, notes: notes || '' }),
    })
  }

  async notifyDispatchTechnician(jobId: number, data: {
    channels?: Array<'sms' | 'email'>
    sms_message?: string
    email_subject?: string
    email_body?: string
  }): Promise<{ sms?: boolean | null; email?: boolean | null; sms_error?: string; email_error?: string }> {
    return this.request(`/staff/dispatch/jobs/${jobId}/notify-technician/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // INVENTORY - /inventory/ (Asset Tracking Model)
  // ------------------------------------------

  // Equipment Items (Individual Assets)
  async getEquipmentItems(params?: Record<string, string>): Promise<PaginatedResponse<EquipmentItem>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<EquipmentItem>>(`/inventory/equipment/${queryString}`)
  }

  async getEquipmentItem(id: number): Promise<EquipmentItem> {
    return this.request<EquipmentItem>(`/inventory/equipment/${id}/`)
  }

  // Stock Alerts
  async getStockAlerts(params?: Record<string, string>): Promise<StockAlert[]> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    // Stock alerts returns an array directly on backend or object? UI expects array
    const res = await this.request<any>(`/inventory/stock-alerts/${queryString}`)
    return res.results || res || []
  }

  async createEquipmentItem(data: Partial<EquipmentItem>): Promise<EquipmentItem> {
    return this.request<EquipmentItem>('/inventory/equipment/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateEquipmentItem(id: number, data: Partial<EquipmentItem>): Promise<EquipmentItem> {
    return this.request<EquipmentItem>(`/inventory/equipment/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteEquipmentItem(id: number): Promise<void> {
    return this.request<void>(`/inventory/equipment/${id}/`, {
      method: 'DELETE',
    })
  }

  // Assign equipment to employee
  async assignEquipmentToEmployee(itemId: number, data: {
    employee_id: string
    purpose?: string
    expected_return_date?: string
  }): Promise<EquipmentAssignment> {
    return this.request<EquipmentAssignment>(`/inventory/equipment/${itemId}/assign/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Return equipment from employee
  async returnEquipment(itemId: number, data: {
    condition?: string
    notes?: string
  }): Promise<EquipmentItem> {
    return this.request<EquipmentItem>(`/inventory/equipment/${itemId}/return_item/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Send equipment to maintenance
  async sendToMaintenance(itemId: number, data?: {
    notes?: string
  }): Promise<EquipmentItem> {
    return this.request<EquipmentItem>(`/inventory/equipment/${itemId}/maintenance/`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    })
  }

  // Mark equipment as disposed
  async disposeEquipment(itemId: number, data?: {
    reason?: string
  }): Promise<EquipmentItem> {
    return this.request<EquipmentItem>(`/inventory/equipment/${itemId}/dispose/`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    })
  }

  // Equipment Types (Categories)
  async getEquipmentTypes(params?: Record<string, string>): Promise<PaginatedResponse<EquipmentType>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<EquipmentType>>(`/inventory/equipment-types/${queryString}`)
  }

  async getEquipmentType(id: number): Promise<EquipmentType> {
    return this.request<EquipmentType>(`/inventory/equipment-types/${id}/`)
  }

  async createEquipmentType(data: Partial<EquipmentType>): Promise<EquipmentType> {
    return this.request<EquipmentType>('/inventory/equipment-types/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateEquipmentType(id: number, data: Partial<EquipmentType>): Promise<EquipmentType> {
    return this.request<EquipmentType>(`/inventory/equipment-types/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // Equipment Assignments
  async getAssignments(params?: Record<string, string>): Promise<PaginatedResponse<EquipmentAssignment>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<EquipmentAssignment>>(`/inventory/assignments/${queryString}`)
  }

  async getAssignment(id: number): Promise<EquipmentAssignment> {
    return this.request<EquipmentAssignment>(`/inventory/assignments/${id}/`)
  }

  // Mark assignment as returned
  async markAssignmentReturned(assignmentId: number, data: {
    condition: EquipmentCondition
    notes?: string
  }): Promise<EquipmentAssignment> {
    return this.request<EquipmentAssignment>(`/inventory/assignments/${assignmentId}/mark_returned/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Get available equipment for assignment
  async getAvailableEquipment(params?: Record<string, string>): Promise<PaginatedResponse<EquipmentItem>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<EquipmentItem>>(`/inventory/equipment/available/${queryString}`)
  }

  // Stock Report
  async getStockReport(): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>('/inventory/stock-report/')
  }

  // Expenses & Budget
  async getExpenses(params?: Record<string, string>): Promise<PaginatedResponse<Expense>> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Expense>>(`/inventory/expenses/${qs}`)
  }

  async createExpense(data: Partial<Expense>): Promise<Expense> {
    return this.request<Expense>('/inventory/expenses/', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateExpense(id: number, data: Partial<Expense>): Promise<Expense> {
    return this.request<Expense>(`/inventory/expenses/${id}/`, { method: 'PATCH', body: JSON.stringify(data) })
  }

  async deleteExpense(id: number): Promise<void> {
    await this.request(`/inventory/expenses/${id}/`, { method: 'DELETE' })
  }

  async getExpenseSummary(months = 6): Promise<ExpenseSummary> {
    return this.request<ExpenseSummary>(`/inventory/expenses/summary/?months=${months}`)
  }

  async setExpenseBudget(amount: number): Promise<{ month: string; amount: number }> {
    return this.request('/inventory/expenses/budget/', { method: 'POST', body: JSON.stringify({ amount }) })
  }

  // Equipment Report
  async getEquipmentReport(params?: Record<string, string>): Promise<Record<string, unknown>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<Record<string, unknown>>(`/inventory/equipment/report/${queryString}`)
  }

  // Suppliers
  async getSuppliers(params?: Record<string, string>): Promise<PaginatedResponse<Supplier>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Supplier>>(`/inventory/suppliers/${queryString}`)
  }

  async getSupplier(id: number): Promise<Supplier> {
    return this.request<Supplier>(`/inventory/suppliers/${id}/`)
  }

  async createSupplier(data: Partial<Supplier>): Promise<Supplier> {
    return this.request<Supplier>('/inventory/suppliers/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateSupplier(id: number, data: Partial<Supplier>): Promise<Supplier> {
    return this.request<Supplier>(`/inventory/suppliers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // ALERTS - /alerts/
  // ------------------------------------------

  async getAlerts(params?: Record<string, string>): Promise<PaginatedResponse<Alert>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Alert>>(`/alerts/${queryString}`)
  }

  async acknowledgeAlert(id: number): Promise<Alert> {
    return this.request<Alert>(`/alerts/${id}/acknowledge/`, {
      method: 'POST',
    })
  }

  async resolveAlert(id: number): Promise<Alert> {
    return this.request<Alert>(`/alerts/${id}/resolve/`, {
      method: 'POST',
    })
  }

  async getAlertRules(): Promise<AlertRule[]> {
    return this.request<AlertRule[]>('/alerts/rules/')
  }

  async createAlertRule(data: Partial<AlertRule>): Promise<AlertRule> {
    return this.request<AlertRule>('/alerts/rules/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // PLANS - /billing/plans/
  // ------------------------------------------

  async getPlans(params?: Record<string, string>): Promise<PaginatedResponse<Plan>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Plan>>(`/billing/plans/${queryString}`)
  }

  async getPlan(id: number): Promise<Plan> {
    return this.request<Plan>(`/billing/plans/${id}/`)
  }

  async createPlan(data: Partial<Plan>): Promise<Plan> {
    return this.request<Plan>('/billing/plans/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updatePlan(id: number, data: Partial<Plan>): Promise<Plan> {
    return this.request<Plan>(`/billing/plans/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deletePlan(id: number): Promise<void> {
    await this.request(`/billing/plans/${id}/`, {
      method: 'DELETE',
    })
  }

  async togglePlanActive(id: number | string, routerId?: number): Promise<any> {
    // HotspotPlan: use router-scoped endpoint
    if (routerId) {
      return this.request(`/hotspot/admin/routers/${routerId}/plans/${id}/toggle-active/`, {
        method: 'POST',
      })
    }
    // Regular Plan
    return this.request<Plan>(`/billing/plans/${id}/toggle_active/`, {
      method: 'POST',
    })
  }

  async getPublicPlans(): Promise<Plan[]> {
    return this.request<Plan[]>('/billing/plans/public/')
  }

  async getPlanDashboardStats(): Promise<PlanDashboardStats> {
    return this.request<PlanDashboardStats>('/billing/plans/dashboard_stats/')
  }

  // ------------------------------------------
  // BILLING CYCLES - /billing/billing-cycles/
  // ------------------------------------------

  async getBillingCycles(params?: Record<string, string>): Promise<PaginatedResponse<BillingCycle>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<BillingCycle>>(`/billing/billing-cycles/${queryString}`)
  }

  async getBillingCycle(id: number): Promise<BillingCycle> {
    return this.request<BillingCycle>(`/billing/billing-cycles/${id}/`)
  }

  async createBillingCycle(data: Partial<BillingCycle>): Promise<BillingCycle> {
    return this.request<BillingCycle>('/billing/billing-cycles/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateBillingCycle(id: number, data: Partial<BillingCycle>): Promise<BillingCycle> {
    return this.request<BillingCycle>(`/billing/billing-cycles/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async closeBillingCycle(id: number): Promise<BillingCycle> {
    return this.request<BillingCycle>(`/billing/billing-cycles/${id}/close_cycle/`, {
      method: 'POST',
    })
  }

  async calculateBillingCycleTotals(id: number): Promise<BillingCycle> {
    return this.request<BillingCycle>(`/billing/billing-cycles/${id}/calculate_totals/`, {
      method: 'POST',
    })
  }

  async getCurrentBillingCycle(): Promise<BillingCycle> {
    return this.request<BillingCycle>('/billing/billing-cycles/current/')
  }

  async getBillingCycleSummary(id: number): Promise<BillingCycleSummary> {
    return this.request<BillingCycleSummary>(`/billing/billing-cycles/${id}/summary/`)
  }

  // ------------------------------------------
  // INVOICES - Extended Actions
  // ------------------------------------------

  async issueInvoice(id: number): Promise<Invoice> {
    return this.request<Invoice>(`/billing/invoices/${id}/issue/`, {
      method: 'POST',
    })
  }

  async markInvoiceSent(id: number, method?: 'email' | 'sms' | 'both'): Promise<Invoice> {
    // If method is provided, use the send endpoint which notifies the customer
    if (method) {
      return this.request<Invoice>(`/billing/invoices/${id}/send/`, {
        method: 'POST',
        body: JSON.stringify({ method }),
      })
    }
    // Otherwise, just mark as sent without notification
    return this.request<Invoice>(`/billing/invoices/${id}/mark_as_sent/`, {
      method: 'POST',
    })
  }

  async addPaymentToInvoice(id: number, data: { amount: string | number; payment_method: string; reference?: string }): Promise<Invoice> {
    return this.request<Invoice>(`/billing/invoices/${id}/add_payment/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async applyInvoiceDiscount(id: number, data: { 
    discount_type: 'PERCENTAGE' | 'FIXED'; 
    discount_value: string | number; 
    reason?: string 
  }): Promise<Invoice> {
    return this.request<Invoice>(`/billing/invoices/${id}/apply_discount/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getInvoiceItems(id: number): Promise<InvoiceItem[]> {
    return this.request<InvoiceItem[]>(`/billing/invoices/${id}/items/`)
  }

  async getInvoicePayments(id: number): Promise<Payment[]> {
    return this.request<Payment[]>(`/billing/invoices/${id}/payments/`)
  }

  async bulkGenerateInvoices(billingCycleId: number): Promise<{ message: string; count: number }> {
    return this.request<{ message: string; count: number }>('/billing/invoices/bulk_generate/', {
      method: 'POST',
      body: JSON.stringify({ billing_cycle_id: billingCycleId }),
    })
  }

  async getOverdueInvoices(): Promise<PaginatedResponse<Invoice>> {
    return this.request<PaginatedResponse<Invoice>>('/billing/invoices/overdue/')
  }

  async getInvoiceDashboardStats(): Promise<InvoiceDashboardStats> {
    return this.request<InvoiceDashboardStats>('/billing/invoices/dashboard_stats/')
  }

  async getCustomerOutstanding(): Promise<CustomerOutstanding[]> {
    return this.request<CustomerOutstanding[]>('/billing/invoices/customer_outstanding/')
  }

  // ------------------------------------------
  // PAYMENT METHODS - /billing/payment-methods/
  // ------------------------------------------

  private mapPaymentMethodFromApi(item: any): PaymentMethod {
    const config = item?.config_json || item?.config || {}

    return {
      ...item,
      method_type: item?.method_type,
      use_payhero: item?.use_payhero ?? item?.is_payhero_enabled ?? false,
      payhero_channel_id: item?.payhero_channel_id ?? item?.channel_id,
      mpesa_configuration: item?.mpesa_configuration ?? null,           // ADD
      mpesa_configuration_details: item?.mpesa_configuration_details ?? null, // ADD
      iotec_configuration: item?.iotec_configuration ?? null,
      tuma_configuration: item?.tuma_configuration ?? null,             // ADD
      config,
      is_active: typeof item?.is_active === 'boolean' ? item.is_active : item?.status === 'ACTIVE',
    }
  }

  private mapPaymentMethodToApi(data: Partial<PaymentMethod>): Record<string, any> {
    const payload: Record<string, any> = {}
    const config = { ...(data.config || {}) }

    const methodTypeMap: Record<string, string> = {
      MPESA: 'MPESA_STK',
      BANK: 'BANK_TRANSFER',
      CARD: 'CREDIT_CARD',
      AIRTEL_MONEY: 'MOBILE_MONEY',
    }

    const uiMethodType = data.method_type
    const backendMethodType = uiMethodType ? (methodTypeMap[uiMethodType] || uiMethodType) : undefined

    // For MOBILE_MONEY, ensure mobile_provider is preserved in config
    // Legacy AIRTEL_MONEY → MOBILE_MONEY with provider tag
    if (uiMethodType === 'AIRTEL_MONEY' && !config.mobile_provider) {
      config.mobile_provider = 'AIRTEL'
    }

    if (data.name !== undefined) payload.name = data.name
    if (data.code !== undefined) payload.code = data.code
    if (backendMethodType !== undefined) payload.method_type = backendMethodType
    if (data.description !== undefined) payload.description = data.description
    if (data.is_active !== undefined) payload.is_active = data.is_active
    if (data.is_default !== undefined) payload.is_default = data.is_default
    if (data.use_payhero !== undefined) payload.is_payhero_enabled = data.use_payhero
    if (data.payhero_channel_id !== undefined) payload.channel_id = data.payhero_channel_id

    // Pass mpesa_configuration FK (null to clear, number to link)
    if ('mpesa_configuration' in data) {
      payload.mpesa_configuration = data.mpesa_configuration ?? null
    }

    if (Object.keys(config).length > 0) {
      payload.config_json = config

      // Keep important fields mirrored for backend reports/querying.
      if (config.bank_name !== undefined) payload.bank_name = config.bank_name
      if (config.account_number !== undefined) payload.account_number = config.account_number
      if (config.paybill_number !== undefined) payload.paybill_number = config.paybill_number
      if (config.till_number !== undefined) payload.till_number = config.till_number
      if (config.shortcode !== undefined && !payload.paybill_number && !payload.till_number) {
        if (backendMethodType === 'MPESA_PAYBILL') {
          payload.paybill_number = config.shortcode
        }
        if (backendMethodType === 'MPESA_TILL') {
          payload.till_number = config.shortcode
        }
      }
    }

    return payload
  }

  async getPaymentMethods(params?: Record<string, string>): Promise<PaginatedResponse<PaymentMethod>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    const response = await this.request<PaginatedResponse<any>>(`/billing/payment-methods/${queryString}`)
    return {
      ...response,
      results: (response.results || []).map((item) => this.mapPaymentMethodFromApi(item)),
    }
  }

  async getPaymentMethod(id: number): Promise<PaymentMethod> {
    const response = await this.request<any>(`/billing/payment-methods/${id}/`)
    return this.mapPaymentMethodFromApi(response)
  }

  async createPaymentMethod(data: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const response = await this.request<any>('/billing/payment-methods/', {
      method: 'POST',
      body: JSON.stringify(this.mapPaymentMethodToApi(data)),
    })
    return this.mapPaymentMethodFromApi(response)
  }

  async updatePaymentMethod(id: number, data: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const response = await this.request<any>(`/billing/payment-methods/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(this.mapPaymentMethodToApi(data)),
    })
    return this.mapPaymentMethodFromApi(response)
  }

  async deletePaymentMethod(id: number, force?: boolean): Promise<{ tuma_action?: string }> {
    const url = force
      ? `/billing/payment-methods/${id}/?force=true`
      : `/billing/payment-methods/${id}/`
    return this.request(url, {
      method: 'DELETE',
    })
  }

  async togglePaymentMethodActive(id: number): Promise<PaymentMethod & {
    tuma_synced?: boolean
    settlement_channel?: string
    tuma_reference?: string
    tuma_error?: string
    note?: string
  }> {
    const response = await this.request<any>(`/billing/payment-methods/${id}/toggle_active/`, {
      method: 'POST',
    })
    return { ...this.mapPaymentMethodFromApi(response), ...response }
  }

  async testPaymentMethodConnection(id: number): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/billing/payment-methods/${id}/test_connection/`, {
      method: 'POST',
    })
  }

  async getIotecConfigurations(): Promise<IotecConfiguration[]> {
    return this.request<IotecConfiguration[]>('/billing/iotec-config/')
  }

  async createIotecConfiguration(data: IotecConfigurationInput): Promise<IotecConfiguration> {
    return this.request<IotecConfiguration>('/billing/iotec-config/', {
      method: 'POST', body: JSON.stringify(data),
    })
  }

  async updateIotecConfiguration(id: number, data: Partial<IotecConfigurationInput>): Promise<IotecConfiguration> {
    return this.request<IotecConfiguration>(`/billing/iotec-config/${id}/`, {
      method: 'PATCH', body: JSON.stringify(data),
    })
  }

  async deleteIotecConfiguration(id: number): Promise<void> {
    await this.request(`/billing/iotec-config/${id}/`, { method: 'DELETE' })
  }

  async testIotecConfiguration(id: number): Promise<{ success: boolean; message: string; balance?: unknown }> {
    return this.request(`/billing/iotec-config/${id}/test-connection/`, { method: 'POST' })
  }

  async activateIotecConfiguration(id: number): Promise<{ message?: string }> {
    return this.request(`/billing/iotec-config/${id}/activate-as-primary/`, { method: 'POST' })
  }

  async toggleIotecConfiguration(id: number): Promise<{ message?: string; is_active?: boolean }> {
    return this.request(`/billing/iotec-config/${id}/toggle-active/`, { method: 'POST' })
  }

  // ------------------------------------------
  // M-PESA CONFIGURATION - /billing/mpesa-config/
  // ------------------------------------------

  async getMpesaConfigurations(params?: Record<string, string>): Promise<PaginatedResponse<MpesaConfiguration>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<MpesaConfiguration>>(`/billing/mpesa-config/${queryString}`)
  }

  async getActiveMpesaSummary(): Promise<{ id?: number; business_shortcode: string | null; store_shortcode?: string | null; shortcode_type?: string; is_active: boolean }> {
    return this.request('/billing/mpesa-config/active-summary/')
  }

  async getMpesaConfiguration(id: number): Promise<MpesaConfiguration> {
    return this.request<MpesaConfiguration>(`/billing/mpesa-config/${id}/`)
  }

  async createMpesaConfiguration(data: Partial<MpesaConfiguration>): Promise<MpesaConfiguration> {
    return this.request<MpesaConfiguration>('/billing/mpesa-config/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateMpesaConfiguration(id: number, data: Partial<MpesaConfiguration>): Promise<MpesaConfiguration> {
    return this.request<MpesaConfiguration>(`/billing/mpesa-config/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteMpesaConfiguration(id: number): Promise<void> {
    await this.request(`/billing/mpesa-config/${id}/`, {
      method: 'DELETE',
    })
  }

  async testMpesaConfiguration(id: number, data?: { test_phone?: string; test_amount?: string | number }): Promise<{
    status: string
    message: string
    token_test?: Record<string, any>
    stk_test?: Record<string, any>
    mode?: 'token_only' | 'token_and_stk' | string
  }> {
    return this.request(`/billing/mpesa-config/${id}/test_connection/`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    })
  }

  async registerMpesaUrls(id: number): Promise<{ status: string; message: string; details?: Record<string, any> }> {
    return this.request(`/billing/mpesa-config/${id}/register_urls/`, {
      method: 'POST',
    })
  }

  async setMpesaDefault(id: number): Promise<{ status: string; message: string; data?: MpesaConfiguration }> {
    return this.request(`/billing/mpesa-config/${id}/set_default/`, {
      method: 'POST',
    })
  }

  async toggleMpesaActive(id: number): Promise<{ status: string; is_active: boolean; message: string }> {
    return this.request(`/billing/mpesa-config/${id}/toggle-active/`, {
      method: 'POST',
    })
  }

  // ============================================================
  // NEW: Daraja Gateway Activation/Deactivation
  // ============================================================

  async activateDarajaAsPrimary(id: number): Promise<{
    status: string
    message: string
    payment_method_id: number
    gateway: 'daraja' | 'tuma' | 'none'
  }> {
    return this.request(`/billing/mpesa-config/${id}/activate-as-primary/`, {
      method: 'POST',
    })
  }

  async deactivateDaraja(id: number): Promise<{
    status: string
    message: string
    tuma_restored: boolean
    gateway: 'daraja' | 'tuma' | 'none'
  }> {
    return this.request(`/billing/mpesa-config/${id}/deactivate-daraja/`, {
      method: 'POST',
    })
  }

  async getBillingMpesaTransactions(params?: Record<string, string>): Promise<PaginatedResponse<MpesaTransaction>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<MpesaTransaction>>(`/billing/mpesa-transactions/${queryString}`)
  }

  // ------------------------------------------
  // PAYMENTS - Extended Actions
  // ------------------------------------------

  async markPaymentCompleted(id: number): Promise<Payment> {
    return this.request<Payment>(`/billing/payments/${id}/mark_completed/`, {
      method: 'POST',
    })
  }

  async markPaymentFailed(id: number, reason: string): Promise<Payment> {
    return this.request<Payment>(`/billing/payments/${id}/mark_failed/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  }

  async reconcilePayment(id: number): Promise<Payment> {
    return this.request<Payment>(`/billing/payments/${id}/reconcile/`, {
      method: 'POST',
    })
  }

  async refundPayment(id: number, data: { refund_amount: number; refund_reason: string }): Promise<Payment> {
    return this.request<Payment>(`/billing/payments/${id}/refund/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async initiateMpesaStkPush(data: {
    customer_id: number
    invoice_id?: number
    amount: number
    phone_number: string
  }): Promise<MpesaTransaction> {
    return this.request<MpesaTransaction>('/billing/payments/mpesa_stk_push/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async processBankTransfer(data: {
    customer_id: number
    invoice_id?: number
    amount: number
    bank_name: string
    account_number: string
    transaction_reference: string
  }): Promise<Payment> {
    return this.request<Payment>('/billing/payments/bank_transfer/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // PAYHERO UNIFIED PAYMENT - /billing/payments/initiate/
  // ------------------------------------------

  /**
   * Initiate a payment using PayHero unified flow
   * This is the recommended method for all payments
   */
  async initiatePayment(data: {
    amount: number | string
    external_reference?: string  // Optional: unique reference (e.g., invoice_number)
    channel_id?: number  // Optional: force specific payment method
    phone_number?: string  // For STK Push
    customer_id?: number
    invoice_id?: number
  }): Promise<{
    status: 'success' | 'failed' | 'pending' | 'error'
    payment_id?: number
    payhero_response?: {
      status?: string
      checkout_request_id?: string
      payment_url?: string
      paybill_number?: string
      till_number?: string
      account_number?: string
      bank_details?: {
        bank_name?: string
        account_name?: string
        account_number?: string
        branch?: string
      }
      message?: string
    } | null
    error?: string
    message?: string
  }> {
    return this.request('/billing/payments/initiate/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // lib/admin-api.ts — add inside AdminApiService class

  async importSingleUser(row: {
    first_name: string
    last_name: string
    phone: string
    email?: string
    password?: string
    radius_username?: string
    radius_password?: string
    plan_id?: number
    router_id?: number
    ip_pool?: string
    expires_at?: string   // ← ADD (ISO string)
  }): Promise<{ success: boolean; customer?: Customer; error?: string; billing_account?: string }> {
    try {
      // Step 1: Create customer
      const customer = await this.createCustomer({
        first_name: row.first_name,
        last_name: row.last_name,
        phone_number: row.phone,
        email: row.email || undefined,
        password: row.password || row.phone,
        status: 'active' as const,
      })

      // Step 2: Create service
      if (row.plan_id) {
        const selectedPlan = await this.getPlan(row.plan_id).catch(() => null)
        const serviceData: Record<string, any> = {
          service_type: 'INTERNET',
          auth_connection_type: 'PPPOE',
          status: 'ACTIVE',
          activate_now: true,
          plan: row.plan_id,
          radius_password: row.radius_password || row.password || row.phone,
          download_speed: selectedPlan?.download_speed || 10,
          upload_speed: selectedPlan?.upload_speed || 5,
          monthly_price: selectedPlan?.base_price || 0,
        }
        if (row.radius_username) serviceData.radius_username = row.radius_username
        if (row.router_id) serviceData.router = row.router_id
        if (row.ip_pool) serviceData.ip_pool = row.ip_pool

        const service = await this.createCustomerService(customer.id, serviceData)
        const activated = await this.activateService(customer.id, service.id).catch(() => null)

        // ── Override expiry date if provided ────────────────────
        if (row.expires_at) {
          try {
            // Fetch the just-created RADIUS credentials
            const creds = await this.getRADIUSCredentials({ customer: String(customer.id), page_size: '1' })
            const cred = creds.results?.[0]
            if (cred) {
              await this.updateRADIUSCredential(String(cred.id), {
                expiration_date: row.expires_at,
              } as any)
            }
          } catch (expiryErr) {
            console.warn('Could not set custom expiry, plan default used:', expiryErr)
          }
        }
        // ────────────────────────────────────────────────────────

        return {
          success: true,
          customer,
          billing_account: activated?.billing_account_number || service.billing_account_number,
        }
      }

      return { success: true, customer }
    } catch (err: any) {
      return { success: false, error: err.message || 'Unknown error' }
    }
  }

  /**
   * Poll payment status - useful for async payments (Paybill, Bank, Till)
   */
  async pollPaymentStatus(paymentId: number): Promise<Payment> {
    return this.request<Payment>(`/billing/payments/${paymentId}/`)
  }

  /**
   * Get active payment methods for customer selection
   */
  async getActivePaymentMethods(): Promise<PaymentMethod[]> {
    const response = await this.request<PaginatedResponse<PaymentMethod>>(
      '/billing/payment-methods/?is_active=true'
    )
    return response.results || []
  }

  async getPaymentDashboardStats(): Promise<PaymentDashboardStats> {
    return this.request<PaymentDashboardStats>('/billing/payments/dashboard_stats/')
  }

  // ------------------------------------------
  // RECEIPTS - /billing/receipts/
  // ------------------------------------------

  async getReceipts(params?: Record<string, string>): Promise<PaginatedResponse<Receipt>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Receipt>>(`/billing/receipts/${queryString}`)
  }

  async getReceipt(id: number): Promise<Receipt> {
    return this.request<Receipt>(`/billing/receipts/${id}/`)
  }

  async createReceipt(data: Partial<Receipt>): Promise<Receipt> {
    return this.request<Receipt>('/billing/receipts/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async issueReceipt(id: number): Promise<Receipt> {
    return this.request<Receipt>(`/billing/receipts/${id}/issue/`, {
      method: 'POST',
    })
  }

  async downloadReceiptPDF(id: number): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/billing/receipts/${id}/download_pdf/`, {
      headers: this.getAuthHeaders(),
    })
    if (!response.ok) throw new Error('Failed to download receipt')
    return response.blob()
  }

  async shareReceipt(id: number, method: 'email' | 'sms'): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/billing/receipts/${id}/share/?method=${method}`)
  }

  // ------------------------------------------
  // VOUCHER BATCHES - /billing/voucher-batches/
  // ------------------------------------------

  async getVoucherBatches(params?: Record<string, string>): Promise<PaginatedResponse<VoucherBatch>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<VoucherBatch>>(`/billing/voucher-batches/${queryString}`)
  }

  async getVoucherBatch(id: number): Promise<VoucherBatch> {
    return this.request<VoucherBatch>(`/billing/voucher-batches/${id}/`)
  }

  async createVoucherBatch(data: Partial<VoucherBatch>): Promise<VoucherBatch> {
    return this.request<VoucherBatch>('/billing/voucher-batches/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateVoucherBatch(id: number, data: Partial<VoucherBatch>): Promise<VoucherBatch> {
    return this.request<VoucherBatch>(`/billing/voucher-batches/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async activateVoucherBatch(id: number): Promise<VoucherBatch> {
    return this.request<VoucherBatch>(`/billing/voucher-batches/${id}/activate/`, {
      method: 'POST',
    })
  }

  async generateVouchers(batchId: number, count: number): Promise<{ message: string; count: number }> {
    return this.request<{ message: string; count: number }>(`/billing/voucher-batches/${batchId}/generate_vouchers/`, {
      method: 'POST',
      body: JSON.stringify({ count }),
    })
  }

  async getBatchVouchers(batchId: number): Promise<Voucher[]> {
    return this.request<Voucher[]>(`/billing/voucher-batches/${batchId}/vouchers/`)
  }

  async getBatchStatistics(batchId: number): Promise<VoucherBatchStats> {
    return this.request<VoucherBatchStats>(`/billing/voucher-batches/${batchId}/statistics/`)
  }

  // ------------------------------------------
  // VOUCHERS - /billing/vouchers/
  // ------------------------------------------

  async getVouchers(params?: Record<string, string>): Promise<PaginatedResponse<Voucher>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<Voucher>>(`/billing/vouchers/${queryString}`)
  }

  async getVoucher(id: number): Promise<Voucher> {
    return this.request<Voucher>(`/billing/vouchers/${id}/`)
  }

  async createVoucher(data: Partial<Voucher>): Promise<Voucher> {
    return this.request<Voucher>('/billing/vouchers/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateVoucher(id: number, data: Partial<Voucher>): Promise<Voucher> {
    return this.request<Voucher>(`/billing/vouchers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async sellVoucher(id: number, sellerName?: string, notes?: string): Promise<Voucher> {
    return this.request<Voucher>(`/billing/vouchers/${id}/sell/`, {
      method: 'POST',
      body: JSON.stringify({ seller_name: sellerName, notes }),
    })
  }

  async redeemVoucher(code: string, pin?: string, customerId?: number): Promise<Voucher> {
    return this.request<Voucher>('/billing/vouchers/redeem/', {
      method: 'POST',
      body: JSON.stringify({ code, pin, customer_id: customerId }),
    })
  }

  async checkVoucherValidity(id: number): Promise<{ valid: boolean; message: string }> {
    return this.request<{ valid: boolean; message: string }>(`/billing/vouchers/${id}/check_validity/`, {
      method: 'POST',
    })
  }

  async validateVoucherCode(code: string, pin?: string): Promise<{ valid: boolean; message?: string; voucher?: Voucher }> {
    return this.request<{ valid: boolean; message?: string; voucher?: Voucher }>('/billing/vouchers/validate/', {
      method: 'POST',
      body: JSON.stringify({ code, pin }),
    })
  }

  async getVoucherUsageHistory(id: number): Promise<VoucherUsage[]> {
    return this.request<VoucherUsage[]>(`/billing/vouchers/${id}/usage_history/`)
  }

  // ------------------------------------------
  // VOUCHER USAGES - /billing/voucher-usages/
  // ------------------------------------------

  async getVoucherUsages(params?: Record<string, string>): Promise<PaginatedResponse<VoucherUsage>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<VoucherUsage>>(`/billing/voucher-usages/${queryString}`)
  }

  async getCustomerVoucherHistory(customerId: number): Promise<VoucherUsage[]> {
    return this.request<VoucherUsage[]>(`/billing/voucher-usages/customer_history/?customer_id=${customerId}`)
  }

  // ------------------------------------------
  // ANALYTICS - /analytics/
  // ------------------------------------------

  /**
   * Get Reports & Analytics page data (all 4 tabs in one call)
   * UPDATED: Now points to reports-contract/ endpoint
   */
  async getReportsData(timeRange: string = '30d'): Promise<any> {
    return this.request<any>(`/analytics/reports-contract/?time_range=${timeRange}`)
  }

  /**
   * Get complete analytics dashboard data
   * @param timeRange - Time range filter: 7d, 30d, 90d, 12m, ytd
   */
  async getAnalyticsDashboard(timeRange: string = '30d'): Promise<AnalyticsDashboard> {
    return this.request<AnalyticsDashboard>(`/analytics/dashboard/?time_range=${timeRange}`)
  }

  /**
   * Get key performance indicators
   */
  async getAnalyticsKPIs(timeRange: string = '30d'): Promise<AnalyticsKPIs> {
    return this.request<AnalyticsKPIs>(`/analytics/kpis/?time_range=${timeRange}`)
  }

  /**
   * Get revenue trend data
   * UPDATED: Now points to revenue-contract/ endpoint
   */
  async getRevenueData(timeRange: string = '30d'): Promise<RevenueData[]> {
    return this.request<RevenueData[]>(`/analytics/revenue-contract/?time_range=${timeRange}`)
  }

  /**
   * Get user growth data
   */
  async getUserGrowthData(timeRange: string = '30d'): Promise<UserGrowthData[]> {
    return this.request<UserGrowthData[]>(`/analytics/user-growth/?time_range=${timeRange}`)
  }

  /**
   * Get plan performance analytics
   */
  async getPlanPerformance(timeRange: string = '30d'): Promise<PlanPerformance[]> {
    return this.request<PlanPerformance[]>(`/analytics/plans/?time_range=${timeRange}`)
  }

  /**
   * Get location/area based analytics
   */
  async getLocationAnalytics(timeRange: string = '30d'): Promise<LocationAnalytics[]> {
    return this.request<LocationAnalytics[]>(`/analytics/locations/?time_range=${timeRange}`)
  }

  /**
   * Get router performance analytics
   */
  async getRouterAnalytics(timeRange: string = '30d'): Promise<RouterAnalytics[]> {
    return this.request<RouterAnalytics[]>(`/analytics/routers/?time_range=${timeRange}`)
  }

  /**
   * Get payment method breakdown
   */
  async getPaymentMethodAnalytics(timeRange: string = '30d'): Promise<PaymentMethodAnalytics[]> {
    return this.request<PaymentMethodAnalytics[]>(`/analytics/payment-methods/?time_range=${timeRange}`)
  }

  /**
   * Get payment statistics
   */
  async getPaymentStats(timeRange: string = '30d'): Promise<PaymentStats> {
    return this.request<PaymentStats>(`/analytics/payment-stats/?time_range=${timeRange}`)
  }

  /**
   * Get user type distribution (hotspot, pppoe, static)
   */
  async getUserTypeDistribution(timeRange: string = '30d'): Promise<UserTypeDistribution> {
    return this.request<UserTypeDistribution>(`/analytics/user-distribution/?time_range=${timeRange}`)
  }

  /**
   * Get revenue breakdown by connection type
   */
  async getRevenueByType(timeRange: string = '30d'): Promise<RevenueByType> {
    return this.request<RevenueByType>(`/analytics/revenue-by-type/?time_range=${timeRange}`)
  }

  /**
   * Get revenue forecast for upcoming months
   */
  async getRevenueForecast(): Promise<RevenueForecast[]> {
    return this.request<RevenueForecast[]>('/analytics/revenue-forecast/')
  }

  /**
   * Get revenue target progress
   */
  async getRevenueTargetProgress(timeRange: string = '30d'): Promise<RevenueTargetProgress> {
    return this.request<RevenueTargetProgress>(`/analytics/revenue-target/?time_range=${timeRange}`)
  }

  /**
   * Get network statistics summary
   */
  async getNetworkStats(): Promise<NetworkStats> {
    return this.request<NetworkStats>('/analytics/network-stats/')
  }

  /**
   * Export analytics report
   * @param format - Export format: csv, pdf, xlsx
   */
  async exportAnalyticsReport(timeRange: string = '30d', format: 'csv' | 'pdf' | 'xlsx' = 'csv'): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/analytics/export/?time_range=${timeRange}&format=${format}`, {
      headers: this.getAuthHeaders(),
    })
    if (!response.ok) {
      throw new Error('Failed to export analytics report')
    }
    return response.blob()
  }
    // 👇 ADD THE NEW METHOD HERE 👇
  /**
   * Get router daily revenue for hotspot revenue tracking
   * @param timeRange - Time range filter: 7d, 30d, 90d
   * @param routerId - Optional router ID (uses first active router if not provided)
   */
  async getRouterDailyRevenue(timeRange: string = '30d', routerId?: string | number): Promise<any> {
    const params = new URLSearchParams({ time_range: timeRange })
    if (routerId) params.set('router_id', String(routerId))
    return this.request<any>(`/analytics/router-revenue/?${params.toString()}`)
  }

  async getDailyRevenueSplit(timeRange: string = '30d'): Promise<{
  daily_revenue: { date: string; hotspot_revenue: number; pppoe_revenue: number; total: number }[]
  summary: { total_hotspot: number; total_pppoe: number }
  }> {
    return this.request(`/analytics/revenue-split/?time_range=${timeRange}`)
  }

  // ============================================================
  // NEW: Analytics Contract Endpoints
  // ============================================================

  /**
   * Get churn analytics data
   * @param timeRange - Time range filter: 7d, 30d, 90d, 12m, ytd
   */
  async getChurnAnalytics(timeRange: string = '90d'): Promise<any> {
    return this.request<any>(`/analytics/churn/?time_range=${timeRange}`)
  }

  /**
   * Get customers analytics data
   * @param timeRange - Time range filter: 7d, 30d, 90d, 12m, ytd
   */
  async getCustomersAnalytics(timeRange: string = '30d'): Promise<any> {
    return this.request<any>(`/analytics/customers/?time_range=${timeRange}`)
  }

  /**
   * Get usage analytics data
   * @param timeRange - Time range filter: 7d, 30d, 90d, 12m, ytd
   */
  async getUsageAnalytics(timeRange: string = '7d'): Promise<any> {
    return this.request<any>(`/analytics/usage/?time_range=${timeRange}`)
  }

    // ============================================================
  // NEW: Enhanced Network Analytics
  // ============================================================

  /**
   * Get enhanced network analytics for the Network tab
   * @param timeRange - Time range filter: 7d, 30d, 90d
   * @returns Session heatmap, router health, auth trend, top bandwidth users, protocol distribution, hourly sessions, termination causes, new vs returning
   */
  async getNetworkDeepAnalytics(timeRange: string = '7d'): Promise<any> {
    return this.request<any>(`/analytics/network-deep/?time_range=${timeRange}`)
  }

  // ------------------------------------------
  // SUPPORT TICKETS - /support/tickets/
  // ------------------------------------------

  async getTickets(params?: Record<string, string>): Promise<PaginatedResponse<SupportTicket>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<SupportTicket>>(`/support/tickets/${queryString}`)
  }

  async getTicket(id: number): Promise<SupportTicket> {
    return this.request<SupportTicket>(`/support/tickets/${id}/`)
  }

  async createTicket(data: CreateTicketRequest): Promise<SupportTicket> {
    return this.request<SupportTicket>('/support/tickets/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateTicket(id: number, data: Partial<SupportTicket>): Promise<SupportTicket> {
    return this.request<SupportTicket>(`/support/tickets/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteTicket(id: number): Promise<void> {
    await this.request(`/support/tickets/${id}/`, { method: 'DELETE' })
  }

  async assignTicket(id: number, userId: number): Promise<SupportTicket> {
    return this.request<SupportTicket>(`/support/tickets/${id}/assign/`, {
      method: 'POST',
      body: JSON.stringify({ assigned_to: userId }),
    })
  }

  async updateTicketStatus(id: number, status: string, resolution?: string): Promise<SupportTicket> {
      return this.request<SupportTicket>(`/support/tickets/${id}/status/`, {
        method: 'POST',
        body: JSON.stringify({ status, resolution }),
      })
    }

  async replyToTicket(id: number, data: TicketReplyRequest): Promise<SupportTicketMessage> {
    return this.request<SupportTicketMessage>(`/support/tickets/${id}/reply/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getTicketMessages(id: number): Promise<SupportTicketMessage[]> {
    return this.request<SupportTicketMessage[]>(`/support/tickets/${id}/messages/`)
  }

  async getTicketStats(): Promise<SupportTicketStats> {
    return this.request<SupportTicketStats>('/support/tickets/stats/')
  }

  async getMyTickets(params?: Record<string, string>): Promise<PaginatedResponse<SupportTicket>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<SupportTicket>>(`/support/tickets/my_tickets/${queryString}`)
  }

  async escalateTicket(id: number, reason?: string): Promise<SupportTicket> {
    return this.request<SupportTicket>(`/support/tickets/${id}/escalate/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  }

  // ------------------------------------------
  // SMS MESSAGING - /messaging/sms/
  // ------------------------------------------

  async getSMSMessages(params?: Record<string, string>): Promise<PaginatedResponse<SMSMessage>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<SMSMessage>>(`/messaging/sms/${queryString}`)
  }

  async getSMSMessage(id: number): Promise<SMSMessage> {
    return this.request<SMSMessage>(`/messaging/sms/${id}/`)
  }

  async sendSMS(data: { recipient: string; message: string; template?: string; customer?: number }): Promise<SMSMessage> {
    return this.request<SMSMessage>('/messaging/sms/', {
      method: 'POST',
      body: JSON.stringify({
        recipient: data.recipient,
        message: data.message,
        ...(data.template ? { template: data.template } : {}),
        ...(data.customer ? { customer: data.customer } : {}),
      }),
    })
  }

  async sendBulkSMS(data: SendBulkSMSRequest): Promise<SMSCampaign> {
    return this.request<SMSCampaign>('/messaging/sms/bulk/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  /**
   * Search customers for SMS compose dialog
   * @param q - Search query (name, phone, code)
   * @param type - Customer type: 'pppoe', 'hotspot', or 'all'
   * @param limit - Max results (default 20, max 100)
   */
  async searchCustomers(q: string, type: string = 'all', limit: number = 20): Promise<{ results: { id: string; name: string; phone: string; code: string; type: string }[]; count: number }> {
    const res = await fetch(`${this.baseUrl}/messaging/customers/search/?q=${encodeURIComponent(q)}&type=${type}&limit=${limit}`, {
      headers: this.getAuthHeaders(),
    })
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Search failed' }))
      throw new Error(error.error || 'Search failed')
    }
    return res.json()
  }

  /**
   * Send bulk SMS to multiple recipients (direct send)
   * @param data - Object with recipients array and message
   */
  async sendBulkSMSDirect(data: { recipients: string[]; message: string }): Promise<{ detail: string; total_cost: string; messages: any[] }> {
    return this.request<{ detail: string; total_cost: string; messages: any[] }>('/messaging/sms/bulk/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  /**
   * Send a campaign to a customer group (PPPoE, Hotspot, or All)
   * @param data - Object with group, message, and optional name
   */
  async sendCampaignToGroup(data: { group: string; message: string; name?: string }): Promise<{ campaign_id: number; name: string; group: string; recipient_count: number; message: string }> {
    const res = await fetch(`${this.baseUrl}/messaging/campaigns/send-to-group/`, {
      method: 'POST',
      headers: { ...this.getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to start campaign')
    return res.json()
  }

  async retrySMS(id: number): Promise<SMSMessage> {
    return this.request<SMSMessage>(`/messaging/sms/${id}/retry/`, {
      method: 'POST',
    })
  }

  async getSMSStats(): Promise<SMSStats> {
    return this.request<SMSStats>('/messaging/sms/stats/')
  }

  async getSMSBalance(): Promise<SMSBalance> {
    return this.request<SMSBalance>('/messaging/sms/balance/')
  }

  // ------------------------------------------
  // SMS TEMPLATES - /messaging/templates/
  // ------------------------------------------

  async getSMSTemplates(params?: Record<string, string>): Promise<PaginatedResponse<SMSTemplate>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<SMSTemplate>>(`/messaging/templates/${queryString}`)
  }

  async getSMSTemplate(id: number): Promise<SMSTemplate> {
    return this.request<SMSTemplate>(`/messaging/templates/${id}/`)
  }

  async createSMSTemplate(data: Partial<SMSTemplate>): Promise<SMSTemplate> {
    return this.request<SMSTemplate>('/messaging/templates/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateSMSTemplate(id: number, data: Partial<SMSTemplate>): Promise<SMSTemplate> {
    return this.request<SMSTemplate>(`/messaging/templates/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteSMSTemplate(id: number): Promise<void> {
    await this.request(`/messaging/templates/${id}/`, { method: 'DELETE' })
  }

  // ── Automation event templates (one editable message per event) ──
  async getSMSEventTemplates(): Promise<SMSEventTemplate[]> {
    return this.request<SMSEventTemplate[]>('/messaging/templates/events/')
  }

  async saveSMSEventTemplate(eventType: string, content: string): Promise<SMSEventTemplate> {
    return this.request<SMSEventTemplate>(`/messaging/templates/events/${eventType}/`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    })
  }

  // ── Personalised compose send ──
  async composeSMS(data: {
    message: string
    recipients: { phone: string; name?: string; type?: string; id?: string }[]
  }): Promise<{
    queued: boolean
    count?: number
    sent?: number
    failed?: number
    results?: { phone: string; success: boolean; error: string }[]
  }> {
    return this.request('/messaging/sms/compose/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // SMS CAMPAIGNS - /messaging/campaigns/
  // ------------------------------------------

  async getSMSCampaigns(params?: Record<string, string>): Promise<PaginatedResponse<SMSCampaign>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<SMSCampaign>>(`/messaging/campaigns/${queryString}`)
  }

  async getSMSCampaign(id: number): Promise<SMSCampaign> {
    return this.request<SMSCampaign>(`/messaging/campaigns/${id}/`)
  }

  async createSMSCampaign(data: Partial<SMSCampaign>): Promise<SMSCampaign> {
    return this.request<SMSCampaign>('/messaging/campaigns/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateSMSCampaign(id: number, data: Partial<SMSCampaign>): Promise<SMSCampaign> {
    return this.request<SMSCampaign>(`/messaging/campaigns/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteSMSCampaign(id: number): Promise<void> {
    await this.request(`/messaging/campaigns/${id}/`, { method: 'DELETE' })
  }

  async startSMSCampaign(id: number): Promise<SMSCampaign> {
    return this.request<SMSCampaign>(`/messaging/campaigns/${id}/start/`, {
      method: 'POST',
    })
  }

  async cancelSMSCampaign(id: number): Promise<SMSCampaign> {
    return this.request<SMSCampaign>(`/messaging/campaigns/${id}/cancel/`, {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // SMS GATEWAY CONFIG - /messaging/gateway/
  // ------------------------------------------

  async getSMSGatewayConfigs(): Promise<SMSGatewayConfig[]> {
    const resp = await this.request<{ results?: SMSGatewayConfig[] } | SMSGatewayConfig[]>('/messaging/gateway/')
    return Array.isArray(resp) ? resp : (resp.results ?? [])
  }

  async createSMSGatewayConfig(data: SMSGatewayConfigWrite): Promise<SMSGatewayConfig> {
    return this.request<SMSGatewayConfig>('/messaging/gateway/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateSMSGatewayConfig(id: number, data: Partial<SMSGatewayConfigWrite>): Promise<SMSGatewayConfig> {
    return this.request<SMSGatewayConfig>(`/messaging/gateway/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteSMSGatewayConfig(id: number): Promise<void> {
    await this.request(`/messaging/gateway/${id}/`, { method: 'DELETE' })
  }

  async activateSMSGateway(id: number): Promise<SMSGatewayConfig> {
    return this.request<SMSGatewayConfig>(`/messaging/gateway/${id}/activate/`, {
      method: 'POST',
    })
  }

  async testSMSGateway(id: number): Promise<{ success: boolean; balance?: number | string | Record<string, unknown>; error?: string }> {
    return this.request(`/messaging/gateway/${id}/test/`, { method: 'POST' })
  }

  async getSMSProviderFields(): Promise<Record<string, Record<string, string>>> {
    return this.request('/messaging/gateway/providers/')
  }

  // ── SMS Notification Settings ──────────────────────────────────
  async getSMSNotificationSettings(): Promise<SMSNotificationSettings> {
    return this.request<SMSNotificationSettings>('/messaging/notification-settings/')
  }

  async updateSMSNotificationSettings(data: Partial<SMSNotificationSettings>): Promise<SMSNotificationSettings> {
    return this.request<SMSNotificationSettings>('/messaging/notification-settings/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // ── SMS Wallet ─────────────────────────────────────────────────
  async getSMSWallet(): Promise<SMSWallet> {
    return this.request<SMSWallet>('/messaging/wallet/')
  }

  async initiateSMSTopup(units: number, phoneNumber: string): Promise<{
    topup_id: number
    units: number
    amount: string
    checkout_request_id: string
    message: string
  }> {
    return this.request('/messaging/topup/initiate/', {
      method: 'POST',
      body: JSON.stringify({ units, phone_number: phoneNumber }),
    })
  }

  // ------------------------------------------
  // LOYALTY PROGRAM - /loyalty/
  // ------------------------------------------

  async getLoyaltyStats(): Promise<LoyaltyStats> {
    return this.request<LoyaltyStats>('/loyalty/stats/')
  }

  async getLoyaltySettings(): Promise<LoyaltySettings> {
    return this.request<LoyaltySettings>('/loyalty/settings/')
  }

  async updateLoyaltySettings(data: Partial<LoyaltySettings>): Promise<LoyaltySettings> {
    return this.request<LoyaltySettings>('/loyalty/settings/', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async getLoyaltyTiers(): Promise<LoyaltyTier[]> {
    const resp = await this.request<{ results?: LoyaltyTier[] } | LoyaltyTier[]>('/loyalty/tiers/')
    return Array.isArray(resp) ? resp : (resp.results ?? [])
  }

  async createLoyaltyTier(data: Partial<LoyaltyTier>): Promise<LoyaltyTier> {
    return this.request<LoyaltyTier>('/loyalty/tiers/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateLoyaltyTier(id: number, data: Partial<LoyaltyTier>): Promise<LoyaltyTier> {
    return this.request<LoyaltyTier>(`/loyalty/tiers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteLoyaltyTier(id: number): Promise<void> {
    await this.request(`/loyalty/tiers/${id}/`, { method: 'DELETE' })
  }

  async getLoyaltyMembers(params?: Record<string, string>): Promise<PaginatedResponse<LoyaltyMember>> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<LoyaltyMember>>(`/loyalty/members/${qs}`)
  }

  async getLoyaltyMember(id: number): Promise<LoyaltyMember> {
    return this.request<LoyaltyMember>(`/loyalty/members/${id}/`)
  }

  async searchLoyaltyMembers(category: 'pppoe' | 'hotspot', q: string): Promise<LoyaltySearchResult[]> {
    const res = await this.request<{ results: LoyaltySearchResult[] }>(
      `/loyalty/members/search/?category=${category}&q=${encodeURIComponent(q)}`
    )
    return res.results || []
  }

  async awardPoints(data: {
    member_id?: number
    category?: 'pppoe' | 'hotspot'
    target_id?: number
    points: number
    reason?: string
    send_sms?: boolean
  }): Promise<PointsTransaction> {
    return this.request<PointsTransaction>('/loyalty/members/award/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async bulkAwardPoints(memberIds: number[], points: number, reason?: string): Promise<{ awarded: number; points_each: number }> {
    return this.request('/loyalty/members/bulk-award/', {
      method: 'POST',
      body: JSON.stringify({ member_ids: memberIds, points, reason }),
    })
  }

  async getLoyaltyRewards(): Promise<LoyaltyReward[]> {
    const resp = await this.request<{ results?: LoyaltyReward[] } | LoyaltyReward[]>('/loyalty/rewards/')
    return Array.isArray(resp) ? resp : (resp.results ?? [])
  }

  async createLoyaltyReward(data: Partial<LoyaltyReward>): Promise<LoyaltyReward> {
    return this.request<LoyaltyReward>('/loyalty/rewards/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateLoyaltyReward(id: number, data: Partial<LoyaltyReward>): Promise<LoyaltyReward> {
    return this.request<LoyaltyReward>(`/loyalty/rewards/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteLoyaltyReward(id: number): Promise<void> {
    await this.request(`/loyalty/rewards/${id}/`, { method: 'DELETE' })
  }

  async redeemReward(memberId: number, rewardId: number): Promise<{ transaction: PointsTransaction; voucher_code: string | null }> {
    return this.request('/loyalty/rewards/redeem/', {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId, reward_id: rewardId }),
    })
  }

  async awardVoucher(data: {
    member_id?: number
    target_id?: number
    plan_id: string
    send_sms?: boolean
  }): Promise<{ voucher_code: string; plan_name: string; member: string; sms_sent: boolean }> {
    return this.request('/loyalty/rewards/award-voucher/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getLoyaltyTransactions(params?: Record<string, string>): Promise<PaginatedResponse<PointsTransaction>> {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<PointsTransaction>>(`/loyalty/transactions/${qs}`)
  }

  async getLoyaltyRules(): Promise<PointsRule[]> {
    const resp = await this.request<{ results?: PointsRule[] } | PointsRule[]>('/loyalty/rules/')
    return Array.isArray(resp) ? resp : (resp.results ?? [])
  }

  async createLoyaltyRule(data: Partial<PointsRule>): Promise<PointsRule> {
    return this.request<PointsRule>('/loyalty/rules/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateLoyaltyRule(id: number, data: Partial<PointsRule>): Promise<PointsRule> {
    return this.request<PointsRule>(`/loyalty/rules/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteLoyaltyRule(id: number): Promise<void> {
    await this.request(`/loyalty/rules/${id}/`, { method: 'DELETE' })
  }

  async getLoyaltyLeaderboard(sort?: string, limit?: number): Promise<LoyaltyMember[]> {
    const params = new URLSearchParams()
    if (sort) params.set('sort', sort)
    if (limit) params.set('limit', String(limit))
    const qs = params.toString() ? '?' + params.toString() : ''
    return this.request<LoyaltyMember[]>(`/loyalty/leaderboard/${qs}`)
  }

  // ------------------------------------------
  // PLATFORM CHANGELOGS - /core/changelogs/
  // ------------------------------------------

  /**
   * Get platform changelogs for display to ISPs
   * This is a read-only endpoint for regular admin users
   */
  async getPlatformChangelogs(): Promise<PlatformChangelog[]> {
    const response = await this.request<PlatformChangelog[]>('/core/changelogs/');
    return response;
  }

  // ------------------------------------------
  // COMMUNITY FEATURE REQUESTS - /core/feature-requests/
  // ------------------------------------------

  /**
   * Get all community feature requests with upvote status for current ISP
   */
  async getFeatureRequests(): Promise<FeatureRequest[]> {
    const response = await this.request<FeatureRequest[]>('/core/feature-requests/');
    return response;
  }

  /**
   * Submit a new feature request
   */
  async submitFeatureRequest(data: Partial<FeatureRequest>): Promise<FeatureRequest> {
    const response = await this.request<FeatureRequest>('/core/feature-requests/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response;
  }

  /**
   * Toggle upvote on a feature request (add or remove vote)
   */
  async toggleUpvote(id: number): Promise<{action: 'added' | 'removed', count: number}> {
    const response = await this.request<{action: 'added' | 'removed', count: number}>(
      `/core/feature-requests/${id}/toggle-upvote/`, 
      {
        method: 'POST',
      }
    );
    return response;
  }

  // ------------------------------------------
  // NETILY LIVE SUPPORT CHAT - /core/support-chat/
  // ------------------------------------------

  async getCurrentSupportChat(): Promise<TenantSupportChatCurrent> {
    return this.request<TenantSupportChatCurrent>('/core/support-chat/current/')
  }

  async startSupportChat(data: {
    message: string
    category?: string
    subject?: string
    priority?: 'normal' | 'high' | 'urgent'
  }): Promise<TenantSupportChatCurrent> {
    return this.request<TenantSupportChatCurrent>('/core/support-chat/current/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getSupportChatMessages(conversationId: string): Promise<TenantSupportChatCurrent> {
    return this.request<TenantSupportChatCurrent>(`/core/support-chat/conversations/${conversationId}/messages/`)
  }

  async sendSupportChatMessage(conversationId: string, message: string): Promise<{
    conversation: SupportChatConversation
    message: SupportChatMessage
  }> {
    return this.request(`/core/support-chat/conversations/${conversationId}/messages/`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  }

  // ------------------------------------------
  // NETILY SUBSCRIPTIONS - /subscriptions/
  // ------------------------------------------

  // Simple dedup cache: prevents 3+ components from hitting the API simultaneously
  private _subscriptionCache: { data: CompanySubscription | null; ts: number } | null = null
  private _subscriptionInflight: Promise<CompanySubscription | null> | null = null
  private _subscriptionGeneration = 0
  private static readonly SUB_CACHE_TTL = 30_000 // 30 seconds

  async getNetilyPlans(): Promise<NetilyPlan[]> {
    return this.request<NetilyPlan[]>('/subscriptions/plans/')
  }

  async getCurrentSubscription(): Promise<CompanySubscription | null> {
    // Return cached result if fresh (< 30s old)
    if (this._subscriptionCache && Date.now() - this._subscriptionCache.ts < AdminApiService.SUB_CACHE_TTL) {
      return this._subscriptionCache.data
    }
    // Deduplicate: if a request is already in-flight, piggy-back on it
    if (this._subscriptionInflight) {
      return this._subscriptionInflight
    }
    const generation = this._subscriptionGeneration
    this._subscriptionInflight = (async () => {
      try {
        const data = await this.request<CompanySubscription>('/subscriptions/current/', { cache: 'no-store' })
        if (generation === this._subscriptionGeneration) this._subscriptionCache = { data, ts: Date.now() }
        return data
      } catch {
        // Do not cache transient failures as "no subscription"; guards should
        // treat an unknown network state differently from an actual expired plan.
        if (generation === this._subscriptionGeneration) this._subscriptionCache = null
        return null
      } finally {
        if (generation === this._subscriptionGeneration) this._subscriptionInflight = null
      }
    })()
    return this._subscriptionInflight
  }

  async getUsageStats(): Promise<UsageStats | null> {
    try {
      return await this.request<UsageStats>('/subscriptions/usage/', { cache: 'no-store' })
    } catch {
      return null
    }
  }

  async getBillingCycleBreakdowns(limit = 12): Promise<{ count: number; results: import('./types').BillingCycleBreakdown[] }> {
    return this.request(`/subscriptions/billing-cycles/breakdowns/?limit=${limit}`)
  }

  async initiateSubscriptionPayment(data: {
    plan_id: string  // 'starter' | 'professional' | 'enterprise'
    payment_method: 'mpesa_stk' | 'mpesa_paybill' | 'bank_transfer' | 'card'
    phone_number?: string
    billing_period: 'monthly' | 'yearly'
    amount?: number  // Override amount (e.g. invoice total)
    defer_billing_to_trial_end?: boolean  // If true, billing starts after trial ends
  }): Promise<{ 
    payment_id: string
    checkout_request_id?: string
    merchant_request_id?: string
    authorization_url?: string
    message: string 
  }> {
    return this.request('/subscriptions/pay/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async checkSubscriptionPaymentStatus(paymentId: string): Promise<{
    payment_id: string
    status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
    message: string
    mpesa_receipt: string | null
    completed_at: string | null
    billing_cycle_id?: string | null
    billing_cycle_start?: string | null
    billing_cycle_end?: string | null
    billing_cycle_status?: string | null
    invoice_reference?: string | null
    invoice_number?: string | null
    subscription_activated?: boolean
    payment_received?: boolean
    unlock_ready?: boolean
    subscription_status?: string
    current_period_start?: string | null
    current_period_end?: string | null
    invoice_status?: string | null
    invoice_balance_remaining?: string | null
  }> {
    return this.request(`/subscriptions/payments/${paymentId}/status/`, {
      cache: 'no-store', signal: AbortSignal.timeout(12_000),
    })
  }

  async getLatestPendingSubscriptionPayment(): Promise<{
    payment: {
      id: string
      status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
      amount: string
      payment_method?: string
      phone_number?: string | null
      created_at?: string | null
    } | null
  }> {
    return this.request('/subscriptions/payments/latest-pending/', {
      cache: 'no-store', signal: AbortSignal.timeout(12_000),
    })
  }

  /** Invalidate cached subscription so the next fetch hits the server */
  invalidateSubscriptionCache() {
    this._subscriptionGeneration += 1
    this._subscriptionCache = null
    this._subscriptionInflight = null
  }

  // ------------------------------------------
  // ISP PAYOUT CONFIG - /subscriptions/payout-config/
  // ------------------------------------------

  async getPayoutConfig(): Promise<ISPPayoutConfig | null> {
    try {
      return await this.request<ISPPayoutConfig>('/subscriptions/payout-config/')
    } catch {
      return null
    }
  }

  async updatePayoutConfig(data: Partial<ISPPayoutConfig>): Promise<ISPPayoutConfig> {
    return this.request<ISPPayoutConfig>('/subscriptions/payout-config/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async verifyPayoutConfig(): Promise<{ verified: boolean; message: string }> {
    return this.request('/subscriptions/payout-config/verify/', {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // ISP SETTLEMENTS - /subscriptions/settlements/
  // ------------------------------------------

  async getSettlements(params?: Record<string, string>): Promise<PaginatedResponse<ISPSettlement>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<ISPSettlement>>(`/subscriptions/settlements/${queryString}`)
  }

  async getSettlementSummary(): Promise<SettlementSummary> {
    return this.request<SettlementSummary>('/subscriptions/settlements/summary/')
  }

  async requestManualPayout(): Promise<{ message: string; settlement_id?: number }> {
    return this.request('/subscriptions/settlements/request-payout/', {
      method: 'POST',
    })
  }

  // ------------------------------------------
  // VPN MANAGEMENT - /vpn/
  // ------------------------------------------

  async getVPNDashboard(): Promise<VPNDashboardStats> {
    return this.request<VPNDashboardStats>('/vpn/dashboard/')
  }

  async getVPNServers(): Promise<VPNServer[]> {
    try {
      const response = await this.request<PaginatedResponse<VPNServer>>('/vpn/servers/')
      return response.results || []
    } catch {
      return []
    }
  }

  async getVPNServer(id?: number): Promise<VPNServer | null> {
    try {
      if (id) {
        return await this.request<VPNServer>(`/vpn/servers/${id}/`)
      }
      // Get first server if no ID provided
      const servers = await this.getVPNServers()
      return servers.length > 0 ? servers[0] : null
    } catch {
      return null
    }
  }

  async updateVPNServer(id: number, data: Partial<VPNServer>): Promise<VPNServer> {
    return this.request<VPNServer>(`/vpn/servers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async startVPNServer(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/vpn/servers/${id}/start/`, {
      method: 'POST',
    })
  }

  async stopVPNServer(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/vpn/servers/${id}/stop/`, {
      method: 'POST',
    })
  }

  async getVPNCertificates(params?: Record<string, string>): Promise<PaginatedResponse<VPNCertificate>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<VPNCertificate>>(`/vpn/certificates/${queryString}`)
  }

  async getVPNCertificate(id: number): Promise<VPNCertificate> {
    return this.request<VPNCertificate>(`/vpn/certificates/${id}/`)
  }

  async createVPNCertificate(data: CreateVPNCertificateRequest): Promise<VPNCertificateWithConfig> {
    return this.request<VPNCertificateWithConfig>('/vpn/certificates/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async revokeVPNCertificate(id: number, reason?: string): Promise<VPNCertificate> {
    return this.request<VPNCertificate>(`/vpn/certificates/${id}/revoke/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  }

  async downloadVPNConfig(id: number): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/vpn/certificates/${id}/download/`, {
      headers: this.getAuthHeaders(),
    })
    if (!response.ok) throw new Error('Failed to download config')
    return response.blob()
  }

  async regenerateVPNCertificate(id: number): Promise<VPNCertificateWithConfig> {
    return this.request<VPNCertificateWithConfig>(`/vpn/certificates/${id}/regenerate/`, {
      method: 'POST',
    })
  }

  async getVPNConnections(): Promise<VPNConnection[]> {
    // Backend returns { count, connections } for active connections
    const response = await this.request<{ count: number; connections: VPNConnection[] }>('/vpn/connections/active/')
    return response.connections || []
  }

  async disconnectVPNUser(commonName: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/vpn/connections/disconnect/', {
      method: 'POST',
      body: JSON.stringify({ common_name: commonName }),
    })
  }

  // ------------------------------------------
  // RADIUS MANAGEMENT - /radius/
  // ------------------------------------------

  async getRADIUSDashboard(): Promise<RADIUSDashboardStats> {
    return this.request<RADIUSDashboardStats>('/radius/dashboard/')
  }

  async getRADIUSUsers(params?: Record<string, string>): Promise<PaginatedResponse<RADIUSUser>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<RADIUSUser>>(`/radius/users/${queryString}`)
  }

  async getRADIUSUser(username: string): Promise<RADIUSUser> {
    return this.request<RADIUSUser>(`/radius/users/${username}/`)
  }

  async createRADIUSUser(data: CreateRADIUSUserRequest): Promise<RADIUSUser> {
    return this.request<RADIUSUser>('/radius/users/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRADIUSUser(username: string, data: UpdateRADIUSUserRequest): Promise<RADIUSUser> {
    return this.request<RADIUSUser>(`/radius/users/${username}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteRADIUSUser(username: string): Promise<void> {
    await this.request(`/radius/users/${username}/`, { method: 'DELETE' })
  }

  async enableRADIUSUser(username: string): Promise<RADIUSUser> {
    return this.request<RADIUSUser>(`/radius/users/${username}/enable/`, {
      method: 'POST',
    })
  }

  async disableRADIUSUser(username: string): Promise<RADIUSUser> {
    return this.request<RADIUSUser>(`/radius/users/${username}/disable/`, {
      method: 'POST',
    })
  }

  async disconnectRADIUSUser(username: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/radius/users/${username}/disconnect/`, {
      method: 'POST',
    })
  }

  async getRADIUSProfiles(params?: Record<string, string>): Promise<PaginatedResponse<RADIUSProfile>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<RADIUSProfile>>(`/radius/profiles/${queryString}`)
  }

  async getRADIUSProfile(id: number): Promise<RADIUSProfile> {
    return this.request<RADIUSProfile>(`/radius/profiles/${id}/`)
  }

  async createRADIUSProfile(data: CreateRADIUSProfileRequest): Promise<RADIUSProfile> {
    return this.request<RADIUSProfile>('/radius/profiles/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRADIUSProfile(id: number, data: Partial<CreateRADIUSProfileRequest>): Promise<RADIUSProfile> {
    return this.request<RADIUSProfile>(`/radius/profiles/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteRADIUSProfile(id: number): Promise<void> {
    await this.request(`/radius/profiles/${id}/`, { method: 'DELETE' })
  }

  async getRADIUSNASList(params?: Record<string, string>): Promise<PaginatedResponse<RADIUSNAS>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<RADIUSNAS>>(`/radius/nas/${queryString}`)
  }

  async getRADIUSNAS(id: number): Promise<RADIUSNAS> {
    return this.request<RADIUSNAS>(`/radius/nas/${id}/`)
  }

  async createRADIUSNAS(data: CreateRADIUSNASRequest): Promise<RADIUSNAS> {
    return this.request<RADIUSNAS>('/radius/nas/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRADIUSNAS(id: number, data: Partial<CreateRADIUSNASRequest>): Promise<RADIUSNAS> {
    return this.request<RADIUSNAS>(`/radius/nas/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteRADIUSNAS(id: number): Promise<void> {
    await this.request(`/radius/nas/${id}/`, { method: 'DELETE' })
  }

  async getRADIUSSessions(params?: Record<string, string>): Promise<PaginatedResponse<RADIUSAccountingSession>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<RADIUSAccountingSession>>(`/radius/accounting/${queryString}`)
  }

  async getRADIUSActiveSessions(): Promise<RADIUSAccountingSession[]> {
    try {
      const response = await this.request<{ count: number; sessions: RADIUSAccountingSession[] }>('/radius/sessions/active/')
      return response.sessions || []
    } catch {
      return []
    }
  }

  // Online user sessions — pre-formatted for display tables
  async getOnlineSessions(page = 1, pageSize = 50): Promise<{ count: number; sessions: OnlineSession[]; total: number }> {
    return this.request<{ count: number; sessions: OnlineSession[]; total: number }>(
      `/radius/sessions/active/?page=${page}&page_size=${pageSize}`
    )
  }

  // ============================================================
  // NEW: Fast online username map endpoint (no serializer overhead)
  // ============================================================
  
  /**
   * Get a fast map of online usernames → session details (usage, IP, MAC, router IP)
   * This uses a raw values() query on the backend with no serializer overhead.
   * Returns a map where keys are usernames and values contain usage, ip, mac, router_ip.
   */
  async getOnlineUsernameMap(): Promise<Record<string, { usage: string; ip: string; mac: string; router_ip: string }>> {
    try {
      const data = await this.request<{ online: Record<string, { usage: string; ip: string; mac: string; router_ip: string }>; count: number }>(
        '/radius/sessions/online-usernames/'
      )
      return data.online || {}
    } catch {
      return {}
    }
  }

  /** Subscription-period usage for a set of RADIUS usernames (PPPoE or hotspot). */
  async getRadiusUsage(usernames: string[]): Promise<Record<string, { bytes: number; usage: string }>> {
    if (!usernames.length) return {}
    const qs = new URLSearchParams()
    usernames.forEach((u) => qs.append('usernames', u))
    const data = await this.request<{ usage: Record<string, { bytes: number; usage: string }> }>(
      `/radius/usage/?${qs.toString()}`
    )
    return data.usage || {}
  }

  /** Usage analytics (KPIs, time series, plan split) for the Usage page. */
  async getRadiusUsageAnalytics<T = any>(range: '24h' | '7d' | '30d'): Promise<T> {
    return this.request<T>(`/radius/usage/analytics/?range=${range}`)
  }

  /** Paginated, searchable top consumers for the Usage page. */
  async getRadiusUsageConsumers<T = any>(params: {
    range: '24h' | '7d' | '30d'
    page: number
    page_size: number
    q?: string
  }): Promise<T> {
    const qs = new URLSearchParams({
      range: params.range,
      page: String(params.page),
      page_size: String(params.page_size),
    })
    if (params.q) qs.set('q', params.q)
    return this.request<T>(`/radius/usage/consumers/?${qs.toString()}`)
  }

    // ── Compensation (bulk add time) ──────────────────────────────
  async getCompensationPreview(params: { type: string; router_id?: number | string; search?: string }): Promise<{
    counts: { pppoe: number; hotspot: number; total: number }
    sample: Array<{ key: string; kind: 'pppoe' | 'hotspot'; name: string; username: string; phone: string; router: string; expires_at: string | null }>
    sample_limit: number
  }> {
    const qs = new URLSearchParams({ type: params.type })
    if (params.router_id) qs.set('router_id', String(params.router_id))
    if (params.search) qs.set('search', params.search)
    return this.request(`/radius/compensation/preview/?${qs.toString()}`, { cache: 'no-store' })
  }

  async startCompensation(payload: {
    type: string
    router_id?: number | null
    search?: string
    exclude?: string[]
    duration_amount: number
    duration_unit: 'MINUTES' | 'HOURS' | 'DAYS'
    send_sms: boolean
    message?: string
  }): Promise<{ job_id: string }> {
    return this.request('/radius/compensation/execute/', { method: 'POST', body: JSON.stringify(payload) })
  }

  async getCompensationJob(jobId: string): Promise<{
    job_id: string
    state: 'queued' | 'running' | 'done' | 'failed'
    total: number; processed: number; compensated: number; skipped: number; failed: number
    sms_recipients: number; sms_queued: number; error?: string | null
  }> {
    return this.request(`/radius/compensation/jobs/${jobId}/`, { cache: 'no-store' })
  }

  // ------------------------------------------
  // RADIUS CUSTOMER CREDENTIALS - /radius/credentials/
  // NEW: Auto-sync customer RADIUS credentials
  // ------------------------------------------

  async getRADIUSCredentials(params?: Record<string, string>): Promise<PaginatedResponse<CustomerRADIUSCredentials>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<CustomerRADIUSCredentials>>(`/radius/credentials/${queryString}`)
  }

  async getRADIUSCredential(id: string): Promise<CustomerRADIUSCredentials> {
    return this.request<CustomerRADIUSCredentials>(`/radius/credentials/${id}/`)
  }

  async createRADIUSCredential(data: {
    customer: string
    username: string
    password: string
    bandwidth_profile?: string
    connection_type?: 'PPPOE' | 'HOTSPOT' | 'BOTH'
    static_ip?: string
    simultaneous_use?: number
  }): Promise<CustomerRADIUSCredentials> {
    return this.request<CustomerRADIUSCredentials>('/radius/credentials/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRADIUSCredential(id: string, data: Partial<CustomerRADIUSCredentials>): Promise<CustomerRADIUSCredentials> {
    return this.request<CustomerRADIUSCredentials>(`/radius/credentials/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteRADIUSCredential(id: string): Promise<void> {
    await this.request(`/radius/credentials/${id}/`, { method: 'DELETE' })
  }

    // NEW: Fast count of expired RADIUS credentials
  async getExpiredRADIUSCount(): Promise<number> {
    try {
      const data = await this.request<{ count: number }>('/radius/credentials/expired_count/')
      return data.count
    } catch {
      return 0
    }
  }

  async syncRADIUSCredential(id: string): Promise<{ status: string; message: string; synced_at: string }> {
    return this.request(`/radius/credentials/${id}/sync/`, { method: 'POST' })
  }

  async enableRADIUSCredential(id: string): Promise<{ status: string; message: string }> {
    return this.request(`/radius/credentials/${id}/enable/`, { method: 'POST' })
  }

  async disableRADIUSCredential(id: string, reason?: string): Promise<{ status: string; message: string }> {
    return this.request(`/radius/credentials/${id}/disable/`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Manually disabled' }),
    })
  }

  /**
   * Renew RADIUS credential subscription - extends expiration based on plan
   */
  async renewRADIUSCredential(id: string): Promise<{ 
    status: string
    message: string
    new_expiration: string | null
    username: string 
  }> {
    return this.request(`/radius/credentials/${id}/renew/`, { method: 'POST' })
  }

    /**
   * Kick a customer off their router right now (no RADIUS disable, no
   * expiration change). Router auto-reconnects them — acts as a "refresh".
   */
  async refreshInternet(credentialId: string): Promise<{
    status: 'success' | 'not_connected' | 'error'
    message: string
    details?: { hotspot?: boolean; pppoe?: boolean }
  }> {
    return this.request(`/radius/credentials/${credentialId}/refresh_internet/`, {
      method: 'POST',
    })
  }

  /** Real-time bandwidth for a PPPoE customer (polled by the user detail page). */
  async getLiveTraffic(credentialId: string): Promise<{
    online: boolean
    supported: boolean
    download_mbps: number
    upload_mbps: number
    error?: string
  }> {
    return this.request(`/radius/credentials/${credentialId}/live_traffic/`, { cache: 'no-store' })
  }

  /**
   * Update RADIUS credentials for a customer by customer ID
   * This is a convenience method that first fetches the credential ID
   */
  async updateRADIUSCredentials(customerId: number, data: { password?: string; username?: string }): Promise<CustomerRADIUSCredentials> {
    // First, find the credential for this customer
    const credentials = await this.getRADIUSCredentials({ customer: String(customerId) })
    if (credentials.results.length === 0) {
      throw new Error('No RADIUS credentials found for this customer')
    }
    const credentialId = credentials.results[0].id
    return this.updateRADIUSCredential(String(credentialId), data)
  }

  /**
   * Regenerate RADIUS username based on phone number
   */
  async regenerateRADIUSUsername(customerId: number): Promise<{ old_username: string; new_username: string; message: string }> {
    // First, find the credential for this customer
    const credentials = await this.getRADIUSCredentials({ customer: String(customerId) })
    if (credentials.results.length === 0) {
      throw new Error('No RADIUS credentials found for this customer')
    }
    const credentialId = credentials.results[0].id
    return this.request(`/radius/credentials/${credentialId}/regenerate_username/`, { method: 'POST' })
  }

  // ------------------------------------------
  // RADIUS TENANT CONFIGURATION - /radius/tenant-config/
  // NEW: Multi-tenant RADIUS management
  // ------------------------------------------

  async getRADIUSTenantConfigs(params?: Record<string, string>): Promise<PaginatedResponse<RADIUSTenantConfig>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<RADIUSTenantConfig>>(`/radius/tenant-config/${queryString}`)
  }

  async getRADIUSTenantConfig(id: number): Promise<RADIUSTenantConfig> {
    return this.request<RADIUSTenantConfig>(`/radius/tenant-config/${id}/`)
  }

  async createRADIUSTenantConfig(data: {
    schema_name: string
    tenant_name: string
    deployment_mode?: 'SHARED' | 'ISOLATED'
    radius_port_auth?: number
    radius_port_acct?: number
  }): Promise<RADIUSTenantConfig> {
    return this.request<RADIUSTenantConfig>('/radius/tenant-config/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateRADIUSTenantConfig(id: number, data: Partial<RADIUSTenantConfig>): Promise<RADIUSTenantConfig> {
    return this.request<RADIUSTenantConfig>(`/radius/tenant-config/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteRADIUSTenantConfig(id: number): Promise<void> {
    await this.request(`/radius/tenant-config/${id}/`, { method: 'DELETE' })
  }

  async configureRADIUSTenant(id: number): Promise<{ status: string; message: string; result: any }> {
    return this.request(`/radius/tenant-config/${id}/configure/`, { method: 'POST' })
  }

  async regenerateRADIUSTenantConfig(id: number, radius_secret?: string): Promise<{ status: string; message: string; result: any }> {
    return this.request(`/radius/tenant-config/${id}/regenerate/`, {
      method: 'POST',
      body: JSON.stringify({ radius_secret }),
    })
  }

  // ------------------------------------------
  // RADIUS SYNC - /radius/sync/
  // ------------------------------------------

  async syncRADIUS(syncType: 'customers' | 'routers' | 'profiles' | 'all'): Promise<{ status: string; result?: any; results?: any }> {
    return this.request(`/radius/sync/${syncType}/`, { method: 'POST' })
  }

  // ------------------------------------------
  // HOTSPOT MANAGEMENT - /hotspot/
  // ------------------------------------------

  async getHotspotPlans(routerId: number): Promise<HotspotPlan[]> {
    return this.request<HotspotPlan[]>(`/hotspot/admin/routers/${routerId}/plans/`)
  }

  async createHotspotPlan(routerId: number, data: Partial<HotspotPlan>): Promise<HotspotPlan> {
    return this.request<HotspotPlan>(`/hotspot/admin/routers/${routerId}/plans/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateHotspotPlan(routerId: number, planId: string, data: Partial<HotspotPlan>): Promise<HotspotPlan> {
    return this.request<HotspotPlan>(`/hotspot/admin/routers/${routerId}/plans/${planId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteHotspotPlan(routerId: number, planId: string): Promise<void> {
    await this.request(`/hotspot/admin/routers/${routerId}/plans/${planId}/`, { method: 'DELETE' })
  }

  async getHotspotSessions(routerId: number, params?: Record<string, string>): Promise<PaginatedResponse<HotspotSession>> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<PaginatedResponse<HotspotSession>>(`/hotspot/admin/routers/${routerId}/sessions/${queryString}`)
  }

  async getHotspotBranding(routerId: number): Promise<HotspotBranding | null> {
    try {
      return await this.request<HotspotBranding>(`/hotspot/admin/routers/${routerId}/branding/`)
    } catch {
      return null
    }
  }

  async updateHotspotBranding(routerId: number, data: Partial<HotspotBranding>): Promise<HotspotBranding> {
    return this.request<HotspotBranding>(`/hotspot/admin/routers/${routerId}/branding/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  /**
   * Update hotspot branding with logo file (multipart form data)
   */
  async updateHotspotBrandingWithLogo(routerId: number, formData: FormData): Promise<HotspotBranding> {
    const token = this.getAdminToken()
    const response = await fetch(`${this.baseUrl}/hotspot/admin/routers/${routerId}/branding/`, {
      method: 'PATCH',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: formData,
    })
    return this.handleResponse<HotspotBranding>(response)
  }

  // ------------------------------------------
  // HOTSPOT VOUCHERS - /hotspot/admin/vouchers/
  // ------------------------------------------

  /**
   * Generate new hotspot vouchers
   * @param payload - Voucher generation payload containing plan_id, quantity, optional valid_days and prefix
   */
  async generateHotspotVouchers(payload: VoucherGeneratePayload): Promise<VoucherGenerateResponse> {
    return this.request<VoucherGenerateResponse>('/hotspot/admin/vouchers/generate/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  /**
   * List hotspot vouchers with optional filters
   * @param params - Optional filters: status ('ACTIVE', 'USED', 'EXPIRED', 'CANCELLED', 'RESERVED') and plan_id
   */
  async listHotspotVouchers(params: { status?: string; plan_id?: string }): Promise<VoucherListResponse> {
    // Filter out undefined/empty values
    const queryParams: Record<string, string> = {}
    if (params.status && params.status !== 'all') queryParams.status = params.status
    if (params.plan_id) queryParams.plan_id = params.plan_id
    
    const queryString = new URLSearchParams(queryParams).toString()
    return this.request<VoucherListResponse>(`/hotspot/admin/vouchers/?${queryString}`)
  }

  // ------------------------------------------
  // HOTSPOT PLANS (Global)
  // ------------------------------------------

  /**
   * Get all hotspot plans across all routers (for admin management)
   * @returns List of hotspot plans
   */
  async getAllHotspotPlans(): Promise<{ results: any[] }> {
    return this.request<{ results: any[] }>('/hotspot/admin/plans/')
  }

  // ------------------------------------------
  // HOTSPOT CLIENTS - /hotspot/admin/clients/
  // ------------------------------------------

  /**
   * Get list of transient hotspot clients with their lifetime stats and current session
   * @param params - Optional filters (search, ordering, etc.)
   */
  async getHotspotClients(params?: Record<string, string>): Promise<any> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request(`/hotspot/admin/clients/${queryString}`)
  }

  async getHotspotClient(id: number): Promise<any> {
    return this.request(`/hotspot/admin/clients/${id}/`)
  }
  
    /**
   * Delete a hotspot client and revoke their RADIUS credentials
   * @param clientId - The HotspotClient ID
   */
  async deleteHotspotClient(clientId: number): Promise<void> {
    await this.request(`/hotspot/admin/clients/${clientId}/`, { method: 'DELETE' })
  }
  
  // ============================================================
  // NEW HOTSPOT CLIENT DETAIL METHODS (ADDED)
  // ============================================================

  /**
   * Get RADIUS session history for a specific hotspot client
   * @param clientId - The HotspotClient ID
   * @param params - Pagination parameters (page, page_size)
   * @returns Hotspot client details with paginated RADIUS sessions
   */
  async getHotspotClientSessions(
    clientId: number,
    params?: { page?: number; page_size?: number }
  ): Promise<HotspotClientDetailResponse> {
    const qs = params ? '?' + new URLSearchParams(
      Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))
    ).toString() : ''
    return this.request<HotspotClientDetailResponse>(`/hotspot/admin/clients/${clientId}/sessions/${qs}`)
  }

  async getHotspotClientPayments(
    clientId: number,
    params?: { page?: number; page_size?: number; status?: string }
  ): Promise<{
    summary: { total_payments: number; completed_count: number; completed_total: number }
    results: Array<{
      id: number
      payment_number: string
      amount: number
      currency: string
      status: string
      mpesa_receipt: string
      payer_phone: string
      payment_method: string
      plan_name: string
      access_code: string
      failure_reason: string
      payment_date: string | null
    }>
    count: number
    page: number
    page_size: number
    total_pages: number
  }> {
    const qs = params
      ? '?' + new URLSearchParams(
          Object.fromEntries(
            Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])
          )
        ).toString()
      : ''
    return this.request(`/hotspot/admin/clients/${clientId}/payments/${qs}`)
  }

  async getActiveSubscriptions(): Promise<ActiveSubscriptionsResponse> {
    return this.request<ActiveSubscriptionsResponse>('/hotspot/admin/active-subscriptions/')
  }
  
  async getRouterIncome(routerId: number): Promise<{ total_income: number; hotspot_income: number; pppoe_income: number }> {
    return this.request<{ total_income: number; hotspot_income: number; pppoe_income: number }>(
      `/hotspot/admin/routers/${routerId}/income/`
    )
  }

  // ------------------------------------------
  // HOTSPOT CHAT (NEW)
  // Reuses /admin/tickets RBAC bucket on backend
  // ------------------------------------------

  async getHotspotChatThreads(params?: { status?: string; search?: string }) {
    const qs = params ? '?' + new URLSearchParams(params as any).toString() : ''
    return this.request<{ count: number; results: HotspotChatThread[] }>(`/hotspot/admin/chats/${qs}`)
  }

  async getHotspotChatThread(id: number) {
    return this.request<HotspotChatThread>(`/hotspot/admin/chats/${id}/`)
  }

  async replyHotspotChat(id: number, message: string) {
    return this.request<HotspotChatMessage>(`/hotspot/admin/chats/${id}/reply/`, {
      method: 'POST', body: JSON.stringify({ message }),
    })
  }

  async updateHotspotChatStatus(id: number, status: string) {
    return this.request<{ id: number; status: string }>(`/hotspot/admin/chats/${id}/status/`, {
      method: 'POST', body: JSON.stringify({ status }),
    })
  }

  /**
   * Poll for new messages in a hotspot chat thread after a given message ID.
   * Returns only messages with id > afterId plus the current thread status.
   */
  async pollHotspotChatThread(id: number, afterId: number): Promise<{ messages: HotspotChatMessage[]; status: string }> {
    return this.request(`/hotspot/admin/chats/${id}/poll/?after_id=${afterId}`)
  }

  async deleteHotspotChat(id: number): Promise<void> {
    await this.request(`/hotspot/admin/chats/${id}/`, { method: 'DELETE' })
  }

    // ------------------------------------------
  // HOTSPOT SESSION EXTENSION
  // ------------------------------------------
  
  async extendHotspotSession(sessionId: string, data: {
    duration_amount?: number;
    duration_unit?: 'MINUTES' | 'HOURS' | 'DAYS';
    expiry_date?: string;
    send_sms?: boolean;
  }): Promise<{
    status: string; session_id: string; new_expiry: string; message: string;
    reactivated?: boolean; sms?: 'queued' | 'no_phone' | 'disabled'
  }> {
    return this.request(`/hotspot/admin/sessions/${sessionId}/extend/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

    // ------------------------------------------
  // HOTSPOT PRUNE SETTINGS
  // ------------------------------------------
  
  async getHotspotPruneSettings(): Promise<HotspotPruneSettings> {
    return this.request<HotspotPruneSettings>('/billing/hotspot-prune-settings/')
  }

  async updateHotspotPruneSettings(data: Partial<Pick<HotspotPruneSettings, 'prune_window_days' | 'is_enabled'>>): Promise<HotspotPruneSettings> {
    return this.request<HotspotPruneSettings>('/billing/hotspot-prune-settings/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }
  
  // ------------------------------------------
  // FAIR USAGE POLICY (FUP) - /fup/
  // ------------------------------------------

  async getFupDashboardSummary(): Promise<any> {
    return this.request<any>('/fup/dashboard/summary/')
  }

  async getFupPolicies(params?: Record<string, string>): Promise<any> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<any>(`/fup/policies/${queryString}`)
  }

  async createFupPolicy(data: any): Promise<any> {
    return this.request<any>('/fup/policies/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ─── FIX: FUP Edit Policy — missing update method ───────────────
  async updateFupPolicy(id: string, data: Record<string, any>): Promise<any> {
    return this.request<any>(`/fup/policies/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async activateFupPolicy(id: string): Promise<any> {
    return this.request<any>(`/fup/policies/${id}/activate/`, { method: 'POST' })
  }

  async deactivateFupPolicy(id: string): Promise<any> {
    return this.request<any>(`/fup/policies/${id}/deactivate/`, { method: 'POST' })
  }

  async deleteFupPolicy(id: string): Promise<void> {
    return this.request<void>(`/fup/policies/${id}/`, { method: 'DELETE' })
  }

  async getFupViolations(params?: Record<string, string>): Promise<any> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<any>(`/fup/violations/${queryString}`)
  }

  async exportFupViolations(): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/fup/violations/export/`, {
      headers: this.getAuthHeaders(),
    })
    if (!response.ok) throw new Error('Failed to export violations')
    return response.blob()
  }

  async getFupThrottledUsers(params?: Record<string, string>): Promise<any> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<any>(`/fup/throttled/${queryString}`)
  }

  // ---> NEW METHOD FOR CURRENT USAGE TAB <---
  async getFupUsageWindows(params?: Record<string, string>): Promise<any> {
    const queryString = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<any>(`/fup/usage-windows/${queryString}`)
  }

  async getFupAnalyticsOverview(): Promise<any> {
    return this.request<any>('/fup/analytics/overview/')
  }

  async getFupAvailablePlans(policyId: string): Promise<any> {
    return this.request<any>(`/fup/policies/${policyId}/available_plans/`)
  }

  async linkFupPlans(policyId: string, data: { plan_ids: string[]; hotspot_plan_ids: string[] }): Promise<any> {
    return this.request<any>(`/fup/policies/${policyId}/link_plans/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async unlinkFupPlans(policyId: string, data: { plan_ids: string[]; hotspot_plan_ids: string[] }): Promise<any> {
    return this.request<any>(`/fup/policies/${policyId}/unlink_plans/`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // TUMA PAYMENT GATEWAY - /billing/tuma/
  // ------------------------------------------

  async getTumaBanks(): Promise<any[]> {
    return this.request<any[]>('/billing/tuma/banks/')
  }

  async getTumaMode(): Promise<any> {
    const url = `${this.baseUrl}/billing/tuma/mode/`
    const response = await fetch(url, { headers: this.getAuthHeaders() })
    if (response.status === 404) return null
    try {
      return await this.handleResponse<any>(response)
    } catch (error: any) {
      if (error.message === 'TOKEN_REFRESHED') {
        const retryResponse = await fetch(url, { headers: this.getAuthHeaders() })
        if (retryResponse.status === 404) return null
        return this.handleResponse<any>(retryResponse)
      }
      throw error
    }
  }

  async saveTumaMode(data: { collection_reference_id: string; collection_account_number: string }): Promise<any> {
    return this.request<any>('/billing/tuma/mode/', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // KOPOKOPO INTEGRATION
  // ------------------------------------------

  async getKopoKopoConfig(): Promise<any> {
    return this.request('/billing/kopokopo-config/')
  }

  async saveKopoKopoConfig(data: any): Promise<any> {
    return this.request('/billing/kopokopo-config/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // ------------------------------------------
  // LEADS - /leads/
  // ------------------------------------------

  async getLeads(params?: Record<string, string>): Promise<any> {
    const query = params ? '?' + new URLSearchParams(params).toString() : ''
    return this.request<any>(`/core/leads/${query}`)
  }

  async getLeadStats(): Promise<any> {
    return this.request<any>('/core/leads/stats/')
  }

  async createLead(data: any): Promise<any> {
    return this.request<any>('/core/leads/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateLead(id: string | number, data: any): Promise<any> {
    return this.request<any>(`/core/leads/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  async deleteLead(id: string | number): Promise<void> {
    return this.request<void>(`/core/leads/${id}/`, {
      method: 'DELETE',
    })
  }

  // ── PASSKEYS (WebAuthn) ──────────────────────────────────────────

  async getPasskeyRegisterOptions(): Promise<any> {
    return this.request('/core/auth/passkey/register/options/', { method: 'POST' })
  }

  async verifyPasskeyRegistration(payload: { credential: any; device_label?: string }): Promise<{ status: string; message: string }> {
    return this.request('/core/auth/passkey/register/verify/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async getPasskeyLoginOptions(email?: string): Promise<any> {
    const sessionKey = (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : `pk_${Date.now()}`
    const url = `${this.baseUrl}/core/auth/passkey/login/options/`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, session_key: sessionKey }),
    })
    return this.handleResponse<any>(res, { isAuthEndpoint: true })
  }

  async verifyPasskeyLogin(payload: { session_key: string; credential: any }): Promise<AdminLoginResponse> {
    const url = `${this.baseUrl}/core/auth/passkey/login/verify/`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await this.handleResponse<AdminLoginResponse>(res, { isAuthEndpoint: true })
    const user = (data as any)?.user
    if (!this.isAdminLikeUser(user)) {
      throw new Error('Access denied. Admin privileges required.')
    }
    return data
  }

    // ── Passkey Management (list, delete, register) ──

  async getMyPasskeys(): Promise<Array<{ id: number; device_label: string; created_at: string; last_used_at: string | null }>> {
    return this.request('/core/auth/passkey/list/')
  }

  async deletePasskey(id: number): Promise<void> {
    await this.request(`/core/auth/passkey/delete/${id}/`, { method: 'DELETE' })
  }

  async registerPasskey(deviceLabel?: string): Promise<{ status: string; message: string }> {
    const options = await this.getPasskeyRegisterOptions()
    const { startRegistration } = await import('@simplewebauthn/browser')
    const credential = await startRegistration(options)
    return this.verifyPasskeyRegistration({ 
      credential, 
      device_label: deviceLabel || navigator.userAgent.slice(0, 60) 
    })
  }

  // ------------------------------------------
  // SYSTEM NOTIFICATIONS - /notifications/
  // ------------------------------------------

  async getSystemNotifications(params?: Record<string, string>): Promise<PaginatedResponse<any>> {
    const query = new URLSearchParams({ notification_type: 'in_app', ...(params || {}) }).toString()
    return this.request<PaginatedResponse<any>>(`/notifications/notifications/?${query}`)
  }

  async markNotificationRead(id: number): Promise<void> {
    await this.request(`/notifications/notifications/${id}/mark_as_read/`, { method: 'POST' })
    this.emitNotificationsChanged()
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.request('/notifications/notifications/mark_all_read/', { method: 'POST' })
    this.emitNotificationsChanged()
  }

  async getUnreadNotificationCount(): Promise<number> {
    try {
      const data = await this.request<PaginatedResponse<any>>(
        '/notifications/notifications/?read=false&notification_type=in_app'
      )
      return data?.count ?? 0
    } catch {
      return 0
    }
  }

  private emitNotificationsChanged() {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('netily-notifications-changed'))
  }
  private hasAdminLikeRole(raw: string | null): boolean {
    if (!raw) return false
    try {
      const u = JSON.parse(raw)
      return this.isAdminLikeUser(u)
    } catch {
      return false
    }
  }

  private pickTokenStorage(): Storage | null {
    if (typeof window === 'undefined') return null
    const tokenKey = this.hostScopedKey('adminToken')
    const userKey = this.hostScopedKey('adminUser')
    const localToken = localStorage.getItem(tokenKey) || localStorage.getItem('adminToken')
    const sessionToken = sessionStorage.getItem(tokenKey) || sessionStorage.getItem('adminToken')
    if (!localToken && !sessionToken) return null
    if (localToken && !sessionToken) return localStorage
    if (!localToken && sessionToken) return sessionStorage

    const localIsAdmin = this.hasAdminLikeRole(localStorage.getItem(userKey) || localStorage.getItem('adminUser'))
    const sessionIsAdmin = this.hasAdminLikeRole(sessionStorage.getItem(userKey) || sessionStorage.getItem('adminUser'))
    if (sessionIsAdmin && !localIsAdmin) return sessionStorage
    if (localIsAdmin && !sessionIsAdmin) return localStorage

    // If cached user is ambiguous/stale, prefer token claims that look admin-like.
    const localTokenLooksAdmin = this.tokenLooksAdmin(localToken)
    const sessionTokenLooksAdmin = this.tokenLooksAdmin(sessionToken)
    if (localTokenLooksAdmin && !sessionTokenLooksAdmin) return localStorage
    if (sessionTokenLooksAdmin && !localTokenLooksAdmin) return sessionStorage

    return sessionStorage
  }

  // ------------------------------------------
  // LOAD BALANCING - /network/routers/{id}/load-balance/
  // ------------------------------------------

  async getLoadBalance(id: number): Promise<LoadBalanceState> {
    return this.request<LoadBalanceState>(`/network/routers/${id}/load-balance/`)
  }

  async saveLoadBalance(id: number, uplinks: LoadBalanceUplink[]): Promise<LoadBalanceState> {
    return this.request<LoadBalanceState>(`/network/routers/${id}/load-balance/`, {
      method: 'PUT',
      body: JSON.stringify({ uplinks }),
    })
  }

  async disableLoadBalance(id: number): Promise<LoadBalanceState> {
    return this.request<LoadBalanceState>(`/network/routers/${id}/load-balance/`, {
      method: 'DELETE',
    })
  }

  // ------------------------------------------
  // PAYMENT METHOD PIN RESET - /core/auth/payment-method-pin/reset/
  // ------------------------------------------

  async requestPaymentMethodPinReset(): Promise<{ detail: string; email_hint: string; expires_in: number }> {
    return this.request('/core/auth/payment-method-pin/reset/request/', {
      method: 'POST',
    })
  }

  async confirmPaymentMethodPinReset(otp: string, pin: string, pinConfirm: string): Promise<PaymentMethodPinStatus> {
    const status = await this.request<PaymentMethodPinStatus>('/core/auth/payment-method-pin/reset/confirm/', {
      method: 'POST',
      body: JSON.stringify({ otp, pin, pin_confirm: pinConfirm }),
    })
    if (status?.unlock_token && typeof window !== 'undefined') {
      sessionStorage.setItem('payment_methods_unlock_token', status.unlock_token)
    }
    return status
  }
}

// Export singleton instance
export const adminApi = new AdminApiService()

// Export class for testing/extension
export { AdminApiService }
