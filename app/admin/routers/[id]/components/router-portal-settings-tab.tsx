"use client"

import React, { useState, useEffect, useCallback } from "react"
import {
  Palette,
  Save,
  Loader2,
  CheckCircle2,
  Phone,
  Megaphone,
  Eye,
  Wifi,
  Globe,
  Moon,
  Sparkles,
  Minimize2,
  Zap,
  Building2,
  Layers,
  Type,
  AlertCircle,
  ImageIcon,
  Upload,
  X,
  Gauge,
  ChevronDown,
  CircleDot,
  Waves,
  ExternalLink,
  Plane,
  MessageCircle,
  Store,
  Gift,
  Snowflake,
  PartyPopper,
  NotebookPen,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { adminApi } from "@/lib/admin-api"
import { APPEARANCE_FONTS, type AppearanceFont } from "@/lib/appearance-fonts"
import { SignaturePortalPreview, SIGNATURE_TEMPLATE_IDS } from "./signature-portal-preview"
import { LivePortalFrame } from "./live-portal-frame"
import {
  HolidaySchedulePicker,
  defaultHolidayWindow,
  holidayWindowState,
  type HolidayWindow,
} from "@/components/settings/holiday-schedule-picker"
import { formatRange, type Season, type SeasonalPresetId } from "@/lib/seasonal-schedule"
import { cn } from "@/lib/utils"

// ==========================================
// TEMPLATE DEFINITIONS
// ==========================================

interface TemplateOption {
  id: number
  name: string
  description: string
  icon: React.ReactNode
  preview: {
    bg: string
    card: string
    accent: string
    text: string
  }
}

const TEMPLATES: TemplateOption[] = [
  {
    id: 1,
    name: "Classic",
    description: "Clean white card with blue accent — professional and familiar",
    icon: <Globe className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-blue-50 to-indigo-100",
      card: "bg-white",
      accent: "bg-primary",
      text: "text-primary",
    },
  },
  {
    id: 2,
    name: "Dark Mode",
    description: "Sleek dark theme with cyan accents — modern & easy on the eyes",
    icon: <Moon className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-gray-900 to-gray-800",
      card: "bg-gray-800",
      accent: "bg-cyan-500",
      text: "text-cyan-400",
    },
  },
  {
    id: 3,
    name: "Gradient",
    description: "Bold gradient background with vibrant colours",
    icon: <Palette className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-purple-600 to-pink-500",
      card: "bg-white/90 backdrop-blur",
      accent: "bg-purple-600",
      text: "text-purple-600",
    },
  },
  {
    id: 4,
    name: "Minimal",
    description: "Ultra-clean layout with generous white-space",
    icon: <Minimize2 className="w-5 h-5" />,
    preview: {
      bg: "bg-gray-50",
      card: "bg-white",
      accent: "bg-gray-900",
      text: "text-gray-900",
    },
  },
  {
    id: 5,
    name: "Vibrant",
    description: "Colourful and playful — perfect for cafés & public spaces",
    icon: <Zap className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-amber-400 to-orange-500",
      card: "bg-white",
      accent: "bg-warning",
      text: "text-warning",
    },
  },
  {
    id: 6,
    name: "Corporate",
    description: "Professional and muted — ideal for offices & hotels",
    icon: <Building2 className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-slate-100 to-slate-200",
      card: "bg-white",
      accent: "bg-slate-700",
      text: "text-slate-700",
    },
  },
  {
    id: 7,
    name: "Glass",
    description: "Frosted glass-morphism with soft blur effects",
    icon: <Layers className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-teal-400 to-blue-500",
      card: "bg-white/20 backdrop-blur-lg",
      accent: "bg-white",
      text: "text-white",
    },
  },
  {
    id: 8,
    name: "Neon Noir",
    description: "Dark background with electric neon accents — gaming café vibes",
    icon: <Zap className="w-5 h-5" />,
    preview: {
      bg: "bg-gray-950",
      card: "bg-gray-900 border border-violet-500/30",
      accent: "bg-violet-500",
      text: "text-violet-400",
    },
  },
  {
    id: 9,
    name: "Safari Warmth",
    description: "Earthy terracotta tones — warm, welcoming, local feel",
    icon: <Globe className="w-5 h-5" />,
    preview: {
      bg: "bg-warning/10",
      card: "bg-white",
      accent: "bg-amber-700",
      text: "text-warning",
    },
  },
  {
    id: 10,
    name: "Ocean Breeze",
    description: "Crisp coastal teal with white sand — resort & hotel ready",
    icon: <Wifi className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-b from-sky-400 to-teal-500",
      card: "bg-white/95",
      accent: "bg-teal-500",
      text: "text-teal-600",
    },
  },
  {
    id: 11,
    name: "Midnight Luxury",
    description: "Deep navy with gold accents — premium hotels & lounges",
    icon: <Building2 className="w-5 h-5" />,
    preview: {
      bg: "bg-slate-900",
      card: "bg-slate-800 border border-warning/20",
      accent: "bg-warning",
      text: "text-warning",
    },
  },
  {
    id: 12,
    name: "Blossom",
    description: "Soft pink & mint — salons, boutiques, feminine spaces",
    icon: <Sparkles className="w-5 h-5" />,
    preview: {
      bg: "bg-pink-50",
      card: "bg-white",
      accent: "bg-pink-400",
      text: "text-pink-500",
    },
  },
  {
    id: 13,
    name: "Neumorphic",
    description: "Soft, embossed clock-app style — light grey with pillowy shadows",
    icon: <Gauge className="w-5 h-5" />,
    preview: {
      bg: "bg-[#e6e9f0]",
      card: "bg-[#e6e9f0] shadow-[inset_2px_2px_4px_#c2c8d6,inset_-2px_-2px_4px_#ffffff]",
      accent: "bg-slate-700",
      text: "text-slate-700",
    },
  },
  {
    id: 14,
    name: "Brutalist Sun",
    description: "Neo brutalist yellow with black outlines and punchy poster energy",
    icon: <Zap className="w-5 h-5" />,
    preview: {
      bg: "bg-[#f8e637]",
      card: "bg-[#fff7d1] border-4 border-black shadow-[6px_6px_0_#111]",
      accent: "bg-black",
      text: "text-black",
    },
  },
  {
    id: 15,
    name: "Brutalist Ink",
    description: "Neo brutalist monochrome with high contrast and sharp structure",
    icon: <Type className="w-5 h-5" />,
    preview: {
      bg: "bg-white",
      card: "bg-white border-4 border-black shadow-[6px_6px_0_#f43f5e]",
      accent: "bg-[#f43f5e]",
      text: "text-black",
    },
  },
  {
    id: 16,
    name: "Cyber Orchid",
    description: "Retro cyberpunk glow with orchid, cyan, and midnight contrast",
    icon: <Sparkles className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-[#12071f] via-[#27105c] to-[#02121f]",
      card: "bg-[#12071f] border border-cyan-300/60 shadow-[0_0_18px_rgba(34,211,238,0.35)]",
      accent: "bg-fuchsia-400",
      text: "text-cyan-300",
    },
  },
  {
    id: 17,
    name: "Retro Terminal",
    description: "Cyber terminal look with phosphor green, grid lines, and command-center feel",
    icon: <Gauge className="w-5 h-5" />,
    preview: {
      bg: "bg-[#02130a]",
      card: "bg-[#031f10] border border-lime-400/70 shadow-[0_0_18px_rgba(132,204,22,0.28)]",
      accent: "bg-lime-400",
      text: "text-lime-300",
    },
  },
  {
    id: 18,
    name: "Bubbles",
    description: "Blush page with big pastel circle plans in two staggered columns, plum for the chosen plan, and voucher / receipt / login links on top",
    icon: <CircleDot className="w-5 h-5" />,
    preview: {
      bg: "bg-[#fdeef1]",
      card: "bg-[#FDDCC4]",
      accent: "bg-[#7B1E57]",
      text: "text-[#4A1235]",
    },
  },
  {
    id: 19,
    name: "Aurora Spotlight",
    description: "Night sky with drifting aurora light: customers tap a duration, see that plan large in a glowing card, then tap Connect (swipe to compare)",
    icon: <Waves className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-br from-[#050816] via-[#0f2a3a] to-[#2a1b57]",
      card: "bg-slate-950 border border-teal-300/40",
      accent: "bg-teal-400",
      text: "text-teal-300",
    },
  },
  {
    id: 20,
    name: "Boarding Pass",
    description: "Airport departures board header; every plan is a boarding pass from OFF to ON with the fare on a tear-off stub and a barcode",
    icon: <Plane className="w-5 h-5" />,
    preview: {
      bg: "bg-[#e7edf5]",
      card: "bg-white shadow-sm",
      accent: "bg-[#13294b]",
      text: "text-[#13294b]",
    },
  },
  {
    id: 21,
    name: "Chat Bundles",
    description: "The portal reads like a chat with your business: friendly bot messages, a tappable bundle list, a typing bubble, then a Pay button",
    icon: <MessageCircle className="w-5 h-5" />,
    preview: {
      bg: "bg-[#ece5dc]",
      card: "bg-white",
      accent: "bg-[#0f5e57]",
      text: "text-[#0f5e57]",
    },
  },
  {
    id: 22,
    name: "Wi-Fi Vending",
    description: "A playful vending machine: bundles on lit shelves with A1/B2 codes, a green LED display and a big VEND button",
    icon: <Store className="w-5 h-5" />,
    preview: {
      bg: "bg-[#fde8c8]",
      card: "bg-[#e8473d]",
      accent: "bg-amber-300",
      text: "text-[#b8261f]",
    },
  },
  {
    id: 23,
    name: "Advent Calendar",
    description: "Christmas: every plan is a numbered door on a festive calendar. Customers tap a door, it swings open to show the price, then they tap Get. Gentle snow falls behind",
    icon: <Gift className="w-5 h-5" />,
    preview: {
      bg: "bg-[#0d3b2c]",
      card: "bg-[#a5162f]",
      accent: "bg-[#f6d98b]",
      text: "text-[#fbe7b5]",
    },
  },
  {
    id: 24,
    name: "Silent Night",
    description: "Christmas: midnight blue and candle gold under falling snow, a glowing moon and a pine treeline. Works with Grid or List plans",
    icon: <Snowflake className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-b from-[#050a1c] to-[#13254d]",
      card: "bg-[#0a1430] border border-amber-200/20",
      accent: "bg-amber-300",
      text: "text-amber-100",
    },
  },
  {
    id: 25,
    name: "Midnight Countdown",
    description: "New Year: midnight indigo and champagne gold, fireworks bursting over a city skyline and a live countdown to midnight that turns into Happy New Year. Works with Grid or List plans",
    icon: <PartyPopper className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-b from-[#070a24] to-[#1b1350]",
      card: "bg-[#0c0f33] border border-[#e8c66a]/25",
      accent: "bg-[#e8c66a]",
      text: "text-[#f6e7b8]",
    },
  },
  {
    id: 26,
    name: "Resolutions",
    description: "New Year: plans are a ticked list on a ruled notepad of Wi-Fi resolutions for the new year. Customers tick a line, then tap Get. Sunrise colours with confetti falling behind",
    icon: <NotebookPen className="w-5 h-5" />,
    preview: {
      bg: "bg-gradient-to-b from-[#ffe3cf] to-[#fde4e8]",
      card: "bg-[#fffdf7]",
      accent: "bg-[#c2410c]",
      text: "text-[#1f2a44]",
    },
  },
]

