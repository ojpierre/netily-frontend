"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { smartolt, type SmartOLTConfigState } from "@/lib/smartolt-api"

export function SmartOLTConnectCard({
  config, canEdit, onChanged,
}: { config: SmartOLTConfigState | null; canEdit: boolean; onChanged: () => void }) {
  const [subdomain, setSubdomain] = useState(config?.subdomain || "")
  const [apiKey, setApiKey] = useState("")
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      await smartolt.saveConfig(subdomain, apiKey)
      toast.success("SmartOLT connected")
      setApiKey("")
      onChanged()
    } catch (e: any) {
      toast.error(e.message || "Could not connect to SmartOLT")
    } finally { setBusy(false) }
  }

  const disconnect = async () => {
    if (!window.confirm("Disconnect SmartOLT? Your OLTs/ONUs stay in SmartOLT; only this link is removed.")) return
    setBusy(true)
    try { await smartolt.removeConfig(); toast.success("Disconnected"); onChanged() }
    catch (e: any) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>{config?.configured ? "SmartOLT connection" : "Connect SmartOLT"}</CardTitle>
        <CardDescription>
          In SmartOLT go to <b>General → API key</b>, create a key and paste it here with your subdomain
          (the <i>mycompany</i> in mycompany.smartolt.com).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {config?.configured && (
          <p className="text-sm text-muted-foreground">
            Connected to <b>{config.subdomain}.smartolt.com</b> · key ending <b>…{config.api_key_hint}</b>
          </p>
        )}
        {canEdit ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="so-sub">SmartOLT subdomain</Label>
              <Input id="so-sub" value={subdomain} onChange={(e) => setSubdomain(e.target.value)} placeholder="mycompany" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="so-key">API key</Label>
              <Input id="so-key" type="password" autoComplete="off" value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={config?.configured ? "Leave blank to keep current key" : "Paste API key"} />
            </div>
            <div className="flex gap-2">
              <Button onClick={save} disabled={busy || !subdomain || (!apiKey && !config?.configured)}>
                {busy ? "Verifying…" : config?.configured ? "Update" : "Connect"}
              </Button>
              {config?.configured && (
                <Button variant="outline" onClick={disconnect} disabled={busy}>Disconnect</Button>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Only an administrator can change the SmartOLT connection.</p>
        )}
      </CardContent>
    </Card>
  )
}