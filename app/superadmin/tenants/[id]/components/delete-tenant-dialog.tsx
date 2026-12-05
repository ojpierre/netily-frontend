"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, CheckCircle2, Circle, Loader2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { superadminApi, type Tenant } from "@/lib/superadmin-api"
import { cx, inputCls } from "./kit"

const STEPS = [
  "Check the confirmation and protect system schemas",
  "Delete subscription payments and the company subscription",
  "Remove users, domains, company and tenant records",
  "Clean router indexes and RADIUS configuration",
  "Drop the tenant database schema",
  "Return to the tenant list",
]

export function DeleteTenantDialog({ tenant, open, onOpenChange }: {
  tenant: Tenant; open: boolean; onOpenChange: (o: boolean) => void
}) {
  const router = useRouter()
  const [text, setText] = useState("")
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState("")

  useEffect(() => {
    if (!open) { setText(""); setStep(0); setErr(""); setDone(false) }
  }, [open])

  const matches = text.trim() === tenant.company_name.trim()
  const started = busy || done || !!err

  const run = async () => {
    if (!matches || busy) return
    setBusy(true); setStep(0); setErr(""); setDone(false)
    // The API does everything in one request; the steps show where it is likely to be.
    const timer = window.setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 2)), 700)
    try {
      await superadminApi.hardDeleteTenant(tenant.id, text)
      window.clearInterval(timer)
      setStep(STEPS.length - 1); setDone(true)
      toast.success(`${tenant.company_name} was deleted`)
      window.setTimeout(() => router.push("/superadmin/tenants"), 900)
    } catch (e) {
      window.clearInterval(timer)
      const msg = e instanceof Error && e.message ? e.message : "Delete failed"
      setErr(msg); toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!busy && !done) onOpenChange(o) }}>
      <AlertDialogContent className="border-slate-800 bg-slate-900 text-slate-100 sm:max-w-lg">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-500/15 text-red-400"><AlertTriangle className="h-5 w-5" aria-hidden /></span>
            <AlertDialogTitle className="text-white">Delete {tenant.company_name} permanently?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="pt-2 text-left text-slate-400">
            This removes subscription records, users, domains, router and RADIUS indexes, the tenant and company records, and then drops the whole database schema.
            <span className="mt-2 block font-medium text-red-300">There is no undo. Suspending is the safe alternative.</span>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={(e) => { e.preventDefault(); void run() }} className="space-y-2">
          <Label htmlFor="delete-confirm" className="text-sm text-slate-200">
            Type <span className="font-semibold text-white">{tenant.company_name}</span> to confirm
          </Label>
          <Input
            id="delete-confirm"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={tenant.company_name}
            disabled={busy || done}
            autoComplete="off"
            spellCheck={false}
            className={inputCls}
          />
        </form>

        {started && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3" aria-live="polite">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className={cx("h-full rounded-full transition-all duration-500", err ? "bg-red-500" : done ? "bg-emerald-500" : "bg-violet-500")}
                style={{ width: `${Math.round(((step + 1) / STEPS.length) * 100)}%` }}
              />
            </div>
            <ol className="mt-3 space-y-1.5 text-xs">
              {STEPS.map((s, i) => {
                const complete = done || i < step
                const current = !done && i === step
                return (
                  <li key={s} className={cx("flex items-center gap-2", complete || current ? "text-slate-200" : "text-slate-500")}>
                    {current && err ? <XCircle className="h-3.5 w-3.5 text-red-400" aria-hidden />
                      : current ? <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" aria-hidden />
                      : complete ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden />
                      : <Circle className="h-3.5 w-3.5" aria-hidden />}
                    {s}
                  </li>
                )
              })}
            </ol>
            {err && <p className="mt-2 text-xs text-red-300">{err}</p>}
          </div>
        )}

        <AlertDialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy || done} className="text-slate-300 hover:bg-slate-800 hover:text-white">Cancel</Button>
          <Button onClick={run} disabled={busy || done || !matches} className="bg-red-600 text-white hover:bg-red-500">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            {done ? "Deleted" : busy ? "Deleting…" : err ? "Try again" : "Delete permanently"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