// Themes grouped by how they lay out plans, so similar ones sit together
const CARD_GROUPS: { label: string; ids: number[] }[] = [
  { label: "Light", ids: [1, 4, 6, 9, 10, 12, 13] },
  { label: "Dark", ids: [2, 8, 11, 16, 17] },
  { label: "Bold", ids: [3, 5, 7, 14, 15] },
]
const OWN_LAYOUT_IDS = [18, 19, 20, 21, 22]
const CHRISTMAS_IDS = [23, 24]
const NEW_YEAR_IDS = [25, 26]
const HOLIDAY_IDS = [...NEW_YEAR_IDS, ...CHRISTMAS_IDS]
const HOLIDAY_SETS: { season: Season; label: string; ids: number[] }[] = [
  { season: "new-year", label: "New Year", ids: NEW_YEAR_IDS },
  { season: "christmas", label: "Christmas", ids: CHRISTMAS_IDS },
]
const seasonOfTemplate = (id: number): Season => (NEW_YEAR_IDS.includes(id) ? "new-year" : "christmas")
type ThemeGroup = "cards" | "own" | "christmas"

const THEME_GROUPS: { value: ThemeGroup; label: string; short: string; count: number; hint: string }[] = [
  { value: "cards", label: "Card themes", short: "Cards", count: CARD_GROUPS.reduce((n, g) => n + g.ids.length, 0), hint: "Plans as cards. Works with the Grid or List layout below." },
  { value: "own", label: "Own layouts", short: "Layouts", count: OWN_LAYOUT_IDS.length, hint: "Each one presents plans its own way (bubbles, tickets, chat, vending…)." },
  { value: "christmas", label: "Holidays", short: "Holidays", count: HOLIDAY_IDS.length, hint: "Book a New Year or Christmas theme for dates. Your everyday theme comes back by itself." },
]

const groupOf = (id: number): ThemeGroup =>
  HOLIDAY_IDS.includes(id) ? "christmas" : OWN_LAYOUT_IDS.includes(id) ? "own" : "cards"

const tplById = (id: number) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0]

/** Encode the base id with the plan layout (+100 list, +200 grid). Own-layout themes ignore it. */
function encodeTemplate(id: number, layout: "grid" | "list" | "default") {
  if (SIGNATURE_TEMPLATE_IDS.includes(id)) return id
  return layout === "list" ? id + 100 : layout === "grid" ? id + 200 : id
}

type HotspotHoliday = { templateId: number; window: HolidayWindow } | null

// ==========================================
// PROPS
// ==========================================

interface RouterPortalSettingsTabProps {
  routerId: number
  isDemo?: boolean
}

function coercePortalFont(value: unknown): AppearanceFont {
  return APPEARANCE_FONTS.some((font) => font.value === value) ? (value as AppearanceFont) : "outfit"
}

// ==========================================
// COMPONENT
// ==========================================

