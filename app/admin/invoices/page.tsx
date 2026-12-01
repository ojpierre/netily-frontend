"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import {
  AlertTriangle,
  Ban,
  Bell,
  CheckCircle,
  ChevronDown,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Loader2,
  Mail,
  MessageSquare,
  MonitorSmartphone,
  MoreVertical,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  Trash2,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from "lucide-react"
import { usePagePermissions } from "@/hooks/use-page-permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { adminApi } from "@/lib/admin-api"
import { cn } from "@/lib/utils"
import { InvoicePaper, type InvoiceBranding as Branding } from "@/components/billing/invoice-paper"

// ── Types ─────────────────────────────────────────────────────────────

type Channel = "portal" | "email" | "sms"

interface InvoiceSettings {
  auto_generate_enabled: boolean
  days_before_expiry: number
  notify_sms: boolean
  notify_email: boolean
  notify_portal: boolean
  attach_pdf: boolean
  reminders_enabled: boolean
  reminder_sms: boolean
  reminder_days_before_due: number
  overdue_reminder_days: number[]
}

interface Activity {
  id: number
  event: string
  channel: string
  status: "success" | "failed" | "skipped"
  detail: string
  actor: string | null
  stage: string | null
  created_at: string
}


// ── Formatting ────────────────────────────────────────────────────────

const formatCurrency = (amount: string | number, currency = "KES") => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount
  try {
    return new Intl.NumberFormat("en-KE", { style: "currency", currency }).format(num || 0)
  } catch {
    return `${currency} ${(num || 0).toFixed(2)}`
  }
}

const formatDate = (value?: string | null, withTime = false) => {
  if (!value) return "—"
  const d = new Date(value)
  return withTime
    ? d.toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" })
}

const UNPAID = ["ISSUED", "SENT", "PARTIAL", "OVERDUE"]
const isOpen = (s?: string) => UNPAID.includes((s || "").toUpperCase())

/*
 * Status badges: tinted background + dark text in light mode, translucent tint + light
 * text in dark mode. Every pair clears WCAG AA (4.5:1) for 12px text.
 */
