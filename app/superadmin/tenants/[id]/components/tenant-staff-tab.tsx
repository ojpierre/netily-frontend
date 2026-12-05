"use client"

import React, { useCallback, useEffect, useState } from "react"
import { AlertTriangle, Copy, KeyRound, Loader2, Mail, Phone, RefreshCw, ShieldCheck, Users, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { superadminApi, type TenantStaffResponse, type TenantStaffUser } from "@/lib/superadmin-api"
import { Bone, EmptyState, fdate, inputCls, Panel, Pill, titleCase } from "./kit"

function generatePassword(len = 14) {
  const set = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%"
  const buf = new Uint32Array(len)
  crypto.getRandomValues(buf)
  return Array.from(buf, (n) => set[n % set.length]).join("")
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?"

function UserRow({ u, onReset }: { u: TenantStaffUser; onReset: (u: TenantStaffUser) => void }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-800 text-xs font-semibold text-slate-200" aria-hidden>
        {initials(u.full_name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
          {u.full_name}
          <Pill tone="accent">{titleCase(u.role)}</Pill>
          {!u.is_active && <Pill tone="bad" dot>Inactive</Pill>}
        </p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          <span className="flex min-w-0 items-center gap-1"><Mail className="h-3 w-3 shrink-0" aria-hidden /><span className="truncate">{u.email || "No email"}</span></span>
          <span className="flex items-center gap-1"><Phone className="h-3 w-3" aria-hidden />{u.phone_number || "No phone"}</span>
          <span>Last sign-in {u.last_login ? fdate(u.last_login) : "never"}</span>
        </div>
      </div>
      <Button size="sm" variant="outline" onClick={() => onReset(u)} className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white">
        <KeyRound className="mr-1.5 h-4 w-4" aria-hidden />Reset password
      </Button>
    </li>
  )
}

export function StaffTab({ tenantId }: { tenantId: string }) {
  const [data, setData] = useState<TenantStaffResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [target, setTarget] = useState<TenantStaffUser | null>(null)
  const [pwd, setPwd] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      setData(await superadminApi.getTenantStaff(tenantId))
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not load staff.")
    } finally {
      setLoading(false)
    }
  }, [tenantId])

  useEffect(() => { void load() }, [load])

  const open = (u: TenantStaffUser) => { setTarget(u); setPwd("") }
  const close = () => { if (!saving) { setTarget(null); setPwd("") } }

  const save = async () => {
    if (!target) return
    if (pwd.length < 8) return toast.error("Password must be at least 8 characters")
    setSaving(true)
    try {
      const r = await superadminApi.resetTenantStaffPassword(tenantId, target.id, pwd)
      toast.success(r.detail || `Password changed for ${target.full_name}`)
      setTarget(null); setPwd("")
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Could not change the password")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((k) => (
          <div key={k} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <Bone className="h-4 w-40" />
            {[0, 1, 2].map((i) => <Bone key={i} className="h-12" />)}
          </div>
        ))}
      </div>
    )
  }

  if (error || !data) {
    return (
      <Panel>
        <EmptyState
          icon={AlertTriangle}
          title="Could not load staff"
          action={<Button size="sm" variant="outline" onClick={load} className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"><RefreshCw className="mr-1.5 h-3.5 w-3.5" />Try again</Button>}
        >
          {error}
        </EmptyState>
      </Panel>
    )
  }

  const admins = [data.admin, ...data.other_admins].filter(Boolean) as TenantStaffUser[]
  const strength = pwd.length === 0 ? null : pwd.length < 8 ? "Too short" : pwd.length < 12 ? "OK" : "Strong"

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Company admins" icon={ShieldCheck} description="Owner accounts created at registration. Reset here when an admin is locked out.">
        {admins.length ? (
          <ul className="divide-y divide-slate-800/80">{admins.map((u) => <UserRow key={u.id} u={u} onReset={open} />)}</ul>
        ) : (
          <EmptyState icon={ShieldCheck} title="No admin account found" />
        )}
      </Panel>

      <Panel title={`Staff (${data.staff.length})`} icon={Users} description="Accounts the company admin created for their team.">
        {data.staff.length ? (
          <ul className="divide-y divide-slate-800/80">{data.staff.map((u) => <UserRow key={u.id} u={u} onReset={open} />)}</ul>
        ) : (
          <EmptyState icon={Users} title="No staff accounts yet">The company admin has not added anyone.</EmptyState>
        )}
      </Panel>

      <Dialog open={!!target} onOpenChange={(o) => !o && close()}>
        <DialogContent className="border-slate-800 bg-slate-900 text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Reset password</DialogTitle>
            <DialogDescription className="text-slate-400">
              {target?.full_name}{target?.email ? ` · ${target.email}` : ""}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void save() }}>
            <Label htmlFor="staff-new-password" className="text-slate-200">New password</Label>
            <div className="flex gap-2">
              <Input
                id="staff-new-password"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                className={inputCls}
                aria-describedby="staff-pwd-help"
              />
              <Button type="button" variant="outline" size="icon" aria-label="Generate a strong password" title="Generate"
                onClick={() => setPwd(generatePassword())} className="shrink-0 border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800">
                <Wand2 className="h-4 w-4" />
              </Button>
              <Button type="button" variant="outline" size="icon" aria-label="Copy password" title="Copy" disabled={!pwd}
                onClick={() => { void navigator.clipboard.writeText(pwd); toast.success("Password copied") }}
                className="shrink-0 border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p id="staff-pwd-help" className="flex justify-between gap-3 text-xs text-slate-400">
              <span>They will be signed out everywhere. Share the new password securely.</span>
              {strength && <span className={strength === "Too short" ? "text-red-400" : strength === "OK" ? "text-amber-300" : "text-emerald-400"}>{strength}</span>}
            </p>
            <DialogFooter className="pt-3">
              <Button type="button" variant="ghost" onClick={close} disabled={saving} className="text-slate-300 hover:bg-slate-800 hover:text-white">Cancel</Button>
              <Button type="submit" disabled={saving || pwd.length < 8} className="bg-violet-600 text-white hover:bg-violet-500">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Update password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
