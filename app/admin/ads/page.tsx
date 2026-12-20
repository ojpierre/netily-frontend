"use client"

/*
 * Captive portal ads.
 *
 * Ads are visual, so the library is a grid of creative cards (thumbnail
 * first), with a summary strip above and a search + status filter. Creating
 * and editing happens in a panel drawer with a fixed header and footer, so
 * "Create ad" stays in reach however long the form gets.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Gift,
  HardDrive,
  Image as ImageIcon,
  Link2,
  Loader2,
  Megaphone,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetSection,
  SheetTitle,
} from "@/components/ui/sheet"
import { usePagePermissions } from "@/hooks/use-page-permissions"
import { adminApi } from "@/lib/admin-api"
import { cn } from "@/lib/utils"

// ── Types ────────────────────────────────────────────────────────────────────

type MediaType = "VIDEO" | "IMAGE"

interface HotspotAd {
  id: number
  name: string
  media_url: string
  media_type: MediaType
  slides: { id: number; url: string; file_size_mb: number }[]
  file_size_mb: number
  target_url: string
  reward_enabled: boolean
  reward_minutes: number
  is_active: boolean
  priority: number
  impressions: number
  completions: number
  /** Completion rate: completions / impressions, in percent. */
  ctr: number
  created_at: string
}

function SlideThumb({ src, file, onRemove }: { src?: string; file?: File; onRemove: () => void }) {
  const objectUrl = useObjectUrl(file ?? null)
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src || objectUrl || ""} alt="" className="h-full w-full object-cover" />
      <button type="button" onClick={onRemove} aria-label="Remove image" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white"><X className="h-3.5 w-3.5" /></button>
    </div>
  )
}

interface StorageInfo {
  used_mb: number
  total_mb: number
  available_mb: number
  percentage: number
}

type StatusFilter = "all" | "live" | "paused"

const EMPTY_FORM = {
  name: "",
  media_url: "",
  media_type: "VIDEO" as MediaType,
  target_url: "",
  reward_enabled: true,
  reward_minutes: 30,
  is_active: true,
  priority: 1,
}
type AdForm = typeof EMPTY_FORM
type FormErrors = Partial<Record<"name" | "media" | "media_url" | "target_url", string>>

const REWARD_PRESETS = [5, 15, 30, 60]
const ACCEPT: Record<MediaType, string> = {
  VIDEO: "video/mp4,video/webm",
  IMAGE: "image/jpeg,image/png,image/webp",
}
const FORMAT_LABEL: Record<MediaType, string> = { VIDEO: "MP4 or WebM", IMAGE: "JPG, PNG or WebP" }

// ── API helpers ──────────────────────────────────────────────────────────────

function getAdminToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("adminToken") || sessionStorage.getItem("adminToken")
}

