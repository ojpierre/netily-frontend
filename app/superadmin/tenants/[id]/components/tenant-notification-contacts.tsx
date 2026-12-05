"use client"

import React, { useEffect, useState } from "react"
import { BellRing, Mail, Phone } from "lucide-react"
import { superadminApi } from "@/lib/superadmin-api"
import { formatPhoneDisplay, type NotificationContact } from "@/lib/notification-contacts"
import { Bone, EmptyState, Panel, Pill } from "./kit"

/** Who receives this tenant's renewal reminders and product updates (read-only). */
export function TenantNotificationContactsCard({ tenantId, className }: { tenantId: string; className?: string }) {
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
    <Panel
      className={className}
      title="Notification contacts"
      icon={BellRing}
      description="Who gets renewal reminders and product updates. The tenant manages this list."
    >
      {error ? (
        <p className="text-sm text-red-300">Could not load notification contacts.</p>
      ) : contacts === null ? (
        <div className="space-y-2">{[0, 1].map((i) => <Bone key={i} className="h-10" />)}</div>
      ) : contacts.length === 0 ? (
        <EmptyState icon={BellRing} title="No contacts on file">Reminders go to the company admin only.</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-800/80">
          {contacts.map((c) => {
            const Icon = c.kind === "phone" ? Phone : Mail
            const channels = [c.receives_billing && "Renewals", c.receives_updates && "Updates"].filter(Boolean) as string[]
            return (
              <li key={c.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-800 text-slate-400">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  <span className="sr-only">{c.kind === "phone" ? "Phone" : "Email"}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-slate-100">
                    <span className="break-all">{c.kind === "phone" ? formatPhoneDisplay(c.value) : c.value}</span>
                    {c.is_default && <Pill tone="accent">Default</Pill>}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {c.label ? `${c.label} · ` : ""}{channels.length ? channels.join(" and ") : "Muted"}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
