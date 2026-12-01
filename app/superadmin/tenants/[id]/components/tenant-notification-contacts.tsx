"use client"

import React, { useEffect, useState } from "react"
import { BellRing, Mail, Phone } from "lucide-react"
import { superadminApi } from "@/lib/superadmin-api"
import { formatPhoneDisplay, type NotificationContact } from "@/lib/notification-contacts"

const card = "rounded-2xl border border-[#e8e2d9] bg-[#fcfaf7] text-[#23251d]"

export function TenantNotificationContactsCard({ tenantId }: { tenantId: string }) {
  const [contacts, setContacts] = useState<NotificationContact[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let live = true
    superadminApi
      .getTenantNotificationContacts(tenantId)
      .then((r) => live && setContacts(r.results))
      .catch(() => live && setError(true))
    return () => {
      live = false
    }
  }, [tenantId])

  return (
    <div className={`${card} p-5`}>
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <BellRing className="h-4 w-4 text-[#d9702f]" aria-hidden />
        Notification contacts
      </h3>
      {error ? (
        <p className="mt-3 text-sm text-red-700">Could not load notification contacts.</p>
      ) : contacts === null ? (
        <p className="mt-3 text-sm text-[#6f6a5d]">Loading...</p>
      ) : contacts.length === 0 ? (
        <p className="mt-3 text-sm text-[#6f6a5d]">No contacts on file.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#eee8df]">
          {contacts.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                {c.kind === "phone" ? <Phone className="h-3.5 w-3.5 shrink-0 text-[#6f6a5d]" aria-hidden /> : <Mail className="h-3.5 w-3.5 shrink-0 text-[#6f6a5d]" aria-hidden />}
                <span className="break-all font-medium">{c.kind === "phone" ? formatPhoneDisplay(c.value) : c.value}</span>
                {c.is_default && <span className="rounded bg-[#f0ebe3] px-1.5 py-0.5 font-mono text-[10px] uppercase">Default</span>}
                {c.label && <span className="text-[#6f6a5d]">{c.label}</span>}
              </span>
              <span className="text-xs text-[#6f6a5d]">
                {[c.receives_billing && "Renewals", c.receives_updates && "Updates"].filter(Boolean).join(" · ") || "Muted"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