export function RouterPortalSettingsTab({ routerId, isDemo = false }: RouterPortalSettingsTabProps) {
  // Form state
  const [templateId, setTemplateId] = useState<number>(1)
  const [hotspotName, setHotspotName] = useState("")
  const [supportPhone, setSupportPhone] = useState("")
  const [announcementText, setAnnouncementText] = useState("")
  const [hidePlanSpeed, setHidePlanSpeed] = useState(false)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string>("")
  const [existingLogo, setExistingLogo] = useState<string>("")
  const [planLayout, setPlanLayout] = useState<"grid" | "list" | "default">("default")
  // Bubbles, Spotlight, Boarding Pass, Chat and Vending have their own plan layout
  const isSignature = SIGNATURE_TEMPLATE_IDS.includes(templateId)
  const [portalFont, setPortalFont] = useState<AppearanceFont>("outfit")
  // Christmas theme booked for dates (template stored without the layout flag here)
  const [holiday, setHoliday] = useState<HotspotHoliday>(null)
  const [originalHoliday, setOriginalHoliday] = useState<HotspotHoliday>(null)
  // The theme shown in the preview: the last one tapped
  const [previewId, setPreviewId] = useState<number>(1)
  const [themeGroup, setThemeGroup] = useState<ThemeGroup>("cards")

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  // Original values for dirty-check (ref avoids stale-closure issues)
  const [original, setOriginal] = useState({
    template_id: 1,
    hotspot_name: "",
    support_phone: "",
    announcement_text: "",
    hide_plan_speed: false,
    portal_font: "outfit" as AppearanceFont,
    _planLayout: "default" as "grid" | "list" | "default",
  })

  // ── Load current values from router ──
  const loadSettings = useCallback(async () => {
    setLoading(true)
    setError(null)
    setLoadFailed(false)
    try {
      const router = await adminApi.getRouter(routerId)
      const rawTemplateId = router.template_id ?? 1
      // Decode: >200 = grid, 101-200 = list, 1-100 = default
      const isGridLayout = rawTemplateId > 200
      const isListLayout = rawTemplateId > 100 && rawTemplateId <= 200
      const baseTemplateId = isGridLayout 
        ? rawTemplateId - 200 
        : isListLayout 
        ? rawTemplateId - 100 
        : rawTemplateId
      
      const values = {
        template_id: baseTemplateId,
        hotspot_name: router.hotspot_name ?? "",
        support_phone: router.support_phone ?? "",
        announcement_text: router.announcement_text ?? "",
        hide_plan_speed: router.hide_plan_speed ?? false,
        portal_font: coercePortalFont(router.portal_font),
      }
      setTemplateId(baseTemplateId)
      setHotspotName(values.hotspot_name)
      setSupportPhone(values.support_phone)
      setAnnouncementText(values.announcement_text)
      setHidePlanSpeed(values.hide_plan_speed)
      setPortalFont(values.portal_font)

      const r = router as any
      const loadedHoliday: HotspotHoliday =
        r.holiday_template_id && r.holiday_start
          ? {
              templateId: Number(r.holiday_template_id) % 100,
              window: { preset: (r.holiday_preset || "custom") as SeasonalPresetId, start: r.holiday_start, end: r.holiday_end ?? null },
            }
          : null
      setHoliday(loadedHoliday)
      setOriginalHoliday(loadedHoliday)
      const showingNow = loadedHoliday && holidayWindowState(loadedHoliday.window) === "active" ? loadedHoliday.templateId : baseTemplateId
      setPreviewId(showingNow)
      setThemeGroup(groupOf(baseTemplateId))
      
      // Fix logo URL resolution - handle relative paths from backend
      const rawLogo = (router as any).logo || ""
      const apiBase = typeof window !== 'undefined' 
        ? window.location.origin 
        : (process.env.NEXT_PUBLIC_API_URL || '').replace('/api/v1', '')
      setExistingLogo(rawLogo && !rawLogo.startsWith('http') ? `${apiBase}${rawLogo}` : rawLogo)
      
      setOriginal({
        template_id: baseTemplateId,
        hotspot_name: values.hotspot_name,
        support_phone: values.support_phone,
        announcement_text: values.announcement_text,
        hide_plan_speed: values.hide_plan_speed,
        portal_font: values.portal_font,
        _planLayout: isGridLayout ? "grid" : isListLayout ? "list" : "default",
      })
      setPlanLayout(isGridLayout ? "grid" : isListLayout ? "list" : "default")
      setDirty(false)
    } catch (err: any) {
      console.error("[PortalSettings] Load failed:", err)
      setError(err.message || "Failed to load portal settings")
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [routerId])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  // Dirty-check — compares current form values against the loaded originals
  useEffect(() => {
    const isDirty =
      templateId !== original.template_id ||
      (!isSignature && planLayout !== original._planLayout) ||
      hotspotName !== original.hotspot_name ||
      supportPhone !== original.support_phone ||
      announcementText !== original.announcement_text ||
      hidePlanSpeed !== original.hide_plan_speed ||
      portalFont !== original.portal_font ||
      JSON.stringify(holiday) !== JSON.stringify(originalHoliday) ||
      logoFile !== null
    setDirty(isDirty)
  }, [templateId, hotspotName, supportPhone, announcementText, hidePlanSpeed, portalFont, original, logoFile, planLayout, isSignature, holiday, originalHoliday])

  // ── Save — PATCH only changed fields ──
  const handleSave = async () => {
    if (isDemo) {
      toast.info("Demo mode — changes are not saved")
      return
    }
    setSaving(true)
    setError(null)

    // Encode template_id based on layout selection. Signature themes draw their own
    // plans, so they are always saved without the Grid/List flag.
    const encodedTemplateId = isSignature
      ? templateId
      : planLayout === "list" 
      ? templateId + 100 
      : planLayout === "grid" 
      ? templateId + 200 
      : templateId
    
    const currentEncoded = original._planLayout === "list" 
      ? original.template_id + 100 
      : original._planLayout === "grid" 
      ? original.template_id + 200 
      : original.template_id

    const payload: Record<string, unknown> = {}
    if (encodedTemplateId !== currentEncoded) payload.template_id = encodedTemplateId
    if (hotspotName !== original.hotspot_name) payload.hotspot_name = hotspotName
    if (supportPhone !== original.support_phone) payload.support_phone = supportPhone
    if (announcementText !== original.announcement_text) payload.announcement_text = announcementText
    if (hidePlanSpeed !== original.hide_plan_speed) payload.hide_plan_speed = hidePlanSpeed
    if (portalFont !== original.portal_font) payload.portal_font = portalFont
    // Silent Night follows the plan layout too, so re-encode the booking when either changes
    const holidayEncoded = holiday ? encodeTemplate(holiday.templateId, isSignature ? "default" : planLayout) : null
    const originalHolidayEncoded = originalHoliday ? encodeTemplate(originalHoliday.templateId, original._planLayout) : null
    if (JSON.stringify(holiday) !== JSON.stringify(originalHoliday) || holidayEncoded !== originalHolidayEncoded) {
      if (holiday && holiday.window.end && holiday.window.end < holiday.window.start) {
        toast.error("The Christmas end date is before its start date")
        setSaving(false)
        return
      }
      payload.holiday_template_id = holidayEncoded
      payload.holiday_start = holiday?.window.start ?? null
      payload.holiday_end = holiday?.window.end ?? null
      payload.holiday_preset = holiday?.window.preset ?? ""
    }

    if (Object.keys(payload).length === 0 && !logoFile) {
      toast.info("No changes to save")
      setSaving(false)
      return
    }

    try {
      if (logoFile) {
        const formData = new FormData()
        Object.entries(payload).forEach(([key, value]) => formData.append(key, String(value)))
        formData.append('logo', logoFile)
        await adminApi.updateRouterWithFormData(routerId, formData)
      } else {
        console.log("[PortalSettings] Saving payload:", payload, "to router:", routerId)
        await adminApi.updateRouter(routerId, payload as any)
      }
      setOriginal({
        template_id: templateId,
        hotspot_name: hotspotName,
        support_phone: supportPhone,
        announcement_text: announcementText,
        hide_plan_speed: hidePlanSpeed,
        portal_font: portalFont,
        _planLayout: isSignature ? "default" : planLayout,
      })
      if (isSignature) setPlanLayout("default")
      setOriginalHoliday(holiday)
      setDirty(false)
      if (logoFile) {
        setExistingLogo(logoPreview)
        setLogoFile(null)
        setLogoPreview("")
      }
      toast.success("Portal settings saved successfully")
    } catch (err: any) {
      console.error("[PortalSettings] Save failed:", err)
      const msg = err.message || "Failed to save portal settings"
      setError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveLogo = async () => {
    // Always drop any locally picked (unsaved) file
    setLogoFile(null)
    setLogoPreview("")

    // Nothing persisted on the server → local clear is enough
    if (!existingLogo) return

    if (isDemo) {
      setExistingLogo("")
      return
    }

    try {
      await adminApi.updateRouter(routerId, { logo: null } as any)
      setExistingLogo("")
      toast.success("Logo removed")
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove logo")
    }
  }

  // Currently selected template
  const selectedTemplate = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0]

  // ── Loading ──
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header - Sticky */}
      <div className="sticky top-0 z-20 -mx-6 px-6 py-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold">Captive Portal Settings</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Customise the look and feel of the public WiFi login page for this router
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && (
            <Badge variant="outline" className="text-warning border-amber-300 animate-pulse">
              Unsaved changes
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
          >
            <Eye className="w-4 h-4 mr-2" />
            {showPreview ? "Hide Preview" : "Preview"}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!dirty || saving}
            size="sm"
            className={dirty ? "bg-primary hover:bg-primary/90" : ""}
          >
            {saving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {saving ? "Saving…" : dirty ? "Save Changes" : "No Changes"}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isDemo && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Demo Mode</AlertTitle>
          <AlertDescription>
            You are viewing demo data. Changes will not be saved.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ───────────── LEFT COLUMN: Settings ───────────── */}
        <div className="space-y-6">
          {/* Theme picker: grouped by layout, compact tiles, Christmas booked for dates */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Portal Theme
              </CardTitle>
              <CardDescription>
                Pick an everyday theme, and book a New Year or Christmas theme for the holidays if you like.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* What's chosen */}
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-2.5">
                <div className="w-14 shrink-0 overflow-hidden rounded-md border border-border">
                  <ThemeThumb tpl={selectedTemplate} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Everyday theme</p>
                  <p className="truncate text-sm font-semibold">
                    {selectedTemplate.name}
                    {!isSignature && (
                      <span className="font-normal text-muted-foreground"> · {planLayout === "default" ? "default plans" : `${planLayout} plans`}</span>
                    )}
                  </p>
                  {holiday && (
                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <Gift className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {tplById(holiday.templateId).name} · {formatRange(holiday.window.start, holiday.window.end)}
                    </p>
                  )}
                </div>
                <Button variant="ghost" size="sm" asChild className="shrink-0">
                  <a href={`/hotspot/${routerId}?preview_template=${encodeTemplate(previewId, planLayout)}`} target="_blank" rel="noopener noreferrer" aria-label={`Preview ${tplById(previewId).name} on your live portal`}>
                    <ExternalLink className="h-4 w-4" />
                    <span className="ml-1.5 hidden sm:inline">Live</span>
                  </a>
                </Button>
              </div>

              {/* Group switcher */}
              <div role="tablist" aria-label="Theme groups" className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted/50 p-1">
                {THEME_GROUPS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    role="tab"
                    aria-selected={themeGroup === g.value}
                    onClick={() => setThemeGroup(g.value)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      themeGroup === g.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {g.value === "christmas" && <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span className="sm:hidden">{g.short}</span>
                    <span className="hidden sm:inline">{g.label}</span>
                    <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums text-muted-foreground">{g.count}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{THEME_GROUPS.find((g) => g.value === themeGroup)?.hint}</p>

              {themeGroup === "cards" && (
                <div className="space-y-3">
                  {CARD_GROUPS.map((g) => (
                    <div key={g.label}>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{g.label}</p>
                      <div role="radiogroup" aria-label={`${g.label} card themes`} className="grid grid-cols-3 gap-2 sm:grid-cols-5 2xl:grid-cols-6">
                        {g.ids.map((id) => (
                          <ThemeTile key={id} tpl={tplById(id)} selected={templateId === id} onSelect={() => { setTemplateId(id); setPreviewId(id) }} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {themeGroup === "own" && (
                <div role="radiogroup" aria-label="Themes with their own layout" className="grid grid-cols-3 gap-2 sm:grid-cols-5 2xl:grid-cols-6">
                  {OWN_LAYOUT_IDS.map((id) => (
                    <ThemeTile key={id} tpl={tplById(id)} selected={templateId === id} onSelect={() => { setTemplateId(id); setPreviewId(id) }} />
                  ))}
                </div>
              )}

              {themeGroup === "christmas" && (
                <div className="space-y-4">
                  {HOLIDAY_SETS.map((set) => (
                    <div key={set.season}>
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {set.season === "new-year" ? <PartyPopper className="h-3 w-3" aria-hidden="true" /> : <Gift className="h-3 w-3" aria-hidden="true" />}
                        {set.label}
                      </p>
                      <div role="radiogroup" aria-label={`${set.label} themes`} className="grid grid-cols-3 gap-2 sm:grid-cols-5 2xl:grid-cols-6">
                        {set.ids.map((id) => {
                          const booked = holiday?.templateId === id
                          const state = booked && holiday ? holidayWindowState(holiday.window) : null
                          return (
                            <ThemeTile
                              key={id}
                              tpl={tplById(id)}
                              selected={booked}
                              tag={state === "active" ? "On" : state === "upcoming" ? "Booked" : undefined}
                              onSelect={() => {
                                // Keep the dates when switching within a season; a new season starts from its own presets
                                setHoliday((h) => ({
                                  templateId: id,
                                  window: h && seasonOfTemplate(h.templateId) === set.season ? h.window : defaultHolidayWindow(new Date(), set.season),
                                }))
                                setPreviewId(id)
                              }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  ))}
                  {HOLIDAY_IDS.includes(templateId) && (
                    <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-foreground">
                      {selectedTemplate.name} is set as your everyday theme, so it would stay after the holidays. Book it here instead and pick a card theme as your everyday one.
                    </p>
                  )}
                  {holiday ? (
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">When should {tplById(holiday.templateId).name} show?</p>
                        <Button variant="ghost" size="sm" onClick={() => { setHoliday(null); setPreviewId(templateId) }}>
                          <X className="mr-1 h-3.5 w-3.5" /> Remove
                        </Button>
                      </div>
                      <HolidaySchedulePicker
                        value={holiday.window}
                        onChange={(w) => setHoliday({ ...holiday, window: w })}
                        holidayName={tplById(holiday.templateId).name}
                        regularName={selectedTemplate.name}
                        season={seasonOfTemplate(holiday.templateId)}
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">Tap a theme to book it, then choose the dates. One holiday theme can be booked at a time.</p>
                  )}
                </div>
              )}

              <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{tplById(previewId).name}:</span> {tplById(previewId).description}
              </p>
            </CardContent>
          </Card>

          {/* Layout Toggle */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="w-5 h-5" />
                Plan Layout
              </CardTitle>
              <CardDescription>
                {isSignature
                  ? "This theme has its own plan layout, so Grid and List don't apply to it."
                  : "How pricing plans are displayed to customers"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className={`grid grid-cols-3 gap-3 ${isSignature ? "pointer-events-none opacity-50" : ""}`}
                aria-disabled={isSignature}
              >
                <button
                  onClick={() => setPlanLayout("default")}
                  className={`relative rounded-xl border-2 p-4 transition-all text-left ${
                    planLayout === "default"
                      ? "border-primary ring-2 ring-primary/20 shadow-md"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                >
                  {planLayout === "default" && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div className="space-y-1 mb-3 opacity-60">
                    {[1,2].map(i => (
                      <div key={i} className="h-5 rounded bg-slate-200" />
                    ))}
                  </div>
                  <p className="text-sm font-semibold">Default</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Theme default</p>
                </button>
                <button
                  onClick={() => setPlanLayout("grid")}
                  className={`relative rounded-xl border-2 p-4 transition-all text-left ${
                    planLayout === "grid"
                      ? "border-primary ring-2 ring-primary/20 shadow-md"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                >
                  {planLayout === "grid" && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1 mb-3 opacity-60">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="h-6 rounded bg-slate-200" />
                    ))}
                  </div>
                  <p className="text-sm font-semibold">Grid</p>
                  <p className="text-xs text-muted-foreground mt-0.5">2-column cards</p>
                </button>
                <button
                  onClick={() => setPlanLayout("list")}
                  className={`relative rounded-xl border-2 p-4 transition-all text-left ${
                    planLayout === "list"
                      ? "border-primary ring-2 ring-primary/20 shadow-md"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                >
                  {planLayout === "list" && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div className="space-y-1 mb-3 opacity-60">
                    {[1,2,3].map(i => (
                      <div key={i} className="h-5 rounded bg-slate-200" />
                    ))}
                  </div>
                  <p className="text-sm font-semibold">List</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Full-width rows</p>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Portal Font */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Type className="w-5 h-5" />
                Portal Typeface
              </CardTitle>
              <CardDescription>
                Choose the font customers see on login, plans, and payment screens
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[300px] overflow-y-auto pr-1 -mr-1">
                {APPEARANCE_FONTS.map((font) => (
                  <button
                    key={font.value}
                    type="button"
                    data-font={font.value}
                    onClick={() => setPortalFont(font.value)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      portalFont === font.value
                        ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                        : "border-border bg-background hover:border-primary/40"
                    }`}
                    style={{ fontFamily: "var(--app-font-family)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{font.label}</span>
                      {portalFont === font.value && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </div>
                    <p className="mt-2 text-lg font-bold leading-none">{font.sample}</p>
                    <p className="mt-2 line-clamp-2 text-[11px] text-muted-foreground">{font.description}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Plan Display Options - NEW CARD */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gauge className="w-5 h-5" />
                Plan Display Options
              </CardTitle>
              <CardDescription>
                Control what information is shown on plan cards in the captive portal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="hide-speed-toggle">Show Speed on Plans</Label>
                  <p className="text-xs text-muted-foreground">
                    When off, download/upload speed info is hidden from customers on the WiFi login page
                  </p>
                </div>
                <Switch
                  id="hide-speed-toggle"
                  checked={!hidePlanSpeed}
                  onCheckedChange={(checked) => setHidePlanSpeed(!checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Branding Fields */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Type className="w-5 h-5" />
                Branding & Information
              </CardTitle>
              <CardDescription>
                Set the display name, contact info, and optional announcement
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="hotspot-name">Hotspot Name</Label>
                <Input
                  id="hotspot-name"
                  placeholder="e.g. Coffee House WiFi"
                  value={hotspotName}
                  onChange={(e) => setHotspotName(e.target.value)}
                  maxLength={100}
                />
                <p className="text-xs text-muted-foreground">
                  Displayed as the main heading on the portal. Falls back to the router name if empty.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="support-phone">Support Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="support-phone"
                    className="pl-9"
                    placeholder="e.g. 0712 345 678"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    maxLength={20}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Shown on the portal so users can contact you for help.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="announcement-text">Announcement Banner</Label>
                <Textarea
                  id="announcement-text"
                  placeholder="e.g. Welcome! Enjoy 50% off all plans this weekend."
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  maxLength={255}
                  rows={3}
                />
                <div className="flex justify-between">
                  <p className="text-xs text-muted-foreground">
                    Optional banner displayed above the plan cards. Leave empty to hide.
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {announcementText.length}/255
                  </span>
                </div>
              </div>

              {/* Logo Upload */}
              <div className="space-y-2">
                <Label>Portal Logo</Label>
                <div className="flex items-start gap-4">
                  {/* Preview */}
                  {(logoPreview || existingLogo) && (
                    <div className="relative w-20 h-20 rounded-xl border bg-white flex items-center justify-center overflow-hidden shrink-0">
                      <img
                        src={logoPreview || existingLogo}
                        alt="Logo preview"
                        className="max-w-full max-h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <div className="flex-1">
                    <label
                      htmlFor="logo-upload"
                      className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/20 p-4 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                    >
                      <Upload className="w-5 h-5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground text-center">
                        {logoPreview || existingLogo ? "Replace logo" : "Upload ISP logo"}
                      </span>
                    </label>
                    <input
                      id="logo-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ""
                        if (!file) return
                        if (file.size > 1 * 1024 * 1024) {
                          toast.error("Logo must be smaller than 1 MB")
                          return
                        }
                        setLogoFile(file)
                        setLogoPreview(URL.createObjectURL(file))
                      }}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5">
                      PNG, JPG, SVG or WebP. Max 1 MB. Displayed on the captive portal header.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ───────────── RIGHT COLUMN: Live Preview (stays in view while editing) ───────────── */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Live Preview
              </CardTitle>
              <CardDescription>
                How the captive portal will look to your customers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isDemo ? (
                <LivePortalFrame
                  routerId={routerId}
                  encodedTemplateId={encodeTemplate(previewId, planLayout)}
                  hotspotName={hotspotName}
                  supportPhone={supportPhone}
                  announcementText={announcementText}
                  logoSrc={logoPreview || existingLogo || null}
                  hidePlanSpeed={hidePlanSpeed}
                  portalFont={portalFont}
                />
              ) : (
              <PortalPreview
                templateId={previewId}
                hotspotName={hotspotName}
                supportPhone={supportPhone}
                announcementText={announcementText}
                logoPreview={logoPreview}
                existingLogo={existingLogo}
                planLayout={planLayout}
                hidePlanSpeed={hidePlanSpeed}
                portalFont={portalFont}
              />
              )}
            </CardContent>
          </Card>

          {/* Portal URL Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Portal URL
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted rounded-lg p-3 font-mono text-sm break-all">
                {typeof window !== "undefined" ? window.location.origin : ""}/hotspot/{routerId}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                MikroTik Cloud Controller will automatically redirect users to this URL.
                Make sure the router's Cloud Controller is provisioned and connected.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ==========================================
// PORTAL PREVIEW COMPONENT
// ==========================================

/** Small preview drawing of a theme (signature drawing or a mini card). */
function ThemeThumb({ tpl }: { tpl: TemplateOption }) {
  if (SIGNATURE_TEMPLATE_IDS.includes(tpl.id) || tpl.id === 24 || tpl.id === 25) return <SignatureThumb id={tpl.id} />
  return (
    <div className={`${tpl.preview.bg} flex aspect-[4/3] items-center justify-center p-2`}>
      <div className={`${tpl.preview.card} w-full rounded-md p-1.5 shadow-sm`}>
        <div className={`${tpl.preview.accent} mx-auto mb-1 h-1 w-3/4 rounded-full`} />
        <div className="space-y-0.5">
          <div className="h-1.5 w-full rounded bg-muted" />
          <div className="h-1.5 w-full rounded bg-muted" />
        </div>
        <div className={`${tpl.preview.accent} mt-1 h-2 w-full rounded`} />
      </div>
    </div>
  )
}

/** Compact, selectable theme tile used by the grouped picker. */
function ThemeTile({ tpl, selected, onSelect, tag }: { tpl: TemplateOption; selected: boolean; onSelect: () => void; tag?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      title={tpl.description}
      onClick={onSelect}
      className={cn(
        "group relative overflow-hidden rounded-lg border-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "border-primary shadow-md" : "border-border hover:border-muted-foreground/40",
      )}
    >
      <ThemeThumb tpl={tpl} />
      {selected && (
        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        </span>
      )}
      <span className="flex items-center justify-between gap-1 px-1.5 py-1">
        <span className="truncate text-[11px] font-medium">{tpl.name}</span>
        {tag && <span className="shrink-0 rounded-full bg-primary px-1 text-[9px] font-bold uppercase text-primary-foreground">{tag}</span>}
      </span>
    </button>
  )
}

function PortalPreview({
  templateId,
  hotspotName,
  supportPhone,
  announcementText,
  logoPreview,
  existingLogo,
  planLayout,
  hidePlanSpeed,
  portalFont,
}: {
  templateId: number
  hotspotName: string
  supportPhone: string
  announcementText: string
  logoPreview: string
  existingLogo: string
  planLayout: "grid" | "list" | "default"
  hidePlanSpeed: boolean
  portalFont: AppearanceFont
}) {
  const template = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0]
  const displayName = hotspotName || "WiFi Hotspot"
  const logoSrc = logoPreview || existingLogo || null

  // Themes with their own layout always render the real plan components
  // (the portal ignores Grid/List for them too)
  if (SIGNATURE_TEMPLATE_IDS.includes(templateId)) {
    return (
      <SignaturePortalPreview
        templateId={templateId}
        displayName={displayName}
        supportPhone={supportPhone}
        announcementText={announcementText}
        logoSrc={logoSrc}
        hidePlanSpeed={hidePlanSpeed}
      />
    )
  }

  // Template-specific styles
  const styles = getTemplateStyles(templateId)

  // Determine effective layout for preview
  const effectiveLayout = planLayout === "default" 
    ? (templateId % 3 === 0 ? "list" : "grid")  // rough default approximation for preview
    : planLayout

  return (
    <div
      data-font={portalFont}
      className={`rounded-xl overflow-hidden border ${styles.containerBg} transition-all duration-300`}
      style={{ minHeight: 420, fontFamily: "var(--app-font-family)" }}
    >
      <div className="flex flex-col items-center justify-center p-4" style={{ minHeight: 420 }}>
        {/* Mock phone frame */}
        <div className={`w-full max-w-[280px] rounded-2xl shadow-2xl overflow-hidden ${styles.cardBg}`}>
          {/* Header */}
          <div className={`p-4 text-center ${styles.headerBg}`}>
            {logoSrc ? (
              <div className="flex justify-center mb-2">
                <img
                  src={logoSrc}
                  alt={displayName}
                  className="h-12 w-auto object-contain"
                  style={{
                    filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.15))",
                    maxWidth: "120px",
                  }}
                />
              </div>
            ) : (
              <div className="flex justify-center mb-2">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  styles.headerBg === 'bg-white border-b' ? 'bg-primary/15' : 'bg-white/20'
                }`}>
                  <Wifi className={`w-6 h-6 ${styles.headerIcon}`} />
                </div>
              </div>
            )}
            <h3 className={`text-base font-bold ${styles.headerText}`}>{displayName}</h3>
            {supportPhone && (
              <p className={`text-xs mt-0.5 ${styles.headerSubtext}`}>
                <Phone className="w-3 h-3 inline mr-1" />
                {supportPhone}
              </p>
            )}
          </div>

          {/* Announcement */}
          {announcementText && (
            <div className={`mx-3 mt-3 px-3 py-2 rounded-lg text-xs ${styles.announcementBg}`}>
              <Megaphone className={`w-3 h-3 inline mr-1 ${styles.announcementIcon}`} />
              <span className={styles.announcementText}>{announcementText}</span>
            </div>
          )}

          {/* Mock plans with layout-aware rendering and hidePlanSpeed support */}
          <div className={`p-3 ${effectiveLayout === "grid" ? "grid grid-cols-2 gap-2" : "space-y-2"}`}>
            <div className={`rounded-lg border-2 p-2.5 ${styles.planSelected}`}>
              <div className={effectiveLayout === "grid" ? "flex flex-col" : "flex justify-between items-center"}>
                <div>
                  <div className={`text-xs font-semibold ${styles.planTitle}`}>1 Hour</div>
                  <div className={`text-[10px] ${styles.planSub}`}>
                    {hidePlanSpeed ? "500MB" : "5Mbps • 500MB"}
                  </div>
                </div>
                <div className={`text-sm font-bold ${styles.planPrice} ${effectiveLayout === "grid" ? "mt-1" : ""}`}>KES 20</div>
              </div>
            </div>
            <div className={`rounded-lg border p-2.5 ${styles.planNormal}`}>
              <div className={effectiveLayout === "grid" ? "flex flex-col" : "flex justify-between items-center"}>
                <div>
                  <div className={`text-xs font-semibold ${styles.planTitle}`}>24 Hours</div>
                  <div className={`text-[10px] ${styles.planSub}`}>
                    {hidePlanSpeed ? "2GB" : "10Mbps • 2GB"}
                  </div>
                </div>
                <div className={`text-sm font-bold ${styles.planPrice} ${effectiveLayout === "grid" ? "mt-1" : ""}`}>KES 100</div>
              </div>
            </div>
          </div>

          {/* Mock phone input */}
          <div className={`mx-3 mb-2 rounded-lg border px-3 py-2 text-xs ${styles.inputStyles}`}>
            0712 345 678
          </div>

          {/* Mock CTA */}
          <div className="mx-3 mb-3">
            <button className={`w-full py-2.5 rounded-lg text-xs font-semibold ${styles.ctaStyles}`}>
              Pay KES 20 with M-Pesa
            </button>
          </div>

          {/* Footer */}
          <div className={`px-3 py-2 text-center ${styles.footer}`}>
            <span className="text-[9px]">Powered by Netily</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const THUMB_SNOW = "[background-image:radial-gradient(circle_at_8px_10px,#fff_0_1px,transparent_1.6px),radial-gradient(circle_at_26px_30px,#fff_0_0.8px,transparent_1.4px),radial-gradient(circle_at_40px_8px,#fff_0_1.2px,transparent_1.8px)] [background-size:46px_40px]"

/** Tiny drawings of the signature layouts (and the holiday themes) for the template picker. */
function SignatureThumb({ id }: { id: number }) {
  if (id === 25) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-[#070a24] to-[#1b1350] p-2">
        {/* two bursts and a skyline */}
        <div className="absolute left-1.5 top-1 h-7 w-7 rounded-full [background:repeating-conic-gradient(#f6d98b_0_6deg,transparent_6deg_30deg)] [mask:radial-gradient(closest-side,transparent_30%,#000_36%_88%,transparent_100%)]" />
        <div className="absolute right-1 top-3 h-5 w-5 rounded-full [background:repeating-conic-gradient(#ff6f9f_0_6deg,transparent_6deg_30deg)] [mask:radial-gradient(closest-side,transparent_30%,#000_36%_88%,transparent_100%)]" />
        <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-4 w-full" aria-hidden="true">
          <path d="M0 20V9h7v-4h6v15h4V7h8v13h3V3h7v17h5V10h9v10h3V6h8v14h4V9h6v-3h5v14h5V8h10v12Z" fill="#0a0b2e" />
        </svg>
        <div className="relative mx-auto mt-2 w-4/5 rounded-md border border-[#e8c66a]/30 bg-[#0c0f33]/90 p-1">
          <div className="mx-auto mb-1 h-1 w-1/2 rounded bg-[#e8c66a]" />
          <div className="grid grid-cols-2 gap-0.5">
            <div className="h-2.5 rounded-sm border border-[#e8c66a] bg-[#e8c66a]/15" />
            <div className="h-2.5 rounded-sm border border-white/15" />
          </div>
          <div className="mt-1 h-1.5 rounded-sm bg-[#e8c66a]" />
        </div>
      </div>
    )
  }
  if (id === 26) {
    const confetti = ["left-[12%] top-[14%] bg-[#e8603c]", "left-[78%] top-[10%] bg-[#1f9e95]", "left-[88%] top-[40%] bg-[#f2b33d]", "left-[6%] top-[52%] bg-[#9b3c78]", "left-[50%] top-[6%] bg-[#5b8bd9]"]
    return (
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-[#ffe3cf] to-[#fde4e8] px-3 pt-2">
        {confetti.map((c, i) => (
          <span key={i} className={`absolute h-1.5 w-1 rotate-45 rounded-[1px] ${c}`} />
        ))}
        <div className="relative overflow-hidden rounded-md shadow-sm ring-1 ring-[#f0dcc8]">
          <div className="flex h-1.5 items-center justify-center gap-1 bg-[#1f2a44]">
            {[0, 1, 2, 3].map((i) => <span key={i} className="h-0.5 w-0.5 rounded-full bg-[#fff4e8]" />)}
          </div>
          <div className="space-y-1 bg-[#fffdf7] p-1">
            {[true, false, false].map((on, i) => (
              <div key={i} className="flex items-center gap-1">
                <span className={`h-1.5 w-1.5 rounded-[1px] border ${on ? "border-[#c2410c] bg-[#c2410c]" : "border-[#9aa3b8]"}`} />
                <span className={`h-1 flex-1 rounded ${on ? "bg-[#ffd65a]" : "bg-[#e4e8f1]"}`} />
                <span className="h-1.5 w-2.5 rounded-[1px] bg-[#1f2a44]" />
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-1 h-1.5 w-4/5 rounded bg-[#c2410c]" />
      </div>
    )
  }
  if (id === 23) {
    const doors = ["bg-[#fbf3e4]", "bg-[#14513d]", "bg-[#f6d98b]", "bg-[#5e0b19]", "bg-[#fbf3e4]"]
    return (
      <div className={`relative aspect-[4/3] bg-[#0d3b2c] p-2 ${THUMB_SNOW}`}>
        <div className="mx-auto mb-1 h-1 w-1/2 rounded-full bg-[#fbe7b5]/70" />
        <div className="rounded-md bg-[#a5162f] p-1 ring-1 ring-[#f6d98b]/50">
          <div className="grid grid-cols-3 gap-0.5">
            {doors.map((c, i) => (
              <div key={i} className={`h-3.5 rounded-[2px] ${c} ${i === 0 ? "relative col-span-2" : ""}`}>
                {i === 0 && <span className="absolute inset-y-0 left-1/2 w-0.5 bg-[#d11f3b]" />}
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-1 h-2 w-4/5 rounded bg-[#f6d98b]" />
      </div>
    )
  }
  if (id === 24) {
    return (
      <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-[#050a1c] to-[#13254d] p-2 ${THUMB_SNOW}`}>
        <div className="absolute -right-3 -top-3 h-10 w-10 rounded-full bg-[radial-gradient(circle,rgba(255,244,214,0.95)_0_18%,rgba(255,236,190,0.2)_22%,transparent_65%)]" />
        <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-4 w-full" aria-hidden="true">
          <path d="M0 20 L6 8 L12 20 L18 5 L24 20 L31 10 L38 20 L46 4 L54 20 L61 9 L68 20 L76 6 L84 20 L91 9 L100 20Z" fill="#0b1631" />
        </svg>
        <div className="relative mx-auto w-4/5 rounded-md border border-amber-200/30 bg-[#0a1430]/90 p-1">
          <div className="mx-auto mb-1 h-1 w-1/2 rounded bg-amber-200" />
          <div className="grid grid-cols-2 gap-0.5">
            <div className="h-2.5 rounded-sm border border-amber-300 bg-amber-300/15" />
            <div className="h-2.5 rounded-sm border border-white/15" />
          </div>
          <div className="mt-1 h-1.5 rounded-sm bg-amber-300" />
        </div>
      </div>
    )
  }
  if (id === 18) {
    const fills = ["bg-[#7a1f5c] ring-1 ring-[#7a1f5c] ring-offset-1 ring-offset-[#fdeef1]", "bg-[#fedcc1]", "bg-[#e4d3f5]", "bg-[#d4e6ce]"]
    return (
      <div className="aspect-[4/3] bg-[#fdeef1] px-4 pt-2">
        <div className="mx-auto mb-1.5 h-1 w-3/4 rounded-full bg-[#725a67]/40" />
        <div className="grid grid-cols-2 gap-x-1.5 gap-y-1">
          {fills.map((f, i) => (
            <div key={i} className={`aspect-square rounded-full ${f} ${i % 2 ? "translate-y-[22%]" : ""}`} />
          ))}
        </div>
      </div>
    )
  }
  if (id === 19) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-b from-[#050816] to-[#0b1020] p-2.5">
        <div className="absolute -left-6 -top-6 h-16 w-16 rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.5),transparent_65%)]" />
        <div className="absolute -right-6 top-6 h-16 w-16 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.5),transparent_65%)]" />
        <div className="relative mb-1.5 flex justify-center gap-1">
          <span className="h-1.5 w-4 rounded-full bg-white/20" />
          <span className="h-1.5 w-5 rounded-full bg-teal-300" />
          <span className="h-1.5 w-4 rounded-full bg-white/20" />
        </div>
        <div className="relative mx-auto flex w-4/5 flex-col items-center gap-1 rounded-lg border border-white/20 bg-white/10 py-2">
          <span className="h-2 w-3/5 rounded bg-gradient-to-r from-teal-200 to-violet-200" />
          <span className="h-1.5 w-2/5 rounded bg-white/70" />
          <span className="mt-1 h-2 w-4/5 rounded bg-teal-300" />
        </div>
      </div>
    )
  }
  if (id === 21) {
    return (
      <div className="aspect-[4/3] overflow-hidden bg-[#ece5dc]">
        <div className="flex h-3.5 items-center gap-1 bg-[#0f5e57] px-1.5"><span className="h-2 w-2 rounded-full bg-white" /><span className="h-1 w-8 rounded bg-white/70" /></div>
        <div className="space-y-1 p-1.5">
          <div className="h-2 w-3/5 rounded bg-white" />
          <div className="w-4/5 space-y-0.5 rounded bg-white p-1"><div className="h-1 w-full rounded bg-[#0f5e57]/50" /><div className="h-1 w-full rounded bg-[#0f5e57]/30" /><div className="h-1 w-full rounded bg-[#0f5e57]/30" /></div>
          <div className="ml-auto h-2 w-2/5 rounded bg-[#d4f1e6]" />
        </div>
      </div>
    )
  }
  if (id === 22) {
    return (
      <div className="aspect-[4/3] bg-[#fde8c8] p-1.5">
        <div className="h-full rounded-md bg-[#e8473d] p-1">
          <div className="mb-1 h-1.5 rounded-sm bg-[#2a0d0b]" />
          <div className="grid grid-cols-2 gap-1 rounded-sm bg-[#141922] p-1">
            {["bg-lime-400", "bg-sky-400", "bg-orange-400", "bg-violet-400"].map((c) => <div key={c} className={`h-3 rounded-sm ${c}`} />)}
          </div>
          <div className="mt-1 flex gap-1"><div className="h-2.5 flex-1 rounded-sm bg-[#08140b]" /><div className="h-2.5 w-2.5 rounded-full bg-amber-300" /></div>
        </div>
      </div>
    )
  }
  return (
    <div className="aspect-[4/3] bg-[#e7edf5] p-2">
      <div className="mb-1.5 h-3 rounded bg-[#0b1b33] px-1.5 pt-1"><div className="h-1 w-1/2 rounded bg-amber-300" /></div>
      {["bg-[#13294b]", "bg-[#e4572e]", "bg-[#0f766e]"].map((c) => (
        <div key={c} className="mb-1 flex h-4 overflow-hidden rounded bg-white shadow-sm">
          <div className="flex-1"><div className={`h-1 ${c}`} /><div className="mx-1 mt-1 h-1 w-3/5 rounded bg-slate-300" /></div>
          <div className="w-3 border-l border-dashed border-slate-300 bg-slate-50" />
        </div>
      ))}
    </div>
  )
}

// ==========================================
// TEMPLATE STYLE MAP
// ==========================================

interface TemplateStyles {
  containerBg: string
  cardBg: string
  headerBg: string
  headerIcon: string
  headerText: string
  headerSubtext: string
  announcementBg: string
  announcementIcon: string
  announcementText: string
  planSelected: string
  planNormal: string
  planTitle: string
  planSub: string
  planPrice: string
  inputStyles: string
  ctaStyles: string
  footer: string
}

function getTemplateStyles(id: number): TemplateStyles {
  switch (id) {
    case 2: // Dark Mode
      return {
        containerBg: "bg-gradient-to-br from-gray-900 to-gray-800",
        cardBg: "bg-gray-900 border border-gray-700",
        headerBg: "bg-gradient-to-r from-cyan-600 to-blue-600",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-cyan-100",
        announcementBg: "bg-cyan-950/50 border border-cyan-800",
        announcementIcon: "text-cyan-400",
        announcementText: "text-cyan-200",
        planSelected: "border-cyan-500 bg-cyan-950/30 text-white",
        planNormal: "border-gray-700 text-gray-300 hover:border-gray-600",
        planTitle: "text-white",
        planSub: "text-gray-400",
        planPrice: "text-cyan-400",
        inputStyles: "border-gray-700 bg-gray-800 text-gray-300",
        ctaStyles: "bg-cyan-500 text-white hover:bg-cyan-400",
        footer: "text-gray-500",
      }
    case 3: // Gradient
      return {
        containerBg: "bg-gradient-to-br from-purple-600 to-pink-500",
        cardBg: "bg-white/90 backdrop-blur-sm",
        headerBg: "bg-gradient-to-r from-purple-600 to-pink-500",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-purple-100",
        announcementBg: "bg-purple-50 border border-purple-200",
        announcementIcon: "text-purple-500",
        announcementText: "text-purple-700",
        planSelected: "border-purple-500 bg-purple-50",
        planNormal: "border-gray-200 hover:border-purple-300",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-purple-600",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-gradient-to-r from-purple-600 to-pink-500 text-white",
        footer: "text-gray-400",
      }
    case 4: // Minimal
      return {
        containerBg: "bg-gray-50",
        cardBg: "bg-white shadow-sm",
        headerBg: "bg-white border-b",
        headerIcon: "text-gray-900",
        headerText: "text-gray-900",
        headerSubtext: "text-gray-500",
        announcementBg: "bg-gray-100 border border-gray-200",
        announcementIcon: "text-gray-600",
        announcementText: "text-gray-700",
        planSelected: "border-gray-900 bg-gray-50",
        planNormal: "border-gray-200 hover:border-gray-400",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-gray-900",
        inputStyles: "border-gray-300 bg-white text-gray-700",
        ctaStyles: "bg-gray-900 text-white hover:bg-gray-800",
        footer: "text-gray-400",
      }
    case 5: // Vibrant
      return {
        containerBg: "bg-gradient-to-br from-amber-400 to-orange-500",
        cardBg: "bg-white shadow-xl",
        headerBg: "bg-gradient-to-r from-amber-500 to-orange-500",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-amber-100",
        announcementBg: "bg-warning/10 border border-warning/20",
        announcementIcon: "text-warning",
        announcementText: "text-warning",
        planSelected: "border-warning bg-warning/10",
        planNormal: "border-gray-200 hover:border-orange-300",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-warning",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-warning text-white hover:bg-orange-600",
        footer: "text-gray-400",
      }
    case 6: // Corporate
      return {
        containerBg: "bg-gradient-to-br from-slate-100 to-slate-200",
        cardBg: "bg-white shadow-md",
        headerBg: "bg-slate-700",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-slate-300",
        announcementBg: "bg-slate-50 border border-slate-200",
        announcementIcon: "text-slate-600",
        announcementText: "text-slate-700",
        planSelected: "border-slate-700 bg-slate-50",
        planNormal: "border-gray-200 hover:border-slate-400",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-slate-700",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-slate-700 text-white hover:bg-slate-800",
        footer: "text-gray-400",
      }
    case 7: // Glass
      return {
        containerBg: "bg-gradient-to-br from-teal-400 to-blue-500",
        cardBg: "bg-white/20 backdrop-blur-lg border border-white/30",
        headerBg: "bg-white/10",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-white/70",
        announcementBg: "bg-white/10 border border-white/20",
        announcementIcon: "text-white/80",
        announcementText: "text-white/90",
        planSelected: "border-white/60 bg-white/20 text-white",
        planNormal: "border-white/20 text-white/90 hover:border-white/40",
        planTitle: "text-white",
        planSub: "text-white/60",
        planPrice: "text-white",
        inputStyles: "border-white/20 bg-white/10 text-white/80 placeholder:text-white/40",
        ctaStyles: "bg-white text-teal-700 font-bold hover:bg-white/90",
        footer: "text-white/40",
      }
    case 8: // Neon Noir
      return {
        containerBg: "bg-gray-950",
        cardBg: "bg-gray-900 border border-violet-500/30",
        headerBg: "bg-gradient-to-r from-violet-600 to-fuchsia-600",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-violet-200",
        announcementBg: "bg-violet-950/50 border border-violet-500/30",
        announcementIcon: "text-violet-400",
        announcementText: "text-violet-300",
        planSelected: "border-violet-500 bg-violet-950/30 text-white",
        planNormal: "border-gray-700 text-gray-300 hover:border-violet-500/30",
        planTitle: "text-white",
        planSub: "text-gray-400",
        planPrice: "text-violet-400",
        inputStyles: "border-gray-700 bg-gray-800 text-gray-300",
        ctaStyles: "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:opacity-90",
        footer: "text-gray-500",
      }
    case 9: // Safari Warmth
      return {
        containerBg: "bg-warning/10",
        cardBg: "bg-white shadow-xl",
        headerBg: "bg-amber-700",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-amber-100",
        announcementBg: "bg-warning/15 border border-warning/20",
        announcementIcon: "text-warning",
        announcementText: "text-amber-800",
        planSelected: "border-amber-700 bg-warning/10",
        planNormal: "border-gray-200 hover:border-amber-300",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-warning",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-amber-700 text-white hover:bg-amber-800",
        footer: "text-gray-400",
      }
    case 10: // Ocean Breeze
      return {
        containerBg: "bg-gradient-to-b from-sky-400 to-teal-500",
        cardBg: "bg-white/95 backdrop-blur-sm",
        headerBg: "bg-gradient-to-r from-sky-600 to-teal-600",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-sky-100",
        announcementBg: "bg-sky-50 border border-sky-200",
        announcementIcon: "text-sky-500",
        announcementText: "text-sky-700",
        planSelected: "border-teal-500 bg-teal-50",
        planNormal: "border-gray-200 hover:border-sky-300",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-teal-600",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-teal-500 text-white hover:bg-teal-600",
        footer: "text-gray-400",
      }
    case 11: // Midnight Luxury
      return {
        containerBg: "bg-slate-900",
        cardBg: "bg-slate-800 border border-warning/20",
        headerBg: "bg-gradient-to-r from-slate-800 to-slate-700 border-b border-warning/30",
        headerIcon: "text-warning",
        headerText: "text-warning",
        headerSubtext: "text-warning/70",
        announcementBg: "bg-yellow-950/30 border border-warning/20",
        announcementIcon: "text-warning",
        announcementText: "text-yellow-300",
        planSelected: "border-warning bg-yellow-950/20 text-white",
        planNormal: "border-slate-700 text-gray-300 hover:border-warning/30",
        planTitle: "text-white",
        planSub: "text-gray-400",
        planPrice: "text-warning",
        inputStyles: "border-slate-700 bg-slate-800 text-gray-300",
        ctaStyles: "bg-warning text-slate-900 font-bold hover:bg-warning",
        footer: "text-gray-500",
      }
    case 12: // Blossom
      return {
        containerBg: "bg-pink-50",
        cardBg: "bg-white shadow-lg",
        headerBg: "bg-gradient-to-r from-pink-400 to-rose-400",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-pink-100",
        announcementBg: "bg-pink-100 border border-pink-200",
        announcementIcon: "text-pink-500",
        announcementText: "text-pink-700",
        planSelected: "border-pink-400 bg-pink-50",
        planNormal: "border-gray-200 hover:border-pink-300",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-pink-500",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-pink-400 text-white hover:bg-pink-500",
        footer: "text-gray-400",
      }
    case 13: // Neumorphic
      return {
        containerBg: "bg-[#e6e9f0]",
        cardBg: "bg-[#e6e9f0] shadow-[8px_8px_16px_#c2c8d6,-8px_-8px_16px_#ffffff]",
        headerBg: "bg-[#e6e9f0]",
        headerIcon: "text-slate-600",
        headerText: "text-slate-800",
        headerSubtext: "text-slate-500",
        announcementBg: "bg-[#e6e9f0] shadow-[inset_3px_3px_6px_#c2c8d6,inset_-3px_-3px_6px_#ffffff]",
        announcementIcon: "text-slate-500",
        announcementText: "text-slate-600",
        planSelected: "border-transparent bg-[#e6e9f0] shadow-[inset_3px_3px_6px_#c2c8d6,inset_-3px_-3px_6px_#ffffff] text-slate-800",
        planNormal: "border-transparent bg-[#e6e9f0] shadow-[5px_5px_10px_#c2c8d6,-5px_-5px_10px_#ffffff]",
        planTitle: "text-slate-800",
        planSub: "text-slate-500",
        planPrice: "text-slate-700",
        inputStyles: "border-transparent bg-[#e6e9f0] text-slate-700 shadow-[inset_3px_3px_6px_#c2c8d6,inset_-3px_-3px_6px_#ffffff]",
        ctaStyles: "bg-[#e6e9f0] text-slate-700 font-bold shadow-[5px_5px_10px_#c2c8d6,-5px_-5px_10px_#ffffff] hover:shadow-[3px_3px_6px_#c2c8d6,-3px_-3px_6px_#ffffff]",
        footer: "text-slate-400",
      }
    case 14: // Brutalist Sun
      return {
        containerBg: "bg-[#f8e637]",
        cardBg: "bg-[#fff7d1] border-4 border-black rounded-none shadow-[10px_10px_0_#111]",
        headerBg: "bg-black border-b-4 border-black",
        headerIcon: "text-[#f8e637]",
        headerText: "text-[#f8e637]",
        headerSubtext: "text-white",
        announcementBg: "bg-white border-4 border-black rounded-none shadow-[4px_4px_0_#111]",
        announcementIcon: "text-black",
        announcementText: "text-black",
        planSelected: "border-black bg-[#f43f5e] text-white shadow-[4px_4px_0_#111]",
        planNormal: "border-black bg-white text-black shadow-[3px_3px_0_#111]",
        planTitle: "text-black",
        planSub: "text-black/70",
        planPrice: "text-black",
        inputStyles: "border-4 border-black bg-white text-black rounded-none",
        ctaStyles: "bg-black text-[#f8e637] rounded-none shadow-[4px_4px_0_#f43f5e]",
        footer: "bg-black text-white",
      }
    case 15: // Brutalist Ink
      return {
        containerBg: "bg-white",
        cardBg: "bg-white border-4 border-black rounded-none shadow-[10px_10px_0_#f43f5e]",
        headerBg: "bg-white border-b-4 border-black",
        headerIcon: "text-black",
        headerText: "text-black",
        headerSubtext: "text-black/60",
        announcementBg: "bg-[#ccff00] border-4 border-black rounded-none shadow-[4px_4px_0_#111]",
        announcementIcon: "text-black",
        announcementText: "text-black",
        planSelected: "border-black bg-black text-white shadow-[4px_4px_0_#ccff00]",
        planNormal: "border-black bg-white text-black shadow-[3px_3px_0_#111]",
        planTitle: "text-black",
        planSub: "text-black/60",
        planPrice: "text-[#f43f5e]",
        inputStyles: "border-4 border-black bg-white text-black rounded-none",
        ctaStyles: "bg-[#f43f5e] text-white rounded-none shadow-[4px_4px_0_#111]",
        footer: "text-black/50",
      }
    case 16: // Cyber Orchid
      return {
        containerBg: "bg-gradient-to-br from-[#12071f] via-[#27105c] to-[#02121f]",
        cardBg: "bg-[#12071f]/95 border border-cyan-300/50 shadow-[0_0_24px_rgba(34,211,238,0.28)]",
        headerBg: "bg-gradient-to-r from-fuchsia-600/80 to-cyan-500/70 border-b border-cyan-300/40",
        headerIcon: "text-cyan-100",
        headerText: "text-white",
        headerSubtext: "text-cyan-100",
        announcementBg: "bg-fuchsia-950/40 border border-fuchsia-400/40",
        announcementIcon: "text-fuchsia-300",
        announcementText: "text-fuchsia-100",
        planSelected: "border-cyan-300 bg-cyan-400/10 text-white shadow-[0_0_14px_rgba(34,211,238,0.25)]",
        planNormal: "border-fuchsia-400/30 bg-white/5 text-white hover:border-cyan-300/60",
        planTitle: "text-white",
        planSub: "text-cyan-100/70",
        planPrice: "text-cyan-300",
        inputStyles: "border-cyan-300/40 bg-[#090414] text-cyan-50",
        ctaStyles: "bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-[#090414] font-bold shadow-[0_0_18px_rgba(217,70,239,0.35)]",
        footer: "text-cyan-200/40",
      }
    case 17: // Retro Terminal
      return {
        containerBg: "bg-[#02130a]",
        cardBg: "bg-[#031f10] border border-lime-400/60 shadow-[0_0_24px_rgba(132,204,22,0.22)]",
        headerBg: "bg-[#052e16] border-b border-lime-400/50",
        headerIcon: "text-lime-300",
        headerText: "text-lime-200",
        headerSubtext: "text-lime-400/70",
        announcementBg: "bg-lime-400/10 border border-lime-400/40",
        announcementIcon: "text-lime-300",
        announcementText: "text-lime-100",
        planSelected: "border-lime-300 bg-lime-400/15 text-lime-50 shadow-[0_0_14px_rgba(132,204,22,0.25)]",
        planNormal: "border-lime-400/30 bg-black/20 text-lime-100 hover:border-lime-300",
        planTitle: "text-lime-100",
        planSub: "text-lime-500/80",
        planPrice: "text-lime-300",
        inputStyles: "border-lime-400/40 bg-black/40 text-lime-100",
        ctaStyles: "bg-lime-300 text-[#02130a] font-bold shadow-[0_0_16px_rgba(132,204,22,0.35)]",
        footer: "text-lime-500/40",
      }
    case 25: // Midnight Countdown
      return {
        containerBg: "bg-gradient-to-b from-[#070a24] via-[#0e1240] to-[#1b1350]",
        cardBg: "bg-[#0c0f33]/90 border border-[#e8c66a]/25",
        headerBg: "bg-gradient-to-b from-[#2a2470]/70 to-transparent border-b border-[#e8c66a]/15",
        headerIcon: "text-[#e8c66a]",
        headerText: "text-[#f6e7b8]",
        headerSubtext: "text-indigo-200/85",
        announcementBg: "bg-[#e8c66a]/10 border border-[#e8c66a]/25",
        announcementIcon: "text-[#e8c66a]",
        announcementText: "text-[#fbf1d2]",
        planSelected: "border-[#e8c66a] bg-[#e8c66a]/10 text-white",
        planNormal: "border-white/10 bg-white/[0.04] text-white",
        planTitle: "text-white",
        planSub: "text-indigo-200/75",
        planPrice: "text-[#e8c66a]",
        inputStyles: "border-white/15 bg-white/[0.06] text-white",
        ctaStyles: "bg-gradient-to-r from-[#f3d98b] to-[#e0b54f] text-[#120f3a] font-bold",
        footer: "text-indigo-200/60",
      }
    case 24: // Silent Night
      return {
        containerBg: "bg-gradient-to-b from-[#050a1c] via-[#0a1634] to-[#13254d]",
        cardBg: "bg-[#0a1430]/90 border border-amber-200/20",
        headerBg: "bg-gradient-to-b from-[#16306a]/70 to-transparent border-b border-amber-200/15",
        headerIcon: "text-amber-200",
        headerText: "text-amber-100",
        headerSubtext: "text-slate-300",
        announcementBg: "bg-amber-200/10 border border-amber-200/25",
        announcementIcon: "text-amber-300",
        announcementText: "text-amber-50",
        planSelected: "border-amber-300 bg-amber-300/10 text-white",
        planNormal: "border-white/10 bg-white/[0.04] text-white",
        planTitle: "text-white",
        planSub: "text-slate-400",
        planPrice: "text-amber-300",
        inputStyles: "border-white/15 bg-white/[0.06] text-white",
        ctaStyles: "bg-gradient-to-r from-amber-300 to-amber-200 text-[#0a1430] font-bold",
        footer: "text-slate-500",
      }
    default: // Classic (1)
      return {
        containerBg: "bg-gradient-to-br from-blue-50 to-indigo-100",
        cardBg: "bg-white shadow-xl",
        headerBg: "bg-primary",
        headerIcon: "text-white",
        headerText: "text-white",
        headerSubtext: "text-blue-100",
        announcementBg: "bg-primary/10 border border-primary/20",
        announcementIcon: "text-primary",
        announcementText: "text-primary",
        planSelected: "border-primary bg-primary/10",
        planNormal: "border-gray-200 hover:border-primary/30",
        planTitle: "text-gray-900",
        planSub: "text-gray-500",
        planPrice: "text-primary",
        inputStyles: "border-gray-200 bg-white text-gray-700",
        ctaStyles: "bg-primary text-white hover:bg-primary",
        footer: "text-gray-400",
      }
  }
}