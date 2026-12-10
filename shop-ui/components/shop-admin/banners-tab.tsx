"use client"

// Hero slider banners for the storefront. The thumbnails and the editor
// preview render the real BannerSlide, so what you see here is what ships.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ArrowDown, ArrowUp, ExternalLink, GalleryHorizontalEnd, Image as ImageIcon, LayoutPanelLeft, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { BANNER_THEMES, BannerSlide } from "@/shop-ui/components/banner-slider"
import type { ShopBanner } from "@/shop-ui/lib/shop-api"
import type { ShopAdminApi } from "./api"
import { errText, fieldErrorsOf, formatDateTime, type AdminBanner, type AdminCategory, type BannerStatus } from "./types"
import { Btn, ConfirmDialog, EmptyState, Field, IconBtn, ImageUploader, PageHeader, Pill, Skeleton, Switch, ToggleRow, card, cx, inputCls, type Tone } from "./ui"

/** Slides are designed at this width; previews scale it down exactly. */
const DESIGN_WIDTH = 1200

const STATUS: Record<BannerStatus, { label: string; tone: Tone }> = {
  live: { label: "Live", tone: "green" },
  scheduled: { label: "Scheduled", tone: "amber" },
  ended: { label: "Ended", tone: "slate" },
  hidden: { label: "Hidden", tone: "slate" },
}

type Form = {
  layout: "product" | "photo"
  theme: string
  eyebrow: string
  title: string
  subtitle: string
  badge: string
  cta_label: string
  cta_href: string
  image: string
  image_alt: string
  starts_at: string
  ends_at: string
  is_active: boolean
}

/** ISO -> value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null)

const toForm = (b: AdminBanner | null): Form =>
  b
    ? {
        layout: b.layout, theme: b.theme, eyebrow: b.eyebrow, title: b.title, subtitle: b.subtitle, badge: b.badge,
        cta_label: b.cta_label, cta_href: b.cta_href, image: b.image, image_alt: b.image_alt,
        starts_at: toLocalInput(b.starts_at), ends_at: toLocalInput(b.ends_at), is_active: b.is_active,
      }
    : {
        layout: "product", theme: "ocean", eyebrow: "", title: "", subtitle: "", badge: "", cta_label: "Shop now",
        cta_href: "/shop/catalog", image: "", image_alt: "", starts_at: "", ends_at: "", is_active: true,
      }

const toSlide = (f: Form | AdminBanner, id = 0): ShopBanner => ({
  id,
  title: f.title || "Your headline",
  subtitle: f.subtitle,
  eyebrow: f.eyebrow,
  badge: f.badge,
  ctaLabel: f.cta_label || "Shop now",
  ctaHref: f.cta_href,
  image: f.image,
  imageAlt: f.image_alt,
  layout: f.layout,
  theme: f.theme,
})

const safeHref = (v: string) => (v.startsWith("/") ? !v.startsWith("//") && !v.includes("\\") : /^https?:\/\//.test(v))

/** Renders a slide at DESIGN_WIDTH and scales it to the container, so the preview matches the shop exactly. */
function ScaledPreview({ banner, className }: { banner: ShopBanner; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.2)
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const box = boxRef.current
    const inner = innerRef.current
    if (!box || !inner) return
    const measure = () => {
      const s = box.clientWidth / DESIGN_WIDTH
      setScale(s)
      setHeight(inner.offsetHeight * s)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    ro.observe(inner)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={boxRef} className={cx("relative overflow-hidden rounded-xl", className)} style={{ height: height || undefined }} aria-hidden="true">
      <div ref={innerRef} className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: DESIGN_WIDTH, transform: `scale(${scale})` }}>
        <BannerSlide banner={banner} preview />
      </div>
    </div>
  )
}

