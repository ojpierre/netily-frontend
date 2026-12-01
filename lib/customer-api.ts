/**
 * Customer Self-Service API
 * For end-user (customer) operations on ISP tenant subdomains
 */

import type {
  CustomerSelfRegisterRequest,
  CustomerSelfRegisterResponse,
  PhoneVerificationRequest,
  PhoneVerificationResponse,
  ResendOTPRequest,
  ResendOTPResponse,
  CustomerDashboardData,
  CustomerPaymentInitiateRequest,
  CustomerPaymentInitiateResponse,
  CustomerPaymentStatus,
  CustomerPlan,
  CaptivePortalResponse,
  HotspotPurchaseRequest,
  HotspotPurchaseResponse,
  HotspotPurchaseStatus,
  Invoice,
  Payment,
} from './types'

// ==========================================
// PORTAL INVOICES & NOTIFICATIONS
// ==========================================

export type PortalInvoiceStatus = 'ISSUED' | 'SENT' | 'PARTIAL' | 'OVERDUE' | 'PAID' | 'VOIDED' | 'WRITTEN_OFF'

export interface PortalInvoice {
  id: number
  invoice_number: string
  status: PortalInvoiceStatus
  billing_date: string
  due_date: string | null
  service_period_start: string | null
  service_period_end: string | null
  plan_name: string
  total_amount: string
  amount_paid: string
  balance: string
  is_overdue: boolean
  overdue_days: number
  paid_at: string | null
  /** Issued and not opened yet. */
  is_new: boolean
  is_payable: boolean
}

export interface PortalInvoiceDetail extends PortalInvoice {
  subtotal: string
  tax_amount: string
  discount_amount: string
  notes: string
  items: Array<{
    description: string
    quantity: number
    unit_price: string
    total: string
    service_period_start: string | null
    service_period_end: string | null
  }>
  payments: Array<{ amount: string; date: string; reference: string; method: string }>
  pay_instructions: Array<{ label: string; value: string }>
}

export interface PortalInvoiceList {
  count: number
  total_pages: number
  current_page: number
  results: PortalInvoice[]
  summary: {
    outstanding: string
    open_count: number
    overdue_count: number
    paid_total: string
    next_due: { id: number; invoice_number: string; due_date: string | null; balance: string; status: PortalInvoiceStatus } | null
  }
}

export interface PortalNotification {
  id: number
  title: string
  message: string
  kind: string
  tone: 'info' | 'success' | 'danger'
  url: string
  invoice_id: number | null
  is_read: boolean
  created_at: string
}

// ==========================================
// CONFIGURATION
// ==========================================

const ENV_API_PORT = process.env.NEXT_PUBLIC_API_PORT || '8000'
const ENV_API_URL = process.env.NEXT_PUBLIC_API_URL

/**
 * Get the API base URL preserving current domain context
 * 
 * This ensures that API calls are always made to the same domain
 * as the frontend, avoiding CORS/CSRF issues.
 */
const getBaseUrl = (): string => {
  // During SSR (Server Side Rendering), default to the env variable
  if (typeof window === 'undefined') {
    return ENV_API_URL || 'http://127.0.0.1:8000/api/v1'
  }
  
  // Always use the current protocol and hostname (e.g., bentrextechnologies.com)
  // This ensures the API call is same-origin and avoids CORS/CSRF issues.
  const protocol = window.location.protocol
  const hostname = window.location.hostname
  
  // For local development with subdomains, we need to keep the port
  if (hostname.endsWith('.localhost') || hostname === 'localhost') {
    return `${protocol}//${hostname}:${ENV_API_PORT}/api/v1`
  }
  
  // For all other environments (including custom domains like bentrextechnologies.com),
  // use the same hostname for API calls
  return `${protocol}//${hostname}/api/v1`
}

// ==========================================
// CUSTOMER API SERVICE CLASS
// ==========================================

class CustomerApiService {
  private get baseUrl(): string {
    return getBaseUrl()
  }

