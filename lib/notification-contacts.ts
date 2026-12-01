// Shared types and client-side validation for tenant notification contacts.
// Validation rules and messages mirror apps/core/notification_contacts.py.

export type NotificationContactKind = "phone" | "email"

export interface NotificationContact {
  id: string
  kind: NotificationContactKind
  value: string
  label: string
  receives_billing: boolean
  receives_updates: boolean
  is_verified: boolean
  is_default: boolean
  created_at: string | null
}

export interface NotificationContactsResponse {
  results: NotificationContact[]
  limits: { phone: number; email: number }
}

export interface NotificationContactInput {
  kind: NotificationContactKind
  value: string
  label?: string
  receives_billing?: boolean
  receives_updates?: boolean
}

export const MAX_CONTACTS_PER_KIND = 5

/** 2547XXXXXXXX / 2541XXXXXXXX from any accepted Kenyan format, or null. */
export function normalizeKenyanPhone(raw: string): string | null {
  const text = (raw || "").trim()
  if (!text || !/^\+?[\d\s()-]+$/.test(text)) return null
  let digits = text.replace(/\D/g, "")
  if (digits.startsWith("0") && digits.length === 10) digits = "254" + digits.slice(1)
  else if (digits.length === 9 && (digits[0] === "1" || digits[0] === "7")) digits = "254" + digits
  return /^254[17]\d{8}$/.test(digits) ? digits : null
}

export function normalizeEmail(raw: string): string | null {
  const email = (raw || "").trim().toLowerCase()
  if (!email || email.length > 254) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null
}

/** "0712 345 678" for any valid Kenyan number, otherwise the text as typed. */
export function formatPhoneDisplay(value: string): string {
  const n = normalizeKenyanPhone(value)
  if (!n) return value
  const local = "0" + n.slice(3)
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`
}

/** Live formatter while typing: groups local digits as 07xx xxx xxx. */
export function formatPhoneInput(raw: string): string {
  if (raw.trim().startsWith("+")) return raw.replace(/[^\d+\s]/g, "").slice(0, 17)
  const digits = raw.replace(/\D/g, "").slice(0, 10)
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)].filter(Boolean).join(" ")
}

/** Returns an error message, or null when the value can be submitted. */
export function validateContactValue(
  kind: NotificationContactKind,
  raw: string,
  existing: NotificationContact[],
  ownId?: string,
): string | null {
  const value = kind === "phone" ? normalizeKenyanPhone(raw) : normalizeEmail(raw)
  if (!raw.trim()) return kind === "phone" ? "Enter a phone number." : "Enter an email address."
  if (!value) {
    return kind === "phone"
      ? "Enter a valid Kenyan mobile number, e.g. 0712 345 678, 0112 345 678 or +254 712 345 678."
      : "Enter a valid email address, e.g. accounts@yourisp.co.ke."
  }
  const same = existing.filter((c) => c.kind === kind && c.id !== ownId)
  if (same.some((c) => c.value === value)) {
    return `This ${kind === "phone" ? "number" : "email"} is already in your notification contacts.`
  }
  if (!ownId && same.filter((c) => !c.is_default).length >= MAX_CONTACTS_PER_KIND) {
    return `You can add up to ${MAX_CONTACTS_PER_KIND} ${kind === "phone" ? "phone numbers" : "email addresses"}. Remove one to add another.`
  }
  return null
}