function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon: ReactNode; hint: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              "flex items-start gap-3 rounded-xl border p-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-violet-500/60",
              on ? "border-violet-500/60 bg-violet-500/10" : "border-slate-800 bg-slate-900/60 hover:border-slate-600",
            )}
          >
            <span className={cx("mt-0.5", on ? "text-violet-300" : "text-slate-400")}>{o.icon}</span>
            <span>
              <span className="block text-sm font-medium text-white">{o.label}</span>
              <span className="block text-xs leading-5 text-slate-400">{o.hint}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function BannerEditor({
  api,
  banner,
  categories,
  onSaved,
  onClose,
}: {
  api: ShopAdminApi
  banner: AdminBanner | null
  categories: AdminCategory[]
  onSaved: (b: AdminBanner) => void
  onClose: () => void
}) {
  const initial = useMemo(() => toForm(banner), [banner])
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [notice, setNotice] = useState("")
  const [saving, setSaving] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => {
      const { [k as string]: _drop, ...rest } = e
      return rest
    })
  }
  const linkSuggestions = useMemo(
    () => ["/shop/catalog", "/shop/catalog?sale=1", ...categories.filter((c) => c.is_active).map((c) => `/shop/category/${c.slug}`)],
    [categories],
  )

  async function save() {
    const problems: Record<string, string[]> = {}
    if (!form.title.trim()) problems.title = ["Enter a headline."]
    if (!form.cta_label.trim()) problems.cta_label = ["Enter the button text."]
    if (!safeHref(form.cta_href.trim())) problems.cta_href = ["Use a shop path such as /shop/category/routers-gateways, or a full https:// link."]
    if (form.layout === "photo" && !form.image.trim()) problems.image = ["A full-photo banner needs an image."]
    if (form.starts_at && form.ends_at && new Date(form.ends_at) <= new Date(form.starts_at)) problems.ends_at = ["The end must be after the start."]
    setNotice("")
    if (Object.keys(problems).length) {
      setErrors(problems)
      return
    }
    if (!api.createBanner || !api.updateBanner) return
    setSaving(true)
    try {
      const payload = {
        layout: form.layout,
        theme: form.theme,
        eyebrow: form.eyebrow.trim(),
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        badge: form.badge.trim(),
        cta_label: form.cta_label.trim(),
        cta_href: form.cta_href.trim(),
        image: form.image.trim(),
        image_alt: form.image_alt.trim(),
        starts_at: fromLocalInput(form.starts_at),
        ends_at: fromLocalInput(form.ends_at),
        is_active: form.is_active,
      }
      const saved = banner ? await api.updateBanner(banner.id, payload) : await api.createBanner(payload)
      onSaved(saved)
      toast.success(banner ? "Banner saved" : "Banner added to the slider")
      onClose()
    } catch (e) {
      const fields = fieldErrorsOf(e)
      setErrors(fields)
      setNotice(Object.keys(fields).length ? "Please check the highlighted fields." : errText(e))
    } finally {
      setSaving(false)
    }
  }

  const count = (v: string, max: number) => <span className={cx("text-[11px] tabular-nums", v.length > max * 0.9 ? "text-amber-300" : "text-slate-500")}>{v.length}/{max}</span>

  return (
    <>
      <Sheet open onOpenChange={(o) => !o && (dirty && !saving ? setConfirmDiscard(true) : onClose())}>
        <SheetContent side="right" className="w-full gap-0 overflow-hidden border-slate-800 bg-slate-950 p-0 text-slate-100 sm:max-w-3xl [&>button]:text-slate-300">
          <header className="border-b border-slate-800 bg-slate-900/80 px-5 py-4 pr-14">
            <SheetTitle className="text-base font-semibold text-white">{banner ? "Edit banner" : "New banner"}</SheetTitle>
            <SheetDescription className="mt-0.5 text-xs text-slate-400">A slide in the shop&apos;s hero. The preview below is exactly what visitors see on a computer.</SheetDescription>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 p-4 backdrop-blur">
              <ScaledPreview banner={toSlide(form)} />
            </div>

            <form id="banner-form" noValidate onSubmit={(e) => { e.preventDefault(); void save() }} className="space-y-5 p-5">
              {notice && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{notice}</div>}

              <Field label="Layout">
                <Segmented
                  label="Layout"
                  value={form.layout}
                  onChange={(v) => set("layout", v)}
                  options={[
                    { value: "product", label: "Product spotlight", icon: <LayoutPanelLeft className="h-4 w-4" />, hint: "Brand colour, text left, product photo on a white stage. Works with plain packshots." },
                    { value: "photo", label: "Full photo", icon: <ImageIcon className="h-4 w-4" />, hint: "Your image fills the banner, for campaign or AI artwork. Text sits on a dark fade." },
                  ]}
                />
              </Field>

              <Field label="Colour" hint={form.layout === "photo" ? "Used behind the photo while it loads and for the accent." : undefined}>
                <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-2">
                  {Object.entries(BANNER_THEMES).map(([key, t]) => {
                    const on = form.theme === key
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set("theme", key)}
                        className={cx("flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-violet-500/60", on ? "border-violet-500/60 bg-violet-500/10 text-white" : "border-slate-800 text-slate-300 hover:border-slate-600")}
                      >
                        <span className="h-6 w-6 rounded-full ring-1 ring-inset ring-white/20" style={{ backgroundImage: `linear-gradient(135deg, ${t.from}, ${t.to})` }} aria-hidden="true" />
                        {t.label}
                      </button>
                    )
                  })}
                </div>
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Small label above" error={errors.eyebrow} hint="For example: Fibre rollout" action={count(form.eyebrow, 40)}>
                  <input value={form.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} maxLength={40} className={inputCls} />
                </Field>
                <Field label="Badge" error={errors.badge} hint="Optional, short: New, Save 15%, Limited stock" action={count(form.badge, 24)}>
                  <input value={form.badge} onChange={(e) => set("badge", e.target.value)} maxLength={24} className={inputCls} />
                </Field>
              </div>

              <Field label="Headline" required error={errors.title} hint="One promise, under ten words reads best." action={count(form.title, 90)}>
                <input value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={90} placeholder="Connect sites beyond fibre with Starlink" className={inputCls} />
              </Field>
              <Field label="Supporting line" error={errors.subtitle} action={count(form.subtitle, 200)}>
                <textarea value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} rows={2} maxLength={200} className={cx(inputCls, "resize-y")} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-[1fr_1.6fr]">
                <Field label="Button text" required error={errors.cta_label} action={count(form.cta_label, 30)}>
                  <input value={form.cta_label} onChange={(e) => set("cta_label", e.target.value)} maxLength={30} className={inputCls} />
                </Field>
                <Field label="Button link" required error={errors.cta_href} hint="A shop path or a full https:// link. Start typing for suggestions.">
                  <input value={form.cta_href} onChange={(e) => set("cta_href", e.target.value)} list="banner-link-suggestions" maxLength={300} spellCheck={false} className={cx(inputCls, "font-mono text-[13px]")} />
                  <datalist id="banner-link-suggestions">
                    {linkSuggestions.map((s) => <option key={s} value={s} />)}
                  </datalist>
                </Field>
              </div>

              <ImageUploader
                api={api}
                value={form.image}
                onChange={(url) => set("image", url)}
                label={form.layout === "photo" ? "Banner image" : "Product photo"}
                hint={
                  form.layout === "photo"
                    ? "At least 1600 × 600 px, JPEG or WebP. Keep the left side calm: the text sits there."
                    : "A clear packshot on a white or transparent background. It sits on a white card."
                }
                error={errors.image}
                aspect={form.layout === "photo" ? "aspect-[8/3]" : "aspect-[4/3]"}
                fit={form.layout === "photo" ? "object-cover" : "object-contain"}
              />
              <Field label="Image description" error={errors.image_alt} hint="Read aloud by screen readers. Describe the product, for example: Starlink Mini satellite dish.">
                <input value={form.image_alt} onChange={(e) => set("image_alt", e.target.value)} maxLength={160} className={inputCls} />
              </Field>

              <div className={cx(card, "space-y-4 p-4")}>
                <div>
                  <p className="text-sm font-medium text-white">Schedule</p>
                  <p className="text-xs text-slate-400">Optional. Leave blank to show it until you hide it. Times are in your time zone.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Starts" error={errors.starts_at}>
                    <input type="datetime-local" value={form.starts_at} onChange={(e) => set("starts_at", e.target.value)} className={cx(inputCls, "[color-scheme:dark]")} />
                  </Field>
                  <Field label="Ends" error={errors.ends_at}>
                    <input type="datetime-local" value={form.ends_at} onChange={(e) => set("ends_at", e.target.value)} className={cx(inputCls, "[color-scheme:dark]")} />
                  </Field>
                </div>
                <ToggleRow title="Show on the shop" description="Turn off to keep the banner without showing it." checked={form.is_active} onChange={(v) => set("is_active", v)} />
              </div>
            </form>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-5">
            <span className="text-xs text-slate-500">{dirty ? "Unsaved changes" : "No changes yet"}</span>
            <div className="flex gap-2">
              <Btn variant="ghost" onClick={() => (dirty ? setConfirmDiscard(true) : onClose())} disabled={saving}>Cancel</Btn>
              <Btn variant="primary" type="submit" form="banner-form" loading={saving} disabled={saving}>{banner ? "Save banner" : "Add banner"}</Btn>
            </div>
          </footer>
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmDiscard}
        title="Discard your changes?"
        description="Your edits to this banner will be lost."
        confirmLabel="Discard"
        destructive
        onConfirm={() => { setConfirmDiscard(false); onClose() }}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  )
}

