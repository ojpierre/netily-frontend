"use client"

import React, { useEffect, useMemo, useState } from "react"
import { Building2, Copy, Globe, Loader2, Pause, Play, RotateCcw, Save, ShieldAlert, SlidersHorizontal, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { superadminApi, type Tenant, type TenantUpdatePayload } from "@/lib/superadmin-api"
import { cx, DefinitionList, fdatetime, inputCls, Panel, Pill, titleCase } from "./kit"

type Form = { status: string; cycle: string; maxUsers: string; maxCustomers: string; rate: string; expiry: string }

const fromTenant = (t: Tenant): Form => ({
  status: t.status,
  cycle: t.billing_cycle || "monthly",
  maxUsers: String(t.max_users ?? ""),
  maxCustomers: String(t.max_customers ?? ""),
  rate: String(t.monthly_rate ?? ""),
  expiry: (t.subscription_expiry || "").slice(0, 10),
})

const STATUSES = ["trial", "active", "suspended", "cancelled"]
const CYCLES = ["monthly", "quarterly", "yearly"]

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm text-slate-200">{label}</Label>
      {children}
      {error ? <p className="text-xs text-red-300">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

export function TenantSettingsTab({ tenant, onSaved, onToggleSuspend, onDelete, suspending }: {
  tenant: Tenant
  onSaved: () => void
  onToggleSuspend: (suspend: boolean) => void
  onDelete: () => void
  suspending: boolean
}) {
  const initial = useMemo(() => fromTenant(tenant), [tenant])
  const [form, setForm] = useState<Form>(initial)
  const [saving, setSaving] = useState(false)
  useEffect(() => setForm(initial), [initial])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))
  const dirty = (Object.keys(form) as (keyof Form)[]).some((k) => form[k] !== initial[k])

  const errors: Partial<Record<keyof Form, string>> = {}
  const whole = (v: string) => /^\d+$/.test(v.trim())
  if (!whole(form.maxUsers)) errors.maxUsers = "Enter a whole number."
  if (!whole(form.maxCustomers)) errors.maxCustomers = "Enter a whole number."
  if (form.rate.trim() === "" || Number.isNaN(Number(form.rate)) || Number(form.rate) < 0) errors.rate = "Enter an amount of zero or more."
  const valid = Object.keys(errors).length === 0

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dirty || !valid) return
    setSaving(true)
    try {
      const payload: TenantUpdatePayload = {
        status: form.status,
        max_users: Number(form.maxUsers),
        max_customers: Number(form.maxCustomers),
        monthly_rate: form.rate.trim(),
        billing_cycle: form.cycle,
      }
      if (form.expiry && form.expiry !== initial.expiry) payload.subscription_expiry = form.expiry
      await superadminApi.updateTenant(tenant.id, payload)
      toast.success("Tenant settings saved")
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "Could not save the settings")
    } finally {
      setSaving(false)
    }
  }

  const company = tenant.company
  const statusOptions = STATUSES.includes(tenant.status) ? STATUSES : [tenant.status, ...STATUSES]
  const suspended = tenant.status === "suspended"
  const copy = (v: string) => { void navigator.clipboard.writeText(v); toast.success("Copied") }

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          <Panel title="Company" icon={Building2} description="As registered by the tenant. They edit these in their own settings.">
            {company ? (
              <DefinitionList rows={[
                ["Name", company.name],
                ["Email", company.email ? <a className="text-violet-300 hover:text-violet-200" href={`mailto:${company.email}`}>{company.email}</a> : null],
                ["Phone", company.phone_number ? <a className="text-violet-300 hover:text-violet-200" href={`tel:${company.phone_number}`}>{company.phone_number}</a> : null],
                ["Location", [company.city, company.county].filter(Boolean).join(", ")],
                ["Website", company.website],
                ["Type", titleCase(company.company_type)],
                ["Registration no.", company.registration_number],
                ["KRA PIN", company.tax_pin],
                ["Registered", fdatetime(company.created_at)],
                ["Schema", (
                  <span className="inline-flex items-center gap-1.5">
                    <code className="font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-xs text-slate-300">{tenant.schema_name}</code>
                    <button type="button" onClick={() => copy(tenant.schema_name)} className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200" aria-label="Copy schema name">
                      <Copy className="h-3 w-3" />
                    </button>
                  </span>
                )],
              ]} />
            ) : (
              <p className="text-sm text-slate-400">Company details are not available.</p>
            )}
          </Panel>

          <Panel title="Domains" icon={Globe}>
            {tenant.domains?.length ? (
              <ul className="space-y-2">
                {tenant.domains.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
                    <a href={`https://${d.domain}`} target="_blank" rel="noreferrer" className="min-w-0 truncate font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-xs text-violet-300 hover:text-violet-200">{d.domain}</a>
                    {d.is_primary && <Pill tone="accent">Primary</Pill>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">No domains configured.</p>
            )}
          </Panel>
        </div>

        <Panel title="Plan and limits" icon={SlidersHorizontal} description="Changes apply as soon as you save.">
          <form onSubmit={save} noValidate className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="ts-status" label="Status" hint="Suspended tenants cannot sign in.">
                <Select value={form.status} onValueChange={(v) => set("status", v)}>
                  <SelectTrigger id="ts-status" className={cx("w-full", inputCls)}><SelectValue /></SelectTrigger>
                  <SelectContent>{statusOptions.map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field id="ts-cycle" label="Billing cycle">
                <Select value={form.cycle} onValueChange={(v) => set("cycle", v)}>
                  <SelectTrigger id="ts-cycle" className={cx("w-full", inputCls)}><SelectValue /></SelectTrigger>
                  <SelectContent>{CYCLES.map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field id="ts-users" label="Staff accounts allowed" error={errors.maxUsers}>
                <Input id="ts-users" inputMode="numeric" value={form.maxUsers} onChange={(e) => set("maxUsers", e.target.value)} aria-invalid={!!errors.maxUsers} className={inputCls} />
              </Field>
              <Field id="ts-customers" label="Customers allowed" error={errors.maxCustomers}>
                <Input id="ts-customers" inputMode="numeric" value={form.maxCustomers} onChange={(e) => set("maxCustomers", e.target.value)} aria-invalid={!!errors.maxCustomers} className={inputCls} />
              </Field>
              <Field id="ts-rate" label="Monthly rate (KES)" error={errors.rate}>
                <Input id="ts-rate" inputMode="decimal" value={form.rate} onChange={(e) => set("rate", e.target.value)} aria-invalid={!!errors.rate} className={inputCls} />
              </Field>
              <Field id="ts-expiry" label="Subscription expiry" hint="Normally set by payments. Override only on purpose.">
                <Input id="ts-expiry" type="date" value={form.expiry} onChange={(e) => set("expiry", e.target.value)} className={cx(inputCls, "[color-scheme:dark]")} />
              </Field>
            </div>

            <div className={cx(
              "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors",
              dirty ? "border-violet-500/40 bg-violet-500/10" : "border-slate-800 bg-slate-950/40",
            )}>
              <p className="text-xs text-slate-300" aria-live="polite">{dirty ? "You have unsaved changes." : "No changes."}</p>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => setForm(initial)} className="text-slate-300 hover:bg-slate-800 hover:text-white">
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />Discard
                </Button>
                <Button type="submit" size="sm" disabled={!dirty || !valid || saving} className="bg-violet-600 text-white hover:bg-violet-500">
                  {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          </form>
        </Panel>
      </div>

      <section aria-labelledby="danger-zone" className="rounded-2xl border border-red-500/30 bg-red-500/[0.04]">
        <header className="flex items-center gap-2 px-5 pt-5">
          <ShieldAlert className="h-4 w-4 text-red-400" aria-hidden />
          <h3 id="danger-zone" className="text-sm font-semibold text-red-200">Danger zone</h3>
        </header>
        <div className="divide-y divide-red-500/15 px-5 pb-2">
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 max-w-xl">
              <p className="text-sm font-medium text-white">{suspended ? "Reactivate this tenant" : "Suspend this tenant"}</p>
              <p className="mt-0.5 text-xs text-slate-400">
                {suspended
                  ? "Their staff can sign in again straight away. Customers' services are not affected either way."
                  : "Blocks dashboard sign-in for their staff until reactivated. Data and customer services stay untouched."}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={suspending}
              onClick={() => onToggleSuspend(!suspended)}
              className={suspended
                ? "border-emerald-500/40 bg-transparent text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200"
                : "border-amber-500/40 bg-transparent text-amber-300 hover:bg-amber-500/10 hover:text-amber-200"}
            >
              {suspending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : suspended ? <Play className="mr-1.5 h-3.5 w-3.5" /> : <Pause className="mr-1.5 h-3.5 w-3.5" />}
              {suspended ? "Reactivate" : "Suspend"}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 max-w-xl">
              <p className="text-sm font-medium text-white">Delete permanently</p>
              <p className="mt-0.5 text-xs text-slate-400">Removes the tenant, its users, subscription records and entire database schema. This cannot be undone.</p>
            </div>
            <Button size="sm" onClick={onDelete} className="bg-red-600 text-white hover:bg-red-500">
              <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />Delete tenant
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
