"use client"

import { useEffect, useState } from "react"
import { Smartphone } from "lucide-react"
import { adminApi } from "@/lib/admin-api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"

type Config = { id: number; app_name: string; client_id: string; is_sandbox: boolean; is_active: boolean }
type Form = Omit<Config, "id"> & { client_secret: string; api_key: string }
const emptyForm = (): Form => ({
  app_name: "", client_id: "", client_secret: "", api_key: "", is_sandbox: true, is_active: false,
})
const endpoint = "/billing/azampay-config/"

export function AzamPaySettings({ canManage, authorize }: {
  canManage: boolean
  authorize: (action: () => void) => void | Promise<unknown>
}) {
  const [config, setConfig] = useState<Config>()
  const [form, setForm] = useState<Form>(emptyForm)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const load = async () => {
    try {
      const rows = await adminApi.rawRequest<Config[]>(endpoint)
      setConfig(rows[0])
      setError("")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load AzamPay settings.") }
  }
  useEffect(() => { if (canManage) void load() }, [canManage])

  const edit = () => {
    setForm(config ? { ...emptyForm(), app_name: config.app_name, client_id: config.client_id,
      is_sandbox: config.is_sandbox } : emptyForm())
    setError(""); setMessage(""); setOpen(true)
  }
  const close = (next: boolean) => {
    if (!next) { setForm(emptyForm()); setError(""); setMessage("") }
    setOpen(next)
  }
  const save = async () => {
    if (!form.app_name.trim() || !form.client_id.trim() || (!config && !form.client_secret.trim())) {
      setError("Enter the app name, client ID and client secret."); return
    }
    setBusy(true); setError("")
    try {
      const payload = { app_name: form.app_name.trim(), client_id: form.client_id.trim(),
        is_sandbox: form.is_sandbox, ...(form.client_secret ? { client_secret: form.client_secret } : {}),
        ...(form.api_key ? { api_key: form.api_key } : {}) }
      await adminApi.rawRequest<Config>(config ? `${endpoint}${config.id}/` : endpoint, {
        method: config ? "PATCH" : "POST", body: JSON.stringify(payload),
      })
      close(false); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save settings.") }
    finally { setBusy(false) }
  }
  const test = async () => {
    if (!config) return
    setBusy(true); setError(""); setMessage("")
    try {
      const result = await adminApi.rawRequest<{ message: string }>(`${endpoint}${config.id}/test-connection/`, { method: "POST" })
      setMessage(result.message)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Connection test failed.") }
    finally { setBusy(false) }
  }

  return <>
    <Card className="border-primary/30">
      <CardHeader><div className="flex items-center gap-3"><Smartphone className="h-5 w-5 text-primary" />
        <CardTitle>AzamPay</CardTitle><Badge variant="outline">Tanzania</Badge></div></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">Mobile money collections in TZS using your AzamPay merchant account.</p>
        <Badge variant="secondary">{config ? "Configured · activation pending" : "Not configured"}</Badge>
        <p className="text-xs text-muted-foreground">Payment completion must be connected before live collections can be activated.</p>
        {error && !open && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {canManage && <Button variant="outline" onClick={() => void authorize(edit)}>{config ? "Edit settings" : "Configure AzamPay"}</Button>}
      </CardContent>
    </Card>
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader><DialogTitle>AzamPay settings</DialogTitle>
          <DialogDescription>Enter the credentials for your AzamPay application.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          {(["app_name", "client_id", "client_secret", "api_key"] as const).map((key) => {
            const labels = { app_name: "App name", client_id: "Client ID", client_secret: "Client secret", api_key: "API key (if required)" }
            return <div key={key} className="space-y-1"><Label htmlFor={key}>{labels[key]}</Label>
              <Input id={key} type={key === "client_secret" || key === "api_key" ? "password" : "text"}
                autoComplete="off" value={form[key]} placeholder={config && key === "client_secret" ? "Leave blank to keep saved secret" : ""}
                onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></div>
          })}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_sandbox}
            onChange={(event) => setForm({ ...form, is_sandbox: event.target.checked })} />Use sandbox</label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
        </div>
        <DialogFooter>
          {config && <Button variant="outline" disabled={busy} onClick={() => void test()}>Test saved connection</Button>}
          <Button disabled={busy} onClick={() => void save()}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
}