function scheduleText(b: AdminBanner): string {
  if (b.status === "scheduled" && b.starts_at) return `Starts ${formatDateTime(b.starts_at)}`
  if (b.status === "ended" && b.ends_at) return `Ended ${formatDateTime(b.ends_at)}`
  if (b.ends_at) return `Until ${formatDateTime(b.ends_at)}`
  return "No end date"
}

export function BannersTab({ api, categories }: { api: ShopAdminApi; categories: AdminCategory[] }) {
  const [banners, setBanners] = useState<AdminBanner[] | null>(null)
  const [loadError, setLoadError] = useState("")
  const [editing, setEditing] = useState<{ banner: AdminBanner | null; key: number } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<AdminBanner | null>(null)
  const [busy, setBusy] = useState<number | "order" | null>(null)
  const supported = !!api.listBanners

  async function load() {
    if (!api.listBanners) return
    setLoadError("")
    try {
      setBanners(await api.listBanners())
    } catch (e) {
      setLoadError(errText(e))
      setBanners([])
    }
  }
  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api])

  const live = (banners || []).filter((b) => b.status === "live").length

  async function move(index: number, dir: -1 | 1) {
    if (!banners || !api.reorderBanners) return
    const next = [...banners]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setBanners(next)
    setBusy("order")
    try {
      setBanners(await api.reorderBanners(next.map((b) => b.id)))
    } catch (e) {
      toast.error(errText(e))
      void load()
    } finally {
      setBusy(null)
    }
  }

  async function toggle(b: AdminBanner, is_active: boolean) {
    if (!api.updateBanner) return
    setBusy(b.id)
    try {
      const saved = await api.updateBanner(b.id, { is_active })
      setBanners((list) => (list || []).map((x) => (x.id === saved.id ? saved : x)))
      toast.success(is_active ? "Banner shown on the shop" : "Banner hidden")
    } catch (e) {
      toast.error(errText(e))
    } finally {
      setBusy(null)
    }
  }

  async function remove(b: AdminBanner) {
    if (!api.deleteBanner) return
    setBusy(b.id)
    try {
      await api.deleteBanner(b.id)
      setBanners((list) => (list || []).filter((x) => x.id !== b.id))
      toast.success("Banner deleted")
      setConfirmDelete(null)
    } catch (e) {
      toast.error(errText(e))
    } finally {
      setBusy(null)
    }
  }

  if (!supported) {
    return <EmptyState icon={<GalleryHorizontalEnd className="h-5 w-5" />} title="Banners are not available">This console is not connected to a shop backend.</EmptyState>
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Banners"
        description="Slides in the shop's hero. Live banners rotate every 7 seconds in the order below. With none live, the shop shows its standard hero."
        actions={
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={() => window.open("/shop", "_blank", "noopener")}>
              <ExternalLink className="mr-1.5 h-4 w-4" aria-hidden="true" />
              View shop
            </Btn>
            <Btn variant="primary" onClick={() => setEditing({ banner: null, key: Date.now() })}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              New banner
            </Btn>
          </div>
        }
      />

      {loadError && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{loadError}</div>}

      {banners === null ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : banners.length === 0 ? (
        <EmptyState
          icon={<GalleryHorizontalEnd className="h-5 w-5" />}
          title="No banners yet"
          action={<Btn variant="primary" onClick={() => setEditing({ banner: null, key: Date.now() })}><Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />New banner</Btn>}
        >
          The shop shows its standard hero until you add one.
        </EmptyState>
      ) : (
        <>
          <p className="text-sm text-slate-400">
            <span className="font-medium text-white">{live}</span> of {banners.length} live now.
          </p>
          <ol className="space-y-3">
            {banners.map((b, i) => {
              const s = STATUS[b.status] || STATUS.hidden
              return (
                <li key={b.id} className={cx(card, "flex flex-col gap-4 p-3 sm:flex-row sm:items-center")}>
                  <button
                    type="button"
                    onClick={() => setEditing({ banner: b, key: Date.now() })}
                    className="w-full shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 sm:w-60"
                    aria-label={`Edit banner: ${b.title}`}
                  >
                    <ScaledPreview banner={toSlide(b, b.id)} className={b.status === "live" ? "" : "opacity-60"} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone={s.tone}>{s.label}</Pill>
                      <span className="text-xs text-slate-500">{scheduleText(b)}</span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-white">{b.title}</p>
                    <p className="truncate font-mono text-xs text-slate-400">{b.cta_label} → {b.cta_href}</p>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-center">
                    <IconBtn label="Move up" onClick={() => void move(i, -1)} disabled={i === 0 || busy !== null}>
                      <ArrowUp className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Move down" onClick={() => void move(i, 1)} disabled={i === banners.length - 1 || busy !== null}>
                      <ArrowDown className="h-4 w-4" />
                    </IconBtn>
                    <Switch label={b.is_active ? `Hide ${b.title}` : `Show ${b.title}`} checked={b.is_active} onChange={(v) => void toggle(b, v)} disabled={busy !== null} />
                    <IconBtn label={`Edit ${b.title}`} onClick={() => setEditing({ banner: b, key: Date.now() })}>
                      <Pencil className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label={`Delete ${b.title}`} onClick={() => setConfirmDelete(b)} disabled={busy !== null}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}

      {editing && (
        <BannerEditor
          key={editing.key}
          api={api}
          banner={editing.banner}
          categories={categories}
          onSaved={(saved) =>
            setBanners((list) => {
              const rest = (list || []).filter((x) => x.id !== saved.id)
              return editing.banner ? (list || []).map((x) => (x.id === saved.id ? saved : x)) : [...rest, saved]
            })
          }
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete this banner?"
        description={confirmDelete ? `“${confirmDelete.title}” will be removed from the slider. To keep it for later, hide it instead.` : undefined}
        confirmLabel="Delete banner"
        destructive
        loading={busy === confirmDelete?.id}
        onConfirm={() => confirmDelete && void remove(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