function getApiBase(): string {
  if (typeof window === "undefined") return "http://127.0.0.1:8000/api/v1"
  const h = window.location.hostname
  if (h.endsWith(".localhost") || h === "localhost") return `http://${h}:8000/api/v1`
  return `${window.location.origin}/api/v1`
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAdminToken()
  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || err.detail || `Error ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

// ── Small helpers ────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${(n / 1000).toFixed(1)}K` : n.toLocaleString("en-KE")

const isHttpUrl = (v: string) => /^https?:\/\/\S+\.\S+/i.test(v.trim())

function rewardLabel(ad: Pick<HotspotAd, "reward_enabled" | "reward_minutes">) {
  if (!ad.reward_enabled || ad.reward_minutes <= 0) return null
  return ad.reward_minutes >= 60 && ad.reward_minutes % 60 === 0
    ? `${ad.reward_minutes / 60} hr free WiFi`
    : `${ad.reward_minutes} min free WiFi`
}

/** Object URL for a picked file, revoked when it changes. */
function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!file) { setUrl(null); return }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return url
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdsPage() {
  const perms = usePagePermissions("/admin/ads")
  const [ads, setAds] = useState<HotspotAd[]>([])
  const [storage, setStorage] = useState<StorageInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editAd, setEditAd] = useState<HotspotAd | null>(null)
  const [previewAd, setPreviewAd] = useState<HotspotAd | null>(null)
  const [deleteAd, setDeleteAd] = useState<HotspotAd | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [exportingId, setExportingId] = useState<number | null>(null)

  const refreshStorage = useCallback(async () => {
    try {
      setStorage(await apiRequest<StorageInfo>("/hotspot/admin/ads/storage/"))
    } catch {
      /* the storage meter is informational */
    }
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [adsData, storageData] = await Promise.all([
        apiRequest<HotspotAd[]>("/hotspot/admin/ads/"),
        apiRequest<StorageInfo>("/hotspot/admin/ads/storage/"),
      ])
      setAds(adsData)
      setStorage(storageData)
    } catch (e: any) {
      setError(e.message || "Could not load ads")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const counts = useMemo(() => ({
    all: ads.length,
    live: ads.filter((a) => a.is_active).length,
    paused: ads.filter((a) => !a.is_active).length,
  }), [ads])

  const visibleAds = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ads
      .filter((a) => (status === "all" ? true : status === "live" ? a.is_active : !a.is_active))
      .filter((a) => !q || a.name.toLowerCase().includes(q))
      .sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.priority - b.priority || a.name.localeCompare(b.name))
  }, [ads, query, status])

  const totals = useMemo(() => {
    const impressions = ads.reduce((s, a) => s + a.impressions, 0)
    const completions = ads.reduce((s, a) => s + a.completions, 0)
    return { impressions, completions, rate: impressions ? Math.round((completions / impressions) * 1000) / 10 : 0 }
  }, [ads])

  const openCreate = () => { setEditAd(null); setDrawerOpen(true) }
  const openEdit = (ad: HotspotAd) => { setEditAd(ad); setDrawerOpen(true) }

  const handleSaved = (saved: HotspotAd, created: boolean) => {
    setAds((prev) => (created ? [saved, ...prev] : prev.map((a) => (a.id === saved.id ? saved : a))))
    refreshStorage()
    setDrawerOpen(false)
    toast.success(
      created
        ? saved.is_active ? `“${saved.name}” is live on your captive portal` : `“${saved.name}” saved as paused`
        : "Changes saved",
    )
  }

  const handleToggleActive = async (ad: HotspotAd) => {
    setTogglingId(ad.id)
    setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, is_active: !a.is_active } : a)))
    try {
      const updated = await apiRequest<{ id: number; is_active: boolean }>(
        `/hotspot/admin/ads/${ad.id}/toggle-active/`, { method: "POST" },
      )
      setAds((prev) => prev.map((a) => (a.id === updated.id ? { ...a, is_active: updated.is_active } : a)))
      toast.success(updated.is_active ? `“${ad.name}” is live` : `“${ad.name}” paused`)
    } catch (e: any) {
      setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, is_active: ad.is_active } : a)))
      toast.error(e.message || "Could not change the ad status")
    } finally {
      setTogglingId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteAd) return
    setDeleting(true)
    try {
      await apiRequest(`/hotspot/admin/ads/${deleteAd.id}/`, { method: "DELETE" })
      setAds((prev) => prev.filter((a) => a.id !== deleteAd.id))
      refreshStorage()
      toast.success(`“${deleteAd.name}” deleted`)
      setDeleteAd(null)
    } catch (e: any) {
      toast.error(e.message || "Could not delete the ad")
    } finally {
      setDeleting(false)
    }
  }

  const handleExportReport = async (ad: HotspotAd) => {
    setExportingId(ad.id)
    try {
      await adminApi.downloadFile(`/hotspot/admin/ads/${ad.id}/report-pdf/`, `ad-report-${ad.id}.pdf`)
      toast.success("Ad report downloaded")
    } catch (e: any) {
      toast.error(e.message || "Failed to export report")
    } finally {
      setExportingId(null)
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Captive portal ads</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Show video or image ads on your hotspot login page, and reward viewers with free WiFi for watching.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={loadData} disabled={loading} aria-label="Refresh ads" title="Refresh">
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          {perms.canAdd && (
            <Button onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" />
              New ad
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground">Couldn&apos;t load your ads</p>
            <p className="text-muted-foreground">{error}</p>
          </div>
          <Button variant="outline" size="sm" onClick={loadData}>Try again</Button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Impressions" value={loading ? null : fmt(totals.impressions)} hint="Times an ad was shown" icon={<Eye />} accent="var(--primary)" />
        <StatTile
          label="Completions"
          value={loading ? null : fmt(totals.completions)}
          hint={totals.impressions ? `${totals.rate}% watched to the end` : "Watched to the end"}
          icon={<CheckCircle2 />}
          accent="var(--success, #16a34a)"
        />
        <StatTile
          label="Live ads"
          value={loading ? null : `${counts.live}`}
          hint={loading ? "" : counts.all ? `of ${counts.all} in your library` : "None yet"}
          icon={<Megaphone />}
          accent="var(--chart-2)"
        />
        <StorageTile storage={storage} loading={loading && !storage} />
      </div>

      {/* Library */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filter by status" className="inline-flex w-fit items-center gap-1 rounded-lg bg-muted p-1">
            {([
              ["all", "All"],
              ["live", "Live"],
              ["paused", "Paused"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={status === id}
                onClick={() => setStatus(id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  status === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                <span className="tabular-nums text-muted-foreground">{counts[id]}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ads"
              aria-label="Search ads"
              className="pl-9 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => <AdCardSkeleton key={i} />)}
          </div>
        ) : ads.length === 0 && !error ? (
          <EmptyLibrary canAdd={perms.canAdd} onCreate={openCreate} />
        ) : visibleAds.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-14 text-center">
            <Search className="mb-3 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No ads match</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another search or status.</p>
            <Button variant="ghost" size="sm" className="mt-3" onClick={() => { setQuery(""); setStatus("all") }}>
              Clear filters
            </Button>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleAds.map((ad) => (
              <AdCard
                key={ad.id}
                ad={ad}
                perms={perms}
                toggling={togglingId === ad.id}
                exporting={exportingId === ad.id}
                onToggle={() => handleToggleActive(ad)}
                onEdit={() => openEdit(ad)}
                onPreview={() => setPreviewAd(ad)}
                onExport={() => handleExportReport(ad)}
                onDelete={() => setDeleteAd(ad)}
              />
            ))}
          </ul>
        )}
      </section>

      <AdDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        ad={editAd}
        storage={storage}
        onSaved={handleSaved}
      />

      <PreviewDialog
        ad={previewAd}
        onClose={() => setPreviewAd(null)}
        exporting={!!previewAd && exportingId === previewAd.id}
        onExport={() => previewAd && handleExportReport(previewAd)}
        canExport={perms.canViewDetails}
      />

      <AlertDialog open={!!deleteAd} onOpenChange={(v) => { if (!v && !deleting) setDeleteAd(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteAd?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The ad stops showing on your captive portal straight away and its file is removed
              {deleteAd?.file_size_mb ? `, freeing ${deleteAd.file_size_mb.toFixed(1)} MB` : ""}. Its stats are lost.
              This can&apos;t be undone. To stop it for now, pause it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep ad</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); confirmDelete() }}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Delete ad
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ── Summary tiles ────────────────────────────────────────────────────────────

function StatTile({
  label, value, hint, icon, accent,
}: { label: string; value: string | null; hint: string; icon: React.ReactNode; accent: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border/70 bg-card p-4 shadow-sm" style={{ ["--tile" as string]: accent }}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[var(--tile)] opacity-80" />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--tile)_13%,transparent)] text-[color:var(--tile)] [&_svg]:h-4 [&_svg]:w-4">
          {icon}
        </span>
      </div>
      {value === null ? (
        <Skeleton className="mt-3 h-8 w-20 bg-muted" />
      ) : (
        <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground sm:text-[28px]">{value}</p>
      )}
      <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

function storageTone(pct: number) {
  return pct > 85 ? "var(--destructive)" : pct > 65 ? "var(--warning, #f59e0b)" : "var(--success, #16a34a)"
}

function StorageTile({ storage, loading }: { storage: StorageInfo | null; loading: boolean }) {
  const pct = storage ? Math.min(100, Math.max(0, storage.percentage)) : 0
  const tone = storageTone(pct)
  return (
    <div className="relative overflow-hidden rounded-xl border border-border/70 bg-card p-4 shadow-sm" style={{ ["--tile" as string]: tone }}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[var(--tile)] opacity-80" />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">Storage</p>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--tile)_13%,transparent)] text-[color:var(--tile)]">
          <HardDrive className="h-4 w-4" />
        </span>
      </div>
      {loading || !storage ? (
        <>
          <Skeleton className="mt-3 h-8 w-24 bg-muted" />
          <Skeleton className="mt-2 h-1.5 w-full bg-muted" />
        </>
      ) : (
        <>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground sm:text-[28px]">
            {storage.available_mb.toFixed(0)}
            <span className="ml-1 text-sm font-medium text-muted-foreground">MB free</span>
          </p>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-label="Ad storage used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
          >
            <div className="h-full rounded-full bg-[var(--tile)] transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className={cn("mt-1.5 truncate text-xs", pct > 85 ? "font-medium text-destructive" : "text-muted-foreground")}>
            {pct > 85 ? "Almost full. Delete paused ads to free space." : `${storage.used_mb.toFixed(1)} of ${storage.total_mb} MB used`}
          </p>
        </>
      )}
    </div>
  )
}

// ── Ad card ──────────────────────────────────────────────────────────────────

function MediaThumb({ ad, className }: { ad: Pick<HotspotAd, "media_url" | "media_type" | "name">; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!ad.media_url || failed) {
    return (
      <div className={cn("grid place-items-center bg-muted text-muted-foreground", className)}>
        {ad.media_type === "VIDEO" ? <Film className="h-8 w-8 opacity-50" /> : <ImageIcon className="h-8 w-8 opacity-50" />}
      </div>
    )
  }
  return ad.media_type === "IMAGE" ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={ad.media_url} alt="" loading="lazy" onError={() => setFailed(true)} className={cn("object-cover", className)} />
  ) : (
    <video
      src={`${ad.media_url}#t=0.5`}
      muted
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      className={cn("bg-black object-cover", className)}
    />
  )
}

function AdCard({
  ad, perms, toggling, exporting, onToggle, onEdit, onPreview, onExport, onDelete,
}: {
  ad: HotspotAd
  perms: ReturnType<typeof usePagePermissions>
  toggling: boolean
  exporting: boolean
  onToggle: () => void
  onEdit: () => void
  onPreview: () => void
  onExport: () => void
  onDelete: () => void
}) {
  const reward = rewardLabel(ad)
  const rate = Math.max(0, Math.min(100, ad.ctr || 0))
  return (
    <li
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-200 hover:shadow-md",
        ad.is_active ? "border-border/70" : "border-dashed border-border",
      )}
    >
      <button
        type="button"
        onClick={onPreview}
        disabled={!perms.canViewDetails}
        aria-label={`Preview ${ad.name}`}
        className="relative block aspect-video w-full overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default"
      >
        <MediaThumb ad={ad} className={cn("h-full w-full transition-transform duration-300 group-hover:scale-[1.02]", !ad.is_active && "grayscale-[60%] opacity-80")} />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" />
        <span
          className={cn(
            "absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold backdrop-blur",
            ad.is_active ? "bg-emerald-500/90 text-white" : "bg-black/55 text-white/90",
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", ad.is_active ? "bg-white animate-pulse motion-reduce:animate-none" : "bg-white/60")} />
          {ad.is_active ? "Live" : "Paused"}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
          {ad.media_type === "VIDEO" ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
          {ad.media_type === "VIDEO" ? "Video" : "Image"}
        </span>
        {ad.media_type === "VIDEO" && ad.media_url && (
          <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black opacity-90 shadow-lg transition-transform group-hover:scale-105">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        )}
        {reward && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
            <Gift className="h-3 w-3" />
            {reward}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-foreground" title={ad.name}>{ad.name}</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              Priority {ad.priority}
              {ad.file_size_mb > 0 && ` · ${ad.file_size_mb.toFixed(1)} MB`}
              {ad.target_url && " · Links out"}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-2 -mt-1 h-8 w-8 shrink-0" aria-label={`More actions for ${ad.name}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {perms.canViewDetails && (
                <DropdownMenuItem onClick={onPreview}><Eye className="mr-2 h-4 w-4" />Preview</DropdownMenuItem>
              )}
              {perms.canEdit && (
                <DropdownMenuItem onClick={onEdit}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
              )}
              {perms.canViewDetails && (
                <DropdownMenuItem onClick={onExport} disabled={exporting}>
                  {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                  Download report
                </DropdownMenuItem>
              )}
              {ad.target_url && (
                <DropdownMenuItem asChild>
                  <a href={ad.target_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />Open link
                  </a>
                </DropdownMenuItem>
              )}
              {perms.canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" />Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Metric label="Shown" value={fmt(ad.impressions)} />
          <Metric label="Completed" value={fmt(ad.completions)} />
          <Metric label="Completion" value={`${rate}%`} />
        </dl>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-[var(--success,#16a34a)] transition-[width] duration-500" style={{ width: `${rate}%` }} />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
          <label className={cn("flex items-center gap-2 text-sm", perms.canEdit ? "cursor-pointer" : "cursor-default")}>
            <Switch
              checked={ad.is_active}
              onCheckedChange={onToggle}
              disabled={!perms.canEdit || toggling}
              aria-label={ad.is_active ? `Pause ${ad.name}` : `Publish ${ad.name}`}
            />
            <span className="font-medium text-foreground">{ad.is_active ? "Showing" : "Paused"}</span>
          </label>
          {perms.canEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit} className="h-8">
              <Pencil className="mr-1.5 h-3.5 w-3.5" />
              Edit
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 px-2 py-2">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  )
}

function AdCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-sm">
      <Skeleton className="aspect-video w-full rounded-none bg-muted" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-2/3 bg-muted" />
        <Skeleton className="h-3 w-1/3 bg-muted" />
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 bg-muted" />)}
        </div>
        <Skeleton className="h-8 w-full bg-muted" />
      </div>
    </div>
  )
}

function EmptyLibrary({ canAdd, onCreate }: { canAdd: boolean; onCreate: () => void }) {
  const steps = [
    { icon: Upload, title: "Upload a creative", body: "A short video or an image from you or an advertiser." },
    { icon: Gift, title: "Pick a reward", body: "Customers get free minutes for watching to the end." },
    { icon: Megaphone, title: "Go live", body: "It shows on your hotspot login page straight away." },
  ]
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
        <Megaphone className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-foreground">Run your first ad</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        Earn from local businesses, or promote your own packages, on the page every hotspot customer sees.
      </p>
      <ol className="mx-auto mt-8 grid max-w-3xl gap-4 text-left sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-lg border border-border/70 bg-background p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">{i + 1}</span>
              <s.icon className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">{s.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.body}</p>
          </li>
        ))}
      </ol>
      {canAdd && (
        <Button className="mt-8" onClick={onCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          Create your first ad
        </Button>
      )}
    </div>
  )
}

// ── Create / edit drawer ─────────────────────────────────────────────────────

function AdDrawer({
  open, onOpenChange, ad, storage, onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  ad: HotspotAd | null
  storage: StorageInfo | null
  onSaved: (ad: HotspotAd, created: boolean) => void
}) {
  const [form, setForm] = useState<AdForm>(EMPTY_FORM)
  const [file, setFile] = useState<File | null>(null)
  const [slideFiles, setSlideFiles] = useState<File[]>([])
  const [removedSlides, setRemovedSlides] = useState<number[]>([])
  const slideInput = useRef<HTMLInputElement>(null)
  const [useLink, setUseLink] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const filePreview = useObjectUrl(file)

  // Reset whenever the drawer opens for a new or different ad.
  useEffect(() => {
    if (!open) return
    setForm(ad ? {
      name: ad.name,
      media_url: ad.media_url || "",
      media_type: ad.media_type,
      target_url: ad.target_url || "",
      reward_enabled: ad.reward_enabled,
      reward_minutes: ad.reward_minutes || 30,
      is_active: ad.is_active,
      priority: ad.priority,
    } : EMPTY_FORM)
    setFile(null)
    setSlideFiles([])
    setRemovedSlides([])
    setUseLink(false)
    setErrors({})
    setSaveError(null)
  }, [open, ad])

  const set = <K extends keyof AdForm>(key: K, value: AdForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key === "media_url" ? "media_url" : key]: undefined, ...(key === "media_url" ? { media: undefined } : {}) }))
  }

  const available = (storage?.available_mb ?? Infinity) + (ad?.file_size_mb || 0)

  const pickFile = (picked: File | undefined | null) => {
    if (!picked) return
    const isVideo = picked.type.startsWith("video/")
    const isImage = picked.type.startsWith("image/")
    if (!isVideo && !isImage) {
      setErrors((e) => ({ ...e, media: `That file type isn't supported. Use ${FORMAT_LABEL[form.media_type]}.` }))
      return
    }
    const mb = picked.size / (1024 * 1024)
    if (mb > available) {
      setErrors((e) => ({ ...e, media: `This file is ${mb.toFixed(1)} MB but only ${available.toFixed(1)} MB is free. Delete paused ads or use a smaller file.` }))
      return
    }
    setFile(picked)
    setForm((f) => ({ ...f, media_type: isVideo ? "VIDEO" : "IMAGE" }))
    setErrors((e) => ({ ...e, media: undefined }))
  }

  const existingMedia = ad && !file && !useLink && form.media_url === ad.media_url && ad.media_url
  const hasMedia = !!file || (useLink ? !!form.media_url.trim() : !!existingMedia || !!form.media_url.trim())

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!form.name.trim()) next.name = "Give the ad a name so you can find it later."
    if (!hasMedia) next.media = "Upload a file or paste a link to one."
    if (useLink && form.media_url.trim() && !isHttpUrl(form.media_url)) next.media_url = "Enter a full link starting with https://"
    if (form.target_url.trim() && !isHttpUrl(form.target_url)) next.target_url = "Enter a full link starting with https://"
    return next
  }

  const handleSave = async () => {
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) {
      if (found.name) nameInput.current?.focus()
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      const fd = new FormData()
      fd.append("name", form.name.trim())
      fd.append("media_type", form.media_type)
      fd.append("target_url", form.target_url.trim())
      fd.append("reward_enabled", String(form.reward_enabled))
      fd.append("reward_minutes", String(form.reward_enabled ? form.reward_minutes : 0))
      fd.append("is_active", String(form.is_active))
      fd.append("priority", String(form.priority))
      if (file) fd.append("media_file", file)
      else if (form.media_url.trim()) fd.append("media_url", form.media_url.trim())
      if (!form.reward_enabled) slideFiles.forEach((f) => fd.append("slides", f))
      removedSlides.forEach((id) => fd.append("remove_slides", String(id)))

      if (ad) {
        const mediaChanged = !!file || form.media_url.trim() !== (ad.media_url || "") || slideFiles.length > 0 || removedSlides.length > 0
        const updated = await apiRequest<HotspotAd>(`/hotspot/admin/ads/${ad.id}/`, {
          method: "PATCH",
          body: mediaChanged ? fd : JSON.stringify({
            name: form.name.trim(),
            target_url: form.target_url.trim(),
            reward_enabled: form.reward_enabled,
            reward_minutes: form.reward_enabled ? form.reward_minutes : 0,
            is_active: form.is_active,
            priority: form.priority,
          }),
        })
        onSaved(updated, false)
      } else {
        const created = await apiRequest<HotspotAd>("/hotspot/admin/ads/", { method: "POST", body: fd })
        onSaved(created, true)
      }
    } catch (e: any) {
      setSaveError(e.message || "Could not save the ad")
    } finally {
      setSaving(false)
    }
  }

  const previewSrc = filePreview || (existingMedia ? ad!.media_url : useLink && isHttpUrl(form.media_url) ? form.media_url : null)
  const previewType: MediaType = file ? (file.type.startsWith("video/") ? "VIDEO" : "IMAGE") : form.media_type

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!saving) onOpenChange(v) }}>
      <SheetContent variant="panel" size="lg" onOpenAutoFocus={(e) => { e.preventDefault(); nameInput.current?.focus() }}>
        <SheetHeader icon={<Megaphone />}>
          <SheetTitle>{ad ? "Edit ad" : "Create ad"}</SheetTitle>
          <SheetDescription>
            {ad ? "Changes show on your captive portal as soon as you save." : "Shown on your hotspot login page before customers connect."}
          </SheetDescription>
        </SheetHeader>

        <SheetBody>
          {saveError && (
            <div role="alert" className="mb-5 flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* 1. Creative */}
          <SheetSection title="Creative" description="What customers see on the login page.">
            <Field id="ad-name" label="Ad name" error={errors.name} required>
              <Input
                id="ad-name"
                ref={nameInput}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Mama Mboga December promo"
                aria-invalid={!!errors.name}
                maxLength={120}
              />
            </Field>

            <div className="space-y-2">
              <Label>Format</Label>
              <div role="radiogroup" aria-label="Ad format" className="grid grid-cols-2 gap-2">
                {(["VIDEO", "IMAGE"] as const).map((t) => {
                  const selected = form.media_type === t
                  const Icon = t === "VIDEO" ? Film : ImageIcon
                  return (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={!!file}
                      onClick={() => set("media_type", t)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
                        selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                        file && !selected && "opacity-50",
                      )}
                    >
                      <span className={cn("grid h-9 w-9 place-items-center rounded-md", selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-medium text-foreground">{t === "VIDEO" ? "Video" : "Image"}</span>
                        <span className="block text-xs text-muted-foreground">{FORMAT_LABEL[t]}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor={useLink ? "ad-media-url" : undefined}>{useLink ? "Media link" : "Media file"}</Label>
                <button
                  type="button"
                  onClick={() => { setUseLink((v) => !v); setErrors((e) => ({ ...e, media: undefined, media_url: undefined })) }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  {useLink ? <><Upload className="h-3 w-3" />Upload a file instead</> : <><Link2 className="h-3 w-3" />Use a link instead</>}
                </button>
              </div>

              {useLink ? (
                <Field id="ad-media-url" error={errors.media_url || errors.media} hint={`A direct link to a ${form.media_type === "VIDEO" ? "video" : "image"} file. It doesn't use your storage.`}>
                  <Input
                    id="ad-media-url"
                    type="url"
                    inputMode="url"
                    value={form.media_url}
                    onChange={(e) => set("media_url", e.target.value)}
                    placeholder="https://cdn.example.com/ad.mp4"
                    aria-invalid={!!(errors.media_url || errors.media)}
                  />
                </Field>
              ) : previewSrc ? (
                <div className="overflow-hidden rounded-xl border border-border">
                  <div className="relative aspect-video bg-black">
                    {previewType === "VIDEO" ? (
                      <video src={previewSrc} controls playsInline className="h-full w-full object-contain" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewSrc} alt="Ad preview" className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 bg-muted/40 px-3 py-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[color:var(--success,#16a34a)]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{file ? file.name : "Current media"}</p>
                      <p className="text-xs text-muted-foreground">
                        {file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : ad?.file_size_mb ? `${ad.file_size_mb.toFixed(1)} MB` : "Linked file"}
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" className="h-8" onClick={() => fileInput.current?.click()}>
                      Replace
                    </Button>
                    {file && (
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setFile(null)} aria-label="Remove file">
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]) }}
                  aria-invalid={!!errors.media}
                  aria-describedby="ad-media-help"
                  className={cn(
                    "flex w-full flex-col items-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    dragging ? "border-primary bg-primary/5" : errors.media ? "border-destructive/50 bg-destructive/5" : "border-border hover:border-primary/50 hover:bg-muted/40",
                  )}
                >
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-primary">
                    <Upload className="h-5 w-5" />
                  </span>
                  <span className="mt-3 text-sm font-medium text-foreground">
                    {dragging ? "Drop to upload" : <>Drag a file here or <span className="text-primary">browse</span></>}
                  </span>
                  <span id="ad-media-help" className="mt-1 text-xs text-muted-foreground">
                    {FORMAT_LABEL[form.media_type]}
                    {storage && ` · up to ${available.toFixed(0)} MB free`}
                  </span>
                </button>
              )}
              {!useLink && errors.media && <FieldError>{errors.media}</FieldError>}
              <input
                ref={fileInput}
                type="file"
                accept={`${ACCEPT.VIDEO},${ACCEPT.IMAGE}`}
                className="hidden"
                onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = "" }}
              />
            </div>
            {!form.reward_enabled && (
              <div className="space-y-2">
                <Label>Banner slideshow</Label>
                <p className="text-xs text-muted-foreground">No reward: this shows as a banner at the top of the portal for as long as it is live. Add more images to make it a slideshow (max 10 images in total).</p>
                <div className="grid grid-cols-3 gap-2">
                  {(ad?.slides ?? []).filter((s) => !removedSlides.includes(s.id)).map((s) => <SlideThumb key={s.id} src={s.url} onRemove={() => setRemovedSlides((r) => [...r, s.id])} />)}
                  {slideFiles.map((f, idx) => <SlideThumb key={`${f.name}-${idx}`} file={f} onRemove={() => setSlideFiles((arr) => arr.filter((_, k) => k !== idx))} />)}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => slideInput.current?.click()}><Plus className="mr-1.5 h-4 w-4" />Add images</Button>
                <input ref={slideInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"))
                  setSlideFiles((arr) => [...arr, ...picked])
                  e.target.value = ""
                }} />
              </div>
            )}
          </SheetSection>

          {/* 2. Reward */}
          <SheetSection
            title="Free WiFi reward"
            description="Customers who watch to the end get free internet time."
            action={
              <Switch
                checked={form.reward_enabled}
                onCheckedChange={(v) => set("reward_enabled", v)}
                aria-label="Give a free WiFi reward"
              />
            }
          >
            {form.reward_enabled ? (
              <div className="space-y-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted-foreground">Reward</span>
                  <span className="flex items-center gap-1.5 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    <Clock className="h-4 w-4" />
                    {form.reward_minutes} min
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {REWARD_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => set("reward_minutes", m)}
                      aria-pressed={form.reward_minutes === m}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        form.reward_minutes === m
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-border bg-background text-foreground hover:bg-muted",
                      )}
                    >
                      {m === 60 ? "1 hour" : `${m} min`}
                    </button>
                  ))}
                </div>
                <Slider
                  min={5}
                  max={60}
                  step={5}
                  value={[form.reward_minutes]}
                  onValueChange={([v]) => set("reward_minutes", v)}
                  aria-label="Reward minutes"
                />
                <p className="text-xs text-muted-foreground">
                  Longer rewards get more people to watch, but give away more airtime.
                </p>
              </div>
            ) : (
              <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                No reward. The ad shows, and customers can skip straight to buying a package.
              </p>
            )}
          </SheetSection>

          {/* 3. Delivery */}
          <SheetSection title="Delivery" description="Where it links to and how often it shows.">
            <Field id="ad-target" label="Click-through link" optional error={errors.target_url} hint="Where customers go if they tap the ad.">
              <Input
                id="ad-target"
                type="url"
                inputMode="url"
                value={form.target_url}
                onChange={(e) => set("target_url", e.target.value)}
                placeholder="https://advertiser.co.ke"
                aria-invalid={!!errors.target_url}
              />
            </Field>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Priority</Label>
                <span className="text-xs text-muted-foreground">1 shows first</span>
              </div>
              <div role="radiogroup" aria-label="Priority" className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={form.priority === p}
                    onClick={() => set("priority", p)}
                    className={cn(
                      "h-9 rounded-md border text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      form.priority === p ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted",
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-border p-4">
              <span>
                <span className="block text-sm font-medium text-foreground">{form.is_active ? "Publish when saved" : "Save as paused"}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {form.is_active ? "It starts showing on the captive portal straight away." : "You can switch it on later from the ad library."}
                </span>
              </span>
              <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} aria-label="Publish when saved" />
            </label>
          </SheetSection>
        </SheetBody>

        <SheetFooter className="sm:justify-between">
          <p className="hidden text-xs text-muted-foreground sm:block">
            {storage ? `${storage.available_mb.toFixed(1)} MB storage free` : ""}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="min-w-[8.5rem]">
              {saving ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{file ? "Uploading…" : "Saving…"}</>
              ) : ad ? "Save changes" : form.is_active ? "Create and publish" : "Create ad"}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function Field({
  id, label, hint, error, required, optional, children,
}: {
  id: string
  label?: string
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      {label && (
        <Label htmlFor={id} className="flex items-center gap-1">
          {label}
          {required && <span className="text-destructive" aria-hidden>*</span>}
          {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
        </Label>
      )}
      {children}
      {error ? <FieldError>{error}</FieldError> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-destructive">
      <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  )
}

// ── Preview dialog ───────────────────────────────────────────────────────────

function PreviewDialog({
  ad, onClose, exporting, onExport, canExport,
}: {
  ad: HotspotAd | null
  onClose: () => void
  exporting: boolean
  onExport: () => void
  canExport: boolean
}) {
  const reward = ad ? rewardLabel(ad) : null
  return (
    <Dialog open={!!ad} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
        {ad && (
          <>
            <div className="relative aspect-video bg-black">
              {ad.media_type === "VIDEO" ? (
                <video src={ad.media_url} controls autoPlay muted playsInline className="h-full w-full object-contain" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ad.media_url} alt={ad.name} className="h-full w-full object-contain" />
              )}
            </div>
            <div className="space-y-4 p-6">
              <DialogHeader className="text-left">
                <DialogTitle className="pr-6">{ad.name}</DialogTitle>
                <DialogDescription>
                  {ad.is_active ? "Live" : "Paused"} · {ad.media_type === "VIDEO" ? "Video" : "Image"} · Priority {ad.priority}
                  {reward && ` · ${reward}`}
                </DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <Metric label="Shown" value={fmt(ad.impressions)} />
                <Metric label="Completed" value={fmt(ad.completions)} />
                <Metric label="Completion" value={`${ad.ctr || 0}%`} />
              </dl>
              {ad.target_url && (
                <a
                  href={ad.target_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 truncate rounded-lg border border-border px-3 py-2 text-sm text-primary hover:bg-muted"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  <span className="truncate">{ad.target_url}</span>
                </a>
              )}
            </div>
            <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {canExport && (
                <Button onClick={onExport} disabled={exporting}>
                  {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                  Download report
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
