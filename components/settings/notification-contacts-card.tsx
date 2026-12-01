"use client"

import { FormEvent, useCallback, useEffect, useId, useRef, useState } from "react"
import { AlertCircle, BellRing, Loader2, Mail, Pencil, Phone, Plus, RotateCw, Trash2, UserRound } from "lucide-react"
import { toast } from "sonner"
import { adminApi } from "@/lib/admin-api"
import {
  MAX_CONTACTS_PER_KIND,
  formatPhoneDisplay,
  formatPhoneInput,
  normalizeKenyanPhone,
  validateContactValue,
  type NotificationContact,
  type NotificationContactKind,
} from "@/lib/notification-contacts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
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

const KIND_COPY = {
  phone: { title: "Phone numbers", plural: "phones", add: "Add phone", icon: Phone },
  email: { title: "Email addresses", plural: "emails", add: "Add email", icon: Mail },
} as const

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

// ── Inline add / edit form ───────────────────────────────────────────────
function ContactForm({
  kind,
  contacts,
  initial,
  onSubmit,
  onCancel,
}: {
  kind: NotificationContactKind
  contacts: NotificationContact[]
  initial?: NotificationContact
  onSubmit: (value: string, label: string) => Promise<string | null>
  onCancel: () => void
}) {
  const uid = useId()
  const [value, setValue] = useState(initial ? (kind === "phone" ? formatPhoneDisplay(initial.value) : initial.value) : "")
  const [label, setLabel] = useState(initial?.label ?? "")
  const [error, setError] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => inputRef.current?.focus(), [])

  const liveError = touched ? validateContactValue(kind, value, contacts, initial?.id) : null
  const shownError = error ?? liveError
  const normalizedPhone = kind === "phone" ? normalizeKenyanPhone(value) : null
  const hintId = `${uid}-hint`
  const errId = `${uid}-err`

  async function submit(event: FormEvent) {
    event.preventDefault()
    setTouched(true)
    const problem = validateContactValue(kind, value, contacts, initial?.id)
    if (problem) {
      setError(problem)
      inputRef.current?.focus()
      return
    }
    setSaving(true)
    const serverError = await onSubmit(value, label)
    setSaving(false)
    if (serverError) {
      setError(serverError)
      inputRef.current?.focus()
    }
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="space-y-3 rounded-lg border border-primary/30 bg-muted/40 p-3 sm:p-4"
      noValidate
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-value`}>{kind === "phone" ? "Phone number" : "Email address"}</Label>
          <Input
            id={`${uid}-value`}
            ref={inputRef}
            type={kind === "phone" ? "tel" : "email"}
            inputMode={kind === "phone" ? "tel" : "email"}
            autoComplete="off"
            placeholder={kind === "phone" ? "07xx xxx xxx" : "accounts@yourisp.co.ke"}
            value={value}
            onChange={(e) => {
              setValue(kind === "phone" ? formatPhoneInput(e.target.value) : e.target.value)
              setError(null)
            }}
            onBlur={() => value && setTouched(true)}
            aria-invalid={!!shownError}
            aria-describedby={shownError ? errId : hintId}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-label`}>
            Label <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${uid}-label`}
            maxLength={60}
            placeholder={kind === "phone" ? "e.g. Accounts, Owner" : "e.g. Finance team"}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
      </div>
      <div className="min-h-5 text-sm" aria-live="polite">
        {shownError ? (
          <p id={errId} role="alert" className="flex items-start gap-1.5 text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {shownError}
          </p>
        ) : (
          <p id={hintId} className="text-muted-foreground">
            {normalizedPhone
              ? `Messages will go to +${normalizedPhone}`
              : kind === "phone"
                ? "Kenyan mobile: 07xx xxx xxx, 01xx xxx xxx or +254 7xx xxx xxx"
                : "We will send reminders and release notes to this address."}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />}
          {initial ? "Save changes" : kind === "phone" ? "Add phone" : "Add email"}
        </Button>
      </div>
    </form>
  )
}

// ── One contact row ──────────────────────────────────────────────────────
function ContactRow({
  contact,
  onToggle,
  onEdit,
  onRemove,
}: {
  contact: NotificationContact
  onToggle: (field: "receives_billing" | "receives_updates", next: boolean) => void
  onEdit: () => void
  onRemove: () => void
}) {
  const Icon = contact.is_default ? UserRound : contact.kind === "phone" ? Phone : Mail
  const display = contact.kind === "phone" ? formatPhoneDisplay(contact.value) : contact.value
  const toggles = [
    { field: "receives_billing", text: "Renewal reminders" },
    { field: "receives_updates", text: "Product updates" },
  ] as const

  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
            <span className="break-all">{display}</span>
            {contact.is_default && <Badge variant="secondary">Default</Badge>}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {contact.label || (contact.is_default ? "Account owner" : "No label")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:justify-end">
        {toggles.map(({ field, text }) => (
          <label
            key={field}
            className={`flex items-center gap-2 text-sm ${contact.is_default ? "cursor-default" : "cursor-pointer"}`}
            title={contact.is_default ? "The account owner always receives these" : undefined}
          >
            <Switch
              checked={contact.is_default ? true : contact[field]}
              disabled={contact.is_default}
              className="data-[state=unchecked]:bg-slate-500 dark:data-[state=unchecked]:bg-slate-500"
              onCheckedChange={(next) => onToggle(field, next)}
              aria-label={`${text} for ${display}`}
            />
            <span>{text}</span>
          </label>
        ))}
        {!contact.is_default && (
          <div className="ml-auto flex items-center gap-1 sm:ml-0">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit} aria-label={`Edit ${display}`}>
              <Pencil className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              onClick={onRemove}
              aria-label={`Remove ${display}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}