const STATUS_STYLE: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  DRAFT: { label: "Draft", cls: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200", icon: <FileText className="h-3 w-3" /> },
  ISSUED: { label: "Issued", cls: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200", icon: <Send className="h-3 w-3" /> },
  SENT: { label: "Sent", cls: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200", icon: <Send className="h-3 w-3" /> },
  PARTIAL: { label: "Part paid", cls: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200", icon: <Wallet className="h-3 w-3" /> },
  OVERDUE: { label: "Overdue", cls: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-200", icon: <AlertTriangle className="h-3 w-3" /> },
  PAID: { label: "Paid", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200", icon: <CheckCircle className="h-3 w-3" /> },
  VOIDED: { label: "Voided", cls: "bg-slate-100 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300", icon: <XCircle className="h-3 w-3" /> },
  WRITTEN_OFF: { label: "Written off", cls: "bg-slate-100 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300", icon: <XCircle className="h-3 w-3" /> },
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLE[(status || "").toUpperCase()] ?? STATUS_STYLE.DRAFT
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", s.cls)}>
      {s.icon}
      {s.label}
    </span>
  )
}

const CHANNELS: { value: Channel; label: string; icon: React.ElementType; hint: string }[] = [
  { value: "portal", label: "Customer portal", icon: MonitorSmartphone, hint: "Bell notification and invoice in their PPPoE dashboard" },
  { value: "email", label: "Email", icon: Mail, hint: "With the PDF attached" },
  { value: "sms", label: "SMS", icon: MessageSquare, hint: "Short text with a link to view and pay" },
]

const EVENT_LABEL: Record<string, string> = {
  issued: "Issued",
  sent: "Delivered",
  reminder: "Reminder",
  viewed: "Viewed by customer",
  payment: "Payment",
  paid: "Paid receipt",
  voided: "Voided",
}

// ── Customer search ───────────────────────────────────────────────────

function CustomerSearchCombobox({ value, onChange }: {
  value: { id: number; full_name: string; customer_code: string } | null
  onChange: (v: { id: number; full_name: string; customer_code: string } | null) => void
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<any[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const timer = useRef<any>(null)

  const search = useCallback(async (q: string) => {
    setLoading(true)
    try {
      const data = await adminApi.rawRequest<{ results: any[] }>(`/billing/customers/search/?q=${encodeURIComponent(q)}&limit=8`)
      setResults(data.results || [])
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    clearTimeout(timer.current)
    if (query.length >= 2 || query.length === 0) timer.current = setTimeout(() => search(query), 250)
  }, [query, search])

  return (
    <div className="relative">
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-md border bg-background px-3 py-2 text-left transition-colors hover:border-primary/50"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <Search className="h-4 w-4 text-muted-foreground" />
        <span className={cn("flex-1 truncate text-sm", !value && "text-muted-foreground")}>
          {value ? `${value.full_name} (${value.customer_code})` : "Search customer..."}
        </span>
        {value && (
          <X
            className="h-4 w-4 text-muted-foreground hover:text-destructive"
            onClick={(e) => { e.stopPropagation(); onChange(null) }}
          />
        )}
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg">
          <div className="p-2">
            <Input placeholder="Name, phone, or code..." value={query} onChange={(e) => setQuery(e.target.value)} autoFocus className="h-8" />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {loading && (
              <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> Searching...
              </div>
            )}
            {!loading && results.length === 0 && (
              <div className="px-3 py-2 text-sm text-muted-foreground">
                {query.length >= 2 ? "No customers found" : "Type at least 2 characters to search"}
              </div>
            )}
            {results.map((c) => (
              <button
                type="button"
                key={c.id}
                className="block w-full px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                onClick={() => { onChange(c); setOpen(false); setQuery("") }}
              >
                <div className="font-medium">{c.full_name}</div>
                <div className="text-xs text-muted-foreground">{c.phone_number || c.phone || "—"} · {c.customer_code}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Line items editor ─────────────────────────────────────────────────

const SERVICE_ITEMS = ["Internet Subscription", "Installation Fee", "Router Setup", "Maintenance", "Equipment", "Other"]

function LineItemsEditor({ items, onChange }: {
  items: { description: string; quantity: number; unit_price: string }[]
  onChange: (items: { description: string; quantity: number; unit_price: string }[]) => void
}) {
  const add = () => onChange([...items, { description: "Internet Subscription", quantity: 1, unit_price: "" }])
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i))
  const update = (i: number, field: string, val: any) => {
    const next = [...items]
    next[i] = { ...next[i], [field]: val }
    onChange(next)
  }

  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-12 items-center gap-2">
          <div className="col-span-5">
            <Select value={item.description} onValueChange={(v) => update(i, "description", v)}>
              <SelectTrigger className="h-8 text-xs" aria-label="Item"><SelectValue placeholder="Item" /></SelectTrigger>
              <SelectContent>
                {SERVICE_ITEMS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Input type="number" min={1} value={item.quantity} className="h-8 text-xs" aria-label="Quantity"
              onChange={(e) => update(i, "quantity", parseInt(e.target.value) || 1)} />
          </div>
          <div className="col-span-4">
            <Input type="number" value={item.unit_price} className="h-8 text-xs" aria-label="Amount"
              onChange={(e) => update(i, "unit_price", e.target.value)} placeholder="Amount" />
          </div>
          <div className="col-span-1 flex justify-center">
            <button type="button" onClick={() => remove(i)} aria-label="Remove line" className="text-destructive hover:text-destructive/80">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add} className="mt-1 w-full text-xs">+ Add line item</Button>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: InvoiceSettings = {
  auto_generate_enabled: false, days_before_expiry: 5,
  notify_sms: true, notify_email: true, notify_portal: true, attach_pdf: true,
  reminders_enabled: true, reminder_sms: false, reminder_days_before_due: 2, overdue_reminder_days: [3, 7],
}

export default function InvoiceManagementPage() {
  const perms = usePagePermissions("/admin/invoices")
  const [invoices, setInvoices] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [settings, setSettings] = useState<InvoiceSettings>(DEFAULT_SETTINGS)
  const [branding, setBranding] = useState<Branding>({})
  const currency = branding.base_currency || "KES"
  const money = (v: string | number) => formatCurrency(v, currency)

  const [selected, setSelected] = useState<any>(null)
  const [payments, setPayments] = useState<any[]>([])
  const [activity, setActivity] = useState<Activity[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isDiscountOpen, setIsDiscountOpen] = useState(false)
  const [isSendOpen, setIsSendOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const [createForm, setCreateForm] = useState({
    customer: null as any,
    status: "DRAFT",
    due_date: "",
    notes: "",
    items: [{ description: "Internet Subscription", quantity: 1, unit_price: "" }] as any[],
  })
  const [paymentForm, setPaymentForm] = useState({ amount: "", payment_method: "MPESA", reference: "" })
  const [discountForm, setDiscountForm] = useState({ discount_type: "PERCENTAGE", discount_value: "", reason: "" })
  const [sendChannels, setSendChannels] = useState<Channel[]>(["portal", "email", "sms"])

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams({ ordering: "-created_at" })
      if (activeTab === "unpaid") params.set("status_group", "unpaid")
      else if (activeTab !== "all") params.set("status", activeTab.toUpperCase())
      if (searchQuery) params.set("search", searchQuery)

      const [invData, statsData, settingsData, brandingData] = await Promise.all([
        adminApi.rawRequest<any>(`/billing/invoices/?${params}`),
        adminApi.rawRequest<any>("/billing/dashboard/invoice-stats/").catch(() => null),
        adminApi.rawRequest<InvoiceSettings>("/billing/invoice-settings/").catch(() => null),
        adminApi.rawRequest<Branding>("/core/branding/").catch(() => null),
      ])
      setInvoices(Array.isArray(invData) ? invData : invData?.results || [])
      if (statsData) setStats(statsData)
      if (settingsData) setSettings({ ...DEFAULT_SETTINGS, ...settingsData })
      if (brandingData) setBranding(brandingData)
    } catch {
      toast.error("Failed to load invoices")
    } finally {
      setIsLoading(false)
    }
  }, [activeTab, searchQuery])

  useEffect(() => { fetchData() }, [fetchData])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchData()
    setIsRefreshing(false)
  }

  const loadFull = async (invoice: any) => {
    try {
      return await adminApi.rawRequest<any>(`/billing/invoices/${invoice.id}/`)
    } catch {
      return invoice
    }
  }

  const handleViewDetails = async (invoice: any) => {
    setSelected(invoice)
    setPayments([])
    setActivity([])
    setIsDetailOpen(true)
    const [full, pays, acts] = await Promise.all([
      loadFull(invoice),
      adminApi.rawRequest<any[]>(`/billing/invoices/${invoice.id}/payments/`).catch(() => []),
      adminApi.rawRequest<Activity[]>(`/billing/invoices/${invoice.id}/activity/`).catch(() => []),
    ])
    setSelected(full)
    setPayments(Array.isArray(pays) ? pays : [])
    setActivity(Array.isArray(acts) ? acts : [])
  }

  const handlePreview = async (invoice: any) => {
    setSelected(invoice)
    setIsPreviewOpen(true)
    setSelected(await loadFull(invoice))
  }

  const handleDownloadPDF = async (invoice: any) => {
    try {
      await adminApi.downloadFile(`/billing/invoices/${invoice.id}/pdf/`, `invoice-${invoice.invoice_number || invoice.id}.pdf`)
      toast.success("PDF downloaded")
    } catch (e: any) {
      toast.error(e.message || "PDF download failed")
    }
  }

  const openSend = (invoice: any) => {
    setSelected(invoice)
    const defaults: Channel[] = []
    if (settings.notify_portal) defaults.push("portal")
    if (settings.notify_email) defaults.push("email")
    if (settings.notify_sms) defaults.push("sms")
    setSendChannels(defaults.length ? defaults : ["portal"])
    setIsSendOpen(true)
  }

  const handleSend = async () => {
    if (!selected || sendChannels.length === 0) return
    setIsSubmitting(true)
    try {
      const res = await adminApi.rawRequest<any>(`/billing/invoices/${selected.id}/send/`, {
        method: "POST",
        body: JSON.stringify({ channels: sendChannels }),
      })
      const results: Record<string, { ok: boolean; detail: string }> = res.results || {}
      const failed = Object.entries(results).filter(([, r]) => !r.ok)
      if (failed.length === 0) toast.success(res.message || "Invoice sent")
      else toast.info(`${res.message}. Not sent by ${failed.map(([c, r]) => `${c} (${r.detail})`).join(", ")}`)
      setIsSendOpen(false)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || "Could not send the invoice")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddPayment = async () => {
    if (!selected || !paymentForm.amount) return
    setIsSubmitting(true)
    try {
      await adminApi.addPaymentToInvoice(selected.id, paymentForm)
      toast.success("Payment recorded")
      setIsPaymentOpen(false)
      setPaymentForm({ amount: "", payment_method: "MPESA", reference: "" })
      fetchData()
    } catch (e: any) {
      toast.error(e.message || "Failed to add payment")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleApplyDiscount = async () => {
    if (!selected || !discountForm.discount_value) return
    setIsSubmitting(true)
    try {
      await adminApi.applyInvoiceDiscount(selected.id, {
        discount_type: discountForm.discount_type as "PERCENTAGE" | "FIXED",
        discount_value: discountForm.discount_value,
        reason: discountForm.reason || undefined,
      })
      toast.success("Discount applied")
      setIsDiscountOpen(false)
      setDiscountForm({ discount_type: "PERCENTAGE", discount_value: "", reason: "" })
      fetchData()
    } catch (e: any) {
      toast.error(e.message || "Failed to apply discount")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVoid = async (invoice: any) => {
    if (!confirm(`Void invoice ${invoice.invoice_number}? The customer will no longer be asked to pay it.`)) return
    setBusyId(invoice.id)
    try {
      await adminApi.rawRequest(`/billing/invoices/${invoice.id}/void/`, { method: "POST", body: JSON.stringify({}) })
      toast.success("Invoice voided")
      fetchData()
    } catch (e: any) {
      toast.error(e.message || "Could not void the invoice")
    } finally {
      setBusyId(null)
    }
  }

  const handleDeleteInvoice = async (invoice: any) => {
    if (!confirm(`Delete invoice ${invoice.invoice_number}? This cannot be undone.`)) return
    try {
      await adminApi.rawRequest(`/billing/invoices/${invoice.id}/`, { method: "DELETE" })
      toast.success("Invoice deleted")
      fetchData()
    } catch {
      toast.error("Failed to delete invoice")
    }
  }

  const handleCreateInvoice = async () => {
    if (!createForm.customer) { toast.error("Please select a customer"); return }
    const validItems = createForm.items.filter((i) => i.unit_price && parseFloat(i.unit_price) > 0)
    if (validItems.length === 0) { toast.error("Add at least one line item with an amount"); return }
    if (!createForm.due_date) { toast.error("Please set a due date"); return }

    setIsSubmitting(true)
    try {
      const today = new Date().toISOString().split("T")[0]
      await adminApi.rawRequest("/billing/invoices/", {
        method: "POST",
        body: JSON.stringify({
          customer: createForm.customer.id,
          status: createForm.status,
          due_date: createForm.due_date,
          billing_date: today,
          service_period_start: today,
          service_period_end: createForm.due_date,
          notes: createForm.notes,
          items: validItems.map((i) => ({ description: i.description, quantity: i.quantity, unit_price: parseFloat(i.unit_price), tax_rate: 0 })),
        }),
      })
      toast.success(createForm.status === "ISSUED" ? "Invoice issued. The customer is being notified." : "Draft saved")
      setIsCreateOpen(false)
      setCreateForm({ customer: null, status: "DRAFT", due_date: "", notes: "", items: [{ description: "Internet Subscription", quantity: 1, unit_price: "" }] })
      fetchData()
    } catch (e: any) {
      toast.error(e.message || "Failed to create invoice")
    } finally {
      setIsSubmitting(false)
    }
  }

  const saveSettings = async (patch: Partial<InvoiceSettings>) => {
    const prev = settings
    setSettings({ ...settings, ...patch })
    try {
      const saved = await adminApi.rawRequest<InvoiceSettings>("/billing/invoice-settings/", { method: "PATCH", body: JSON.stringify(patch) })
      setSettings({ ...DEFAULT_SETTINGS, ...saved })
    } catch {
      setSettings(prev)
      toast.error("Could not save the setting")
    }
  }

  const counts = stats?.status_counts || {}
  const unpaidCount = (counts.ISSUED || 0) + (counts.SENT || 0) + (counts.PARTIAL || 0)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-4 sm:p-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Card key={i}><CardContent className="pt-6"><Skeleton className="h-8 w-24" /></CardContent></Card>)}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  const statCards = [
    { label: "Outstanding", value: money(stats?.total_outstanding ?? 0), sub: `${unpaidCount + (counts.OVERDUE || 0)} unpaid invoices`, icon: Wallet, tile: "bg-blue-500/10 text-blue-700 dark:text-blue-300" },
    { label: "Overdue", value: money(stats?.overdue_amount ?? 0), sub: `${counts.OVERDUE || 0} past their due date`, icon: AlertTriangle, tile: "bg-red-500/10 text-red-700 dark:text-red-300" },
    { label: "Collected", value: money(stats?.total_paid ?? 0), sub: `${counts.PAID || 0} paid in full`, icon: TrendingUp, tile: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
    { label: "Collection rate", value: `${Math.round(Number(stats?.collection_rate ?? 0))}%`, sub: `${stats?.total_invoices ?? invoices.length} invoices in total`, icon: CheckCircle, tile: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  ]

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground">Bill customers, deliver invoices by portal, email and SMS, and track every payment.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setIsSettingsOpen(true)}>
            <Settings2 className="mr-2 h-4 w-4" />Settings
            {settings.auto_generate_enabled && <span className="ml-2 rounded-full bg-emerald-500/15 px-1.5 py-px text-[10px] font-bold text-emerald-800 dark:text-emerald-200">AUTO</span>}
          </Button>
          <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing} aria-label="Refresh">
            <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          </Button>
          {perms.canAdd && (
            <Button onClick={() => setIsCreateOpen(true)}><Plus className="mr-2 h-4 w-4" />Create invoice</Button>
          )}
        </div>
      </div>

      {/* Stats: values in full-contrast text, colour carried by the icon tile */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-start justify-between gap-3 pt-6">
              <div className="min-w-0">
                <p className="text-sm font-medium text-muted-foreground">{s.label}</p>
                <p className="mt-1 truncate text-2xl font-bold tabular-nums text-foreground">{s.value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{s.sub}</p>
              </div>
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", s.tile)}>
                <s.icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>All invoices</CardTitle>
              <CardDescription>{invoices.length} shown</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="draft">Drafts</TabsTrigger>
                  <TabsTrigger value="unpaid">Unpaid</TabsTrigger>
                  <TabsTrigger value="overdue">Overdue</TabsTrigger>
                  <TabsTrigger value="paid">Paid</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="Search invoice or customer" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-56 pl-9" aria-label="Search invoices" />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Delivery</TableHead>
                  <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => {
                  const st = (inv.status || "").toUpperCase()
                  return (
                    <TableRow key={inv.id}>
                      <TableCell>
                        <button className="font-mono font-semibold text-foreground hover:underline" onClick={() => handleViewDetails(inv)}>
                          {inv.invoice_number || `#${inv.id}`}
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{inv.customer_name || "—"}</div>
                        {inv.customer_code && <div className="text-xs text-muted-foreground">{inv.customer_code}</div>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{money(inv.total_amount)}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{isOpen(st) ? money(inv.balance ?? inv.total_amount) : "—"}</TableCell>
                      <TableCell><StatusBadge status={st} /></TableCell>
                      <TableCell className={cn("whitespace-nowrap", st === "OVERDUE" && "font-semibold")}>{formatDate(inv.due_date)}</TableCell>
                      <TableCell>
                        {inv.viewed_at ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground" title={`Opened ${formatDate(inv.viewed_at, true)}`}>
                            <Eye className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />Viewed
                          </span>
                        ) : inv.last_notified_at ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" title={`Sent ${formatDate(inv.last_notified_at, true)}`}>
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />Sent
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">Not sent</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`Actions for ${inv.invoice_number}`} disabled={busyId === inv.id}>
                              {busyId === inv.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {perms.canViewDetails && (
                              <>
                                <DropdownMenuItem onClick={() => handlePreview(inv)}><Eye className="mr-2 h-4 w-4" />Preview</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleViewDetails(inv)}><FileText className="mr-2 h-4 w-4" />Details & activity</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDownloadPDF(inv)}><Download className="mr-2 h-4 w-4" />Download PDF</DropdownMenuItem>
                              </>
                            )}
                            {perms.canEdit && !["VOIDED", "WRITTEN_OFF"].includes(st) && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => openSend(inv)}>
                                  <Send className="mr-2 h-4 w-4" />
                                  {st === "DRAFT" ? "Issue & send" : inv.last_notified_at ? "Resend to customer" : "Send to customer"}
                                </DropdownMenuItem>
                              </>
                            )}
                            {perms.canEdit && isOpen(st) && (
                              <>
                                <DropdownMenuItem onClick={() => { setSelected(inv); setIsPaymentOpen(true) }}><CreditCard className="mr-2 h-4 w-4" />Record payment</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setSelected(inv); setIsDiscountOpen(true) }}><Percent className="mr-2 h-4 w-4" />Apply discount</DropdownMenuItem>
                              </>
                            )}
                            {perms.canEdit && ["DRAFT", ...UNPAID].includes(st) && parseFloat(inv.amount_paid || "0") === 0 && (
                              <DropdownMenuItem onClick={() => handleVoid(inv)}><Ban className="mr-2 h-4 w-4" />Void</DropdownMenuItem>
                            )}
                            {perms.canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleDeleteInvoice(inv)} className="text-destructive focus:text-destructive">
                                  <Trash2 className="mr-2 h-4 w-4" />Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          {invoices.length === 0 && (
            <div className="py-12 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold">No invoices here</h3>
              <p className="text-muted-foreground">Create an invoice, or switch on auto-generation in Settings.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice preview</DialogTitle>
            <DialogDescription>This is how the invoice looks to your customer and in the PDF.</DialogDescription>
          </DialogHeader>
          {selected && <InvoicePaper invoice={selected} branding={branding} currency={currency} />}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Close</Button>
            {selected && (
              <Button variant="outline" onClick={() => handleDownloadPDF(selected)}><Download className="mr-2 h-4 w-4" />PDF</Button>
            )}
            {selected && perms.canEdit && !["VOIDED", "WRITTEN_OFF"].includes((selected.status || "").toUpperCase()) && (
              <Button onClick={() => { setIsPreviewOpen(false); openSend(selected) }}><Send className="mr-2 h-4 w-4" />Send</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Details + activity */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex flex-wrap items-center gap-2">
              {selected?.invoice_number}
              {selected && <StatusBadge status={selected.status} />}
            </SheetTitle>
            <SheetDescription>{selected?.customer_name}</SheetDescription>
          </SheetHeader>
          {selected && (
            <div className="mt-6 space-y-6 px-4 pb-6">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted-foreground">Total</dt><dd className="font-bold tabular-nums">{money(selected.total_amount)}</dd></div>
                <div><dt className="text-muted-foreground">Balance</dt><dd className="font-bold tabular-nums">{money(selected.balance ?? 0)}</dd></div>
                <div><dt className="text-muted-foreground">Issued</dt><dd className="font-medium">{formatDate(selected.billing_date)}</dd></div>
                <div><dt className="text-muted-foreground">Due</dt><dd className="font-medium">{formatDate(selected.due_date)}</dd></div>
                <div><dt className="text-muted-foreground">Last sent</dt><dd className="font-medium">{formatDate(selected.last_notified_at, true)}</dd></div>
                <div><dt className="text-muted-foreground">Viewed by customer</dt><dd className="font-medium">{selected.viewed_at ? formatDate(selected.viewed_at, true) : "Not yet"}</dd></div>
              </dl>

              {selected.items?.length > 0 && (
                <section>
                  <h3 className="mb-2 text-sm font-semibold">Items</h3>
                  <ul className="divide-y divide-border rounded-lg border border-border text-sm">
                    {selected.items.map((it: any) => (
                      <li key={it.id} className="flex justify-between gap-3 p-2.5">
                        <span>{it.description}{Number(it.quantity) !== 1 && <span className="text-muted-foreground"> × {Number(it.quantity)}</span>}</span>
                        <span className="tabular-nums">{money(it.total)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {payments.length > 0 && (
                <section>
                  <h3 className="mb-2 text-sm font-semibold">Payments</h3>
                  <ul className="space-y-2">
                    {payments.map((p: any, i: number) => (
                      <li key={i} className="flex justify-between rounded-lg bg-muted p-2.5 text-sm">
                        <span>
                          <span className="block font-medium tabular-nums">{money(p.amount)}</span>
                          <span className="text-xs text-muted-foreground">{[p.payment_method_name || p.payment_method, p.mpesa_receipt || p.payment_reference].filter(Boolean).join(" · ")}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">{formatDate(p.payment_date || p.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-sm font-semibold">Activity</h3>
                {activity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nothing yet. Issue or send the invoice to start its timeline.</p>
                ) : (
                  <ol className="relative space-y-4 border-l border-border pl-5">
                    {activity.map((a) => {
                      const Icon = a.channel === "sms" ? MessageSquare : a.channel === "email" ? Mail : a.channel === "portal" ? (a.event === "viewed" ? Eye : MonitorSmartphone) : a.event === "payment" ? CreditCard : a.event === "voided" ? Ban : a.event === "reminder" ? Bell : FileText
                      return (
                        <li key={a.id} className="relative">
                          <span className={cn(
                            "absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full border bg-background",
                            a.status === "failed" ? "border-red-400 text-red-700 dark:text-red-300" : "border-border text-foreground",
                          )}>
                            <Icon className="h-3 w-3" aria-hidden="true" />
                          </span>
                          <p className="text-sm font-medium">
                            {EVENT_LABEL[a.event] || a.event}
                            {a.channel !== "system" && <span className="font-normal text-muted-foreground"> · {a.channel === "portal" ? "portal" : a.channel.toUpperCase()}</span>}
                            {a.stage && <span className="font-normal text-muted-foreground"> · {a.stage.replace(":", " ")}{a.stage.startsWith("overdue") || a.stage.startsWith("before") ? " days" : ""}</span>}
                            {a.status === "failed" && <span className="ml-1 rounded bg-red-100 px-1 text-[11px] font-semibold text-red-800 dark:bg-red-500/20 dark:text-red-200">Failed</span>}
                          </p>
                          {a.detail && <p className="text-xs text-muted-foreground">{a.detail}</p>}
                          <p className="text-[11px] text-muted-foreground">{formatDate(a.created_at, true)}{a.actor ? ` · ${a.actor}` : ""}</p>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </section>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="flex-1" onClick={() => { setIsDetailOpen(false); handlePreview(selected) }}><Eye className="mr-2 h-4 w-4" />Preview</Button>
                {perms.canEdit && !["VOIDED", "WRITTEN_OFF"].includes((selected.status || "").toUpperCase()) && (
                  <Button variant="outline" className="flex-1" onClick={() => { setIsDetailOpen(false); openSend(selected) }}><Send className="mr-2 h-4 w-4" />Send</Button>
                )}
                {perms.canEdit && isOpen(selected.status) && (
                  <Button className="flex-1" onClick={() => { setIsDetailOpen(false); setIsPaymentOpen(true) }}><CreditCard className="mr-2 h-4 w-4" />Record payment</Button>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Send */}
      <Dialog open={isSendOpen} onOpenChange={setIsSendOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{(selected?.status || "").toUpperCase() === "DRAFT" ? "Issue & send invoice" : "Send invoice"}</DialogTitle>
            <DialogDescription>
              {selected?.invoice_number} to {selected?.customer_name || "the customer"}
              {selected && ` · ${money(selected.balance ?? selected.total_amount)}`}
            </DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Send by</legend>
            {CHANNELS.map((c) => {
              const missing = c.value === "email" ? !selected?.customer_email : c.value === "sms" ? !selected?.customer_phone : false
              const checked = sendChannels.includes(c.value)
              return (
                <label key={c.value} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors", checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50")}>
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => setSendChannels((prev) => (v ? [...prev, c.value] : prev.filter((x) => x !== c.value)))}
                    className="mt-0.5"
                  />
                  <c.icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{c.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {missing ? (c.value === "email" ? "No email address on file" : "No phone number on file") : c.hint}
                    </span>
                  </span>
                </label>
              )
            })}
          </fieldset>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSendOpen(false)}>Cancel</Button>
            <Button onClick={handleSend} disabled={isSubmitting || sendChannels.length === 0}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Send now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settings */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice settings</DialogTitle>
            <DialogDescription>Changes save as you make them.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Automatic invoices</h3>
              <SettingRow label="Create PPPoE invoices automatically" hint="One invoice per subscriber before their plan expires." checked={settings.auto_generate_enabled} onChange={(v) => saveSettings({ auto_generate_enabled: v })} />
              {settings.auto_generate_enabled && (
                <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <Label htmlFor="days-before" className="text-sm">Days before expiry</Label>
                  <Input id="days-before" type="number" min={0} max={60} className="w-20" value={settings.days_before_expiry}
                    onChange={(e) => setSettings({ ...settings, days_before_expiry: Number(e.target.value) })}
                    onBlur={() => saveSettings({ days_before_expiry: settings.days_before_expiry })} />
                </div>
              )}
            </section>
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Tell customers about new invoices</h3>
              <SettingRow icon={MonitorSmartphone} label="Customer portal" hint="Shows in their PPPoE dashboard with a notification." checked={settings.notify_portal} onChange={(v) => saveSettings({ notify_portal: v })} />
              <SettingRow icon={Mail} label="Email" hint="A branded email with a View & pay button." checked={settings.notify_email} onChange={(v) => saveSettings({ notify_email: v })} />
              {settings.notify_email && (
                <SettingRow nested label="Attach the PDF" checked={settings.attach_pdf} onChange={(v) => saveSettings({ attach_pdf: v })} />
              )}
              <SettingRow icon={MessageSquare} label="SMS" hint="Uses your SMS credit. One short text per invoice." checked={settings.notify_sms} onChange={(v) => saveSettings({ notify_sms: v })} />
            </section>
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Reminders for unpaid invoices</h3>
              <SettingRow icon={Bell} label="Send reminders" hint="By portal and email. Each reminder goes out once." checked={settings.reminders_enabled} onChange={(v) => saveSettings({ reminders_enabled: v })} />
              {settings.reminders_enabled && (
                <>
                  <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <Label htmlFor="rem-before" className="text-sm">Days before the due date</Label>
                    <Input id="rem-before" type="number" min={1} max={30} className="w-20" value={settings.reminder_days_before_due}
                      onChange={(e) => setSettings({ ...settings, reminder_days_before_due: Number(e.target.value) })}
                      onBlur={() => saveSettings({ reminder_days_before_due: settings.reminder_days_before_due })} />
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-sm">Then, when overdue by</p>
                    <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Overdue reminder days">
                      {[1, 3, 7, 14, 30].map((d) => {
                        const on = settings.overdue_reminder_days.includes(d)
                        return (
                          <button key={d} type="button" aria-pressed={on}
                            onClick={() => saveSettings({ overdue_reminder_days: on ? settings.overdue_reminder_days.filter((x) => x !== d) : [...settings.overdue_reminder_days, d].sort((a, b) => a - b) })}
                            className={cn("rounded-full border px-3 py-1 text-xs font-semibold transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:bg-muted")}>
                            {d} day{d > 1 ? "s" : ""}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <SettingRow nested label="Also text reminders" hint="Off by default: expiry reminders already text PPPoE customers." checked={settings.reminder_sms} onChange={(v) => saveSettings({ reminder_sms: v })} />
                </>
              )}
            </section>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsSettingsOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record payment */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
            <DialogDescription>For invoice {selected?.invoice_number}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="flex justify-between rounded bg-muted p-3 text-sm">
              <span>Balance due</span>
              <span className="font-bold tabular-nums">{money(selected?.balance ?? (parseFloat(selected?.total_amount || "0") - parseFloat(selected?.amount_paid || "0")))}</span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount *</Label>
              <Input id="pay-amount" type="number" placeholder="Enter amount" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Payment method *</Label>
              <Select value={paymentForm.payment_method} onValueChange={(v) => setPaymentForm({ ...paymentForm, payment_method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MPESA">M-Pesa</SelectItem>
                  <SelectItem value="BANK">Bank transfer</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-ref">Reference</Label>
              <Input id="pay-ref" placeholder="e.g. M-Pesa code" value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentOpen(false)}>Cancel</Button>
            <Button onClick={handleAddPayment} disabled={isSubmitting || !paymentForm.amount}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Record payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create invoice</DialogTitle>
            <DialogDescription>Save as a draft, or issue it now to notify the customer.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <CustomerSearchCombobox value={createForm.customer} onChange={(v) => setCreateForm((f) => ({ ...f, customer: v }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Save as</Label>
                <Select value={createForm.status} onValueChange={(v) => setCreateForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="ISSUED">Issue & notify</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="due">Due date *</Label>
                <Input id="due" type="date" value={createForm.due_date} onChange={(e) => setCreateForm((f) => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Line items *</Label>
              <div className="mb-1 grid grid-cols-12 gap-2 text-xs text-muted-foreground">
                <div className="col-span-5">Description</div>
                <div className="col-span-2">Qty</div>
                <div className="col-span-4">Amount ({currency})</div>
              </div>
              <LineItemsEditor items={createForm.items} onChange={(items) => setCreateForm((f) => ({ ...f, items }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" rows={2} placeholder="Optional notes shown on the invoice" value={createForm.notes} onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>
            {createForm.items.some((i) => parseFloat(i.unit_price) > 0) && (
              <div className="rounded bg-muted p-2 text-right text-sm font-semibold tabular-nums">
                Total: {money(createForm.items.reduce((s, i) => s + parseFloat(i.unit_price || "0") * (i.quantity || 1), 0))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateInvoice} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {createForm.status === "ISSUED" ? "Issue invoice" : "Save draft"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount */}
      <Dialog open={isDiscountOpen} onOpenChange={setIsDiscountOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply discount</DialogTitle>
            <DialogDescription>For invoice {selected?.invoice_number}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Discount type *</Label>
              <Select value={discountForm.discount_type} onValueChange={(v) => setDiscountForm({ ...discountForm, discount_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                  <SelectItem value="FIXED">Fixed amount ({currency})</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="disc-val">{discountForm.discount_type === "PERCENTAGE" ? "Percentage" : "Amount"} *</Label>
              <Input id="disc-val" type="number" placeholder={discountForm.discount_type === "PERCENTAGE" ? "e.g. 10" : "e.g. 500"} value={discountForm.discount_value} onChange={(e) => setDiscountForm({ ...discountForm, discount_value: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="disc-reason">Reason</Label>
              <Input id="disc-reason" placeholder="Shown in the invoice notes" value={discountForm.reason} onChange={(e) => setDiscountForm({ ...discountForm, reason: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDiscountOpen(false)}>Cancel</Button>
            <Button onClick={handleApplyDiscount} disabled={isSubmitting || !discountForm.discount_value}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Apply discount
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SettingRow({ label, hint, checked, onChange, icon: Icon, nested }: {
  label: string
  hint?: string
  checked: boolean
  onChange: (v: boolean) => void
  icon?: React.ElementType
  nested?: boolean
}) {
  const id = `set-${label.replace(/\W+/g, "-").toLowerCase()}`
  return (
    <div className={cn("flex items-start justify-between gap-3 rounded-lg border p-3", nested && "ml-6")}>
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
        <div className="min-w-0">
          <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