  private getAuthHeaders(): HeadersInit {
    // Use customerToken which is set by customer-auth-context during login
    const token = typeof window !== 'undefined' 
      ? localStorage.getItem('customerToken') 
      : null
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    return headers
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ 
        detail: `Server error: ${response.status}` 
      }))
      
      // Extract meaningful error message
      let errorMessage = 'Request failed'
      if (error.detail) {
        if (Array.isArray(error.detail)) {
          errorMessage = error.detail.join(', ')
        } else if (typeof error.detail === 'string') {
          errorMessage = error.detail
        }
      } else if (error.non_field_errors) {
        errorMessage = Array.isArray(error.non_field_errors) 
          ? error.non_field_errors.join(', ') 
          : error.non_field_errors
      } else if (error.message) {
        errorMessage = error.message
      }
      
      console.error(`[CustomerAPI] Error ${response.status}:`, errorMessage)
      throw new Error(errorMessage)
    }
    return response.json()
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    console.log('[CustomerAPI] Request:', options.method || 'GET', url)
    
    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
      credentials: 'include',
    })
    
    return this.handleResponse<T>(response)
  }

  // ------------------------------------------
  // AUTH / REGISTRATION - PUBLIC
  // ------------------------------------------

  /**
   * Customer self-registration (public endpoint)
   */
  async register(data: CustomerSelfRegisterRequest): Promise<CustomerSelfRegisterResponse> {
    const response = await fetch(`${this.baseUrl}/self-service/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include',
    })
    
    return this.handleResponse<CustomerSelfRegisterResponse>(response)
  }

  /**
   * Customer login (phone + password or phone + OTP)
   */
  async login(phone_number: string, password: string): Promise<{ access: string; refresh: string; user?: any }> {
    const response = await fetch(`${this.baseUrl}/self-service/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone_number, password }),
      credentials: 'include',
    })
    
    return this.handleResponse(response)
  }

  /**
   * Customer login via email
   */
  async loginWithEmail(email: string, password: string): Promise<{ access: string; refresh: string; user?: any }> {
    const response = await fetch(`${this.baseUrl}/self-service/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    })
    
    return this.handleResponse(response)
  }

  /**
   * Verify phone number with OTP
   */
  async verifyPhone(data: PhoneVerificationRequest): Promise<PhoneVerificationResponse> {
    const response = await fetch(`${this.baseUrl}/self-service/verify-phone/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include',
    })
    
    return this.handleResponse<PhoneVerificationResponse>(response)
  }

  /**
   * Resend OTP code
   */
  async resendOTP(data: ResendOTPRequest): Promise<ResendOTPResponse> {
    const response = await fetch(`${this.baseUrl}/self-service/resend-otp/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include',
    })
    
    return this.handleResponse<ResendOTPResponse>(response)
  }

  /**
   * Refresh access token
   */
  async refreshToken(refresh: string): Promise<{ access: string }> {
    const response = await fetch(`${this.baseUrl}/core/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    
    return this.handleResponse(response)
  }

  // ------------------------------------------
  // CUSTOMER DASHBOARD - AUTHENTICATED
  // ------------------------------------------

  /**
   * Get customer dashboard data
   */
  async getDashboard(): Promise<CustomerDashboardData> {
    return this.request<CustomerDashboardData>('/self-service/dashboard/')
  }

  /**
   * Get current user profile
   */
  async getProfile(): Promise<any> {
    return this.request('/self-service/profile/')
  }

  /**
   * Update customer profile
   */
  async updateProfile(data: Partial<{
    first_name: string
    last_name: string
    email: string
    address: string
  }>): Promise<any> {
    return this.request('/self-service/profile/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  /**
   * Get user online status (is_online and IP address)
   */
  async getOnlineStatus(): Promise<{ is_online: boolean; ip_address?: string }> {
    return this.request('/self-service/online-status/')
  }

  // ------------------------------------------
  // PLANS - PUBLIC (with optional auth)
  // ------------------------------------------

  /**
   * Get available ISP plans (public, personalized if logged in)
   */
  async getPlans(): Promise<{ plans: CustomerPlan[]; branding: any; portal_theme?: string }> {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('customerToken')
      : null

    const headers: HeadersInit = { 'Content-Type': 'application/json' }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const response = await fetch(`${this.baseUrl}/self-service/plans/`, {
      headers,
      credentials: 'include',
    })
    
    return this.handleResponse<{ plans: CustomerPlan[]; branding: any; portal_theme?: string }>(response)
  }

  /**
   * Request a plan change (upgrade/downgrade)
   */
  async requestPlanChange(data: {
    plan_id: number
    request_type: 'upgrade' | 'downgrade'
    notes?: string
  }): Promise<any> {
    return this.request('/self-service/service-requests/', {
      method: 'POST',
      body: JSON.stringify({
        request_type: data.request_type,
        requested_plan: data.plan_id,
        subject: `Plan ${data.request_type}`,
        description: data.notes || `Requesting plan ${data.request_type}`,
        customer_notes: data.notes || '',
      }),
    })
  }

  // ------------------------------------------
  // PAYMENTS - AUTHENTICATED
  // ------------------------------------------

  /**
   * Initiate M-Pesa STK Push payment
   */
  async initiatePayment(data: CustomerPaymentInitiateRequest): Promise<CustomerPaymentInitiateResponse> {
    return this.request<CustomerPaymentInitiateResponse>('/self-service/payments/initiate/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  /**
   * Check payment status
   */
  async getPaymentStatus(paymentId: number): Promise<CustomerPaymentStatus> {
    return this.request<CustomerPaymentStatus>(`/self-service/payments/${paymentId}/status/`)
  }

  async initiateIspPayment(data: { amount: number; phone_number: string; invoice_id?: number; reward_id?: number }): Promise<CustomerPaymentInitiateResponse> {
    return this.request<CustomerPaymentInitiateResponse>('/billing/payments/initiate/', {
      method: 'POST', body: JSON.stringify(data),
    })
  }

  async getIspPaymentStatus(paymentId: number): Promise<CustomerPaymentStatus> {
    return this.request<CustomerPaymentStatus>(`/billing/payments/${paymentId}/status/`)
  }

  async getLoyalty(): Promise<{
    program_active: boolean
    current_points?: number
    lifetime_points?: number
    tier_name?: string
    rewards?: Array<{ id: number; name: string; description: string; points_cost: number; discount_percent: string; affordable: boolean }>
  }> {
    return this.request('/loyalty/me/')
  }

  /**
   * Get payment history
   */
  async getPayments(page: number = 1): Promise<{ results: Payment[]; count: number }> {
    return this.request(`/self-service/payments/?page=${page}`)
  }

  // ------------------------------------------
  // INVOICES - AUTHENTICATED
  // ------------------------------------------

  /**
   * Invoice history with a summary of what is owed.
   * `status`: "open" | "paid" | "overdue" (omit for all).
   */
  async getInvoices(page: number = 1, status?: "open" | "paid" | "overdue"): Promise<PortalInvoiceList> {
    const q = new URLSearchParams({ page: String(page) })
    if (status) q.set("status", status)
    return this.request(`/self-service/invoices/?${q}`)
  }

  /**
   * One invoice with items, payments and how-to-pay lines. Opening it marks it viewed.
   */
  async getInvoice(id: number): Promise<PortalInvoiceDetail> {
    return this.request<PortalInvoiceDetail>(`/self-service/invoices/${id}/`)
  }

  /** Download the branded invoice PDF. */
  async downloadInvoicePdf(id: number, invoiceNumber?: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/self-service/invoices/${id}/pdf/`, {
      headers: { Authorization: (this.getAuthHeaders() as Record<string, string>).Authorization || '' },
      credentials: 'include',
    })
    if (!response.ok) {
      const err = await response.json().catch(() => ({} as any))
      throw new Error(err.error || err.detail || 'Could not download the PDF')
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `invoice-${invoiceNumber || id}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  // ------------------------------------------
  // PORTAL NOTIFICATIONS - AUTHENTICATED
  // ------------------------------------------

  async getNotifications(): Promise<{ unread_count: number; results: PortalNotification[] }> {
    return this.request('/self-service/notifications/')
  }

  async markNotificationsRead(ids: number[] | 'all'): Promise<{ updated: number }> {
    return this.request('/self-service/notifications/read/', {
      method: 'POST',
      body: JSON.stringify(ids === 'all' ? { all: true } : { ids }),
    })
  }

  // ------------------------------------------
  // USAGE - AUTHENTICATED
  // ------------------------------------------

  /**
   * Get usage statistics
   */
  async getUsage(): Promise<{
    data_used: string
    data_limit: string | null
    percentage: number
    history: Array<{ date: string; usage: string }>
  }> {
    return this.request('/self-service/usage/')
  }

  // ------------------------------------------
  // HOTSPOT - PUBLIC (No Auth Required)
  // ------------------------------------------

  /**
   * Get captive portal config and plans (public)
   */
  async getCaptivePortal(routerId: number | string, tenant: string): Promise<CaptivePortalResponse> {
    const response = await fetch(`${this.baseUrl}/hotspot/captive-portal/?router=${routerId}&tenant=${encodeURIComponent(tenant)}`, {
      headers: { 'Content-Type': 'application/json' },
    })
    
    return this.handleResponse<CaptivePortalResponse>(response)
  }

  /**
   * Initiate hotspot purchase (public)
   */
  async purchaseHotspot(data: HotspotPurchaseRequest): Promise<HotspotPurchaseResponse> {
    const response = await fetch(`${this.baseUrl}/hotspot/purchase/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    
    return this.handleResponse<HotspotPurchaseResponse>(response)
  }

  /**
   * Check hotspot purchase status (public)
   */
  async getHotspotPurchaseStatus(sessionId: string): Promise<HotspotPurchaseStatus> {
    const response = await fetch(`${this.baseUrl}/hotspot/purchase/${sessionId}/status/`, {
      headers: { 'Content-Type': 'application/json' },
    })
    
    return this.handleResponse<HotspotPurchaseStatus>(response)
  }

  // ------------------------------------------
  // SUPPORT - AUTHENTICATED
  // ------------------------------------------

  /**
   * Get support tickets
   */
  async getTickets(): Promise<any[]> {
    return this.request('/self-service/tickets/')
  }

  /**
   * Create support ticket
   */
  async createTicket(data: { subject: string; message: string; priority?: string }): Promise<any> {
    return this.request('/self-service/tickets/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  /**
   * Reply to ticket
   */
  async replyToTicket(ticketId: number, message: string): Promise<any> {
    return this.request(`/self-service/tickets/${ticketId}/reply/`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  }
}

// Export singleton instance
export const customerApi = new CustomerApiService()
export default customerApi