// ── Card ─────────────────────────────────────────────────────────────────
export function NotificationContactsCard() {
  const [contacts, setContacts] = useState<NotificationContact[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [adding, setAdding] = useState<NotificationContactKind | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [removing, setRemoving] = useState<NotificationContact | null>(null)
  const [limit, setLimit] = useState(MAX_CONTACTS_PER_KIND)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await adminApi.getNotificationContacts()
      setContacts(data.results)
      setLimit(data.limits?.phone ?? MAX_CONTACTS_PER_KIND)
    } catch (error) {
      setLoadError(errorMessage(error, "Could not load notification contacts."))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const extras = contacts.filter((c) => !c.is_default)

  async function toggle(contact: NotificationContact, field: "receives_billing" | "receives_updates", next: boolean) {
    const previous = contacts
    setContacts((list) => list.map((c) => (c.id === contact.id ? { ...c, [field]: next } : c)))
    try {
      await adminApi.updateNotificationContact(contact.id, { [field]: next })
    } catch (error) {
      setContacts(previous)
      toast.error(errorMessage(error, "Could not update this contact. Your change was undone."))
    }
  }

  async function remove(contact: NotificationContact) {
    const previous = contacts
    setRemoving(null)
    setContacts((list) => list.filter((c) => c.id !== contact.id))
    try {
      await adminApi.deleteNotificationContact(contact.id)
      toast.success("Contact removed.")
    } catch (error) {
      setContacts(previous)
      toast.error(errorMessage(error, "Could not remove this contact. It has been restored."))
    }
  }

  async function create(kind: NotificationContactKind, value: string, label: string) {
    try {
      const created = await adminApi.createNotificationContact({ kind, value, label: label.trim() })
      setContacts((list) => [...list, created])
      setAdding(null)
      toast.success(kind === "phone" ? "Phone number added." : "Email address added.")
      return null
    } catch (error) {
      return errorMessage(error, "Could not save this contact.")
    }
  }

  async function update(contact: NotificationContact, value: string, label: string) {
    try {
      const patch: { label: string; value?: string } = { label: label.trim() }
      const unchanged =
        contact.kind === "phone" ? normalizeKenyanPhone(value) === contact.value : value.trim().toLowerCase() === contact.value
      if (!unchanged) patch.value = value
      const saved = await adminApi.updateNotificationContact(contact.id, patch)
      setContacts((list) => list.map((c) => (c.id === contact.id ? saved : c)))
      setEditingId(null)
      toast.success("Contact updated.")
      return null
    } catch (error) {
      return errorMessage(error, "Could not save this contact.")
    }
  }

  function renderSection(kind: NotificationContactKind) {
    const copy = KIND_COPY[kind]
    const items = contacts.filter((c) => c.kind === kind)
    const count = items.filter((c) => !c.is_default).length
    const full = count >= limit
    const Icon = copy.icon
    return (
      <section aria-labelledby={`nc-${kind}`} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
            <h3 id={`nc-${kind}`} className="text-sm font-semibold">
              {copy.title}
            </h3>
            <span className="text-sm text-muted-foreground" aria-label={`${count} of ${limit} ${copy.plural} added`}>
              {count} of {limit} {copy.plural}
            </span>
          </div>
          {adding !== kind && (
            <Button
              variant="outline"
              size="sm"
              disabled={full}
              onClick={() => {
                setEditingId(null)
                setAdding(kind)
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" aria-hidden />
              {full ? "Limit reached" : copy.add}
            </Button>
          )}
        </div>
        {items.length > 0 && (
          <ul className="space-y-2">
            {items.map((contact) =>
              editingId === contact.id ? (
                <li key={contact.id}>
                  <ContactForm
                    kind={kind}
                    contacts={contacts}
                    initial={contact}
                    onSubmit={(value, label) => update(contact, value, label)}
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              ) : (
                <ContactRow
                  key={contact.id}
                  contact={contact}
                  onToggle={(field, next) => toggle(contact, field, next)}
                  onEdit={() => {
                    setAdding(null)
                    setEditingId(contact.id)
                  }}
                  onRemove={() => setRemoving(contact)}
                />
              ),
            )}
          </ul>
        )}
        {adding === kind && (
          <ContactForm
            kind={kind}
            contacts={contacts}
            onSubmit={(value, label) => create(kind, value, label)}
            onCancel={() => setAdding(null)}
          />
        )}
      </section>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BellRing className="h-4 w-4" aria-hidden />
          </span>
          <div className="space-y-1">
            <CardTitle className="text-base">Notification contacts</CardTitle>
            <CardDescription>
              Choose who Netily contacts about subscription renewals and new product updates, in addition to the account owner.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading notification contacts">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : loadError ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <p className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
              {loadError}
            </p>
            <Button variant="outline" size="sm" onClick={load}>
              <RotateCw className="mr-1.5 h-4 w-4" aria-hidden />
              Try again
            </Button>
          </div>
        ) : (
          <>
            {extras.length === 0 && (
              <div className="rounded-lg border border-dashed bg-muted/30 p-4 text-sm">
                <p className="font-medium">Add a second contact</p>
                <p className="mt-1 text-muted-foreground">
                  So a renewal reminder never gets missed when the owner is away. A finance colleague or a backup phone is ideal.
                </p>
              </div>
            )}
            {renderSection("phone")}
            {renderSection("email")}
          </>
        )}
      </CardContent>

      <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this contact?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing
                ? `${removing.kind === "phone" ? formatPhoneDisplay(removing.value) : removing.value} will stop receiving renewal reminders and product updates.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep contact</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => removing && remove(removing)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
